// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
#include <WiFi.h>
#include <OneWire.h>
#include <DallasTemperature.h>
#include <esp_crt_bundle.h>
#include <esp_http_client.h>
#include <esp_random.h>
#include <time.h>

const char* WIFI_NAME = "THAY_TEN_WIFI";
const char* WIFI_PASS = "THAY_MAT_KHAU_WIFI";
const char* DEVICE_KEY = "THAY_KHOA_THIET_BI";
const char* INGEST_URL = "https://app.dxtrace.hieuds.com/api/ingest";
OneWire wire(4);
DallasTemperature probe(&wire);

struct Sample {
  time_t recorded;
  float temperature;
  uint32_t nonce;
};
QueueHandle_t backlog;
int publishSample(const Sample& sample);

void measure(void*) {
  TickType_t next = xTaskGetTickCount();
  for (;;) {
    probe.requestTemperatures();
    Sample s = {time(nullptr), probe.getTempCByIndex(0), esp_random()};
    if (s.recorded < 1704067200) Serial.println("Dang cho dong bo gio");
    else if (s.temperature == DEVICE_DISCONNECTED_C) Serial.println("Kiem tra DS18B20 o G4");
    else if (xQueueSend(backlog, &s, 0) != pdTRUE) Serial.println("Bo dem day: bo qua mau moi");
    vTaskDelayUntil(&next, pdMS_TO_TICKS(5000));
  }
}

int publishSample(const Sample& sample) {
  struct tm utc;
  gmtime_r(&sample.recorded, &utc);
  char stamp[24], body[176];
  strftime(stamp, sizeof(stamp), "%Y-%m-%dT%H:%M:%SZ", &utc);
  // The same ID and timestamp are reused if the HTTP acknowledgement is lost.
  snprintf(body, sizeof(body), "{\"id\":\"%lld-%08lx\",\"temperature\":%.2f,\"recorded\":\"%s\"}",
           (long long)sample.recorded, (unsigned long)sample.nonce, sample.temperature, stamp);
  esp_http_client_config_t cfg = {};
  cfg.url = INGEST_URL;
  cfg.method = HTTP_METHOD_POST;
  cfg.timeout_ms = 8000;
  cfg.crt_bundle_attach = esp_crt_bundle_attach;
  cfg.disable_auto_redirect = true;
  auto client = esp_http_client_init(&cfg);
  if (!client) return 0;
  String authorization = String("Bearer ") + DEVICE_KEY;
  esp_http_client_set_header(client, "Authorization", authorization.c_str());
  esp_http_client_set_header(client, "Content-Type", "application/json");
  esp_http_client_set_post_field(client, body, strlen(body));
  int status = 0;
  if (esp_http_client_perform(client) == ESP_OK) status = esp_http_client_get_status_code(client);
  esp_http_client_cleanup(client);
  Serial.printf("%s | %.2f C | HTTP %d\n", stamp, sample.temperature, status);
  return status;
}

void setup() {
  Serial.begin(115200);
  probe.begin();
  backlog = xQueueCreate(120, sizeof(Sample));
  if (!backlog || xTaskCreate(measure, "measure", 4096, nullptr, 1, nullptr) != pdPASS) {
    Serial.println("Khong du RAM de khoi dong");
    while (true) delay(1000);
  }
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.begin(WIFI_NAME, WIFI_PASS);
  configTime(0, 0, "time.cloudflare.com", "pool.ntp.org");
}

void loop() {
  Sample sample;
  if (xQueuePeek(backlog, &sample, pdMS_TO_TICKS(1000)) != pdTRUE) return;
  if (difftime(time(nullptr), sample.recorded) >= 600) {
    xQueueReceive(backlog, &sample, 0);
    Serial.println("Mau qua cua so 10 phut");
    return;
  }
  if (WiFi.status() != WL_CONNECTED) {
    delay(500);
    return;
  }
  int status = publishSample(sample);
  if ((status >= 200 && status < 300) || status == 422) {
    xQueueReceive(backlog, &sample, 0);
  } else {
    delay(5000);
  }
}

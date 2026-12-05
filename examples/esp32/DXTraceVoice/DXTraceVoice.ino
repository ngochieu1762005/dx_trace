// SPDX-FileCopyrightText: 2026 DX-TRACE contributors
// SPDX-License-Identifier: MIT
#include <WiFi.h>
#include <ESP_I2S.h>
#define BRIDGE_URL "https://app.dxtrace.hieuds.com/voice"
#define PAIR_KEY "THAY_KHOA_GIONG_NOI"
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

void startVoice();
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
  startVoice();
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

I2SClass sound;
constexpr int frames = 128;
static int32_t channels[frames * 2];
static int16_t mono[frames];

esp_http_client_handle_t bridgeClient(const String& url, esp_http_client_method_t method) {
  esp_http_client_config_t cfg = {};
  cfg.url = url.c_str();
  cfg.method = method;
  cfg.crt_bundle_attach = esp_crt_bundle_attach;
  cfg.timeout_ms = 12000;
  cfg.disable_auto_redirect = true;
  auto c = esp_http_client_init(&cfg);
  if (c) esp_http_client_set_header(c, "Authorization", "Bearer " PAIR_KEY);
  return c;
}

bool openSound() {
  sound.setPins(26, 25, 27, 32);
  return sound.begin(I2S_MODE_STD, 16000, I2S_DATA_BIT_WIDTH_32BIT, I2S_SLOT_MODE_STEREO);
}

void beep() {
  for (int i = 0; i < frames; i++) {
    int32_t value = (i % 32 < 16 ? 1 : -1) * 30000000;
    channels[i*2] = channels[i*2+1] = value;
  }
  for (int n = 0; n < 15; n++) sound.write((uint8_t*)channels, sizeof(channels));
}

bool sendQuestion(char* id) {
  auto c = bridgeClient(String(BRIDGE_URL) + "/ask", HTTP_METHOD_POST);
  if (!c) return false;
  esp_http_client_set_header(c, "Content-Type", "application/octet-stream");
  bool ok = esp_http_client_open(c, 128000) == ESP_OK;
  if (ok) {
    beep();
    delay(150);
    sound.end();
    ok = openSound();
  }
  Serial.println(ok ? "Noi cau hoi trong 4 giay..." : "Loi ket noi bridge/I2S");
  for (int n = 0; ok && n < 500; n++) {
    ok = sound.readBytes((char*)channels, sizeof(channels)) == sizeof(channels);
    if (!ok) break;
    for (int i = 0; i < frames; i++) {
      int l = channels[2*i] / 65536, r = channels[2*i+1] / 65536;
      int sample = abs(l) >= abs(r) ? l : r;
      mono[i] = constrain(sample * 4, -32768, 32767);
    }
    size_t sent = 0;
    while (sent < sizeof(mono)) {
      int k = esp_http_client_write(c, (char*)mono + sent, sizeof(mono)-sent);
      if (k <= 0) { ok = false; break; }
      sent += k;
    }
  }
  if (ok) {
    esp_http_client_fetch_headers(c);
    int status = esp_http_client_get_status_code(c);
    Serial.printf("Gui cau hoi HTTP %d\n", status);
    ok = status == 202 && esp_http_client_read_response(c, id, 16) == 16;
  }
  esp_http_client_cleanup(c);
  return ok;
}

int playResult(const char* id) {
  auto c = bridgeClient(String(BRIDGE_URL) + "/result/" + id, HTTP_METHOD_GET);
  if (!c) return -1;
  int status = -1;
  if (esp_http_client_open(c, 0) == ESP_OK) {
    int64_t left = esp_http_client_fetch_headers(c);
    status = esp_http_client_get_status_code(c);
    if (status == 200 && (left <= 0 || left % 2)) status = -1;
    while (status == 200 && left > 0) {
      int need = left < sizeof(mono) ? (int)left : sizeof(mono);
      int got = 0;
      while (got < need) {
        int k = esp_http_client_read(c, (char*)mono + got, need - got);
        if (k <= 0) { status = -1; break; }
        got += k;
      }
      if (status != 200) break;
      for (int i = 0; i < got / 2; i++) channels[2*i] = channels[2*i+1] = (int32_t)mono[i] * 16384;
      if (sound.write((uint8_t*)channels, got*4) != (size_t)got*4) { status = -1; break; }
      left -= got;
    }
  }
  esp_http_client_cleanup(c);
  return status;
}

// Local speaker-dependent keyword spotting. Store spectral features only.
#include <Preferences.h>
#include <math.h>
constexpr int bands = 10, windowSamples = 256, maxFrames = 150;
struct WakePattern { uint16_t count; int8_t feature[maxFrames][bands]; };
float distanceTo(const WakePattern& ref);
static WakePattern examples[3], current;
static Preferences prefs;
static float kernel[bands], taper[windowSamples], samples[windowSamples];
static int32_t inputFrame[windowSamples*2];
static int recordedExamples;
static float noiseRms = 3;

void initWake() {
  for (int b=0;b<bands;b++) kernel[b]=2*cosf(2*PI*240*powf(1.32f,b)/16000);
  for (int i=0;i<windowSamples;i++) taper[i]=0.5f-0.5f*cosf(2*PI*i/(windowSamples-1));
  prefs.begin("dxwake1",false);
  for(int i=0;i<3;i++){
    char key[2]={(char)('a'+i),0};
    if(prefs.getBytesLength(key)!=sizeof(WakePattern) ||
       prefs.getBytes(key,&examples[i],sizeof(WakePattern))!=sizeof(WakePattern) ||
       examples[i].count<24 || examples[i].count>maxFrames) break;
    recordedExamples++;
  }
}

// Approximate the evolving spectral shape instead of matching volume alone.
float extractWakeFrame(int8_t *out) {
  float sum=0, power=0;
  double energy[2]={};
  for(int i=0;i<windowSamples*2;i++){
    float x=inputFrame[i]/65536.0f;
    energy[i%2]+=x*x;
  }
  int channel=energy[1]>energy[0];
  for(int i=0;i<windowSamples;i++){ samples[i]=inputFrame[2*i+channel]/65536.0f; sum+=samples[i]; }
  for(int i=0;i<windowSamples;i++){
    float x=samples[i]-sum/windowSamples;
    power+=x*x;
    samples[i]=x*taper[i];
  }
  float values[bands], mean=0, norm=1;
  for(int b=0;b<bands;b++){
    float a=0,c=0;
    for(float x:samples){ float v=x+kernel[b]*a-c; c=a; a=v; }
    values[b]=log1pf(fmaxf(0,a*a+c*c-kernel[b]*a*c));
    mean+=values[b]/bands;
  }
  for(float x:values) norm+=(x-mean)*(x-mean);
  for(int b=0;b<bands;b++) out[b]=lroundf(100*(values[b]-mean)/sqrtf(norm));
  return sqrtf(power/windowSamples);
}

float distanceTo(const WakePattern& ref) {
  int n=current.count,m=ref.count;
  if(n*2<m || m*2<n) return 1;
  float prev[maxFrames+1],next[maxFrames+1];
  for(int j=0;j<=m;j++)prev[j]=1e6f;
  prev[0]=0;
  for(int i=1;i<=n;i++){
    next[0]=1e6f;
    for(int j=1;j<=m;j++){
      float cost=0;
      for(int b=0;b<bands;b++){
        float d=current.feature[i-1][b]-ref.feature[j-1][b]; cost+=d*d;
      }
      next[j]=cost/20000+fminf(prev[j-1],fminf(prev[j]+0.09f,next[j-1]+0.09f));
    }
    memcpy(prev,next,(m+1)*sizeof(float));
  }
  return prev[m]/max(n,m);
}

bool waitForWake() {
  current.count=0;
  int quiet=0;
  bool tooLong=false;
  Serial.println(recordedExamples<3 ? "Mau giong: noi HELLO BAN OI, roi dung." : "Dang cho: Hello ban oi");
  for(;;){
    if(Serial.available() && Serial.read()=='h'){prefs.clear();recordedExamples=0;return false;}
    if(sound.readBytes((char*)inputFrame,sizeof(inputFrame))!=sizeof(inputFrame)){delay(20);continue;}
    int8_t f[bands];
    float level=extractWakeFrame(f);
    bool loud=level>fmaxf(5,noiseRms*2.6f);
    if(!current.count && !loud){noiseRms=0.98f*noiseRms+0.02f*level;continue;}
    if(current.count<maxFrames){memcpy(current.feature[current.count++],f,bands);}
    else tooLong=true;
    quiet=loud?0:quiet+1;
    if(quiet<18)continue;
    current.count-=18;
    if(!tooLong && current.count>=24){
      if(recordedExamples<3){
        char key[2]={(char)('a'+recordedExamples),0};
        if(prefs.putBytes(key,&current,sizeof(current))==sizeof(current)){
          examples[recordedExamples++]=current;
          Serial.printf("Da luu mau %d/3\n",recordedExamples);
        }
        return false;
      }
      float best=1;
      for(auto &ref:examples)best=fminf(best,distanceTo(ref));
      Serial.printf("Diem khoang cach %.2f (cang nho cang giong)\n",best);
      if(best<0.32f){Serial.println("Da nghe Hello ban oi!");return true;}
    }
    current.count=0;quiet=0;tooLong=false;
  }
}

void voiceTask(void*) {
  if (!openSound()) {
    Serial.println("Loi khoi tao I2S");
    vTaskDelete(nullptr);
    return;
  }
  initWake();
  for (;;) {
    if(!waitForWake()) continue;
    if (WiFi.status() != WL_CONNECTED || time(nullptr) < 1704067200) {
      Serial.println("Dang cho Wi-Fi va dong bo gio");
      continue;
    }
    char id[17] = {};
    if (!sendQuestion(id)) { Serial.println("Gui loi: kiem tra bridge, IP, TLS, RAM."); continue; }
    int status = 202;
    for (int n = 0; n < 90 && status == 202; n++) {
      delay(1500);
      status = playResult(id);
    }
    delay(400);
    sound.end();
    if(!openSound()){Serial.println("Khoi dong lai I2S that bai");vTaskDelete(nullptr);return;}
    Serial.printf("Ket qua chatbot: %d\n", status);
  }
}

void startVoice() {
  if (xTaskCreate(voiceTask, "voice", 12288, nullptr, 1, nullptr) != pdPASS)
    Serial.println("Khong du RAM cho voice");
}

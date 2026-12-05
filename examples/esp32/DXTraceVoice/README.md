<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors -->
<!-- SPDX-License-Identifier: MIT -->

# Trợ lý giọng nói ESP32 qua VPS

Bản này dành cho một thiết bị và một kho. INMP441 thu âm, ESP32 nhận câu đánh thức rồi gửi 4 giây âm thanh qua HTTPS. VPS chuyển giọng nói thành chữ bằng faster-whisper tiny tiếng Việt rồi hỏi trợ lý của kho gắn với khóa thiết bị. Phần đọc câu trả lời dùng edge-tts và gửi tối đa 650 ký tự trả lời tới dịch vụ giọng nói Microsoft. Máy chủ cần Internet để tải mô hình lần đầu và tổng hợp giọng nói. Nếu cấu hình nhà cung cấp chat thì trợ lý dùng cấu hình AI hiện tại của kho.

## Trên VPS Ubuntu, một lần

Từ thư mục `/opt/dx_trace/selfhost` đang có `.env`, chạy trong Bash. Dùng khóa còn hiệu lực của thiết bị thuộc đúng kho muốn tra cứu. Bước này cấp cho người cầm khóa giọng nói khả năng hỏi dữ liệu của kho đó.

```bash
cd /opt/dx_trace/selfhost
umask 077
read -rsp 'Khóa thiết bị DX-TRACE: ' device_key
echo
voice_key=$(openssl rand -hex 32)
device_hash=$(printf %s "$device_key" | sha256sum | cut -d' ' -f1)
printf 'VOICE_DEVICE_KEY=%s\nVOICE_DEVICE_HASH=%s\nVOICE_PAIR_KEY=%s\n' "$device_key" "$device_hash" "$voice_key" > .env.voice
printf 'Khóa giọng nói để điền vào PAIR_KEY: %s\n' "$voice_key"
unset device_key device_hash voice_key
docker compose -p selfhost --env-file .env --env-file .env.voice \
  -f compose.yaml -f compose.ubuntu-edge.yaml -f compose.third-party.yaml \
  -f compose.voice.yaml up -d --build core voice
docker compose -p selfhost logs --tail=30 voice
```

Trong khối tên miền **app.dxtrace.hieuds.com** của Caddy trên VPS, thêm đoạn sau trước `handle` mặc định. Giữ nguyên các route đăng nhập và gửi nhiệt độ.

```caddy
handle_path /voice/* {
    request_body {
        max_size 128KB
    }
    reverse_proxy 127.0.0.1:8184
}
```

```bash
caddy validate --config /etc/caddy/Caddyfile && systemctl reload caddy
curl -s -o /dev/null -w '%{http_code}\n' https://app.dxtrace.hieuds.com/voice/result/test
```

Chờ tải mô hình lần đầu. Mã 403 khi gọi thử thiếu khóa cho biết dịch vụ đã trả lời. Khi cập nhật lại core, dùng cùng hai env-file và bốn file Compose ở trên để duy trì cấu hình giọng nói.

## Nạp ESP32

1. Mở DXTraceVoice.ino trong Arduino IDE. Chọn ESP32 Dev Module, ESP32 Arduino 3.x, thư viện OneWire và DallasTemperature. Điền Wi-Fi của ESP32, mật khẩu, DEVICE_KEY và PAIR_KEY từ bước trên.
2. Giữ nguyên DS18B20 ở G4, mic SD ở G32, ampli DIN ở G27. SCK và BCLK dùng G26, WS và LRCLK dùng G25. Nạp qua USB.
3. Lần đầu, mở Serial Monitor 115200 để xem hướng dẫn. Nói “Hello bạn ơi” ba lần theo từng lời nhắc, có khoảng im lặng giữa các lần. Mẫu được lưu trên bo. Gửi ký tự h trong khi bo đang chờ nếu cần học lại.
4. Gọi “Hello bạn ơi”, ngừng một nhịp, nghe bíp rồi hỏi ngắn trong 4 giây. Thử “Kho có bao nhiêu lô hàng?”. Kiểm tra cả lịch sử nhiệt độ trên web. Để thử độc lập, tắt laptop và cấp nguồn USB cho bo bằng pin dự phòng.
5. HTTP 403 ở /ask thường do PAIR_KEY. Nếu /ask trả 202 rồi /result trả 503, xem log dịch vụ voice và đối chiếu khóa thiết bị, trạng thái thu hồi, quyền truy cập Internet. Nhận câu đánh thức dựa vào mẫu giọng, cần thử trong tiếng ồn thực tế.

Xóa quyền bằng cách dừng dịch vụ voice và bỏ cấu hình VOICE_DEVICE_HASH khỏi core, sau đó tạo lại container core. Giữ .env.voice và sketch đã điền khóa ở nơi riêng tư.

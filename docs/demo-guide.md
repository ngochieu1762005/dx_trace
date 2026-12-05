<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT
DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
-->
# Hai bài demo nghiệm thu

## Cài ứng dụng bảo trì

Dùng bản cài và PATH trong [hướng dẫn build](build-from-source.md). Mở terminal trong thư mục dành cho extension. Với demo loopback, CLI dùng mặc định cổng 8080. Với SSO, đặt `DXTRACE_URL` bằng origin của ứng dụng và cung cấp cookie phiên owner qua biến môi trường `DXTRACE_COOKIE`. Có thể chọn kho thực hành bằng `DXTRACE_AREA=training`.

```sh
dxtrace app init maintenance
dxtrace app validate ./maintenance
dxtrace app install ./maintenance
dxtrace app list
```

Trong đúng kho đã cài gói, vào **Tổng quan → Ứng dụng dùng chung → Cổng bảo trì · Mở ứng dụng**. Có thể mở trực tiếp `/maintenance` và thêm `?area=training` nếu dùng Kho thực hành. Tạo phiếu rồi gửi duyệt. Đăng nhập bằng tài khoản quản lý khác trong cùng workspace để duyệt. Tăng `metadata.version` trong `maintenance/app.yaml` lên `1.1.0` rồi chạy:

```sh
dxtrace app upgrade maintenance
dxtrace app rollback maintenance
dxtrace app uninstall maintenance
```

Để trình diễn hai schema, dùng gói [examples/maintenance](../examples/maintenance/app.yaml) với thư mục hiện tại là `examples`, bỏ bước init. Gỡ app đóng route và ẩn model; cài lại sẽ kiểm tương thích và khôi phục quyền truy cập vào hồ sơ. [Test cô lập hai ứng dụng](../tests/package-lifecycle.test.mjs)

## Từ kiểm định không đạt đến thu hồi

Trên Quality Portal có bật overlay, lập phiếu, gửi thẩm định và dùng người khác từ chối kết quả. Chọn **Cách ly & mở sự cố** cho lô chưa có sự cố mở. Trong hồ sơ đã liên kết, chọn **Tác vụ thu hồi · Flowable**. Người có vai trò phù hợp xác nhận từng bước và ghi lý do. Sau timer, tải lại tác vụ để duyệt quyết định cuối. Nút **Đồng bộ với Flowable** tiếp tục ca đã cách ly khi kết nối gián đoạn.

Dùng stack thử nghiệm và lô tổng hợp. [Workflow CI](../.github/workflows/third-party-core.yml) tạo credential tạm, chạy APISIX, Core, Flowable, PostgreSQL và [kịch bản HTTP](../selfhost/scripts/third-party-smoke.mjs). Tại mỗi bước giữ mã incident, instance và mã lô.

| Thao tác | Kết quả cần quan sát |
| --- | --- |
| POST /api/quality-recalls/start với lot, reason, severity và Idempotency-Key | Core cách ly lô, khởi chạy Flowable và trả về incident, workflow.id và tasks |
| POST /api/shipments cho chính lô đó | HTTP 409; trạng thái tồn vẫn quarantine |
| Duyệt trực tiếp /api/incidents/{id}/approve hoặc tự duyệt task | HTTP 409 hoặc 403; lô vẫn bị giữ |
| POST /api/quality-recalls/{incident}/complete với taskId, approved và reason | Hai bước inventory, quality hội tụ; sau timer xuất hiện approval |
| Quản lý khác người báo cáo hoàn tất approval | Flowable kết thúc accepted; API state hiển thị recall và audit-ledger/verify trả valid |
| Engine hoặc kết nối bị gián đoạn | Xem GET /api/quality-recalls/{incident}; POST cùng đường dẫn với /sync để gắn hoặc chiếu lại kết quả. Nếu chưa có instance, GET trả workflow null. Dùng lại idempotency key của báo cáo để tìm ca sau mất phản hồi. |

Nếu đã gửi start nhưng chưa biết kết quả, adapter tra lịch sử bằng tenant và business key. Khi engine không có bằng chứng xác định, hệ thống giữ lô cách ly và trả 409 để người vận hành đối chiếu. Chụp bằng chứng với dữ liệu tổng hợp. CI kiểm chính sách tại mạng nội bộ rồi chạy [hai lượt đăng nhập Keycloak qua HTTPS](../selfhost/scripts/sso-smoke.py) trên realm tạm để mở cả ba portal. Nghiệm thu [SSO trên VPS](ACCEPTANCE-2026.md) dùng tài khoản thuộc hệ thống triển khai thực tế.

## Quét tem và xử lý cảnh báo nhiệt độ

Trong kho thực hành, chọn một lô còn hạn và khả dụng. Giao trước 50 đơn vị đến một điểm nhận. Đăng ký một đầu dò cho lô, nạp [chương trình ESP32](../examples/esp32/dxtrace_wifi/dxtrace_wifi.ino) bằng Arduino IDE với OneWire, DallasTemperature và board ESP32. Điền mạng Wi-Fi 2,4 GHz và khóa của riêng thiết bị trên máy dùng để nạp. Dây DATA nối GPIO4. Đợi đồng bộ giờ và xác nhận một số đo trong ngưỡng trước khi diễn tập.

1. Trong Truy xuất, tải tem mới. Dùng điện thoại đã đăng nhập đúng kho quét QR. Tem cũ vẫn đọc được bằng máy quét trong ứng dụng.
2. Theo dõi ba lần đo của cùng đầu dò. Sau ba mẫu liên tiếp ngoài ngưỡng trong 10 phút, kiểm tra hồ sơ sự cố và trạng thái lô. Luồng kiểm tra API chặn xuất có trong bài test domain.
3. Sau khi quản lý duyệt thu hồi, ghi nhận trả 7 đơn vị trên phiếu đã giao. Đối chiếu 43 đơn vị còn tại điểm nhận trong hồ sơ trên máy thứ hai và hỏi trợ lý về mã lô đó.
4. Trong phần bằng chứng, xuất quyết định cách ly. Dùng CLI kiểm tra tệp với khóa công khai tin cậy hoặc checksum manifest đã giữ riêng. Số đo tạo quyết định được lưu tại thời điểm cách ly.
5. Sau khi đồng bộ giờ, ngắt điểm phát Wi-Fi khoảng 30 giây, giữ nguồn cho ESP32 rồi bật lại. Trong lịch sử kiểm tra các mốc đo cách nhau khoảng 5 giây từ lúc ngoại tuyến. Bộ đệm RAM có 120 vị trí; mất nguồn sẽ mất các mẫu chưa gửi. Máy chủ chỉ nhận số đo trong 10 phút. Mở Serial Monitor 115200 để xem kết quả gửi từng mẫu.

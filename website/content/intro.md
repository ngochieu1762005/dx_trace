<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT
DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
-->
# Tài liệu DX-TRACE

DX-TRACE là nền tảng nguồn mở cho vận hành kho, truy xuất thực phẩm, kiểm định và điều phối thu hồi. Giao diện kho, Quality Portal và các ứng dụng AppKit dùng chung Headless Core để kiểm tra danh tính, quyền truy cập, dữ liệu và quy trình.

![Kiến trúc DX-TRACE](../../docs/assets/architecture-current.svg)

## Phát hành và hồ sơ OLP 2026

[Gói phát hành v0.3.2](https://github.com/ngochieu1762005/dx_trace/releases/tag/v0.3.2) · [Hồ sơ OLP](https://dxtrace.hieuds.com/olp/) · [Kịch bản trình diễn](../../docs/DEMO.md) · [Nghiệm thu](acceptance.vi.md) · [Đối chiếu sáu tiêu chí PoF](../../docs/olp-compliance.md)

## Bắt đầu khám phá

- [Bắt đầu nhanh](quickstart.md) — chạy demo cục bộ.
- [Headless Core](../../docs/HEADLESS-CORE.md) — hiểu kiến trúc và ranh giới tin cậy.
- [AppKit v2](../../docs/APPLICATION-BUNDLES.md) — đóng gói và cài đồng thời nhiều mô hình.
- [HTTP API](../../docs/API.md) — tích hợp ứng dụng.
- [Triển khai Docker](../../selfhost/README.md) — vận hành thực tế.

## Năng lực nền tảng

| Thành phần | Chức năng |
| --- | --- |
| Identity | Keycloak và OAuth2 Proxy |
| API Gateway | Apache APISIX, chính sách truy cập và cách ly Core |
| Headless Core | Nghiệp vụ, dữ liệu, quyền và audit |
| AppKit | Biểu mẫu khai báo, workflow và gói nghiệp vụ |
| Thực thi quy trình | Bộ thực thi tích hợp cho kho và AppKit, kèm Flowable OSS tùy chọn cho luồng được cấu hình |
| Quản trị dữ liệu | Danh mục mô hình, truy vết số đo và bản xuất dữ liệu lạnh có mã băm SHA-256 |
| Quality Portal | Ứng dụng kiểm định độc lập |

## Phiên bản và minh chứng

| Phiên bản | Phạm vi |
| --- | --- |
| **v0.3.2** | Bản phát hành công khai để dựng lại và đối chiếu minh chứng. Kho thực hành có 18 SOP khi khởi tạo. |
| **Nhánh `main`** | Kho thực hành có 18 SOP khi khởi tạo. Có in hồ sơ A4, nhập văn bản từ PDF/DOCX, OCR ảnh và sửa/xóa SOP theo quyền. Overlay thoại ESP32 cần cấu hình riêng. |
| **Bản đang chạy trên VPS** | Xác nhận tag hoặc commit đã triển khai trong biên bản; mã phiên bản ở lề trái chỉ nhận diện bản dựng tài liệu. Nghiệm thu SSO, phân quyền, cách ly kho và phục hồi trên đúng môi trường. |

Core lưu dữ liệu nghiệp vụ bằng SQLite WAL. Công cụ PostgreSQL phục vụ diễn tập chuyển dữ liệu ngoại tuyến. Compose dùng APISIX làm cổng API mặc định, còn Flowable thực thi các quy trình đã cấu hình khi bật overlay. Xem [bản đồ kiến trúc](architecture-map.md), [ma trận minh chứng](../../docs/EVIDENCE.md) và [lịch sử phát hành](../../docs/releases/README.md).

## Giấy phép

MIT · DX-TRACE contributors. [Đóng góp](../../CONTRIBUTING.md) · [Bảo mật](../../SECURITY.md).

## Tìm đúng hướng dẫn

| Việc cần làm | Bắt đầu từ đâu | Dấu hiệu hoàn tất |
| --- | --- | --- |
| Hiểu dự án qua một lô cụ thể | [HDPI trong vận hành kho](hdpi.md) | Giải thích được vì sao hàng đang giữ và hàng đã giao phải xử lý khác nhau. |
| Đưa một lô vào kho | [Nhập và giao lô](warehouse-guide.md) | Tra lại được đúng nhà cung cấp và điểm nhận bằng mã lô. |
| Nối thiết bị | [Gửi số đo](sensor-guide.md) | Một lần gửi lại cùng mẫu chỉ tương ứng với một phép đo. |
| Viết ứng dụng dùng chung Core | [Tạo mô hình](app-tutorial.md) và [quy ước API](api-auth.md) | Một người lập phiếu, người có quyền xử lý và lịch sử ghi đúng tác nhân. |
| Bàn giao máy chủ | [Kiểm tra triển khai](deployment-checklist.md) và [phục hồi](backup-restore.md) | Đăng nhập được từ trình duyệt và đọc lại được hồ sơ từ bản phục hồi riêng. |

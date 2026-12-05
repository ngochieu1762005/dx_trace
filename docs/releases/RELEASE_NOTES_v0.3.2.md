<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT
DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
-->
# DX-TRACE v0.3.2

- In hồ sơ truy xuất lô A4 hoặc lưu PDF, kèm mã QR và bảng phân phối theo điểm nhận.
- Nhập nội dung SOP từ PDF có lớp chữ, DOCX hoặc ảnh bằng OCR tiếng Việt và tiếng Anh trên trình duyệt. Chủ kho và quản lý có thể sửa hoặc xóa tài liệu theo quyền.
- Kho thực hành có 18 SOP khi khởi tạo. Quản lý kho xem được thành viên đang chờ đăng nhập lần đầu.
- Giao diện kho có lối vào Quality Portal và Cổng bảo trì. Trang giới thiệu song ngữ có sơ đồ Headless Core và diễn giải kịch bản thu hồi lô SUA-005.
- Mẫu trợ lý thoại ESP32 chạy qua dịch vụ VPS tùy chọn. Phần nhận câu đánh thức và phát âm thanh cần kiểm tra trên thiết bị thật.

## Tải và kiểm tra

Tải gói mã nguồn `DX-TRACE-v0.3.2.tar.gz` cùng các tệp trong `SHA256SUMS` từ [GitHub Releases](https://github.com/ngochieu1762005/dx_trace/releases/tag/v0.3.2). Chạy `sha256sum -c SHA256SUMS` trong thư mục tải xuống. SDK đi kèm giữ phiên bản `0.2.0`. Gói bằng chứng đi kèm sử dụng dữ liệu mô phỏng.

[English release notes](../en/release-v0.3.2.md) · [Hướng dẫn dựng từ nguồn](../build-from-source.md) · [Kịch bản trình diễn](../DEMO.md)

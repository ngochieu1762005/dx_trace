<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT
DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
-->
# DX-TRACE v0.3.0 · Kho vận hành và trợ lý nghiệp vụ

- Kho thực hành có 64 lô và 184 phiếu giao nhận. Dùng lô SUA-005 để đối chiếu lượng đã giao, đã nhận trả và còn phải thu hồi.
- Trang tổng quan hiển thị nhịp giao nhận và các lô ưu tiên xuất. Hồ sơ truy xuất liên kết với đối tác, thiết bị và sự cố. Kho thực hành nằm sau đăng nhập trên VPS.
- Trợ lý tra cứu lô, phiếu giao nhận, sự cố, đối tác, thiết bị và nhật ký trong kho đang mở. Câu hỏi về hạn dùng dùng trực tiếp ngày hết hạn của lô. Có thể cấu hình OpenRouter hoặc Groq cho phần diễn giải.
- Gói phát hành gồm mã nguồn, SDK, SBOM, SHA256SUMS, nhật ký cài đặt ngoài thư mục nguồn và gói bằng chứng mô phỏng kèm khóa kiểm tra.

## Verify the release

Download the assets from the v0.3.0 release into one directory and run `sha256sum -c SHA256SUMS`. Extract the source archive and follow the README to start the training workspace. The evidence sample is synthetic.

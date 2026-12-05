<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT
DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
-->
# Danh mục dữ liệu

## Kiểm tra danh mục

Người dùng đã đăng nhập có thể gọi `GET /api/catalog` để xem mô hình mình được đọc trong kho hiện tại. Mỗi mục mô tả kiểu trường, ràng buộc, trạng thái quy trình và ánh xạ dữ liệu đã khai báo. Để xem danh mục và OpenAPI của ứng dụng mẫu từ mã nguồn, chạy:

```sh
node tools/dxtrace.mjs catalog examples/maintenance/app.json
node tools/dxtrace.mjs openapi examples/maintenance/app.json
node --test tests/platform-assurance.test.mjs
```

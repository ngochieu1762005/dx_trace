<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT
DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
-->
# Nghiệm thu bản triển khai OLP 2026

[Hướng dẫn nghiệm thu](../website/content/acceptance.vi.md) · [English](en/acceptance.md) · [Trình diễn](DEMO.md) · [Ma trận minh chứng](EVIDENCE.md)

Ghi tag, mã commit, thời gian và môi trường cho từng kết quả. Dùng dữ liệu tổng hợp và báo cáo đã bỏ thông tin nhận dạng, thông tin phiên đăng nhập và cấu hình chứa bí mật.

## Nguồn và bản cài

Tải [bản v0.3.2](https://github.com/ngochieu1762005/dx_trace/releases/tag/v0.3.2) cùng SHA256SUMS và đối chiếu với [nhật ký cài sạch của bản này](https://github.com/ngochieu1762005/dx_trace/releases/download/v0.3.2/clean-install.log).

Tải [bản phát hành v0.3.0](https://github.com/ngochieu1762005/dx_trace/releases/tag/v0.3.0), chạy `sha256sum -c SHA256SUMS` rồi làm theo [hướng dẫn dựng từ nguồn](build-from-source.md). [Lần chạy phát hành](https://github.com/ngochieu1762005/dx_trace/actions/runs/46384604198) và [CI cùng commit](https://github.com/ngochieu1762005/dx_trace/actions/runs/46384565220) kiểm tra commit `ee110b36a764267885ab119c4ac754e43cb6d4c5` trong môi trường CI.

## Kiểm tra trên bản triển khai

| Nội dung | Cách kiểm tra | Tiêu chí đạt |
| --- | --- | --- |
| HTTPS và SSO | Dùng hai tài khoản Keycloak thử nghiệm. Mỗi tài khoản mở Trace Portal và Quality Portal trong cùng phiên trình duyệt | Đúng issuer, đúng người dùng, đúng kho. Truy cập ẩn danh được chuyển đến đăng nhập hoặc bị từ chối |
| Phân quyền | Thành viên thử lập kế hoạch cài AppKit. Người lập phiếu thử tự duyệt rồi chuyển cho người duyệt khác | Thao tác vượt quyền bị từ chối. Người có quyền thực hiện được bước tương ứng |
| Cách ly tenant | Tạo phiếu có nhãn riêng trong hai kho thử. Dùng mỗi tài khoản tra cả hai nhãn | Mỗi tài khoản chỉ thấy hồ sơ của kho được cấp quyền |
| AppKit và SDK | [Cài Maintenance](demo-guide.md) từ CLI rồi chạy ứng dụng khách dùng [API v2 và SDK](EXTERNAL-API-V2.md) | Route mở đúng phiên bản. SDK chỉ đọc hoặc ghi trong phạm vi mô hình được cấp |
| Phục hồi | Khôi phục kho và danh tính theo [hướng dẫn vận hành](../selfhost/OPERATIONS.md) trong môi trường cô lập | Đăng nhập thành công, mở được hồ sơ mẫu và đối chiếu được dữ liệu |
| Độ trễ HTTPS | Đo đọc API qua gateway theo [phương pháp benchmark](BENCHMARK.md) | Báo số yêu cầu, lỗi, p50 và p95 cùng cấu hình và thời điểm đo |

[Phương pháp kiểm SSO và phân quyền](GATEWAY-AND-SSO.md) · [Kiểm chữ ký quyết định](BUSINESS-DECISION-PROOF.md) · [Đối chiếu PoF](olp-compliance.md)

## Mẫu ghi kết quả

| Kịch bản | Môi trường | Tag hoặc Git SHA | Thời gian UTC | Kết quả quan sát | Minh chứng |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT
DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
-->
# Hướng dẫn trình diễn và kiểm chứng

[Trang chủ tài liệu](README.md) · [English](en/demo.md) · [Ma trận minh chứng](EVIDENCE.md) · [Kiểm thử](TESTING.md)

Kịch bản dành cho người lần đầu xem DX-TRACE, dự kiến 12–15 phút. Thực hiện trong **Kho thực hành**. Thao tác vẫn được lưu, vì vậy số liệu có thể khác bộ mẫu ban đầu; không reset dữ liệu đang dùng chỉ để khớp kịch bản.

## Chuẩn bị

1. Dùng [bản phát hành v0.3.2](https://github.com/ngochieu1762005/dx_trace/releases/tag/v0.3.2). Với bản sao Git, chạy `git rev-parse HEAD` và đối chiếu với `git rev-list -n 1 v0.3.2`. Với gói tải về, đối chiếu `sha256sum -c SHA256SUMS`.
2. Chạy theo [README](../README.md#quick-setup). Demo cục bộ có danh tính owner, không cần Keycloak và không chứng minh SSO.
3. Nếu trình diễn SSO/quyền, dùng bản Docker đã cấu hình và tài khoản thực của ít nhất hai vai trò. Không đưa mật khẩu vào slide hoặc repository.
4. Kiểm tra camera/HTTPS trước buổi trình diễn. Chuẩn bị ảnh QR do chính hệ thống tạo để có phương án thay thế.

## Luồng chính

| Thời lượng | Thao tác | Kết quả cần chỉ ra |
| --- | --- | --- |
| 1 phút | Mở Tổng quan, xác nhận Kho thực hành | Cảnh báo gắn với lô/sự cố, dữ liệu riêng với Kho vận hành |
| 2 phút | Mở Lô hàng, lọc hạn dùng và xem tồn; thử tra mã sản phẩm | Barcode hỗ trợ nhập nhanh, người nhập kiểm lại thông tin và bổ sung dữ liệu riêng của lô |
| 2 phút | Mở Truy xuất, tạo tem QR cho lô đang có và quét lại | Đúng lô, đúng lịch sử giao nhận; mã sản phẩm có thể khớp nhiều lô |
| 4 phút | Mở sự cố SUA-005, xem điểm đã nhận/đã trả/phiếu chưa giao | Hàng cần thu hồi và hàng giữ trong kho được đối soát riêng; các bước xử lý có quyền |
| 2 phút | Dùng hai vai trò phù hợp trên bản SSO, xem đề xuất và nhật ký | Người dùng chỉ thực hiện hành động được cấp quyền; thao tác có người và thời gian |
| 3 phút | Vào Nghiệp vụ mở rộng, cài manifest bảo trì hoặc mua sắm | Plan trước install, biểu mẫu sinh từ mô hình, quy trình dùng chung Core |
| 1 phút | Trình bày kiến trúc và giới hạn | Core độc lập, dữ liệu tự lưu; BPMN là tập con, không có HA mặc định |

Mẫu AppKit nằm tại [bảo trì](../examples/maintenance/app.json) và [mua sắm](../examples/purchase/app.json). Không cài lại định nghĩa lên mô hình có hồ sơ đang chạy mà bỏ qua cảnh báo kế hoạch. Quy tắc `differentActor` cần người duyệt khác người tạo; một tài khoản owner không thay thế được minh chứng hai người.

## Khám phá kho mẫu mở rộng

Khi khởi tạo, v0.3.2 có 64 lô, 184 phiếu giao nhận, 22 đối tác, 17 đầu dò và 344 số đo. Bản v0.3.2 dùng bộ dữ liệu phiên bản 4 với 18 SOP. Ngày nhập, hạn dùng và bàn giao được tính từ ngày tạo bộ mẫu. Khi nâng cấp kho đã dùng, hệ thống giữ thao tác của người dùng.

Trên `main`, bộ dữ liệu phiên bản 5 bổ sung 7 lô và 30 phiếu xuất mẫu rải trong 7 ngày UTC tính đến lần đầu khởi tạo hoặc nâng cấp. Mở **Tổng quan → Nhịp giao nhận** và **Giao nhận** để xem cùng bộ phiếu. Khi mới khởi tạo, tổng số là 71 lô và 214 phiếu giao nhận.

| Mở hồ sơ | Thao tác diễn tập |
| --- | --- |
| **DAU-101 · Dâu tây Đà Lạt** | Trong Thiết bị, xem ba lần đo cuối vượt 6 °C. Mở hồ sơ lô để đối chiếu trạng thái cách ly và điểm nhận. |
| **SUA-005 · Sữa chua dâu** | Trong Sự cố & thu hồi, kiểm tra 33 hộp còn phải thu và phiếu giữ 12 hộp. |
| **TOM-102 · Tôm sú đông lạnh** | Xem hai điểm đã trả đủ, phiếu chưa giao đã hủy và hồ sơ đã đóng. Lô vẫn bị chặn xuất. |
| **TRA-101 đến TRA-104 · Trà xanh sao khô** | Tìm mã vạch nội bộ của một lô trong mục Lô hàng để xem cả bốn đợt nhập. So sánh hạn dùng trước khi chọn lô xuất. |

Trong Tổng quan, chọn **Mở hướng dẫn diễn tập** để đến ba hồ sơ đầu. Biểu đồ giao nhận đếm số phiếu được lập theo ngày UTC. Danh sách ưu tiên xuất chỉ lấy các lô đang hoạt động, còn hàng và còn hạn.

## Hồ sơ mẫu trong Nghiệp vụ mở rộng

Trong **Kho thực hành → Nghiệp vụ mở rộng**, chủ kho và quản lý có thể mở sẵn năm mô hình với 15 hồ sơ. Ví dụ, `DEMO-OPS-M001` là yêu cầu bảo trì quá hạn, `DEMO-OPS-P002` là đề nghị mua sắm đã chuyển cấp và `DEMO-OPS-S002` có hai nhánh xử lý sau bước tiếp nhận. Hồ sơ sử dụng tài khoản giả lập. Có thể duyệt phiếu bảo trì bằng tài khoản có quyền để thấy trạng thái thay đổi.

## Minh chứng ứng dụng triển khai độc lập

Mở `/apps/quality/` khi đã triển khai service `quality-portal` sau lớp đăng nhập. Chủ không gian cài ứng dụng từ manifest; nhân viên nhập phiếu, gửi thẩm định; tài khoản người tạo bị chặn tự phê duyệt và tài khoản quản lý **khác người** duyệt được. Đối chiếu hồ sơ trong **Nghiệp vụ mở rộng**, trên môi trường thử cô lập có thể dừng riêng giao diện thứ hai và xác nhận Core vẫn trả API thành công. [Từng bước](QUALITY-PORTAL.md).

Nếu chỉ chạy `npm run demo` cục bộ, chưa có service thứ hai và không được tuyên bố đã kiểm SSO. Các lệnh kiểm tự động chạy trên loopback dùng identity giả lập có chủ đích; cần trình diễn Keycloak bằng tài khoản thật khi báo cáo.

## Kiểm chứng quyết định và gói bảo trì

Từ [hồ sơ dự thi](https://dxtrace.hieuds.com/olp/), mở trang kiểm chữ ký. Kiểm gói mẫu v0.3.0 để thấy chữ ký Ed25519 hợp lệ và 6/6 tệp khớp SHA-256. Chọn kiểm bản mẫu đã sửa và chỉ ra tệp `decision.json` sai mã băm. Gói này chứa dữ liệu tổng hợp.

Trên bản cài v0.3.2, dùng [kịch bản AppKit CLI](demo-guide.md) để cài gói bảo trì, mở `/maintenance` và đối chiếu phiên bản bằng `dxtrace app list`. SDK JavaScript dùng để đọc hoặc ghi hồ sơ qua API khi ứng dụng có quyền.

## Đối soát bộ mẫu

Ở trạng thái mẫu ban đầu, SUA-005 có Long Biên nhận 30, trả 17; Tây Hồ nhận 20, chưa trả; Thanh Xuân giữ phiếu 12 chưa giao. Còn cần nhận trả **33 hộp** và xử lý riêng phiếu 12 hộp chưa giao. Luôn đọc số hiện tại trên giao diện trước khi trình bày.

![Hồ sơ thu hồi SUA-005 có số lượng đã giao, đã nhận trả, còn phải thu và phiếu chưa giao](assets/dxtrace-recall.webp)

Ảnh chụp từ Kho thực hành trên `main`.

## Thư viện SOP

Trong **Kho thực hành → Tài liệu**, tìm SOP theo tiêu đề, mã hoặc nội dung. Mở quy trình cách ly, đối chiếu bảng theo điểm nhận với hồ sơ SUA-005, rồi thử nhập tài liệu PDF, DOCX hoặc ảnh trên `main`.

![Kho tài liệu với SOP cách ly, nhập kho, xuất theo hạn dùng và đối soát](assets/dxtrace-documents.webp)

## Khi dịch vụ ngoài không sẵn sàng

- Tra sản phẩm thất bại: nhập thủ công; không tuyên bố API đã trả kết quả.
- Camera không được cấp quyền: dùng ảnh hoặc nhập mã; ghi rõ đây là phương án thay thế.
- Không bật Groq / OpenRouter: minh họa trợ lý cục bộ, không gọi là câu trả lời của LLM.

## Biên bản sau trình diễn

Ghi commit, ngày, môi trường, vai trò, kịch bản đạt/chưa đạt và lỗi thực tế. Không ghi cookie, token, mật khẩu hoặc dữ liệu cá nhân. CI, demo và thử nghiệm vận hành là ba loại bằng chứng khác nhau; xem [EVIDENCE](EVIDENCE.md).

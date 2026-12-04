<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT
DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
-->
# Đối chiếu PoF · OLP PMNM 2026

Mốc điểm lấy từ [thể lệ VFOSSA 2026, mục I](https://vfossa.vn/tin-tuc/the-le-olp-phan-mem-nguon-mo-nam-2026-760.html). Dùng bảng theo đúng tag nộp thi. CI trên nhánh phát triển chỉ chứng minh commit được kiểm thử. Điểm do BGK xác định.

| Mục | Điểm tối đa | Bằng chứng trực tiếp | Cách đối chiếu khi nộp |
| --- | ---: | --- | --- |
| 1. Quản lý mã nguồn | 5 | [Kho công khai](https://github.com/ngochieu1762005/dx_trace), [lịch sử commit](https://github.com/ngochieu1762005/dx_trace/commits/main/), [pull requests](https://github.com/ngochieu1762005/dx_trace/pulls) | Mở ẩn danh, xem file và lịch sử cộng tác. |
| 2. Giấy phép | 10 | [MIT toàn văn](../LICENSE), [mục đích và thông báo](../NOTICE), [SPDX theo tệp](../lib/app-package.mjs), [REUSE](../REUSE.toml), [tài sản bên thứ ba](../THIRD_PARTY_NOTICES.md) | Chạy reuse lint trên tag. Đối chiếu [nguồn icon Devicon và ký hiệu tự vẽ](assets/LOGOS.md), thông báo MIT và bản OFL đi kèm font. |
| 3. Release phiên bản trước hạn | 5 | [Danh sách release](https://github.com/ngochieu1762005/dx_trace/releases), [Bản phát hành v0.3.1](https://github.com/ngochieu1762005/dx_trace/releases/tag/v0.3.1), [tạo tar.gz và SHA256SUMS](../.github/workflows/release.yml) | Đối chiếu tag, thời gian, checksum và nội dung source archive. Đối chiếu thêm tarball SDK và log cài đặt sạch. |
| 4. Cấu hình, dịch và chạy ngoài source | 10 | [Hướng dẫn Linux](build-from-source.md), [cài từ nguồn](../scripts/clean-install.sh), [test chính archive](../scripts/verify-release.sh), [lịch sử release CI](https://github.com/ngochieu1762005/dx_trace/actions/workflows/release.yml) | Mở log của đúng SHA. Script build bằng Node/pnpm/Vite, xóa nguồn giải nén rồi chạy web, API và CLI trên bản cài. |
| 5. Quản lý phụ thuộc | 10 | [Lockfile](../pnpm-lock.yaml), [phạm vi và giấy phép](dependency-licenses.md), [kiểm SBOM SPDX](../tools/validate-sbom.mjs), [Dockerfile](../selfhost/Dockerfile) | Đối chiếu SBOM ở release với tag, dependency hệ thống, nguồn upstream và nội dung tar.gz. |
| 6. Tài liệu và giao tiếp | 10 | [README](../README.md), [hướng dẫn demo](demo-guide.md), [CHANGELOG](../CHANGELOG.md), [Issues](https://github.com/ngochieu1762005/dx_trace/issues), [mẫu báo lỗi](../.github/ISSUE_TEMPLATE/bug_report.md), [đóng góp](../CONTRIBUTING.md) | Chạy lại hướng dẫn, mở bug tracker và kiểm changelog tương ứng từng phiên bản. |

Chỉ tự xác nhận một hàng sau khi kiểm đủ các điều kiện trên bản nộp. Lưu URL run, Git SHA, checksum, ngày kiểm và kết quả vào hồ sơ nghiệm thu. [Checklist vận hành và SSO](ACCEPTANCE-2026.md)

## Kiểm tra bản phát hành v0.3.1

Tải [gói v0.3.1](https://github.com/ngochieu1762005/dx_trace/releases/tag/v0.3.1) và đối chiếu SHA-256. [Nhật ký cài đặt của v0.3.1](https://github.com/ngochieu1762005/dx_trace/releases/download/v0.3.1/clean-install.log) ghi kết quả chạy ngoài thư mục nguồn. Mục dưới ghi các lần chạy của v0.3.0.

## Bằng chứng trên bản phát hành v0.3.0

[Tag v0.3.0](https://github.com/ngochieu1762005/dx_trace/releases/tag/v0.3.0) trỏ tới commit `ee110b36a764267885ab119c4ac754e43cb6d4c5`. [Quy trình phát hành](https://github.com/ngochieu1762005/dx_trace/actions/runs/46384604198) ghi kết quả đóng gói, kiểm tra checksum, cài ngoài thư mục nguồn và chạy kiểm thử tích hợp. [CI cùng commit](https://github.com/ngochieu1762005/dx_trace/actions/runs/46384565220) ghi kết quả kiểm mã nguồn, giấy phép, phụ thuộc và container. Có thể kiểm lại nhật ký cài sạch và SBOM bằng các tệp đính kèm của release.

[Hướng dẫn trình diễn](DEMO.md) · [Cổng hồ sơ OLP](https://dxtrace.hieuds.com/olp/) · [Nghiệm thu triển khai](../website/content/acceptance.vi.md)

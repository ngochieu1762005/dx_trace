<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT
DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
-->

# DX-TRACE

**Nền tảng DX-OS Open-Core cho truy xuất nguồn gốc, vận hành kho và kiểm chứng quyết định nghiệp vụ.** Giao diện kho, cổng kiểm định và các ứng dụng AppKit dùng chung danh tính, dữ liệu, quyền truy cập và quy trình trên Headless Core.

[![CI](https://github.com/ngochieu1762005/dx_trace/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ngochieu1762005/dx_trace/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/ngochieu1762005/dx_trace?label=release&color=1769e0)](https://github.com/ngochieu1762005/dx_trace/releases)
[![License MIT](https://img.shields.io/badge/license-MIT-21834d)](LICENSE)

[English](README.en.md) · [Ứng dụng](https://app.dxtrace.hieuds.com/) · [Tài liệu](https://dxtrace.hieuds.com/docs/) · [Hồ sơ OLP](https://dxtrace.hieuds.com/olp/) · [Cài đặt nhanh](#quick-setup) · [Kiến trúc](#architecture)

<a id="introduction"></a>
<a id="features"></a>

## Một lô hàng đi qua DX-TRACE như thế nào?

Nhập lô và tạo tem QR. Khi hàng đã được phân phối, dữ liệu đầu dò hoặc phiếu kiểm định có thể dẫn tới cách ly. Người có quyền phê duyệt thu hồi, đối chiếu hàng đã giao và đã nhận trả ở từng điểm nhận, rồi xuất hồ sơ kiểm chứng quyết định.

[![Tổng quan Kho thực hành, nhịp giao nhận, ưu tiên xuất và cảnh báo thu hồi](docs/assets/dxtrace-overview.webp)](docs/DEMO.md)

<a id="applications"></a>

| Truy xuất lô | Đối soát thu hồi |
| --- | --- |
| [![Hồ sơ SUA-005, ngưỡng bảo quản và số đo đầu dò](docs/assets/dxtrace-trace.webp)](docs/assets/dxtrace-trace.webp) | [![Số lượng đã giao, đã nhận trả và còn phải thu của SUA-005](docs/assets/dxtrace-recall.webp)](docs/assets/dxtrace-recall.webp) |
| Xem nguồn gốc, số đo, phiếu giao nhận và in hồ sơ A4. | Theo dõi hàng còn tại từng điểm nhận và phiếu giữ hàng chưa giao. |
| **Quality Portal** | **Nghiệp vụ mở rộng** |
| [![Cổng kiểm định với danh sách phiếu và biểu mẫu tạo phiếu](docs/assets/dxtrace-quality.webp)](docs/assets/dxtrace-quality.webp) | [![Hồ sơ bảo trì mẫu trong Nghiệp vụ mở rộng](docs/assets/dxtrace-operations.webp)](docs/assets/dxtrace-operations.webp) |
| Lập phiếu kiểm định và chuyển cho người có quyền thẩm định. | Cài mô hình bảo trì, mua sắm và các quy trình khai báo qua AppKit. |

Ảnh chụp từ **Kho thực hành** trên `main` với dữ liệu tổng hợp. Xem [kịch bản diễn tập SUA-005](docs/DEMO.md) và [thư viện SOP mẫu](docs/DEMO.md#thư-viện-sop).

<a id="quick-setup"></a>
<a id="requirements"></a>

## Cài đặt nhanh

Cần **Node.js 24**, Git và trình duyệt hiện đại. Các lệnh sau chạy bản phát hành **v0.3.1**. Để xem các thay đổi mới hơn, bỏ lệnh `git switch` và ghi lại SHA của checkout khi báo lỗi hoặc trình diễn.

```bash
git clone https://github.com/ngochieu1762005/dx_trace.git
cd dx_trace
git switch --detach v0.3.1
npx --yes pnpm@11.25.0 install --frozen-lockfile
npm run demo
```

Mở [Kho thực hành](http://127.0.0.1:8080/?area=training#overview). Demo chạy trên loopback với tài khoản chủ kho giả lập. Dùng [Docker Compose](selfhost/README.md) để nghiệm thu Keycloak, APISIX và Core tách tiến trình. Nếu Ubuntu đã dùng Caddy trên máy chủ, xem [cấu hình Ubuntu](selfhost/DEPLOY_SAAS_UBUNTU.md).

<a id="architecture"></a>
<a id="technologies"></a>

## Kiến trúc

[![Sơ đồ triển khai DX-TRACE với Caddy, APISIX, ứng dụng, thiết bị IoT và Headless Core](docs/assets/architecture-current.svg)](website/content/architecture-map.md)

### Headless Core

[![Sơ đồ Headless Core từ cổng API đến phân quyền, workflow, Evidence và lưu trữ](docs/assets/headless-core.svg)](docs/HEADLESS-CORE.md)

Keycloak và OAuth2 Proxy xác thực phiên. App chuyển yêu cầu qua APISIX. Core chỉ nhận API từ mạng riêng, xác định workspace và kiểm quyền trước khi xử lý. Core sở hữu SQLite WAL và kho tệp theo workspace. AppKit cung cấp mô hình và luồng nghiệp vụ khai báo, còn overlay Flowable phục vụ các quy trình BPMN được tích hợp.

| Năng lực H-P-D-I | Minh họa trong DX-TRACE |
| --- | --- |
| **H · Con người** | Đăng nhập một lần, phân vai, giao việc và thao tác hiện trường bằng QR. |
| **P · Quy trình** | SOP, kiểm định, cách ly, duyệt thu hồi và đối soát; AppKit dùng lại các quy tắc quy trình. |
| **D · Dữ liệu** | Số đo gắn với lô, bảng điều hành, lịch sử sự kiện và nguồn dữ liệu đầu vào của quyết định. |
| **I · Trí tuệ** | Phát hiện vượt ngưỡng bằng quy tắc, tính phạm vi thu hồi, OCR và trợ lý tra cứu. Sinh văn bản bằng LLM là tùy chọn. |

[Bản đồ Headless Core](docs/HEADLESS-CORE.md) · [Đối chiếu yêu cầu đề thi](REQUIREMENTS.md) · [Bốn nguyên lý DX-OS và phạm vi triển khai](docs/DXOS-GOVERNANCE.md) · [API v2 và SDK](docs/EXTERNAL-API-V2.md)

<a id="detailed-setup"></a>

## Hồ sơ đánh giá OLP PMNM 2026

| Nội dung đối chiếu | Minh chứng |
| --- | --- |
| Kho công khai, giấy phép theo tệp và cách duy trì dự án | [MIT](LICENSE), [REUSE](REUSE.toml), [thông báo bên thứ ba](THIRD_PARTY_NOTICES.md), [changelog](CHANGELOG.md), [issues](https://github.com/ngochieu1762005/dx_trace/issues) |
| Release, checksum, SBOM và provenance | [Gói v0.3.1](https://github.com/ngochieu1762005/dx_trace/releases/tag/v0.3.1), [GitHub Actions của release](https://github.com/ngochieu1762005/dx_trace/actions/runs/47400598847), [phụ thuộc và giấy phép](DEPENDENCIES.md) |
| Dựng từ nguồn và chạy ngoài cây mã | [Hướng dẫn build](docs/build-from-source.md), [log cài sạch v0.3.1](https://github.com/ngochieu1762005/dx_trace/releases/download/v0.3.1/clean-install.log) |
| Tích hợp SSO, phân quyền, tách tenant và khôi phục | [Workflow tích hợp](.github/workflows/third-party-core.yml), [bảng nghiệm thu triển khai](docs/ACCEPTANCE-2026.md) |
| Cài ứng dụng và dùng lại Core | [Kịch bản AppKit, SDK và rollback](docs/demo-guide.md), [Quality Portal](docs/QUALITY-PORTAL.md) |
| Kiểm chứng quyết định | [Evidence Engine và kiểm ngoại tuyến](docs/BUSINESS-DECISION-PROOF.md), [thử kiểm gói mô phỏng](https://dxtrace.hieuds.com/evidence/) |

Tải các tệp đính kèm của release vào cùng thư mục và chạy `sha256sum -c SHA256SUMS`. Dùng đúng tag hoặc SHA của bản nộp khi dẫn log, chụp minh chứng hoặc trình diễn. [Bảng đối chiếu PoF](docs/olp-compliance.md) · [Ma trận kiểm thử và giới hạn minh chứng](docs/EVIDENCE.md)

### Chạy kiểm thử từ mã nguồn

Sau khi cài phụ thuộc, chạy từ thư mục gốc:

```bash
npm run build
npm test
python3 -m unittest discover -s tests -p '*_test.py'
```

[Xem CI của main](https://github.com/ngochieu1762005/dx_trace/actions/workflows/ci.yml) · [Hướng dẫn kiểm thử](docs/TESTING.md) · [Vận hành, sao lưu và nâng cấp](selfhost/OPERATIONS.md)

<a id="contents"></a>

## Tài liệu và đóng góp

| Cần làm gì? | Mở tài liệu |
| --- | --- |
| Dùng thử và trình diễn | [Hướng dẫn demo](docs/DEMO.md) · [Hướng dẫn kho](website/content/warehouse-guide.md) |
| Triển khai và vận hành | [Self-host](selfhost/README.md) · [Ubuntu](selfhost/DEPLOY_SAAS_UBUNTU.md) · [Vận hành](selfhost/OPERATIONS.md) |
| Phát triển và tích hợp | [Bản đồ mã nguồn](docs/CODEBASE.md) · [API](docs/API.md) · [AppKit](docs/APPKIT.md) · [BPMN](docs/BPMN.md) |
| Theo dõi thay đổi | <a id="changelog"></a>[Changelog](CHANGELOG.md) · [Lộ trình](ROADMAP.md) · [Danh sách tài liệu](docs/README.md) |

<a id="contribution"></a>
<a id="contact"></a>

[Báo lỗi](https://github.com/ngochieu1762005/dx_trace/issues/new/choose) · [Gửi đóng góp](CONTRIBUTING.md) · [Báo cáo bảo mật](SECURITY.md)

<a id="license"></a>

Mã nguồn phát hành theo [giấy phép MIT](LICENSE). Xem [thông báo thành phần bên thứ ba](THIRD_PARTY_NOTICES.md) và [tác giả](AUTHORS.md).

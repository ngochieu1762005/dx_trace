<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT
DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
-->

# DX-TRACE

**Lõi nguồn mở để xây ứng dụng nghiệp vụ theo kiến trúc DX-OS.** DX-TRACE cung cấp định danh, API, dữ liệu, quy trình và bằng chứng quyết định qua một Headless Core. Kho và truy xuất, Quality Portal và cổng bảo trì minh họa cách nhiều ứng dụng dùng chung các dịch vụ đó.

[![CI](https://github.com/ngochieu1762005/dx_trace/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ngochieu1762005/dx_trace/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/ngochieu1762005/dx_trace?label=release&color=1769e0)](https://github.com/ngochieu1762005/dx_trace/releases)
[![License MIT](https://img.shields.io/badge/license-MIT-21834d)](LICENSE)

[English](README.en.md) · [Trang giới thiệu](https://dxtrace.hieuds.com/) · [Dùng thử](#live-demo) · [Cài đặt nhanh](#quick-setup) · [Dịch vụ lõi](#features) · [Kiến trúc](#architecture) · [Ảnh tính năng](#applications) · [Tài liệu](https://dxtrace.hieuds.com/docs/) · [Hồ sơ OLP](https://dxtrace.hieuds.com/olp/)

<a id="introduction"></a>

<a id="live-demo"></a>

## Tài khoản dùng thử

[Mở DX-TRACE](https://app.dxtrace.hieuds.com/), đăng nhập bằng một tài khoản dưới đây rồi chọn **Kho thực hành** để trải nghiệm với dữ liệu mẫu.

| Vai trò | Email đăng nhập | Mật khẩu dùng thử |
| --- | --- | --- |
| Quản lý | `manager@dxtrace.com` | `DxManager!2026#B8` |
| Nhân viên kho | `staff@dxtrace.com` | `DxStaff!2026#C9` |
| Chỉ xem | `viewer@dxtrace.com` | `DxViewer!2026#D6` |

<a id="quick-setup"></a>
<a id="requirements"></a>

## Cài đặt nhanh

Cần **Node.js 24**, Git và trình duyệt hiện đại. Các lệnh sau chạy bản phát hành **v0.3.2**. Để xem các thay đổi mới hơn, bỏ lệnh `git switch` và ghi lại SHA của checkout khi báo lỗi hoặc trình diễn.

```bash
git clone https://github.com/ngochieu1762005/dx_trace.git
cd dx_trace
git switch --detach v0.3.2
npx --yes pnpm@11.25.0 install --frozen-lockfile
npm run demo
```

Mở [Kho thực hành](http://127.0.0.1:8080/?area=training#overview). Demo chạy trên loopback với tài khoản chủ kho giả lập. Dùng [Docker Compose](selfhost/README.md) để nghiệm thu Keycloak, APISIX và Core tách tiến trình. Nếu Ubuntu đã dùng Caddy trên máy chủ, xem [cấu hình Ubuntu](selfhost/DEPLOY_SAAS_UBUNTU.md).

<a id="features"></a>

## Dịch vụ của Headless Core

| Dịch vụ | Chức năng dùng chung |
| --- | --- |
| [Định danh và phân quyền](docs/GATEWAY-AND-SSO.md) | Đăng nhập qua Keycloak, kiểm quyền theo vai trò và phạm vi hồ sơ của từng không gian. |
| [Cổng API](website/content/architecture-map.md) | Apache APISIX áp chính sách tuyến và chuyển lưu lượng từ App đến Core trên mạng riêng. |
| [Dữ liệu và hồ sơ](docs/PLATFORM-ASSURANCE.md) | Mô hình khai báo, API theo mô hình, danh mục dữ liệu và truy vết số đo cảm biến. |
| [Quy trình và tác vụ](docs/PROCESS-RUNTIME.md) | Chuyển bước theo vai trò, lưu thời hạn và hỗ trợ tập con BPMN; có overlay Flowable cho các luồng tích hợp. |
| [AppKit, API v2 và SDK](docs/EXTERNAL-API-V2.md) | Cài gói mô hình và tích hợp ứng dụng qua API với phạm vi quyền của từng client. |
| [Bằng chứng quyết định](docs/BUSINESS-DECISION-PROOF.md) | Lưu tác nhân, chính sách, dữ liệu đầu vào và kết quả; gói đã ký có thể kiểm chứng ngoại tuyến. |

<a id="architecture"></a>

## Kiến trúc

[![Sơ đồ triển khai DX-TRACE với Caddy, APISIX, ứng dụng, thiết bị IoT và Headless Core](docs/assets/architecture-current.svg)](website/content/architecture-map.md)

### Headless Core

[![Sơ đồ Headless Core từ cổng API đến phân quyền, workflow, Evidence và lưu trữ](docs/assets/headless-core.svg)](docs/HEADLESS-CORE.md)

Keycloak và OAuth2 Proxy xác thực phiên. App chuyển yêu cầu qua APISIX. Core chỉ nhận API từ mạng riêng, xác định workspace và kiểm quyền trước khi xử lý. Core sở hữu SQLite WAL và kho tệp theo workspace. AppKit cung cấp mô hình và luồng nghiệp vụ khai báo, còn overlay Flowable phục vụ các quy trình BPMN được tích hợp.

[Bản đồ Headless Core](docs/HEADLESS-CORE.md) · [Đối chiếu yêu cầu đề thi](REQUIREMENTS.md) · [Bốn nguyên lý DX-OS và phạm vi triển khai](docs/DXOS-GOVERNANCE.md) · [API v2 và SDK](docs/EXTERNAL-API-V2.md)

<a id="technologies"></a>

## Thành phần triển khai

| Thành phần | Vai trò |
| --- | --- |
| Keycloak · OAuth2 Proxy | Định danh OIDC và phiên đăng nhập của ứng dụng. |
| Apache APISIX | Cổng API và chính sách lưu lượng giữa App và Core. |
| Node.js · SQLite WAL | Xử lý nghiệp vụ, kiểm quyền và lưu hồ sơ của từng không gian. |
| PostgreSQL | Lưu danh tính Keycloak và dữ liệu Flowable khi bật overlay. |
| Flowable OSS | Chạy quy trình thẩm định, thu hồi hoặc bàn giao đã cấu hình. |
| AppKit · SDK TypeScript | Cài gói nghiệp vụ và truy cập API tích hợp. |

## Ứng dụng chạy trên lõi

### Một lô hàng đi qua DX-TRACE như thế nào?

Nhập lô và tạo tem QR. Khi hàng đã được phân phối, dữ liệu đầu dò hoặc phiếu kiểm định có thể dẫn tới cách ly. Người có quyền phê duyệt thu hồi, đối chiếu hàng đã giao và đã nhận trả ở từng điểm nhận, rồi xuất hồ sơ kiểm chứng quyết định.

[![Tổng quan Kho thực hành, nhịp giao nhận, ưu tiên xuất và cảnh báo thu hồi](docs/assets/dxtrace-overview.webp)](docs/DEMO.md)

<a id="applications"></a>

## Ảnh chụp tính năng

Ảnh chụp từ **Kho thực hành** với dữ liệu mẫu. Chọn ảnh để xem kích thước đầy đủ.

### Vận hành kho

| Lô hàng | Giao nhận |
| --- | --- |
| [![Danh sách lô, bộ lọc tồn kho và tra cứu mã vạch](docs/assets/dxtrace-lots.webp)](docs/assets/dxtrace-lots.webp) | [![Danh sách phiếu giao nhận với trạng thái giao và nhận trả](docs/assets/dxtrace-shipments.webp)](docs/assets/dxtrace-shipments.webp) |
| Nhập lô, lọc theo tồn và hạn dùng, tra mã sản phẩm và xuất CSV. | Lập phiếu xuất, xác nhận giao hàng và ghi nhận hàng trả. |

| Đối tác | Thiết bị |
| --- | --- |
| [![Danh bạ nhà cung cấp và điểm nhận của kho thực hành](docs/assets/dxtrace-partners.webp)](docs/assets/dxtrace-partners.webp) | [![Các đầu dò nhiệt độ kèm số đo theo lô](docs/assets/dxtrace-devices.webp)](docs/assets/dxtrace-devices.webp) |
| Quản lý nhà cung cấp, điểm nhận và thông tin liên hệ. | Xem nhiệt độ theo lô và phát hiện đầu dò mất cập nhật. |

### Truy xuất và thu hồi

| Truy xuất lô | Sự cố và thu hồi |
| --- | --- |
| [![Hồ sơ SUA-005 với nguồn hàng và số đo đầu dò](docs/assets/dxtrace-trace.webp)](docs/assets/dxtrace-trace.webp) | [![Đối soát lô SUA-005 theo điểm nhận](docs/assets/dxtrace-recall.webp)](docs/assets/dxtrace-recall.webp) |
| Xem nguồn gốc, tồn kho, điều kiện bảo quản và lịch sử giao nhận. | Khoanh vùng sự cố và đối chiếu số hàng đã giao, đã trả, còn phải thu. |

| Tem QR | Quét QR và mã vạch |
| --- | --- |
| [![Tem QR của lô SUA-005](docs/assets/dxtrace-qr.webp)](docs/assets/dxtrace-qr.webp) | [![Hộp thoại quét bằng camera, ảnh hoặc nhập mã](docs/assets/dxtrace-scanner.webp)](docs/assets/dxtrace-scanner.webp) |
| Tải tem để mở đúng hồ sơ lô khi quét lại. | Quét bằng camera, tải ảnh mã hoặc nhập mã thủ công. |

| Hồ sơ in A4 | Việc cần làm |
| --- | --- |
| [![Trang đầu bản in hồ sơ truy xuất SUA-005](docs/assets/dxtrace-lot-print.webp)](docs/assets/dxtrace-lot-print.webp) | [![Hàng đợi công việc với các hồ sơ được ưu tiên](docs/assets/dxtrace-inbox.webp)](docs/assets/dxtrace-inbox.webp) |
| In thông tin lô, phạm vi phân phối và tình trạng thu hồi. | Mở các việc đến hạn và đi thẳng tới hồ sơ cần xử lý. |

### Tài liệu và phối hợp

| Thư viện SOP | Nhập tài liệu và OCR |
| --- | --- |
| [![Tài liệu hướng dẫn cách ly, nhập kho và đối soát](docs/assets/dxtrace-documents.webp)](docs/assets/dxtrace-documents.webp) | [![Biểu mẫu nhập SOP từ PDF, DOCX hoặc ảnh](docs/assets/dxtrace-document-import.webp)](docs/assets/dxtrace-document-import.webp) |
| Tìm và đọc quy trình nội bộ theo mã, tiêu đề hoặc nội dung. | Trích nội dung từ tệp để kiểm tra và chỉnh sửa trước khi lưu SOP. |

| Trợ lý nghiệp vụ | Đề xuất nội bộ |
| --- | --- |
| [![Kết quả tra cứu quy trình thu hồi và nguồn SOP](docs/assets/dxtrace-assistant.webp)](docs/assets/dxtrace-assistant.webp) | [![Đề xuất bổ sung đầu dò đang chờ duyệt](docs/assets/dxtrace-requests.webp)](docs/assets/dxtrace-requests.webp) |
| Tra cứu dữ liệu kho và quy trình có dẫn nguồn từ tài liệu nội bộ. | Soạn đề xuất, gửi duyệt và theo dõi kết quả. |

| Nhật ký và kiểm chứng | Cài đặt không gian |
| --- | --- |
| [![Nhật ký và bảng kiểm chứng quyết định nghiệp vụ](docs/assets/dxtrace-audit.webp)](docs/assets/dxtrace-audit.webp) | [![Thiết lập không gian, vai trò thành viên và tích hợp](docs/assets/dxtrace-settings.webp)](docs/assets/dxtrace-settings.webp) |
| Xem quyết định, kiểm chữ ký và xuất dữ liệu. | Quản lý quyền truy cập, thành viên và cấu hình tích hợp. |

**Hướng dẫn trong app**

[![Các hồ sơ thực hành và hướng dẫn thao tác trong app](docs/assets/dxtrace-guide.webp)](docs/assets/dxtrace-guide.webp)

Mở trực tiếp các tình huống chuỗi lạnh, thu hồi và rà soát hồ sơ.

### Ứng dụng dùng chung Headless Core

| Nghiệp vụ mở rộng | Quality Portal |
| --- | --- |
| [![Danh sách hồ sơ bảo trì mẫu trong Nghiệp vụ mở rộng](docs/assets/dxtrace-operations.webp)](docs/assets/dxtrace-operations.webp) | [![Cổng kiểm định với phiếu mẫu và biểu mẫu lập phiếu](docs/assets/dxtrace-quality.webp)](docs/assets/dxtrace-quality.webp) |
| Quản lý mô hình và quy trình AppKit cho bảo trì, mua sắm và các nghiệp vụ khác. | Lập phiếu kiểm định và chuyển cho người có quyền thẩm định. |

**Cổng bảo trì**

Mở ứng dụng cài từ gói AppKit, tạo và xử lý hồ sơ bảo trì.

Xem [kịch bản diễn tập SUA-005](docs/DEMO.md), [thư viện SOP mẫu](docs/DEMO.md#thư-viện-sop) và [hướng dẫn cài ứng dụng AppKit](docs/demo-guide.md).

## H-P-D-I trong DX-TRACE

| Năng lực H-P-D-I | Minh họa trong DX-TRACE |
| --- | --- |
| **H · Con người** | Đăng nhập một lần, phân vai, giao việc và thao tác hiện trường bằng QR. |
| **P · Quy trình** | SOP, kiểm định, cách ly, duyệt thu hồi và đối soát; AppKit dùng lại các quy tắc quy trình. |
| **D · Dữ liệu** | Số đo gắn với lô, bảng điều hành, lịch sử sự kiện và nguồn dữ liệu đầu vào của quyết định. |
| **I · Trí tuệ** | Phát hiện vượt ngưỡng bằng quy tắc, tính phạm vi thu hồi, OCR và trợ lý tra cứu. Sinh văn bản bằng LLM là tùy chọn. |

<a id="detailed-setup"></a>

## Hồ sơ đánh giá OLP PMNM 2026

| Nội dung đối chiếu | Minh chứng |
| --- | --- |
| Kho công khai, giấy phép theo tệp và cách duy trì dự án | [MIT](LICENSE), [REUSE](REUSE.toml), [thông báo bên thứ ba](THIRD_PARTY_NOTICES.md), [changelog](CHANGELOG.md), [issues](https://github.com/ngochieu1762005/dx_trace/issues) |
| Release, checksum, SBOM và provenance | [Gói v0.3.2](https://github.com/ngochieu1762005/dx_trace/releases/tag/v0.3.2), [GitHub Actions của release](https://github.com/ngochieu1762005/dx_trace/actions/workflows/release.yml?query=branch%3Av0.3.2), [phụ thuộc và giấy phép](DEPENDENCIES.md) |
| Dựng từ nguồn và chạy ngoài cây mã | [Hướng dẫn build](docs/build-from-source.md), [log cài sạch v0.3.2](https://github.com/ngochieu1762005/dx_trace/releases/download/v0.3.2/clean-install.log) |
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

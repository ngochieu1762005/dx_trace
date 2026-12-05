<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT
DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
-->
# Metadata catalog

## Metadata and declared field mapping

Authenticated GET /api/catalog lists only models the current role can read in the current workspace. It includes field types, constraints, access metadata, workflow states and declared input/storage/output mappings. It is not observed runtime lineage, row-level data profiling or a cross-tenant catalog.

Offline developer commands (no credentials or server needed):

```sh
node tools/dxtrace.mjs lint examples/maintenance/app.json
node tools/dxtrace.mjs catalog examples/maintenance/app.json
node tools/dxtrace.mjs openapi examples/maintenance/app.json
node --test tests/platform-assurance.test.mjs
```

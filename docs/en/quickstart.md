<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT
DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
-->
# Quick start

## Requirements

Use Git and Node.js 24+. These commands run the [v0.3.2 release](https://github.com/ngochieu1762005/dx_trace/releases/tag/v0.3.2). To try a feature labelled **main branch**, replace `git switch --detach v0.3.2` with `git switch main`.

```bash
git clone https://github.com/ngochieu1762005/dx_trace.git
cd dx_trace
git switch --detach v0.3.2
npx --yes pnpm@11.25.0 install --frozen-lockfile
npm run demo
```

Open the [local training warehouse](http://127.0.0.1:8080/?area=training#overview). The demo runs on loopback with a synthetic owner identity and persists data in `selfhost/local-demo-data/`. Use a Docker deployment to exercise Keycloak and the separately deployed Quality Portal.

## Validate an application

```bash
node tools/dxtrace.mjs lint examples/maintenance/app.json
node tools/dxtrace.mjs bundle-lint examples/bundles/operations.json
npm test
```

For production use [Docker Compose](selfhost.md) and [deployment checklist](deployment-checklist.md).

## Continue after the first launch

To practise receiving and dispatch, use two lots of one product in the [warehouse guide](warehouse-guide.md). For a management decision with concrete figures, open the [HDPI case](hdpi.md) and calculate the outstanding returns. Use an SSO deployment with two accounts in the same workspace to demonstrate independent author and reviewer actions.

## Full source and translation status

This English edition is a curated guide, not a line-for-line translation. For exact implementation details, see the [canonical source](../../website/content/quickstart.md).

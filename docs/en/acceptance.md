<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT
DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
-->
# Acceptance

## Full-stack verification

Verify TLS, issuer and callback, two real identities, same-workspace authorization, denial cases, expired sessions, shared portal and business operations. Rehearse restore with warehouse and Keycloak in isolated volumes. Record actual results and environment.

Do not mark production acceptance complete solely because CI passed.

## Public evidence for v0.3.1

Download the [v0.3.1 assets](https://github.com/ngochieu1762005/dx_trace/releases/tag/v0.3.1) and compare the results with the [clean-install log](https://github.com/ngochieu1762005/dx_trace/releases/download/v0.3.1/clean-install.log).

## Historical evidence for v0.3.0

Use the [release assets](https://github.com/ngochieu1762005/dx_trace/releases/tag/v0.3.0), the [release verification run](https://github.com/ngochieu1762005/dx_trace/actions/runs/46384604198) and [CI for the same commit](https://github.com/ngochieu1762005/dx_trace/actions/runs/46384565220) to reproduce the build and verify the archive. For a separate deployment, record the deployed revision and the observed results for SSO, permissions, tenant isolation and restore.

## Full source and translation status

This English edition is a curated guide, not a line-for-line translation. For exact implementation details, see the [canonical source](../../docs/ACCEPTANCE-2026.md).

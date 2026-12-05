<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT
DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
-->
# DX-TRACE documentation

DX-TRACE is an MIT-licensed open-core platform for warehouse operations, food traceability, quality control and coordinated recalls. The warehouse application, Quality Portal and AppKit applications share a Headless Core for identity, authorisation, data and workflows.

## Release and OLP 2026 evidence

[v0.3.1 release assets](https://github.com/ngochieu1762005/dx_trace/releases/tag/v0.3.1) · [OLP evidence](https://dxtrace.hieuds.com/en/olp/) · [Demo walkthrough](demo.md) · [Deployment acceptance](acceptance.md)

## Explore the platform

![Current architecture](../../docs/assets/architecture-current-en.svg)

- [Quick start](quickstart.md): run a local training workspace.
- [Architecture](architecture-map.md): understand trust boundaries and shared services.
- [Build an application](app-tutorial.md): use declarative AppKit manifests.
- [API reference](api-reference.md): integrate with the core.

## Current scope

| Revision | Scope |
| --- | --- |
| **v0.3.1** | Published release for reproducible installation and evidence review. A fresh training warehouse has six SOPs. |
| **Main branch** | A fresh training warehouse has 18 SOPs. Adds A4 lot reports, PDF/DOCX text import, image OCR and permission-checked SOP editing and deletion. The ESP32 voice overlay requires separate configuration. |
| **Running deployment** | Record the deployed tag or commit. The sidebar revision identifies the documentation build. Check SSO, permissions, tenant isolation and recovery on the deployed system. |

Core uses SQLite WAL for operational data. The PostgreSQL tool supports offline migration rehearsal. Compose uses APISIX by default, and the optional Flowable overlay runs configured workflows. See the [architecture](architecture-map.md), [evidence matrix](evidence.md) and [release notes](releases.md).

## Choose a starting point

| Task | Guide | Completion check |
| --- | --- | --- |
| Understand a real warehouse decision | [HDPI case](hdpi.md) | Explain why a reservation and delivered stock need different actions. |
| Receive a lot | [Warehouse operations](warehouse-guide.md) | Trace the lot back to its supplier and forward to its destination. |
| Connect a sensor | [Ingestion](sensor-guide.md) | Resending the same sample represents one measurement. |
| Build a Core client | [Application tutorial](app-tutorial.md) and [API conventions](api-auth.md) | A second authorised user processes a record and the history identifies the actor. |
| Hand over a server | [Deployment checks](deployment-checklist.md) and [recovery](backup-restore.md) | Sign in through a browser and read an existing record in a separate restored environment. |

## Full source and translation status

This English edition is a curated guide, not a line-for-line translation. For exact implementation details, see the [canonical source](../../website/content/intro.md).

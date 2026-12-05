<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT
DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
-->
<div align="center">

[Tiếng Việt](README.md) · **English**

# DX-TRACE

**An open-source headless core for business applications.** DX-TRACE provides identity, APIs, data, workflows and decision evidence through one Headless Core. The warehouse, Quality Portal and maintenance portal demonstrate how different applications share those services.

[![CI](https://github.com/ngochieu1762005/dx_trace/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/ngochieu1762005/dx_trace/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-21834d)](LICENSE)
[![Release](https://img.shields.io/github/v/release/ngochieu1762005/dx_trace)](https://github.com/ngochieu1762005/dx_trace/releases)

[Product](https://dxtrace.hieuds.com/en/) · [Quick start](#quick-start) · [Core services](#platform-capabilities) · [Architecture](#architecture) · [Applications](#warehouse-overview) · [Documentation](https://dxtrace.hieuds.com/docs/en/)

</div>

## Quick start

```bash
git clone https://github.com/ngochieu1762005/dx_trace.git
cd dx_trace
git switch --detach v0.3.1
npx --yes pnpm@11.25.0 install --frozen-lockfile
npm run demo
```

Use Node.js 24 and open [the local practice warehouse](http://127.0.0.1:8080/?area=training#overview). The loopback demo uses a synthetic owner. Use the Docker deployment to test Keycloak SSO and the independently deployed Quality Portal.

For real deployment, read [Docker Compose](docs/en/selfhost.md), [host Caddy](docs/en/ubuntu.md) and [operations](docs/en/operations.md). Never rerun setup on an existing deployment or delete production volumes.

## Platform capabilities

| Service | What the Core provides |
| --- | --- |
| [Identity and access](docs/en/gateway-sso.md) | Keycloak single sign-on and workspace-scoped permissions. |
| [API gateway](docs/en/architecture-map.md) | APISIX policy enforcement between the application and Core. |
| [Data and records](docs/en/data-catalog.md) | Declarative models, generated APIs, a catalog and sensor lineage. |
| [Workflows and tasks](docs/en/process-runtime.md) | Role-checked transitions, persisted deadlines and a defined BPMN subset. Optional Flowable handles configured workflows. |
| [AppKit, API v2 and SDK](docs/en/external-api-v2.md) | Install application packages and integrate with client-scoped permissions. |
| [Decision evidence](docs/en/business-decision-proof.md) | Bind decisions to their actors, policies and inputs. Verify signed archives offline. |

## Architecture

[![Application and device routes through Caddy and APISIX to Core](docs/assets/architecture-current-en.svg)](docs/en/architecture-map.md)

[![Internal Headless Core layers](docs/assets/headless-core.svg)](docs/HEADLESS-CORE.md)

The application forwards Core requests through APISIX on private networks. Core authorises business operations and writes to the workspace's SQLite database and attachment store.

## Deployment components

| Component | Role |
| --- | --- |
| Keycloak · OAuth2 Proxy | OIDC identity and application sessions. |
| Apache APISIX | Private API gateway and route policies. |
| Node.js · SQLite WAL | Business APIs, authorisation and workspace records. |
| PostgreSQL | Keycloak identity storage and optional Flowable storage. |
| Flowable OSS | Configured review, recall and handover processes. |
| AppKit · TypeScript SDK | Package installation and client access to the integration API. |

## Warehouse overview

[![DX-TRACE training warehouse showing dispatch activity, lots to ship next and the SUA-005 recall](docs/assets/dxtrace-overview.webp)](https://dxtrace.hieuds.com/docs/en/demo/)

**SUA-005 · Practice warehouse.** Of the 50 boxes shipped, 17 have been returned and 33 still need to be recovered.

[Explore the case](https://dxtrace.hieuds.com/docs/en/demo/) · [Inspect fixture data](lib/demo.mjs) · [Inspect recall rules](lib/domain.mjs)

A store has already received part of a lot when an inspection fails. The warehouse needs to identify stock it can still hold, destinations that have received goods and the person authorised to approve a recall. To follow the case on `main`, use the same practice workspace and lot throughout.

| Stage | Action | What to verify |
| --- | --- | --- |
| Receive | Select **Kho thực hành** (practice warehouse). Open **Lô hàng** and record the lot identifier, quantity and expiry. | Use the lot identifier to distinguish deliveries of the same product. |
| Dispatch | Reserve stock for a destination and confirm delivery. | Check the destination, delivered quantity and shipment status. |
| Inspect | Submit an inspection in Quality Portal. A different reviewer records a failed result. | The inspection retains the reason. Quarantine requires a separate management decision. |
| Quarantine | Link the failed inspection to an incident. | The Core blocks new dispatches and delivery confirmation for reserved stock from the lot. |
| Reconcile | Approve the recall with an authorised account and record returns by destination. | Compare returned quantities with deliveries. Export the audit evidence and retain its checkpoint separately. |

[Operating workflow](docs/en/operating-workflows.md) · [Quality Portal](docs/en/quality-portal.md) · [Audit verification](docs/en/audit.md)

<a id="trace-and-recall-a-lot-in-v030"></a>

### Trace and recall a lot

[![SUA-005 traceability record showing delivery destinations and the lot QR label](docs/assets/dxtrace-qr.webp)](docs/en/demo.md#suggested-sequence)

**Lot traceability.** The QR label opens the SUA-005 record, where the operator can review the supplier, shipments and incident.

[![SUA-005 recall reconciliation for Tay Ho, Long Bien and Thanh Xuan](docs/assets/dxtrace-recall.webp)](docs/en/demo.md#explore-the-expanded-training-warehouse)

**Recall reconciliation.** The training lot has 33 units still at delivery destinations and a separate 12-unit reservation at the warehouse.

### Independent applications

| Quality Portal | Maintenance portal |
| --- | --- |
| [![Sample inspection record and intake form](docs/assets/dxtrace-quality.webp)](docs/en/quality-portal.md) | [![Maintenance application with a sample equipment request](docs/assets/dxtrace-maintenance.webp)](docs/demo-guide.md) |
| A separately deployed frontend that shares the warehouse session and Core permissions. | An AppKit package provides a separate portal route and uses the same Core data and workflows. |

[All screenshots from the practice warehouse on main](README.md#applications).

### Reproduce the checks

After installing dependencies, run these from the repository root.

| Behaviour | Command |
| --- | --- |
| Scan input recognition | `node --test tests/scan.test.mjs` |
| Inspection review and quarantine boundaries | `node --test tests/quality-portal.test.mjs` |
| Parallel tasks and persisted timers | `node --test tests/process-platform.test.mjs tests/process-timer.test.mjs` |
| Verification of exported audit evidence | `node --test tests/audit-proof.test.mjs` |
| Decision tampering and offline trust boundaries | `node --test tests/business-evidence.test.mjs` |
| Interactive synthetic evidence verification | `node --test tests/evidence-demo.test.mjs` |

Use a printed label and an HTTPS camera session to test scanning on a phone. Use two distinct Keycloak accounts to verify SSO and review permissions on a deployment. [Acceptance guide](docs/en/acceptance.md)

## Verify the v0.3.1 release

[OLP submission evidence](https://dxtrace.hieuds.com/en/olp/) · [PoF evidence map (Vietnamese)](docs/olp-compliance.md) · [Build outside the source tree (Vietnamese)](docs/build-from-source.md)

1. Download all the assets listed in `SHA256SUMS` from the [v0.3.1 release](https://github.com/ngochieu1762005/dx_trace/releases/tag/v0.3.1). Run `sha256sum -c SHA256SUMS` in the download directory.
2. Extract `DX-TRACE-v0.3.1.tar.gz`. From the extracted directory, run `bash scripts/verify-release.sh ../DX-TRACE-v0.3.1.tar.gz` on Linux with Node.js 24, pnpm 11.25.0 and port 8080 available. The check builds a separate installation and exercises the UI, CLI package lifecycle and offline evidence verification after removing the temporary source.
3. Compare the result with the [clean-install log](https://github.com/ngochieu1762005/dx_trace/releases/download/v0.3.1/clean-install.log). The [acceptance guide](docs/en/acceptance.md) describes the additional checks for a deployed system.

The default Compose gateway is Apache APISIX. Flowable is an optional service for review processes. The local demo uses a single practice identity. Use a Keycloak deployment to verify sign-in and role separation with two people.

## Evidence Engine · Business Decision Proof

The evidence engine introduced in **v0.1.0** binds a business decision to its actor, authorisation, policy and workflow versions, input lineage and before/after states. Evidence is sealed when the decision occurs. An independent `.tar.gz` contains the manifest, decision, events, policy, BPMN, lineage, proof and Ed25519 signature for offline verification.

Open **Nhật ký → DX-TRACE Evidence Engine** to export signed decisions from the selected workspace. Verification requires an independently trusted public key or checkpoint; hashes or a key supplied only inside the archive do not establish trust. The browser also provides a clearly labeled **RC-2026-001 synthetic demonstration** with an inspection-tamper action. Its results are not production acceptance evidence.

[Signing, export and offline verification](docs/en/business-decision-proof.md) · [Ten fault scenarios](docs/en/fault-tolerance.md) · [H-P-D-I and four principles](docs/en/hdpi.md)

[![The verifier confirms Ed25519 and six matching SHA-256 hashes for synthetic decision RC-2026-001](docs/assets/release-proof-v0.3.0.webp)](https://dxtrace.hieuds.com/en/evidence/)

**Check the release sample.** Verify the v0.3.0 sample in the browser, then modify the sample to see the failed hash check for `decision.json`.

## Start here

| Goal | Guide |
| --- | --- |
| Run the application locally | [Quick start](https://dxtrace.hieuds.com/docs/en/quickstart/) |
| Understand the system | [Architecture](#architecture) |
| Inspect the HTTP interface | [API reference](https://dxtrace.hieuds.com/docs/en/api-reference/) |

DX-TRACE is an open-source platform for warehouse traceability, food quality and recall coordination. It connects lots, shipments, storage conditions, incidents and reconciliation. The reusable headless Core supports declarative business applications and an independently deployed Quality Portal.

## H-P-D-I in DX-TRACE

Two stores have received chilled stock when a temperature excursion is discovered. The warehouse can follow one lot across all four H–P–D–I dimensions.

| Dimension | Where it appears |
| --- | --- |
| **H · Human** | Role-specific screens, QR, task inbox and notifications; evidence binds actors to checked permissions. |
| **P · Process** | Inspection, quarantine and recall BPMN, approvals and timer/SLA steps; evidence retains the workflow version. |
| **D · Data** | Lots, dashboards, sensor readings, lineage and captured decision inputs. |
| **I · Intelligence** | Threshold detection, recall impact and outstanding-return calculations support an authorised human decision. |

The [VFOSSA OLP 2026 open-source competition specification, sections 1 and 4](https://vfossa.vn/tin-tuc/de-thi-phan-mem-nguon-mo-olp-2026-798.html) also informs this four-principle mapping:

| Principle | Repository evidence | Boundary |
| --- | --- | --- |
| Data lifecycle tiers | Indexed sensor history and monthly archive manifests | No automatic purge/tiering or WORM guarantee |
| IT/OT convergence | Device HTTPS ingestion, duplicate checks, limits and quarantine | The 12.4°C sender is a labeled fixture, not certified hardware |
| Lineage governance | Sensor lineage and Business Decision Proof | A signature does not certify the physical truth of a reading |
| Zero Trust + GitOps | APISIX, Core RBAC/tenant checks, versioned Compose and CI | No continuous GitOps reconciliation controller |

[Work through the H-P-D-I case](docs/en/hdpi.md). This is a capability map with limits, not certification of full competition compliance.


## Build applications

```bash
node tools/dxtrace.mjs lint examples/maintenance/app.json
node tools/dxtrace.mjs bundle-plan examples/bundles/operations.json
```

See [AppKit tutorial](docs/en/app-tutorial.md), [manifest contract](docs/en/manifest-reference.md) and [API reference](docs/en/api-reference.md). The reference documents HTTP endpoints, authentication, parameters and integration examples.

## Evidence and limits

```bash
pnpm test
python3 -m unittest discover -s tests -p '*_test.py'
```

See [testing](docs/en/testing.md), [evidence](docs/en/evidence.md), [benchmark](docs/en/benchmark.md) and [acceptance](docs/en/acceptance.md). Main is not a published release. Core storage remains SQLite; PostgreSQL migration is an offline rehearsal. Workflow support is a subset, not full BPMN conformance. Production SSO and restore require deployment-specific acceptance.

## Documentation and project

[English documentation](docs/en/README.md) · [Vietnamese canonical documentation](docs/README.md) · [Contributing](docs/en/contributing.md) · [Security](docs/en/security.md) · [Authors](AUTHORS.md) · [License](LICENSE)

The English guides are separately authored summaries of the canonical technical material, with links to exact source. They are not complete line-by-line translations. The operational application UI is currently Vietnamese.

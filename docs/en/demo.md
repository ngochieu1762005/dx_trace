<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT
DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
-->
# Demo walkthrough

## Prepare the final submission

Use the [v0.3.2 release](https://github.com/ngochieu1762005/dx_trace/releases/tag/v0.3.2). For a Git checkout, compare `git rev-parse HEAD` with `git rev-list -n 1 v0.3.2`. For release downloads, run `sha256sum -c SHA256SUMS`. Select the training workspace and use a Keycloak deployment with two authorized accounts for the approval step.

## Suggested sequence

1. Enter the training workspace and confirm the selected data area.
2. Inspect lots, expiry and available stock; look up a barcode or scan a QR.
3. Open sample recall SUA-005. Initially 50 units were delivered, 17 returned and 33 outstanding; check current values before presenting.
4. Demonstrate an independently deployed Quality Portal and approval by a different authorized account.
5. Preview and install the maintenance AppKit or operations bundle, then create and transition a record.
6. Open the [competition entry](https://dxtrace.hieuds.com/en/olp/) and verify the v0.3.0 synthetic release sample. Expect Ed25519 and six matching hashes. Verify the modified sample and identify the mismatch in `decision.json`.
7. Run `dxtrace app list`, open `/maintenance` and show the installed version. The CLI manages the package and the JavaScript SDK accesses records through the [external API](external-api-v2.md). [Acceptance](acceptance.md) covers the checks on a deployed system.

## Explore the expanded training warehouse

A fresh training warehouse on v0.3.2 has 64 lots, 184 shipments, 22 partners, 17 probes and 344 readings. The v0.3.2 release uses dataset edition 4 with 18 SOPs. Dates are relative to the initial seed, and upgrades retain recorded operator changes.

On `main`, dataset edition 5 adds seven lots and 30 sample shipments across the seven UTC dates ending on creation or upgrade. The overview chart and Shipments page display the same records. A freshly seeded warehouse has 71 lots and 214 shipments.

| Open a case | Follow the records |
| --- | --- |
| **DAU-101 · Strawberries** | Find the last three readings above 6 °C, then inspect the quarantine and destinations. |
| **SUA-005 · Strawberry yoghurt** | Reconcile 33 units outstanding and a separate reservation of 12 units. |
| **TOM-102 · Frozen prawns** | Check the two completed returns, cancelled reservation and closed incident. The lot remains blocked. |
| **TRA-101 through TRA-104 · Green tea** | Search for the internal product barcode to find all four batches and compare expiry dates. |

From the warehouse overview, **Mở hướng dẫn diễn tập** opens the case guide. The seven-day chart counts shipment records by UTC creation date. The dispatch shortlist shows the earliest-expiring active lots with stock available.

![SUA-005 in the training warehouse on main, showing delivered, returned and outstanding units by destination](../assets/dxtrace-recall.webp)

## Sample records in Extended Operations

Open Extended Operations in the training warehouse as an owner or manager. Five models contain 15 records, including overdue maintenance request `DEMO-OPS-M001`, escalated purchase request `DEMO-OPS-P002`, and parallel maintenance example `DEMO-OPS-S002`. The records use synthetic identities. Use an authorized account to review a maintenance request and confirm the status change.

## SOP library

Open **Documents** and search by title, code or content. Compare the quarantine SOP with the SUA-005 recall. On `main`, try [importing text from PDF, DOCX or an image](warehouse-guide.md#import-text-from-pdf-docx-or-an-image).

![SOP library in the training warehouse on main](../assets/dxtrace-documents.webp)

## Evidence

Record commit, roles, actual results and failures. A local demo does not establish production SSO or throughput.

## Full source and translation status

This English edition is a curated guide, not a line-for-line translation. For exact implementation details, see the [canonical source](../../docs/DEMO.md).

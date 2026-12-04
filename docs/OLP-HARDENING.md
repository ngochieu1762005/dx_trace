<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT -->
# OLP platform hardening — candidate branch

This work extends the existing v0.3.0 implementation without replacing the runtime
database or changing deployment credentials. It is not an accepted release.

## Independent witness and Merkle inclusion
On a separately administered machine, generate a new directory:
    node tools/witness.mjs keygen /private/witness-keys
Export the existing audit ledger JSON as described in AUDIT-EVIDENCE.md; transfer
only to an authorized witness operator over a trusted channel. Issue a receipt:
    node tools/witness.mjs issue /private/audit.json /private/witness-keys/private.pem /private/witness-store > /private/receipt.json
On a verifier machine with the independently distributed pinned public key:
    node tools/witness.mjs verify /private/audit.json /private/receipt.json /trusted/public.pem
    node tools/witness.mjs prove /private/audit.json /private/receipt.json /trusted/public.pem 0 /private/proof.json
    node tools/witness.mjs verify-proof /private/proof.json /trusted/public.pem

The Merkle tree uses RFC 6962 leaf/node domain separation on the binary event hashes.
The witness validates chain consistency, signs a strictly advancing prefix and refuses
a rewrite, truncation or different workspace. A receipt does NOT prove that an
event was truthful or that omitted events never occurred. A signed prefix does
not cover later events. Keep receipts independently; a malicious witness operator
can equivocate. The CLI is a single-writer local witness, not a public transparency
service. Back up the witness store and protect keys; rotation is not automated.

## Scheduled non-destructive archive
Use a fresh, consistent SQLite backup from the existing backup procedure, never an
incomplete copy of a running WAL database. Keep the backup immutable during the run.
Create a private policy file containing workspaces (explicit allowlist) and
retainHotMonths (number of most recent *completed* calendar months kept hot).
Example: {"workspaces":["ws-example"],"retainHotMonths":1}.
    node tools/archive-schedule.mjs /private/snapshot.sqlite /private/archives /private/policy.json
Run after a successful backup with an operator-managed daily systemd timer or cron.
The command is safe to repeat, validates previous partitions, never deletes source,
does not overwrite archives and refuses late-data drift. Investigate drift before
creating a revision. The archive remains JSONL gzip, not Parquet or a lakehouse.
Query using tools/archive-sensors.mjs; restrict access to the operator-owned root.
If a crash leaves a lock, confirm no process is running before manually removing it.
The snapshot must be immutable and the archive root trusted/private.

## Observed digital twin
The cold-chain panel now derives the last observed temperature, UTC timestamp,
freshness and excursion status. A stale reading does not prove a device is offline.
The view updates freshness every 15 seconds, and observes new readings when the
parent refreshes data. It is not a new real-time transport; use the existing ESP32
demo and document actual sensor rehearsal separately.

## Independent application
See examples/campusassets. The manifest is validated by the AppKit compiler; the
external client imports the packaged SDK and never accesses the Core database.
This is an example for a separate repository/directory; a live deployment and
OAuth isolation acceptance must still be performed by an operator.

## Acceptance gates
Run npm test, the release CI, real scanner overlay checks, two-actor/two-tenant
SSO acceptance, a restore drill and the hardware demo before claiming PASS.
See ACCEPTANCE-2026.md. Do not merge or deploy a candidate before checking CI.

## Compose recovery
The host-side reconcile command pins a clean, approved Git commit and explicit
Compose project, overlay list and service allowlist. Use a private policy JSON:
    {"directory":"/opt/dx_trace/selfhost","commit":"APPROVED_FULL_GIT_SHA","project":"selfhost","files":["compose.yaml","compose.ubuntu-edge.yaml"],"services":["app","quality-portal"]}
Replace the commit placeholder with the 40-character reviewed SHA and use the exact
active overlays. Run node tools/reconcile-compose.mjs POLICY plan first.
Run with apply only after verifying the plan. It starts existing stopped
containers; missing or unhealthy containers require operator action. It never
pulls images, changes desired config, upgrades, removes volumes or claims continuous
GitOps drift correction. Use a host-side timer only after the isolated drill passes.
Do not give the Docker socket to a web application.

## Real browser proof verification
Use the witness prove command to create proof JSON, then open the Evidence panel
and select the proof and an independently obtained witness public key. Verification
uses WebCrypto locally and checks receipt signature and inclusion, not the full
decision archive semantics. Use the existing evidence CLI for full archive verification.

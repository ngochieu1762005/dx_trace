<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT -->
# Optional platform extensions (candidate)

## Parquet analytics
Install the operator-only DuckDB dependency into a private Python virtual environment:
    python3 -m venv /opt/dxtrace-analytics-venv
    /opt/dxtrace-analytics-venv/bin/pip install -r tools/requirements-archive.txt
    /opt/dxtrace-analytics-venv/bin/python tools/archive-parquet.py export PRIVATE_JSONL_ARCHIVE NEW_PARQUET_DIR
    /opt/dxtrace-analytics-venv/bin/python tools/archive-parquet.py verify NEW_PARQUET_DIR
    /opt/dxtrace-analytics-venv/bin/python tools/archive-parquet.py query NEW_PARQUET_DIR --workspace WORKSPACE --device DEVICE --limit 100
Before export, run the existing node tools/archive-sensors.mjs verify command.
The projection stores the original row text alongside typed searchable columns,
validates its digest and row count, and leaves the hot data and source archive
untouched. It does not implement retention deletion, a distributed lakehouse or
a multi-user query endpoint. Restrict the partition directory to the operator.

## App Store
The owner can use the AppKit panel to select Campus Assets or import a JSON
object with manifest and files. The status/revision is displayed before install
or upgrade; Core owns validation, schema compatibility, tenant isolation and
the transaction. Rollback/uninstall use the same existing lifecycle APIs.
No untrusted executable UI is installed. The visual workflow form edits the
supported declarative transition subset; the existing Core plan is still the
validation gate.

## Optional S3 object mirror
Provision a private bucket on an S3-compatible service (for example SeaweedFS).
Use a restricted bucket credential, trusted TLS endpoint, and the optional
compose.object-storage.yaml overlay in the existing Compose project.
Keep all existing overlays. The adapter signs requests with AWS Signature V4,
verifies SHA-256 content addresses, disallows redirects, and retains local
objects for the existing backup procedure. It mirrors new uploads; existing
files are not automatically migrated. A failed mirror write refuses metadata
commit. This is not distributed primary storage, and remote restore is not
automatically part of the existing backup drill. Run real endpoint acceptance
before enabling. No credentials belong in Git.

## Workspace search
The unified workspace now exposes a bounded accent-insensitive search across
its already-authorized local warehouse snapshot. It is not a global
cross-tenant search. Existing per-model record search remains available.

## Secret files and lineage
Core supports DX_S3_ACCESS_KEY_FILE, DX_S3_SECRET_KEY_FILE and FILE_SCAN_TOKEN_FILE instead of corresponding environment values. Mount operator-managed files read-only; OpenBao Agent may render them outside the repository. Restart Core after rotation. This does not provision OpenBao or automatically renew leases. The model catalog UI displays versioned declared field mappings; observed sensor lineage and decision evidence remain separate existing endpoints.

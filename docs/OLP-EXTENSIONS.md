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

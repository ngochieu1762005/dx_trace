<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT -->
# Campus Assets — application outside the warehouse domain

The declarative package uses the generic model portal. It is not an independent UI container.
From a new directory outside the source tree, copy app.yaml and schemas/, then use the
installed DX-TRACE CLI to validate and install the directory into the **training** area.
Set DXTRACE_AREA=training and an authorized owner session (see APPKIT.md).
Register a Keycloak client with the model allowlist pkg_campusassets_asset, training area,
and dxtrace.records.read and dxtrace.records.create scopes according to EXTERNAL-API-V2.md. Use the exact
scope names from the gateway policy and a short-lived user access token.
In another directory copy client.mjs, install the SDK tarball from the release
with npm install /absolute/path/dxtrace-sdk-0.2.0.tgz and set DXTRACE_API_ORIGIN and
DXTRACE_ACCESS_TOKEN. Run node client.mjs list or node client.mjs create A-01 Lab-3 Projector request-001.
Repeat the same request key and payload to exercise idempotency.
Test a different tenant and read-only client; both must be denied unauthorized access.
Never publish tokens or real asset data. This example still needs a live OAuth acceptance run.

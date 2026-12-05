<!-- SPDX-FileCopyrightText: 2026 DX-TRACE contributors
SPDX-License-Identifier: MIT
DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
-->
# Warehouse and traceability

## Receive and identify stock

Create a supplier and destination, then a lot with a unique code, product, quantity, unit, expiry, location and valid temperature range. Barcode lookup supplies product context; it does not establish lot identity or replace manual verification.

## Ship and trace

Reserve available stock against a valid destination. Deliver only reserved shipments for an active, unexpired lot. Cancel undelivered reservations. Search or scan a lot QR to trace supplier, shipments, sensor readings and incidents. Use the [recall guide](recall-guide.md) for returns.

| Shipment status | Meaning |
| --- | --- |
| reserved | Stock held, not delivered |
| delivered | Delivered; eligible for return during approved recall |
| cancelled | Reservation cancelled |
| returned | Fully returned |

## Distinguish two lots of one product

Create two practice lots for the same product with different lot codes and expiry dates. Scan the retail barcode to identify the product, then compare the lot code and expiry before dispatch. Scan the lot QR when tracing one receipt. Read the package label and enter the product manually if the external catalogue has no matching name.

Receive 50 units and reserve 12. With no other movements there should be 38 available. Cancel the undelivered reservation and check that 50 are available again. For a completed delivery, follow the return procedure in the recall guide.

## Print a lot traceability report

**Available on `main`.** Open **Traceability**, choose a lot, and select **Print report** to print on A4 or save a PDF. The report includes the lot details, destination reconciliation, dispatch slips and related incidents. It shows the last sync time and provides a QR link for authorized users to reopen the lot in the correct warehouse.

## Import text from PDF, DOCX, or an image

**Available on `main`.**

![SOP library in the training warehouse on main](../assets/dxtrace-documents.webp)

Open **Documents → Add document** and select a file up to 10 MB. The browser recognizes Vietnamese and English text in JPG, PNG, and WebP images using OCR. Use a sharp, well-lit image with the text upright. PDFs require selectable text and can contain up to 100 pages. For a scanned PDF, use a separate image of each page to run OCR.

The extracted text is appended to the draft. Review accents, lot codes, quantities, and dates before saving. Each saved document can contain up to 20,000 characters. Saving sends the title and reviewed text.

Warehouse owners and managers can edit or delete documents from the document viewer. Deletion requires confirmation. Reopen a document if another user updated it while you were working.

## Full source and translation status

This English edition is a curated guide, not a line-for-line translation. For exact implementation details, see the [canonical source](../../website/content/warehouse-guide.md).

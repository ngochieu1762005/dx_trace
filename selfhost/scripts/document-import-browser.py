# SPDX-FileCopyrightText: 2026 DX-TRACE contributors
# SPDX-License-Identifier: MIT
# DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
"""Check local browser document import with synthetic files."""
from base64 import b64decode
from io import BytesIO
import os
import re
from zipfile import ZIP_DEFLATED, ZipFile

from playwright.sync_api import expect, sync_playwright


def pdf(stream):
    objects = [
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources "
        b"<< /Font << /F1 5 0 R >> >> /Contents 4 0 R >>",
        f"<< /Length {len(stream)} >>\nstream\n".encode() + stream + b"\nendstream",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ]
    buffer = BytesIO()
    buffer.write(b"%PDF-1.4\n")
    offsets = [0]
    for index, obj in enumerate(objects, 1):
        offsets.append(buffer.tell())
        buffer.write(f"{index} 0 obj\n".encode() + obj + b"\nendobj\n")
    index = buffer.tell()
    buffer.write(b"xref\n0 6\n0000000000 65535 f \n")
    for offset in offsets[1:]:
        buffer.write(f"{offset:010} 00000 n \n".encode())
    buffer.write(f"trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n{index}\n%%EOF\n".encode())
    return buffer.getvalue()


def docx():
    buffer = BytesIO()
    with ZipFile(buffer, "w", ZIP_DEFLATED) as document:
        document.writestr("word/document.xml", """<?xml version="1.0" encoding="UTF-8"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>
<w:p><w:r><w:t xml:space="preserve">Biên bản </w:t></w:r><w:r><w:t>nhập kho</w:t></w:r></w:p>
<w:p><w:r><w:t>Kiểm tra đủ số lượng.</w:t></w:r></w:p>
</w:body></w:document>""")
    return buffer.getvalue()


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=os.getenv("DX_DOCUMENT_CHROMIUM_PATH"))
    page = browser.new_page(viewport={"width": 390, "height": 844})
    page.goto("http://127.0.0.1:8080/?area=training#documents")
    page.get_by_role("button", name="Thêm tài liệu").click()
    dialog = page.get_by_role("dialog")
    assert dialog.evaluate("node => node.scrollWidth <= node.clientWidth + 1")
    picker = dialog.get_by_label("Nhập PDF, DOCX hoặc ảnh")
    title = dialog.get_by_label("Tên tài liệu")
    body = dialog.get_by_label("Nội dung quy trình")

    picker.set_input_files({"name":"SOP-scan.pdf","mimeType":"application/pdf","buffer":pdf(b"q Q")})
    expect(dialog).to_contain_text("PDF không có lớp chữ.")
    expect(body).to_have_value("")

    picker.set_input_files({"name":"SOP-PDF.pdf","mimeType":"application/pdf",
                            "buffer":pdf(b"BT /F1 16 Tf 72 720 Td (SOP PDF traceable lot) Tj ET")})
    expect(title).to_have_value("SOP-PDF")
    expect(body).to_have_value("SOP PDF traceable lot")

    picker.set_input_files({"name":"SOP-DOCX.docx","mimeType":"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                            "buffer":docx()})
    expected = "SOP PDF traceable lot\n\nBiên bản nhập kho\n\nKiểm tra đủ số lượng."
    expect(body).to_have_value(expected)

    picker.set_input_files({"name":"broken.png","mimeType":"image/png","buffer":b"not an image"})
    expect(dialog).to_contain_text("Chọn ảnh JPG, PNG hoặc WebP hợp lệ.")
    expect(body).to_have_value(expected)

    ocr_line = "Mã lô SUA-005: 50 hộp."
    for extension, mime in [("png","image/png"),("jpg","image/jpeg"),("webp","image/webp")]:
        image = page.evaluate("""([mime, text]) => {
            const canvas = document.createElement('canvas');
            canvas.width = 1250;
            canvas.height = 240;
            const ctx = canvas.getContext('2d');
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = 'black';
            ctx.font = '60px sans-serif';
            ctx.fillText(text, 45, 115);
            return canvas.toDataURL(mime).split(',')[1];
        }""", [mime, ocr_line])
        picker.set_input_files({"name":f"SOP.{extension}","mimeType":mime,"buffer":b64decode(image)})
        expect(body).to_have_value(re.compile(re.escape(expected) + r"\s+" + re.escape(ocr_line)), timeout=30000)
        expect(title).to_have_value("SOP-PDF")
        if extension != "webp":
            body.fill(expected)

    expected = body.input_value()
    title.fill("Tài liệu nhập thử")
    with page.expect_request(lambda req: "/api/documents?" in req.url and req.method == "POST") as request:
        dialog.get_by_role("button", name="Lưu thông tin").click()
    assert request.value.post_data_json == {"title":"Tài liệu nhập thử","content":expected}
    card = page.get_by_role("button", name="Tài liệu nhập thử", exact=False)
    expect(card).to_be_visible()
    card.click()
    expect(page.get_by_role("dialog")).to_contain_text("Kiểm tra đủ số lượng.")
    dialog.get_by_role("button", name="Chỉnh sửa").click()
    expect(title).to_have_value("Tài liệu nhập thử")
    expect(body).to_have_value(expected)
    title.fill("Tài liệu đã chỉnh sửa")
    body.fill("Đối chiếu lại số lượng đã nhập.")
    dialog.get_by_role("button", name="Lưu thông tin").click()
    edited_card = page.get_by_role("button", name="Tài liệu đã chỉnh sửa", exact=False)
    expect(edited_card).to_be_visible()
    edited_card.click()
    expect(dialog).to_contain_text("Đối chiếu lại số lượng đã nhập.")
    dialog.get_by_role("button", name="Xóa tài liệu").click()
    expect(dialog).to_contain_text("Xóa tài liệu?")
    dialog.get_by_role("button", name="Hủy").click()
    expect(edited_card).to_be_visible()
    edited_card.click()
    dialog.get_by_role("button", name="Xóa tài liệu").click()
    dialog.get_by_role("button", name="Xóa tài liệu").click()
    expect(edited_card).to_have_count(0)
    page.reload()
    expect(page.get_by_role("heading", name="Tài liệu", exact=True)).to_be_visible()
    expect(edited_card).to_have_count(0)

    print("PASS PDF text, scanned PDF feedback, Unicode DOCX, OCR PNG/JPG/WebP, text-only save, edit and confirmed delete")

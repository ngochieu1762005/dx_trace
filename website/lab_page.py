# SPDX-FileCopyrightText: 2026 DX-TRACE contributors
# SPDX-License-Identifier: MIT
"""Public, browser-local warehouse exercise."""
import shutil

CORE = ("domain", "demo", "training-network", "inventory-view", "impact", "workflow", "platform", "process-runtime", "warehouse-lab")


def publish_lab(root, out):
    assets = out / "assets/lab"
    shutil.copytree(root / "website/lab", assets)
    (assets / "core").mkdir()
    for name in CORE:
        shutil.copy2(root / "lib" / (name + ".mjs"), assets / "core")

    for lang, base, alternate in (("vi", "/", "/en/lab/"), ("en", "/en/", "/lab/")):
        def t(vi, en):
            return en if lang == "en" else vi

        title = t("Bàn điều hành thu hồi", "Recall workbench")
        docs = "/docs/en/" if lang == "en" else "/docs/"
        dest = out / base.strip("/") / "lab"
        dest.mkdir(parents=True, exist_ok=True)
        page = f'''<!doctype html>
<html lang="{lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} · DX-TRACE</title><link rel="icon" href="/assets/mark.svg"><link rel="stylesheet" href="/assets/site.css?v=15">
<link rel="stylesheet" href="/assets/lab/workbench.css"><script type="module" src="/assets/lab/workbench.mjs"></script></head>
<body class="lab"><a class="skip" href="#record">{t("Đến hồ sơ lô", "Skip to lot record")}</a>
<header class="lab-nav"><div class="lab-wrap"><a href="{base}"><img width="148" height="32" src="/assets/brand-lockup.svg" alt="DX-TRACE"></a>
<nav><a href="{base}evidence/">{t("Kiểm chứng", "Verify evidence")}</a><a href="{alternate}" id="alternate">{t("English","Tiếng Việt")}</a></nav></div></header>
<main class="lab-wrap"><header class="lab-head"><div><p class="lab-caption">{t("An Nhiên Foods / Kho thực hành", "An Nhiên Foods / Practice warehouse")}</p>
<h1>{title}</h1><p>{t("Tra một lô hàng, thử lệnh xuất và xử lý các phiếu còn mở. Mọi thao tác dùng dữ liệu mẫu trong tab này.", "Look up a lot, test dispatch and reconcile open shipments. All actions use sample records in this tab.")}</p></div>
<button type="button" id="reset" hidden>{t("Làm lại từ đầu", "Reset exercise")}</button></header>
<noscript><p>{t("Bật JavaScript để thao tác. Bạn cũng có thể đọc", "Enable JavaScript to run the exercise, or read")} <a href="{docs}demo/">{t("hướng dẫn thực hành", "the walkthrough")}</a>.</p></noscript>
<div class="lab-layout" id="workbench" hidden>
<aside class="lab-sidebar"><section class="lookup"><h2>{t("Tra cứu lô", "Lot lookup")}</h2>
<label for="query">{t("Mã lô, sản phẩm hoặc mã vạch", "Lot, product or barcode")}</label>
<input type="search" id="query" placeholder="{t("Ví dụ: sua, dau, TOM-102", "Try sua, dau, TOM-102")}">
<label for="lot-list" id="match-count"></label><select id="lot-list"></select></section>
<section class="case-nav"><h2>{t("Ca thực hành", "Practice cases")}</h2>
<a href="#SUA-005"><small>SUA-005</small><b>{t("Đối soát thu hồi", "Reconcile a recall")}</b></a>
<a href="#SUA-006"><small>SUA-006</small><b>{t("Thử cảnh báo nhiệt độ", "Trigger a temperature alert")}</b></a>
<a href="#DAU-101"><small>DAU-101</small><b>{t("Thẩm định lô cách ly", "Review a quarantined lot")}</b></a></section>
<a class="lab-guide" href="{docs}demo/">{t("Hướng dẫn kho có đăng nhập", "Signed-in warehouse guide")}</a></aside>
<article class="lab-record" id="record" tabindex="-1"><section class="lot-head"><div class="lot-line"><span id="code"></span><span id="lot-status"></span></div>
<h2 id="product"></h2><p id="origin"></p><dl class="lot-metrics" id="metrics"></dl></section>
<section class="lab-actions"><h3>{t("Bàn xử lý", "Decision desk")}</h3>
<div class="role"><label for="role">{t("Thử vai trò", "Act as")}</label><select id="role"><option value="warehouse">{t("Nhân viên kho", "Warehouse staff")}</option><option value="manager">{t("Quản lý kho", "Warehouse manager")}</option></select></div>
<p id="guidance"></p><div id="actions"></div><p id="result" role="status"></p></section>
<section class="lab-panel"><h3>{t("Điểm nhận và phiếu giao", "Destinations and shipments")}</h3>
<div id="deliveries"></div></section>
<section class="lab-panel"><h3>{t("Nhiệt độ bảo quản", "Storage temperature")}</h3>
<p id="thermal"></p><canvas id="trend" width="660" height="145" aria-hidden="true"></canvas>
<details id="samples"><summary>{t("Xem từng số đo", "View individual readings")}</summary><ol id="readings"></ol></details></section>
<section class="lab-panel"><h3>{t("Nhật ký phiên thực hành", "Practice session log")}</h3><ol id="log"></ol></section>
</article></div></main></body></html>'''
        (dest / "index.html").write_text(page, encoding="utf-8")

# SPDX-FileCopyrightText: 2026 DX-TRACE contributors
# SPDX-License-Identifier: MIT
# DX-TRACE project authors: Đặng Nhật Minh, Nguyễn Ngọc Hiếu
# SPDX-License-Identifier: MIT
import json
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links=[]
        self.ids=set()
    def handle_starttag(self,tag,attrs):
        for key,value in attrs:
            if key=="id" and value:
                assert value not in self.ids, value
                self.ids.add(value)
            if key in ("href","src") and value:
                self.links.append(value)

root = Path(sys.argv[1]).resolve()
site = "https://dxtrace.hieuds.com"
pages = {}
for path in root.rglob("*.html"):
    parser = Links()
    parser.feed(path.read_text(encoding="utf-8"))
    pages[path] = parser

for path, parser in pages.items():
    for value in parser.links:
        url = urlsplit(value)
        # Sign-in is served by Caddy on the live site, outside the static build.
        if value == f"{site}/login":
            continue
        if url.netloc and url.netloc != urlsplit(site).netloc or url.scheme not in ("", "http", "https"):
            continue
        if url.scheme and not url.netloc:
            continue
        link_path = unquote(url.path)
        if url.netloc or link_path.startswith("/"):
            target = root / link_path.lstrip("/")
        elif link_path:
            target = (path.parent / link_path).resolve()
        else:
            target = path
        assert target.is_relative_to(root), (path, value)
        if target.is_dir():
            target /= "index.html"
        assert target.is_file(), (path, value)
        if target in pages and url.fragment:
            assert unquote(url.fragment) in pages[target].ids, (path, value)
print("Verified links and anchors on", len(pages), "HTML pages")

def check_search(edition, lang):
    entries = json.loads((edition / "assets/search.json").read_text(encoding="utf-8"))
    routes = {entry["path"] for entry in entries}
    assert len(routes) == len(entries) and len(entries) >= 50
    for route in routes:
        path = edition / route
        assert path in pages, path
        assert f'<html lang="{lang}">' in path.read_text(encoding="utf-8"), path
    sections = json.loads((edition / "assets/sections.json").read_text(encoding="utf-8"))
    assert len(sections) > len(entries)
    for item in sections:
        url = urlsplit(item["path"])
        assert url.path in routes and unquote(url.fragment) in pages[edition / url.path].ids, item
    print("Verified", len(routes), lang, "search pages and", len(sections), "sections")
    return routes

docs = root / "docs"
vi_routes = check_search(docs, "vi")
assert check_search(docs / "en", "en") == vi_routes, "Locale routes differ"
assert (root / ".nojekyll").is_file()
assert (docs / "index.html").is_file()
assert (docs / "assets/brand.svg").is_file()
assert (docs / "assets/site.js").is_file()
assert not (docs / "api-explorer").exists(), "Public API Explorer must not be published"
for path, parser in pages.items():
    if path.is_relative_to(docs):
        assert all("api-explorer/" not in link for link in parser.links), path

# Product pages use the selected language in their navigation.
for lang, prefix, alternate in (("vi", "", "/en"), ("en", "/en", "")):
    for route in ("platform", "developers", "applications", "evidence", "benchmarks", "olp"):
        page = root / prefix.strip("/") / route / "index.html"
        assert f'<html lang="{lang}">' in page.read_text(encoding="utf-8"), page
        switch = f"{alternate}/{route}/"
        assert switch in pages[page].links, (page, switch)
        for value in pages[page].links:
            url = urlsplit(value)
            if url.scheme or url.netloc or not url.path.startswith("/"):
                continue
            if value == switch or url.path.startswith("/assets/"):
                continue
            assert url.path.startswith(("/en/", "/docs/en/")) == (lang == "en"), (page, value)
print("Verified navigation for six product pages in each language")

# Every published language pair must have reciprocal sitemap entries.
namespace = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9",
             "x": "http://www.w3.org/1999/xhtml"}
alternates = {}
for element in ET.parse(root/"sitemap.xml").findall("s:url", namespace):
    url = element.findtext("s:loc", namespaces=namespace)
    assert url not in alternates and url.startswith(site + "/"), url
    assert (root/urlsplit(url).path.lstrip("/")/"index.html").is_file(), url
    links = {link.attrib["hreflang"]: link.attrib["href"]
             for link in element.findall("x:link[@rel='alternate']", namespace)}
    assert set(links) == {"vi", "en"} and url in links.values(), url
    alternates[url] = links
for links in alternates.values():
    assert all(alternates[target] == links for target in links.values()), links
for route in vi_routes:
    route = route.removesuffix("index.html")
    assert alternates[site+"/docs/"+route]["en"] == site+"/docs/en/"+route
print("Verified", len(alternates), "paired sitemap URLs")

# Both published walkthroughs must identify the candidate shown on the OLP page.
from platform_pages import TAG

for edition in (root/"docs", root/"docs/en"):
    demo = (edition/"demo/index.html").read_text(encoding="utf-8")
    assert f"/releases/tag/{TAG}" in demo and "git rev-parse" in demo, (edition, "outdated walkthrough")
    assert "<!-- SPDX-FileCopyrightText:" not in demo and "&lt;!-- SPDX-FileCopyrightText:" not in demo

# The signed-in practice workspace stays in the app. Its retired public replica
# must not reappear in the output or in either landing page.
for path in ("lab", "en/lab", "assets/lab"):
    assert not (root / path).exists(), path
for page in (root / "index.html", root / "en/index.html"):
    assert "/lab/" not in page.read_text(encoding="utf-8"), page

#!/usr/bin/env python3
"""Regenerate sitemap.xml (pages and collections). Run from the repository root: python3 tools/generate_sitemap.py"""
import json
from pathlib import Path
site = json.loads(Path("data/site.json").read_text(encoding="utf-8"))["siteUrl"].rstrip("/") + "/"
colls = json.loads(Path("data/collections.json").read_text(encoding="utf-8"))["collections"]
urls = [site + p for p in ["", "explore.html", "collections.html", "about.html", "guestbook.html"]] + [site + "collection.html?c=" + c["id"] for c in colls]
body = "\n".join(f"  <url><loc>{u}</loc></url>" for u in urls)
Path("sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{body}\n</urlset>\n', encoding="utf-8")
print(len(urls), "URLs written to sitemap.xml")

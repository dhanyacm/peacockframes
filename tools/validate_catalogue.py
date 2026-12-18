#!/usr/bin/env python3
"""Check data/photos.json for mistakes: missing files, bad collections, duplicate ids, missing alt text.
Run from the repository root:  python3 tools/validate_catalogue.py   (exit code 1 if there are errors)"""
import json, sys
from pathlib import Path
d = Path("data")
photos = json.loads((d / "photos.json").read_text(encoding="utf-8"))["photos"]
colls = {c["id"] for c in json.loads((d / "collections.json").read_text(encoding="utf-8"))["collections"]}
errors, warns, seen = [], [], set()
for p in photos:
    i = p.get("id", "?")
    if i in seen: errors.append(f"{i}: duplicate id")
    seen.add(i)
    if p.get("collection") not in colls: errors.append(f"{i}: unknown collection '{p.get('collection')}'")
    if not (isinstance(p.get("width"), int) and isinstance(p.get("height"), int) and p["width"] > 0 and p["height"] > 0):
        errors.append(f"{i}: width/height must be positive whole numbers")
    if p.get("placeholder"):
        warns.append(f"{i}: sample placeholder (delete when you add real photographs)"); continue
    if not p.get("file"): errors.append(f"{i}: no file")
    else:
        for w in (480, 1080, 2048):
            if not Path("images/photos", str(w), p["file"]).exists(): errors.append(f"{i}: missing images/photos/{w}/{p['file']}")
    if not p.get("alt"): warns.append(f"{i}: no alt text (describe the photograph for people using screen readers)")
    if not p.get("title"): warns.append(f"{i}: no title")
    if p.get("flickrUrl") and not p["flickrUrl"].startswith("https://"): errors.append(f"{i}: flickrUrl must start with https://")
for w in warns: print("warning:", w)
for e in errors: print("ERROR:  ", e)
print(f"{len(photos)} photographs, {len(errors)} errors, {len(warns)} warnings")
sys.exit(1 if errors else 0)

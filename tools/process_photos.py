#!/usr/bin/env python3
"""Turn photographs into optimised web copies and add them to data/photos.json.

Usage (run from the repository root):
    pip install pillow
    python3 tools/process_photos.py incoming --collection nature
    python3 tools/process_photos.py incoming --meta incoming/_meta.json     # from the Flickr importer
    python3 tools/process_photos.py incoming --collection travel --remove-samples

Put your full-size originals in the `incoming/` folder (it is git-ignored, so originals never
get published). For each image this writes three sizes (480, 1080, 2048 px wide) into
images/photos/<size>/ WITHOUT camera metadata (so GPS location is not published) and adds or
updates a catalogue entry. Then open data/photos.json and fill in title, description, location,
alt text and tags.
"""
import argparse, json, re, sys
from pathlib import Path
try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit("Pillow is required:  pip install pillow")

SIZES = (480, 1080, 2048)
EXTS = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"}

def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-") or "photo"

def exif_date(img):
    try:
        ex = img.getexif()
        v = ex.get_ifd(0x8769).get(0x9003) or ex.get(0x0132)   # DateTimeOriginal, else DateTime
        if v and re.match(r"\d{4}:\d\d:\d\d", v):
            return v[:10].replace(":", "-")
    except Exception:
        pass
    return ""

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("folder", nargs="?", default="incoming")
    ap.add_argument("--collection", default="", help="collection id for every image (e.g. nature)")
    ap.add_argument("--meta", default="", help="JSON sidecar from tools/flickr_import.py (default: <folder>/_meta.json if present)")
    ap.add_argument("--catalog", default="data/photos.json")
    ap.add_argument("--out", default="images/photos")
    ap.add_argument("--remove-samples", action="store_true", help="delete placeholder sample entries from the catalogue")
    ap.add_argument("--overwrite", action="store_true", help="regenerate sizes for photos already in the catalogue")
    a = ap.parse_args()

    folder, catp, out = Path(a.folder), Path(a.catalog), Path(a.out)
    if not folder.is_dir():
        sys.exit(f"Folder not found: {folder}")
    cat = json.loads(catp.read_text(encoding="utf-8"))
    if a.remove_samples:
        cat["photos"] = [p for p in cat["photos"] if not p.get("placeholder")]
    meta_path = Path(a.meta) if a.meta else folder / "_meta.json"
    meta = json.loads(meta_path.read_text(encoding="utf-8")) if meta_path.exists() else {}
    colls = {c["id"] for c in json.loads((catp.parent / "collections.json").read_text(encoding="utf-8"))["collections"]}
    if a.collection and a.collection not in colls:
        sys.exit(f"Unknown collection '{a.collection}'. Choose one of: {', '.join(sorted(colls))}")
    by_id = {p["id"]: p for p in cat["photos"]}
    files = sorted(f for f in folder.iterdir() if f.suffix.lower() in EXTS)
    if not files:
        sys.exit(f"No images found in {folder}")
    done = 0
    for f in files:
        m = meta.get(f.name, {})
        pid = slug(m.get("id") or f.stem)
        out_name = pid + ".jpg"
        existing = by_id.get(pid)
        if existing and not a.overwrite and all((out / str(w) / out_name).exists() for w in SIZES):
            print(f"skip   {f.name} (already in catalogue; use --overwrite to redo)"); continue
        img = Image.open(f); date = exif_date(img)
        img = ImageOps.exif_transpose(img).convert("RGB")
        w0, h0 = img.size
        for w in SIZES:
            tw = min(w, w0)
            sized = img.resize((tw, round(h0 * tw / w0)), Image.LANCZOS) if tw < w0 else img
            (out / str(w)).mkdir(parents=True, exist_ok=True)
            sized.save(out / str(w) / out_name, "JPEG", quality=82, optimize=True, progressive=True)   # no exif written
        r, g, b = img.resize((1, 1), Image.BOX).getpixel((0, 0))
        coll = m.get("collection") or a.collection or (existing or {}).get("collection") or ""
        if not coll:
            print(f"note   {f.name}: no collection given; set \"collection\" in {catp}")
        entry = {
            "id": pid, "file": out_name,
            "title": m.get("title") or (existing or {}).get("title") or f.stem.replace("_", " ").replace("-", " ").strip().title(),
            "collection": coll,
            "description": m.get("description") or (existing or {}).get("description", ""),
            "alt": (existing or {}).get("alt") or m.get("title") or "",
            "location": (existing or {}).get("location", ""),
            "date": m.get("date") or (existing or {}).get("date") or date,
            "tags": m.get("tags") or (existing or {}).get("tags", []),
            "featured": (existing or {}).get("featured", False),
            "flickrUrl": m.get("flickrUrl") or (existing or {}).get("flickrUrl", ""),
            "width": w0, "height": h0, "color": "#%02x%02x%02x" % (r, g, b),
        }
        if existing:
            existing.update(entry)
        else:
            cat["photos"].append(entry); by_id[pid] = entry
        done += 1; print(f"added  {f.name} -> {out_name}  ({w0}x{h0})")
    catp.write_text(json.dumps(cat, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"\n{done} photograph(s) processed. Edit {catp} to add alt text, location and tags, then run tools/validate_catalogue.py")

if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Import YOUR OWN public photographs and metadata from Flickr (standard library only).

Setup (once):
  1. Sign in to Flickr and request a free non-commercial API key at https://www.flickr.com/services/apps/create/apply
  2. Put it in an environment variable. Never paste it into website files or commit it:
       Windows (Git Bash):  export FLICKR_API_KEY=your_key_here
       Windows (cmd):       set FLICKR_API_KEY=your_key_here
Run from the repository root:
    python3 tools/flickr_import.py --user dhanyacm                 # metadata only -> incoming/_meta.json
    python3 tools/flickr_import.py --user dhanyacm --download      # also download the largest available size
    python3 tools/flickr_import.py --user dhanyacm --download --map tools/collection-map.json
Then:
    python3 tools/process_photos.py incoming                        # makes web sizes and updates data/photos.json

Notes
  * Only public photographs of the named account are read. Flickr only offers the original size
    ("url_o") for photos whose owner allows downloads; otherwise the largest size Flickr offers
    (usually 1024-2048 px) is used. If you have the originals on your computer, use those instead.
  * GPS coordinates are kept in _meta.json for your reference only; process_photos.py never publishes them.
  * Keep the photographs' attribution: each catalogue entry stores the Flickr page in "flickrUrl".
"""
import argparse, json, os, sys, time, urllib.parse, urllib.request
from pathlib import Path

API = "https://api.flickr.com/services/rest/"
EXTRAS = "description,date_taken,geo,tags,o_dims,license,path_alias,original_format,url_o,url_l,url_c,url_z"
SIZE_ORDER = ("url_o", "url_l", "url_c", "url_z")

def call(base, key, method, **params):
    q = dict(method=method, api_key=key, format="json", nojsoncallback=1, **params)
    url = base + "?" + urllib.parse.urlencode(q)
    for attempt in range(3):
        try:
            with urllib.request.urlopen(url, timeout=30) as r:
                data = json.load(r)
            break
        except Exception as e:
            if attempt == 2: sys.exit(f"Flickr request failed ({method}): {e}")
            time.sleep(1.5 * (attempt + 1))
    if data.get("stat") != "ok":
        sys.exit(f"Flickr said no ({method}): code {data.get('code')} - {data.get('message')}")
    return data

def resolve_user(base, key, user):
    if user.endswith("@N00") or "@N" in user:
        return user
    url = user if user.startswith("http") else f"https://www.flickr.com/photos/{user}/"
    return call(base, key, "flickr.urls.lookupUser", url=url)["user"]["id"]

def paged(base, key, method, listkey, **params):
    page = 1
    while True:
        d = call(base, key, method, page=page, per_page=500, **params)[listkey]
        for p in d["photo"]:
            yield p
        if page >= int(d.get("pages", 1)): break
        page += 1

def normalise(p, nsid, albums):
    desc = p.get("description")
    desc = desc.get("_content", "") if isinstance(desc, dict) else (desc or "")
    owner = p.get("pathalias") or p.get("path_alias") or nsid
    best = next((p[k] for k in SIZE_ORDER if p.get(k)), "")
    geo = {"latitude": p.get("latitude"), "longitude": p.get("longitude")} if p.get("latitude") not in (None, 0, "0") else {}
    return {
        "id": str(p["id"]), "title": p.get("title", "").strip(), "description": desc.strip(),
        "date": (p.get("datetaken") or "")[:10], "tags": [t for t in (p.get("tags") or "").split() if t],
        "flickrUrl": f"https://www.flickr.com/photos/{owner}/{p['id']}", "albums": albums.get(str(p["id"]), []),
        "license": p.get("license"), "downloadUrl": best, "geo": geo,
    }

def pick_collection(m, mapping):
    for key in m["albums"] + m["tags"]:
        for name, coll in mapping.items():
            if name.lower() == key.lower(): return coll
    return ""

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--user", required=True, help="Flickr username/alias (e.g. dhanyacm), profile URL, or NSID")
    ap.add_argument("--api-key", default=os.environ.get("FLICKR_API_KEY", ""))
    ap.add_argument("--out", default="incoming")
    ap.add_argument("--download", action="store_true")
    ap.add_argument("--map", default="", help="JSON mapping of Flickr album names or tags to collection ids")
    ap.add_argument("--max", type=int, default=0, help="limit number of photos (for a trial run)")
    ap.add_argument("--api-base", default=API, help=argparse.SUPPRESS)
    a = ap.parse_args()
    if not a.api_key: sys.exit("Set FLICKR_API_KEY (see the top of this file).")
    mapping = json.loads(Path(a.map).read_text(encoding="utf-8")) if a.map else {}
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True)

    nsid = resolve_user(a.api_base, a.api_key, a.user); print("Flickr user id:", nsid)
    albums = {}
    try:
        sets = call(a.api_base, a.api_key, "flickr.photosets.getList", user_id=nsid)["photosets"]["photoset"]
        for s in sets:
            title = s["title"]["_content"] if isinstance(s["title"], dict) else s["title"]
            for p in paged(a.api_base, a.api_key, "flickr.photosets.getPhotos", "photoset", photoset_id=s["id"], user_id=nsid):
                albums.setdefault(str(p["id"]), []).append(title)
        print(f"{len(sets)} albums read")
    except SystemExit as e:
        print("(albums skipped:", e, ")")

    meta, n = {}, 0
    for p in paged(a.api_base, a.api_key, "flickr.people.getPublicPhotos", "photos", user_id=nsid, extras=EXTRAS):
        m = normalise(p, nsid, albums); n += 1
        m["collection"] = pick_collection(m, mapping)
        name = m["id"] + ".jpg"
        if a.download and m["downloadUrl"]:
            dest = out / name
            if not dest.exists():
                try:
                    urllib.request.urlretrieve(m["downloadUrl"], dest); time.sleep(0.3)
                except Exception as e:
                    print("download failed:", m["id"], e); continue
        meta[name] = m
        if a.max and n >= a.max: break
    (out / "_meta.json").write_text(json.dumps(meta, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"{len(meta)} photographs written to {out/'_meta.json'}" + (" and downloaded" if a.download else ""))
    unmapped = sum(1 for m in meta.values() if not m["collection"])
    if unmapped: print(f"{unmapped} have no collection yet: pass --map, or choose with process_photos.py --collection")

if __name__ == "__main__":
    main()

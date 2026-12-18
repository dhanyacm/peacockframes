# Peacock Frames

*A world, in passing.* The personal photography journal of Dhanya CM. A static site (HTML, CSS, vanilla JavaScript, JSON) for GitHub Pages: no framework, no build step, no backend.

## Status: what works and what still needs your setup
| Area | State |
|---|---|
| Home, Explore, Collections, About, Guestbook, masonry gallery, search, filters, viewer, share link | Built and tested in a browser (desktop and phone width) |
| Photographs | **Sample placeholders only.** The images in the original repo were template stock photos, not yours, so they were not used (they are kept in `legacy/`). Add your photographs as described below. |
| Comments and guestbook | Code is in place and tested against a stand-in for Disqus, **but not against live Disqus**. Nothing shows as working until you set a Disqus shortname (see "Comments"). |
| Flickr import | `tools/flickr_import.py` is tested against a local imitation of the Flickr API, **not against your live account**. It needs your free API key. |
| Instagram | Add your profile URL to `data/site.json` (`"instagram"`). Until then the links are hidden. |

## Run locally
The pages load JSON files, so use a local web server (opening the file by double-click will not work):

    python3 -m http.server 8000      # then open http://localhost:8000

## Folder guide
    index.html explore.html collections.html collection.html about.html guestbook.html
    css/pf.css           styles          js/*.js   behaviour (no libraries)
    data/site.json       site text, links, comments settings
    data/collections.json  the eight collections
    data/photos.json     THE PHOTO CATALOGUE (edit this)
    images/photos/{480,1080,2048}/   web copies of your photographs
    tools/               helper scripts (Python 3)
    legacy/              the original site, untouched, for your review

## Adding photographs

### Option A - from your own originals (recommended)
1. Install Python 3 and Pillow once: `pip install pillow`
2. Copy full-size photographs into a folder called `incoming/` (it is git-ignored, so originals are never published).
3. Run, for example: `python3 tools/process_photos.py incoming --collection nature --remove-samples`
   (collections: `nature portraits everyday-life architecture flowers animals travel art`)
4. The script writes three sizes into `images/photos/` (camera metadata and GPS are **removed**), reads the capture date, and adds entries to `data/photos.json`.
5. Open `data/photos.json` and fill in `title`, `alt`, `description`, `location`, `tags`, `featured`.
6. Check: `python3 tools/validate_catalogue.py`, then commit and push.

### Option B - import metadata and pictures from Flickr
1. Request a free non-commercial API key at https://www.flickr.com/services/apps/create/apply
2. Keep it out of the website and out of Git. Set it only in your terminal:
   `export FLICKR_API_KEY=your_key` (Git Bash) or `set FLICKR_API_KEY=your_key` (cmd).
3. Edit `tools/collection-map.json` so your Flickr album names or tags map to collection ids.
4. `python3 tools/flickr_import.py --user dhanyacm --download --map tools/collection-map.json`
5. `python3 tools/process_photos.py incoming --remove-samples`
6. Fill in `alt` text and `location` in `data/photos.json` (Flickr has neither), then validate and commit.

Flickr offers the original size only for photographs whose owner allows downloads; otherwise the script takes the largest size Flickr offers. For the best quality, use Option A with your originals and keep Flickr only as the archive link. The website never depends on Flickr being up: it uses its own copies, and `flickrUrl` just adds a "View on Flickr" link.

### Option C - by hand
Resize to 480, 1080 and 2048 px wide, save as `images/photos/<size>/<name>.jpg`, and add an entry like this to `data/photos.json`:

    {
      "id": "peacock-at-dawn",          // unique, lowercase, no spaces. Comments are tied to this id: do not change it later
      "file": "peacock-at-dawn.jpg",    // the file name in each size folder
      "title": "Peacock at dawn",
      "collection": "animals",          // one of the ids in data/collections.json
      "description": "Short caption (optional).",
      "alt": "A peacock with its tail folded, standing on a stone wall in early light",
      "location": "Bengaluru, India",
      "date": "2024-03-15",             // or any text, e.g. "March 2024"
      "tags": ["peacock", "birds", "dawn"],
      "featured": true,                 // the first featured photo of a collection is its cover; the first featured photo overall is the home page picture
      "flickrUrl": "https://www.flickr.com/photos/dhanyacm/1234567890",
      "width": 3000, "height": 2000     // original proportions; keeps the grid from jumping while images load
    }

To choose a specific collection cover, put a photo id in `"cover"` in `data/collections.json`.

## Comments and guestbook (Disqus)
Each photograph has its own comment thread (identifier `photo-<id>`) and the guestbook is the thread `guestbook`. Disqus is loaded only when a visitor clicks "Show comments". No secret keys are used anywhere in the site.

Setup:
1. Create a free Disqus account and a site at https://disqus.com/admin/create/ . Note the **shortname**.
2. Put it in `data/site.json`: `"comments": { "provider": "disqus", "shortname": "your-shortname" }`
3. In Disqus Admin: Settings → add your site address under trusted domains (`dhanyacm.github.io`, and any custom domain).
4. Community/General settings: allow guest commenting.
5. Moderation Settings: set pre-moderation so comments wait for approval. Disqus holds guest comments for approval in any case.
6. Spam: Disqus's spam filtering is part of its free plan; keep it on and review the Moderation panel.
7. Test (see "Before you go live").

Moderating: sign in at disqus.com → Moderate. Approve, mark as spam, or delete there. You can also reply to the notification emails.

Things to know about Disqus:
- Guests must give an email address (Disqus does not verify it), so "email optional" is not possible with Disqus.
- The free Basic plan is paid for by advertising. Disqus says ads are optional for personal blogs and that small non-commercial sites can apply for a free ad-free plan: ask Disqus support, or pay for an ad-free plan.
- Disqus is a third-party service that sets cookies and loads its own scripts. Mention it in a privacy note if you wish.
- If you outgrow it, Cusdis (open source, guest comments hidden until approved) is a lighter alternative but needs its own account or hosting. Swap the code in `js/comments.js`; the rest of the site does not change.

## Settings in `data/site.json`
`title`, `tagline`, `intro` (home page), `about.paragraphs`, `about.inspiration` (add your own paragraph about the name Peacock Frames; it appears on the About page when not empty), `flickr`, `instagram`, `copyright`, `siteUrl`, `pageSize`.

## Deploying (GitHub Pages)
1. Repository → Settings → Pages → Build from branch → `master` (or the branch you use), folder `/ (root)`.
2. This site has no Jekyll build (`.nojekyll` is present); all paths are relative, so it works at `https://dhanyacm.github.io/peacockframes/` or at a custom domain.
3. If you use a custom domain, update `siteUrl` in `data/site.json`, `robots.txt`, and run `python3 tools/generate_sitemap.py`.
4. Share links (`explore.html?photo=<id>`) open the viewer on that photograph. A static site cannot give each photograph its own social-preview image; shared links preview the page, not the picture.

## Before you go live
- [ ] Replace the sample placeholders with your photographs; run `tools/validate_catalogue.py`.
- [ ] Add alt text for every photograph.
- [ ] Add your Instagram URL to `data/site.json`.
- [ ] Set up Disqus and post a test comment on a photograph and in the guestbook; approve it in the Disqus panel and confirm it appears.
- [ ] Run the Flickr importer once with your real API key (try `--max 5` first).
- [ ] Delete `legacy/` when you no longer need it (`git rm -r legacy`).

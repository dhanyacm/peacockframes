/* Peacock Frames core: data loading, header/footer, tiles, masonry. Vanilla JS, no dependencies. */
(function () {
  "use strict";
  const PF = (window.PF = {});
  const SIZES = [480, 1080, 2048];

  /* ---------- helpers ---------- */
  PF.el = function (tag, attrs, kids) {
    const n = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else n.setAttribute(k, v === true ? "" : v);
    }
    [].concat(kids || []).forEach(c => n.append(c && c.nodeType ? c : document.createTextNode(c == null ? "" : c)));
    return n;
  };
  const el = PF.el;
  PF.param = k => new URLSearchParams(location.search).get(k);
  PF.norm = s => (s || "").toString().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  PF.safeUrl = u => (/^https?:\/\//i.test(u || "") ? u : "");
  PF.fmtDate = function (d) {
    const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(d || "");
    if (!m) return d || "";
    return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  };
  PF.toast = function (msg) {
    const t = el("div", { class: "toast", role: "status", text: msg });
    document.body.append(t); setTimeout(() => t.remove(), 2200);
  };

  /* ---------- data ---------- */
  let cache;
  PF.data = function () {
    if (!cache) {
      const get = u => fetch(u).then(r => { if (!r.ok) throw new Error(u + " " + r.status); return r.json(); });
      cache = Promise.all([get("data/site.json"), get("data/collections.json"), get("data/photos.json")]).then(([site, c, p]) => {
        const photos = p.photos.slice();
        const colls = c.collections.map(x => Object.assign({}, x));
        colls.forEach(col => {
          col.count = photos.filter(ph => ph.collection === col.id).length;
          col.coverPhoto = photos.find(ph => ph.id === col.cover) || photos.find(ph => ph.collection === col.id && ph.featured) || photos.find(ph => ph.collection === col.id) || null;
        });
        return { site, collections: colls, photos, byId: id => photos.find(x => x.id === id), collName: id => (colls.find(x => x.id === id) || {}).title || id };
      });
    }
    return cache;
  };
  PF.fail = function (node, msg) {
    node.replaceChildren(el("p", { class: "empty", text: msg || "The photographs could not be loaded. If you opened the file directly from disk, run a local web server (see the README)." }));
  };

  /* ---------- images ---------- */
  PF.src = (p, w) => (p.file ? "images/photos/" + w + "/" + encodeURI(p.file) : "");
  PF.srcset = p => p.file ? SIZES.slice(0, 2).map(w => PF.src(p, w) + " " + w + "w").join(", ") : "";
  PF.altOf = p => p.alt || p.title || "Photograph";
  PF.placeholder = function (p, label) {
    return el("div", { class: "ph", role: "img", "aria-label": PF.altOf(p), style: "background:" + (p.color || "#8a7f5f") }, label == null ? "Placeholder" : label);
  };

  PF.tile = function (p, onOpen) {
    const b = el("button", { class: "tile", type: "button", "aria-label": "Open photograph: " + (p.title || PF.altOf(p)), style: "aspect-ratio:" + p.width + "/" + p.height + ";background:" + (p.color || "#d8c9a2") });
    if (p.file) {
      const img = el("img", { src: PF.src(p, 480), srcset: PF.srcset(p), sizes: "(max-width:700px) 50vw,(max-width:1100px) 33vw,25vw", width: p.width, height: p.height, alt: PF.altOf(p), loading: "lazy", decoding: "async" });
      const done = () => img.classList.add("in");
      if (img.complete && img.naturalWidth) done(); else { img.addEventListener("load", done); img.addEventListener("error", done); }
      b.append(img);
    } else b.append(PF.placeholder(p, "Sample"));
    if (p.title) b.append(el("span", { class: "cap", text: p.title }));
    b.addEventListener("click", () => onOpen(p, b));
    return b;
  };

  /* ---------- masonry: shortest-column placement using known aspect ratios (no layout shift) ---------- */
  PF.masonry = function (container) {
    let cols = [], heights = [], shown = [], n = 0, make = null;
    const count = () => { const w = container.clientWidth; return w < 700 ? 2 : w < 1100 ? 3 : 4; };
    const build = () => {
      n = count(); cols = []; heights = new Array(n).fill(0);
      container.replaceChildren(...Array.from({ length: n }, () => { const c = el("div", { class: "mcol" }); cols.push(c); return c; }));
    };
    const add = p => {
      let k = 0; for (let i = 1; i < n; i++) if (heights[i] < heights[k]) k = i;
      cols[k].append(make(p)); heights[k] += p.height / p.width + 0.02;
    };
    let timer;
    window.addEventListener("resize", () => { clearTimeout(timer); timer = setTimeout(() => { if (count() !== n && shown.length) { build(); shown.forEach(add); } }, 150); });
    return {
      reset(list, factory) { make = factory; shown = []; build(); this.append(list); },
      append(list) { list.forEach(p => { shown.push(p); add(p); }); },
    };
  };

  /* ---------- header / footer ---------- */
  const NAV = [["index.html", "Home"], ["explore.html", "Explore"], ["collections.html", "Collections"], ["about.html", "About"], ["guestbook.html", "Guestbook"]];
  PF.chrome = function (site) {
    const cur = document.body.dataset.nav || "";
    const items = NAV.map(([h, t]) => el("li", {}, el("a", { href: h, text: t, "aria-current": h === cur ? "page" : null })));
    const ext = [];
    if (PF.safeUrl(site.flickr)) ext.push(["Flickr", site.flickr]);
    if (PF.safeUrl(site.instagram)) ext.push(["Instagram", site.instagram]);
    if (ext.length) items.push(el("li", { class: "sep", "aria-hidden": "true" }));
    ext.forEach(([t, h]) => items.push(el("li", {}, el("a", { class: "ext", href: h, target: "_blank", rel: "noopener", text: t + " ↗" }))));
    const nav = el("nav", { class: "nav", id: "nav", "aria-label": "Main" }, el("ul", {}, items));
    const toggle = el("button", { class: "nav-toggle", "aria-expanded": "false", "aria-controls": "nav", text: "Menu" });
    toggle.addEventListener("click", () => { const o = nav.classList.toggle("open"); toggle.setAttribute("aria-expanded", o); });
    document.body.prepend(el("header", { class: "site-header" }, el("div", { class: "wrap" }, [el("a", { class: "brand", href: "index.html", text: site.title }), toggle, nav])));
    document.body.prepend(el("a", { class: "skip", href: "#main", text: "Skip to content" }));
    const follow = ext.map(([t, h], i) => [i ? " · " : "", el("a", { href: h, target: "_blank", rel: "noopener", text: t })]).flat();
    document.body.append(el("footer", { class: "site-footer" }, el("div", { class: "wrap" }, [
      el("div", {}, [el("p", { class: "tg", text: site.tagline }), el("p", { text: site.copyright })]),
      el("div", {}, [el("p", {}, NAV.flatMap(([h, t], i) => [i ? " · " : "", el("a", { href: h, text: t })])), follow.length ? el("p", {}, ["Follow the journey: ", ...follow]) : null]),
    ])));
  };

  PF.setMeta = function (title, desc) {
    document.title = title;
    const m = document.querySelector('meta[name="description"]'); if (m && desc) m.content = desc;
  };

  PF.boot = function (init) {
    document.addEventListener("DOMContentLoaded", async () => {
      let d;
      try { d = await PF.data(); } catch (e) { return PF.fail(document.getElementById("main") || document.body); }
      PF.chrome(d.site);
      init && init(d);
    });
  };
})();

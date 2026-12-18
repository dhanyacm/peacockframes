/* Explore (all photographs) and single-collection gallery pages: search, filter, progressive loading. */
(function () {
  "use strict";
  const { el, norm } = PF;
  PF.boot(d => {
    PF.comments.set(d.site.comments); PF.lightbox.init(d);
    const fixed = document.body.dataset.fixed === "collection";
    const cid = fixed ? PF.param("c") : "";
    const coll = d.collections.find(c => c.id === cid);
    const grid = document.getElementById("grid"), q = document.getElementById("q"), chips = document.getElementById("chips"), tagsEl = document.getElementById("tags"),
          count = document.getElementById("count"), more = document.getElementById("more"), moreBtn = document.getElementById("moreBtn"), note = document.getElementById("note");
    if (fixed) {
      if (!coll) { document.getElementById("head").replaceChildren(el("h1", { text: "Collection not found" }), el("p", {}, el("a", { href: "collections.html", text: "Browse all collections" }))); grid.remove(); return; }
      PF.setMeta(coll.title + " | Peacock Frames", coll.subtitle + ". " + coll.description);
      document.getElementById("head").replaceChildren(el("p", { class: "eyebrow", text: coll.subtitle }), el("h1", { text: coll.title }), el("p", { text: coll.description }));
    }
    if (d.photos.some(p => p.placeholder)) note.hidden = false;

    const pool = fixed ? d.photos.filter(p => p.collection === cid) : d.photos;
    const state = { c: fixed ? "" : (PF.param("c") || ""), q: PF.param("q") || "", t: PF.param("tag") || "" };
    if (!fixed && !d.collections.some(c => c.id === state.c)) state.c = "";
    q.value = state.q;

    const hay = p => norm([p.title, p.description, p.location, p.date, d.collName(p.collection), ...(p.tags || [])].join(" "));
    const m = PF.masonry(grid), size = d.site.pageSize || 24;
    let filtered = [], shown = 0, io;

    const sync = () => {
      const u = new URL(location.href);
      [["c", state.c], ["q", state.q], ["tag", state.t]].forEach(([k, v]) => { if (fixed && k === "c") return; v ? u.searchParams.set(k, v) : u.searchParams.delete(k); });
      history.replaceState(history.state, "", u);
    };
    const open = (p, b) => PF.lightbox.open(filtered, p, b);

    const render = () => {
      const terms = norm(state.q).split(/\s+/).filter(Boolean);
      filtered = pool.filter(p => (!state.c || p.collection === state.c) && (!state.t || (p.tags || []).includes(state.t)) && terms.every(t => hay(p).includes(t)));
      shown = 0; grid.hidden = false;
      if (!filtered.length) {
        grid.replaceChildren(el("p", { class: "empty", text: pool.length ? "No photographs match. Try a different word or filter." : "No photographs here yet." }));
        count.textContent = "0 photographs"; more.hidden = true; return;
      }
      m.reset([], p => PF.tile(p, open)); loadMore(); sync();
    };
    const loadMore = () => {
      const next = filtered.slice(shown, shown + size); shown += next.length; m.append(next);
      count.textContent = "Showing " + shown + " of " + filtered.length + (filtered.length === 1 ? " photograph" : " photographs");
      more.hidden = shown >= filtered.length;
    };
    moreBtn.addEventListener("click", loadMore);
    if ("IntersectionObserver" in window) { io = new IntersectionObserver(es => { if (es[0].isIntersecting && !more.hidden) loadMore(); }, { rootMargin: "600px" }); io.observe(more); }

    if (!fixed) {
      const mk = (label, val, key) => { const b = el("button", { class: "chip", type: "button", "aria-pressed": "false", text: label }); b.dataset.v = val; b.addEventListener("click", () => { state[key] = state[key] === val && val ? "" : val; paint(); render(); }); return b; };
      chips.replaceChildren(mk("All", "", "c"), ...d.collections.filter(c => c.count).map(c => mk(c.title, c.id, "c")));
    }
    const tagCount = {}; pool.forEach(p => (p.tags || []).forEach(t => { if (t !== "sample") tagCount[t] = (tagCount[t] || 0) + 1; }));
    const topTags = Object.keys(tagCount).filter(t => !d.collections.some(c => c.id === t)).sort((a, b) => tagCount[b] - tagCount[a]).slice(0, 14);
    if (topTags.length) tagsEl.replaceChildren(...topTags.map(t => { const b = el("button", { class: "chip", type: "button", "aria-pressed": "false", text: "#" + t }); b.dataset.v = t; b.addEventListener("click", () => { state.t = state.t === t ? "" : t; paint(); render(); }); return b; }));
    else tagsEl.hidden = true;
    const paint = () => {
      chips.querySelectorAll(".chip").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === state.c)));
      tagsEl.querySelectorAll(".chip").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === state.t)));
    };
    let timer; q.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(() => { state.q = q.value; render(); }, 180); });
    paint(); render();

    const id = PF.param("photo");
    if (id) { const p = d.byId(id); if (p) { const list = filtered.some(x => x.id === id) ? filtered : d.photos; PF.lightbox.open(list, p); } }
  });
})();

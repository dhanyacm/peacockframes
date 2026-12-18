/* Photograph viewer: large image, details, prev/next, share link, comments. Needs pf.js and comments.js. */
(function () {
  "use strict";
  const { el } = PF;
  let box, stage, info, countEl, list = [], idx = 0, opener = null, pushed = false, base = "";
  let commentsWanted = false, d;

  PF.shareUrl = id => new URL("explore.html?photo=" + encodeURIComponent(id), location.href).href;

  function build() {
    const close = el("button", { class: "lb-btn lb-close", type: "button", "aria-label": "Close viewer", text: "×" });
    const prev = el("button", { class: "lb-btn lb-prev", type: "button", "aria-label": "Previous photograph", text: "‹" });
    const next = el("button", { class: "lb-btn lb-next", type: "button", "aria-label": "Next photograph", text: "›" });
    countEl = el("div", { class: "lb-count", "aria-live": "polite" });
    stage = el("div", { class: "lb-stage" });
    info = el("aside", { class: "lb-info", "aria-label": "Photograph details" });
    box = el("div", { id: "lb", role: "dialog", "aria-modal": "true", "aria-label": "Photograph viewer" },
      el("div", { class: "lb-grid" }, [el("div", { class: "lb-stage-wrap", style: "position:relative;min-height:0" }, [close, countEl, prev, next, stage]), info]));
    box.querySelector(".lb-stage-wrap").style.cssText = "position:relative;min-height:0;height:100%";
    close.onclick = () => PF.lightbox.close(); prev.onclick = () => go(-1); next.onclick = () => go(1);
    document.addEventListener("keydown", e => {
      if (!box.classList.contains("open")) return;
      const t = e.target, typing = t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable);
      if (e.key === "Escape") PF.lightbox.close();
      else if (!typing && e.key === "ArrowLeft") go(-1);
      else if (!typing && e.key === "ArrowRight") go(1);
      else if (e.key === "Tab") {
        const a = document.activeElement;
        if (a !== document.body && !box.contains(a)) return;
        const f = [...box.querySelectorAll("button,a[href],[tabindex]:not([tabindex='-1'])")].filter(x => x.offsetParent !== null);
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (a === document.body || (e.shiftKey && a === first)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
        else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
      }
    });
    let x0 = null;
    stage.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener("touchend", e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); });
    document.body.append(box);
    window.addEventListener("popstate", () => {
      const id = PF.param("photo");
      if (!id && box.classList.contains("open")) { hide(); }
      else if (id && !box.classList.contains("open")) { const i = list.findIndex(p => p.id === id); if (i >= 0) { show(i); } }
    });
  }

  function go(dir) { if (list.length > 1) { show((idx + dir + list.length) % list.length); replaceUrl(); } }
  function replaceUrl() { const u = new URL(location.href); u.searchParams.set("photo", list[idx].id); history.replaceState({ pf: 1 }, "", u); }

  function show(i) {
    idx = i; const p = list[i];
    box.classList.add("open"); document.body.classList.add("lb-open");
    countEl.textContent = (i + 1) + " / " + list.length;
    stage.replaceChildren();
    if (p.file) {
      const img = el("img", { src: PF.src(p, 2048), alt: PF.altOf(p) });
      const done = () => img.classList.add("in");
      img.addEventListener("load", done); img.addEventListener("error", done); stage.append(img);
    } else {
      const ph = PF.placeholder(p, "Placeholder: your photograph will appear here");
      ph.style.aspectRatio = p.width + "/" + p.height;
      stage.append(ph);
    }
    renderInfo(p);
    [list[(i + 1) % list.length], list[(i - 1 + list.length) % list.length]].forEach(n => { if (n && n.file) new Image().src = PF.src(n, 2048); });
    setTimeout(() => box.querySelector(".lb-close").focus({ preventScroll: true }), 0);
  }

  function renderInfo(p) {
    const meta = [p.location, PF.fmtDate(p.date)].filter(Boolean).join(" · ");
    const acts = el("div", { class: "lb-actions" });
    const share = el("button", { class: "btn light small", type: "button", text: "Share" });
    share.onclick = async () => {
      const url = PF.shareUrl(p.id);
      try { if (navigator.share) { await navigator.share({ title: p.title || d.site.title, url }); return; } } catch (e) { if (e && e.name === "AbortError") return; }
      try { await navigator.clipboard.writeText(url); PF.toast("Link copied"); } catch (e) { window.prompt("Copy this link", url); }
    };
    acts.append(share);
    if (PF.safeUrl(p.flickrUrl)) acts.append(el("a", { class: "btn light small", href: p.flickrUrl, target: "_blank", rel: "noopener", text: "View on Flickr ↗" }));
    PF.comments.release();
    const cm = el("div", { class: "cm-box", tabindex: "-1" });
    info.replaceChildren(...[
      el("p", { class: "eyebrow", text: d.collName(p.collection) }),
      el("h2", { text: p.title || "Untitled" }),
      meta ? el("p", { class: "lb-meta", text: meta }) : null,
      p.description ? el("p", { text: p.description }) : null,
      p.tags && p.tags.length ? el("p", { class: "lb-meta", text: p.tags.filter(t => t !== "sample").map(t => "#" + t).join("  ") }) : null,
      acts, cm,
      el("p", { class: "lb-credit", text: d.site.copyright })
    ].filter(Boolean));
    PF.comments.photoSection(cm, p, commentsWanted, () => { commentsWanted = true; });
  }

  function hide() {
    box.classList.remove("open"); document.body.classList.remove("lb-open"); PF.comments.release();
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    opener = null;
  }

  PF.lightbox = {
    init(data) { d = data; if (!box) build(); },
    open(photos, p, openerEl) {
      list = photos.some(x => x.id === p.id) ? photos : [p].concat(photos); opener = openerEl || document.activeElement;
      const u = new URL(location.href);
      if (!PF.param("photo")) { u.searchParams.set("photo", p.id); history.pushState({ pf: 1 }, "", u); pushed = true; } else { u.searchParams.set("photo", p.id); history.replaceState({ pf: 1 }, "", u); }
      show(list.findIndex(x => x.id === p.id));
    },
    close() {
      if (!box || !box.classList.contains("open")) return;
      const u = new URL(location.href);
      if (pushed) { pushed = false; history.back(); } else { u.searchParams.delete("photo"); history.replaceState({}, "", u); hide(); }
      if (box.classList.contains("open")) hide();
    },
  };
})();

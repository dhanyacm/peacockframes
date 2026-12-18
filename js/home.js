(function () {
  "use strict";
  const { el } = PF;
  PF.boot(d => {
    const s = d.site;
    const hero = document.getElementById("hero-bg"), credit = document.getElementById("credit");
    const hp = d.photos.find(p => p.featured && p.file && !p.placeholder) || d.photos.find(p => p.file && !p.placeholder);
    if (hp) {
      hero.replaceChildren(el("img", { class: "bg", src: PF.src(hp, 2048), srcset: PF.src(hp, 1080) + " 1080w, " + PF.src(hp, 2048) + " 2048w", sizes: "100vw", alt: PF.altOf(hp), fetchpriority: "high" }));
      credit.textContent = [hp.title, hp.location].filter(Boolean).join(", ");
    }
    document.getElementById("intro").textContent = s.intro;
    const grid = document.getElementById("coll-grid");
    const ratios = [1.25, 0.8, 1, 1.4, 0.9, 1.15, 0.75, 1.1];
    grid.replaceChildren(...d.collections.map((c, i) => {
      const p = c.coverPhoto, r = p ? p.height / p.width : ratios[i % ratios.length];
      const box = el("div", { class: "box", style: "aspect-ratio:1/" + r.toFixed(3) });
      if (p && p.file) box.append(el("img", { src: PF.src(p, 1080), srcset: PF.srcset(p), sizes: "(max-width:700px) 100vw,33vw", alt: PF.altOf(p), loading: "lazy", width: p.width, height: p.height }));
      else box.append(el("div", { class: "ph", style: "background:" + (p ? p.color : "#7a7a45"), "aria-hidden": "true" }));
      return el("a", { class: "coll", href: "collection.html?c=" + c.id, "aria-label": c.title + ", " + c.subtitle }, [box, el("div", { class: "label" }, [el("h3", { text: c.title }), el("span", { text: c.subtitle + (c.count ? " · " + c.count : "") })])]);
    }));
    const f = document.getElementById("follow");
    f.append(el("a", { class: "btn light", href: s.flickr, target: "_blank", rel: "noopener", text: "Flickr archive ↗" }));
    if (PF.safeUrl(s.instagram)) f.append(el("a", { class: "btn light", href: s.instagram, target: "_blank", rel: "noopener", text: "Follow on Instagram ↗" }));
    else document.getElementById("insta-line").hidden = true;
  });
})();

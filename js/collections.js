(function () {
  "use strict";
  const { el } = PF;
  PF.boot(d => {
    const ratios = [1.25, 0.8, 1, 1.4, 0.9, 1.15, 0.75, 1.1];
    document.getElementById("coll-grid").replaceChildren(...d.collections.map((c, i) => {
      const p = c.coverPhoto, r = p ? p.height / p.width : ratios[i % ratios.length];
      const box = el("div", { class: "box", style: "aspect-ratio:1/" + r.toFixed(3) });
      if (p && p.file) box.append(el("img", { src: PF.src(p, 1080), srcset: PF.srcset(p), sizes: "(max-width:700px) 100vw,33vw", alt: PF.altOf(p), loading: "lazy", width: p.width, height: p.height }));
      else box.append(el("div", { class: "ph", style: "background:" + (p ? p.color : "#7a7a45"), "aria-hidden": "true" }));
      return el("a", { class: "coll", href: "collection.html?c=" + c.id, "aria-label": c.title + ", " + c.subtitle }, [box, el("div", { class: "label" }, [el("h3", { text: c.title }), el("span", { text: c.subtitle + " · " + c.count + (c.count === 1 ? " photograph" : " photographs") })])]);
    }));
  });
})();

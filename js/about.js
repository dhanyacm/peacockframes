(function () {
  "use strict";
  const { el } = PF;
  PF.boot(d => {
    const s = d.site, host = document.getElementById("about-text");
    host.replaceChildren(...s.about.paragraphs.map(t => el("p", { text: t })));
    if (s.about.inspiration && s.about.inspiration.trim()) host.append(el("h2", { text: "Why Peacock Frames" }), el("p", { text: s.about.inspiration }));
    const f = document.getElementById("follow");
    f.append(el("a", { class: "btn", href: s.flickr, target: "_blank", rel: "noopener", text: "Flickr archive ↗" }));
    if (PF.safeUrl(s.instagram)) f.append(el("a", { class: "btn light", href: s.instagram, target: "_blank", rel: "noopener", text: "Instagram ↗" }));
  });
})();

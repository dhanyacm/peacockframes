/* Comments via Disqus (hosted, guest commenting, moderation in the Disqus dashboard).
   Nothing is loaded until a visitor asks for comments, and nothing is shown as working until a
   Disqus "shortname" is set in data/site.json. No secrets are used or needed in this code. */
(function () {
  "use strict";
  const { el } = PF;
  let cfg = { provider: "disqus", shortname: "" }, loaded = false, holder = null;

  const valid = s => /^[a-z0-9][a-z0-9-]{1,}$/i.test(s || "");
  function thread() {
    let t = document.getElementById("disqus_thread");
    if (!t) { t = el("div", { id: "disqus_thread" }); }
    return t;
  }
  function parking() {
    if (!holder) { holder = el("div", { hidden: "", "aria-hidden": "true" }); document.body.append(holder); }
    return holder;
  }

  PF.comments = {
    set(c) { cfg = Object.assign(cfg, c || {}); },
    configured() { return cfg.provider === "disqus" && valid(cfg.shortname); },

    /* Show (or reset) the Disqus thread for one identifier inside `host`. */
    mountThread(host, { identifier, title, url }) {
      if (!this.configured()) return false;
      host.append(thread());
      const config = function () { this.page.url = url; this.page.identifier = identifier; this.page.title = title; };
      window.disqus_config = config;
      if (loaded && window.DISQUS) {
        window.DISQUS.reset({ reload: true, config });
      } else {
        const s = document.createElement("script");
        s.src = "https://" + cfg.shortname + ".disqus.com/embed.js";
        s.async = true; s.setAttribute("data-timestamp", String(+new Date()));
        document.body.append(s); loaded = true;
      }
      return true;
    },

    /* Move the thread out of the viewer when it closes, so it can be reused. */
    release() { const t = document.getElementById("disqus_thread"); if (t) parking().append(t); },

    /* Comment area inside the photograph viewer. */
    photoSection(host, p, wanted, remember) {
      host.replaceChildren();
      if (!this.configured()) {
        host.append(el("p", { class: "cm-note", text: "Comments are not open yet." }));
        return;
      }
      const start = () => {
        remember && remember();
        host.replaceChildren(el("p", { class: "cm-note", text: "Comments are moderated and appear after approval. The comment service asks guests for a name and an email address." }));
        this.mountThread(host, { identifier: "photo-" + p.id, title: p.title || p.id, url: PF.shareUrl(p.id) });
        if (!wanted) host.focus({ preventScroll: true });
      };
      if (wanted) return start();
      const b = el("button", { class: "btn light small", type: "button", text: "Show comments" });
      b.onclick = start; host.append(b);
    },
  };
})();

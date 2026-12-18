(function () {
  "use strict";
  const { el } = PF;
  PF.boot(d => {
    PF.comments.set(d.site.comments);
    const host = document.getElementById("gb");
    const url = new URL("guestbook.html", location.href).href;
    if (!PF.comments.mountThread(host, { identifier: "guestbook", title: "Guestbook", url })) {
      host.append(el("p", { class: "empty", text: "The guestbook is not open yet. Please check back soon." }));
    }
  });
})();

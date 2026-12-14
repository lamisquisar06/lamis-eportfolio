// The drawer: a quick look at a paper, a media item or the CV without leaving the page.
// Links marked data-view open here on a plain click; Ctrl/Cmd/Shift/middle click and no-JS
// visitors keep the ordinary new tab. Built on <dialog>.showModal(), so focus moves in and
// comes back, Escape closes, and the page behind is inert. The browser's Back button (and
// Android's back gesture) closes the drawer instead of leaving the site.
const dlg = document.getElementById("viewer");
if (dlg && typeof dlg.showModal === "function") {
  const $ = id => document.getElementById(id);
  const body = $("vw-b"), wide = $("vw-x"), open = $("vw-o");
  const calm = matchMedia("(prefers-reduced-motion:reduce)");
  let opener = null, closing = false;

  const setWide = on => {
    dlg.classList.toggle("wide", on); wide.setAttribute("aria-pressed", String(on));
    try { localStorage.setItem("vw-wide", on ? "1" : ""); } catch (e) {}
  };
  try { setWide(localStorage.getItem("vw-wide") === "1"); } catch (e) {}

  function show(a) {
    opener = a;
    $("vw-t").textContent = a.dataset.title || a.textContent.trim();
    $("vw-k").textContent = a.dataset.kind || "";
    open.href = a.href;
    body.replaceChildren(fallback(a));
    closing = false; dlg.classList.remove("closing");
    dlg.showModal();
    $("vw-c").focus();
    history.pushState({ viewer: 1 }, "");
  }
  // Shown when a link can't be previewed here: the file is one tap away.
  function fallback(a) {
    const d = document.createElement("div"); d.className = "dw-none";
    const p = document.createElement("p"); p.textContent = "This one opens in Google Drive.";
    const b = open.cloneNode(true); b.removeAttribute("id"); b.className = "btn";
    d.append(p, b); return d;
  }
  // Slide out, then close; the browser puts focus back on the link that opened it.
  function finish() {
    if (!dlg.open || closing) return;
    closing = true;
    const done = () => { dlg.classList.remove("closing"); dlg.close(); body.replaceChildren(); closing = false; if (opener?.isConnected) opener.focus(); };
    if (calm.matches) return done();
    dlg.classList.add("closing");
    setTimeout(done, 220);
  }
  // Every way of closing goes through history, so Back and the Close button agree.
  const close = () => (history.state?.viewer ? history.back() : finish());
  addEventListener("popstate", finish);

  $("vw-c").addEventListener("click", close);
  wide.addEventListener("click", () => setWide(!dlg.classList.contains("wide")));
  dlg.addEventListener("cancel", e => { e.preventDefault(); close(); });       // Escape
  dlg.addEventListener("click", e => { if (e.target === dlg) close(); });       // click on the blurred page

  document.addEventListener("click", e => {
    const a = e.target.closest("a[data-view]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (document.body.classList.contains("admin") && e.target.closest(".eb")) return;
    e.preventDefault(); show(a);
  });
}

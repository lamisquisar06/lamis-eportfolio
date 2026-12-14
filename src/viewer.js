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
    const src = previewOf(a.href);
    body.replaceChildren(src ? frame(src, a) : fallback(a));
    closing = false; dlg.classList.remove("leaving");
    dlg.showModal();
    $("vw-c").focus();
    history.pushState({ viewer: 1 }, "");
  }
  // Google's own viewer for a Drive file, Doc or folder. Only Google hosts are framed
  // (the CSP's frame-src allows just these two); anything else gets the fallback.
  function previewOf(href) {
    let u; try { u = new URL(href); } catch (e) { return null; }
    const ok = s => /^[\w-]{20,}$/.test(s);
    if (u.hostname === "drive.google.com") {
      let m = u.pathname.match(/^\/file\/d\/([\w-]+)/);
      if (m && ok(m[1])) return `https://drive.google.com/file/d/${m[1]}/preview`;
      m = u.pathname.match(/^\/drive\/(?:u\/\d+\/)?folders\/([\w-]+)/);
      if (m && ok(m[1])) return `https://drive.google.com/embeddedfolderview?id=${m[1]}#grid`;
    }
    if (u.hostname === "docs.google.com") {
      const m = u.pathname.match(/^\/(document|spreadsheets|presentation)\/d\/([\w-]+)/);
      // Uploaded Word/Excel/PowerPoint files (33-character ids) preview through Drive;
      // files made in Google Docs, Sheets or Slides have their own preview page.
      if (m && ok(m[2])) return m[2].length < 40
        ? `https://drive.google.com/file/d/${m[2]}/preview`
        : `https://docs.google.com/${m[1]}/d/${m[2]}/preview`;
    }
    return null;
  }
  // The preview, with a calm placeholder until Google's viewer has drawn. If it is slow,
  // the placeholder offers the Drive link rather than leaving a blank panel.
  function frame(src, a) {
    const wrap = document.createElement("div"); wrap.className = "dw-f";
    const wait = document.createElement("div"); wait.className = "dw-wait"; wait.setAttribute("role", "status");
    const msg = document.createElement("p"); msg.textContent = "Loading the preview…";
    wait.append(msg);
    const f = document.createElement("iframe");
    f.title = `${a.dataset.title || "File"} preview`;
    f.src = src;
    f.allow = "fullscreen; autoplay";
    f.setAttribute("allowfullscreen", "");
    let slow = setTimeout(() => {
      msg.textContent = "The preview is taking a while.";
      const b = open.cloneNode(true); b.removeAttribute("id"); b.className = "btn"; wait.append(b);
    }, 9000);
    f.addEventListener("load", () => { clearTimeout(slow); wrap.classList.add("ready"); }, { once: true });
    wrap.append(f, wait);
    return wrap;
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
    const done = () => { dlg.classList.remove("leaving"); dlg.close(); body.replaceChildren(); closing = false; if (opener?.isConnected) opener.focus(); };
    if (calm.matches) return done();
    dlg.classList.add("leaving");
    setTimeout(done, 220);
  }
  // Every way of closing goes through history, so Back and the Close button agree.
  const close = () => (history.state?.viewer ? history.back() : finish());
  addEventListener("popstate", finish);

  $("vw-c").addEventListener("click", close);
  wide.addEventListener("click", () => setWide(!dlg.classList.contains("wide")));
  dlg.addEventListener("cancel", e => { e.preventDefault(); close(); });       // Escape
  dlg.addEventListener("click", e => { if (e.target === dlg) close(); });       // click on the blurred page

  // These links now open a preview here, so say that to screen readers instead of "new tab".
  const mark = root => root.querySelectorAll("a[data-view]").forEach(a => {
    a.setAttribute("aria-haspopup", "dialog");
    a.querySelectorAll(".sr").forEach(s => { if (/new tab/.test(s.textContent)) s.textContent = " (opens a preview)"; });
  });
  mark(document);
  new MutationObserver(() => mark(document)).observe(document.body, { childList: true, subtree: true });
  document.addEventListener("click", e => {
    const a = e.target.closest("a[data-view]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (document.body.classList.contains("admin") && e.target.closest(".eb")) return;
    e.preventDefault(); show(a);
  });
}

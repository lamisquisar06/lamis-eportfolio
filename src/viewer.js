// The drawer: a quick look at a reflection, a paper, a media item, a photo or the CV without leaving the list.
// Plain left clicks open it; Ctrl/Cmd/Shift/middle click and no-JS visitors keep ordinary links.
// Built on <dialog>.showModal(), so focus moves in and comes back, Escape closes, and the page
// behind is inert. Every view is a history entry, so Back (and Android's back gesture) steps out.
//
// Reflections: the address bar shows the reflection's own address while it is open, so sharing,
// bookmarking and refresh all land on the full page. The drawer reads that same static page
// (same origin) and shows its article, so the full page stays the one source of the text.
// Previous / Next swap the reflection in place, so Back always returns to the list.
// A paper opened from inside a reflection stacks on top; Back returns to the reflection.
// Share (share.js) sends what is on top: a reflection's own address, or a file's Google Drive link.
import { share } from "./share.js";
import { closeOpen } from "./textsize.js";

const dlg = document.getElementById("viewer");
if (dlg && typeof dlg.showModal === "function") {
  const $ = id => document.getElementById(id);
  const body = $("vw-b"), wide = $("vw-x"), open = $("vw-o"), full = $("vw-p"), back = $("vw-bk"), title = $("vw-t");
  const calm = matchMedia("(prefers-reduced-motion:reduce)");
  let CFG = {}; try { CFG = JSON.parse($("site-config")?.textContent || "{}"); } catch (e) {}
  const BASE = (CFG.base || "/").replace(/\/?$/, "/");
  const views = [];                     // what the drawer shows, bottom to top; history.state.viewer = views.length
  let opener = null, closing = false, baseTitle = document.title, baseUrl = location.href;

  // A reload or a shared link lands on a full page: drop any drawer entry left in history.
  if (history.state?.viewer) history.replaceState(null, "");

  const setWide = on => {
    dlg.classList.toggle("wide", on); wide.setAttribute("aria-pressed", String(on));
    try { localStorage.setItem("vw-wide", on ? "1" : ""); } catch (e) {}
  };
  try { setWide(localStorage.getItem("vw-wide") === "1"); } catch (e) {}

  const depth = () => history.state?.viewer || 0;
  // Reflections and the overall reflection on this site (never the editor or other pages)
  const readable = href => {
    let u; try { u = new URL(href, location.href); } catch (e) { return false; }
    if (u.origin !== location.origin || !u.pathname.startsWith(BASE)) return false;
    return /^(reflections\/[^/]+|semesters\/[^/]+\/overall)\/?$/.test(decodeURIComponent(u.pathname.slice(BASE.length)));
  };
  const onListPage = () => !document.querySelector("main .doc-body>.prose");
  const labelOf = a => (a.dataset.title || a.querySelector(".name")?.firstChild?.textContent || a.querySelector("b")?.textContent || a.textContent).trim();

  /* ---------- painting ---------- */
  function paint() {
    const v = views[views.length - 1], file = v.type === "file";
    title.textContent = v.title;
    $("vw-k").textContent = v.kind;
    open.hidden = !file; full.hidden = file;
    if (file) open.href = v.href; else full.href = v.url;
    back.hidden = views.length < 2;
    if (!back.hidden) back.querySelector(".sr").textContent = `Back to ${views[views.length - 2].title}`;
    dlg.classList.toggle("reading", !file);
    body.replaceChildren(v.node);
    if (!file) v.node.scrollTop = v.top || 0;
    const read = [...views].reverse().find(x => x.type === "read" && x.docTitle);
    document.title = read ? read.docTitle : baseTitle;
  }
  // Open the drawer (first view) or stack a view on top (a paper inside a reflection)
  function push(v, a) {
    const top = views[views.length - 1];
    if (top?.type === "read") top.top = top.node.scrollTop;
    const first = !dlg.open;
    if (first) { opener = a; views.length = 0; baseTitle = document.title; baseUrl = location.href; }
    views.push(v);
    history.pushState({ viewer: views.length }, "", v.url || location.href);
    paint();
    if (first) {
      closing = false; dlg.classList.remove("leaving");
      dlg.showModal();
      $("vw-c").focus();
    } else title.focus();
  }
  // Swap the top view (Previous / Next, or a reflection that finished loading)
  function swap(v, focus) {
    views[views.length - 1] = v;
    history.replaceState({ viewer: views.length }, "", v.url || location.href);
    paint();
    if (focus) title.focus();          // screen readers hear the new title
  }

  /* ---------- files (Google Drive and Docs) ---------- */
  function previewOf(href) {
    let u; try { u = new URL(href); } catch (e) { return null; }
    const ok = s => /^[\w-]{20,}$/.test(s);
    if (u.hostname === "drive.google.com") {
      let m = u.pathname.match(/^\/file\/d\/([\w-]+)/);
      if (m && ok(m[1])) return `https://drive.google.com/file/d/${m[1]}/preview`;
      // Folders are not framed: for visitors signed in to Google the folder view goes through
      // Google's sign-in pages, which cannot show in a frame. They get the Drive button instead.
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
  const driveBtn = href => { const b = open.cloneNode(true); b.removeAttribute("id"); b.hidden = false; b.className = "btn"; b.href = href; return b; };
  const waiting = text => {
    const wait = document.createElement("div"); wait.className = "dw-wait"; wait.setAttribute("role", "status");
    const msg = document.createElement("p"); msg.textContent = text; wait.append(msg);
    return wait;
  };
  // Google's viewer, with a calm placeholder until it has drawn; if slow, the Drive link is offered.
  function frame(src, v) {
    const wrap = document.createElement("div"); wrap.className = "dw-f";
    const wait = waiting("Loading the preview…");
    const f = document.createElement("iframe");
    f.title = `${v.title || "File"} preview`;
    f.src = src;
    f.allow = "fullscreen; autoplay";
    f.setAttribute("allowfullscreen", "");
    const slow = setTimeout(() => { wait.firstChild.textContent = "The preview is taking a while."; wait.append(driveBtn(v.href)); }, 9000);
    f.addEventListener("load", () => { clearTimeout(slow); wrap.classList.add("ready"); }, { once: true });
    wrap.append(f, wait);
    return wrap;
  }
  function fallback(v) {
    const d = document.createElement("div"); d.className = "dw-none";
    const folder = /^https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\//.test(v.href);
    const p = document.createElement("p"); p.textContent = folder ? "This folder opens in Google Drive, where you can see every file in it." : "This one opens in Google Drive.";
    d.append(p, driveBtn(v.href)); return d;
  }
  function showFile(a) {
    if (a.dataset.img) return showPhoto(a, false);
    const v = { type: "file", title: a.dataset.title || a.textContent.trim(), kind: a.dataset.kind || "", href: a.href };
    const src = previewOf(a.href);
    v.node = src ? frame(src, v) : fallback(v);
    push(v, a);
  }

  /* ---------- photos on a gallery page ---------- */
  // The photo itself, as large as the drawer allows, with Previous / Next through the gallery
  // (buttons and the arrow keys). Swapping happens in place, so Back still returns to the grid.
  // If the image can't load, Google's own viewer takes over.
  const photos = () => [...document.querySelectorAll("main a[data-view][data-img]")];
  const ARROW = d => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function showPhoto(a, inPlace, from) {
    const list = photos(), i = list.indexOf(a);
    const v = { type: "file", photo: true, title: a.dataset.title || "Photo", kind: a.dataset.kind || "Photo", href: a.href };
    const wrap = document.createElement("div"); wrap.className = "dw-ph";
    const img = new Image();
    img.alt = a.querySelector("img")?.alt || v.title; img.decoding = "async";
    img.addEventListener("load", () => {
      // Small originals may grow up to one and a half times, which still looks sharp; never more
      if (img.naturalWidth) img.style.width = Math.round(img.naturalWidth * 1.5) + "px";
      wrap.classList.add("ready");
    }, { once: true });
    img.addEventListener("error", () => { const src = previewOf(v.href); wrap.replaceChildren(src ? frame(src, v) : fallback(v)); }, { once: true });
    img.src = a.dataset.img;
    wrap.append(img, waiting("Loading the photo…"));
    const btn = (dir, to) => {
      const b = document.createElement("button"); b.type = "button"; b.className = `dw-pv ${dir}`;
      b.innerHTML = `<span class="sr">${dir === "prev" ? "Previous" : "Next"} photo</span>` + ARROW(dir === "prev" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7");
      b.addEventListener("click", () => showPhoto(to, true, dir));
      wrap.append(b);
    };
    if (i > 0) btn("prev", list[i - 1]);
    if (i >= 0 && i < list.length - 1) btn("next", list[i + 1]);
    [list[i - 1], list[i + 1]].forEach(n => { if (n) new Image().src = n.dataset.img; });   // the neighbours load ahead
    v.node = wrap;
    if (!inPlace) return push(v, a);
    opener = a;                         // closing returns focus to the photo now shown
    swap(v, false);
    $("vw-live").textContent = v.title;
    // keep the keyboard where it was; at either end it moves to the remaining button
    (wrap.querySelector(`.dw-pv.${from}`) || wrap.querySelector(".dw-pv") || $("vw-c")).focus();
  }
  dlg.addEventListener("keydown", e => {
    const v = views[views.length - 1];
    if (!v?.photo || e.altKey || e.ctrlKey || e.metaKey || !/^Arrow(Left|Right)$/.test(e.key)) return;
    const b = v.node.querySelector(`.dw-pv.${e.key === "ArrowLeft" ? "prev" : "next"}`);
    if (b) { e.preventDefault(); b.click(); }
  });

  /* ---------- reflections ---------- */
  const cache = new Map();
  // Fetch the reflection's own static page once and keep its article
  function grab(url) {
    if (!cache.has(url)) cache.set(url, fetch(url, { headers: { accept: "text/html" } })
      .then(r => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.text(); })
      .then(t => {
        const d = new DOMParser().parseFromString(t, "text/html");
        const art = d.querySelector("main .doc-body");
        if (!art) throw new Error("No article on that page");
        return { art, docTitle: d.title };
      })
      .catch(e => { cache.delete(url); throw e; }));
    return cache.get(url);
  }
  function build(url, res) {
    const art = document.importNode(res.art, true);
    const h = art.querySelector(":scope>.titlerow h1"), meta = art.querySelector(":scope>.meta");
    const v = { type: "read", url, docTitle: res.docTitle, title: (h?.textContent || res.docTitle).trim(), kind: (meta?.textContent || "").replace(/\s+/g, " ").trim() };
    art.querySelector(":scope>.titlerow")?.remove(); meta?.remove();
    art.querySelectorAll(".eb, .pshare").forEach(x => x.remove()); // editor buttons; the drawer has its own Share
    // ids must stay unique next to the page behind
    art.querySelectorAll("[id]").forEach(el => {
      const n = "dw-" + el.id;
      art.querySelectorAll(`[aria-labelledby="${CSS.escape(el.id)}"]`).forEach(x => x.setAttribute("aria-labelledby", n));
      el.id = n;
    });
    mark(art);
    const wrap = document.createElement("div"); wrap.className = "dw-read"; wrap.tabIndex = -1;
    wrap.append(art);
    v.node = wrap;
    return v;
  }
  // Open (or, from inside the drawer, swap to) a reflection. The drawer opens at once with a
  // placeholder; if the page can't be read, the visitor simply goes to the full page.
  function showRead(a, inPlace) {
    const url = new URL(a.href, location.href).href;
    const v = { type: "read", url, title: labelOf(a), kind: "", node: waiting("Opening the reflection…") };
    inPlace ? swap(v, false) : push(v, a);
    grab(url).then(res => {
      if (views[views.length - 1] !== v) return;   // the visitor moved on
      swap(build(url, res), true);
    }, () => { if (views[views.length - 1] === v) location.assign(url); });
  }

  /* ---------- closing ---------- */
  function finish() {
    if (!dlg.open || closing) return;
    closing = true;
    const done = () => {
      dlg.classList.remove("leaving", "reading"); dlg.close(); body.replaceChildren();
      views.length = 0; document.title = baseTitle; closing = false;
      if (opener?.isConnected) opener.focus();
    };
    if (calm.matches) return done();
    dlg.classList.add("leaving");
    setTimeout(done, 220);
  }
  // Every way out goes through history, so Back, Close and Escape agree.
  const close = () => { const d = depth(); d ? history.go(-d) : finish(); };
  const stepBack = () => (depth() > 1 ? history.back() : close());
  addEventListener("popstate", () => {
    if (!dlg.open) return;
    const d = depth();
    if (!d) return finish();
    if (d > views.length) return;      // Forward into a drawer that is gone: stay on the page
    views.length = d; paint(); title.focus();
  });

  $("vw-c").addEventListener("click", close);
  $("vw-s").addEventListener("click", e => {
    const v = views[views.length - 1]; if (!v) return;
    const site = baseTitle.split(" · ").slice(-2).join(" · "); // "Lamis Quisar · Honors E-Portfolio"
    const url = v.type === "file" ? v.href : new URL(v.url).origin + new URL(v.url).pathname;
    share({ title: v.type === "file" ? `${v.title} · ${site}` : v.docTitle || `${v.title} · ${site}`, url }, e.currentTarget, $("vw-live"));
  });
  back.addEventListener("click", stepBack);
  wide.addEventListener("click", () => setWide(!dlg.classList.contains("wide")));
  dlg.addEventListener("cancel", e => { e.preventDefault(); if (!closeOpen()) stepBack(); });  // Escape closes the text-size choice, else steps out one level
  dlg.addEventListener("click", e => { if (e.target === dlg) close(); });    // click on the blurred page

  /* ---------- wiring links ---------- */
  // Files now open a preview here, so say that to screen readers instead of "new tab".
  function mark(root) {
    root.querySelectorAll("a[data-view]").forEach(a => {
      a.setAttribute("aria-haspopup", "dialog");
      a.querySelectorAll(".sr").forEach(s => { if (/new tab/.test(s.textContent)) s.textContent = " (opens a preview)"; });
    });
  }
  mark(document);
  new MutationObserver(() => mark(document)).observe(document.body, { childList: true, subtree: true });

  const samePage = (x, y) => { const a = new URL(x, location.href), b = new URL(y, location.href); return a.origin === b.origin && a.pathname === b.pathname; };
  const plain = e => !(e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey);
  const admin = () => document.body.classList.contains("admin");
  const readLink = (t, inside) => {
    const a = t?.closest?.("a[href]");
    if (!a || a.target || a.hasAttribute("download") || !readable(a.href)) return null;
    return inside || (onListPage() && !admin() && !a.closest("#viewer")) ? a : null;
  };
  document.addEventListener("click", e => {
    if (!plain(e)) return;
    const inside = !!e.target.closest("#viewer .dw-read");
    const f = e.target.closest("a[data-view]");
    if (f) { if (admin() && e.target.closest(".eb")) return; e.preventDefault(); return showFile(f); }
    // Inside the drawer, a link back to the page underneath just closes the drawer
    if (inside) {
      const a = e.target.closest("a[href]");
      if (a && !a.target && samePage(a.href, baseUrl)) { e.preventDefault(); return close(); }
    }
    const r = readLink(e.target, inside);
    if (r) { e.preventDefault(); showRead(r, inside && views[views.length - 1]?.type === "read"); }
  });
  // Fetch a reflection as soon as the visitor shows intent, so it opens without a wait
  const warm = e => { const a = readLink(e.target, !!e.target?.closest?.("#viewer .dw-read")); if (a) grab(new URL(a.href, location.href).href).catch(() => {}); };
  document.addEventListener("pointerover", warm, { passive: true });
  document.addEventListener("focusin", warm);
  document.addEventListener("touchstart", warm, { passive: true });
}

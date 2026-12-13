// Page templates. Used by build.mjs (static pages) and admin.js (live editing preview).
// RULE: every content value goes through esc(); every link through safeUrl().
import { links, route } from "./routes.js";
export { links, route };

export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Allowed: https:// links and same-site paths like /files/x.pdf (never "//host", http: or javascript:)
export const safeUrl = u => { const s = String(u || "").trim(); return /^https:\/\//i.test(s) || /^\/(?!\/)[\w\-./%]*$/.test(s) ? s : ""; };

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const KIND = { class: "Class reflection", speaker: "Guest speaker", workshop: "Workshop", experiential: "Experiential learning" };
// [code (legacy), unused, unused, label shown to visitors, icon]
export const TYPE = {
  doc: ["DOC", "", "", "Google Doc", "doc"], slides: ["SLD", "", "", "Slides", "slides"], sheet: ["XLS", "", "", "Spreadsheet", "sheet"],
  pdf: ["PDF", "", "", "PDF", "doc"], file: ["FILE", "", "", "File", "doc"], folder: ["DIR", "", "", "Folder", "folder"],
  image: ["IMG", "", "", "Image", "image"], audio: ["AUD", "", "", "Audio", "audio"], video: ["VID", "", "", "Video", "video"], link: ["LINK", "", "", "Web link", "link"],
};
export const fmtDate = d => { if (!d) return null; const [y, m, dd] = d.split("-").map(Number); return { day: dd, mon: MON[m - 1], long: `${dd} ${MON[m - 1]} ${y}`, month: `${MONTH[m - 1]} ${y}` }; };
export const sorted = c => [...c.reflections].sort((a, b) => (a.date ? 0 : 1) - (b.date ? 0 : 1) || String(a.date).localeCompare(String(b.date)));

/* ---------- icons: one stroke family, 24px grid ---------- */
const P = {
  ext: '<path d="M7 17 17 7"/><path d="M8 7h9v9"/>',
  right: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  left: '<path d="M19 12H5"/><path d="m11 6-6 6 6 6"/>',
  chev: '<path d="m9 6 6 6-6 6"/>',
  up: '<path d="M12 19V5"/><path d="m6 11 6-6 6 6"/>',
  down: '<path d="M12 5v14"/><path d="m6 13 6 6 6-6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
  slides: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  sheet: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M10 4v16"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="m21 16-5-5-9 9"/>',
  audio: '<path d="M9 18V6l10-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h7"/>',
};
export const icon = (n, cls = "i") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${P[n] || P.link}</svg>`;
const NEWTAB = '<span class="sr"> (opens in a new tab)</span>';
const ext = (u, inner, cls = "") => `<a${cls ? ` class="${cls}"` : ""} href="${esc(u)}" target="_blank" rel="noopener">${inner}${NEWTAB}</a>`;
const edBtn = (ctx, act, id, label = "Edit") => ctx.admin ? `<button type="button" class="eb" data-act="${act}" data-id="${esc(id || "")}">${label}</button>` : "";
const docsOf = (c, r) => (r.docIds || []).map(id => c.documents.find(d => d.id === id)).filter(Boolean);
const reflOf = (c, d) => c.reflections.find(r => (r.docIds || []).includes(d.id));
const courseLine = c => [c.term, `${c.code} ${c.title}`.trim(), c.section ? "Section " + c.section : "", c.instructor].filter(Boolean).map(esc).join(" · ");

/* ---------- skyline: full-width, generated, never stretched ---------- */
function skyline() {
  let x = 0, d = "M0 120V96", seed = 7;
  const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  while (x < 1440) {
    const w = 26 + Math.round(rnd() * 46), h = 22 + Math.round(rnd() * 62), spire = rnd() > .72;
    const top = 96 - h;
    d += `H${x}V${top}` + (spire ? `l${w / 2} -${10 + Math.round(rnd() * 14)}l${w / 2} ${10 + Math.round(rnd() * 14)}` : `h${w}`) + `V96`;
    x += w + 6 + Math.round(rnd() * 22);
  }
  d += "H1440V120z";
  return `<svg class="sky" viewBox="0 0 1440 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"><circle cx="1100" cy="58" r="44" class="sun"/><path d="${d}" class="city"/></svg>`;
}
const SKY = skyline();

export function banner(S, ctx) {
  const o = S.owner, cv = safeUrl(o.cvUrl), li = safeUrl(o.linkedin), ph = safeUrl(o.photoUrl);
  const acts = `${cv ? ext(cv, `View CV ${icon("ext")}`, "btn") : ""}${li ? ext(li, `LinkedIn ${icon("ext")}`, "btn light") : ""}${edBtn(ctx, "profile", "", "Edit profile")}`;
  if (ctx.view !== "home") {
    return `<div class="wrap bar"><a class="name" href="${ctx.L.base}">${ph ? `<img class="avatar sm" src="${esc(ph)}" alt="" width="40" height="40">` : ""}<span>${esc(o.name)}<small>Honors E-Portfolio</small></span></a><div class="acts">${acts}</div></div>`;
  }
  const interests = (o.interests || []).filter(Boolean);
  return `${SKY}<div class="wrap hero"><div class="who">${ph ? `<img class="avatar" src="${esc(ph)}" alt="" width="88" height="88">` : ""}<div>
<h1>${esc(o.name)}</h1>
<p class="head">${esc(o.headline)}<span class="org">Honors Program E-Portfolio, Qatar University</span></p>
${interests.length ? `<p class="likes">${interests.map(esc).join('<span aria-hidden="true"> · </span>')}</p>` : ""}
</div></div><div class="acts">${acts}</div></div>`;
}

function fileRow(c, d, ctx, withSource = false) {
  const u = safeUrl(d.url), t = TYPE[d.type] || TYPE.link, src = withSource ? reflOf(c, d) : null;
  const kind = typeof d.label === "string" && d.label.trim() ? esc(d.label.trim()) : t[3];
  const meta = [kind, src ? `From “${esc(src.title)}”` : ""].filter(Boolean).join(" · ");
  const inner = `<span class="ico t-${esc(d.type)}">${icon(t[4])}</span><span class="t">${esc(d.title)}<small>${meta}</small>${withSource && d.blurb ? `<small class="blurb">${esc(d.blurb)}</small>` : ""}</span>`;
  return `<li class="row">${u ? `<a class="file" href="${esc(u)}" target="_blank" rel="noopener">${inner}${icon("ext", "i go")}${NEWTAB}</a>` : `<span class="file">${inner}</span>`}${edBtn(ctx, "doc", d.id)}</li>`;
}

const LIMIT = { documents: 5, media: 3 };
function fileBox(c, list, title, key, ctx, plain = false) {
  const shown = list.slice(0, LIMIT[key]);
  return `<section class="box${plain ? " plain" : ""}" aria-labelledby="h-${key}"><h3 id="h-${key}">${title}</h3>
${shown.length ? `<ul class="files">${shown.map(d => fileRow(c, d, ctx)).join("")}</ul>` : `<p class="empty">No ${key} yet.</p>`}
${list.length > shown.length ? `<a class="more" href="${ctx.L.documents(c.id)}">All ${list.length} ${key} ${icon("right")}</a>` : ""}
${ctx.admin ? `<button type="button" class="add" data-act="newdoc" data-id="${key}">+ Add ${key === "media" ? "photo, audio or video" : "document or link"}</button>` : ""}</section>`;
}

function semesterNav(S, c, ctx) {
  if (S.courses.length < 2 && !ctx.admin) return "";
  return `<nav class="terms" aria-label="Semesters"><ul>${S.courses.map(k => `<li><a href="${ctx.L.course(S, k.id)}"${k.id === c.id ? ' aria-current="page"' : ""}>${esc(k.term)} · ${esc(k.code)}</a></li>`).join("")}
${S.courses.length > 1 ? `<li><a href="${ctx.L.semesters}">All semesters</a></li>` : ""}</ul>${ctx.admin ? `<button type="button" class="eb" data-act="newcourse">+ Add semester</button>` : ""}</nav>`;
}

function card(c, r, ctx) {
  const f = fmtDate(r.date), att = docsOf(c, r);
  return `<li class="entry" data-kind="${r.kind === "class" ? "class" : "beyond"}" data-docs="${att.length ? 1 : 0}">
<div class="when">${f ? `<time datetime="${esc(r.date)}"><b>${f.day}</b><span>${f.mon}</span></time>` : ""}</div><div class="rail" aria-hidden="true"></div>
<article class="card"><h4><a href="${ctx.L.refl(r.id)}">${esc(r.title)}</a></h4><p class="kind">${esc(KIND[r.kind] || "Reflection")}${f ? "" : ` · ${esc(c.term)}`}</p>
<p class="ex">${esc((r.body || [])[0] || "")}</p>
${att.length ? `<ul class="att">${att.map(d => safeUrl(d.url) ? `<li>${ext(safeUrl(d.url), `${icon((TYPE[d.type] || TYPE.link)[4])}${esc(d.title)}`)}</li>` : "").join("")}</ul>` : ""}${edBtn(ctx, "refl", r.id)}</article></li>`;
}

function timeline(c, ctx) {
  const all = sorted(c), groups = [];
  for (const r of all) {
    const key = r.date ? fmtDate(r.date).month : "Across the semester";
    let g = groups.find(x => x.key === key); if (!g) groups.push(g = { key, items: [] });
    g.items.push(r);
  }
  return groups.map(g => `<section class="month" data-group><h3>${esc(g.key)}</h3><ol class="tl">${g.items.map(r => card(c, r, ctx)).join("")}</ol></section>`).join("");
}

export function home(S, c, ctx) {
  const L = ctx.L, all = sorted(c);
  const n = { all: all.length, class: all.filter(r => r.kind === "class").length, beyond: all.filter(r => r.kind !== "class").length, docs: all.filter(r => docsOf(c, r).length).length };
  const docs = c.documents.filter(d => d.section !== "media"), media = c.documents.filter(d => d.section === "media");
  const chip = (k, l) => `<li><button type="button" class="chip" data-f="${k}" aria-pressed="${k === "all"}">${l}<span class="n">${n[k]}</span></button></li>`;
  const overall = (c.overall || []).length;
  return `${semesterNav(S, c, ctx)}<div class="page">
<section class="intro" aria-labelledby="h-course">
<div class="titlerow"><h2 id="h-course">${esc(c.headline || c.title)}</h2>${edBtn(ctx, "course", c.id)}</div>
<p class="meta">${courseLine(c)}</p>
${c.summary ? `<blockquote>${esc(c.summary)}</blockquote>` : ""}
${overall ? `<div class="feature"><h3>Overall course reflection</h3><p>${esc(c.overall[0])}</p><a class="btn" href="${L.overall(c.id)}">Read the full reflection ${icon("right")}</a></div>` : ""}
</section>
<div class="aside">
<div class="slot-docs">${fileBox(c, docs, "Documents", "documents", ctx)}</div>
<div class="slot-media">${fileBox(c, media, "Media", "media", ctx, true)}
${S.owner.email ? `<section class="box plain" aria-labelledby="h-contact"><h3 id="h-contact">Contact</h3><a class="mail" href="mailto:${esc(S.owner.email)}">${icon("mail")}<span>${esc(S.owner.email)}</span></a></section>` : ""}</div>
</div>
<section class="list" aria-labelledby="h-refl">
<div class="titlerow"><h2 id="h-refl">Reflections</h2>${edBtn(ctx, "newrefl", "", "+ New reflection")}</div>
${all.length > 1 ? `<ul class="chips" aria-label="Filter reflections">${chip("all", "All")}${chip("class", "In class")}${chip("beyond", 'Beyond<span class="sm-sr"> class</span>')}${chip("docs", "With files")}</ul>
<p class="count" id="count" role="status">Showing all ${all.length} reflections</p>` : ""}
${all.length ? timeline(c, ctx) : `<p class="empty">No reflections yet.</p>`}
${overall ? `<a class="closing" href="${L.overall(c.id)}">${icon("book")}<span><b>Closing: overall course reflection</b><small>How the whole semester came together</small></span>${icon("right")}</a>` : ""}
</section></div>`;
}

function sidePanel(S, c, ctx, attached = []) {
  const L = ctx.L;
  return `<aside class="side" aria-label="This semester"><div class="box">
<h2 class="h3">This semester</h2><p class="meta">${courseLine(c)}</p>
${attached.length ? `<h3 class="h4">Attached work</h3><ul class="files">${attached.map(d => fileRow(c, d, ctx)).join("")}</ul>` : ""}
<ul class="links">
${(c.overall || []).length ? `<li><a href="${L.overall(c.id)}">${icon("book")}Overall course reflection</a></li>` : ""}
<li><a href="${L.course(S, c.id)}">${icon("right")}All reflections</a></li>
<li><a href="${L.documents(c.id)}">${icon("folder")}Documents and media (${c.documents.length})</a></li>
</ul></div></aside>`;
}
const crumbs = (S, c, ctx, last) => `<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="${ctx.L.course(S, c.id)}">${esc(c.term)} · ${esc(c.code)}</a></li><li aria-current="page">${icon("chev")}${esc(last)}</li></ol></nav>`;

export function detail(S, c, r, ctx) {
  const L = ctx.L, all = sorted(c), i = all.indexOf(r), p = all[i - 1], nx = all[i + 1], f = fmtDate(r.date);
  return `<div class="read">${crumbs(S, c, ctx, r.title)}<article class="doc-body">
<div class="titlerow"><h1>${esc(r.title)}</h1>${edBtn(ctx, "refl", r.id)}</div>
<p class="meta">${esc(KIND[r.kind] || "Reflection")} · ${f ? f.long : esc(c.term)}</p>
<div class="prose">${(r.body || []).map(x => `<p>${esc(x)}</p>`).join("")}</div>
<nav class="pn" aria-label="Previous and next reflection">${p ? `<a href="${L.refl(p.id)}">${icon("left")}<span><small>Previous</small>${esc(p.title)}</span></a>` : "<span></span>"}${nx ? `<a class="nx" href="${L.refl(nx.id)}"><span><small>Next</small>${esc(nx.title)}</span>${icon("right")}</a>` : ((c.overall || []).length ? `<a class="nx" href="${L.overall(c.id)}"><span><small>Next</small>Overall course reflection</span>${icon("right")}</a>` : "<span></span>")}</nav>
</article>${sidePanel(S, c, ctx, docsOf(c, r))}</div>`;
}

export function overall(S, c, ctx) {
  const last = sorted(c).at(-1);
  return `<div class="read">${crumbs(S, c, ctx, "Overall reflection")}<article class="doc-body">
<div class="titlerow"><h1>Overall course reflection</h1>${edBtn(ctx, "course", c.id)}</div>
<p class="meta">${courseLine(c)}</p>
<div class="prose">${(c.overall || []).map(x => `<p>${esc(x)}</p>`).join("")}</div>
<nav class="pn" aria-label="Previous and next">${last ? `<a href="${ctx.L.refl(last.id)}">${icon("left")}<span><small>Previous</small>${esc(last.title)}</span></a>` : "<span></span>"}<a class="nx" href="${ctx.L.course(S, c.id)}"><span><small>Back to</small>All reflections</span>${icon("right")}</a></nav>
</article>${sidePanel(S, c, ctx)}</div>`;
}

export function documentsPage(S, c, ctx) {
  const docs = c.documents.filter(d => d.section !== "media"), media = c.documents.filter(d => d.section === "media");
  const block = (t, list, key) => `<section class="box${key === "media" ? " plain" : ""}" aria-labelledby="h-all-${key}"><h2 class="h3" id="h-all-${key}">${t} <span class="n">${list.length}</span></h2>${list.length ? `<ul class="files">${list.map(d => fileRow(c, d, ctx, true)).join("")}</ul>` : `<p class="empty">None yet.</p>`}</section>`;
  return `<div class="read wide">${crumbs(S, c, ctx, "Documents and media")}<div class="doc-body">
<h1>Documents and media</h1><p class="meta">${courseLine(c)}</p>
${safeUrl(c.driveFolder) ? `<p>${ext(safeUrl(c.driveFolder), `Open the full Google Drive folder ${icon("ext")}`, "more")}</p>` : ""}
<div class="cols">${block("Documents", docs, "documents")}${block("Media", media, "media")}</div></div></div>`;
}

export function semestersPage(S, ctx) {
  return `<div class="read wide"><div class="doc-body"><h1>All semesters</h1><p class="meta">${S.courses.length} semester${S.courses.length === 1 ? "" : "s"} in this portfolio</p>
<ol class="semlist">${S.courses.map(c => `<li><a href="${ctx.L.course(S, c.id)}"><span class="t">${esc(c.term)} · ${esc(c.code)} ${esc(c.title)}</span><span class="h">${esc(c.headline || "")}</span><span class="s">${c.reflections.length} reflections · ${c.documents.length} documents and media</span></a></li>`).join("")}</ol></div></div>`;
}

export function notFound(S, ctx) {
  const c = S.courses?.[0], recent = c ? sorted(c).slice(-3).reverse() : [];
  return `<div class="read wide"><div class="doc-body"><h1>Page not found</h1><p>This page may have moved or been renamed. Here's where to go instead:</p>
<ul class="links big"><li><a href="${ctx.L.base}">${icon("right")}Portfolio home</a></li>${S.courses?.length > 1 ? `<li><a href="${ctx.L.semesters}">${icon("right")}All semesters</a></li>` : ""}
${recent.map(r => `<li><a href="${ctx.L.refl(r.id)}">${icon("right")}${esc(r.title)}</a></li>`).join("")}</ul></div></div>`;
}

export function adminShell(ctx) {
  return `<div class="read wide"><div class="doc-body" id="signin"><h1>Owner sign-in</h1><p>This page is only for the portfolio owner. <a href="${ctx.L.base}">Go to the portfolio</a>.</p>
<noscript><p>Signing in needs JavaScript.</p></noscript></div></div>`;
}

export function renderMain(S, r, ctx) {
  if (r.view === "home") return home(S, r.course, ctx);
  if (r.view === "detail") return detail(S, r.course, r.refl, ctx);
  if (r.view === "overall") return overall(S, r.course, ctx);
  if (r.view === "documents") return documentsPage(S, r.course, ctx);
  if (r.view === "semesters") return semestersPage(S, ctx);
  if (r.view === "admin") return adminShell(ctx);
  return notFound(S, ctx);
}
export function pageTitle(S, r) {
  const t = { detail: r.refl?.title, overall: "Overall course reflection", documents: "Documents and media", semesters: "All semesters", admin: "Owner sign-in", "404": "Page not found" }[r.view] || "";
  return (t ? t + " · " : "") + S.owner.name + " · Honors E-Portfolio";
}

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
  expand: '<path d="M15 4h5v5"/><path d="M9 20H4v-5"/><path d="m20 4-6 6"/><path d="m4 20 6-6"/>',
  shrink: '<path d="M14 10V5"/><path d="M14 10h5"/><path d="m20 4-6 6"/><path d="M10 14v5"/><path d="M10 14H5"/><path d="m4 20 6-6"/>',
  doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
  slides: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  sheet: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 10h16M10 4v16"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  image: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="8.5" cy="10" r="1.5"/><path d="m21 16-5-5-9 9"/>',
  audio: '<path d="M9 18V6l10-2v12"/><circle cx="6" cy="18" r="3"/><circle cx="16" cy="16" r="3"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  tick: '<path d="m5 12 5 5 9-10"/>',
  clip: '<path d="m20 11-8.2 8.2a5 5 0 0 1-7-7L13 4.4a3.4 3.4 0 0 1 4.8 4.8l-8 8a1.7 1.7 0 0 1-2.4-2.4L15 7.2"/>',
  'md-bold': '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>',
  'md-italic': '<path d="M11 5h7M6 19h7M15 5 9 19"/>',
  'md-h': '<path d="M6 5v14M17 5v14M6 12h11"/>',
  'md-ul': '<path d="M10 6h10M10 12h10M10 18h10"/><circle cx="5" cy="6" r="1.2"/><circle cx="5" cy="12" r="1.2"/><circle cx="5" cy="18" r="1.2"/>',
  'md-ol': '<path d="M11 6h9M11 12h9M11 18h9M4 4.5h1.5V9M4 9h3M4 14.6a1.5 1.5 0 0 1 3 .2c0 1.2-3 2-3 3.7h3"/>',
  'md-quote': '<path d="M5 7h5v5c0 3-2 5-5 5.5M14 7h5v5c0 3-2 5-5 5.5"/>',
  'md-link': '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  share: '<path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 21V5M8 7h7"/>',
};
export const icon = (n, cls = "i") => `<svg class="${cls}" data-i="${n}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${P[n] || P.link}</svg>`;
const NEWTAB = '<span class="sr"> (opens in a new tab)</span>';
// Marks a link that opens in the drawer (a quick look) when JavaScript runs; it stays a plain new-tab link otherwise.
// Google Drive and Docs links can open in the quick-look drawer (viewer.js); anything else
// stays an ordinary new-tab link. Without JavaScript these are plain new-tab links too.
// Folders are left out: Google's folder view inside a frame sends visitors who are signed in to
// Google through its sign-in pages, which a frame may not show ("This content is blocked").
// A folder link opens Google Drive itself in a new tab, which works for everyone.
const isFolder = u => /^https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\//.test(u || "");
const viewable = u => /^https:\/\/(drive|docs)\.google\.com\//.test(u || "") && !isFolder(u);
const view = (a, u, title, kind) => viewable(u) ? a.replace("<a ", `<a data-view data-title="${esc(title)}" data-kind="${esc(kind)}" `) : a;
const kindOf = (d, t) => typeof d.label === "string" && d.label.trim() ? d.label.trim() : t[3];
const ext = (u, inner, cls = "") => `<a${cls ? ` class="${cls}"` : ""} href="${esc(u)}" target="_blank" rel="noopener">${inner}${NEWTAB}</a>`;
const edBtn = (ctx, act, id, label = "Edit") => ctx.admin ? `<button type="button" class="eb" data-act="${act}" data-id="${esc(id || "")}">${label}</button>` : "";
const docsOf = (c, r) => (r.docIds || []).map(id => c.documents.find(d => d.id === id)).filter(Boolean);
const reflOf = (c, d) => c.reflections.find(r => (r.docIds || []).includes(d.id));
const KIND_SHORT = { class: "Class", speaker: "Speaker", workshop: "Workshop", experiential: "Experiential" };
const pad = n => String(n).padStart(2, "0");
const short = (s, n = 150) => { s = String(s || ""); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, "") + "…" : s; };
const chapterNo = (S, c) => S.courses.length - S.courses.indexOf(c); // oldest semester = 1
const courseLine = c => [c.term, `${c.code} ${c.title}`.trim(), c.section ? "Section " + c.section : "", c.instructor].filter(Boolean).map(esc).join(" · ");

/* ---------- Markdown (small, safe subset) ----------
   Stored as before: an array of blocks split on blank lines (or one string).
   Supported: ## / ### headings, **bold**, *italic*, [text](https://…), - lists, 1. lists, > quotes, ---.
   Everything is escaped first; links go through safeUrl(). No raw HTML is ever passed through. */
const blocksOf = src => (Array.isArray(src) ? src : [src]).flatMap(b => String(b ?? "").replace(/\r/g, "").split(/\n\s*\n/)).map(b => b.trim()).filter(Boolean);
function inline(s) {
  const keep = [];
  let t = esc(s).replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (m, txt, url) => {
    const u = safeUrl(url.replace(/&amp;/g, "&"));
    if (!u) return txt;
    keep.push(/^https:/i.test(u) ? `<a href="${esc(u)}" target="_blank" rel="noopener">${txt}${NEWTAB}</a>` : `<a href="${esc(u)}">${txt}</a>`);
    return `\u0000${keep.length - 1}\u0000`;
  });
  t = t.replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*\w])\*(?=\S)(.+?)(?<=\S)\*(?![*\w])/g, "$1<em>$2</em>")
    .replace(/(^|\W)_(?=\S)(.+?)(?<=\S)_(?!\w)/g, "$1<em>$2</em>");
  return t.replace(/\u0000(\d+)\u0000/g, (m, i) => keep[+i]);
}
function list(lines, tag, re) {
  const items = [];
  for (const l of lines) { if (re.test(l)) items.push(l.replace(re, "")); else if (items.length) items[items.length - 1] += " " + l.trim(); else items.push(l); }
  return `<${tag}>${items.map(i => `<li>${inline(i)}</li>`).join("")}</${tag}>`;
}
function block(lines) {
  if (!lines.length) return "";
  const h = lines[0].match(/^(#{1,4})\s+(.+)$/);
  if (h) { const lv = Math.min(4, Math.max(2, h[1].length)); return `<h${lv}>${inline(h[2])}</h${lv}>` + block(lines.slice(1)); }
  if (lines.length === 1 && /^(-{3,}|\*{3,})$/.test(lines[0].trim())) return "<hr>";
  if (lines.every(l => /^\s*>/.test(l))) return `<blockquote>${md(lines.map(l => l.replace(/^\s*>\s?/, "")).join("\n"))}</blockquote>`;
  if (/^\s*[-*+]\s+/.test(lines[0])) return list(lines, "ul", /^\s*[-*+]\s+/);
  if (/^\s*\d+[.)]\s+/.test(lines[0])) return list(lines, "ol", /^\s*\d+[.)]\s+/);
  return `<p>${lines.map(inline).join("<br>")}</p>`;
}
export const md = src => blocksOf(src).map(b => block(b.split("\n"))).join("").replace(/<\/(ul|ol)><\1>/g, "");
// Plain text of the first real paragraph (for excerpts and meta descriptions)
export const plain = src => {
  const b = blocksOf(src).map(x => x.replace(/^#{1,4}\s+.*$/m, "").trim()).find(x => x && !/^(-{3,}|\*{3,})$/.test(x)) || "";
  return b.replace(/^\s*(>\s?|[-*+]\s+|\d+[.)]\s+)/gm, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1").replace(/(^|[^\w])[*_](\S(?:.*?\S)?)[*_](?!\w)/g, "$1$2").replace(/\s+/g, " ").trim();
};

/* ---------- banner: sunset + generated skyline (home), compact bar (other pages) ---------- */
function skyline() {
  // Hand-drawn Doha silhouette on a 1440x120 grid; the ground/sea band runs from y=92.
  // Each building is its own shape standing on y=94 (2 units under the ground line, so no seam),
  // drawn before the ground so it can rise out from behind it. Left to right: Corniche low-rise,
  // Museum of Islamic Art, low-rise, a tower, Doha Tower's dome, Tornado Tower's waist,
  // the twin Palm Towers, three towers, then Katara low-rise.
  const B = [
    [105,  "M96 94V84h18V94z"],
    [191,  "M128 94V82h22V72h18V50l8-8h20l8 8V72h16v8h34V94z"],    // Museum of Islamic Art
    [310,  "M300 94V86h20V94z"],
    [463,  "M452 94V80h22V94z"],
    [497,  "M488 94V74h18V94z"],
    [576,  "M560 94V46h8v-6h16v6h8V94z"],
    [629,  "M612 94V32C612 14 646 14 646 32V94z"],                 // Doha Tower
    [679,  "M660 94V92Q676 62 660 30H698Q682 62 698 92V94z"],      // Tornado Tower
    [724,  "M714 94V40l-5-10h30l-5 10V94z"],                        // Palm Towers
    [754,  "M744 94V40l-5-10h30l-5 10V94z"],
    [797,  "M786 94V50h22V94z"],
    [831,  "M818 94V38l26-8V94z"],
    [865,  "M856 94V58h18V94z"],
    [1072, "M1060 94V80h24V94z"],
    [1138, "M1130 94V72h16V94z"],
    [1235, "M1220 94V84h30V94z"],
    [1330, "M1320 94V78h20V94z"],
  ];
  // Rise order: a ripple outward from the centre of the frame (x=720). The slice crop keeps the
  // centre on every screen width, so phones see the first buildings move at once, with no dead
  // pause while off-screen ones animate. 0.9ms per unit spreads the wave over about half a second.
  const city = B.map(([cx, d]) => `<path d="${d}" style="--d:${Math.round(Math.abs(cx - 720) * 0.9)}ms"/>`).join("");
  return `<svg class="sky" viewBox="0 0 1440 120" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"><circle cx="896" cy="96" r="54" class="sun"/><g class="city">${city}</g><path d="M0 92H1440V120H0z" class="ground"/></svg>`;
}
const SKY = skyline();
const actsOf = (S, ctx) => {
  const o = S.owner, cv = safeUrl(o.cvUrl), li = safeUrl(o.linkedin);
  return `${cv ? view(ext(cv, `View CV ${icon("ext")}`, "btn"), cv, "CV", "Document") : ""}${li ? ext(li, `LinkedIn ${icon("ext")}`, "btn light") : ""}${edBtn(ctx, "profile", "", "Edit profile")}`;
};
// The compact bar: the whole header on inner pages, and the copy that slides in on the home page
export function bar(S, ctx) {
  return `<div class="wrap bar"><a class="brand" href="${ctx.L.base}">${esc(S.owner.name)}<small>Honors E-Portfolio · Qatar University</small></a><div class="acts">${actsOf(S, ctx)}</div></div>`;
}
export function banner(S, ctx) {
  if (ctx.view !== "home") return bar(S, ctx);
  const o = S.owner;
  return `${SKY}<div class="wrap hero"><div><h1>${esc(o.name)}</h1><p class="head">${esc(o.headline)}<span>Honors Program E-Portfolio · Qatar University</span></p></div><div class="acts">${actsOf(S, ctx)}</div></div>`;
}

/* ---------- semester picker: a dropdown of links (works without JavaScript) ---------- */
function picker(S, c, ctx) {
  const many = S.courses.length > 1;
  if (!many && !ctx.admin) return "";
  return `<details class="picker"><summary><span class="sr">Semester: </span>${esc(c.term)} · ${esc(c.code)}${icon("chev", "i cv")}<span class="sr"> (choose another semester)</span></summary>
<div class="menu"><ul>${S.courses.map(k => `<li><a href="${ctx.L.course(S, k.id)}"${k.id === c.id ? ' aria-current="page"' : ""}><b>${esc(k.term)} · ${esc(k.code)}</b><small>${esc(k.title)} · ${k.reflections.length} reflections</small></a></li>`).join("")}</ul>
${many ? `<a class="all" href="${ctx.L.semesters}">All semesters ${icon("right")}</a>` : ""}${ctx.admin ? `<button type="button" class="add" data-act="newcourse">+ Add semester</button>` : ""}</div></details>`;
}

/* ---------- pieces ---------- */
function fileRow(c, d, ctx, withSource = false) {
  const u = safeUrl(d.url), t = TYPE[d.type] || TYPE.link, src = withSource ? reflOf(c, d) : null;
  const kind = typeof d.label === "string" && d.label.trim() ? esc(d.label.trim()) : t[3];
  const meta = [kind, src ? `From “${esc(src.title)}”` : ""].filter(Boolean).join(" · ");
  const inner = `${icon(t[4], "i ft")}<span class="t">${esc(d.title)}<small>${meta}</small>${withSource && d.blurb ? `<small class="blurb">${esc(d.blurb)}</small>` : ""}</span>`;
  return `<li class="frow">${u ? view(`<a class="file" href="${esc(u)}" target="_blank" rel="noopener">${inner}${icon("ext", "i go")}${NEWTAB}</a>`, u, d.title, kindOf(d, t)) : `<span class="file">${inner}</span>`}${edBtn(ctx, "doc", d.id)}</li>`;
}
const LIMIT = { documents: 5, media: 3 };
const NOUN = { documents: ["paper", "papers"], media: ["media item", "media items"] };
const split = c => ({ papers: c.documents.filter(d => d.section !== "media"), media: c.documents.filter(d => d.section === "media") });
const counts = c => { const s = split(c); return `${c.reflections.length} reflection${c.reflections.length === 1 ? "" : "s"} · ${s.papers.length} paper${s.papers.length === 1 ? "" : "s"} · ${s.media.length} media`; };
function fileList(c, list, title, key, ctx, hide = null) {
  const pool = hide && !ctx.admin ? list.filter(d => safeUrl(d.url) !== hide) : list, shown = pool.slice(0, LIMIT[key]);
  if (!list.length && !ctx.admin) return "";
  return `<section aria-labelledby="h-${key}"><h2 id="h-${key}">${title} <span class="n">${list.length}</span></h2>
${shown.length ? `<ul class="files">${shown.map(d => fileRow(c, d, ctx)).join("")}</ul>` : `<p class="empty">No ${NOUN[key][1]} yet.</p>`}
${list.length > shown.length ? `<a class="more" href="${ctx.L.documents(c.id)}">All ${list.length} ${NOUN[key][list.length === 1 ? 0 : 1]} ${icon("right")}</a>` : ""}
${ctx.admin ? `<button type="button" class="add" data-act="newdoc" data-id="${key}">+ Add ${key === "media" ? "photo, audio or video" : "document or link"}</button>` : ""}</section>`;
}
function entry(c, r, i, ctx) {
  const f = fmtDate(r.date), att = docsOf(c, r), ex = short(plain(r.body));
  const meta = [esc(KIND_SHORT[r.kind] || "Reflection"), f ? `<time datetime="${esc(r.date)}">${f.day} ${f.mon}</time>` : ""].filter(Boolean).join(" · ");
  return `<li class="entry" data-kind="${r.kind === "class" ? "class" : "beyond"}" data-docs="${att.length ? 1 : 0}"><a class="row" href="${ctx.L.refl(r.id)}">
<span class="num" aria-hidden="true">${pad(i + 1)}</span><span class="name">${esc(r.title)}${ex ? `<small class="ex" aria-hidden="true">${esc(ex)}</small>` : ""}</span>
<span class="meta">${meta}${att.length ? `<span class="clip">${icon("clip")}${att.length}<span class="sr"> attached</span></span>` : ""}</span></a>${edBtn(ctx, "refl", r.id)}</li>`;
}

/* ---------- home ---------- */
const MONTHS_FROM = 13; // group the list by month once a semester has more reflections than this
export function home(S, c, ctx) {
  const L = ctx.L, o = S.owner, all = sorted(c), { papers, media } = split(c);
  const n = { all: all.length, class: all.filter(r => r.kind === "class").length, beyond: all.filter(r => r.kind !== "class").length, docs: all.filter(r => docsOf(c, r).length).length };
  const hasOverall = (c.overall || []).length, newest = S.courses[0], earlier = newest && newest.id !== c.id;
  const seg = (k, l) => `<button type="button" data-f="${k}" aria-pressed="${k === "all"}"><span>${l}</span><span class="n">${n[k]}</span></button>`;
  let list = "";
  if (all.length > MONTHS_FROM) {
    const groups = [];
    all.forEach((r, i) => { const key = r.date ? fmtDate(r.date).month : "Across the semester"; let g = groups.find(x => x.key === key); if (!g) groups.push(g = { key, items: [] }); g.items.push([r, i]); });
    list = groups.map(g => `<section class="month" data-group aria-label="${esc(g.key)}"><h3>${esc(g.key)}</h3><ol class="toc" start="${g.items[0][1] + 1}">${g.items.map(([r, i]) => entry(c, r, i, ctx)).join("")}</ol></section>`).join("");
  } else list = `<ol class="toc">${all.map((r, i) => entry(c, r, i, ctx)).join("")}</ol>`;
  const closing = hasOverall ? `<a class="closing" href="${L.overall(c.id)}">${icon("book")}<span><b>Overall course reflection</b><small>How the whole semester came together</small></span>${icon("right")}</a>` : "";
  return `<div class="page">
<section class="intro" aria-labelledby="h-course">
<div class="semrow">${picker(S, c, ctx)}${earlier ? `<p class="earlier">Earlier semester · <a href="${L.base}">Go to the current one (${esc(newest.term)})</a></p>` : ""}${edBtn(ctx, "course", c.id, "Edit semester")}</div>
<h2 id="h-course"><span class="sr">${esc(c.term)} · ${esc(c.code)}: </span>${esc(c.headline || c.title)}</h2>
<p class="meta">${courseLine(c)}</p>
${c.summary ? `<div class="lead">${md(c.summary)}</div>` : ""}
${hasOverall ? `<p class="ovl"><a class="more" href="${L.overall(c.id)}">${icon("book")}Read the overall course reflection</a></p>` : ""}
<nav class="jump" aria-label="On this page"><a href="#h-refl">${all.length} reflections</a>${papers.length ? `<a href="#h-documents">${papers.length} papers</a>` : ""}${media.length ? `<a href="#h-media">${media.length} media</a>` : ""}</nav>
</section>
<section class="contents" aria-labelledby="h-refl">
<div class="titlerow"><h2 id="h-refl">Reflections <span class="n">${all.length}</span></h2>${edBtn(ctx, "newrefl", "", "+ New reflection")}</div>
${all.length > 1 ? `<div class="filters" hidden><div class="fbar">
<div class="seg" role="group" aria-label="Kind of reflection"><span class="thumb" aria-hidden="true"></span>${seg("all", "All")}${seg("class", "In class")}${seg("beyond", 'Beyond<span class="sm-sr"> class</span>')}</div>
${n.docs && n.docs < all.length ? `<button type="button" class="tog" data-docs aria-pressed="false">${icon("clip", "i c-off")}${icon("tick", "i c-on")}<span>Attached work</span><span class="n">${n.docs}</span></button>` : ""}
</div>
<p class="count quiet"><span id="count" role="status" class="sr">Showing all ${all.length} reflections</span> <button type="button" class="reset" data-reset hidden>Show all</button></p></div>` : ""}
${all.length ? list + closing : `<p class="empty">No reflections yet.</p>`}
</section>
<div class="side">
<aside class="pocket p-docs" aria-label="Papers">${fileList(c, papers, "Papers", "documents", ctx, safeUrl(o.cvUrl)) || `<p class="empty">No papers yet.</p>`}</aside>
<aside class="pocket p-more" aria-label="Media, about and contact">
${fileList(c, media, "Media", "media", ctx)}
${o.about ? `<section aria-labelledby="h-about"><h2 id="h-about">About ${esc(String(o.name || "").split(" ")[0])}</h2><div class="small-prose">${md(o.about)}</div></section>` : ""}
${o.email ? `<section aria-labelledby="h-contact"><h2 id="h-contact">Contact</h2><a class="mail" href="mailto:${esc(o.email)}">${icon("mail")}<span>${esc(o.email)}</span></a></section>` : ""}
</aside></div></div>`;
}

/* ---------- reading pages ---------- */
// Breadcrumb: always shows where you are and leads one level up, even when the visitor arrived from a shared link.
// Older semesters get the full path (Portfolio › Semester › Page); the newest semester *is* the home page, so it starts there.
const crumbs = (S, c, ctx, last) => {
  const sem = ctx.L.course(S, c.id), isHome = sem === ctx.L.base;
  const up = `<li><a href="${sem}">${icon("left", "i back")}${esc(c.term)} · ${esc(c.code)}</a></li>`;
  return `<nav class="crumbs" aria-label="Breadcrumb"><ol>${isHome ? "" : `<li><a href="${ctx.L.base}">${icon("left", "i back")}Portfolio</a></li>`}${isHome ? up : up.replace(icon("left", "i back"), icon("chev"))}<li aria-current="page">${icon("chev")}<span>${esc(last)}</span></li></ol></nav>`;
};
function sidePocket(S, c, ctx, attached = []) {
  const L = ctx.L;
  return `<aside class="pocket" aria-label="This semester">
<section aria-labelledby="h-sem"><h2 id="h-sem">This semester</h2><ul class="links">
<li><a href="${L.course(S, c.id)}">${icon("book")}All reflections</a></li>
${(c.overall || []).length ? `<li><a href="${L.overall(c.id)}">${icon("right")}Overall course reflection</a></li>` : ""}
<li><a href="${L.documents(c.id)}">${icon("folder")}Papers and media (${c.documents.length})</a></li>
</ul></section></aside>`;
}
const pnLink = (href, dir, num, title) => `<a class="${dir === "Next" ? "nx" : "pv"}" href="${href}">${dir === "Next" ? "" : icon("left")}<span><small>${dir}</small>${num ? `<b class="num" aria-hidden="true">${num}</b> ` : ""}${esc(title)}</span>${dir === "Next" ? icon("right") : ""}</a>`;
const head = (title, sub, ctx, act) => `<div class="titlerow"><h1>${title}</h1>${act ? edBtn(ctx, act[0], act[1]) : ""}</div>${sub ? `<p class="meta">${sub}</p>` : ""}`;
// Share (share.js): only with JavaScript, so it starts hidden; the drawer drops it and uses its own
// Text size (textsize.js): three steps for reading, remembered on this device. Also needs JavaScript.
export const textSize = (id, btn) => `<div class="tsz">${btn}<div class="tsz-p" id="${id}" role="group" aria-label="Text size" hidden>${
  [["1", "Standard"], ["2", "Large"], ["3", "Larger"]].map(([n, l]) => `<button type="button" data-ts="${n}" aria-pressed="false"><span class="tsz-a s${n}" aria-hidden="true">A</span><span>${l}</span>${icon("tick", "i tk")}</button>`).join("")}</div></div>`;
const tszBtn = id => `<button type="button" class="btn line tsz-b" aria-expanded="false" aria-controls="${id}"><span class="tsz-aa" aria-hidden="true">Aa</span><span class="lbl">Text size</span></button>`;
const shareBtn = ctx => ctx.admin ? "" : `<div class="pshare" hidden>${textSize("ts-pg", tszBtn("ts-pg"))}<button type="button" class="btn line" data-share>${icon("share")}<span class="lbl">Share</span></button></div>`;

export function detail(S, c, r, ctx) {
  const L = ctx.L, all = sorted(c), i = all.indexOf(r), p = all[i - 1], nx = all[i + 1], f = fmtDate(r.date);
  const next = nx ? pnLink(L.refl(nx.id), "Next", pad(i + 2), nx.title) : (c.overall || []).length ? pnLink(L.overall(c.id), "Next", "", "Overall course reflection") : "<span></span>";
  return `<div class="read">${crumbs(S, c, ctx, r.title)}<article class="doc-body">
${head(esc(r.title), `<span class="num">${pad(i + 1)}</span> of ${all.length} · ${esc(KIND[r.kind] || "Reflection")} · ${f ? f.long : esc(c.term)}`, ctx, ["refl", r.id])}${shareBtn(ctx)}
${(() => { const att = docsOf(c, r); return att.length ? `<section class="attached" aria-labelledby="h-att"><h2 id="h-att">Attached work</h2><ul>${att.map(d => { const u = safeUrl(d.url), t2 = TYPE[d.type] || TYPE.link, k = typeof d.label === "string" && d.label.trim() ? esc(d.label.trim()) : t2[3]; return `<li>${u ? view(ext(u, `${icon(t2[4])}<span>${esc(d.title)}<small>${k}</small></span>${icon("ext", "i go")}`), u, d.title, kindOf(d, t2)) : `<span>${esc(d.title)}</span>`}${edBtn(ctx, "doc", d.id)}</li>`; }).join("")}</ul></section>` : ""; })()}
<div class="prose">${md(r.body)}</div>
<nav class="pn" aria-label="Previous and next reflection">${p ? pnLink(L.refl(p.id), "Previous", pad(i), p.title) : "<span></span>"}${next}</nav>
</article>${sidePocket(S, c, ctx)}</div>`;
}

export function overall(S, c, ctx) {
  const all = sorted(c), last = all.at(-1);
  return `<div class="read">${crumbs(S, c, ctx, "Overall reflection")}<article class="doc-body">
${head("Overall course reflection", courseLine(c), ctx, ["course", c.id])}${shareBtn(ctx)}
<div class="prose">${md(c.overall)}</div>
<nav class="pn" aria-label="Previous and next">${last ? pnLink(ctx.L.refl(last.id), "Previous", pad(all.length), last.title) : "<span></span>"}${pnLink(ctx.L.course(S, c.id), "Next", "", "Back to all reflections")}</nav>
</article>${sidePocket(S, c, ctx)}</div>`;
}

export function documentsPage(S, c, ctx) {
  const docs = c.documents.filter(d => d.section !== "media"), media = c.documents.filter(d => d.section === "media");
  const blockOf = (t, list, key) => `<section class="pocket" aria-labelledby="h-all-${key}"><h2 id="h-all-${key}">${t} <span class="n">${list.length}</span></h2>${list.length ? `<ul class="files">${list.map(d => fileRow(c, d, ctx, true)).join("")}</ul>` : `<p class="empty">None yet.</p>`}</section>`;
  const drive = safeUrl(c.driveFolder) ? `<p class="acts">${ext(safeUrl(c.driveFolder), `Open the full Google Drive folder ${icon("ext")}`, "btn line")}</p>` : "";
  return `<div class="read wide">${crumbs(S, c, ctx, "Papers and media")}<div class="doc-body">${head("Papers and media", courseLine(c), ctx)}${drive}
<div class="cols">${blockOf("Papers", docs, "documents")}${blockOf("Media", media, "media")}</div></div></div>`;
}

export function semestersPage(S, ctx) {
  return `<div class="read wide"><nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="${ctx.L.base}">${icon("left", "i back")}Portfolio</a></li><li aria-current="page">${icon("chev")}<span>All semesters</span></li></ol></nav><div class="doc-body">${head("All semesters", `${S.courses.length} semester${S.courses.length === 1 ? "" : "s"} in this portfolio`, ctx)}
<ol class="toc">${S.courses.map(k => `<li><a class="row" href="${ctx.L.course(S, k.id)}"><span class="num" aria-hidden="true">${pad(chapterNo(S, k))}</span><span class="name">${esc(k.term)} · ${esc(k.code)} ${esc(k.title)}${k.headline ? `<small class="ex">${esc(k.headline)}</small>` : ""}</span><span class="meta">${counts(k)}</span></a></li>`).join("")}</ol></div></div>`;
}

export function notFound(S, ctx) {
  const c = S.courses?.[0], recent = c ? sorted(c).slice(-3).reverse() : [];
  return `<div class="read wide"><div class="doc-body">${head("Page not found", "This page may have moved or been renamed. Here's where to go instead:", ctx)}
<ul class="links big"><li><a href="${ctx.L.base}">${icon("right")}Portfolio home</a></li>${S.courses?.length > 1 ? `<li><a href="${ctx.L.semesters}">${icon("right")}All semesters</a></li>` : ""}
${recent.map(r => `<li><a href="${ctx.L.refl(r.id)}">${icon("right")}${esc(r.title)}</a></li>`).join("")}</ul></div></div>`;
}

export function adminShell(ctx) {
  return `<div class="read wide"><div class="doc-body" id="signin"><h1>Owner sign-in</h1><p class="meta">This page is only for the portfolio owner. <a href="${ctx.L.base}">Go to the portfolio</a>.</p>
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
  const t = { detail: r.refl?.title, overall: "Overall course reflection", documents: "Papers and media", semesters: "All semesters", admin: "Owner sign-in", "404": "Page not found" }[r.view] || "";
  return (t ? t + " · " : "") + S.owner.name + " · Honors E-Portfolio";
}

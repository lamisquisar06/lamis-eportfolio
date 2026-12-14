// Page templates. Used by build.mjs (static pages) and admin.js (live editing preview).
// RULE: every content value goes through esc(); every link through safeUrl().
import { links, route } from "./routes.js";
export { links, route };

export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Allowed: https:// links and same-site paths like /files/x.pdf (never "//host", http: or javascript:)
export const safeUrl = u => { const s = String(u || "").trim(); return /^https:\/\//i.test(s) || /^\/(?!\/)[\w\-./%]*$/.test(s) ? s : ""; };

const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const KIND = { class: "Lecture", speaker: "Guest speaker", workshop: "Workshop", experiential: "Experiential learning" };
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
const KIND_SHORT = { class: "Lecture", speaker: "Speaker", workshop: "Workshop", experiential: "Experiential" };
const pad = n => String(n).padStart(2, "0");
const short = (s, n = 150) => { s = String(s || ""); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, "") + "…" : s; };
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

/* ---------- reflections: two series, each numbered on its own ---------- */
// Lectures are the class sessions; Beyond class holds guest speakers, workshops and experiential learning.
export const GROUPS = { lectures: { name: "Lectures", one: "Lecture", id: "lectures" }, beyond: { name: "Beyond class", one: "Beyond class", id: "beyond-class" } };
export const groupOf = r => (r.kind === "class" ? "lectures" : "beyond");
export const inGroup = (c, g) => sorted(c).filter(r => groupOf(r) === g);

/* ---------- semester picker: a dropdown of links (works without JavaScript) ---------- */
function picker(S, c, ctx) {
  const many = S.courses.length > 1;
  if (!many && !ctx.admin) return "";
  return `<details class="picker"><summary><span class="sr">Semester: </span>${esc(c.term)} · ${esc(c.code)}${icon("chev", "i cv")}<span class="sr"> (choose another semester)</span></summary>
<div class="menu"><ul>${S.courses.map(k => `<li><a href="${ctx.L.course(S, k.id)}"${k.id === c.id ? ' aria-current="page"' : ""}><b>${esc(k.term)} · ${esc(k.code)}</b><small>${esc(k.title)} · ${k.reflections.length} reflections</small></a></li>`).join("")}</ul>
<a class="all" href="${ctx.L.semesters}">All semesters ${icon("right")}</a>${ctx.admin ? `<button type="button" class="add" data-act="newcourse">+ Add semester</button>` : ""}</div></details>`;
}

/* ---------- pieces ---------- */
// Pictures: build.mjs lists the image files of a shared Drive folder (d.images: [{ id, name }]).
// Photos load from Google's image server at the size shown; each opens a preview in the drawer.
const photo = (id, w) => `https://lh3.googleusercontent.com/d/${encodeURIComponent(id)}=w${w}`;
const fileOf = id => `https://drive.google.com/file/d/${encodeURIComponent(id)}/view`;
const hasPics = d => Array.isArray(d.images) && d.images.length > 0;
function peek(c, d, ctx) {
  const pics = d.images, show = pics.slice(0, 4), more = pics.length - show.length;
  return `<a class="peek" href="${ctx.L.gallery(c.id, d.id)}" tabindex="-1" aria-hidden="true">${show.map((p, i) => `<span class="pk"><img src="${esc(photo(p.id, 240))}" alt="" loading="lazy" decoding="async" width="120" height="120">${i === show.length - 1 && more > 0 ? `<b>+${more}</b>` : ""}</span>`).join("")}</a>`;
}
function fileRow(c, d, ctx, withSource = false) {
  if (hasPics(d)) {
    const src = withSource ? reflOf(c, d) : null, meta = [`${d.images.length} photo${d.images.length === 1 ? "" : "s"}`, src ? `From “${esc(src.title)}”` : ""].filter(Boolean).join(" · ");
    return `<li class="frow pics"><a class="file" href="${ctx.L.gallery(c.id, d.id)}">${icon("image", "i ft")}<span class="t">${esc(d.title)}<small>${meta}</small></span>${icon("right", "i go")}</a>${edBtn(ctx, "doc", d.id)}${peek(c, d, ctx)}</li>`;
  }
  const u = safeUrl(d.url), t = TYPE[d.type] || TYPE.link, src = withSource ? reflOf(c, d) : null;
  const kind = typeof d.label === "string" && d.label.trim() ? esc(d.label.trim()) : t[3];
  const meta = [kind, src ? `From “${esc(src.title)}”` : ""].filter(Boolean).join(" · ");
  const inner = `${icon(t[4], "i ft")}<span class="t">${esc(d.title)}<small>${meta}</small></span>`;
  return `<li class="frow">${u ? view(`<a class="file" href="${esc(u)}" target="_blank" rel="noopener">${inner}${icon("ext", "i go")}${NEWTAB}</a>`, u, d.title, kindOf(d, t)) : `<span class="file">${inner}</span>`}${edBtn(ctx, "doc", d.id)}</li>`;
}
export const SECTION = { documents: { name: "Documents", noun: ["document", "documents"], add: "document or link" }, media: { name: "Multimedia", noun: ["multimedia item", "multimedia items"], add: "photo, audio or video" } };
const split = c => ({ papers: c.documents.filter(d => d.section !== "media"), media: c.documents.filter(d => d.section === "media") });
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const counts = c => { const s = split(c); return [plural(c.reflections.length, "reflection", "reflections"), plural(s.papers.length, "document", "documents"), `${s.media.length} multimedia`].join(" · "); };
// Every item is listed: the semester page is the one place for this semester's work.
function fileList(c, list, key, ctx) {
  const sec = SECTION[key];
  if (!list.length && !ctx.admin) return "";
  return `<section aria-labelledby="h-${key}"><h2 id="h-${key}">${sec.name} <span class="n">${list.length}</span></h2>
${list.length ? `<ul class="files">${list.map(d => fileRow(c, d, ctx, true)).join("")}</ul>` : `<p class="empty">No ${sec.noun[1]} yet.</p>`}
${ctx.admin ? `<button type="button" class="add" data-act="newdoc" data-id="${key}">+ Add ${sec.add}</button>` : ""}</section>`;
}
function entry(c, r, i, ctx) {
  const f = fmtDate(r.date), att = docsOf(c, r), ex = short(plain(r.body));
  // In the Lectures list the kind goes without saying; Beyond class mixes three kinds, so they're named
  const meta = [groupOf(r) === "beyond" ? esc(KIND_SHORT[r.kind] || "Reflection") : "", f ? `<time datetime="${esc(r.date)}">${f.day} ${f.mon}</time>` : ""].filter(Boolean).join(" · ");
  return `<li class="entry"><a class="row" href="${ctx.L.refl(r.id)}">
<span class="num" aria-hidden="true">${pad(i + 1)}</span><span class="name">${esc(r.title)}${ex ? `<small class="ex" aria-hidden="true">${esc(ex)}</small>` : ""}</span>
<span class="meta">${meta}${att.length ? `<span class="clip">${icon("clip")}${att.length}<span class="sr"> attached</span></span>` : ""}</span></a>${edBtn(ctx, "refl", r.id)}</li>`;
}
const MONTHS_FROM = 13; // group a list by month once it has more reflections than this
function series(c, g, ctx) {
  const list = inGroup(c, g), G = GROUPS[g];
  let html;
  if (list.length > MONTHS_FROM) {
    const groups = [];
    list.forEach((r, i) => { const key = r.date ? fmtDate(r.date).month : "Across the semester"; let m = groups.find(x => x.key === key); if (!m) groups.push(m = { key, items: [] }); m.items.push([r, i]); });
    html = groups.map(m => `<section class="month" aria-label="${esc(m.key)}"><h4>${esc(m.key)}</h4><ol class="toc" start="${m.items[0][1] + 1}">${m.items.map(([r, i]) => entry(c, r, i, ctx)).join("")}</ol></section>`).join("");
  } else html = `<ol class="toc">${list.map((r, i) => entry(c, r, i, ctx)).join("")}</ol>`;
  return `<section class="panel" id="${G.id}" data-tab="${g}" aria-labelledby="ph-${g}"><h3 class="ph" id="ph-${g}">${G.name} <span class="n">${list.length}</span></h3>
${list.length ? html : `<p class="empty">No ${G.name.toLowerCase()} reflections yet.</p>`}</section>`;
}

/* ---------- portfolio home: who she is, how to reach her, and every semester ---------- */
// Academic year of a term: Fall 2026 belongs to 2026–27; Spring and Summer 2027 too.
const yearOf = term => { const m = String(term || "").match(/\b(fall|autumn|winter|spring|summer)\b\D*(\d{4})/i); if (!m) return null; const y = +m[2], start = /fall|autumn/i.test(m[1]) ? y : y - 1; return `${start}–${String(start + 1).slice(2)}`; };
const YEARS_FROM = 4; // group the list by academic year once there are more semesters than this
function semRow(S, k, ctx) {
  const now = S.courses[0] === k;
  return `<li class="sem-i"><a class="sem" href="${ctx.L.course(S, k.id)}"><span class="sem-term">${esc(k.term)}${now && S.courses.length > 1 ? ` <span class="tag">Current</span>` : ""}</span>
<span class="sem-name">${esc(`${k.code} ${k.title}`.trim())}${k.headline ? `<small>${esc(k.headline)}</small>` : ""}</span><span class="sem-n">${counts(k)}</span>${icon("right", "i go")}</a>${edBtn(ctx, "course", k.id, "Edit")}</li>`;
}
export function home(S, ctx) {
  const o = S.owner, cs = S.courses || [], li = safeUrl(o.linkedin);
  let list = cs.map(k => semRow(S, k, ctx)).join("");
  if (cs.length > YEARS_FROM && cs.every(k => yearOf(k.term))) {
    const ys = [];
    cs.forEach(k => { const y = yearOf(k.term); let g = ys.find(x => x.y === y); if (!g) ys.push(g = { y, ks: [] }); g.ks.push(k); });
    list = ys.map(g => `<li class="sem-y"><h3>Academic year ${esc(g.y)}</h3><ol class="sems">${g.ks.map(k => semRow(S, k, ctx)).join("")}</ol></li>`).join("");
  }
  const first = esc(String(o.name || "").split(" ")[0]);
  return `<div class="hm">
<div class="hm-top">
${o.about || ctx.admin ? `<section class="hm-about" aria-labelledby="h-about"><div class="titlerow"><h2 id="h-about">About me</h2>${edBtn(ctx, "profile", "", "Edit")}</div><div class="lead">${o.about ? md(o.about) : `<p class="empty">Nothing here yet.</p>`}</div></section>` : ""}
${o.email || li ? `<section class="pocket hm-contact" aria-labelledby="h-contact"><h2 id="h-contact">Contact me</h2><ul class="links">
${o.email ? `<li><a class="mail" href="mailto:${esc(o.email)}">${icon("mail")}<span>${esc(o.email)}</span></a></li>` : ""}
${li ? `<li>${ext(li, `${icon("link")}<span>LinkedIn</span>`)}</li>` : ""}</ul></section>` : ""}
</div>
<section class="hm-sems" aria-labelledby="h-sems"><div class="titlerow"><h2 id="h-sems">Semesters <span class="n">${cs.length}</span></h2>${ctx.admin ? `<button type="button" class="eb" data-act="newcourse">+ Add semester</button>` : ""}</div>
<p class="meta">Each semester has ${first ? first + "’s" : "the"} reflections, documents and multimedia.</p>
${cs.length ? `<ol class="sems">${list}</ol>` : `<p class="empty">No semesters yet.</p>`}
</section></div>`;
}

/* ---------- one semester ---------- */
export function semester(S, c, ctx) {
  const L = ctx.L, all = sorted(c), { papers, media } = split(c);
  const n = { lectures: inGroup(c, "lectures").length, beyond: inGroup(c, "beyond").length };
  const both = n.lectures && n.beyond, hasOverall = (c.overall || []).length;
  const tab = g => `<button type="button" role="tab" id="tab-${g}" aria-controls="${GROUPS[g].id}" aria-selected="${g === "lectures"}" tabindex="${g === "lectures" ? 0 : -1}"><span>${GROUPS[g].name}</span><span class="n">${n[g]}</span></button>`;
  const closing = hasOverall ? `<a class="closing" href="${L.overall(c.id)}">${icon("book")}<span><b>Overall course reflection</b><small>How the whole semester came together</small></span>${icon("right")}</a>` : "";
  return `<div class="page">
<section class="intro" aria-labelledby="h-course">
<div class="semrow"><a class="up" href="${L.semesters}">${icon("left", "i back")}All semesters</a>${picker(S, c, ctx)}${edBtn(ctx, "course", c.id, "Edit semester")}</div>
<h1 id="h-course">${esc(c.term)} · ${esc(c.code)}<span class="sub">${esc(c.headline || c.title)}</span></h1>
${(() => { const m = [c.headline ? c.title : "", c.section ? "Section " + c.section : "", c.instructor].filter(Boolean).map(esc).join(" · "); return m ? `<p class="meta">${m}</p>` : ""; })()}
${c.summary ? `<div class="lead">${md(c.summary)}</div>` : ""}
${hasOverall ? `<p class="ovl"><a class="more" href="${L.overall(c.id)}">${icon("book")}Read the overall course reflection</a></p>` : ""}
<nav class="jump" aria-label="On this page"><a href="#h-refl">${plural(all.length, "reflection", "reflections")}</a>${papers.length ? `<a href="#h-documents">${plural(papers.length, "document", "documents")}</a>` : ""}${media.length ? `<a href="#h-media">${media.length} multimedia</a>` : ""}</nav>
</section>
<section class="contents" aria-labelledby="h-refl">
<div class="titlerow"><h2 id="h-refl">Reflections <span class="n">${all.length}</span></h2>${edBtn(ctx, "newrefl", "", "+ New reflection")}</div>
${both ? `<div class="rtabs" hidden><div class="seg" role="tablist" aria-label="Reflections"><span class="thumb" aria-hidden="true"></span>${tab("lectures")}${tab("beyond")}</div></div>` : ""}
${all.length ? (n.lectures || !n.beyond ? series(c, "lectures", ctx) : "") + (n.beyond ? series(c, "beyond", ctx) : "") + closing : `<p class="empty">No reflections yet.</p>`}
</section>
<div class="side">
${papers.length || ctx.admin ? `<aside class="pocket p-docs" aria-label="Documents">${fileList(c, papers, "documents", ctx)}</aside>` : ""}
${media.length || ctx.admin ? `<aside class="pocket p-more" aria-label="Multimedia">${fileList(c, media, "media", ctx)}</aside>` : ""}
${safeUrl(c.driveFolder) ? `<p class="drive">${ext(safeUrl(c.driveFolder), `${icon("folder")}<span>Open the semester’s Google Drive folder</span>`)}</p>` : ""}
</div></div>`;
}

/* ---------- reading pages ---------- */
// Breadcrumb: Portfolio › Semester › Page. It leads one level up, even when the visitor arrived from a shared link.
const crumbs = (S, c, ctx, last, back = "") => {
  const sem = ctx.L.course(S, c.id) + back;
  return `<nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="${ctx.L.base}">${icon("left", "i back")}Portfolio</a></li><li>${icon("chev")}<a href="${sem}">${esc(c.term)} · ${esc(c.code)}</a></li><li aria-current="page">${icon("chev")}<span>${esc(last)}</span></li></ol></nav>`;
};
function sidePocket(S, c, ctx, r) {
  const L = ctx.L, { papers, media } = split(c);
  return `<aside class="pocket" aria-label="This semester">
<section aria-labelledby="h-sem"><h2 id="h-sem">This semester</h2><ul class="links">
<li><a href="${L.course(S, c.id)}#${r && groupOf(r) === "beyond" ? GROUPS.beyond.id : "h-refl"}">${icon("book")}All reflections</a></li>
${(c.overall || []).length ? `<li><a href="${L.overall(c.id)}">${icon("right")}Overall course reflection</a></li>` : ""}
${papers.length ? `<li><a href="${L.documents(c.id)}">${icon("doc")}Documents (${papers.length})</a></li>` : ""}
${media.length ? `<li><a href="${L.media(c.id)}">${icon("image")}Multimedia (${media.length})</a></li>` : ""}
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
  const L = ctx.L, g = groupOf(r), G = GROUPS[g], list = inGroup(c, g), i = list.indexOf(r), p = list[i - 1], nx = list[i + 1], f = fmtDate(r.date);
  const next = nx ? pnLink(L.refl(nx.id), "Next", pad(i + 2), nx.title) : (c.overall || []).length ? pnLink(L.overall(c.id), "Next", "", "Overall course reflection") : "<span></span>";
  // "Lecture 03 of 05" or "Beyond class 02 of 06 · Workshop": the number counts within its own list
  const sub = [`${G.one} <span class="num">${pad(i + 1)}</span> of ${pad(list.length)}`, g === "beyond" ? esc(KIND[r.kind] || "Reflection") : "", f ? f.long : esc(c.term)].filter(Boolean).join(" · ");
  return `<div class="read">${crumbs(S, c, ctx, r.title, "#" + G.id)}<article class="doc-body">
${head(esc(r.title), sub, ctx, ["refl", r.id])}${shareBtn(ctx)}
${(() => { const att = docsOf(c, r); return att.length ? `<section class="attached" aria-labelledby="h-att"><h2 id="h-att">Attached work</h2><ul>${att.map(d => { const u = safeUrl(d.url), t2 = TYPE[d.type] || TYPE.link, k = typeof d.label === "string" && d.label.trim() ? esc(d.label.trim()) : t2[3]; return `<li>${u ? view(ext(u, `${icon(t2[4])}<span>${esc(d.title)}<small>${k}</small></span>${icon("ext", "i go")}`), u, d.title, kindOf(d, t2)) : `<span>${esc(d.title)}</span>`}${edBtn(ctx, "doc", d.id)}</li>`; }).join("")}</ul></section>` : ""; })()}
<div class="prose">${md(r.body)}</div>
<nav class="pn" aria-label="Previous and next ${G.name.toLowerCase()} reflection">${p ? pnLink(L.refl(p.id), "Previous", pad(i), p.title) : "<span></span>"}${next}</nav>
</article>${sidePocket(S, c, ctx, r)}</div>`;
}

export function overall(S, c, ctx) {
  return `<div class="read">${crumbs(S, c, ctx, "Overall reflection")}<article class="doc-body">
${head("Overall course reflection", courseLine(c), ctx, ["course", c.id])}${shareBtn(ctx)}
<div class="prose">${md(c.overall)}</div>
<nav class="pn" aria-label="Back to the semester">${pnLink(ctx.L.course(S, c.id) + "#h-refl", "Back to", "", `${c.term} · ${c.code}`)}<span></span></nav>
</article>${sidePocket(S, c, ctx)}</div>`;
}

export function gallery(S, c, d, ctx) {
  const pics = hasPics(d) ? d.images : [], u = safeUrl(d.url), n = pics.length;
  const grid = n ? `<ul class="gal">${pics.map((p, i) => `<li>${view(`<a data-img="${esc(photo(p.id, 1600))}" href="${esc(fileOf(p.id))}" target="_blank" rel="noopener"><img src="${esc(photo(p.id, 480))}" alt="Photo ${i + 1} of ${n}" loading="${i < 8 ? "eager" : "lazy"}" decoding="async" width="240" height="240">${NEWTAB}</a>`, fileOf(p.id), `${d.title} · photo ${i + 1} of ${n}`, "Photo")}</li>`).join("")}</ul>` : `<p class="empty">The photos couldn't be listed here.</p>`;
  return `<div class="read wide">${crumbs(S, c, ctx, d.title, "#h-media")}<div class="doc-body">${head(esc(d.title), [n ? `${n} photo${n === 1 ? "" : "s"}` : "", `${esc(c.term)} · ${esc(c.code)}`].filter(Boolean).join(" · "), ctx, ["doc", d.id])}
${d.blurb ? `<p class="lead">${esc(d.blurb)}</p>` : ""}${grid}
${u ? `<p class="drive">${ext(u, `${icon("folder")}<span>Open the folder in Google Drive</span>`)}</p>` : ""}
<nav class="pn" aria-label="Back to the semester">${pnLink(ctx.L.media(c.id), "Back to", "", `${c.term} · ${c.code}`)}<span></span></nav></div></div>`;
}

export function notFound(S, ctx) {
  const c = S.courses?.[0], recent = c ? sorted(c).slice(-3).reverse() : [];
  return `<div class="read wide"><div class="doc-body">${head("Page not found", "This page may have moved or been renamed. Here's where to go instead:", ctx)}
<ul class="links big"><li><a href="${ctx.L.base}">${icon("right")}Portfolio home and all semesters</a></li>${c ? `<li><a href="${ctx.L.course(S, c.id)}">${icon("right")}${esc(c.term)} · ${esc(c.code)}</a></li>` : ""}
${recent.map(r => `<li><a href="${ctx.L.refl(r.id)}">${icon("right")}${esc(r.title)}</a></li>`).join("")}</ul></div></div>`;
}

export function adminShell(ctx) {
  return `<div class="read wide"><div class="doc-body" id="signin"><h1>Owner sign-in</h1><p class="meta">This page is only for the portfolio owner. <a href="${ctx.L.base}">Go to the portfolio</a>.</p>
<noscript><p>Signing in needs JavaScript.</p></noscript></div></div>`;
}
export function renderMain(S, r, ctx) {
  if (r.view === "home") return home(S, ctx);
  if (r.view === "course") return semester(S, r.course, ctx);
  if (r.view === "detail") return detail(S, r.course, r.refl, ctx);
  if (r.view === "overall") return overall(S, r.course, ctx);
  if (r.view === "gallery") return gallery(S, r.course, r.doc, ctx);
  if (r.view === "admin") return adminShell(ctx);
  return notFound(S, ctx);
}
export function pageTitle(S, r) {
  const t = { detail: r.refl?.title, overall: r.course && `Overall reflection · ${r.course.term}`, gallery: r.doc && `${r.doc.title} · ${r.course.term}`, course: r.course && `${r.course.term} · ${r.course.code}`, admin: "Owner sign-in", "404": "Page not found" }[r.view] || "";
  return (t ? t + " · " : "") + S.owner.name + " · Honors E-Portfolio";
}

// Shared renderer — used by build.mjs (Node) to write static pages,
// and by app.js (browser) to re-render with live data in edit mode.
// Every value from content is escaped; links are allowed only if https://.

export const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Allowed: https:// links, and same-site paths like /files/x.pdf (never "//host" or javascript:)
export const safeUrl = u => { const s = String(u || "").trim(); return /^https:\/\//i.test(s) || /^\/(?!\/)[\w\-./%]*$/.test(s) ? s : ""; };
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const KIND = { class: "Class reflection", speaker: "Guest speaker", workshop: "Workshop", experiential: "Experiential learning" };
export const TYPE = {
  doc: ["DOC", "#e8f0fe", "#1a56c4", "Google Doc"], slides: ["SLD", "#fef3e2", "#9a5b00", "Slides"], sheet: ["XLS", "#e6f4ea", "#1e7a3c", "Spreadsheet"],
  pdf: ["PDF", "#fdeceb", "#b3261e", "PDF"], file: ["FILE", "#f1edee", "#5a4248", "File"], folder: ["DIR", "#fef3e2", "#9a5b00", "Drive folder"],
  image: ["IMG", "#f1ecfa", "#5b3aa8", "Image"], audio: ["AUD", "#f1ecfa", "#5b3aa8", "Audio"], video: ["VID", "#f1ecfa", "#5b3aa8", "Video"], link: ["LINK", "#f1edee", "#5a4248", "Link"],
};
export const fmtDate = d => { if (!d) return null; const [y, m, dd] = d.split("-").map(Number); return { day: dd, mon: MON[m - 1], long: `${dd} ${MON[m - 1]} ${y}` }; };
export const sorted = c => [...c.reflections].sort((a, b) => (a.date ? 0 : 1) - (b.date ? 0 : 1) || String(a.date).localeCompare(String(b.date)));

// URL scheme (same for static files and for the editor)
export function links(base = "/") {
  const b = base.endsWith("/") ? base : base + "/";
  return {
    base: b,
    course: (S, id) => (S.courses[0]?.id === id ? b : `${b}semesters/${encodeURIComponent(id)}/`),
    overall: id => `${b}semesters/${encodeURIComponent(id)}/overall/`,
    refl: id => `${b}reflections/${encodeURIComponent(id)}/`,
  };
}

const ext = (u, text, cls = "") => `<a ${cls ? `class="${cls}" ` : ""}href="${esc(u)}" target="_blank" rel="noopener">${text}</a>`;
const icon = t => { const x = TYPE[t] || TYPE.link; return `<span class="ico" style="background:${x[1]};color:${x[2]}" aria-hidden="true">${x[0]}</span>`; };
const edBtn = (ctx, act, id, label = "Edit") => ctx.admin ? `<button type="button" class="ed eb" data-act="${act}" data-id="${esc(id || "")}">${label}</button>` : "";

export function banner(S, ctx) {
  const o = S.owner, cv = safeUrl(o.cvUrl), li = safeUrl(o.linkedin), ph = safeUrl(o.photoUrl);
  return `<svg class="sky" aria-hidden="true" viewBox="0 0 1280 120" preserveAspectRatio="none"><circle cx="1010" cy="96" r="58" fill="#fde7c4"/><path d="M0 92h80v-24h20v24h40v-46l10-14 10 14v46h60v-30h30v30h50v-60l12-20 12 20v60h70v-22h26v22h60v-38h16l14-26 14 26h16v38H1280v28H0z" fill="#7a1230"/></svg>
<div class="wrap"><div class="who">${ph ? `<img class="avatar" src="${esc(ph)}" alt="" width="84" height="84">` : ""}<div>
<p class="kick">Honors Program E-Portfolio · Qatar University</p><h1><a href="${ctx.L.base}" style="color:inherit;text-decoration:none">${esc(o.name)}</a></h1>
<p class="head">${esc(o.headline)}</p></div></div>
<div class="acts">${cv ? ext(cv, "View CV", "btn") : ""}${li ? ext(li, "LinkedIn", "btn light") : ""}${edBtn(ctx, "profile", "", "Edit profile")}</div></div>`;
}

export function docRow(d, ctx) {
  const u = safeUrl(d.url), x = TYPE[d.type] || TYPE.link;
  const inner = `${icon(d.type)}<span class="t">${esc(d.title)}<small>${esc(x[3])}</small></span>`;
  return `<div style="display:flex;align-items:center;gap:6px">${u ? `<a class="doc" style="flex:1" href="${esc(u)}" target="_blank" rel="noopener">${inner}<span aria-hidden="true">↗</span></a>` : `<span class="doc" style="flex:1">${inner}</span>`}${edBtn(ctx, "doc", d.id)}</div>`;
}

export function home(S, c, ctx) {
  const L = ctx.L, all = sorted(c);
  const n = { all: all.length, class: all.filter(r => r.kind === "class").length, beyond: all.filter(r => r.kind !== "class").length, docs: all.filter(r => (r.docIds || []).length).length };
  const docs = c.documents.filter(d => d.section !== "media"), media = c.documents.filter(d => d.section === "media");
  const chip = (k, l) => `<li><button type="button" class="chip" data-f="${k}" aria-pressed="${k === "all"}">${l} · ${n[k]}</button></li>`;
  const card = (r, i) => {
    const f = fmtDate(r.date), att = (r.docIds || []).map(id => c.documents.find(d => d.id === id)).filter(Boolean);
    return `<li data-kind="${r.kind === "class" ? "class" : "beyond"}" data-docs="${att.length ? 1 : 0}" data-i="${i}"><div class="when">${f ? `<b>${f.day}</b><span>${f.mon}</span>` : `<b>·</b><span>${esc(String(c.term).split(" ")[0])}</span>`}</div><div class="rail"></div>
<div class="card"><span class="k">${esc(KIND[r.kind] || "Reflection")}</span><h3><a href="${L.refl(r.id)}">${esc(r.title)}</a></h3><p>${esc((r.body || [])[0] || "")}</p>
${att.length ? `<div class="att">${att.map(d => safeUrl(d.url) ? ext(safeUrl(d.url), `${esc(d.title)} ↗`) : "").join("")}</div>` : ""}${edBtn(ctx, "refl", r.id)}</div></li>`;
  };
  const courses = S.courses.length > 1 || ctx.admin ? `<nav class="courses" aria-label="Semesters">${S.courses.map(k => `<a class="chip" style="display:inline-flex;align-items:center;text-decoration:none;${k.id === c.id ? "background:#7a1230;color:#fff" : ""}" ${k.id === c.id ? 'aria-current="page"' : ""} href="${L.course(S, k.id)}">${esc(k.term)} · ${esc(k.code)}</a>`).join("")}${edBtn(ctx, "newcourse", "", "+ Add semester")}</nav>` : "";
  return `<div class="page">
<section class="intro">${courses}
<p class="term">${esc(c.term)} · ${esc(c.code)} · ${esc(c.title)}${c.section ? " · Section " + esc(c.section) : ""}</p>
<div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start"><h2>${esc(c.headline || c.title)}</h2>${edBtn(ctx, "course", c.id)}</div>
${c.summary ? `<blockquote>${esc(c.summary)}</blockquote>` : ""}
${(c.overall || []).length ? `<a class="more" href="${L.overall(c.id)}">Read the overall course reflection →</a>` : ""}
</section>
<aside class="aside">
<div class="box"><h3>Documents</h3>${docs.map(d => docRow(d, ctx)).join("") || `<p class="empty">No documents yet.</p>`}
${safeUrl(c.driveFolder) ? ext(safeUrl(c.driveFolder), "Everything in Google Drive ↗", "drive") : ""}
${ctx.admin ? `<button type="button" class="ed add" data-act="newdoc" data-id="documents">+ Add document or link</button>` : ""}</div>
<div class="box plain"><h3>Media</h3>${media.map(d => docRow(d, ctx)).join("") || `<p class="empty">No media yet.</p>`}
${ctx.admin ? `<button type="button" class="ed add" data-act="newdoc" data-id="media">+ Add photo, audio or video</button>` : ""}</div>
<div class="box plain"><h3>Contact</h3><p style="margin:0;font-size:15px;overflow-wrap:anywhere">${esc(S.owner.email)}</p>
${S.owner.email ? `<a class="drive" href="mailto:${esc(S.owner.email)}">Send an email</a>` : ""}</div>
</aside>
<section class="list" aria-label="Reflections">
<div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px"><h2 style="font-size:24px">Reflections</h2>${edBtn(ctx, "newrefl", "", "+ New reflection")}</div>
<ul class="chips">${chip("all", "All")}${chip("class", "Class reflections")}${chip("beyond", "Speakers, workshops &amp; more")}${chip("docs", "With a document")}</ul>
<ol class="tl">${all.map(card).join("") || `<li><p class="empty">Nothing here yet.</p></li>`}</ol>
<button type="button" class="btn line showall" data-act="showall" hidden>Show all ${all.length} reflections</button>
</section></div>`;
}

export function detail(S, c, r, ctx) {
  const L = ctx.L, all = sorted(c), i = all.indexOf(r), p = all[i - 1], nx = all[i + 1], f = fmtDate(r.date);
  const att = (r.docIds || []).map(id => c.documents.find(d => d.id === id)).filter(Boolean);
  return `<article class="detail"><nav class="crumbs" aria-label="Breadcrumb"><a href="${L.course(S, c.id)}">${esc(c.term)} · ${esc(c.code)}</a>›<span>${esc(KIND[r.kind] || "Reflection")}</span></nav>
<p class="term">${esc(KIND[r.kind] || "Reflection")}${f ? " · " + f.long : ""}</p><div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start"><h1>${esc(r.title)}</h1>${edBtn(ctx, "refl", r.id)}</div>
<div class="prose">${(r.body || []).map(x => `<p>${esc(x)}</p>`).join("")}</div>
${att.length ? `<div class="attached"><h2>Attached work</h2>${att.map(d => docRow(d, ctx)).join("")}</div>` : ""}
<nav class="pn">${p ? `<a href="${L.refl(p.id)}"><small>← Previous</small>${esc(p.title)}</a>` : "<span></span>"}${nx ? `<a class="nx" href="${L.refl(nx.id)}"><small>Next →</small>${esc(nx.title)}</a>` : `<a class="nx" href="${L.course(S, c.id)}"><small>Back to</small>All reflections</a>`}</nav></article>`;
}

export function overall(S, c, ctx) {
  const L = ctx.L;
  return `<article class="detail"><nav class="crumbs" aria-label="Breadcrumb"><a href="${L.course(S, c.id)}">${esc(c.term)} · ${esc(c.code)}</a>›<span>Overall reflection</span></nav>
<p class="term">${esc(c.code)} · ${esc(c.title)}</p><div style="display:flex;justify-content:space-between;gap:12px;align-items:flex-start"><h1>Overall course reflection</h1>${edBtn(ctx, "course", c.id)}</div>
<div class="prose">${(c.overall || []).map(x => `<p>${esc(x)}</p>`).join("")}</div>
<nav class="pn"><span></span><a class="nx" href="${L.course(S, c.id)}"><small>Back to</small>All reflections</a></nav></article>`;
}

export function notFound(ctx) {
  return `<div class="notfound"><h1 style="font-size:36px;color:#4f0b1f">Page not found</h1><p>This page may have moved. <a href="${ctx.L.base}">Go to the portfolio home</a>.</p></div>`;
}

// Owner sign-in page (filled in by admin.js; works only with JavaScript)
export function adminShell(ctx) {
  return `<div class="notfound" id="signin"><h1 style="font-size:34px;color:#4f0b1f">Owner sign-in</h1>
<p>This page is for the portfolio owner. <a href="${ctx.L.base}">Go to the portfolio</a>.</p>
<noscript><p>Signing in needs JavaScript.</p></noscript></div>`;
}

// Work out which view a path is, relative to base
export function route(S, path, L) {
  let p = decodeURIComponent(path);
  if (p.startsWith(L.base)) p = p.slice(L.base.length);
  p = p.replace(/index\.html$/, "").replace(/^\/+|\/+$/g, "");
  const seg = p ? p.split("/") : [];
  if (!seg.length) return S.courses[0] ? { view: "home", course: S.courses[0] } : { view: "404" };
  if (seg[0] === "admin") return { view: "admin" };
  if (seg[0] === "reflections" && seg[1]) {
    for (const c of S.courses) { const r = c.reflections.find(x => x.id === seg[1]); if (r) return { view: "detail", course: c, refl: r }; }
  }
  if (seg[0] === "semesters" && seg[1]) {
    const c = S.courses.find(k => k.id === seg[1]);
    if (c) return seg[2] === "overall" ? { view: "overall", course: c } : { view: "home", course: c };
  }
  return { view: "404" };
}

export function renderMain(S, r, ctx) {
  if (r.view === "home") return home(S, r.course, ctx);
  if (r.view === "detail") return detail(S, r.course, r.refl, ctx);
  if (r.view === "overall") return overall(S, r.course, ctx);
  if (r.view === "admin") return adminShell(ctx);
  return notFound(ctx);
}
export function pageTitle(S, r) {
  const t = r.view === "detail" ? r.refl.title : r.view === "overall" ? "Overall reflection" : r.view === "404" ? "Page not found" : r.view === "admin" ? "Owner sign-in" : "";
  return (t ? t + " · " : "") + S.owner.name + " · Honors E-Portfolio";
}

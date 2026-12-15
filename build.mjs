// Static build: pulls the saved content from Supabase and writes plain HTML pages to dist/.
// Reads ONLY the published copy (public, read-only). Drafts never reach the build.
// Env: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY (sb_publishable_…; both public; legacy SUPABASE_ANON_KEY also accepted), optional BASE_PATH (default "/"), SITE_URL (for canonical links + sitemap).
// With no Supabase env it builds from content.seed.json (handy for local previews).
// If Supabase is set but can't be reached, the build FAILS on purpose, so the last good version stays live.
import { readFile, writeFile, mkdir, rm, copyFile, readdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import * as R from "./src/render.js";

const ENV = process.env;
const BASE = (ENV.BASE_PATH || "/").replace(/\/?$/, "/");
const SITE = (ENV.SITE_URL || "").replace(/\/$/, "");
// Absolute addresses for link previews (WhatsApp, LinkedIn, iMessage, Slack...). They need a full URL.
// SITE_URL wins; otherwise the host's own build variables, so a preview's card shows the preview's own image.
// Netlify: URL (the live site) and DEPLOY_PRIME_URL (this preview), with CONTEXT.
// Vercel: VERCEL_PROJECT_PRODUCTION_URL and VERCEL_BRANCH_URL / VERCEL_URL, with VERCEL_ENV (hosts, no https://).
const https = (h) => (h ? (/^https?:\/\//.test(h) ? h : "https://" + h) : "");
const LIVE = (SITE || ENV.URL || https(ENV.VERCEL_PROJECT_PRODUCTION_URL)).replace(/\/$/, "");
const PREVIEW =
  ENV.CONTEXT && ENV.CONTEXT !== "production" ? ENV.DEPLOY_PRIME_URL :
  ENV.VERCEL_ENV && ENV.VERCEL_ENV !== "production" ? https(ENV.VERCEL_BRANCH_URL || ENV.VERCEL_URL) : "";
const HERE = (PREVIEW || LIVE).replace(/\/$/, "");
const OUT = "dist";
// Asset version: a short hash of the site's own scripts and styles. It goes on every asset address
// (styles.css?v=…), so after a change visitors never mix a new page with an old cached script.
const CODE = ["styles.css", "routes.js", "render.js", "app.js", "viewer.js", "share.js", "textsize.js", "ts.js", "admin.js"];
const VER = createHash("sha256").update((await Promise.all(CODE.map(f => readFile(join("src", f))))).join("\0")).digest("hex").slice(0, 10);
const v = f => `${f}?v=${VER}`;
const L = R.links(BASE);
const KEY = ENV.SUPABASE_PUBLISHABLE_KEY || ENV.SUPABASE_ANON_KEY || "";

async function loadContent() {
  if (!ENV.SUPABASE_URL || !KEY) {
    console.warn("No SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY: building from content.seed.json");
    return { content: JSON.parse(await readFile("content.seed.json", "utf8")), updatedAt: null };
  }
  const url = ENV.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/site_published?id=eq.main&select=content,published_at";
  // API keys go on the "apikey" header only; they are not bearer tokens
  const res = await fetch(url, { headers: { apikey: KEY } });
  if (!res.ok) throw new Error(`Supabase answered ${res.status}. Is the project paused? Restore it in the Supabase dashboard, then rebuild.`);
  const rows = await res.json();
  if (!rows[0]) throw new Error("No row in site_published. Run the migration first.");
  return { content: rows[0].content, updatedAt: rows[0].published_at };
}

const clip = (s, n = 155) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; };
const jsonForScript = o => JSON.stringify(o).replace(/</g, "\\u003c");

function shell(S, r, path, updatedAt) {
  const ctx = { L, admin: false, view: r.view, course: r.course };
  const desc = r.view === "detail" ? clip(R.plain(r.refl.body)) : r.view === "overall" ? clip(R.plain(r.course.overall)) : r.view === "gallery" ? clip(r.doc.blurb || `Photos from ${r.course.term} ${r.course.code}.`) : r.view === "course" ? clip(R.plain(r.course.summary) || `Reflections, documents and multimedia from ${r.course.term} ${r.course.code}.`) : clip(R.plain(S.owner.about));
  const canon = LIVE ? LIVE + path : "";
  const ogImg = HERE ? `${HERE}${BASE}assets/og-card.png` : "";
  const cfg = { supabaseUrl: ENV.SUPABASE_URL || "", publishableKey: KEY, base: BASE };
  const upd = updatedAt ? new Date(updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${R.esc(R.pageTitle(S, r))}</title>
<meta name="description" content="${R.esc(desc)}">
<link rel="icon" href="${BASE}favicon.ico" sizes="48x48">
<link rel="icon" href="${BASE}icon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${BASE}apple-touch-icon.png">
<link rel="manifest" href="${BASE}site.webmanifest">
${canon ? `<link rel="canonical" href="${R.esc(canon)}">` : ""}
<meta property="og:title" content="${R.esc(R.pageTitle(S, r))}">
<meta property="og:description" content="${R.esc(desc)}">
<meta property="og:type" content="${r.view === "detail" ? "article" : "website"}">
<meta property="og:site_name" content="${R.esc(S.owner.name)} · Honors E-Portfolio">
<meta property="og:locale" content="en_GB">
${canon ? `<meta property="og:url" content="${R.esc(canon)}">` : ""}
${ogImg ? `<meta property="og:image" content="${R.esc(ogImg)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${R.esc(S.owner.name)}, Honors Program E-Portfolio, Qatar University, over a Doha skyline at sunset">
<meta name="twitter:card" content="summary_large_image">` : '<meta name="twitter:card" content="summary">'}
${r.view === "404" || r.view === "admin" ? '<meta name="robots" content="noindex">' : ""}
<meta name="theme-color" content="#f9cdb0">
<link rel="preload" href="${BASE}assets/fonts/figtree-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${BASE}assets/fonts/young-serif-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
<script src="${BASE}assets/${v("ts.js")}"></script>
<link rel="stylesheet" href="${BASE}assets/${v("styles.css")}">
<script id="site-config" type="application/json">${jsonForScript(cfg)}</script>
<link rel="modulepreload" href="${BASE}assets/${v("routes.js")}">
<link rel="modulepreload" href="${BASE}assets/${v("viewer.js")}">
<link rel="modulepreload" href="${BASE}assets/${v("share.js")}">
<link rel="modulepreload" href="${BASE}assets/${v("textsize.js")}">
<script type="module" src="${BASE}assets/${v("app.js")}"></script>
</head>
<body>
<a class="skip" href="#app">Skip to content</a>
<div id="abar"></div>
<div class="frame">
<div class="pin" id="pin"><div class="banner compact">${R.bar(S, ctx)}</div></div>
<header class="banner${r.view === "home" ? "" : " compact"}" id="banner">${R.banner(S, ctx)}</header>
<main id="app" class="wrap">${R.renderMain(S, r, ctx)}</main>
<footer class="foot"><div class="wrap"><span id="foot">© ${R.esc(S.owner.name)} · Qatar University Honors Program</span><span id="upd">${upd ? "Last updated " + upd : ""}</span></div></footer>
</div>
<dialog id="viewer" class="drawer" aria-labelledby="vw-t"><div class="dw">
<header class="dw-h"><button type="button" class="dw-b dw-bk" id="vw-bk" hidden><span class="sr">Back</span>${R.icon("left")}</button><div class="dw-tt"><small id="vw-k"></small><h2 id="vw-t" tabindex="-1"></h2></div>
<div class="dw-a"><button type="button" class="dw-b dw-x" id="vw-x" aria-pressed="false"><span class="sr">Wider view</span>${R.icon("expand", "i ex")}${R.icon("shrink", "i sh")}</button>
<a class="btn light dw-o" id="vw-o" href="#" target="_blank" rel="noopener"><span>Open<span class="lg"> in Google Drive</span></span> ${R.icon("ext")}<span class="sr"> (opens in a new tab)</span></a>
${R.textSize("ts-dw", `<button type="button" class="dw-b tsz-b" aria-expanded="false" aria-controls="ts-dw"><span class="tsz-aa" aria-hidden="true">Aa</span><span class="sr">Text size</span></button>`)}
<button type="button" class="btn light dw-o dw-s" id="vw-s">${R.icon("share")}<span class="lbl">Share</span></button>
<a class="btn light dw-o" id="vw-p" href="#" hidden><span>Full page</span> ${R.icon("right")}</a>
<button type="button" class="dw-b" id="vw-c"><span class="sr">Close</span>${R.icon("close")}</button></div></header>
<div class="dw-body" id="vw-b"></div><p class="sr" id="vw-live" aria-live="polite"></p></div></dialog>
<dialog id="dlg"><form class="dlg" id="dlgf" method="dialog"></form></dialog>
<div id="toast" class="toast" hidden role="status" aria-live="polite"></div>
<p class="sr" id="live" aria-live="polite"></p>
</body>
</html>
`;
}

// A page that only forwards an old address to its new place. Works on any host, with or without
// JavaScript (meta refresh), and search engines treat it as a move. Kept out of the sitemap.
const forward = to => `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Moved</title><meta name="robots" content="noindex">${LIVE ? `<link rel="canonical" href="${R.esc(LIVE + to.split("#")[0])}">` : ""}<meta http-equiv="refresh" content="0; url=${R.esc(to)}"></head><body><p>This page has moved: <a href="${R.esc(to)}">continue</a>.</p></body></html>\n`;

async function put(rel, html) {
  const file = join(OUT, rel);
  await mkdir(dirname(file), { recursive: true });
  await writeFile(file, html);
}

const loaded = await loadContent();
const updatedAt = loaded.updatedAt;
await rm(OUT, { recursive: true, force: true });

// ---- Self-contained files ----------------------------------------------------
// Files uploaded through the editor live in Supabase Storage. Copy each one into dist/files/
// and point the pages at the copy, so the public site never depends on Supabase.
// Any failed download fails the build, so the last good site stays live.
const STORAGE_PREFIX = ENV.SUPABASE_URL ? ENV.SUPABASE_URL.replace(/\/$/, "") + "/storage/v1/object/public/site-files/" : null;
const MAX_FILE = 30 * 1024 * 1024;
async function bundleFiles(content) {
  if (!STORAGE_PREFIX) return content;
  const raw = JSON.stringify(content);
  const esc = STORAGE_PREFIX.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const urls = [...new Set(raw.match(new RegExp(esc + '[^"\\s]+', "g")) || [])];
  const map = {};
  for (const url of urls) {
    const rel = decodeURIComponent(url.slice(STORAGE_PREFIX.length).split(/[?#]/)[0]);
    const parts = rel.split("/");
    if (!parts.length || parts.some(p => !p || p === "." || p === ".." || !/^[\w.\-]+$/.test(p))) throw new Error(`Unsafe storage path: ${rel}`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Couldn't download ${rel} (HTTP ${res.status}). Is the Supabase project paused?`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_FILE) throw new Error(`${rel} is larger than 30 MB`);
    await put(join("files", ...parts), buf);
    map[url] = `${BASE}files/${parts.map(encodeURIComponent).join("/")}`;
  }
  if (urls.length) console.log(`Copied ${urls.length} uploaded file(s) into ${OUT}/files/`);
  // Swap URLs inside string values only (JSON round-trip keeps structure intact)
  return JSON.parse(raw, (k, v) => (typeof v === "string" && map[v] ? map[v] : v));
}
const S = await bundleFiles(loaded.content);

// ---- Pictures ---------------------------------------------------------------------
// A Multimedia item that links a shared Google Drive folder gets an on-site gallery of the
// folder's pictures only (no audio, video or documents). Drive's public folder page lists the
// files, so no API key is needed. Anything that goes wrong only leaves the plain folder link,
// it never stops the build.
const IMG = /\.(jpe?g|png|gif|webp|avif|heic|heif)$/i;
const unhtml = t => t.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
async function listPictures(folderId) {
  const res = await fetch(`https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}`, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error("HTTP " + res.status);
  const html = await res.text(), seen = new Set(), out = [];
  for (const m of html.matchAll(/<a\b[^>]*href="https:\/\/drive\.google\.com\/file\/d\/([\w-]{10,})\/view[^"]*"[^>]*>([\s\S]*?)<\/a>/g)) {
    const id = m[1], name = unhtml(m[2]);
    if (seen.has(id) || !IMG.test(name)) continue;
    seen.add(id); out.push({ id, name });
  }
  // 1, 2, … 10 rather than 1, 10, 11, … 2
  return out.sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true }));
}
for (const c of S.courses) for (const d of c.documents) {
  const m = d.section === "media" && String(d.url || "").match(/^https:\/\/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([\w-]+)/);
  if (!m) continue;
  try { d.images = await listPictures(m[1]); console.log(`${d.title}: ${d.images.length} picture(s)`); }
  catch (e) { console.warn(`Couldn't list the pictures in "${d.title}" (${e.message}); it stays a link to the folder.`); }
}
const pages = [];
// Admin page is excluded from the sitemap and marked noindex.
const page = async (rel, r, path) => { await put(rel, shell(S, r, path, updatedAt)); if (r.view !== "404") pages.push(path); };

await page("index.html", { view: "home" }, BASE);
for (const c of S.courses) {
  const sem = `${BASE}semesters/${encodeURIComponent(c.id)}/`;
  await page(`semesters/${c.id}/index.html`, { view: "course", course: c }, sem);
  await page(`semesters/${c.id}/overall/index.html`, { view: "overall", course: c }, sem + "overall/");
  for (const d of c.documents) if (d.images?.length) await page(`semesters/${c.id}/media/${d.id}/index.html`, { view: "gallery", course: c, doc: d }, `${sem}media/${encodeURIComponent(d.id)}/`);
  for (const r of c.reflections) await page(`reflections/${r.id}/index.html`, { view: "detail", course: c, refl: r }, `${BASE}reflections/${encodeURIComponent(r.id)}/`);
  // Old address: the documents page is now part of the semester page
  await put(`semesters/${c.id}/documents/index.html`, forward(sem + "#h-documents"));
}
// Old address: the list of semesters is now on the home page
await put("semesters/index.html", forward(BASE + "#h-sems"));
await page("404.html", { view: "404" }, `${BASE}404.html`);
await put("admin/index.html", shell(S, { view: "admin" }, `${BASE}admin/`, updatedAt));

await mkdir(join(OUT, "assets"), { recursive: true });
// Scripts import each other by address too, so those addresses carry the same version
for (const f of CODE) {
  const src = await readFile(join("src", f), "utf8");
  await writeFile(join(OUT, "assets", f), f.endsWith(".js") ? src.replace(/(["'])\.\/([\w-]+\.js)\1/g, (m, q, name) => `${q}./${v(name)}${q}`) : src);
}
await copyFile(join("src", "og-card.png"), join(OUT, "assets", "og-card.png"));
// LQ icon (made by tools/make-icon.py): tab icon, home-screen icon and the web manifest
for (const f of await readdir(join("src", "icons"))) await copyFile(join("src", "icons", f), join(OUT, f));
for (const dir of ["vendor", "fonts"]) {
  await mkdir(join(OUT, "assets", dir), { recursive: true });
  for (const f of await readdir(join("src", dir))) await copyFile(join("src", dir, f), join(OUT, "assets", dir, f));
}
// The editor reads this after Publish to tell when the public site shows the new changes.
await put("build.json", JSON.stringify({ publishedAt: updatedAt || null, env: ENV.VERCEL_ENV || "" }) + "\n");
await put("site.webmanifest", JSON.stringify({
  name: `${S.owner.name} · Honors E-Portfolio`, short_name: S.owner.name.split(" ")[0], start_url: BASE, display: "browser",
  background_color: "#fbf6f0", theme_color: "#7a1230",
  icons: [192, 512].map(n => ({ src: `${BASE}icon-${n}.png`, sizes: `${n}x${n}`, type: "image/png" })),
}, null, 2) + "\n");
await put("robots.txt", `User-agent: *\nAllow: /\nDisallow: ${BASE}admin/\n${SITE ? `Sitemap: ${SITE}${BASE}sitemap.xml\n` : ""}`);
if (SITE) await put("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map(p => `<url><loc>${R.esc(SITE + p)}</loc></url>`).join("\n")}\n</urlset>\n`);
console.log(`Built ${pages.length} pages into ${OUT}/`);

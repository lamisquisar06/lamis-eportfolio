// Health check — run any time:  node tools/health-check.mjs https://your-site
// Optional env for the database checks: SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY
// Prints ✅ / ⚠️ / ❌ per check. Exit code 1 if anything is ❌.
import { readFile } from "node:fs/promises";

const site = (process.argv[2] || process.env.SITE_URL || "").replace(/\/$/, "");
const SB = (process.env.SUPABASE_URL || "").replace(/\/$/, "");
const KEY = process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || "";
const D = JSON.parse(await readFile(new URL("./support-dates.json", import.meta.url), "utf8"));
const today = new Date();
let fails = 0, warns = 0;
const ok = m => console.log("  ✅ " + m);
const warn = m => { warns++; console.log("  ⚠️  " + m); };
const bad = m => { fails++; console.log("  ❌ " + m); };
const months = (a, b) => (b - a) / (30.44 * 864e5);
const get = async (url, opt = {}) => { const c = new AbortController(); const t = setTimeout(() => c.abort(), 15000); try { return await fetch(url, { ...opt, signal: c.signal, redirect: "manual" }); } finally { clearTimeout(t); } };
function dateCheck(label, eol) {
  if (!eol) return warn(`${label}: no support date on file. Add it to tools/support-dates.json`);
  const left = months(today, new Date(eol));
  if (left < 0) bad(`${label}: past end of life (${eol}). Upgrade now`);
  else if (left < 6) warn(`${label}: support ends ${eol} (${left.toFixed(1)} months). Plan the upgrade`);
  else ok(`${label}: supported until ${eol}`);
}

console.log("\n1. Support dates");
const toml = await readFile(new URL("../netlify.toml", import.meta.url), "utf8").catch(() => "");
const buildNode = (toml.match(/NODE_VERSION\s*=\s*"(\d+)/) || [])[1];
if (buildNode) dateCheck(`Node.js ${buildNode} (Netlify build)`, D.node[buildNode]); else warn("NODE_VERSION not found in netlify.toml");
const localNode = process.versions.node.split(".")[0];
dateCheck(`Node.js ${localNode} (this computer)`, D.node[localNode]);
const sj = D.supabaseJs, sjAge = months(new Date(sj.pinnedOn), today);
sjAge > sj.reviewEveryMonths ? warn(`supabase-js ${sj.pinned} pinned ${sjAge.toFixed(0)} months ago. Review for updates (docs/01_Support.md §4)`) : ok(`supabase-js ${sj.pinned} (pinned ${sj.pinnedOn})`);
const rev = months(new Date(D.lastReviewed), today);
rev > D.reviewEveryMonths ? warn(`tools/support-dates.json last reviewed ${D.lastReviewed}. Refresh the dates`) : ok(`support dates reviewed ${D.lastReviewed}`);
if (process.env.SUPABASE_ANON_KEY && !process.env.SUPABASE_PUBLISHABLE_KEY) warn("Using a legacy anon key. Switch to SUPABASE_PUBLISHABLE_KEY (sb_publishable_…)");
if (KEY.startsWith("eyJ")) warn("The key looks like a legacy anon key (starts with eyJ). Switch to sb_publishable_…");

if (site) {
  console.log(`\n2. Public site: ${site}`);
  try {
    if (!site.startsWith("https://")) warn("Site URL isn't https://");
    const home = await get(site + "/");
    home.status === 200 ? ok("Home page loads (200)") : bad(`Home page returned ${home.status}`);
    const html = await home.text();
    const h = home.headers;
    const csp = h.get("content-security-policy") || "";
    csp.includes("script-src 'self'") && csp.includes("frame-ancestors 'none'") ? ok("Content-Security-Policy present and strict") : bad("Content-Security-Policy missing or weakened");
    h.get("strict-transport-security") ? ok("HSTS present") : warn("Strict-Transport-Security header missing");
    h.get("x-content-type-options") === "nosniff" ? ok("nosniff present") : warn("X-Content-Type-Options missing");
    h.get("referrer-policy") ? ok("Referrer-Policy present") : warn("Referrer-Policy missing");
    /supabase\.co\/storage/.test(html) ? bad("Page links to Supabase Storage. Files should be copied into the site") : ok("No links to Supabase Storage (site is self-contained)");
    const adm = await get(site + "/admin/");
    const admHtml = adm.status === 200 ? await adm.text() : "";
    admHtml.includes("noindex") ? ok("/admin/ is noindex") : warn("/admin/ missing or not noindex");
    const nf = await get(site + "/this-page-does-not-exist-" + Date.now() + "/");
    nf.status === 404 ? ok("Unknown pages return 404") : warn(`Unknown pages return ${nf.status} (expected 404)`);
    const robots = await (await get(site + "/robots.txt")).text().catch(() => "");
    /Disallow:\s*\/?.*admin/.test(robots) ? ok("robots.txt hides /admin/") : warn("robots.txt doesn't disallow /admin/");
    const sm = await get(site + "/sitemap.xml");
    if (sm.status === 200) {
      const locs = [...(await sm.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
      let broken = 0;
      for (const u of locs) { const r = await get(u, { method: "HEAD" }); if (r.status !== 200) { broken++; bad(`Sitemap page ${u} returned ${r.status}`); } }
      if (!broken) ok(`All ${locs.length} sitemap pages load`);
    } else warn("sitemap.xml not found (set SITE_URL in the build settings)");
  } catch (e) { bad("Couldn't reach the site: " + e.message); }
} else console.log("\n2. Public site: skipped (pass the site URL as the first argument)");

if (SB && KEY) {
  console.log(`\n3. Supabase: ${SB}`);
  const H = { apikey: KEY };
  try {
    const pub = await get(`${SB}/rest/v1/site_published?id=eq.main&select=published_at`, { headers: H });
    if (pub.status === 200) { const r = await pub.json(); r[0] ? ok(`Database awake, last published ${new Date(r[0].published_at).toISOString().slice(0, 10)}`) : bad("No published content row"); }
    else bad(`Database not answering (${pub.status}). Paused? Restore it in the Supabase dashboard`);
    const draft = await get(`${SB}/rest/v1/site_draft?select=id`, { headers: H });
    const dj = draft.status === 200 ? await draft.json() : [];
    draft.status !== 200 || dj.length === 0 ? ok("Drafts are NOT readable by the public") : bad("Drafts are readable by the public! Check row-level security");
    const adm = await get(`${SB}/rest/v1/site_admins?select=email`, { headers: H });
    const aj = adm.status === 200 ? await adm.json() : [];
    adm.status !== 200 || aj.length === 0 ? ok("Owner email list is NOT readable by the public") : bad("site_admins is readable by the public!");
    const w = await get(`${SB}/rest/v1/site_published?id=eq.main`, { method: "PATCH", headers: { ...H, "content-type": "application/json" }, body: "{}" });
    w.status >= 400 ? ok("Public writes are blocked") : bad(`Public write was not blocked (${w.status})!`);
    const ls = await get(`${SB}/storage/v1/object/list/site-files`, { method: "POST", headers: { ...H, "content-type": "application/json" }, body: JSON.stringify({ prefix: "", limit: 1 }) });
    const lj = ls.status === 200 ? await ls.json() : [];
    ls.status !== 200 || lj.length === 0 ? ok("File list is NOT browsable by the public") : bad("Anyone can list the uploaded files!");
  } catch (e) { bad("Couldn't reach Supabase: " + e.message); }
} else console.log("\n3. Supabase: skipped (set SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY)");

console.log(`\nResult: ${fails ? "❌ " + fails + " problem(s)" : "✅ no problems"}${warns ? ", ⚠️ " + warns + " warning(s)" : ""}\n`);
process.exit(fails ? 1 : 0);

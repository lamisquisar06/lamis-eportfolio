// Owner editor. Loaded only on /admin/ or when this browser has a Supabase session.
// Auth: Supabase Auth email sign-in links (PKCE), limited to emails on site_admins.
// All writes go through database functions that re-check the allowlist on the server,
// so nothing here is trusted for security; this file only provides the interface.
import * as R from "./render.js";

const { esc, safeUrl, KIND, TYPE } = R;
const $ = (s, r = document) => r.querySelector(s);
const MAX_SESSION_DAYS = 30;          // ask to sign in again after this
const BUCKET = "site-files";
const MAX_UPLOAD = 25 * 1024 * 1024;
const uid = s => (String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48) || "item") + "-" + crypto.getRandomValues(new Uint32Array(1))[0].toString(36).slice(0, 5);
const paras = t => String(t || "").split(/\n\s*\n/).map(x => x.trim()).filter(Boolean);

let sb, CFG, L, applyFilter, user = null;
let S = null, updatedAt = null, publishedAt = null, preview = false, status = "All changes saved", busy = false;

function loadScript(src) {
  return new Promise((ok, no) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = () => no(new Error("load " + src)); document.head.append(s); });
}
function toast(t) { const el = $("#toast"); if (!el) return; el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 6500); }
const onAdminPage = () => R.route({ courses: [] }, location.pathname, L).view === "admin";

export async function start(opts) {
  ({ CFG, L, applyFilter } = opts);
  await loadScript(`${L.base}assets/vendor/supabase-2.120.0.js`);
  sb = window.supabase.createClient(CFG.supabaseUrl, CFG.publishableKey, {
    auth: { flowType: "pkce", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  });
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return onAdminPage() ? showSignIn() : undefined;

  user = session.user;
  const signedIn = new Date(user.last_sign_in_at || 0).getTime();
  if (Date.now() - signedIn > MAX_SESSION_DAYS * 864e5) {
    await sb.auth.signOut({ scope: "local" });
    return onAdminPage() ? showSignIn("For security, please sign in again (it's been more than 30 days).") : toast("Your editing session expired. Sign in again at /admin/.");
  }
  const { data: me } = await sb.from("site_admins").select("email").maybeSingle();
  if (!me) {
    await sb.auth.signOut({ scope: "local" });
    return onAdminPage() ? showSignIn("That email isn't approved to edit this site.") : undefined;
  }
  if (onAdminPage()) { location.replace(L.base); return; }   // signed in: go edit the real pages
  try { await loadDraft(); } catch (e) { toast("Couldn't load your draft. If the Supabase project is paused, restore it in the dashboard."); return; }
  render();
  sb.auth.onAuthStateChange(ev => { if (ev === "SIGNED_OUT") location.reload(); });
}

/* ---------- sign-in page ---------- */
function showSignIn(note) {
  const box = $("#signin"); if (!box) return;
  box.innerHTML = `<h1 style="font-size:34px;color:#4f0b1f">Owner sign-in</h1>
<p style="margin:10px 0 18px">Enter your approved email and we'll send you a sign-in link. Open it in <strong>this browser</strong>; it works once and expires in an hour.</p>
${note ? `<p class="hint warn" role="alert">${esc(note)}</p>` : ""}
<form id="signinf" style="display:flex;flex-direction:column;gap:12px;max-width:420px">
<label class="f">Email<input name="email" type="email" autocomplete="email" required></label>
<button type="submit" class="btn">Email me a sign-in link</button></form>
<p id="sent" class="hint" hidden role="status"></p>
<p style="margin-top:22px"><a href="${L.base}">← Back to the portfolio</a></p>`;
  $("#signinf").addEventListener("submit", async e => {
    e.preventDefault();
    const btn = e.target.querySelector("button"), email = String(new FormData(e.target).get("email")).trim().toLowerCase();
    btn.disabled = true; btn.textContent = "Sending…";
    const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: location.origin + L.base + "admin/" } });
    btn.disabled = false; btn.textContent = "Email me a sign-in link";
    const sent = $("#sent"); sent.hidden = false;
    // Same message whether or not the email is approved, so the page can't be used to discover owner emails.
    if (error && error.status === 429) { sent.className = "hint warn"; sent.textContent = "Too many requests. Please wait a few minutes and try again."; }
    else { sent.className = "hint"; sent.textContent = `If ${email} is approved, a sign-in link is on its way. Check your inbox (and spam).`; }
  });
}

/* ---------- data ---------- */
async function loadDraft() {
  const [d, p] = await Promise.all([
    sb.from("site_draft").select("content, updated_at").eq("id", "main").single(),
    sb.from("site_published").select("published_at").eq("id", "main").maybeSingle(),
  ]);
  if (d.error) throw d.error;
  S = d.data.content; updatedAt = d.data.updated_at; publishedAt = p.data?.published_at || null;
}
const dirty = () => updatedAt && (!publishedAt || new Date(updatedAt) > new Date(publishedAt));
const course = () => R.route(S, location.pathname, L).course || S.courses[0];

async function save(note) {
  busy = true; setStatus("Saving…", "busy");
  const { data, error } = await sb.rpc("save_draft", { p_content: S, p_base: updatedAt, p_note: note || null });
  busy = false;
  if (!error) { updatedAt = data; setStatus("All changes saved"); return true; }
  if (error.message === "stale_write") { setStatus("Changed elsewhere. Reload to continue", "err"); toast("This site was changed on another tab or device. Reload the page, then redo your edit."); }
  else if (error.message === "forbidden") { setStatus("Not allowed", "err"); toast("Your account can't edit this site any more."); }
  else if (error.message === "invalid_content") { setStatus("Not saved", "err"); toast("That change wasn't saved: links must start with https://"); }
  else { setStatus("Not saved", "err"); toast("Couldn't save. Check your connection and try again."); }
  return false;
}
async function publish() {
  setStatus("Publishing…", "busy");
  const { data, error } = await sb.functions.invoke("publish", { method: "POST" });
  if (error) {
    let code = ""; try { code = (await error.context.json()).error; } catch (e) {}
    setStatus(code === "deploy_hook_failed" ? "Published, rebuild failed" : "Publish failed", "err");
    toast(code === "deploy_hook_failed" ? "Saved as published, but the site rebuild didn't start. Press Publish again in a minute." : "Couldn't publish. Try again.");
    if (code === "deploy_hook_failed") { await loadDraft(); adminBar(); }
    return;
  }
  publishedAt = data.publishedAt; setStatus("Published");
  toast(data.hook ? "Published. The public site updates in about a minute." : "Published to the database. No rebuild hook is set (DEPLOY_HOOK_URL), so the public pages didn't rebuild.");
}

/* ---------- storage ---------- */
const publicPrefix = () => `${CFG.supabaseUrl.replace(/\/$/, "")}/storage/v1/object/public/${BUCKET}/`;
const storagePath = url => (url || "").startsWith(publicPrefix()) ? decodeURIComponent(url.slice(publicPrefix().length)) : null;
async function upload(file) {
  if (file.size > MAX_UPLOAD) { toast("That file is over 25 MB."); return null; }
  setStatus("Uploading " + file.name + "…", "busy");
  const clean = file.name.toLowerCase().replace(/[^a-z0-9.\-_]+/g, "-").slice(-80);
  const path = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID().slice(0, 8)}-${clean}`;
  const { error } = await sb.storage.from(BUCKET).upload(path, file, { contentType: file.type, upsert: false, cacheControl: "31536000" });
  if (error) { setStatus("Upload failed", "err"); toast(/mime|type/i.test(error.message) ? "That file type isn't allowed." : "Upload failed. Try again."); return null; }
  setStatus("Uploaded");
  return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
// Delete a stored file, but only if nothing in the content (draft or live site) still links to it.
async function removeIfUnused(url) {
  const p = storagePath(url); if (!p) return;
  if (JSON.stringify(S).includes(url)) return;
  const { data } = await sb.from("site_published").select("content").eq("id", "main").maybeSingle();
  if (data && JSON.stringify(data.content).includes(url)) { toast("File kept for now: the public site still shows it. Publish, then delete it again if needed."); return; }
  await sb.storage.from(BUCKET).remove([p]);
}

/* ---------- render ---------- */
function render() {
  const r = R.route(S, location.pathname, L);
  const ctx = { L, admin: !preview, view: r.view };
  document.body.classList.toggle("admin", ctx.admin);
  $("#banner").className = "banner" + (r.view === "home" ? "" : " compact");
  $("#banner").innerHTML = R.banner(S, ctx);
  $("#app").innerHTML = R.renderMain(S, r, ctx);
  document.title = R.pageTitle(S, r);
  adminBar(); applyFilter();
}
function adminBar() {
  const d = dirty();
  $("#abar").innerHTML = `<div class="abar"><div class="wrap"><span class="st" id="st"><i></i><span>${preview ? "Preview: your latest changes as visitors will see them" : esc(status)}${!preview && d ? " · not published yet" : ""}</span></span>
<span style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button type="button" data-act="history">History</button><button type="button" data-act="preview">${preview ? "Back to editing" : "Preview"}</button>
<button type="button" class="pri" data-act="publish" ${d ? "" : "disabled"}>${d ? "Publish changes" : "Published"}</button><button type="button" data-act="account" aria-label="Account: ${esc(user.email)}">Account</button></span></div></div>`;
}
function setStatus(t, cls = "") { status = t; adminBar(); const s = $("#st"); if (s) s.className = "st " + cls; }

/* ---------- dialogs ---------- */
const dlg = () => $("#dlg"), dlgf = () => $("#dlgf");
const field = (name, label, val, o = {}) => `<label class="f">${label}${o.area ? `<textarea name="${name}" ${o.rows ? `rows="${o.rows}"` : ""}>${esc(val)}</textarea>` : `<input name="${name}" type="${o.type || "text"}" value="${esc(val)}" ${o.req ? "required" : ""} ${o.ph ? `placeholder="${esc(o.ph)}"` : ""}>`}${o.help ? `<small>${o.help}</small>` : ""}</label>`;
const select = (name, label, val, opts) => `<label class="f">${label}<select name="${name}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === val ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></label>`;
let onSubmit = null, onDelete = null;
function openForm(title, body, submitLabel, handler, del) {
  dlgf().innerHTML = `<header><h2>${esc(title)}</h2><button type="button" class="x" data-close aria-label="Close">${R.icon("close")}</button></header><div class="bd">${body}</div>
<footer>${del ? `<button type="button" class="danger" data-del>Delete</button>` : "<span></span>"}<span style="display:flex;gap:8px">${submitLabel ? `<button type="button" class="btn line" data-close>Cancel</button><button type="submit" class="btn">${esc(submitLabel)}</button>` : `<button type="button" class="btn line" data-close>Close</button>`}</span></footer>`;
  onSubmit = handler; onDelete = del; dlg().showModal();
  const first = dlgf().querySelector(".bd input:not([type=file]):not([type=checkbox]), .bd textarea"); if (first) first.focus();
}
function wireDialog() {
  dlgf().addEventListener("click", async e => {
    if (e.target.closest("[data-close]")) dlg().close();
    const d = e.target.closest("[data-del]");
    if (d) { if (d.dataset.armed) { const all = new FormData(dlgf()); dlg().close(); onDelete(all); } else { d.dataset.armed = 1; d.textContent = "Click again to delete for good"; } }
    const b = e.target.closest("[data-restore]");
    if (b) {
      b.disabled = true; b.textContent = "Restoring…";
      const { error } = await sb.rpc("restore_revision", { p_id: Number(b.dataset.restore) });
      if (error) { b.disabled = false; b.textContent = "Restore"; toast("Couldn't restore."); return; }
      await loadDraft(); dlg().close(); render(); toast("Restored as a draft. Publish to make it public.");
    }
    const so = e.target.closest("[data-signout]");
    if (so) { await sb.auth.signOut({ scope: so.dataset.signout }); location.replace(L.base); }
  });
  dlgf().addEventListener("submit", async e => {
    e.preventDefault(); if (!onSubmit) return;
    const all = new FormData(dlgf()), f = Object.fromEntries(all); f._all = all;
    const btn = dlgf().querySelector("[type=submit]"); btn.disabled = true;
    const ok = await onSubmit(f); btn.disabled = false;
    if (ok !== false) dlg().close();
  });
}

function editProfile() {
  const o = S.owner;
  openForm("Edit profile", field("name", "Name", o.name, { req: 1 }) + field("headline", "One-line headline", o.headline) + field("about", "About me", o.about, { area: 1 })
    + field("interests", "Interests", (o.interests || []).join(", "), { help: "Separate with commas" })
    + `<div class="row2">${field("email", "Contact email", o.email, { type: "email" })}${field("linkedin", "LinkedIn link", o.linkedin, { type: "url" })}</div>`
    + field("cvUrl", "CV link", o.cvUrl, { type: "url", help: "Google Doc or PDF, shared as “Anyone with the link can view”." })
    + field("photoUrl", "Photo link", o.photoUrl, { type: "url" }) + `<label class="f">…or upload a photo<input name="photoFile" type="file" accept="image/jpeg,image/png,image/webp"></label>`,
    "Save profile", async f => {
      const old = o.photoUrl; let photo = f.photoUrl.trim();
      const file = f._all.get("photoFile"); if (file && file.size) { photo = await upload(file); if (!photo) return false; }
      Object.assign(o, { name: f.name.trim(), headline: f.headline.trim(), about: f.about.trim(), interests: f.interests.split(",").map(x => x.trim()).filter(Boolean), email: f.email.trim(), linkedin: safeUrl(f.linkedin), cvUrl: safeUrl(f.cvUrl), photoUrl: safeUrl(photo) });
      render(); if (await save("Profile") && old && old !== o.photoUrl) removeIfUnused(old);
    });
}
function editCourse(id) {
  const isNew = !id, c = isNew ? { id: "", term: "", code: "", title: "", section: "", instructor: "", headline: "", summary: "", overall: [], driveFolder: "", reflections: [], documents: [] } : S.courses.find(k => k.id === id);
  openForm(isNew ? "Add a semester" : "Edit course", `<div class="row2">${field("term", "Semester", c.term, { req: 1, ph: "Spring 2027" })}${field("code", "Course code", c.code, { req: 1, ph: "HONS 103" })}</div>`
    + field("title", "Course title", c.title, { req: 1 }) + `<div class="row2">${field("section", "Section", c.section)}${field("instructor", "Instructor", c.instructor)}</div>`
    + field("headline", "Headline", c.headline, { help: "One line that sums up the semester" }) + field("summary", "Summary visitors see first", c.summary, { area: 1, rows: 3, help: "Two or three sentences." })
    + field("overall", "Overall course reflection", (c.overall || []).join("\n\n"), { area: 1, rows: 10, help: "Leave a blank line between paragraphs." }) + field("driveFolder", "Google Drive folder link", c.driveFolder, { type: "url" }),
    isNew ? "Add semester" : "Save course", async f => {
      Object.assign(c, { term: f.term.trim(), code: f.code.trim(), title: f.title.trim(), section: f.section.trim(), instructor: f.instructor.trim(), headline: f.headline.trim(), summary: f.summary.trim(), overall: paras(f.overall), driveFolder: safeUrl(f.driveFolder) });
      if (isNew) { c.id = uid(c.term + " " + c.code); S.courses.unshift(c); if (await save("New semester")) location.href = L.base; return; }
      render(); save("Course");
    }, !isNew && S.courses.length > 1 ? async () => { S.courses = S.courses.filter(k => k !== c); if (await save("Deleted semester")) location.href = L.base; } : null);
}
function editRefl(id) {
  const c = course(), isNew = !id, r = isNew ? { id: "", kind: "class", title: "", date: "", body: [], docIds: [] } : c.reflections.find(x => x.id === id);
  const checks = c.documents.map(d => `<label><input type="checkbox" name="docs" value="${esc(d.id)}" ${(r.docIds || []).includes(d.id) ? "checked" : ""}> ${esc(d.title)}</label>`).join("");
  openForm(isNew ? "New reflection" : "Edit reflection", field("title", "Title", r.title, { req: 1 }) + `<div class="row2">${select("kind", "Type", r.kind, Object.entries(KIND))}${field("date", "Date", r.date, { type: "date", help: "Optional" })}</div>`
    + field("body", "Reflection", (r.body || []).join("\n\n"), { area: 1, rows: 12, help: "Leave a blank line between paragraphs. The first paragraph shows on the timeline." })
    + (checks ? `<div class="f">Attached documents<div class="checks">${checks}</div></div>` : ""),
    isNew ? "Add reflection" : "Save reflection", f => {
      Object.assign(r, { title: f.title.trim(), kind: f.kind, date: f.date, body: paras(f.body), docIds: f._all.getAll("docs") });
      if (isNew) { r.id = uid(r.title); c.reflections.push(r); }
      render(); save(isNew ? "New reflection" : "Edited " + r.title);
    }, isNew ? null : async () => {
      c.reflections = c.reflections.filter(x => x !== r);
      if (await save("Deleted " + r.title) && R.route(S, location.pathname, L).view === "404") location.href = L.course(S, c.id); else render();
    });
}
function detectType(url, mime) {
  if (mime) { if (mime.startsWith("image/")) return "image"; if (mime.startsWith("audio/")) return "audio"; if (mime.startsWith("video/")) return "video"; if (mime === "application/pdf") return "pdf"; return "file"; }
  const u = String(url).toLowerCase();
  if (u.includes("docs.google.com/document")) return "doc";
  if (u.includes("docs.google.com/presentation")) return "slides";
  if (u.includes("docs.google.com/spreadsheets")) return "sheet";
  if (u.includes("drive.google.com/drive/folders")) return "folder";
  if (/\.pdf($|\?)/.test(u)) return "pdf";
  if (/\.(png|jpe?g|webp|gif)($|\?)/.test(u)) return "image";
  if (/\.(mp3|m4a|wav)($|\?)/.test(u)) return "audio";
  if (/youtube\.com|youtu\.be|vimeo\.com|\.mp4($|\?)/.test(u)) return "video";
  if (u.includes("drive.google.com/file")) return "file";
  return "link";
}
function editDoc(id, section) {
  const c = course(), isNew = !id, d = isNew ? { id: "", section: section || "documents", type: "link", title: "", label: "", blurb: "", url: "" } : c.documents.find(x => x.id === id);
  const linkedTo = c.reflections.find(r => (r.docIds || []).includes(d.id)), stored = !isNew && storagePath(d.url);
  openForm(isNew ? (d.section === "media" ? "Add media" : "Add a document or link") : "Edit item",
    `<div class="tabs" role="tablist"><button type="button" role="tab" aria-selected="true" data-tab="link">Paste a link</button><button type="button" role="tab" aria-selected="false" data-tab="file">Upload a file</button></div>
<div data-pane="link">${field("url", "Link", d.url, { type: "url", ph: "https://docs.google.com/…" })}<div id="det" class="hint" hidden></div></div>
<div data-pane="file" hidden><label class="f">File<input name="file" type="file" accept="image/jpeg,image/png,image/webp,image/gif,application/pdf,audio/mpeg,audio/mp4,audio/wav,video/mp4,.docx,.pptx"><small>Up to 25 MB: photos, PDFs, audio, video, Word or PowerPoint.</small></label></div>
${field("title", "Title", d.title, { req: 1 })}${field("label", "What it is", d.label || "", { help: "Optional, e.g. Essay, Report or Photo album. Shown instead of the file type." })}${field("blurb", "Short description", d.blurb, { help: "Optional" })}
<div class="row2">${select("section", "Shows under", d.section, [["documents", "Documents"], ["media", "Media"]])}${select("type", "Type", d.type, Object.entries(TYPE).map(([k, v]) => [k, v[3]]))}</div>
${select("refl", "Attach to reflection", linkedTo ? linkedTo.id : "", [["", "None"], ...R.sorted(c).map(r => [r.id, r.title])])}
${isNew ? "" : `<div class="f">Position in the list<span class="mv"><button type="button" data-act="up" data-id="${esc(d.id)}" aria-label="Move up">${R.icon("up")}</button><button type="button" data-act="down" data-id="${esc(d.id)}" aria-label="Move down">${R.icon("down")}</button></span><small>Moves right away and saves.</small></div>`}
${stored ? `<label class="checks" style="flex-direction:row"><input type="checkbox" name="purge" checked> Also delete the uploaded file when I delete this item</label>` : ""}`,
    isNew ? "Add" : "Save", async f => {
      const old = d.url; let url = f.url.trim(), type = f.type;
      const file = f._all.get("file");
      if (file && file.size) { url = await upload(file); if (!url) return false; type = detectType("", file.type); }
      if (!safeUrl(url)) { toast("Add a link that starts with https://, or upload a file."); return false; }
      Object.assign(d, { url: safeUrl(url), type, title: f.title.trim(), label: f.label.trim().slice(0, 40), blurb: f.blurb.trim(), section: f.section });
      if (isNew) { d.id = uid(d.title); c.documents.push(d); }
      c.reflections.forEach(r => { r.docIds = (r.docIds || []).filter(x => x !== d.id); if (r.id === f.refl) r.docIds.push(d.id); });
      render(); if (await save(isNew ? "Added " + d.title : "Edited " + d.title) && old && old !== d.url) removeIfUnused(old);
    }, isNew ? null : async all => {
      c.documents = c.documents.filter(x => x !== d); c.reflections.forEach(r => (r.docIds = (r.docIds || []).filter(x => x !== d.id)));
      render(); if (await save("Deleted " + d.title) && stored && all.get("purge")) removeIfUnused(d.url);
    });
  const f = dlgf(), urlIn = f.querySelector("[name=url]"), det = $("#det"), typeSel = f.querySelector("[name=type]");
  const sniff = () => {
    const u = urlIn.value.trim(); if (!u) { det.hidden = true; return; }
    if (!/^https:\/\//i.test(u)) { det.hidden = false; det.className = "hint warn"; det.textContent = "Links need to start with https://"; return; }
    const t = detectType(u); typeSel.value = t; det.hidden = false; det.className = "hint";
    det.textContent = (TYPE[t] || TYPE.link)[3] + " detected." + (/google\.com/.test(u) ? " Check it's shared as “Anyone with the link can view” so visitors can open it." : "");
  };
  urlIn.addEventListener("input", sniff); sniff();
  f.querySelectorAll("[data-tab]").forEach(b => b.addEventListener("click", () => {
    f.querySelectorAll("[data-tab]").forEach(x => x.setAttribute("aria-selected", String(x === b)));
    f.querySelectorAll("[data-pane]").forEach(p => (p.hidden = p.dataset.pane !== b.dataset.tab));
  }));
}
async function openHistory() {
  openForm("History", `<p style="margin:0;font-size:15px;color:var(--mute)">Each save keeps the version before it. Restoring brings that version back as a draft, so you can always undo.</p><div id="hist"><p class="empty">Loading…</p></div>`, null, null, null);
  const { data, error } = await sb.from("site_revisions").select("id, note, saved_at").order("saved_at", { ascending: false }).limit(30);
  $("#hist").innerHTML = error ? `<p class="empty">Couldn't load history.</p>` : (data.map(r => `<div class="rev"><span>${esc(r.note || "Edit")}<br><small style="color:var(--mute2)">Version before this change · ${esc(new Date(r.saved_at).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }))}</small></span><button type="button" class="btn line" data-restore="${Number(r.id)}">Restore</button></div>`).join("") || `<p class="empty">No earlier versions yet.</p>`);
}
function openAccount() {
  openForm("Account", `<p style="margin:0">Signed in as <strong>${esc(user.email)}</strong>.</p>
<p style="margin:0;font-size:15px;color:var(--mute)">Sessions end automatically after ${MAX_SESSION_DAYS} days. Use “Sign out everywhere” if you signed in on a computer that isn't yours.</p>
<div style="display:flex;gap:10px;flex-wrap:wrap"><button type="button" class="btn line" data-signout="local">Sign out on this device</button><button type="button" class="btn" data-signout="global">Sign out everywhere</button></div>`, null, null, null);
}
function move(id, dir) {
  const c = course(), d = c.documents.find(x => x.id === id), same = c.documents.filter(x => x.section === d.section), i = same.indexOf(d), j = i + dir;
  if (j < 0 || j >= same.length) return;
  const a = c.documents.indexOf(same[i]), b = c.documents.indexOf(same[j]);
  [c.documents[a], c.documents[b]] = [c.documents[b], c.documents[a]];
  render(); save("Reordered");
}

document.addEventListener("click", e => {
  const a = e.target.closest("[data-act]"); if (!a || !S) return;
  const { act, id } = a.dataset;
  if (act === "showall") return;
  if (act === "preview") { preview = !preview; render(); return; }
  if (act === "publish") return publish();
  if (act === "history") return openHistory();
  if (act === "account") return openAccount();
  if (preview) return;
  e.preventDefault();
  ({ profile: editProfile, course: () => editCourse(id), newcourse: () => editCourse(null), refl: () => editRefl(id), newrefl: () => editRefl(null), doc: () => editDoc(id), newdoc: () => editDoc(null, id), up: () => move(id, -1), down: () => move(id, 1) }[act] || (() => {}))();
});
addEventListener("beforeunload", e => { if (busy) { e.preventDefault(); e.returnValue = ""; } });
queueMicrotask(() => { if ($("#dlgf")) wireDialog(); });

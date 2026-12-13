// Public script: the page is already complete HTML. This adds the reflection filters and
// "Show all", and loads the editor (admin.js) only for the owner: on /admin/, or when this
// browser holds a Supabase session. Visitors never download the editor or the Supabase library.
import * as R from "./render.js";

let CFG = {};
try { CFG = JSON.parse(document.getElementById("site-config")?.textContent || "{}"); } catch (e) {}
const L = R.links(CFG.base || "/");

let filter = "all", showAll = false;
export function applyFilter() {
  const items = [...document.querySelectorAll(".tl li[data-kind]")];
  if (!items.length) return;
  let shown = 0;
  items.forEach(li => {
    const ok = filter === "all" || (filter === "docs" ? li.dataset.docs === "1" : li.dataset.kind === filter);
    const vis = ok && (showAll || filter !== "all" || shown < 8);
    if (ok) shown++;
    li.classList.toggle("hide", !vis);
  });
  document.querySelectorAll(".chip[data-f]").forEach(c => c.setAttribute("aria-pressed", String(c.dataset.f === filter)));
  const more = document.querySelector("[data-act=showall]");
  if (more) more.hidden = showAll || filter !== "all" || items.length <= 8;
}
document.addEventListener("click", e => {
  const f = e.target.closest("[data-f]");
  if (f) { filter = f.dataset.f; showAll = false; applyFilter(); return; }
  if (e.target.closest("[data-act=showall]")) { showAll = true; applyFilter(); }
});
applyFilter();

function ownerHere() {
  if (R.route({ courses: [] }, location.pathname, L).view === "admin") return true;
  try { return Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k)); } catch (e) { return false; }
}
if (CFG.supabaseUrl && CFG.publishableKey && ownerHere()) {
  import("./admin.js").then(m => m.start({ CFG, L, applyFilter })).catch(err => console.error("Editor failed to load", err));
}

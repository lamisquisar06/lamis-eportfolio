// Public script. Pages are complete HTML without it. It adds the reflection filters
// (with a spoken result count) and loads the owner editor only on /admin/ or when this
// browser holds a Supabase session. Visitors never download the editor or supabase-js.
import { links, route } from "./routes.js";

let CFG = {};
try { CFG = JSON.parse(document.getElementById("site-config")?.textContent || "{}"); } catch (e) {}
const L = links(CFG.base || "/");
const LABEL = { all: "", class: " in class", beyond: " beyond class", docs: " with attached work" };
let filter = "all";

export function applyFilter() {
  // filters work only with JavaScript, so they appear only with it (also after the editor re-renders)
  for (const el of document.querySelectorAll(".filters[hidden]")) el.hidden = false;
  const items = [...document.querySelectorAll(".entry[data-kind]")];
  if (!items.length) return;
  let shown = 0, entering = 0;
  for (const li of items) {
    const ok = filter === "all" || (filter === "docs" ? li.dataset.docs === "1" : li.dataset.kind === filter);
    // rows coming back settle in one after another (capped, so the last waits at most ~0.2 s)
    if (ok && li.hidden) { li.classList.remove("fx"); li.style.setProperty("--i", Math.min(entering++, 6)); void li.offsetWidth; li.classList.add("fx"); }
    li.hidden = !ok; if (ok) shown++;
  }
  // the closing "overall reflection" link belongs to the full list only
  const end = document.querySelector(".closing"); if (end) end.hidden = filter !== "all";
  // hide month headings with nothing left under them
  for (const g of document.querySelectorAll("[data-group]")) g.hidden = !g.querySelector(".entry:not([hidden])");
  for (const c of document.querySelectorAll(".chip[data-f]")) c.setAttribute("aria-pressed", String(c.dataset.f === filter));
  const count = document.getElementById("count");
  if (count) count.textContent = filter === "all" ? `Showing all ${items.length} reflections` : `Showing ${shown} of ${items.length} reflections${LABEL[filter]}`;
}
applyFilter();
document.addEventListener("click", e => {
  const f = e.target.closest(".chip[data-f]");
  if (f) { filter = f.dataset.f; applyFilter(); }
});

// Semester dropdown: works without JS (<details>); with JS it also closes on Escape and outside clicks
document.addEventListener("click", e => { for (const d of document.querySelectorAll("details.picker[open]")) if (!d.contains(e.target)) d.open = false; });
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  const d = document.querySelector("details.picker[open]");
  if (d) { d.open = false; d.querySelector("summary").focus(); }
});

function ownerHere() {
  if (route({ courses: [] }, location.pathname, L).view === "admin") return true;
  try { return Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k)); } catch (e) { return false; }
}
if (CFG.supabaseUrl && CFG.publishableKey && ownerHere()) {
  import("./admin.js").then(m => m.start({ CFG, L, applyFilter })).catch(err => console.error("Editor failed to load", err));
}

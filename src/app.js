// Public script. Pages are complete HTML without it. It turns the two reflection lists into
// tabs and loads the owner editor only on /admin/ or when this
// browser holds a Supabase session. Visitors never download the editor or supabase-js.
import { links, route } from "./routes.js";
import "./viewer.js";
import { share } from "./share.js";
import "./textsize.js";

let CFG = {};
try { CFG = JSON.parse(document.getElementById("site-config")?.textContent || "{}"); } catch (e) {}
const L = links(CFG.base || "/");
// Reflections come in two lists, Lectures and Beyond class, each numbered on its own.
// Without JavaScript both lists show, one under the other, each with its heading. With it they
// become two tabs (the ARIA tabs pattern: arrow keys move between tabs, Tab moves into the list).
// The chosen tab is kept in the address (#beyond-class), so Back and shared links return to it.
let tab = null;
const panels = () => [...document.querySelectorAll(".contents .panel[data-tab]")];

// The maroon highlight slides to the chosen tab. Without this (or before it runs) the chosen
// button paints its own background, so the control never looks unselected.
function slide(seg) {
  const on = seg.querySelector("[aria-selected=true]"), th = seg.querySelector(".thumb");
  if (!on || !th || !on.offsetWidth) return;
  th.style.width = on.offsetWidth + "px";
  th.style.transform = `translateX(${on.offsetLeft}px)`;
  if (!seg.classList.contains("live")) {
    seg.classList.add("live");
    requestAnimationFrame(() => requestAnimationFrame(() => seg.classList.add("ready")));
  }
}
const sized = "ResizeObserver" in window ? new ResizeObserver(es => es.forEach(e => slide(e.target))) : null;

function show(g, { focus = false, remember = false } = {}) {
  const tabs = [...document.querySelectorAll('.rtabs [role="tab"]')];
  if (!tabs.length) return;
  tab = g;
  for (const t of tabs) {
    const on = t.getAttribute("aria-controls") === document.querySelector(`.panel[data-tab="${g}"]`)?.id;
    t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
    if (on && focus) t.focus();
  }
  for (const p of panels()) {
    const on = p.dataset.tab === g;
    // rows of the list coming in settle in one after another (capped, so the last waits at most ~0.2 s)
    if (on && p.hidden) p.querySelectorAll(".entry").forEach((li, i) => { li.classList.remove("fx"); li.style.setProperty("--i", Math.min(i, 6)); void li.offsetWidth; li.classList.add("fx"); });
    p.hidden = !on;
  }
  for (const s of document.querySelectorAll(".rtabs .seg")) { slide(s); if (sized && !s._seen) { sized.observe(s); s._seen = true; } }
  if (remember) history.replaceState(history.state, "", location.pathname + location.search + (g === "lectures" ? "" : "#" + document.querySelector(`.panel[data-tab="${g}"]`).id));
}

// Also run by the editor after it re-renders the page
export function applyFilter() {
  const wrap = document.querySelector(".rtabs[hidden]"), ps = panels();
  if (!wrap || ps.length < 2) return;
  wrap.hidden = false;
  document.querySelector(".contents")?.classList.add("tabbed");
  for (const p of ps) { p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", "tab-" + p.dataset.tab); p.tabIndex = -1; }
  const fromHash = ps.find(p => location.hash && "#" + p.id === location.hash)?.dataset.tab;
  show(fromHash || tab || "lectures");
  // arriving at #beyond-class: the page jumped before the lists became tabs, so line up the tabs again
  if (fromHash) requestAnimationFrame(() => document.getElementById("h-refl")?.scrollIntoView());
}
applyFilter();
document.addEventListener("click", e => {
  const t = e.target.closest('.rtabs [role="tab"]');
  if (!t) return;
  show(document.getElementById(t.getAttribute("aria-controls")).dataset.tab, { remember: true });
});
document.addEventListener("keydown", e => {
  const t = e.target.closest?.('.rtabs [role="tab"]');
  if (!t) return;
  const tabs = [...t.parentElement.querySelectorAll('[role="tab"]')], i = tabs.indexOf(t);
  const j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
  if (j == null) return;
  e.preventDefault();
  const to = tabs[(j + tabs.length) % tabs.length];
  show(document.getElementById(to.getAttribute("aria-controls")).dataset.tab, { focus: true, remember: true });
});
// A link to #lectures or #beyond-class on the same page (e.g. Back) picks that tab
addEventListener("hashchange", () => { const p = panels().find(x => "#" + x.id === location.hash); if (p) show(p.dataset.tab); });

// Semester dropdown: works without JS (<details>); with JS it also closes on Escape and outside clicks
document.addEventListener("click", e => { for (const d of document.querySelectorAll("details.picker[open]")) if (!d.contains(e.target)) d.open = false; });
document.addEventListener("keydown", e => {
  if (e.key !== "Escape") return;
  const d = document.querySelector("details.picker[open]");
  if (d) { d.open = false; d.querySelector("summary").focus(); }
});

// The header stays within reach. Home: the compact bar (#pin) slides in once the sunset banner has
// scrolled under it. Phones: the bar tucks away while you scroll down and returns as soon as you
// scroll up, the "partially persistent" header that keeps reading space free (not with reduced motion).
const head = document.getElementById("banner"), pin = document.getElementById("pin");
if (head && pin) {
  const phone = matchMedia("(max-width:600px)"), calm = matchMedia("(prefers-reduced-motion:reduce)");
  let heroGone = false, tuck = false, lastY = Math.max(0, scrollY), queued = false;
  const paint = () => {
    const compact = head.classList.contains("compact"), away = tuck && phone.matches && !calm.matches;
    pin.classList.toggle("on", !compact && heroGone && !away);
    head.classList.toggle("tuck", compact && away);
  };
  // "gone" once the banner's bottom passes under the bar (71px), so the bar takes over where the hero ends
  if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { heroGone = !e.isIntersecting; paint(); }, { rootMargin: "-72px 0px 0px 0px" }).observe(head);
  addEventListener("scroll", () => {
    if (queued) return; queued = true;
    requestAnimationFrame(() => {
      queued = false;
      const y = Math.max(0, scrollY), d = y - lastY;   // max(): iOS bounce at the top goes negative
      if (y < 120) tuck = false;
      else if (Math.abs(d) < 10) return;                // ignore jitter; small moves add up until they count
      else tuck = d > 0;
      lastY = y; paint();
    });
  }, { passive: true });
  // a keyboard user tabbing into the bar always gets it back
  document.addEventListener("focusin", e => { if (tuck && (head.contains(e.target) || pin.contains(e.target))) { tuck = false; paint(); } });
  phone.addEventListener("change", paint); calm.addEventListener("change", paint);
}

function ownerHere() {
  if (route({ courses: [] }, location.pathname, L).view === "admin") return true;
  try { return Object.keys(localStorage).some(k => /^sb-.+-auth-token$/.test(k)); } catch (e) { return false; }
}
if (CFG.supabaseUrl && CFG.publishableKey && ownerHere()) {
  import("./admin.js").then(m => m.start({ CFG, L, applyFilter })).catch(err => console.error("Editor failed to load", err));
}

// Share on the full reflection pages (the drawer has its own). Hidden without JavaScript.
for (const p of document.querySelectorAll(".pshare[hidden]")) p.hidden = false;
document.addEventListener("click", e => {
  const b = e.target.closest("[data-share]");
  if (!b || b.closest("#viewer")) return;
  share({ title: document.title, url: location.origin + location.pathname }, b, document.getElementById("live"));
});

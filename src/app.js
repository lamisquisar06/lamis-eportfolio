// Public script. Pages are complete HTML without it. It adds the reflection filters
// (with a spoken result count) and loads the owner editor only on /admin/ or when this
// browser holds a Supabase session. Visitors never download the editor or supabase-js.
import { links, route } from "./routes.js";
import "./viewer.js";
import { share } from "./share.js";
import "./textsize.js";

let CFG = {};
try { CFG = JSON.parse(document.getElementById("site-config")?.textContent || "{}"); } catch (e) {}
const L = links(CFG.base || "/");
const LABEL = { all: "", class: " in class", beyond: " beyond class" };
// Two filters that combine: the kind (one of All / In class / Beyond class) and "has attached work".
let kind = "all", docs = false;
const setN = (el, k) => { const n = el.querySelector(".n"); if (n && n.textContent !== String(k)) n.textContent = k; };

// The maroon highlight slides to the chosen kind. Without this (or before it runs) the chosen
// button paints its own background, so the control never looks unselected.
function slide(seg) {
  const on = seg.querySelector("[aria-pressed=true]"), th = seg.querySelector(".thumb");
  if (!on || !th || !on.offsetWidth) return;
  th.style.width = on.offsetWidth + "px";
  th.style.transform = `translateX(${on.offsetLeft}px)`;
  if (!seg.classList.contains("live")) {
    seg.classList.add("live");
    requestAnimationFrame(() => requestAnimationFrame(() => seg.classList.add("ready")));
  }
}
const sized = "ResizeObserver" in window ? new ResizeObserver(es => es.forEach(e => slide(e.target))) : null;

export function applyFilter() {
  // filters work only with JavaScript, so they appear only with it (also after the editor re-renders)
  for (const el of document.querySelectorAll(".filters[hidden]")) el.hidden = false;
  const items = [...document.querySelectorAll(".entry[data-kind]")];
  if (!items.length) return;
  let shown = 0, entering = 0;
  for (const li of items) {
    const ok = (kind === "all" || li.dataset.kind === kind) && (!docs || li.dataset.docs === "1");
    // rows coming back settle in one after another (capped, so the last waits at most ~0.2 s)
    if (ok && li.hidden) { li.classList.remove("fx"); li.style.setProperty("--i", Math.min(entering++, 6)); void li.offsetWidth; li.classList.add("fx"); }
    li.hidden = !ok; if (ok) shown++;
  }
  // the closing "overall reflection" link belongs to the full list only
  const all = kind === "all" && !docs;
  const end = document.querySelector(".closing"); if (end) end.hidden = !all;
  // hide month headings with nothing left under them
  for (const g of document.querySelectorAll("[data-group]")) g.hidden = !g.querySelector(".entry:not([hidden])");
  // Counts follow the other filter (the usual faceted-search rule): the Attached work count is for the
  // chosen kind, and while Attached work is on, each kind counts only reflections with attached work.
  // A choice that would leave an empty list is shown at 0 and greyed out (still focusable, does nothing).
  const tally = (k, d) => items.filter(li => (k === "all" || li.dataset.kind === k) && (!d || li.dataset.docs === "1")).length;
  const docsHere = tally(kind, true);
  for (const c of document.querySelectorAll(".seg [data-f]")) {
    const on = c.dataset.f === kind, k = tally(c.dataset.f, docs);
    c.setAttribute("aria-pressed", String(on));
    setN(c, k); c.setAttribute("aria-disabled", String(!on && k === 0));
  }
  for (const t of document.querySelectorAll(".tog[data-docs]")) {
    t.setAttribute("aria-pressed", String(docs));
    setN(t, docsHere); t.setAttribute("aria-disabled", String(!docs && docsHere === 0));
  }
  for (const s of document.querySelectorAll(".seg")) { slide(s); if (sized && !s._seen) { sized.observe(s); s._seen = true; } }
  // The line under the filters shows only while a filter is on; with everything showing it repeats
  // the heading's total, so it stays for screen readers only (it still announces the reset).
  const count = document.getElementById("count");
  if (count) {
    count.textContent = all ? `Showing all ${items.length} reflections` : `Showing ${shown} of ${items.length}${LABEL[kind]}${docs ? (kind === "all" ? " with attached work" : ", with attached work") : ""}`;
    // the new Attached work count is read out with the result (a polite status), not just shown
    if (!docs && kind !== "all") { const x = document.createElement("span"); x.className = "sr"; x.textContent = `. ${docsHere} with attached work`; count.append(x); }
    count.classList.toggle("sr", all);
    count.parentElement.classList.toggle("quiet", all);
    const reset = count.parentElement.querySelector("[data-reset]"); if (reset) reset.hidden = all;
  }
}
applyFilter();
document.addEventListener("click", e => {
  const f = e.target.closest(".seg [data-f]"), t = e.target.closest(".tog[data-docs]"), r = e.target.closest("[data-reset]");
  if ((f || t)?.getAttribute("aria-disabled") === "true") return; // would show an empty list
  if (f) kind = f.dataset.f;
  else if (t) docs = !docs;
  else if (r) { kind = "all"; docs = false; }
  else return;
  applyFilter();
  // the reset button hides itself, so hand focus to "All" rather than dropping it on the page
  if (r) document.querySelector('.seg [data-f="all"]')?.focus();
});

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

// Public script. Pages are complete HTML without it. It loads the owner editor only on /admin/ or when this
// browser holds a Supabase session. Visitors never download the editor or supabase-js.
import { links, route } from "./routes.js";
import "./viewer.js";
import { share } from "./share.js";
import "./textsize.js";

let CFG = {};
try { CFG = JSON.parse(document.getElementById("site-config")?.textContent || "{}"); } catch (e) {}
const L = links(CFG.base || "/");
// Reflections come in two headed lists, Lectures then Beyond class, each numbered on its own.
// They need no script. The editor still calls this after it re-renders the page.
export function applyFilter() {}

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

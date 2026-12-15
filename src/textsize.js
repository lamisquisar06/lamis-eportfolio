// Text size for reading: Standard, Large or Larger, remembered on this device ("read-size").
// It scales only the reading text (.prose, through --ts in styles.css), on top of the visitor's
// own browser text size, which the prose follows because it is set in rem.
// The "Aa" button opens a small group of three toggle buttons; Escape, Tab out or a click
// elsewhere closes it, and focus goes back to the button. Inside the drawer, Escape is the
// dialog's own "cancel", so viewer.js asks closeOpen() first and only then steps back.
const KEY = "read-size", NAMES = { 1: "Standard", 2: "Large", 3: "Larger" };
const root = document.documentElement;
const current = () => root.dataset.ts || "1";

function sync() {
  for (const b of document.querySelectorAll(".tsz-p [data-ts]")) b.setAttribute("aria-pressed", String(b.dataset.ts === current()));
}
// Keep the reader at the same point in the text when it grows or shrinks
function keepPlace(scroller, change) {
  const max = () => scroller.scrollHeight - scroller.clientHeight;
  const at = max() > 0 ? scroller.scrollTop / max() : 0;
  change();
  if (at > 0) scroller.scrollTop = at * max();
}
function set(n, from) {
  if (n === current()) return;
  const inDrawer = from.closest("dialog");
  const scroller = inDrawer?.querySelector(".dw-read") || document.scrollingElement;
  keepPlace(scroller, () => { if (n === "1") delete root.dataset.ts; else root.dataset.ts = n; });
  try { if (n === "1") localStorage.removeItem(KEY); else localStorage.setItem(KEY, n); } catch (e) {}
  sync();
  const live = document.getElementById(inDrawer ? "vw-live" : "live");
  if (live) { live.textContent = ""; setTimeout(() => { live.textContent = `Text size: ${NAMES[n]}`; }, 50); }
}

const openPanel = () => document.querySelector(".tsz-p:not([hidden])");
function show(btn, on, refocus) {
  const p = document.getElementById(btn.getAttribute("aria-controls"));
  if (!p) return;
  p.hidden = !on; btn.setAttribute("aria-expanded", String(on));
  if (on) p.querySelector('[aria-pressed="true"]')?.focus();
  else if (refocus) btn.focus();
}
// Closes an open text-size group; true if there was one
export function closeOpen(refocus = true) {
  const p = openPanel(); if (!p) return false;
  show(document.querySelector(`[aria-controls="${p.id}"]`), false, refocus);
  return true;
}

sync();
document.addEventListener("click", e => {
  const btn = e.target.closest(".tsz-b"), opt = e.target.closest(".tsz-p [data-ts]");
  if (btn) { const on = btn.getAttribute("aria-expanded") !== "true"; closeOpen(false); if (on) show(btn, true); return; }
  if (opt) return set(opt.dataset.ts, opt);
  if (!e.target.closest(".tsz")) closeOpen(false);
});
// Escape outside the drawer (the drawer's own Escape goes through viewer.js)
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && openPanel() && !openPanel().closest("dialog")) { e.preventDefault(); closeOpen(); }
});
// Tab out of the group closes it. Only keyboard moves count: in Safari a tap or click on a
// choice does not focus it, and inside the drawer focus can jump to the dialog itself, which
// used to close the group before the tap landed, so the size never changed. Taps and clicks
// outside are already handled by the click listener above.
let keyed = false;
document.addEventListener("keydown", () => { keyed = true; }, true);
document.addEventListener("pointerdown", () => { keyed = false; }, true);
document.addEventListener("focusout", e => {
  const box = e.target.closest?.(".tsz");
  if (keyed && box && e.relatedTarget && !box.contains(e.relatedTarget)) closeOpen(false);
});
// Another tab changed the size: follow it
addEventListener("storage", e => {
  if (e.key !== KEY) return;
  if (e.newValue === "2" || e.newValue === "3") root.dataset.ts = e.newValue; else delete root.dataset.ts;
  sync();
});

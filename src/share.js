// One Share action, used by the drawer and by the full reflection pages.
// Where the device has a share sheet (phones, tablets, Safari, Edge, Chrome on Windows), Share opens
// it, so visitors get the apps they already use: WhatsApp, Mail, Messages, AirDrop, Copy and so on.
// Elsewhere (Chrome on Mac or Linux, Firefox on desktop) it copies the link and the button says so.
// The button keeps its name; a polite live region tells screen-reader users what happened.

const SHARE_ICON = '<path d="M12 3v12"/><path d="m8 7 4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>';
const DONE_ICON = '<path d="m5 12 5 5 9-10"/>';

const canSheet = data => {
  if (typeof navigator.share !== "function") return false;
  try { return !navigator.canShare || navigator.canShare(data); } catch (e) { return false; }
};

async function copy(text, host) {
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
  // Older browsers: copy from a hidden field. It sits inside `host`, because a modal drawer
  // makes everything outside it unreachable.
  const t = document.createElement("textarea");
  t.value = text; t.setAttribute("readonly", ""); t.style.cssText = "position:fixed;opacity:0;pointer-events:none";
  host.append(t); t.select();
  let ok = false;
  try { ok = document.execCommand("copy"); } catch (e) {}
  t.remove();
  return ok;
}

// Show "Link copied" on the button for a moment, then put it back.
function confirm(btn, live, text) {
  const lbl = btn.querySelector(".lbl"), svg = btn.querySelector("svg");
  if (!btn.dataset.label) btn.dataset.label = lbl.textContent;
  lbl.textContent = text; btn.classList.add("done");
  if (svg) svg.innerHTML = DONE_ICON;
  if (live) { live.textContent = ""; setTimeout(() => (live.textContent = text), 50); }
  clearTimeout(btn._t);
  btn._t = setTimeout(() => {
    lbl.textContent = btn.dataset.label; btn.classList.remove("done");
    if (svg) svg.innerHTML = SHARE_ICON;
  }, 2400);
}

export async function share({ title, url }, btn, live) {
  const data = { title, url };
  if (canSheet(data)) {
    try { await navigator.share(data); return; }
    catch (e) { if (e.name === "AbortError") return; } // closed the sheet: nothing to do
  }
  const ok = await copy(url, btn.closest("dialog") || document.body);
  confirm(btn, live, ok ? "Link copied" : "Couldn’t copy the link");
}

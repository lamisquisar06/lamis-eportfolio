// Applies the remembered reading size before the page paints, so long text never jumps (see textsize.js).
try { var t = localStorage.getItem("read-size"); if (t === "2" || t === "3") document.documentElement.dataset.ts = t; } catch (e) {}

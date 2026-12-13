// URL scheme + routing. Shared by the build, the public script and the editor.
// Kept separate from render.js so visitors only download this small file.

export function links(base = "/") {
  const b = base.endsWith("/") ? base : base + "/";
  const enc = encodeURIComponent;
  return {
    base: b,
    semesters: `${b}semesters/`,
    // The newest semester (first in the list) lives at the site root
    course: (S, id) => (S.courses[0]?.id === id ? b : `${b}semesters/${enc(id)}/`),
    overall: id => `${b}semesters/${enc(id)}/overall/`,
    documents: id => `${b}semesters/${enc(id)}/documents/`,
    refl: id => `${b}reflections/${enc(id)}/`,
    admin: `${b}admin/`,
  };
}

// Which view a path is, relative to base
export function route(S, path, L) {
  let p = decodeURIComponent(path);
  if (p.startsWith(L.base)) p = p.slice(L.base.length);
  p = p.replace(/index\.html$/, "").replace(/^\/+|\/+$/g, "");
  const seg = p ? p.split("/") : [];
  const courses = S.courses || [];
  if (!seg.length) return courses[0] ? { view: "home", course: courses[0] } : { view: "404" };
  if (seg[0] === "admin") return { view: "admin" };
  if (seg[0] === "semesters" && !seg[1]) return { view: "semesters" };
  if (seg[0] === "reflections" && seg[1]) {
    for (const c of courses) { const r = c.reflections.find(x => x.id === seg[1]); if (r) return { view: "detail", course: c, refl: r }; }
  }
  if (seg[0] === "semesters" && seg[1]) {
    const c = courses.find(k => k.id === seg[1]);
    if (c) return seg[2] === "overall" ? { view: "overall", course: c } : seg[2] === "documents" ? { view: "documents", course: c } : { view: "home", course: c };
  }
  return { view: "404" };
}

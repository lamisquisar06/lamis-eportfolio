// URL scheme + routing. Shared by the build, the public script and the editor.
// Kept separate from render.js so visitors only download this small file.
//   /                         portfolio home: banner, about, contact, the list of semesters
//   /semesters/<id>/          one semester: reflections, documents, multimedia
//   /semesters/<id>/overall/  the overall course reflection
//   /semesters/<id>/media/<item>/  the pictures of a Drive folder, as a grid
//   /reflections/<id>/        one reflection
// Old addresses (/semesters/ and /semesters/<id>/documents/) are small pages that forward here.

export function links(base = "/") {
  const b = base.endsWith("/") ? base : base + "/";
  const enc = encodeURIComponent;
  const sem = id => `${b}semesters/${enc(id)}/`;
  return {
    base: b,
    semesters: `${b}#h-sems`,
    course: (S, id) => sem(id),
    overall: id => `${sem(id)}overall/`,
    documents: id => `${sem(id)}#h-documents`,
    media: id => `${sem(id)}#h-media`,
    gallery: (id, item) => `${sem(id)}media/${enc(item)}/`,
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
  if (!seg.length) return { view: "home" };
  if (seg[0] === "admin") return { view: "admin" };
  if (seg[0] === "semesters" && !seg[1]) return { view: "home" };
  if (seg[0] === "reflections" && seg[1]) {
    for (const c of courses) { const r = c.reflections.find(x => x.id === seg[1]); if (r) return { view: "detail", course: c, refl: r }; }
  }
  if (seg[0] === "semesters" && seg[1]) {
    const c = courses.find(k => k.id === seg[1]);
    if (c && seg[2] === "media" && seg[3]) { const d = c.documents.find(x => x.id === seg[3]); if (d) return { view: "gallery", course: c, doc: d }; }
    else if (c) return seg[2] === "overall" ? { view: "overall", course: c } : { view: "course", course: c };
  }
  return { view: "404" };
}

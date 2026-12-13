# 04 · Making changes

> 🎯 **Why:** one page that tells you what to do after any change: content, admins or code, so the change actually reaches the live site.

**Last reviewed:** 13 Dec 2026

---

## The rule in one line

| What changed | How it goes live |
|---|---|
| Lamis's content (text, links, documents, semesters) | Editor at `/admin/` → **Publish** |
| Who can edit (admins) | Supabase only. No rebuild needed. |
| Code (layout, styles, pages, headers) | Push to GitHub → Netlify rebuilds |

The live site is static files. It changes only when Netlify **rebuilds**, and a rebuild reads the **published** copy in Supabase.

---

## 1. Change the site content

> 🎯 Content lives in Supabase, not in the code. The editor is the only safe way to change it.

1. Open `https://<site>/admin/` and sign in with the email link.
2. Edit anything. It saves automatically as a **draft** that only admins see. The top bar says "not published yet".
3. Click **Publish**. The draft is copied to the published copy and Netlify starts a rebuild.
4. Wait about a minute, then refresh the live site.

✔ The change shows on the live site, and the top bar says **Published**.

**Publish only works if:**
- the `publish` function has **Verify JWT with legacy secret = OFF** (go-live Part 6), and
- the `DEPLOY_HOOK_URL` secret is set in Supabase → Edge Functions → Secrets.

**Undo a change:** editor → **History** → **Restore** → **Publish**.

### Don't edit the tables directly

> 🎯 The Table Editor skips the draft → publish flow and the history.

| If you edit… | What happens |
|---|---|
| `site_draft` in the Table Editor | Nothing goes live until someone clicks **Publish**. An editor tab that's already open may reject its next save as out of date (reload it). |
| `site_published` in the Table Editor | The live site does **not** change until a rebuild (Netlify → **Deploys → Trigger deploy**). No history is kept, so it can't be restored. |

### `content.seed.json` is not the live content

> 🎯 Avoid "I changed the file but nothing happened".

The seed file only fills a **new** Supabase project the first time. Changing it does not change the live site. Use the editor instead.

---

## 2. Add or remove an admin

> 🎯 Who can edit is decided by Supabase, so no rebuild is needed.

### Add
1. **Allow the email:** Supabase → **SQL Editor**:
   ```sql
   insert into public.site_admins (email) values ('new.person@example.com');
   ```
2. **Create their login:** **Authentication → Users → Add user → Create new user**, same email, tick **Auto Confirm User**. Sign-ups are off, so this step is required.
3. **Email check:** Supabase's built-in email only reaches members of your Supabase organization. For anyone else (for example a `@qu.edu.qa` address), set up custom SMTP first (go-live Part 13).

✔ They open `/admin/`, request a sign-in link, and can edit straight away.

> Both steps are needed. An allowed email with no login can't sign in, and a login with no allowed email can sign in but can't save or publish.

### Remove
1. SQL Editor:
   ```sql
   delete from public.site_admins where email = 'old.person@example.com';
   ```
   They lose save and publish rights **immediately**, even in a tab that's already open, because every save checks the list again.
2. To end their sessions completely, also delete them in **Authentication → Users**.

---

## 3. Change the code

> 🎯 Every page is generated, so edit the source files and let the build make the pages.

**Never edit `dist/`** (for example `dist/index.html`). `node build.mjs` deletes `dist/` and creates it again on every build and every Publish, so any edit there is lost. `dist/` is in `.gitignore`.

### Where to edit

| You want to change | Edit this file |
|---|---|
| Page layout, sections, fixed wording | `src/render.js` (used by both the live pages and the editor preview) |
| Page frame: `<head>`, title, meta tags, font preload, which pages exist, sitemap | `build.mjs` |
| Colours, fonts, spacing | `src/styles.css` (colour settings at the top: one edit changes the theme) |
| Filters and other in-browser behaviour | `src/app.js` |
| The editor's forms and buttons | `src/admin.js` |
| URL routes (which path shows which page) | `src/routes.js` |
| Security headers (CSP and others) | `netlify.toml` (and `vercel.json` if you use Vercel) |
| Lamis's text, links, documents | **Not the code.** Use the editor (section 1). |

### Make it live

1. **Check locally:**
   ```bash
   node build.mjs        # builds from content.seed.json when no Supabase env is set
   npx serve dist        # open the printed address; check desktop and phone width
   ```
2. **Push to GitHub** (main branch). Netlify rebuilds automatically.
3. After about a minute, check the live site. Netlify → **Deploys** shows the build log if it failed. A failed build keeps the last good site live.

✔ The change shows on the live site.

### Adding a new kind of content

> 🎯 The database checks the content's shape, so a new field or section needs a database change too.

Example: a new field on reflections, or a new section type. Follow `CUSTOMIZING.md`:
1. update `site_content_valid()` in a **new** migration file (don't edit the applied one) and run it in the SQL Editor;
2. update `supabase/tests/security.sql` and run `npm run test:security`;
3. add the field to `src/render.js` (display) and `src/admin.js` (form);
4. push.

Small optional fields that are only displayed (like a file's **What it is** label) need no database change: the check allows extra fields, and the page code escapes them.

### Changing the security headers

> 🎯 A wrong CSP breaks the editor or the fonts without any visible error.

After changing `netlify.toml`, open the live site with the browser console open (including `/admin/`) and check there are no "Content Security Policy" errors. Run `npm run check -- https://<site>` too.

---

## Quick checklist

| I changed… | Do this | Rebuild? |
|---|---|---|
| Text, link, document, photo | Editor → **Publish** | Automatic |
| Something by mistake | Editor → **History → Restore → Publish** | Automatic |
| Admin list | SQL Editor + Authentication → Users | No |
| `src/*`, `build.mjs`, `netlify.toml` | Test locally → push | Automatic |
| `site_published` in the Table Editor | Netlify → **Trigger deploy** | Manual |
| Content shape (new field or section) | New migration + tests + code → push | Automatic |
| `content.seed.json` | Nothing happens on the live site | — |

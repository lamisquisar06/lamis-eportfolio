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

### Add or reorder semesters

> 🎯 Each semester gets its own page; the newest one is the home page.

- **Add:** semester dropdown (above the title) → **+ Add semester** → fill in the term (for example "Spring 2027"), code and title → **Add semester** → add reflections and files → **Publish**.
  It is placed by its term: a newer term goes to the top and becomes the home page; a past term goes below newer ones. A term without a year (for example "Capstone") goes to the top.
- **Reorder:** open that semester → **Edit semester** → **Order** ↑ / ↓. Position 1 is the home page. It saves right away; Publish to make it public.
- **Add work to a semester:** reflections and files go into the semester you are viewing, so choose it in the dropdown first.
- **Links:** reflection links never change. A semester's own page is `/` while it's the newest and `/semesters/<id>/` after that.

### Formatting text (Markdown)

> 🎯 Long text boxes (About me, Summary, Overall reflection, each Reflection) accept simple formatting.

Use the toolbar above the box, the keyboard, or type it:

| You want | Toolbar / keys | Or type |
|---|---|---|
| **Bold** | **B** · Ctrl/Cmd + B | `**bold**` |
| *Italic* | *I* · Ctrl/Cmd + I | `*italic*` |
| Heading | **H** | `## Heading` on its own line |
| Bulleted list | list button | `- item` (one per line) |
| Numbered list | numbered button | `1. item` |
| Quote | quote button | `> quoted text` |
| Link | link button · Ctrl/Cmd + K | `[text](https://address)` |
| New paragraph | — | leave a blank line |

Click **Preview** to see the result before saving. Click a toolbar button again to remove that formatting from a list, heading or quote. Links must start with `https://`; anything else shows as plain text. HTML typed into a box is shown as text, never run.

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
3. **Email check:** see "Email limits" just below. Without custom SMTP, a new admin who isn't in your Supabase organization never gets the sign-in email.

✔ They open `/admin/`, request a sign-in link, and can edit straight away.

> Both steps are needed. An allowed email with no login can't sign in, and a login with no allowed email can sign in but can't save or publish.

### Email limits

> 🎯 Every sign-in is an email. If the email doesn't arrive, nobody can edit.

| | Built-in Supabase email (default) | Custom SMTP (go-live Part 13) |
|---|---|---|
| **Who receives it** | Only members of your Supabase **organization** (Organization settings → **Team**). Anyone else gets "Email address not authorized" and nothing is sent. | Anyone |
| **How many** | **2 emails per hour** for the whole project, and Supabase can lower this without notice | 30 per hour to start. Change it in Authentication → **Rate Limits**. |
| **Meant for** | Testing only | Real use |

Applies to both setups:
- Each sign-in link, invite and resend is one email.
- The same person can get at most **one email every 60 seconds**.
- Over the limit, sign-in fails with "email rate limit exceeded" (it clears within the hour).

What this means here: with the built-in email, two sign-in attempts in an hour use up the limit, and a QU address that isn't in the Supabase organization never receives a link. **Set up custom SMTP before giving the site to anyone else.**

Source: [Supabase: Send emails with custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp) (checked 13 Dec 2026; check again yearly).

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

### The home page (`index.html`)

There is no `index.html` file to edit in the source. The build writes `dist/index.html` from these pieces:

| Part of the home page | Where it comes from |
|---|---|
| `<head>`: title, description, fonts, security config, scripts | `build.mjs` → `shell()` |
| Page frame: rounded maroon border around the page (wider screens) | `build.mjs` → `shell()` (`.frame`) and `src/styles.css` |
| Top banner: name, headline, CV/LinkedIn buttons, sunset skyline | `src/render.js` → `banner()` (skyline drawn by `skyline()`) |
| Semester dropdown (choose semester; "+ Add semester" for the owner) | `src/render.js` → `picker()` |
| Everything below the banner: semester title, course line, summary, overall-reflection link, numbered reflections with filters, Papers / Media / About / Contact panels | `src/render.js` → `home()` |
| Footer: copyright, "Last updated" | `build.mjs` → `shell()` (the `<footer class="foot">` line) |
| Look of all of it | `src/styles.css` |
| The **words** inside it (name, summary, reflections, links) | **Not the code.** Editor → Publish. |

The other pages work the same way: `detail()` builds each reflection page, `overall()` the overall reflection, `documentsPage()` the documents page, `semestersPage()` the semesters list and `notFound()` the 404 page. All of them are in `src/render.js`.

> Example: to rename the footer text, edit the `<footer>` line in `build.mjs`. To change the phone order (now: semester → Papers → Reflections → Media/About/Contact), edit the `.page` grid areas in `src/styles.css`. Then test locally and push.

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

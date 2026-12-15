# Static site + owner editing (Supabase) — Lamis Quisar's Honors E-Portfolio

Visitors get **plain, pre-built HTML pages**: fast, indexable, and online even when the database is paused.
The owner signs in with an **email link** (no password), edits in place, and presses **Publish** to rebuild the site.
No framework and no npm dependencies. The build runs on Node 24 (Netlify) or 22+ locally.

```
build.mjs                      static build: reads the PUBLISHED copy → dist/
src/render.js                  page templates (used by the build AND the editor, so they always match)
src/app.js                     public script: reflection tabs; loads the editor only for the owner
src/admin.js                   owner editor: sign-in, drafts, uploads, history, publish
src/styles.css  src/fonts/     design + self-hosted fonts (OFL)
src/vendor/                    supabase-js 2.120.0 (UMD, MIT), served from the site itself
content.seed.json              starting content (imported from Notion)
supabase/migrations/…sql       tables, row-level security, functions, storage, seed
supabase/functions/publish/    copies draft → published, triggers the rebuild
supabase/tests/                29 security tests you can run on a local PostgreSQL
netlify.toml / vercel.json     build + security headers
DEPLOYMENT.md                  go-live guide (do it yourself, or ask Claude)
SECURITY.md                    threat model, controls, remaining risks
docs/01_Support.md             maintenance calendar, support dates, upgrades, troubleshooting
docs/02_Dependencies.md        every service, account, library and secret the project relies on
docs/04_Making_Changes.md       after go-live: change content, add admins, change code, and how each goes live
docs/doLater.md                 open to-do list: what still needs doing, with a short why for each
tools/health-check.mjs         `npm run check -- https://site`: one-command health check
tools/support-dates.json       end-of-life dates the health check uses (review yearly)
tools/embed_seed.py            put a content JSON into the migration seed
CUSTOMIZING.md                 reuse this for another site
```

## How it works

```
Owner ──email link──▶ Supabase Auth ──session──▶ editor (admin.js)
  edits ─▶ save_draft()  ─▶ site_draft (private) + site_revisions (history)
  Publish ─▶ publish function ─▶ publish_site(): draft → site_published (public, read-only)
                                └▶ build hook ─▶ Netlify runs build.mjs ─▶ static HTML
Visitors ─▶ static HTML + copied files only (never touch Supabase)
```

## Go live

Two ways, both in **[DEPLOYMENT.md](DEPLOYMENT.md)**:
- **A. Do it yourself:** follow the phases in DEPLOYMENT.md, with a check after each.
- **B. Ask Claude to do it:** sign in to Supabase, GitHub and Netlify/Vercel in your browser, connect the Supabase connector, and ask Claude to deploy. It stops for your approval, or for you to paste secrets.

Suggested names for this site: Supabase project `honors-eportfolio`; Netlify site `lamis-eportfolio`.

### 3. Use it
- **Owner:** open `https://<your-site>/admin/`, enter the email, then open the link in the same browser. Edits save as drafts. **Publish changes** updates the public site in about a minute.
- **Account → Sign out everywhere** ends every session, for example after using a shared computer.

## Check it

See **docs/01_Support.md** for the full routine. In short:


```bash
npm run check -- https://<your-site>  # support dates + live site + database security
bash supabase/tests/run-local.sh      # migration + 29 security tests on a throwaway PostgreSQL
node build.mjs && python3 -m http.server 8080 --directory dist   # local preview from content.seed.json
```

## Notes
- Google Drive links must be shared as **"Anyone with the link can view"**. The add-link form reminds the owner.
- **Uploaded files are copied into the site at build time** (`dist/files/`), so photos and PDFs keep working even when Supabase is down. Only Google Drive and other outside links depend on their own hosts.
- **If Supabase pauses** (free projects do after inactivity), visitors are unaffected. Signing in, saving and publishing wait until you restore the project in the dashboard. A build that can't reach Supabase **fails on purpose**, so the last good site stays live.
- **Never put a secret key** (`sb_secret_…`, or the legacy `service_role` key) in the site, the build settings or the function. Nothing here needs it.

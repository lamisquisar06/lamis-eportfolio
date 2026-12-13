# Static site + owner editing (Supabase) — Lamis Quisar's Honors E-Portfolio

Visitors get **plain, pre-built HTML pages**: fast, indexable, and online even when the database is paused.
The owner signs in with an **email link** (no password), edits in place, and presses **Publish** to rebuild the site.
No framework and no npm dependencies. The build runs on Node 24 (Netlify) or 22+ locally.

```
build.mjs                      static build: reads the PUBLISHED copy → dist/
src/render.js                  page templates (used by the build AND the editor, so they always match)
src/app.js                     public script: filters; loads the editor only for the owner
src/admin.js                   owner editor: sign-in, drafts, uploads, history, publish
src/styles.css  src/fonts/     design + self-hosted fonts (OFL)
src/vendor/                    supabase-js 2.120.0 (UMD, MIT), served from the site itself
content.seed.json              starting content (imported from Notion)
supabase/migrations/…sql       tables, row-level security, functions, storage, seed
supabase/functions/publish/    copies draft → published, triggers the rebuild
supabase/tests/                29 security tests you can run on a local PostgreSQL
netlify.toml / vercel.json     build + security headers
SECURITY.md                    threat model, controls, remaining risks
docs/01_Support.md             maintenance calendar, support dates, upgrades, troubleshooting
docs/02_Dependencies.md        every service, account, library and secret the project relies on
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

## Setup (about 20 minutes)

### 1. Supabase
1. **Create a project.**
2. **SQL editor:** run `supabase/migrations/20261212000000_site_cms_init.sql`. Then add the owner:
   ```sql
   insert into public.site_admins (email) values ('owner@example.com');
   ```
3. **Authentication → Users → Add user:** create the owner with the same email ("Send invitation" or "Create user").
4. **Authentication → Sign In / Providers:**
   - Turn **off** "Allow new users to sign up".
   - Keep Email enabled.
   - Leave "Allow anonymous sign-ins" off.
5. **Authentication → URL Configuration:**
   - Site URL: `https://<your-site>`.
   - Redirect URLs: `https://<your-site>/admin/`.
6. **Authentication → Emails → SMTP Settings:** set up a real email provider (Resend, Postmark, Amazon SES…). The built-in sender is for testing only: it sends very few emails per hour and to team members only.
7. **Deploy the publish function** (Supabase CLI):
   ```bash
   supabase functions deploy publish          # keep JWT verification ON (the default)
   supabase secrets set SITE_ORIGIN=https://<your-site> DEPLOY_HOOK_URL=<build hook from step 2.3>
   ```

### 2. Hosting (Netlify shown; Vercel works the same with `vercel.json`)
1. **Put this folder in a Git repo** and import it in Netlify. The build settings come from `netlify.toml`.
2. **Site settings → Environment variables:**
   - `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (Settings → API Keys, starts with `sb_publishable_`): both public by design. Don't use the legacy `anon` key; Supabase is retiring it.
   - `SITE_URL`: `https://<your-site>`.
3. **Build & deploy → Build hooks:** create one and copy its URL into `DEPLOY_HOOK_URL` (step 1.7).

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

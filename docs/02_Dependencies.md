# 02 · Project dependencies

> **Purpose:** everything this project relies on (services, accounts, code and secrets), what each is for, and what happens if it disappears.
> **Last reviewed:** 12 Dec 2026

---

## 1. The big picture

```
                    ┌───────────────────────────── VISITORS (teachers) ─────────────────────────────┐
                    │  Browser ──HTTPS──▶  Netlify CDN  ──▶ static HTML / CSS / JS / fonts / files │
                    │                     (no database, no server code)                             │
                    │  Links to documents ──▶ Google Drive (outside the site)                       │
                    └───────────────────────────────────────────────────────────────────────────────┘

                    ┌───────────────────────────── OWNER (Lamis) ───────────────────────────────────┐
                    │  /admin/ ──▶ Supabase Auth ──sign-in email via──▶ SMTP provider ──▶ inbox      │
                    │  editor ──▶ Supabase database (draft, history)  +  Supabase Storage (uploads)  │
                    │  Publish ──▶ Supabase Edge Function ──build hook──▶ Netlify build ──▶ new site │
                    └───────────────────────────────────────────────────────────────────────────────┘

                    Source code ──▶ Git repository (GitHub) ──▶ Netlify builds from it
```

**The key fact:** visitors depend on **Netlify only** (plus Google Drive for linked documents). Every other dependency matters only to the owner while editing or publishing.

---

## 2. Services and accounts

| # | Service | Used for | Needed by | If it goes down | Cost (Dec 2026) | Replaceable with |
|---|---|---|---|---|---|---|
| 1 | **Netlify** (hosting + CDN + builds) | Serving the site; running `build.mjs` | **Visitors** + owner (publish) | ❌ Site offline until it's back, or redeploy elsewhere (§6) | Free tier | Vercel, Cloudflare Pages, GitHub Pages, any web server |
| 2 | **Supabase**: Auth | Owner sign-in by email link | Owner only | Owner can't sign in; site unaffected | Free tier | Hard: needs an editor rewrite |
| 3 | **Supabase**: Database (PostgreSQL) | Draft, published copy, history, approved emails | Owner + build | Editing and publishing wait; site unaffected | Free tier (pauses after ~7 days of low activity) | Any PostgreSQL (the SQL ports; auth parts need rework) |
| 4 | **Supabase**: Storage | Original uploaded files (copied into the site on build) | Owner + build | Uploads wait; the site keeps its copies | Free tier (1 GB) | Any S3-style storage |
| 5 | **Supabase**: Edge Functions | `publish`: copies draft → published, calls the build hook | Owner | Publish waits | Free tier | A Netlify Function |
| 6 | **SMTP email provider** (e.g. Resend, Postmark) | Delivering sign-in emails | Owner | Owner can't receive sign-in links | Usually free at this volume | Any SMTP provider |
| 7 | **Git host** (e.g. GitHub) | Source code; Netlify builds from it | Developer + builds | Can't deploy code changes; site unaffected | Free | GitLab, Bitbucket |
| 8 | **Google Drive** | Hosting linked documents (CV, essays…) | **Visitors** (for those links only) | Those links fail; the rest of the site works | Free | Upload the files through the editor instead (fully self-contained) |
| 9 | **Domain registrar** (only with a custom domain) | `yourname.com` | **Visitors** | Site unreachable at that name if it expires | ~yearly fee | Any registrar |
| 10 | **Owner's email inbox** (QU email) | Receiving sign-in links | Owner | Owner can't sign in | n/a | Add another approved email in `site_admins` |

### Account record (fill in, and keep private)

| Service | Account email / owner | Plan | 2FA on? | Notes |
|---|---|---|---|---|
| Netlify | | Free | ☐ | Site name: |
| Supabase | | Free | ☐ | Project: honors-eportfolio, region: |
| SMTP provider | | | ☐ | Sending domain: |
| GitHub | | Free | ☐ | Repo: |
| Domain registrar | | | ☐ | Renewal date: |

---

## 3. Code dependencies

There is **no `node_modules` and no npm package to install.** Everything the site needs is in the repo.

| Dependency | Version | Where | Used by | Licence | Update guide |
|---|---|---|---|---|---|
| **Node.js** (build only) | 24 LTS on Netlify; 22+ locally | `netlify.toml`, `package.json` | `build.mjs` (built-in modules only) | MIT | 01_Support §5.1 |
| **supabase-js** (browser build) | 2.120.0 | `src/vendor/supabase-2.120.0.js` | Owner editor only (visitors never load it) | MIT (`src/vendor/supabase-LICENSE`) | 01_Support §5.2 |
| **supabase-js** (function) | 2.120.0 | `supabase/functions/publish/index.ts` (`npm:` import) | Publish function | MIT | 01_Support §5.2 |
| **Figtree** font | Fontsource build | `src/fonts/figtree-*.woff2` | All pages | SIL OFL 1.1 | Never needs updating |
| **Young Serif** font | Fontsource build | `src/fonts/young-serif-*.woff2` | All pages | SIL OFL 1.1 | Never needs updating |
| PostgreSQL features | 15+ | `supabase/migrations/*.sql` | Database | n/a | Supabase manages it |
| Python 3 | any | `npm run preview`, `tools/embed_seed.py` | Local preview / seed tool only | n/a | Optional |

---

## 4. Configuration and secrets

| Name | Value looks like | Public? | Stored in | Used by | If leaked |
|---|---|---|---|---|---|
| `SUPABASE_URL` | `https://xxxx.supabase.co` | ✅ yes | Netlify env | Build, editor | Nothing: it's public |
| `SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_…` | ✅ yes (by design) | Netlify env | Build, editor | Nothing: the database rules decide access |
| `SITE_URL` | `https://your-site` | ✅ yes | Netlify env | Build (canonical links, sitemap) | n/a |
| `SITE_ORIGIN` | `https://your-site` | ✅ yes | Supabase function secret | Publish function (CORS) | n/a |
| `DEPLOY_HOOK_URL` | `https://api.netlify.com/build_hooks/…` | 🔒 **secret** | Supabase function secret | Publish function | Others can trigger rebuilds (annoyance). Rotate it in Netlify. |
| SMTP password / API key | provider-specific | 🔒 **secret** | Supabase → Auth → SMTP | Sign-in emails | Someone could send email as you. Rotate it at the provider. |
| Supabase **secret key** (`sb_secret_…`) | | 🔒 **secret** | Supabase dashboard only | **Not used by this project** | Full database access. Never copy it anywhere. |
| Legacy `anon` / `service_role` keys | `eyJ…` | — | — | **Not used** (being retired) | — |

**Rules:**
- Only the three ✅ values may appear in the site or the build settings.
- Secrets live only in Supabase or Netlify settings, never in Git.

---

## 5. Data: what lives where

| Data | Location | Who can read | Who can change |
|---|---|---|---|
| Published content | Supabase `site_published` + the built HTML | Everyone | Only via **Publish** (approved owner) |
| Draft content | Supabase `site_draft` | Approved owner | Approved owner (through checked database functions) |
| Edit history (last 200) | Supabase `site_revisions` | Approved owner | Nobody directly (written automatically) |
| Approved owner emails | Supabase `site_admins` | Each user sees only their own row | Supabase dashboard / SQL only |
| Uploaded files | Supabase Storage `site-files` + copies in each build | Everyone (public by URL) | Approved owner |
| Owner sign-in session | Owner's browser (localStorage) | That browser | Ends on sign-out, after 30 days, or with "Sign out everywhere" |
| Linked documents | Google Drive (outside the project) | Whoever the Drive sharing allows | The Drive owner |

**Personal data held:** owner name and contact email (public on the site), plus the owner's sign-in email (Supabase Auth). Visitors aren't tracked, and the site sets no cookies or analytics.

---

## 6. Portability: moving each part

| To move… | Effort | Steps |
|---|---|---|
| **Hosting** (Netlify → elsewhere) | Low | Build with `node build.mjs`, upload `dist/`, recreate the security headers (copy from `netlify.toml`), create the new host's build hook, update `DEPLOY_HOOK_URL` and `SITE_ORIGIN`. |
| **Email provider** | Low | Change the SMTP settings in Supabase → Auth. |
| **Git host** | Low | Push the repo elsewhere and reconnect Netlify. |
| **Supabase project** (new project, same service) | Medium | Back up content (01_Support §7), run the migration on the new project, restore content, update the env values and redeploy the function. |
| **Supabase → another backend** | High | The database SQL ports to any PostgreSQL. Sign-in, storage calls and the publish function must be rewritten for the new provider. |
| **Without any backend** | Low (loses the editor) | Edit `content.seed.json` by hand and build. The site still works. |

---

## 7. Lock-in summary

| Area | Lock-in | Why |
|---|---|---|
| Public site | 🟢 None | Plain files, any host |
| Content | 🟢 None | One JSON document, exportable any time |
| Database rules | 🟡 Low | Standard PostgreSQL, using Supabase's `auth.jwt()` |
| Owner sign-in and uploads | 🟠 Medium | Supabase Auth and Storage APIs |
| Build | 🟢 None | Plain Node script, no framework |

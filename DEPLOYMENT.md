# Deployment guide

Two ways to deploy:

| Option | How | Best when |
|---|---|---|
| **A. Do it yourself** | Follow this guide, phase by phase (about 30–45 min the first time). | You want full control, or you'll deploy more sites yourself. |
| **B. Ask Claude to do it** | Sign in to Supabase, GitHub and Netlify (or Vercel) in your browser and connect the Supabase connector, then ask Claude to deploy. It does every step it can and stops for your approval or for you to paste secrets. | You want it done for you. |

Either way the result is the same, and every phase ends with a ✔ check.

---

## Before you start
> 🎯 **Why:** Have every account and decision ready, so nothing stalls halfway.


**Accounts (all have free tiers):**

| Account | For | Notes |
|---|---|---|
| GitHub (or GitLab) | Holds the code; the host builds from it | A private repo is fine. |
| Supabase | Database, sign-in, file storage, publish function | 2 free active projects per organization. |
| Netlify **or** Vercel | Hosting and builds | Netlify is shown below; Vercel notes are in §11. |
| Email sending provider (Resend, Postmark, Amazon SES…) | Delivers the sign-in emails | Needs a domain you control to send from. |

**On your computer:** Node.js 22+, Git, and optionally the [Supabase CLI](https://supabase.com/docs/guides/cli).

**Decide first:**
- **Site name:** for example `my-site`, which becomes `https://my-site.netlify.app`.
- **Owner email:** the address that will sign in to edit.
- **Supabase region:** the one closest to your visitors and owner (for Qatar: Mumbai `ap-south-1` or Frankfurt `eu-central-1`).

---

## Phase 1: Supabase project
> 🎯 **Why:** The site's back office: database, sign-in, file storage, publish function.

1. [supabase.com/dashboard](https://supabase.com/dashboard) → **New project**. Pick a name, a strong database password (save it in your password manager) and the region.
2. Wait until the project shows as healthy (1–2 minutes).

✔ **Check:** the project dashboard opens without a "setting up" banner.

## Phase 2: Database
> 🎯 **Why:** Locked-down tables plus your content, ready to edit and publish.

1. **SQL Editor → New query:** paste all of `supabase/migrations/20261212000000_site_cms_init.sql` → **Run**.
2. Add the owner (use your real email):
   ```sql
   insert into public.site_admins (email) values ('owner@example.com');
   ```

✔ **Check:** `select count(*) from site_published;` returns **1**.

## Phase 3: API keys
> 🎯 **Why:** The public key the site and the build use to read published content.

1. **Project Settings → API Keys.** If you see **Create new API keys**, click it (it's safe; legacy keys keep working).
2. Note the **Project URL** (`https://xxxx.supabase.co`) and the **publishable key** (`sb_publishable_…`). Both are public by design.
3. ⚠️ Don't use the legacy `anon` key (Supabase is retiring it). Never copy the **secret** key anywhere.

## Phase 4: Sign-in settings
> 🎯 **Why:** Only approved owners can ever sign in; nobody can sign up.

1. **Authentication → Users → Add user → Send invitation** (or Create user) with the owner email.
2. **Authentication → Sign In / Providers:**
   - **Allow new users to sign up: OFF**
   - Email provider: **ON**
   - Anonymous sign-ins: **OFF**
3. **Authentication → URL Configuration:**
   - Site URL: `https://<site-name>.netlify.app`.
   - Redirect URLs: add `https://<site-name>.netlify.app/admin/`.

✔ **Check:** the Users list shows only the owner.

## Phase 5: Email delivery (needed for real use)
> 🎯 **Why:** Sign-in links must reliably reach any inbox (the built-in sender only reaches org members).

The built-in Supabase sender is for testing only: very few emails per hour.
1. In your email provider, add and verify your sending domain (it gives DNS records to add).
2. Create SMTP credentials.
3. **Authentication → Emails → SMTP Settings:** enable custom SMTP and enter the host, port, user, password and sender address.

✔ **Check:** later, in Phase 9, the sign-in email arrives within a minute.

## Phase 6: Code on GitHub
> 🎯 **Why:** The host builds from GitHub, and rebuilds on every Publish.

```bash
cd <project-folder>
git init && git add . && git commit -m "Initial site"
git branch -M main
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```
`.gitignore` already excludes `dist/`, `.env` and `node_modules/`. Never commit secrets.

## Phase 7: Hosting on Netlify
> 🎯 **Why:** Puts the site online for visitors, with HTTPS and a fast CDN.

1. [app.netlify.com](https://app.netlify.com) → **Add new site → Import an existing project → GitHub** → pick the repo. Build settings are read from `netlify.toml`.
2. **Site configuration → Change site name** to `<site-name>`.
3. **Site configuration → Environment variables:** add
   - `SUPABASE_URL` = the Project URL
   - `SUPABASE_PUBLISHABLE_KEY` = `sb_publishable_…`
   - `SITE_URL` = `https://<site-name>.netlify.app`
4. **Deploys → Trigger deploy → Deploy site.**
5. **Site configuration → Build & deploy → Build hooks → Add build hook** (name: "Publish", branch: main). Copy the URL; it's a **secret**.
6. **Make the site public.** New Netlify projects can start **private** (visitors see "This site is private"). Go to **Project configuration → General → Visitor access → Project visibility → Public**, or use **Make public** on the project overview. This needs one successful production deploy first.

✔ **Check:** the site opens at `https://<site-name>.netlify.app` **in a private window** with your content, and the deploy log shows Node 24.

## Phase 8: Publish function
> 🎯 **Why:** Powers the "Publish changes" button: draft → live copy → rebuild.

**With the CLI:**
```bash
supabase login
supabase link --project-ref <project-ref>          # the xxxx in https://xxxx.supabase.co
supabase functions deploy publish --no-verify-jwt  # the function verifies tokens itself (see below)
supabase secrets set SITE_ORIGIN=https://<site-name>.netlify.app DEPLOY_HOOK_URL=<build hook URL>
```
**Or in the dashboard:**
1. **Edge Functions → Deploy a new function → Via editor.** Name it `publish` and paste `supabase/functions/publish/index.ts`. Then in the function's **Settings**, turn **Verify JWT with legacy secret OFF** and save. New projects sign sessions with asymmetric keys that the legacy check rejects. The function verifies each token itself, and the database re-checks the approved email.
2. **Edge Functions → Secrets:** add `SITE_ORIGIN` and `DEPLOY_HOOK_URL`.

✔ **Check:** Edge Functions lists `publish`, with "Verify JWT with legacy secret" off.

## Phase 9: End-to-end test
> 🎯 **Why:** Proves sign in → edit → publish → live works before you share the link.

1. Open `https://<site-name>.netlify.app/admin/` → enter the owner email → open the email link **in the same browser**.
2. You land on the site with the editing bar. Change the tagline, press **Publish changes**, and within about a minute the public site shows the change.
3. Open **History**, restore the previous version, and Publish again.
4. Run the health check:
   ```bash
   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxx \
   npm run check -- https://<site-name>.netlify.app
   ```

✔ **Check:** every line ✅. You're live.

## Phase 10: Custom domain (optional)
> 🎯 **Why:** Your own address, which stays the same if you change host.

1. **Netlify → Domain management → Add a domain**, then follow the DNS steps. HTTPS is automatic.
2. Update: Netlify `SITE_URL`, Supabase Auth **Site URL and Redirect URLs**, and the function secret `SITE_ORIGIN` to the new domain.
3. Redeploy, then run the health check again.

---

## 11. Other hosts
> 🎯 **Why:** The site is plain files, so any static host works.


| Host | Differences |
|---|---|
| **Vercel** | Import the repo. `vercel.json` sets the build and the same headers as `netlify.toml`. Same three env variables. Deploy hook: Project → Settings → Git → Deploy Hooks. Site URL is `https://<name>.vercel.app`. Steps below. |
| **Cloudflare Pages** | Build command `node build.mjs`, output `dist`, env `NODE_VERSION=24` plus the three variables. Copy the headers from `netlify.toml` into a `_headers` file (`/*` followed by the header lines) inside `dist/`, or add it to `build.mjs`. Deploy hook: Settings → Builds → Deploy hooks. |
| **GitHub Pages** | Can't set security headers or deploy hooks (needs a GitHub Action). Not recommended. |

Whichever host you use, update `SITE_URL`, `SITE_ORIGIN`, the Supabase redirect URLs and `DEPLOY_HOOK_URL` to match.

### Moving from Netlify to Vercel
> 🎯 **Why:** Vercel's free Hobby plan builds the site without a monthly build allowance like Netlify's credits (limit: 100 deployments a day). Hobby is for personal, non-commercial sites, which fits an e-portfolio.

1. **Sign up** at vercel.com → **Continue with GitHub**, using the GitHub account that owns the repo. Pick the free **Hobby** plan.
2. **Add New → Project → Import** the repo. Leave Framework Preset as **Other**; `vercel.json` sets the build command and the `dist` folder.
3. Before the first deploy, open **Environment Variables** and add, for Production and Preview:
   - `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`: the same values as on Netlify.
   - `SITE_URL`: `https://<name>.vercel.app` (the address Vercel gives the project; set it after the first deploy if you don't know it yet, then redeploy).
4. **Deploy.** Open the address and check a page, a reflection and a document.
5. **Settings → Git → Deploy Hooks:** create a hook named `publish` on branch `main` and copy its URL (keep it private: anyone with it can start a build).
6. **Supabase → Edge Functions → Secrets:** set `DEPLOY_HOOK_URL` to the Vercel hook URL and `SITE_ORIGIN` to `https://<name>.vercel.app` (no slash at the end).
7. **Supabase → Authentication → URL Configuration:** set Site URL to `https://<name>.vercel.app` and add `https://<name>.vercel.app/admin/` to the Redirect URLs. Keep the Netlify entries until the move is done.
8. **Check:** sign in at `/admin/`, make a small edit, press **Publish changes**, and see it on the Vercel site a minute later.
9. **Previews:** every branch and pull request gets a Vercel preview build, so changes are checked on Vercel before they go live. Only `main` (and Publish, through the deploy hook) updates the live site. Vercel may ask you to sign in to open a preview. `netlify.toml` tells Netlify to build nothing, so it makes no previews or live builds.
10. **Later:** once Netlify builds run again, point the old `netlify.app` address at the new one (a `/* https://<name>.vercel.app/:splat 301!` line in a `_redirects` file on that build), so old links keep working.

Link previews (WhatsApp, LinkedIn) use `SITE_URL`; without it the build falls back to Vercel's own `VERCEL_PROJECT_PRODUCTION_URL`, and a preview build uses its own address for the picture.

---

---

## What the build does on each publish

- **Photo galleries.** A multimedia item whose link is a Google Drive folder is read at build time through Drive's public folder view; its image files become an on-site gallery page. Audio, video and other files in that folder are left out. The folder must be shared as "Anyone with the link". If Drive can't be reached, the build still succeeds and the item stays a plain link to the folder; the next publish tries again. New photos added to the folder appear after the next publish.
- **Fresh scripts and styles.** Every script and style address carries `?v=` plus a short fingerprint of the code, so a visitor never gets a new page with an old cached script.
- **Old addresses.** `/semesters/` and `/semesters/<id>/documents/` are small forwarding pages (marked noindex, left out of the sitemap) that send visitors to the home page and to the semester's Documents section.

## 12. Later tasks
> 🎯 **Why:** common changes after go-live, each in a few steps.

| Task | Steps |
|---|---|
| **Add an admin** | SQL: `insert into public.site_admins (email) values ('x@y.com');` → Auth → Users → Create new user (same email, generated password, Auto Confirm). Needs real email sending (Phase 5) unless it's the Supabase org's own email. |
| **Remove an admin (takes effect at once)** | SQL: `delete from public.site_admins where email = 'x@y.com';` Optionally delete the user in Auth → Users. |
| **Change the owner's email** | Add the new address → test that it signs in → remove the old one. |
| **Rename the site or use a custom domain** | Change it in the host, then update `SITE_URL` (host env), `SITE_ORIGIN` (Supabase secret) and Auth → URL Configuration. Redeploy. |
| **Move to Vercel / Cloudflare** | Import the same repo, add the 3 env vars, make the project public, create a deploy hook, then update `DEPLOY_HOOK_URL` and `SITE_ORIGIN` and the Auth URLs. Test with Phase 9, then delete the old host project. |
| **Replace a leaked build hook** | Delete it in the host → create a new one → update `DEPLOY_HOOK_URL`. |
| **Supabase paused** | Dashboard → project → Resume. Visitors aren't affected meanwhile. |
| **Backup** | SQL: `select content from site_draft;` → save it as a private JSON file. See `docs/01_Support.md` §7. |

---

## Deployment record (fill in; no secrets here)
> 🎯 **Why:** So you, or anyone helping later, knows what lives where.


| Item | Value |
|---|---|
| Date deployed | |
| Site URL | |
| Host / site name | |
| Git repository | |
| Supabase project ref and region | |
| Owner email(s) in `site_admins` | |
| Email provider and sending domain | |
| Deployed by (you / Claude) | |

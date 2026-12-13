# 03 · Go live: Lamis's Honors E-Portfolio (complete steps)

> The full deployment, from the very first step to a live site.
> **Parts 1–5 were completed on 12 Dec 2026** (kept here so the whole setup can be repeated or checked).
> **▶ Resume at Part 6.** Status checked 13 Dec 2026: the function switch in Part 6 is still on.

| Part | What | Status |
|---|---|---|
| 1 | Supabase project | ✅ Done |
| 2 | Database setup and content | ✅ Done |
| 3 | API key | ✅ Done |
| 4 | Sign-in settings (sign-ups off) | ✅ Done |
| 5 | Publish function deployed | ✅ Done |
| **6** | **Function switch "Verify JWT with legacy secret" OFF** | **▶ Resume here** |
| 7 | Choose the sign-in email | ☐ |
| 8 | Create the owner user | ☐ |
| 9 | Code on GitHub | ☐ |
| 10 | Netlify site | ☐ |
| 11 | Connect Supabase to the site | ☐ |
| 12 | End-to-end test | ☐ (site is live) |
| 13 | Real email sending | ☐ (recommended) |
| A–J | Later tasks: add or remove admins, rename, custom domain, move to Vercel, backups… | when needed |

---

## Part 1: Supabase project ✅ Done
> 🎯 **Why:** The site's back office: database, sign-in, file storage and the publish function live here.

1. [supabase.com/dashboard](https://supabase.com/dashboard), signed in as **lamis.quisar06@gmail.com** → **New project**.
2. Settings:
   - Name: `honors-eportfolio`
   - Database password: **Generate a password** (you can copy or reset it in Project Settings → Database; the site never uses it)
   - Region: **South Asia (Mumbai)**
   - **Enable Data API:** on
   - **Grant API access to new tables automatically:** off
   - **Enable RLS on new tables automatically:** on
3. **Create new project**, then wait for the status to show **Healthy**.

✔ **Result:** project ref `xzfoltmvnbyiewcnbkft`.

## Part 2: Database setup and content ✅ Done
> 🎯 **Why:** Creates the locked-down tables and loads the portfolio content, so there is something to publish and edit.

1. **SQL Editor → New query:** paste `supabase/migrations/20261212000000_site_cms_init.sql` (from the zip) → **Run**. Confirm the "Potential issue detected" warning; it appears because the script removes old rules before creating them, and on a new project there's nothing to remove.
2. The same file loads the content and the published copy. Then add the owner:
   ```sql
   insert into public.site_admins (email) values ('lq2504148@qu.edu.qa');
   ```
3. Check:
   ```sql
   select (select count(*) from site_draft) drafts, (select count(*) from site_published) published,
          (select count(*) from site_admins) admins,
          (select jsonb_array_length(content->'courses'->0->'reflections') from site_published) reflections;
   ```

✔ **Result:** `1 | 1 | 1 | 11`, plus the storage bucket `site-files`.

## Part 3: API key ✅ Done
> 🎯 **Why:** The public key that lets the site and the build read published content. Safe to share by design.

1. **Project Settings → API Keys.** Use the **publishable** key named `default` (starts with `sb_publishable_`).
2. Don't use the legacy `anon` key (it's retired in early 2027), and never copy the **secret** key.

✔ **Result:** see the values table below.

## Part 4: Sign-in settings ✅ Done
> 🎯 **Why:** Stops strangers creating accounts; only the approved owner can ever sign in.

1. **Authentication → Sign In / Providers:**
   - **Allow new users to sign up: OFF** ← changed
   - Allow anonymous sign-ins: off (default)
   - Allow manual linking: off (default)
   - Confirm email: on (default)
2. **Save changes**, then reload to confirm.

✔ **Result:** sign-ups stay off after a reload. A visitor-level test also confirmed that drafts, the owner list, writes and Publish are all blocked (401), and the published content is readable.

## Part 5: Publish function deployed ✅ Done
> 🎯 **Why:** The "Publish changes" button runs this. It copies the draft to the live copy and starts the rebuild.

1. **Edge Functions → Deploy a new function → Via editor.** Replace the sample code with `supabase/functions/publish/index.ts`.
2. Function name `publish` → **Deploy function**.

✔ **Result:** `publish` appears under Edge Functions.

---

## Values you'll need (all public, safe to copy)
> 🎯 **Why:** Copy-paste values for the steps below.


| Name | Value |
|---|---|
| Supabase URL | `https://xzfoltmvnbyiewcnbkft.supabase.co` |
| Publishable key | `sb_publishable_45VNCF7I1OniZ7pAukBDtw_UPzps47L` |
| Site name (suggested) | `lamis-eportfolio`, giving `https://lamis-eportfolio.netlify.app` |

If the name `lamis-eportfolio` is taken on Netlify, pick another and use **your** address everywhere below.

---

## ▶ RESUME HERE

## Part 6: Function switch OFF (1 min)
> 🎯 **Why:** Without it, Supabase rejects Lamis's sign-in at the door and Publish always fails.

1. Supabase → **Edge Functions → publish → Settings**.
2. Turn **"Verify JWT with legacy secret"** **OFF**, then click **Save changes**.

**Detail:** this project signs sign-ins with the new ECC key, which the legacy check rejects. The function verifies every sign-in itself with the new keys, and the database re-checks the owner email, so security isn't reduced.

✔ **Check:** the switch shows off after you reload the page.

## Part 7: Choose the sign-in email (important, 2 min)
> 🎯 **Why:** Sign-in links must actually reach an inbox, or nobody can edit.

Supabase's built-in email sender **only delivers to members of the Supabase organization**, here `lamis.quisar06@gmail.com`. A sign-in link sent to `lq2504148@qu.edu.qa` **won't arrive** until custom email is set up (Part 13).

Pick one:
- **Option A, simplest (go live today):** use the Gmail address. Run this in Supabase → **SQL Editor**:
  ```sql
  insert into public.site_admins (email) values ('lamis.quisar06@gmail.com') on conflict do nothing;
  ```
  Keep the QU address too if you like; it starts working after Part 13.
- **Option B:** stay with the QU email only. Do Part 13 before testing sign-in.

## Part 8: Create the owner user (2 min)
> 🎯 **Why:** Sign-up is off, so the owner's account has to exist before she can sign in.

1. Supabase → **Authentication → Users → Add user → Create new user**.
2. Email: the address from Part 7.
3. Password: click to **generate a long random one**. It's never used, because sign-in is by email link.
4. Tick **Auto Confirm User**, then click **Create user**.

✔ **Check:** the Users list shows exactly that one user.

## Part 9: Put the code on GitHub (5 min)
> 🎯 **Why:** Netlify builds the site from GitHub, and rebuilds from it on every Publish.

1. Sign in at [github.com](https://github.com) (Lamis's account is recommended) → **New repository**.
   - Name: `lamis-eportfolio`
   - **Private**
   - Don't add a README or .gitignore
   - Click **Create**
2. Unzip `Lamis-EPortfolio-secure.zip` on your computer, then upload the code. Either:
   - **Command line** (in the unzipped `eportfolio` folder):
     ```bash
     git init && git add . && git commit -m "Initial site"
     git branch -M main
     git remote add origin https://github.com/<github-user>/lamis-eportfolio.git
     git push -u origin main
     ```
   - **Website:** on the empty repo page, click **uploading an existing file**, drag in **everything inside** the `eportfolio` folder (not the folder itself), then **Commit changes**.

✔ **Check:** the repo shows `build.mjs`, `netlify.toml`, `src/`, `supabase/` and `docs/` at the top level.

## Part 10: Netlify site (8 min)
> 🎯 **Why:** Puts the site on the internet for teachers, with HTTPS and fast global delivery.

1. [app.netlify.com](https://app.netlify.com) → sign up or log in with **GitHub**.
2. **Add new site → Import an existing project → GitHub**. Allow access to the `lamis-eportfolio` repo, then select it. Leave the build settings as they are (they come from `netlify.toml`).
3. Before deploying, open **Environment variables** (or add them right after: **Site configuration → Environment variables**):

   | Key | Value |
   |---|---|
   | `SUPABASE_URL` | `https://xzfoltmvnbyiewcnbkft.supabase.co` |
   | `SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_45VNCF7I1OniZ7pAukBDtw_UPzps47L` |
   | `SITE_URL` | `https://lamis-eportfolio.netlify.app` |

4. **Deploy.** Then **Site configuration → Change site name** → `lamis-eportfolio`.
5. If you added the variables after the first deploy: **Deploys → Trigger deploy → Deploy site**.
6. **Site configuration → Build & deploy → Build hooks → Add build hook** (name `Publish`, branch `main`). **Copy the hook URL; it's a secret.**
7. **Make the site public.** New Netlify projects can start **private**: visitors see "This site is private" and a Netlify sign-in. Go to **Project configuration → General → Visitor access → Project visibility** and choose **Public** (or use the **Make public** button on the project overview). This needs at least one successful production deploy.

✔ **Check:** `https://lamis-eportfolio.netlify.app` shows the portfolio **in a private/incognito window** (not a Netlify sign-in page), and the deploy log says "Built 13 pages". If the log says "Supabase answered 4xx", recheck the two Supabase variables.

## Part 11: Connect Supabase to the site (3 min)
> 🎯 **Why:** Tells Supabase where the site lives, so sign-in links return there and Publish can trigger rebuilds.

1. Supabase → **Edge Functions → Secrets**. Add:
   - `SITE_ORIGIN` = `https://lamis-eportfolio.netlify.app`
   - `DEPLOY_HOOK_URL` = the build hook URL from Part 10.6
2. Supabase → **Authentication → URL Configuration**:
   - **Site URL:** `https://lamis-eportfolio.netlify.app`
   - **Redirect URLs → Add:** `https://lamis-eportfolio.netlify.app/admin/`
   - **Save.**

## Part 12: End-to-end test (5 min)
> 🎯 **Why:** Proves the whole loop works (sign in, edit, publish, see it live) before you share the link.

1. In Chrome, open `https://lamis-eportfolio.netlify.app/admin/`, enter the owner email, and click **Email me a sign-in link**.
2. Open the email and click the link **in the same browser**. You land on the portfolio with the dark editing bar at the top.
3. Click **Edit profile**, add a word to the headline, and **Save profile**. The bar says "not published yet".
4. Click **Publish changes**. After about a minute, refresh the public site in a private window: the change is there.
5. Click **History → Restore** (the version before your change), then **Publish changes** again to undo.
6. Optional, on a computer with Node 22+, from the project folder:
   ```bash
   SUPABASE_URL=https://xzfoltmvnbyiewcnbkft.supabase.co SUPABASE_PUBLISHABLE_KEY=sb_publishable_45VNCF7I1OniZ7pAukBDtw_UPzps47L \
   npm run check -- https://lamis-eportfolio.netlify.app
   ```

✔ **Check:** all steps work, and the health check shows no ❌. **The site is live.**

## Part 13: Real email sending (recommended, 10 min; required for the QU address)
> 🎯 **Why:** Reliable delivery of sign-in emails to any address, including the QU one.

1. Create a free account at an email provider (for example [resend.com](https://resend.com)) and verify a sending domain you control, by adding the DNS records it shows.
2. Create SMTP credentials there.
3. Supabase → **Authentication → Emails → SMTP Settings** → enable custom SMTP: host, port, username, password, sender email `no-reply@<your-domain>`, sender name "Lamis Quisar Portfolio". **Save.**
4. Test the sign-in with the QU address.

---

## Share it
> 🎯 **Why:** Who gets which link.

- **Teachers:** `https://lamis-eportfolio.netlify.app`
- **Lamis (to edit):** `https://lamis-eportfolio.netlify.app/admin/`. Bookmark it, and don't share it (it only works with an approved email anyway).

## If something goes wrong
> 🎯 **Why:** Quick fixes for the usual problems.


| Problem | Fix |
|---|---|
| Sign-in email never arrives | Built-in email only reaches org members. See Part 7 / Part 13. Check spam. |
| "That email isn't approved" | Add it with the SQL in Part 7 (option A), using that email. |
| Publish says "Couldn't publish" | Part 6 not done, or `SITE_ORIGIN` doesn't exactly match the site address. |
| Publish works but the site doesn't change | `DEPLOY_HOOK_URL` is missing or wrong (Part 11.1). Check Netlify → Deploys. |
| "This site is private" / Netlify sign-in page | Make the project public: Part 10.7. |
| Netlify build fails | Open the deploy log. Usually a wrong or missing environment variable (Part 10.3). |

For anything else, see `docs/01_Support.md`.

---

## Later tasks (after go-live)
> 🎯 **Why:** common changes you'll need over time, each in a few steps.

> For everyday changes (editing content, adding admins, changing the code, and what makes each one go live) see **docs/04_Making_Changes.md**.

### A. Add another admin email
> 🎯 So another person, or Lamis's second address, can edit.
1. Supabase → **SQL Editor**:
   ```sql
   insert into public.site_admins (email) values ('new.person@example.com');
   ```
2. **Authentication → Users → Add user → Create new user** with the same email (generated password, tick **Auto Confirm User**).
3. If it isn't the Supabase org's own email, set up real email sending first (Part 13).

✔ They can sign in at `/admin/`.

### B. Remove an admin, or lock someone out right away
> 🎯 Takes editing rights away immediately, even from someone already signed in.
1. SQL Editor:
   ```sql
   delete from public.site_admins where email = 'old.person@example.com';
   ```
2. Optional: **Authentication → Users** → that user → **Delete user**.

✔ Their next save or publish is refused.

### C. Change the owner's email
> 🎯 For example, moving from the QU address to a personal one.

Do **A** with the new address, sign in with it once to confirm it works, then do **B** for the old one.

### D. Rename the site address
> 🎯 A nicer `*.netlify.app` name.
1. Netlify → **Project configuration → Change project name**.
2. Update the new address in three places: Netlify env `SITE_URL`; the Supabase secret `SITE_ORIGIN`; and Supabase **Auth → URL Configuration** (Site URL and the `/admin/` redirect).
3. Netlify → **Deploys → Trigger deploy**.

✔ The new address works, and sign-in plus Publish still work.

### E. Use your own domain (for example lamisquisar.com)
> 🎯 A professional address that stays the same if you ever change host.
1. Buy the domain from any registrar, with auto-renew on.
2. Netlify → **Domain management → Add a domain**, then follow the DNS steps. HTTPS is automatic.
3. Update the three places listed in **D**, then redeploy.

### F. Move hosting to Vercel (or Cloudflare Pages)
> 🎯 Change host without touching the site or the database: they're plain files.
1. **Vercel:** [vercel.com](https://vercel.com) → **Add New → Project** → import the same GitHub repo. `vercel.json` already sets the build (`node build.mjs`, output `dist`) and the security headers.
2. Add the same 3 environment variables: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and `SITE_URL` (the new address).
3. Deploy, then make sure the project is **public**.
4. **Project → Settings → Git → Deploy Hooks:** create one for `main`.
5. Supabase: set `DEPLOY_HOOK_URL` to the new hook and `SITE_ORIGIN` to the new address, and update Auth **URL Configuration**.
6. Run the Part 12 test. When it works, delete the Netlify project.

**Cloudflare Pages:**
- **Build settings:** build command `node build.mjs`, output `dist`, plus the environment variable `NODE_VERSION=24` and the 3 above.
- **Security headers:** copy them from `netlify.toml` into a `_headers` file.
- **Deploy hook:** Settings → Builds → Deploy hooks.

### G. Replace the build hook (if it leaked)
> 🎯 Stops anyone else from triggering rebuilds.

Netlify → **Build hooks** → delete the old hook and create a new one → update `DEPLOY_HOOK_URL` in Supabase **Edge Functions → Secrets**.

### H. Add a new semester or course
> 🎯 Keep the portfolio growing each term.

Sign in at `/admin/` → **+ Add semester** → fill it in → add reflections and documents → **Publish changes**.

### I. Supabase project paused (free plan)
> 🎯 Editing stops after about a week of inactivity; the public site keeps working.

Supabase dashboard → project → **Resume** / **Restore**. Wait until it shows Healthy, then sign in again.

### J. Make a backup
> 🎯 A copy of all content outside Supabase.

SQL Editor: `select content from site_draft;` → copy the result into a private file named `content-YYYY-MM-DD.json`. Do this each semester. More options: `docs/01_Support.md` §7.

---

## Record (fill in)
> 🎯 **Why:** So you, or anyone helping later, knows what was set up where.


| Item | Value |
|---|---|
| Live URL | |
| GitHub repo | |
| Netlify site name | |
| Owner email(s) | |
| Email provider | |
| Date live | |

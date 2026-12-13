# 01 · Support and maintenance guide

> **Purpose:** keep the site safe and working for years with a few minutes of checking.
> **Use it:** on a calendar reminder: monthly (5 min), each semester (15 min), yearly (30–60 min).
> **Last reviewed:** 12 Dec 2026

---

## 1. The 30-second version

| Question | Answer |
|---|---|
| Will the public site break if I do nothing? | **Very unlikely.** It's plain HTML files on a CDN. Browsers keep supporting them for decades. |
| What needs occasional attention? | The **build** (Node.js version), the **owner editor** (Supabase library, Supabase keys) and **accounts** (domain, email provider). |
| How do I check everything at once? | Run `npm run check -- https://YOUR-SITE`. It flags anything that needs attention, as below. |

What the check prints:
- ✅ = fine.
- ⚠️ = plan something within a few months.
- ❌ = fix now.

---

## 2. Health check commands

Run these from the project folder. Node.js 22 or newer must be installed on your computer.

```bash
# Everything: support dates + live site + database security
SUPABASE_URL=https://xxxx.supabase.co SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxx \
npm run check -- https://YOUR-SITE

# Database security rules (before deploying any database change). Needs PostgreSQL installed.
npm run test:security

# Build locally and look at it
npm run preview          # then open http://localhost:8080
```

| The check verifies… | Why it matters |
|---|---|
| Node.js versions are still supported | Unsupported versions stop getting security fixes. |
| Home page and every sitemap page load | Catches broken builds or deleted pages. |
| Security headers are present and strict | Protection against injected scripts and clickjacking. |
| No links to Supabase Storage | Confirms the site keeps working if Supabase is down. |
| `/admin/` is hidden from search engines | Keeps the sign-in page out of search results. |
| Database is awake | Free Supabase projects pause after a week of low activity. |
| Drafts, owner list and file list aren't public | Confirms the row-level security rules are still in force. |
| Public writes are blocked | Nobody can change content without signing in. |

---

## 3. Maintenance calendar

### Monthly (5 minutes)
- [ ] Run `npm run check -- https://YOUR-SITE`. All ✅ or understood ⚠️?
- [ ] Open the site on a phone and click a reflection and a document.
- [ ] Check email for messages from **Supabase**, **Netlify**, the **email provider** or the **domain registrar** (pause warnings, deprecations, billing, renewals).

### Each semester (15 minutes)
- [ ] Sign in at `/admin/`, make a tiny edit, **Publish**, confirm it appears, then undo it with History → Restore → Publish.
- [ ] Upload a small test image, check it appears on the public site after publishing, then delete it.
- [ ] Spot-check five Google Drive links: they open in a private/incognito window without asking to sign in.
- [ ] In Supabase → Authentication → Users: only expected people are listed. In `site_admins`: only expected emails.

### Yearly (30–60 minutes): every December
- [ ] Work through **§4 Support dates**. Upgrade anything with less than 6 months of support left.
- [ ] Update `tools/support-dates.json` (`lastReviewed` plus any new dates) and the "Last reviewed" date at the top of this file.
- [ ] Review supabase-js (§5.2). Update it if there's a security fix or a needed feature.
- [ ] Run `npm run test:security`. All must pass.
- [ ] Download a backup (§7).
- [ ] Renew or check the custom domain, and the email provider's domain verification.

---

## 4. Support dates (what to watch)

| Component | Current | Supported until | Where it's set | Action |
|---|---|---|---|---|
| **Node.js** (build on Netlify) | 24 LTS | **30 Apr 2028** | `netlify.toml` → `NODE_VERSION` | Move to the next even version (26) during 2027. §5.1 |
| Node.js (your computer) | 22+ | 22: 30 Apr 2027 · 24: 30 Apr 2028 | your install | Install the current LTS from nodejs.org |
| **supabase-js** (editor + function) | 2.120.0 (pinned) | no fixed date | `src/vendor/`, `supabase/functions/publish/index.ts` | Review yearly. §5.2 |
| **Supabase API keys** | publishable key (`sb_publishable_…`) | n/a | Netlify env `SUPABASE_PUBLISHABLE_KEY` | Legacy `anon` / `service_role` keys are being retired (end 2026 / early 2027). Never go back to them. |
| **Supabase database** (PostgreSQL) | managed by Supabase | Supabase emails before upgrades | Supabase dashboard | After an upgrade, run `npm run check`. |
| Supabase Edge runtime (Deno) | managed | n/a | n/a | Re-deploy `publish` if Supabase asks. |
| **Netlify build image** | managed | Netlify emails before changes | Netlify → Site settings → Build | Usually nothing to do; re-run a deploy after changes. |
| Fonts (Figtree, Young Serif) | self-hosted | never expire | `src/fonts/` | None. |
| Browsers | all modern browsers | n/a | n/a | None. Uses only long-standing web standards. |
| **Custom domain** (if used) | registrar | renewal date | registrar account | Turn on auto-renew. |
| **Email provider** (sign-in emails) | e.g. Resend | n/a | Supabase → Auth → SMTP | Keep the account and domain verification active. |

**Where to look up dates:** [nodejs.org/en/about/previous-releases](https://nodejs.org/en/about/previous-releases) · [endoflife.date/nodejs](https://endoflife.date/nodejs) · [Supabase changelog](https://supabase.com/changelog) · [Netlify changelog](https://www.netlify.com/changelog/).

---

## 5. How to upgrade safely

**Golden rule for every upgrade:** change one thing → `npm run build` → `npm run preview` → check → deploy → `npm run check -- https://YOUR-SITE`. If anything breaks, revert the commit and Netlify redeploys the previous version.

### 5.1 Node.js (build)
1. In `netlify.toml`, change `NODE_VERSION = "24"` to the new LTS (for example `"26"`).
2. In `package.json`, update `engines.node` if needed.
3. Commit and push. Netlify rebuilds; check the deploy log shows the new version.
4. In `tools/support-dates.json`, add the new version's end-of-life date.

> The build uses only built-in Node features, so major-version upgrades rarely need code changes.

### 5.2 supabase-js (only the owner editor uses it)
1. Check [the releases](https://github.com/supabase/supabase-js/releases) for security fixes or breaking changes in v2.
2. Get the new browser build:
   ```bash
   mkdir /tmp/sb && cd /tmp/sb && npm init -y && npm install @supabase/supabase-js@2
   cp node_modules/@supabase/supabase-js/dist/umd/supabase.js <project>/src/vendor/supabase-<version>.js
   ```
3. Delete the old file in `src/vendor/`, and update the file name in `src/admin.js` (search for `supabase-2.`).
4. In `supabase/functions/publish/index.ts`, update the version in the `npm:@supabase/supabase-js@…` import, then run `supabase functions deploy publish`.
5. Update `supabaseJs.pinned` and `pinnedOn` in `tools/support-dates.json`.
6. **Test:** sign in → edit → upload → History → Publish → Sign out everywhere.

### 5.3 Database changes
1. Add a **new** migration file in `supabase/migrations/`. Never edit one that has already run.
2. Run `npm run test:security` locally (add tests for anything new).
3. Apply it in the Supabase SQL editor (or `supabase db push`), then run `npm run check`.

### 5.4 Moving off legacy Supabase keys (if a project still uses them)
1. Supabase → Settings → API Keys → **Create new API keys** (safe: old keys keep working).
2. In Netlify, set `SUPABASE_PUBLISHABLE_KEY=sb_publishable_…` and delete `SUPABASE_ANON_KEY`. Redeploy.
3. Re-deploy the publish function (it reads the new keys automatically).
4. After a week of normal use, disable the legacy keys in Supabase.

---

## 6. Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Public site fine, but sign-in/save/publish fails | Supabase project **paused** (free plan) | Supabase dashboard → project → **Resume**. Data is kept, but the restore window is limited, so don't wait. |
| Sign-in email never arrives | Built-in Supabase email limits, or SMTP misconfigured | Set up custom SMTP (Supabase → Auth → SMTP); check spam. |
| Sign-in link says invalid/expired | Opened in a different browser, or older than 1 hour | Request a new link and open it in the **same** browser. |
| "That email isn't approved" | Email not in `site_admins` | SQL: `insert into site_admins (email) values ('…');` |
| Publish says the rebuild didn't start | Build hook URL wrong or deleted | Create a new hook in Netlify; `supabase secrets set DEPLOY_HOOK_URL=…`. |
| Netlify deploy fails: "Supabase answered 4xx/5xx" | Project paused, or key changed | Resume the project or fix `SUPABASE_PUBLISHABLE_KEY`. The old site stays live meanwhile. |
| Netlify deploy fails: "Couldn't download …" | An uploaded file was deleted from Storage but is still linked | Remove the item in the editor, or re-upload it, then Publish. |
| A document asks teachers to sign in | Google Drive sharing is restricted | Drive → Share → "Anyone with the link: Viewer". |
| "Changed elsewhere, reload" while editing | Edited in two tabs or devices | Reload, then redo the last change. |
| `npm run check` shows ❌ on security headers | Header config lost (for example after a host change) | Restore them from `netlify.toml` / `vercel.json`. |

---

## 7. Backups and recovery

- **Content history:** the last 200 versions, built in (editor → History → Restore → Publish).
- **Full backup** (yearly, or before big changes): in the Supabase SQL editor, run `select content from site_draft;`, then copy the result into `backups/content-YYYY-MM-DD.json` (keep it private).
- **Uploaded files:** each published build already contains copies in `dist/files/`. Netlify keeps previous deploys, which can be restored from Netlify → Deploys.
- **Restore everything from scratch:**
  1. Create a new Supabase project.
  2. Put the backup into the migration: `python3 tools/embed_seed.py . backups/content-YYYY-MM-DD.json`.
  3. Run the migration, then follow the README.

---

## 8. Emergencies

| Situation | Do this, in order |
|---|---|
| Someone else may have signed in | 1. Editor → Account → **Sign out everywhere**. 2. Secure the owner's email account (password + 2FA). 3. Check History; restore and publish if needed. 4. Check `site_admins` and Supabase → Auth → Users. |
| Unwanted content went live | History → restore the last good version → **Publish**. Or Netlify → Deploys → pick the previous deploy → **Publish deploy** (instant). |
| Build hook URL leaked | Delete it in Netlify, create a new one, update `DEPLOY_HOOK_URL`. |
| Supabase is down for a long time | Nothing to do for visitors: the site keeps working. Editing waits. |

---

## 9. Check log

| Date | Type (monthly / semester / yearly) | Result | Notes / actions | By |
|---|---|---|---|---|
| 2026-12-12 | Initial setup | ✅ | Node 24, supabase-js 2.120.0, publishable keys | — |
| | | | | |

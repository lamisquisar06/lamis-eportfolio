# Do later

> 🎯 **Why:** one list of everything still open, so nothing is forgotten. Tick an item `[x]` when it's done, and add new items at the bottom of the right section.

**Created:** 13 Dec 2026 · Site: https://lamis-eportfolio.netlify.app · Repo: `lamisquisar06/lamis-eportfolio`

Already done: Supabase set up (Parts 1–5), code on GitHub, Netlify site public and live with the current design.

---

## 1. Needed for editing to work (do first)

- [ ] **Turn the publish function's JWT switch OFF** — go-live doc Part 6
  > 🎯 Without it, **Publish** fails ("Invalid JWT"), because the project signs sessions with a newer key type.
  Supabase → **Edge Functions → publish → Settings** → "Verify JWT with legacy secret" → **OFF** → **Save changes**. ✔ It stays off after reloading.

- [ ] **Set the function's secrets** — go-live doc Part 11
  > 🎯 `DEPLOY_HOOK_URL` makes Publish rebuild the live site; `SITE_ORIGIN` lets only this site call the function.
  1. Netlify build hook: create it as in go-live doc Part 10.6 (if not done yet) and copy its URL.
  2. Supabase → **Edge Functions → Secrets** → add `DEPLOY_HOOK_URL` = that URL, and `SITE_ORIGIN` = `https://lamis-eportfolio.netlify.app`.

- [ ] **Allow sign-in links back to the site** — go-live doc Part 11
  > 🎯 Otherwise the sign-in email sends Lamis to the wrong address.
  Supabase → **Authentication → URL Configuration**: Site URL `https://lamis-eportfolio.netlify.app`, Redirect URL `https://lamis-eportfolio.netlify.app/admin/`.

- [ ] **Choose the sign-in email and create the owner user** — go-live doc Parts 7–8
  > 🎯 Only an allowed email with a login can edit.
  Quickest: use Lamis's Gmail (`lamis.quisar06@gmail.com`), which already receives Supabase's built-in emails (Part 7, Option A). The QU address works only after custom SMTP (below).
  ✔ `site_admins` has the email, and **Authentication → Users** has the same email.

- [ ] **Set up real email sending (custom SMTP)** — go-live doc Part 13
  > 🎯 Supabase's built-in email sends only **2 emails per hour** and only to members of the Supabase organization, so the QU address (`lq2504148@qu.edu.qa`) gets nothing until this is done. See `docs/04_Making_Changes.md` → "Email limits".

- [ ] **End-to-end test** — go-live doc Part 12
  > 🎯 Proves the whole chain works before handing it over.
  Sign in at `/admin/` → change one word → **Publish** → wait about a minute → the live site shows it → change it back → Publish.
  Then run `npm run check -- https://lamis-eportfolio.netlify.app` (with `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` set) and fix any ❌.

---

## 2. Content (in the editor, then Publish)

- [ ] **Add "What it is" labels to the files**
  > 🎯 Visitors see "Report" or "Essay" instead of "File" or "Google Doc".
  Suggested: Entrepreneurial Interview → Report · Global Citizenship → Essay · Practitioner Assignment → Assignment · Personal Manifesto → Manifesto · Pictures → Photo album · Interview Audio Recording → Audio recording.

- [ ] **Lamis reviews her own text**
  > 🎯 It's her assessed portfolio; she should approve what's public.
  Check the About text, the semester summary and headline. Her reflections weren't edited (including the long dashes); any change there is her choice.

- [x] **Decide about the "Interests" field** (15 Dec 2026: removed from the editor, with the unused profile photo field; any saved value is kept)
  > 🎯 The editor still has an Interests field, but the current design no longer shows it (the About text covers the same things).
  Either show it again (for example under the headline in the banner) or remove the field from the editor. Ask Claude to do either.

- [ ] **Optional: add a profile photo**
  > 🎯 A face helps teachers recognise the student. The design has space for it in the banner.
  Editor → **Edit profile** → photo. (Needs a small design tweak if used; ask Claude.)

---

## 3. Housekeeping

- [ ] **Decide whether the GitHub repo should stay public**
  > 🎯 The code has no secrets, but a public repo also shows the mockups and the starting content. Netlify works with a private repo too.
  GitHub → repo → **Settings → General → Danger zone → Change visibility**. If you make it private, check Netlify still builds (it usually does, through its GitHub app).

- [ ] **Remove files that don't belong in the repo** (optional)
  > 🎯 Less clutter for whoever maintains it next.
  `.vscode/` (editor settings) and `mockups.html` / `mockups-02.html` (design drafts). Keep the mockups somewhere else if you want them.

- [ ] **Fill in the record tables** — `DEPLOYMENT.md` and `docs/03_Go_Live_Honors.md` → "Record"
  > 🎯 The next person (or you, in a year) needs to know which accounts and names were used. No secrets in these tables.

---

## 4. Recurring (put in your calendar)

- [ ] **Monthly:** open the site and sign in once (keeps the free Supabase project from pausing after about 7 days idle — visitors are never affected, only editing). Checklist: `docs/01_Support.md`.
- [ ] **Every 3 months:** run `npm run check -- https://lamis-eportfolio.netlify.app`; make a backup (go-live doc, Later task J).
- [ ] **Once a year:** review support dates in `tools/support-dates.json` (Node, Supabase, Netlify) and the "Last reviewed" dates in the docs.

---

## 5. Later ideas (not needed now)

- Own domain (for example `lamisquisar.com`) — go-live doc, Later task E.
- Add the next semester when it starts — editor → semester dropdown → **+ Add semester** (see `docs/04_Making_Changes.md` → "Add or reorder semesters").
- Re-run a design review after a few semesters of real content (`/impeccable critique`).

---

## Done log

| Date | Item | By |
|---|---|---|
| 13 Dec 2026 | Supabase Parts 1–5, GitHub repo, Netlify site public | Farook + Claude |
| 13 Dec 2026 | New design live (banner, semester dropdown, Markdown editor, breadcrumbs) | Claude |

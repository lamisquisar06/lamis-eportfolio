# Reusing this for another site

The engine is generic: a static build, plus owner editing on Supabase with drafts, history, uploads and publish. Only four things are specific to this portfolio.

| Change | File | Notes |
|---|---|---|
| **Content shape** | `content.seed.json` | Any JSON object with `"version": 1`. Keep one document; it suits sites with up to a few hundred items. |
| **Server-side validation** | `site_content_valid()` in the migration | Make it match your shape. Missing keys must fail, so use `is distinct from`, not `<>`. Update `supabase/tests/security.sql` to match. |
| **Pages** | `src/render.js` | `route()` maps URLs to views, and each view is a function returning escaped HTML. `build.mjs` writes one file per view. |
| **Editor forms** | `src/admin.js` | `editProfile` / `editCourse` / `editRefl` / `editDoc` show the pattern: open a form, change `S`, `render()`, `save()`. |
| Design | `src/styles.css`, `src/fonts/` | Swap the fonts (keep them self-hosted) and the colour variables at the top. |

Leave these as they are; they hold the security model:
- the tables, `is_site_admin()`, the `SECURITY DEFINER` write functions and the storage policies in the migration
- the `publish` function
- `safeUrl` and `esc` in `render.js`, and the rule "every value goes through `esc()`"
- the CSP headers. If you add an outside service, add only its exact host to `connect-src` or `img-src`.

## Checklist for a new site
1. Copy the folder and change `content.seed.json`.
2. Update `site_content_valid()` and the tests, then run `bash supabase/tests/run-local.sh`.
3. Rewrite the views in `render.js` and the forms in `admin.js`.
4. Run `node build.mjs`, then preview `dist/` locally.
5. Follow the README setup (new Supabase project, allowlist, Netlify, build hook).

## When this pattern doesn't fit
- **Many editors, or roles:** add a `role` column to `site_admins`, plus MFA (`aal2`).
- **Thousands of items, or editors who often edit at the same time:** use a table per entity instead of one JSON document.
- **Content must appear the instant it's saved:** fetch at view time instead of building, which gives up the static benefits.

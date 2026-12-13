# Security model

## What we protect, and from whom

| Asset | Threat | Control |
|---|---|---|
| Public site | defacement, outage | Pre-built static files on a CDN. No server code or database calls at view time. |
| Content | edits by anyone but the owner | Supabase Auth plus an email allowlist checked **in the database** on every write |
| Drafts and history | being read before publishing | Private tables. Row-level security lets only allowlisted users read them, and the build reads only `site_published`. |
| Owner account | leaked link, stolen session | One-time email links (PKCE, expire in 1 h), 30-day session cap, "Sign out everywhere", sign-ups disabled |
| Visitors | injected scripts (XSS) | All content escaped, https-only links, CSP `script-src 'self'` with no inline scripts |
| Storage | uploads by others, leftover files | Writes allowed for admins only, MIME allowlist, 25 MB limit; unused files deleted with their item |

## Controls in detail

**Authentication.** Supabase Auth email links, using PKCE: the link only works in the browser that asked for it.
- `shouldCreateUser: false` and sign-ups switched off, so unknown emails can't create accounts.
- The sign-in page shows the same message for every email, so it can't be used to find out which emails are owners.
- Supabase rate-limits sign-in emails.

**Authorisation lives in the database, not the browser.**
- `is_site_admin()` checks the verified email in the JWT against `site_admins` and rejects anonymous sessions.
- Every write goes through a `SECURITY DEFINER` function: `save_draft`, `restore_revision` and `publish_site`. Each re-checks `is_site_admin()`, runs with `search_path = ''`, and is revoked from `anon` and `public`.
- No table has insert, update or delete policies, so direct table writes fail for everyone, admins included.
- The browser editor is only an interface: changing its code grants nothing.

**Integrity.**
- `site_content_valid()` is a CHECK on both content tables. It enforces the expected shape and https-only document links, and missing keys fail the check.
- Optimistic locking (`stale_write`): two devices can't overwrite each other's edits.
- Every save stores the previous version (the last 200), and any of them can be restored.
- Content is limited to 1 MB.

**Publish function.**
- Runs with the caller's own JWT and never uses a secret (or legacy service-role) key.
- The function verifies every token itself with `getClaims` (the new asymmetric signing keys, via JWKS). The platform's legacy-secret check is off, because it would reject tokens signed by the new keys. The database function then re-checks the allowlist.
- Only the configured site origin is allowed (CORS check plus an origin check).

**Build.** Uploaded files are copied into `dist/files/` and the pages point at the copies. A storage path with anything other than letters, digits, `.`, `-` or `_` (for example `..`) stops the build, as does a failed download or a file over 30 MB. Links are limited to `https://` or same-site paths (`/…`, never `//host` or `javascript:`).

**Browser hardening.**
- Headers: CSP (`default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`), HSTS, nosniff, Referrer-Policy, COOP and Permissions-Policy.
- Fonts and the Supabase library are served from the site itself, so the page loads no third-party scripts or fonts.
- Visitors never download the editor or the Supabase library. Those load only on `/admin/` or when a session exists.
- `/admin/` is `noindex`, `no-store`, and disallowed in `robots.txt`.

**Tested.**
- `supabase/tests/security.sql`: 29 checks covering anon, a signed-in stranger, an anonymous session using the owner's email, and the admin, including direct table writes, storage writes and malformed content.
- The browser editor was tested under the production CSP with no violations.

## Remaining risks, and why they're acceptable

- **The owner's inbox is the key.** Whoever controls that mailbox can sign in. Use a mailbox with two-factor authentication.
- **The session lives in localStorage**, which is the supabase-js default. Strict CSP and escaping make script injection unlikely. For multi-user or high-value sites, add Supabase MFA (TOTP) and require `aal2` in `is_site_admin()`.
- **Uploaded files are public by URL**, both in Storage and in the built site. That's needed for a public site. Don't upload anything private.
- **The 30-day cap is enforced in the browser.** For a hard server-side limit, set Supabase Auth session time-boxing (paid plans) or shorten the refresh-token lifetime.
- **The build hook URL is a secret.** If it leaks, someone can trigger extra rebuilds (an annoyance, not a breach). Rotate it in Netlify.
- **`style-src 'unsafe-inline'`** is needed for inline `style` attributes. Styles can't run scripts, so the risk is cosmetic.

## Routine
- Keep `site_admins` to the people who really need it. Removing a row revokes editing at once, even for open sessions.
- After any suspected leak, use **Account → Sign out everywhere** and check History.
- Before deploying changes, run `bash supabase/tests/run-local.sh`.

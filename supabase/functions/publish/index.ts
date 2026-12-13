// publish — copies the draft to the public table, then triggers a static rebuild.
// Auth: the caller's Supabase session (JWT), verified HERE with getClaims (works with the new
// asymmetric signing keys). Deploy with "Verify JWT with legacy secret" OFF (verify_jwt = false):
// the legacy check rejects tokens signed by the new keys. publish_site() then re-checks the
// caller's email against site_admins inside the database.
// The function never uses the service-role key: it acts with the caller's own rights.
// Secrets: DEPLOY_HOOK_URL (Netlify/Vercel build hook), SITE_ORIGIN (https://your-site, for CORS).
import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const ORIGIN = Deno.env.get("SITE_ORIGIN") ?? "";
// New API keys: SUPABASE_PUBLISHABLE_KEYS is a JSON object of named keys. Fall back to the legacy anon key.
function publishableKey(): string {
  try { const k = JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") ?? "{}"); if (k.default) return k.default; const first = Object.values(k)[0]; if (typeof first === "string") return first; } catch { /* fall through */ }
  return Deno.env.get("SUPABASE_ANON_KEY") ?? "";
}

const cors = (req: Request) => {
  const o = req.headers.get("origin") ?? "";
  const allowed = ORIGIN && o === ORIGIN ? o : ORIGIN || "null";
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
};
const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(req), "content-type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return json(req, { error: "method_not_allowed" }, 405);
  if (ORIGIN && req.headers.get("origin") && req.headers.get("origin") !== ORIGIN) return json(req, { error: "origin_not_allowed" }, 403);

  const auth = req.headers.get("Authorization") ?? "";
  if (!auth.startsWith("Bearer ")) return json(req, { error: "unauthorized" }, 401);

  const sb = createClient(Deno.env.get("SUPABASE_URL")!, publishableKey(), {
    global: { headers: { Authorization: auth } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  // getClaims verifies the token (asymmetric signing keys via JWKS; legacy tokens via Auth)
  const { data: c, error: ce } = await sb.auth.getClaims(auth.slice(7));
  if (ce || !c?.claims?.sub) return json(req, { error: "unauthorized" }, 401);

  const { data: publishedAt, error } = await sb.rpc("publish_site");
  if (error) return json(req, { error: error.message === "forbidden" ? "forbidden" : "publish_failed" }, error.message === "forbidden" ? 403 : 500);

  const hook = Deno.env.get("DEPLOY_HOOK_URL");
  if (!hook) return json(req, { ok: true, publishedAt, hook: false });
  try {
    const r = await fetch(hook, { method: "POST" });
    if (!r.ok) throw new Error(String(r.status));
  } catch {
    // Content is published in the database; the next publish will retry the rebuild.
    return json(req, { ok: true, publishedAt, hook: false, error: "deploy_hook_failed" }, 502);
  }
  return json(req, { ok: true, publishedAt, hook: true });
});

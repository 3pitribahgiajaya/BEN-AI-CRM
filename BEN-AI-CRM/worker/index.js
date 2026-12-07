const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  });
}
function b64url(bytes) {
  let s = "";
  bytes.forEach(b => s += String.fromCharCode(b));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function fromB64url(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), c => c.charCodeAt(0));
}
async function sign(payload, secret) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const body = b64url(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return body + "." + b64url(new Uint8Array(sig));
}
async function verify(token, secret) {
  if (!token || !token.includes(".")) return null;
  const [body, sig] = token.split(".");
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify("HMAC", key, fromB64url(sig), new TextEncoder().encode(body));
  if (!ok) return null;
  const p = JSON.parse(new TextDecoder().decode(fromB64url(body)));
  return p.exp > Date.now() ? p : null;
}
async function passwordHash(password, salt) {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: fromB64url(salt), iterations: 210000, hash: "SHA-256" }, material, 256);
  return b64url(new Uint8Array(bits));
}
async function currentUser(request, env) {
  const token = (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
  const p = await verify(token, env.SESSION_SECRET);
  if (!p) return null;
  return await env.DB.prepare("SELECT id, username, full_name, role, active FROM users WHERE id=? AND active=1").bind(p.sub).first();
}
async function body(request) {
  try { return await request.json(); } catch { return {}; }
}
export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
    const url = new URL(request.url);
    try {
      if (url.pathname === "/api/health" && request.method === "GET") {
        const row = await env.DB.prepare("SELECT 1 AS ok").first();
        return json({ ok: !!row, service: "BEN AI CRM API", database: "connected" });
      }
      if (url.pathname === "/api/auth/login" && request.method === "POST") {
        const b = await body(request);
        const username = String(b.username || "").trim();
        const password = String(b.password || "");
        if (!username || !password) return json({ error: "USERNAME_PASSWORD_REQUIRED" }, 400);
        const u = await env.DB.prepare("SELECT * FROM users WHERE username=? COLLATE NOCASE AND active=1").bind(username).first();
        if (!u || await passwordHash(password, u.password_salt) !== u.password_hash) return json({ error: "INVALID_CREDENTIALS" }, 401);
        const token = await sign({ sub: u.id, exp: Date.now() + 8 * 60 * 60 * 1000 }, env.SESSION_SECRET);
        await env.DB.prepare("INSERT INTO audit_logs(user_id,action) VALUES(?,?)").bind(u.id, "LOGIN").run();
        return json({ token, user: { id: u.id, username: u.username, name: u.full_name, role: u.role } });
      }
      if (url.pathname === "/api/me" && request.method === "GET") {
        const u = await currentUser(request, env);
        return u ? json({ id: u.id, username: u.username, name: u.full_name, role: u.role }) : json({ error: "UNAUTHORIZED" }, 401);
      }
      if (url.pathname === "/api/state" && request.method === "GET") {
        const u = await currentUser(request, env);
        if (!u) return json({ error: "UNAUTHORIZED" }, 401);
        const row = await env.DB.prepare("SELECT payload,version,updated_at FROM crm_state WHERE id=1").first();
        return json({ ok: true, payload: JSON.parse(row.payload), version: row.version, updatedAt: row.updated_at });
      }
      if (url.pathname === "/api/state" && request.method === "PUT") {
        const u = await currentUser(request, env);
        if (!u) return json({ error: "UNAUTHORIZED" }, 401);
        const b = await body(request);
        if (!b.payload || typeof b.payload !== "object" || Array.isArray(b.payload)) return json({ error: "INVALID_PAYLOAD" }, 400);
        const serialized = JSON.stringify(b.payload);
        if (new TextEncoder().encode(serialized).length > 4 * 1024 * 1024) return json({ error: "PAYLOAD_TOO_LARGE" }, 413);
        const row = await env.DB.prepare("SELECT version FROM crm_state WHERE id=1").first();
        if (Number(row.version) !== Number(b.expectedVersion)) return json({ error: "VERSION_CONFLICT", currentVersion: row.version }, 409);
        const next = Number(row.version) + 1;
        const result = await env.DB.prepare("UPDATE crm_state SET payload=?,version=?,updated_by=?,updated_at=CURRENT_TIMESTAMP WHERE id=1 AND version=?")
          .bind(serialized, next, u.id, row.version).run();
        if (!result.meta.changes) return json({ error: "VERSION_CONFLICT" }, 409);
        await env.DB.prepare("INSERT INTO audit_logs(user_id,action,details) VALUES(?,?,?)")
          .bind(u.id, "CRM_STATE_UPDATED", JSON.stringify({ version: next })).run();
        return json({ ok: true, version: next });
      }
      return json({ error: "NOT_FOUND" }, 404);
    } catch (e) {
      return json({ error: "INTERNAL_ERROR", message: "Request failed" }, 500);
    }
  }
};

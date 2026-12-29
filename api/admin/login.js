// POST /api/admin/login { password } -> httpOnly session cookie.
// Password is the ADMIN_PASSWORD Vercel env var, set by the owner.
import { adminConfigured, checkPassword, makeSession, sessionCookie, loginRateLimited, loginReset } from "../_auth.js";
import { hashId, clientIp } from "../_store.js";

export default async function handler(req, res) {
  if (req.method === "GET") {
    return res.status(200).json({ ok: true, configured: adminConfigured() });
  }
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Method not allowed" });
  if (!adminConfigured()) {
    return res.status(503).json({
      ok: false, code: "admin_not_configured",
      error: "Set ADMIN_PASSWORD in Vercel (bookmycallai → Settings → Environment Variables → Production), then redeploy."
    });
  }
  const key = hashId(clientIp(req));
  if (loginRateLimited(key)) {
    return res.status(429).json({ ok: false, error: "Too many attempts. Wait 15 minutes and try again." });
  }
  let b = req.body || {};
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = {}; } }
  if (!checkPassword(b.password)) {
    return res.status(401).json({ ok: false, error: "Wrong password." });
  }
  loginReset(key);
  res.setHeader("Set-Cookie", sessionCookie(makeSession(), 12 * 60 * 60));
  return res.status(200).json({ ok: true });
}

// BookMyCall AI — owner admin auth. Password lives ONLY in the
// ADMIN_PASSWORD Vercel env var (set by the owner in Vercel settings).
// No default password: without the env var, admin APIs return 503.
import crypto from "node:crypto";

export const COOKIE = "bmc_admin";
const TTL_MS = 12 * 60 * 60 * 1000;

export function adminConfigured() {
  return Boolean(process.env.ADMIN_PASSWORD);
}

function sign(payload) {
  return crypto.createHmac("sha256", process.env.ADMIN_PASSWORD || "")
    .update(payload).digest("hex");
}

export function makeSession() {
  const exp = String(Date.now() + TTL_MS);
  return `${exp}.${sign(exp)}`;
}

export function sessionCookie(value, maxAgeSec) {
  return `${COOKIE}=${value}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${maxAgeSec}`;
}

export function checkPassword(candidate) {
  const expected = process.env.ADMIN_PASSWORD || "";
  const a = Buffer.from(String(candidate || ""));
  const b = Buffer.from(expected);
  if (!expected || a.length !== b.length) {
    // still do a compare to blunt timing probing
    crypto.timingSafeEqual(Buffer.alloc(32), Buffer.alloc(32));
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

export function isAuthed(req) {
  if (!adminConfigured()) return false;
  const raw = req.headers.cookie || "";
  const m = raw.match(new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`));
  if (!m) return false;
  const [exp, sig] = decodeURIComponent(m[1]).split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const expected = sign(exp);
  const a = Buffer.from(sig), b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// Basic in-memory rate limit for login attempts (per hashed IP).
const attempts = globalThis.__bmcLoginAttempts || (globalThis.__bmcLoginAttempts = new Map());
export function loginRateLimited(key) {
  const now = Date.now();
  const rec = attempts.get(key) || { count: 0, first: now };
  if (now - rec.first > 15 * 60 * 1000) { rec.count = 0; rec.first = now; }
  rec.count += 1;
  attempts.set(key, rec);
  return rec.count > 8;
}
export function loginReset(key) { attempts.delete(key); }

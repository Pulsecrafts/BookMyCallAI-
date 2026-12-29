// BookMyCall AI — owner-dashboard event store (visits + leads).
// Durable store: private Vercel Blob (BLOB_READ_WRITE_TOKEN, set automatically
// when the store is connected to the project). One small JSON blob per event
// under data/visits/ and data/leads/ — no SDK dependency, raw REST API.
// Fallback: in-memory arrays (reset on cold start/redeploy) when no Blob
// token is configured, so local/dev still works. Optional VISIT_WEBHOOK_URL /
// LEAD_WEBHOOK_URL forwarding is handled by the callers.
import crypto from "node:crypto";

const BLOB_API = "https://blob.vercel-storage.com";
const mem = globalThis.__bmcAdminMem || (globalThis.__bmcAdminMem = { visits: [], leads: [], bookings: [] });
const MAX_MEM = 2000;

export function blobConfigured() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}
export function storeMode() {
  return blobConfigured() ? "vercel-blob-private" : "in-memory";
}

function blobHeaders(extra = {}) {
  return {
    Authorization: `Bearer ${process.env.BLOB_READ_WRITE_TOKEN}`,
    "x-api-version": "10",
    ...extra
  };
}

async function blobPut(pathname, obj) {
  const res = await fetch(`${BLOB_API}/?pathname=${encodeURIComponent(pathname)}`, {
    method: "PUT",
    headers: blobHeaders({
      "x-vercel-blob-access": "private",
      "x-content-type": "application/json",
      "x-add-random-suffix": "0",
      "x-allow-overwrite": "1",
      "x-cache-control-max-age": "60"
    }),
    body: JSON.stringify(obj)
  });
  if (!res.ok) throw new Error(`blob put ${res.status}`);
  return res.json().catch(() => ({}));
}

async function blobList(prefix, max = 5000) {
  const blobs = [];
  let cursor;
  while (blobs.length < max) {
    const qs = new URLSearchParams({ prefix, limit: "1000" });
    if (cursor) qs.set("cursor", cursor);
    const res = await fetch(`${BLOB_API}/?${qs}`, { headers: blobHeaders() });
    if (!res.ok) throw new Error(`blob list ${res.status}`);
    const data = await res.json();
    blobs.push(...(data.blobs || []));
    if (!data.hasMore || !data.cursor) break;
    cursor = data.cursor;
  }
  return blobs.slice(0, max);
}

async function blobRead(url) {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${process.env.BLOB_READ_WRITE_TOKEN}` } });
  if (!res.ok) return null;
  return res.json().catch(() => null);
}

function eventPath(kind, at) {
  const d = new Date(at || Date.now());
  const day = d.toISOString().slice(0, 10);
  const rand = crypto.randomBytes(6).toString("hex");
  return `data/${kind}/${day}/${d.getTime()}-${rand}.json`;
}

export async function saveEvent(kind, obj) {
  // kind: "visits" | "leads" | "bookings"
  if (blobConfigured()) {
    await blobPut(eventPath(kind, obj.at || obj.submittedAt), obj);
    return { stored: "blob" };
  }
  (mem[kind] = mem[kind] || []).push(obj);
  if (mem[kind].length > MAX_MEM) mem[kind].splice(0, mem[kind].length - MAX_MEM);
  return { stored: "memory" };
}

export async function loadEvents(kind, max = 5000) {
  if (!blobConfigured()) return [...(mem[kind] || [])];
  const blobs = await blobList(`data/${kind}/`, max);
  const out = [];
  const batch = 25;
  for (let i = 0; i < blobs.length; i += batch) {
    const rows = await Promise.all(blobs.slice(i, i + batch).map(b => blobRead(b.url)));
    for (const r of rows) if (r) out.push(r);
  }
  return out;
}

// Hashed visitor id — raw IPs are never stored.
export function hashId(value) {
  const salt = process.env.VISITOR_SALT || process.env.ADMIN_PASSWORD || "bookmycall";
  return crypto.createHash("sha256").update(`${salt}:${value || ""}`).digest("hex").slice(0, 16);
}

export function clientIp(req) {
  return (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "";
}

export function geoOf(req) {
  const dec = v => { try { return v ? decodeURIComponent(v) : null; } catch { return v || null; } };
  return {
    city: dec(req.headers["x-vercel-ip-city"]),
    region: dec(req.headers["x-vercel-ip-country-region"]),
    country: req.headers["x-vercel-ip-country"] || null
  };
}

export function deviceOf(ua = "") {
  const s = String(ua);
  const device = /iPad|Tablet/i.test(s) ? "Tablet"
    : /Mobi|Android|iPhone/i.test(s) ? "Mobile" : "Desktop";
  const browser = /Edg\//.test(s) ? "Edge"
    : /OPR\/|Opera/.test(s) ? "Opera"
    : /Chrome\//.test(s) ? "Chrome"
    : /Firefox\//.test(s) ? "Firefox"
    : /Safari\//.test(s) ? "Safari" : "Other";
  const os = /Windows/.test(s) ? "Windows"
    : /iPhone|iPad|iOS/.test(s) ? "iOS"
    : /Android/.test(s) ? "Android"
    : /Mac OS/.test(s) ? "macOS"
    : /Linux/.test(s) ? "Linux" : "Other";
  return { device, browser, os };
}

// Generic private records (calendar tokens encrypted by caller, workspace
// booking-link settings). Stored as single JSON blobs under data/records/.
const memRecords = globalThis.__bmcRecords || (globalThis.__bmcRecords = {});
export async function saveRecord(name, obj) {
  if (blobConfigured()) { await blobPut(`data/records/${name}.json`, obj); return { stored: "blob" }; }
  memRecords[name] = obj; return { stored: "memory" };
}
export async function loadRecord(name) {
  if (!blobConfigured()) return memRecords[name] || null;
  const blobs = await blobList(`data/records/${name}.json`, 5);
  const hit = blobs.find(b => b.pathname === `data/records/${name}.json`) || blobs[0];
  return hit ? blobRead(hit.url) : null;
}
export async function deleteRecord(name) {
  if (!blobConfigured()) { delete memRecords[name]; return; }
  const blobs = await blobList(`data/records/${name}.json`, 5);
  for (const b of blobs) {
    await fetch(`${BLOB_API}/delete`, {
      method: "POST", headers: blobHeaders({ "content-type": "application/json" }),
      body: JSON.stringify({ urls: [b.url] })
    }).catch(() => {});
  }
}

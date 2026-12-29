// BookMyCall AI — calendar booking engine (Google Calendar + fallback).
// Google OAuth activates when GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET are set
// in Vercel Production. Until then bookings are stored as "pending_calendar"
// with an .ics file — never claimed to be on the customer's calendar.
// Tokens are AES-256-GCM encrypted with CALENDAR_TOKEN_KEY before storage in
// the private Blob store; tokens never reach the browser or admin UI.
import crypto from "node:crypto";
import { saveRecord, loadRecord, deleteRecord, saveEvent, loadEvents, hashId } from "./_store.js";

export const clean = (v, max = 300) => String(v ?? "").trim().slice(0, max);
export const googleConfigured = () =>
  Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const REDIRECT_URI = "https://bookmycall.pulsecrafts.com/api/calendar/callback";
export const SCOPES = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.freebusy"
].join(" ");

const wsKey = workspaceId => hashId("ws:" + clean(workspaceId, 128));
const tokenRecord = workspaceId => `calendar-${wsKey(workspaceId)}`;
const settingsRecord = workspaceId => `workspace-${wsKey(workspaceId)}`;

function encKey() {
  const secret = process.env.CALENDAR_TOKEN_KEY || process.env.ADMIN_PASSWORD ||
    process.env.BLOB_READ_WRITE_TOKEN || "bookmycall-dev-only";
  return crypto.createHash("sha256").update(secret).digest();
}
export function encrypt(obj) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encKey(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(obj), "utf8"), cipher.final()]);
  return { iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), data: data.toString("base64") };
}
export function decrypt(enc) {
  const decipher = crypto.createDecipheriv("aes-256-gcm", encKey(), Buffer.from(enc.iv, "base64"));
  decipher.setAuthTag(Buffer.from(enc.tag, "base64"));
  return JSON.parse(Buffer.concat([decipher.update(Buffer.from(enc.data, "base64")), decipher.final()]).toString("utf8"));
}
export function signState(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", encKey()).update(body).digest("base64url");
  return `${body}.${sig}`;
}
export function verifyState(state) {
  const [body, sig] = String(state || "").split(".");
  if (!body || !sig) return null;
  const expected = crypto.createHmac("sha256", encKey()).update(body).digest("base64url");
  const a = Buffer.from(sig), b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  if (!payload.exp || payload.exp < Date.now()) return null;
  return payload;
}

export async function saveTokens(workspaceId, tokens) {
  await saveRecord(tokenRecord(workspaceId), {
    workspaceHash: wsKey(workspaceId), updatedAt: new Date().toISOString(),
    enc: encrypt(tokens)
  });
}
export async function loadTokens(workspaceId) {
  const rec = await loadRecord(tokenRecord(workspaceId)).catch(() => null);
  if (!rec?.enc) return null;
  try { return decrypt(rec.enc); } catch { return null; }
}
export async function deleteTokens(workspaceId) {
  await deleteRecord(tokenRecord(workspaceId));
}
export async function saveSettings(workspaceId, settings) {
  const prev = await loadSettings(workspaceId);
  const next = { ...prev, ...settings, updatedAt: new Date().toISOString() };
  await saveRecord(settingsRecord(workspaceId), next);
  return next;
}
export async function loadSettings(workspaceId) {
  return (await loadRecord(settingsRecord(workspaceId)).catch(() => null)) || {};
}

async function googleFetch(tokens, url, options = {}) {
  let access = tokens.access_token;
  const call = tok => fetch(url, {
    ...options,
    headers: { Authorization: `Bearer ${tok}`, "Content-Type": "application/json", ...(options.headers || {}) }
  });
  let res = await call(access);
  if (res.status === 401 && tokens.refresh_token) {
    const refresh = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        refresh_token: tokens.refresh_token, grant_type: "refresh_token"
      })
    });
    const data = await refresh.json().catch(() => ({}));
    if (data.access_token) {
      access = data.access_token;
      tokens.access_token = access;
      tokens.expires_at = Date.now() + (data.expires_in || 3600) * 1000;
      if (tokens.workspaceId) await saveTokens(tokens.workspaceId, tokens);
      res = await call(access);
    }
  }
  return res;
}

export async function googleBusy(tokens, timeMin, timeMax, timeZone) {
  const res = await googleFetch(tokens, "https://www.googleapis.com/calendar/v3/freeBusy", {
    method: "POST",
    body: JSON.stringify({ timeMin, timeMax, timeZone, items: [{ id: tokens.calendarId || "primary" }] })
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `Google freeBusy ${res.status}`);
  const cal = data.calendars?.[tokens.calendarId || "primary"] || {};
  return (cal.busy || []).map(b => ({ start: b.start, end: b.end }));
}

export async function googleCreateEvent(tokens, booking) {
  const calId = encodeURIComponent(tokens.calendarId || "primary");
  const res = await googleFetch(tokens,
    `https://www.googleapis.com/calendar/v3/calendars/${calId}/events?sendUpdates=all`, {
      method: "POST",
      body: JSON.stringify({
        summary: `${booking.service} — ${booking.name}`,
        description: [
          `Booked by BookMyCall AI (Mia)${booking.emergency ? " — EMERGENCY" : ""}`,
          `Caller: ${booking.name}`, `Phone: ${booking.phone}`,
          booking.email ? `Email: ${booking.email}` : null,
          `Service: ${booking.service}`,
          booking.address ? `Address: ${booking.address}` : null,
          booking.notes ? `Notes: ${booking.notes}` : null,
          `Booking ID: ${booking.id}`
        ].filter(Boolean).join("\n"),
        start: { dateTime: booking.start, timeZone: booking.timezone },
        end: { dateTime: booking.end, timeZone: booking.timezone },
        attendees: booking.email ? [{ email: booking.email, displayName: booking.name }] : [],
        location: booking.address || undefined
      })
    });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `Google event ${res.status}`);
  return { eventId: data.id, eventLink: data.htmlLink || null };
}

export async function googleDeleteEvent(tokens, eventId) {
  const calId = encodeURIComponent(tokens.calendarId || "primary");
  await googleFetch(tokens,
    `https://www.googleapis.com/calendar/v3/calendars/${calId}/events/${encodeURIComponent(eventId)}?sendUpdates=all`,
    { method: "DELETE" }).catch(() => {});
}

// Working hours: { mon:[8,18], ... } local hours in the booking timezone.
// Slot generation works in UTC offsets via Intl — good enough for founding
// pilot; Google free/busy is the authority when a calendar is connected.
export const DEFAULT_HOURS = { 0: null, 1: [8, 18], 2: [8, 18], 3: [8, 18], 4: [8, 18], 5: [8, 18], 6: [9, 14] };

export function overlaps(aStart, aEnd, bStart, bEnd) {
  return new Date(aStart) < new Date(bEnd) && new Date(bStart) < new Date(aEnd);
}

export async function loadBookings(workspaceId) {
  const rows = await loadEvents("bookings").catch(() => []);
  const byId = new Map();
  for (const r of rows) {
    if (!r.id) continue;
    if (workspaceId && r.workspaceHash !== wsKey(workspaceId)) continue;
    const prev = byId.get(r.id);
    if (!prev || (r.updatedAt || r.createdAt || "") > (prev.updatedAt || prev.createdAt || "")) byId.set(r.id, r);
  }
  return [...byId.values()].sort((a, b) => (a.start || "").localeCompare(b.start || ""));
}

export async function saveBooking(booking) {
  booking.workspaceHash = wsKey(booking.workspaceId || "demo");
  await saveEvent("bookings", booking);
  return booking;
}

export function makeIcs(booking) {
  const fmt = iso => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = v => String(v || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//BookMyCall AI//Booking//EN",
    "BEGIN:VEVENT", `UID:${booking.id}@bookmycall.pulsecrafts.com`,
    `DTSTAMP:${fmt(new Date().toISOString())}`,
    `DTSTART:${fmt(booking.start)}`, `DTEND:${fmt(booking.end)}`,
    `SUMMARY:${esc(booking.service)} — ${esc(booking.name)}`,
    `DESCRIPTION:${esc(`Caller ${booking.name} ${booking.phone}. ${booking.notes || ""} Booked via BookMyCall AI.`)}`,
    booking.address ? `LOCATION:${esc(booking.address)}` : null,
    "END:VEVENT", "END:VCALENDAR"].filter(Boolean).join("\r\n");
}

export function publicBooking(b) {
  if (!b) return null;
  const { workspaceHash, ...rest } = b;
  return rest;
}

// Convert a wall-clock time in an IANA timezone to a UTC Date.
export function zonedToUtc(year, month, day, hour, minute, timeZone) {
  const guess = new Date(Date.UTC(year, month - 1, day, hour, minute));
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit"
  }).formatToParts(guess).reduce((o, p) => (o[p.type] = p.value, o), {});
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return new Date(guess.getTime() - (asUtc - guess.getTime()));
}

export async function nextSlots({ workspaceId, days = 7, durationMin = 60, bufferMin = 30,
  timeZone = "America/Chicago", hours = DEFAULT_HOURS, limit = 12 }) {
  const now = new Date();
  const horizon = new Date(now.getTime() + days * 864e5);
  const existing = (await loadBookings(workspaceId))
    .filter(b => ["booked", "pending_calendar"].includes(b.status));
  let busy = existing.map(b => ({ start: b.start, end: b.end }));
  let googleConnected = false;
  if (workspaceId && googleConfigured()) {
    const tokens = await loadTokens(workspaceId);
    if (tokens) {
      googleConnected = true;
      try {
        busy = busy.concat(await googleBusy(tokens, now.toISOString(), horizon.toISOString(), timeZone));
      } catch { /* fall back to stored bookings */ }
    }
  }
  const slots = [];
  for (let d = 0; d < days && slots.length < limit; d++) {
    const day = new Date(now.getTime() + d * 864e5);
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone, weekday: "short", year: "numeric", month: "2-digit", day: "2-digit"
    }).formatToParts(day).reduce((o, p) => (o[p.type] = p.value, o), {});
    const dow = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(parts.weekday);
    const range = hours[dow];
    if (!range) continue;
    for (let mins = range[0] * 60; mins + durationMin <= range[1] * 60 && slots.length < limit; mins += 30) {
      const start = zonedToUtc(+parts.year, +parts.month, +parts.day, Math.floor(mins / 60), mins % 60, timeZone);
      const end = new Date(start.getTime() + durationMin * 60000);
      if (start <= now) continue;
      const bufStart = new Date(start.getTime() - bufferMin * 60000);
      const bufEnd = new Date(end.getTime() + bufferMin * 60000);
      if (busy.some(b => overlaps(bufStart, bufEnd, b.start, b.end))) continue;
      slots.push({ start: start.toISOString(), end: end.toISOString() });
    }
  }
  return { slots, googleConnected };
}

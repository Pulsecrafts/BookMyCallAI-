// BookMyCall AI — calendar API (single serverless function; Vercel Hobby
// 12-function limit). vercel.json rewrites /api/calendar/:action here.
// Actions: connect, callback, status, disconnect, link, availability,
// book, manage, bookings. Logic in _calendar.js; tokens encrypted in Blob.
import crypto from "node:crypto";
import {
  clean, googleConfigured, REDIRECT_URI, SCOPES, signState, verifyState,
  saveTokens, loadTokens, deleteTokens, saveSettings, loadSettings,
  googleBusy, googleCreateEvent, googleDeleteEvent, loadBookings,
  saveBooking, makeIcs, overlaps, nextSlots, publicBooking
} from "./_calendar.js";

const bodyOf = req => {
  let b = req.body || {};
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = {}; } }
  return b;
};
const redirect = (res, location) => { res.writeHead(302, { Location: location }); return res.end(); };

async function connect(req, res) {
  const workspace = clean(req.query?.workspace, 128);
  const returnTo = ["agent.html", "onboarding.html", "settings.html"].includes(req.query?.returnTo)
    ? req.query.returnTo : "agent.html";
  if (!googleConfigured()) {
    if ((req.headers.accept || "").includes("application/json")) {
      return res.status(200).json({
        ok: false, code: "google_setup_needed", connected: false,
        message: "Google Calendar connection is being enabled by the BookMyCall AI team. Use a Cal.com/Calendly link meanwhile — bookings are captured and held as pending."
      });
    }
    return redirect(res, `/${returnTo}?calendar=setup-needed`);
  }
  if (!workspace) return res.status(400).json({ ok: false, error: "workspace required" });
  const state = signState({ workspace, returnTo, exp: Date.now() + 15 * 60 * 1000 });
  return redirect(res, "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID, redirect_uri: REDIRECT_URI,
    response_type: "code", scope: SCOPES, access_type: "offline",
    prompt: "consent", state
  }));
}

async function callback(req, res) {
  if (!googleConfigured()) return redirect(res, "/agent.html?calendar=setup-needed");
  const payload = verifyState(req.query?.state);
  if (!payload) return redirect(res, "/agent.html?calendar=error");
  const page = payload.returnTo || "agent.html";
  if (req.query?.error || !req.query?.code) return redirect(res, `/${page}?calendar=cancelled`);
  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code: clean(req.query.code, 512),
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: REDIRECT_URI, grant_type: "authorization_code"
      })
    });
    const tokens = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokens.access_token) return redirect(res, `/${page}?calendar=error`);
    await saveTokens(payload.workspace, {
      workspaceId: payload.workspace, access_token: tokens.access_token,
      refresh_token: tokens.refresh_token || null,
      expires_at: Date.now() + (tokens.expires_in || 3600) * 1000,
      scope: tokens.scope || null, calendarId: "primary",
      connectedAt: new Date().toISOString()
    });
    return redirect(res, `/${page}?calendar=connected`);
  } catch (err) {
    console.error("calendar callback failed", String(err));
    return redirect(res, `/${page}?calendar=error`);
  }
}

async function status(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const workspace = clean(req.query?.workspace, 128);
  const [tokens, settings] = await Promise.all([
    workspace ? loadTokens(workspace) : null,
    workspace ? loadSettings(workspace) : {}
  ]);
  return res.status(200).json({
    ok: true, googleConfigured: googleConfigured(),
    googleConnected: Boolean(tokens), connectedAt: tokens?.connectedAt || null,
    bookingLink: settings.bookingLink || null, outlook: "roadmap"
  });
}

async function disconnect(req, res) {
  const workspace = clean(bodyOf(req).workspace, 128);
  if (!workspace) return res.status(400).json({ ok: false, error: "workspace required" });
  const tokens = await loadTokens(workspace);
  if (tokens?.refresh_token || tokens?.access_token) {
    await fetch("https://oauth2.googleapis.com/revoke", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token: tokens.refresh_token || tokens.access_token })
    }).catch(() => {});
  }
  await deleteTokens(workspace);
  return res.status(200).json({ ok: true, disconnected: true });
}

async function link(req, res) {
  const b = bodyOf(req);
  const workspace = clean(b.workspace, 128), bookingLink = clean(b.bookingLink, 300);
  if (!workspace) return res.status(400).json({ ok: false, error: "workspace required" });
  if (bookingLink && !/^https:\/\/(cal\.com|calendly\.com|app\.cal\.com)\//i.test(bookingLink)) {
    return res.status(400).json({ ok: false, error: "Use a https://cal.com or https://calendly.com booking link." });
  }
  const settings = await saveSettings(workspace, { bookingLink: bookingLink || null });
  return res.status(200).json({ ok: true, bookingLink: settings.bookingLink });
}

async function availability(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const q = req.query || {};
  const { slots, googleConnected } = await nextSlots({
    workspaceId: clean(q.workspace, 128) || "demo",
    days: Math.min(14, Math.max(1, Number(q.days) || 7)),
    durationMin: Math.min(480, Math.max(15, Number(q.durationMin) || 60)),
    bufferMin: Math.min(120, Math.max(0, Number(q.bufferMin ?? 30))),
    timeZone: clean(q.timezone, 60) || "America/Chicago",
    limit: Math.min(30, Math.max(1, Number(q.limit) || 12))
  });
  return res.status(200).json({
    ok: true, googleConnected,
    note: googleConnected
      ? "Slots checked against the connected Google Calendar."
      : "Slots from working hours + captured bookings. Google Calendar not connected yet — final confirmation happens in setup.",
    slots
  });
}

async function book(req, res) {
  const b = bodyOf(req);
  const workspaceId = clean(b.workspaceId, 128) || "demo";
  const name = clean(b.name, 120), phone = clean(b.phone, 40);
  const service = clean(b.service, 160) || "Appointment";
  const start = new Date(b.start || "");
  const durationMin = Math.min(480, Math.max(15, Number(b.durationMin) || 60));
  const timezone = clean(b.timezone, 60) || "America/Chicago";
  if (!name || !phone) return res.status(400).json({ ok: false, error: "Caller name and phone are required." });
  if (Number.isNaN(start.getTime())) return res.status(400).json({ ok: false, error: "A valid start date/time is required." });
  if (start.getTime() < Date.now() - 5 * 60000 && !b.emergency) {
    return res.status(400).json({ ok: false, error: "Start time is in the past." });
  }
  const end = new Date(start.getTime() + durationMin * 60000);
  const existing = (await loadBookings(workspaceId))
    .filter(x => ["booked", "pending_calendar"].includes(x.status));
  let busy = existing.map(x => ({ start: x.start, end: x.end }));
  const tokens = googleConfigured() ? await loadTokens(workspaceId) : null;
  if (tokens) {
    try {
      busy = busy.concat(await googleBusy(tokens,
        new Date(start.getTime() - 864e5).toISOString(),
        new Date(end.getTime() + 864e5).toISOString(), timezone));
    } catch { /* stored-booking guard still applies */ }
  }
  if (busy.some(x => overlaps(start, end, x.start, x.end))) {
    const { slots } = await nextSlots({ workspaceId, durationMin, timeZone: timezone, limit: 5 })
      .catch(() => ({ slots: [] }));
    return res.status(409).json({
      ok: false, code: "slot_taken",
      error: "That time is already booked. Offer one of the alternative slots.",
      alternatives: slots
    });
  }
  const booking = {
    id: "bk_" + crypto.randomBytes(8).toString("hex"),
    workspaceId, demo: Boolean(b.demo), name, phone,
    email: clean(b.email, 160) || null, service,
    start: start.toISOString(), end: end.toISOString(), durationMin, timezone,
    address: clean(b.address, 300) || null, notes: clean(b.notes, 1000) || null,
    emergency: Boolean(b.emergency), status: "pending_calendar",
    eventId: null, eventLink: null,
    createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
  };
  if (tokens && !booking.demo) {
    try {
      const ev = await googleCreateEvent(tokens, booking);
      booking.status = "booked"; booking.eventId = ev.eventId; booking.eventLink = ev.eventLink;
    } catch (err) {
      console.error("google event failed", String(err));
      booking.calendarError = "Google event creation failed; held as pending.";
    }
  }
  await saveBooking(booking);
  const settings = await loadSettings(workspaceId).catch(() => ({}));
  return res.status(200).json({
    ok: true, booking: publicBooking(booking),
    confirmation: booking.status === "booked"
      ? `Booked on the customer's Google Calendar for ${booking.start} (${timezone}).`
      : "Booking captured and held as pending calendar — add the .ics file or connect Google Calendar to place it directly. Not yet on the customer's calendar.",
    ics: makeIcs(booking), bookingLink: settings.bookingLink || null
  });
}

async function manage(req, res) {
  const b = bodyOf(req);
  const workspaceId = clean(b.workspaceId, 128) || "demo";
  const booking = (await loadBookings(workspaceId)).find(x => x.id === clean(b.bookingId, 64));
  if (!booking) return res.status(404).json({ ok: false, error: "Booking not found." });
  const tokens = googleConfigured() ? await loadTokens(workspaceId) : null;
  if (b.action === "cancel") {
    if (tokens && booking.eventId) await googleDeleteEvent(tokens, booking.eventId);
    booking.status = "cancelled"; booking.updatedAt = new Date().toISOString();
    await saveBooking(booking);
    return res.status(200).json({ ok: true, booking: publicBooking(booking) });
  }
  if (b.action === "reschedule") {
    const start = new Date(b.newStart || "");
    if (Number.isNaN(start.getTime())) return res.status(400).json({ ok: false, error: "Valid newStart required." });
    const end = new Date(start.getTime() + (booking.durationMin || 60) * 60000);
    const clash = (await loadBookings(workspaceId))
      .filter(x => x.id !== booking.id && ["booked", "pending_calendar"].includes(x.status))
      .some(x => overlaps(start, end, x.start, x.end));
    if (clash) return res.status(409).json({ ok: false, code: "slot_taken", error: "That time is already booked." });
    if (tokens && booking.eventId) await googleDeleteEvent(tokens, booking.eventId);
    booking.start = start.toISOString(); booking.end = end.toISOString();
    booking.eventId = null; booking.eventLink = null; booking.status = "pending_calendar";
    if (tokens && !booking.demo) {
      try {
        const ev = await googleCreateEvent(tokens, booking);
        booking.status = "booked"; booking.eventId = ev.eventId; booking.eventLink = ev.eventLink;
      } catch { /* held pending */ }
    }
    booking.updatedAt = new Date().toISOString();
    await saveBooking(booking);
    return res.status(200).json({ ok: true, booking: publicBooking(booking) });
  }
  return res.status(400).json({ ok: false, error: "action must be cancel or reschedule." });
}

async function bookings(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const workspace = clean(req.query?.workspace, 128);
  if (!workspace) return res.status(400).json({ ok: false, error: "workspace required" });
  return res.status(200).json({
    ok: true, bookings: (await loadBookings(workspace)).map(publicBooking)
  });
}

const ACTIONS = { connect, callback, status, disconnect, link, availability, book, manage, bookings };
const POST_ONLY = new Set(["disconnect", "link", "book", "manage"]);

export default async function handler(req, res) {
  const action = clean(req.query?.action, 40);
  const fn = ACTIONS[action];
  if (!fn) return res.status(404).json({ ok: false, error: "Unknown calendar action." });
  if (POST_ONLY.has(action) && req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }
  try { return await fn(req, res); }
  catch (err) {
    console.error("calendar failed", action, String(err));
    return res.status(500).json({ ok: false, error: "Calendar request failed." });
  }
}

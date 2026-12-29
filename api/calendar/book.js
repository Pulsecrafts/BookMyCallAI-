// POST /api/calendar/book — capture caller details and book the calendar.
// Body: { workspaceId, name, phone, email?, service, start (ISO), durationMin?,
//         timezone?, address?, notes?, emergency?, demo? }
// Connected Google Calendar: checks free/busy, creates event with caller
// details, returns event link. Not connected: stores "pending_calendar"
// booking + .ics — clearly labelled, never claimed as on the calendar.
import crypto from "node:crypto";
import {
  clean, googleConfigured, loadTokens, googleBusy, googleCreateEvent,
  loadBookings, saveBooking, makeIcs, overlaps, nextSlots, publicBooking, loadSettings
} from "../_calendar.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Method not allowed" });
  try {
    let b = req.body || {};
    if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = {}; } }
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
    // Double-booking guard: stored bookings + Google free/busy when connected.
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
      workspaceId, demo: Boolean(b.demo),
      name, phone, email: clean(b.email, 160) || null,
      service, start: start.toISOString(), end: end.toISOString(),
      durationMin, timezone,
      address: clean(b.address, 300) || null,
      notes: clean(b.notes, 1000) || null,
      emergency: Boolean(b.emergency),
      status: "pending_calendar", eventId: null, eventLink: null,
      createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
    };
    if (tokens && !booking.demo) {
      try {
        const ev = await googleCreateEvent(tokens, booking);
        booking.status = "booked";
        booking.eventId = ev.eventId;
        booking.eventLink = ev.eventLink;
      } catch (err) {
        console.error("google event failed", String(err));
        booking.calendarError = "Google event creation failed; held as pending.";
      }
    }
    await saveBooking(booking);
    const settings = await loadSettings(workspaceId).catch(() => ({}));
    return res.status(200).json({
      ok: true,
      booking: publicBooking(booking),
      confirmation: booking.status === "booked"
        ? `Booked on the customer's Google Calendar for ${booking.start} (${timezone}).`
        : "Booking captured and held as pending calendar — add the .ics file or connect Google Calendar to place it directly. Not yet on the customer's calendar.",
      ics: makeIcs(booking),
      bookingLink: settings.bookingLink || null
    });
  } catch (err) {
    console.error("book failed", String(err));
    return res.status(500).json({ ok: false, error: "Could not complete the booking." });
  }
}

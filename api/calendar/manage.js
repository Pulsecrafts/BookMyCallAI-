// POST /api/calendar/manage { workspaceId, bookingId, action: cancel|reschedule, newStart? }
import {
  clean, googleConfigured, loadTokens, googleDeleteEvent, googleCreateEvent,
  loadBookings, saveBooking, overlaps, publicBooking
} from "../_calendar.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Method not allowed" });
  let b = req.body || {};
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = {}; } }
  const workspaceId = clean(b.workspaceId, 128) || "demo";
  const booking = (await loadBookings(workspaceId)).find(x => x.id === clean(b.bookingId, 64));
  if (!booking) return res.status(404).json({ ok: false, error: "Booking not found." });
  const tokens = googleConfigured() ? await loadTokens(workspaceId) : null;
  if (b.action === "cancel") {
    if (tokens && booking.eventId) await googleDeleteEvent(tokens, booking.eventId);
    booking.status = "cancelled";
    booking.updatedAt = new Date().toISOString();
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

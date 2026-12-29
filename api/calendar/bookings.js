// GET /api/calendar/bookings?workspace=<id> — captured bookings for the
// customer dashboard. Workspace id is an unguessable first-party id until
// production auth lands; caller details are never listed without it.
import { loadBookings, publicBooking, clean } from "../_calendar.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const workspace = clean(req.query?.workspace, 128);
  if (!workspace) return res.status(400).json({ ok: false, error: "workspace required" });
  const bookings = (await loadBookings(workspace)).map(publicBooking);
  return res.status(200).json({ ok: true, bookings });
}

// GET /api/calendar/availability?workspace=&days=7&durationMin=60&timezone=
// Next available slots from working hours minus existing bookings and, when
// connected, Google Calendar free/busy.
import { nextSlots, clean } from "../_calendar.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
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
  } catch (err) {
    console.error("availability failed", String(err));
    return res.status(500).json({ ok: false, error: "Could not load availability." });
  }
}

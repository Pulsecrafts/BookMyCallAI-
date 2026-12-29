// POST /api/calendar/link { workspace, bookingLink } — Cal.com/Calendly
// fallback that works today, before Google OAuth credentials exist.
import { saveSettings, clean } from "../_calendar.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Method not allowed" });
  let b = req.body || {};
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = {}; } }
  const workspace = clean(b.workspace, 128);
  const link = clean(b.bookingLink, 300);
  if (!workspace) return res.status(400).json({ ok: false, error: "workspace required" });
  if (link && !/^https:\/\/(cal\.com|calendly\.com|app\.cal\.com)\//i.test(link)) {
    return res.status(400).json({ ok: false, error: "Use a https://cal.com or https://calendly.com booking link." });
  }
  const settings = await saveSettings(workspace, { bookingLink: link || null });
  return res.status(200).json({ ok: true, bookingLink: settings.bookingLink });
}

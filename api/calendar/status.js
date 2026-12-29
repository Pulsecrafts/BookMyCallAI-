// GET /api/calendar/status?workspace=<id> — connection + booking-link state.
// Never returns tokens.
import { googleConfigured, loadTokens, loadSettings } from "../_calendar.js";

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const workspace = String(req.query?.workspace || "");
  const [tokens, settings] = await Promise.all([
    workspace ? loadTokens(workspace) : null,
    workspace ? loadSettings(workspace) : {}
  ]);
  return res.status(200).json({
    ok: true,
    googleConfigured: googleConfigured(),
    googleConnected: Boolean(tokens),
    connectedAt: tokens?.connectedAt || null,
    bookingLink: settings.bookingLink || null,
    outlook: "roadmap"
  });
}

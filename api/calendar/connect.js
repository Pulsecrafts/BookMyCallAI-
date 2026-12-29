// GET /api/calendar/connect?workspace=<id>&returnTo=agent.html
// Starts Google Calendar OAuth. Without GOOGLE_CLIENT_ID/SECRET env the
// customer sees an honest setup-needed state — never a fake connection.
import { googleConfigured, REDIRECT_URI, SCOPES, signState, clean } from "../_calendar.js";

export default async function handler(req, res) {
  const workspace = clean(req.query?.workspace, 128);
  const returnTo = ["agent.html", "onboarding.html", "settings.html"].includes(req.query?.returnTo)
    ? req.query.returnTo : "agent.html";
  const wantsJson = (req.headers.accept || "").includes("application/json");
  if (!googleConfigured()) {
    if (wantsJson) return res.status(200).json({
      ok: false, code: "google_setup_needed", connected: false,
      message: "Google Calendar connection is being enabled by the BookMyCall AI team. Use a Cal.com/Calendly link meanwhile — bookings are captured and held as pending."
    });
    res.writeHead(302, { Location: `/${returnTo}?calendar=setup-needed` });
    return res.end();
  }
  if (!workspace) return res.status(400).json({ ok: false, error: "workspace required" });
  const state = signState({ workspace, returnTo, exp: Date.now() + 15 * 60 * 1000 });
  const url = "https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: REDIRECT_URI,
    response_type: "code",
    scope: SCOPES,
    access_type: "offline",
    prompt: "consent",
    state
  });
  res.writeHead(302, { Location: url });
  return res.end();
}

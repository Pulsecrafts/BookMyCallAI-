// GET /api/calendar/callback — Google OAuth redirect target.
// Exchanges code for tokens, stores them AES-GCM encrypted in private Blob.
import { googleConfigured, REDIRECT_URI, verifyState, saveTokens, clean } from "../_calendar.js";

export default async function handler(req, res) {
  const back = (page, status) => {
    res.writeHead(302, { Location: `/${page}?calendar=${status}` });
    return res.end();
  };
  if (!googleConfigured()) return back("agent.html", "setup-needed");
  const payload = verifyState(req.query?.state);
  if (!payload) return back("agent.html", "error");
  const page = payload.returnTo || "agent.html";
  if (req.query?.error || !req.query?.code) return back(page, "cancelled");
  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code: clean(req.query.code, 512),
        client_id: process.env.GOOGLE_CLIENT_ID,
        client_secret: process.env.GOOGLE_CLIENT_SECRET,
        redirect_uri: REDIRECT_URI,
        grant_type: "authorization_code"
      })
    });
    const tokens = await tokenRes.json().catch(() => ({}));
    if (!tokenRes.ok || !tokens.access_token) return back(page, "error");
    await saveTokens(payload.workspace, {
      workspaceId: payload.workspace,
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token || null,
      expires_at: Date.now() + (tokens.expires_in || 3600) * 1000,
      scope: tokens.scope || null,
      calendarId: "primary",
      connectedAt: new Date().toISOString()
    });
    return back(page, "connected");
  } catch (err) {
    console.error("calendar callback failed", String(err));
    return back(page, "error");
  }
}

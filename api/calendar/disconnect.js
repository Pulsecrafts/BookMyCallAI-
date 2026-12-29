// POST /api/calendar/disconnect { workspace } — revoke + delete tokens.
import { loadTokens, deleteTokens, clean } from "../_calendar.js";

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Method not allowed" });
  let b = req.body || {};
  if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = {}; } }
  const workspace = clean(b.workspace, 128);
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

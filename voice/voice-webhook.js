// BookMyCall AI — Retell voice webhook receiver (staging copy).
// Deploy by copying to api/voice-webhook.js when Subham approves Retell signup.
// Env: RETELL_API_KEY (key with webhook badge; verifies HMAC signature),
//      VOICE_WEBHOOK_FORWARD_URL (optional summary forward),
//      OWNER_ALERT_WEBHOOK_URL (optional emergency/booking alert).
// No DB yet: structured logs only; dashboard persistence is the next step.
// Docs: https://docs.retellai.com/features/secure-webhook (accessed 2026-12-29)
const crypto = require("crypto");

function verifySignature(rawBody, signatureHeader, apiKey) {
  if (!apiKey || !signatureHeader) return false;
  const match = /^v=(\d+),d=(.+)$/.exec(signatureHeader);
  if (!match) return false;
  const [, timestamp, digest] = match;
  if (Math.abs(Date.now() - Number(timestamp)) > 5 * 60 * 1000) return false;
  const expected = crypto.createHmac("sha256", apiKey)
    .update(rawBody + timestamp).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(digest);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function summarize(event, call) {
  const analysis = call.call_analysis || {};
  const custom = analysis.custom_analysis_data || {};
  return {
    type: "bookmycall_voice_event",
    event,
    callId: call.call_id || null,
    agentId: call.agent_id || null,
    direction: call.direction || null,
    fromNumber: call.from_number || null,
    toNumber: call.to_number || null,
    startedAt: call.start_timestamp || null,
    durationSeconds: call.duration_ms ? Math.round(call.duration_ms / 1000) : null,
    disconnectionReason: call.disconnection_reason || null,
    outcome: custom.outcome || null,
    urgency: custom.urgency || null,
    callerName: custom.caller_name || null,
    callbackNumber: custom.callback_number || custom.caller_number || null,
    serviceRequested: custom.service_requested || null,
    preferredWindow: custom.preferred_window || null,
    bookedWindow: custom.booked_window || null,
    language: custom.language || null,
    summary: custom.summary || analysis.call_summary || null,
    sentiment: analysis.user_sentiment || null,
    transcript: call.transcript || null,
    recordingUrl: call.recording_url || null,
  };
}

async function postJson(url, payload) {
  if (!url) return;
  try {
    await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload) });
  } catch (err) { console.error("voice webhook forward failed", String(err)); }
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "method_not_allowed" });
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const rawBody = Buffer.concat(chunks).toString("utf8");
  const apiKey = process.env.RETELL_API_KEY;
  if (apiKey && !verifySignature(rawBody, req.headers["x-retell-signature"], apiKey)) {
    return res.status(401).json({ error: "bad_signature" });
  }
  let payload;
  try { payload = JSON.parse(rawBody); }
  catch { return res.status(400).json({ error: "bad_json" }); }

  const event = payload.event || "unknown";
  const summary = summarize(event, payload.call || {});
  console.log(JSON.stringify(summary));

  if (event === "call_analyzed") {
    await postJson(process.env.VOICE_WEBHOOK_FORWARD_URL, summary);
    if (summary.urgency === "emergency" || summary.outcome === "booked" ||
        summary.outcome === "emergency_escalated") {
      await postJson(process.env.OWNER_ALERT_WEBHOOK_URL, summary);
    }
  }
  return res.status(200).json({ received: true, event });
};

// BookMyCall AI — first-party behaviour tracking for the owner dashboard.
// POST /api/visit { event, page, sessionId, visitorId, label, dest, plan,
//   billing, durationSec, scrollDepth, referrer, utm_*, title }
// Backward compatible: no event = pageview. Only whitelisted event names and
// sanitised fields are stored — never form values/passwords/payment data.
// Raw IP is never stored (only a salted hash as fallback visitor id).
import { saveEvent, hashId, clientIp, geoOf, deviceOf, storeMode } from "./_store.js";

const clean = (v, max = 300) => String(v ?? "").trim().slice(0, max);
const num = (v, max) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(max, Math.round(n))) : null;
};
const EVENTS = new Set([
  "pageview", "page_exit", "cta_click", "pricing_viewed", "demo_viewed",
  "compare_viewed", "demo_interaction", "demo_trade_toggle", "demo_message_sent",
  "plan_selected", "billing_selected", "pricing_billing_toggle",
  "signup_started", "signup_form_submitted", "checkout_started",
  "checkout_success_page", "trial_started", "lead_form_submitted",
  "form_submitted", "login", "logout", "onboarding_complete", "agent_saved",
  "export_csv", "export_json", "cancel_subscription", "pwa_install", "pwa_installed"
]);

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ ok: false, error: "Method not allowed" });
  try {
    let b = req.body || {};
    if (typeof b === "string") { try { b = JSON.parse(b); } catch { b = {}; } }
    const page = clean(b.page, 300) || "/";
    if (page.startsWith("/admin") || page.startsWith("/api/")) {
      return res.status(200).json({ ok: true, skipped: true });
    }
    const ua = req.headers["user-agent"] || "";
    if (/bot|crawl|spider|slurp|bingpreview|headless/i.test(ua)) {
      return res.status(200).json({ ok: true, skipped: "bot" });
    }
    const event = EVENTS.has(clean(b.event, 60)) ? clean(b.event, 60) : "pageview";
    const visit = {
      type: "bookmycall_visit",
      event,
      at: new Date().toISOString(),
      page,
      title: clean(b.title, 160),
      label: clean(b.label, 120) || null,
      dest: clean(b.dest, 160) || null,
      plan: clean(b.plan, 60) || null,
      billing: clean(b.billing, 30) || null,
      durationSec: num(b.durationSec, 86400),
      scrollDepth: num(b.scrollDepth, 100),
      referrer: clean(b.referrer, 300) || null,
      utmSource: clean(b.utm_source, 80) || null,
      utmMedium: clean(b.utm_medium, 80) || null,
      utmCampaign: clean(b.utm_campaign, 80) || null,
      visitorId: clean(b.visitorId, 64) || hashId(clientIp(req) + ua),
      sessionId: clean(b.sessionId, 64) || null,
      ...deviceOf(ua),
      ...geoOf(req)
    };
    const { stored } = await saveEvent("visits", visit);
    if (process.env.VISIT_WEBHOOK_URL) {
      fetch(process.env.VISIT_WEBHOOK_URL, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(visit)
      }).catch(() => {});
    }
    return res.status(200).json({ ok: true, stored, mode: storeMode(), event });
  } catch (err) {
    console.error("visit failed", String(err));
    return res.status(200).json({ ok: false, error: "visit not recorded" });
  }
}

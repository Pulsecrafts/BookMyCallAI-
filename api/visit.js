// BookMyCall AI — first-party visitor tracking for the owner dashboard.
// POST /api/visit { page, referrer, utm_source, utm_medium, utm_campaign,
//                   visitorId (random first-party id from track.js), title }
// Stores page/referrer/UTM/device/browser + approx city/country from Vercel
// geo headers. Raw IP is never stored (only a salted hash as fallback id).
import { saveEvent, hashId, clientIp, geoOf, deviceOf, storeMode } from "./_store.js";

const clean = (v, max = 300) => String(v || "").trim().slice(0, max);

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
    const visit = {
      type: "bookmycall_visit",
      at: new Date().toISOString(),
      page,
      title: clean(b.title, 160),
      referrer: clean(b.referrer, 300) || null,
      utmSource: clean(b.utm_source, 80) || null,
      utmMedium: clean(b.utm_medium, 80) || null,
      utmCampaign: clean(b.utm_campaign, 80) || null,
      visitorId: clean(b.visitorId, 64) || hashId(clientIp(req) + ua),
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
    return res.status(200).json({ ok: true, stored, mode: storeMode() });
  } catch (err) {
    console.error("visit failed", String(err));
    return res.status(200).json({ ok: false, error: "visit not recorded" });
  }
}

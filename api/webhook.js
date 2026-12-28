// BookMyCall AI — Stripe webhook receiver.
// Point Stripe Dashboard → Developers → Webhooks at:
//   https://<your-domain>/api/webhook
// Events: checkout.session.completed, customer.subscription.created,
//   customer.subscription.updated, customer.subscription.deleted,
//   customer.subscription.trial_will_end, invoice.paid, invoice.payment_failed
//
// Env: STRIPE_WEBHOOK_SECRET (whsec_…) — when set, the Stripe-Signature
// header is verified (HMAC-SHA256, 5-min tolerance) and bad signatures are
// rejected with 400. Without it, events are logged unverified (dev only —
// set the secret before taking real payments).
// Optional BILLING_WEBHOOK_URL forwards a compact event summary to a CRM.
//
// No DB yet: events are logged as structured JSON (Vercel Logs,
// type:"bookmycall_stripe_event"). Wire these to the workspace DB when
// production auth/DB lands — that is what flips a workspace to
// trialing/active/cancelled server-side.
import crypto from "node:crypto";

export const config = { api: { bodyParser: false } };

export function verifySignature(rawBody, header, secret, toleranceSec = 300, nowSec = Math.floor(Date.now() / 1000)) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(
    String(header).split(",").map(kv => kv.split("=", 2).map(s => s.trim())));
  const t = Number(parts.t);
  if (!t || !parts.v1 || Math.abs(nowSec - t) > toleranceSec) return false;
  const expected = crypto.createHmac("sha256", secret)
    .update(`${t}.${rawBody}`).digest("hex");
  const a = Buffer.from(expected), b = Buffer.from(parts.v1);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function readRaw(req) {
  if (typeof req.body === "string") return req.body; // tests / pre-parsed raw
  if (Buffer.isBuffer(req.body)) return req.body.toString("utf8");
  const chunks = [];
  for await (const chunk of req) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  return Buffer.concat(chunks).toString("utf8");
}

export function summarize(event) {
  const o = event?.data?.object || {};
  return {
    type: "bookmycall_stripe_event",
    event: event?.type || "unknown",
    eventId: event?.id || null,
    livemode: Boolean(event?.livemode),
    customerId: typeof o.customer === "string" ? o.customer : o.customer?.id || null,
    subscriptionId: o.object === "subscription" ? o.id
      : typeof o.subscription === "string" ? o.subscription : o.subscription?.id || null,
    status: o.status || null,
    plan: o.metadata?.plan || null,
    billing: o.metadata?.billing || null,
    email: o.customer_details?.email || o.customer_email || o.email || null,
    amountTotal: o.amount_total ?? o.amount_paid ?? null,
    currency: o.currency || null,
    trialEnd: o.trial_end ? new Date(o.trial_end * 1000).toISOString() : null,
    cancelAtPeriodEnd: o.cancel_at_period_end ?? null,
    receivedAt: new Date().toISOString()
  };
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }
  const raw = await readRaw(req);
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (secret) {
    if (!verifySignature(raw, req.headers["stripe-signature"], secret)) {
      console.error("stripe webhook signature verification failed");
      return res.status(400).json({ ok: false, error: "Invalid signature" });
    }
  } else {
    console.warn("STRIPE_WEBHOOK_SECRET not set — accepting unverified Stripe event (dev only)");
  }
  let event;
  try { event = JSON.parse(raw); }
  catch { return res.status(400).json({ ok: false, error: "Invalid JSON" }); }

  const summary = summarize(event);
  console.log(JSON.stringify(summary));

  if (process.env.BILLING_WEBHOOK_URL) {
    await fetch(process.env.BILLING_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(summary)
    }).catch(err => console.error("billing webhook forward failed", String(err)));
  }
  return res.status(200).json({ received: true });
}

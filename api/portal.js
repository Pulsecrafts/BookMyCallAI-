// BookMyCall AI — Stripe Billing Portal (cancel anytime, update card,
// invoices, plan change) without a phone call.
//
// POST /api/portal { customerId, email } -> { ok:true, url }
// The email must match the Stripe customer's email. NOTE: demo auth is
// browser-only, so this is knowledge-based until production auth/DB lands —
// then derive customerId from the signed-in workspace, never the client.
// Enable the portal once in Stripe Dashboard → Settings → Billing →
// Customer portal (allow cancellation + payment-method update).
// Env: STRIPE_SECRET_KEY (required), SITE_URL (optional).

async function stripe(path, key, params) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: params ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${key}`,
      ...(params ? { "Content-Type": "application/x-www-form-urlencoded" } : {})
    },
    body: params ? new URLSearchParams(params).toString() : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data?.error?.message || `Stripe error (${res.status})`);
  return data;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    return res.status(503).json({ ok: false, code: "stripe_not_configured",
      error: "Payments are not configured yet. Email sales@pulsecrafts.com to cancel." });
  }
  const customerId = String(req.body?.customerId || "");
  const email = String(req.body?.email || "").trim().toLowerCase();
  if (!/^cus_[A-Za-z0-9]+$/.test(customerId) || !email) {
    return res.status(400).json({ ok: false, error: "customerId and email required." });
  }
  try {
    const customer = await stripe(`customers/${encodeURIComponent(customerId)}`, key);
    if (customer.deleted || String(customer.email || "").toLowerCase() !== email) {
      return res.status(403).json({ ok: false, error: "Customer/email mismatch." });
    }
    const origin = (process.env.SITE_URL || "").replace(/\/$/, "")
      || `${req.headers["x-forwarded-proto"] || "https"}://${req.headers["x-forwarded-host"] || req.headers.host || "bookmycall.pulsecrafts.com"}`;
    const session = await stripe("billing_portal/sessions", key, {
      customer: customerId,
      return_url: `${origin}/billing.html`
    });
    return res.status(200).json({ ok: true, url: session.url });
  } catch (err) {
    console.error("portal failed", err.message);
    return res.status(502).json({ ok: false,
      error: "Could not open the billing portal. Email sales@pulsecrafts.com to cancel — no retention call." });
  }
}

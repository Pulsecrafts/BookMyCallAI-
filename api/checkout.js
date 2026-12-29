// BookMyCall AI — Stripe Checkout (card required BEFORE the 14-day trial).
//
// POST /api/checkout  { plan:"core"|"pro", billing:"monthly"|"annual",
//                       email, business, returnTo:"billing"|"signup" }
//   -> { ok:true, url }   redirect the browser to Stripe-hosted Checkout.
// GET  /api/checkout?session_id=cs_...  -> verified session summary for
//   success.html (plan, customer, subscription, trial end). No card data.
//
// Pricing: Core $149/mo (300 calls) · Pro $249/mo (700 calls).
// Annual = 12x monthly, setup waived. Monthly adds a $299 one-time setup
// line item, charged at Checkout today; the subscription itself is $0 for
// the 14-day trial, then auto-charges unless cancelled before trial end.
// payment_method_collection:"always" forces a card on file before trial.
//
// Env (Vercel project settings — NEVER commit keys):
//   STRIPE_SECRET_KEY            required (sk_test_… / sk_live_…)
//   STRIPE_PRICE_CORE_MONTHLY    optional Price ID; price_data fallback
//   STRIPE_PRICE_CORE_ANNUAL     optional
//   STRIPE_PRICE_PRO_MONTHLY     optional
//   STRIPE_PRICE_PRO_ANNUAL      optional
//   STRIPE_PRICE_SETUP           optional one-time $299 Price ID
//   SITE_URL                     optional canonical origin override
//   STRIPE_AUTOMATIC_TAX=true    optional, only if Stripe Tax is set up
//
// Uses the Stripe REST API directly (form-encoded) — no SDK dependency.

export const PLANS = {
  core: { key: "core", name: "Core", monthly: 149, calls: 300, overage: "$0.75" },
  pro: { key: "pro", name: "Pro", monthly: 249, calls: 700, overage: "$0.50" }
};
export const SETUP_FEE = 299; // USD, monthly billing only (waived annual)
export const TRIAL_DAYS = 14;

const PRICE_ENV = {
  "core:monthly": "STRIPE_PRICE_CORE_MONTHLY",
  "core:annual": "STRIPE_PRICE_CORE_ANNUAL",
  "pro:monthly": "STRIPE_PRICE_PRO_MONTHLY",
  "pro:annual": "STRIPE_PRICE_PRO_ANNUAL"
};
const RETURN_PAGES = { billing: "/billing.html", signup: "/signup.html", index: "/index.html" };

export function normalizePlan(plan, billing) {
  const p = PLANS[String(plan || "").toLowerCase()];
  const b = billing === "annual" ? "annual" : billing === "monthly" ? "monthly" : null;
  return p && b ? { plan: p, billing: b } : null;
}

// Flatten nested params into Stripe's bracket form-encoding.
export function formEncode(obj, prefix = "", out = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null || v === "") continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (Array.isArray(v)) v.forEach((item, i) =>
      typeof item === "object" && item !== null
        ? formEncode(item, `${key}[${i}]`, out)
        : out.push([`${key}[${i}]`, String(item)]));
    else if (typeof v === "object") formEncode(v, key, out);
    else out.push([key, String(v)]);
  }
  return out;
}

function lineItem(plan, billing, env) {
  const priceId = env[PRICE_ENV[`${plan.key}:${billing}`]];
  if (priceId) return { price: priceId, quantity: 1 };
  const annual = billing === "annual";
  return {
    quantity: 1,
    price_data: {
      currency: "usd",
      unit_amount: (annual ? plan.monthly * 12 : plan.monthly) * 100,
      recurring: { interval: annual ? "year" : "month" },
      product_data: {
        name: `BookMyCall AI ${plan.name}`,
        description: `${plan.calls} answered calls/${annual ? "year (billed annually)" : "month"}, then ${plan.overage}/call. Founding-pilot EN/ES AI receptionist configured during setup after signup. BookMyCall AI is a product of PulseCrafts LLC, its parent company.`
      }
    }
  };
}

function setupLineItem(env) {
  if (env.STRIPE_PRICE_SETUP) return { price: env.STRIPE_PRICE_SETUP, quantity: 1 };
  return {
    quantity: 1,
    price_data: {
      currency: "usd",
      unit_amount: SETUP_FEE * 100,
      product_data: {
        name: "BookMyCall AI setup (one-time)",
        description: "Done-for-you agent configuration, call-forwarding setup and test call. Waived on annual billing. BookMyCall AI is a product of PulseCrafts LLC, its parent company."
      }
    }
  };
}

export function buildCheckoutParams({ plan, billing, email, business, origin, returnTo }, env = process.env) {
  const p = PLANS[plan];
  const metadata = {
    product: "bookmycall_ai",
    plan: p.key,
    plan_name: p.name,
    billing,
    calls_included: String(p.calls),
    setup_fee: billing === "monthly" ? String(SETUP_FEE) : "0",
    business: String(business || "").slice(0, 160)
  };
  const params = {
    mode: "subscription",
    // Card on file is mandatory before the trial starts.
    payment_method_types: ["card"],
    payment_method_collection: "always",
    line_items: [lineItem(p, billing, env), ...(billing === "monthly" ? [setupLineItem(env)] : [])],
    subscription_data: {
      trial_period_days: TRIAL_DAYS,
      trial_settings: { end_behavior: { missing_payment_method: "cancel" } },
      description: `BookMyCall AI ${p.name} (${billing}) — a product of PulseCrafts LLC, its parent company`,
      metadata
    },
    metadata,
    customer_email: email || undefined,
    client_reference_id: email || undefined,
    allow_promotion_codes: true,
    custom_text: {
      submit: { message: "BookMyCall AI is a product of PulseCrafts LLC, its parent company. Founding pilot: live voice/SMS are configured during setup after signup and a test call you approve." }
    },
    billing_address_collection: "auto",
    success_url: `${origin}/success.html?session_id={CHECKOUT_SESSION_ID}&plan=${p.key}&billing=${billing}`,
    cancel_url: `${origin}${RETURN_PAGES[returnTo] || RETURN_PAGES.billing}?checkout=cancelled`
  };
  if (env.STRIPE_AUTOMATIC_TAX === "true") params.automatic_tax = { enabled: true };
  return params;
}

async function stripe(path, { method = "GET", params, key }) {
  const res = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${key}`,
      ...(method === "POST" ? { "Content-Type": "application/x-www-form-urlencoded" } : {})
    },
    body: method === "POST" ? new URLSearchParams(formEncode(params)).toString() : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data?.error?.message || `Stripe error (${res.status})`);
    err.status = res.status;
    err.code = data?.error?.code || "stripe_error";
    throw err;
  }
  return data;
}

function originOf(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, "");
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  const proto = req.headers["x-forwarded-proto"] || "https";
  return host ? `${proto}://${host}` : "https://bookmycall.ai";
}

export default async function handler(req, res) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    return res.status(503).json({
      ok: false, code: "stripe_not_configured",
      error: "Payments are not configured yet (STRIPE_SECRET_KEY missing). Trial cannot start until card checkout is live."
    });
  }
  try {
    if (req.method === "GET") {
      const sessionId = String(req.query?.session_id || "");
      if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
        return res.status(400).json({ ok: false, error: "Valid session_id required." });
      }
      const s = await stripe(
        `checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=subscription`,
        { key });
      const sub = typeof s.subscription === "object" ? s.subscription : null;
      return res.status(200).json({
        ok: true,
        status: s.status,                       // complete | open | expired
        paymentStatus: s.payment_status,        // paid | unpaid | no_payment_required
        customerId: typeof s.customer === "string" ? s.customer : s.customer?.id || null,
        subscriptionId: sub?.id || (typeof s.subscription === "string" ? s.subscription : null),
        subscriptionStatus: sub?.status || null, // trialing | active | …
        trialEnd: sub?.trial_end ? new Date(sub.trial_end * 1000).toISOString() : null,
        plan: s.metadata?.plan || null,
        planName: s.metadata?.plan_name || null,
        billing: s.metadata?.billing || null,
        email: s.customer_details?.email || s.customer_email || null,
        amountTotal: s.amount_total,            // cents charged today (setup on monthly, 0 annual)
        currency: s.currency
      });
    }
    if (req.method !== "POST") {
      return res.status(405).json({ ok: false, error: "Method not allowed" });
    }
    const b = req.body || {};
    const norm = normalizePlan(b.plan, b.billing);
    if (!norm) return res.status(400).json({ ok: false, error: "Choose plan core/pro and billing monthly/annual." });
    const email = String(b.email || "").trim().toLowerCase().slice(0, 160);
    if (email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return res.status(400).json({ ok: false, error: "Valid email required." });
    }
    const params = buildCheckoutParams({
      plan: norm.plan.key, billing: norm.billing, email,
      business: b.business, origin: originOf(req), returnTo: b.returnTo
    });
    const session = await stripe("checkout/sessions", { method: "POST", params, key });
    console.log(JSON.stringify({
      type: "bookmycall_checkout_created", plan: norm.plan.key, billing: norm.billing,
      session: session.id, email: email || null
    }));
    return res.status(200).json({ ok: true, url: session.url, sessionId: session.id });
  } catch (err) {
    console.error("checkout failed", err.code || "", err.message);
    return res.status(err.status && err.status < 500 ? 400 : 502).json({
      ok: false, code: err.code || "checkout_failed",
      error: "Could not start card checkout. Please try again or email hello@bookmycall.ai."
    });
  }
}

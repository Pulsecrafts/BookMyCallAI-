// GET /api/admin/data — owner dashboard data (password-gated, see _auth.js).
// Stripe is the durable source of truth for customers/subscriptions/payments
// (STRIPE_SECRET_KEY env only, never exposed). Visitors/leads come from the
// private Blob store (or in-memory fallback — labelled in the response).
import { adminConfigured, isAuthed } from "../_auth.js";
import { loadEvents, storeMode } from "../_store.js";

const PLAN_BY_AMOUNT = { // cents -> plan (monthly / annual=10x)
  900: "Starter", 9000: "Starter",
  4900: "Growth", 49000: "Growth",
  14900: "Core", 149000: "Core",
  24900: "Pro", 249000: "Pro",
  34900: "Scale", 349000: "Scale"
};
const PLAN_NAMES = ["Starter", "Growth", "Core", "Pro", "Scale"];

async function stripeList(path, key, maxPages = 5) {
  const out = [];
  let startingAfter;
  for (let page = 0; page < maxPages; page++) {
    const qs = new URLSearchParams({ limit: "100" });
    if (startingAfter) qs.set("starting_after", startingAfter);
    const sep = path.includes("?") ? "&" : "?";
    const res = await fetch(`https://api.stripe.com/v1/${path}${sep}${qs}`, {
      headers: { Authorization: `Bearer ${key}` }
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data?.error?.message || `Stripe ${res.status}`);
    out.push(...(data.data || []));
    if (!data.has_more || !data.data?.length) return { rows: out, truncated: false };
    startingAfter = data.data[data.data.length - 1].id;
  }
  return { rows: out, truncated: true };
}

function planOf(sub) {
  const meta = sub.metadata?.plan_name || sub.metadata?.plan;
  if (meta) {
    const name = PLAN_NAMES.find(p => p.toLowerCase() === String(meta).toLowerCase());
    if (name) return name;
  }
  const item = sub.items?.data?.[0];
  return PLAN_BY_AMOUNT[item?.price?.unit_amount] || "Other";
}

function monthlyValue(sub) {
  const item = sub.items?.data?.[0];
  const amount = (item?.price?.unit_amount || 0) / 100;
  const interval = item?.price?.recurring?.interval;
  return interval === "year" ? amount / 12 : amount;
}

const iso = ts => ts ? new Date(ts * 1000).toISOString() : null;

async function stripeSummary() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return { configured: false };
  const [subs, customers, sessions, invoices] = await Promise.all([
    stripeList("subscriptions?status=all&expand[]=data.customer", key),
    stripeList("customers", key),
    stripeList("checkout/sessions", key, 2),
    stripeList("invoices", key)
  ]);
  const now = Date.now();
  const byStatus = {};
  const planBreakdown = Object.fromEntries(PLAN_NAMES.map(p => [p, { plan: p, trialing: 0, active: 0, other: 0, mrr: 0 }]));
  let mrr = 0, mrrWithTrial = 0;
  const subscriptions = subs.rows.map(s => {
    byStatus[s.status] = (byStatus[s.status] || 0) + 1;
    const plan = planOf(s);
    const mv = monthlyValue(s);
    if (planBreakdown[plan]) {
      if (s.status === "trialing") planBreakdown[plan].trialing++;
      else if (s.status === "active" || s.status === "past_due") planBreakdown[plan].active++;
      else planBreakdown[plan].other++;
      if (["active", "past_due", "trialing"].includes(s.status)) planBreakdown[plan].mrr += mv;
    }
    if (s.status === "active" || s.status === "past_due") mrr += mv;
    if (["active", "past_due", "trialing"].includes(s.status)) mrrWithTrial += mv;
    const cust = typeof s.customer === "object" ? s.customer : null;
    return {
      id: s.id,
      email: cust?.email || null,
      name: cust?.name || null,
      business: s.metadata?.business || null,
      plan,
      billing: s.metadata?.billing || (s.items?.data?.[0]?.price?.recurring?.interval === "year" ? "annual" : "monthly"),
      status: s.status,
      monthlyValue: Math.round(mv * 100) / 100,
      created: iso(s.created),
      trialEnd: iso(s.trial_end),
      currentPeriodEnd: iso(s.current_period_end),
      cancelAtPeriodEnd: Boolean(s.cancel_at_period_end)
    };
  }).sort((a, b) => (b.created || "").localeCompare(a.created || ""));

  const paid = invoices.rows.filter(i => i.status === "paid");
  const revenue = rows => rows.reduce((sum, i) => sum + (i.amount_paid || 0), 0) / 100;
  const payments = invoices.rows
    .filter(i => i.status === "paid" || i.status === "open" || i.status === "uncollectible")
    .map(i => ({
      id: i.id, email: i.customer_email || null, status: i.status,
      amount: (i.amount_paid ?? i.amount_due ?? 0) / 100,
      currency: (i.currency || "usd").toUpperCase(),
      created: iso(i.created), description: i.description || null,
      hostedUrl: i.hosted_invoice_url || null
    }))
    .sort((a, b) => (b.created || "").localeCompare(a.created || ""))
    .slice(0, 100);

  const sessionCounts = { created: sessions.rows.length, complete: 0, open: 0, expired: 0 };
  for (const s of sessions.rows) if (sessionCounts[s.status] !== undefined) sessionCounts[s.status]++;

  return {
    configured: true,
    liveMode: key.startsWith("sk_live_"),
    fetchLimits: "Up to 500 subscriptions/customers/invoices, 200 checkout sessions (most recent first).",
    truncated: subs.truncated || customers.truncated || invoices.truncated,
    totals: {
      customers: customers.rows.length,
      subscriptions: subs.rows.length,
      trialing: byStatus.trialing || 0,
      active: byStatus.active || 0,
      pastDue: byStatus.past_due || 0,
      cancelled: byStatus.canceled || 0,
      incomplete: (byStatus.incomplete || 0) + (byStatus.incomplete_expired || 0),
      mrr: Math.round(mrr * 100) / 100,
      mrrWithTrial: Math.round(mrrWithTrial * 100) / 100,
      revenue30d: revenue(paid.filter(i => i.created * 1000 > now - 30 * 864e5)),
      revenueAllTime: revenue(paid)
    },
    planBreakdown: Object.values(planBreakdown).map(p => ({ ...p, mrr: Math.round(p.mrr * 100) / 100 })),
    trialEndingSoon: subscriptions.filter(s =>
      s.status === "trialing" && s.trialEnd &&
      new Date(s.trialEnd).getTime() - now < 7 * 864e5 &&
      new Date(s.trialEnd).getTime() > now),
    subscriptions,
    payments,
    checkoutSessions: sessionCounts
  };
}

function topCounts(rows, field, limit = 10) {
  const map = new Map();
  for (const r of rows) {
    const v = r[field] || "(direct / none)";
    map.set(v, (map.get(v) || 0) + 1);
  }
  return [...map.entries()].map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count).slice(0, limit);
}

function visitorSummary(visits) {
  const now = Date.now();
  const since = days => visits.filter(v => new Date(v.at).getTime() > now - days * 864e5);
  const uniques = rows => new Set(rows.map(v => v.visitorId)).size;
  const sorted = [...visits].sort((a, b) => (b.at || "").localeCompare(a.at || ""));
  return {
    totalPageviews: visits.length,
    visitorsToday: uniques(since(1)),
    visitors7d: uniques(since(7)),
    visitors30d: uniques(since(30)),
    pageviewsToday: since(1).length,
    pageviews7d: since(7).length,
    pageviews30d: since(30).length,
    topPages: topCounts(visits, "page"),
    topReferrers: topCounts(visits.map(v => ({
      ...v,
      referrerHost: v.referrer ? (() => { try { return new URL(v.referrer).hostname; } catch { return v.referrer; } })() : null
    })), "referrerHost"),
    topCountries: topCounts(visits, "country"),
    topCities: topCounts(visits, "city"),
    devices: topCounts(visits, "device"),
    browsers: topCounts(visits, "browser"),
    utmSources: topCounts(visits.filter(v => v.utmSource), "utmSource"),
    recent: sorted.slice(0, 200)
  };
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!adminConfigured()) {
    return res.status(503).json({
      ok: false, code: "admin_not_configured",
      error: "Set ADMIN_PASSWORD in Vercel (bookmycallai → Settings → Environment Variables → Production), then redeploy."
    });
  }
  if (!isAuthed(req)) return res.status(401).json({ ok: false, error: "Login required." });
  try {
    const [stripe, visits, leads] = await Promise.all([
      stripeSummary().catch(err => ({ configured: true, error: String(err.message || err) })),
      loadEvents("visits").catch(err => { console.error("visits load", String(err)); return []; }),
      loadEvents("leads").catch(err => { console.error("leads load", String(err)); return []; })
    ]);
    const sortedLeads = [...leads].sort((a, b) =>
      (b.submittedAt || b.at || "").localeCompare(a.submittedAt || a.at || ""));
    return res.status(200).json({
      ok: true,
      generatedAt: new Date().toISOString(),
      store: {
        mode: storeMode(),
        durable: storeMode() !== "in-memory",
        note: storeMode() !== "in-memory"
          ? "Visitors/leads stored durably in private Vercel Blob."
          : "Visitor/lead store is in-memory and resets on redeploy/cold start. Connect Vercel Blob (BLOB_READ_WRITE_TOKEN) or set VISIT_WEBHOOK_URL / LEAD_WEBHOOK_URL for durability."
      },
      stripe,
      visitors: visitorSummary(visits),
      leads: { total: sortedLeads.length, recent: sortedLeads.slice(0, 200) }
    });
  } catch (err) {
    console.error("admin data failed", String(err));
    return res.status(500).json({ ok: false, error: "Could not load dashboard data." });
  }
}

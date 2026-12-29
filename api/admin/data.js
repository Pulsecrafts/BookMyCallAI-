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

function visitorSummary(allEvents) {
  const visits = allEvents.filter(v => !v.event || v.event === "pageview");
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


const STEP_RANK = [
  ["checkout_success_page", 6, "Reached checkout success"],
  ["trial_started", 6, "Reached checkout success"],
  ["checkout_started", 5, "Started checkout"],
  ["signup_form_submitted", 4, "Submitted signup form"],
  ["signup_started", 3, "Reached signup page"],
  ["pricing_viewed", 2, "Viewed pricing"],
  ["demo_viewed", 1, "Viewed demo"],
  ["demo_interaction", 1, "Viewed demo"],
  ["pageview", 0, "Visited only"]
];
function behaviourSummary(events, stripe) {
  const sorted = [...events].sort((a, b) => (a.at || "").localeCompare(b.at || ""));
  const sessions = new Map();
  for (const e of sorted) {
    const key = e.sessionId || `${e.visitorId || "anon"}:${(e.at || "").slice(0, 10)}`;
    if (!sessions.has(key)) sessions.set(key, []);
    sessions.get(key).push(e);
  }
  const sessionRows = [];
  let totalPages = 0, totalDuration = 0, durationSessions = 0;
  const funnelSessions = { visitors: 0, pricing: 0, signup: 0, checkout: 0 };
  const deepest = new Map(), entry = new Map(), exit = new Map();
  const bump = (m, k) => m.set(k, (m.get(k) || 0) + 1);
  for (const [key, evs] of sessions) {
    const pageviews = evs.filter(e => !e.event || e.event === "pageview");
    if (!pageviews.length) continue;
    funnelSessions.visitors++;
    const has = name => evs.some(e => e.event === name);
    if (has("pricing_viewed")) funnelSessions.pricing++;
    if (has("signup_started") || pageviews.some(p => /signup/.test(p.page || ""))) funnelSessions.signup++;
    if (has("checkout_started")) funnelSessions.checkout++;
    let rank = 0, stepLabel = "Visited only";
    for (const e of evs) {
      const hit = STEP_RANK.find(([name]) => name === (e.event || "pageview"));
      if (hit && hit[1] > rank) { rank = hit[1]; stepLabel = hit[2]; }
    }
    bump(deepest, stepLabel);
    bump(entry, pageviews[0].page || "/");
    bump(exit, pageviews[pageviews.length - 1].page || "/");
    totalPages += pageviews.length;
    const exitDuration = evs.filter(e => e.event === "page_exit")
      .reduce((sum, e) => sum + (e.durationSec || 0), 0);
    const span = evs.length > 1
      ? Math.round((new Date(evs[evs.length - 1].at) - new Date(evs[0].at)) / 1000) : 0;
    const duration = Math.max(exitDuration, span);
    if (duration > 0) { totalDuration += duration; durationSessions++; }
    const first = evs[0], last = evs[evs.length - 1];
    sessionRows.push({
      sessionId: key,
      visitorId: first.visitorId || null,
      city: first.city || null, country: first.country || null,
      device: first.device || null, browser: first.browser || null, os: first.os || null,
      source: first.utmSource || (first.referrer
        ? (() => { try { return new URL(first.referrer).hostname; } catch { return first.referrer; } })()
        : "direct"),
      pages: pageviews.length,
      deepestStep: stepLabel, deepestRank: rank,
      durationSec: duration,
      entryPage: pageviews[0].page || "/",
      exitPage: pageviews[pageviews.length - 1].page || "/",
      firstSeen: first.at, lastSeen: last.at,
      timeline: evs.slice(-100).map(e => ({
        at: e.at, event: e.event || "pageview", page: e.page,
        label: e.label || null, dest: e.dest || null,
        plan: e.plan || null, billing: e.billing || null,
        durationSec: e.durationSec ?? null, scrollDepth: e.scrollDepth ?? null
      }))
    });
  }
  sessionRows.sort((a, b) => (b.lastSeen || "").localeCompare(a.lastSeen || ""));
  const subscribed = (stripe?.totals?.trialing || 0) + (stripe?.totals?.active || 0) +
    (stripe?.totals?.pastDue || 0);
  const pct = (n, d) => d ? Math.round(n / d * 1000) / 10 : 0;
  const funnel = [
    { step: "Visitors (sessions)", count: funnelSessions.visitors },
    { step: "Viewed pricing", count: funnelSessions.pricing },
    { step: "Started signup", count: funnelSessions.signup },
    { step: "Checkout started", count: funnelSessions.checkout },
    { step: "Subscribed (Stripe trial/active)", count: subscribed }
  ].map((row, i, arr) => ({
    ...row,
    pctOfVisitors: pct(row.count, funnelSessions.visitors),
    pctOfPrevious: i === 0 ? 100 : pct(row.count, arr[i - 1].count)
  }));
  const toRows = m => [...m.entries()].map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count).slice(0, 10);
  const countEvents = name => events.filter(e => e.event === name).length;
  return {
    trackingNote: "Behaviour tracking (sessions, clicks, funnel) starts from the 29 Dec 2026 dashboard upgrade deploy. Earlier visits are pageviews only.",
    sessions: funnelSessions.visitors,
    funnel,
    conversionPct: pct(subscribed, funnelSessions.visitors),
    deepestStep: toRows(deepest),
    topEntryPages: toRows(entry),
    topExitPages: toRows(exit),
    avgPagesPerSession: funnelSessions.visitors
      ? Math.round(totalPages / funnelSessions.visitors * 10) / 10 : 0,
    avgSessionSec: durationSessions ? Math.round(totalDuration / durationSessions) : 0,
    topCtas: topCounts(events.filter(e => e.event === "cta_click" && e.label), "label"),
    demoUsage: {
      viewed: countEvents("demo_viewed"), interactions: countEvents("demo_interaction"),
      messages: countEvents("demo_message_sent"), tradeToggles: countEvents("demo_trade_toggle")
    },
    planInterest: topCounts(
      events.filter(e => (e.event === "plan_selected" || e.event === "checkout_started") && e.plan),
      "plan"),
    eventCounts: toRows(new Map([...events.reduce((m, e) => {
      const k = e.event || "pageview"; m.set(k, (m.get(k) || 0) + 1); return m;
    }, new Map())])),
    recentSessions: sessionRows.slice(0, 100)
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
    const [stripe, visits, leads, bookingRows] = await Promise.all([
      stripeSummary().catch(err => ({ configured: true, error: String(err.message || err) })),
      loadEvents("visits").catch(err => { console.error("visits load", String(err)); return []; }),
      loadEvents("leads").catch(err => { console.error("leads load", String(err)); return []; }),
      loadEvents("bookings").catch(err => { console.error("bookings load", String(err)); return []; })
    ]);
    const bookingById = new Map();
    for (const r of bookingRows) {
      if (!r.id) continue;
      const prev = bookingById.get(r.id);
      if (!prev || (r.updatedAt || r.createdAt || "") > (prev.updatedAt || prev.createdAt || "")) bookingById.set(r.id, r);
    }
    const allBookings = [...bookingById.values()]
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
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
      behaviour: behaviourSummary(visits, stripe),
      leads: { total: sortedLeads.length, recent: sortedLeads.slice(0, 200) },
      bookings: {
        total: allBookings.length,
        booked: allBookings.filter(b => b.status === "booked").length,
        pending: allBookings.filter(b => b.status === "pending_calendar").length,
        cancelled: allBookings.filter(b => b.status === "cancelled").length,
        recent: allBookings.slice(0, 100).map(({ workspaceHash, ...b }) => b)
      }
    });
  } catch (err) {
    console.error("admin data failed", String(err));
    return res.status(500).json({ ok: false, error: "Could not load dashboard data." });
  }
}

# BookMyCall AI

AI receptionist MVP for US HVAC companies and dental practices: answers
after-hours / overflow calls, books appointments, triages emergencies, and
sends the owner a summary + transcript after every call.

**Pricing:** Starter **$9/mo (25 calls)** / Growth **$49 (100)** / Core **$149 (300)** /
Pro **$249 (700)** / Scale **$349 (1,100)**, 14-day free trial card-first, **no setup
fee on any plan** (done-for-you setup included free), $0 due today, annual = 2 months
free (10× monthly). Per answered call (spam/sub-15s excluded), overage $0.60
Starter/Growth, $0.75 Core, $0.50 Pro, $0.45 Scale. See landing pricing + comparison.

This repo is the **marketing site + demo simulator + dashboard mock + sales
kit**. The live voice agent runs on a voice provider (below) — this site
sells it and captures demo leads.

## Files

| Path | What it is |
|---|---|
| `index.html` | Landing page: hero, trade toggle (HVAC/Dental), demo simulator, dashboard mock, pricing, lead form, FAQ |
| `styles.css` / `app.css` | Premium light indigo/violet/coral glass UI: gradient hero, animated call card + waveform, floating chips, glass cards, styled comparison/pricing/dashboard, mobile responsive, reduced-motion safe |
| `premium.js` | Progressive micro-interactions: scroll reveal, animated stat counters, header shadow, hero tilt (pointer + motion-safe; no content depends on it) |
| `script.js` | Demo call simulator (booking / emergency / pricing / hours + free-text), dashboard sample data, lead form |
| `api/lead.js` | Vercel serverless lead capture (log + optional webhook/email) |
| `logo.svg` | Official BookMyCall AI logo — use this only, do not redraw |
| `sales/outreach-emails.md` | Cold email, follow-up, close, and referral templates |
| `sales/call-script.md` | Phone script, objection handling, voicemail script |
| `sales/lead-research-criteria.md` | ICP, buying signals, scoring, first-batch plan |
| `vercel.json` | Static hosting config |

Demo conversations and dashboard data are **illustrative samples** — no real
clients, results, or testimonials are claimed anywhere on the page.

## Run locally

```bash
cd ~/workspace/pulse-receptionist
python3 -m http.server 8080
# open http://localhost:8080
```

The lead form posts to `/api/lead`; on plain static hosting it falls back
to a pre-filled email to sales@pulsecrafts.com so no lead is lost.

## Deploy (Vercel)

1. Push this folder to a GitHub repo (e.g. `bookmycall-ai`).
2. Vercel → Add New Project → import the repo. Framework preset: **Other**.
   No build command, output directory = repo root.
3. Primary domain: `bookmycall.pulsecrafts.com` (subdomain of pulsecrafts.com, DNS at Squarespace; `bookmycallai.vercel.app` also kept working). bookmycall.ai is taken/not owned. Do not touch existing MX/SPF/DKIM email records.
4. Set environment variables (Project → Settings → Environment Variables):

   | Variable | Purpose |
   |---|---|
   | `STRIPE_SECRET_KEY` | **Required for payments.** Stripe secret key (test or live) |
   | `STRIPE_WEBHOOK_SECRET` | **Required in production.** Signing secret for `/api/webhook` |
   | — | Checkout prices built with `price_data` (5 tiers $9–$349, annual 10×, no setup fee); no Price IDs to configure |
   | `SITE_URL` | Optional canonical origin for checkout/portal return URLs |
   | `STRIPE_AUTOMATIC_TAX` | Optional `true`, only after Stripe Tax is configured |
   | `BILLING_WEBHOOK_URL` | Optional. Forward Stripe event summaries to a CRM |
   | `LEAD_WEBHOOK_URL` | Optional. CRM / Sheets / Zapier webhook for demo leads |
   | `RESEND_API_KEY` | Optional. Email each lead via Resend |
   | `LEAD_TO_EMAIL` | Where lead emails go (e.g. sales@pulsecrafts.com) |
   | `LEAD_FROM_EMAIL` | Optional verified sender for Resend |

   With none set, leads are still in Vercel → Logs as structured JSON
   (`type: "bookmycall_lead"`), but set at least one for durability.

## Voice provider setup (the actual phone agent)

Pick one provider. All three connect a phone number to an LLM voice agent
with function calling for booking/escalation. **Never commit API keys** —
they live in the provider dashboard and Vercel env vars only.

Indicative costs from Dec 2026 research — verify current pricing before
quoting margins:

| Provider | Indicative cost | Notes |
|---|---|---|
| Retell AI | ~$0.11/min all-in example | Fast setup, good voice quality, built-in telephony |
| Vapi | ~$0.05/min platform + model/voice/telephony providers | Most flexible, more moving parts to configure |
| Bland AI | ~$0.14/min | Simple API, strong outbound features |

At Core ($149/mo, 300 calls ≈ 600–900 min), voice cost is the margin driver —
model per-client minutes before quoting; Pro ($249/mo, 700 calls) needs the
cheapest reliable provider tier.

### Setup steps (per client)

1. **Create the agent** in the provider dashboard. System prompt includes:
   business name, trade, services, office hours, service area, approved
   prices only (diagnostic/exam fee), emergency rules, booking rules, and
   "never invent prices, availability, or medical/technical advice."
2. **Voice**: pick a natural US voice; set greeting, e.g. "Thanks for
   calling [Business], this is Mia, how can I help?"
3. **Tools / functions** the agent can call:
   - `check_availability` / `book_appointment` → client's calendar
     (Google Calendar / Calendly / CRM webhook)
   - `escalate_emergency` → SMS + call to on-call number with caller details
   - `take_message` → summary to owner
4. **Phone number**: buy a number in the provider (or import via Twilio),
   then set call forwarding on the client's existing line: after-hours
   and/or on-no-answer/overflow to the BookMyCall AI number. Client keeps their
   public number.
5. **Post-call webhook** → your endpoint: store transcript + recording,
   text/email the owner the summary, create the dashboard record, and
   schedule reminders + the Google review request after job completion.
6. **Test before go-live**: booking, emergency, pricing, hours, angry
   caller, Spanish speaker, bad connection. Client approves a test call.
7. **Compliance basics**: disclose it's an AI assistant if asked (and where
   required), get consent before recording where state law requires it,
   never collect card payments or sensitive health details on the call,
   and keep transcripts access-controlled. This is an operations note, not
   legal advice — confirm requirements per state/client.

### Per-client onboarding checklist

- [ ] Trial started (card on file, $0 due today, no setup fee) + plan chosen
- [ ] Services, hours, service area, approved prices collected
- [ ] Emergency definition + on-call number confirmed
- [ ] Calendar connected, booking windows/rules set
- [ ] Forwarding configured and tested from an outside phone
- [ ] Owner summary destination (text/email) verified
- [ ] Test call approved by client
- [ ] Go-live date + first-week review call booked

## Sales kit

Start with `sales/lead-research-criteria.md` (one metro, HVAC first),
then `sales/outreach-emails.md` and `sales/call-script.md`. Goal of every
touch: permission to build the free demo. Log everything in the lead
tracker; honour opt-outs immediately.

## Roadmap after first clients

- Real dashboard (auth, live calls/bookings/transcripts from provider
  webhooks) replacing the mock
- Review-request automation, recall reminders (dental), tune-up reminders
  (HVAC)
- Spanish-language agent option
- Second trade playbook once HVAC is proven


## Live-ready app pages (2026-12-29)
- `signup.html` / `login.html` — demo auth in localStorage (hashed, browser-only). Production: replace with Clerk/Auth.js/Supabase + DB.
- `onboarding.html` — 5-step wizard: business, hours, services/prices, FAQs, calendar.
- `dashboard.html` — calls/bookings, filters/search, transcripts, CSV export (sample data until voice webhook live).
- `agent.html`, `billing.html` (Stripe Checkout + portal), `success.html` (trial activation), `settings.html` (export/delete demo data).
- `privacy.html`, `terms.html`, `robots.txt`, `sitemap.xml`, OG/JSON-LD on landing, analytics placeholder (`BMC_ANALYTICS_ID`, no tracking until set + consent).
- Shared: `app.js` / `app.css`. Separate brand/site from PulseCrafts; deploy own repo; primary domain bookmycall.pulsecrafts.com (bookmycall.ai taken/not owned; bookmycallai.vercel.app kept working), contact sales@pulsecrafts.com for now.

## Top-5 upgrade (2026-12-29)
- Pricing: Starter $9/25, Growth $49/100, Core $149/300, Pro $249/700, Scale $349/1,100 calls; 14-day trial, no setup fee, annual 2 months free.
- Landing comparison table vs Goodcall / Smith.ai / Rosie / Upfirst / Frontdesk with
  Dec 2026 published-pricing sources linked; competitor wins (e.g. Goodcall Growth
  at 500 unique customers) stated honestly.
- Features in UI/config: EN/ES auto-detect (+ Spanish demo scenario), emergency
  triage, missed-call text-back, two-way SMS, 24h/2h reminders, Google review
  engine. Native Housecall Pro / Jobber / Open Dental / Google Calendar integrations
  are labelled **Roadmap** everywhere until shipped (dashboard/CSV/calendar-invite sync meanwhile).
- `compliance.html` — BAA on request before go-live, recording/AI disclosure, SMS
  STOP/HELP + quiet hours, neutral review requests, export/cancel/delete. No HIPAA
  certification claimed.
- PWA: `manifest.webmanifest`, `icon-192.png`, `icon-512.png`, `service-worker.js`
  (app-shell cache only, never /api/), `pwa.js` install prompt (Android/desktop
  beforeinstallprompt + iOS Add-to-Home-Screen guidance).
- In-app cancel + export in `billing.html`; dashboard SMS/reminders/reviews/
  integrations panels; agent toggles for all automation above. Legacy setup fees normalise to $0 in `app.js`.
- Production still required before real customers: real auth/DB, voice +
  SMS provider (A2P 10DLC), calendar/integration OAuth, signed BAA subprocessors.

## Stripe payments — card before trial (2026-12-29)

Flow: **choose plan (signup/billing) → Stripe Checkout (card required) →
14-day trial → auto-charge unless cancelled**. Cancel anytime in the Stripe
billing portal from `billing.html`; no card data ever touches this site.

| Plan | Monthly | Annual (2 months free) | Setup |
|---|---|---|---|
| Starter (25 calls) | $9/mo | $90/yr | **None** |
| Growth (100 calls) | $49/mo | $490/yr | **None** |
| Core (300 calls) | $149/mo | $1,490/yr | **None** |
| Pro (700 calls) | $249/mo | $2,490/yr | **None** |
| Scale (1,100 calls) | $349/mo | $3,490/yr | **None** |

- `api/checkout.js` — `POST` creates a subscription Checkout Session with
  `trial_period_days: 14` and `payment_method_collection: "always"` (card on
  file before trial). No setup fee on any plan and $0 due today; the plan
  itself is $0 until trial end. Prices are built with `price_data`. `GET ?session_id=` verifies the session for `success.html`.
  Without `STRIPE_SECRET_KEY` it returns `503 stripe_not_configured` and the
  UI blocks trial start — no free trial without a card.
- `success.html` — verifies the session server-side, then activates the
  trial locally (plan, trial-end date, Stripe customer/subscription IDs)
  and sends the user to onboarding.
- `api/webhook.js` — Stripe webhook receiver; verifies `Stripe-Signature`
  when `STRIPE_WEBHOOK_SECRET` is set, logs structured events
  (`type:"bookmycall_stripe_event"`), optional `BILLING_WEBHOOK_URL` forward.
- `api/portal.js` — Stripe Billing Portal session for cancel / update card /
  invoices / plan change (email must match the Stripe customer; derive the
  customer from the signed-in workspace once production auth/DB lands).
- `signup.html` — plan + billing picker with due-today copy, then straight
  to Checkout. `billing.html` — plan buttons start Checkout; existing
  subscribers manage/cancel in the portal (no duplicate subscriptions).
- No Stripe SDK dependency — REST API via `fetch`, form-encoded. No keys in
  code; see `.env.example`.

### Go-live checklist (Stripe)

1. Stripe Dashboard → create account, complete business/bank verification
   for live mode. Start in **test mode**.
2. No Stripe Products/Prices to create — checkout builds all 5 tiers with
   `price_data` (annual = 10× monthly, no setup line item).
3. Vercel → set `STRIPE_SECRET_KEY` (+ `SITE_URL`).
4. Stripe → Developers → Webhooks → add `https://<domain>/api/webhook` with
   events: `checkout.session.completed`, `customer.subscription.created`,
   `customer.subscription.updated`, `customer.subscription.deleted`,
   `customer.subscription.trial_will_end`, `invoice.paid`,
   `invoice.payment_failed`. Put the signing secret in
   `STRIPE_WEBHOOK_SECRET`.
5. Stripe → Settings → Billing → Customer portal → enable cancellation,
   payment-method update, invoice history (and plan switching if wanted).
6. Test end-to-end with card `4242 4242 4242 4242`: monthly (setup charged,
   trial starts), annual ($0 today), cancel during trial (no plan charge),
   failed-card and portal cancel paths. Then swap in live keys.
7. Before real customers: production auth + DB so webhook events flip the
   workspace server-side (trialing/active/past-due/cancelled), dunning
   emails for `invoice.payment_failed`, and sales-tax setup if applicable.

## Owner dashboard (/admin)
Private owner dashboard at `/admin` (noindex, not linked publicly, robots-disallowed):
visitors (today/7d/30d, pages, referrers, city/country, devices), Stripe customers,
subscriptions by plan/status, MRR, revenue, trials ending, payments, and website leads,
with search + CSV export. Auth: set `ADMIN_PASSWORD` in Vercel (bookmycallai →
Settings → Environment Variables → Production) and redeploy; without it /admin shows
setup instructions and admin APIs return 503. Visitor/lead events are stored durably
in a private Vercel Blob store (`BLOB_READ_WRITE_TOKEN`, auto-set when connected);
without it they fall back to in-memory (reset on cold start). Optional
`VISIT_WEBHOOK_URL` / `LEAD_WEBHOOK_URL` forwarding. Raw IPs are never stored.

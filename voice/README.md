# BookMyCall AI — Voice Calling (Retell AI, ready to connect)

Status: **prepared, NOT signed up, nothing spent.** Subham approves provider +
first spend before any account/number is created. Separate brand from
PulseCrafts; never deploy on pulsecrafts.com.

## Recommendation: Retell AI (pay-as-you-go)

Why: cheapest *complete* route that covers dental HIPAA without an enterprise
contract — free self-sign BAA, built-in US telephony ($2/mo number), inbound +
conditional call-forwarding model (client keeps their public number), SMS,
multilingual (EN/ES) agents, webhooks/API, 20 concurrent calls included,
~600 ms claimed response latency, no platform fee/minimum/contract, $10 free
credits, card only needed when buying a number / topping up.

### Comparison (official pricing pages, accessed 2026-12-29)

| | Retell AI | Vapi | Bland AI |
|---|---|---|---|
| All-in /min (lean prod stack) | **~$0.12** = infra $0.055 + Tell-1 LLM $0.035 + voice $0.015 + US telephony $0.015 | ~$0.082–0.129 = hosting $0.05 + Deepgram ~$0.01 + OpenAI $0.008–0.045 + ElevenLabs $0.015–0.024, Vapi telephony free | $0.14 Start / $0.12 Build (+$299/mo) for LLM+STT+TTS, **phone billed separately** (~$0.155 all-in est.) |
| Number | $2/mo US, $5 toll-free; own SIP free | 1 included (usage-only), 5 on Core $29/mo | Inbound number incl. on Start ($15/mo value); extra via carrier pass-through |
| Free start | $10 credits, no minimum/contract | $5 credits, 4 concurrent, 14-day retention | 2 credits, no card, 100 calls/day cap, 10 concurrent |
| HIPAA/BAA (dental) | **Self-sign BAA, no fee** | **$2,000/mo add-on** | BAA only on Enterprise (custom) |
| SMS | $0.01/msg; Retell SMS $20/mo + A2P registration ($4 low-vol brand + $15 campaign, one-time) | Via carrier/Twilio etc., assemble yourself | SMS/web chat Enterprise only per pricing table |
| Spanish | Multilingual agent config (EN/ES) | Yes, via transcriber/voice choice | Yes (voices), verify per plan |
| Inbound/forwarding | Buy number or SIP; conditional forwarding (busy/no-answer/after-hours) from client's line | Free US inbound number; import Twilio/Telnyx/SIP for outbound | Inbound number / BYO Twilio / SIP |
| Webhooks/API | Yes; `call_started/ended/analyzed`, HMAC signature | Yes, server messages | Yes, API/webhooks |
| Latency claim | ~600 ms | Provider-dependent | Not headline-quoted |
| Signup/card | Free signup; payment method to buy number/top up | Free start, prepaid credits | Start: no card required |

Sources (accessed 2026-12-29):
- Retell pricing: https://www.retellai.com/pricing
- Retell compliance/BAA: https://docs.retellai.com/general/compliance
- Retell webhook security: https://docs.retellai.com/features/secure-webhook
- Vapi pricing: https://vapi.ai/pricing
- Bland pricing: https://www.bland.ai/pricing

### Margin math (per client, 1 number $2/mo included, before Stripe/support)

Retell lean stack $0.12/min:

| Plan | Avg call | Minutes | Voice cost | Gross margin |
|---|---|---|---|---|
| Core $149 / 300 calls | 2 min | 600 | $74 | **$75 (50%)** |
| Core $149 / 300 calls | 3 min | 900 | $110 | **$39 (26%)** |
| Pro $249 / 700 calls | 2 min | 1,400 | $170 | **$79 (32%)** |
| Pro $249 / 700 calls | 3 min | 2,100 | $254 | **−$5 (−2%) LOSS** |

⚠️ Pro loses money if average calls hit 3 minutes at $0.12/min. Fixes, in order:
1. Tune LLM down after quality test — e.g. GPT-4.1 mini ($0.013/min) makes the
   stack ~$0.098/min: Pro 3-min cost $208, margin $41 (17%); Core 3-min $90,
   margin $59. Test Spanish + emergency handling before switching.
2. Keep prompt short (Retell scales LLM cost above 4,000 input tokens/turn).
3. Enforce overage ($0.75 Core / $0.50 Pro per call) and a fair-use minute cap;
   consider raising Pro price or cutting included calls before scaling sales.
Vapi lean (~$0.082) would margin better (Pro 3-min: $117 cost) but HIPAA at
$2,000/mo kills dental and it is more assembly; Bland (~$0.155) is worst
(Pro 3-min: $328 cost) with BAA/SMS locked to Enterprise.

## Exact next steps (after Subham approves)

1. Sign up free at Retell (dashboard.retellai.com) — see mailbox note below.
2. Self-sign BAA at click-agreements.retellai.com **before any patient call**.
3. Create agent "Mia" from `agent-prompt.md` + `config.example.json`
   (Tell-1, Retell platform voice, EN/ES multilingual, post-call analysis on).
4. Test free with web calls (booking / emergency / pricing / hours / Spanish /
   angry caller) using the $10 credits (~80 min at $0.12).
5. Add payment method, buy **1 US number ($2/mo)** for the demo/first client.
   **Expected first spend: $2** (+ any minimum credit top-up Retell requires at
   checkout — verify on screen; approve a cap of $20 to be safe).
6. Deploy `voice-webhook.js` as `/api/voice-webhook` (copy into `api/` only
   when deploying — this folder is staging), set env vars below, point the
   agent webhook URL at `https://bookmycall.pulsecrafts.com/api/voice-webhook`.
7. Per client: conditional call forwarding from their existing line
   (after-hours / no-answer / busy) to their Retell number; client keeps
   their public number. Test from an outside phone before go-live.
8. SMS (confirmation/reminders/text-back) is phase 2: A2P 10DLC registration
   ($4 + $15 one-time low-volume) + $20/mo Retell SMS + $0.01/msg, STOP/HELP
   + quiet hours. Do not promise live SMS until registered.

## Env vars needed (names only — values in Vercel, never in code/chat)

| Variable | Purpose |
|---|---|
| `RETELL_API_KEY` | API key **with webhook badge** — also verifies webhook HMAC |
| `RETELL_AGENT_ID_HVAC` / `RETELL_AGENT_ID_DENTAL` | Agent IDs after creation |
| `VOICE_WEBHOOK_FORWARD_URL` | Optional: forward call summaries (CRM/Sheets/Zapier) |
| `OWNER_ALERT_WEBHOOK_URL` | Optional: emergency/booking alert destination |

## Mailbox/domain gap

`hello@bookmycall.ai` / bookmycall.ai do **not exist yet**; customer-facing contact is sales@pulsecrafts.com for now (placeholder was in the
site). Sign up with an email Subham controls today, or buy the domain +
mailbox first (separate spend approval). Do not use a PulseCrafts mailbox for
the BookMyCall brand account if avoidable.

## Files

- `agent-prompt.md` — Mia prompt, HVAC + dental variants
- `config.example.json` — agent settings to mirror in Retell dashboard/API
- `voice-webhook.js` — webhook receiver (signature verify, structured log,
  booking extraction summary; no DB yet — dashboard wiring is next)

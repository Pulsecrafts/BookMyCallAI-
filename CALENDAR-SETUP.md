# Google Calendar setup — BookMyCall AI (owner only, internal)

Status: booking engine, demo booking, Cal.com/Calendly fallback and pending
bookings work today. Google Calendar direct booking switches on after the
owner completes these steps. Never share the client secret in chat.

## Exact steps for Subham
1. Go to https://console.cloud.google.com/ and create/select a project
   (e.g. "BookMyCall AI").
2. APIs & Services → Library → enable **Google Calendar API**.
3. APIs & Services → OAuth consent screen:
   - User type: External. App name: BookMyCall AI.
   - Support email: your email. Developer contact: your email.
   - Scopes: add `.../auth/calendar.events` and `.../auth/calendar.freebusy`.
   - While in Testing, add customer Google accounts as test users; publish
     the app (Google verification may be required for sensitive scopes)
     before onboarding general customers.
4. APIs & Services → Credentials → Create credentials → OAuth client ID:
   - Application type: **Web application**. Name: BookMyCall AI Web.
   - Authorised redirect URI (exact):
     `https://bookmycall.pulsecrafts.com/api/calendar/callback`
5. Copy the Client ID and Client secret.
6. Vercel → project **bookmycallai** → Settings → Environment Variables:
   add `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` (Production, sensitive),
   Save. Do not paste the secret in chat.
   (`CALENDAR_TOKEN_KEY` is already set — it encrypts customer tokens.)
7. Deployments → Redeploy latest production.
8. Test: sign in → Agent settings → Connect Google Calendar → approve →
   status shows connected → test booking from the demo/onboarding flow and
   confirm the event appears on that Google Calendar with caller details.

## How it works
- Customer clicks Connect in onboarding/Agent/Settings → Google OAuth
  (calendar.events + calendar.freebusy only) → tokens AES-256-GCM encrypted
  in private Vercel Blob, never shown in browser/admin.
- Mia/demo booking: check availability (working hours − existing bookings −
  Google free/busy) → capture caller name/phone/service/time → create Google
  Calendar event with caller details → confirmation. Double-booking returns
  alternative slots.
- No Google connection: booking stored as pending + .ics download, or the
  customer's Cal.com/Calendly link is offered. Outlook Calendar is roadmap.
- Disconnect button revokes Google access and deletes stored tokens.

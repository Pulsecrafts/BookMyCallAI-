# Search Console + Bing + GA4/Clarity setup (needs Subham accounts)

Site is ready: sitemap.xml (29 URLs), robots.txt, canonical/OG/schema on all pages, llms.txt, RSS feed.xml.
IndexNow key file + submission handled in deploy task (see report). Remaining steps need Subham's Google/Microsoft accounts.

## Google Search Console (domain property — best)
1. Go to https://search.google.com/search-console → Add property → Domain → `pulsecrafts.com`
   (covers bookmycall.pulsecrafts.com + main site in one property), OR URL-prefix `https://bookmycall.pulsecrafts.com`.
2. Domain property gives a TXT record like `google-site-verification=XXXX`. Add it in Squarespace DNS
   (account.squarespace.com → pulsecrafts.com → DNS) as TXT host `@`. Do NOT touch MX/SPF/DKIM records.
   Squarespace re-authentication (Google sign-in as sales@pulsecrafts.com) will be required — Subham does this himself.
3. Verify, then Sitemaps → submit `https://bookmycall.pulsecrafts.com/sitemap.xml`
   (and `https://pulsecrafts.com/sitemap.xml` for the main site).
4. URL Inspection → request indexing for homepage + top landing pages.
5. Check Coverage/Pages weekly; fix any "Alternate page with proper canonical" noise (expected for vercel.app duplicates).

## Bing Webmaster Tools
1. https://www.bing.com/webmasters → sign in (Microsoft account) → Import from Google Search Console (fastest)
   or add `https://bookmycall.pulsecrafts.com` and verify via DNS TXT / meta tag.
2. Submit sitemap. Bing also powers DuckDuckGo/Yahoo results. IndexNow submissions already notify Bing.

## GA4 + Microsoft Clarity (env-ready, currently OFF)
Code is deployed: `/api/config` reads env, `analytics.js` loads only if IDs set AND visitor consent granted.
1. Create GA4 property at https://analytics.google.com → copy Measurement ID `G-XXXXXXX`.
2. Create Clarity project at https://clarity.microsoft.com → copy Project ID.
3. In Vercel project `bookmycallai` → Settings → Environment Variables (Production):
   `GA4_MEASUREMENT_ID=G-XXXXXXX`, `CLARITY_PROJECT_ID=xxxxxxx`. Redeploy.
4. Note: first-party behaviour tracking + admin dashboard already work without GA4/Clarity.
   Privacy policy mentions first-party analytics; update it if GA4/Clarity are enabled.

## Honest ranking expectations
- Indexing: days to ~2 weeks after Search Console + IndexNow.
- Long-tail specialty pages ("AI receptionist for cardiology"): possible page-1 in 4–12 weeks with backlinks from directories.
- Head terms ("AI receptionist", "virtual receptionist pricing"): competitive, months, needs authority/backlinks/content.
- No ranking is guaranteed; directories + outreach + content cadence (2 articles/month) compound over time.

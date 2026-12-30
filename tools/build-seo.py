#!/usr/bin/env python3
"""Generate BookMyCall AI SEO landing pages, insights hub/articles, sitemap,
robots, llms.txt, RSS, 404. Re-run after editing data below."""
import json, html, os, datetime
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://bookmycall.pulsecrafts.com"
DATE = "2026-12-30"
PRICING = "Plans from $9/mo USD (25 answered calls) to $349/mo USD (1,100 calls), no setup fee, $0 due today on a 14-day card-first trial."
DISCLOSURE = "BookMyCall AI is a product of PulseCrafts LLC, its parent company."
HONEST = ("After signup we configure your receptionist, you approve a test call, then call "
          "forwarding goes live. Live calling is activated during setup, not instantly at checkout.")

def esc(s): return html.escape(s, quote=True)

NAV = """<header class="site-header">
  <a class="brand" href="/" aria-label="BookMyCall AI home"><img src="/logo.svg" alt="BookMyCall AI logo" class="brand-logo" width="44" height="44">
  <span><strong>BookMyCall <span class="brand-accent">AI</span></strong><small>Never miss a booking</small></span></a>
  <nav class="main-nav" aria-label="Main"><a href="/#demo">Live demo</a><a href="/#how">How it works</a><a href="/insights">Insights</a><a href="/#pricing">Pricing</a><a href="/compliance">Compliance</a><a href="/login.html">Log in</a></nav>
  <a class="btn btn-primary header-cta" href="/signup.html">Start 14-day trial</a>
</header>"""

FOOTER_LINKS = [
 ("AI receptionist for doctors","/ai-receptionist-for-doctors"),
 ("AI receptionist for dental","/ai-receptionist-for-dental-practices"),
 ("AI receptionist for HVAC","/ai-receptionist-for-hvac"),
 ("After-hours answering service","/after-hours-answering-service"),
 ("Missed-call text back","/missed-call-text-back"),
 ("AI appointment booking","/ai-appointment-booking"),
 ("Virtual receptionist pricing","/virtual-receptionist-pricing"),
 ("AI vs answering service","/ai-receptionist-vs-answering-service"),
 ("Insights","/insights"),
 ("Medical answering service","/medical-answering-service"),
 ("Dental answering service","/dental-answering-service"),
 ("HVAC answering service","/hvac-answering-service"),
 ("24/7 answering service","/24-7-answering-service"),
 ("Spanish answering service","/spanish-answering-service"),
 ("AI receptionist for small business","/ai-receptionist-for-small-business"),
]
def footer():
    links = " · ".join(f'<a href="{u}">{esc(t)}</a>' for t,u in FOOTER_LINKS)
    return f"""<footer class="site-footer">
  <img src="/logo.svg" alt="BookMyCall AI logo" class="footer-logo" width="56" height="56" loading="lazy">
  <p><strong>BookMyCall AI</strong> — never miss a booking · <a href="mailto:sales@pulsecrafts.com">sales@pulsecrafts.com</a> · <a href="{BASE}">bookmycall.pulsecrafts.com</a></p>
  <nav class="seo-footer-links" aria-label="Popular pages">{links}</nav>
  <p class="fineprint">AI receptionist for physician practices, dental, and HVAC across the USA. · <a href="/privacy">Privacy</a> · <a href="/terms">Terms</a> · <a href="/compliance">Compliance &amp; BAA</a></p>
  <p class="parent-disclosure">{DISCLOSURE}</p></footer>"""

def head(title, desc, path, schemas, og_type="website"):
    url = BASE + path
    ld = "\n".join(f'<script type="application/ld+json">{json.dumps(s, ensure_ascii=False)}</script>' for s in schemas)
    return f"""<!DOCTYPE html>
<html lang="en-US"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="en-US" href="{url}"><link rel="alternate" hreflang="x-default" href="{url}">
<meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}">
<meta property="og:type" content="{og_type}"><meta property="og:url" content="{url}">
<meta property="og:site_name" content="BookMyCall AI"><meta property="og:locale" content="en_US">
<meta property="og:image" content="{BASE}/logo.svg"><meta property="og:image:alt" content="BookMyCall AI logo">
<meta name="twitter:card" content="summary"><meta name="twitter:title" content="{esc(title)}">
<meta name="twitter:description" content="{esc(desc)}"><meta name="twitter:image" content="{BASE}/logo.svg">
<meta name="theme-color" content="#1e1b4b"><link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/logo.svg"><link rel="icon" href="/logo.svg">
<link rel="stylesheet" href="/styles.css"><link rel="stylesheet" href="/ux.css"><link rel="stylesheet" href="/seo.css">
{ld}
</head>"""

def breadcrumb(items):
    return {"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
        {"@type":"ListItem","position":i+1,"name":n,"item":BASE+u} for i,(n,u) in enumerate(items)]}

def faq_schema(faqs):
    return {"@context":"https://schema.org","@type":"FAQPage","mainEntity":[
        {"@type":"Question","name":q,"acceptedAnswer":{"@type":"Answer","text":a}} for q,a in faqs]}

OFFERS = {"@type":"AggregateOffer","lowPrice":"9","highPrice":"349","priceCurrency":"USD","offerCount":"5"}

def landing_schema(p):
    return [
      {"@context":"https://schema.org","@type":"WebPage","name":p["title"],"url":BASE+"/"+p["slug"],
       "description":p["desc"],"inLanguage":"en-US",
       "isPartOf":{"@type":"WebSite","name":"BookMyCall AI","url":BASE+"/"}},
      {"@context":"https://schema.org","@type":"Service","name":p["h1"],"serviceType":"AI receptionist / virtual answering service",
       "provider":{"@type":"Organization","name":"PulseCrafts LLC","url":BASE+"/"},
       "areaServed":{"@type":"Country","name":"United States"},"offers":OFFERS},
      {"@context":"https://schema.org","@type":"SoftwareApplication","name":"BookMyCall AI",
       "applicationCategory":"BusinessApplication","operatingSystem":"Web","url":BASE+"/",
       "inLanguage":["en-US","es"],"offers":OFFERS,
       "parentOrganization":{"@type":"Organization","name":"PulseCrafts LLC"}},
      breadcrumb([("Home","/"),(p["crumb"],"/"+p["slug"])]),
      faq_schema(p["faqs"]),
    ]

# slug, crumb, title, desc, h1, eyebrow, intro, pains[(h,p)], intake[list], scenarios[list], safety, faqs, related[slugs]
LANDINGS = []
def L(**kw): LANDINGS.append(kw)

MED_FAQS = [
 ("Does the AI give medical advice?","Never. Mia captures the reason for visit in the caller's own words, books or routes the request, and directs red-flag symptoms such as chest pain or shortness of breath to 911/emergency care while alerting your practice."),
 ("What about HIPAA and a BAA?","A BAA is available on request and countersigned before any patient call goes live. We do not claim HIPAA compliance is live today; founding setup includes the BAA and subprocessor review. See our Compliance page."),
 ("When does it go live?",HONEST),
 ("How much does it cost?",PRICING+" Annual billing is 2 months free, and you can cancel in the Stripe billing portal."),
]
HVAC_FAQS = [
 ("What happens on a no-heat or no-cool emergency?","Mia asks about vulnerable people at home, captures address and equipment details, and escalates to your on-call tech using your rules — or books the first available window if the caller prefers."),
 ("Will it quote prices?","Only prices you approve, such as a diagnostic fee. Everything else is booked with exact pricing confirmed on site."),
 ("When does it go live?",HONEST),
 ("How much does it cost?",PRICING+" Annual billing is 2 months free, and you can cancel in the Stripe billing portal."),
]

L(slug="ai-receptionist-for-doctors", crumb="AI receptionist for doctors",
 title="AI Receptionist for Doctors & Medical Practices | BookMyCall AI",
 desc="AI receptionist for physician practices of every specialty: after-hours and overflow answering in English/Spanish, appointment booking, refill routing, emergency escalation. From $9/mo, no setup fee.",
 h1="AI receptionist for doctors and medical practices",
 eyebrow="For physician practices across the USA",
 intro="Patients call when the front desk is busiest — lunch, evenings, weekends, Monday morning. BookMyCall AI answers those after-hours and overflow calls in English and Spanish, books the right appointment type with the right provider, routes refill and insurance requests correctly, and escalates true emergencies. Your existing number keeps working; calls simply forward when your team cannot pick up.",
 pains=[("Missed calls become another practice's patients","A caller who reaches voicemail rarely leaves a message — they call the next practice on the list. Answering every call, including evenings and weekends, keeps new-patient enquiries inside your practice."),
        ("Front desk overload","Check-in, insurance questions and ringing phones compete for the same people. Overflow answering absorbs routine booking and rescheduling so staff can focus on patients in the room."),
        ("After-hours anxiety calls","Worried patients need a calm, structured response: capture the concern in their words, apply your escalation rules, and alert the on-call provider only when it matters.")],
 intake=["New vs established patient, provider preference, reason for visit in caller's words","Appointment type and duration per specialty (new patient, follow-up, procedure, telehealth)","Insurance carrier captured for verification — coverage is never promised","Prescription refill requests routed to the provider, never approved by AI","Red-flag symptoms directed to 911/emergency care with a practice alert"],
 scenarios=["Evening new-patient booking with insurance capture","Weekend reschedule without staff involvement","Refill request routed for provider review","Spanish-speaking caller booked in Spanish"],
 safety="Mia never diagnoses, triages beyond your written escalation rules, or gives medical advice. A BAA is countersigned before patient calls go live; HIPAA compliance is not claimed as live today.",
 faqs=MED_FAQS, related=["ai-receptionist-for-primary-care","after-hours-answering-service","virtual-receptionist-pricing"])

L(slug="ai-receptionist-for-dental-practices", crumb="AI receptionist for dental",
 title="AI Receptionist for Dental Practices | BookMyCall AI",
 desc="Dental AI receptionist: answers after-hours and overflow calls, books hygiene and exam appointments, triages dental emergencies, sends reminders and review requests. From $9/mo, no setup fee.",
 h1="AI receptionist for dental practices",
 eyebrow="For dental offices across the USA",
 intro="Dental patients call in pain, after work, and on weekends — exactly when the office is closed. BookMyCall AI answers in English and Spanish, books hygiene, exam and treatment appointments, distinguishes a true dental emergency from a Monday-morning problem, and sends reminders that reduce no-shows.",
 pains=[("Emergency calls at 9pm","A cracked tooth or swelling needs a structured response and, when your rules say so, escalation to the on-call dentist — not a voicemail box."),
        ("Hygiene recall gaps","Unbooked recall patients drift away. Capturing every inbound call and texting back missed ones keeps chairs filled."),
        ("No-shows","Confirmation plus 24-hour and 2-hour reminders, with easy rescheduling by phone or text, protect the schedule.")],
 intake=["New vs existing patient, reason for visit, pain/swelling/trauma screening per your rules","Appointment types: hygiene, exam, emergency slot, treatment consult","Insurance captured for verification, never promised","Approved fees only (e.g. exam/X-ray) quoted; treatment pricing confirmed in office"],
 scenarios=["Sunday toothache triaged and booked into Monday emergency slot","New patient exam + hygiene booked after hours","Missed call texted back and converted to a booking","Reminder reschedule handled without staff"],
 safety="Mia follows your emergency rules and never diagnoses. A BAA is countersigned before patient calls go live; HIPAA compliance is not claimed as live today.",
 faqs=MED_FAQS, related=["ai-receptionist-for-doctors","missed-call-text-back","ai-appointment-booking"])

L(slug="ai-receptionist-for-hvac", crumb="AI receptionist for HVAC",
 title="AI Receptionist for HVAC Companies | BookMyCall AI",
 desc="HVAC AI receptionist: answers no-cool/no-heat emergency calls 24/7, books service windows, checks service area, texts back missed calls. English/Spanish. From $9/mo, no setup fee.",
 h1="AI receptionist for HVAC companies",
 eyebrow="For HVAC contractors across the USA",
 intro="When the AC dies at 11pm in July, the first company to answer gets the job. BookMyCall AI answers after-hours and overflow calls in English and Spanish, screens for vulnerable people at home, checks your service area, books a dispatch-ready service window, and escalates true emergencies to your on-call tech.",
 pains=[("After-hours emergencies go to competitors","Homeowners with no heat or no cooling do not wait for office hours. Answering instantly keeps the job — and the replacement-system lead — with you."),
        ("Peak-season overflow","Heat waves bury the phones. Overflow answering captures every caller with address, equipment and problem details instead of losing them to voicemail."),
        ("Unqualified calls waste dispatch","Service-area and job-type screening means your board only gets work you actually want.")],
 intake=["Name, address, service-area check, equipment type and age if known","Problem description, vulnerable occupants (elderly, baby, medical equipment)","Approved diagnostic fee quoted only if you authorise it","Emergency escalation to on-call tech per your rules, with full job notes"],
 scenarios=["11pm no-cool call booked into 8–10am window with text confirmation","No-heat call with elderly occupant escalated tonight","Tune-up booking during a busy Monday","Missed call texted back and booked by SMS"],
 safety="Mia quotes only prices you approve and escalates using your written rules. Every call produces a recording, transcript and summary in your dashboard.",
 faqs=HVAC_FAQS, related=["after-hours-answering-service","missed-call-text-back","ai-receptionist-vs-answering-service"])

def specialty(slug, name, title_name, intro, pains, intake, scenarios):
    L(slug=slug, crumb=f"AI receptionist for {name}",
     title=f"AI Receptionist for {title_name} | BookMyCall AI",
     desc=f"AI receptionist configured for {name}: after-hours answering, specialty appointment types, intake capture, emergency escalation, English/Spanish. From $9/mo USD, no setup fee, 14-day trial.",
     h1=f"AI receptionist for {name}", eyebrow=f"Configured for {name} practices in the USA",
     intro=intro, pains=pains, intake=intake, scenarios=scenarios,
     safety="Mia never diagnoses or gives medical advice. She captures the reason for visit in the caller's own words and follows your written escalation rules. A BAA is countersigned before patient calls go live; HIPAA compliance is not claimed as live today.",
     faqs=MED_FAQS, related=["ai-receptionist-for-doctors","after-hours-answering-service","virtual-receptionist-pricing"])

specialty("ai-receptionist-for-primary-care","primary care","Primary Care & Family Medicine",
 "Primary care phones never stop: new patients, annual physicals, sick visits, refills, forms. BookMyCall AI absorbs after-hours and overflow volume, books the right visit type and length, routes refills for provider review, and escalates red-flag symptoms immediately.",
 [("Monday-morning phone surge","Weekend illness turns into a Monday queue. Overflow answering books sick visits while your team rooms patients."),
  ("Refill and form requests","Routine requests are captured with pharmacy and medication details and routed — not left on voicemail."),
  ("Chronic-care follow-ups","Follow-up and annual-visit booking happens on the first call, in English or Spanish.")],
 ["New/established patient, provider, visit type: annual, sick, follow-up, telehealth","Reason for visit in caller's words; red-flag screening per your rules","Insurance captured for verification; refill requests routed to provider"],
 ["Evening sick-visit booking for next morning","Annual physical scheduled with insurance capture","Refill request routed with pharmacy details"])

specialty("ai-receptionist-for-pediatrics","pediatrics","Pediatrics",
 "Parents call at night when a child is sick and they are scared. BookMyCall AI answers calmly in English or Spanish, captures symptoms in the parent's words, applies your escalation rules, and books the morning sick slot — or directs emergencies to 911 while alerting your practice.",
 [("Night-time parent anxiety","A structured, empathetic answer at 2am beats voicemail — and keeps families loyal to your practice."),
  ("Well-child scheduling backlog","Well visits, vaccine appointments and school forms get booked without tying up nurses."),
  ("Sibling and multi-child booking","Intake captures each child correctly so the schedule stays clean.")],
 ["Child name/DOB only if your intake requires it, parent contact, reason for visit","Visit types: well-child, sick, vaccine, follow-up, telehealth","Red-flag symptoms (breathing difficulty, dehydration signs) directed to emergency care per your rules"],
 ["Night fever call booked into morning sick clinic","Well-child visit + vaccines scheduled","Spanish-speaking parent booked with interpreter note"])

specialty("ai-receptionist-for-cardiology","cardiology","Cardiology",
 "Cardiology callers include worried patients with symptoms that cannot wait for voicemail. BookMyCall AI captures the concern in the caller's words, directs red-flag symptoms such as chest pain or shortness of breath to 911 immediately, alerts your practice, and books routine consults, follow-ups and testing visits after hours.",
 [("Symptom calls after hours","Chest pain and breathlessness must reach emergency care fast, with your team alerted — every time, including weekends."),
  ("Referral intake","Referring provider, reason for referral and records status captured on the first call."),
  ("Testing and follow-up scheduling","Echo, stress test and follow-up visit types booked with correct durations.")],
 ["Referral source, reason for visit, provider preference","Visit types: new consult, follow-up, testing, device check, telehealth","Red-flag protocol: 911 direction + immediate practice alert"],
 ["After-hours symptom call directed to 911, practice alerted","New referral consult booked with records request noted","Device-check follow-up rescheduled by text"])

specialty("ai-receptionist-for-dermatology","dermatology","Dermatology",
 "Dermatology demand is high and schedules are full — every missed call is a cosmetic or medical patient booking elsewhere. BookMyCall AI answers overflow and after-hours calls, books medical and cosmetic visit types correctly, and captures procedure interest without quoting unapproved prices.",
 [("Cosmetic enquiry capture","Botox, filler and laser enquiries are captured with treatment interest and booked into consult slots."),
  ("Full-schedule overflow","When the front desk is checking in a waiting room, overflow calls still get answered and booked."),
  ("Procedure follow-ups","Post-procedure concern calls are captured and routed per your rules.")],
 ["Medical vs cosmetic visit type, provider, treatment interest","Insurance for medical visits captured for verification","Only approved consult fees quoted; treatment pricing confirmed in office"],
 ["Evening cosmetic consult booked","Skin-check appointment scheduled after hours","Post-procedure concern routed to clinical team"])

specialty("ai-receptionist-for-orthopedics","orthopedics","Orthopedics",
 "Injuries happen on weekends, on fields and at work. BookMyCall AI answers injury calls after hours, captures mechanism and body part in the caller's words, directs emergencies appropriately, and books urgent and routine orthopedic visits with correct intake for imaging and referrals.",
 [("Weekend sports injuries","Saturday sprains and fractures need Monday slots or urgent direction — captured, not voicemailed."),
  ("Workers' comp and referral intake","Employer, claim and referral details captured on first contact."),
  ("Post-op concern calls","Structured capture and routing per your surgical team's rules.")],
 ["Body part, injury mechanism, imaging already done, referral source","Visit types: new injury, follow-up, post-op, injection, telehealth","Red flags (open fracture, neuro symptoms) directed to emergency care"],
 ["Sunday ankle injury booked into Monday urgent slot","Workers' comp intake captured completely","Post-op concern routed to on-call provider"])

specialty("ai-receptionist-for-urgent-care","urgent care","Urgent Care",
 "Urgent care is a volume and speed business: callers want to know wait times, services and whether to come in now. BookMyCall AI answers every call in English and Spanish, captures reason for visit, directs true emergencies to 911, and books or queues visits per your rules.",
 [("Call spikes during flu season","Overflow answering keeps wait-time and service questions from overwhelming check-in staff."),
  ("After-hours direction","Callers learn your hours, services and next opening — or get emergency direction when needed."),
  ("Occupational health bookings","DOT physicals, drug screens and employer visits captured with correct details.")],
 ["Reason for visit, age group, insurance capture","Visit types: walk-in guidance, booked visit, occupational health","Red-flag direction to 911/ER per your protocol"],
 ["Evening flu-symptom call booked for morning","Employer DOT physical scheduled","Spanish caller given hours and directions in Spanish"])

specialty("ai-receptionist-for-psychiatry","psychiatry & therapy","Psychiatry & Therapy Practices",
 "Mental-health callers need privacy, calm and correct routing — including crisis safety. BookMyCall AI answers after-hours and overflow calls discreetly, books intake and follow-up sessions, and follows your crisis protocol, including directing callers in crisis to 988/911 resources per your rules.",
 [("Crisis-call safety","Callers expressing suicidal intent are directed to 988 (Suicide and Crisis Lifeline) and emergency services per your written protocol, with your team alerted."),
  ("Intake without phone tag","New-patient intake details captured privately on the first call."),
  ("Session rescheduling","Routine reschedules handled without therapist involvement.")],
 ["New vs existing patient, provider/therapist preference, session type","Insurance captured for verification; self-pay rates quoted only if approved","Crisis protocol with 988/911 direction and practice alert"],
 ["Evening intake booked with preferred therapist","Crisis caller directed to 988, practice alerted","Follow-up session rescheduled by text"])

specialty("ai-receptionist-for-physiotherapy-chiropractic","physiotherapy & chiropractic","Physiotherapy & Chiropractic",
 "Rehab and chiropractic practices live on recurring visits and fast first appointments. BookMyCall AI answers after-hours calls, books evaluations and follow-up series, captures injury and referral details, and sends reminders that cut no-shows.",
 [("First-visit speed","A caller in pain books with whoever answers first. After-hours answering wins the evaluation."),
  ("Series scheduling","Recurring visit patterns captured and booked correctly."),
  ("No-show reduction","Confirmations and reminders with easy rescheduling protect therapist schedules.")],
 ["Injury/condition in caller's words, referral source, insurance capture","Visit types: evaluation, follow-up, maintenance, telehealth check-in","Red flags (cauda equina symptoms, trauma) directed to emergency care"],
 ["Evening back-pain call booked for next-day evaluation","Visit series scheduled with reminders","Missed call texted back and converted"])

L(slug="after-hours-answering-service", crumb="After-hours answering service",
 title="After-Hours Answering Service with AI Booking | BookMyCall AI",
 desc="After-hours answering service that books appointments, triages emergencies and texts back missed calls — for doctors, dental and HVAC. English/Spanish, from $9/mo USD, no setup fee.",
 h1="After-hours answering service that actually books",
 eyebrow="Nights, weekends and holidays — covered",
 intro="Traditional answering services take messages. BookMyCall AI finishes the job: it answers after-hours calls in English and Spanish, books the appointment into your calendar, escalates emergencies to your on-call person, and sends you a transcript and summary before morning.",
 pains=[("Messages are not bookings","A message slip still needs a callback — by then the caller may have booked a competitor. Booking on the first call closes the loop."),
        ("Per-minute billing surprises","Long, anxious calls cost more with per-minute services. BookMyCall AI charges per answered call, so call length does not change the price."),
        ("Weekend and holiday gaps","Coverage does not depend on staffing a rota; forwarding switches on whenever you are closed or busy.")],
 intake=["Your hours, services, providers/techs and escalation rules configured in setup","Emergency definitions per specialty or trade, written by you","Calendar booking with double-booking prevention; pending booking + calendar file if no calendar connected"],
 scenarios=["11pm HVAC emergency escalated to on-call tech","Sunday dental pain booked into Monday emergency slot","Holiday-week clinic calls answered and scheduled"],
 safety="Emergency rules are yours: red-flag medical symptoms go to 911 with a practice alert; HVAC emergencies escalate to your on-call tech. Mia never diagnoses or gives medical advice.",
 faqs=[("How is this different from a traditional answering service?","A traditional service takes a message for callback. BookMyCall AI books the appointment, sends confirmations and reminders, texts back missed calls, and escalates emergencies using your rules — at a flat per-call price."),
       ("Do I need a new phone number?","No. Your existing number forwards after-hours or on overflow — your choice."),
       ("When does it go live?",HONEST),("How much does it cost?",PRICING)],
 related=["ai-receptionist-vs-answering-service","missed-call-text-back","virtual-receptionist-pricing"])

L(slug="missed-call-text-back", crumb="Missed-call text back",
 title="Missed-Call Text Back for Clinics & HVAC | BookMyCall AI",
 desc="Automatic missed-call text back: every unanswered call gets an instant SMS and two-way texting to book the job. For doctors, dental and HVAC. From $9/mo USD, no setup fee.",
 h1="Missed-call text back that recovers the booking",
 eyebrow="For doctors, dental and HVAC across the USA",
 intro="Most callers who hit voicemail never leave a message — they move on. BookMyCall AI texts back missed calls automatically, continues the conversation by two-way SMS in English or Spanish, and books the appointment or job without your team lifting a finger.",
 pains=[("Voicemail is where leads die","An instant text — 'Sorry we missed you, how can we help?' — restarts the conversation while intent is still high."),
        ("Busy-signal losses at peak","Overflow moments no longer mean lost patients or jobs; every missed call gets a text."),
        ("After-hours enquiries","Night-time callers can book by text and wake up confirmed.")],
 intake=["Missed-call detection on your existing number via forwarding setup","Two-way SMS booking with the same intake rules as voice","Opt-out handling and consent language included in setup"],
 scenarios=["Missed new-patient call converted to a booked exam by text","HVAC caller books a service window over SMS","Spanish text conversation completed in Spanish"],
 safety="SMS is sent with opt-out handling; message content follows your approved templates and intake rules. Healthcare practices: a BAA is countersigned before patient communication goes live.",
 faqs=[("Does text-back work with my existing number?","Yes — setup uses call forwarding from your existing number; customers keep dialling the number they know."),
       ("Can customers book entirely by text?","Yes. Two-way SMS captures details and books into your calendar, with confirmation and reminders."),
       ("When does it go live?",HONEST),("How much does it cost?",PRICING)],
 related=["after-hours-answering-service","ai-appointment-booking","ai-receptionist-for-hvac"])

L(slug="ai-appointment-booking", crumb="AI appointment booking",
 title="AI Appointment Booking by Phone & Text | BookMyCall AI",
 desc="AI appointment booking: callers book, reschedule and cancel by phone or text, 24/7, in English/Spanish, with reminders. For doctors, dental and HVAC. From $9/mo USD.",
 h1="AI appointment booking by phone and text",
 eyebrow="Booking, rescheduling and reminders — handled",
 intro="BookMyCall AI checks real availability, prevents double-booking, and confirms every appointment by text and email. Callers book, reschedule or cancel by voice or SMS, in English or Spanish, at any hour — while your team focuses on the people in front of them.",
 pains=[("Phone tag wastes staff time","Routine booking and rescheduling calls are handled end-to-end, including after hours."),
        ("Double-booking risk","Availability checks and conflict prevention keep the calendar clean."),
        ("No-shows","Confirmation plus 24-hour and 2-hour reminders with one-step rescheduling.")],
 intake=["Appointment types, durations, providers/techs and working hours","Google Calendar direct booking when connected; Cal.com/Calendly link fallback","Pending booking with calendar file if no calendar is connected yet"],
 scenarios=["New patient books the correct visit length first time","Caller reschedules by text at 9pm","HVAC service window booked with address and job notes"],
 safety="Booking rules, buffers and escalation paths are configured with you during founding setup and test-approved before go-live.",
 faqs=[("Which calendars work today?","Google Calendar direct booking when connected in setup, plus Cal.com/Calendly booking links. Outlook Calendar is on the roadmap and labelled as such."),
       ("What if no calendar is connected?","Bookings are captured as pending with a downloadable calendar file and full caller details, clearly labelled until a calendar is connected."),
       ("When does it go live?",HONEST),("How much does it cost?",PRICING)],
 related=["missed-call-text-back","ai-receptionist-for-doctors","virtual-receptionist-pricing"])

L(slug="ai-receptionist-vs-answering-service", crumb="AI vs answering service",
 title="AI Receptionist vs Answering Service: Cost & Features | BookMyCall AI",
 desc="Compare AI receptionist vs traditional answering service on cost, booking, emergency triage, text-back and languages. BookMyCall AI from $9/mo USD, per answered call, no setup fee.",
 h1="AI receptionist vs answering service",
 eyebrow="An honest cost and capability comparison",
 intro="Traditional answering services employ human operators who take messages, usually billed per minute. An AI receptionist answers instantly, books appointments, texts back missed calls and escalates emergencies — billed per answered call. Here is how they compare for doctors, dental and HVAC businesses.",
 pains=[("Cost structure","Per-minute billing punishes long calls; per-call pricing is predictable. BookMyCall AI starts at $9/mo for 25 answered calls with no setup fee."),
        ("Booking vs messages","Answering services typically relay messages for callback. AI booking closes the appointment on the first call."),
        ("Consistency and languages","AI applies your intake and escalation rules identically on every call, in English and Spanish, at 3pm or 3am.")],
 intake=["Compare: cost per booked appointment, not cost per minute","Ask any vendor: booking, text-back, reminders, emergency rules, BAA","Check trial terms and cancellation before signing a contract"],
 scenarios=["300 calls/month: message-taking vs booked appointments","After-hours emergency: relay vs rule-based escalation","Spanish caller: interpreter delay vs instant Spanish"],
 safety="Humans still matter: complex, sensitive or angry callers should reach your team. BookMyCall AI escalates using your rules and every call is recorded and transcribed for review.",
 faqs=[("Is an AI receptionist cheaper than an answering service?","For most small practices and contractors, per-call AI pricing ($9–$349/mo) is cheaper than per-minute human answering at similar volume, and it includes booking and text-back. Compare cost per booked appointment."),
       ("Will callers know it is AI?","Mia identifies as your AI receptionist. Transparency is built into the greeting."),
       ("When does it go live?",HONEST),("How much does BookMyCall AI cost?",PRICING)],
 related=["after-hours-answering-service","virtual-receptionist-pricing","ai-receptionist-for-doctors"])

L(slug="virtual-receptionist-pricing", crumb="Virtual receptionist pricing",
 title="Virtual Receptionist Pricing (2026): AI Plans from $9/mo | BookMyCall AI",
 desc="Virtual receptionist pricing explained: per-minute vs per-call vs per-customer, plus BookMyCall AI plans $9–$349/mo USD, no setup fee, 14-day card-first trial, $0 due today.",
 h1="Virtual receptionist pricing, explained",
 eyebrow="Per-minute, per-call and per-customer — decoded",
 intro="Virtual receptionist pricing comes in three flavours: per minute (human answering services), per unique customer, and per answered call. BookMyCall AI uses flat per-call pricing so a long, careful call costs the same as a short one — from $9/month for 25 answered calls to $349/month for 1,100.",
 pains=[("Starter $9/mo — 25 calls","For solo practices and small contractors testing after-hours coverage. Overage $0.60/call."),
        ("Growth $49/mo — 100 calls · Core $149/mo — 300 calls","For busy clinics and HVAC teams covering evenings, weekends and overflow. Core overage $0.75/call."),
        ("Pro $249/mo — 700 calls · Scale $349/mo — 1,100 calls","For multi-provider practices and larger contractors. Annual billing is 2 months free on every plan.")],
 intake=["Spam and sub-15-second calls excluded from your call count","No setup fee — done-for-you setup included free","$0 due today; 14-day card-first trial; cancel in Stripe portal"],
 scenarios=["25-call starter covering weekends only","300-call core covering after-hours + overflow","Annual plan saving two months"],
 safety="Prices are in USD. Founding-pilot setup includes configuration and a test call you approve before forwarding goes live.",
 faqs=[("Is there a setup fee?","No. Done-for-you setup is included free on every plan."),
       ("What counts as a call?","An answered call. Spam and sub-15-second calls are excluded."),
       ("When does it go live?",HONEST),
       ("Can I cancel anytime?","Yes — cancel in the Stripe billing portal, including during the trial, and the first plan charge never happens.")],
 related=["ai-receptionist-vs-answering-service","after-hours-answering-service","ai-receptionist-for-hvac"])

# --- Expansion 2026-12-30: high-intent + remaining specialties ---
specialty("ai-receptionist-for-internal-medicine","internal medicine","Internal Medicine",
 "Internal medicine practices juggle chronic-care follow-ups, new-patient consults, refills and forms. BookMyCall AI answers after-hours and overflow calls, books the right visit length, routes refills to the provider, and escalates red-flag symptoms immediately.",
 [("Chronic-care scheduling","Diabetes, hypertension and follow-up visits booked on first call, in English or Spanish."),
  ("Refill volume","Refill requests captured with pharmacy details and routed, never approved by AI."),
  ("New-patient intake","Reason for visit, referring provider and insurance captured before the visit.")],
 ["New/established patient, provider, visit type and duration","Reason for visit in caller's words; red-flag screening per your rules","Insurance captured for verification; refills routed to provider"],
 ["Evening follow-up booking","Refill request routed with pharmacy","Spanish new-patient intake"])

specialty("ai-receptionist-for-obgyn","OB/GYN","OB/GYN Practices",
 "OB/GYN callers include pregnant patients with urgent concerns and patients booking routine care. BookMyCall AI answers discreetly in English and Spanish, applies your obstetric escalation rules, books prenatal and gynecology visits, and alerts your team when your protocol requires it.",
 [("Pregnancy concern calls","Structured capture and escalation per your written protocol, day or night."),
  ("Prenatal scheduling","Recurring prenatal visits booked with correct timing and provider."),
  ("Privacy and discretion","Calm, private intake without phone tag or voicemail.")],
 ["Prenatal vs gynecology visit type, provider, reason in caller's words","Urgent symptoms handled per your protocol with practice alert","Insurance captured for verification"],
 ["After-hours pregnancy concern escalated per protocol","Prenatal series booked","Annual exam scheduled"])

specialty("ai-receptionist-for-ophthalmology","ophthalmology & optometry","Ophthalmology & Optometry",
 "Eye-care practices field urgent vision-change calls alongside routine exams and optical enquiries. BookMyCall AI captures symptoms in the caller's words, directs emergencies per your rules, and books exams, follow-ups and procedure consults after hours.",
 [("Urgent vision symptoms","Sudden vision loss, flashes or eye injury captured and escalated per your protocol."),
  ("Exam scheduling","Comprehensive, contact-lens and follow-up visit types booked correctly."),
  ("Optical enquiries","Hours, services and approved fees answered without staff time.")],
 ["Reason for visit, provider, exam type, insurance/vision plan capture","Red-flag eye symptoms directed per your rules","Procedure interest captured, pricing confirmed in office"],
 ["Weekend vision-change call escalated","Annual exam booked after hours","Contact-lens follow-up scheduled"])

specialty("ai-receptionist-for-ent","ENT","ENT Practices",
 "ENT practices handle sinus, ear, throat, allergy and hearing concerns with high call volume. BookMyCall AI answers overflow and after-hours calls, books visit types correctly, and escalates airway or bleeding concerns per your rules.",
 [("High routine volume","Sinus, ear pain and allergy visits booked without tying up staff."),
  ("Urgent concerns","Breathing difficulty or uncontrolled bleeding directed to emergency care with practice alert."),
  ("Hearing and allergy intake","Reason, referral and insurance captured on first call.")],
 ["Reason for visit, provider, referral source, insurance capture","Visit types: new, follow-up, allergy, hearing, procedure consult","Red-flag protocol per your rules"],
 ["Evening ear-pain visit booked","Allergy consult scheduled","Urgent concern escalated"])

specialty("ai-receptionist-for-gastroenterology","gastroenterology","Gastroenterology",
 "Gastroenterology scheduling involves referrals, procedures and preparation questions. BookMyCall AI captures referral and reason for visit, books consults and follow-ups, routes procedure-prep questions to your team, and escalates red-flag symptoms per your protocol.",
 [("Referral intake","Referring provider, reason and records status captured first call."),
  ("Procedure scheduling support","Consult and follow-up booking with correct durations; prep questions routed, not improvised."),
  ("Symptom concern calls","Severe pain or bleeding directed per your emergency protocol.")],
 ["Referral source, reason in caller's words, provider preference","Visit types: consult, follow-up, procedure-related, telehealth","Insurance captured for verification"],
 ["New referral consult booked","Prep question routed to clinical team","Follow-up rescheduled by text"])

specialty("ai-receptionist-for-neurology","neurology","Neurology",
 "Neurology callers may report symptoms that need urgent direction. BookMyCall AI captures the concern in the caller's words, directs stroke signs and other red flags to 911 immediately, alerts your practice, and books routine consults and follow-ups after hours.",
 [("Red-flag safety","Face/arm/speech stroke signs and other emergencies directed to 911 with practice alert."),
  ("Referral-heavy intake","Referring provider, reason and imaging status captured."),
  ("Follow-up scheduling","Chronic-condition follow-ups booked in English or Spanish.")],
 ["Referral, reason in caller's words, provider, visit type","Emergency protocol per your rules","Insurance captured for verification"],
 ["Stroke-sign call directed to 911, practice alerted","Referral consult booked","Follow-up scheduled"])

def service_page(slug, crumb, title, desc, h1, eyebrow, intro, pains, intake, scenarios, safety, faqs, related):
    L(slug=slug, crumb=crumb, title=title, desc=desc, h1=h1, eyebrow=eyebrow, intro=intro,
      pains=pains, intake=intake, scenarios=scenarios, safety=safety, faqs=faqs, related=related)

service_page("medical-answering-service","Medical answering service",
 "Medical Answering Service with AI Booking | BookMyCall AI",
 "Medical answering service for physician practices: after-hours and overflow answering, appointment booking, refill routing, emergency escalation, English/Spanish. From $9/mo USD, no setup fee.",
 "Medical answering service that books, not just messages",
 "For physician practices across the USA",
 "A medical answering service should do more than take messages. BookMyCall AI answers after-hours and overflow calls in English and Spanish, books appointments into your calendar, routes refill requests to the provider, directs red-flag symptoms to 911 while alerting your practice, and sends transcripts and summaries to your dashboard.",
 [("Message-taking delays care and loses patients","Callback queues mean worried patients wait and new patients book elsewhere. Booking on the first call closes the loop."),
  ("Per-minute billing","Long calls cost more with traditional services. BookMyCall AI is flat per answered call, spam and sub-15-second calls excluded."),
  ("Consistent safety rules","Your escalation protocol applied identically at 3pm and 3am, every call recorded for review.")],
 ["Specialty, provider, visit type/duration, reason in caller's words","Insurance captured for verification, never promised","Refills routed to provider; red flags to 911 + practice alert"],
 ["Evening new-patient booking","Weekend refill routing","Spanish caller booked in Spanish"],
 "Mia never diagnoses or gives medical advice. A BAA is countersigned before patient calls go live; HIPAA compliance is not claimed as live today.",
 MED_FAQS, ["ai-receptionist-for-doctors","after-hours-answering-service","virtual-receptionist-pricing"])

service_page("dental-answering-service","Dental answering service",
 "Dental Answering Service with AI Booking | BookMyCall AI",
 "Dental answering service: after-hours emergency triage, hygiene and exam booking, missed-call text-back, reminders. English/Spanish, from $9/mo USD, no setup fee.",
 "Dental answering service for nights, weekends and overflow",
 "For dental practices across the USA",
 "Dental pain does not keep office hours. BookMyCall AI answers after-hours and overflow calls in English and Spanish, screens pain, swelling and trauma per your rules, books emergency and hygiene appointments, texts back missed calls, and sends reminders that reduce no-shows.",
 [("Emergency calls lost to voicemail","A patient in pain calls the next dentist. Structured triage and booking keeps them with you."),
  ("Recall patients drift","Evening booking and text-back convert recall responses into filled hygiene chairs."),
  ("No-shows","Confirmation plus reminders with easy rescheduling protect the schedule.")],
 ["New/existing patient, pain/swelling/trauma screening per your rules","Hygiene, exam, emergency and consult visit types","Insurance captured for verification; only approved fees quoted"],
 ["Sunday toothache booked Monday emergency slot","Recall patient books hygiene by text","New-patient exam after hours"],
 "Mia follows your emergency rules and never diagnoses. A BAA is countersigned before patient calls go live.",
 MED_FAQS, ["ai-receptionist-for-dental-practices","missed-call-text-back","ai-appointment-booking"])

service_page("hvac-answering-service","HVAC answering service",
 "HVAC Answering Service 24/7 with AI Booking | BookMyCall AI",
 "HVAC answering service that books jobs: no-cool/no-heat emergency escalation, service-area checks, dispatch-ready notes, missed-call text-back. From $9/mo USD, no setup fee.",
 "HVAC answering service that books the job",
 "For HVAC contractors across the USA",
 "When heating or cooling fails, homeowners call until someone answers. BookMyCall AI answers after-hours and overflow calls in English and Spanish, screens for vulnerable occupants, checks your service area, books a dispatch-ready window, and escalates true emergencies to your on-call tech.",
 [("First answer wins the job","Instant answering beats voicemail and slow callback services."),
  ("Peak-season overflow","Heat waves and cold snaps: every caller captured with job notes."),
  ("Unqualified calls","Service-area and job-type screening protects your dispatch board.")],
 ["Address, service area, equipment, problem, vulnerable occupants","Approved diagnostic fee only if you authorise it","Emergency escalation to on-call tech with full notes"],
 ["11pm no-cool booked 8-10am","No-heat elderly occupant escalated tonight","Tune-up booked Monday overflow"],
 "Mia quotes only prices you approve and escalates using your written rules. Every call is recorded and transcribed.",
 HVAC_FAQS, ["ai-receptionist-for-hvac","after-hours-answering-service","missed-call-text-back"])

service_page("24-7-answering-service","24/7 answering service",
 "24/7 Answering Service with Booking & Text-Back | BookMyCall AI",
 "24/7 answering service for doctors, dental and HVAC: instant English/Spanish answering, appointment booking, emergency escalation, missed-call text-back. From $9/mo USD.",
 "24/7 answering service, without a night shift",
 "Nights, weekends, holidays and overflow",
 "BookMyCall AI answers around the clock in English and Spanish, books appointments and jobs, escalates emergencies using your rules, texts back missed calls, and sends confirmations and reminders. Your existing number forwards after-hours or on overflow — your choice.",
 [("Coverage gaps cost bookings","Evenings and weekends are when competitors win your callers."),
  ("Staffing a rota is expensive","Flat per-call pricing replaces night-shift and per-minute costs."),
  ("Consistency","Same intake, same escalation rules, every hour.")],
 ["Your hours, services, providers/techs and escalation rules","Calendar booking with double-booking prevention","Transcripts, recordings and summaries in dashboard"],
 ["Holiday clinic coverage","Weekend HVAC emergencies","Overflow during Monday rush"],
 "Emergency rules are yours. Medical red flags go to 911 with a practice alert; HVAC emergencies escalate to on-call tech.",
 [("Do I need a new number?","No. Your existing number forwards after-hours or on overflow."),("When does it go live?",HONEST),("How much does it cost?",PRICING),("Can I cancel anytime?","Yes, in the Stripe billing portal, including during the trial.")],
 ["after-hours-answering-service","ai-receptionist-vs-answering-service","virtual-receptionist-pricing"])

service_page("spanish-answering-service","Spanish answering service",
 "Spanish Answering Service — Bilingual AI Receptionist | BookMyCall AI",
 "Bilingual Spanish answering service: English/Spanish AI receptionist for doctors, dental and HVAC, with booking, emergency triage and text-back. From $9/mo USD, no setup fee.",
 "Spanish answering service, bilingual on every call",
 "English and Spanish, auto-detected",
 "Spanish-speaking patients and homeowners should not wait for an interpreter or a bilingual staff member. BookMyCall AI detects language, answers in English or Spanish, books appointments and jobs, sends texts and reminders in the caller's language, and applies the same emergency rules.",
 [("Language delays lose callers","Instant Spanish answering keeps patients and jobs you would otherwise lose."),
  ("No bilingual hiring required","Coverage nights and weekends without staffing constraints."),
  ("Same safety rules","Emergency escalation and intake identical in both languages.")],
 ["Language auto-detection, booking and reminders in caller language","Specialty/trade intake and escalation rules","Transcripts and summaries for your team"],
 ["Spanish new-patient booking","Spanish HVAC emergency call","Spanish text-back conversation"],
 "Mia identifies as your AI receptionist and never gives medical advice. A BAA is countersigned before patient calls go live.",
 MED_FAQS, ["ai-receptionist-for-doctors","ai-receptionist-for-hvac","24-7-answering-service"])

service_page("ai-receptionist-for-small-business","AI receptionist for small business",
 "AI Receptionist for Small Business | BookMyCall AI",
 "AI receptionist for small businesses that book appointments: doctors, dental and HVAC. Answering, booking, text-back, reminders, English/Spanish. From $9/mo USD, no setup fee.",
 "AI receptionist for small business",
 "Built for appointment-based small businesses",
 "Small teams cannot answer every call and serve the customer in front of them. BookMyCall AI is configured for physician practices, dental offices and HVAC companies: answering after-hours and overflow calls in English and Spanish, booking appointments, escalating emergencies, texting back missed calls, and sending reminders and review requests.",
 [("Missed calls are lost revenue","Callers rarely leave voicemail; they book a competitor."),
  ("Owner burnout","Stop being the after-hours answering service yourself."),
  ("Predictable cost","Flat per answered call from $9/mo, no setup fee, cancel anytime.")],
 ["Services, hours, providers/techs, service area and escalation rules","Calendar booking, confirmations and reminders","Dashboard with recordings, transcripts and summaries"],
 ["Solo practice weekend coverage","Small HVAC team peak-season overflow","Dental office lunch-hour answering"],
 "Setup includes configuration and a test call you approve before forwarding goes live.",
 [("Which businesses fit best?","Physician practices of every specialty, dental offices and HVAC contractors across the USA."),("When does it go live?",HONEST),("How much does it cost?",PRICING),("Do I keep my number?","Yes, your existing number forwards after-hours or on overflow.")],
 ["virtual-receptionist-pricing","ai-appointment-booking","missed-call-text-back"])

service_page("appointment-reminder-service","Appointment reminder service",
 "Appointment Reminder Service by Text & Phone | BookMyCall AI",
 "Appointment reminders that reduce no-shows: confirmation, 24-hour and 2-hour reminders, easy rescheduling by text or phone for clinics, dental and HVAC. From $9/mo USD.",
 "Appointment reminder service with easy rescheduling",
 "Confirm, remind, reschedule — automatically",
 "Reminders only work if rescheduling is easy. BookMyCall AI confirms bookings, sends 24-hour and 2-hour reminders, and lets patients and customers reschedule or cancel by text or phone, so freed slots can be refilled instead of wasted.",
 [("No-shows waste capacity","Timely reminders plus one-step rescheduling cut empty slots."),
  ("Staff phone time","Routine confirmations handled without front-desk calls."),
  ("Language access","Reminders in English or Spanish, matching the caller.")],
 ["Confirmation at booking, 24h and 2h reminders","Two-way text reschedule/cancel","Dashboard visibility of responses"],
 ["Hygiene patient reschedules by text","HVAC window confirmed by SMS","Clinic follow-up confirmed in Spanish"],
 "Message templates and timing are approved by you during setup, with opt-out handling included.",
 [("When are reminders sent?","Confirmation at booking, then 24 hours and 2 hours before, adjustable in setup."),("When does it go live?",HONEST),("How much does it cost?",PRICING)],
 ["ai-appointment-booking","missed-call-text-back","ai-receptionist-for-dental-practices"])


ARTICLES = []
def A(**kw): ARTICLES.append(kw)

A(slug="missed-calls-cost-medical-practices", title="What Missed Calls Really Cost a Medical Practice",
 desc="Missed calls quietly cost medical practices new patients and revenue. How to count your missed calls, what callers do next, and practical fixes that do not require more staff.",
 intro="Every practice misses calls — during lunch, at check-in rush, after hours. The question is what those missed calls cost, and whether you can measure it before buying anything.",
 sections=[("Count before you spend","Pull two weeks of phone-system reports: calls by hour, abandoned calls, voicemail count. Most practices are surprised by evening and Monday-morning volume. If your system cannot report abandoned calls, that itself is a finding."),
 ("What callers do next","A new patient who reaches voicemail usually calls the next practice in search results rather than leaving a message. Established patients are more patient, but repeated failures push them to urgent care or competitors."),
 ("The arithmetic, honestly","You do not need industry statistics: multiply your weekly missed new-patient calls by your average first-visit value and a conservative conversion rate. Even two recovered new patients a month typically covers an AI receptionist plan."),
 ("Fixes in order of cost","First, tighten forwarding and voicemail greetings. Second, add missed-call text-back so every unanswered call gets an instant SMS. Third, add after-hours AI answering that books directly. Each step is measurable against your baseline.")],
 related=["ai-receptionist-for-doctors","missed-call-text-back"])

A(slug="after-hours-coverage-clinics", title="After-Hours Coverage for Clinics: Options Compared",
 desc="Voicemail, answering service, on-call rota or AI receptionist? A practical comparison of after-hours coverage options for medical and dental clinics, with safety considerations.",
 intro="After-hours coverage is a patient-safety decision as much as a business one. Here are the realistic options for small and mid-size clinics.",
 sections=[("Voicemail","Cheapest and weakest: no triage, no booking, and worried patients are left guessing. Acceptable only with a very clear emergency greeting."),
 ("Traditional answering service","Human operators take messages and page on-call providers, usually billed per minute. Good for escalation, weak for booking and cost predictability."),
 ("Provider on-call rota","Clinically strong but burns out providers with routine booking and refill calls mixed into true emergencies."),
 ("AI receptionist with escalation rules","Answers instantly, books routine visits, routes refills, and escalates red-flag symptoms to 911 plus your on-call provider using written rules. The key is that rules are yours and every call is recorded for review.")],
 related=["after-hours-answering-service","ai-receptionist-vs-answering-service"])

A(slug="front-desk-burnout", title="Front Desk Burnout: Taking Phone Pressure Off Your Team",
 desc="Front desk burnout is driven by constant phone interruptions. Practical ways to reduce call pressure — overflow answering, text-back, online rescheduling — without hiring.",
 intro="Your front desk is doing three jobs at once: greeting patients, handling insurance and paperwork, and answering a phone that never stops. Burnout and turnover follow.",
 sections=[("Interruptions are the problem","Each call breaks concentration on the patient in front of them. Overflow answering — forwarding only when lines are busy — removes the spike without removing human contact."),
 ("Routine calls are automatable","Booking, rescheduling, hours, directions and refill routing follow rules. Automating the routine protects staff for conversations that need a human."),
 ("Measure staff impact","Track overtime, turnover and patient complaints about phone access before and after any change. Staff who feel the relief become your best advocates.")],
 related=["ai-appointment-booking","ai-receptionist-for-primary-care"])

A(slug="answering-service-vs-ai-receptionist", title="Answering Service vs AI Receptionist: A Buyer's Guide",
 desc="How to choose between a human answering service and an AI receptionist: cost models, booking capability, emergency handling, languages, contracts and trial terms.",
 intro="Both options answer your phone. They differ in what happens next — and how you are billed for it.",
 sections=[("What happens on the call","Human services typically take messages. AI receptionists can book, reschedule, text back missed calls and send reminders, applying your rules identically every time."),
 ("How billing really works","Per-minute billing grows with call length and hold time. Per-call pricing is flat. Per-customer pricing suits repeat-caller businesses. Model your own call volume before comparing headline prices."),
 ("Questions to ask any vendor","Do you book into my calendar? What is your emergency protocol? English and Spanish? BAA for healthcare? Trial and cancellation terms? What counts as a billable call?"),
 ("When humans win","Highly sensitive, complex or distressed callers deserve your team. The right setup escalates those calls fast instead of forcing automation.")],
 related=["ai-receptionist-vs-answering-service","virtual-receptionist-pricing"])

A(slug="hipaa-questions-ai-receptionist", title="HIPAA Questions to Ask Any AI Receptionist Vendor",
 desc="Before an AI receptionist touches patient calls, ask these HIPAA and BAA questions: subprocessors, recording storage, retention, access controls and breach notification.",
 intro="An AI receptionist handling patient calls will process protected health information. These questions separate serious vendors from demos. Note: BookMyCall AI does not claim HIPAA compliance is live today — a BAA is countersigned before patient calls go live, and this checklist is exactly what founding setup works through.",
 sections=[("Will you sign a BAA before go-live?","A business associate agreement should be executed before any patient call, covering the vendor and its subprocessors (voice, telephony, transcription, storage)."),
 ("Where do recordings and transcripts live?","Ask about encryption in transit and at rest, retention periods, deletion on request, and who at the vendor can access them."),
 ("What is the minimum necessary?","Intake should capture only what booking requires. Date of birth, for example, should be collected only if your workflow truly needs it."),
 ("Breach notification and audit","Ask how incidents are detected and notified, and whether you can export and delete your data at any time.")],
 related=["ai-receptionist-for-doctors","after-hours-coverage-clinics"])

A(slug="hvac-emergency-calls-after-hours", title="HVAC Emergency Calls After Hours: Winning the 11pm Job",
 desc="No-cool and no-heat calls at night are high-value HVAC jobs. How answering speed, vulnerable-occupant screening and dispatch-ready notes win emergency work.",
 intro="The most valuable HVAC call of the week often arrives at 11pm. Whoever answers it usually gets the job — and the eventual system replacement.",
 sections=[("Speed decides","Homeowners in a hot or freezing house call down the list until someone answers. Voicemail loses to any live answer."),
 ("Screen for vulnerability","Elderly occupants, babies and medical equipment change urgency. Structured questions capture this every time, even at 3am."),
 ("Dispatch-ready notes","Address, equipment, problem, access notes and approved diagnostic fee — captured on the first call so the tech rolls prepared."),
 ("Overflow in peak season","Heat waves create more calls than any office can answer. Overflow AI answering captures every caller instead of the lucky few.")],
 related=["ai-receptionist-for-hvac","after-hours-answering-service"])

A(slug="dental-recall-reactivation", title="Dental Recall: Filling Hygiene Chairs Without Phone Tag",
 desc="Dental recall patients drift when booking is hard. How after-hours answering, missed-call text-back and reminders reactivate recall patients and reduce no-shows.",
 intro="Hygiene recall is the heartbeat of a dental practice — and the easiest revenue to lose quietly when patients cannot get through.",
 sections=[("Make booking effortless","Patients respond to recall reminders in the evening. If booking requires office hours, momentum dies. After-hours answering and text booking capture the response."),
 ("Text-back every missed call","An instant SMS after a missed call converts a large share of would-be voicemails into conversations."),
 ("Reminders that allow rescheduling","Confirmation plus 24-hour and 2-hour reminders, with one-step reschedule, reduce no-shows better than reminders that only inform.")],
 related=["ai-receptionist-for-dental-practices","missed-call-text-back"])

A(slug="choosing-ai-receptionist-checklist", title="Choosing an AI Receptionist: A Practical Checklist",
 desc="A no-hype checklist for choosing an AI receptionist: booking, emergency rules, languages, pricing model, BAA, trial terms, data export and what to test on a demo call.",
 intro="AI receptionist demos all sound good. This checklist tests what matters after the demo — in production, at 11pm, with a worried caller.",
 sections=[("Booking, not just answering","Does it check real availability, prevent double-booking, and handle reschedules? Which calendars connect today, and which are roadmap?"),
 ("Emergency and safety rules","Who writes the escalation rules? What happens on red-flag symptoms or a no-heat call with an elderly occupant? Are calls recorded and reviewable?"),
 ("Pricing honesty","Per minute, per call or per customer? What counts as billable? Setup fees? Trial card requirements and cancellation path?"),
 ("Healthcare readiness","BAA before patient calls, subprocessors, retention and deletion. Treat 'HIPAA compliant' claims without a BAA as a red flag."),
 ("Test like a customer","Call the demo as a Spanish-speaking new patient, an angry caller, and an emergency. Judge the worst case, not the best.")],
 related=["virtual-receptionist-pricing","ai-receptionist-vs-answering-service"])

A(slug="ai-receptionist-cost-small-practice", title="How Much Does an AI Receptionist Cost a Small Practice?",
 desc="AI receptionist pricing for small medical, dental and HVAC businesses: per-call vs per-minute maths, what counts as a billable call, setup fees and trial terms to check.",
 intro="Headline prices mislead unless you model your own call volume. Here is the maths that matters for a small practice or contractor.",
 sections=[("Start with your missed-call count","Count after-hours and overflow calls for two weeks. That is the volume an AI receptionist would actually answer, not your total phone volume."),
 ("Per-call vs per-minute","Per-minute services charge more for long, anxious calls. Per-call pricing is flat: BookMyCall AI is $9/mo for 25 answered calls to $349/mo for 1,100, spam and sub-15-second calls excluded, no setup fee."),
 ("Compare cost per booked appointment","A cheap message-taking service that books nothing can cost more than a slightly pricier service that books, texts back missed calls and sends reminders."),
 ("Check trial and cancellation","Look for $0 due today, clear first-charge date, and self-serve cancellation. BookMyCall AI offers a 14-day card-first trial with cancel in the Stripe portal.")],
 related=["virtual-receptionist-pricing","ai-receptionist-vs-answering-service"])

A(slug="spanish-speaking-patients-phone-access", title="Phone Access for Spanish-Speaking Patients and Customers",
 desc="Why bilingual English/Spanish phone answering matters for clinics, dental and HVAC businesses, and how to provide it without bilingual night staffing.",
 intro="If a Spanish-speaking caller cannot book, they do not wait — they call the next practice or contractor. Phone language access is both equity and revenue.",
 sections=[("The access gap","Interpreter lines and callback promises add friction at the exact moment of need, especially after hours."),
 ("Bilingual answering by design","An AI receptionist can detect language, book in Spanish, and send confirmations and reminders in Spanish, applying identical emergency rules."),
 ("What to test","Call any vendor demo in Spanish as a new patient and as an emergency. Judge intake accuracy and escalation, not just accent.")],
 related=["spanish-answering-service","ai-receptionist-for-doctors"])

A(slug="reduce-no-shows-reminders-rescheduling", title="Reducing No-Shows: Reminders Plus Easy Rescheduling",
 desc="Appointment no-shows fall when reminders make rescheduling effortless. Timing, channels and wording that protect clinic, dental and HVAC schedules.",
 intro="A reminder that only informs still leaves the patient to phone during office hours to move the appointment. Many simply do not show.",
 sections=[("Timing that works","Confirm at booking, remind 24 hours before for planning, and 2 hours before for day-of changes."),
 ("One-step rescheduling","Two-way text reschedule/cancel converts silent no-shows into refillable slots."),
 ("Language and channel","Text in the patient's language, with phone option for those who prefer voice.")],
 related=["appointment-reminder-service","ai-appointment-booking"])

A(slug="overflow-calls-front-desk", title="Overflow Calls: The Hidden Leak in Busy Practices",
 desc="Overflow calls during check-in rush and Monday mornings quietly lose patients and jobs. How overflow forwarding works without replacing your front desk.",
 intro="You do not need to replace your front desk to stop losing calls. Overflow answering forwards only when your team cannot pick up.",
 sections=[("When overflow happens","Check-in rush, lunch, Monday morning and peak season create predictable spikes your staffing cannot absorb."),
 ("Forwarding, not replacement","Your number forwards on busy/no-answer to the AI receptionist, which books, routes and escalates using your rules."),
 ("Measure the leak","Compare abandoned-call reports before and after. Recovered bookings are the metric that matters.")],
 related=["24-7-answering-service","missed-call-text-back"])

def cta_block():
    return f"""<section class="section seo-cta"><h2>Try it on your next missed call</h2>
<p class="section-sub">{PRICING} {HONEST}</p>
<p><a class="btn btn-primary btn-lg" href="/signup.html">Start 14-day trial</a>
<a class="btn btn-ghost btn-lg" href="/#demo">Try the demo call</a></p>
<p class="fineprint">{DISCLOSURE} Questions: <a href="mailto:sales@pulsecrafts.com">sales@pulsecrafts.com</a></p></section>"""

def related_block(slugs, pages):
    by = {p["slug"]: p for p in pages}
    cards = "".join(f'<article><h3><a href="/{s}">{esc(by[s]["crumb"])}</a></h3><p>{esc(by[s]["desc"][:120])}…</p></article>'
                    for s in slugs if s in by)
    return f'<section class="section"><h2>Related</h2><div class="integrations-grid">{cards}</div></section>'

def render_landing(p):
    pains = "".join(f"<article><h3>{esc(h)}</h3><p>{esc(t)}</p></article>" for h,t in p["pains"])
    intake = "".join(f"<li>{esc(i)}</li>" for i in p["intake"])
    scen = "".join(f"<li>{esc(s)}</li>" for s in p["scenarios"])
    faqs = "".join(f"<details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>" for q,a in p["faqs"])
    return head(p["title"], p["desc"], "/"+p["slug"], landing_schema(p)) + f"""
<body><a class="skip-link" href="#top">Skip to content</a>{NAV}
<main id="top">
<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a> › <span aria-current="page">{esc(p["crumb"])}</span></nav>
<section class="section seo-hero"><p class="eyebrow">{esc(p["eyebrow"])}</p>
<h1>{esc(p["h1"])}</h1><p class="lead">{esc(p["intro"])}</p>
<p><a class="btn btn-primary btn-lg" href="/signup.html">Start 14-day trial — $0 due today</a>
<a class="btn btn-ghost btn-lg" href="/#demo">Try the demo</a></p>
<p class="fineprint">{PRICING}</p></section>
<section class="section"><h2>Why businesses switch</h2><div class="value-grid seo-grid3">{pains}</div></section>
<section class="section section-alt"><h2>What Mia captures on every call</h2>
<ul class="seo-list">{intake}</ul>
<h2>Example calls handled</h2><ul class="seo-list">{scen}</ul>
<p class="section-sub">{esc(p["safety"])}</p></section>
<section class="section"><h2>How it works</h2><div class="steps">
<div class="step"><span class="step-num">1</span><h3>Sign up &amp; setup call</h3><p>Choose a plan ($0 due today) and tell us your hours, services, providers or techs, and escalation rules.</p></div>
<div class="step"><span class="step-num">2</span><h3>We configure Mia</h3><p>Your receptionist is built around your intake, appointment types and emergency rules, in English and Spanish.</p></div>
<div class="step"><span class="step-num">3</span><h3>Approve a test call</h3><p>You hear exactly how Mia answers and books before anything goes live.</p></div>
<div class="step"><span class="step-num">4</span><h3>Forwarding goes live</h3><p>Your existing number forwards after-hours or on overflow. Bookings, transcripts and summaries land in your dashboard.</p></div>
</div></section>
<section class="section"><h2>Common questions</h2><div class="faq-list">{faqs}</div></section>
{related_block(p["related"], LANDINGS)}
{cta_block()}
</main>{footer()}
<script src="/track.js" defer></script><script src="/analytics.js" defer></script></body></html>"""

def render_article(a):
    path = "/insights/"+a["slug"]
    schemas = [
      {"@context":"https://schema.org","@type":"Article","headline":a["title"],"description":a["desc"],
       "datePublished":DATE,"dateModified":DATE,"inLanguage":"en-US",
       "author":{"@type":"Organization","name":"PulseCrafts LLC"},
       "publisher":{"@type":"Organization","name":"BookMyCall AI","logo":{"@type":"ImageObject","url":BASE+"/logo.svg"}},
       "mainEntityOfPage":BASE+path},
      breadcrumb([("Home","/"),("Insights","/insights"),(a["title"],path)])]
    secs = "".join(f"<h2>{esc(h)}</h2><p>{esc(t)}</p>" for h,t in a["sections"])
    return head(a["title"]+" | BookMyCall AI Insights", a["desc"], path, schemas, "article") + f"""
<body><a class="skip-link" href="#top">Skip to content</a>{NAV}
<main id="top"><nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a> › <a href="/insights">Insights</a> › <span aria-current="page">{esc(a["title"])}</span></nav>
<article class="section seo-article"><p class="eyebrow">BookMyCall AI Insights · {DATE}</p>
<h1>{esc(a["title"])}</h1><p class="lead">{esc(a["intro"])}</p>{secs}
<p>{PRICING} <a href="/#pricing">See plans</a> or <a href="/#demo">try the demo</a>.</p></article>
{related_block(a["related"], LANDINGS)}
{cta_block()}
</main>{footer()}
<script src="/track.js" defer></script><script src="/analytics.js" defer></script></body></html>"""

def render_hub():
    cards = "".join(f'<article><h3><a href="/insights/{a["slug"]}">{esc(a["title"])}</a></h3><p>{esc(a["desc"])}</p></article>' for a in ARTICLES)
    land = "".join(f'<article><h3><a href="/{p["slug"]}">{esc(p["crumb"])}</a></h3><p>{esc(p["desc"][:130])}…</p></article>' for p in LANDINGS)
    schemas=[{"@context":"https://schema.org","@type":"CollectionPage","name":"BookMyCall AI Insights","url":BASE+"/insights"},
             breadcrumb([("Home","/"),("Insights","/insights")])]
    return head("Insights: AI Receptionist Guides for Clinics & HVAC | BookMyCall AI",
      "Practical guides on missed calls, after-hours coverage, answering-service costs, HIPAA questions and choosing an AI receptionist for medical, dental and HVAC businesses.",
      "/insights", schemas) + f"""
<body><a class="skip-link" href="#top">Skip to content</a>{NAV}
<main id="top"><section class="section seo-hero"><p class="eyebrow">Guides, not hype</p>
<h1>BookMyCall AI Insights</h1><p class="lead">Practical guides for physician practices, dental offices and HVAC companies on missed calls, after-hours coverage and AI receptionists.</p></section>
<section class="section"><h2>Articles</h2><div class="integrations-grid">{cards}</div></section>
<section class="section section-alt"><h2>AI receptionist by specialty &amp; use case</h2><div class="integrations-grid">{land}</div></section>
{cta_block()}</main>{footer()}
<script src="/track.js" defer></script><script src="/analytics.js" defer></script></body></html>"""

def main():
    urls = ["/", "/insights", "/privacy", "/terms", "/compliance"]
    for p in LANDINGS:
        open(os.path.join(ROOT, p["slug"]+".html"), "w").write(render_landing(p))
        urls.append("/"+p["slug"])
    os.makedirs(os.path.join(ROOT,"insights"), exist_ok=True)
    for a in ARTICLES:
        open(os.path.join(ROOT,"insights",a["slug"]+".html"),"w").write(render_article(a))
        urls.append("/insights/"+a["slug"])
    open(os.path.join(ROOT,"insights.html"),"w").write(render_hub())
    # sitemap
    sm = ['<?xml version="1.0" encoding="UTF-8"?>','<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    for u in urls:
        pr = "1.0" if u=="/" else ("0.9" if u in ("/insights",) or u.count("/")==1 and u.endswith(tuple()) else "0.8")
        sm.append(f"<url><loc>{BASE}{u}</loc><lastmod>{DATE}</lastmod><changefreq>weekly</changefreq><priority>{pr}</priority></url>")
    sm.append("</urlset>")
    open(os.path.join(ROOT,"sitemap.xml"),"w").write("\n".join(sm)+"\n")
    # robots
    open(os.path.join(ROOT,"robots.txt"),"w").write(f"""User-agent: *
Allow: /
Disallow: /dashboard.html
Disallow: /onboarding.html
Disallow: /agent.html
Disallow: /billing.html
Disallow: /settings.html
Disallow: /login.html
Disallow: /signup.html
Disallow: /success.html
Disallow: /admin
Disallow: /admin.html
Disallow: /api/
Sitemap: {BASE}/sitemap.xml
""")
    # llms.txt
    lines = ["# BookMyCall AI","",
      "> AI receptionist for physician practices of every specialty, dental, and HVAC in the USA. "
      "Answers after-hours and overflow calls in English/Spanish, books appointments, triages emergencies, "
      "texts back missed calls, sends reminders and review requests. Founding pilot: voice line configured "
      "and test-approved during setup after signup. Plans $9-$349/mo USD, no setup fee, 14-day card-first trial, $0 due today. "
      "BookMyCall AI is a product of PulseCrafts LLC, its parent company. Contact: sales@pulsecrafts.com","",
      "## Key pages", f"- [Home]({BASE}/)", f"- [Pricing]({BASE}/#pricing)", f"- [Demo]({BASE}/#demo)",
      f"- [Compliance & BAA]({BASE}/compliance)", f"- [Insights]({BASE}/insights)","","## By specialty / use case"]
    lines += [f"- [{p['crumb']}]({BASE}/{p['slug']})" for p in LANDINGS]
    lines += ["","## Articles"] + [f"- [{a['title']}]({BASE}/insights/{a['slug']})" for a in ARTICLES]
    lines += ["","## Parent company","- [PulseCrafts Global](https://pulsecrafts.com)"]
    open(os.path.join(ROOT,"llms.txt"),"w").write("\n".join(lines)+"\n")
    # RSS
    items = "".join(f"<item><title>{esc(a['title'])}</title><link>{BASE}/insights/{a['slug']}</link>"
                    f"<guid>{BASE}/insights/{a['slug']}</guid><description>{esc(a['desc'])}</description>"
                    f"<pubDate>Wed, 30 Dec 2026 00:00:00 GMT</pubDate></item>" for a in ARTICLES)
    open(os.path.join(ROOT,"feed.xml"),"w").write(
      f'<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>BookMyCall AI Insights</title>'
      f'<link>{BASE}/insights</link><description>AI receptionist guides for clinics, dental and HVAC.</description>{items}</channel></rss>\n')
    # 404
    open(os.path.join(ROOT,"404.html"),"w").write(
      head("Page not found — BookMyCall AI","That page does not exist. Try the BookMyCall AI home page, demo or pricing.","/404",[]) +
      f'<body>{NAV}<main class="section seo-hero"><h1>Page not found</h1>'
      f'<p class="lead">That page does not exist — but Mia never misses a call.</p>'
      f'<p><a class="btn btn-primary btn-lg" href="/">Home</a> <a class="btn btn-ghost btn-lg" href="/#demo">Try the demo</a> '
      f'<a class="btn btn-ghost btn-lg" href="/insights">Insights</a></p></main>{footer()}</body></html>')
    print(f"landings={len(LANDINGS)} articles={len(ARTICLES)} urls={len(urls)}")
    print("\n".join(BASE+u for u in urls))

if __name__ == "__main__":
    main()

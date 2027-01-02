"use strict";

/* ---------- Trade content ---------- */
const TRADES = {
  hvac: {
    biz: "Summit Air HVAC",
    line: "Built for HVAC: no-cool / no-heat emergencies, tune-up bookings, service-area checks, and dispatch-ready job notes.",
    heroCustomer: "Sarah M. · Austin, TX",
    heroJob: "AC no-cool diagnostic",
    tryAsking: [
      "My AC is blowing warm air",
      "How much is a tune-up?",
      "Are you open on Sunday?",
      "There's a burning smell from my furnace",
      "I need to reschedule my appointment",
      "I want to talk to a human"
    ],
    scenarios: {
      booking: [
        ["caller", "Hi, my AC is blowing warm air. Can someone come out?"],
        ["agent", "Hi, this is Mia with Summit Air HVAC — I can help with that. Is the system running but not cooling, or not turning on at all?"],
        ["caller", "It's running, just warm air."],
        ["agent", "Got it. I have tomorrow between 8–10 AM or 1–3 PM for a diagnostic visit. Which works better?"],
        ["caller", "Tomorrow 8 to 10 works."],
        ["agent", "Perfect — you're booked for tomorrow, 8–10 AM. Can I get your name and the service address? You'll get a confirmation text shortly, and the tech will call when they're on the way."]
      ],
      emergency: [
        ["caller", "Our heat went out and it's freezing. My dad is 82 and lives with us."],
        ["agent", "I'm sorry — with your dad at home, I'm treating this as urgent. I'm alerting our on-call technician right now with your number. Can you confirm the address and whether anyone is feeling unwell from the cold?"],
        ["caller", "We're okay for now, just cold. Address is on file."],
        ["agent", "Thank you. The on-call tech has been paged and will call you within 15 minutes. If anyone feels unwell, please call 911 first. Stay warm — help is on the way."]
      ],
      pricing: [
        ["caller", "How much do you charge to fix an AC?"],
        ["agent", "Great question. Our diagnostic visit is a flat fee that we confirm before booking, and it goes toward the repair if you proceed. Exact repair pricing depends on the part needed, so the tech quotes it on site before any work starts — no surprises. Want me to book a diagnostic?"],
        ["caller", "Okay, that sounds fair."],
        ["agent", "I can do tomorrow 10 AM–12 PM. Shall I hold that slot for you?"]
      ],
      hours: [
        ["caller", "Are you open on weekends?"],
        ["agent", "Our office hours are Monday to Friday, 7 AM–7 PM, and Saturday 8 AM–2 PM. For emergencies we have an on-call technician 24/7. Would you like to book a visit, or is this urgent?"],
        ["caller", "Just booking a tune-up."],
        ["agent", "I have Saturday at 9 AM available for a tune-up. Want me to reserve it?"]
      ],
      spanish: [["caller","Hola, mi aire acondicionado no enfría. ¿Pueden venir hoy?"],["agent","Hola, soy Mia de Summit Air HVAC. Claro que sí — ¿el sistema enciende pero no enfría, o no enciende?"],["caller","Enciende, pero sale aire caliente."],["agent","Perfecto. Tengo mañana de 8 a 10 AM o de 1 a 3 PM para la visita de diagnóstico. ¿Qué horario le conviene?"],["caller","Mañana a las 8, por favor."],["agent","Listo — quedó reservado para mañana de 8 a 10 AM. Recibirá un mensaje de confirmación y un recordatorio. ¿Me confirma su nombre y dirección?"]]
    },
    outcomes: {
      booking: { outcome: "Appointment booked", urgency: "Normal", detail: "AC no-cool diagnostic", when: "Tomorrow, 8–10 AM", next: "Confirmation text sent · Job notes to dispatch" },
      emergency: { outcome: "Emergency escalated", urgency: "HIGH", detail: "No heat, elderly resident at home", when: "Immediate", next: "On-call tech paged · Callback within 15 min" },
      pricing: { outcome: "Price question answered", urgency: "Normal", detail: "Diagnostic fee explained, repair quoted on site", when: "Tomorrow, 10 AM–12 PM (offered)", next: "Awaiting caller confirmation" },
      hours: { outcome: "Hours answered + booking offered", urgency: "Normal", detail: "Weekend hours + 24/7 emergency cover explained", when: "Saturday, 9 AM (offered)", next: "Awaiting caller confirmation" },
      spanish: { outcome: "Appointment booked (Spanish)", urgency: "Normal", detail: "AC no-cool — caller served in Spanish", when: "Tomorrow, 8–10 AM", next: "Confirmation + reminder texts in Spanish" }
    }
  },
  dental: {
    biz: "BrightSmile Dental",
    line: "Built for dental: new-patient bookings, tooth-pain triage, insurance questions, and recall reminders that fill your chairs.",
    heroCustomer: "James L. · Denver, CO",
    heroJob: "Tooth pain — urgent exam",
    tryAsking: [
      "I have a bad toothache",
      "Do you take my insurance?",
      "How much is a cleaning?",
      "I chipped my tooth, what do I do?",
      "Are you open on Saturday?"
    ],
    scenarios: {
      booking: [
        ["caller", "Hi, I'd like to book a cleaning. I'm a new patient."],
        ["agent", "Welcome to BrightSmile Dental — happy to help. For new patients we start with an exam, X-rays, and cleaning. I have Thursday at 9 AM or Friday at 2 PM. Which suits you?"],
        ["caller", "Thursday 9 AM, please."],
        ["agent", "You're booked for Thursday, 9 AM. Can I take your full name and date of birth? We'll text you a short intake form and a reminder the day before."]
      ],
      emergency: [
        ["caller", "I fell and chipped my front tooth. It really hurts."],
        ["agent", "I'm sorry that happened — let's get you seen today. Is there bleeding that won't stop, or swelling? And is the tooth loose?"],
        ["caller", "No bleeding, just sharp pain."],
        ["agent", "Okay — I'm flagging this as urgent and holding today's 3:30 PM emergency slot for you. Rinse gently with warm water and avoid biting on that side. If swelling starts or pain becomes severe, call us back immediately. Can I confirm your name and phone number?"]
      ],
      pricing: [
        ["caller", "How much is a cleaning without insurance?"],
        ["agent", "For new patients, our exam, X-rays, and cleaning bundle has a set fee that I'll confirm before booking, and we also offer a membership plan that covers cleanings. If you do have insurance, we can verify your benefits before your visit so there are no surprises. Want me to check a time for you?"],
        ["caller", "Yes, please."],
        ["agent", "I have Friday at 10 AM. Shall I book it and verify your insurance in the meantime?"]
      ],
      hours: [
        ["caller", "What are your hours? Are you open Saturday?"],
        ["agent", "We're open Monday to Thursday, 8 AM–5 PM, Friday 8 AM–2 PM, and two Saturdays a month, 9 AM–1 PM. This Saturday we have a 10 AM opening. Would you like me to book it?"],
        ["caller", "That works."],
        ["agent", "Booked for Saturday, 10 AM. You'll get a confirmation text with parking and check-in details."]
      ],
      spanish: [["caller","Hola, tengo un dolor de muela fuerte. ¿Tienen cita hoy?"],["agent","Hola, soy Mia de BrightSmile Dental. Lamento que le duela — ¿hay hinchazón o sangrado?"],["caller","No, solo dolor fuerte."],["agent","Entiendo. Lo marco como urgente y le reservo hoy a las 3:30 PM. Recibirá un mensaje de confirmación. ¿Me confirma su nombre y teléfono?"]]
    },
    outcomes: {
      booking: { outcome: "Appointment booked", urgency: "Normal", detail: "New patient exam + cleaning", when: "Thursday, 9:00 AM", next: "Intake form + reminder text scheduled" },
      emergency: { outcome: "Emergency slot held", urgency: "HIGH", detail: "Chipped front tooth, sharp pain", when: "Today, 3:30 PM", next: "Doctor notified · First-aid guidance given" },
      pricing: { outcome: "Price question answered", urgency: "Normal", detail: "New-patient bundle + insurance verification offered", when: "Friday, 10:00 AM (offered)", next: "Insurance check before visit" },
      hours: { outcome: "Hours answered + booked", urgency: "Normal", detail: "Saturday hours explained", when: "Saturday, 10:00 AM", next: "Confirmation text sent" },
      spanish: { outcome: "Emergency slot held (Spanish)", urgency: "HIGH", detail: "Severe tooth pain — caller served in Spanish", when: "Today, 3:30 PM", next: "Doctor notified · Confirmation text in Spanish" }
    }
  }
};


/* ---------- Physician specialties (all doctors, not only dental) ---------- */
const SPECIALTIES = {
  primary:   { label: "Primary Care / Family Medicine", biz: "Riverside Family Medicine", visit: "new-patient visit", reason: "annual physical", provider: "Dr. Patel" },
  internal:  { label: "Internal Medicine", biz: "Northgate Internal Medicine", visit: "follow-up visit", reason: "blood-pressure follow-up", provider: "Dr. Nguyen" },
  pediatrics:{ label: "Pediatrics", biz: "Sunnybrook Pediatrics", visit: "well-child visit", reason: "school physical", provider: "Dr. Garcia" },
  cardiology:{ label: "Cardiology", biz: "HeartCare Cardiology", visit: "cardiology consultation", reason: "palpitations check", provider: "Dr. Cohen" },
  dermatology:{ label: "Dermatology", biz: "ClearSkin Dermatology", visit: "skin check", reason: "changing mole check", provider: "Dr. Brooks" },
  orthopedics:{ label: "Orthopedics", biz: "Summit Orthopedics", visit: "orthopedic consultation", reason: "knee pain evaluation", provider: "Dr. Reed" },
  obgyn:     { label: "OB/GYN", biz: "Willow Women's Health", visit: "annual well-woman visit", reason: "annual exam", provider: "Dr. Alvarez" },
  ophthalmology:{ label: "Ophthalmology / Optometry", biz: "VisionPlus Eye Care", visit: "comprehensive eye exam", reason: "vision change check", provider: "Dr. Kim" },
  ent:       { label: "ENT", biz: "ClearAir ENT", visit: "ENT consultation", reason: "sinus pressure evaluation", provider: "Dr. Shah" },
  gastro:    { label: "Gastroenterology", biz: "Digestive Health Associates", visit: "GI consultation", reason: "reflux evaluation", provider: "Dr. Morgan" },
  neurology: { label: "Neurology", biz: "NeuroCare Neurology", visit: "neurology consultation", reason: "migraine evaluation", provider: "Dr. Novak" },
  psychiatry:{ label: "Psychiatry / Therapy", biz: "Mindful Path Psychiatry", visit: "intake appointment", reason: "therapy intake", provider: "Dr. Ellis" },
  physio:    { label: "Physiotherapy / Rehab", biz: "MoveWell Physiotherapy", visit: "initial evaluation", reason: "back-pain evaluation", provider: "Dr. Ford, DPT" },
  chiropractic:{ label: "Chiropractic", biz: "Align Chiropractic", visit: "initial consultation", reason: "neck-pain evaluation", provider: "Dr. Lane, DC" },
  urgentcare:{ label: "Urgent Care", biz: "CityCare Urgent Care", visit: "urgent-care visit", reason: "same-day sick visit", provider: "the provider on duty" },
  otherpractice:{ label: "Other Practice", biz: "Your Practice", visit: "appointment", reason: "appointment", provider: "your provider" }
};
function physicianTrade(sp) {
  const B = sp.biz;
  return {
    biz: B,
    line: `Built for ${sp.label.toLowerCase()} practices: new-patient booking, follow-ups, refill requests routed safely, insurance questions, and red-flag escalation — Mia never diagnoses or gives medical advice.`,
    heroCustomer: "Maria G. · Chicago, IL",
    heroJob: `${sp.visit} — booked`,
    tryAsking: [
      "I'd like to book an appointment as a new patient",
      "I need a prescription refill",
      "Do you take my insurance?",
      "I need to reschedule my appointment",
      "I have chest pain and feel short of breath"
    ],
    scenarios: {
      booking: [
        ["caller", `Hi, I'd like to book a ${sp.visit}. I'm a new patient.`],
        ["agent", `Welcome to ${B} — I can help with that. May I take your full name and callback number, and in your own words, what's the reason for the visit?`],
        ["caller", `Maria Garcia, 312-555-0148. It's for a ${sp.reason}.`],
        ["agent", `Thank you, Maria. ${sp.provider} has Thursday at 9:40 AM or Friday at 2:20 PM. Which works better? I'll also note your insurance so the team can verify benefits before your visit.`],
        ["caller", "Thursday 9:40, please."],
        ["agent", `You're booked for Thursday, 9:40 AM with ${sp.provider}. You'll get a confirmation and intake form by text. Please bring your insurance card and photo ID.`]
      ],
      emergency: [
        ["caller", "I have chest pain and I feel short of breath."],
        ["agent", "I'm very sorry — please hang up and call 911 right now, or go to the nearest emergency department. Chest pain with shortness of breath needs emergency care immediately, and I can't assess it over the phone."],
        ["caller", "Okay, I'll call 911."],
        ["agent", `Please do that now. I'm also alerting ${B} that you called, so the team can follow up. Take care.`]
      ],
      pricing: [
        ["caller", "Do you take my insurance? And what will the visit cost?"],
        ["agent", `We work with many major insurers. If you share your insurer's name, our team verifies your benefits before the visit so there are no surprises. I can't confirm coverage or copay amounts myself — the team confirms exact costs after verification. Would you like me to book a ${sp.visit} and start the insurance check?`],
        ["caller", "Yes, please."],
        ["agent", `I have Friday at 10:20 AM with ${sp.provider}. Shall I book it and note your insurance for verification?`]
      ],
      hours: [
        ["caller", "What are your hours? Can I get a prescription refill?"],
        ["agent", `We're open Monday to Friday, 8 AM–5 PM, with after-hours calls answered by me. For refills, I can take the medication name exactly as written on your bottle and route the request to ${sp.provider} for review — refills are never approved by me. The team confirms once the provider reviews it. May I take your name, date of birth if the practice requires it, and the medication name?`],
        ["caller", "Yes — it's my blood pressure medication."],
        ["agent", "Thank you. I've routed that refill request to the provider for review. If you're having urgent symptoms, please call 911 or seek urgent care. Anything else I can book for you?"]
      ],
      spanish: [["caller","Hola, quisiera hacer una cita. Soy paciente nuevo."],["agent",`Hola, soy Mia de ${B}. Claro que sí — ¿me confirma su nombre completo, teléfono y el motivo de la visita en sus propias palabras?`],["caller","María García, es para una revisión."],
        ["agent",`Gracias, María. Tengo el jueves a las 9:40 AM o el viernes a las 2:20 PM con ${sp.provider}. ¿Qué horario le conviene? También anoto su seguro para verificar beneficios antes de la visita.`],
        ["caller","El jueves, por favor."],["agent","Listo — quedó reservada para el jueves a las 9:40 AM. Recibirá confirmación y formulario de ingreso por mensaje de texto."]]
    },
    outcomes: {
      booking: { outcome: "Appointment booked", urgency: "Normal", detail: `${sp.visit} with ${sp.provider}`, when: "Thursday, 9:40 AM", next: "Intake form + insurance verification + reminder" },
      emergency: { outcome: "Emergency — 911 advised", urgency: "HIGH", detail: "Chest pain + shortness of breath (red flag)", when: "Immediate", next: "Caller directed to 911/ED · Practice alerted · No medical advice given" },
      pricing: { outcome: "Insurance question handled", urgency: "Normal", detail: "Benefits verification offered, no coverage promised", when: "Friday, 10:20 AM (offered)", next: "Insurance check before visit" },
      hours: { outcome: "Refill request routed", urgency: "Normal", detail: "Refill routed to provider for review — never auto-approved", when: "Provider review", next: "Team confirms after provider approval" },
      spanish: { outcome: "Appointment booked (Spanish)", urgency: "Normal", detail: `${sp.visit} — caller served in Spanish`, when: "Thursday, 9:40 AM", next: "Confirmation + intake in Spanish" }
    }
  };
}
Object.entries(SPECIALTIES).forEach(([key, sp]) => { TRADES[key] = physicianTrade(sp); });
TRADES.doctors = TRADES.primary;

let currentTrade = "hvac";

/* ---------- Demo simulator ---------- */
const chatEl = document.getElementById("chat");
const callStatus = document.getElementById("callStatus");
const callTimer = document.getElementById("callTimer");
const outcomeCard = document.getElementById("outcomeCard");
let timerId = null, seconds = 0, demoStarted = false;

function fmtTime(s) {
  return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
}
function startTimer() {
  stopTimer(); seconds = 0; callTimer.textContent = "00:00";
  timerId = setInterval(() => { seconds++; callTimer.textContent = fmtTime(seconds); }, 1000);
}
function stopTimer() { if (timerId) clearInterval(timerId); timerId = null; }

function addMsg(who, text) {
  const div = document.createElement("div");
  div.className = "msg " + (who === "caller" ? "msg-caller" : who === "system" ? "msg-system" : "msg-agent");
  if (who !== "system") {
    const label = document.createElement("small");
    label.textContent = who === "caller" ? "Caller" : "Mia · BookMyCall AI";
    div.appendChild(label);
  }
  div.appendChild(document.createTextNode(text));
  if(who!=="system"&&window.miaSpeak)window.miaSpeak(text,who);
  chatEl.appendChild(div);
  chatEl.scrollTop = chatEl.scrollHeight;
  return div;
}
function showTyping() {
  const t = document.createElement("div");
  t.className = "typing"; t.id = "typing"; t.textContent = "Mia is speaking…";
  chatEl.appendChild(t); chatEl.scrollTop = chatEl.scrollHeight;
}
function hideTyping() { const t = document.getElementById("typing"); if (t) t.remove(); }
const wait = ms => new Promise(r => setTimeout(r, ms));

function setOutcome(o) {
  const urgClass = o.urgency === "HIGH" ? "urgency-high" : "urgency-normal";
  outcomeCard.innerHTML = "";
  const dl = document.createElement("dl");
  [["Outcome", o.outcome], ["Urgency", o.urgency], ["Detail", o.detail], ["When", o.when], ["Next step", o.next]]
    .forEach(([k, v]) => {
      const dt = document.createElement("dt"); dt.textContent = k;
      const dd = document.createElement("dd"); dd.textContent = v;
      if (k === "Urgency") dd.className = urgClass;
      dl.append(dt, dd);
    });
  outcomeCard.appendChild(dl);
  const cta=document.createElement("p");
  cta.innerHTML='<a class="btn btn-primary btn-block" href="signup.html?plan=starter">Start 14-day free trial — $0 today →</a><span class="fineprint">Card checkout via Stripe to start trial · $0 today · no setup fee · cancel anytime · test call before go-live</span>';
  outcomeCard.appendChild(cta);
  if(window.bmcTrack)bmcTrack("demo_completed",{});
}

let playing = false;
async function playScenario(name) {
  if (playing) return;
  playing = true;
  document.querySelectorAll(".chip[data-scenario]").forEach(c =>
    c.classList.toggle("is-active", c.dataset.scenario === name));
  chatEl.innerHTML = "";
  demoStarted = true;
  callStatus.textContent = "● Call in progress — " + TRADES[currentTrade].biz;
  startTimer();
  addMsg("system", "📞 Incoming call answered by Mia (after-hours)");
  const disclosure=["agent","Hi, thanks for calling "+TRADES[currentTrade].biz+". This is Mia, your AI receptionist — I can book, triage, or hand you to a human anytime. Just say \u201chuman\u201d."];
  const humanLines=[["caller","I want to talk to a human please."],["agent","Of course — I'll hand you to a human now with your name, number and the reason for your call, so you don't have to repeat yourself. Is this urgent, or shall I book a callback during office hours?"],["caller","Callback is fine, it's about my bill."],["agent","Done — I've created a callback task for the team flagged as a billing question, with this transcript attached. A human will call you back during office hours."]];
  const lines = name==="human" ? [disclosure,...humanLines] : [disclosure,...TRADES[currentTrade].scenarios[name]];
  for (const [who, text] of lines) {
    if (who === "agent") { showTyping(); await wait(900); hideTyping(); }
    else await wait(650);
    addMsg(who, text);
  }
  await wait(500);
  addMsg("system", "✅ Summary texted to owner · Transcript saved to dashboard");
  callStatus.textContent = "Call ended — summary sent to you";
  stopTimer();
  setOutcome(name==="human"?{outcome:"Warm human handoff",urgency:"Normal",detail:"Caller asked for a human — context + transcript passed",when:"Office-hours callback",next:"Callback task created · No repeat needed"}:TRADES[currentTrade].outcomes[name]);
  playing = false;
}

function resetDemo() {
  if (playing) return;
  chatEl.innerHTML = "";
  stopTimer(); callTimer.textContent = "00:00";
  callStatus.textContent = "Ready — tap a scenario to start";
  document.querySelectorAll(".chip").forEach(c => c.classList.remove("is-active"));
  outcomeCard.innerHTML = '<p class="outcome-empty">Run a scenario and the booking summary, urgency, and next step will appear here — exactly what gets texted to you after a real call.</p>';
  greet();
}
function greet() {
  addMsg("agent", "Hi, thanks for calling " + TRADES[currentTrade].biz + ". This is Mia, your AI receptionist. How can I help — booking, an emergency, pricing, hours, or say \u201chuman\u201d anytime for a person?");
}

/* Free-text rule-based replies */
function replyTo(text) {
  const t = text.toLowerCase();
  const hvac = currentTrade === "hvac";
  const medical = !hvac && currentTrade !== "dental";
  if (medical && /(chest pain|short of breath|can'?t breathe|stroke|face drooping|slurred|severe bleeding|suicid|overdose|seizure|unconscious)/.test(t))
    return { msg: "Please hang up and call 911 right now, or go to the nearest emergency department. I can't assess emergencies over the phone, and I'm alerting the practice that you called.",
      outcome: TRADES[currentTrade].outcomes.emergency };
  if (medical && /(refill|prescription|medication)/.test(t))
    return { msg: TRADES[currentTrade].scenarios.hours[1][1], outcome: TRADES[currentTrade].outcomes.hours };
  if (medical && /(diagnos|what do i have|is it serious|should i take|medical advice)/.test(t))
    return { msg: "I can't diagnose or give medical advice — that's for your provider. I can book you an appointment and note your symptoms in your own words for the team. Would you like me to find a time?",
      outcome: { outcome: "Medical advice declined safely", urgency: "Normal", detail: "No diagnosis/advice given; booking offered", when: "To confirm", next: "Provider reviews caller's own words" } };
  if (/(hola|gracias|aire acondicionado|dolor|muela|cita|mañana|no enfría|no enfria)/.test(t))
    return { msg: TRADES[currentTrade].scenarios.spanish[1][1] + " " + TRADES[currentTrade].scenarios.spanish[3][1],
      outcome: TRADES[currentTrade].outcomes.spanish };
  if (/(emergency|urgent|burning smell|gas|flood|no heat|freezing|chipped|knocked out|swelling|bleeding|severe pain)/.test(t))
    return { msg: hvac
        ? "That sounds urgent — I'm alerting the on-call technician now with your number. Please confirm your address, and if you smell gas, leave the house and call 911 first."
        : "That sounds urgent — I'm flagging this for the doctor and holding our next emergency slot. Is there swelling or bleeding that won't stop?",
      outcome: TRADES[currentTrade].outcomes.emergency };
  if (/(price|cost|how much|charge|fee|insurance)/.test(t))
    return { msg: TRADES[currentTrade].scenarios.pricing[1][1], outcome: TRADES[currentTrade].outcomes.pricing };
  if (/(hour|open|close|sunday|saturday|weekend|when)/.test(t))
    return { msg: TRADES[currentTrade].scenarios.hours[1][1], outcome: TRADES[currentTrade].outcomes.hours };
  if (/(reschedule|cancel|change my)/.test(t))
    return { msg: "No problem — I can move that for you. Can I take your name and the current appointment time? I have openings later this week I can offer instead.",
      outcome: { outcome: "Reschedule requested", urgency: "Normal", detail: "Caller asked to move appointment", when: "To confirm", next: "Office notified · New time offered" } };
  if (/(book|appointment|schedule|tune-up|tune up|cleaning|checkup|warm air|not cooling|toothache|pain|broken|repair|come out|visit)/.test(t))
    return { msg: TRADES[currentTrade].scenarios.booking[1][1] + " " + TRADES[currentTrade].scenarios.booking[3][1],
      outcome: TRADES[currentTrade].outcomes.booking };
  if (/(human|person|manager|owner|complaint)/.test(t))
    return { msg: "Of course — I'm Mia, the AI receptionist, and I'll hand you to a human now with your details and this conversation, so you don't repeat yourself. Is this urgent for an immediate transfer to the on-call person, or shall I book an office-hours callback?",
      outcome: { outcome: "Warm human handoff", urgency: "Normal", detail: "Caller asked for a human — context + transcript passed", when: "Immediate transfer or callback", next: "Human takes over with full context" } };
  return { msg: "I can help with booking an appointment, an emergency, pricing, or our hours. Which of those do you need?",
    outcome: { outcome: "General enquiry", urgency: "Normal", detail: "Caller exploring options", when: "—", next: "Guided to booking / emergency / pricing" } };
}

document.getElementById("chatForm").addEventListener("submit", async e => {
  e.preventDefault();
  const input = document.getElementById("chatInput");
  const text = input.value.trim();
  if (!text || playing) return;
  input.value = "";
  if (!demoStarted) { demoStarted = true; startTimer(); callStatus.textContent = "● Call in progress — " + TRADES[currentTrade].biz; }
  addMsg("caller", text);
  showTyping(); await wait(800); hideTyping();
  const r = replyTo(text);
  addMsg("agent", r.msg);
  setOutcome(r.outcome);
});

document.querySelectorAll(".chip[data-scenario]").forEach(c =>
  c.addEventListener("click", () => playScenario(c.dataset.scenario)));
document.getElementById("resetDemo").addEventListener("click", resetDemo);

function renderTryList() {
  const ul = document.getElementById("tryList");
  ul.innerHTML = "";
  TRADES[currentTrade].tryAsking.forEach(q => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button"; b.textContent = "“" + q + "”";
    b.addEventListener("click", () => {
      document.getElementById("chatInput").value = q;
      document.getElementById("chatForm").requestSubmit();
    });
    li.appendChild(b); ul.appendChild(li);
  });
}

/* ---------- Trade toggle ---------- */
function setTrade(trade) {
  currentTrade = trade;
  document.querySelectorAll(".trade-btn").forEach(b => {
    const active = b.dataset.trade === trade;
    b.classList.toggle("is-active", active);
    b.setAttribute("aria-selected", String(active));
  });
  const c = TRADES[trade];
  document.getElementById("tradeLine").textContent = c.line;
  document.getElementById("heroCustomer").textContent = c.heroCustomer;
  document.getElementById("heroJob").textContent = c.heroJob;
  document.getElementById("phoneBiz").textContent = c.biz;
  const label = trade === "hvac" ? "HVAC" : trade === "dental" ? "Dental"
    : (SPECIALTIES[trade] ? SPECIALTIES[trade].label : "Doctors & Clinics");
  document.getElementById("demoTradeNote").textContent =
    "Showing " + label + " flow — pick any specialty to see its scenarios.";
  const specSel = document.getElementById("specialtySelect");
  if (specSel && SPECIALTIES[trade]) specSel.value = trade;
  const sel = document.querySelector('select[name="trade"]');
  if (sel) sel.value = trade === "hvac" ? "HVAC" : trade === "dental" ? "Dental" : label;
  renderTryList();
  resetDemo();
}
document.querySelectorAll(".trade-btn").forEach(b =>
  b.addEventListener("click", () => setTrade(b.dataset.trade)));
const specialtySelect = document.getElementById("specialtySelect");
if (specialtySelect) specialtySelect.addEventListener("change", () => setTrade(specialtySelect.value));
document.querySelectorAll("[data-specialty]").forEach(b =>
  b.addEventListener("click", () => {
    setTrade(b.dataset.specialty);
    const demo = document.getElementById("demo");
    if (demo) demo.scrollIntoView({ behavior: "smooth" });
  }));

/* ---------- Dashboard mock (sample data) ---------- */
const SAMPLE_CALLS = [
  { time: "Today 11:42 PM", caller: "Sarah M.", reason: "AC no-cool", outcome: "booked", duration: "2m 14s", afterHours: true,
    transcript: "Caller: Our AC stopped cooling and it's 89 degrees inside.\nMia: I'm sorry — let's get a tech out. I can book tomorrow 8–10 AM, or escalate tonight's on-call tech.\nCaller: Tomorrow morning works.\nMia: Booked. You'll get a confirmation text shortly." },
  { time: "Today 9:17 PM", caller: "Robert D.", reason: "No heat, elderly resident", outcome: "emergency", duration: "1m 48s", afterHours: true,
    transcript: "Caller: Our heat went out and my dad is 82.\nMia: I'm treating this as urgent and paging the on-call technician now. They'll call within 15 minutes." },
  { time: "Today 6:03 PM", caller: "Priya K.", reason: "Tune-up price", outcome: "info", duration: "1m 05s", afterHours: false,
    transcript: "Caller: How much is a tune-up?\nMia: I explained the flat tune-up fee and offered Saturday 9 AM. Caller said she'd check her calendar." },
  { time: "Today 1:26 PM", caller: "Mike T.", reason: "Reschedule visit", outcome: "booked", duration: "1m 31s", afterHours: false,
    transcript: "Caller: I need to move Thursday's visit.\nMia: Done — moved to Friday 10 AM–12 PM. Confirmation text sent." },
  { time: "Yesterday 10:58 PM", caller: "Elena V.", reason: "Furnace noise", outcome: "booked", duration: "2m 02s", afterHours: true,
    transcript: "Caller: Furnace is making a loud banging noise.\nMia: Booked a diagnostic for tomorrow 10 AM–12 PM and noted the noise description for the tech." },
  { time: "Yesterday 7:44 PM", caller: "Unknown", reason: "Weekend hours", outcome: "info", duration: "0m 47s", afterHours: true,
    transcript: "Caller: Are you open Sunday?\nMia: Office closed Sunday, 24/7 emergency cover available. Offered Saturday booking." },
  { time: "Yesterday 12:15 PM", caller: "David W.", reason: "New system quote", outcome: "booked", duration: "3m 20s", afterHours: false,
    transcript: "Caller: I need a quote for a new AC system.\nMia: Booked an in-home estimate for Wednesday 4 PM and collected home size and current system age." },
  { time: "Mon 11:31 PM", caller: "Grace H.", reason: "Water leak at unit", outcome: "emergency", duration: "2m 37s", afterHours: true,
    transcript: "Caller: Water is pooling around the indoor unit.\nMia: Guided caller to switch the system off at the thermostat, escalated to on-call tech." }
];
const BOOKINGS = [
  { when: "Tomorrow · 8–10 AM", who: "Sarah M.", what: "AC no-cool diagnostic", where: "Austin, TX" },
  { when: "Tomorrow · 10 AM–12 PM", who: "Elena V.", what: "Furnace noise diagnostic", where: "Round Rock, TX" },
  { when: "Friday · 10 AM–12 PM", who: "Mike T.", what: "Maintenance visit (rescheduled)", where: "Cedar Park, TX" },
  { when: "Saturday · 9:00 AM", who: "Priya K. (tentative)", what: "Seasonal tune-up", where: "Austin, TX" },
  { when: "Wednesday · 4:00 PM", who: "David W.", what: "New system estimate", where: "Pflugerville, TX" },
  { when: "Today · On-call", who: "Robert D.", what: "No-heat emergency — tech paged", where: "Austin, TX" }
];

function renderDashboard() {
  const filter = document.getElementById("dashFilter").value;
  const q = document.getElementById("dashSearch").value.trim().toLowerCase();
  const body = document.getElementById("dashBody");
  body.innerHTML = "";
  const rows = SAMPLE_CALLS.filter(c =>
    (filter === "all" || c.outcome === filter) &&
    (!q || (c.caller + " " + c.reason + " " + c.transcript).toLowerCase().includes(q)));
  document.getElementById("dashEmpty").hidden = rows.length > 0;
  rows.forEach((c, i) => {
    const tr = document.createElement("tr");
    const label = c.outcome === "booked" ? "Booked" : c.outcome === "emergency" ? "Emergency" : "Info only";
    tr.innerHTML = "";
    [c.time, c.caller, c.reason].forEach(v => {
      const td = document.createElement("td"); td.textContent = v; tr.appendChild(td);
    });
    const tdOut = document.createElement("td");
    const pill = document.createElement("span");
    pill.className = "outcome-pill outcome-" + c.outcome; pill.textContent = label;
    tdOut.appendChild(pill); tr.appendChild(tdOut);
    const tdDur = document.createElement("td"); tdDur.textContent = c.duration; tr.appendChild(tdDur);
    const tdBtn = document.createElement("td");
    const btn = document.createElement("button");
    btn.className = "transcript-btn"; btn.type = "button"; btn.textContent = "Transcript";
    btn.setAttribute("aria-expanded", "false");
    tdBtn.appendChild(btn); tr.appendChild(tdBtn);
    body.appendChild(tr);

    const trT = document.createElement("tr");
    trT.className = "transcript-row"; trT.hidden = true;
    const tdT = document.createElement("td");
    tdT.colSpan = 6; tdT.textContent = c.transcript;
    trT.appendChild(tdT); body.appendChild(trT);
    btn.addEventListener("click", () => {
      trT.hidden = !trT.hidden;
      btn.setAttribute("aria-expanded", String(!trT.hidden));
      btn.textContent = trT.hidden ? "Transcript" : "Hide";
    });
  });
  document.getElementById("statCalls").textContent = SAMPLE_CALLS.length * 6 + 14;
  document.getElementById("statBooked").textContent = SAMPLE_CALLS.filter(c => c.outcome === "booked").length * 6;
  document.getElementById("statEmergency").textContent = SAMPLE_CALLS.filter(c => c.outcome === "emergency").length * 3;
  document.getElementById("statAfterHours").textContent = SAMPLE_CALLS.filter(c => c.afterHours).length * 5;
}
function renderBookings() {
  const grid = document.getElementById("bookingGrid");
  grid.innerHTML = "";
  BOOKINGS.forEach(b => {
    const card = document.createElement("article");
    card.className = "booking-card";
    const strong = document.createElement("strong"); strong.textContent = b.when;
    const p1 = document.createElement("p"); p1.textContent = b.who + " — " + b.what;
    const p2 = document.createElement("p"); p2.textContent = "📍 " + b.where;
    card.append(strong, p1, p2);
    grid.appendChild(card);
  });
}
document.getElementById("dashFilter").addEventListener("change", renderDashboard);
document.getElementById("dashSearch").addEventListener("input", renderDashboard);

/* ---------- Pricing -> form prefill ---------- */
document.querySelectorAll("[data-plan]").forEach(a =>
  a.addEventListener("click", () => {
    document.getElementById("planSelect").value = a.dataset.plan;
  }));

/* ---------- Lead form ---------- */
document.getElementById("leadForm").addEventListener("submit", async e => {
  e.preventDefault();
  const form = e.target;
  const status = document.getElementById("formStatus");
  const data = Object.fromEntries(new FormData(form).entries());
  if (data.company_website) return; // honeypot
  if (!data.name || !data.business || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email || "")) {
    status.className = "form-status err";
    status.textContent = "Please add your name, business name, and a valid email.";
    return;
  }
  if (!data.consent) {
    status.className = "form-status err";
    status.textContent = "Please tick the consent box so we can contact you about the demo.";
    return;
  }
  status.className = "form-status";
  status.textContent = "Sending…";
  const payload = { ...data, source: "BookMyCall AI landing page", page: location.href, submittedAt: new Date().toISOString() };
  try {
    const res = await fetch("/api/lead", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("bad status");
    status.className = "form-status ok";
    status.textContent = "✅ Thanks, " + data.name.split(" ")[0] + " — your free demo request is in. We'll email " + data.email + " shortly to set it up.";
    form.reset();
  } catch (_) {
    // Static hosting without the API: fall back to email so no lead is lost.
    const subject = encodeURIComponent("Free demo request — " + data.business);
    const body = encodeURIComponent(
      "Name: " + data.name + "\nBusiness: " + data.business + "\nTrade: " + data.trade +
      "\nLocation: " + (data.location || "") + "\nEmail: " + data.email + "\nPhone: " + (data.phone || "") +
      "\nCalls/month: " + data.callVolume + "\nPlan: " + data.plan + "\nMessage: " + (data.message || ""));
    status.className = "form-status ok";
    status.innerHTML = 'Almost done — <a href="mailto:sales@pulsecrafts.com?subject=' + subject + "&body=" + body + '">tap here to send your demo request by email</a>.';
  }
});

/* ---------- Init ---------- */
renderTryList();
greet();
renderDashboard();
renderBookings();

/* Pricing billing-period toggle (no setup fee; annual = 2 months free) */
document.querySelectorAll("[data-billing]").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-billing]").forEach(b =>
      b.classList.toggle("is-active", b === btn));
    const annual = btn.dataset.billing === "annual";
    document.querySelectorAll("[data-setup]").forEach(el => {
      el.textContent = annual ? el.dataset.annual : el.dataset.monthly;
    });
    if (window.bmcTrack) bmcTrack("pricing_billing_toggle", { period: btn.dataset.billing });
  });
});

(function(){
 const path=location.pathname;
 const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
 function section(html,anchor){const d=document.createElement("section");d.className="l2";d.innerHTML=html;const a=anchor&&document.querySelector(anchor);if(a)a.parentNode.insertBefore(d,a);else{const f=document.querySelector("footer");f?f.parentNode.insertBefore(d,f):document.body.appendChild(d)}return d}
 if(path==="/"||path.endsWith("index.html")){
  section(`<div class="l2-card"><p class="eyebrow">Level 2 · Advanced</p><h2>Mia, now with a brain for your whole front desk</h2><div class="l2-grid">
  ${[["🧠 Smarter call simulation","Intent, urgency and sentiment detected live in the demo — emergencies escalate, refills route safely, Spanish switches automatically."],["📊 Revenue analytics","Booked vs missed, peak-hour heatmap, after-hours capture and revenue-saved estimates in your dashboard."],["🗓️ Calendar intelligence","Real availability checks, double-booking prevention, reschedule/cancel and .ics fallback — Google Calendar connect in setup."],["🔌 Integrations hub","Google Calendar, Cal.com and Calendly today; Housecall Pro, Jobber, Open Dental and Outlook on the roadmap, labelled honestly."],["🎯 Guided onboarding","Readiness score walks you specialty → hours → services → calendar → test call, so go-live takes minutes."],["💳 Usage-aware billing","Plan forecast warns before overage and recommends the cheapest plan for your call volume."]].map(x=>`<div class="l2-tile"><h3>${x[0]}</h3><p>${x[1]}</p></div>`).join("")}
  </div><p><span class="l2-chip">Doctors & clinics</span><span class="l2-chip">HVAC</span><span class="l2-chip">English / Spanish</span><span class="l2-chip">From $9/mo USD</span><span class="l2-chip">$0 due today</span></p></div>`,"#faq, .faq");
  // live intent meter near chat
  const chat=document.getElementById("chat");
  if(chat){const m=document.createElement("div");m.className="l2-card";m.innerHTML=`<strong>🧠 Mia live analysis</strong><p id="l2Intent">Start the demo — Mia will classify intent, urgency and next action here.</p><div class="l2-bar"><i id="l2Urg" style="width:12%"></i></div><p class="fineprint">Urgency meter · demo simulation</p>`;chat.parentNode.insertBefore(m,chat.nextSibling);
   new MutationObserver(()=>{const t=chat.innerText.toLowerCase();let intent="General enquiry",u=18,next="Answer + offer booking";
    if(/emergency|urgent|911|bleeding|no heat|82|water pooling/.test(t)){intent="Emergency / urgent";u=94;next="Escalate to on-call now"}
    else if(/book|appointment|cita|schedule|tomorrow|mañana/.test(t)){intent="Booking";u=55;next="Offer earliest slots + confirm"}
    else if(/price|cost|how much|cuánto/.test(t)){intent="Pricing";u=35;next="Quote range + book estimate"}
    else if(/refill|prescription|insurance/.test(t)){intent="Clinical admin (safe routing)";u=45;next="Route to provider, never approve"}
    document.getElementById("l2Intent").textContent=`Intent: ${intent} · Next action: ${next}`;
    document.getElementById("l2Urg").style.width=u+"%";}).observe(chat,{childList:true,subtree:true});}
 }
 if(path.includes("dashboard")){
  let calls=[];try{calls=JSON.parse(localStorage.getItem("bmc_state")||"{}").calls||[]}catch(e){}
  const booked=calls.filter(c=>c.outcome==="booked").length,em=calls.filter(c=>c.outcome==="emergency").length,info=calls.length-booked-em;
  const conv=calls.length?Math.round(booked/calls.length*100):0;
  section(`<div class="l2-card"><h2>📊 Level 2 analytics</h2><p class="fineprint">From your dashboard call data (sample-labelled until your line is live).</p><div class="l2-grid">
   <div class="l2-tile"><b>${conv}%</b><p>Booking conversion</p><div class="l2-bar"><i style="width:${conv}%"></i></div></div>
   <div class="l2-tile"><b>${booked}</b><p>Booked appointments</p></div><div class="l2-tile"><b>${em}</b><p>Emergencies escalated</p></div>
   <div class="l2-tile"><b>$${(booked*180).toLocaleString()}</b><p>Est. revenue captured*</p></div></div>
   <h3>Outcome mix</h3>${[["Booked",booked],["Emergency",em],["Info only",info]].map(x=>`<p>${x[0]} — ${x[1]}</p><div class="l2-bar"><i style="width:${calls.length?x[1]/calls.length*100:0}%"></i></div>`).join("")}
   <p class="fineprint">*Estimate at $180 average job/visit value. AI insight: after-hours and emergency calls are your highest-value capture — keep forwarding on 24/7.</p>
   <h3>🗓️ This week</h3><div class="l2-week">${["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((d,i)=>`<div class="l2-day"><strong>${d}</strong><br>${i<5?booked?Math.ceil(booked/5)+" bookings":"Open":"After-hours cover"}</div>`).join("")}</div>
   <h3>🔌 Integrations</h3><p><span class="l2-chip">Google Calendar — connect in Agent settings</span><span class="l2-chip">Cal.com / Calendly — link fallback live</span><span class="l2-chip">Housecall Pro — roadmap</span><span class="l2-chip">Jobber — roadmap</span><span class="l2-chip">Open Dental — roadmap</span><span class="l2-chip">Outlook — roadmap</span></p></div>`);
 }
 if(path.includes("onboarding")){
  section(`<div class="l2-card"><h2>🎯 Go-live readiness</h2><div class="l2-bar"><i id="l2Ready" style="width:20%"></i></div><p id="l2ReadyT">20% — complete each step; Mia gets smarter with your services, hours and calendar.</p></div>`);
  document.addEventListener("input",()=>{const filled=[...document.querySelectorAll("input,select,textarea")].filter(e=>e.value).length,total=Math.max(1,document.querySelectorAll("input,select,textarea").length);const p=Math.min(100,Math.round(filled/total*100));const b=document.getElementById("l2Ready");if(b){b.style.width=p+"%";document.getElementById("l2ReadyT").textContent=p+"% ready — "+(p>80?"almost live: do a test call next.":"keep going, saves automatically.")}});
 }
 if(path.includes("billing")){
  section(`<div class="l2-card"><h2>💳 Usage forecast</h2><div class="l2-grid">${[["Starter","$9/mo · 25 calls"],["Growth","$49/mo · 100 calls"],["Core","$149/mo · 300 calls"],["Pro","$249/mo · 700 calls"],["Scale","$349/mo · 1,100 calls"]].map(x=>`<div class="l2-tile"><strong>${x[0]}</strong><p>${x[1]}</p></div>`).join("")}</div><p>All USD, $0 due today, 14-day trial, no setup fee. Mia warns before overage so you can upgrade instead of paying per-call rates.</p></div>`);
 }
})();

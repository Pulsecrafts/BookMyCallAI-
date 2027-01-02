/* BookMyCall AI app shell — DEMO auth/state in localStorage.
   Stripe Checkout/portal/webhook wired (api/checkout.js, portal.js, webhook.js).
   Production TODO: real auth (Clerk/Auth.js/Supabase) + DB driven by webhook, voice provider. */
(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const LS={users:"bmc_users",session:"bmc_session",state:"bmc_state_"};
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
async function hash(s){try{const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("bmc-demo:"+s));return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")}catch{return "demo-"+s.length}}
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

/* Analytics placeholder: set window.BMC_ANALYTICS_ID (GA4/Plausible) in production. No tracking until configured + consent. */
window.bmcTrack=function(event,props){ if(window.BMC_ANALYTICS_ID && window.gtag) gtag("event",event,props||{}); else console.debug("[analytics placeholder]",event,props||{}); };

function seed(email){
 return {profile:{name:"",business:"",trade:"Primary Care / Family Medicine",specialty:"Primary Care / Family Medicine",providers:"",locations:"",insurance:"",phone:"",city:"",timezone:"America/Chicago"},
  hours:{mon:"8:00 AM – 6:00 PM",tue:"8:00 AM – 6:00 PM",wed:"8:00 AM – 6:00 PM",thu:"8:00 AM – 6:00 PM",fri:"8:00 AM – 6:00 PM",sat:"9:00 AM – 2:00 PM",sun:"Closed"},
  services:[{name:"New-patient visit",price:"",duration:"40 min"},{name:"Follow-up visit",price:"",duration:"20 min"},{name:"Telehealth visit",price:"",duration:"20 min"},{name:"Procedure",price:"",duration:"60 min"}],
  faqs:[{q:"Do you take my insurance?",a:"Share your insurer and our team will verify benefits before your visit; coverage and copay are confirmed only after verification."}],
  calendar:{provider:"Google Calendar",connected:false,bookingWindow:"Next 7 days",buffer:"15 min",workspaceId:null,bookingLink:null,providerCalendars:""},
  agent:{name:"Mia",specialty:"Primary Care / Family Medicine",providers:"",insurance:"",voice:"Warm female (US)",language:"English + Spanish (auto-detect)",missedTextBack:true,twoWaySms:true,reminders:true,reviewEngine:true,integration:"Google Calendar",greeting:"Thanks for calling {business}, this is Mia. How can I help?",mode:"After-hours + overflow",escalation:"",emergencyRules:"Chest pain, shortness of breath, stroke signs, severe bleeding or suicidal thoughts → advise 911/emergency care immediately and alert the practice. Mia never diagnoses or gives medical advice.",recordCalls:true,reviewRequests:true,reminder24h:true,reminder2h:true,reviewDelay:"2 hours after appointment",smsQuietHours:"9 PM – 8 AM"},
  plan:{name:"Core",price:149,setup:0,billing:"monthly",status:"Payment required — add card to start 14-day trial",callsUsed:0,callsIncluded:300,minutesUsed:0,minutesIncluded:300,renews:"Trial starts after card checkout",stripeCustomerId:null,stripeSubscriptionId:null,trialEnds:null},
  onboarded:false,
  calls:[
   {id:1,time:"Today 11:42 PM",caller:"Maria G.",phone:"(312) 555-0148",reason:"New-patient annual physical",outcome:"booked",duration:"2:41",urgency:"Normal",transcript:"Patient: Hi, I'm a new patient and I need an annual physical this week.\nMia: Hi, this is Mia, your AI receptionist. Dr. Patel has Thursday 9:40 AM or Friday 2:20 PM. May I take your name, callback number, reason for visit and insurance?\nPatient: Thursday 9:40 works."},
   {id:2,time:"Today 9:18 PM",caller:"Robert D.",phone:"(512) 555-0198",reason:"Chest pain + shortness of breath",outcome:"emergency",duration:"1:57",urgency:"High",transcript:"Patient: I have chest pain and feel short of breath.\nMia: Please hang up and call 911 right now, or go to the nearest emergency department. I'm alerting the practice that you called."},
   {id:3,time:"Today 6:03 PM",caller:"Priya K.",phone:"(737) 555-0111",reason:"Insurance question",outcome:"info",duration:"1:12",urgency:"Normal",transcript:"Patient: Do you take my insurance?\nMia: I captured your insurer for the team to verify benefits before the visit."},
   {id:4,time:"Yesterday 10:26 PM",caller:"Marcus T.",phone:"(512) 555-0177",reason:"Reschedule follow-up",outcome:"booked",duration:"2:05",urgency:"Normal",transcript:"Patient: Can I move Thursday's follow-up with Dr. Patel to Friday?\nMia: Done — Friday 10:20 AM. You'll get a text confirmation."},
   {id:5,time:"Yesterday 7:44 PM",caller:"Elena V.",phone:"(512) 555-0130",reason:"Prescription refill request",outcome:"info",duration:"0:48",urgency:"Normal",transcript:"Patient: Can I get my blood-pressure medication refilled?\nMia: I routed the request to your provider for review; refills are never approved by me."}],
  sms:[{who:"Maria G.",text:"Thanks! Thursday 9:40 with Dr. Patel works.",when:"11:47 PM",dir:"in"},{who:"Mia",text:"Confirmed ✓ Please bring your insurance card and photo ID. Intake form sent. Reply STOP to opt out.",when:"11:47 PM",dir:"out"},{who:"Elena V.",text:"¿Puedo hacer una cita con la doctora?",when:"Yesterday",dir:"in"}],
  reminders:[{who:"Maria G.",what:"24h appointment reminder",when:"Wednesday 9:40 AM",status:"Scheduled"},{who:"Marcus T.",what:"2h appointment reminder",when:"Friday 8:20 AM",status:"Scheduled"}],
  reviews:{sent:18,clicked:11,rating:"Sample"}, integrations:[["Google Calendar","Connect in Agent settings"],["Housecall Pro","Roadmap"],["Jobber","Roadmap"],["Open Dental","Roadmap"],["Outlook Calendar","Roadmap"]],
  bookings:[
   {when:"Thursday 9:40 AM",customer:"Maria G.",job:"Annual physical with Dr. Patel",status:"Confirmed"},
   {when:"Friday 10:20 AM",customer:"Marcus T.",job:"Follow-up visit with Dr. Patel",status:"Confirmed"},
   {when:"Monday 11:00 AM",customer:"David W.",job:"Cardiology consultation",status:"Confirmed"}]};
}
function currentUser(){const e=localStorage.getItem(LS.session); if(!e) return null; return read(LS.users,[]).find(u=>u.email===e)||null}
function state(){const u=currentUser(); if(!u) return null; let s=read(LS.state+u.email,null); if(!s){s=seed(u.email); s.profile.name=u.name; s.profile.business=u.business||""; write(LS.state+u.email,s); return s}
 /* fill new feature defaults; normalise legacy setup fee to $0 */
 const d=seed(u.email); let dirty=false;
 const CALLS={Starter:25,Growth:100,Core:300,Pro:700,Scale:1100};
 if(s.plan && s.plan.callsIncluded==null){s.plan.callsIncluded=CALLS[s.plan.name]||300;s.plan.callsUsed=s.plan.minutesUsed||0;dirty=true}
 if(s.plan && s.plan.setup){s.plan.setup=0;dirty=true}
 for(const k of ["sms","reminders","reviews","integrations"]) if(s[k]==null){s[k]=d[k];dirty=true}
 s.profile={...d.profile,...s.profile}; s.calendar={...d.calendar,...s.calendar};
 s.agent={...d.agent,...s.agent};
 if(dirty) write(LS.state+u.email,s);
 return s}
function saveState(s){const u=currentUser(); if(u) write(LS.state+u.email,s)}
function requireAuth(){ if(!currentUser()){ location.href="login.html?next="+encodeURIComponent(location.pathname.split("/").pop()||"dashboard.html"); return false} return true}
function shell(active){
 const u=currentUser(), s=state();
 const nav=[["dashboard.html","Calls & bookings"],["onboarding.html","Setup"],["agent.html","Receptionist"],["billing.html","Billing"],["settings.html","Settings"]];
 const el=$("#appShell"); if(!el) return;
 el.innerHTML=`<header class="site-header"><a class="brand" href="index.html"><img src="logo.svg" alt="" class="brand-logo"><span><strong>BookMyCall <span class="brand-accent">AI</span></strong><small>${esc(s?.profile.business||"Your workspace")}</small></span></a>
 <nav class="main-nav app-nav">${nav.map(([h,l])=>`<a href="${h}" class="${h===active?"is-active":""}">${l}</a>`).join("")}</nav>
 <span class="user-chip" title="${esc(u?.email)}">${esc((u?.name||"U").slice(0,1).toUpperCase())}</span>
 <button class="btn btn-ghost" id="logoutBtn">Log out</button></header>`;
 $("#logoutBtn").onclick=()=>{localStorage.removeItem(LS.session); bmcTrack("logout"); location.href="index.html"};
}

/* Stripe Checkout: card required BEFORE the 14-day trial (api/checkout.js).
   Redirects to Stripe-hosted checkout; success.html activates the trial. */
async function startCheckout(opts){
 const u=currentUser();
 const res=await fetch("/api/checkout",{method:"POST",headers:{"Content-Type":"application/json"},
  body:JSON.stringify({plan:opts.plan,billing:opts.billing,returnTo:opts.returnTo||"billing",
   email:opts.email||u?.email||"",business:opts.business||state()?.profile.business||u?.business||""})});
 const data=await res.json().catch(()=>({}));
 if(!res.ok||!data.url) throw new Error(data.error||"Could not start card checkout.");
 bmcTrack("checkout_started",{plan:opts.plan,billing:opts.billing});
 location.href=data.url;
}
async function openBillingPortal(){
 const u=currentUser(), s=state();
 const res=await fetch("/api/portal",{method:"POST",headers:{"Content-Type":"application/json"},
  body:JSON.stringify({customerId:s?.plan.stripeCustomerId,email:u?.email||""})});
 const data=await res.json().catch(()=>({}));
 if(!res.ok||!data.url) throw new Error(data.error||"Could not open billing portal.");
 location.href=data.url;
}
window.BMC={$,$$,read,write,hash,esc,currentUser,state,saveState,requireAuth,shell,seed,startCheckout,openBillingPortal};
})();

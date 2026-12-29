/* BookMyCall AI — conversion UX: ROI recommendation, annual price display,
   exit-intent founding-pilot offer, signup resume. Honest claims only. */
(function(){
"use strict";
function track(e,p){try{if(window.bmcTrack)bmcTrack(e,p||{});if(window.bmcSend)bmcSend(e,p||{});}catch(_){}}

/* ROI -> recommended plan */
var PLANS=[{id:"starter",name:"Starter",price:9,calls:25},{id:"growth",name:"Growth",price:49,calls:100},
{id:"core",name:"Core",price:149,calls:300},{id:"pro",name:"Pro",price:249,calls:700},{id:"scale",name:"Scale",price:349,calls:1100}];
var rc=document.getElementById("roiCalls"),rj=document.getElementById("roiJob"),rr=document.getElementById("roiRate");
if(rc&&rj&&rr){
 var rec=document.getElementById("roiRecommend"),cta=document.getElementById("roiCta"),touched=false;
 function upd(){
  var missed=+rc.value,job=+rj.value,rate=+rr.value;
  var atRisk=missed*job*rate/100;
  var plan=PLANS.find(function(p){return missed<=p.calls;})||PLANS[4];
  var net=atRisk-plan.price;
  if(rec)rec.textContent="Recommended: "+plan.name+" ($"+plan.price+"/mo, "+plan.calls.toLocaleString()+" calls). "+
   (net>0?"Recovering your estimated $"+Math.round(atRisk).toLocaleString()+" at risk vs $"+plan.price+"/mo leaves ~$"+Math.round(net).toLocaleString()+"/mo — illustrative, not a guarantee."
         :"Even one recovered $"+job.toLocaleString()+" job covers "+plan.name+" ($"+plan.price+"/mo).");
  if(cta){cta.href="signup.html?plan="+plan.id;cta.textContent="Start "+plan.name+" — $0 due today";}
 }
 [rc,rj,rr].forEach(function(el){el.addEventListener("input",function(){upd();if(!touched){touched=true;track("roi_interaction");}});});
 upd();
}

/* Pricing annual toggle: show real annual price + monthly equivalent */
var PRICES={Starter:9,Growth:49,Core:149,Pro:249,Scale:349};
document.querySelectorAll("[data-billing]").forEach(function(btn){
 btn.addEventListener("click",function(){
  var annual=btn.dataset.billing==="annual";
  document.querySelectorAll(".price-card").forEach(function(card){
   var name=(card.querySelector("h3")||{}).textContent,price=card.querySelector(".price");
   if(!name||!price||!PRICES[name])return;
   price.innerHTML=annual?"$"+(PRICES[name]*10).toLocaleString()+"<span>/yr · ≈$"+(PRICES[name]*10/12).toFixed(2).replace(/\.00$/,"")+"/mo</span>"
                         :"$"+PRICES[name]+"<span>/mo</span>";
  });
 });
});

/* Exit intent (desktop) / long-read (mobile): once per session, founding pilot, no fake discount */
var modal=document.getElementById("exitModal");
if(modal&&!sessionStorage.getItem("bmc_exit_seen")){
 var shown=false,started=Date.now();
 function show(){
  if(shown||Date.now()-started<12000)return;shown=true;
  try{sessionStorage.setItem("bmc_exit_seen","1");}catch(_){}
  modal.classList.add("open");track("exit_intent_shown");
  var c=modal.querySelector(".exit-close");if(c)c.focus();
 }
 document.addEventListener("mouseout",function(e){if(!e.relatedTarget&&e.clientY<=8)show();});
 setTimeout(function(){ /* mobile: only if read deep + not converted */
   if(window.scrollY>document.documentElement.scrollHeight*0.55)show();
 },90000);
 function close(){modal.classList.remove("open");track("exit_intent_closed");}
 modal.addEventListener("click",function(e){if(e.target===modal||e.target.closest(".exit-close"))close();});
 document.addEventListener("keydown",function(e){if(e.key==="Escape"&&modal.classList.contains("open"))close();});
 modal.querySelectorAll("a").forEach(function(a){a.addEventListener("click",function(){track("exit_intent_cta",{label:a.textContent.trim().slice(0,60)});});});
}

/* Signup: save non-sensitive progress, restore on return (never password) */
var form=document.getElementById("f");
if(form&&/signup/.test(location.pathname)){
 var KEY="bmc_signup_progress";
 function save(){
  try{var d={};["name","business","email","specialty"].forEach(function(n){var el=form.querySelector("[name="+n+"]");if(el)d[n]=el.value;});
  var p=form.querySelector("[name=plan]:checked");if(p)d.plan=p.value;
  var b=document.getElementById("billingSel");if(b)d.billing=b.value;
  localStorage.setItem(KEY,JSON.stringify(d));}catch(_){}
 }
 try{
  var saved=JSON.parse(localStorage.getItem(KEY)||"null");
  if(saved&&(saved.email||saved.business)){
   ["name","business","email","specialty"].forEach(function(n){var el=form.querySelector("[name="+n+"]");if(el&&saved[n]&&!el.value)el.value=saved[n];});
   if(saved.plan&&!new URLSearchParams(location.search).get("plan")){
     var r=form.querySelector("[name=plan][value="+saved.plan+"]");if(r){r.checked=true;r.dispatchEvent(new Event("change",{bubbles:true}));}}
   if(saved.billing){var bs=document.getElementById("billingSel");if(bs){bs.value=saved.billing;bs.dispatchEvent(new Event("change",{bubbles:true}));}}
   var banner=document.createElement("p");banner.className="resume-banner";banner.setAttribute("role","status");
   banner.textContent="Welcome back — we saved your plan and details on this device. Add your password and continue: $0 due today, cancel anytime before the trial ends.";
   form.prepend(banner);track("signup_resumed");
  }
 }catch(_){}
 form.addEventListener("input",save);form.addEventListener("change",save);
 /* sticky mobile summary mirrors due-today */
 var sticky=document.getElementById("stickySummary");
 if(sticky){
  var sync=function(){var s=document.getElementById("sumPlan"),d=document.getElementById("dueToday");
   sticky.innerHTML="<span>"+(s?s.textContent:"")+"<small>"+(d?d.textContent:"")+"</small></span><span>$0 today</span>";};
  form.addEventListener("change",sync);setTimeout(sync,300);
 }
}
})();

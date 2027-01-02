"use strict";
/* P0 browser voice demo — no spend, no fake phone number.
   Real phone voice is activated during setup; this demo runs in the browser. */
window.__miaVoice=false;
window.miaSpeak=function(text,who){
  if(!window.__miaVoice||!("speechSynthesis" in window))return;
  try{const u=new SpeechSynthesisUtterance(text.replace(/[📞✅🚨]/g,""));
  u.lang=/[áéíóúñ¿¡]|hola|gracias/i.test(text)?"es-US":"en-US";
  u.rate=1.02;u.pitch=who==="caller"?0.85:1.1;speechSynthesis.speak(u);}catch(e){}
};
function startCallMia(){
  window.__miaVoice=true;
  const demo=document.getElementById("demo");
  if(demo)demo.scrollIntoView({behavior:"smooth"});
  const st=document.getElementById("voiceStatus");
  if(st)st.textContent="🔊 Voice demo on — Mia will speak in your browser. Real phone number is activated during setup.";
  setTimeout(()=>{const b=document.querySelector('[data-scenario="booking"]');if(b)b.click();},650);
  if(window.bmcTrack)bmcTrack("call_mia_now_demo",{});
}
document.querySelectorAll("[data-call-mia]").forEach(el=>el.addEventListener("click",e=>{e.preventDefault();startCallMia();}));
const micBtn=document.getElementById("micBtn");
if(micBtn)micBtn.addEventListener("click",()=>{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  const st=document.getElementById("voiceStatus");
  if(!SR){if(st)st.textContent="🎙️ Mic voice input isn't supported in this browser — type as the caller below, Mia still replies.";return;}
  window.__miaVoice=true;
  const r=new SR();r.lang="en-US";r.interimResults=false;
  if(st)st.textContent="🎙️ Listening… say: “I need an appointment tomorrow” or “I want a human”.";
  r.onresult=e=>{const t=e.results[0][0].transcript;
    const input=document.getElementById("chatInput");input.value=t;
    document.getElementById("chatForm").requestSubmit();};
  r.onerror=()=>{if(st)st.textContent="Mic didn't catch that — please type as the caller below.";};
  r.start();
});
const humanBtn=document.getElementById("humanBtn");
if(humanBtn)humanBtn.addEventListener("click",()=>{
  window.__miaVoice=true;
  const input=document.getElementById("chatInput");
  input.value="I want to talk to a human please";
  document.getElementById("chatForm").requestSubmit();
});
document.querySelectorAll("[data-play-demo]").forEach(btn=>btn.addEventListener("click",()=>{
  window.__miaVoice=true;
  if("speechSynthesis" in window)speechSynthesis.cancel();
  const lines=btn.dataset.playDemo.split("|");
  lines.forEach((line,i)=>{const who=i%2===0?"caller":"agent";window.miaSpeak(line,who);});
  btn.textContent="🔊 Playing demo call…";
  setTimeout(()=>btn.textContent="▶ Play demo call",9000);
  if(window.bmcTrack)bmcTrack("proof_demo_played",{});
}));

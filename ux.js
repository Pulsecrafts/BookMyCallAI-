/* BookMyCall AI — user-friendliness helpers: toasts, friendly validation,
   loading states, help hints, password strength, input polish. */
(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];

/* Skip link */
if(!$(".skip-link")){
 const a=document.createElement("a");a.className="skip-link";a.href="#main";
 a.textContent="Skip to main content";document.body.prepend(a);
 const m=$("main");if(m&&!m.id)m.id="main";
}

/* Toasts */
let toastBox;
window.bmcToast=function(msg,type){
 if(!toastBox){toastBox=document.createElement("div");toastBox.className="bmc-toasts";
  toastBox.setAttribute("aria-live","polite");document.body.appendChild(toastBox);}
 const t=document.createElement("div");t.className="bmc-toast "+(type||"");
 t.innerHTML="<span></span><button type='button' aria-label='Dismiss'>×</button>";
 t.firstChild.textContent=msg;
 t.querySelector("button").onclick=()=>t.remove();
 toastBox.appendChild(t);setTimeout(()=>t.remove(),5200);
};

/* Friendly field errors */
function labelText(el){
 const l=el.closest("label");
 if(l){const c=l.cloneNode(true);c.querySelectorAll("input,select,textarea,small,.help-text").forEach(n=>n.remove());
  return c.textContent.replace(/\*/g,"").trim();}
 return el.name||"This field";
}
function friendlyError(el){
 const name=labelText(el);
 if(el.validity.valueMissing)return "Please add your "+name.toLowerCase()+".";
 if(el.type==="email"&&el.validity.typeMismatch)return "That email looks incomplete — check for an @ and a domain, like you@example.com.";
 if(el.type==="tel"&&el.validity.patternMismatch)return "Please enter a phone number with area code, like (512) 555-0142.";
 if(el.validity.tooShort)return name+" needs at least "+el.minLength+" characters.";
 if(el.validity.typeMismatch)return "Please check the format of "+name.toLowerCase()+".";
 return "Please check "+name.toLowerCase()+".";
}
function showError(el){
 el.classList.add("is-invalid");el.setAttribute("aria-invalid","true");
 let err=el.parentElement.querySelector(".field-error");
 if(!err){err=document.createElement("small");err.className="field-error";err.setAttribute("role","alert");
  (el.closest(".pw-wrap")||el).after(err);}
 err.textContent=friendlyError(el);err.classList.add("show");
}
function clearError(el){
 el.classList.remove("is-invalid");el.removeAttribute("aria-invalid");
 const err=el.parentElement.querySelector(".field-error");
 if(err)err.classList.remove("show");
}
$$("form").forEach(form=>{
 form.addEventListener("submit",e=>{
  const bad=$$("input,select,textarea",form).filter(el=>el.willValidate&&!el.checkValidity());
  if(bad.length){
   e.preventDefault();e.stopImmediatePropagation();
   bad.forEach(showError);
   let sum=form.querySelector(".form-error-summary");
   if(!sum){sum=document.createElement("div");sum.className="form-error-summary";sum.setAttribute("role","alert");
    form.prepend(sum);}
   sum.innerHTML="Almost there — please fix "+bad.length+" field"+(bad.length>1?"s":"")+
    " below: "+bad.map(el=>labelText(el)).join(", ")+".";
   sum.classList.add("show");
   bad[0].focus({preventScroll:false});
   bad[0].scrollIntoView({block:"center",behavior:"smooth"});
   return;
  }
  const sum=form.querySelector(".form-error-summary");if(sum)sum.classList.remove("show");
  const btn=form.querySelector("button[type=submit],button:not([type]),input[type=submit]");
  if(btn&&!btn.disabled){
   btn.dataset.origText=btn.textContent;
   btn.classList.add("is-loading");btn.setAttribute("aria-busy","true");
   if(btn.dataset.loading)btn.textContent=btn.dataset.loading;
   setTimeout(()=>{btn.classList.remove("is-loading");btn.removeAttribute("aria-busy");
    if(btn.dataset.origText&&btn.textContent===btn.dataset.loading)btn.textContent=btn.dataset.origText;},9000);
  }
 },true);
 $$("input,select,textarea",form).forEach(el=>{
  el.addEventListener("input",()=>{if(el.checkValidity())clearError(el)});
  el.addEventListener("blur",()=>{if(el.value&&!el.checkValidity())showError(el)});
 });
});
window.addEventListener("pageshow",()=>{
 $$(".is-loading").forEach(b=>{b.classList.remove("is-loading");b.removeAttribute("aria-busy");
  if(b.dataset.origText)b.textContent=b.dataset.origText;});
});

/* Input polish: types, autocomplete, hints */
$$("input").forEach(el=>{
 const n=(el.name||"").toLowerCase(),ph=(el.placeholder||"").toLowerCase();
 if((n.includes("phone")||ph.includes("phone"))&&el.type==="text"){
  el.type="tel";el.autocomplete=el.autocomplete||"tel";el.inputMode="tel";
  if(!el.placeholder)el.placeholder="(512) 555-0142";}
 if(n==="email"&&!el.autocomplete)el.autocomplete="email";
 if(n==="name"&&!el.autocomplete)el.autocomplete="name";
 if((n.includes("business")||n.includes("practice"))&&!el.autocomplete)el.autocomplete="organization";
 if(el.required&&!el.getAttribute("aria-required"))el.setAttribute("aria-required","true");
});
/* Mark optional fields */
$$("label").forEach(l=>{
 const el=l.querySelector("input,select,textarea");
 if(el&&!el.required&&el.type!=="checkbox"&&el.type!=="radio"&&!l.querySelector(".opt")){
  const first=l.childNodes[0];
  if(first&&first.nodeType===3&&first.textContent.trim()){
   const s=document.createElement("span");s.className="opt";s.textContent=" (optional)";
   first.after(s);}
 }
});

/* Password strength */
$$("input[autocomplete='new-password']").forEach(el=>{
 const bar=document.createElement("div");bar.className="pw-strength";bar.innerHTML="<i></i>";
 const lab=document.createElement("small");lab.className="pw-strength-label";
 lab.textContent="Use 8+ characters — a short phrase works well.";
 (el.closest(".pw-wrap")||el).after(bar,lab);
 el.addEventListener("input",()=>{
  const v=el.value;let score=0;
  if(v.length>=8)score++;if(v.length>=12)score++;
  if(/[A-Z]/.test(v)&&/[a-z]/.test(v))score++;
  if(/\d/.test(v))score++;if(/[^A-Za-z0-9]/.test(v))score++;
  const pct=[0,20,40,60,85,100][score];
  bar.firstChild.style.width=pct+"%";
  bar.firstChild.style.background=score<=2?"#f59e0b":score===3?"#84cc16":"#059669";
  lab.textContent=!v?"Use 8+ characters — a short phrase works well.":
   score<=2?"Weak — add length, numbers or symbols.":
   score===3?"Good password.":"Strong password ✓";
 });
});

/* Help dots: <span data-help="...">Label</span> or any element with data-help */
$$("[data-help]").forEach(el=>{
 const btn=document.createElement("button");btn.type="button";btn.className="help-dot";
 btn.textContent="?";btn.setAttribute("aria-label","What does this mean?");
 btn.setAttribute("aria-expanded","false");
 const txt=document.createElement("span");txt.className="help-text";txt.textContent=el.dataset.help;
 el.after(btn);btn.after(txt);
 btn.onclick=()=>{const open=txt.classList.toggle("show");
  btn.setAttribute("aria-expanded",open);};
});

/* Confirm before destructive actions */
$$("[data-confirm]").forEach(el=>{
 el.addEventListener("click",e=>{
  if(!confirm(el.dataset.confirm)){e.preventDefault();e.stopImmediatePropagation();}
 },true);
});

/* External links: safe + labelled */
$$("a[target='_blank']").forEach(a=>{a.rel="noopener noreferrer";
 if(!a.getAttribute("aria-label"))a.setAttribute("aria-label",a.textContent.trim()+" (opens in new tab)");});
})();

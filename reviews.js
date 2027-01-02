
(function(){
 const root=document.querySelector('[data-reviews-root]'); if(!root)return;
 const product=root.dataset.product||document.title;
 const list=root.querySelector('[data-review-list]'), score=root.querySelector('[data-agg-score]'), stars=root.querySelector('[data-agg-stars]'), count=root.querySelector('[data-agg-count]'), dist=root.querySelector('[data-agg-dist]'), form=root.querySelector('[data-review-form]'), status=root.querySelector('[data-review-status]');
 const esc=s=>String(s||'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const star=n=>'★'.repeat(Math.round(n))+'☆'.repeat(5-Math.round(n));
 function render(d){
  const reviews=(d&&d.reviews)||[], agg=(d&&d.aggregate)||{count:0,average:null,distribution:{}};
  if(!agg.count){score.textContent='—';stars.textContent='☆☆☆☆☆';count.textContent='No approved customer reviews yet — be the first to review.';list.innerHTML='<p class="or-muted"><strong>Be the first customer to share a review.</strong> We do not publish invented reviews or ratings. Submitted reviews are checked before they appear here.</p>';}
  else{score.textContent=Number(agg.average).toFixed(1);stars.textContent=star(agg.average);count.textContent=agg.count+' approved customer review'+(agg.count===1?'':'s')+' · aggregate rating calculated from published reviews only.';
   list.innerHTML=reviews.map(r=>`<article class="or-review"><div class="or-stars" aria-label="${r.rating} out of 5 stars">${star(r.rating)}</div><p>${esc(r.review)}</p><small><strong>${esc(r.name)}</strong>${r.business?' · '+esc(r.business):''}${r.at?' · '+new Date(r.at).toLocaleDateString():''}</small></article>`).join('');
   const old=document.getElementById('reviews-schema'); if(old)old.remove();
   const s=document.createElement('script');s.type='application/ld+json';s.id='reviews-schema';
   s.textContent=JSON.stringify({'@context':'https://schema.org','@type':'Product',name:product,aggregateRating:{'@type':'AggregateRating',ratingValue:Number(agg.average).toFixed(1),reviewCount:agg.count,bestRating:5,worstRating:1},review:reviews.slice(0,10).map(r=>({'@type':'Review',author:{'@type':'Person',name:r.name},datePublished:r.at,reviewBody:r.review,reviewRating:{'@type':'Rating',ratingValue:r.rating,bestRating:5,worstRating:1}}))});
   document.head.appendChild(s);
  }
  dist.innerHTML=[5,4,3,2,1].map(n=>{const c=(agg.distribution&&agg.distribution[n])||0;const pct=agg.count?Math.round(c/agg.count*100):0;return `<div class="or-row"><span>${n}★</span><span class="or-bar"><i style="width:${pct}%"></i></span><span>${c}</span></div>`}).join('');
 }
 fetch('/api/reviews',{headers:{accept:'application/json'}}).then(r=>r.ok?r.json():Promise.reject()).then(render).catch(()=>render({reviews:[],aggregate:{count:0,average:null,distribution:{}}}));
 form.addEventListener('submit',async e=>{e.preventDefault();status.textContent='Submitting for review…';const fd=new FormData(form);const payload=Object.fromEntries(fd.entries());payload.rating=Number(payload.rating);payload.consent=fd.get('consent')==='on';payload.product=product;
  try{const r=await fetch('/api/reviews',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Could not submit review.');
   try{const k='pendingReviews:'+product;const a=JSON.parse(localStorage.getItem(k)||'[]');a.push({...payload,at:new Date().toISOString(),status:'pending'});localStorage.setItem(k,JSON.stringify(a.slice(-20)))}catch(_){}
   form.reset();status.textContent='Thank you — your review was received and is pending moderation. It will count toward the aggregate rating only after approval.';
  }catch(err){status.textContent=err.message||'Could not submit. Please try again.'}
 });
})();

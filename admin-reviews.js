// Admin offers / reviews / aggregate rating management (honest: only approved count)
(function(){
 const cfg=window.ADMIN_REVIEWS||{};const offers=cfg.offers||[];
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const root=document.createElement('section');root.id='adminOffersReviews';
 root.style.cssText='margin:28px auto;max-width:1100px;padding:22px;border:1px solid #ffffff33;border-radius:20px;background:rgba(127,127,160,.12);font-family:system-ui,sans-serif';
 root.innerHTML=`<h2>🎁 Offers · ⭐ Reviews · Aggregate rating</h2>
 <div style="display:flex;gap:10px;flex-wrap:wrap">${offers.map(o=>`<span style="padding:8px 12px;border-radius:999px;background:#14b8a633;font-weight:700">${esc(o)}</span>`).join('')}</div>
 <p id="arAgg">Loading aggregate…</p>
 <div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0">
  ${['pending','approved','rejected','all'].map(s=>`<button data-f="${s}">${s[0].toUpperCase()+s.slice(1)}</button>`).join('')}
  <button id="arRefresh">↻ Refresh</button></div>
 <div id="arList">Loading reviews… (login first if asked)</div>`;
 document.body.appendChild(root);
 let rows=[],filter='pending';
 const headers=()=>{const h={'Content-Type':'application/json'};return h};
 function render(){
  const approved=rows.filter(r=>r.status==='approved');
  const avg=approved.length?(approved.reduce((a,r)=>a+r.rating,0)/approved.length).toFixed(1):'—';
  root.querySelector('#arAgg').innerHTML=`<b>Aggregate rating: ${avg}/5</b> · ${approved.length} approved · ${rows.filter(r=>r.status==='pending').length} pending · ${rows.filter(r=>r.status==='rejected').length} rejected`;
  const show=rows.filter(r=>filter==='all'||r.status===filter);
  root.querySelector('#arList').innerHTML=show.length?show.map(r=>`<article style="padding:14px;margin:10px 0;border:1px solid #ffffff2a;border-radius:14px">
   <b>${'★'.repeat(r.rating)}${'☆'.repeat(5-r.rating)}</b> ${esc(r.name)} ${r.business?'· '+esc(r.business):''} <small>${esc(r.status)} · ${esc((r.at||'').slice(0,10))}</small>
   <p>${esc(r.review)}</p>
   <button data-act="approved" data-id="${esc(r.id)}">Approve</button>
   <button data-act="rejected" data-id="${esc(r.id)}">Reject</button>
   <button data-act="pending" data-id="${esc(r.id)}">Move to pending</button></article>`).join('')
   :`<p>No ${filter} reviews yet.</p>`;
  root.querySelectorAll('[data-act]').forEach(b=>b.onclick=async()=>{b.disabled=true;
   const r=await fetch('/api/reviews',{method:'PATCH',headers:headers(),body:JSON.stringify({id:b.dataset.id,status:b.dataset.act})});
   if(!r.ok)alert('Could not update — login again.');load();});
 }
 async function load(){
  try{const r=await fetch('/api/reviews?admin=1',{headers:headers(),cache:'no-store'});
   if(r.status===401){root.querySelector('#arList').innerHTML='Login above first, then click Refresh.';root.querySelector('#arAgg').textContent='Aggregate available after admin login.';return}
   const j=await r.json();rows=j.reviews||[];render();
  }catch(e){root.querySelector('#arList').textContent='Reviews unavailable.'}
 }
 root.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{filter=b.dataset.f;render()});
 root.querySelector('#arRefresh').onclick=load;load();
 // auto-load once admin dashboard becomes visible after login
 let tries=0;const iv=setInterval(()=>{if(rows.length||++tries>20)clearInterval(iv);else load()},3000);
})();

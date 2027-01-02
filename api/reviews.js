// Honest reviews: submitted -> pending moderation -> approved only are public/counted.
import { saveEvent, loadEvents } from "./_store.js";
import { isAuthed } from "./_auth.js";
const clean=(v,n=500)=>String(v??"").trim().slice(0,n);
function agg(reviews){const distribution={1:0,2:0,3:0,4:0,5:0};reviews.forEach(r=>distribution[r.rating]++);return{count:reviews.length,average:reviews.length?reviews.reduce((a,r)=>a+r.rating,0)/reviews.length:null,distribution}}
async function all(){const [reviews,mods]=await Promise.all([loadEvents("reviews"),loadEvents("review-moderation")]);const latest={};mods.sort((a,b)=>String(a.at).localeCompare(String(b.at))).forEach(m=>latest[m.reviewId]=m.status);return reviews.map(r=>({...r,status:latest[r.id]||r.status||"pending"})).sort((a,b)=>String(b.at).localeCompare(String(a.at)))}
const isAdmin=req=>isAuthed(req)||(Boolean(process.env.ADMIN_PASSWORD)&&req.headers["x-admin-password"]===process.env.ADMIN_PASSWORD);
export default async function handler(req,res){
 try{
  if(req.method==="GET"){const rows=await all();if(req.query?.admin==="1"){if(!isAdmin(req))return res.status(401).json({ok:false,error:"Admin password required."});return res.json({ok:true,reviews:rows,aggregate:agg(rows.filter(r=>r.status==="approved"))})}
   const approved=rows.filter(r=>r.status==="approved");return res.json({ok:true,reviews:approved.map(({email,...r})=>r),aggregate:agg(approved)})}
  if(req.method==="POST"){const b=req.body||{};if(b.website)return res.json({ok:true,status:"pending"});
   const review={id:Date.now().toString(36)+Math.random().toString(36).slice(2,8),name:clean(b.name,80),business:clean(b.business,100),rating:Number(b.rating),review:clean(b.review,1200),product:clean(b.product,80),consent:b.consent===true,status:"pending",at:new Date().toISOString()};
   if(!review.name||![1,2,3,4,5].includes(review.rating)||review.review.length<10||!review.consent)return res.status(400).json({ok:false,error:"Name, rating, a genuine review (10+ characters) and consent are required."});
   await saveEvent("reviews",review);return res.status(201).json({ok:true,id:review.id,status:"pending"})}
  if(req.method==="PATCH"){if(!isAdmin(req))return res.status(401).json({ok:false,error:"Admin password required."});const b=req.body||{};if(!b.id||!["approved","rejected","pending"].includes(b.status))return res.status(400).json({ok:false,error:"id and approved/rejected/pending status required."});
   await saveEvent("review-moderation",{reviewId:clean(b.id,80),status:b.status,at:new Date().toISOString()});return res.json({ok:true,id:b.id,status:b.status})}
  return res.status(405).json({ok:false,error:"Method not allowed"});
 }catch(e){console.error("reviews",e);return res.status(500).json({ok:false,error:"Reviews unavailable."})}
}

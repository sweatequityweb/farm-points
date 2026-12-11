import {S} from "../state.js";
import {ctc,podLabel} from "./pods.js";
/* FAMILY: who is in a household, and how they relate to the scholar(s).
   Stored in families/{householdId} = { members:{ <id>:{f,l,r,uid?,email?,at} }, done:bool }. Private to the household and staff (podmates cannot read it).
   Members is a MAP so two parents editing at once never overwrite each other.
   Everything here is read-only helpers; saving lives in actions/family.js. */
const REL=['Mother','Father','Grandparent','Sibling','Aunt / Uncle','Cousin','Guardian','Friend / neighbor','Other'];
const REL_FAM=REL.filter(r=>r!=='Friend / neighbor');
const famOf=id=>S.fams?(S.fams[id]||null):(S.family||null);
const scholarsOf=id=>(S.scholars?S.scholars.filter(x=>x.householdId===id):(S.myScholars||[])).slice().sort((a,b)=>String(a.firstName).localeCompare(String(b.firstName)));
const membersOf=id=>Object.entries((famOf(id)||{}).members||{}).map(([k,m])=>({...m,id:k})).sort((a,b)=>(a.at||0)-(b.at||0)||a.id.localeCompare(b.id));
const fullName=m=>[m.f,m.l].filter(Boolean).join(' ');
const scholarName=s=>[s.firstName,s.lastName].filter(Boolean).join(' ');
const myHh=()=>S.profile?.householdId;
const myMember=()=>S.user&&myHh()?membersOf(myHh()).find(m=>m.uid===S.user.uid):null;
/* People a parent can tap on the clock-out page: everyone in the household except themselves. */
const kasamaPool=()=>S.user&&myHh()?membersOf(myHh()).filter(m=>m.uid!==S.user.uid):[];
/* What is still missing for THIS signed-in parent? 'me' = they have not said who they are; 'fam' = nobody else listed yet and nobody said "no one else". */
function famNeeds(){
  if(S.role!=='parent'||S.preview||!S.user||S.profile?.status!=='active'||!myHh()||!S._famReady)return null;
  const f=famOf(myHh())||{},mem=membersOf(myHh()),me=mem.find(m=>m.uid===S.user.uid);
  if(!me)return'me';
  if(!f.done&&!mem.some(m=>m.id!==me.id))return'fam';
  return null}
const scholarPhrase=id=>{const L=scholarsOf(id).map(s=>s.firstName).filter(Boolean);return L.length===0?'your scholar':L.length===1?L[0]:L.slice(0,-1).join(', ')+' and '+L[L.length-1]};
/* ---------- emails: the real sign-in emails of the household first, then any email already on file (from the Excel sheet or typed earlier). No labels. ---------- */
function hhEmails(id){const out=[],seen=new Set(),add=e=>{e=String(e||'').trim().toLowerCase();if(e&&!seen.has(e)){seen.add(e);out.push(e)}};
  if(S.users&&S.users.length)S.users.filter(u=>u.householdId===id&&u.status==='active'&&u.role==='parent').forEach(u=>add(u.email));
  else if(S.user&&S.role==='parent'&&!S.preview&&S.profile?.householdId===id)add(S.user.email);
  membersOf(id).forEach(m=>add(m.email));add(ctc(id).masterEmail);return out}
/* Joined for the pod "share my email" setting. The rules allow 200 characters. */
function joinEmails(L,max=200){let s='';for(const e of L){const n=s?s+', '+e:e;if(n.length>max)break;s=n}return s}
/* ---------- search (admin Households tab) ---------- */
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function hhFields(id){const h=S.hh[id]||{},c=ctc(id),f=[['',id],['',h.name],['',h.barangay]];
  if(h.pod)f.push(['',podLabel(h.pod)]);
  scholarsOf(id).forEach(s=>f.push(['Scholar',scholarName(s)+(s.gradeLevel?' '+s.gradeLevel:'')]));
  membersOf(id).forEach(m=>f.push(['Family',fullName(m)+(m.r?' · '+m.r:'')]));
  hhEmails(id).forEach(e=>f.push(['Email',e]));
  if(c.contactNumber)f.push(['Phone',c.contactNumber]);
  const ms=(S.contacts[id]||{}).messenger;if(ms)f.push(['Messenger',ms]);
  return f}
/* Returns [{id, why}] for the households that match every word typed. `why` is a short "Family: Ana Cruz · Aunt" line shown only when the match is NOT already visible on the row. */
function searchHh(ids,q){const t=norm(q).split(/\s+/).filter(Boolean);if(!t.length)return ids.map(id=>({id,why:''}));
  const out=[];for(const id of ids){const F=hhFields(id).map(([k,v])=>[k,norm(v)]),all=F.map(x=>x[1]).join(' | ');
    if(!t.every(w=>all.includes(w)))continue;
    const hit=hhFields(id).find(([k,v])=>k&&k!=='Scholar'&&t.some(w=>norm(v).includes(w)));
    out.push({id,why:hit?hit[0]+': '+hit[1]:''})}
  return out}
export {REL,REL_FAM,famNeeds,famOf,fullName,hhEmails,joinEmails,kasamaPool,membersOf,myMember,scholarName,scholarPhrase,scholarsOf,searchHh};

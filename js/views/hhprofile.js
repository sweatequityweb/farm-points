import {A,S} from "../state.js";
import {$,esc,fmtD,inYear} from "../util.js";
import {ic} from "../ui/icons.js";
import {availChips,ctc,podChip,podLabel,roleChips} from "../domain/pods.js";
import {effAvail} from "../domain/avail.js";
import {pts,target} from "../domain/points.js";
import {secCap,secEarned} from "../domain/sec.js";
import {fullName,hhEmails,membersOf,scholarName,scholarsOf} from "../domain/family.js";
import {kasamaText,logHtml} from "./logs.js";
/* ADMIN HOUSEHOLD PROFILE: a read-only summary of one household (not an editor). Editing stays in the existing sheet behind the "Edit" button.
   Also holds the one-page printable card (cardHtml) and the household list row (hhRow). */
const sec=(t,b)=>`<div class="card"><h2>${t}</h2>${b}</div>`;
const none=t=>`<p class="mut" style="margin:0">${t}</p>`;
function stats(id){const L=S.att.filter(a=>a.hhId===id&&inYear(a)),ap=L.filter(a=>a.status==='approved'),w=ap.filter(a=>a.kind!=='buyout'),days=w.filter(a=>a.points>0).length,hours=Math.round(w.reduce((q,a)=>q+(a.durationHours||0),0)*10)/10,
  pend=L.filter(a=>a.status==='pending').length,kas={};
  w.forEach(a=>(Array.isArray(a.kasama)?a.kasama:[]).forEach(k=>{const n=[k.f,k.l].filter(Boolean).join(' ');if(n)kas[n]=(kas[n]||0)+1}));
  const last=w.filter(a=>a.points>0).sort((a,b)=>b.timeIn>a.timeIn?1:-1)[0];
  return{days,hours,pend,guests:w.reduce((q,a)=>q+(+a.guests||0),0),last:last?last.date:'',top:Object.entries(kas).sort((a,b)=>b[1]-a[1]).slice(0,3)}}
const person=m=>`<div class="log"><div class="row sp" style="flex-wrap:nowrap;gap:8px"><b>${esc(fullName(m))||'Unnamed'}</b>${m.r?`<span class="chip pod">${esc(m.r)}</span>`:''}</div>${m.email?`<div class="mut" style="overflow-wrap:anywhere">${esc(m.email)}</div>`:''}</div>`;
function hhProfilePage(){const id=S.hhp,x=S.hh[id];
  if(!x)return`<button class="backbar" onclick="S_.tab='households';A.r()">${ic('back',22)} Households</button>${sec('Household not found',none('It may have been removed.'))}`;
  const p=pts(id),t=target(x),st=stats(id),sc=scholarsOf(id),mem=membersOf(id),em=hhEmails(id),c=ctc(id),ms=(S.contacts[id]||{}).messenger,beds=[...new Set(Object.values(S.work||{}).filter(w=>w.hhId===id).map(w=>w.plotId))].sort(),
    logs=S.att.filter(a=>a.hhId===id).sort((a,b)=>b.timeIn>a.timeIn?1:-1).slice(0,5),ea=effAvail(id);
  return`<button class="backbar" onclick="S_.tab='households';A.r();window.scrollTo(0,0)">${ic('back',22)} Households</button>
  <div class="card hhp"><div class="who"><div class="av" aria-hidden="true">${esc(String(x.name||id).charAt(0).toUpperCase())}</div><div style="min-width:0"><div class="hn">${esc(x.name||id)} household</div><div class="mut">${esc(id)}${x.barangay?' · '+esc(x.barangay):''}</div></div></div>
    <div class="row" style="gap:6px;margin:10px 0 6px">${podChip(x.pod)}${roleChips(id)}</div>
    <div class="row sp" style="margin-top:6px"><b style="font-size:1.2em">${p} <span class="mut" style="font-weight:400">/ ${t} points</span></b></div><div class="bar" style="margin-top:6px"><i style="width:${Math.min(100,p/Math.max(t,1)*100)}%"></i></div>
    <div class="row" style="gap:8px;margin-top:14px"><button class="sm" onclick="A.hhModal('${esc(id)}')">Edit</button><button class="sm ghost" onclick="A.hhCard('${esc(id)}')">Export card</button><button class="sm ghost" onclick="A.previewAs('${esc(id)}')">View as member</button></div></div>
  ${sec(sc.length>1?'Scholars':'Scholar',sc.length?sc.map(s=>`<div class="log"><b>${esc(scholarName(s))}</b>${s.gradeLevel?`<div class="mut">Grade ${esc(String(s.gradeLevel).replace(/^grade\s*/i,''))}</div>`:''}</div>`).join(''):none('No scholar on record.'))}
  ${sec('Family',mem.length?mem.map(person).join(''):none('Not filled in yet.'))}
  ${sec('Contact',`${em.length?`<div class="row" style="gap:8px;flex-wrap:wrap">${em.map(e=>`<a class="lk" href="mailto:${esc(e)}">${esc(e)}</a>`).join('')}</div>`:none('No email yet.')}<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px">${c.contactNumber?`<a class="lk" href="tel:${esc(c.contactNumber)}">${esc(c.contactNumber)}</a>`:''}${ms?`<a class="lk msg" href="${esc(ms)}" target="_blank" rel="noopener noreferrer">${ic('chat',16)} Messenger</a>`:''}</div>`)}
  ${sec('This year',`<div class="stats"><div><b>${st.days}</b><span>work days</span></div><div><b>${st.hours}</b><span>hours</span></div><div><b>${st.guests}</b><span>kasama</span></div></div>
    <p class="mut" style="margin:10px 0 0"><button class="text" style="min-height:40px;padding:0" onclick="A.secHhModal('${esc(id)}')">SEC credits: <b>${secEarned(id)}</b> of ${secCap(id)} ›</button> ${st.last?'Last work day: '+fmtD(st.last)+'. ':'No work days yet. '}${st.pend?st.pend+' log'+(st.pend>1?'s':'')+' waiting for review.':''}</p>${st.top.length?`<p class="mut" style="margin:6px 0 0">Often helped by ${st.top.map(([n,k])=>esc(n)+' ('+k+')').join(', ')}</p>`:''}`)}
  ${sec('Recent logs',logs.length?logs.map(a=>logHtml(a,{bare:true})).join(''):none('No logs yet.'))}
  ${sec('On the farm',`<div class="mut" style="margin-bottom:6px">Usual days</div><div class="row" style="gap:6px;flex-wrap:wrap">${availChips(ea.slots)}</div><div class="mut" style="margin:12px 0 6px">Beds worked</div>${beds.length?`<div class="row" style="gap:6px;flex-wrap:wrap">${beds.map(b=>`<span class="sch">${esc(b)}</span>`).join('')}</div>`:none('None yet.')}`)}`}
/* ---------- the printable household card ---------- */
function cardHtml(id){const x=S.hh[id]||{},p=pts(id),t=target(x),st=stats(id),sc=scholarsOf(id),mem=membersOf(id),em=hhEmails(id),c=ctc(id),ms=(S.contacts[id]||{}).messenger,
  logs=S.att.filter(a=>a.hhId===id&&inYear(a)&&a.status==='approved'&&a.kind!=='buyout').sort((a,b)=>b.timeIn>a.timeIn?1:-1).slice(0,6),beds=[...new Set(Object.values(S.work||{}).filter(w=>w.hhId===id).map(w=>w.plotId))].sort();
  const row=(k,v)=>v?`<tr><th>${k}</th><td>${v}</td></tr>`:'';
  return`<div class="pc"><div class="pch"><div><div class="pck">Ugnayan Gulayan · Household card</div><h1>${esc(x.name||id)} household</h1><div>${esc(id)}${x.barangay?' · '+esc(x.barangay):''} · ${esc(podLabel(x.pod))}${S.cfg.currentYear?' · '+esc(String(S.cfg.currentYear).replace('-','–')):''}</div></div><div class="pcp"><b>${p}</b><span>of ${t} points</span></div></div>
  <h3>Scholars</h3>${sc.length?`<table>${sc.map(s=>row(esc(scholarName(s)),s.gradeLevel?'Grade '+esc(String(s.gradeLevel).replace(/^grade\s*/i,'')):'')||`<tr><th>${esc(scholarName(s))}</th><td></td></tr>`).join('')}</table>`:'<p>None on record.</p>'}
  <h3>Family</h3>${mem.length?`<table>${mem.map(m=>row(esc(fullName(m)),esc(m.r||'')+(m.email?' · '+esc(m.email):''))).join('')}</table>`:'<p>Not filled in yet.</p>'}
  <h3>Contact</h3><table>${row('Email'+(em.length>1?'s':''),em.map(esc).join('<br>'))}${row('Phone',esc(c.contactNumber||''))}${row('Messenger',esc(ms||''))}</table>
  <h3>This year</h3><table>${row('Points',p+' of '+t)}${row('Work days',String(st.days))}${row('Hours',String(st.hours))}${row('SEC credits',secEarned(id)+' of '+secCap(id))}${row('Kasama',String(st.guests))}${row('Last work day',st.last?fmtD(st.last):'')}${row('Beds worked',beds.map(esc).join(', '))}</table>
  ${logs.length?`<h3>Recent approved logs</h3><table>${logs.map(a=>row(fmtD(a.date),`+${a.points||0} pts · ${Math.round((a.durationHours||0)*10)/10} h${a.note?' · '+esc(a.note):''}${kasamaText(a)?' · with '+esc(kasamaText(a)):''}`)).join('')}</table>`:''}
  <div class="pcf">Printed ${new Date().toLocaleDateString('en-PH',{year:'numeric',month:'long',day:'numeric'})} · Confidential: for the Admin and Farm Liaison only</div></div>`}
export {cardHtml,hhProfilePage};

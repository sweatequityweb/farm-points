import {guestClash,sameDayDup} from "../domain/daylog.js";
import {ic} from "../ui/icons.js";
import {hhName} from "../domain/points.js";
import {A,S} from "../state.js";
import {$,esc,fmtD,fmtT,hrs,inYear,isStaff} from "../util.js";
/* Approved by the system itself (Settings -> Automatic approvals), not by a person. */
const isAuto=a=>a.status==='approved'&&(a.autoApproved===true||/^(auto|system)/i.test(a.approvedBy||''));
/* "Ana Cruz (Aunt), Jun Reyes" when relationships were saved; otherwise the plain names that older logs have. */
const kasamaText=a=>Array.isArray(a.kasama)&&a.kasama.some(k=>k.r)?a.kasama.map(k=>[k.f,k.l].filter(Boolean).join(' ')+(k.r?' ('+k.r+')':'')).join(', '):(a.guestNames||'');
function logHtml(a,opts={}){
  const low=a.durationHours<2&&a.status==='pending';
  const out=a.status==='approved'&&a.points>0&&!inYear(a);
  const show=!opts.bare&&(!opts.tap||opts.open),tap=opts.tap?` role="button" tabindex="0" aria-expanded="${!!opts.open}" onclick="A.histOpen('${a.id}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();A.histOpen('${a.id}')}"`:'';
  return `<div class="log${opts.tap?' tap':''}${opts.open?' open':''}" data-s="${a.status}"${tap}><div class="row sp"><b>${opts.hh?esc(hhName(a.hhId))+' · ':''}${fmtD(a.date)}</b><span class="chip ${a.status}">${a.status}${a.status==='approved'?' +'+a.points:''}</span></div>
  <div class="mut">${a.kind==='buyout'?'Buy-out · '+esc(a.item)+' · '+a.days+' day(s) equivalent':fmtT(a.timeIn)+' – '+fmtT(a.timeOut)+' · '+hrs(a.durationHours||0)+(a.note?' · '+esc(a.note):'')}</div>
  ${a.byLeader?'<span class="chip warn">Added by Pod Leader</span>':''}${low?'<span class="chip warn">Under 2 hours: earns 0 points</span>':''}${out?'<span class="chip warn">Outside the program year: not counted</span>':''}${isStaff()&&sameDayDup(a)?'<span class="chip warn">Another log this day</span>':''}${isStaff()&&guestClash(a).length?`<span class="chip warn">Guest also credited to ${guestClash(a).join(', ')}</span>`:''}${a.autoClosed?`<span class="chip warn">${ic('auto',15)} Auto-closed: times need checking</span>`:''}${isAuto(a)?`<span class="chip auto" title="Approved by the system, not by a person">${ic('auto',15)} Auto-approved</span>`:''}${a.status==='approved'&&/Pod Leader/.test(a.approvedBy||'')?'<span class="chip role">Approved by Pod Leader</span>':''}${a.adj?'<span class="chip warn">Times adjusted</span>':''}${a.reviewNote?`<div class="mut">Reason: ${esc(a.reviewNote)}</div>`:''}${a.guests>0?`<span class="chip pod">${a.guests+1} people worked${kasamaText(a)?': '+esc(kasamaText(a)):''}</span>`:''}${show?`<div${opts.tap?' onclick="event.stopPropagation()"':''}>${opts.actions||''}${isStaff()&&a.kind!=='buyout'?`<div><button class="text" onclick="A.editModal('${a.id}')">Edit times or note</button></div>`:''}</div>`:''}</div>`}
const logActs=a=>`<div class="row" style="margin-top:6px">${a.status!=='approved'?`<button class="sm" onclick="A.approve('${a.id}')">Approve</button>`:''}${a.status!=='voided'?`<button class="sm ghost" onclick="A.setStatus('${a.id}','voided')">Void</button>`:''}${a.status!=='pending'?`<button class="sm ghost" onclick="A.setStatus('${a.id}','pending')">Reopen</button>`:''}${S.role==='admin'?`<button class="sm ghost" onclick="A.delLog('${a.id}')">Delete</button>`:''}</div>`;
const unitTxt=u=>u==='pcs'?'pcs':u==='bundle'?'bundles':'kg';
export {isAuto,kasamaText,logActs,logHtml,unitTxt};

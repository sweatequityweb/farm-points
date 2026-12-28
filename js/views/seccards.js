import {S} from "../state.js";
import {esc,fmtD} from "../util.js";
import {secClosed,approveWhy,cardState,cardsFor,cardsLive,curTerm,secAvail,secDecided,secEarned,secReqsOf,secTerms,secUsed} from "../domain/sec.js";
/* SEC cards + requests screens. Words only, no pesos.
   Households: cardsParent (what you can use credits for + Request), myReqs, secNoteCard (a decision on your request, shown in Notices).
   Admin: cardsAdmin (create / edit / switch cards), reqsAdmin (pending requests: Approve / Decline), cardEditHtml, declineHtml. */
const STAT={pending:['Waiting','pod'],approved:['Approved','ok'],rejected:['Not approved','bad'],cancelled:['Cancelled','pod']};
const chipS=s=>`<span class="chip ${STAT[s][1]}">${STAT[s][0]}</span>`;
const left=c=>c.qty>0?Math.max(0,c.qty-(c.used||0)):null;
function cardsParent(id){const L=secClosed()?[]:cardsFor();
  if(!L.length)return`<div class="card"><h2>What can I use them for?</h2><p class="mut" style="margin:0">Nothing is posted right now. The farm team will post what you can use your credits for each term, and you will see a notice.</p></div>`;
  return`<div class="card"><h2>What can I use them for?</h2><p class="mut" style="margin:0 0 8px">You have <b>${secAvail(id)}</b> credit${secAvail(id)===1?'':'s'} available.</p>${L.map(c=>{const st=cardState(c,id),n=left(c);
    return`<div class="log"><div class="row sp" style="flex-wrap:nowrap;gap:8px"><b>${esc(c.title)}</b><span class="chip pod">${c.cost} SEC</span></div>${c.desc?`<div class="mut" style="overflow-wrap:anywhere">${esc(c.desc)}</div>`:''}
    <div class="mut">${n===null?'':n+' left'}${n!==null&&c.perHh?' \u00b7 ':''}${c.perHh?`Up to ${c.perHh} per household`:''}</div>
    ${st.ok?`<button style="width:100%;margin-top:8px;min-height:52px" onclick="A.secReq('${esc(c.id)}')">Request</button>`:`<p class="mut" style="margin:8px 0 0">${esc(st.why)}</p>`}</div>`}).join('')}</div>`}
function myReqs(id){const L=secReqsOf(id).sort((a,b)=>(b.at||0)-(a.at||0));if(!L.length)return'';
  return`<div class="card"><h2>My requests</h2>${L.map(r=>`<div class="log"><div class="row sp" style="flex-wrap:nowrap;gap:8px"><b>${esc(r.card)}</b>${chipS(r.status)}</div><div class="mut">${r.cost} SEC \u00b7 ${fmtD(r.date)}</div>${r.status==='rejected'&&r.note?`<div class="mut" style="overflow-wrap:anywhere">${esc(r.note)}</div>`:''}${r.status==='pending'?`<button class="text" style="min-height:44px;padding:0" onclick="A.secReqCancel('${esc(r.id)}')">Cancel request</button>`:''}</div>`).join('')}</div>`}
/* Shown at the top of Notices until the household taps OK. */
function secNoteCard(){const L=secDecided();if(!L.length)return'';
  return`<div class="card famnag" role="status"><h2 style="margin:0 0 6px">About your request${L.length>1?'s':''}</h2>${L.map(r=>`<p style="margin:0 0 6px"><b>${esc(r.card)}</b>: ${r.status==='approved'?'approved. Your credits were used.':'not approved.'}${r.status==='rejected'&&r.note?' '+esc(r.note):''}</p>`).join('')}<button style="width:100%;min-height:52px;margin-top:6px" onclick="A.secNoteSeen()">OK</button></div>`}
/* ---- admin ---- */
function cardsAdmin(){const L=cardsLive().slice().sort((a,b)=>(b.active-a.active)||(a.cost-b.cost)||a.title.localeCompare(b.title));
  return`<div class="card"><h2>Redeemable cards</h2><p class="mut" style="margin:0 0 8px">What households can use their credits for. Add or switch cards each term or year.</p>${L.map(c=>`<div class="log" style="${c.active?'':'opacity:.6'}"><div class="row sp" style="flex-wrap:nowrap;gap:8px"><b>${esc(c.title)}</b><span class="chip pod">${c.cost} SEC</span></div>
  <div class="mut">${esc(c.term||'Any term')} \u00b7 ${c.qty>0?`${c.used||0} of ${c.qty} taken`:`${c.used||0} taken`}${c.perHh?` \u00b7 up to ${c.perHh} per household`:''}</div>
  <div class="row sp" style="margin-top:6px"><label class="row" style="gap:8px;flex-wrap:nowrap;margin:0"><input type="checkbox" ${c.active?'checked':''} style="width:24px;height:24px" onchange="A.secCardToggle('${esc(c.id)}',this.checked)" aria-label="Show ${esc(c.title)} to households"><span>${c.active?'Showing':'Hidden'}</span></label><button class="text" onclick="A.secCardModal('${esc(c.id)}')">Edit</button></div></div>`).join('')||'<p class="mut" style="margin:0">No cards yet for this year.</p>'}
  <button class="ghost" style="width:100%;margin-top:10px;min-height:52px" onclick="A.secCardModal('')">+ New card</button></div>`}
function cardEditHtml(c){const T=secTerms(),isNew=!c.id;
  return`<div class="row sp"><h2 style="margin:0">${isNew?'New card':'Edit card'}</h2><button class="text" onclick="A.close()">Cancel</button></div>
  <label for="cdT">Title</label><input id="cdT" maxlength="60" autocomplete="off" value="${esc(c.title||'')}" placeholder="e.g. Printing allowance">
  <label for="cdD">What it covers (optional)</label><input id="cdD" maxlength="200" autocomplete="off" value="${esc(c.desc||'')}" placeholder="e.g. 20 pages of printing">
  <label for="cdC">Cost in SEC</label><input id="cdC" type="number" inputmode="numeric" min="1" max="50" step="1" value="${c.cost||''}">
  <label for="cdQ">How many are available (empty = no limit)</label><input id="cdQ" type="number" inputmode="numeric" min="0" max="9999" step="1" value="${c.qty||''}">
  <label for="cdH">Most per household (empty = no limit)</label><input id="cdH" type="number" inputmode="numeric" min="0" max="20" step="1" value="${c.perHh||''}">
  <label for="cdM">When it is available</label><select id="cdM"><option value="">Any term</option>${T.map(t=>`<option${c.term===t.name?' selected':''}>${esc(t.name)}</option>`).join('')}</select>
  <label class="row" style="gap:10px;flex-wrap:nowrap;margin-top:12px;min-height:48px"><input type="checkbox" id="cdA" ${c.active!==false?'checked':''} style="width:24px;height:24px"><span>Show to households</span></label>
  ${isNew?`<label class="row" style="gap:10px;flex-wrap:nowrap;min-height:48px"><input type="checkbox" id="cdN" checked style="width:24px;height:24px"><span>Post a notice so households know</span></label>`:''}
  <p id="cdErr" class="ferr" hidden></p><button style="width:100%;margin-top:12px;min-height:56px" onclick="A.secCardSave('${esc(c.id||'')}')">Save</button>`}
function reqsAdmin(){const L=(S.secReqs||[]).filter(r=>r.status==='pending').sort((a,b)=>(a.at||0)-(b.at||0));if(!L.length||S.role!=='admin')return'';
  return`<div class="card"><h2>SEC requests</h2>${L.map(r=>{const why=approveWhy(r,(S.secCards||[]).find(c=>c.id===r.cardId));
    return`<div class="log"><div class="row sp" style="flex-wrap:nowrap;gap:8px"><b>${esc(r.hhId)} \u00b7 ${esc((S.hh[r.hhId]||{}).name||'')}</b><span class="chip pod">${r.cost} SEC</span></div><div>${esc(r.card)}</div><div class="mut">${fmtD(r.date)} \u00b7 ${secAvail(r.hhId)} available${why?'':' \u00b7 can be approved'}</div>${why?`<div class="mut" style="color:var(--bad,#b3261e)">${esc(why)}</div>`:''}
    <div class="row" style="gap:8px;margin-top:8px"><button style="flex:1;min-height:48px" onclick="A.secApprove('${esc(r.id)}')">Approve</button><button class="ghost" style="flex:1;min-height:48px" onclick="A.secDeclineModal('${esc(r.id)}')">Decline</button></div></div>`}).join('')}</div>`}
function declineHtml(r){return`<div class="row sp"><h2 style="margin:0">Decline request</h2><button class="text" onclick="A.close()">Cancel</button></div><p class="mut" style="margin:6px 0 0">${esc(r.hhId)} asked for ${esc(r.card)}.</p>
  <label for="dcN">Reason (the household will see it)</label><input id="dcN" maxlength="150" autocomplete="off" placeholder="e.g. Not available this term">
  <button style="width:100%;margin-top:14px;min-height:56px" onclick="A.secDecline('${esc(r.id)}')">Decline request</button>`}
const secAvailRow=id=>`<p class="mut" style="margin:0 0 8px">Earned ${secEarned(id)} \u00b7 used ${secUsed(id)} \u00b7 <b>${secAvail(id)}</b> available</p>`;
export {cardEditHtml,cardsAdmin,cardsParent,declineHtml,myReqs,reqsAdmin,secAvailRow,secNoteCard};

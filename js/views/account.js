import {S} from "../state.js";
import {esc} from "../util.js";
import {hhName} from "../domain/points.js";
import {ic} from "../ui/icons.js";
/* Parent: "Your household" card (My pod tab). Staff: change requests waiting for a decision. */
function accountCard(){const id=S.profile.householdId,r=S.myChange;
  const body=!r?`<button class="sm ghost" onclick="A.changeHhModal()">${ic('swap',18)} Wrong household? Request a change</button>`
   :r.status==='pending'?`<div class="log"><div><b>Waiting for approval</b></div><div class="mut">Move to ${esc(r.toHh)} · ${esc(hhName(r.toHh))}</div><button class="text" onclick="A.cancelHhChange()">Cancel request</button></div>`
   :`<div class="log"><div><b>Request declined</b></div><div class="mut">You stay in ${esc(id)}. Ask the Farm Liaison if you need help.</div><button class="text" onclick="A.cancelHhChange()">Dismiss</button></div>`;
  return`<div class="card"><h2>Your household</h2><p style="margin:0 0 10px">You are signed in to <b>${esc(hhName(id))}</b> <span class="mut">(${esc(id)})</span>.</p>${body}</div>`}
const pendingChanges=()=>(S.hhChanges||[]).filter(r=>r.status==='pending');
function changeRequestsCard(){const L=pendingChanges();if(!L.length)return'';
  return`<div class="card"><h2>Household change requests</h2>${L.map(r=>`<div class="log"><b>${esc(r.email)}</b><div class="mut">${esc(r.fromHh)} · ${esc(hhName(r.fromHh))} → <b>${esc(r.toHh)} · ${esc(hhName(r.toHh))}</b></div><div class="row" style="margin-top:8px"><button class="sm" onclick="A.hhChangeOk('${r.id}')">Approve</button><button class="sm ghost" onclick="A.hhChangeNo('${r.id}')">Decline</button></div></div>`).join('')}</div>`}
export {accountCard,changeRequestsCard,pendingChanges};

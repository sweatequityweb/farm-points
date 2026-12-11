import {S} from "../state.js";
import {esc} from "../util.js";
import {standing} from "../domain/pace.js";
import {availText,podChip,roleChips,winChip} from "../domain/pods.js";
import {target} from "../domain/points.js";
import {hhSorted} from "../domain/sync.js";
import {scholarName,scholarsOf,searchHh} from "../domain/family.js";
/* The Households list on the admin tab: sort + pod filter (unchanged) + the new search box.
   A row shows the scholar name(s); when the search matched something that is NOT already on the row (a family member, an email, a phone), a small "↳" line says what. */
function hhListHtml(){const {ids,P}=hhSorted(),total=Object.keys(S.hh).length,res=searchHh(ids,S.hq),adm=S.role==='admin';
  const html=res.length?res.map(({id,why})=>{const x=S.hh[id],p=P[id],t=target(x),[st,c]=standing(x,p),sc=scholarsOf(id).map(scholarName).filter(Boolean);
    return `<div class="log" onclick="A.hhProfile('${esc(id)}')" role="button" tabindex="0" onkeydown="if(event.key==='Enter')A.hhProfile('${esc(id)}')" style="cursor:pointer"><div class="row sp"><b>${esc(id)} \u00b7 ${esc(x.name)}</b><span class="chip ${c}">${st}</span></div>${sc.length?`<div class="mut">Scholar${sc.length>1?'s':''}: ${sc.map(esc).join(', ')}</div>`:''}<div class="mut">${esc(x.barangay||'')} \u00b7 ${p}/${t} pts${x.targetType==='adjusted'?' \u00b7 adjusted':''}</div>${why?`<div class="mut" style="color:var(--pri-d)">\u21b3 ${esc(why)}</div>`:''}<div class="row" style="gap:6px;margin:4px 0 2px">${podChip(x.pod)}${winChip(x)}${roleChips(id)}</div><div class="mut" style="margin-bottom:6px">${availText(x.availability)}</div><div class="bar"><i style="width:${Math.min(100,p/t*100)}%"></i></div></div>`}).join('')
   :(total?(S.hq?`<p class="mut">No household matches \u201c${esc(S.hq)}\u201d.</p>`:'<p class="mut">No households match this filter.</p>'):'<p class="mut">No households yet.'+(adm?' Import the Excel file in Settings.':'')+'</p>');
  return{html,n:res.length,total}}
const hhHead=(n,total)=>`Households (${n}${n!==total?' of '+total:''})`;
export {hhHead,hhListHtml};

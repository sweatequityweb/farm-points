import {HDEST,calcStats,cropsCat,hInYear,qtyText} from "../domain/farm.js";
import {hhName} from "../domain/points.js";
import {A,S} from "../state.js";
import {$,esc,fmtD,yLabel} from "../util.js";
import {kpi} from "./years.js";
function farmCard(){const f=S.fstats;if(!f||!f.entries)return'';
  return `<div class="card"><h2>Our farm${f.year?' \u00b7 '+yLabel(f.year):''}</h2><div class="kpi"><div><b>${f.kg}</b>kg harvested</div><div><b>${(f.dest&&f.dest.feeding)||0}</b>kg fed to scholars</div></div>${(f.crops||[]).slice(0,5).map(c=>`<div class="row sp"><span>${esc(c.crop)}</span><span class="mut">${qtyText(c)}</span></div>`).join('')}</div>`}
function farmView(){const st=calcStats(),H=S.harv.filter(hInYear).sort((a,b)=>b.date>a.date?1:b.date<a.date?-1:(b.createdAt||0)-(a.createdAt||0));
  return `<div class="row sp" style="margin-bottom:12px"><h2 style="margin:0">Farm records</h2><span class="row"><button onclick="A.harvestModal()">+ Harvest</button></span></div>
  <div class="card"><div class="kpi"><div><b>${st.kg}</b>kg harvested</div><div><b>${st.dest.feeding||0}</b>kg fed</div><div><b>${st.dest.sold||0}</b>kg sold</div><div><b>${st.entries}</b>harvest entries</div></div>${st.crops.map(c=>`<div class="row sp"><span>${esc(c.crop)}</span><span class="mut">${qtyText(c)}</span></div>`).join('')}</div>
  <div class="card"><h2>Recent harvests</h2>${H.slice(0,30).map(h=>`<div class="log row sp"><div><b>${esc(h.crop)} \u00b7 ${h.qty} ${h.unit==='pcs'?'pcs':h.unit==='bundle'?'bundles':'kg'}</b><div class="mut">${fmtD(h.date)} \u00b7 ${HDEST[h.dest]||''}${h.hhId?' \u00b7 '+esc(hhName(h.hhId)):''}${h.note?' \u00b7 '+esc(h.note):''}</div></div><button class="text" onclick="A.delHarvest('${h.id}')" aria-label="Delete">\u2715</button></div>`).join('')||'<p class="mut">No harvests recorded yet.</p>'}</div>
  `}
export {farmCard,farmView};

import {S} from "../state.js";
import {esc,isStaff} from "../util.js";
import {ic} from "../ui/icons.js";
import {natCmp} from "../domain/pods.js";
import {cropList} from "../domain/farm.js";
import {CLAIM_FILL,DEFAULT_COLOR,SWATCHES,bounds,claimOf,cropEmoji,fmSettings,groups,ink,me,myClaims,ownerLabel,plots,sizeText,status} from "../domain/farmmap.js";
/* FARM MAP: screens. The pop-up panel is built from SECTIONS: add a function to that list (or call registerPlotSection) to show new info about a bed. */
const clamp=(a,v,b)=>Math.max(a,Math.min(b,v));
const ST={free:['Open to claim','approved'],mine:['Yours','warn'],taken:['Claimed','pod'],locked:['Not open for claiming','nopod']};
const stText=p=>{const s=status(p),o=ownerLabel(p);return s==='taken'?'Claimed by '+o:s==='mine'?'Claimed by you':ST[s][0]};
function labelsSvg(p,tc,own){const L=String(p.label||'').slice(0,14),cx=p.x+p.w/2,cy=p.y+p.h/2;if(!L)return'';
  const T=(t,y,fs,wt,rot)=>`<text x="${cx.toFixed(1)}" y="${y.toFixed(1)}" font-size="${fs.toFixed(1)}" font-weight="${wt}" fill="${tc}" text-anchor="middle"${rot?` transform="rotate(-90 ${cx} ${cy})"`:''}>${esc(t)}</text>`;
  if(p.shape!=='circle'&&p.h>p.w*1.4&&L.length>2&&(p.w-8)/(L.length*.62)<9){const fs=clamp(6,Math.min(p.w*.42,(p.h-20)/(L.length*.62)),13);return T(L,cy+fs*.35,fs,700,1)}
  const avail=(p.shape==='circle'?p.w*.7:p.w)-8,fs=clamp(6,Math.min(avail/(L.length*.62),p.h*.3,15),15),lines=[[L,fs,700]],big=p.h>=44&&p.w>=30;
  if(big&&p.crops?.length)lines.push([cropEmoji(p.crops[0])+(p.crops.length>1?'+':''),Math.min(13,p.w*.3),400]);
  const mx=Math.floor(avail/3.6);if(big&&own&&p.w>=34&&p.h>=50)lines.push([own.length>mx?own.slice(0,Math.max(3,mx-1))+'…':own,6.8,500]);
  let y=cy-lines.reduce((s,l)=>s+l[1]*1.3,0)/2;return lines.map(([t,f,w])=>{const top=y;y+=f*1.3;return T(t,top+f,f,w)}).join('')}
function plotSvg(p,mode){const st=status(p),fill=mode==='claims'?CLAIM_FILL[st]:(p.color||DEFAULT_COLOR),tc=ink(fill),own=ownerLabel(p),cx=p.x+p.w/2,cy=p.y+p.h/2,
  sk=st==='mine'?['#f9a825',3,'']:st==='free'?['#2e7d32',1.6,'4 3']:['rgba(0,0,0,.2)',1,''],sa=`fill="${fill}" stroke="${sk[0]}" stroke-width="${sk[1]}"${sk[2]?` stroke-dasharray="${sk[2]}"`:''}`,
  shape=p.shape==='circle'?`<circle class="shp" cx="${cx}" cy="${cy}" r="${p.w/2}" ${sa}/>`:`<rect class="shp" x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="${p.rx||6}" ${sa}/>`,
  bx=p.shape==='circle'?cx+p.w*.33:p.x+p.w-6.5,by=p.shape==='circle'?cy-p.w*.33:p.y+6.5,
  badge=own&&p.w>=26?`<circle cx="${bx}" cy="${by}" r="5.5" fill="${st==='mine'?'#f9a825':'#1565c0'}"/><text x="${bx}" y="${by+2.4}" font-size="6.5" font-weight="700" fill="#fff" text-anchor="middle">${esc(own.charAt(0).toUpperCase())}</text>`:'';
  return`<g class="pl" tabindex="0" role="button" aria-label="${esc(p.label+', '+stText(p))}" onclick="A.plotOpen('${p.id}')" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();A.plotOpen('${p.id}')}"><title>${esc(p.label+' · '+stText(p))}</title><rect x="${p.x-4}" y="${p.y-4}" width="${p.w+8}" height="${p.h+8}" fill="transparent"/>${shape}${labelsSvg(p,tc,own)}${badge}</g>`}
function mapHtml(){const P=plots(),b=bounds(P),mode=S.fmMode||'map',z=S.fmZ||((window.innerWidth||800)<600?2:1);
  return`<div class="fmwrap"><svg class="fmap" viewBox="${b.x} ${b.y} ${b.w} ${b.h}" style="width:${z*100}%" role="group" aria-label="Farm map">${P.map(p=>plotSvg(p,mode)).join('')}</svg></div>
  <div class="legend">${mode==='claims'?Object.entries({free:'Open to claim',mine:'Yours',taken:'Claimed by someone',locked:'Not open'}).map(([k,l])=>`<span><i style="background:${CLAIM_FILL[k]}"></i>${l}</span>`).join(''):`<span><i style="background:#fff;border:1.6px dashed #2e7d32"></i>Open to claim</span><span><i style="background:#fff;border:3px solid #f9a825"></i>Yours</span><span><i style="background:#1565c0;border-radius:50%"></i>Claimed (initial)</span>`}</div><p class="mut" style="margin:8px 0 0;font-size:13px">Swipe the map to move around. Use + and − to zoom. Tap any bed for details.</p>`}
const rowHtml=p=>{const s=status(p),fill=p.color||DEFAULT_COLOR,cr=(p.crops||[]).slice(0,3).map(cropEmoji).join('');
  return`<button class="mrow plrow" onclick="A.plotOpen('${p.id}')"><span class="mi" style="background:${fill}">${ic('eco',22)}</span><span class="mt"><b>${esc(p.label)} ${cr}</b><small>${esc(stText(p))}</small></span>${ic('chev',22)}</button>`};
function listHtml(){const P=plots(),G=groups();return Object.keys(G).map(g=>{const L=P.filter(p=>p.g===g).sort((a,b)=>natCmp(a.label,b.label));return L.length?`<div class="card mlist"><h2>${esc(G[g])}</h2>${L.map(rowHtml).join('')}</div>`:''}).join('')}
const seg=(items,cur,fn)=>`<div class="seg2" role="group">${items.map(([k,l])=>`<button class="${cur===k?'on':''}" aria-pressed="${cur===k}" onclick="${fn}('${k}')">${l}</button>`).join('')}</div>`;
function settingsCard(){const s=fmSettings(),G=groups(),P=plots().filter(p=>p.g!=='F'),open=P.filter(p=>p.claimable).length,cl=Object.keys(S.claims||{}).length;
  return`<div class="card"><h2>Map settings</h2><p class="mut" style="margin:0 0 10px">${open} of ${P.length} beds are open for claiming · ${cl} claimed. Tap any bed on the map to edit it.</p>
  <div class="row" style="gap:8px"><button class="sm" onclick="A.fmBulk(true)">Open all beds</button><button class="sm ghost" onclick="A.fmBulk(false)">Close all beds</button></div>
  <label class="row" style="color:var(--txt);font-size:15px;flex-wrap:nowrap;margin-top:14px"><input id="fmShow" type="checkbox" ${s.showNames?'checked':''} style="width:24px;min-height:24px;flex:none"> Show household names on claimed beds</label>
  <label for="fmMax">Most beds one household can claim</label><input id="fmMax" type="number" min="1" max="30" inputmode="numeric" value="${s.maxClaims}">
  <label for="fmScale">Real size: how many meters wide is a small bed? (optional)</label><input id="fmScale" type="number" min="0" step="0.1" inputmode="decimal" placeholder="e.g. 1.2" value="${s.scale?(s.scale*40).toFixed(2):''}">
  <label>Block names</label><div class="grid2">${Object.entries(G).map(([k,v])=>`<input data-g="${k}" maxlength="24" value="${esc(v)}" aria-label="Name for ${k}">`).join('')}</div>
  <div style="margin-top:14px"><button onclick="A.fmSave()">Save settings</button></div></div>`}
function farmMapPage(){const view=S.fmView||'map',mode=S.fmMode||'map',staff=isStaff(),mine=myClaims(),mx=fmSettings().maxClaims,open=plots().filter(p=>status(p)==='free').length;
  const you=staff?'':`<div class="card"><h2>${mine.length?'Your beds':'Claim the beds you made'}</h2>${mine.length?`<div class="cchips">${mine.map(id=>`<button class="cchip" onclick="A.plotOpen('${id}')">${esc((plots().find(p=>p.id===id)||{}).label||id)}</button>`).join('')}</div>`:''}<p class="mut" style="margin:${mine.length?8:0}px 0 0">${open?`${open} bed${open===1?' is':'s are'} open to claim. Tap a bed with a dashed outline.`:'No beds are open for claiming yet.'} You can claim up to ${mx}.</p></div>`;
  return`${you}<div class="card"><div class="row sp" style="gap:8px">${seg([['map','Map'],['list','List']],view,'A.fmView')}${view==='map'?`<div class="row" style="gap:6px;flex-wrap:nowrap"><button class="sm ghost zbtn" aria-label="Zoom out" onclick="A.fmZoom(-1)">−</button><button class="sm ghost zbtn" aria-label="Zoom in" onclick="A.fmZoom(1)">+</button></div>`:''}</div>
  ${view==='map'?`<div style="margin:10px 0">${seg([['map','Colors'],['claims','Claims']],mode,'A.fmMode')}</div>${mapHtml()}`:''}</div>${view==='list'?listHtml():''}${staff?settingsCard():''}`}
/* Slim card for the member Home screen. Hidden until there is something to claim or you own a bed. */
function fmHomeCard(){const mine=myClaims(),open=plots().filter(p=>status(p)==='free').length;if(!mine.length&&!open)return'';
  return`<div class="card mlist"><button class="mrow" onclick="S_.ptab='menu';S_.menuPage='map';A.r()"><span class="mi" style="background:#e8f5e9">${ic('map',24)}</span><span class="mt"><b>Farm map</b><small>${mine.length?'Your beds: '+esc(mine.join(', ')):open+' bed'+(open===1?'':'s')+' open to claim'}</small></span>${ic('chev',22)}</button></div>`}
/* ---- pop-up panel ---- */
const row=(k,v)=>v?`<dt>${k}</dt><dd>${v}</dd>`:'';
const SECTIONS=[
 (p)=>{const s=status(p),c=claimOf(p.id);return row('Status',`<span class="chip ${ST[s][1]}">${ST[s][0]}</span>`)+(c?row('Claimed by',esc(ownerLabel(p))+(c.at?' · '+new Date(c.at).toLocaleDateString('en-PH',{month:'short',day:'numeric',year:'numeric'}):'')):'')},
 (p)=>row('Block',esc(groups()[p.g]||p.g))+row('Size',esc(sizeText(p))),
 (p)=>row('Planted',(p.crops||[]).length?`<span class="cchips">${p.crops.map(c=>`<span class="cchip">${cropEmoji(c)} ${esc(c)}</span>`).join('')}</span>`:'<span class="mut">Nothing recorded yet</span>'),
 (p)=>row('Notes',p.notes?esc(p.notes).replace(/\n/g,'<br>'):'')
];
const registerPlotSection=fn=>{SECTIONS.push(fn)};
function adminEditor(p){const own=claimOf(p.id)?.hhId||'',cl=cropList(),extra=(p.crops||[]).filter(c=>!cl.includes(c)).join(', ');
  return`<div class="card" style="box-shadow:none;border:1px solid var(--line);margin:14px 0 0"><h2 style="margin:0 0 6px">Edit this bed</h2>
  <label for="pcLabel">Label shown on the map</label><input id="pcLabel" maxlength="14" value="${esc(p.label)}">
  <label for="pcBlock">Block</label><select id="pcBlock">${Object.entries(groups()).map(([k,v])=>`<option value="${k}"${p.g===k?' selected':''}>${esc(v)}</option>`).join('')}</select>
  <label class="row" style="color:var(--txt);font-size:15px;flex-wrap:nowrap;margin-top:12px"><input id="pcClaim" type="checkbox" ${p.claimable?'checked':''} style="width:24px;min-height:24px;flex:none"> Members can claim this bed</label>
  <label>Color</label><div class="swatches">${SWATCHES.map(c=>`<button type="button" class="swt${(p.color||DEFAULT_COLOR).toLowerCase()===c?' on':''}" style="background:${c}" aria-label="Color ${c}" onclick="A.plotColor('${c}')"></button>`).join('')}<input id="pcCol" class="pcol" type="color" value="${p.color||DEFAULT_COLOR}" aria-label="Pick any color"></div>
  <label>What is planted here</label><div class="cchips" id="pcCrops">${cl.map(c=>`<label class="cchip"><input type="checkbox" value="${esc(c)}"${(p.crops||[]).includes(c)?' checked':''}> ${cropEmoji(c)} ${esc(c)}</label>`).join('')}</div>
  <input id="pcExtra" placeholder="Other plants, separated by commas" value="${esc(extra)}" style="margin-top:8px">
  <label for="pcNotes">Notes</label><textarea id="pcNotes" rows="3" maxlength="300" placeholder="Anything members should know">${esc(p.notes||'')}</textarea>
  <label for="pcOwn">Claimed by</label><select id="pcOwn"><option value="">Nobody</option>${Object.entries(S.hh).sort((a,b)=>natCmp(a[0],b[0])).map(([id,h])=>`<option value="${id}"${own===id?' selected':''}>${esc(id)} · ${esc(h.name||'')}</option>`).join('')}</select>
  <div class="row" style="gap:8px;margin-top:14px"><button style="flex:1" onclick="A.plotSave('${p.id}')">Save</button><button class="ghost" onclick="A.plotReset('${p.id}')">Reset bed</button></div></div>`}
function plotPanelHtml(id){const p=plots().find(x=>x.id===id);if(!p)return'<p>This bed is not on the map.</p>';const s=status(p),staff=isStaff(),mx=fmSettings().maxClaims;
  const act=staff?'':s==='free'?(myClaims().length>=mx?`<p class="mut">You already have ${mx} bed${mx===1?'':'s'}. Release one to claim another.</p>`:`<button style="width:100%;margin-top:6px" onclick="A.plotClaim('${p.id}')">I made this bed. Claim it</button>`):s==='mine'?`<button class="ghost" style="width:100%;margin-top:6px" onclick="A.plotRelease('${p.id}')">Release this bed</button>`:'';
  return`<div class="row sp"><h2 style="margin:0">${esc(p.label)}</h2><button class="text" onclick="A.close()">Close</button></div><dl class="pinfo">${SECTIONS.map(f=>f(p)).join('')}</dl>${act}${staff?adminEditor(p):''}`}
export {farmMapPage,fmHomeCard,plotPanelHtml,registerPlotSection};

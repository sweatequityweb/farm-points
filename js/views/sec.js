import {S} from "../state.js";
import {esc,fmtD,ymd} from "../util.js";
import {ACTS,PROFILES,actName,entriesOf,secCap,secEarned,secOn,secParts,secProf,secTerms,secUsed,secReqsOf,secAvail,secClosed,secPaused,secYearRows,secSurplus,compAOf,bridgeRows} from "../domain/sec.js";
import {scholarName,scholarsOf} from "../domain/family.js";
import {cardsAdmin,cardsParent,myReqs,reqsAdmin,secAvailRow} from "./seccards.js";
/* SEC screens.
   Households: secLine (one quiet line on Home) and secPage (Menu -> My SEC credits).
   Staff: secAdminPage (Menu -> SEC), poolCard (SEC for each term), secHhHtml (one household's SEC sheet), secAddHtml (record a scholar credit).
   Words only. No pesos anywhere. */
const bar=(n,t)=>`<div class="bar" style="margin:6px 0 10px" role="img" aria-label="${n} of ${t}"><i style="width:${t?Math.min(100,n/t*100):0}%"></i></div>`;
const yearEnd=()=>{const e=S.cfg.yearEnd;if(!e)return'April 30';return new Date(e+'T00:00').toLocaleDateString('en-PH',{month:'long',day:'numeric'})};
const dShort=d=>d?new Date(d+'T00:00').toLocaleDateString('en-PH',{month:'short',day:'numeric'}):'';
const row=(l,n,t,sub)=>`<div><div class="row sp"><b>${l}</b><span><b>${n}</b> <span class="mut">of ${t}</span></span></div>${sub?`<div class="mut" style="margin-top:-2px">${sub}</div>`:''}${bar(n,t)}</div>`;
function secLine(id){if(!secOn())return'';
  return`<p class="mut" style="margin:0 0 8px"><button class="text" style="min-height:44px;padding:0 4px" onclick="S_.ptab='menu';S_.menuPage='sec';A.r()">SEC credits: <b>${secEarned(id)}</b> of ${secCap(id)} ›</button></p>`}
const credit=e=>`<div class="log"><div class="row sp" style="flex-wrap:nowrap;gap:8px"><b>${esc(actName(e.type))}</b><span class="chip pod">+${e.blocks}</span></div><div class="mut">${esc(e.scholar||'')}${e.scholar?' · ':''}${fmtD(e.date)}</div></div>`;
/* Admin: is the scholar site connected, and how fresh are its numbers? */
function bridgeCard(adm){const st=(S.bridge||{}).state,rows=Object.values(S.secBridge||{}),at=rows.reduce((q,r)=>Math.max(q,r.syncedAt||0),0),when=at?new Date(at).toLocaleString('en-PH',{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'}):'';let line,btn='';
  if(!adm)line=at?`Scholar site numbers as of ${when}. They update whenever the admin opens this site.`:'No scholar site numbers yet.';
  else if(st==='on')line=`Connected to the scholar site.${at?' Numbers as of '+when+'.':' Waiting for the first numbers.'}`;
  else if(st==='connecting')line='Connecting to the scholar site\u2026';
  else if(st==='needpw'){line=(S.bridge.msg||'Not connected yet.')+' Enter the staff password once.';btn=`<button style="width:100%;margin-top:10px;min-height:52px" onclick="A.bridgeModal()">Connect</button>`}
  else if(st==='error'){line=S.bridge.msg||'Could not connect.';btn=`<button class="ghost" style="width:100%;margin-top:10px;min-height:52px" onclick="A.bridgeAuto()">Try again</button>`}
  else{line='Not connected.';btn=`<button style="width:100%;margin-top:10px;min-height:52px" onclick="A.bridgeAuto()">Connect</button>`}
  return`<div class="card"><h2>Scholar site</h2><p class="mut" style="margin:0">${esc(line)}</p>${btn}<p class="mut" style="margin:8px 0 0">Brings in each scholar's Point System total, Activity Credits and whether redemptions are paused. Never names or grades.</p></div>`}
/* Households: shown only when they have surplus farm points. */
function surplusCard(id){const u=secSurplus(id);if(!u.surplus)return'';
  return`<div class="card"><h2>Extra farm work</h2><p style="margin:0 0 6px"><b>${u.surplus}</b> point${u.surplus===1?'':'s'} above your yearly goal.</p><p class="mut" style="margin:0">Extra points are set aside as a family top-up for college. The farm team confirms it at the end of the year.</p></div>`}
function secPage(){const id=S.profile.householdId,P=secParts(id),E=entriesOf(id),extra=Math.max(0,P.farmDays-P.farmCap);
  return`${secClosed()?`<div class="card famnag" role="status"><p style="margin:0"><b>The program year has ended.</b> Unused credits have expired. Credits start again when the new year begins.</p></div>`:''}${secPaused(id)?`<div class="card famnag" role="status"><p style="margin:0"><b>Redemptions are paused for now.</b> Your credits keep adding up. Please talk to the Farm Liaison.</p></div>`:''}<div class="card"><h2>Your SEC credits</h2><div style="font-size:2.2em;font-weight:700;color:var(--pri-d)">${P.total} <span class="mut" style="font-size:.45em;font-weight:400">of ${P.cap} this year</span></div>${bar(P.total,P.cap)}
  ${P.farmCap?row('Farm work',P.farm,P.farmCap,'Each work day of at least 2 hours earns 1 credit.'+(extra&&P.farmCap?` You have ${extra} extra work day${extra>1?'s':''}. They still earn points.`:'')):`<p class="mut" style="margin:0 0 8px">Farm work is not required for your household. Work days still earn points.</p>`}
  ${row('Scholar activities',P.sch,P.schCap,'The farm team records these after they check the proof.')}${secUsed(id)?secAvailRow(id):''}</div>
  <div class="card"><h2>Credits from scholar activities</h2>${E.length?E.map(credit).join(''):'<p class="mut" style="margin:0">None yet. When a scholar finishes an activity that earns credits, bring the signed proof to the Farm Liaison.</p>'}</div>
  ${surplusCard(id)}${cardsParent(id)}${myReqs(id)}
  <div class="card"><h2>Good to know</h2><p class="mut" style="margin:0">Credits are not cash. Credits you do not use expire on ${esc(yearEnd())}, when the program year ends.</p></div>`}
/* ---- staff ---- */
function poolCard(adm){const T=secTerms();
  if(!T.length)return`<div class="card"><h2>SEC for each term</h2><p class="mut" style="margin:0">Add the program terms in Settings first.</p></div>`;
  return`<div class="card"><h2>SEC for each term</h2><p class="mut" style="margin:0 0 10px">Set how many SEC households can redeem in each term, based on the funds you have approved. Leave it empty until you decide.</p>
  ${T.map((t,i)=>`<div class="log"><div class="row sp"><b>${esc(t.name)}</b><span class="mut">${dShort(t.start)} \u2013 ${dShort(t.end)}${t.closed?' \u00b7 ended':''}</span></div>
  <div class="mut">${t.earned} earned \u00b7 about ${t.expected} expected${t.pool!==null?` \u00b7 ${t.used} used, ${t.pool-t.used} left`:''}</div>
  <label for="sp${i}" style="margin-top:6px">SEC available to redeem</label><input id="sp${i}" type="number" inputmode="numeric" min="0" max="9999" step="1" ${adm?'':'disabled'} value="${t.pool===null?'':t.pool}" placeholder="Not set"></div>`).join('')}
  ${adm?`<button style="width:100%;margin-top:10px" onclick="A.secSavePool()">Save</button>`:''}</div>`}
/* Year end: what will expire, and the download to keep before ending the year. */
function yearEndCard(adm){const R=secYearRows().hh,sum=k=>R.reduce((q,r)=>q+r[k],0);
  return`<div class="card"><h2>Year end</h2><p class="mut" style="margin:0 0 10px">Unused credits expire when the program year ends and do not carry over. Download this summary before you end the year.${secClosed()?' The year has ended.':''}</p><div class="stats"><div><b>${sum('Total earned')}</b><span>earned</span></div><div><b>${sum('Used')}</b><span>used</span></div><div><b>${sum('Unused (expire at year end)')}</b><span>will expire</span></div></div>${adm?`<button class="ghost" style="width:100%;margin-top:10px" onclick="A.secExport()">Download SEC summary</button>`:''}</div>`}
function secAdminPage(){const adm=S.role==='admin',ids=Object.keys(S.hh).sort(),R=ids.map(id=>({id,n:secEarned(id),t:secCap(id),p:secProf(id),z:secPaused(id)})),tot=R.reduce((q,r)=>q+r.n,0),full=R.filter(r=>r.t&&r.n>=r.t).length;
  return`<div class="card"><h2>SEC credits</h2><p class="mut" style="margin:0 0 10px">Farm credits are counted from approved work days (1 per day of at least 2 hours). Scholar credits are recorded by staff after checking the proof. Each household has a yearly count for each.</p>
  <label class="row" style="gap:10px;flex-wrap:nowrap;min-height:48px"><input type="checkbox" id="secOn" ${secOn()?'checked':''} ${adm?'':'disabled'} style="width:24px;height:24px" onchange="A.secToggle(this.checked)"><span><b>Show SEC to households</b><br><small class="mut">${secOn()?'On: each household sees its credits on Home and in Menu → My SEC.':'Off: households do not see SEC yet.'}</small></span></label></div>
  ${reqsAdmin()}${bridgeCard(adm)}${cardsAdmin()}${poolCard(adm)}<div class="card"><h2>This year</h2><div class="stats"><div><b>${tot}</b><span>credits earned</span></div><div><b>${full}</b><span>at their yearly count</span></div><div><b>${R.filter(r=>r.n>0).length}</b><span>households with credits</span></div></div></div>
  ${yearEndCard(adm)}<div class="card"><h2>By household</h2><p class="mut" style="margin:0 0 6px">Tap a household to record a scholar credit${adm?' or change its profile':''}.</p>${R.map(r=>`<div class="log" role="button" tabindex="0" style="cursor:pointer" onclick="A.secHhModal('${esc(r.id)}')" onkeydown="if(event.key==='Enter')A.secHhModal('${esc(r.id)}')"><div class="row sp"><b>${esc(r.id)} \u00b7 ${esc(S.hh[r.id].name||'')}${r.p!=='local'?` <span class="chip pod">${r.p==='ofw'?'OFW':'Away'}</span>`:''}${r.z?' <span class="chip bad">Paused</span>':''}</b><span>${r.n} / ${r.t}</span></div>${bar(r.n,r.t)}</div>`).join('')||'<p class="mut">No households yet.</p>'}</div>`}
/* One household's SEC sheet (staff). The profile is the admin's call; both staff can add credits; only the admin can void one. */
function secHhHtml(id){const adm=S.role==='admin',h=S.hh[id]||{},P=secParts(id),pr=secProf(id),E=entriesOf(id);
  return`<div class="row sp"><h2 style="margin:0">SEC \u00b7 ${esc(id)} ${esc(h.name||'')}</h2><button class="text" onclick="A.close()">Close</button></div>
  <div class="card" style="box-shadow:none;padding:0;margin:10px 0">${P.farmCap?row('Farm work',P.farm,P.farmCap,P.farmDays>P.farmCap?(P.farmDays-P.farmCap)+' extra day(s) earn points only':''):`<p class="mut" style="margin:0 0 6px">Farm work: not required for this profile.</p>`}${row('Scholar activities',P.sch,P.schCap,'')}</div>
  <label for="spf">Profile</label>${adm?`<select id="spf" onchange="A.secProfileSet('${esc(id)}',this.value)">${Object.entries(PROFILES).map(([k,v])=>`<option value="${k}"${pr===k?' selected':''}>${v}</option>`).join('')}</select>`:`<div>${PROFILES[pr]}</div>`}
  <label class="row" style="gap:10px;flex-wrap:nowrap;min-height:48px"><input type="checkbox" id="spz" ${secPaused(id)?'checked':''} ${adm?'':'disabled'} style="width:24px;height:24px" onchange="A.secPauseSet('${esc(id)}',this.checked)"><span>Pause redemptions<br><small class="mut">For academic probation. Credits keep adding up.</small></span></label>
  <p class="mut" style="margin:4px 0 10px">${secUsed(id)?`Used ${secUsed(id)} \u00b7 ${secAvail(id)} available. `:''}${h.targetType==='adjusted'?'Adjusted':'Standard'} household: ${P.farmCap} farm + ${P.schCap} scholar = ${P.cap} a year.</p>
  <h3 style="margin:12px 0 4px">Scholar credits</h3>${E.length?E.map(e=>`<div class="log"><div class="row sp" style="flex-wrap:nowrap;gap:8px"><b>${esc(actName(e.type))}</b><span><span class="chip pod">+${e.blocks}</span>${adm?` <button class="text" style="min-height:40px" onclick="A.secVoid('${esc(e.id)}')">Void</button>`:''}</span></div><div class="mut">${esc(e.scholar||'')}${e.scholar?' \u00b7 ':''}${fmtD(e.date)} \u00b7 ${e.hours} h</div><div class="mut" style="overflow-wrap:anywhere">${esc(e.note||'')}</div></div>`).join(''):'<p class="mut">None yet this year.</p>'}
  ${secSchoolHtml(id)}${secTopHtml(id,adm)}
  ${secReqsOf(id).filter(r=>r.status==='approved').length?`<h3 style="margin:12px 0 4px">Used</h3>${secReqsOf(id).filter(r=>r.status==='approved').map(r=>`<div class="log"><div class="row sp" style="flex-wrap:nowrap;gap:8px"><b>${esc(r.card)}</b><span class="chip pod">-${r.cost}</span></div><div class="mut">${fmtD(r.date)}${r.term?' \u00b7 '+esc(r.term):''}</div></div>`).join('')}`:''}
  <button style="width:100%;margin-top:12px;min-height:56px" onclick="A.secAddModal('${esc(id)}')">+ Add scholar credit</button>
  <div style="text-align:center"><button class="text" style="min-height:44px" onclick="A.close();A.hhProfile('${esc(id)}')">Open household profile</button></div>`}
/* Staff: the scholar site's numbers for this household. Wallets stay separate: pay each expense from one wallet only. */
function secSchoolHtml(id){const R=bridgeRows(id),sc=scholarsOf(id);if(!R.length)return'';
  return`<h3 style="margin:12px 0 4px">Scholar site</h3>${R.map(r=>{const s=sc.find(x=>x.id===r.sid);return`<div class="log"><div class="row sp" style="flex-wrap:nowrap;gap:8px"><b>${esc(s?scholarName(s):r.sid)}</b>${r.paused?'<span class="chip bad">Academic Support</span>':''}</div><div class="mut">Activity Credits: <b>${r.wLeft}</b> left (${r.wEarned} earned, ${r.wUsed} used)</div><div class="mut">Point System total: ${r.compA}</div></div>`}).join('')}<p class="mut" style="margin:6px 0 0">Activity Credits are the scholar's own wallet, separate from SEC. Pay each expense from one wallet only.</p>`}
/* Staff: surplus farm points + each scholar's Point System total (the admin types these in; they come from the scholar site). */
function secTopHtml(id,adm){const u=secSurplus(id),sc=scholarsOf(id),c=compAOf(id);
  return`<h3 style="margin:12px 0 4px">Extra farm work</h3><p class="mut" style="margin:0 0 6px">${u.pts} points of ${u.target} goal${u.pts>u.ceil?` (counted up to ${u.ceil})`:''}: <b>${u.surplus}</b> extra. ${u.surplus?(u.unlocked?'Top-up unlocked.':'Locked until a scholar reaches '+u.min+'.'):''}</p>
  ${sc.length?`${sc.map((s,i)=>bridgeRows(id).some(r=>r.sid===s.id)?'':`<label for="ca${i}">${esc(scholarName(s))}: Point System total</label><input id="ca${i}" data-s="${esc(s.id||'')}" type="number" inputmode="decimal" min="0" max="3000" step="0.25" ${adm?'':'disabled'} value="${c[s.id]===undefined?'':c[s.id]}" placeholder="Not entered">`).join('')}${adm&&sc.some(s=>!bridgeRows(id).some(r=>r.sid===s.id))?`<button class="ghost" style="width:100%;margin-top:8px" onclick="A.secCompASave('${esc(id)}')">Save totals</button>`:''}`:'<p class="mut" style="margin:0">No scholar on record.</p>'}`}
function secAddHtml(id,sel){const sc=scholarsOf(id),a=ACTS[0];
  return`<div class="row sp"><h2 style="margin:0">Add scholar credit</h2><button class="text" onclick="A.secHhModal('${esc(id)}')">Cancel</button></div>
  <p class="mut" style="margin:6px 0 0">${esc(id)} ${esc((S.hh[id]||{}).name||'')}. Only record an activity once you have seen the signed proof.</p>
  ${sc.length?`<label for="seS">Scholar</label><select id="seS">${sc.map(s=>`<option value="${esc(s.id||'')}"${sel===s.id?' selected':''}>${esc(scholarName(s))}</option>`).join('')}</select>`:''}
  <label for="seT">Activity</label><select id="seT" onchange="A.secActHint(this.value)">${ACTS.map(x=>`<option value="${x[0]}">${esc(x[1])}</option>`).join('')}</select><p id="seH" class="mut" style="margin:4px 0 0">${esc(a[2])}</p>
  <label for="seD">Date</label><input id="seD" type="date" value="${ymd(new Date())}" max="${ymd(new Date())}">
  <label for="seN">Hours</label><input id="seN" type="number" inputmode="decimal" min="2" max="100" step="0.5" placeholder="At least 2"><p class="mut" style="margin:4px 0 0">Every full 2 hours is 1 credit. Less than 2 hours earns none.</p>
  <label for="seE">Who checked it, and what was done</label><input id="seE" maxlength="200" autocomplete="off" placeholder="e.g. Ms. Reyes signed, tutored Grade 7 math">
  <p id="seErr" class="ferr" hidden></p><button style="width:100%;margin-top:14px;min-height:56px" onclick="A.secAddSave('${esc(id)}')">Save credit</button>
  <p class="mut" style="margin:10px 0 0;text-align:center">Report card points, talent bonus, parental and retro points never earn SEC.</p>`}
export {secAddHtml,secAdminPage,secHhHtml,secLine,secPage};

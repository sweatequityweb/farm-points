import {S} from "../state.js";
import {esc} from "../util.js";
import {ic} from "../ui/icons.js";
import {sceneOn} from "../ui/scene.js";
import {SIZES,textSize} from "../domain/prefs.js";
import {KEYS,effVis} from "../domain/privacy.js";
import {famNeeds,hhEmails,joinEmails} from "../domain/family.js";
import {famPage} from "./family.js";
import {secPage} from "./sec.js";
import {secOn} from "../domain/sec.js";
import {hhName,pts} from "../domain/points.js";
import {podLabel} from "../domain/pods.js";
import {accountCard} from "./account.js";
import {farmMapPage} from "./farmmap.js";
import {programHtml} from "./program.js";
/* MENU (members) and MORE (staff): one tidy place for settings, privacy, help and sign-out, instead of a tab for each. */
const back=(label,act)=>`<button class="backbar" onclick="${act}">${ic('back',22)} ${label}</button>`;
const mrow=(i,bg,t,s,act)=>`<button class="mrow" onclick="${act}"><span class="mi" style="background:${bg}">${ic(i,24)}</span><span class="mt"><b>${t}</b>${s?`<small>${s}</small>`:''}</span>${ic('chev',22)}</button>`;
const tile=(i,bg,t,s,act)=>`<button class="tile" onclick="${act}"><span class="mi" style="background:${bg}">${ic(i,28)}</span><b>${t}</b><small>${s}</small></button>`;
const signout=()=>`<button class="signout" onclick="A.signOutAsk()">${ic('logout',20)} Sign out</button>`;
function appearanceHtml(){const cur=textSize();
  return`<div class="card"><h2>Text size</h2><div class="seg3" role="group" aria-label="Text size">${Object.entries(SIZES).map(([k,[l]])=>`<button class="${cur===k?'on':''}" aria-pressed="${cur===k}" onclick="A.setTextSize('${k}')"><span style="font-size:${k==='m'?18:k==='l'?22:27}px;font-weight:700">Aa</span><small>${l}</small></button>`).join('')}</div><p class="mut" style="margin:10px 0 0">Makes everything on the screen bigger or smaller. Saved on this phone.</p></div>
  <div class="card"><div class="row sp" style="flex-wrap:nowrap;gap:12px"><div><b>Animated background</b><div class="mut">The moving farm scenery behind the app.</div></div><button type="button" class="sw${sceneOn()?' on':''}" role="switch" aria-checked="${sceneOn()}" aria-label="Animated background" onclick="A.sceneToggle()"><i></i></button></div></div>`}
function privacyHtml(){const id=S.profile.householdId,h=S.hh[id]||{},c=S.myContact||{},ph=c.contactNumber||h.contactNumber||'',em=joinEmails(hhEmails(id)),
  mval={num:ph,email:em,msg:c.messenger?String(c.messenger).replace(/^https:\/\//,''):'',pts:pts(id)+' points'};
  return`<div class="card"><h2>What your pod can see</h2><p class="mut" style="margin:0 0 6px">Switch each one on or off. Podmates see only what is on.</p>${KEYS.map(([k,l])=>{const on=effVis(k),v=mval[k];return`<div class="log"><div class="row sp" style="flex-wrap:nowrap;gap:10px"><div style="min-width:0"><b>${l}</b><div class="mut" style="overflow-wrap:anywhere">${v?esc(v):'Not added yet'}</div></div><button type="button" class="sw${on?' on':''}" role="switch" aria-checked="${on}" aria-label="${l}: visible to my pod" onclick="A.setVis('${k}',${!on})"><i></i></button></div><div class="mut" style="font-size:12px">${on?'Visible to your pod':'Hidden from your pod'}</div></div>`}).join('')}<div class="row" style="margin-top:10px;gap:8px"><button class="sm ghost" onclick="A.contactModal()">Edit my details</button><button class="sm ghost" onclick="A.msgHow(1)">How to add Messenger</button></div></div>`}
const learnHtml=()=>programHtml(S.cfg.programBlocks??(S.cfg.slidesUrl?[{type:'slides',title:'About the program',url:S.cfg.slidesUrl,md:''}]:[]));
const PAGES={map:['Farm map',farmMapPage],family:['My family',famPage],sec:['My SEC credits',secPage],privacy:['My contact & privacy',privacyHtml],appearance:['Appearance',appearanceHtml],learn:['Learn about the program',learnHtml],household:['Change household',()=>accountCard()]};
/* Member menu */
function menuHtml(){const id=S.profile.householdId,h=S.hh[id]||{},pg=PAGES[S.menuPage];
  if(pg)return back('Menu',"A.menuGo('')")+`<h2 style="margin:6px 4px 10px">${pg[0]}</h2>`+pg[1]();
  return`<div class="card mprof"><div class="av" aria-hidden="true">${esc(String(h.name||id).charAt(0).toUpperCase())}</div><div style="min-width:0"><div class="hn">${esc(h.name||id)} household</div><div class="mut" style="overflow-wrap:anywhere">${esc(id)}${h.pod?' · '+esc(podLabel(h.pod)):''}</div><div class="mut" style="overflow-wrap:anywhere">${esc(S.user.email)}</div></div></div>
  <div class="card mlist">${mrow('map','#e8f5e9','Farm map','See beds and add the work you did',"A.menuGo('map')")}${mrow('person','#fff3e0','My family',famNeeds()?'Please fill this in':'Scholars and people in your household',"A.menuGo('family')")}${secOn()?mrow('star','#fffde7','My SEC credits','Credits from your farm work',"A.menuGo('sec')"):''}${mrow('lock','#e8f5e9','My contact & privacy','Choose what your pod can see',"A.menuGo('privacy')")}${mrow('textf','#e3f2fd','Appearance','Text size and background',"A.menuGo('appearance')")}${mrow('info','#fff3e0','Learn about the program','How points and work days work',"A.menuGo('learn')")}${mrow('swap','#f3e5f5','Change household','Joined the wrong one?',"A.menuGo('household')")}</div>${signout()}`}
/* Staff "More" hub (tiles, like a super-app home) and account page */
function moreHtml(){const adm=S.role==='admin';
  return`<div class="card mprof"><div class="av" aria-hidden="true">${adm?'A':'F'}</div><div style="min-width:0"><div class="hn">${adm?'Admin':'Farm Liaison'}</div><div class="mut" style="overflow-wrap:anywhere">${esc(S.user.email)}</div></div></div>
  <div class="tiles">${tile('history','#e3f2fd','History','Logs and calendar',"S_.tab='history';A.r()")}${tile('eco','#e8f5e9','Farm','Harvests and totals',"S_.tab='farm';A.r()")}${tile('map','#f1f8e9','Farm map','Beds and who worked on them',"S_.tab='map';A.r()")}${tile('star','#fffde7','SEC','Credits from farm work',"S_.tab='sec';A.r()")}${adm?tile('person','#fff3e0','Users','Household accounts',"S_.tab='users';A.r()")+tile('tune','#f3e5f5','Settings','Rules and options',"S_.tab='settings';A.r()"):''}${tile('eye','#fce4ec','View as member','See what members see',"A.previewPick()")}${tile('textf','#e0f2f1','My account','Text size, sign out',"S_.tab='account';A.r()")}</div>${signout()}`}
const accountHtml=()=>`<h2 style="margin:6px 4px 10px">My account</h2><div class="card"><b>${esc(S.user.email)}</b><div class="mut">${S.role==='admin'?'Admin':'Farm Liaison'}</div></div>${appearanceHtml()}${signout()}`;
const backToMore=()=>back('Menu',"S_.tab='more';A.r()");
export {accountHtml,backToMore,menuHtml,moreHtml};

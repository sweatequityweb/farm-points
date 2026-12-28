import {accountHtml,backToMore,moreHtml} from "./menu.js";
import {changeRequestsCard} from "./account.js";
import {annTab} from "./announce.js";
import {farmMapPage} from "./farmmap.js";
import {annUnread} from "../domain/announce.js";
import {standing} from "../domain/pace.js";
import {availText,ctc,legacyPods,podChip,podNums,roleChips,winChip} from "../domain/pods.js";
import {hhName,target} from "../domain/points.js";
import {SORTS} from "../domain/sync.js";
import {hhHead,hhListHtml} from "./hhlist.js";
import {hhProfilePage} from "./hhprofile.js";
import {secAdminPage} from "./sec.js";
import {reqsAdmin} from "./seccards.js";
const secPend=()=>S.role==="admin"?(S.secReqs||[]).filter(r=>r.status==="pending").length:0;
import {app} from "../firebase.js";
import {hhModal,manualModal} from "../modals/staff-modals.js";
import {A,S} from "../state.js";
import {navBtn} from "../ui/icons.js";
import {$,esc} from "../util.js";
import {podsPanel,privacyNotice,rolesPanel} from "./admin-pods.js";
import {dashView} from "./dashboard.js";
import {farmView} from "./farm.js";
import {historyView} from "./history.js";
import {logHtml} from "./logs.js";
import {settingsHtml} from "./settings.js";
function staffView(){
  const ae=document.activeElement;if((S.tab==='settings'||S.tab==='households'||S.tab==='sec')&&ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)&&ae.type!=='file'&&$('#app').contains(ae))return;
  const pendL=S.att.filter(a=>a.status==='pending').sort((a,b)=>a.timeIn>b.timeIn?1:-1);
  const pendU=S.users.filter(u=>u.status==='pending');
  const n=pendL.length+pendU.length,adm=S.role==='admin';
  const tabs=adm?[['dash','Home','dash'],['approvals','Approvals','check',n+secPend()],['households','Households','people'],['ann','Notices','bell',annUnread()],['more','Menu','menu']]:[['approvals','Approvals','check',n+secPend()],['households','Households','people'],['ann','Notices','bell',annUnread()],['more','Menu','menu']];
  const SUB=adm?['history','farm','map','sec','users','settings','account']:['history','farm','map','sec','account'];
  if(!tabs.some(t=>t[0]===S.tab)&&!SUB.includes(S.tab)&&S.tab!=='hhp')S.tab=adm?'dash':'approvals';
  const navOn=k=>S.tab===k||(k==='more'&&SUB.includes(S.tab))||(k==='households'&&S.tab==='hhp');
  $('#nav').innerHTML=tabs.map(([k,l,i,b])=>navBtn(l,i,navOn(k),`S_.tab='${k}';A.r()`,b,k==='ann'&&b?'pulse':'')).join('');
  let h='';
  if(S.tab==='approvals'){
    h+=`<div class="row sp" style="margin-bottom:12px"><h2 style="margin:0">${n+secPend()?(n+secPend())+' waiting for review':'All caught up'}</h2><span class="row"><button class="ghost" onclick="A.buyoutModal()">Buy-out</button><button onclick="A.manualModal()">+ Add log</button></span></div>`;
    h+=reqsAdmin();
    h+=changeRequestsCard();
    if(pendU.length)h+=`<div class="card"><h2>Households requesting access</h2>${pendU.map(u=>userRow(u)).join('')}</div>`;
    h+=`<div class="card"><h2>Pending logs</h2>${pendL.length?pendL.map(a=>logHtml(a,{hh:1,actions:`<div class="row" style="margin-top:8px"><button class="sm" onclick="A.approve('${a.id}')">Approve</button><button class="sm ghost" onclick="A.setStatus('${a.id}','voided')">Void</button></div>`})).join(''):'<p class="mut">No pending logs.</p>'}</div>`;
  }else if(S.tab==='households'){
    const hl=hhListHtml(),hs=S.hsort||'id',hp=S.hpod||'all';
    if(adm)h+=privacyNotice()+podsPanel()+rolesPanel();
    const popt=[['all','All households'],['none','No pod yet'],...podNums().map(n=>[n,'Pod '+n]),...legacyPods().map(n=>[n,n])];
    h+=`<div class="card"><h2 id="hhc">${hhHead(hl.n,hl.total)}</h2>
    <input id="hq" type="search" placeholder="Search name, scholar, family, email or phone" aria-label="Search households" autocomplete="off" value="${esc(S.hq||'')}" oninput="A.hhSearch(this.value)" style="margin-bottom:10px">
    <div class="row" style="flex-wrap:nowrap;align-items:flex-end;margin-bottom:6px"><div class="grow" style="min-width:0"><label for="hs" style="margin-top:0">Sort by</label><select id="hs" onchange="this.blur();S_.hsort=this.value;A.r()">${Object.entries(SORTS).map(([k,l])=>`<option value="${k}"${hs===k?' selected':''}>${l}</option>`).join('')}</select></div><div class="grow" style="min-width:0"><label for="hp" style="margin-top:0">Show</label><select id="hp" onchange="this.blur();S_.hpod=this.value;A.r()">${popt.map(([k,l])=>`<option value="${esc(k)}"${hp===k?' selected':''}>${esc(l)}</option>`).join('')}</select></div></div>
    <div id="hhl">${hl.html}</div></div>`;
  }else if(S.tab==='hhp'){h+=hhProfilePage();
  }else if(S.tab==='ann'){h+=annTab();
  }else if(S.tab==='dash'){h+=dashView();
  }else if(S.tab==='history'){h+=historyView();
  }else if(S.tab==='map'){h+=`<h2 style="margin:6px 4px 10px">Farm map</h2>`+farmMapPage();
  }else if(S.tab==='sec'){h+=secAdminPage();
  }else if(S.tab==='farm'){h+=farmView();
  }else if(S.tab==='users'){
    const ps=S.users.filter(u=>u.role==='parent');
    h+=`<div class="card"><h2>Household accounts</h2>${ps.length?ps.map(u=>userRow(u,true)).join(''):'<p class="mut">No sign-ins yet.</p>'}</div>`;
  }else if(S.tab==='more'){h+=moreHtml();
  }else if(S.tab==='account'){h+=accountHtml();
  }else{
    h+=settingsHtml();
  }
  if(SUB.includes(S.tab))h=backToMore()+h;
  $('#app').innerHTML=h;
}
function userRow(u,all){
  const hh=S.hh[u.householdId],me_=ctc(u.householdId).masterEmail,ok=me_&&me_.toLowerCase()===(u.email||'').toLowerCase();
  return `<div class="log"><div class="row sp"><b>${esc(u.email)}</b><span class="chip ${u.status==='active'?'approved':'pending'}">${u.status}</span></div>
  <div class="mut">Claims ${esc(u.householdId)} · ${esc(hhName(u.householdId))}</div>
  <div style="font-size:13px;color:${ok?'var(--ok)':'var(--pend)'}">${ok?'✓ Matches the email on record':'⚠ Doesn\'t match the email on record'+(me_?' ('+esc(me_)+')':'')}</div>
  <div class="row" style="margin-top:8px">${u.status==='pending'?`<button class="sm" onclick="A.userSet('${u.id}','active')">Approve</button><button class="sm ghost" onclick="A.userDel('${u.id}')">Reject</button>`:S.role==='admin'?`<button class="sm ghost" onclick="A.userDel('${u.id}')">Remove access</button>`:''}</div></div>`}
export {staffView,userRow};

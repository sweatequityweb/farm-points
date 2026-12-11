import {S} from "../state.js";
import {esc} from "../util.js";
import {ic} from "../ui/icons.js";
import {REL_FAM,famNeeds,famOf,fullName,hhEmails,membersOf,scholarName,scholarPhrase,scholarsOf} from "../domain/family.js";
/* FAMILY screens. Small words, one question at a time. Edit text and layout here.
   1) famModalHtml  = the pop-up that opens on launch until the parent has said who they are
   2) famPage       = Menu -> My family
   3) memberModalHtml = add / edit one person
   4) famNagCard    = the reminder at the top of Notices (the bell) */
const hh=()=>S.profile.householdId;
const chips=(cur,act)=>`<div class="tags" role="radiogroup" aria-label="Relationship">${REL_FAM.map((r,i)=>`<button type="button" role="radio" aria-checked="${cur===r}" class="tagc${cur===r?' on':''}" onclick="${act}(${i})">${esc(r)}</button>`).join('')}</div>`;
const relSel=(i,v)=>`<select data-o="${i}r" aria-label="Relationship of person ${i+1}"><option value="">How are they related?</option>${REL_FAM.map(r=>`<option${v===r?' selected':''}>${esc(r)}</option>`).join('')}</select>`;
const initial=m=>esc(String(m.f||m.l||'?').charAt(0).toUpperCase());
/* ---------- launch pop-up ---------- */
function famModalHtml(s){const id=hh(),mem=membersOf(id),f=famOf(id)||{},free=mem.filter(m=>!m.uid),two=!f.done&&!mem.some(m=>m.uid!==S.user.uid),ph=scholarPhrase(id);
  const bar=two?`<div class="wzbar" role="progressbar" aria-valuemin="1" aria-valuemax="2" aria-valuenow="${s.step==='others'?2:1}" aria-label="Step ${s.step==='others'?2:1} of 2"><div class="wzs ${s.step==='others'?'done':'on'}"><i></i><span>You</span></div><div class="wzs ${s.step==='others'?'on':''}"><i></i><span>Family</span></div></div>`:'';
  let t,sub,body;
  if(s.step==='pick'){t='Is one of these you?';sub='Your household already has a family list. Tap your name.';
    body=`<div class="plist" role="radiogroup" aria-label="Household members">${free.map(m=>`<button type="button" class="pick" role="radio" aria-checked="false" onclick="A.famPick('${esc(m.id)}')"><span class="rd"></span><span><b>${esc(fullName(m))}</b>${m.r?`<br><small class="mut">${esc(m.r)}</small>`:''}</span></button>`).join('')}</div><button class="ghost" style="width:100%;margin-top:12px;min-height:56px" onclick="A.famMeNew()">No, I am someone else</button>`}
  else if(s.step==='me'){t='Who are you?';sub='So the farm team knows who is using this account.';
    body=`<label for="fmF">First name</label><input id="fmF" maxlength="30" autocomplete="given-name" value="${esc(s.f)}"><label for="fmL">Last name</label><input id="fmL" maxlength="30" autocomplete="family-name" value="${esc(s.l)}">
    <label>How are you related to ${esc(ph)}?</label>${chips(s.r,'A.famRel')}<p id="fmErr" class="ferr" hidden></p>
    <button style="width:100%;margin-top:16px;min-height:56px" onclick="A.famMeNext()">${two?'Next':'Done'}</button>`}
  else{t='Who else is in your household?';sub='Add the people who may work with you, so next time you can just tap their names. You can change this anytime in Menu → My family.';
    body=`${s.rows.map((r,i)=>`<div class="kr"><span class="kn">${i+1}.</span><input data-o="${i}f" placeholder="First name" maxlength="30" autocomplete="off" aria-label="Person ${i+1} first name" value="${esc(r.f)}"><input data-o="${i}l" placeholder="Last name" maxlength="30" autocomplete="off" aria-label="Person ${i+1} last name" value="${esc(r.l)}">${s.rows.length>1?`<button type="button" class="kx" aria-label="Remove person ${i+1}" onclick="A.famRowDel(${i})">×</button>`:''}</div><div class="kr kr2"><span class="kn"></span>${relSel(i,r.r)}</div>`).join('')}
    <p id="fmErr" class="ferr" hidden></p>${s.rows.length<8?`<button type="button" class="ghost" style="width:100%;margin-top:4px" onclick="A.famRowAdd()">+ Add another person</button>`:''}
    <button style="width:100%;margin-top:12px;min-height:56px" onclick="A.famOthersSave()">Save</button><button class="text" style="width:100%;margin-top:4px" onclick="A.famNoOne()">No one else for now</button>`}
  return`${bar}<h2 style="margin:${bar?'12px':'0'} 0 4px">${t}</h2><p class="mut" style="margin:0 0 12px">${sub}</p>${body}${s.step==='others'?'':`<div style="text-align:center;margin-top:6px"><button class="text" style="min-height:44px" onclick="A.famEscape()">Wrong household?</button></div>`}`}
/* ---------- add / edit one person ---------- */
function memberModalHtml(m){const mine=m.uid&&S.user&&m.uid===S.user.uid;
  return`<div class="row sp"><h2 style="margin:0">${m.id?(mine?'About you':'Edit person'):'Add a person'}</h2><button class="text" onclick="A.close()">Cancel</button></div>
  <label for="mF">First name</label><input id="mF" maxlength="30" autocomplete="off" value="${esc(m.f)}"><label for="mL">Last name</label><input id="mL" maxlength="30" autocomplete="off" value="${esc(m.l)}">
  <label>How are they related to ${esc(scholarPhrase(hh()))}?</label>${chips(m.r,'A.fmRel')}${m.email?`<p class="mut" style="margin:10px 0 0">Signs in with ${esc(m.email)}</p>`:''}<p id="mErr" class="ferr" hidden></p>
  <div class="row" style="gap:8px;margin-top:16px"><button style="flex:1" onclick="A.famMemberSave()">Save</button>${m.id&&!mine?`<button class="ghost" onclick="A.famMemberDel('${esc(m.id)}')">Remove</button>`:''}</div>`}
/* ---------- Menu -> My family ---------- */
function famPage(){const id=hh(),mem=membersOf(id),sc=scholarsOf(id),em=hhEmails(id),need=famNeeds();
  const mrow=m=>`<button class="mrow" onclick="A.famMemberModal('${esc(m.id)}')"><span class="mi" style="background:#e8f5e9"><b style="font-size:19px">${initial(m)}</b></span><span class="mt"><b>${esc(fullName(m))||'Unnamed'}${m.uid&&m.uid===S.user.uid?' <span class="chip pod">You</span>':''}</b><small>${esc(m.r||'')}${m.email?(m.r?' · ':'')+esc(m.email):''}</small></span>${ic('chev',22)}</button>`;
  return`${need?famNagCard(true):''}${sc.length?`<div class="card"><h2>Your scholar${sc.length>1?'s':''}</h2>${sc.map(s=>`<div class="log"><b>${esc(scholarName(s))}</b>${s.gradeLevel?`<div class="mut">Grade ${esc(String(s.gradeLevel).replace(/^grade\s*/i,''))}</div>`:''}</div>`).join('')}</div>`:''}
  <div class="card"><h2>People in your household</h2>${mem.length?`<div class="mlist">${mem.map(mrow).join('')}</div>`:'<p class="mut" style="margin:0 0 8px">No one added yet.</p>'}<button class="ghost" style="width:100%;margin-top:10px" onclick="A.famMemberModal('')">+ Add a person</button></div>
  ${em.length?`<div class="card"><h2>Emails linked to your household</h2>${em.map(e=>`<div class="log" style="overflow-wrap:anywhere">${esc(e)}</div>`).join('')}<p class="mut" style="margin:6px 0 0">Anyone who signs in to this household adds their email here.</p></div>`:''}`}
/* ---------- reminder (Notices tab + top of My family) ---------- */
function famNagCard(inPage){if(!famNeeds())return'';const me=famNeeds()==='me';
  return`<div class="card famnag" role="alert"><h2 style="margin:0 0 4px">${me?'Tell us who you are':'Add your family'}</h2><p class="mut" style="margin:0 0 10px">${me?'It takes less than a minute.':'So you can tap names instead of typing them when you clock out.'}</p><button style="width:100%;min-height:56px" onclick="A.famOpen()">${me?'Fill in now':'Add family'}</button></div>`}
export {famModalHtml,famNagCard,famPage,memberModalHtml};

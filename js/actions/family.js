import {A,S} from "../state.js";
import {$,guard,toast,uid} from "../util.js";
import {db,deleteField,doc,setDoc,updateDoc} from "../firebase.js";
import {open_} from "../ui/render.js";
import {REL_FAM,famNeeds,famOf,fullName,membersOf,myMember} from "../domain/family.js";
import {famModalHtml,memberModalHtml} from "../views/family.js";
/* FAMILY actions.
   LAUNCH POP-UP: famGate() runs after every render. While a signed-in parent has not said who they are (or has not answered "who else"),
   it opens the pop-up. The pop-up cannot be closed by tapping outside or pressing Back (S._famLock); it only goes away when the answers are saved.
   The one way out is "Wrong household?", which is a real reason to leave. The bell on Notices also shows a pulsing 1 until it is done. */
const hh=()=>S.profile.householdId,fref=id=>doc(db,'families',id),T=v=>String(v||'').trim();
const put=(id,mid,m)=>setDoc(fref(id),{members:{[mid]:m}},{merge:true});
const err=(msg,sel)=>{const e=$('#fmErr')||$('#mErr');if(e){e.textContent=msg;e.hidden=false}else toast(msg);const i=sel&&$(sel);if(i)i.focus()};
function splitName(n){const p=T(n).split(/\s+/).filter(Boolean);return p.length>1?[p.slice(0,-1).join(' '),p[p.length-1]]:[p[0]||'',''] }
/* ----- launch pop-up ----- */
function draw(focus){open_(famModalHtml(S._fam));S._famLock=true;if(focus)setTimeout(()=>{const e=$(focus);if(e)e.focus()},30)}
function collect(){const s=S._fam;if(!s)return;
  if(s.step==='me'){if($('#fmF'))s.f=$('#fmF').value;if($('#fmL'))s.l=$('#fmL').value}
  if(s.step==='others')document.querySelectorAll('[data-o]').forEach(i=>{const m=/^(\d+)([flr])$/.exec(i.dataset.o);if(m&&s.rows[+m[1]])s.rows[+m[1]][m[2]]=i.value})}
function finish(msg){S._famSaved=true;S._famLock=false;S._fam=null;A.close();toast(msg)}
Object.assign(A,{
 famOpen:()=>{const need=famNeeds();if(!need)return;const free=membersOf(hh()).filter(m=>!m.uid),[f,l]=splitName(S.user.displayName);
   S._fam={step:need==='fam'?'others':free.length?'pick':'me',f,l,r:'',rows:[{f:'',l:'',r:''}]};draw()},
 famGate:()=>{if(!S.user||S.role!=='parent'||S.preview||S._co||S._famSaved)return;
   if(!famNeeds()){if(S._famLock){S._famLock=false;S._fam=null}return}
   if($('#modal').classList.contains('show'))return;   // never stack on top of another sheet; it is checked again when that sheet closes
   if(!S._fam)A.famOpen();else draw()},
 famEscape:()=>{S._famLock=false;S._fam=null;A.changeHhModal()},
 famMeNew:()=>{S._fam.step='me';draw('#fmF')},
 famRel:i=>{collect();S._fam.r=REL_FAM[i];draw()},
 famRowAdd:()=>{collect();S._fam.rows.push({f:'',l:'',r:''});draw('[data-o="'+(S._fam.rows.length-1)+'f"]')},
 famRowDel:i=>{collect();S._fam.rows.splice(i,1);draw()},
 /* Tapping an existing, not-yet-claimed person: "that is me". */
 famPick:guard(async mid=>{const id=hh(),m=membersOf(id).find(x=>x.id===mid);if(!m||m.uid)return;
   await put(id,mid,{uid:S.user.uid,email:S.user.email.toLowerCase()});
   const f=famOf(id)||{};if(!f.done&&!membersOf(id).some(x=>x.id!==mid)){S._fam.step='others';draw('[data-o="0f"]')}else finish('Thank you!')}),
 famMeNext:guard(async()=>{collect();const s=S._fam,id=hh(),f=T(s.f),l=T(s.l);
   if(f.length<1)return err('Please write your first name.','#fmF');
   if(l.length<1)return err('Please write your last name.','#fmL');
   if(!s.r)return err('Please choose how you are related.');
   const ex=myMember(),mid=ex?ex.id:'m'+uid();
   await put(id,mid,{f:f.slice(0,30),l:l.slice(0,30),r:s.r,uid:S.user.uid,email:S.user.email.toLowerCase(),at:ex?.at||Date.now()});
   const fam=famOf(id)||{};
   if(!fam.done&&!membersOf(id).some(x=>x.id!==mid)){s.step='others';draw('[data-o="0f"]')}else finish('Thank you!')}),
 famOthersSave:guard(async()=>{collect();const s=S._fam,id=hh(),rows=s.rows.filter(r=>T(r.f)||T(r.l)),now=Date.now();
   if(!rows.length)return err('Add at least one person, or tap “No one else for now”.');
   for(const r of rows){if(!T(r.f))return err('Please write the first name of each person.');if(!REL_FAM.includes(r.r))return err('Please choose how each person is related.')}
   const members={};rows.forEach((r,i)=>members['m'+uid()]={f:T(r.f).slice(0,30),l:T(r.l).slice(0,30),r:r.r,at:now+i});
   await setDoc(fref(id),{members,done:true},{merge:true});finish('Family saved')}),
 famNoOne:guard(async()=>{await setDoc(fref(hh()),{done:true},{merge:true});finish('Okay. You can add people later in Menu → My family.')}),
 /* ----- Menu -> My family: add / edit / remove one person ----- */
 famMemberModal:mid=>{const m=mid?membersOf(hh()).find(x=>x.id===mid):null;if(mid&&!m)return;S._fmm=m?{...m}:{id:'',f:'',l:'',r:''};open_(memberModalHtml(S._fmm))},
 fmRel:i=>{const m=S._fmm;if(!m)return;if($('#mF'))m.f=$('#mF').value;if($('#mL'))m.l=$('#mL').value;m.r=REL_FAM[i];open_(memberModalHtml(m))},
 famMemberSave:guard(async()=>{const m=S._fmm;if(!m)return;m.f=T($('#mF').value);m.l=T($('#mL').value);
   if(!m.f)return err('Please write the first name.','#mF');if(!m.r)return err('Please choose how they are related.');
   const o={f:m.f.slice(0,30),l:m.l.slice(0,30),r:m.r,at:m.at||Date.now()};
   await put(hh(),m.id||'m'+uid(),o);S._fmm=null;A.close();toast('Saved')}),
 famMemberDel:guard(async mid=>{const m=membersOf(hh()).find(x=>x.id===mid);if(!m||m.uid===S.user.uid)return;
   if(!confirm('Remove '+fullName(m)+' from your family list? Past logs keep their name.'))return;
   await updateDoc(fref(hh()),{['members.'+mid]:deleteField()});S._fmm=null;A.close();toast('Removed')}),
 /* Admin only (listed in ADM in main.js): clean up a wrong or duplicate entry from the household editor. */
 famAdminDel:guard(async(id,mid)=>{const m=membersOf(id).find(x=>x.id===mid);if(!m||!confirm('Remove '+fullName(m)+' from this household’s family list?'))return;
   await updateDoc(fref(id),{['members.'+mid]:deleteField()});toast('Removed')})
});

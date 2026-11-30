import {A,S} from "../state.js";
import {$,esc,guard,isStaff,toast} from "../util.js";
import {db,deleteDoc,doc,setDoc,updateDoc,writeBatch} from "../firebase.js";
import {open_} from "../ui/render.js";
import {cleanMessenger} from "../domain/privacy.js";
import {natCmp} from "../domain/pods.js";
import {showHow} from "../views/messenger.js";
const cfgSet=(o,msg)=>setDoc(doc(db,'config','program'),o,{merge:true}).then(()=>toast(msg));
Object.assign(A,{
 /* ----- household change ----- */
 changeHhModal:()=>{const me=S.profile.householdId,D=S.cfg.directory||{},ids=Object.keys(D).filter(i=>i!==me).sort(natCmp);
   open_(`<h2>Change my household</h2><p class="mut">${S.cfg.autoHhChange?'The change happens right away.':'The Farm Liaison or Admin will approve it first.'} Until then you stay in your current household.</p><label for="chH">Choose the correct household</label><select id="chH"><option value="">Choose…</option>${ids.map(i=>`<option value="${esc(i)}">${esc(i)} · ${esc(D[i])}</option>`).join('')}</select><div class="row" style="gap:8px;margin-top:14px"><button style="flex:1" onclick="A.requestHhChange()">${S.cfg.autoHhChange?'Change now':'Send request'}</button><button class="ghost" style="flex:1" onclick="A.close()">Cancel</button></div>`)},
 requestHhChange:guard(async()=>{const to=$('#chH').value,me=S.profile.householdId;if(!to)return toast('Choose a household');if(to===me)return toast('That is your current household');
   if(S.cfg.autoHhChange){await updateDoc(doc(db,'users',S.user.uid),{householdId:to});A.close();return toast('Household changed')}
   await setDoc(doc(db,'hhChanges',S.user.uid),{uid:S.user.uid,email:S.user.email.toLowerCase(),fromHh:me,toHh:to,status:'pending',createdAt:Date.now()});A.close();toast('Request sent. You will see the answer here.')}),
 cancelHhChange:guard(async()=>{await deleteDoc(doc(db,'hhChanges',S.user.uid))}),
 hhChangeOk:guard(async uid=>{const r=(S.hhChanges||[]).find(x=>x.id===uid);if(!r)return;const b=writeBatch(db);b.update(doc(db,'users',uid),{householdId:r.toHh});b.delete(doc(db,'hhChanges',uid));await b.commit();toast('Household changed')}),
 hhChangeNo:guard(async uid=>{await updateDoc(doc(db,'hhChanges',uid),{status:'declined'});toast('Declined')}),
 /* ----- member privacy ----- */
 setVis:guard(async(k,v)=>{if(isStaff())return;const id=S.profile.householdId,pod=S.hh[id]?.pod;if(!pod)return toast('You are not in a pod yet');
   if(S.myContact)await updateDoc(doc(db,'contacts',id),{['vis.'+k]:v});else await setDoc(doc(db,'contacts',id),{pod:String(pod),vis:{[k]:v}});
   toast(v?'Your pod can see this':'Hidden from your pod')}),
 msgHow:n=>showHow(n),
 msgBack:()=>A.contactModal(),
 /* ----- admin settings ----- */
 saveAuto:guard(async()=>{await cfgSet({autoLink:$('#alk').checked,autoHhChange:$('#ahc').checked,autoApproveLogs:$('#aal').checked,autoApproveHours:Math.max(0,Math.min(168,+$('#aah').value||0))},'Automatic approvals saved')}),
 savePrivacyDefaults:guard(async()=>{await cfgSet({shareDefaults:{num:$('#pdn').checked,email:$('#pde').checked,msg:$('#pdm').checked,pts:$('#pdp').checked}},'Privacy defaults saved')}),
 saveAvailCfg:guard(async()=>{await cfgSet({autoAvail:$('#aav').checked,autoAvailLogs:Math.max(1,Math.min(12,Math.round(+$('#aan').value||4)))},'Schedule setting saved')})
});

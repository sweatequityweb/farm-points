import {canCmd,cmdOn,cmdPod,findLog} from "../domain/commander.js";
import {hhName} from "../domain/points.js";
import {db,doc,setDoc,updateDoc} from "../firebase.js";
import {A,S} from "../state.js";
import {open_} from "../ui/render.js";
import {$,esc,fmtD,guard,toast} from "../util.js";
const day=n=>{const d=new Date(Date.now()-n*864e5);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
Object.assign(A,{
 leadAdd:()=>{if(!cmdOn())return;const me=S.profile.householdId,ids=Object.keys(S.podHh||{}).filter(i=>i!==me&&String(S.podHh[i].pod)===cmdPod()).sort();
  open_(`<h2>Add a log for a member</h2><label for="laH">Household</label><select id="laH">${ids.map(i=>`<option value="${i}">${esc(i+' '+hhName(i))}</option>`).join('')}</select><label for="laD">Date (today or the last 7 days)</label><input id="laD" type="date" min="${day(7)}" max="${day(0)}" value="${day(0)}"><label for="laI">Time in</label><input id="laI" type="time"><label for="laO">Time out</label><input id="laO" type="time"><label for="laN">What they did</label><input id="laN" maxlength="300"><div class="row" style="margin-top:14px"><button onclick="A.leadSave()">Send for approval</button><button class="ghost" onclick="A.close()">Cancel</button></div>`)},
 leadSave:guard(async()=>{if(!cmdOn())return;const hhId=$('#laH').value,date=$('#laD').value,i=$('#laI').value,o=$('#laO').value,note=$('#laN').value.trim();
  if(!hhId||!i||!o||o<=i||note.length<3)return toast('Fill in the household, both times and what they did.');
  if(date<day(7)||date>day(0))return toast('Choose today or one of the last 7 days.');
  const base=hhId+'_'+date,had=S.podAtt.filter(a=>a.id===base||a.id.startsWith(base+'_'));
  if(had.some(a=>a.status!=='voided'))return toast('That household already has a log for this day.');
  await setDoc(doc(db,'attendance',had.length?base+'_'+(had.length+1):base),{hhId,pod:S.hh[S.profile.householdId].pod,date,timeIn:`${date}T${i}:00`,timeOut:`${date}T${o}:00`,durationHours:Math.round((new Date(`${date}T${o}`)-new Date(`${date}T${i}`))/36e3)/100,note,status:'pending',points:0,loggedBy:S.user.uid,approvedBy:'',byLeader:true});
  A.close();toast('Sent to the admin for approval')}),
 approve:id=>A._approve(id),
 savePace:guard(async()=>{await setDoc(doc(db,'config','program'),{paceGraceDays:Math.max(0,+$('#pgd').value||0),paceFloorPct:Math.min(100,Math.max(0,+$('#pfp').value||0))},{merge:true});toast('Pace settings saved')}),
 saveCmd:guard(async()=>{await setDoc(doc(db,'config','program'),{cmdRoleId:$('#cmR').value,cmdApprove:$('#cmA').checked,cmdReject:$('#cmX').checked,cmdOwn:$('#cmO').checked},{merge:true});toast('Pod Leader access saved')}),
 cmdApprove:guard(async id=>{const l=findLog(id);if(!canCmd('approve',l))return toast('You cannot approve this log');if(l.status!=='pending')return toast('Already reviewed');await A._approve(id)}),
 cmdRejectModal:id=>{const l=findLog(id);if(!canCmd('reject',l))return toast('You cannot reject this log');
  open_(`<h2>Reject this log?</h2><p class="mut">${esc(hhName(l.hhId))} · ${fmtD(l.date)}. The household will see your reason.</p><label for="rjN">Reason (optional)</label><input id="rjN" maxlength="120" placeholder="e.g. Please clock out when you leave"><div class="row" style="margin-top:14px"><button class="red" onclick="A.cmdReject('${id}')">Reject</button><button class="ghost" onclick="A.close()">Cancel</button></div>`)},
 cmdReject:guard(async id=>{const l=findLog(id);if(!canCmd('reject',l)||l.status!=='pending')return toast('You cannot reject this log');
  await updateDoc(doc(db,'attendance',id),{status:'voided',points:0,approvedBy:S.user.email+' (Pod Leader)',reviewNote:($('#rjN')?.value||'').trim().slice(0,120)});A.close();toast('Rejected')})
});


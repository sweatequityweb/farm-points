import {A,S} from "../state.js";
import {$,guard,isStaff,toast} from "../util.js";
import {db,deleteDoc,deleteField,doc,setDoc,updateDoc} from "../firebase.js";
import {open_} from "../ui/render.js";
import {flag,isReq,needNote} from "../domain/required.js";
import {DEFAULT_COLOR,myWork,plots} from "../domain/farmmap.js";
import {plotPanelHtml,workFormHtml} from "../views/farmmap.js";
const LAYOUT=()=>doc(db,'farmmap','layout');
const ZOOMS=[1,1.5,2,3];
const wid=(plotId,hh)=>plotId+'__'+hh;
Object.assign(A,{
 fmView:v=>{S.fmView=v;A.r()},fmMode:m=>{S.fmMode=m;A.r()},
 fmZoom:d=>{const cur=S.fmZ||((window.innerWidth||800)<600?2:1),i=Math.max(0,ZOOMS.indexOf(ZOOMS.reduce((a,b)=>Math.abs(b-cur)<Math.abs(a-cur)?b:a)));S.fmZ=ZOOMS[Math.max(0,Math.min(ZOOMS.length-1,i+d))];A.r()},
 plotOpen:id=>open_(plotPanelHtml(id),isStaff()?null:()=>plotPanelHtml(id)),
 plotWorkForm:id=>open_(workFormHtml(id)),
 pwAdd:t=>{const el=$('#pwNote');if(!el)return;el.value=el.value.trim()?el.value.trim().replace(/[,.]$/,'')+', '+t.toLowerCase():t;el.classList.remove('bad');const e=$('#pwNoteErr');if(e)e.hidden=true;el.focus()},
 /* A household says it worked on a bed. Needs a description unless admin disabled that in Settings. */
 plotWorkSave:guard(async id=>{const p=plots().find(x=>x.id===id),hh=S.profile?.householdId;if(!p||!hh)return;const note=$('#pwNote').value.trim().slice(0,300),mine=myWork(id);
  if(!mine&&!p.claimable)return toast('This bed is not open for adding work');
  if(isReq('workNote')&&!needNote(note))return flag('pwNote','Please tell us what you did, in a few words.');
  if(mine)await updateDoc(doc(db,'plotWork',wid(id,hh)),{note,at:Date.now()});
  else await setDoc(doc(db,'plotWork',wid(id,hh)),{plotId:id,hhId:hh,name:String(S.hh[hh]?.name||hh).slice(0,40),note,at:Date.now()});
  A.plotOpen(id);toast('Thank you! Your work is listed on '+p.label+'.')}),
 plotWorkDel:guard(async(id,hh)=>{const who=hh||S.profile?.householdId;if(!who)return;if(!confirm(hh&&hh!==S.profile?.householdId?'Remove this entry?':'Remove your household’s entry from this bed?'))return;
  await deleteDoc(doc(db,'plotWork',wid(id,who)));toast('Removed')}),
 /* Staff can add an entry on behalf of a household. */
 plotWorkAdd:guard(async id=>{const hh=$('#pcOwn').value;if(!hh)return toast('Choose a household first');
  await setDoc(doc(db,'plotWork',wid(id,hh)),{plotId:id,hhId:hh,name:String(S.hh[hh]?.name||hh).slice(0,40),note:$('#pcOwnNote').value.trim().slice(0,300),at:Date.now(),by:'staff'});toast('Entry added')}),
 plotColor:hex=>{$('#pcCol').value=hex;document.querySelectorAll('.swt').forEach(b=>b.classList.toggle('on',b.getAttribute('aria-label')==='Color '+hex))},
 plotSave:guard(async id=>{const label=$('#pcLabel').value.trim().slice(0,14)||id,color=$('#pcCol').value.toLowerCase(),
  crops=[...document.querySelectorAll('#pcCrops input:checked')].map(i=>i.value).concat($('#pcExtra').value.split(',').map(s=>s.trim()).filter(Boolean)).slice(0,12);
  await setDoc(LAYOUT(),{plots:{[id]:{label,g:$('#pcBlock').value,claimable:$('#pcClaim').checked,crops,notes:$('#pcNotes').value.trim().slice(0,300),color:color===DEFAULT_COLOR?deleteField():color}},updatedAt:Date.now()},{merge:true});
  A.close();toast('Saved')}),
 plotReset:guard(async id=>{if(!confirm('Reset this bed to its defaults?'))return;await setDoc(LAYOUT(),{plots:{[id]:deleteField()},updatedAt:Date.now()},{merge:true});A.close();toast('Reset')}),
 fmSave:guard(async()=>{const g={};document.querySelectorAll('[data-g]').forEach(i=>{const v=i.value.trim().slice(0,24);if(v)g[i.dataset.g]=v});
  await setDoc(LAYOUT(),{settings:{showNames:$('#fmShow').checked,scale:(+$('#fmScale').value||0)/40},groups:g,updatedAt:Date.now()},{merge:true});toast('Map settings saved')}),
 fmBulk:guard(async on=>{if(!confirm(on?'Open every bed for households to add their work?':'Close every bed?'))return;
  await setDoc(LAYOUT(),{plots:Object.fromEntries(plots().filter(p=>p.g!=='F').map(p=>[p.id,{claimable:!!on}])),updatedAt:Date.now()},{merge:true});toast(on?'All beds are open':'All beds are closed')})
});

import {A,S} from "../state.js";
import {$,guard,isStaff,toast} from "../util.js";
import {db,deleteDoc,deleteField,doc,setDoc} from "../firebase.js";
import {open_} from "../ui/render.js";
import {DEFAULT_COLOR,claimOf,fmSettings,myClaims,plots,status} from "../domain/farmmap.js";
import {plotPanelHtml} from "../views/farmmap.js";
const LAYOUT=()=>doc(db,'farmmap','layout');
const ZOOMS=[1,1.5,2,3];
Object.assign(A,{
 fmView:v=>{S.fmView=v;A.r()},fmMode:m=>{S.fmMode=m;A.r()},
 fmZoom:d=>{const cur=S.fmZ||((window.innerWidth||800)<600?2:1),i=Math.max(0,ZOOMS.indexOf(ZOOMS.reduce((a,b)=>Math.abs(b-cur)<Math.abs(a-cur)?b:a)));S.fmZ=ZOOMS[Math.max(0,Math.min(ZOOMS.length-1,i+d))];A.r()},
 plotOpen:id=>open_(plotPanelHtml(id),isStaff()?null:()=>plotPanelHtml(id)),
 plotClaim:guard(async id=>{const p=plots().find(x=>x.id===id),me=S.profile?.householdId,mx=fmSettings().maxClaims;if(!p||!me)return;
  if(status(p)!=='free')return toast('This bed is not open to claim');
  if(myClaims().length>=mx)return toast('You can claim up to '+mx+' bed'+(mx===1?'':'s')+'. Release one first.');
  await setDoc(doc(db,'plotClaims',id),{hhId:me,name:String(S.hh[me]?.name||me).slice(0,40),at:Date.now()});A.close();toast('Claimed! '+p.label+' is now listed under your household.')}),
 plotRelease:guard(async id=>{const c=claimOf(id);if(!c||c.hhId!==S.profile?.householdId)return;if(!confirm('Release this bed? Others will be able to claim it.'))return;await deleteDoc(doc(db,'plotClaims',id));A.close();toast('Released')}),
 plotColor:hex=>{$('#pcCol').value=hex;document.querySelectorAll('.swt').forEach(b=>b.classList.toggle('on',b.getAttribute('aria-label')==='Color '+hex))},
 plotSave:guard(async id=>{const label=$('#pcLabel').value.trim().slice(0,14)||id,color=$('#pcCol').value.toLowerCase(),own=$('#pcOwn').value,
  crops=[...document.querySelectorAll('#pcCrops input:checked')].map(i=>i.value).concat($('#pcExtra').value.split(',').map(s=>s.trim()).filter(Boolean)).slice(0,12);
  await setDoc(LAYOUT(),{plots:{[id]:{label,g:$('#pcBlock').value,claimable:$('#pcClaim').checked,crops,notes:$('#pcNotes').value.trim().slice(0,300),color:color===DEFAULT_COLOR?deleteField():color}},updatedAt:Date.now()},{merge:true});
  const prev=claimOf(id)?.hhId||'';if(own!==prev){if(!own)await deleteDoc(doc(db,'plotClaims',id));else await setDoc(doc(db,'plotClaims',id),{hhId:own,name:String(S.hh[own]?.name||own).slice(0,40),at:Date.now(),by:'staff'})}
  A.close();toast('Saved')}),
 plotReset:guard(async id=>{if(!confirm('Reset this bed to its defaults?'))return;await setDoc(LAYOUT(),{plots:{[id]:deleteField()},updatedAt:Date.now()},{merge:true});A.close();toast('Reset')}),
 fmSave:guard(async()=>{const g={};document.querySelectorAll('[data-g]').forEach(i=>{const v=i.value.trim().slice(0,24);if(v)g[i.dataset.g]=v});
  await setDoc(LAYOUT(),{settings:{showNames:$('#fmShow').checked,maxClaims:Math.max(1,Math.min(30,Math.round(+$('#fmMax').value||1))),scale:(+$('#fmScale').value||0)/40},groups:g,updatedAt:Date.now()},{merge:true});toast('Map settings saved')}),
 fmBulk:guard(async on=>{if(!confirm(on?'Open every bed for claiming?':'Close every bed for claiming?'))return;
  await setDoc(LAYOUT(),{plots:Object.fromEntries(plots().filter(p=>p.g!=='F').map(p=>[p.id,{claimable:!!on}])),updatedAt:Date.now()},{merge:true});toast(on?'All beds are open':'All beds are closed')})
});

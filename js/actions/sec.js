import {A,S} from "../state.js";
import {addDoc,collection,db,deleteField,doc,setDoc,updateDoc} from "../firebase.js";
import {open_} from "../ui/render.js";
import {$,guard,inYear,toast} from "../util.js";
import {ACTS,PROFILES,secPaused,secProf,secTerms,secYearRows} from "../domain/sec.js";
import {scholarName,scholarsOf} from "../domain/family.js";
import {secAddHtml,secHhHtml} from "../views/sec.js";
/* SEC actions. Admin only (ADM in main.js): secToggle, secSavePool, secProfileSet, secVoid. Admin or Liaison (STF): secHhModal, secAddModal, secAddSave, secActHint. */
const show=()=>open_(secHhHtml(S._secHh),show);
const err=m=>{const e=$('#seErr');if(e){e.textContent=m;e.hidden=false}else toast(m)};
Object.assign(A,{
 secToggle:guard(async on=>{await setDoc(doc(db,'config','program'),{secOn:!!on},{merge:true});toast(on?'SEC is now shown to households':'SEC is hidden from households')}),
 /* Pools are saved under the current program year; a term left empty is removed ("not set"). */
 secSavePool:guard(async()=>{const y=S.cfg.currentYear;if(!y)return toast('Start a program year first');const pool={};let bad='';secTerms().forEach((t,i)=>{const v=($('#sp'+i)||{}).value;if(v===''||v===undefined){pool[t.name]=deleteField();return}const n=Math.floor(+v);if(!(n>=0&&n<=9999))bad=t.name;else pool[t.name]=n});
   if(bad)return toast('Check the number for '+bad+' (0 to 9999)');await setDoc(doc(db,'config','program'),{secPool:{[y]:pool}},{merge:true});toast('Saved')}),
 secHhModal:id=>{if(!S.hh[id])return;S._secHh=id;show()},
 secProfileSet:guard(async(id,v)=>{if(!PROFILES[v])return;await setDoc(doc(db,'secProfiles',id),{profile:v},{merge:true});toast('Profile saved')}),
 /* Admin types each scholar's Point System total; empty removes it. Only used to unlock the surplus top-up. */
 secCompASave:guard(async id=>{if(!S.hh[id])return;const comp={};let bad=false;document.querySelectorAll('[id^=ca][data-s]').forEach(i=>{const k=i.dataset.s;if(!k)return;if(i.value===''){comp[k]=deleteField();return}const n=+i.value;if(!(n>=0&&n<=3000))bad=true;else comp[k]=Math.round(n*100)/100});
   if(bad)return toast('Totals must be between 0 and 3000');await setDoc(doc(db,'secProfiles',id),{profile:secProf(id),compA:comp},{merge:true});toast('Saved')}),
 secPauseSet:guard(async(id,on)=>{if(!S.hh[id])return;await setDoc(doc(db,'secProfiles',id),{profile:secProf(id),paused:!!on},{merge:true});toast(on?'Redemptions paused':'Redemptions resumed')}),
 /* Year-end summary workbook: households, redemptions, scholar credits. */
 secExport:guard(()=>{if(typeof XLSX==='undefined'||!XLSX.utils)return toast('The spreadsheet tool did not load. Check your connection.');const R=secYearRows(),wb=XLSX.utils.book_new();
   XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(R.hh),'Households');XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(R.red),'Redemptions');XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(R.sch),'Scholar credits');
   XLSX.writeFile(wb,`sec-${S.cfg.currentYear||'year'}.xlsx`)}),
 secActHint:k=>{const a=ACTS.find(x=>x[0]===k),e=$('#seH');if(a&&e)e.textContent=a[2]},
 secAddModal:id=>{if(!S.hh[id])return;S._secHh=id;open_(secAddHtml(id))},
 secAddSave:guard(async id=>{const sc=scholarsOf(id),sid=($('#seS')||{}).value||'',s=sc.find(x=>(x.id||'')===sid),type=$('#seT').value,date=$('#seD').value,hours=+$('#seN').value,note=$('#seE').value.trim();
   if(!ACTS.some(a=>a[0]===type))return err('Choose the activity.');
   if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||!inYear({date}))return err('Choose a date inside the program year.');
   if(!(hours>=2))return err('Hours must be at least 2.');if(hours>100)return err('Check the hours.');
   if(!note)return err('Write who checked it and what was done.');
   const blocks=Math.floor(hours/2);
   if((S.secEntries||[]).some(e=>e.hhId===id&&e.status!=='voided'&&e.type===type&&e.date===date&&(e.scholarId||'')===sid)&&!confirm('A credit for this scholar, activity and date is already recorded. One proof counts once. Add anyway?'))return;
   await addDoc(collection(db,'secEntries'),{hhId:id,scholarId:sid,scholar:s?scholarName(s):'',type,hours,blocks,date,note:note.slice(0,200),by:S.user.email,at:Date.now(),status:'active'});
   toast('Credit added: +'+blocks);A.secHhModal(id)}),
 secVoid:guard(async eid=>{if(!confirm('Void this credit? It stops counting.'))return;await updateDoc(doc(db,'secEntries',eid),{status:'voided'});toast('Voided')})
});

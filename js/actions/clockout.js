import {A,S} from "../state.js";
import {$,guard,toast} from "../util.js";
import {db,doc,getDoc,setDoc,updateDoc} from "../firebase.js";
import {open_} from "../ui/render.js";
import {dayLog,logId} from "../domain/daylog.js";
import {flag} from "../domain/required.js";
import {MIN_H,STEPS,VALIDATE,buildLog,hm,newDraft,runHooks,span,workTags,at} from "../domain/clockout.js";
import {wizardHtml} from "../views/clockout.js";
/* CLOCK-OUT WIZARD: actions. Every action first calls collect() so typed values are never lost when a page redraws. */
const d_=()=>S._co;
function collect(){const d=d_();if(!d)return;
  if(d.step===0&&$('#coIn')&&!$('#coIn').readOnly){d.inT=$('#coIn').value||d.inT;d.outT=$('#coOut').value||d.outT}
  if(d.step===1&&!d.alone)document.querySelectorAll('[data-k]').forEach(i=>{const m=/^(\d+)([flr])$/.exec(i.dataset.k);if(m&&d.kasama[+m[1]])d.kasama[+m[1]][m[2]]=i.value});
  if(d.step===2&&$('#coOther'))d.other=$('#coOther').value}
function render(focus){open_(wizardHtml());const s=$('#sheet');if(s)s.scrollTop=0;if(focus)setTimeout(()=>{const e=$(focus);if(e)e.focus()},30)}
const reset=d=>{d.ask=false;d.okShort=false};
const showErr=e=>{flag(e.id,e.msg)};
function go(to){const d=d_();d.step=to;d.ask=false;render()}
Object.assign(A,{
 clockOutModal:()=>{S._co=newDraft();render()},
 coRefresh:()=>{collect();reset(d_());render()},
 coTime:(k,delta)=>{collect();const d=d_(),key=k==='In'?'inT':'outT',[h,m]=d[key].split(':').map(Number),t=Math.max(0,Math.min(23*60+59,h*60+m+delta));d[key]=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');reset(d);render()},
 coResetTimes:()=>{collect();const d=d_();d.inT=d.origIn;d.outT=d.origOut;reset(d);render()},
 coNext:()=>{collect();const d=d_(),id=STEPS[d.step].id,e=VALIDATE[id]&&VALIDATE[id](d);if(e){showErr(e);return}
   if(id==='time'&&span(d).hours<MIN_H&&!d.okShort){d.ask=true;render();return}
   go(d.step+1)},
 coBack:()=>{collect();go(Math.max(0,d_().step-1))},
 coShortOk:()=>{const d=d_();d.okShort=true;go(d.step+1)},
 coShortFix:()=>{const d=d_();d.ask=false;render('#coIn')},
 coAlone:b=>{collect();const d=d_();d.alone=!!b;if(!b&&!d.kasama.length)d.kasama=[{f:'',l:'',r:''}];render(b?null:'[data-k="0f"]')},
 coFam:id=>{collect();const d=d_(),i=d.fam.indexOf(id),max=S.cfg.maxGuests||5;if(i>=0)d.fam.splice(i,1);else{if(d.fam.length+d.kasama.filter(k=>k.f||k.l).length>=max)return toast('You can add up to '+max+' kasama.');d.fam.push(id)}render()},
 coTyped:()=>{collect();const d=d_();d.showTyped=true;render('[data-k="0f"]')},
 coKAdd:()=>{collect();const d=d_();d.kasama.push({f:'',l:'',r:''});render('[data-k="'+(d.kasama.length-1)+'f"]')},
 coKDel:i=>{collect();const d=d_();d.kasama.splice(i,1);render()},
 coTag:i=>{collect();const d=d_(),t=workTags()[i],j=d.tags.indexOf(t);j<0?d.tags.push(t):d.tags.splice(j,1);render()},
 coOther:()=>{collect();const d=d_();d.otherOn=!d.otherOn;if(!d.otherOn)d.other='';render(d.otherOn?'#coOther':null)},
 /* Final submit: re-checks every page, then saves the log as pending. */
 clockOut:guard(async()=>{if(S._clk)return;collect();const d=d_();if(!d)return;
   for(let i=0;i<STEPS.length;i++){const e=VALIDATE[STEPS[i].id](d);if(e){d.step=i;render();showErr(e);return}}
   const hh=S.profile.householdId,log=buildLog(d),id=logId(hh,log.date);
   const done=async m=>{await updateDoc(doc(db,'users',S.user.uid),{activeClockIn:null});A.close();S._co=null;toast(m)};
   if(!id||dayLog(hh,log.date))return done('Your household already has a log for that day. Nothing was added.');
   S._clk=true;
   try{const full={hhId:hh,pod:S.hh[hh]?.pod||'',...log,status:'pending',points:0,loggedBy:S.user.uid,approvedBy:''};
     await setDoc(doc(db,'attendance',id),full);await runHooks('afterSubmit',full);await done('Submitted for approval')}
   catch(e){/* the id already exists = this log was already saved (a repeated tap or a slow connection). Confirm with the server before treating it as a duplicate. */
     let there=false;try{there=(await getDoc(doc(db,'attendance',id))).exists()}catch(_){}
     if(there)return done('Already submitted. No duplicate was created.');throw e}
   finally{S._clk=false}})
});

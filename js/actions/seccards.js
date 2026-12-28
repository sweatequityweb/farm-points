import {A,S} from "../state.js";
import {addDoc,collection,db,doc,updateDoc,writeBatch} from "../firebase.js";
import {open_,render} from "../ui/render.js";
import {$,guard,toast,ymd} from "../util.js";
import {approveWhy,cardState,curTerm,seenKey} from "../domain/sec.js";
import {cardEditHtml,declineHtml} from "../views/seccards.js";
/* SEC card + request actions.
   Admin only (ADM in main.js): secCardModal, secCardSave, secCardToggle, secApprove, secDeclineModal, secDecline.
   Households: secReq, secReqCancel, secNoteSeen. Every write is also checked by firestore.rules. */
const err=m=>{const e=$('#cdErr');if(e){e.textContent=m;e.hidden=false}else toast(m)};
const num=(sel,min,max)=>{const v=$(sel).value.trim();if(v==='')return 0;const n=+v;return Number.isInteger(n)&&n>=min&&n<=max?n:NaN};
Object.assign(A,{
 secCardModal:id=>{const c=id?(S.secCards||[]).find(x=>x.id===id):{};if(id&&!c)return;open_(cardEditHtml(c))},
 secCardSave:guard(async id=>{const title=$('#cdT').value.trim(),desc=$('#cdD').value.trim(),cost=Number($('#cdC').value),qty=num('#cdQ',0,9999),perHh=num('#cdH',0,20),term=$('#cdM').value,active=$('#cdA').checked;
   if(!title)return err('Write a title.');if(!Number.isInteger(cost)||cost<1||cost>50)return err('Cost must be a whole number from 1 to 50.');
   if(Number.isNaN(qty))return err('How many: a whole number, or leave empty.');if(Number.isNaN(perHh))return err('Most per household: a whole number up to 20, or leave empty.');
   const f={title:title.slice(0,60),desc:desc.slice(0,200),cost,qty,perHh,term,active};
   if(id){await updateDoc(doc(db,'secCards',id),f)}
   else{await addDoc(collection(db,'secCards'),{...f,year:S.cfg.currentYear||'',used:0,createdAt:Date.now(),by:S.user.email});
     if(active&&$('#cdN')&&$('#cdN').checked)await addDoc(collection(db,'announcements'),{title:('New: '+f.title).slice(0,60),body:((f.desc?f.desc+'\n\n':'')+`Costs ${cost} SEC. Open Menu → My SEC credits to request it.`).slice(0,400),createdAt:Date.now(),by:'Admin'})}
   A.close();toast('Card saved')}),
 secCardToggle:guard(async(id,on)=>{await updateDoc(doc(db,'secCards',id),{active:!!on});toast(on?'Card is showing':'Card is hidden')}),
 /* Household asks. One tap plus a confirm; the household can cancel while it is waiting. */
 secReq:guard(async cid=>{const id=S.profile.householdId,c=(S.secCards||[]).find(x=>x.id===cid);if(!c)return;const st=cardState(c,id);if(!st.ok)return toast(st.why);
   if(!confirm(`Request ${c.title} for ${c.cost} SEC?`))return;
   await addDoc(collection(db,'secRequests'),{hhId:id,cardId:cid,card:c.title.slice(0,60),cost:c.cost,term:c.term||'',date:ymd(new Date()),status:'pending',by:S.user.email,at:Date.now()});toast('Requested. The farm team will confirm.')}),
 secReqCancel:guard(async rid=>{if(!confirm('Cancel this request?'))return;await updateDoc(doc(db,'secRequests',rid),{status:'cancelled'});toast('Cancelled')}),
 secNoteSeen:()=>{const m=Date.now();try{localStorage.setItem(seenKey(),m)}catch(e){S._secSeen=m}render()},
 /* Approve = one batch: the request becomes approved (and is attributed to a term) and the card's taken count goes up. */
 secApprove:guard(async rid=>{const r=(S.secReqs||[]).find(x=>x.id===rid);if(!r||r.status!=='pending')return;const c=(S.secCards||[]).find(x=>x.id===r.cardId),why=approveWhy(r,c);if(why)return toast(why);
   const b=writeBatch(db);b.update(doc(db,'secRequests',rid),{status:'approved',term:c.term||curTerm(),decidedAt:Date.now(),decidedBy:S.user.email});b.update(doc(db,'secCards',c.id),{used:(c.used||0)+1});await b.commit();toast('Approved. Credits used.')}),
 secDeclineModal:rid=>{const r=(S.secReqs||[]).find(x=>x.id===rid);if(r&&r.status==='pending')open_(declineHtml(r))},
 secDecline:guard(async rid=>{const r=(S.secReqs||[]).find(x=>x.id===rid);if(!r||r.status!=='pending')return;await updateDoc(doc(db,'secRequests',rid),{status:'rejected',note:($('#dcN').value.trim()).slice(0,150),decidedAt:Date.now(),decidedBy:S.user.email});A.close();toast('Declined')})
});

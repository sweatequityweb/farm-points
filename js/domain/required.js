import {S} from "../state.js";
import {$,toast} from "../util.js";
/* REQUIRED FIELDS. Admin can switch each one off in Settings. A key is ON unless config/program.req[key] === false.
   To make a new field required: add it to REQ_FIELDS, then call isReq('key') where the form is submitted.
   Firestore rules (firestore.rules) repeat the checks for logNote, workNote and guestNames. */
const REQ_FIELDS=[
 {k:'logNote',label:'Clock-out: “What did you work on?”',hint:'Households must describe their work before submitting a log.'},
 {k:'workNote',label:'Farm map: “What did you do on this bed?”',hint:'Households must describe their work when adding it to a bed.'},
 {k:'guestNames',label:'Clock-out: names of guests',hint:'If guests are added, their names must be written.'}
];
const isReq=k=>(S.cfg.req||{})[k]!==false;
const needNote=v=>String(v||'').trim().length>=3;
/* Marks a field red, shows the message under it (element id + "Err") and moves the cursor there. */
function flag(id,msg){const el=$('#'+id),m=$('#'+id+'Err');
  if(el){el.classList.add('bad');el.focus();el.oninput=()=>{el.classList.remove('bad');const e=$('#'+id+'Err');if(e)e.hidden=true}}
  if(m){m.textContent=msg;m.hidden=false}else toast(msg)}
export {REQ_FIELDS,flag,isReq,needNote};

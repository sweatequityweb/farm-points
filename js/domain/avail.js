import {S} from "../state.js";
import {db,doc,updateDoc} from "../firebase.js";
/* A household's usual days follow its most recent APPROVED work logs (day of week + morning/afternoon).
   A manual edit wins only until a newer approved log arrives (h.availManualAt). Turn off in Settings -> Schedule. */
const DN=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'],ORD=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
const slotOfLog=a=>{const d=new Date(a.timeIn);return isNaN(d)?null:DN[d.getDay()]+'-'+(d.getHours()<12?'AM':'PM')};
const sortSlots=s=>[...s].sort((a,b)=>ORD.indexOf(a.slice(0,3))-ORD.indexOf(b.slice(0,3))||a.slice(4).localeCompare(b.slice(4)));
function fromLogs(id){const n=Math.max(1,S.cfg.autoAvailLogs||4),
  L=S.att.filter(a=>a.hhId===id&&a.status==='approved'&&a.kind!=='buyout'&&slotOfLog(a)).sort((a,b)=>a.timeIn<b.timeIn?1:-1).slice(0,n);
  return L.length?{slots:sortSlots(new Set(L.map(slotOfLog))),latest:Date.parse(L[0].timeIn)||0}:null}
function effAvail(id){const h=S.hh[id]||{},a=S.cfg.autoAvail===false?null:fromLogs(id);
  if(a&&!((h.availManualAt||0)>a.latest))return{slots:a.slots,auto:true,n:Math.max(1,S.cfg.autoAvailLogs||4)};
  return{slots:h.availability||[],auto:false}}
const same=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));
/* Admin's browser saves the result into the household so podmates see it too (only admin may write households). */
async function autoAvailSync(){if(S.role!=='admin'||S.cfg.autoAvail===false||!S._attOk)return;
  for(const id of Object.keys(S.hh)){const e=effAvail(id);if(e.auto&&!same(S.hh[id].availability||[],e.slots))await updateDoc(doc(db,'households',id),{availability:e.slots,availAuto:true})}}
export {autoAvailSync,effAvail,sortSlots};

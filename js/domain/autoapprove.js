import {S} from "../state.js";
import {db,doc,updateDoc} from "../firebase.js";
import {guestBonus} from "./points.js";
import {inYear,isStaff} from "../util.js";
/* Optional (Settings -> Automatic approvals). Approves only clean logs after a waiting time so people can still review them first:
   2+ hours, inside the program year, not auto-closed, and no other approved work day for that household that date. Everything else stays for a person. */
async function autoApproveLogs(){const c=S.cfg;if(!c.autoApproveLogs||!isStaff()||!S._attOk)return;
  const wait=(c.autoApproveHours??24)*36e5,now=Date.now(),taken={};
  const P=S.att.filter(a=>a.status==='pending'&&a.kind!=='buyout'&&!a.byLeader&&!a.autoClosed&&(a.durationHours||0)>=2&&inYear(a)&&now-(Date.parse(a.timeOut)||now)>=wait).sort((a,b)=>a.timeIn<b.timeIn?-1:1);
  for(const a of P){const key=a.hhId+'|'+a.date;
    if(taken[key]||S.att.some(x=>x.id!==a.id&&x.hhId===a.hhId&&x.date===a.date&&x.status==='approved'&&x.points>0))continue;taken[key]=1;
    try{await updateDoc(doc(db,'attendance',a.id),{status:'approved',points:c.pointsPerDay+guestBonus(a),approvedBy:'Automatic',autoApproved:true})}catch(e){console.error(e);break}}}
export {autoApproveLogs};

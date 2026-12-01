import {S} from "../state.js";
/* ONE LOG PER HOUSEHOLD PER DAY.
   The log's document id is "<household>_<date>" (for example H16_2026-11-30). A repeated tap, a second parent, or a retry after a slow
   connection all try to write the same id, and the database refuses to overwrite it, so a duplicate can never be created.
   Only if staff VOID that day's log may the household log again (ids end in _2, _3, ...). A future auto-logger can retry safely for the same reason. */
const dayLog=(hh,date)=>S.att.find(x=>x.hhId===hh&&x.date===date&&x.status!=='voided'&&x.kind!=='buyout');
function logId(hh,date){const base=hh+'_'+date;if(!S.att.some(x=>x.id===base))return base;for(let n=2;n<=9;n++){const id=base+'_'+n;if(!S.att.some(x=>x.id===id))return id}return null}
const sameDayDup=a=>a.kind!=='buyout'&&a.status!=='voided'&&S.att.some(x=>x.id!==a.id&&x.hhId===a.hhId&&x.date===a.date&&x.status!=='voided'&&x.kind!=='buyout');
/* A guest may be credited to one household only: find other households that listed the same name on the same day. */
const names=s=>String(s||'').split(/[,;\n\/&]+|\s+and\s+/i).map(x=>x.trim().toLowerCase().replace(/\s+/g,' ')).filter(x=>x.length>1);
function guestClash(a){if(!(+a.guests>0)||!a.guestNames)return[];const mine=names(a.guestNames);
  return[...new Set(S.att.filter(x=>x.id!==a.id&&x.date===a.date&&x.hhId!==a.hhId&&x.status!=='voided'&&+x.guests>0&&names(x.guestNames).some(n=>mine.includes(n))).map(x=>x.hhId))]}
export {dayLog,guestClash,logId,sameDayDup};

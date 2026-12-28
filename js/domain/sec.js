import {S} from "../state.js";
import {inYear} from "../util.js";
import {ndt,pts,target} from "./points.js";
/* SEC (Sweat Equity Credit). 1 SEC = one verified block of at least 2 hours. Nothing is stored as a total: credits are counted from records each time,
   so they cannot drift and one proof can never count twice.
   FARM side   = approved farm work days of 2+ hours (the same logs that earn the 8 points). Buy-outs earn 0.
   SCHOLAR side = credits staff record after verifying an activity (secEntries), 1 per full 2 hours.
   Each side has its own yearly count, set by the household's SEC profile and its target type (the Committee's table):
                         farm   scholar   total
     Local  standard      15       8        23
     Local  adjusted      12       6        18
     OFW / away  standard  0      23        23
     OFW / away  adjusted  0      18        18
   Extra days beyond a count still earn points. A household with a farm count of 0 is exempt from farm work (days still earn points). */
const PROFILES={local:'Local household',ofw:'OFW parents',away:'Away-from-province scholar'};
/* The only scholar-side activities that earn SEC: [key, name, what proves it]. Report card, talent bonus, parental and retro points never earn SEC. */
const ACTS=[['tutoring','Peer tutoring','Signed by the tutee’s guardian or teacher'],['project','Senior Project or Program Business work','Tied to an approved milestone or output log'],['service','Community service or outreach event','Signed by the receiving organization head or a non-relative official'],['event','Organizing a community or school event','Prep and event hours only'],['workshop','Facilitating a skills workshop or youth sports clinic','Includes athletes coaching younger students'],['grounds','Groundskeeping, tournament logistics or steward work','Pre-approved tangible labor']];
const actName=k=>(ACTS.find(a=>a[0]===k)||[])[1]||k;
const secOn=()=>!!S.cfg.secOn;
/* Redemptions can be paused for a household (academic probation). Credits keep adding up; only spending stops. */
const secPaused=id=>{const p=(S.secProfs?S.secProfs[id]:S.mySecProf)||{};return!!(p.paused||p.bridgePaused)};
/* Scholar-site numbers copied by the admin's bridge (staff only): [{sid, hh, compA, paused, wEarned, wUsed, wLeft, year, at, syncedAt}] for one household. */
const bridgeRows=id=>Object.entries(S.secBridge||{}).filter(([k,r])=>r.hh===id).map(([k,r])=>({sid:k,...r})).sort((a,b)=>a.sid<b.sid?-1:1);
/* After the program year's last day, unused credits have expired and nothing more can be redeemed until the next year starts. */
const secClosed=()=>{const e=S.cfg.yearEnd;return!!e&&new Date().toISOString().slice(0,10)>e};
/* Term pools are kept per program year, so a new year never inherits last year's pool. */
const poolOf=()=>{const y=(S.cfg.secPool||{})[S.cfg.currentYear];return y&&typeof y==='object'?y:{}};
const adj=id=>S.hh[id]?.targetType==='adjusted';
const secProf=id=>{const p=(S.secProfs?S.secProfs[id]:S.mySecProf)?.profile;return PROFILES[p]?p:'local'};
const secFarmCap=id=>secProf(id)==='local'?(adj(id)?(+S.cfg.secCapAdj||12):(+S.cfg.secCapStd||15)):0;
const secSchCap=id=>secProf(id)==='local'?(adj(id)?6:8):(adj(id)?18:23);
const entriesOf=id=>(S.secEntries?S.secEntries.filter(e=>e.hhId===id):(S.mySecEntries||[])).filter(e=>e.status!=='voided'&&inYear(e)).sort((a,b)=>a.date<b.date?1:-1);
const qual=(id,upTo)=>S.att.filter(a=>a.hhId===id&&a.status==='approved'&&a.kind!=='buyout'&&inYear(a)&&(a.points||0)>0&&(!upTo||a.date<=upTo)).length;
const schBlocks=(id,upTo)=>entriesOf(id).filter(e=>!upTo||e.date<=upTo).reduce((q,e)=>q+(+e.blocks||0),0);
function secParts(id){const fd=qual(id),sb=schBlocks(id),fc=secFarmCap(id),sc=secSchCap(id),f=Math.min(fd,fc),s=Math.min(sb,sc);return{farm:f,farmDays:fd,farmCap:fc,sch:s,schBlocks:sb,schCap:sc,total:f+s,cap:fc+sc}}
const secEarned=id=>secParts(id).total,secCap=id=>secParts(id).cap,secDays=id=>qual(id);
/* ---- Term pools ----
   The admin sets, for each term, the TOTAL number of SEC that can be redeemed, decided outside the app from the funds actually approved.
   Redemptions count against it ("cash before promises"). No peso value is stored or shown anywhere. */
const secUpTo=(id,date)=>Math.min(qual(id,date),secFarmCap(id))+Math.min(schBlocks(id,date),secSchCap(id));
function secTerms(){const T=(S.cfg.terms||[]).filter(t=>t.end).slice().sort((a,b)=>a.end>b.end?1:-1),ids=Object.keys(S.hh),caps=ids.reduce((q,id)=>q+secCap(id),0),pool=poolOf();
  let prevEnd='',prevPct=0,today=new Date().toISOString().slice(0,10);
  return T.map(t=>{const pct=Math.min(100,Math.max(0,+t.pct||0)),r={name:t.name,start:prevEnd?ndt(prevEnd):(S.cfg.yearStart||''),end:t.end,
      earned:ids.reduce((q,id)=>q+secUpTo(id,t.end)-(prevEnd?secUpTo(id,prevEnd):0),0),expected:Math.round(caps*Math.max(0,pct-prevPct)/100),
      pool:pool[t.name]===undefined?null:+pool[t.name],used:termUsed(t.name),closed:t.end<today};prevEnd=t.end;prevPct=pct;return r})}
/* ---- Redeemable cards and requests (Phase 4) ----
   A household asks for a card; only the admin approves. Approved requests are the redemption ledger: available = earned - approved. No pesos. */
const secReqsOf=id=>(S.secReqs?S.secReqs.filter(r=>r.hhId===id):(S.mySecReqs||[])).filter(r=>inYear(r));
const sumCost=(L,st)=>L.filter(r=>r.status===st).reduce((q,r)=>q+(+r.cost||0),0);
const secUsed=id=>sumCost(secReqsOf(id),'approved'),secHeld=id=>sumCost(secReqsOf(id),'pending');
const secAvail=id=>Math.max(0,secEarned(id)-secUsed(id));
const curTerm=()=>{const T=secTerms();if(!T.length)return'';const t=new Date().toISOString().slice(0,10);return(T.find(x=>t>=x.start&&t<=x.end)||(t<T[0].start?T[0]:T[T.length-1])).name};
const cardsLive=()=>(S.secCards||[]).filter(c=>!c.year||c.year===(S.cfg.currentYear||''));
const cardsFor=()=>cardsLive().filter(c=>c.active&&(!c.term||c.term===curTerm())).sort((a,b)=>(a.cost-b.cost)||a.title.localeCompare(b.title));
const cntFor=(id,cid,sts)=>secReqsOf(id).filter(r=>r.cardId===cid&&sts.includes(r.status)).length;
/* Can this household request this card right now? {ok, why} */
function cardState(c,id){const left=c.qty>0?c.qty-(c.used||0):Infinity;
  if(secClosed())return{ok:false,why:'The program year has ended'};
  if(secPaused(id))return{ok:false,why:'Redemptions are paused for now. Please talk to the Farm Liaison.'};
  if(cntFor(id,c.id,['pending']))return{ok:false,why:'Requested. Waiting for the farm team.'};
  if(left<=0)return{ok:false,why:'All taken'};
  if(c.perHh>0&&cntFor(id,c.id,['pending','approved'])>=c.perHh)return{ok:false,why:'You reached the limit for this item'};
  const a=secAvail(id)-secHeld(id);if(a<c.cost)return{ok:false,why:`You need ${c.cost} credits (you have ${a} available)`};
  return{ok:true,why:'',left}}
/* Staff: total of approved requests attributed to a term, and what is left of that term's pool (null = pool not set). */
const termUsed=name=>(S.secReqs||[]).filter(r=>r.status==='approved'&&r.term===name&&inYear(r)).reduce((q,r)=>q+(+r.cost||0),0);
const poolLeft=name=>{const p=poolOf()[name];return p===undefined||p===null?null:+p-termUsed(name)};
/* Why an admin cannot approve this request right now, or '' if it is fine. Cash before promises: the term pool must cover it. */
function approveWhy(r,c){if(!c)return'That card no longer exists.';const a=secAvail(r.hhId);
  if(secClosed())return'The program year has ended.';
  if(secPaused(r.hhId))return'Redemptions are paused for this household.';
  if(a<r.cost)return`This household has only ${a} SEC available.`;
  if(c.qty>0&&(c.used||0)>=c.qty)return'All of this item are taken.';
  if(c.perHh>0&&cntFor(r.hhId,c.id,['approved'])>=c.perHh)return'This household reached the limit for this item.';
  const term=c.term||curTerm();if(!term)return'Add the program terms in Settings first.';
  const left=poolLeft(term);if(left===null)return`Set the SEC pool for ${term} first (Menu → SEC).`;
  if(left<r.cost)return`Only ${left} SEC left in the ${term} pool.`;return''}
/* Household updates: requests decided since the household last tapped OK (remembered on this device). */
const seenKey=()=>'secSeen_'+(S.user?.uid||'');
const secSeen=()=>{let l=0;try{l=+localStorage.getItem(seenKey())||0}catch(e){l=S._secSeen||0}return l};
const secDecided=()=>S.role==='parent'&&!S.preview?(S.mySecReqs||[]).filter(r=>(r.status==='approved'||r.status==='rejected')&&(r.decidedAt||0)>secSeen()):[];
/* ---- Surplus farm work (Option B: CEM escrow top-up) ----
   Farm points above the household's yearly goal (120 standard / 90 adjusted), up to the 300 recognition ceiling, are set aside as a Family CEM top-up.
   They unlock only once a scholar in the household has reached 500 points in the Point System. That total lives on the scholar site, so the admin types it in.
   The app tracks points and who is eligible only. Paying it out is funded outside the app from surplus farm sales, after the feeding allotment. */
const compAOf=id=>{const m={...(((S.secProfs?S.secProfs[id]:S.mySecProf)||{}).compA||{})};bridgeRows(id).forEach(r=>{m[r.sid]=r.compA});return m};
function secSurplus(id){const p=pts(id),t=+target(S.hh[id])||0,ceil=+S.cfg.recCeiling||300,min=+S.cfg.secTopUpMin||500,comp=compAOf(id),top=Object.values(comp).reduce((q,v)=>Math.max(q,+v||0),0);
  return{pts:p,target:t,ceil,min,surplus:Math.max(0,Math.min(p,ceil)-t),best:top,unlocked:top>=min}}
/* Year-end summary rows (staff). Unused credits expire when the year ends, so "expiring" is what is still available. */
function secYearRows(){const hh=Object.keys(S.hh).sort().map(id=>{const P=secParts(id),h=S.hh[id];return{'Household ID':id,Name:h.name||'',Profile:PROFILES[secProf(id)],'Target type':h.targetType==='adjusted'?'Adjusted':'Standard','Farm credits':P.farm,'Farm count':P.farmCap,'Scholar credits':P.sch,'Scholar count':P.schCap,'Total earned':P.total,'Total count':P.cap,Used:secUsed(id),'Unused (expire at year end)':secAvail(id),'Redemptions paused':secPaused(id)?'Yes':'','Surplus farm points':secSurplus(id).surplus,'Top-up unlocked':secSurplus(id).surplus&&secSurplus(id).unlocked?'Yes':''}});
  const red=(S.secReqs||[]).filter(r=>r.status==='approved'&&inYear(r)).sort((a,b)=>(a.decidedAt||0)-(b.decidedAt||0)).map(r=>({Date:r.date,'Household ID':r.hhId,Item:r.card,SEC:r.cost,Term:r.term||'','Approved by':r.decidedBy||''}));
  const sch=(S.secEntries||[]).filter(e=>e.status!=='voided'&&inYear(e)).sort((a,b)=>a.date<b.date?-1:1).map(e=>({Date:e.date,'Household ID':e.hhId,Scholar:e.scholar||'',Activity:actName(e.type),Hours:e.hours,SEC:e.blocks,Note:e.note||'','Recorded by':e.by||''}));
  return{hh,red,sch}}
export {ACTS,PROFILES,actName,approveWhy,bridgeRows,compAOf,poolOf,secSurplus,secClosed,secPaused,secYearRows,cardState,cardsFor,cardsLive,curTerm,entriesOf,poolLeft,secAvail,secCap,secDays,secDecided,secEarned,secHeld,secOn,secParts,secProf,secReqsOf,secSeen,secTerms,secUsed,seenKey,termUsed};

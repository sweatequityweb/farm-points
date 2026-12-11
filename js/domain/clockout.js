import {S} from "../state.js";
import {pad,ymd} from "../util.js";
import {isReq,needNote} from "./required.js";
import {REL,kasamaPool} from "./family.js";
/* CLOCK-OUT WIZARD: data and rules (no HTML here).
   Pages are listed in STEPS. To add a page: add an object to STEPS (id, short, title, sub, render in views/clockout.js, validate here).
   To add something INSIDE a page (for example the farm-map bed picker on the "work" page), call:
       registerClockSection('work', { id:'beds', render:(d)=>html, validate:(d)=>null|{id,msg} })
   and have it fill d.beds (a list of bed ids such as ['A3','D7']). d.beds is already saved on every log as `beds`.
   registerClockHook('afterSubmit', (log)=>...) runs after a log is saved (for example to add plotWork entries for those beds). */
const MIN_H=2,MAX_H=16;
const DEFAULT_TAGS=['Planting','Weeding','Watering','Harvesting','Compost & soil','Animal care','Nursery','Repairs','Grounds','Kitchen','Records'];
const TAG_EMOJI={'Planting':'🌱','Weeding':'🌿','Watering':'💧','Harvesting':'🧺','Compost & soil':'🪱','Animal care':'🐔','Nursery':'🪴','Repairs':'🔨','Grounds':'🏡','Kitchen':'🍳','Records':'📝'};
const workTags=()=>Array.isArray(S.cfg.workTags)&&S.cfg.workTags.length?S.cfg.workTags:DEFAULT_TAGS;
const tagEmoji=t=>TAG_EMOJI[t]||'🌾';
const canEditTimes=()=>S.cfg.clockEdit!==false;
const hm=d=>pad(d.getHours())+':'+pad(d.getMinutes());
const at=(day,t)=>new Date(day+'T'+t+':00');
const STEPS=[
 {id:'time',short:'Time',title:'Check your time',sub:'Fix it if it is not right.'},
 {id:'kasama',short:'Kasama',title:'Who was with you?',sub:'Kasama are the people who worked with you.'},
 {id:'work',short:'Work',title:'What did you do?',sub:'Pick all that apply.'}
];
const SECTIONS={},HOOKS={};
const registerClockSection=(step,s)=>{(SECTIONS[step]=SECTIONS[step]||[]).push(s)};
const registerClockHook=(name,fn)=>{(HOOKS[name]=HOOKS[name]||[]).push(fn)};
const sectionsFor=step=>SECTIONS[step]||[];
const runHooks=async(name,arg)=>{for(const f of HOOKS[name]||[]){try{await f(arg)}catch(e){console.error(e)}}};
function newDraft(){const tin=new Date(S.profile.activeClockIn),now=new Date(),day=ymd(tin),same=ymd(now)===day,tout=same?now:at(day,'23:59'),inT=hm(tin),outT=hm(tout);
  return{step:0,day,tin,tout,inT,outT,origIn:inT,origOut:outT,okShort:false,ask:false,alone:true,kasama:[{f:'',l:'',r:''}],fam:[],showTyped:false,tags:[],otherOn:false,other:'',beds:[]}}
/* Untouched times keep their exact original moments (the real clock-in and the moment Clock out was pressed). Once either is edited, both become clean whole minutes. */
const adjusted=d=>d.inT!==d.origIn||d.outT!==d.origOut;
function span(d){const exact=!adjusted(d),i=exact?d.tin:at(d.day,d.inT),o=exact?d.tout:at(d.day,d.outT);return{i,o,hours:(o-i)/36e5}}
/* Kasama = family members the parent tapped (saved with their relationship and member id) + anyone typed in (relationship optional). */
const kasamaClean=d=>{if(d.alone)return[];const pool=kasamaPool();
  const fam=d.fam.map(id=>pool.find(m=>m.id===id)).filter(Boolean).map(m=>{const o={f:String(m.f||'').slice(0,30),l:String(m.l||'').slice(0,30)};if(m.r)o.r=m.r;o.m=m.id;return o});
  const typed=d.kasama.map(k=>{const o={f:String(k.f||'').trim().slice(0,20),l:String(k.l||'').trim().slice(0,20)};if(k.r&&REL.includes(k.r))o.r=k.r;return o}).filter(k=>k.f||k.l);
  return[...fam,...typed]};
const tagsOrdered=d=>[...workTags().filter(t=>d.tags.includes(t)),...d.tags.filter(t=>!workTags().includes(t))];
const noteOf=d=>[...tagsOrdered(d),d.otherOn?String(d.other||'').trim():''].filter(Boolean).join(', ').slice(0,300);
const estimate=d=>{const {hours}=span(d);return hours>=MIN_H?(S.cfg.pointsPerDay||8)+kasamaClean(d).length*(S.cfg.guestPoints||2):0};
/* Each validator returns null, or {id,msg}: id is the field whose "<id>Err" element shows the message. */
const VALIDATE={
 time(d){const {i,o,hours}=span(d);if(isNaN(i)||isNaN(o))return{id:'coTime',msg:'Please set both times.'};
  if(o<=i)return{id:'coTime',msg:'Clock out must be later than clock in.'};
  if(o>new Date(Date.now()+60000))return{id:'coTime',msg:'Clock out cannot be in the future.'};
  if(hours>MAX_H)return{id:'coTime',msg:'That is more than '+MAX_H+' hours. Please check the times.'};return null},
 kasama(d){if(d.alone)return null;const need2=isReq('guestNames'),pool=kasamaPool(),nFam=d.fam.filter(id=>pool.some(m=>m.id===id)).length;const rows=d.kasama.filter(k=>String(k.f||'').trim()||String(k.l||'').trim());
  if(!rows.length)return nFam||!isReq('guestNames')?null:{id:'coK',msg:pool.length?'Tap who was with you, or choose “I worked alone”.':'Add the name of each kasama, or choose “I worked alone”.'};
  for(const k of rows){if(String(k.f||'').trim().length<2)return{id:'coK',msg:'Please write the first name of each kasama.'};if(need2&&String(k.l||'').trim().length<2)return{id:'coK',msg:'Please write the last name too.'}}return null},
 work(d){if(d.otherOn&&!String(d.other||'').trim())return{id:'coW',msg:'Please write what you did under “Other”, or turn it off.'};
  if(isReq('logNote')&&!needNote(noteOf(d)))return{id:'coW',msg:'Please pick at least one, or choose Other and write what you did.'};
  for(const s of sectionsFor('work')){const e=s.validate&&s.validate(d);if(e)return e}return null}
};
function buildLog(d){const {i,o,hours}=span(d),k=kasamaClean(d);
  return{date:d.day,timeIn:i.toISOString(),timeOut:o.toISOString(),durationHours:Math.round(hours*100)/100,note:noteOf(d),tags:tagsOrdered(d).slice(0,12),guests:k.length,guestNames:k.map(x=>(x.f+' '+x.l).trim()).join(', ').slice(0,400),kasama:k,beds:[...d.beds].slice(0,12),adj:adjusted(d)}}
export {MIN_H,STEPS,VALIDATE,adjusted,at,buildLog,canEditTimes,estimate,hm,kasamaClean,newDraft,noteOf,registerClockHook,registerClockSection,runHooks,sectionsFor,span,tagEmoji,workTags};

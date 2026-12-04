import {S} from "../state.js";
import {isStaff} from "../util.js";
/* FARM MAP: data layer.
   Shapes are generated below on a clean grid (equal sizes and gaps inside each block, columns centred).
   Everything an admin can edit (label, block, claimable, colour, crops, notes) lives in Firestore farmmap/layout and is merged on top.
   To make shapes editable later, store x/y/w/h (and shape/rx) in that same per-plot map: they already override these defaults.
   Work entries live in plotWork (see below). */
const DEFAULT_COLOR='#89f266';
const GROUPS={F:'Main field',A:'Block A',R:'Round bed',B:'Block B',S:'Block S',D:'Block D'};
const SWATCHES=['#89f266','#b7e4a0','#fff176','#ffcc80','#ffab91','#90caf9','#ce93d8','#e0e0e0'];
const CLAIM_FILL={free:'#89f266',mine:'#ffd54f',worked:'#90caf9',locked:'#e0e0e0'};
const EMOJI={ampalaya:'🥒',kalabasa:'🎃',patola:'🥒',kamatis:'🍅','cherry tomato':'🍅',mustasa:'🥬',okra:'🌿',talong:'🍆',sitaw:'🫛',pechay:'🥬',kangkong:'🌿',sili:'🌶️',upo:'🥒',mais:'🌽',saging:'🍌',malunggay:'🌿',luya:'🫚',bawang:'🧄',sibuyas:'🧅',carrot:'🥕',lettuce:'🥬',corn:'🌽',tomato:'🍅',eggplant:'🍆',pepper:'🌶️',banana:'🍌',herbs:'🌿'};
const cropEmoji=n=>EMOJI[String(n).toLowerCase()]||'🌱';
function layout(){const P=[],add=(id,g,x,y,w,h,rx,shape='rect')=>P.push({id,g,shape,x,y,w,h,rx:rx??Math.round(Math.min(w,h)*.15)});let n=0;const a=(x,y,w,h)=>add('A'+(++n),'A',x,y,w,h);
  for(let c=0;c<4;c++)a(98+48*c,73,40,64);for(let c=0;c<2;c++)a(98+48*c,145,40,64);
  a(98,217,40,64);a(146,235,88,46);a(242,217,40,64);a(146,289,88,27);a(130,324,120,68);
  add('R1','R',160,408,60,60,30,'circle');
  for(let i=0;i<5;i++)add('B'+(i+1),'B',74+48*i,476,40,68);
  for(let i=0;i<5;i++)add('S'+(i+1),'S',104+36*i,552,28,188,12);
  for(let r=0;r<2;r++)for(let c=0;c<9;c++)add('D'+(r*9+c+1),'D',360+64*c,516+136*r,48,116,8);
  add('F1','F',324,60,632,428,10);return P}
const BASE=layout();
const doc_=()=>S.fm||{};
const fmSettings=()=>({showNames:true,scale:0,...(doc_().settings||{})});
const groups=()=>({...GROUPS,...(doc_().groups||{})});
const plots=()=>{const o=doc_().plots||{},ids=new Set(BASE.map(b=>b.id));
  return BASE.map(b=>({label:b.id,claimable:false,color:'',crops:[],notes:'',...b,...(o[b.id]||{})}))
    .concat(Object.entries(o).filter(([id,v])=>!ids.has(id)&&v&&v.w&&v.h).map(([id,v])=>({label:id,claimable:false,color:'',crops:[],notes:'',shape:'rect',rx:6,g:'A',...v,id})))};
const me=()=>S.profile?.householdId||'';
/* Work entries (soft ownership): plotWork/{plotId}__{hhId} = {plotId, hhId, name, note, at}. Many households can add work to one bed. */
const workList=id=>Object.values(S.work||{}).filter(w=>w.plotId===id).sort((a,b)=>(a.at||0)-(b.at||0));
const myWork=id=>workList(id).find(w=>w.hhId===me());
const numeric=(a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true});
const myBeds=()=>[...new Set(Object.values(S.work||{}).filter(w=>w.hhId===me()).map(w=>w.plotId))].sort(numeric);
const nameOf=w=>(!fmSettings().showNames&&w.hhId!==me()&&!isStaff())?'A household':(w.name||w.hhId);
const status=p=>{const L=workList(p.id);return L.some(w=>w.hhId===me())?'mine':L.length?'worked':(p.claimable?'free':'locked')};
const workedBy=p=>{const L=workList(p.id).map(nameOf);return L.length>2?L.slice(0,2).join(', ')+' +'+(L.length-2):L.join(', ')};
const ink=hex=>{const m=/^#?([0-9a-f]{6})$/i.exec(hex||'');if(!m)return'#1b3b1b';const n=parseInt(m[1],16),l=(.299*(n>>16)+.587*((n>>8)&255)+.114*(n&255))/255;return l>.6?'#1b3b1b':'#ffffff'};
function bounds(P){const x0=Math.min(...P.map(p=>p.x)),y0=Math.min(...P.map(p=>p.y)),x1=Math.max(...P.map(p=>p.x+p.w)),y1=Math.max(...P.map(p=>p.y+p.h)),pad=20;return{x:x0-pad,y:y0-pad,w:x1-x0+2*pad,h:y1-y0+2*pad}}
function sizeText(p){const s=+fmSettings().scale;if(!s)return'';return p.shape==='circle'?(p.w*s).toFixed(1)+' m across':(p.w*s).toFixed(1)+' × '+(p.h*s).toFixed(1)+' m  ('+(p.w*p.h*s*s).toFixed(1)+' m²)'}
export {BASE,CLAIM_FILL,DEFAULT_COLOR,GROUPS,SWATCHES,bounds,cropEmoji,fmSettings,groups,ink,me,myBeds,myWork,nameOf,plots,sizeText,status,workList,workedBy};

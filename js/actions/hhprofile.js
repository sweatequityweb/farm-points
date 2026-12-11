import {A,S} from "../state.js";
import {$} from "../util.js";
import {hhHead,hhListHtml} from "../views/hhlist.js";
import {cardHtml} from "../views/hhprofile.js";
/* Staff: open a household profile, search the list, print the household card. All staff-only (guarded in main.js). */
Object.assign(A,{
 hhProfile:id=>{if(!S.hh[id])return;S.hhp=id;S.tab='hhp';A.r();window.scrollTo(0,0)},
 /* Only the list is redrawn, so the cursor stays in the search box while typing. */
 hhSearch:q=>{S.hq=String(q||'').slice(0,60);const l=$('#hhl'),h=$('#hhc');if(!l)return;const r=hhListHtml();l.innerHTML=r.html;if(h)h.textContent=hhHead(r.n,r.total)},
 /* One printable page: the browser's print window lets you choose "Save as PDF". The card exists only while printing. */
 hhCard:id=>{if(!S.hh[id])return;const old=document.title;let el=$('#pcard');if(!el){el=document.createElement('div');el.id='pcard';document.body.appendChild(el)}
   el.innerHTML=cardHtml(id);document.title='Household '+id+' '+(S.hh[id].name||'');
   window.addEventListener('afterprint',()=>{document.title=old;const e=$('#pcard');if(e)e.remove()},{once:true});setTimeout(()=>window.print(),60)}
});

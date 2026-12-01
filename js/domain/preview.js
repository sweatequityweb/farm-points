import {S} from "../state.js";
import {esc} from "../util.js";
import {hhName} from "./points.js";
import {buildSummary} from "./summary.js";
import {calcStats} from "./farm.js";
import {ic} from "../ui/icons.js";
/* "View as member": staff see exactly what a household sees. Nothing is saved (util.guard blocks writes while S.preview is set).
   The member screens read parent-only state, so it is rebuilt here from the staff data on every render. */
function derivePreview(){const id=S.preview,h=S.hh[id]||{};
  S.podHh=Object.fromEntries(Object.entries(S.hh).filter(([,x])=>h.pod&&x.pod===h.pod));
  S.myContact=(S.contacts||{})[id]||null;S.myShare=null;S.podShares={};S.myChange=null;S.myPp=null;S._ppReady=S._ctReady=S._shReady=true;
  S.sum={...buildSummary(),updatedAt:Date.now()};S.fstats=calcStats();S.podAtt=[]}
const previewBar=()=>`<span>${ic('eye',20)} Previewing <b>${esc(hhName(S.preview))}</b> (${esc(S.preview)})</span><button onclick="A.exitPreview()">Exit preview</button>`;
export {derivePreview,previewBar};

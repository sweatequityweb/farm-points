import {S} from "../state.js";
import {pan} from "../ui/icons.js";
import {REQ_FIELDS,isReq} from "../domain/required.js";
function reqPanel(){const on=REQ_FIELDS.filter(f=>isReq(f.k)).length;
  return pan('req','Required fields',on+' of '+REQ_FIELDS.length+' required',`<p class="mut">Choose what households must fill in before they can submit. Turn a switch off to make that field optional.</p>${REQ_FIELDS.map(f=>`<label class="row" style="color:var(--txt);font-size:15px;flex-wrap:nowrap;align-items:flex-start;margin-top:12px"><input id="rq_${f.k}" type="checkbox" ${isReq(f.k)?'checked':''} style="width:24px;min-height:24px;flex:none;margin-top:2px"><span><b>${f.label}</b><br><span class="mut">${f.hint}</span></span></label>`).join('')}<div style="margin-top:14px"><button onclick="A.saveReq()">Save</button></div>`)}
export {reqPanel};

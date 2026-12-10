import {S} from "../state.js";
import {esc} from "../util.js";
import {canEditTimes,workTags} from "../domain/clockout.js";
import {pan} from "../ui/icons.js";
import {REQ_FIELDS,isReq} from "../domain/required.js";
function reqPanel(){const on=REQ_FIELDS.filter(f=>isReq(f.k)).length;
  return pan('req','Required fields',on+' of '+REQ_FIELDS.length+' required',`<p class="mut">Choose what households must fill in before they can submit. Turn a switch off to make that field optional.</p>${REQ_FIELDS.map(f=>`<label class="row" style="color:var(--txt);font-size:15px;flex-wrap:nowrap;align-items:flex-start;margin-top:12px"><input id="rq_${f.k}" type="checkbox" ${isReq(f.k)?'checked':''} style="width:24px;min-height:24px;flex:none;margin-top:2px"><span><b>${f.label}</b><br><span class="mut">${f.hint}</span></span></label>`).join('')}<div style="margin-top:14px"><button onclick="A.saveReq()">Save</button></div>`)}
function clockOptsPanel(){return pan('copts','Clock-out options',canEditTimes()?'Times can be adjusted':'Times locked',`<label class="row" style="color:var(--txt);font-size:15px;flex-wrap:nowrap;align-items:flex-start"><input id="co_edit" type="checkbox" ${canEditTimes()?'checked':''} style="width:24px;min-height:24px;flex:none;margin-top:2px"><span><b>Let households adjust their clock-in and clock-out times</b><br><span class="mut">Adjusted logs are marked “Times adjusted” for whoever approves them.</span></span></label>
  <label for="co_tags">Work categories (separate with commas)</label><input id="co_tags" value="${esc(workTags().join(', '))}"><p class="mut" style="margin:6px 0 0">These are the buttons households tap on the last page. “Other” is always there.</p>
  <div class="row" style="gap:8px;margin-top:14px"><button onclick="A.saveClockOpts()">Save</button><button class="ghost" onclick="A.resetClockTags()">Use default categories</button></div>`)}
export {clockOptsPanel,reqPanel};

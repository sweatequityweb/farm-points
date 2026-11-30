import {S} from "../state.js";
import {pan} from "../ui/icons.js";
import {KEYS} from "../domain/privacy.js";
const sw=(id,on,label,hint='')=>`<label class="swrow" for="${id}"><span><b>${label}</b>${hint?`<span class="mut" style="display:block;font-weight:400">${hint}</span>`:''}</span><input id="${id}" type="checkbox" class="swi" ${on?'checked':''}></label>`;
function autoPanel(){const c=S.cfg;return pan('auto','Automatic approvals',[c.autoLink,c.autoHhChange,c.autoApproveLogs].filter(Boolean).length+' on',`<p class="mut">Everything here is off by default. Turn on only what you are comfortable with.</p>
  ${sw('alk',c.autoLink,'Accept account linking automatically','Anyone who signs in with Google and picks a household is linked at once. They can then see that household’s data, so only turn this on if you trust who has the link.')}
  ${sw('ahc',c.autoHhChange,'Accept household changes automatically','Linked members can switch household themselves with no approval.')}
  ${sw('aal',c.autoApproveLogs,'Approve clean work logs automatically','Only logs of 2+ hours inside the program year that were not auto-closed and are not a second log that day. They are marked “Auto-approved” in History. Runs while the Admin or Liaison has the app open.')}
  <label for="aah">Wait this many hours before auto-approving</label><input id="aah" type="number" min="0" max="168" inputmode="numeric" value="${c.autoApproveHours??24}">
  <div style="margin-top:14px"><button onclick="A.saveAuto()">Save</button></div>`)}
function privPanel(){const d=S.cfg.shareDefaults||{},id={num:'pdn',email:'pde',msg:'pdm',pts:'pdp'};
  return pan('priv','Pod privacy defaults',KEYS.filter(([k])=>d[k]).length+' shown',`<p class="mut">What podmates see when a household has not chosen yet. Each household can still switch every item on or off for itself.</p>
  ${KEYS.map(([k,l])=>sw(id[k],!!d[k],l,d[k]?'Shown to the pod by default':'Hidden by default')).join('')}
  <div style="margin-top:14px"><button onclick="A.savePrivacyDefaults()">Save</button></div>`)}
function availPanel(){const c=S.cfg;return pan('avail','Schedule from approved logs',c.autoAvail===false?'Off':'On',`<p class="mut">A household’s usual days and morning or afternoon slot follow its latest approved work logs. A manual change in the household stays until a newer approved log arrives.</p>
  ${sw('aav',c.autoAvail!==false,'Adjust usual days from approved logs')}
  <label for="aan">Use the last this many approved logs</label><input id="aan" type="number" min="1" max="12" inputmode="numeric" value="${c.autoAvailLogs||4}">
  <div style="margin-top:14px"><button onclick="A.saveAvailCfg()">Save</button></div>`)}
export {autoPanel,availPanel,privPanel};

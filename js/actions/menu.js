import {A,S} from "../state.js";
import {$,esc,isStaff} from "../util.js";
import {open_} from "../ui/render.js";
import {natCmp} from "../domain/pods.js";
import {applyPrefs,setPref} from "../domain/prefs.js";
Object.assign(A,{
 menuGo:p=>{S.menuPage=p;A.r();window.scrollTo(0,0)},
 setTextSize:k=>{setPref('fs',k);applyPrefs();A.r()},
 signOutAsk:()=>open_(`<h2>Sign out?</h2><p style="font-size:17px;margin:0 0 16px">You will need to sign in again next time.</p><div class="row" style="gap:10px"><button class="red" style="flex:1" onclick="A.close();A.exitPreview();A.logout()">Sign out</button><button class="ghost" style="flex:1" onclick="A.close()">Stay signed in</button></div>`),
 previewPick:()=>{const ids=Object.keys(S.hh).sort(natCmp);
   open_(`<h2>View as member</h2><p class="mut">See the app exactly as a household sees it. Nothing you do there is saved.</p><label for="pvH">Household</label><select id="pvH">${ids.map(i=>`<option value="${esc(i)}">${esc(i)} · ${esc(S.hh[i].name||'')}</option>`).join('')}</select><div class="row" style="gap:10px;margin-top:14px"><button style="flex:1" onclick="A.previewAs(document.querySelector('#pvH').value)">Start preview</button><button class="ghost" style="flex:1" onclick="A.close()">Cancel</button></div>`)},
 previewAs:id=>{if(!isStaff()||!S.hh[id])return;S._real={role:S.role,profile:S.profile,tab:S.tab};S.preview=id;S.role='parent';S.profile={status:'active',householdId:id,role:'parent',email:'preview'};S.ptab='home';S.menuPage='';A.close();A.r();window.scrollTo(0,0)},
 exitPreview:()=>{const r=S._real;if(!r)return;S.preview=null;S.role=r.role;S.profile=r.profile;S.tab=r.tab;S._real=null;A.r();window.scrollTo(0,0)}
});

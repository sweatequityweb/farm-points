import {HDEST,cap1,cropList,cropsCat} from "../domain/farm.js";
import {natCmp,runBatch} from "../domain/pods.js";
import {r2} from "../domain/points.js";
import {addDoc,collection,db,deleteDoc,doc,setDoc,writeBatch} from "../firebase.js";
import {A,S} from "../state.js";
import {open_} from "../ui/render.js";
import {$,esc,guard,isStaff,toast,ymd} from "../util.js";
Object.assign(A,{
 harvestModal(){open_(`<h2>Record a harvest</h2><label>Date</label><input id="hD" type="date" value="${ymd(new Date())}"><label>Crop</label><input id="hC" list="crops" placeholder="e.g. Okra" autocomplete="off"><datalist id="crops">${cropList().map(c=>`<option value="${esc(c)}">`).join('')}</datalist>
  <div class="row" style="flex-wrap:nowrap"><div class="grow" style="min-width:0"><label>Amount</label><input id="hQ" type="number" step="0.01" inputmode="decimal"></div><div style="width:120px;flex:none"><label>Unit</label><select id="hU"><option value="kg">kg</option><option value="pcs">pieces</option><option value="bundle">bundles</option></select></div></div>
  <label>Where it went</label><select id="hW">${Object.entries(HDEST).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><label>Credit a household (optional)</label><select id="hH"><option value="">None</option>${Object.keys(S.hh).sort(natCmp).map(i=>`<option value="${i}">${i} \u00b7 ${esc(S.hh[i].name)}</option>`).join('')}</select>
  <label>Notes (optional)</label><input id="hN" placeholder="e.g. first picking from Plot 3"><div class="row" style="margin-top:14px"><button onclick="A.saveHarvest()">Save</button><button class="ghost" onclick="A.close()">Cancel</button></div>`)},
 saveHarvest:guard(async()=>{const crop=cap1($('#hC').value),qty=+$('#hQ').value;if(!crop)return toast('Add the crop');if(!(qty>0))return toast('Add the amount');
  await addDoc(collection(db,'harvests'),{date:$('#hD').value||ymd(new Date()),crop:crop.slice(0,40),qty:r2(qty),unit:$('#hU').value,dest:$('#hW').value,hhId:$('#hH').value,note:$('#hN').value.trim().slice(0,150),by:S.user.email,createdAt:Date.now()});
  S._pushPending=true;A.close();toast('Harvest recorded')}),
 delHarvest:guard(async id=>{if(!confirm('Delete this harvest entry?'))return;S._pushPending=true;await deleteDoc(doc(db,'harvests',id))}),
});
Object.assign(A,{
 step:(id,d)=>{const i=$('#'+id),mn=+i.min||0,mx=+i.max||99;i.value=Math.min(mx,Math.max(mn,(parseInt(i.value)||mn)+d));A.pplHint()},
 pplHint:()=>{const n=Math.min(Math.max(parseInt($('#cg')?.value)||0,0),S.cfg.maxGuests),h=$('#cgh');if(h)h.textContent=n?n+(n===1?' guest':' guests')+' \u00b7 +'+n*S.cfg.guestPoints+' bonus points':'No guests'}
});
Object.assign(A,{
 addCrop:guard(async()=>{const c=cap1($('#nc').value).slice(0,30);if(!c)return toast('Type the crop name');if(cropsCat().some(x=>x.toLowerCase()===c.toLowerCase()))return toast('Already on the list');
  S.open.crops=true;await setDoc(doc(db,'config','program'),{crops:[...cropsCat(),c]},{merge:true});toast(c+' added')}),
 delCrop:guard(async i=>{const c=cropsCat()[i];if(!confirm('Remove '+c+' from the list? Past entries stay.'))return;S.open.crops=true;await setDoc(doc(db,'config','program'),{crops:cropsCat().filter((x,k)=>k!==i)},{merge:true})})
});

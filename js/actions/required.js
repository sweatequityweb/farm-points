import {A} from "../state.js";
import {$,guard,toast} from "../util.js";
import {db,deleteField,doc,setDoc} from "../firebase.js";
import {REQ_FIELDS} from "../domain/required.js";
Object.assign(A,{saveReq:guard(async()=>{const req={};REQ_FIELDS.forEach(f=>{req[f.k]=$('#rq_'+f.k).checked});
  await setDoc(doc(db,'config','program'),{req},{merge:true});toast('Required fields saved')}),
 saveClockOpts:guard(async()=>{const seen=new Set(),tags=$('#co_tags').value.split(',').map(s=>s.trim().slice(0,24)).filter(s=>s&&!seen.has(s.toLowerCase())&&seen.add(s.toLowerCase())).slice(0,16);
  await setDoc(doc(db,'config','program'),{clockEdit:$('#co_edit').checked,workTags:tags.length?tags:deleteField()},{merge:true});toast('Clock-out options saved')}),
 resetClockTags:guard(async()=>{await setDoc(doc(db,'config','program'),{workTags:deleteField()},{merge:true});toast('Default categories restored')})
});

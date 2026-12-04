import {A} from "../state.js";
import {$,guard,toast} from "../util.js";
import {db,doc,setDoc} from "../firebase.js";
import {REQ_FIELDS} from "../domain/required.js";
Object.assign(A,{saveReq:guard(async()=>{const req={};REQ_FIELDS.forEach(f=>{req[f.k]=$('#rq_'+f.k).checked});
  await setDoc(doc(db,'config','program'),{req},{merge:true});toast('Required fields saved')})});

import {S} from "../state.js";
import {db,doc,setDoc,updateDoc} from "../firebase.js";
import {pts} from "./points.js";
import {hhEmails,joinEmails} from "./family.js";
/* Per-field sharing with the pod. The member's choice is c.vis[key]; if they never chose, the admin default (S.cfg.shareDefaults) applies.
   Podmates can only ever read the "shares" document, which holds just the fields that are switched on. */
const KEYS=[['num','Phone number'],['email','Email'],['msg','Messenger'],['pts','Points']];
const dflt=k=>!!(S.cfg.shareDefaults||{})[k];
function effVis(k){const c=S.myContact||{},v=c.vis?.[k];if(v!==undefined)return!!v;
  if(c.shared===true&&(k==='num'||k==='email'))return true;
  if(k==='pts'&&!c.vis&&S.myPp?.shown===true)return true;return dflt(k)}
/* Accepts m.me/name, messenger.com/t/name, facebook.com/..., fb.com/... (with or without https). Returns '' when it is not one of those. */
function cleanMessenger(u){u=String(u||'').trim();if(!u)return'';if(!/^https?:\/\//i.test(u))u='https://'+u.replace(/^\/+/,'');u=u.replace(/^http:/i,'https:');
  return/^https:\/\/(www\.)?(m\.me|messenger\.com|facebook\.com|fb\.com|fb\.me)\/\S{1,120}$/i.test(u)?u:''}
async function syncShare(){if(S.role!=='parent'||S.profile?.status!=='active'||!S._ppReady||!S._ctReady||!S._shReady||!S._cfgOk)return;
  const id=S.profile.householdId,h=S.hh[id]||{},pod=h.pod;if(!pod)return;
  const c=S.myContact||{},ph=c.contactNumber||h.contactNumber||'',em=joinEmails(hhEmails(id)),want={pod:String(pod)};
  if(ph&&effVis('num'))want.contactNumber=ph;if(em&&effVis('email'))want.masterEmail=em;if(c.messenger&&effVis('msg'))want.messenger=c.messenger;
  const cur=S.myShare||{},k=Object.keys(want);
  if(k.length!==Object.keys(cur).length||!k.every(x=>cur[x]===want[x]))await setDoc(doc(db,'shares',id),want);
  const wp=effVis('pts'),p=pts(id);
  if(!S.myPp)await setDoc(doc(db,'podpoints',id),{pod:String(pod),shown:wp,points:p});
  else if(S.myPp.shown!==wp||S.myPp.points!==p)await updateDoc(doc(db,'podpoints',id),{shown:wp,points:p})}
export {KEYS,cleanMessenger,dflt,effVis,syncShare};

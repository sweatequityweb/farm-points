import {A,S} from "../state.js";
import {collection,db,doc,getAuth,getFirestore,initializeApp,onSnapshot,signInWithEmailAndPassword,signOut,writeBatch} from "../firebase.js";
import {scholarFirebaseConfig} from "../config.js";
import {render} from "../ui/render.js";
import {secProf} from "../domain/sec.js";
/* SCHOLAR-SITE BRIDGE (admin only).
   The scholar site keeps a numbers-only summary per scholar in its own `bridge` collection (Point System total, paused yes/no, Activity Credit wallet).
   The admin is the same account on both sites, so this page signs in to the scholar project too (a second Firebase app named "scholar"), watches that collection live,
   and copies changes into this project's `secBridge` (so the Liaison sees them too) and into each household's `bridgePaused` flag.
   The password is kept in memory only and never saved. Firebase remembers the second sign-in on this browser, so it reconnects by itself next time. */
const KEYS=['hh','compA','paused','wEarned','wUsed','wLeft','year'];
let pw='',app2=null,auth2=null,db2=null,unsub=null,last=null;
const rememberPw=p=>{pw=p||''};
const setSt=(state,extra={})=>{S.bridge={state,...extra};render()};
function open2(){if(!app2){app2=initializeApp(scholarFirebaseConfig,'scholar');auth2=getAuth(app2);db2=getFirestore(app2)}}
async function connect(password){
  if(S.role!=='admin'||S.preview||!S.user)return;
  setSt('connecting');
  try{open2();if(auth2.authStateReady)await auth2.authStateReady();
    if(!auth2.currentUser){const p=password||pw;if(!p)return setSt('needpw');await signInWithEmailAndPassword(auth2,S.user.email,p);pw=''}
  }catch(e){const bad=/invalid|wrong|password|credential|user-not-found/i.test((e&&e.code)||'');return setSt(bad?'needpw':'error',{msg:bad?'That password did not work for the scholar site.':'Could not reach the scholar site. Check your connection.'})}
  if(unsub)unsub();
  unsub=onSnapshot(collection(db2,'bridge'),s=>{last=s.docs.map(d=>({id:d.id,...d.data()}));apply(last);S.bridge={state:'on'};render()},
    ()=>setSt('error',{msg:'The scholar site refused the read. Publish its updated rules (the `bridge` block).'}))}
/* Copy what changed. Only writes when a value differs, so it never loops. */
function apply(rows){if(!rows||S.secBridge===null||!S.secProfs||S.role!=='admin')return;
  const fresh=rows.filter(r=>S.hh[r.hh]&&KEYS.every(k=>r[k]!==undefined)).filter(r=>{const c=S.secBridge[r.id];return!c||KEYS.some(k=>c[k]!==r[k])});
  const ops=fresh.map(r=>['b',r]);
  const byHh={};rows.forEach(r=>{if(S.hh[r.hh])byHh[r.hh]=byHh[r.hh]||!!r.paused});
  Object.entries(byHh).forEach(([h,p])=>{if(p!==!!(S.secProfs[h]||{}).bridgePaused)ops.push(['p',h,p])});
  for(let i=0;i<ops.length;i+=200){const b=writeBatch(db);ops.slice(i,i+200).forEach(o=>{
      if(o[0]==='b'){const r=o[1];b.set(doc(db,'secBridge',r.id),{hh:r.hh,compA:r.compA,paused:!!r.paused,wEarned:r.wEarned,wUsed:r.wUsed,wLeft:r.wLeft,year:r.year,at:r.at||0,syncedAt:Date.now()})}
      else b.set(doc(db,'secProfiles',o[1]),{profile:secProf(o[1]),bridgePaused:o[2]},{merge:true})});
    b.commit().catch(()=>{})}}
function stop(){if(unsub)unsub();unsub=null;last=null;pw='';S.bridge={state:'off'};if(auth2){try{signOut(auth2)}catch(e){}}}
Object.assign(A,{bridgeAuto:()=>connect(),bridgeReapply:()=>{if(last)apply(last)},bridgeStop:stop});
export {connect,rememberPw,stop};

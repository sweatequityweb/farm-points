import {S} from "../state.js";
import {esc} from "../util.js";
import {REL,fullName,kasamaPool} from "../domain/family.js";
import {MIN_H,STEPS,adjusted,canEditTimes,estimate,kasamaClean,sectionsFor,span,tagEmoji,workTags} from "../domain/clockout.js";
/* CLOCK-OUT WIZARD: pages. Edit text and layout here. */
const fmtDay=day=>new Date(day+'T12:00:00').toLocaleDateString('en-PH',{weekday:'long',month:'long',day:'numeric'});
const hrText=h=>{const m=Math.max(0,Math.round(h*60));return Math.floor(m/60)+' h '+String(m%60).padStart(2,'0')+' m'};
const t12=t=>{const[h,m]=t.split(':').map(Number);return(h%12||12)+':'+String(m).padStart(2,'0')+(h<12?' AM':' PM')};
const timeCtl=(k,label,val,ro)=>`<div class="tm"><div class="tml">${label}</div><div class="tmc">${ro?'':`<button type="button" class="tmb" aria-label="${label}: 15 minutes earlier" onclick="A.coTime('${k}',-15)">−15</button>`}<input id="co${k}" class="tmi" type="time" value="${val}"${ro?' readonly':''} aria-label="${label}" onchange="A.coRefresh()">${ro?'':`<button type="button" class="tmb" aria-label="${label}: 15 minutes later" onclick="A.coTime('${k}',15)">+15</button>`}</div></div>`;
function stepTime(d){const {hours}=span(d),ro=!canEditTimes(),short=hours>0&&hours<MIN_H;
  return`<p class="mut" style="margin:0 0 10px">${fmtDay(d.day)}</p>${timeCtl('In','Clock in',d.inT,ro)}${timeCtl('Out','Clock out',d.outT,ro)}
  <div class="tot"><span>Total time</span><b>${hours>0?hrText(hours):'—'}</b></div>
  ${short&&!d.ask?`<div class="warnc" role="alert"><b>Under ${MIN_H} hours</b><p>This log will earn <b>0 points</b>. A work day needs at least ${MIN_H} hours.</p></div>`:''}
  <p id="coTimeErr" class="ferr" hidden></p>
  ${adjusted(d)?`<p class="mut" style="margin:10px 0 0">You changed the times. Your approver will see that they were adjusted. <button type="button" class="text" style="min-height:36px;padding:0 4px" onclick="A.coResetTimes()">Use the original times</button></p>`:''}`}
function stepKasama(d){const gp=S.cfg.guestPoints||2,max=S.cfg.maxGuests||5,n=kasamaClean(d).length,pool=kasamaPool(),typedShown=!pool.length||d.showTyped||d.kasama.some(k=>k.f||k.l),total=d.fam.length+d.kasama.length;
  const famBlock=pool.length?`<p class="mut" style="margin:0 0 8px">Tap everyone who was with you.</p><div class="tags" role="group" aria-label="Your family">${pool.map(m=>{const on=d.fam.includes(m.id);return`<button type="button" class="tagc${on?' on':''}" aria-pressed="${on}" onclick="A.coFam('${esc(m.id)}')">${esc(fullName(m))}${m.r?` <small style="font-weight:400">· ${esc(m.r)}</small>`:''}</button>`}).join('')}</div>`:'';
  const typed=typedShown?`<p class="mut" style="margin:${pool.length?'14px':'0'} 0 8px">${pool.length?'Someone else? Add their name. They must <b>not be in another household</b> of this program.':'Kasama: people who are <b>not in another household</b> of this program (relatives living elsewhere, friends, neighbors, invited experts). One person can be credited to one household only.'}</p>
  ${d.kasama.map((k,i)=>`<div class="kr"><span class="kn">${i+1}.</span><input data-k="${i}f" placeholder="First name" maxlength="20" autocomplete="off" aria-label="Kasama ${i+1} first name" value="${esc(k.f)}"><input data-k="${i}l" placeholder="Last name" maxlength="20" autocomplete="off" aria-label="Kasama ${i+1} last name" value="${esc(k.l)}">${d.kasama.length>1?`<button type="button" class="kx" aria-label="Remove kasama ${i+1}" onclick="A.coKDel(${i})">×</button>`:''}</div><div class="kr kr2"><span class="kn"></span><select data-k="${i}r" aria-label="Kasama ${i+1} relationship (optional)"><option value="">How are they related? (optional)</option>${REL.map(r=>`<option${k.r===r?' selected':''}>${esc(r)}</option>`).join('')}</select></div>`).join('')}
  <p id="coKErr" class="ferr" hidden></p>${total<max?`<button type="button" class="ghost" style="width:100%;margin-top:6px" onclick="A.coKAdd()">+ Add another kasama</button>`:`<p class="mut">You can add up to ${max}.</p>`}`
   :`<p id="coKErr" class="ferr" hidden></p><button type="button" class="ghost" style="width:100%;margin-top:10px" onclick="A.coTyped()">+ Someone not on my list</button>`;
  return`<div class="opts" role="radiogroup" aria-label="Did you have kasama?"><button type="button" role="radio" aria-checked="${d.alone}" class="opt${d.alone?' on':''}" onclick="A.coAlone(true)"><b>I worked alone</b><small>No kasama</small></button><button type="button" role="radio" aria-checked="${!d.alone}" class="opt${d.alone?'':' on'}" onclick="A.coAlone(false)"><b>I had kasama</b><small>+${gp} points each</small></button></div>
  ${d.alone?'':`<div class="kas">${famBlock}${typed}
  ${n?`<p class="mut" style="margin:10px 0 0;text-align:center"><b>${n}</b> kasama · +${n*gp} points</p>`:''}</div>`}`}
function summary(d){const {hours}=span(d),k=kasamaClean(d).length,est=estimate(d);
  return`<div class="sumcard"><div>🕗 ${t12(d.inT)} – ${t12(d.outT)} <span class="mut">(${hrText(hours)})</span></div><div>👥 ${k?'With '+k+' kasama':'Worked alone'}</div><div>⭐ About <b>${est}</b> point${est===1?'':'s'} once approved</div></div>`}
function stepWork(d){const tags=workTags();
  return`<div class="tags" role="group" aria-label="What you did">${tags.map((t,i)=>`<button type="button" class="tagc${d.tags.includes(t)?' on':''}" aria-pressed="${d.tags.includes(t)}" onclick="A.coTag(${i})">${tagEmoji(t)} ${esc(t)}</button>`).join('')}<button type="button" class="tagc${d.otherOn?' on':''}" aria-pressed="${d.otherOn}" onclick="A.coOther()">✏️ Other</button></div>
  ${d.otherOn?`<label for="coOther">Other: please specify</label><input id="coOther" maxlength="80" placeholder="e.g. Fixed the fence" value="${esc(d.other)}">`:''}<p id="coWErr" class="ferr" hidden></p>
  ${sectionsFor('work').map(s=>s.render(d)).join('')}${summary(d)}`}
const BODY={time:stepTime,kasama:stepKasama,work:stepWork};
function footer(d){const last=d.step===STEPS.length-1;
  if(d.ask)return`<div class="warnc" role="alert" style="margin-top:14px"><b>Continue with 0 points?</b><p>This log is under ${MIN_H} hours, so it will earn <b>0 points</b>. You can change the time instead.</p></div><div class="row" style="gap:8px;margin-top:10px"><button class="ghost" style="flex:1" onclick="A.coShortFix()">Change the time</button><button style="flex:1" onclick="A.coShortOk()">Yes, continue</button></div>`;
  return`<div class="row" style="gap:8px;margin-top:16px">${d.step>0?`<button class="ghost" onclick="A.coBack()">Back</button>`:''}${last?`<button style="flex:1" onclick="FX.play('burst',this);A.clockOut()">Submit for approval</button>`:`<button style="flex:1" onclick="A.coNext()">Next</button>`}</div>`}
function wizardHtml(){const d=S._co,st=STEPS[d.step];
  return`<div class="wzbar" role="progressbar" aria-valuemin="1" aria-valuemax="${STEPS.length}" aria-valuenow="${d.step+1}" aria-label="Step ${d.step+1} of ${STEPS.length}">${STEPS.map((s,i)=>`<div class="wzs${i<d.step?' done':i===d.step?' on':''}"><i></i><span>${s.short}</span></div>`).join('')}</div>
  <div class="row sp" style="margin-top:12px"><h2 style="margin:0">${st.title}</h2><button class="text" onclick="A.close()">Cancel</button></div><p class="mut" style="margin:4px 0 14px">${st.sub}</p>${BODY[st.id](d)}${footer(d)}`}
export {wizardHtml};

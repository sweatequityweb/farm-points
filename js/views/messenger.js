import {S} from "../state.js";
import {$} from "../util.js";
import {open_} from "../ui/render.js";
/* "How do I find my Messenger link?" - four steps with simple drawings of the Messenger app on Android. */
const B='#0084ff',O='#ff7043',G='#e4e6eb';
const phone=b=>`<svg viewBox="0 0 220 290" width="100%" style="max-width:230px;display:block;margin:0 auto" role="img" aria-hidden="true"><rect x="8" y="4" width="204" height="282" rx="26" fill="#fff" stroke="#c4c8ce" stroke-width="3"/><rect x="86" y="13" width="48" height="6" rx="3" fill="${G}"/>${b}</svg>`;
const bar=(x,y,w,c=G)=>`<rect x="${x}" y="${y}" width="${w}" height="8" rx="4" fill="${c}"/>`;
const av=(x,y,r=14,c='#cfd8dc')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/><circle cx="${x}" cy="${y-r*.18}" r="${r*.34}" fill="#fff"/><path d="M${x-r*.62} ${y+r*.62}a${r*.62} ${r*.5} 0 0 1 ${r*1.24} 0z" fill="#fff"/>`;
const hl=(x,y,w,h,r=10)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="none" stroke="${O}" stroke-width="3"><animate attributeName="stroke-opacity" values="1;.25;1" dur="1.3s" repeatCount="indefinite"/></rect>`;
const tag=(x,y,n)=>`<circle cx="${x}" cy="${y}" r="11" fill="${O}"/><text x="${x}" y="${y+4}" text-anchor="middle" font-size="13" font-weight="700" fill="#fff">${n}</text>`;
const STEPS=[
 {t:'Open Messenger and tap your profile picture',d:'It is the round picture at the top left.',
  g:phone(`${av(34,46,14,B)}${bar(58,41,60,'#b0b8c0')}${bar(160,41,34)}${[84,124,164,204].map(y=>av(32,y,16)+bar(58,y-10,90,'#b0b8c0')+bar(58,y+4,120)).join('')}${hl(14,30,40,32,16)}${tag(64,34,1)}`)},
 {t:'Tap “Username” (or your name first)',d:'Look for the row that says Username. If Messenger asks you to create one, pick any name.',
  g:phone(`${av(110,70,26,B)}<rect x="70" y="106" width="80" height="9" rx="4.5" fill="#b0b8c0"/>${[136,176,216].map((y,i)=>`<rect x="26" y="${y}" width="168" height="30" rx="10" fill="#f3f4f6"/>${bar(40,y+11,i===0?70:90,'#b0b8c0')}`).join('')}${hl(22,132,176,38)}${tag(204,136,2)}`)},
 {t:'Tap “Copy link”',d:'Your link looks like m.me/yourname. Tapping Copy link saves it so you can paste it.',
  g:phone(`<text x="110" y="66" text-anchor="middle" font-size="13" font-weight="700" fill="#44474c">Username</text><rect x="30" y="86" width="160" height="40" rx="12" fill="#f3f4f6"/><text x="110" y="111" text-anchor="middle" font-size="14" fill="#1c1e21">m.me/yourname</text><rect x="46" y="150" width="128" height="40" rx="20" fill="${B}"/><text x="110" y="175" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">Copy link</text>${hl(42,146,136,48,24)}${tag(184,150,3)}`)},
 {t:'Come back here and paste it',d:'Tap the Messenger box, press and hold, then tap Paste. Then press Save.',
  g:phone(`<text x="110" y="52" text-anchor="middle" font-size="13" font-weight="700" fill="#44474c">My contact details</text><text x="30" y="84" font-size="11" fill="#65676b">Messenger link</text><rect x="26" y="92" width="168" height="36" rx="10" fill="#fff" stroke="#9aa0a6" stroke-width="2"/><text x="36" y="115" font-size="13" fill="#1c1e21">https://m.me/yourname</text><rect x="60" y="138" width="50" height="26" rx="8" fill="#37474f"/><text x="85" y="156" text-anchor="middle" font-size="12" fill="#fff">Paste</text><rect x="46" y="190" width="128" height="40" rx="20" fill="#2e7d32"/><text x="110" y="215" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">Save</text>${hl(22,88,176,44)}${tag(204,92,4)}`)}];
function howHtml(n){const s=STEPS[n-1];
  return`<div class="row sp"><h2 style="margin:0">Find my Messenger link</h2><button class="text" onclick="A.msgBack()">Close</button></div>
  <p class="mut" style="margin:6px 0 10px">Step ${n} of 4</p>${s.g}<h3 style="margin:14px 0 4px;font-size:19px">${s.t}</h3><p style="margin:0 0 12px">${s.d}</p>
  <div class="dots" aria-hidden="true">${STEPS.map((_,i)=>`<i class="${i+1===n?'on':''}"></i>`).join('')}</div>
  <div class="row" style="gap:8px;margin-top:12px">${n>1?`<button class="ghost" style="flex:1" onclick="A.msgHow(${n-1})">Back</button>`:''}<button style="flex:1" onclick="${n<4?`A.msgHow(${n+1})`:'A.msgBack()'}">${n<4?'Next':'Done'}</button></div>
  <p class="mut" style="margin:12px 0 0;font-size:13px">Menus can look a little different on each phone. If you cannot find it, open your Facebook profile, tap the three dots, and choose Copy link.</p>`}
const showHow=n=>{if($('#cN')){S._cdraft={n:$('#cN').value,e:$('#cE').value,m:$('#cM').value}}open_(howHtml(n))};
export {howHtml,showHow};

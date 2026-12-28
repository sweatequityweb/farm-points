import {S} from "../state.js";
import {$,esc} from "../util.js";
import {annUnread} from "../domain/announce.js";
import {ic} from "../ui/icons.js";
import {md} from "../ui/markdown.js";
import {famNagCard} from "./family.js";
import {secNoteCard} from "./seccards.js";
const when=ms=>new Date(ms).toLocaleDateString('en-PH',{month:'short',day:'numeric'})+' · '+new Date(ms).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'});
const EMO=['😊','🙏','👏','🎉','❤️','👍','🌱','🥬','🍅','🌽','🥕','🍆','🌻','☀️','🌧️','💧','🚜','🧺','📅','⏰','📢','✅','⚠️','📍'];
const annBody=a=>`<div class="md">${md(a.body)}</div>`;
const card=(a,prev,del)=>{const nw=(a.createdAt||0)>prev;return`<div class="card ann${nw?' new':''}"><div class="row sp"><b style="font-size:1.05em">${esc(a.title||'Announcement')}</b>${del?`<button class="text" style="min-height:40px" onclick="A.annDel('${a.id}')">Delete</button>`:''}</div><div class="mut">${esc(a.by||'')} · ${when(a.createdAt||0)}${nw?' · <b class="newtag">New</b>':''}</div>${annBody(a)}</div>`};
/* Parent "Notices" tab: opening it clears the pulsing number in the tab bar. */
function newsView(){const prev=S._annPrev??0,L=S.ann||[];
  $('#app').innerHTML=`${famNagCard()}${secNoteCard()}<div class="row sp" style="margin-bottom:10px"><h2 style="margin:0">Notices</h2></div>${L.length?L.map(a=>card(a,prev,false)).join(''):'<div class="card"><p class="mut" style="margin:0">No notices yet. Announcements from the farm will show up here.</p></div>'}`}
/* Latest announcement as a card on the parent home screen. */
function annPreview(){const a=(S.ann||[])[0];if(!a)return'';const n=annUnread();
  return`<div class="card annc" onclick="A.annOpen()" role="button" tabindex="0" onkeydown="if(event.key==='Enter')A.annOpen()"><div class="row sp"><h2 style="margin:0">${ic('campaign',22)} ${esc(a.title||'Announcement')}</h2>${n?`<span class="chip warn">${n} new</span>`:''}</div><div class="md clampbox">${md(a.body)}</div><div class="mut" style="margin-top:6px">${esc(a.by||'')} · ${when(a.createdAt||0)} · Tap to read all</div></div>`}
/* Staff: the Announce tab and the writing sheet. */
function annTab(){const prev=S._annPrev??0,L=S.ann||[];
  return`<div class="row sp" style="margin-bottom:12px"><h2 style="margin:0">Notices</h2><button onclick="A.annCompose()">+ Write announcement</button></div>${L.length?L.map(a=>card(a,prev,true)).join(''):`<div class="card"><p class="mut" style="margin:0">No announcements yet. Write one and every household sees it, with a pulsing red number on their Notices tab.</p></div>`}`}
const tb=(l,k,aria)=>`<button type="button" class="tbb" aria-label="${aria}" onclick="A.mdIns('${k}')">${l}</button>`;
function composeHtml(){return`<div class="row sp"><h2 style="margin:0">New announcement</h2><button class="text" onclick="A.close()">Cancel</button></div>
<label for="annT">Title (optional)</label><input id="annT" maxlength="60" placeholder="e.g. Harvest day this Saturday 🌽">
<label for="annB">Message</label><div class="tbar">${tb('<b>B</b>','b','Bold')}${tb('<i>I</i>','i','Italic')}${tb('Link','link','Add a link')}${tb('• List','list','Bulleted list')}</div>
<textarea id="annB" rows="6" maxlength="1500" oninput="A.annLive()" placeholder="Write your message. You can use **bold**, *italic*, [links](https://…) and emoji."></textarea>
<div class="emos" aria-label="Emoji">${EMO.map(e=>`<button type="button" aria-label="Insert ${e}" onclick="A.mdEmoji('${e}')">${e}</button>`).join('')}</div>
<label>How it will look</label><div id="annPv" class="md pv"><span class="mut">Your message appears here.</span></div>
<div class="row" style="gap:8px;margin-top:14px"><button style="flex:1" onclick="A.annPost()">Post to everyone</button></div>`}
export {annPreview,annTab,composeHtml,newsView};

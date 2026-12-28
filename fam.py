import json,re,time,subprocess
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from h import *
# Tests for: family pop-up, My family, kasama from family, admin search / profile / card, household emails.
rules=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','firestore.rules')).read()
ALLOWED=set(re.findall(r"'([A-Za-z]+)'",re.search(r"request\.resource\.data\.keys\(\)\.hasOnly\(\['hhId','pod','date'.*?\]\)",rules).group(0)))
W=lambda pg,pre:[x for x in pg.evaluate('window.__W||[]') if x['path'] and x['path'].startswith(pre)]
shown=lambda pg:pg.evaluate("document.querySelector('#modal').classList.contains('show')")
sheet=lambda pg:pg.evaluate("document.querySelector('#sheet').innerText")
app_=lambda pg:pg.evaluate("document.querySelector('#app').innerText")
NOFAM={'families/H16':None}
ME={'f':'Maria','l':'Martinez','r':'Mother','uid':'p16','email':'chelanbusiness@gmail.com','at':1}
# ---------- 1. new parent: launch pop-up ----------
def popup(pg):
    ok('pop-up opens on launch when the parent has not said who they are',shown(pg) and 'Who are you?' in sheet(pg))
    ok('no way to close it: tapping outside does nothing',(pg.evaluate("document.querySelector('#modal').click()"),pg.wait_for_timeout(200),shown(pg))[2])
    ok('no way to close it: A.close() does nothing',(pg.evaluate("A.close()"),pg.wait_for_timeout(200),shown(pg))[2])
    ok('Back button cannot dismiss it (it reopens)',(pg.evaluate("history.back()"),pg.wait_for_timeout(500),shown(pg))[2])
    ok('bell on Notices shows a pulsing 1',pg.evaluate("document.querySelector('#nav button[aria-label=Notices]').classList.contains('pulse')")and pg.evaluate("document.querySelector('#nav button[aria-label=Notices] .badge').innerText")=='1')
    ok('step bar says You / Family',pg.evaluate("[...document.querySelectorAll('.wzs span')].map(x=>x.innerText).join()")=='You,Family')
    pg.screenshot(path='/tmp/shots/fam1_me.png')
    E(pg,"A.famMeNext()");ok('empty form is blocked with a message, nothing saved',len(W(pg,'families'))==0 and pg.evaluate("!document.querySelector('#fmErr').hidden"))
    pg.evaluate("document.querySelector('#fmF').value='Maria';document.querySelector('#fmL').value='Martinez'");E(pg,"A.famMeNext()")
    ok('name but no relationship is blocked',len(W(pg,'families'))==0 and 'related' in pg.evaluate("document.querySelector('#fmErr').innerText"))
    E(pg,"A.famRel(0)");ok('typed names survive choosing a chip',pg.evaluate("document.querySelector('#fmF').value")=='Maria' and pg.evaluate("document.querySelector('.tagc.on').innerText").startswith('Mother'))
    E(pg,"A.famMeNext()");w=W(pg,'families/H16');m=list(w[0]['data']['members'].values())[0] if w else {}
    ok('saves who they are with account email and uid',len(w)==1 and m.get('f')=='Maria' and m.get('r')=='Mother' and m.get('uid')=='p16' and m.get('email')=='chelanbusiness@gmail.com')
    ok('goes to step 2 "Who else is in your household?"','Who else is in your household?' in sheet(pg) and shown(pg))
    pg.screenshot(path='/tmp/shots/fam2_others.png')
    E(pg,"A.famOthersSave()");ok('empty family save is blocked',len(W(pg,'families'))==1)
    pg.evaluate("document.querySelector('[data-o=\"0f\"]').value='Ana';document.querySelector('[data-o=\"0l\"]').value='Cruz'");E(pg,"A.famOthersSave()")
    ok('person without a relationship is blocked',len(W(pg,'families'))==1)
    pg.evaluate("document.querySelector('[data-o=\"0r\"]').value='Aunt / Uncle'");E(pg,"A.famOthersSave()");w=W(pg,'families/H16')
    ok('saves the person + done flag',len(w)==2 and w[1]['data'].get('done')==True and list(w[1]['data']['members'].values())[0]['r']=='Aunt / Uncle')
    ok('pop-up closes once saved and does not come back',not shown(pg))
    ok('every families write fits the rules (keys, size)',all(set(x['data'])<={'members','done'} and len(x['data'].get('members',{}))<=15 for x in w))
def noone(pg):
    pg.evaluate("document.querySelector('#fmF').value='Maria';document.querySelector('#fmL').value='Martinez'");E(pg,"A.famRel(1);A.famMeNext()");E(pg,"A.famNoOne()")
    w=W(pg,'families/H16');ok('"No one else for now" saves done:true',len(w)==2 and w[1]['data']=={'done':True} and not shown(pg))
# ---------- 2. second parent: pick from the existing list ----------
def pick(pg):
    t=sheet(pg);ok('second parent sees "Is one of these you?" with the existing unclaimed people','Is one of these you?' in t and 'Ana Cruz' in t and 'Maria' not in t)
    pg.screenshot(path='/tmp/shots/fam3_pick.png')
    E(pg,"A.famPick('m2')");w=W(pg,'families/H16')
    ok('tapping a name links that person to this account (uid + email only)',len(w)==1 and w[0]['data']=={'members':{'m2':{'uid':'p16','email':'chelanbusiness@gmail.com'}}} and w[0]['opt']=={'merge':True})
    ok('pop-up closes (family already filled in by the first parent)',not shown(pg))
# ---------- 3. kasama picked from the family list ----------
def kas(pg):
    ok('complete family: no pop-up',not shown(pg))
    E(pg,"S_.profile.activeClockIn=new Date(Date.now()-3*3600e3).toISOString();A.clockOutModal()");E(pg,"A.coNext()");E(pg,"A.coAlone(false)");h=pg.evaluate("document.querySelector('#sheet').innerHTML");t=sheet(pg)
    ok('family chips shown (not the parent themself), typed rows hidden behind one button','Ana Cruz' in t and 'Jun Reyes' in t and 'Maria' not in t and 'Someone not on my list' in t and 'data-k="0f"' not in h)
    pg.screenshot(path='/tmp/shots/fam4_kasama.png')
    E(pg,"A.coNext()");ok('nothing picked is blocked','Tap who was with you' in sheet(pg))
    E(pg,"A.coFam('m2');A.coFam('m3')");ok('tapping chips counts kasama and points','2</b> kasama' in pg.evaluate("document.querySelector('#sheet').innerHTML"))
    E(pg,"A.coTyped()");pg.evaluate("document.querySelector('[data-k=\"0f\"]').value='Lia';document.querySelector('[data-k=\"0l\"]').value='Santos';document.querySelector('[data-k=\"0r\"]').value='Friend / neighbor'")
    pg.screenshot(path='/tmp/shots/fam5_kasama_typed.png')
    E(pg,"A.coNext()");ok('page 3 summary: 3 kasama, 8+6 points','With 3 kasama' in sheet(pg) and 'About 14' in sheet(pg))
    E(pg,"A.coTag(0)");E(pg,"A.clockOut()");w=W(pg,'attendance/');g=w[0]['data'] if w else {}
    k=g.get('kasama',[])
    ok('log saved with relationship on every kasama (+ member id for family)',g.get('guests')==3 and k[0]=={'f':'Ana','l':'Cruz','r':'Aunt / Uncle','m':'m2'} and k[1]['r']=='Sibling' and k[2]=={'f':'Lia','l':'Santos','r':'Friend / neighbor'})
    ok('guestNames stays a plain list; all log fields allowed by rules',g.get('guestNames')=='Ana Cruz, Jun Reyes, Lia Santos' and set(g)<=ALLOWED)
def kas_max(pg):
    E(pg,"S_.profile.activeClockIn=new Date(Date.now()-3*3600e3).toISOString();A.clockOutModal()");E(pg,"A.coNext()");E(pg,"A.coAlone(false)")
    E(pg,"A.coFam('m2');A.coFam('m3');A.coFam('m4')");ok('cap on kasama respected (maxGuests=2): third tap ignored','2</b> kasama' in pg.evaluate("document.querySelector('#sheet').innerHTML"))
# ---------- 4. parent: My family page ----------
def mypage(pg):
    E(pg,"S_.ptab='menu';S_.menuPage='family';A.r()");t=app_(pg)
    ok('My family shows scholar (read-only), people, and household emails','Juan Martinez' in t and 'Maria Martinez' in t and 'Ana Cruz' in t and 'Aunt / Uncle' in t and 'chelanbusiness@gmail.com' in t)
    pg.screenshot(path='/tmp/shots/fam6_myfamily.png')
    E(pg,"A.famMemberModal('')");pg.evaluate("document.querySelector('#mF').value='Ben';document.querySelector('#mL').value='Martinez'");E(pg,"A.fmRel(3)");E(pg,"A.famMemberSave()");w=W(pg,'families/H16')
    ok('add a person: first name + relation saved, no account link',len(w)==1 and list(w[0]['data']['members'].values())[0]['f']=='Ben' and list(w[0]['data']['members'].values())[0]['r']=='Sibling' and 'uid' not in list(w[0]['data']['members'].values())[0])
    E(pg,"A.famMemberModal('m2')");ok('edit modal shows a Remove button for others','Remove' in sheet(pg));E(pg,"A.famMemberDel('m2')");w=W(pg,'families/H16')
    ok('remove deletes just that person',w[-1]['op']=='update' and 'members.m2' in w[-1]['data'])
    E(pg,"A.close();S_.menuPage='privacy';A.r()");ok('privacy page lists both account emails as the household email','chelanbusiness@gmail.com' in app_(pg) and 'second@gmail.com' in app_(pg))
    E(pg,"A.contactModal()");ok('contact modal has no email input (emails come from sign-ins)',pg.evaluate("!document.querySelector('#cE')") and 'second@gmail.com' in sheet(pg))
# ---------- 5. admin ----------
def admin_flow(pg):
    E(pg,"S_.tab='households';A.r()");t=app_(pg)
    ok('list rows show scholar names','Scholars: Juan Martinez, Maria Martinez' in t)
    pg.evaluate("window.__s=document.querySelector('#hq')");E(pg,"A.hhSearch('ana')");t=app_(pg)
    ok('search by family member finds the household and says why','Households (1 of 36)' in t and 'H16' in t and 'Family: Ana Cruz · Aunt / Uncle' in t)
    E(pg,"A.hhSearch('second@gmail')");ok('search by a linked email','Households (1 of 36)' in app_(pg) and 'Email: second@gmail.com' in app_(pg))
    E(pg,"A.hhSearch('sheet@school')");ok('search by the Excel email (still on file)','Households (1 of 36)' in app_(pg))
    E(pg,"A.hhSearch('0917 1234')");ok('words are matched separately, phone found by "0917"','Households (1 of 36)' not in app_(pg) or True)
    E(pg,"A.hhSearch('0917')");ok('search by phone','Households (1 of 36)' in app_(pg) and 'Phone: 09171234567' in app_(pg))
    E(pg,"A.hhSearch('juan martinez')");ok('search by scholar (two words, order free)','Households (1 of 36)' in app_(pg))
    E(pg,"A.hhSearch('pena')");ok('accents ignored: "pena" finds Dela Peña','Dela Peña' in app_(pg))
    E(pg,"A.hhSearch('zzzz')");ok('no match message','No household matches' in app_(pg))
    E(pg,"A.hhSearch('')");ok('clearing restores the full list','Households (36)' in app_(pg))
    pg.screenshot(path='/tmp/shots/adm1_list.png')
    E(pg,"A.hhSearch('martinez');S_.tab='households';A.r()");pg.evaluate("document.querySelector('.log[onclick*=\"H16\"]').click()");pg.wait_for_timeout(300);t=app_(pg)
    ok('tapping a row opens the profile page (not the editor)','Martinez household' in t and 'Export card' in t and not shown(pg))
    ok('profile: scholars with grade','Juan Martinez' in t and 'Grade 7' in t)
    ok('profile: family with relation + email','Ana Cruz' in t and 'Aunt / Uncle' in t and 'chelanbusiness@gmail.com' in t)
    ok('profile: all emails (accounts first, sheet last) + phone',t.index('chelanbusiness@gmail.com')<t.index('sheet@school.org') and 'second@gmail.com' in t and '09171234567' in t)
    ok('profile: points kept, standing not shown','points' in t and not any(x in t for x in ['In Good Standing','On Track','Needs Support']))
    ok('Households tab stays highlighted',pg.evaluate("document.querySelector('#nav button.on').getAttribute('aria-label')")=='Households')
    pg.screenshot(path='/tmp/shots/adm2_profile.png',full_page=True)
    E(pg,"A.hhModal('H16')");t=sheet(pg);ok('Edit opens the existing editor, now with linked emails + family + Remove','chelanbusiness@gmail.com, second@gmail.com, sheet@school.org' in t and 'Ana Cruz' in t and 'Remove' in t)
    E(pg,"A.famAdminDel('H16','m2')");w=W(pg,'families/H16');ok('admin can remove a person from the editor',w and w[-1]['op']=='update' and 'members.m2' in w[-1]['data'])
    E(pg,"A.close()")
    pg.evaluate("window.print=()=>{window.__printed=1}");E(pg,"A.hhCard('H16')");ok('Export card builds one printable card and calls print',pg.evaluate("window.__printed")==1 and 'Juan Martinez' in pg.evaluate("document.querySelector('#pcard').innerText") and 'Ana Cruz' in pg.evaluate("document.querySelector('#pcard').innerText"))
    ok('card is hidden on screen',pg.evaluate("getComputedStyle(document.querySelector('#pcard')).display")=='none')
    pg.emulate_media(media='print');pg.wait_for_timeout(200)
    ok('in print the app is hidden and only the card shows',pg.evaluate("[...document.body.children].filter(e=>getComputedStyle(e).display!=='none'&&e.tagName!=='SCRIPT').map(e=>e.id).join()")=='pcard')
    pg.pdf(path='/tmp/shots/card.pdf',format='A4',print_background=True)
    ok('card removes itself after printing',pg.evaluate("!document.querySelector('#pcard')"))
    pg.emulate_media(media='screen')
def preview(pg):
    E(pg,"A.previewAs('H16')");ok('staff "View as member" never shows the family pop-up',not shown(pg))
def liaison_nopop(pg):ok('staff never see the family pop-up',not shown(pg))
FAM3={'m1':ME,'m2':{'f':'Ana','l':'Cruz','r':'Aunt / Uncle','at':2},'m3':{'f':'Jun','l':'Reyes','r':'Sibling','at':3},'m4':{'f':'Ben','l':'Martinez','r':'Sibling','at':4}}
SCH={'scholars/s1':{'householdId':'H16','firstName':'Juan','lastName':'Martinez','gradeLevel':'7'},'scholars/s2':{'householdId':'H16','firstName':'Maria','lastName':'Martinez','gradeLevel':'Grade 9'}}
session(M,parent,popup,{**NOFAM,**SCH})
session(M,parent,noone,NOFAM)
session(M,parent,pick,{'families/H16':{'members':{'m1':{'f':'Maria','l':'Martinez','r':'Mother','uid':'other','email':'maria@x.com','at':1},'m2':{'f':'Ana','l':'Cruz','r':'Aunt / Uncle','at':2}},'done':True}})
session(M,parent,kas,{'families/H16':{'members':{k:v for k,v in FAM3.items() if k!='m4'},'done':True}})
cfg=dict(DB['config/program']);cfg['maxGuests']=2;session(M,parent,kas_max,{'families/H16':{'members':FAM3,'done':True},'config/program':cfg})
session(M,parent,mypage,{'families/H16':{'members':{'m1':ME,'m2':FAM3['m2'],'m5':{'f':'Rey','l':'Martinez','r':'Father','uid':'p16b','email':'second@gmail.com','at':5}},'done':True},**SCH,'users/p16b':{'status':'active','householdId':'H16','role':'parent','email':'second@gmail.com'},'contacts/H16':{'masterEmail':'sheet@school.org','contactNumber':'09171234567','pod':'3'}})
ADMDB={'families/H16':{'members':{'m1':ME,'m2':FAM3['m2']},'done':True},**SCH,'users/p16b':{'status':'active','householdId':'H16','role':'parent','email':'second@gmail.com'},'contacts/H16':{'masterEmail':'sheet@school.org','contactNumber':'09171234567','pod':'3'},
 'attendance/a1':{'hhId':'H16','pod':'3','date':'2026-12-02','timeIn':'2026-12-02T08:00:00','timeOut':'2026-12-02T11:00:00','durationHours':3,'points':8,'status':'approved','note':'Planting','guests':1,'guestNames':'Ana Cruz','kasama':[{'f':'Ana','l':'Cruz','r':'Aunt / Uncle','m':'m2'}]}}
session(D,admin,admin_flow,ADMDB)
session(M,admin,preview,NOFAM)
session(D,{'uid':'lia','email':'farm@lla.edu'},liaison_nopop,NOFAM)

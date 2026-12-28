import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from h import *
# Phase 1 SEC: derived farm credits, switch, parent + admin screens.
sheet=lambda pg:pg.evaluate("document.querySelector('#sheet').innerText")
app_=lambda pg:pg.evaluate("document.querySelector('#app').innerText")
def log(i,**o):
    d={'hhId':'H16','pod':'3','date':f'2026-10-{i:02d}','timeIn':f'2026-10-{i:02d}T08:00:00','timeOut':f'2026-10-{i:02d}T11:00:00','durationHours':3,'points':8,'status':'approved'};d.update(o);return f'attendance/s{i}',d
def logs(n,**extra):return dict(log(i+1) for i in range(n))|extra
ON={**DB['config/program'],'secOn':True}
OFFDB=logs(3)
def off(pg):
    ok('switch off: no SEC line on Home','SEC credits' not in pg.evaluate("document.querySelector('#app').innerText"))
    E(pg,"S_.ptab='menu';S_.menuPage=null;A.r()");ok('switch off: no My SEC row in Menu','My SEC' not in pg.evaluate("document.querySelector('#app').innerText"))
def on(pg):
    t=pg.evaluate("document.querySelector('#app').innerText");ok('Home shows "SEC credits: 3 of 23" (15 farm + 8 scholar) (pending, buy-out and under-2h logs not counted)','SEC credits: 3 of 23' in t)
    pg.screenshot(path='/tmp/shots/sec1_home.png')
    E(pg,"S_.ptab='menu';S_.menuPage=null;A.r()");ok('Menu has My SEC credits','My SEC credits' in pg.evaluate("document.querySelector('#app').innerText"))
    E(pg,"S_.menuPage='sec';A.r()");t=pg.evaluate("document.querySelector('#app').innerText")
    ok('My SEC page: count, explanation, expiry, what-for','3' in t and 'of 23 this year' in t and 'Farm work' in t and 'Scholar activities' in t and 'at least 2 hours earns 1 credit' in t and 'expire on' in t and 'What can I use them for?' in t)
    pg.screenshot(path='/tmp/shots/sec2_page.png')
def capped(pg):
    ok('adjusted household: farm caps at 12 (12+6=18)','SEC credits: 12 of 18' in pg.evaluate("document.querySelector('#app').innerText"))
    E(pg,"S_.ptab='menu';S_.menuPage='sec';A.r()");ok('page says the 2 extra days still earn points','2 extra work days' in pg.evaluate("document.querySelector('#app').innerText"))
def adm(pg):
    E(pg,"S_.tab='more';A.r()");ok('admin Menu has an SEC tile','SEC' in pg.evaluate("document.querySelector('#app').innerText"))
    E(pg,"S_.tab='sec';A.r()");t=pg.evaluate("document.querySelector('#app').innerText")
    ok('SEC page: switch (off), totals, by-household list','Show SEC to households' in t and 'Off: households do not see SEC yet.' in t and '3\ncredits earned' in t.replace(' \n','\n') or ('credits earned' in t and 'H16' in t))
    ok('H16 row shows 3 / 23','3 / 23' in t)
    pg.screenshot(path='/tmp/shots/sec3_admin.png',full_page=True)
    E(pg,"A.secToggle(true)");w=[x for x in pg.evaluate('window.__W||[]') if x['path']=='config/program' and 'secOn' in x['data']]
    ok('switch writes only secOn (merge)',len(w)==1 and w[0]['data']=={'secOn':True} and w[0]['opt']=={'merge':True})
    E(pg,"A.hhProfile('H16')");ok('household profile shows SEC credits (with a link to the SEC sheet)','SEC credits: 3 of 23' in pg.evaluate("document.querySelector('#app').innerText"))
    pg.evaluate("window.print=()=>{}");E(pg,"A.hhCard('H16')");ok('household card includes SEC credits','SEC credits' in pg.evaluate("document.querySelector('#pcard').innerText"))
def liaison(pg):
    E(pg,"S_.tab='sec';A.r()");ok('liaison sees the switch but cannot change it',pg.evaluate("document.querySelector('#secOn').disabled"))
    E(pg,"A.secToggle(true)");ok('liaison call is blocked, nothing written',not [x for x in pg.evaluate('window.__W||[]') if x['path']=='config/program'])
junk={'attendance/p1':log(20)[1]|{'status':'pending'},'attendance/b1':log(21)[1]|{'kind':'buyout','points':0},'attendance/u1':log(22)[1]|{'durationHours':1.5,'points':0}}
session(M,parent,off,{**OFFDB})
session(M,parent,on,{'config/program':ON,**logs(3),**junk})
session(M,parent,capped,{'config/program':ON,'households/H16':{**DB['households/H16'],'targetType':'adjusted'},**logs(14)})
session(D,admin,adm,{**logs(3),**junk})
session(D,{'uid':'lia','email':'farm@lla.edu'},liaison,{**logs(3)})
# ---------- Phase 2: term SEC pools ----------
JAN={'attendance/j1':log(1)[1]|{'date':'2027-01-12','timeIn':'2027-01-12T08:00:00','timeOut':'2027-01-12T11:00:00'}}
def pools(pg):
    E(pg,"S_.tab='sec';A.r()");t=pg.evaluate("document.querySelector('#app').innerText")
    ok('three term rows with dates','SEC for each term' in t and 'Term 1' in t and 'Term 2' in t and 'Term 3' in t and 'May 1' in t and 'Dec 15' in t and 'Dec 16' in t)
    ok('earned per term: 3 in Term 1, 1 in Term 2','3 earned' in t and '1 earned' in t and '0 earned' in t)
    ok('expected per term from caps x pace step (36 x 23 x 33% = 273; last 34% = 282)',t.count('about 273 expected')==2 and 'about 282 expected' in t)
    ok('no peso anywhere on the page','₱' not in t and 'peso' not in t.lower())
    pg.screenshot(path='/tmp/shots/sec4_pools.png',full_page=True)
    pg.evaluate("document.querySelector('#sp0').value='150';document.querySelector('#sp2').value='-5'");E(pg,"A.secSavePool()")
    ok('negative number is blocked, nothing written',not [x for x in pg.evaluate('window.__W||[]') if x['path']=='config/program' and 'secPool' in x['data']])
    pg.evaluate("document.querySelector('#sp2').value='100'");E(pg,"A.secSavePool()");w=[x for x in pg.evaluate('window.__W||[]') if x['path']=='config/program' and 'secPool' in x['data']]
    ok('saves under the current year; empty Term 2 is removed (not set)',len(w)==1 and w[0]['op']=='set' and w[0]['opt']=={'merge':True} and w[0]['data']=={'secPool':{'2026-2027':{'Term 1':150,'Term 2':'__DEL__','Term 3':100}}})
def pools_loaded(pg):
    E(pg,"S_.tab='sec';A.r()");ok('saved pools show in their boxes',pg.evaluate("[...document.querySelectorAll('[id^=sp]')].map(e=>e.value).join(',')")=='150,,100')
def pools_liaison(pg):
    E(pg,"S_.tab='sec';A.r()");ok('liaison sees pool boxes read-only and no Save button',pg.evaluate("[...document.querySelectorAll('[id^=sp]')].every(e=>e.disabled)")and 'Save' not in pg.evaluate("document.querySelector('#app').innerText"))
    E(pg,"A.secSavePool()");ok('liaison save is blocked',not [x for x in pg.evaluate('window.__W||[]') if x['path']=='config/program' and 'secPool' in x['data']])
session(D,admin,pools,{**logs(3),**JAN})
session(D,admin,pools_loaded,{'config/program':{**DB['config/program'],'secPool':{'2026-2027':{'Term 1':150,'Term 3':100}}}})
session(D,{'uid':'lia','email':'farm@lla.edu'},pools_liaison,{'config/program':{**DB['config/program'],'secPool':{'2026-2027':{'Term 1':150}}}})
# ---------- Phase 3: profiles + scholar-side credits ----------
rules=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','firestore.rules')).read()
import re
ENT_ALLOWED=set(re.findall(r"'([A-Za-z]+)'",re.search(r"match /secEntries.*?hasOnly\(\[(.*?)\]\)",rules,re.S).group(0).split('hasOnly')[1]))
def ent(i,**o):
    d={'hhId':'H16','scholarId':'s1','scholar':'Juan Martinez','type':'tutoring','hours':2,'blocks':1,'date':f'2026-10-{i:02d}','note':'Ms Reyes signed','by':'farm@lla.edu','at':1,'status':'active'};d.update(o);return f'secEntries/e{i}',d
SCH={'scholars/s1':{'householdId':'H16','firstName':'Juan','lastName':'Martinez','gradeLevel':'7'}}
def p3_parent(pg):
    t=pg.evaluate("document.querySelector('#app').innerText");ok('Home: 3 farm + 2 scholar credits = "5 of 23"','SEC credits: 5 of 23' in t)
    E(pg,"S_.ptab='menu';S_.menuPage='sec';A.r()");t=pg.evaluate("document.querySelector('#app').innerText")
    n=re.sub(r'\s+',' ',t);ok('page splits farm 3 of 15 and scholar 2 of 8',' 3 of 15' in n and ' 2 of 8' in n and 'of 23 this year' in n)
    ok('page lists the scholar credit','Peer tutoring' in t and 'Juan Martinez' in t and 'Senior Project' not in t and '+2' in t)
    ok('voided credit not shown or counted','Community service' not in t)
    pg.screenshot(path='/tmp/shots/sec5_parent.png',full_page=True)
def p3_ofw(pg):
    ok('OFW: Home counts only scholar side, cap 23','SEC credits: 2 of 23' in pg.evaluate("document.querySelector('#app').innerText"))
    E(pg,"S_.ptab='menu';S_.menuPage='sec';A.r()");t=pg.evaluate("document.querySelector('#app').innerText")
    ok('OFW page: farm row replaced by exemption note, farm days still earn points','Farm work is not required' in t and 'Scholar activities' in t)
def p3_cap(pg):
    ok('scholar side capped at 8 even with 10 blocks (local standard): total 8','SEC credits: 8 of 23' in pg.evaluate("document.querySelector('#app').innerText"))
def p3_awayadj(pg):
    ok('away + adjusted scale: scholar cap 18, farm 0',"SEC credits: 0 of 18" in pg.evaluate("document.querySelector('#app').innerText"))
def p3_admin(pg):
    E(pg,"S_.tab='sec';A.r()");pg.evaluate("document.querySelector('.log[onclick*=\"H16\"]').click()");pg.wait_for_timeout(300);t=pg.evaluate("document.querySelector('#sheet').innerText")
    ok('household SEC sheet: farm, scholar, profile, credits list, add button','Farm work' in t and 'Scholar activities' in t and 'Local household' in t and 'Standard household: 15 farm + 8 scholar = 23 a year.' in t and 'Peer tutoring' in t and '+ Add scholar credit' in t)
    pg.screenshot(path='/tmp/shots/sec6_hhsheet.png')
    E(pg,"A.secProfileSet('H16','ofw')");w=[x for x in pg.evaluate('window.__W||[]') if x['path']=='secProfiles/H16']
    ok('admin sets the profile',len(w)==1 and w[0]['data']=={'profile':'ofw'})
    E(pg,"A.secProfileSet('H16','bogus')");ok('unknown profile ignored',len([x for x in pg.evaluate('window.__W||[]') if x['path']=='secProfiles/H16'])==1)
    E(pg,"A.secVoid('e1')");w=[x for x in pg.evaluate('window.__W||[]') if x['path']=='secEntries/e1']
    ok('admin voids a credit (status only)',len(w)==1 and w[0]['data']=={'status':'voided'})
    E(pg,"A.secAddModal('H16')");ok('add form lists the 6 activities, the household scholar, and the exclusion note',sheet(pg).count('\n')>5 and 'Peer tutoring' in sheet(pg) and 'Juan Martinez' in sheet(pg) and 'never earn SEC' in sheet(pg) and 'Report card' in sheet(pg))
    pg.screenshot(path='/tmp/shots/sec7_add.png')
    def save(**f):
        pg.evaluate("w=>{document.querySelector('#seT').value=w.t;document.querySelector('#seD').value=w.d;document.querySelector('#seN').value=w.n;document.querySelector('#seE').value=w.e}",{'t':f.get('t','service'),'d':f.get('d','2026-11-05'),'n':f.get('n','5'),'e':f.get('e','Brgy captain signed, clean-up drive')})
        pg.evaluate("window.__W=[]");E(pg,"A.secAddSave('H16')");return [x for x in pg.evaluate('window.__W||[]') if x['path']=='secEntries']
    ok('1 hour is blocked',save(n='1')==[]);ok('missing note is blocked',save(e='')==[]);ok('date outside the program year is blocked',save(d='2025-01-01')==[])
    w=save()
    ok('5 hours = 2 credits, saved as a new active entry',len(w)==1 and w[0]['op']=='add' and w[0]['data']['blocks']==2 and w[0]['data']['hours']==5 and w[0]['data']['status']=='active' and w[0]['data']['type']=='service' and w[0]['data']['scholarId']=='s1')
    ok('every saved field is allowed by the rules',set(w[0]['data'])<=ENT_ALLOWED and w[0]['data']['type'] in ['tutoring','project','service','event','workshop','grounds'])
    ok('returns to the household sheet after saving','Scholar credits' in sheet(pg))
def p3_liaison(pg):
    E(pg,"S_.tab='sec';A.r()");pg.evaluate("document.querySelector('.log[onclick*=\"H16\"]').click()");pg.wait_for_timeout(300);t=sheet(pg)
    ok('liaison sees the profile read-only and no Void button','Local household' in t and 'Void' not in t and not pg.evaluate("!!document.querySelector('#spf')"))
    E(pg,"A.secAddModal('H16')");pg.evaluate("document.querySelector('#seT').value='tutoring';document.querySelector('#seD').value='2026-11-05';document.querySelector('#seN').value='2';document.querySelector('#seE').value='Signed'");E(pg,"A.secAddSave('H16')")
    ok('liaison can add a scholar credit',len([x for x in pg.evaluate('window.__W||[]') if x['path']=='secEntries'])==1)
    E(pg,"A.secProfileSet('H16','ofw');A.secVoid('e1')");ok('liaison cannot change the profile or void',not [x for x in pg.evaluate('window.__W||[]') if x['path'] in ('secProfiles/H16','secEntries/e1')])
FARM=logs(3)
session(M,parent,p3_parent,{'config/program':ON,**FARM,**dict([ent(1,blocks=2,hours=4),ent(2,type='service',blocks=1,status='voided')])})
session(M,parent,p3_ofw,{'config/program':ON,**logs(5),'secProfiles/H16':{'profile':'ofw'},**dict([ent(1,blocks=2,hours=4)])})
session(M,parent,p3_cap,{'config/program':ON,**dict([ent(1,blocks=5,hours=10),ent(2,blocks=5,hours=10,type='service')])})
session(M,parent,p3_awayadj,{'config/program':ON,'households/H16':{**DB['households/H16'],'targetType':'adjusted'},'secProfiles/H16':{'profile':'away'},**logs(4)})
session(D,admin,p3_admin,{'config/program':ON,**SCH,**FARM,**dict([ent(1)])})
session(D,{'uid':'lia','email':'farm@lla.edu'},p3_liaison,{'config/program':ON,**SCH,**dict([ent(1)])})
# ---------- Phase 4: redeemable cards + requests ----------
def keys(name):
    m=re.search(r"match /"+name+r".*?hasOnly\(\[(.*?)\]\)",rules,re.S);return set(re.findall(r"'([A-Za-z]+)'",m.group(1)))
REQ_K,CARD_K=keys('secRequests'),keys('secCards')
POOL={'2026-2027':{'Term 1':20,'Term 2':20,'Term 3':20}}
def card(i,**o):
    d={'title':'Printing allowance','desc':'20 pages of printing','cost':3,'qty':2,'perHh':1,'term':'','active':True,'year':'2026-2027','used':0,'createdAt':1,'by':'admin@lla.edu'};d.update(o);return f'secCards/c{i}',d
def rq(i,**o):
    d={'hhId':'H16','cardId':'c1','card':'Printing allowance','cost':3,'term':'','date':'2026-12-10','status':'pending','by':'chelanbusiness@gmail.com','at':1000};d.update(o);return f'secRequests/r{i}',d
CARDS=dict([card(1),card(2,title='Field trip',cost=30,desc='',qty=0,perHh=0),card(3,title='Hidden thing',active=False),card(4,title='Term 3 only',term='Term 3')])
BASE={'config/program':{**ON,'secPool':POOL},**logs(3),**dict([ent(1,blocks=2,hours=4)]),**CARDS}
W2=lambda pg,p:[x for x in pg.evaluate('window.__W||[]') if x['path'].startswith(p)]
nosec=lambda pg:not [x for x in pg.evaluate('window.__W||[]') if x['path'].startswith(('secRequests','secCards','announcements'))]
def p4_parent(pg):
    E(pg,"S_.ptab='menu';S_.menuPage='sec';A.r()");t=app_(pg)
    ok('only live, active cards for this term are listed','Printing allowance' in t and 'Field trip' in t and 'Hidden thing' not in t and 'Term 3 only' not in t)
    ok('card shows cost, how many left and the per-household limit','3 SEC' in t and '2 left' in t and 'Up to 1 per household' in t)
    ok('too expensive card is not requestable and says why','You need 30 credits (you have 5 available)' in t)
    ok('no peso anywhere','₱' not in t)
    pg.screenshot(path='/tmp/shots/sec8_cards.png',full_page=True)
    E(pg,"A.secReq('c2')");ok('cannot request what you cannot afford',not W2(pg,'secRequests'))
    E(pg,"A.secReq('c1')");w=W2(pg,'secRequests')
    ok('request is saved as pending with the card snapshot',len(w)==1 and w[0]['op']=='add' and w[0]['data']['status']=='pending' and w[0]['data']['cardId']=='c1' and w[0]['data']['cost']==3 and w[0]['data']['hhId']=='H16' and w[0]['data']['card']=='Printing allowance')
    ok('every request field is allowed by the rules',set(w[0]['data'])<=REQ_K)
def p4_pending(pg):
    E(pg,"S_.ptab='menu';S_.menuPage='sec';A.r()");t=app_(pg)
    ok('pending: card shows "Requested", My requests lists it as Waiting','Requested. Waiting for the farm team.' in t and 'My requests' in t and 'Waiting' in t)
    E(pg,"A.secReqCancel('r1')");w=W2(pg,'secRequests/r1');ok('household can cancel its pending request (status only)',len(w)==1 and w[0]['data']=={'status':'cancelled'})
def p4_decided(pg):
    ok('bell pulses for decided requests (2)','2'==pg.evaluate("document.querySelector('#nav button[aria-label=Notices] .badge').innerText"))
    E(pg,"S_.ptab='news';A.r()");t=app_(pg);ok('Notices shows the decision, with the reason when declined','About your requests' in t and 'Printing allowance' in t and 'approved. Your credits were used.' in t and 'Field trip' in t and 'not approved.' in t and 'Not this term' in t)
    pg.screenshot(path='/tmp/shots/sec9_note.png')
    E(pg,"A.secNoteSeen()");ok('OK clears the card and the bell','About your request' not in app_(pg) and pg.evaluate("!document.querySelector('#nav button[aria-label=Notices] .badge')"))
    E(pg,"S_.ptab='menu';S_.menuPage='sec';A.r()");t=re.sub(r'\s+',' ',app_(pg));ok('balance reflects used credits: earned 5, used 3, 2 available','Earned 5 · used 3 · 2 available' in t)
    ok('limit reached card says so','You reached the limit for this item' in t)
def p4_admin(pg):
    E(pg,"S_.tab='approvals';A.r()");t=app_(pg);ok('admin Approvals shows the SEC request with Approve / Decline','SEC requests' in t and 'H16' in t and 'Printing allowance' in t and 'can be approved' in t)
    ok('Approvals tab badge counts it',pg.evaluate("document.querySelector('#nav button[aria-label=Approvals] .badge').innerText")!='0')
    pg.screenshot(path='/tmp/shots/sec10_req.png',full_page=True)
    E(pg,"A.secApprove('r1')");w=[x for x in pg.evaluate('window.__W||[]') if x['path'] in('secRequests/r1','secCards/c1')]
    ok('approve writes the request and bumps the card in one batch',len(w)==2 and w[0]['op']=='update' and w[0]['data']['status']=='approved' and w[0]['data']['term'] in('Term 1','Term 2') and w[0]['data']['decidedBy']=='admin@lla.edu' and w[1]['data']=={'used':1})
    pg.evaluate("window.__W=[]");E(pg,"A.secApprove('r2')");ok('over-balance request blocked (only 5 available)',nosec(pg))
    E(pg,"A.secDeclineModal('r2')");pg.evaluate("document.querySelector('#dcN').value='Not this term'");E(pg,"A.secDecline('r2')");w=W2(pg,'secRequests/r2')
    ok('decline saves the reason',len(w)==1 and w[0]['data']['status']=='rejected' and w[0]['data']['note']=='Not this term')
def p4_nopool(pg):
    E(pg,"A.secApprove('r1')");ok('no pool set: approval blocked, nothing written',nosec(pg))
    E(pg,"S_.tab='approvals';A.r()");ok('and the screen says why','Set the SEC pool for' in app_(pg))
def p4_poolfull(pg):
    E(pg,"S_.tab='approvals';A.r()");ok('pool too small: blocked with the amount left','Only 1 SEC left' in app_(pg))
    E(pg,"A.secApprove('r1')");ok('and nothing is written',nosec(pg))
def p4_cards(pg):
    E(pg,"S_.tab='sec';A.r()");t=app_(pg);ok('admin Redeemable cards list with switch and Edit','Redeemable cards' in t and 'Printing allowance' in t and 'Hidden' in t and '+ New card' in t)
    pg.screenshot(path='/tmp/shots/sec11_admincards.png',full_page=True)
    E(pg,"A.secCardModal('')");ok('new card form has notice checkbox','Post a notice' in sheet(pg) and 'Any term' in sheet(pg))
    def fill(t='Lab fee',c='4',q='5',h='1',d='Lab fee cover'):pg.evaluate("w=>{document.querySelector('#cdT').value=w[0];document.querySelector('#cdC').value=w[1];document.querySelector('#cdQ').value=w[2];document.querySelector('#cdH').value=w[3];document.querySelector('#cdD').value=w[4]}",[t,c,q,h,d]);pg.evaluate("window.__W=[]");E(pg,"A.secCardSave('')")
    fill(t='');ok('blank title blocked',nosec(pg));fill(c='0');ok('cost 0 blocked',nosec(pg));fill(c='51');ok('cost 51 blocked',nosec(pg))
    fill();w=pg.evaluate('window.__W||[]');c=[x for x in w if x['path']=='secCards'];a=[x for x in w if x['path']=='announcements']
    ok('valid card saved: year, used 0, fields allowed by rules',len(c)==1 and c[0]['data']['year']=='2026-2027' and c[0]['data']['used']==0 and c[0]['data']['cost']==4 and c[0]['data']['qty']==5 and c[0]['data']['active']==True and set(c[0]['data'])<=CARD_K)
    ok('publishing posts a notice that mentions the cost',len(a)==1 and a[0]['data']['title']=='New: Lab fee' and 'Costs 4 SEC' in a[0]['data']['body'])
    E(pg,"A.secCardModal('c1')");pg.evaluate("document.querySelector('#cdT').value='Printing and copying'");pg.evaluate("window.__W=[]");E(pg,"A.secCardSave('c1')");w=W2(pg,'secCards/c1')
    ok('editing updates the card only (no used/year/by)',len(w)==1 and w[0]['op']=='update' and w[0]['data']['title']=='Printing and copying' and 'used' not in w[0]['data'] and 'year' not in w[0]['data'])
    pg.evaluate("window.__W=[]");E(pg,"A.secCardToggle('c1',false)");w=W2(pg,'secCards/c1');ok('switch hides a card',len(w)==1 and w[0]['data']=={'active':False})
def p4_pool_used(pg):
    E(pg,"S_.tab='sec';A.r()");ok('term pool shows used and left','3 used, 17 left' in app_(pg))
    E(pg,"A.secHhModal('H16')");t=re.sub(r'\s+',' ',sheet(pg));ok('household sheet shows used credits and the redemption','Used 3 · 2 available' in t and 'Printing allowance' in t and '-3' in t)
def p4_liaison(pg):
    E(pg,"S_.tab='approvals';A.r()");ok('liaison does not see SEC requests','SEC requests' not in app_(pg))
    E(pg,"A.secApprove('r1');A.secCardSave('');A.secCardToggle('c1',false)");ok('liaison cannot approve, create or switch cards',nosec(pg))
session(M,parent,p4_parent,BASE)
session(M,parent,p4_pending,{**BASE,**dict([rq(1)])})
session(M,parent,p4_decided,{**BASE,**dict([rq(1,status='approved',decidedAt=int(time.time()*1000)-1000,term='Term 2'),rq(2,cardId='c2',card='Field trip',cost=30,status='rejected',note='Not this term',decidedAt=int(time.time()*1000)-500)])})
session(D,admin,p4_admin,{**BASE,**dict([rq(1),rq(2,cardId='c2',card='Field trip',cost=30)])})
session(D,admin,p4_nopool,{**BASE,'config/program':ON,**dict([rq(1)])})
session(D,admin,p4_poolfull,{**BASE,'config/program':{**ON,'secPool':{'2026-2027':{'Term 1':1,'Term 2':1,'Term 3':1}}},**dict([rq(1)])})
session(D,admin,p4_cards,BASE)
session(D,admin,p4_pool_used,{**BASE,**dict([rq(1,status='approved',decidedAt=5,term='Term 2')])})
session(D,{'uid':'lia','email':'farm@lla.edu'},p4_liaison,{**BASE,**dict([rq(1)])})
# ---------- Phase 5: pause, closed year, per-year pools, year-end summary ----------
def p5_paused(pg):
    ok('paused: Home still counts credits','SEC credits: 5 of 23' in app_(pg))
    E(pg,"S_.ptab='menu';S_.menuPage='sec';A.r()");t=app_(pg)
    ok('paused: neutral banner, credits keep adding up','Redemptions are paused for now' in t and 'keep adding up' in t and 'probation' not in t.lower())
    ok('paused: cards cannot be requested','Request\n' not in t and 'Redemptions are paused for now. Please talk to the Farm Liaison.' in t)
    E(pg,"A.secReq('c1')");ok('paused: request blocked, nothing written',not W2(pg,'secRequests'))
def p5_closed(pg):
    E(pg,"S_.ptab='menu';S_.menuPage='sec';A.r()");t=app_(pg);ok('year ended: banner shown, no cards, no Request button','The program year has ended' in t and 'Printing allowance' not in t)
    E(pg,"A.secReq('c1')");ok('year ended: request blocked',not W2(pg,'secRequests'))
def p5_admin(pg):
    E(pg,"S_.tab='sec';A.r()");t=app_(pg)
    ok('Year end card: earned 5, used 3, will expire 2','Year end' in t and 'Download SEC summary' in t and re.search(r'5\s*earned\s*3\s*used\s*2\s*will expire',t) is not None)
    E(pg,"A.secPauseSet('H16',true)");w=W2(pg,'secProfiles/H16')
    ok('pause writes profile + paused (merge) so the profile is never lost',len(w)==1 and w[0]['data']=={'profile':'local','paused':True} and w[0]['opt']=={'merge':True})
    E(pg,"A.secHhModal('H16')");ok('household sheet has the pause switch',pg.evaluate("!!document.querySelector('#spz')"))
    pg.evaluate("window.__W=[]");E(pg,"A.secApprove('r9')");ok('approval for a paused household blocked',nosec(pg))
    pg.evaluate("window.XLSX={utils:{book_new:()=>({s:[]}),json_to_sheet:r=>({r}),book_append_sheet:(w,s,n)=>w.s.push([n,s.r])},writeFile:(w,f)=>{window.__X={s:w.s,f}}}");E(pg,"A.secExport()");x=pg.evaluate("window.__X")
    ok('export has Households, Redemptions, Scholar credits sheets and a year filename',x and [n for n,_ in x['s']]==['Households','Redemptions','Scholar credits'] and x['f']=='sec-2026-2027.xlsx')
    hh=[r for r in x['s'][0][1] if r['Household ID']=='H16'][0]
    ok('household row: farm 3/15, scholar 2/8, total 5/23, used 3, 2 expire',hh['Farm credits']==3 and hh['Farm count']==15 and hh['Scholar credits']==2 and hh['Scholar count']==8 and hh['Total earned']==5 and hh['Total count']==23 and hh['Used']==3 and hh['Unused (expire at year end)']==2)
    ok('redemption row and scholar credit row exported',len(x['s'][1][1])==1 and x['s'][1][1][0]['Item']=='Printing allowance' and x['s'][1][1][0]['SEC']==3 and len(x['s'][2][1])==1 and x['s'][2][1][0]['Activity']=='Peer tutoring')
def p5_yearpool(pg):
    E(pg,"S_.tab='sec';A.r()");ok('last year\'s pool is not inherited: boxes empty',pg.evaluate("[...document.querySelectorAll('[id^=sp]')].every(e=>e.value==='')"))
def p5_liaison(pg):
    E(pg,"S_.tab='sec';A.r()");ok('liaison sees the Year end numbers but no download button','Year end' in app_(pg) and 'Download SEC summary' not in app_(pg))
    E(pg,"A.secPauseSet('H16',true);A.secExport()");ok('liaison cannot pause or export',not [x for x in pg.evaluate('window.__W||[]') if x['path']=='secProfiles/H16'])
PAUSED={'secProfiles/H16':{'profile':'local','paused':True}}
session(M,parent,p5_paused,{**BASE,**PAUSED})
session(M,parent,p5_closed,{**BASE,'config/program':{**BASE['config/program'],'yearEnd':'2026-12-01'}})
approved=dict([rq(1,status='approved',decidedAt=5,term='Term 2',decidedBy='admin@lla.edu')])
session(D,admin,p5_admin,{**BASE,**approved})
session(D,admin,p5_yearpool,{**BASE,'config/program':{**ON,'secPool':{'2025-2026':{'Term 1':99}}}})
session(D,{'uid':'lia','email':'farm@lla.edu'},p5_liaison,{**BASE,**approved})
# ---------- Phase 6: surplus farm work (top-up tracking) ----------
def pl(n,pts=8):return {f'attendance/t{i}':{'hhId':'H16','pod':'3','date':'2026-10-01','timeIn':f'2026-10-01T0{i%9}:00:00','timeOut':f'2026-10-01T1{i%9}:00:00','durationHours':3,'points':pts,'status':'approved'} for i in range(n)}
def p6_parent(pg):
    E(pg,"S_.ptab='menu';S_.menuPage='sec';A.r()");t=re.sub(r'\s+',' ',app_(pg))
    ok('160 points vs goal 120 = 40 extra; families see no lock status or threshold','Extra farm work' in t and '40 points above your yearly goal' in t and 'The farm team confirms it at the end of the year' in t and 'unlock' not in t.lower() and '500' not in t)
    ok('no pesos','₱' not in t)
    pg.screenshot(path='/tmp/shots/sec12_surplus.png',full_page=True)
def p6_unlocked(pg):
    E(pg,"S_.ptab='menu';S_.menuPage='sec';A.r()");t=re.sub(r'\s+',' ',app_(pg));ok('even with a total on file, families never see it, a threshold or an unlock','520' not in t and 'unlock' not in t.lower() and 'Point System' not in t)
def p6_none(pg):
    E(pg,"S_.ptab='menu';S_.menuPage='sec';A.r()");ok('at or below the goal: no Extra farm work card','Extra farm work' not in app_(pg))
def p6_adj(pg):
    E(pg,"S_.ptab='menu';S_.menuPage='sec';A.r()");ok('adjusted goal 90: 112 points = 22 extra','22 points above your yearly goal' in re.sub(r'\s+',' ',app_(pg)))
def p6_ceil(pg):
    E(pg,"S_.ptab='menu';S_.menuPage='sec';A.r()");ok('counted only up to the 300 ceiling: 320 points = 180 extra','180 points above your yearly goal' in re.sub(r'\s+',' ',app_(pg)))
def p6_admin(pg):
    E(pg,"A.secHhModal('H16')");t=re.sub(r'\s+',' ',sheet(pg));ok('sheet shows extra farm work, status and a total box per scholar','Extra farm work' in t and '160 points of 120 goal' in t and '40 extra' in t and 'Locked until a scholar reaches 500' in t and 'Juan Martinez: Point System total' in t)
    pg.evaluate("document.querySelector('#ca0').value='-1'");E(pg,"A.secCompASave('H16')");ok('negative total blocked',not W2(pg,'secProfiles/H16'))
    pg.evaluate("document.querySelector('#ca0').value='520.5'");E(pg,"A.secCompASave('H16')");w=W2(pg,'secProfiles/H16')
    ok('saves the total with the profile (merge); keys allowed by rules',len(w)==1 and w[0]['data']=={'profile':'local','compA':{'s1':520.5}} and w[0]['opt']=={'merge':True})
    pg.evaluate("document.querySelector('#ca0').value=''");pg.evaluate("window.__W=[]");E(pg,"A.secCompASave('H16')");w=W2(pg,'secProfiles/H16');ok('empty box removes the total',len(w)==1 and w[0]['data']['compA']=={'s1':'__DEL__'})
    pg.evaluate("window.XLSX={utils:{book_new:()=>({s:[]}),json_to_sheet:r=>({r}),book_append_sheet:(w,s,n)=>w.s.push([n,s.r])},writeFile:(w,f)=>{window.__X={s:w.s,f}}}");E(pg,"A.secExport()");x=pg.evaluate("window.__X");hh=[r for r in x['s'][0][1] if r['Household ID']=='H16'][0]
    ok('year-end export includes surplus points and top-up status',hh['Surplus farm points']==40 and hh['Top-up unlocked']=='')
def p6_liaison(pg):
    E(pg,"A.secHhModal('H16')");ok('liaison sees totals read-only, no save button',pg.evaluate("[...document.querySelectorAll('[id^=ca]')].every(e=>e.disabled)") and 'Save totals' not in sheet(pg))
    E(pg,"A.secCompASave('H16')");ok('liaison cannot save',not W2(pg,'secProfiles/H16'))
SC={'scholars/s1':{'householdId':'H16','firstName':'Juan','lastName':'Martinez','gradeLevel':'7'}}
session(M,parent,p6_parent,{'config/program':ON,**SC,**pl(20)})
session(M,parent,p6_unlocked,{'config/program':ON,**SC,**pl(20),'secProfiles/H16':{'profile':'local','compA':{'s1':520}}})
session(M,parent,p6_none,{'config/program':ON,**SC,**pl(15)})
session(M,parent,p6_adj,{'config/program':ON,**SC,'households/H16':{**DB['households/H16'],'targetType':'adjusted'},**pl(14)})
session(M,parent,p6_ceil,{'config/program':ON,**SC,**pl(40)})
session(D,admin,p6_admin,{'config/program':ON,**SC,**pl(20)})
session(D,{'uid':'lia','email':'farm@lla.edu'},p6_liaison,{'config/program':ON,**SC,**pl(20)})

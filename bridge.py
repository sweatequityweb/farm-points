import sys,os,re;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from h import *
# Scholar-site bridge (farm side): connect, copy, pause, display, privacy.
rules=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','firestore.rules')).read()
KEYS=set(re.findall(r"'([A-Za-z]+)'",re.search(r"match /secBridge.*?hasOnly\(\[(.*?)\]\)",rules,re.S).group(1)))
app_=lambda pg:pg.evaluate("document.querySelector('#app').innerText")
sheet=lambda pg:pg.evaluate("document.querySelector('#sheet').innerText")
W2=lambda pg,p:[x for x in pg.evaluate('window.__W||[]') if x['path'].startswith(p)]
def row(h,c,p,e,u,l,at=111):return {'hh':h,'compA':c,'paused':p,'wEarned':e,'wUsed':u,'wLeft':l,'year':2026,'at':at}
SCH={'scholars/S001':{'householdId':'H16','firstName':'Juan','lastName':'Martinez','gradeLevel':'7'},'scholars/S002':{'householdId':'H05','firstName':'Ana','lastName':'Lim','gradeLevel':'8'}}
SRC={'bridge/S001':row('H16',520,True,55,20,35),'bridge/S002':row('H05',100.5,False,60,0,60),'bridge/S009':row('H99',1,False,0,0,0)}
FARM={f'secBridge/{k.split("/")[1]}':{**v,'syncedAt':5} for k,v in SRC.items() if v['hh']!='H99'}
PROF={'secProfiles/H16':{'profile':'local','bridgePaused':True}}
ON={**DB['config/program'],'secOn':True}
def pl(n):return {f'attendance/t{i}':{'hhId':'H16','pod':'3','date':'2026-10-01','timeIn':'2026-10-01T08:00:00','timeOut':'2026-10-01T11:00:00','durationHours':3,'points':8,'status':'approved'} for i in range(n)}
def connect(pg):
    pg.wait_for_timeout(400);E(pg,"S_.tab='sec';A.r()");t=app_(pg)
    ok('before connecting: card says to enter the staff password once, with a Connect button','Scholar site' in t and 'Enter the staff password once' in t and 'Connect' in t)
    E(pg,"A.bridgeModal()");ok('connect form asks for the password for the admin email','admin@lla.edu' in sheet(pg) and pg.evaluate("document.querySelector('#brPw').type")=='password')
    pg.screenshot(path='/tmp/shots/br1_connect.png')
    pg.evaluate("document.querySelector('#brPw').value='secret'");E(pg,"A.bridgeConnectPw()");pg.wait_for_timeout(900)
    ok('connected',pg.evaluate("S_.bridge.state")=='on' and 'Connected to the scholar site' in app_(pg))
    w=W2(pg,'secBridge/');by={x['path'].split('/')[1]:x['data'] for x in w}
    ok('copies the two scholars whose household exists here (the unknown H99 is skipped)',sorted(by)==['S001','S002'])
    ok('copied fields are exactly the ones the rules allow',all(set(d)==KEYS for d in by.values()))
    ok('values copied faithfully',by['S001']['compA']==520 and by['S001']['paused'] is True and by['S001']['wLeft']==35 and by['S002']['compA']==100.5)
    ok('no names or grades in the copy',all(not({'first','last','name','firstName','lastName','gradeLevel'}&set(d)) for d in by.values()))
    p=W2(pg,'secProfiles/');ok('household H16 gets bridgePaused=true (profile kept); H05 untouched',len(p)==1 and p[0]['path']=='secProfiles/H16' and p[0]['data']=={'profile':'local','bridgePaused':True} and p[0]['opt']=={'merge':True})
    E(pg,"A.bridgeStop()");ok('sign-out / stop disconnects',pg.evaluate("S_.bridge.state")=='off')
def uptodate(pg):
    E(pg,"A.bridgeConnectPw('secret')");pg.wait_for_timeout(900);ok('already copied and paused: nothing is written again (no loop)',not W2(pg,'secBridge/') and not W2(pg,'secProfiles/'))
def stale(pg):
    E(pg,"A.bridgeConnectPw('secret')");pg.wait_for_timeout(900);ok('one stale copy: only that scholar is rewritten',[x['path'] for x in W2(pg,'secBridge/')]==['secBridge/S001'])
def resume(pg):
    E(pg,"A.bridgeConnectPw('secret')");pg.wait_for_timeout(900);p=W2(pg,'secProfiles/');ok('scholar no longer paused: household H16 is resumed automatically',len(p)==1 and p[0]['data']=={'profile':'local','bridgePaused':False})
def sheet_admin(pg):
    E(pg,"A.secHhModal('H16')");t=re.sub(r'\s+',' ',sheet(pg))
    ok('household sheet shows the scholar site numbers: wallet, Point System total, Academic Support','Scholar site' in t and 'Juan Martinez' in t and 'Activity Credits: 35 left (55 earned, 20 used)' in t and 'Point System total: 520' in t and 'Academic Support' in t)
    ok('says wallets are separate and one expense is paid from one wallet','separate from SEC' in t and 'one wallet only' in t)
    ok('imported total replaces the typed box (no input for Juan)',not pg.evaluate("!!document.querySelector('#ca0')") and 'Save totals' not in t)
    ok('top-up unlock now comes from the imported total (520 >= 500)','Top-up unlocked.' in t)
    ok('admin list tags the household as paused','Paused' in (E(pg,"A.close();S_.tab='sec';A.r()"),app_(pg))[1])
    pg.screenshot(path='/tmp/shots/br2_sheet.png')
def liaison(pg):
    E(pg,"S_.tab='sec';A.r()");t=app_(pg);ok('liaison sees how fresh the numbers are, no Connect button','Scholar site numbers as of' in t and 'Connect' not in t.replace('Connected',''))
    E(pg,"A.bridgeConnectPw('x')");pg.wait_for_timeout(500);ok('liaison cannot connect or copy',not W2(pg,'secBridge/') and pg.evaluate("S_.bridge.state")=='off')
    E(pg,"A.secHhModal('H16')");ok('liaison sees the household\'s scholar numbers read-only','Activity Credits: 35 left' in re.sub(r'\s+',' ',sheet(pg)))
def parent_flow(pg):
    ok('parent never receives the bridge data',pg.evaluate("S_.secBridge")is None)
    E(pg,"S_.ptab='menu';S_.menuPage='sec';A.r()");t=re.sub(r'\s+',' ',app_(pg))
    ok('household H16 is paused automatically: neutral banner, no Request','Redemptions are paused for now' in t and 'academic' not in t.lower() and 'probation' not in t.lower())
    ok('top-up card shows only the extra points, no lock status or total','Extra farm work' in t and 'The farm team confirms it at the end of the year' in t and '520' not in t and '500' not in t and 'unlock' not in t.lower())
session(D,admin,connect,{**DB,'config/program':ON,**SCH,**SRC})
session(D,admin,uptodate,{**DB,'config/program':ON,**SCH,**SRC,**FARM,**PROF})
session(D,admin,stale,{**DB,'config/program':ON,**SCH,**SRC,**FARM,**PROF,'secBridge/S001':{**FARM['secBridge/S001'],'compA':1}})
session(D,admin,resume,{**DB,'config/program':ON,**SCH,'bridge/S001':row('H16',520,False,55,20,35),'bridge/S002':SRC['bridge/S002'],**FARM,**PROF})
session(D,admin,sheet_admin,{**DB,'config/program':ON,**SCH,**FARM,**PROF,**pl(20)})
session(D,{'uid':'lia','email':'farm@lla.edu'},liaison,{**DB,'config/program':ON,**SCH,**FARM,**PROF})
session(M,parent,parent_flow,{**DB,'config/program':ON,**SCH,**PROF,**pl(20),'secCards/c1':{'title':'Printing','desc':'','cost':3,'qty':0,'perHh':0,'term':'','active':True,'year':'2026-2027','used':0,'createdAt':1,'by':'a'}})

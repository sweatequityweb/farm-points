import json,re,time
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from h import *
# allowed keys straight from the real rules file
rules=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','firestore.rules')).read()
ALLOWED=set(re.findall(r"'([A-Za-z]+)'",re.search(r"request\.resource\.data\.keys\(\)\.hasOnly\(\['hhId','pod','date'.*?\]\)",rules).group(0)))
LOGW=lambda pg:[x for x in pg.evaluate('window.__W||[]') if x['path'] and x['path'].startswith('attendance/')]
def open_wiz(pg,hours=3):
    E(pg,f"S_.profile.activeClockIn=new Date(Date.now()-{hours}*3600e3).toISOString();A.clockOutModal()")
def sheet(pg):return pg.evaluate("document.querySelector('#sheet').innerText")
def shtml(pg):return pg.evaluate("document.querySelector('#sheet').innerHTML")
def flow(pg):
    open_wiz(pg,3);t=sheet(pg)
    ok('page 1 is "Check your time" with step bar 1 of 3','Check your time' in t and 'Time' in t and 'Kasama' in t and 'Work' in t and pg.evaluate("document.querySelector('.wzs.on span').innerText")=='Time')
    ok('shows clock in/out with -15/+15 buttons and total time',shtml(pg).count('class="tmb"')==4 and 'Total time' in t and '3 h' in t)
    ok('no short-time warning at 3 hours','Under 2 hours' not in t)
    pg.screenshot(path='/tmp/shots/wz1_time.png')
    # edit time
    E(pg,"A.coTime('In',-15)");t=sheet(pg)
    ok('−15 on clock in → 3 h 15 m, marked adjusted','3 h 15 m' in t and 'You changed the times' in t)
    E(pg,"A.coResetTimes()");ok('"Use the original times" restores them','You changed the times' not in sheet(pg))
    E(pg,"A.coNext()");ok('Next → page 2 (Kasama), "I worked alone" preselected',pg.evaluate("document.querySelector('.wzs.on span').innerText")=='Kasama' and pg.evaluate("document.querySelector('.opt.on b').innerText")=='I worked alone')
    E(pg,"A.coBack()");ok('Back → page 1',pg.evaluate("document.querySelector('.wzs.on span').innerText")=='Time')
    E(pg,"A.coNext()");E(pg,"A.coNext()");ok('Next (alone) → page 3 "What did you do?"','What did you do?' in sheet(pg))
    pg.screenshot(path='/tmp/shots/wz3_work_empty.png')
    E(pg,"A.clockOut()")
    ok('page 3 EMPTY is blocked: red message, nothing saved',len(LOGW(pg))==0 and pg.evaluate("!document.querySelector('#coWErr').hidden"))
    E(pg,"A.coTag(0);A.coTag(2)");E(pg,"A.coOther()")
    pg.evaluate("document.querySelector('#coOther').value=''");E(pg,"A.clockOut()")
    ok('"Other" selected but left blank is blocked',len(LOGW(pg))==0 and 'under “Other”' in sheet(pg))
    pg.evaluate("document.querySelector('#coOther').value='Fixed the fence'");E(pg,"A.coRefresh=A.coRefresh;A.coTag(0);A.coTag(0)")  # re-render keeps typed Other
    ok('typed "Other" text survives a redraw','Fixed the fence' in pg.evaluate("document.querySelector('#coOther').value"))
    pg.screenshot(path='/tmp/shots/wz3_work_filled.png')
    E(pg,"A.clockOut()");w=LOGW(pg)
    ok('submits ONE log',len(w)==1)
    if w:
        g=w[0]['data']
        ok('note = tags + Other text',g['note']=='Planting, Watering, Fixed the fence')
        ok('tags saved as list, no kasama, empty beds list (future map field), not adjusted',g['tags']==['Planting','Watering'] and g['kasama']==[] and g['guests']==0 and g['beds']==[] and g['adj']==False)
        ok('status pending, 0 points, duration ≈ 3 h',g['status']=='pending' and g['points']==0 and abs(g['durationHours']-3)<0.05)
        ok('EVERY saved field is allowed by firestore.rules',set(g)<=ALLOWED and not (set(g)-ALLOWED))
        ok('sizes within rule limits',len(g['note'])<=300 and len(g['guestNames'])<=400 and len(g['tags'])<=12)
def short_flow(pg):
    open_wiz(pg,1.5);t=sheet(pg)
    ok('1.5 h shows the under-2-hours warning (0 points)','Under 2 hours' in t and '0 points' in t)
    pg.screenshot(path='/tmp/shots/wz1_short.png')
    E(pg,"A.coNext()");t=sheet(pg)
    ok('Next asks "Continue with 0 points?" with two choices and stays on page 1','Continue with 0 points?' in t and 'Change the time' in t and 'Yes, continue' in t and pg.evaluate("document.querySelector('.wzs.on span').innerText")=='Time')
    pg.screenshot(path='/tmp/shots/wz1_confirm.png')
    E(pg,"A.coShortFix()");ok('"Change the time" goes back to editing','Continue with 0 points?' not in sheet(pg))
    E(pg,"A.coTime('In',-15);A.coTime('In',-15)");t=sheet(pg)
    ok('moving clock in 30 min earlier reaches 2 h → warning disappears, no confirm needed','Under 2 hours' not in t and '2 h 00 m' in t)
    E(pg,"A.coTime('In',15)");E(pg,"A.coNext()");E(pg,"A.coShortOk()")
    ok('"Yes, continue" moves to page 2',pg.evaluate("document.querySelector('.wzs.on span').innerText")=='Kasama')
    E(pg,"A.coNext()");ok('summary on last page says about 0 points','About 0 points' in sheet(pg) or 'About' in sheet(pg) and '0</b>' in shtml(pg))
def kasama_flow(pg):
    open_wiz(pg,3);E(pg,"A.coNext()");E(pg,"A.coAlone(false)");h=shtml(pg)
    ok('"I had kasama" reveals First/Last name rows with numbering and "+ Add another kasama"','data-k="0f"' in h and 'First name' in h and 'Last name' in h and 'Add another kasama' in h)
    pg.screenshot(path='/tmp/shots/wz2_kasama.png')
    E(pg,"A.coNext()");ok('empty rows blocked with a message','Add the name of each kasama' in sheet(pg))
    pg.evaluate("document.querySelector('[data-k=\"0f\"]').value='Ana'");E(pg,"A.coNext()");ok('first name only → asks for last name too','last name' in sheet(pg).lower())
    pg.evaluate("document.querySelector('[data-k=\"0l\"]').value='Cruz'");E(pg,"A.coKAdd()")
    ok('adding a row keeps the typed names','value="Ana"' in shtml(pg) and 'value="Cruz"' in shtml(pg) and 'data-k="1f"' in shtml(pg))
    E(pg,"A.coKDel(1)");ok('remove button deletes a row','data-k="1f"' not in shtml(pg))
    E(pg,"A.coKAdd()");pg.evaluate("document.querySelector('[data-k=\"1f\"]').value='Jun';document.querySelector('[data-k=\"1l\"]').value='Reyes'")
    E(pg,"A.coNext()");ok('2 valid kasama → page 3, summary shows 2 kasama and +4 points','With 2 kasama' in sheet(pg) and 'About 12' in sheet(pg))
    E(pg,"A.coTag(5)");pg.screenshot(path='/tmp/shots/wz3_summary.png')
    E(pg,"A.clockOut()");w=LOGW(pg);g=w[0]['data'] if w else {}
    ok('log saved with structured kasama + counts + joined names (for display and points)',g.get('guests')==2 and g.get('kasama')==[{'f':'Ana','l':'Cruz'},{'f':'Jun','l':'Reyes'}] and g.get('guestNames')=='Ana Cruz, Jun Reyes' and g.get('note')=='Animal care')
    ok('kasama log fields all allowed by rules',set(g)<=ALLOWED)
def locked_flow(pg):
    open_wiz(pg,3);h=shtml(pg)
    ok('admin turned off time editing → fields read-only, no ±15 buttons','readonly' in h and 'class="tmb"' not in h)
def optional_flow(pg):
    open_wiz(pg,3);E(pg,"A.coNext()");E(pg,"A.coAlone(false)");E(pg,"A.coNext()");ok('requirements off: blank kasama rows pass',pg.evaluate("document.querySelector('.wzs.on span').innerText")=='Work')
    E(pg,"A.clockOut()");w=LOGW(pg);ok('requirements off: nothing picked on page 3 still submits',len(w)==1 and w[0]['data']['note']=='' and w[0]['data']['guests']==0)
def custom_flow(pg):
    open_wiz(pg,3);E(pg,"A.coNext()");E(pg,"A.coNext()");h=shtml(pg)
    ok('admin-defined categories appear as chips (plus Other)','Pig pen' in h and 'Bamboo work' in h and 'Weeding' not in h and 'Other' in h)
def admin_flow(pg):
    E(pg,"S_.tab='settings';A.r()");h=pg.evaluate("document.querySelector('#app').innerHTML")
    ok('Settings has "Clock-out options" with the categories field','Clock-out options' in h and 'id="co_tags"' in h and 'id="co_edit"' in h)
    pg.evaluate("document.querySelector('#co_edit').checked=false;document.querySelector('#co_tags').value='Pig pen, bamboo work, Pig pen, Weeding'");pg.evaluate("window.__W=[]");E(pg,"A.saveClockOpts()")
    w=[x for x in pg.evaluate('window.__W||[]') if x['path']=='config/program']
    ok('save writes clockEdit=false and de-duplicated categories',len(w)==1 and w[0]['data']['clockEdit']==False and w[0]['data']['workTags']==['Pig pen','bamboo work','Weeding'])
    # adjusted chip for approvers
    E(pg,"S_.tab='approvals';A.r()")
adjlog={'hhId':'H03','pod':'3','date':'2026-12-02','timeIn':'2026-12-02T08:00:00','timeOut':'2026-12-02T11:00:00','durationHours':3,'points':0,'status':'pending','adj':True,'note':'Planting','guests':1,'guestNames':'Ana Cruz'}
session(M,parent,flow);session(M,parent,short_flow);session(M,parent,kasama_flow)
cfg=dict(DB['config/program']);cfg['clockEdit']=False;session(M,parent,locked_flow,{'config/program':cfg})
cfg=dict(DB['config/program']);cfg['req']={'logNote':False,'workNote':False,'guestNames':False};session(M,parent,optional_flow,{'config/program':cfg})
cfg=dict(DB['config/program']);cfg['workTags']=['Pig pen','Bamboo work'];session(M,parent,custom_flow,{'config/program':cfg})
session(D,admin,admin_flow,{'attendance/adj1':adjlog})
def chip(pg):
    E(pg,"S_.tab='approvals';A.r()");ok('approvers see a "Times adjusted" chip on adjusted logs','Times adjusted' in pg.evaluate("document.querySelector('#app').innerText"))
session(D,admin,chip,{'attendance/adj1':adjlog})

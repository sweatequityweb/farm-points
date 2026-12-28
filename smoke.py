import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));from h import *
now=int(time.time()*1000)
DB['announcements/n1']={'title':'Harvest day','body':'Bring **baskets**','createdAt':now-3600000,'by':'Admin'}
DB['farmmap/layout']={'plots':{'A3':{'claimable':True},'D1':{'claimable':True}},'settings':{'showNames':True}}
DB['plotWork/A3__H16']={'plotId':'A3','hhId':'H16','name':'Martinez','note':'Built it','at':now-86400000}
def p_flow(pg):
    ok('parent Home shows Clock in',pg.evaluate("document.querySelector('#app').innerText").count('CLOCK IN')==1)
    E(pg,"S_.ptab='news';A.r()");ok('Notices tab lists the announcement','Harvest day' in pg.evaluate("document.querySelector('#app').innerText"))
    E(pg,"S_.ptab='menu';S_.menuPage='map';A.r()");ok('Farm map renders with shared entries',pg.evaluate("document.querySelectorAll('.pl').length")>=40)
    E(pg,"A.plotOpen('A3')");ok('bed panel shows the work description','Built it' in pg.evaluate("document.querySelector('#sheet').innerText"))
    E(pg,"A.close();S_.ptab='home';A.r();S_.profile.activeClockIn=new Date(Date.now()-3*3600e3).toISOString();A.r()")
    ok('Home shows CLOCK OUT while clocked in','CLOCK OUT' in pg.evaluate("document.querySelector('#app').innerText"))
    E(pg,"A.clockOutModal()");ok('CLOCK OUT opens the wizard (page 1)','Check your time' in pg.evaluate("document.querySelector('#sheet').innerText"))
    E(pg,"A.close()");ok('Cancel closes it without saving',not [x for x in pg.evaluate('window.__W||[]') if x['path'] and x['path'].startswith('attendance')])
def a_flow(pg):
    t=pg.evaluate("document.querySelector('#nav').innerText");ok('admin top bar unchanged (5 tabs)',all(x in t for x in ['Home','Approvals','Households','Notices','Menu']))
    E(pg,"S_.tab='settings';A.r()");h=pg.evaluate("document.querySelector('#app').innerText")
    ok('Settings has Required fields, Clock-out options, Pace, Pod Commander','Required fields' in h and 'Clock-out options' in h and 'Pace' in h and 'Commander' in h)
    E(pg,"S_.tab='map';A.r()");ok('admin Farm map renders',pg.evaluate("document.querySelectorAll('.pl').length")>=40)
session(M,parent,p_flow);session(D,admin,a_flow)

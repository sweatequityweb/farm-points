import json,time,os
os.makedirs("/tmp/shots",exist_ok=True)
"""Test harness: runs the real app in headless Chromium with a FAKE Firebase (no network).
Start a server first:  cd gulayan && python3 -m http.server 8765
Then run:  python3 wiz.py   or   python3 smoke.py
The fake Firestore serves the DB dict below and records every write in window.__W (read it with pg.evaluate("window.__W")).
In the page, state is window.S_ and actions are window.A.  Needs: pip install playwright && playwright install chromium"""
from playwright.sync_api import sync_playwright
APP=b"export const initializeApp=()=>({});"
AUTH=b"export const getAuth=()=>({});export const onAuthStateChanged=(a,cb)=>{window.__authCb=cb};export const signInWithPopup=()=>{};export class GoogleAuthProvider{};export const signInWithEmailAndPassword=()=>{};export const signOut=()=>{};"
FS=b"""const D=()=>window.__DB||{};
export const getFirestore=()=>({});export const doc=(db,...p)=>({k:'doc',p:p.join('/')});export const collection=(db,...p)=>({k:'col',p:p.join('/')});
export const query=(c)=>c;export const where=()=>({});
export const onSnapshot=(ref,cb)=>{setTimeout(()=>{const db=D();if(ref.k==='doc'){const d=db[ref.p];cb({exists:()=>!!d,data:()=>d,id:ref.p.split('/').pop()})}else{const rows=Object.entries(db).filter(([k])=>k.startsWith(ref.p+'/')&&k.split('/').length===ref.p.split('/').length+1).map(([k,v])=>({id:k.split('/').pop(),data:()=>v}));cb({docs:rows,size:rows.length,forEach(f){rows.forEach(f)}})}},30);return()=>{}};
const W=(op)=>async(ref,data,opt)=>{(window.__W=window.__W||[]).push({op,path:ref&&ref.p,data:data===undefined?null:JSON.parse(JSON.stringify(data)),opt:opt||null})};
export const setDoc=W('set');export const updateDoc=W('update');export const deleteDoc=W('delete');export const addDoc=async(ref,data)=>{await W('add')(ref,data);return{id:'new'}};
export const getDoc=async(ref)=>{const d=(window.__DB||{})[ref.p];return{exists:()=>!!d,data:()=>d}};export const getDocs=async()=>({docs:[],forEach(){}});
export const writeBatch=()=>{const o=[];return{set(r,d,x){o.push(['set',r,d,x])},update(r,d){o.push(['update',r,d])},delete(r){o.push(['delete',r])},commit:async()=>{for(const [p,r,d,x] of o)await W(p)(r,d,x)}}};export const deleteField=()=>'__DEL__';"""
now=int(time.time()*1000)
DB={'config/program':{'yearStart':'2026-05-01','currentYear':'2026-2027','terms':[{'name':'Term 1','end':'2026-12-15','pct':33},{'name':'Term 2','end':'2027-03-15','pct':66},{'name':'Term 3','end':'2027-04-30','pct':100}],'pods':['1','2','3'],'crops':['Okra']},
 'users/p16':{'status':'active','householdId':'H16','role':'parent','email':'chelanbusiness@gmail.com'},
 'families/H16':{'members':{'m1':{'f':'Maria','l':'Martinez','r':'Mother','uid':'p16','email':'chelanbusiness@gmail.com','at':1}},'done':True}}
for i in range(1,37):
    DB[f'households/H{i:02d}']={'name':['Cruz','Dela Peña','Martinez','Santos','Reyes','Lim'][i%6],'pod':str(1+i%3),'availability':['Mon-AM','Sat-AM'],'targetType':'standard'}
DB['households/H16']['name']='Martinez';DB['households/H16']['pod']='3'
parent={'uid':'p16','email':'chelanbusiness@gmail.com'};admin={'uid':'adm','email':'admin@lla.edu'}
M={'width':390,'height':844};D={'width':1280,'height':900}
def ok(l,c):print('PASS' if c else 'FAIL',l)
def session(vp,user,fn,extra_db=None):
    with sync_playwright() as p:
        b=p.chromium.launch();ctx=b.new_context(viewport=vp,device_scale_factor=2 if vp['width']<600 else 1,has_touch=vp['width']<600,is_mobile=vp['width']<600);pg=ctx.new_page();errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('dialog',lambda d:d.accept())
        def route(r):
            u=r.request.url
            if 'firebase-app' in u:r.fulfill(body=APP,content_type='text/javascript')
            elif 'firebase-auth' in u:r.fulfill(body=AUTH,content_type='text/javascript')
            elif 'firebase-firestore' in u:r.fulfill(body=FS,content_type='text/javascript')
            elif 'xlsx' in u:r.fulfill(body=b'window.XLSX={}',content_type='text/javascript')
            elif u.startswith('http://localhost'):r.continue_()
            else:r.abort()
        pg.route('**/*',route);d=dict(DB);d.update(extra_db or {});pg.add_init_script('window.__DB='+json.dumps(d)+';localStorage.setItem("scene","off")')
        pg.goto('http://localhost:8765/index.html');pg.wait_for_timeout(400);pg.evaluate('u=>window.__authCb(u)',user);pg.wait_for_timeout(1300)
        fn(pg);b.close()
        if errs:print('PAGE ERRORS:',errs[:3])
E=lambda pg,s:(pg.evaluate(s),pg.wait_for_timeout(350))

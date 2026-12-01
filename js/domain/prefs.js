/* Personal display settings, remembered on this device. */
const SIZES={m:['Normal',1],l:['Large',1.12],xl:['Extra large',1.25]};
const get=()=>{try{return JSON.parse(localStorage.getItem('prefs')||'{}')}catch(e){return{}}};
const textSize=()=>SIZES[get().fs]?get().fs:'m';
function applyPrefs(){const z=SIZES[textSize()][1];document.body.style.zoom=z===1?'':String(z)}
function setPref(k,v){const p=get();p[k]=v;try{localStorage.setItem('prefs',JSON.stringify(p))}catch(e){}}
export {SIZES,applyPrefs,setPref,textSize};

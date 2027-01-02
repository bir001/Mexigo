/* PRO LABEL STUDIO: precision mm/inch canvas, drag/resize/rotate, snap grid, zoom,
   layers, undo/redo, rich elements, 11 variable-data sources, coloured categories,
   and a paid preset library (jewellery / garments / shipping). Free custom tools. */
const FONTS={sans:'system-ui,"Noto Sans","Noto Sans Devanagari",sans-serif',serif:'Georgia,"Noto Serif",serif',mono:'"Courier New",monospace'};
const QSIZES=[[100,15],[100,12],[92,15],[92,12],[90,15],[90,12],[63,11],[50,50],[50,25],[38,25]];
const JEWEL_SIZES=[[100,15],[100,12],[92,15],[92,12],[90,15],[90,12],[63,11]];
const LAND_CATS=[{id:'all',name:'All'},{id:'jewellery',name:'Jewellery'},{id:'garments',name:'MRP / Garments'},{id:'shipping',name:'Shipping'},{id:'custom',name:'Custom'}];
const GLYPHS=['★','♥','✔','✘','☎','✉','⚠','♻','☺','✿','❄','☀','✂','⚡','☂','♪'];
const TFMT=['DD-MM-YYYY','DD/MM/YY','DD MMM YYYY','MM/DD/YYYY','YYYY-MM-DD','HH:mm','DD-MM-YYYY HH:mm','MMM YYYY','DDD','YYYY-DDD'];
const DTFMT=[['DD-MM-YYYY','DD-MM-YYYY'],['DD/MM/YYYY','DD/MM/YYYY'],['DD/MM/YY','DD/MM/YY'],['DD MMM YYYY','DD MMM YYYY'],['DD MMM YY','DD MMM YY'],['MM/DD/YYYY','MM/DD/YYYY'],['YYYY-MM-DD','YYYY-MM-DD'],['HH:mm','HH:mm'],['HH:mm:ss','HH:mm:ss'],['DD-MM-YYYY HH:mm','DD-MM-YYYY HH:mm'],['MMM YYYY','MMM YYYY'],['DDD','Day of year (001–366)'],['YYYY-DDD','Year + day of year']];
const TPL_SAMPLE={name:'Asha Jewellers',price:'Rs 12,500',code:'MEX000123',cat:'Jewellery',date:'11/12/2026',time:'10:30 am',shop:'Asha Jewellers',purity:'22K 916',huid:'HUID-AB1234',gross:'8.420 g',net:'7.950 g',brand:'MEXIGO',size:'M',article:'ART-1042',mrp:'Rs 499',ean:'8901234567890',courier:'MEX Courier',awb:'MEX000123',buyer:'Customer Name\n12 MG Road\nBengaluru 560001\nPh: 98765 43210',seller:'Asha Jewellers\n45 Market Road\nMumbai 400001\nGSTIN: 27ABCDE1234F1Z5',order:'MEX000123',weight:'8.420',cod:'Rs 1,250',qty:'6',batch:'LOT-001',serial:'MEX000123',mfg:'01/06/2026',exp:'11/12/2027',gtin:'89012345678903',sscc:'189012345678901234',company:'Asha Traders'};
const VARFIELDS=[['name','Item / product name'],['price','Selling price'],['code','Barcode / code'],['cat','Category'],['date','Date'],['time','Time'],['shop','Shop name'],['purity','Purity / karat'],['huid','HUID'],['gross','Gross weight'],['net','Net weight'],['brand','Brand'],['size','Size'],['article','Article'],['mrp','MRP'],['ean','EAN / GTIN'],['courier','Courier'],['awb','AWB / tracking'],['buyer','Buyer address'],['seller','Seller address'],['order','Order ID'],['weight','Package weight'],['cod','COD / Prepaid'],['qty','Quantity'],['batch','Batch / lot'],['serial','Serial'],['mfg','Mfg date'],['exp','Expiry date'],['gtin','GTIN'],['sscc','SSCC']];
const CATS=[{id:'jewellery',name:'Jewellery',color:'var(--gold)',icon:'tag'},{id:'garments',name:'Garments / MRP',color:'var(--b)',icon:'file'},{id:'shipping',name:'Shipping',color:'var(--ok)',icon:'truck'},{id:'food',name:'Food / Grocery',color:'var(--bad)',icon:'box'},{id:'other',name:'Other',color:'var(--mut)',icon:'dots'}];
const TNAME={text:'Text',barcode:'Barcode',qr:'QR code',shape:'Shape',line:'Line',icon:'Icon',image:'Picture (legacy)',picture:'Picture',time:'Time',border:'Border',table:'Table'};
const TIC={
 edit:'<path d="M5 19l3.5-.8L19 7.7a1.9 1.9 0 000-2.7 1.9 1.9 0 00-2.7 0L5.8 15.5z"/><path d="M13.5 7.5l3 3"/>',
 align:'<path d="M4 4v16M8 8h9M8 12h6M8 16h8"/>',
 resize:'<rect x="4" y="4" width="16" height="16" rx="2.5"/><path d="M8.5 15.5l7-7M9.5 8.5h6v6"/>',
 variable:'<path d="M9 4.5c-2 0-3 1-3 3v2.2c0 1.2-.7 2-2 2.3 1.3.3 2 1.1 2 2.3v2.2c0 2 1 3 3 3M15 4.5c2 0 3 1 3 3v2.2c0 1.2.7 2 2 2.3-1.3.3-2 1.1-2 2.3v2.2c0 2-1 3-3 3"/><circle cx="12" cy="12" r="1.2"/>',
 layers:'<path d="M12 4l8 4.5-8 4.5-8-4.5z"/><path d="M4 12.5l8 4.5 8-4.5"/><path d="M4 16.5l8 4 8-4"/>',
 snap:'<path d="M6 4h4v8a2 2 0 004 0V4h4v8a6 6 0 01-12 0z"/><path d="M6 8h4M14 8h4"/>',
 serial:'<path d="M9.5 4L7.5 20M16.5 4l-2 16M5 9h15M4 15h15"/>',
 data:'<ellipse cx="12" cy="5.5" rx="7" ry="2.8"/><path d="M5 5.5v6.5c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V5.5"/><path d="M5 12v6.5c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V12"/>',
 guides:'<path d="M12 3v18" stroke-dasharray="2.5 2.5"/><rect x="4" y="6" width="6" height="4" rx="1"/><rect x="14" y="14" width="6" height="4" rx="1"/>',
 textminus:'<path d="M3.5 18L9 5l5.5 13M5.5 14h7"/><path d="M15 12h6"/>',
 textplus:'<path d="M3.5 18L9 5l5.5 13M5.5 14h7"/><path d="M18 9v6M15 12h6"/>',
 left:'<path d="M20 12H5M11 6l-6 6 6 6"/>',
 right:'<path d="M4 12h15M13 6l6 6-6 6"/>',
 up:'<path d="M12 20V5M6 11l6-6 6 6"/>',
 down:'<path d="M12 4v15M6 13l6 6 6-6"/>',
 save:'<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
 sparkles:'<path d="M11 3l1.8 5.2L18 10l-5.2 1.8L11 17l-1.8-5.2L4 10l5.2-1.8z"/><path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
 background:'<rect x="7" y="7" width="13" height="12" rx="2"/><path d="M7 15l3.5-3.2 3 2.7 2.5-2 4 3.5"/><path d="M4 16V6a2 2 0 012-2h10"/>',
 table:'<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 10h16M4 14.5h16M10 10v9"/>',
 rect:'<rect x="4" y="6" width="16" height="12" rx="1"/>',
 roundrect:'<rect x="4" y="6" width="16" height="12" rx="5"/>',
 ellipse:'<ellipse cx="12" cy="12" rx="8" ry="5.5"/>',
 multi:'<rect x="4" y="4" width="11" height="11" rx="2"/><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M12.5 15.5l2 2 4-4"/>'
};
const tico=(n,s=22)=>TIC[n]?`<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TIC[n]}</svg>`:I(n,s);
const SYMOPTS=SYMS.reduce((o,[a,b])=>(o[a]=b,o),{});
const newT=(o={})=>{const st=(typeof DB!=='undefined'&&DB.d&&DB.d.set)||{};const now=Date.now();return{id:uid(),name:'My label',w:50,h:25,paper:'gap',gap:3,mode:'auto',dir:0,tear:'off',shape:'rect',mirror:false,mirrorCopy:false,flip:false,dpi:203,unit:st.studioUnit==='in'?'in':'mm',snap:st.studioSnap===undefined?0:+st.studioSnap,cat:'food',els:[],rattail:null,autofill:null,across:1,gapMm:3,shape:'rect',radiusMm:3,bg:null,profileId:'',created:now,updated:now,...o}};

let ICONP=null;
function loadMXIcons(){if(window.MX_ICONS)return Promise.resolve(window.MX_ICONS);if(!ICONP)ICONP=new Promise(res=>{try{const s=document.createElement('script');s.src='mxicons.js';s.onload=()=>res(window.MX_ICONS||null);s.onerror=()=>res(null);(document.head||document.body).appendChild(s)}catch(e){res(null)}});return ICONP}

const LD={T:null,sel:[],hist:[],redo:[],multi:false,show:true,zm:1,k:1,k0:1,vrot:0,drag:null,QRC:{},DMC:{},IMG:{},BIMG:{},pctx:null,printVars:'',filterCat:'all',srcType:'',admin:false,noPrint:false,hook:null,afterClose:null,grid:false,snapOn:false,live:true,actual:false,szOpen:false,szStep:.5,szLock:null,_szSel:null,guidesOn:false,_guides:[],_match:null,_alignOpen:false,_undoT:null,land:'home',_auto:null,_upT:null,_ask:null,_askMode:'same',_askDates:{},_askFmt:{},_askKeep:null,_sq:null,_sqT:'',_sqDate:{},_sqCopies:1,_te:null,
 CATS,
 /* ---------- storage helpers ---------- */
 getStore(){try{const o=JSON.parse(localStorage.getItem('mx_studio_v1')||'{}');o.cats=o.cats||{};o.counters=o.counters||{};o.datasets=o.datasets||{};return o}catch(e){return{cats:{},counters:{},datasets:{}}}},
 saveStore(o){try{localStorage.setItem('mx_studio_v1',JSON.stringify(o))}catch(e){}},
 importRows(){try{return JSON.parse(localStorage.getItem('mx_studio_import_v1')||'[]')}catch(e){return[]}},
 saveImport(rows){try{localStorage.setItem('mx_studio_import_v1',JSON.stringify((rows||[]).slice(0,5000)))}catch(e){toast('Imported rows are too large to store offline')}},
 catInfo(id){return CATS.find(c=>c.id===id)||CATS[CATS.length-1]},
 /* ---------- value / date helpers ---------- */
 sub(t,v){return String(t??'').replace(/{(?!\{)(\w+)}(?!})/g,(m,k)=>v&&v[k]!==undefined?v[k]:m)},
 tcol(n,f){try{return getComputedStyle(document.documentElement).getPropertyValue(n).trim()||f}catch(e){return f}},
 fmtDate(f,d){const x=d instanceof Date?d:new Date(d||Date.now()),p=n=>String(n).padStart(2,'0'),M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const doy=Math.floor((x-new Date(x.getFullYear(),0,0))/864e5);
  return String(f||TFMT[0]).replace(/YYYY|YY|DDD|MMM|MM|DD|HH|mm|ss/g,k=>({YYYY:x.getFullYear(),YY:String(x.getFullYear()).slice(2),DDD:String(doy).padStart(3,'0'),MMM:M[x.getMonth()],MM:p(x.getMonth()+1),DD:p(x.getDate()),HH:p(x.getHours()),mm:p(x.getMinutes()),ss:p(x.getSeconds())}[k]))},
 offsetDate(base,amt,unit){const d=new Date(base instanceof Date?base:Date.now()),n=+amt||0;if(unit==='months')d.setMonth(d.getMonth()+n);else if(unit==='years')d.setFullYear(d.getFullYear()+n);else d.setDate(d.getDate()+n);return d},
 /* compatibility: old callers read LD.vars (Admin previews) */
 get vars(){return this.sampleVars()},
 sampleVars(){const d=new Date();return{name:'Text here',price:'₹2,450',code:'8901234567890',cat:'Jewellery',date:d.toLocaleDateString('en-IN'),time:d.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}),shop:DB.d.set.name||'My Shop',purity:'22K 916',huid:'HUID-AB1234',gross:'8.420 g',net:'7.950 g',brand:'MEXIGO',size:'M',article:'ART-1042',mrp:'₹1,299',ean:'8901234567890',courier:'FLIPKART',awb:'AWB1234567890',buyer:'Ravi Kumar\n12 MG Road\nBengaluru 560001\nPh: 98765 43210',seller:'MEXIGO Retail\n45 Market Road\nMumbai 400001\nGSTIN: 27ABCDE1234F1Z5',order:'OD-99887766',weight:'0.450 kg',cod:'PREPAID',qty:'1',batch:'LOT-2026-A',serial:'SN-000123',mfg:this.fmtDate('DD-MM-YYYY',d),exp:this.fmtDate('DD-MM-YYYY',this.offsetDate(d,180,'days')),gtin:'89012345678903',sscc:'189012345678901234'}},
 /* ---------- geometry ---------- */
 el(id){return this.T&&this.T.els.find(e=>e.id===id)},
 elDim(e){if(!e||e.type!=='line')return{w:+e.w||0,h:+e.h||0};const w=+e.w||0,h=+e.h||0,d=Math.max(.2,+e.sw||.3)+1;return +e.vert?{w:Math.max(w,d),h}:{w,h:Math.max(h,d)}},
 bbox(e){const d=this.elDim(e),a=(e.rot||0)*Math.PI/180,cx=e.x+e.w/2,cy=e.y+e.h/2,co=Math.abs(Math.cos(a)),si=Math.abs(Math.sin(a)),w=d.w*co+d.h*si,h=d.w*si+d.h*co;return{x:cx-w/2,y:cy-h/2,w,h}},
 unit(){return this.T&&this.T.unit==='in'?'in':'mm'},
 u2mm(v){return this.unit()==='in'?+v*25.4:+v},
 mm2u(v){return this.unit()==='in'?+v/25.4:+v},
 fu(v){return (this.unit()==='in'?+v/25.4:+v).toFixed(this.unit()==='in'?2:1)},
 snapVal(v){const s=this.snapOn&&this.T?Math.max(0,+this.T.snap||0):0;return s?Math.round(v/s)*s:Math.round(v*10)/10},
 isJewel(w,h){return JEWEL_SIZES.some(([a,b])=>Math.abs(a-(+w||0))<.51&&Math.abs(b-(+h||0))<.51)},
 geomFor(w,h){if(!this.isJewel(w,h))return null;const pw=+w>=90?55:+w>=62?38:Math.min(+w,Math.round(+w*.6*10)/10),printW=Math.max(10,Math.min(+w,pw));return{printW:+printW.toFixed(1),fold:+(printW/2).toFixed(1),tail:+(Math.max(0,+w-printW)).toFixed(1)}},
 area(T){const t=T||this.T||{},g=t.rattail||this.geomFor(t.w,t.h),w=g?Math.min(+t.w||0,+g.printW||0):(+t.w||0);return{x:0,y:0,w,h:+t.h||0,fold:g?+g.fold||0:0,tail:g?+g.tail||0:0,rat:!!g}},
 getPrintArea(T){const t=T||this.T||{},w=Math.max(1,+t.w||1),h=Math.max(1,+t.h||1),base=this.area(t),g=t.printArea||{},has=k=>g[k]!==undefined&&g[k]!==null&&g[k]!==''&&isFinite(+g[k]);
  let fold=has('fold')?+g.fold:has('front')?+g.front:base.fold,tailStart=has('tailStart')?+g.tailStart:has('back')?fold+ +g.back:has('tail')?w- +g.tail:base.w;
  if(!base.rat){fold=w/2;tailStart=w}
  fold=Math.max(base.rat?1:0,Math.min(w,fold));tailStart=Math.max(fold,Math.min(w,tailStart));
  let top=has('top')?+g.top:0,bottom=has('bottom')?+g.bottom:0;top=Math.max(0,Math.min(h,top));bottom=Math.max(0,Math.min(h-top,bottom));
  return{fold,tailStart,printW:tailStart,front:fold,back:Math.max(0,tailStart-fold),tail:Math.max(0,w-tailStart),top,bottom,w,h,rat:base.rat}},
 clampEl(T,e){const t=T||this.T,A=this.getPrintArea(t);if(!t||!e||!A.rat||A.tail<=0)return false;const b=this.bbox(e);if(b.x+b.w<=A.tailStart+1e-6)return false;const dx=Math.max(0,A.tailStart-b.w)-b.x;e.x=+(e.x+dx).toFixed(2);return true},
 muxW(T){const t=T||this.T||{},ac=Math.max(1,Math.min(4,+t.across||1)),gap=Math.max(0,Math.min(10,+t.gapMm||0)),w=+t.w||0;return ac*w+(ac-1)*gap},
 composeT(T){return Object.assign({},T,{w:this.muxW(T),across:1,gapMm:0})},
 compose(T,cvs){const ac=Math.max(1,Math.min(4,+((T||{}).across)||1));if(ac<2||!cvs||!cvs.length)return cvs;const gap=Math.max(0,Math.min(10,+((T||{}).gapMm)||0)),tw=cvs[0].width||1,gp=Math.round(gap*(tw/Math.max(1,+T.w||1))),out=[];
  for(let i=0;i<cvs.length;i+=ac){const row=cvs.slice(i,i+ac),W=ac*tw+(ac-1)*gp,H=cvs[0].height,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,H);row.forEach((cv,j)=>x.drawImage(cv,j*(tw+gp),0));out.push(c)}return out},
 printAreaDefault(T){const t=T||this.T||{},base=this.area(t);return{fold:base.fold,tailStart:base.w,top:0,bottom:0}},
 mirrorBBox(e,fold){const b=this.bbox(e);return{x:fold*2-(b.x+b.w),y:b.y,w:b.w,h:b.h}},
 mirrorEls(T){const t=T||this.T||{},A=this.getPrintArea(t);if(!A.rat||!t.mirrorCopy)return[];return (t.els||[]).filter(e=>{const b=this.bbox(e);return b.x+b.w/2<A.fold-(1e-6)}).map(e=>({e,b:this.mirrorBBox(e,A.fold)}))},
 /* ---------- runtime data ---------- */
 normCtx(c){return c&&c.vars?c:{vars:c||this.vars,inputs:{},lists:{},scanned:'',row:null,now:new Date(),copy:0,counters:{},asks:{}}},
 val(e,c){const v=this.normCtx(c),s=e.src||{type:'direct'};let r;
  try{r=(()=>{switch(s.type){
   case 'input':return v.inputs[e.id]!==undefined&&v.inputs[e.id]!==''?v.inputs[e.id]:(s.def||e.text||'');
   case 'datetime':return this.fmtDate(s.fmt||TFMT[0],v.now||new Date());
   case 'offset':return this.fmtDate(s.fmt||TFMT[0],this.offsetDate(v.now||new Date(),s.amt,s.unit));
   case 'counter':return v.counters[e.id]!==undefined?v.counters[e.id]:this.counterPeek(e);
   case 'field':return this.fieldVal(s,v);
   case 'db':return this.rowVal(v.row||this.dataRows(s)[0]||v.vars||{},s.field);
   case 'list':return v.lists[e.id]!==undefined?v.lists[e.id]:(s.def||(s.items&&s.items[0])||e.text||'');
   case 'check':return this.checkVal(s,v);
   case 'read':return v.scanned||s.def||e.text||'';
   case 'math':return this.mathVal(s,v);
   default:return this.sub(e.text,v.vars)}})()}catch(x){r=e.text||''}
  const out=this.tok(r,v);
  if(this.hasAsk(e)){const av=this.askVal(e,v);if(av!==null)return this.tok(av,v)}
  return out},
 tok(str,v){const s=String(str==null?'':str);if(s.indexOf('{{')<0)return s;const T=this._dsT||this.T,ds=T&&T.dsId?this.dsGet(T.dsId):null,tpl=!!(T&&T.tplSample);if(!ds&&!tpl&&!/\{\{\s*(#serial|#shop|#gstin|#address)\s*\}\}/i.test(s))return s;const rec=ds?Math.max(0,Math.min((ds.rows||[]).length-1,v&&v.rec!==undefined?+v.rec:+((T&&T.dsRec)||0))):0,row=(ds&&(ds.rows||[])[rec])||[],map={};if(ds)ds.columns.forEach((c,i)=>map[String(c).toLowerCase()]=row[i]);
  return s.replace(/\{\{\s*([^}]+?)\s*\}\}/g,(m,k)=>{const key=String(k).trim().toLowerCase();if(key==='#serial')return this.serialVal(v);const st=(DB&&DB.d&&DB.d.set)||{};if(key==='#shop'){const nm=String(st.name==null?'':st.name).trim();const def=/^(my shop|myshop)$/i.test(nm);return String(nm&&!def?nm:'Your Shop')}if(key==='#gstin')return String(st.gstin||'');if(key==='#address')return String(st.addr||'');if(ds){const q=map[key];return q!==undefined&&q!==null?String(q):''}return TPL_SAMPLE[key]!==undefined?TPL_SAMPLE[key]:m})},
 serialCfg(){const T=this._dsT||this.T,s=T&&T.serial?T.serial:{},cl=(v,a,b,d)=>{v=+v;return isFinite(v)?Math.max(a,Math.min(b,Math.round(v))):d},st=+s.start;return{start:isFinite(st)?Math.trunc(st):1,step:cl(s.step,1,100,1),digits:cl(s.digits,0,10,0),repeat:cl(s.repeat,1,999,1),prefix:String(s.prefix==null?'':s.prefix),suffix:String(s.suffix==null?'':s.suffix),cont:!!s.cont}},
 serFmt(n,c){c=c||this.serialCfg();let x=String(Math.abs(Math.trunc(n)));if(c.digits>0&&x.length<c.digits)x='0'.repeat(c.digits-x.length)+x;return c.prefix+(n<0?'-':'')+x+c.suffix},
 serAt(i,c){c=c||this.serialCfg();i=Math.max(0,Math.floor(+i||0));return this.serFmt(c.start+Math.floor(i/Math.max(1,c.repeat))*c.step,c)},
 serialVal(v){const c=this.serialCfg(),i=v&&v.si!==undefined?Math.max(0,Math.floor(+v.si||0)):0;return this.serFmt(c.start+Math.floor(i/Math.max(1,c.repeat))*c.step,c)},
 hasSerial(){return(this.T?this.T.els:[]).some(e=>e&&['text','barcode','qr'].includes(e.type)&&String(e.text||'').indexOf('{{#serial}}')>=0)},
 serSave(nv){const T=this._dsT||this.T;if(!T)return;T.serial=Object.assign({},T.serial,{start:Math.trunc(+nv||0)});try{const rec=DB.d.labels.find(x=>x.id===T.id);if(rec){rec.serial=Object.assign({},rec.serial,{start:Math.trunc(+nv||0)});DB.save()}}catch(e){}},
 serAdvance(lastSi){const c=this.serialCfg();if(!c.cont||!this.hasSerial()||!(+lastSi>=0))return;this.serSave(c.start+(Math.floor(lastSi/Math.max(1,c.repeat))+1)*c.step)},
 ruleFields(){return[['#serial','Serial']].concat(this.dsCols().map(c=>[c,c]))},
 ruleVal(field,ctx){const f=String(field||'').toLowerCase();if(!f)return null;if(f==='#serial'){if(!this.hasSerial())return null;return this.serialVal(ctx)}const T=this._dsT||this.T,ds=T&&T.dsId?this.dsGet(T.dsId):null;if(!ds)return null;const cols=ds.columns||[],i=cols.findIndex(c=>String(c).toLowerCase()===f);if(i<0)return null;const rec=Math.max(0,Math.min((ds.rows||[]).length-1,+((T&&T.dsRec)||0))),row=(ds.rows||[])[rec]||[];return row[i]==null?'':String(row[i])},
 ruleTest(a,op,b){a=String(a==null?'':a);b=String(b==null?'':b);switch(op){case 'is not':return a!==b;case 'contains':return a.toLowerCase().indexOf(b.toLowerCase())>=0;case 'is empty':return a.trim()==='';case 'is not empty':return a.trim()!=='';case '>':case '<':{const na=parseFloat(a),nb=parseFloat(b),num=isFinite(na)&&isFinite(nb);return num?(op==='>'?na>nb:na<nb):(op==='>'?a>b:a<b)}default:return a===b}},
 ruleState(e,ctx){const rs=Array.isArray(e&&e.rules)?e.rules.slice(0,3):[];if(!rs.length)return null;let hide=false,text=null,used=false;for(const r of rs){if(!r||!r.field)continue;const v=this.ruleVal(r.field,ctx);if(v===null)continue;used=true;const ok=this.ruleTest(v,r.op,r.value);if(r.action==='show'){if(!ok)hide=true}else if(r.action==='hide'){if(ok)hide=true}else if(r.action==='replace'&&e.type==='text'&&ok){text=String(r.text==null?'':r.text)}}return used?{hide,text}:null},
 ruleEl(e,rs){return rs&&rs.text!==null?Object.assign({},e,{text:rs.text,src:null}):e},
 ruleBadge(c,e,s){const x=(+e.x||0)*s,y=(+e.y||0)*s,fs=Math.max(7,Math.min(11,9*s));c.save();c.font=`700 ${fs}px ${FONTS.sans}`;const w=c.measureText('hidden').width+6,h=fs+4;c.fillStyle=this.tcol('--bad','#e11');c.globalAlpha=.95;c.fillRect(x,y,w,h);c.fillStyle='#fff';c.textAlign='left';c.textBaseline='top';c.fillText('hidden',x+3,y+2);c.restore()},
 askBadge(c,e,s){const b=this.bbox(e),fs=Math.max(6,Math.min(10,8*s));c.save();c.font=`700 ${fs}px ${FONTS.sans}`;const w=c.measureText('ask').width+6,h=fs+4,x=Math.max(0,(b.x+b.w)*s-w),y=(+e.y||0)*s;c.fillStyle=this.tcol('--b','#1F5BFF');c.globalAlpha=.92;c.fillRect(x,y,w,h);c.fillStyle='#fff';c.textAlign='left';c.textBaseline='top';c.fillText('ask',x+3,y+2);c.restore()},
 dsGet(id){const o=this.getStore();return id&&o.datasets?o.datasets[id]:null},
 dsCols(){const T=this.T,ds=T&&T.dsId?this.dsGet(T.dsId):null;return ds&&Array.isArray(ds.columns)?ds.columns:[]},
 fieldVal(s,v){const arr=(s.fields&&s.fields.length?s.fields:[s.field||'name']).map(f=>{const k=String(f).replace(/[{}]/g,'');return v.vars[k]!==undefined?v.vars[k]:this.sub(f,v.vars)});return this.trimVal(arr.filter(x=>x!==undefined&&x!==null&&x!=='').join(s.join===undefined?' ':s.join),s.trim)},
 trimVal(x,m){const s=String(x??'');if(m==='left')return s.replace(/^\s+/,'');if(m==='right')return s.replace(/\s+$/,'');if(m==='middle')return s.replace(/\s+/g,' ').trim();if(m==='both')return s.trim();return s},
 checkVal(s,v){const raw=this.sub(s.of||'{code}',v.vars);const ch=Barcode.check(s.algo||'mod10',raw);return s.append?raw+ch:ch},
 mathVal(s,v){const n=x=>{const z=parseFloat(String(this.sub(x||'0',v.vars)).replace(/[^0-9.\-]/g,''));return isNaN(z)?0:z};
  const op=(a,o,b)=>o==='-'?a-b:o==='*'?a*b:o==='/'?(b?a/b:0):o==='%'?(b?a%b:0):o==='^'?Math.pow(a,b):a+b;
  let r=n(s.a);r=op(r,s.op1||'+',n(s.b));if(s.c!==undefined&&String(s.c)!=='')r=op(r,s.op2||'+',n(s.c));
  return r.toFixed(Math.max(0,Math.min(6,+s.dec||0)))},
 counterKey(e){return (this.T&&this.T.id||'draft')+':'+e.id},
 counterState(e){const s=e.src||{},o=this.getStore(),k=this.counterKey(e);if(!o.counters[k])o.counters[k]={value:+s.start||1,used:0};return o.counters[k]},
 counterFmt(e,n){const s=e.src||{},len=Math.max(0,+s.len||0),fill=(s.fill||'0').slice(0,1)||'0';let x=String(Math.abs(Math.trunc(n)));if(len&&x.length<len)x=fill.repeat(len-x.length)+x;return(n<0?'-':'')+x},
 counterPeek(e){const st=this.counterState(e);return this.counterFmt(e,st.value)},
 counterNext(e){const s=e.src||{},o=this.getStore(),k=this.counterKey(e),st=o.counters[k]||(o.counters[k]={value:+s.start||1,used:0}),every=Math.max(1,+s.every||1);
  const val=st.value;st.used=(st.used||0)+1;if(st.used>=every){st.used=0;const dir=s.dir==='down'?-1:1,step=Math.max(1,Math.abs(+s.step||1));let nv=st.value+dir*step;
   const mn=s.min===''||s.min===undefined?null:+s.min,mx=s.max===''||s.max===undefined?null:+s.max;
   if(mn!==null&&nv<mn)nv=mn;if(mx!==null&&nv>mx)nv=mx;st.value=nv}
  this.saveStore(o);return this.counterFmt(e,val)},
 advanceCounters(ctx){if(!this.T)return;for(const e of this.T.els)if(e.src&&e.src.type==='counter')ctx.counters[e.id]=this.counterNext(e)},
 dataRows(src){const s=src||{};if(s.source==='customers')return(DB.d.custs||[]).map(c=>({...c,name:c.name||'',phone:c.phone||'',addr:c.addr||'',due:c.due||0,code:c.id||''}));
  if(s.source==='suppliers')return(DB.d.sups||[]).map(c=>({...c,name:c.name||'',phone:c.phone||'',addr:c.addr||'',due:c.due||0,code:c.id||''}));
  if(s.source==='import')return this.importRows();
  return(DB.d.prods||[]).map(p=>({...p,name:p.name||'',price:p.price||0,mrp:p.price||0,code:p.bc||'',ean:p.bc||'',cat:p.cat||'',qty:p.stock||0,stock:p.stock||0}))},
 rowVal(row,field){const f=String(field||'').replace(/[{}]/g,'');if(!row)return '';if(row[f]!==undefined)return row[f];const k=Object.keys(row).find(x=>x.toLowerCase()===f.toLowerCase());return k?row[k]:''},
 dbBatchEl(){return(this.T?this.T.els:[]).find(e=>e.src&&e.src.type==='db'&&e.src.batch)},
 inputEls(){return(this.T?this.T.els:[]).filter(e=>e.src&&e.src.type==='input')},
 listEls(){return(this.T?this.T.els:[]).filter(e=>e.src&&e.src.type==='list')},
 readEls(){return(this.T?this.T.els:[]).filter(e=>e.src&&e.src.type==='read')},
 freshCtx(){return{vars:{...this.sampleVars()},inputs:{},lists:{},scanned:'',row:null,now:new Date(),copy:0,counters:{},asks:{}}},
 /* ---------- ask at print (22J-quick-1) ---------- */
 hasAsk(e){return !!(e&&e.ask&&String(e.ask.name||'').trim())},
 askFields(T){const t=T||this.T,out=[],seen={};if(!t)return out;for(const e of (t.els||[])){if(!this.hasAsk(e))continue;const name=String(e.ask.name).trim(),k=name.toLowerCase();if(seen[k])continue;seen[k]=1;out.push({name,type:['text','num','date','code'].includes(e.ask.type)?e.ask.type:'text',def:e.ask.def==null?'':String(e.ask.def),col:e.ask.col?String(e.ask.col):'',e})}return out},
 askDefault(f){const tv=this.T&&this.T.askVals;if(tv&&tv[f.name]!==undefined&&tv[f.name]!=='')return String(tv[f.name]);return f.def||''},
 askVal(e,v){const a=e&&e.ask;if(!a||!String(a.name||'').trim())return null;const asks=(v&&v.asks)||{},n=String(a.name).trim();if(Object.prototype.hasOwnProperty.call(asks,n)){const x=asks[n];if(x!==undefined&&x!==null&&String(x)!=='')return String(x)}if(a.col){const cv=this.askColVal(a.col,v);if(cv!=='')return cv}if(a.def!==undefined&&a.def!==null&&String(a.def)!=='')return String(a.def);return null},
 askColVal(col,v){if(!col)return '';const row=v&&v.row;if(row&&row[col]!==undefined&&row[col]!==null)return String(row[col]);const T=this._dsT||this.T,ds=T&&T.dsId?this.dsGet(T.dsId):null;if(!ds)return '';const cols=ds.columns||[],i=cols.findIndex(c=>String(c).toLowerCase()===String(col).toLowerCase());if(i<0)return '';const n=(ds.rows||[]).length,rec=Math.max(0,Math.min(n-1,+((T&&T.dsRec)||0))),r=(ds.rows||[])[rec]||[];return r[i]==null?'':String(r[i])},
 askSave(){const T=this.T;if(!T||!this.askFields().length)return;const vals={...(T.askVals||{})},asks=(this.pctx&&this.pctx.asks)||{};for(const f of this.askFields()){const v=asks[f.name];if(v!==undefined&&v!==null&&String(v)!=='')vals[f.name]=String(v)}T.askVals=vals;const rec=(DB.d.labels||[]).find(x=>x.id===T.id);if(rec){rec.askVals=vals;try{DB.save()}catch(e){}}},
 /* ---------- async prep ---------- */
 async prep(T,c){const v=this.normCtx(c);if(!window.MX_ICONS&&(T.els||[]).some(e=>e.type==='icon'&&e.icon&&!e.iconData))await loadMXIcons();for(const e of T.els){
   if(e.type==='qr'){const s=this.val(e,v)||' ',ec=['L','M','Q','H'].includes(e.ec)?e.ec:'M',key=s+'|'+ec;if(!this.QRC[key]){try{const m=await Barcode.qr(s,{ec}),d=new Uint8Array(m.n*m.n);for(let r=0;r<m.n;r++)for(let k=0;k<m.n;k++)d[r*m.n+k]=m.dark(r,k)?1:0;this.QRC[key]={n:m.n,d}}catch(x){}}}
   if(e.type==='barcode'&&Barcode.isDatamatrix(e.sym||'code128')){const sym=e.sym||'datamatrix',val=this.val(e,v)||Barcode.sample(sym),key=sym+'|'+val;if(!this.DMC[key]){try{const m=Barcode.datamatrix(val,{qz:isFinite(+e.qz)?Math.max(0,Math.min(8,+e.qz)):1});if(m&&m.ok)this.DMC[key]=m}catch(x){}}}
   if(e.type==='barcode'&&Barcode.is2D(e.sym||'code128')&&!Barcode.isDatamatrix(e.sym||'code128')){const val=this.val(e,v)||' ',key=(e.sym||'')+'|'+val;let im=this.BIMG[key];
    if(!im||!im.src){im=this.BIMG[key]=new Image();try{const url=await Barcode.imageDataUrl(e.sym,val,{scale:3});if(url){const done=new Promise(res=>{im.onload=res;im.onerror=res});im.src=url;await done;if($('#ldcv')||$('#prv'))this.draw()}else delete this.BIMG[key]}catch(x){delete this.BIMG[key]}}
    else if(!im.complete)await new Promise(res=>{im.addEventListener('load',res,{once:true});im.addEventListener('error',res,{once:true})})}
   if(e.type==='image'&&e.src&&!this.IMG[e.src]){if(typeof Image==='undefined')continue;const im=this.IMG[e.src]=new Image();await new Promise(res=>{im.onload=()=>{res();if($('#ldcv'))this.draw()};im.onerror=res;im.src=e.src})}
   if(e.type==='picture'&&e.src&&e.src.k==='png'&&e.src.d&&!this.IMG[e.src.d]){const im=this.IMG[e.src.d]=new Image();await new Promise(res=>{im.onload=()=>{res();if($('#ldcv'))this.draw()};im.onerror=res;im.src=e.src.d})}
   {const bgs=T.bg&&T.bg.src;if(bgs&&bgs.k==='png'&&bgs.d&&!this.IMG[bgs.d]){const im=this.IMG[bgs.d]=new Image();await new Promise(res=>{im.onload=()=>{res();if($('#ldcv'))this.draw()};im.onerror=res;im.src=bgs.d})}}
   if(e.type==='icon'&&e.iconData&&e.iconData.k==='img'){for(const src of [e.iconData.b,e.iconData.w])if(src&&!this.IMG[src]){const im=this.IMG[src]=new Image();await new Promise(res=>{im.onload=()=>{res();if($('#ldcv'))this.draw()};im.onerror=res;im.src=src})}}}},
 /* ---------- painting ---------- */
 rr(c,x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()},
 wrap(c,t,w,tr){const out=[];const tw=x=>tr?c.measureText(x).width+tr*Math.max(0,[...x].length-1):c.measureText(x).width;String(t).split('\n').forEach(par=>{let cur='';par.split(' ').forEach(wd=>{const x=cur?cur+' '+wd:wd;if(tw(x)<=w||!cur)cur=x;else{out.push(cur);cur=wd}});out.push(cur)});return out},
 lw(c,t,tr){return tr?c.measureText(t).width+tr*Math.max(0,[...String(t)].length-1):c.measureText(t).width},
 fillSpaced(c,t,x,y,tr){if(!tr){c.fillText(t,x,y);return}const ta=c.textAlign;let sx=x;if(ta==='center'||ta==='right'){const tw=this.lw(c,t,tr);sx=ta==='center'?x-tw/2:x-tw;c.textAlign='left'}for(const ch of [...String(t)]){c.fillText(ch,sx,y);sx+=c.measureText(ch).width+tr}c.textAlign=ta},
 tableRows(e){if(Array.isArray(e.rows)&&e.rows.length)return e.rows.map(r=>Array.isArray(r)?r:[r]);const txt=String(e.rowsText||'');return txt.split(/\n/).filter(x=>x!=='').map(r=>r.split(/\t|,/).map(x=>x.trim()))},
 tabCells(e){if(Array.isArray(e.cells)&&e.cells.length)return e.cells.map(r=>(Array.isArray(r)?r.slice():[]).map(v=>String(v==null?'':v)));
  let rows=this.tableRows(e).map(r=>r.map(v=>String(v==null?'':v)));if(!rows.length)rows=[['',''],['','']];
  const n=Math.max(1,...rows.map(r=>r.length));return rows.map(r=>{const a=r.slice();while(a.length<n)a.push('');return a})},
 tabDataGet(e){const d=e&&e.tabData;let rpt=Math.round(+((d&&d.rpt)||5));rpt=Math.max(1,Math.min(20,isFinite(rpt)?rpt:5));let row=-1;if(d&&d.row!==undefined&&isFinite(+d.row))row=Math.trunc(+d.row);return{mode:d&&d.mode==='data'?'data':'off',rpt,start:d&&d.start==='first'?'first':'current',row}},
 tabDataEl(T){return(T?T.els:[]).find(e=>e&&e.type==='table'&&this.tabDataGet(e).mode==='data')||null},
 tabDataRpt(T){const e=this.tabDataEl(T);return e?this.tabDataGet(e).rpt:0},
 tabGroupStart(T,rec){const rpt=this.tabDataRpt(T),r=Math.max(0,Math.floor(+rec||0));return rpt>1?Math.floor(r/rpt)*rpt:r},
 tabAnchor(T,cur){const e=this.tabDataEl(T);return e&&this.tabDataGet(e).start!=='first'?this.tabGroupStart(T,cur):0},
 tabFit(e,td){const g=this.tabDim(e),d=td||this.tabDataGet(e),headerOn=!!(e.header||e.hdr)&&g.rows>1;let tpl=+d.row;if(!(tpl>=0&&tpl<g.rows))tpl=headerOn?Math.min(1,g.rows-1):0;if(headerOn&&tpl===0&&g.rows>1)tpl=1;const headerH=headerOn?Math.max(.1,g.rh[0]):0,avail=Math.max(.1,g.H-headerH),tplH=Math.max(.1,g.rh[tpl]),req=Math.max(1,Math.min(20,Math.round(+d.rpt||1)));let effective=req,rowH=tplH;if(tplH*req>avail+1e-6){const minH=Math.min(3,tplH),maxFit=Math.max(1,Math.floor((avail+1e-6)/minH));effective=Math.min(req,maxFit);rowH=Math.min(avail,Math.max(minH,Math.min(tplH,avail/effective)))}return{g,headerOn,tpl,headerH,avail,tplH,req,effective,rowH}},
 tabView(e,ctx){const T=this._dsT||this.T,ds=T&&T.dsId?this.dsGet(T.dsId):null,td=this.tabDataGet(e);if(!ds||!Array.isArray(ds.rows)||!ds.rows.length||td.mode!=='data')return null;const f=this.tabFit(e,td),g=f.g,n=ds.rows.length,cur=Math.max(0,Math.min(n-1,+((T&&T.dsRec)||0))),start=this.tabGroupStart(T,cur),count=Math.min(f.effective,n-start);if(count<1)return null;const base=ctx||{},cells=[],rowH=[],styles={},add=(src,rec,h)=>{const ri=cells.length;cells.push(g.cells[src].map(v=>this.tok(v,Object.assign({},base,rec===undefined?{}:{rec}))));rowH.push(h);if(e.cellStyle)for(let c=0;c<g.cols;c++){const o=e.cellStyle[src+','+c];if(o)styles[ri+','+c]=Object.assign({},o)}};let dataStart=0;if(f.headerOn){add(0,start,f.headerH);dataStart=1}for(let k=0;k<count;k++)add(f.tpl,start+k,f.rowH);const e2=Object.assign({},e,{cells,rowH,h:rowH.reduce((a,b)=>a+b,0),cellStyle:styles,header:0,hdr:f.headerOn?1:0});delete e2.merges;delete e2.rows;delete e2.rowsText;return{e:e2,dataStart,count,start,effective:f.effective,requested:f.req,tpl:f.tpl,headerOn:f.headerOn}},
 tabDim(e){const cells=this.tabCells(e),rows=Math.max(1,cells.length),cols=Math.max(1,...cells.map(r=>r.length)),W=Math.max(.1,+e.w||1),H=Math.max(.1,+e.h||1);
  cells.forEach(r=>{while(r.length<cols)r.push('')});while(cells.length<rows)cells.push(Array(cols).fill(''));
  let cw=Array.isArray(e.colW)&&e.colW.length===cols?e.colW.map(v=>Math.max(.01,+v||0)):null;
  if(cw){const s=cw.reduce((a,b)=>a+b,0)||1,k=W/s;cw=cw.map(v=>v*k)}else cw=Array(cols).fill(W/cols);
  let rh=Array.isArray(e.rowH)&&e.rowH.length===rows?e.rowH.map(v=>Math.max(.01,+v||0)):null;
  if(rh){const s=rh.reduce((a,b)=>a+b,0)||1,k=H/s;rh=rh.map(v=>v*k)}else rh=Array(rows).fill(H/rows);
  if(e.hdr&&rh.length>1){const avg=H/rh.length;if(rh[0]<avg*.6){const rest=rh.slice(1),sum=rest.reduce((a,b)=>a+b,0)||1,k=(H-avg)/sum;rh[0]=avg;for(let i=1;i<rh.length;i++)rh[i]=Math.max(.01,rh[i]*k)}}
  return{cells,rows,cols,cw,rh,W,H}},
 tabMerges(e){return Array.isArray(e.merges)?e.merges.filter(m=>m&&+m.rs>0&&+m.cs>0&&+m.r>=0&&+m.c>=0):[]},
 tabMergeAt(e,r,c,list){const A=list||this.tabMerges(e);for(const m of A)if(r>=+m.r&&r<+m.r+ +m.rs&&c>=+m.c&&c<+m.c+ +m.cs)return m;return null},
 tabSameMerge(e,r,c1,c2,list){const a=this.tabMergeAt(e,r,c1,list),b=this.tabMergeAt(e,r,c2,list);return !!(a&&b&&a===b)},
 tabStyle(e,r,c){const o=(e.cellStyle&&e.cellStyle[r+','+c])||{};return{al:o.al||(e.al||'l'),av:o.av||'m',fs:o.fs!==undefined?+o.fs:(+e.fs||2),b:o.b!==undefined?!!o.b:!!(r===0&&(e.header||e.hdr)),i:!!o.i,u:!!o.u,fit:o.fit===undefined?1:!!o.fit}},
 tabTable(){const e=this.sel.length===1?this.el(this.sel[0]):null;return e&&e.type==='table'?e:null},
 tabRange(e){const g=this.tabDim(e),s=this._tabSel||{r:0,c:0};let r1=Math.max(0,Math.min(g.rows-1,+s.r||0)),c1=Math.max(0,Math.min(g.cols-1,+s.c||0)),r2=Math.max(0,Math.min(g.rows-1,s.r2===undefined?r1:+s.r2||0)),c2=Math.max(0,Math.min(g.cols-1,s.c2===undefined?c1:+s.c2||0));return{r:Math.min(r1,r2),c:Math.min(c1,c2),r2:Math.max(r1,r2),c2:Math.max(c1,c2)}},
 tabCellAt(e,L){const g=this.tabDim(e);let ci=0,rj=0,x=0,y=0;for(let i=0;i<g.cols;i++){x+=g.cw[i];ci=i;if(L.x<x)break}for(let j=0;j<g.rows;j++){y+=g.rh[j];rj=j;if(L.y<y)break}return{r:rj,c:ci}},
 tabPrune(e){const g=this.tabDim(e);if(Array.isArray(e.merges)){e.merges=e.merges.filter(m=>m&&+m.rs>1||m&&+m.cs>1).filter(m=>+m.r>=0&&+m.c>=0&&+m.r+ +m.rs<=g.rows&&+m.c+ +m.cs<=g.cols);if(!e.merges.length)delete e.merges}
  if(e.cellStyle){Object.keys(e.cellStyle).forEach(k=>{const q=k.split(','),r=+q[0],c=+q[1];if(!(r<g.rows&&c<g.cols))delete e.cellStyle[k]});if(!Object.keys(e.cellStyle).length)delete e.cellStyle}},
 tabStrip(){const s=$('#ldtabstrip');if(!s)return;const e=this.tabTable();if(!e){s.classList.add('hide');s.innerHTML='';return}s.classList.remove('hide');const R=this.tabRange(e),mg=!!this.tabMergeAt(e,R.r,R.c);
  s.innerHTML=`<button type="button" onclick="LD.tabStripText()">Text</button><button type="button" onclick="LD.${mg?'tabSplit':'tabMerge'}()">${mg?'Split':'Merge'}</button><button type="button" onclick="LD.tabStyleSheet()">Style</button><button type="button" class="${this._tabMulti?'on':''}" onclick="LD.tabMode()">Select</button><button type="button" onclick="LD.tabRowSel()">Row</button><button type="button" onclick="LD.tabColSel()">Col</button><button type="button" onclick="LD.tabClear()">Clear</button>`},
 tabStripText(){const e=this.tabTable();if(!e)return;const R=this.tabRange(e),m=this.tabMergeAt(e,R.r,R.c);this.tableSheet(e,m?+m.r:R.r,m?+m.c:R.c)},
 tabMode(){this._tabMulti=!this._tabMulti;this.draw();this.tools()},
 tabRowSel(){const e=this.tabTable();if(!e)return;const R=this.tabRange(e);this._tabSel={r:R.r,c:0,r2:R.r2,c2:this.tabDim(e).cols-1};this.draw();this.tools()},
 tabColSel(){const e=this.tabTable();if(!e)return;const R=this.tabRange(e);this._tabSel={r:0,c:R.c,r2:this.tabDim(e).rows-1,c2:R.c2};this.draw();this.tools()},
 tabMerge(){const e=this.tabTable();if(!e)return;const R=this.tabRange(e),rs=R.r2-R.r+1,cs=R.c2-R.c+1;if(rs*cs<2)return toast('Select two or more cells');const A=this.tabMerges(e),hit=m=>m.r<R.r+rs&&+m.r+ +m.rs>R.r&&m.c<R.c+cs&&+m.c+ +m.cs>R.c;if(A.some(hit))return toast('This overlaps a merged cell');if(!e.merges)e.merges=[];e.merges.push({r:R.r,c:R.c,rs,cs});this.push();this.draw();this.tools()},
 tabSplit(){const e=this.tabTable();if(!e)return;const R=this.tabRange(e),A=this.tabMerges(e),m=A.find(m=>R.r>=+m.r&&R.r<+m.r+ +m.rs&&R.c>=+m.c&&R.c<+m.c+ +m.cs);if(!m)return toast('Select a merged cell');e.merges=A.filter(x=>x!==m);if(!e.merges.length)delete e.merges;this.push();this.draw();this.tools()},
 tabClear(){const e=this.tabTable();if(!e)return;const R=this.tabRange(e),g=this.tabDim(e),cells=g.cells.map(r=>r.slice());for(let r=R.r;r<=R.r2;r++)for(let c=R.c;c<=R.c2;c++)cells[r][c]='';e.cells=cells;this.push();this.draw()},
 tabBrd(e){const p=e.bpreset;if(!p)return{o:1,ih:e.grid!==0?1:0,iv:e.grid!==0?1:0};return{o:p!=='inner'&&p!=='horizontal'&&p!=='vertical'&&p!=='none'?1:0,ih:p==='all'||p==='inner'||p==='horizontal'?1:0,iv:p==='all'||p==='inner'||p==='vertical'?1:0}},
 tabBt(e){return e.bt===undefined?Math.max(.01,+e.sw||.18):Math.max(0,+e.bt)},
 tabBo(e){return e.bo===undefined?this.tabBt(e):Math.max(0,+e.bo)},
 tabBS(e){return ['dash','dot','double'].includes(e.bstyle)?e.bstyle:'solid'},
 tabBw(e,r,c){const o=(e.cellStyle&&e.cellStyle[r+','+c])||{};return o.bw!==undefined?Math.max(0,+o.bw):this.tabBt(e)},
 tabBsAt(e,r,c){const o=(e.cellStyle&&e.cellStyle[r+','+c])||{};return ['dash','dot','double'].includes(o.bs)?o.bs:this.tabBS(e)},
 tabFill(e,r,c){const o=(e.cellStyle&&e.cellStyle[r+','+c])||{};return o.fl||e.cfill||((e.hdr&&r===0)?'light':'none')},
 tabTc(e,r,c){const o=(e.cellStyle&&e.cellStyle[r+','+c])||{};if(o.tc)return o.tc;if(e.ctc)return e.ctc;return this.tabFill(e,r,c)==='black'?'w':'k'},
 tabPad(e,r,c){const o=(e.cellStyle&&e.cellStyle[r+','+c])||{};return o.pd!==undefined?Math.max(0,+o.pd):(e.cpad!==undefined?Math.max(0,+e.cpad):.35*(+e.fs||2))},
 tabFillRect(c,x,y,w,h,kind,s){if(kind==='black'||kind==='white'){c.fillStyle=kind==='black'?'#000':'#fff';c.fillRect(x,y,w,h);return}if(kind!=='light')return;const u=Math.max(1,Math.round(.35*s));
  if(c._tabPatU!==u||!c._tabPat){if(typeof document!=='undefined'){const cv=document.createElement('canvas');cv.width=cv.height=u*2;const q=cv.getContext('2d');q.fillStyle='#000';q.fillRect(0,0,u,u);c._tabPat=c.createPattern(cv,'repeat')||null;c._tabPatU=u}else c._tabPat=null}
  if(c._tabPat){c.fillStyle=c._tabPat;c.fillRect(x,y,w,h);return}
  c.fillStyle='#000';const st=u*2;for(let yy=0;yy<h;yy+=st)for(let xx=0;xx<w;xx+=st)c.fillRect(x+xx,y+yy,Math.min(u,w-xx),Math.min(u,h-yy))},
 tabSeg(c,x1,y1,x2,y2,th,style,s){if(!(th>0))return;const lw=Math.max(1,th*s);c.strokeStyle='#000';c.lineCap='butt';if(style==='double'){const ox=x1===x2?lw*.8:0,oy=y1===y2?lw*.8:0;c.lineWidth=Math.max(1,lw*.45);c.setLineDash([]);c.beginPath();c.moveTo(x1-ox,y1-oy);c.lineTo(x2-ox,y2-oy);c.stroke();c.beginPath();c.moveTo(x1+ox,y1+oy);c.lineTo(x2+ox,y2+oy);c.stroke();return}
  c.lineWidth=lw;if(style==='dash')c.setLineDash([3*s,2*s]);else if(style==='dot')c.setLineDash([Math.max(1,lw*.5),Math.max(1,lw*1.5)]);else c.setLineDash([]);c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();c.setLineDash([])},
 tabCellSet(k,v,def){const e=this.tabTable();if(!e)return;const set=this.tabTargets(e,this._tabScope||'cell');if(!e.cellStyle)e.cellStyle={};set.forEach(([r,c])=>{const key=r+','+c,o=e.cellStyle[key]||{};if(def!==undefined&&String(v)===String(def))delete o[k];else o[k]=v;if(Object.keys(o).length)e.cellStyle[key]=o;else delete e.cellStyle[key]});if(!Object.keys(e.cellStyle).length)delete e.cellStyle},
 tabTargets(e,scope){const g=this.tabDim(e),R=this.tabRange(e),out=[];if(scope==='all'){for(let r=0;r<g.rows;r++)for(let c=0;c<g.cols;c++)out.push([r,c])}else if(scope==='row'){for(let r=R.r;r<=R.r2;r++)for(let c=0;c<g.cols;c++)out.push([r,c])}else if(scope==='column'){for(let c=R.c;c<=R.c2;c++)for(let r=0;r<g.rows;r++)out.push([r,c])}else{for(let r=R.r;r<=R.r2;r++)for(let c=R.c;c<=R.c2;c++)out.push([r,c])}return out},
 tabStyleSheet(){const e=this.tabTable();if(!e)return;const R=this.tabRange(e),st=this.tabStyle(e,R.r,R.c),scope=this._tabScope||'cell';
  openSheet(`${this.sheetDone('LD.tabStyleDone()')}<h3>Cell style</h3><label class="lb">Horizontal align</label><div class="ldchips">${[['l','Left'],['c','Center'],['r','Right']].map(([k,l])=>`<button type="button" class="${st.al===k?'on':''}" onclick="LD.tabStyleSet('al','${k}')">${l}</button>`).join('')}</div>
   <label class="lb">Vertical align</label><div class="ldchips">${[['t','Top'],['m','Middle'],['b','Bottom']].map(([k,l])=>`<button type="button" class="${st.av===k?'on':''}" onclick="LD.tabStyleSet('av','${k}')">${l}</button>`).join('')}</div>
   <label class="lb">Font size</label><div class="ldstep" style="max-width:240px"><button type="button" aria-label="Smaller font" onclick="LD.tabStyleStep(-1)">−</button><b>${st.fs.toFixed(1)} mm</b><button type="button" aria-label="Larger font" onclick="LD.tabStyleStep(1)">+</button></div>
   <label class="lb">Text style</label><div class="ldchips"><button type="button" class="${st.b?'on':''}" onclick="LD.tabStyleSet('b',${st.b?0:1})">Bold</button><button type="button" class="${st.i?'on':''}" onclick="LD.tabStyleSet('i',${st.i?0:1})">Italic</button><button type="button" class="${st.u?'on':''}" onclick="LD.tabStyleSet('u',${st.u?0:1})">Underline</button><button type="button" class="${st.fit?'on':''}" onclick="LD.tabStyleSet('fit',${st.fit?0:1})">Auto-fit</button></div>
   <label class="lb">Apply to</label><div class="ldchips">${[['cell','Cell'],['row','Row'],['column','Column'],['all','All']].map(([k,l])=>`<button type="button" class="${scope===k?'on':''}" onclick="LD.tabStyleScope('${k}')">${l}</button>`).join('')}</div>`)},
 tabStyleScope(v){this._tabScope=v;this.tabStyleSheet()},
 tabStyleSet(k,v){const e=this.tabTable();if(!e)return;const set=this.tabTargets(e,this._tabScope||'cell');if(!e.cellStyle)e.cellStyle={};
  const def={al:e.al||'l',av:'m',fs:+(+e.fs||2),b:0,i:0,u:0,fit:1};set.forEach(([r,c])=>{const key=r+','+c,o=e.cellStyle[key]||{};if(k==='b'&&r===0&&(e.header||e.hdr))def.b=1;const dv=k==='b'?(r===0&&(e.header||e.hdr)?1:0):def[k];if(String(v)===String(dv))delete o[k];else o[k]=v;if(Object.keys(o).length)e.cellStyle[key]=o;else delete e.cellStyle[key]});
  if(!Object.keys(e.cellStyle).length)delete e.cellStyle;this.push();this.draw();this.tabStyleSheet()},
 tabStyleStep(d){const e=this.tabTable();if(!e)return;const R=this.tabRange(e),st=this.tabStyle(e,R.r,R.c);this.tabStyleSet('fs',+Math.max(.8,Math.min(10,st.fs+d*.2)).toFixed(1))},
 tabStyleDone(){this._tabStyleDirty=0;closeAll();this.draw();this.tools()},
  tabBScope(v){this._tabScope=v;this.tableSheet()},
 tabBrdSet(v){const e=this.tabTable();if(!e)return;e.bpreset=v;if(v==='all')e.grid=1;this.push();this.draw();this.tableSheet()},
 tabBtSet(d){const e=this.tabTable();if(!e)return;const n=+Math.max(0,Math.min(3,this.tabBt(e)+d*.1)).toFixed(1);if((this._tabScope||'table')==='table')e.bt=n;else this.tabCellSet('bw',n,this.tabBt(e));this.push();this.draw();this.tableSheet()},
 tabBoSet(d){const e=this.tabTable();if(!e)return;e.bo=+Math.max(0,Math.min(3,this.tabBo(e)+d*.1)).toFixed(1);this.push();this.draw();this.tableSheet()},
 tabBStyle(v){const e=this.tabTable();if(!e)return;if((this._tabScope||'table')==='table'){if(v==='solid')delete e.bstyle;else e.bstyle=v}else this.tabCellSet('bs',v,'solid');this.push();this.draw();this.tableSheet()},
 tabFillSet(v){const e=this.tabTable();if(!e)return;if((this._tabScope||'table')==='table'){if(v==='none')delete e.cfill;else e.cfill=v}else{const set=this.tabTargets(e,this._tabScope||'cell');if(!e.cellStyle)e.cellStyle={};set.forEach(([r,c])=>{const key=r+','+c,o=e.cellStyle[key]||{};o.fl=v;e.cellStyle[key]=o})}this.push();this.draw();this.tableSheet()},
 tabTcSet(v){const e=this.tabTable();if(!e)return;if((this._tabScope||'table')==='table')e.ctc=v;else{const set=this.tabTargets(e,this._tabScope||'cell');if(!e.cellStyle)e.cellStyle={};set.forEach(([r,c])=>{const key=r+','+c,o=e.cellStyle[key]||{};o.tc=v;e.cellStyle[key]=o})}this.push();this.draw();this.tableSheet()},
 tabPadSet(d){const e=this.tabTable();if(!e)return;const tbl=(this._tabScope||'table')==='table',R=this.tabRange(e),base=tbl?(e.cpad!==undefined?+e.cpad:.35*(+e.fs||2)):this.tabPad(e,R.r,R.c),n=+Math.max(0,Math.min(3,base+d*.1)).toFixed(1);if(tbl){if(Math.abs(n-.35*(+e.fs||2))<.05)delete e.cpad;else e.cpad=n}else this.tabCellSet('pd',n);this.push();this.draw();this.tableSheet()},
 tabHdr(){const e=this.tabTable();if(!e)return;e.hdr=e.hdr?0:1;if(!e.hdr)delete e.hdr;this.push();this.draw();this.tableSheet()},
 tableNewSheet(){const P=[['nutrition','Nutrition',7,2],['sizes','Size chart',5,4],['price','Price list',6,3],['care','Care info',3,2]];openSheet(`<h3>Table</h3><p class="mut">Pick a structure, start blank, or paste from a spreadsheet.</p><div class="ldchips" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px">${P.map(([k,n,r,c])=>`<button type="button" style="min-height:64px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;white-space:nowrap" onclick="LD.addTablePreset('${k}')"><b>${n}</b><small style="color:var(--mut);font-weight:500">${r} × ${c}</small></button>`).join('')}</div><div class="ldchips" style="margin-top:12px"><button type="button" style="flex:1 1 0;white-space:nowrap" onclick="LD.addTablePreset('blank')">Blank table</button><button type="button" style="flex:1 1 0;white-space:nowrap" onclick="LD.tabPasteSheet(0)">Paste table</button></div>`)},
 addTablePreset(k){const T=this.T;if(!T)return;const M={blank:{r:2,c:2},nutrition:{r:7,c:2,merges:[{r:0,c:0,rs:1,cs:2}],bo:.6,cellStyle:{'1,0':{b:1},'1,1':{b:1}}},sizes:{r:5,c:4,hdr:1},price:{r:6,c:3,header:1,bpreset:'horizontal'},care:{r:3,c:2,bpreset:'outer'}}[k]||{r:2,c:2};const cells=Array.from({length:M.r},()=>Array(M.c).fill('')),o={type:'table',w:Math.min(T.w-2,30),h:Math.min(T.h-2,18),cells,grid:1,fs:2,al:'l',sw:.18};if(M.merges)o.merges=M.merges;if(M.header)o.header=1;if(M.hdr)o.hdr=1;if(M.bo!==undefined)o.bo=M.bo;if(M.bpreset)o.bpreset=M.bpreset;if(M.cellStyle)o.cellStyle=M.cellStyle;closeAll();this.addEl(o)},
 tabPasteSheet(ex){this._tabPasteEx=!!ex;if(!ex)this._tabPasteHdr=this._tabPasteHdr?1:0;const hdr=!!this._tabPasteHdr;openSheet(`<h3>${ex?'Paste data':'Paste table'}</h3><p class="mut">Copy rows from Excel or Sheets, then paste below. Tab or comma separates columns.</p><textarea id="tab_paste" class="ldpaste" rows="5" placeholder="Paste rows here" oninput="LD.tabPastePreview()"></textarea><div class="ldchips" style="margin-top:8px"><button type="button" onclick="LD.tabPasteClip()">Paste</button>${ex?'':`<button type="button" id="tab_paste_hdr" class="${hdr?'on':''}" onclick="LD.tabPasteHdr()">Header row</button>`}</div><div id="tab_pv" class="mut" style="margin:10px 0">Paste rows to see a preview.</div><div class="acts"><button type="button" class="btn b" onclick="LD.tabPasteCreate()">${ex?'Apply':'Create'}</button></div>`)},
 tabPasteClip(){const done=t=>{const ta=$('#tab_paste');if(ta){ta.value=String(t==null?'':t);this.tabPastePreview()}};if(navigator.clipboard&&navigator.clipboard.readText)navigator.clipboard.readText().then(done).catch(()=>toast('Clipboard not available — paste in the box'));else toast('Clipboard not available — paste in the box')},
 tabPasteHdr(){this._tabPasteHdr=this._tabPasteHdr?0:1;const b=$('#tab_paste_hdr');if(b)b.classList.toggle('on',!!this._tabPasteHdr)},
 tabParse(text){const src=String(text==null?'':text).replace(/\r\n?/g,'\n');if(!src.trim())return{err:'Paste table data first'};const d=src.includes('\t')?'\t':src.includes(',')?',':'';let rows=[],row=[],cell='',q=false,i=0;while(i<src.length){const ch=src[i];
   if(q){if(ch==='"'){if(src[i+1]==='"'){cell+='"';i+=2;continue}q=false;i++;continue}cell+=ch;i++;continue}
   if(ch==='"'){q=true;i++;continue}
   if(d&&ch===d){row.push(cell);cell='';i++;continue}
   if(ch==='\n'){row.push(cell);rows.push(row);row=[];cell='';i++;continue}
   cell+=ch;i++}
  row.push(cell);rows.push(row);rows=rows.filter((r,idx)=>idx<rows.length-1||r.some(v=>String(v).trim()!==''));if(!rows.length)return{err:'Paste table data first'};
  rows=rows.map(r=>r.map(v=>String(v).replace(/^\s+|\s+$/g,'')));const cols=Math.max(1,...rows.map(r=>r.length));if(rows.length>20||cols>12)return{err:'Table too large, max 20 x 12'};rows.forEach(r=>{while(r.length<cols)r.push('')});return{rows,cols}},
 tabPastePreview(){const box=$('#tab_pv');if(!box)return;const ta=$('#tab_paste'),p=this.tabParse(ta?ta.value:'');if(p.err){box.innerHTML=`<span>${esc(p.err)}</span>`;return}const show=p.rows.slice(0,5);box.innerHTML=`<div style="display:grid;grid-template-columns:repeat(${p.cols},minmax(0,1fr));gap:1px;background:var(--ln);border:1px solid var(--ln);border-radius:8px;overflow:hidden">${show.map(r=>r.map(v=>`<span style="background:var(--sf);padding:6px;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(v||'')}</span>`).join('')).join('')}</div><small style="display:block;margin-top:6px">${p.rows.length} rows × ${p.cols} columns${p.rows.length>5?' · first 5 shown':''}</small>`},
 tabPasteCreate(){const ta=$('#tab_paste'),p=this.tabParse(ta?ta.value:'');if(p.err)return toast(p.err);const T=this.T;if(!T)return;
  if(this._tabPasteEx){const e=this.el(this.sel[0]);if(!e||e.type!=='table')return;const g=this.tabDim(e),R=this.tabRange(e),mg=this.tabMergeAt(e,R.r,R.c),sr=mg?+mg.r:R.r,sc=mg?+mg.c:R.c,nr=Math.max(g.rows,sr+p.rows.length),nc=Math.max(g.cols,sc+p.cols);if(nr>20||nc>12)return toast('Table too large, max 20 x 12');
   const cells=g.cells.map(r=>r.slice());while(cells.length<nr)cells.push(Array(nc).fill(''));cells.forEach(r=>{while(r.length<nc)r.push('')});p.rows.forEach((r,ri)=>r.forEach((v,ci)=>{if(sr+ri<nr&&sc+ci<nc)cells[sr+ri][sc+ci]=v}));e.cells=cells;
   if(Array.isArray(e.colW)){const cw=e.colW.slice(),base=cw[cw.length-1]||g.W/g.cols;while(cw.length<nc)cw.push(base);e.colW=cw}if(Array.isArray(e.rowH)){const rh=e.rowH.slice(),base=rh[rh.length-1]||g.H/g.rows;while(rh.length<nr)rh.push(base);e.rowH=rh}
   this.tabPrune(e);this.push();this.draw();this.tools();closeAll();toast('Data pasted');return}
  const o={type:'table',w:Math.min(T.w-2,30),h:Math.min(T.h-2,18),cells:p.rows,grid:1,fs:2,al:'l',sw:.18};if(this._tabPasteHdr)o.hdr=1;this._tabPasteHdr=0;closeAll();this.addEl(o)},
 tabLocal(e,p){const a=(e.rot||0)*Math.PI/180,cx=(+e.x||0)+(+e.w||0)/2,cy=(+e.y||0)+(+e.h||0)/2,dx=p.x-cx,dy=p.y-cy;return{x:dx*Math.cos(a)+dy*Math.sin(a)+(+e.w||0)/2,y:-dx*Math.sin(a)+dy*Math.cos(a)+(+e.h||0)/2}},
 tabGrip(e,p){const g=this.tabDim(e),L=this.tabLocal(e,p),R=22/Math.max(.01,this.k),off=14/Math.max(.01,this.k);if(L.x<-R||L.y<-R||L.x>g.W+R||L.y>g.H+R)return null;let best=null,bd=R,x=0,y=0;
  for(let i=1;i<g.cols;i++){x+=g.cw[i-1];const d=Math.hypot(L.x-x,L.y-off);if(d<bd){bd=d;best={m:'tc',i}}}
  for(let j=1;j<g.rows;j++){y+=g.rh[j-1];const d=Math.hypot(L.x-off,L.y-y);if(d<bd){bd=d;best={m:'tr',i:j}}}return best},
 tabGrips(c,e,s,u){const g=this.tabDim(e);c.save();c.translate(((+e.x||0)+(+e.w||0)/2)*s,((+e.y||0)+(+e.h||0)/2)*s);c.rotate((e.rot||0)*Math.PI/180);c.translate(-(+e.w||0)*s/2,-(+e.h||0)*s/2);
  c.fillStyle=this.tcol('--b','#1F5BFF');c.globalAlpha=.9;const off=7*(u||1),t=3*(u||1),l=14*(u||1);let x=0,y=0;
  for(let i=1;i<g.cols;i++){x+=g.cw[i-1]*s;c.fillRect(x-t/2,off,t,l)}
  for(let j=1;j<g.rows;j++){y+=g.rh[j-1]*s;c.fillRect(off,y-t/2,l,t)}c.restore()},
 tabOpenCell(r,c){const e=this.el(this.sel[0]);if(e&&e.type==='table')this.tableSheet(e,r,c)},
 async tabRC(axis,dir){const e=this.el(this.sel[0]);if(!e||e.type!=='table')return;const g=this.tabDim(e);if(axis==='r'){if(dir<0&&g.rows<=1)return toast('Keep at least 1 row');if(dir>0&&g.rows>=20)return toast('Maximum 20 rows')}else{if(dir<0&&g.cols<=1)return toast('Keep at least 1 column');if(dir>0&&g.cols>=12)return toast('Maximum 12 columns')}
  let cells=g.cells.map(r=>r.slice()),cw=g.cw.slice(),rh=g.rh.slice(),msg='';
  if(axis==='r'){if(dir>0){cells.push(Array(g.cols).fill(''));rh.push(rh[rh.length-1]||g.H/g.rows);msg='Row added'}else{if(cells[g.rows-1].some(v=>String(v).trim()!=='')){const ok=await mxConfirm('Delete row with text?',{okText:'Delete',danger:1});if(!ok)return}cells.pop();rh.pop();msg='Row deleted'}}
  else if(dir>0){cells.forEach(r=>r.push(''));cw.push(cw[cw.length-1]||g.W/g.cols);msg='Column added'}else{if(cells.some(r=>String(r[g.cols-1]).trim()!=='')){const ok=await mxConfirm('Delete column with text?',{okText:'Delete',danger:1});if(!ok)return}cells.forEach(r=>r.pop());cw.pop();msg='Column deleted'}
  e.cells=cells;if(axis==='r'){e.rowH=rh;if(!e.colW)e.colW=g.cw}else{e.colW=cw;if(!e.rowH)e.rowH=g.rh}
  this.tabPrune(e);this.push();this.draw();this.undoBar(msg,()=>{this.undo();if($('#sheet')&&$('#sheet').classList.contains('open'))this.tableSheet(this.el(this.sel[0]))});this.tableSheet(e,Math.min(this._tabSel?this._tabSel.r:0,cells.length-1),Math.min(this._tabSel?this._tabSel.c:0,cells[0].length-1))},
 tabCell(v){const e=this.el(this.sel[0]);if(!e||e.type!=='table'||!this._tabSel)return;const g=this.tabDim(e),cells=g.cells.map(r=>r.slice()),mg=this.tabMergeAt(e,this._tabSel.r,this._tabSel.c),tr=mg?+mg.r:this._tabSel.r,tc=mg?+mg.c:this._tabSel.c;cells[tr][tc]=String(v==null?'':v);e.cells=cells;this.draw()},
 tabSel(axis,dir){const e=this.el(this.sel[0]);if(!e||e.type!=='table')return;const g=this.tabDim(e),s=this._tabSel||{r:0,c:0};let r=s.r,c=s.c;if(axis==='r')r=Math.max(0,Math.min(g.rows-1,r+dir));else c=Math.max(0,Math.min(g.cols-1,c+dir));this.tableSheet(e,r,c)},
 tabEqual(k){const e=this.el(this.sel[0]);if(!e||e.type!=='table')return;const g=this.tabDim(e);if(k==='c')e.colW=Array(g.cols).fill(+(g.W/g.cols).toFixed(3));else e.rowH=Array(g.rows).fill(+(g.H/g.rows).toFixed(3));this.push();this.draw();toast(k==='c'?'Columns equal':'Rows equal')},
 tabFs(d){const e=this.el(this.sel[0]);if(!e||e.type!=='table')return;e.fs=+Math.max(.8,Math.min(10,(+e.fs||2)+d*.2)).toFixed(1);this.push();this.draw();this.tableSheet(e)},
 tabTog(k){const e=this.el(this.sel[0]);if(!e||e.type!=='table')return;if(k==='grid')e.grid=e.grid===0?1:0;else e[k]=e[k]?0:1;this.push();this.draw();this.tableSheet(e)},
 tabDataMode(m){const e=this.tabTable();if(!e)return;const d=this.tabDataGet(e);d.mode=m==='data'?'data':'off';e.tabData=d;this.push();this.draw();this.tableSheet(e)},
 tabDataStep(k,d){const e=this.tabTable();if(!e)return;const td=this.tabDataGet(e);if(k==='rpt')td.rpt=Math.max(1,Math.min(20,td.rpt+d));else{const f=this.tabFit(e,td),rows=[];for(let r=0;r<f.g.rows;r++)if(!(f.headerOn&&r===0))rows.push(r);let i=rows.indexOf(f.tpl);i=Math.max(0,Math.min(rows.length-1,i+d));if(rows.length)td.row=rows[i]}e.tabData=td;this.push();this.draw();this.tableSheet(e)},
 tabDataStart(v){const e=this.tabTable();if(!e)return;const d=this.tabDataGet(e);d.start=v==='first'?'first':'current';e.tabData=d;this.push();this.draw();this.tableSheet(e)},
 tabAl(v){const e=this.el(this.sel[0]);if(!e||e.type!=='table')return;e.al=v;this.push();this.draw();this.tableSheet(e)},
 tabDone(){const e=this.el(this.sel[0]);if(e)this.push();closeAll();this.tools();this.draw()},
 tableSheet(e,r,c){e=e||this.el(this.sel[0]);if(!e||e.type!=='table')return;const g=this.tabDim(e);let sr=Math.max(0,Math.min(g.rows-1,r===undefined?(this._tabSel?this._tabSel.r:0):r)),sc=Math.max(0,Math.min(g.cols-1,c===undefined?(this._tabSel?this._tabSel.c:0):c));const mg0=this.tabMergeAt(e,sr,sc);if(mg0){sr=+mg0.r;sc=+mg0.c}this._tabSel={r:sr,c:sc};const val=String(g.cells[sr][sc]||''),fs=+(+e.fs||2).toFixed(1),opened=!!($('#sheet')&&$('#sheet').classList.contains('open')),scope=this._tabScope||'table',bt=this.tabBt(e),bo=this.tabBo(e),bst=this.tabBS(e),cpad=this.tabPad(e,sr,sc),fl=this.tabFill(e,sr,sc),tc=this.tabTc(e,sr,sc),T=this.T,ds=T&&T.dsId?this.dsGet(T.dsId):null,td=this.tabDataGet(e),tfit=this.tabFit(e,td);
  openSheet(`${this.sheetDone('LD.tabDone()')}<h3>Table</h3><label class="lb">Rows</label><div class="ldstep" style="max-width:240px"><button type="button" aria-label="Fewer rows" onclick="LD.tabRC('r',-1)">−</button><b>${g.rows}</b><button type="button" aria-label="More rows" onclick="LD.tabRC('r',1)">+</button></div>
   <label class="lb">Columns</label><div class="ldstep" style="max-width:240px"><button type="button" aria-label="Fewer columns" onclick="LD.tabRC('c',-1)">−</button><b>${g.cols}</b><button type="button" aria-label="More columns" onclick="LD.tabRC('c',1)">+</button></div>
   <label class="lb">Cell ${sr+1}, ${sc+1}</label><input id="tab_cell" value="${esc(val)}" placeholder="Type cell text" autocomplete="off" oninput="LD.tabCell(this.value)">
   <div class="fg"><div><label class="lb">Cell row</label><div class="ldstep"><button type="button" aria-label="Previous row" onclick="LD.tabSel('r',-1)">−</button><b>${sr+1}</b><button type="button" aria-label="Next row" onclick="LD.tabSel('r',1)">+</button></div></div><div><label class="lb">Cell column</label><div class="ldstep"><button type="button" aria-label="Previous column" onclick="LD.tabSel('c',-1)">−</button><b>${sc+1}</b><button type="button" aria-label="Next column" onclick="LD.tabSel('c',1)">+</button></div></div></div>
   <label class="lb">Text size</label><div class="ldstep" style="max-width:240px"><button type="button" aria-label="Smaller text" onclick="LD.tabFs(-1)">−</button><b>${fs} mm</b><button type="button" aria-label="Larger text" onclick="LD.tabFs(1)">+</button></div>
   <label class="lb">Layout</label><div class="ldchips"><button type="button" onclick="LD.tabEqual('c')">Equal columns</button><button type="button" onclick="LD.tabEqual('r')">Equal rows</button></div>
   <label class="lb">Options</label><div class="ldchips"><button type="button" class="${e.header?'on':''}" onclick="LD.tabTog('header')">Bold first row</button><button type="button" class="${e.grid===0?'':'on'}" onclick="LD.tabTog('grid')">Grid lines</button></div>
   <label class="lb">Align</label><div class="ldchips">${[['l','Left'],['c','Center'],['r','Right']].map(([k,l])=>`<button type="button" class="${(e.al||'l')===k?'on':''}" onclick="LD.tabAl('${k}')">${l}</button>`).join('')}</div>
   <label class="lb">Borders</label><div class="ldchips" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">${[['all','All'],['outer','Outer'],['inner','Inner'],['horizontal','Horizontal'],['vertical','Vertical'],['none','None']].map(([k,l])=>`<button type="button" class="${(e.bpreset||'')===k?'on':''}" onclick="LD.tabBrdSet('${k}')">${l}</button>`).join('')}</div>
   <label class="lb">Border thickness</label><div class="ldstep" style="max-width:240px"><button type="button" aria-label="Thinner border" onclick="LD.tabBtSet(-1)">−</button><b>${bt.toFixed(1)} mm</b><button type="button" aria-label="Thicker border" onclick="LD.tabBtSet(1)">+</button></div>
   <label class="lb">Outer thickness</label><div class="ldstep" style="max-width:240px"><button type="button" aria-label="Thinner outer border" onclick="LD.tabBoSet(-1)">−</button><b>${bo.toFixed(1)} mm</b><button type="button" aria-label="Thicker outer border" onclick="LD.tabBoSet(1)">+</button></div>
   <label class="lb">Border style</label><div class="ldchips">${[['solid','Solid'],['dash','Dashed'],['dot','Dotted'],['double','Double']].map(([k,l])=>`<button type="button" class="${bst===k?'on':''}" onclick="LD.tabBStyle('${k}')">${l}</button>`).join('')}</div>
   <label class="lb">Apply to</label><div class="ldchips">${[['table','Table'],['row','Row'],['column','Column'],['cell','Cell']].map(([k,l])=>`<button type="button" class="${scope===k?'on':''}" onclick="LD.tabBScope('${k}')">${l}</button>`).join('')}</div>
   <label class="lb">Cell fill</label><div class="ldchips">${[['none','None'],['black','Black'],['white','White'],['light','Light']].map(([k,l])=>`<button type="button" class="${fl===k?'on':''}" onclick="LD.tabFillSet('${k}')">${l}</button>`).join('')}</div>
   <label class="lb">Text colour</label><div class="ldchips">${[['k','Black'],['w','White']].map(([k,l])=>`<button type="button" class="${tc===k?'on':''}" onclick="LD.tabTcSet('${k}')">${l}</button>`).join('')}</div>
   <label class="lb">Cell padding</label><div class="ldstep" style="max-width:240px"><button type="button" aria-label="Less padding" onclick="LD.tabPadSet(-1)">−</button><b>${cpad.toFixed(1)} mm</b><button type="button" aria-label="More padding" onclick="LD.tabPadSet(1)">+</button></div>
   <label class="lb">Header</label><div class="ldchips"><button type="button" class="${e.hdr?'on':''}" onclick="LD.tabHdr()">Header row</button></div>
   ${ds?`<details class="ldadv" ${td.mode==='data'?'open':''}><summary>Data rows</summary><div class="ldchips"><button type="button" class="${td.mode==='off'?'on':''}" onclick="LD.tabDataMode('off')">Off</button><button type="button" class="${td.mode==='data'?'on':''}" onclick="LD.tabDataMode('data')">From data</button></div>${td.mode==='data'?`<label class="lb">Records per table</label><div class="ldstep" style="max-width:240px"><button type="button" aria-label="Fewer records per table" onclick="LD.tabDataStep('rpt',-1)">−</button><b>${td.rpt}</b><button type="button" aria-label="More records per table" onclick="LD.tabDataStep('rpt',1)">+</button></div><label class="lb">Start from</label><div class="ldchips"><button type="button" class="${td.start==='current'?'on':''}" onclick="LD.tabDataStart('current')">Current record</button><button type="button" class="${td.start==='first'?'on':''}" onclick="LD.tabDataStart('first')">First record</button></div><label class="lb">Row to repeat</label><div class="ldstep" style="max-width:240px"><button type="button" aria-label="Earlier row" onclick="LD.tabDataStep('row',-1)">−</button><b>Row ${tfit.tpl+1}</b><button type="button" aria-label="Later row" onclick="LD.tabDataStep('row',1)">+</button></div>${tfit.effective<tfit.req?`<div class="ldmsg warn" style="margin:8px 0">Only ${tfit.effective} rows fit</div>`:''}`:''}</details>`:''}
   <button type="button" class="btn o w" style="margin:10px 0" onclick="LD.tabPasteSheet(1)">Paste data</button>
   ${this.rulesBlock(e)}`);
  if(!opened)setTimeout(()=>{const f=$('#tab_cell');if(f&&f.focus){f.focus();try{f.setSelectionRange(f.value.length,f.value.length)}catch(x){}}},60)},
 drawTable(c,e,s,editing,ctx,view){
  const g=this.tabDim(e),W=g.W*s,H=g.H*s,rows=g.rows,cols=g.cols,fs=Math.max(1,(e.fs||2)*s),xs=[0],ys=[0],mgAll=this.tabMerges(e),brd=this.tabBrd(e),lw=Math.max(1,(e.sw||.18)*s);
  g.cw.forEach(v=>xs.push(xs[xs.length-1]+v*s));g.rh.forEach(v=>ys.push(ys[ys.length-1]+v*s));
  const newB=!!(e.bpreset||e.bt!==undefined||e.bo!==undefined||e.bstyle||e.cfill||e.cpad!==undefined||e.hdr||(e.cellStyle&&Object.keys(e.cellStyle).length));
  try{g.cells.forEach((row,ri)=>row.forEach((cell,ci)=>{const mg=this.tabMergeAt(e,ri,ci,mgAll);if(mg&&(mg.r!==ri||mg.c!==ci))return;const rs=mg?mg.rs:1,cs=mg?mg.cs:1,x=xs[ci],cy=ys[ri],cw=xs[ci+cs]-x,ch=ys[ri+rs]-cy,fl=this.tabFill(e,ri,ci);if(fl&&fl!=='none')this.tabFillRect(c,x,cy,cw,ch,fl,s)}))}catch(err){}
  try{
   if(!newB){c.save();c.lineWidth=lw;c.lineJoin='miter';c.strokeRect(0,0,W,H);if(e.grid!==0){c.beginPath();
    if(!mgAll.length){for(let i=1;i<cols;i++){c.moveTo(xs[i],0);c.lineTo(xs[i],H)}for(let j=1;j<rows;j++){c.moveTo(0,ys[j]);c.lineTo(W,ys[j])}}
    else{for(let i=1;i<cols;i++)for(let r=0;r<rows;r++){if(this.tabSameMerge(e,r,i-1,i,g))continue;c.moveTo(xs[i],ys[r]);c.lineTo(xs[i],ys[r+1])}for(let j=1;j<rows;j++)for(let ci=0;ci<cols;ci++){if(this.tabSameMerge(e,j-1,j,ci,g))continue;c.moveTo(xs[ci],ys[j]);c.lineTo(xs[ci+1],ys[j])}}c.stroke()}c.restore()}
   else{
    if(brd.o)this.tabOuter(c,0,0,W,H,this.tabBo(e),this.tabBS(e),s);
    if(brd.iv)for(let i=1;i<cols;i++)for(let r=0;r<rows;r++){if(this.tabSameMerge(e,r,i-1,i,g))continue;const th=Math.max(this.tabBw(e,r,i-1),this.tabBw(e,r,i));this.tabSeg(c,xs[i],ys[r],xs[i],ys[r+1],th,this.tabBsAt(e,r,i-1),s)}
    if(brd.ih)for(let j=1;j<rows;j++)for(let ci=0;ci<cols;ci++){if(this.tabSameMerge(e,j-1,j,ci,g))continue;let th=Math.max(this.tabBw(e,j-1,ci),this.tabBw(e,j,ci));if(e.hdr&&j===1){const r0=ys[1]-ys[0],r1=(j+1<rows?ys[j+1]-ys[j]:r0);th=Math.max(th,Math.min(this.tabBo(e)*1.6,r0*.28,r1*.28))}this.tabSeg(c,xs[ci],ys[j],xs[ci+1],ys[j],th,this.tabBsAt(e,j-1,ci),s)}
   }
  }catch(err){try{this.tabOuter(c,0,0,W,H,this.tabBo(e),this.tabBS(e),s)}catch(x){}}
  try{g.cells.forEach((row,ri)=>{row.forEach((cell,ci)=>{const mg=this.tabMergeAt(e,ri,ci,mgAll);if(mg&&(mg.r!==ri||mg.c!==ci))return;const rs=mg?mg.rs:1,cs=mg?mg.cs:1,x=xs[ci],cy=ys[ri],cw=xs[ci+cs]-x,ch=ys[ri+rs]-cy;
    let str=String(cell==null?'':cell);if(!view)str=this.tok(str,ctx);if(!str&&(rs>1||cs>1)){for(let j=ri;j<ri+rs&&!str;j++)for(let k=ci;k<ci+cs&&!str;k++){str=String(g.cells[j][k]||'');if(!view)str=this.tok(str,ctx)}}
    const st=this.tabStyle(e,ri,ci),pd=Math.max(1,this.tabPad(e,ri,ci)*s),tkind=this.tabTc(e,ri,ci);
    if(!str){if(editing&&(!view||ri<=view.dataStart)){c.save();c.beginPath();c.rect(x,cy,cw,ch);c.clip();c.globalAlpha=.45;c.fillStyle=this.tcol('--mut','#5F6E96');const hf=Math.max(1,Math.min(fs*.72,ch*.5,(cw-pd*2)/6.4));c.font=`500 ${hf}px ${FONTS[e.font||'sans']}`;c.textAlign='center';c.textBaseline='middle';c.fillText('tap to type',x+cw/2,cy+ch/2);c.restore()}return}
    c.save();c.beginPath();c.rect(x,cy,cw,ch);c.clip();let f=Math.max(1,st.fs*s);const setF=()=>c.font=`${st.i?'italic ':''}${st.b?700:500} ${f}px ${FONTS[e.font||'sans']}`;setF();const mw=Math.max(.1,cw-pd*2),mh=Math.max(.1,ch-pd*.6);
    if(st.fit)while(f>1&&(c.measureText(str).width>mw||f>mh)){f=Math.max(1,f*.92);setF()}
    const tw=c.measureText(str).width;c.textBaseline='middle';c.textAlign=st.al==='c'?'center':st.al==='r'?'right':'left';const ty=st.av==='t'?cy+pd*.8+f*.55:st.av==='b'?cy+ch-pd*.8-f*.55:cy+ch/2,tx=st.al==='c'?x+cw/2:st.al==='r'?x+cw-pd:x+pd;
    c.fillStyle=tkind==='w'?'#fff':'#000';c.fillText(str,tx,ty);if(st.u){const ux=st.al==='c'?tx-tw/2:st.al==='r'?tx-tw:tx;c.fillRect(ux,ty+f*.42,Math.max(1,tw),Math.max(1,f*.06))}c.restore()})});}catch(err){}
  if(editing&&view&&view.dataStart<rows-1){try{c.save();c.fillStyle='#fff';c.globalAlpha=.6;c.fillRect(0,ys[view.dataStart+1],W,H-ys[view.dataStart+1]);c.restore()}catch(err){}}
  if(editing&&this.sel.includes(e.id)){try{const R=this.tabRange(e),rx=xs[R.c],ry=ys[R.r],rx2=xs[R.c2+1],ry2=ys[R.r2+1];c.save();c.strokeStyle=this.tcol('--b','#1F5BFF');c.lineWidth=Math.max(2,lw*1.6);c.setLineDash([]);c.strokeRect(rx,ry,rx2-rx,ry2-ry);c.restore()}catch(err){}}
 },
 tabOuter(c,x,y,w,h,th,style,s){if(!(th>0))return;const lw=Math.max(1,th*s);c.save();c.strokeStyle='#000';c.lineJoin='miter';c.lineCap='butt';
  if(style==='double'){c.lineWidth=Math.max(1,lw*.45);c.setLineDash([]);const o=lw*.9;c.strokeRect(x+o,y+o,Math.max(0,w-o*2),Math.max(0,h-o*2));c.strokeRect(x+o*2.4,y+o*2.4,Math.max(0,w-o*4.8),Math.max(0,h-o*4.8))}
  else{c.lineWidth=lw;c.setLineDash(style==='dash'?[3*s,2*s]:style==='dot'?[Math.max(1,lw*.5),Math.max(1,lw*1.5)]:[]);c.strokeRect(x,y,w,h)}
  c.setLineDash([]);c.restore()},

 paintEl(c,e,s,ctx,editing){const v=this.normCtx(ctx),w=e.w*s,h=e.h*s;c.save();c.translate((e.x+e.w/2)*s,(e.y+e.h/2)*s);c.rotate((e.rot||0)*Math.PI/180);c.translate(-w/2,-h/2);c.fillStyle='#000';c.strokeStyle='#000';const t=e.type;
  if(t==='text'||t==='time'){const str=t==='time'?this.fmtDate(e.fmt||TFMT[0],v.now):this.val(e,v),has=e.inv;c.beginPath();c.rect(0,0,w,h);c.clip();if(has){c.fillRect(0,0,w,h);c.fillStyle='#fff'}
   const lsp=+e.lsp>0?+e.lsp:1.2,tr=(+e.ltr||0)*s;
   let fs=Math.max(1,(e.fs||3)*s);const font=()=>`${e.i?'italic ':''}${e.b?700:500} ${fs}px ${FONTS[e.font||'sans']}`;c.font=font();c.textBaseline='top';c.textAlign=e.al==='c'?'center':e.al==='r'?'right':'left';let lines=this.wrap(c,str,w,tr);
   if(e.fit){let guard=0;while(fs>1.5&&lines.length*fs*lsp>h&&guard++<40){fs*=.93;c.font=font();lines=this.wrap(c,str,w,tr)}}
   const x=e.al==='c'?w/2:e.al==='r'?w:0,lh=fs*lsp;lines.forEach((ln,i)=>{this.fillSpaced(c,ln,x,i*lh,tr);if(e.u){const tw=this.lw(c,ln,tr),x0=e.al==='c'?x-tw/2:e.al==='r'?x-tw:x;c.fillRect(x0,i*lh+fs*1.05,tw,Math.max(1,fs*.07))}})}
  else if(t==='barcode'){const sym=e.sym||'code128',val=this.val(e,v)||Barcode.sample(sym),isDM=Barcode.isDatamatrix(sym),chk=isDM?Barcode.validate(sym,val):(Barcode.is2D(sym)?{ok:true}:Barcode.validate(sym,val));
   if(!chk.ok){c.font=`600 ${Math.max(8,Math.min(w,h)*.16)}px ${FONTS.sans}`;c.fillStyle='#000';c.textAlign='center';c.textBaseline='middle';c.fillText('Invalid data',w/2,h/2)}
   else if(isDM){const key=sym+'|'+val;let m=this.DMC[key];if(!m){try{m=Barcode.datamatrix(val,{qz:isFinite(+e.qz)?Math.max(0,Math.min(8,+e.qz)):1});if(m&&m.ok)this.DMC[key]=m;else m=null}catch(x){m=null}}
    if(m){const z=Math.min(w,h),ox=(w-z)/2,oy=(h-z)/2,qz=Math.max(0,Math.min(8,isFinite(+e.qz)?+e.qz:1)),u=z/(m.n+qz*2);for(let r=0;r<m.n;r++)for(let k=0;k<m.n;k++)if(m.dark(r,k))c.fillRect(ox+(k+qz)*u,oy+(r+qz)*u,u+.3,u+.3)}else{c.strokeRect(0,0,w,h);c.font=`500 ${Math.max(8,Math.min(w,h)*.12)}px ${FONTS.sans}`;c.textAlign='center';c.textBaseline='middle';c.fillText('Data Matrix',w/2,h/2)}}
   else if(Barcode.is2D(sym)){const im=this.BIMG[sym+'|'+val];if(im&&im.complete&&im.naturalWidth)c.drawImage(im,0,0,w,h);else{c.strokeRect(0,0,w,h);c.font=`500 ${Math.max(8,Math.min(w,h)*.12)}px ${FONTS.sans}`;c.textAlign='center';c.textBaseline='middle';c.fillText('PDF417',w/2,h/2);c.font=`500 ${Math.max(6,Math.min(w,h)*.07)}px ${FONTS.sans}`;c.fillText('loads offline after first use',w/2,h*.62)}}
   else{const b=Barcode.bars(sym,val,{set:e.set,bearer:e.bearer}),tot=b.mods.reduce((a,x)=>a+x[1],0),q=b.quiet||10,th=e.show?Math.min(h*.3,(e.fs||2.2)*s):0,ab=!!th&&String(e.pos||'below')==='above',bh=h-(th?th+.4*s:0),u=w/(tot+q*2),y0=ab?th+.4*s:0;let x=q*u;b.mods.forEach(([bar,wd])=>{if(bar)c.fillRect(x,y0,wd*u,bh);x+=wd*u});
    if(b.bearer){const z=Math.max(1,u*1.2);c.fillRect(0,y0,w,z);c.fillRect(0,y0+bh-z,w,z)}
    if(th){c.font=`500 ${th}px ${FONTS.sans}`;c.textAlign='center';c.textBaseline='top';c.fillText(b.text||val,w/2,ab?0:y0+bh+.4*s)}}}
  else if(t==='qr'){const val=this.val(e,v)||' ',m=this.QRC[val+'|'+(['L','M','Q','H'].includes(e.ec)?e.ec:'M')],z=Math.min(w,h),qz=Math.max(0,Math.min(8,isFinite(+e.qz)?+e.qz:1));if(m){const u=z/(m.n+qz*2);for(let r=0;r<m.n;r++)for(let k=0;k<m.n;k++)if(m.d[r*m.n+k])c.fillRect((k+qz)*u,(r+qz)*u,u+.3,u+.3)}else{c.strokeRect(0,0,z,z);c.font=`500 ${Math.max(7,z*.1)}px ${FONTS.sans}`;c.textAlign='center';c.textBaseline='middle';c.fillText('QR',z/2,z/2)}}
  else if(t==='shape'){const isNm=v=>['none','black','white'].includes(v),named=isNm(e.fill)?e.fill:(isNm(e.fillc)?e.fillc:''),hasO=isFinite(+e.outlineMm)&&e.outlineMm!=='',swv=hasO?+e.outlineMm:(isFinite(+e.sw)?+e.sw:.3),rv=isFinite(+e.radiusMm)&&e.radiusMm!==''?+e.radiusMm:(isFinite(+e.r)&&e.r!==''?+e.r:null);
   const path=(ins,lw)=>{c.beginPath();if(e.kind==='ellipse')c.ellipse(w/2,h/2,Math.max(1,w/2-ins),Math.max(1,h/2-ins),0,0,7);else if(e.kind==='round'){const rad=rv!==null?Math.min(Math.max(0,rv)*s,Math.min(w-ins*2,h-ins*2)/2):Math.min(w,h)*.22;this.rr(c,ins,ins,w-ins*2,h-ins*2,rad)}else c.rect(ins,ins,w-ins*2,h-ins*2)};
   if(!named&&!hasO){const lw=Math.max(1,(e.sw||.3)*s);c.lineWidth=lw;path(lw/2,lw);e.fill?c.fill():c.stroke()}
   else{const lw=Math.max(1,swv*s);c.lineWidth=lw;path(swv>0?lw/2:0,lw);const mode=named||(e.fill&&e.fill!=='0'?'black':'none');if(mode!=='none'){c.fillStyle=mode==='white'?'#fff':'#000';c.fill()}if(swv>0){c.strokeStyle='#000';c.stroke()}}}
  else if(t==='line'){const sw=+e.sw||.3,lw=Math.max(1,sw*s);
   if(!e.lp){const st=e.lstyle||(e.dash?'dash':'solid');c.lineWidth=lw;if(st==='dash')c.setLineDash([3*s,2*s]);else if(st==='dot')c.setLineDash([Math.max(1,lw*.5),Math.max(1,lw*1.5)]);else if(e.lstyle||e.vert)c.setLineDash([]);c.beginPath();if(+e.vert){c.moveTo(w/2,0);c.lineTo(w/2,h)}else{c.moveTo(0,h/2);c.lineTo(w,h/2)}c.stroke()}
   else{const along=+e.vert,L=along?h:w,m=along?w/2:h/2,P=(u,d)=>along?[m+d,u]:[u,m+d],seg=(u0,u1,d)=>{const a=P(u0,d||0),b=P(u1,d||0);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()},tick=(u,d0,d1)=>{const a=P(u,d0),b=P(u,d1);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()};
    c.lineWidth=lw;c.lineCap='butt';c.setLineDash([]);
    if(e.lp==='double'){c.lineWidth=Math.max(1,lw*.45);seg(0,L,-lw*.8);seg(0,L,lw*.8)}
    else if(e.lp==='triple'){c.lineWidth=Math.max(1,lw*.3);[-1.15,0,1.15].forEach(k=>seg(0,L,k*lw))}
    else if(e.lp==='thickthin'||e.lp==='thinick'){const o=(e.lp==='thickthin'?-1:1)*lw*.9;c.lineWidth=lw;seg(0,L,o);c.lineWidth=Math.max(1,lw*.35);seg(0,L,-o)}
    else if(e.lp==='zigzag'){c.lineWidth=Math.max(1,lw*.6);const a=lw*.9,st=Math.max(2,lw*1.8);c.beginPath();for(let u=0,i=0;u<=L+st;u+=st,i++){const q=P(Math.min(u,L),i%2?a:-a);i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])}c.stroke()}
    else if(e.lp==='wave'){c.lineWidth=Math.max(1,lw*.7);const a=lw*.8,wl=Math.max(6,lw*7);c.beginPath();for(let u=0;u<=L;u+=1){const q=P(u,a*Math.sin(u/wl*Math.PI*2));u?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1])}c.stroke()}
    else if(e.lp==='rail'){c.lineWidth=lw;seg(0,L,0);c.lineWidth=Math.max(1,lw*.5);const st=Math.max(3,lw*2.6);for(let u=0;u<=L+.01;u+=st)tick(u,-lw*1.15,lw*1.15)}
    else if(e.lp==='arrow'){seg(0,L,0);const hd=Math.max(3,lw*2.6),ha=lw*1.3,a=P(L-hd,ha),b=P(L-hd,-ha),q=P(L,0);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(q[0],q[1]);c.lineTo(b[0],b[1]);c.stroke()}
    else if(e.lp==='round'){c.lineCap='round';c.lineWidth=Math.max(1,lw);seg(0,L,0)}
    else{const arr={dash:[4,2.5],dot:[.45,1.3],dashdot:[4,1.4,.45,1.4],long:[8,3],short:[1.8,1.3],dense:[.6,.7]}[e.lp];if(arr){c.setLineDash(arr.map(v=>Math.max(1,v*lw)));seg(0,L,0);c.setLineDash([])}else seg(0,L,0)}}}
  else if(t==='icon'){const ud=e.iconData&&e.iconData.k==='img'?e.iconData:null,usrc=ud?(e.color==='white'?(ud.w||ud.b):(ud.b||ud.w)):null,uim=usrc?this.IMG[usrc]:null;
   if(ud){if(uim&&uim.complete&&uim.naturalWidth){const k=Math.min(w,h);c.save();c.imageSmoothingEnabled=false;c.drawImage(uim,(w-k)/2,(h-k)/2,k,k);c.restore()}}
   else{const ic=e.icon&&window.MX_ICONS&&window.MX_ICONS[e.icon];
   if(ic){const k=Math.min(w,h)/24;try{const p=new Path2D(ic.d);c.save();c.translate((w-24*k)/2,(h-24*k)/2);c.scale(k,k);c.lineWidth=Math.max(1/k,2.04);c.lineCap='round';c.lineJoin='round';c.strokeStyle=e.color==='white'?'#fff':'#000';c.stroke(p);c.restore()}catch(x){}}
   else if(!e.icon){c.font=`${Math.min(w,h)*.92}px ${FONTS.sans}`;c.textAlign='center';c.textBaseline='middle';c.fillText(e.g||'★',w/2,h/2)}}}
  else if(t==='picture'){const pc=this.picCv(e),pi=e.src&&e.src.k==='png'?this.IMG[e.src.d]:null;c.save();c.imageSmoothingEnabled=false;if(pc)c.drawImage(pc,0,0,w,h);else if(pi&&pi.complete&&pi.naturalWidth)c.drawImage(pi,0,0,w,h);else{c.strokeRect(0,0,w,h);c.font=`500 ${Math.max(7,Math.min(w,h)*.12)}px ${FONTS.sans}`;c.textAlign='center';c.textBaseline='middle';c.fillText('Picture',w/2,h/2)}c.restore()}
  else if(t==='image'){const im=this.IMG[e.src];if(im&&im.complete&&im.naturalWidth)c.drawImage(im,0,0,w,h);else{c.strokeRect(0,0,w,h);c.beginPath();c.moveTo(0,0);c.lineTo(w,h);c.moveTo(w,0);c.lineTo(0,h);c.stroke()}}
  else if(t==='border'){const lw=Math.max(1,(e.sw||.3)*s);c.lineWidth=lw;c.beginPath();this.rr(c,lw/2,lw/2,w-lw,h-lw,(e.r||0)*s);c.stroke()}
  else if(t==='table'){const tv=this.tabView(e,ctx);this.drawTable(c,tv?tv.e:e,s,editing,ctx,tv)}
  c.restore()},
 paintOpt(edit){if(edit&&typeof edit==='object')return Object.assign({label:false,grid:false,sel:false,preview:false,shape:false,unit:1,mc:''},edit);return{label:!!edit,grid:!!edit,sel:!!edit,preview:false,shape:false,unit:1,mc:''}},
 shapePath(c,T,s,inset=0){const w=Math.max(0,T.w*s-inset*2),h=Math.max(0,T.h*s-inset*2);c.beginPath();if(T.shape==='ellipse')c.ellipse(inset+w/2,inset+h/2,w/2,h/2,0,0,Math.PI*2);else if(T.shape==='round'){const rr=Math.max(0,Math.min(Math.min(w,h)/2,isFinite(+T.radiusMm)&&+T.radiusMm>0?+T.radiusMm*s:Math.min(w,h)*.18));this.rr(c,inset,inset,w,h,rr)}else c.rect(inset,inset,w,h)},
 render(c,T,s,ctx,o){o=Object.assign({label:true,grid:false,sel:false,preview:false,shape:true,unit:1,mc:''},o||{});c.save();if(o.shape&&T.shape!=='round'){this.shapePath(c,T,s);c.clip()}this.paint(c,T,s,ctx,o);c.restore();if(o.label)this.labelOutline(c,T,s,o)},
 paint(c,T,s,ctx,edit){const o=this.paintOpt(edit),mc=o.mc||((!o.label&&T.mirrorCopy)?'solid':'off');c.fillStyle='#fff';c.fillRect(0,0,T.w*s,T.h*s);
  const A=this.area(T),rat=A.rat;if(T.bg&&T.bg.src)this.bgPaint(c,T,s,this.getPrintArea(T));
  if(rat&&o.label)this.labelBase(c,T,s,A,o);
  if(o.grid&&this.grid){c.save();const step=Math.max(1,+T.snap||1),major=step*5;c.lineWidth=1;
   for(let x=step;x<A.w+.01;x+=step){c.strokeStyle=x%major<.01?'rgba(0,0,0,.16)':'rgba(0,0,0,.07)';c.beginPath();c.moveTo(x*s,0);c.lineTo(x*s,T.h*s);c.stroke()}
   for(let y=step;y<T.h;y+=step){c.strokeStyle=y%major<.01?'rgba(0,0,0,.16)':'rgba(0,0,0,.07)';c.beginPath();c.moveTo(0,y*s);c.lineTo(A.w*s,y*s);c.stroke()}c.restore()}
  c.save();if(rat){c.beginPath();c.rect(A.x*s,A.y*s,A.w*s,A.h*s);c.clip()}
  T.els.forEach(e=>{const rs=this.ruleState(e,ctx),ed=!!o.sel&&!!o.label&&!o.preview&&this.sel.includes(e.id);if(rs&&rs.hide){if(!(o.label&&o.sel))return;c.save();c.globalAlpha=.4;this.paintEl(c,this.ruleEl(e,rs),s,ctx,ed);c.restore();this.ruleBadge(c,e,s);return}this.paintEl(c,this.ruleEl(e,rs),s,ctx,ed);if(o.label&&!o.preview&&this.hasAsk(e))this.askBadge(c,e,s)});c.restore();
  if(rat&&T.mirrorCopy&&mc!=='off')this.mirrorPaint(c,T,s,ctx,mc,o);
  if(rat&&!o.label){const pa=this.getPrintArea(T);if(pa.tail>0){c.save();c.fillStyle='#fff';const tx=Math.max(0,pa.tailStart*s-1);c.fillRect(tx,0,Math.max(0,T.w*s-tx),T.h*s);c.restore()}}
  if(rat&&o.label)this.labelTop(c,T,s,A,o);
  if(o.sel){c.save();const accent=this.tcol('--b','#0ea5a4'),u=o.unit||1;
   if(o.preview){c.strokeStyle=accent;c.lineWidth=Math.max(1,u);c.setLineDash([]);this.sel.forEach(id=>{const e=this.el(id);if(!e)return;const b=this.bbox(e);c.strokeRect(b.x*s,b.y*s,b.w*s,b.h*s)});c.restore()}
   else{c.strokeStyle=accent;c.fillStyle=this.tcol('--sf','#fff');c.lineWidth=1.5;
   let gb=null;if(this.sel.length){const bs=this.sel.map(id=>this.el(id)).filter(Boolean).map(e=>this.bbox(e));if(bs.length){const x=Math.min(...bs.map(b=>b.x)),y=Math.min(...bs.map(b=>b.y));gb={x,y,w:Math.max(...bs.map(b=>b.x+b.w))-x,h:Math.max(...bs.map(b=>b.y+b.h))-y}}}
   if(gb){c.save();c.globalAlpha=.55;c.lineWidth=1;c.setLineDash([3,4]);c.beginPath();c.moveTo(gb.x*s,0);c.lineTo(gb.x*s,gb.y*s);c.stroke();c.beginPath();c.moveTo(0,gb.y*s);c.lineTo(gb.x*s,gb.y*s);c.stroke();c.restore()}
   this.sel.forEach(id=>{const e=this.el(id);if(!e)return;const b=this.bbox(e);c.setLineDash([5,3]);c.strokeRect(b.x*s,b.y*s,b.w*s,b.h*s)});
   if(this.sel.length===1){const e=this.el(this.sel[0]);if(e){const hd=this.handles(e),bb=this.bbox(e);c.setLineDash([]);hd.forEach(p=>{c.fillRect(p.x*s-4,p.y*s-4,8,8);c.strokeRect(p.x*s-4,p.y*s-4,8,8)});if(e.locked){c.font=`600 ${9*devicePixelRatio}px ${FONTS.sans}`;c.fillStyle=accent;c.fillText('LOCKED',bb.x*s+2,bb.y*s+10)}}}if(this.sel.length===1){const te=this.el(this.sel[0]);if(te&&te.type==='table'&&!te.locked)this.tabGrips(c,te,s,o.unit||1)}c.restore()}}},
 labelBase(c,T,s,A,o){const pa=this.getPrintArea(T);c.save();if(pa.tail>0){c.fillStyle=this.tcol('--mut','#5F6E96');c.globalAlpha=.08;c.fillRect(pa.tailStart*s,0,pa.tail*s,T.h*s)}c.restore()},
 labelTop(c,T,s,A,o){const u=o.unit||1,pa=this.getPrintArea(T),mut=this.tcol('--mut','#5F6E96');if(!pa.rat)return;c.save();c.strokeStyle=mut;c.lineWidth=Math.max(1,u);
  if(pa.tail>0){c.globalAlpha=.55;c.beginPath();c.moveTo(pa.tailStart*s,0);c.lineTo(pa.tailStart*s,T.h*s);c.stroke()}
  if(pa.fold>0&&pa.fold<T.w){c.globalAlpha=.7;c.setLineDash([Math.max(2,2*u),Math.max(2,3*u)]);c.beginPath();c.moveTo(pa.fold*s,0);c.lineTo(pa.fold*s,T.h*s);c.stroke()}
  c.restore()},
 labelOutline(c,T,s,o){const u=o.unit||1,rat=this.area(T).rat;c.save();c.beginPath();c.globalAlpha=.9;c.strokeStyle=this.tcol('--ln','#DCE5FA');c.lineWidth=Math.max(1,u);const inset=u/2,w=Math.max(1,T.w*s-u),h=Math.max(1,T.h*s-u);
  if(T.shape==='ellipse'){c.beginPath();c.ellipse(inset+w/2,inset+h/2,w/2,h/2,0,0,Math.PI*2)}
  else if(rat)this.rr(c,inset,inset,w,h,Math.min(2*s,Math.min(w,h)/2));
  else if(T.shape==='round'){const rr=Math.max(0,Math.min(Math.min(w,h)/2,isFinite(+T.radiusMm)&&+T.radiusMm>0?+T.radiusMm*s:Math.min(w,h)*.18));this.rr(c,inset,inset,w,h,rr)}
  else c.rect(inset,inset,w,h);c.stroke();c.restore()},
 mirrorPaint(c,T,s,ctx,mc,o){const A=this.getPrintArea(T),items=this.mirrorEls(T);if(!A.rat)return;const y0=Math.max(0,A.top||0)*s,y1=Math.max(y0+1,(T.h-Math.max(0,A.bottom||0))*s);if(T.bg&&T.bg.src){const cv=this.bgCv(T);if(cv){c.save();c.beginPath();c.rect(A.fold*s,y0,Math.max(1,(A.tailStart-A.fold)*s),Math.max(1,y1-y0));c.clip();c.globalAlpha=mc==='ghost'?.44:1;c.translate(A.fold*2*s,0);c.scale(-1,1);c.imageSmoothingEnabled=false;c.drawImage(cv,0,0,A.w*s,T.h*s);c.restore()}}
  if(!items.length)return;c.save();c.beginPath();c.rect(A.fold*s,y0,Math.max(1,(A.tailStart-A.fold)*s),Math.max(1,y1-y0));c.clip();
  items.forEach(it=>{const rs=this.ruleState(it.e,ctx);if(rs&&rs.hide)return;c.save();c.globalAlpha=mc==='ghost'?.44:1;c.translate(A.fold*2*s,0);c.scale(-1,1);this.paintEl(c,this.ruleEl(it.e,rs),s,ctx);c.restore()});
  c.restore()},
 tailPaint(c,T,s,A,o){const x=A.w*s,w=A.tail*s,h=T.h*s;if(w<=0)return;const u=(o&&o.unit)||1;c.save();c.fillStyle=this.tcol('--mut','#5F6E96');c.globalAlpha=.07;c.fillRect(x,0,w,h);c.globalAlpha=.55;c.strokeStyle=this.tcol('--ln','#DCE5FA');c.lineWidth=Math.max(1,u);const step=Math.max(4,3.2*s);for(let i=-h;i<w+h;i+=step){c.beginPath();c.moveTo(x+i,0);c.lineTo(x+i-h,h);c.stroke()}c.restore()},
 tailMarks(c,T,s,A,o){const u=(o&&o.unit)||1;c.save();c.strokeStyle=this.tcol('--b','#1F5BFF');c.lineWidth=Math.max(1,u);c.setLineDash([Math.max(3,2.4*s),Math.max(2,1.8*s)]);c.beginPath();c.moveTo(A.fold*s,0);c.lineTo(A.fold*s,T.h*s);c.stroke();c.strokeStyle=this.tcol('--mut','#5F6E96');c.beginPath();c.moveTo(A.w*s,0);c.lineTo(A.w*s,T.h*s);c.stroke();c.setLineDash([]);
  const fs=Math.max(6*u,Math.min(8*u,T.h*s*.2));c.fillStyle=this.tcol('--mut','#5F6E96');c.textAlign='center';c.textBaseline='middle';c.font=`700 ${fs}px ${FONTS.sans}`;c.save();c.translate((A.w+A.tail/2)*s,T.h*s/2);c.rotate(-Math.PI/2);c.fillText('TAIL - NO PRINT',0,0);c.restore();
  if(A.tail>18){c.fillText('FOLD',A.fold*s,Math.max(fs,8*u))}
  c.restore()},
 handles(e){const a=(e.rot||0)*Math.PI/180,cx=e.x+e.w/2,cy=e.y+e.h/2,pts=[['nw',-e.w/2,-e.h/2],['n',0,-e.h/2],['ne',e.w/2,-e.h/2],['e',e.w/2,0],['se',e.w/2,e.h/2],['s',0,e.h/2],['sw',-e.w/2,e.h/2],['w',-e.w/2,0]];return pts.map(([k,x,y])=>({k,x:cx+x*Math.cos(a)-y*Math.sin(a),y:cy+x*Math.sin(a)+y*Math.cos(a)}))},
 draw(){const cv=$('#ldcv');if(!cv||!this.T)return;const T=this.T,d=window.devicePixelRatio||1;this.liveDraw();this.chips();this.fit();const V=this.viewDims(),k=this.k;cv.width=Math.round(V.w*k*d);cv.height=Math.round(V.h*k*d);cv.style.width=V.w*k+'px';cv.style.height=V.h*k+'px';
  const c=cv.getContext('2d');c.save();if(this.vrot%180===90){c.translate(V.w*k*d,0);c.rotate(Math.PI/2)}
  this.render(c,T,k*d,this.pctx||this.vars,{label:true,grid:this.grid,sel:true,shape:true,unit:d,mc:T.mirrorCopy?'ghost':'off'});c.restore();this.selGuides(c,T,d);this.smartGuides(c,T,d);this.rulers();this.dimensions();this.head();this.info();this.ensureSelVisible()},
 viewDims(){const T=this.T||{};return this.vrot%180===90?{w:Math.max(1,+T.h||1),h:Math.max(1,+T.w||1)}:{w:Math.max(1,+T.w||1),h:Math.max(1,+T.h||1)}},
 selView(T){if(!this.sel.length)return null;const bs=this.sel.map(id=>this.el(id)).filter(Boolean).map(e=>this.bbox(e));if(!bs.length)return null;const V=this.viewDims(T),x=Math.min(...bs.map(b=>b.x)),y=Math.min(...bs.map(b=>b.y)),X=Math.max(...bs.map(b=>b.x+b.w)),Y=Math.max(...bs.map(b=>b.y+b.h));let a=x,b=y,c=X,d=Y;if(this.vrot%180===90){a=T.h-Y;c=T.h-y;b=x;d=X}
  return{x1:Math.max(0,Math.min(V.w,a)),y1:Math.max(0,Math.min(V.h,b)),x2:Math.max(0,Math.min(V.w,c)),y2:Math.max(0,Math.min(V.h,d))}},
 selGuides(c,T,d){const S=this.selView(T);if(!S)return;const k=this.k,acc=this.tcol('--b','#1F5BFF'),x1=S.x1*k*d,x2=S.x2*k*d,y1=S.y1*k*d,y2=S.y2*k*d;c.save();c.strokeStyle=acc;c.globalAlpha=.5;c.lineWidth=Math.max(1,d);c.setLineDash([3*d,3*d]);
  if(y1>1){c.beginPath();c.moveTo(x1,0);c.lineTo(x1,y1);c.stroke();c.beginPath();c.moveTo(x2,0);c.lineTo(x2,y1);c.stroke()}
  if(x1>1){c.beginPath();c.moveTo(0,y1);c.lineTo(x1,y1);c.stroke();c.beginPath();c.moveTo(0,y2);c.lineTo(x1,y2);c.stroke()}
  c.restore()},
 guideT(){return Math.max(1.5,6/Math.max(.1,this.k||1))},
 guideXs(ex){const T=this.T||{},ids=ex||[],c=[0,(+T.w||0)/2,+T.w||0],A=this.getPrintArea(T);if(A.rat&&A.tail>0)c.push(A.tailStart);(T.els||[]).forEach(e=>{if(ids.indexOf(e.id)>=0)return;const b=this.bbox(e);c.push(b.x,b.x+b.w/2,b.x+b.w)});return c},
 guideYs(ex){const T=this.T||{},ids=ex||[],c=[0,(+T.h||0)/2,+T.h||0],A=this.getPrintArea(T);if(A.rat&&A.tail>0){c.push(A.top,A.bottom?T.h-A.bottom:T.h)}(T.els||[]).forEach(e=>{if(ids.indexOf(e.id)>=0)return;const b=this.bbox(e);c.push(b.y,b.y+b.h/2,b.y+b.h)});return c},
 smartGuides(c,T,d){const g=this._guides;if(!g||!g.length)return;const k=this.k,V=this.viewDims(T),rot=this.vrot%180===90,acc=this.tcol('--b','#1F5BFF');c.save();c.strokeStyle=acc;c.globalAlpha=.9;c.lineWidth=Math.max(1,d);c.beginPath();g.forEach(q=>{if(q.x!==undefined){if(!rot){const X=q.x*k*d;c.moveTo(X,0);c.lineTo(X,V.h*k*d)}else{const Y=q.x*k*d;c.moveTo(0,Y);c.lineTo(V.w*k*d,Y)}}else if(q.y!==undefined){if(!rot){const Y=q.y*k*d;c.moveTo(0,Y);c.lineTo(V.w*k*d,Y)}else{const X=((+T.h||0)-q.y)*k*d;c.moveTo(X,0);c.lineTo(X,V.h*k*d)}}});c.stroke();c.restore()},
 guidesT(){this.guidesOn=!this.guidesOn;try{localStorage.setItem('mx_studio_guides',this.guidesOn?'1':'0')}catch(e){}this._guides=[];this.draw();toast('Guides '+(this.guidesOn?'on':'off'))},
 sizeMatch(kind){if(this.sel.length!==1)return;this._match=this._match===kind?null:kind;this.sizeMatchSync();toast(this._match?'Tap the object to match':'Match cancelled')},
 sizeMatchSync(){const b=$('#ldsize');if(!b)return;b.querySelectorAll('[data-szm]').forEach(x=>x.classList.toggle('on',x.getAttribute('data-szm')===this._match));const h=b.querySelector('.ldszhead>small');if(h)h.textContent=this._match?'Tap the object to match':'Step · mm'},
 applyMatch(src){const e=this.sel.length===1?this.el(this.sel[0]):null,kind=this._match;if(!e||!src||src.id===e.id||!kind)return;this._match=null;const ow=Math.max(.1,+e.w||.1),oh=Math.max(.1,+e.h||.1),lock=!!(this.szLock&&this.sizeProp(e));
  if(kind==='w'){e.w=Math.max(.5,+src.w||.5);if(lock)e.h=+(e.w*oh/ow).toFixed(2)}
  else if(kind==='h'){e.h=Math.max(.5,+src.h||.5);if(lock)e.w=+(e.h*ow/oh).toFixed(2)}
  else{e.w=Math.max(.5,+src.w||.5);e.h=Math.max(.5,+src.h||.5)}
  this.sizeClamp(e);this.push();this.sizeMatchSync();this.sizeSync();this.draw();toast('Size matched')},
 alignCtxT(){if(!this.sel.length)return toast('Select an item first');this._alignOpen=!this._alignOpen;this.alignCtxPanel();this.draw()},
 alignCtxPanel(){const b=$('#ldalign');if(!b)return;const on=!!(this._alignOpen&&this.sel.length);if(!on){this._alignOpen=false;b.classList.add('hide');return}b.classList.remove('hide');if(!b.dataset.built){const ico=d=>this.szIco(d,20),L=[['left','Left','<path d="M4 4v16M8 8h9M8 12h6M8 16h8"/>'],['hcenter','Center H','<path d="M12 3v18M7 8h10M7 16h10"/>'],['right','Right','<path d="M20 4v16M16 8H7M16 12h-6M16 16H8"/>'],['top','Top','<path d="M4 4h16M8 8v9M12 8v6M16 8v8"/>'],['vcenter','Middle','<path d="M3 12h18M8 7v10M16 7v10"/>'],['bottom','Bottom','<path d="M4 20h16M8 16V7M12 16v-6M16 16V8"/>']];b.innerHTML=L.map(x=>`<button class="ldaln" onclick="LD.alignCtx('${x[0]}')" title="${x[1]}">${ico(x[2])}<span>${x[1]}</span></button>`).join('');b.dataset.built='1'}},
 alignCtx(k){const ids=this.sel.map(id=>this.el(id)).filter(Boolean);if(!ids.length)return;const A=this.getPrintArea(this.T),b=ids.map(e=>this.bbox(e)),ax=0,ay=A.top,aw=Math.max(1,A.tailStart),ah=Math.max(1,(+this.T.h||0)-A.top-A.bottom);
  if(k==='left')ids.forEach((e,i)=>{if(!e.locked)e.x+=ax-b[i].x});
  else if(k==='hcenter')ids.forEach((e,i)=>{if(!e.locked)e.x+=ax+aw/2-(b[i].x+b[i].w/2)});
  else if(k==='right')ids.forEach((e,i)=>{if(!e.locked)e.x+=ax+aw-(b[i].x+b[i].w)});
  else if(k==='top')ids.forEach((e,i)=>{if(!e.locked)e.y+=ay-b[i].y});
  else if(k==='vcenter')ids.forEach((e,i)=>{if(!e.locked)e.y+=ay+ah/2-(b[i].y+b[i].h/2)});
  else if(k==='bottom')ids.forEach((e,i)=>{if(!e.locked)e.y+=ay+ah-(b[i].y+b[i].h)});
  ids.forEach(e=>this.clampEl(this.T,e));this.push();this.tools();this.draw()},
 undoBar(msg,fn){const b=$('#ldundo');if(!b)return;b.innerHTML=`<span>${esc(msg)}</span><button type="button">Undo</button>`;b.classList.add('on');clearTimeout(this._undoT);const btn=b.querySelector('button');if(btn)btn.onclick=()=>{b.classList.remove('on');clearTimeout(this._undoT);fn()};this._undoT=setTimeout(()=>b.classList.remove('on'),4000)},
 head(){if(!this.T)return;const a=$('#ldti'),b=$('#ldts'),n=v=>String(Math.round((+v||0)*10)/10);if(a)a.textContent=this.T.name||'Label';if(b)b.textContent=`${n(this.T.w)} × ${n(this.T.h)} mm`},
 chips(){const b=$('#ldchipsx');if(!b||!this.T)return;const A=this.getPrintArea(this.T);let h='';if(!this.live)h+=`<button class="ldchip" onclick="LD.liveT()" title="Show the preview strip">${I('eye',14)} Show preview</button>`;
  if(A.rat)h+=`<button class="ldchip ${this.T.mirrorCopy?'on':''}" onclick="LD.mirrorT()" title="Mirror copy (fold)">${I('copy',14)} Mirror copy</button><button class="ldchip" onclick="LD.paSheet()" title="Adjust print area">${I('sliders',14)} Print area</button><button class="ldchip lic" onclick="LD.legendSheet()" title="Label legend">${I('info',15)}</button>`;
  b.innerHTML=h;b.style.display=h?'flex':'none';const c=$('#ldc');if(c)c.classList.toggle('haschips',!!h)},
 liveT(){this.live=!this.live;try{localStorage.setItem('mx_studio_preview',this.live?'1':'0')}catch(e){}const box=$('#ldlive');if(box)box.classList.toggle('hide',!this.live);const b=$('#ldlvt');if(b){b.classList.toggle('on',this.live);b.setAttribute('aria-pressed',this.live);const e=b.querySelector('em');if(e)e.textContent=this.live?'ON':'OFF'}const cv=$('#ldlvc');if(!this.live&&cv){cv.width=cv.height=1}this.fit();this.draw()},
 mirrorT(){if(!this.T)return;if(!this.getPrintArea(this.T).rat)return toast('Mirror copy is for rat-tail labels');this.T.mirrorCopy=!this.T.mirrorCopy;this.push();this.draw();toast(this.T.mirrorCopy?'Mirror copy ON — reflected on the back panel':'Mirror copy OFF')},
 screenCal(){try{const o=JSON.parse(localStorage.getItem('mx_studio_screen_v1')||'null'),v=o&&+o.pxPerMm;return v>=2.6&&v<=5.9?v:0}catch(e){return 0}},
 calDefault(){return +(96/25.4).toFixed(3)},
 saveScreenCal(v){try{localStorage.setItem('mx_studio_screen_v1',JSON.stringify({pxPerMm:+v}))}catch(e){}},
 calFits(T,s){if(!T||!s)return false;const box=$('#ldlive');if(!box)return false;const boxW=Math.max(60,(box.clientWidth||300)-24),maxH=Math.max(70,Math.min((window.innerHeight||700)*.32,200));return T.w*s<=Math.max(20,boxW-20)+.5&&T.h*s<=maxH+.5},
 actualBtn(){const b=$('#ld1x');if(b)b.classList.toggle('on',!!this.actual)},
 actualT(){if(!this.T)return;if(this.actual){this.actual=false;this.actualBtn();this.draw();return}const cal=this.screenCal();if(!cal)return this.calSheet(true);if(!this.calFits(this.T,cal))return toast('Label is larger than screen — using Fit');this.actual=true;this.actualBtn();this.draw()},
 calSheet(goActual){this._calGo=!!goActual;const v=this.screenCal()||this.calDefault();this._cal=v;
  openSheet(`<h3>Screen calibration</h3><p class="mut" style="margin:0 0 2px;font-size:12px">Match the outline to a real card.</p><div class="ldcalwrap"><div id="calcard" class="ldcalcard"><span>85.60 × 53.98 mm · upright</span></div></div><div class="ldcalrow"><button onclick="LD.calStep(-1)" title="Smaller">−</button><input id="calrange" type="range" min="2.6" max="5.9" step="0.01" value="${v}" oninput="LD.calSet(this.value)"><button onclick="LD.calStep(1)" title="Bigger">+</button></div><div class="ldcalval"><b id="calval">${v.toFixed(2)}</b> px per mm</div><div class="acts"><button class="btn o" onclick="LD.calReset()">Reset</button><button class="btn b" onclick="LD.calSave()">Use this size</button></div>`);
  this.calSet(v)},
 calSet(v){v=Math.max(2.6,Math.min(5.9,+v||this.calDefault()));this._cal=v;const card=$('#calcard');if(card){card.style.width=(53.98*v).toFixed(1)+'px';card.style.height=(85.6*v).toFixed(1)+'px'}const r=$('#calrange');if(r&&Math.abs(+r.value-v)>.001)r.value=v;const t=$('#calval');if(t)t.textContent=v.toFixed(2)},
 calStep(d){this.calSet((this._cal||this.calDefault())+d*.05)},
 calReset(){this.calSet(this.calDefault())},
 calSave(){this.saveScreenCal(this._cal);const go=this._calGo;this._calGo=false;closeAll();let msg='Screen size saved';if(go){const cal=this.screenCal();if(cal&&this.calFits(this.T,cal))this.actual=true;else msg='Saved — label too large, using Fit'}this.actualBtn();this.draw();toast(msg)},
 liveDraw(){const cv=$('#ldlvc'),box=$('#ldlive');if(!cv||!box||!this.T)return;box.classList.toggle('hide',!this.live);if(!this.live){cv.width=cv.height=1;return}const T=this.T,tw=this.muxW(T),ac=Math.max(1,Math.min(4,+T.across||1)),tgap=Math.max(0,Math.min(10,+T.gapMm||0)),d=window.devicePixelRatio||1,R=20,P=6,boxW=Math.max(60,(box.clientWidth||300)-24),fitW=Math.max(20,boxW-R-P),maxH=Math.max(1,Math.min(T.h*(fitW/Math.max(1,tw)),(window.innerHeight||700)*.26,180));
  const cal=this.screenCal(),use=!!(this.actual&&cal&&this.calFits(T,cal));if(this.actual&&!use){this.actual=false;this.actualBtn()}
  const f=use?{s:cal}:this.fitBox(fitW,maxH,tw,T.h,0,'contain'),lw=use?tw*f.s:Math.max(1,Math.round(tw*f.s)),lh=use?T.h*f.s:Math.max(1,Math.round(T.h*f.s)),cw=R+lw+P,ch=R+lh+P;cv.width=Math.round(cw*d);cv.height=Math.round(ch*d);cv.style.width=cw+'px';cv.style.height=ch+'px';
  const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,cw,ch);this.previewRulers(c,{...T,w:tw},f.s,R);
  for(let ti=0;ti<ac;ti++){const tx=R+ti*(T.w+tgap)*f.s;c.save();c.translate(tx,R);c.shadowColor='rgba(0,0,0,.16)';c.shadowBlur=P;c.shadowOffsetY=1;c.fillStyle='#fff';this.shapePath(c,T,f.s);c.fill();c.restore();
  c.save();c.translate(tx,R);this.render(c,T,f.s,this.pctx||this.vars,{label:false,grid:false,sel:true,preview:true,shape:true,unit:1,mc:T.mirrorCopy?'solid':'off'});c.restore()}
  c.save();c.strokeStyle=this.tcol('--ln','#DCE5FA');c.lineWidth=1;c.globalAlpha=.9;c.strokeRect(R+.5,R+.5,lw-1,lh-1);c.restore();
  const info=$('#ldlvinfo');if(info)info.textContent=`What will print · ${tw}×${this.T.h} mm${ac>1?' · '+ac+' across':''} · ${use?'1:1':'Fit'}`},
 previewRulers(c,T,s,R){const w=T.w*s,h=T.h*s,bg=this.tcol('--bg2','#E2EBFF'),ln=this.tcol('--ln','#DCE5FA'),ink=this.tcol('--mut','#5F6E96'),acc=this.tcol('--b','#1F5BFF'),tag=v=>this.rlab(v)+' '+this.unit();c.save();c.fillStyle=bg;c.fillRect(0,0,R+w,R);c.fillRect(0,0,R,R+h);
  const steps=[1,2,5,10,20,25,50,100,200,500,1000];let major=steps.find(v=>v*s>=28)||1000,minor=major/10;if(minor*s<3)minor=major/5;if(minor*s<3)minor=major/2;if(minor*s<3)minor=major;c.strokeStyle=ln;c.fillStyle=ink;c.lineWidth=1;c.font='10px system-ui,sans-serif';c.textBaseline='top';
  for(let mm=0;mm<=T.w+1e-6;mm+=minor){const x=R+mm*s,isMaj=Math.abs(mm/major-Math.round(mm/major))<1e-6,isMid=Math.abs(mm/major/2-Math.round(mm/major/2))<1e-6,len=isMaj?7:isMid?5:3;c.beginPath();c.moveTo(x,R);c.lineTo(x,R-len);c.stroke();if(isMaj&&x<R+w-28){c.fillText(this.rlab(mm),x+1,1)}}
  for(let mm=0;mm<=T.h+1e-6;mm+=minor){const y=R+mm*s,isMaj=Math.abs(mm/major-Math.round(mm/major))<1e-6,isMid=Math.abs(mm/major/2-Math.round(mm/major/2))<1e-6,len=isMaj?7:isMid?5:3;c.beginPath();c.moveTo(R,y);c.lineTo(R-len,y);c.stroke();if(isMaj&&y<R+h-30)c.fillText(this.rlab(mm),1,y+1)}
  c.strokeStyle=acc;c.globalAlpha=.55;c.lineWidth=1;c.beginPath();c.moveTo(R,R-1.5);c.lineTo(R+w,R-1.5);c.stroke();c.beginPath();c.moveTo(R-1.5,R);c.lineTo(R-1.5,R+h);c.stroke();c.beginPath();c.moveTo(R,R-4.5);c.lineTo(R,R);c.moveTo(R+w,R-4.5);c.lineTo(R+w,R);c.moveTo(R-4.5,R);c.lineTo(R,R);c.moveTo(R-4.5,R+h);c.lineTo(R,R+h);c.stroke();c.globalAlpha=1;
  c.font='700 8px system-ui,sans-serif';const t1=tag(T.w),tw1=c.measureText(t1).width;c.fillStyle=bg;c.fillRect(R+w-tw1-2,0,tw1+2,10);c.fillStyle=ink;c.textAlign='right';c.fillText(t1,R+w-1,1);
  c.save();c.translate(9,R+h-1);c.rotate(-Math.PI/2);const t2=tag(T.h),tw2=c.measureText(t2).width;c.fillStyle=bg;c.fillRect(0,-8,tw2+2,9);c.fillStyle=ink;c.textAlign='left';c.fillText(t2,1,0);c.restore();
  c.strokeStyle=ln;c.beginPath();c.moveTo(R,0);c.lineTo(R,R+h);c.moveTo(0,R);c.lineTo(R+w,R);c.stroke();c.restore()},
 dimensions(){const cv=$('#lddim');if(!cv||!this.T)return;const T=this.T,V=this.viewDims();if(this.vrot%180===90){cv.hidden=true;cv.style.display='none';cv.width=cv.height=1;return}cv.hidden=false;cv.style.display='block';const d=window.devicePixelRatio||1,w=Math.max(1,V.w*this.k),h=22;cv.width=Math.round(w*d);cv.height=Math.round(h*d);cv.style.width=w+'px';cv.style.height=h+'px';
  const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);const pa=this.getPrintArea(T),mut=this.tcol('--mut','#5F6E96'),mm=v=>String(Math.round(v*10)/10),rat=pa.rat&&pa.tail>0,segs=rat?[{a:0,b:pa.tailStart},{a:pa.tailStart,b:T.w}]:[{a:0,b:T.w}],y=1,X=v=>v*this.k;
  c.strokeStyle=mut;c.globalAlpha=.5;c.lineWidth=1;c.beginPath();c.moveTo(.5,y);c.lineTo(w-.5,y);c.stroke();c.globalAlpha=.8;c.beginPath();segs.forEach(g=>{const a=X(g.a)+.5,b=X(g.b)-.5;c.moveTo(a,y);c.lineTo(a,y+4);if(b>a+1){c.moveTo(b,y);c.lineTo(b,y+4)}});c.stroke();c.globalAlpha=1;
  c.fillStyle=mut;c.font='500 11px system-ui,sans-serif';c.textAlign='center';c.textBaseline='top';
  const full=rat?`Print ${mm(pa.tailStart)} mm | Tail ${mm(pa.tail)} mm`:`${mm(T.w)} mm`,short=rat?`${mm(pa.tailStart)} | ${mm(pa.tail)}`:mm(T.w),txt=c.measureText(full).width<=w-8?full:(c.measureText(short).width<=w-8?short:'');if(txt)c.fillText(txt,w/2,y+5)},
 rlab(v){return this.unit()==='in'?(+v/25.4).toFixed(1):String(Math.round((+v||0)*10)/10)},
 rulers(){const T=this.T;if(!T)return;const k=this.k,d=window.devicePixelRatio||1,R=20,V=this.viewDims(),rt=$('#ldrt'),rl=$('#ldrl');if(!rt||!rl)return;rt.width=Math.round(V.w*k*d);rt.height=R*d;rt.style.width=V.w*k+'px';rt.style.height=R+'px';rl.width=R*d;rl.height=Math.round(V.h*k*d);rl.style.width=R+'px';rl.style.height=V.h*k+'px';
  const a=rt.getContext('2d'),b=rl.getContext('2d'),bg=this.tcol('--bg2','#E2EBFF'),ink=this.tcol('--ink','#444'),ln=this.tcol('--ln','#666'),acc=this.tcol('--b','#1F5BFF'),rot=this.vrot%180===90,topLen=rot?T.h:T.w,leftLen=rot?T.w:T.h;
  [a,b].forEach(c=>{c.fillStyle=bg;c.fillRect(0,0,1e5,1e5);c.fillStyle=ink;c.strokeStyle=ln;c.lineWidth=d;c.font=`${9*d}px system-ui,sans-serif`;c.textBaseline='top'});
  const ticks=len=>{const steps=[1,2,5,10,20,25,50,100,200,500,1000];let major=steps.find(v=>v*k>=28)||1000,minor=major/10;if(minor*k<3)minor=major/5;if(minor*k<3)minor=major/2;if(minor*k<3)minor=major;const arr=[];for(let mm=0;mm<=len+1e-6;mm+=minor)arr.push(+mm.toFixed(3));return{arr,major}};
  const S=this.selView(T),lo=S?Math.min(S.x1,S.x2):0,hi=S?Math.max(S.x1,S.x2):0;
  const drawAxis=(c,len,vertical)=>{const {arr,major}=ticks(len);arr.forEach(mm=>{const pos=vertical?mm:rot?T.h-mm:mm,xy=pos*k*d,isMaj=Math.abs(mm/major-Math.round(mm/major))<1e-6,isMid=Math.abs(mm/major/2-Math.round(mm/major/2))<1e-6,ln2=(isMaj?13:isMid?9:5)*d;c.beginPath();if(vertical){c.moveTo(R*d,xy);c.lineTo((R-(isMaj?13:isMid?9:5))*d,xy)}else{c.moveTo(xy,R*d);c.lineTo(xy,(R-(isMaj?13:isMid?9:5))*d)}c.stroke()});
   const lim=len*k*d,labs=arr.filter(mm=>Math.abs(mm/major-Math.round(mm/major))<1e-6).map(mm=>({v:mm,pos:vertical?mm:rot?T.h-mm:mm})).sort((x,y)=>x.pos-y.pos);let last=-1e9;labs.forEach(o=>{if(S&&(vertical?(o.pos>=S.y1-.2&&o.pos<=S.y2+.2):(o.pos>=lo-.2&&o.pos<=hi+.2)))return;const xy=o.pos*k*d,txt=this.rlab(o.v),tw=c.measureText(txt).width;if(vertical){const th=9*d;if(xy<last||xy+th>lim-34*d)return;last=xy+th+2*d;c.fillText(txt,2*d,xy+1*d)}else{const tw2=tw+3*d;if(xy<last||xy+tw2>lim-28*d)return;last=xy+tw2;c.fillText(txt,xy+1*d,1*d)}})};
  drawAxis(a,topLen,false);drawAxis(b,leftLen,true);
  a.globalAlpha=.55;a.strokeStyle=acc;a.lineWidth=d;a.beginPath();a.moveTo(0,1.5*d);a.lineTo(V.w*k*d,1.5*d);a.stroke();a.globalAlpha=1;a.beginPath();a.moveTo(0,1.5*d);a.lineTo(0,5.5*d);a.moveTo(V.w*k*d,1.5*d);a.lineTo(V.w*k*d,5.5*d);a.stroke();
  b.globalAlpha=.55;b.strokeStyle=acc;b.lineWidth=d;b.beginPath();b.moveTo(1.5*d,0);b.lineTo(1.5*d,V.h*k*d);b.stroke();b.globalAlpha=1;b.beginPath();b.moveTo(1.5*d,0);b.lineTo(5.5*d,0);b.moveTo(1.5*d,V.h*k*d);b.lineTo(5.5*d,V.h*k*d);b.stroke();
  a.font=`700 ${8*d}px system-ui,sans-serif`;b.font=`700 ${8*d}px system-ui,sans-serif`;a.fillStyle=ink;b.fillStyle=ink;
  const tagT=this.rlab(topLen)+' '+this.unit(),tw=a.measureText(tagT).width;const tagX=rot?0:V.w*k*d;if(rot){a.fillStyle=bg;a.fillRect(0,0,tw+3*d,9*d);a.fillStyle=ink;a.textAlign='left';a.fillText(tagT,1*d,3*d)}else{a.fillStyle=bg;a.fillRect(tagX-tw-2*d,0,tw+3*d,9*d);a.fillStyle=ink;a.textAlign='right';a.fillText(tagT,tagX-1*d,3*d)};
  const tagL=this.rlab(leftLen)+' '+this.unit(),tw2=b.measureText(tagL).width;b.save();b.translate(9*d,V.h*k*d-1*d);b.rotate(-Math.PI/2);b.fillStyle=bg;b.fillRect(0,-8*d,tw2+3*d,9*d);b.fillStyle=ink;b.textAlign='left';b.fillText(tagL,1*d,0);b.restore();
  if(S){const x1=S.x1*k*d,x2=S.x2*k*d,y1=S.y1*k*d,y2=S.y2*k*d,tv1=rot?T.h-S.x1:S.x1,tv2=rot?T.h-S.x2:S.x2;
   a.save();a.fillStyle=acc;a.globalAlpha=.35;a.fillRect(x1,0,Math.max(1,x2-x1),R*d);a.globalAlpha=1;a.strokeStyle=acc;a.lineWidth=2*d;a.beginPath();a.moveTo(x1,0);a.lineTo(x1,R*d);a.moveTo(x2,0);a.lineTo(x2,R*d);a.stroke();a.font=`700 ${10*d}px system-ui,sans-serif`;a.fillStyle=acc;a.textAlign='left';a.fillText(this.rlab(tv1),Math.min(x1+2*d,x2-2*d),2*d);if(x2-x1>26*d){a.textAlign='right';a.fillText(this.rlab(tv2),Math.max(x2-2*d,x1+2*d),2*d)}a.restore();
   b.save();b.fillStyle=acc;b.globalAlpha=.35;b.fillRect(0,y1,R*d,Math.max(1,y2-y1));b.globalAlpha=1;b.strokeStyle=acc;b.lineWidth=2*d;b.beginPath();b.moveTo(0,y1);b.lineTo(R*d,y1);b.moveTo(0,y2);b.lineTo(R*d,y2);b.stroke();b.font=`700 ${10*d}px system-ui,sans-serif`;b.fillStyle=acc;b.textAlign='left';b.fillText(this.rlab(S.y1),2*d,Math.min(y1+1*d,y2-12*d));if(y2-y1>16*d)b.fillText(this.rlab(S.y2),2*d,Math.max(y2-11*d,y1+1*d));b.restore()}},
 info(){const el=$('#ldinfo');if(!el||!this.T)return;const T=this.T,e=this.sel.length===1?this.el(this.sel[0]):null,f=n=>this.fu(n);el.textContent=e?`Selected: ${TNAME[e.type]||e.type} - X ${f(e.x)}  Y ${f(e.y)}  W ${f(e.w)} × H ${f(e.h)} ${this.unit()}${e.locked?'  •  locked':''}   •   Label ${f(T.w)} × ${f(T.h)} ${this.unit()}`:`Label ${f(T.w)} × ${f(T.h)} ${this.unit()}   •   ${this.snapOn&&+T.snap>0?'Snap '+T.snap+'mm on':'Snap off'}   •   Double-tap to edit`},
 fitBox(availW,availH,w,h,margin=12,mode='contain'){const aw=Math.max(1,(+availW||0)-margin*2),ah=Math.max(1,(+availH||0)-margin*2),W=Math.max(1,+w||1),H=Math.max(1,+h||1),sw=aw/W,sh=ah/H,s=Math.max(.0001,mode==='width'?sw:Math.min(sw,sh));return{s,aw,ah,w:W*s,h:H*s}},
 fit(){const a=$('#ldc');if(!a||!this.T)return;const V=this.viewDims(),ra=this.getPrintArea(this.T),ch=(ra.rat||!this.live)?48:0,b=this.fitBox(a.clientWidth-44,a.clientHeight-126-ch,V.w,V.h,12,'contain');this.k0=b.s;this.k=this.k0*this.zm},
 centerCanvas(){const a=$('#ldc');if(!a)return;a.scrollLeft=Math.max(0,(a.scrollWidth-a.clientWidth)/2);a.scrollTop=Math.max(0,(a.scrollHeight-a.clientHeight)/2)},
 ensureSelVisible(){const S=this.selView(this.T);if(!S)return;const a=$('#ldc'),cv=$('#ldcv');if(!a||!cv)return;const r=cv.getBoundingClientRect(),ar=a.getBoundingClientRect(),pad=20,rx1=r.left+S.x1*this.k,rx2=r.left+S.x2*this.k,ry1=r.top+S.y1*this.k,ry2=r.top+S.y2*this.k;let dx=0,dy=0;
  if(rx1<ar.left+pad)dx=rx1-(ar.left+pad);else if(rx2>ar.right-pad)dx=rx2-(ar.right-pad);if(ry1<ar.top+pad)dy=ry1-(ar.top+pad);else if(ry2>ar.bottom-pad)dy=ry2-(ar.bottom-pad);if(dx)a.scrollLeft+=dx;if(dy)a.scrollTop+=dy},
 /* ---------- history ---------- */
 snapshot(){return JSON.stringify({els:this.T.els,w:this.T.w,h:this.T.h,name:this.T.name,cat:this.T.cat,unit:this.T.unit,snap:this.T.snap,paper:this.T.paper,gap:this.T.gap,mode:this.T.mode,dir:this.T.dir,tear:this.T.tear,dpi:this.T.dpi,flip:this.T.flip,shape:this.T.shape,mirror:this.T.mirror,mirrorCopy:this.T.mirrorCopy,across:this.T.across,gapMm:this.T.gapMm,radiusMm:this.T.radiusMm,bg:this.T.bg,profileId:this.T.profileId,printArea:this.T.printArea,rattail:this.T.rattail,autofill:this.T.autofill,dsId:this.T.dsId,dsRec:this.T.dsRec})},
 push(){if(!this.T)return;const s=this.snapshot();if(this.hist[this.hist.length-1]!==s){this.hist.push(s);if(this.hist.length>100)this.hist.shift();this.redo=[]}},
 restore(s){const o=JSON.parse(s),tid=this.T.id;Object.assign(this.T,o);this.T.id=tid;this.sel=this.sel.filter(id=>this.el(id));this.tools();this.draw()},
 undo(){if(this.hist.length<2)return;this.redo.push(this.hist.pop());this.restore(this.hist[this.hist.length-1])},
 redoo(){if(!this.redo.length)return;const s=this.redo.pop();this.hist.push(s);this.restore(s)},
 /* ---------- access ---------- */
 can(){return true},
 pro(){if(this.admin)return true;if(typeof MexigoAccess!=='undefined'&&typeof Cloud!=='undefined'&&Cloud.enabled)return MexigoAccess.can('allowPaidLabelTemplates');if(DB.d.set.studioPaid===true)return true;try{if(typeof Cloud!=='undefined'&&Cloud.enabled&&typeof Sub!=='undefined'){const k=Sub.state().k;return(k==='trial'||k==='active')&&!!Sub.limit().designer}}catch(e){}return false},
 lock(){openSheet(`<h3>Label designer</h3><div class="qi" style="width:60px;height:60px;border-radius:18px;margin:6px 0 12px">${I('lock',28)}</div><p class="mut" style="line-height:1.5">This ready-made template is part of the Pro library. Your free custom label tools stay unlocked. Ask your admin to enable paid templates on your plan.</p><button class="btn b w" onclick="closeAll();go('plans')">${I('crown',18)} See plans</button>`)},
 paidLock(name){if(typeof MexigoAccess!=='undefined')return MexigoAccess.lock('allowPaidLabelTemplates',name);openSheet(`<h3>Pro template</h3><div class="paidhero">${I('crown',30)}<div><b>${esc(name||'This template')}</b><small>Ready-made paid template</small></div></div><p class="mut" style="line-height:1.5">The custom canvas, barcodes and variable data are free. This pre-designed layout is unlocked on Pro / Paid plans. You can also test the paid view locally in Settings → Label Studio.</p><div class="acts"><button class="btn o" onclick="closeAll()">Keep designing</button><button class="btn b" onclick="closeAll();go('plans')">See plans</button></div>`)},
 upgradeLink(name){let link='';try{const p=(typeof Sub!=='undefined'?Sub.plans():[]).find(x=>x.id==='goldpro')||{};link=String(p.link||'').trim()}catch(e){}
  if(!link&&typeof ADMIN_WHATSAPP!=='undefined'&&!/X{4,}/i.test(String(ADMIN_WHATSAPP))){const ph=String(ADMIN_WHATSAPP).replace(/\D/g,'');if(ph)link='https://wa.me/'+ph+'?text='+encodeURIComponent(`Hi, I want to unlock the Pro label template "${name}" in Mexigo. Please enable Gold Pro / Pro Plan for my shop.`)}
  return link||''},
 buyTemplate(){const t=this._upT;if(!t)return;const name=t.name||'Pro template',link=this.upgradeLink(name);
  try{if(typeof Cloud!=='undefined'&&Cloud.db&&Cloud.user)Cloud.db.collection('requests').add({uid:Cloud.user.uid,email:(Cloud.prof||{}).email||'',name:(Cloud.prof||{}).name||'',phone:(Cloud.prof||{}).phone||'',shop:(Cloud.prof||{}).shop||'',planId:'goldpro',planName:'Gold Pro',period:'yearly',price:0,kind:'label-template',templateId:t.id||'',templateName:name,status:'pending',createdAt:Date.now()}).catch(()=>{})}catch(e){}
  if(link){window.open(link,'_blank','noopener');toast('Upgrade request sent — complete payment to unlock')}else{closeAll();go('plans');toast('Choose Gold Pro to unlock this template')}},
 async upgradeSheet(t){this._upT=t;const g=t.rattail?' • Rat-tail':'';openSheet(`<h3>${esc(t.name||'Pro template')}</h3><p class="mut">Clean preview • ${t.w}×${t.h}mm${g}</p><div class="lprev" style="padding:10px"><canvas id="lupv" style="max-width:100%;background:#fff"></canvas></div><div class="paidhero">${I('crown',30)}<div><b>Pro template</b><small>Unlock once, then edit and print on every device.</small></div></div><div class="feat"><div>${I('check',18)}<span>Clean white-paper preview — nothing prints on the tail.</span></div><div>${I('check',18)}<span>Pay by UPI or request activation from Admin on WhatsApp.</span></div><div>${I('check',18)}<span>Works offline after your Pro plan is confirmed.</span></div></div><button class="btn b w" onclick="LD.buyTemplate()">${I('crown',18)} Unlock / Buy Pro Plan</button><button class="btn o w" onclick="closeAll();go('plans')">See plans &amp; UPI payment</button><button class="btn o w" onclick="closeAll()">Not now — keep browsing</button>`);
  const cv=$('#lupv');if(cv){try{const b=await this.bitmap(t,this.sampleVars(),100);cv.width=b.width;cv.height=b.height;cv.style.width='100%';cv.style.height='auto';cv.getContext('2d').drawImage(b,0,0)}catch(e){}}},
 paidPreview(id){const t=this.preset(id);if(!t)return;this.upgradeSheet(t)},
 /* ---------- inline text editor ---------- */
 _teBind(st,target,ev,fn){if(!st||!target||typeof target.addEventListener!=='function')return;try{target.addEventListener(ev,fn)}catch(e){return}st.bind.push([target,ev,fn])},
 textEditOpen(id){const e=this.el(id);if(!e||e.type!=='text')return false;if(this._te){if(this._te.id===id){this.textEditPos();return true}this.textEditClose(true,'switch')}
  const body=document.body||document.documentElement;if(!body||typeof document.createElement!=='function')return false;
  const make=(tag,cls,id)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(id)n.id=id;return n},scrim=make('div','ldte-scrim','ldte-scrim'),panel=make('div','ldte','ldte'),input=make('textarea','ldte-input','ldte_input'),acts=make('div','ldte-acts'),rm=make('button','ldte-btn ldte-rm','ldte_remove'),ok=make('button','ldte-btn ldte-ok','ldte_done');
  panel.setAttribute('role','dialog');panel.setAttribute('aria-label','Edit text');
  input.value=String(e.text==null?'':e.text);input.setAttribute('aria-label','Edit text');input.setAttribute('rows','2');input.setAttribute('placeholder','Text');
  rm.type='button';rm.textContent='Remove';ok.type='button';ok.textContent='Done';
  acts.appendChild(rm);acts.appendChild(ok);panel.appendChild(input);panel.appendChild(acts);
  const st={id:e.id,el:panel,scrim,input,rm,ok,entry:null,bind:[],timers:[],closed:false},B=(t,ev,fn)=>this._teBind(st,t,ev,fn);
  B(scrim,'click',()=>{if(this._te===st)this.textEditClose(true,'outside')});
  B(rm,'click',()=>{if(this._te===st)this.textEditRemove()});
  B(ok,'click',()=>{if(this._te===st)this.textEditClose(true,'done')});
  B(input,'focus',()=>{if(this._te===st)this.textEditPos()});
  B(input,'keydown',ev=>{if(!ev)return;if(ev.key==='Escape'){if(ev.preventDefault)ev.preventDefault();this.textEditClose(true,'escape')}else if(ev.key==='Enter'&&(ev.ctrlKey||ev.metaKey)){if(ev.preventDefault)ev.preventDefault();this.textEditClose(true,'done')}});
  const pos=()=>{if(this._te===st)this.textEditPos()};
  B(window,'resize',pos);B(window,'orientationchange',pos);
  const vv=window.visualViewport;if(vv){B(vv,'resize',pos);B(vv,'scroll',pos)}
  this._te=st;body.appendChild(scrim);body.appendChild(panel);
  if(typeof mxOvPush==='function'){try{st.entry=mxOvPush('ldte',reason=>{if(this._te===st)this.textEditClose(true,reason||'back')})}catch(e){}}
  this.textEditPos();
  try{if(input.focus)input.focus({preventScroll:true})}catch(e){try{if(input.focus)input.focus()}catch(x){}}
  st.timers.push(setTimeout(pos,60));st.timers.push(setTimeout(pos,280));
  return true},
 textEditPos(){const st=this._te,T=this.T;if(!st||!st.el||!T)return null;const e=this.el(st.id);if(!e)return null;
  const cv=$('#ldcv'),r=(cv&&cv.getBoundingClientRect)?cv.getBoundingClientRect():{left:0,top:0},b=this.bbox(e),k=+this.k||1,rot=(+this.vrot||0)%180===90;
  let x,y,w,h;if(rot){x=(+r.left||0)+(((+T.h)||0)-(b.y+b.h))*k;y=(+r.top||0)+b.x*k;w=b.h*k;h=b.w*k}else{x=(+r.left||0)+b.x*k;y=(+r.top||0)+b.y*k;w=b.w*k;h=b.h*k}
  const vv=window.visualViewport||{},vx=isFinite(+vv.offsetLeft)?+vv.offsetLeft:0,vy=isFinite(+vv.offsetTop)?+vv.offsetTop:0,vw=+vv.width>0?+vv.width:(+window.innerWidth||360),vh=+vv.height>0?+vv.height:(+window.innerHeight||640),m=8,panelW=Math.max(1,Math.min(Math.max(220,w),Math.max(1,vw-m*2))),maxH=Math.max(1,vh-m*2);
  st.el.style.maxHeight=Math.round(maxH)+'px';st.el.style.maxWidth=Math.max(1,Math.round(vw-m*2))+'px';st.el.style.overflow='auto';st.el.style.width=Math.round(panelW)+'px';
  const left=Math.max(vx+m,Math.min(x,vx+vw-m-panelW)),ph=Math.max(0,+st.el.offsetHeight||104),usedH=Math.min(ph,maxH),top=Math.max(vy+m,Math.min(y,vy+vh-m-usedH));
  st.el.style.left=Math.round(left)+'px';st.el.style.top=Math.round(top)+'px';
  return{x,y,w,h,left,top,width:panelW,height:usedH,vx,vy,vw,vh}},
 textEditCleanup(st){if(!st)return;try{if(document.activeElement===st.input&&st.input&&st.input.blur)st.input.blur()}catch(e){}
  (st.timers||[]).forEach(id=>{try{clearTimeout(id)}catch(e){}});st.timers=[];
  (st.bind||[]).forEach(([t,ev,fn])=>{try{if(t&&t.removeEventListener)t.removeEventListener(ev,fn)}catch(e){}});st.bind=[];
  try{if(st.scrim&&st.scrim.parentNode)st.scrim.parentNode.removeChild(st.scrim);else if(st.scrim&&st.scrim.remove)st.scrim.remove()}catch(e){}
  try{if(st.el&&st.el.parentNode)st.el.parentNode.removeChild(st.el);else if(st.el&&st.el.remove)st.el.remove()}catch(e){}
  st.closed=true;st.input=null;st.rm=null;st.ok=null},
 _teEntryClose(st,reason){const ent=st&&st.entry;if(!ent||typeof mxOvCloseEntry!=='function')return;try{if(typeof MX_OV==='undefined'||MX_OV.indexOf(ent)>=0)mxOvCloseEntry(ent,reason||'user')}catch(e){}st.entry=null},
 textEditClose(save,reason){const st=this._te;if(!st)return false;const val=st.input?String(st.input.value==null?'':st.input.value):'';this._te=null;this.textEditCleanup(st);this._teEntryClose(st,reason||'done');if(save!==false)this.textEditSave(st,val);return true},
 textEditSave(st,val){const T=this.T;if(!st||!T)return false;const e=this.el(st.id);if(!e||e.type!=='text')return false;const next=String(val==null?'':val);if(String(e.text==null?'':e.text)===next)return false;
  e.text=next;try{this.askCommit(e)}catch(x){}if(e.fit&&typeof this.autoFit==='function')this.autoFit(e);if(typeof this.clampEl==='function')this.clampEl(T,e);this.push();this.tools();this.draw();
  try{const p=this.prep(this.T,this.pctx);if(p&&typeof p.then==='function')p.then(()=>{if(this.T===T)this.draw()}).catch(()=>{})}catch(x){}return true},
 textEditRemove(){const st=this._te;if(!st)return false;this._te=null;this.textEditCleanup(st);this._teEntryClose(st,'remove');const T=this.T,id=st.id;if(!T||!Array.isArray(T.els))return false;if(!T.els.some(e=>e&&e.id===id))return false;
  T.els=T.els.filter(e=>e.id!==id);this.sel=(this.sel||[]).filter(x=>x!==id);this.lt=null;this.drag=null;this.push();this.tools();this.draw();if(typeof this.undoBar==='function')this.undoBar('Deleted',()=>this.undo());return true},
 /* ---------- editor shell ---------- */
 async open(id){if(this._te)this.textEditClose(true,'open');const t=id?DB.d.labels.find(x=>x.id===id):null;if(t){t.lastOpened=Date.now();try{DB.save()}catch(e){}this.T=JSON.parse(JSON.stringify(t))}if(!this.T)this.T=newT();this.profileOnOpen(id);this.sel=[];this.zm=1;this.vrot=0;this.actual=false;this.szOpen=false;this.szStep=.5;this.szLock=null;this._szSel=null;this._guides=[];this._match=null;this._alignOpen=false;this.hist=[this.snapshot()];this.redo=[];this.multi=false;this.show=true;this.grid=false;this.snapOn=+this.T.snap>0;this._lastSnap=+this.T.snap>0?+this.T.snap:1;this.live=true;this.pctx=this.freshCtx();try{this.live=localStorage.getItem('mx_studio_preview')!=='0'}catch(e){this.live=true}try{this.guidesOn=localStorage.getItem('mx_studio_guides')==='1'}catch(e){this.guidesOn=false}
  const o=$('#ld')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'ld'}));
  o.innerHTML=`<div class="ldt"><button class="ldback" onclick="LD.close()" title="Back">${I('back',24)}</button><div class="ldtitle"><b id="ldti"></b><small id="ldts"></small></div><div class="ldhd"><button id="ldlvt" class="ldhb ${this.live?'on':''}" aria-pressed="${this.live}" onclick="LD.liveT()" title="Show or hide the print preview">${I('eye',22)}<span>Preview</span><em>${this.live?'ON':'OFF'}</em></button><button id="ldg" class="ldhb ${this.grid?'on':''}" aria-pressed="${this.grid}" onclick="LD.gridT()" title="Show grid">${I('grid',22)}<span>Grid</span><em>${this.grid?'ON':'OFF'}</em></button><button id="ldset" class="ldhb" onclick="LD.setSheet()" title="Label settings">${I('sliders',22)}<span>Settings</span></button><button id="lddone" class="lddone" onclick="LD.done()" title="Done">${I('check',16)}<span>Done</span></button></div></div><div class="ldlive" id="ldlive"><div class="ldlvh"><span>Preview · what will print</span><small id="ldlvinfo"></small><button id="ld1x" class="${this.actual?'on':''}" onclick="LD.actualT()" title="Actual size (1:1)">Actual</button><button id="ldlvb" onclick="LD.liveT()" title="Hide preview">${I('eyeoff',15)} Hide preview</button></div><canvas id="ldlvc"></canvas></div><div class="ldstage"><div class="ldc" id="ldc"><div class="ldchipsx" id="ldchipsx"></div><div class="ldw"><div class="rc0"></div><canvas id="ldrt" class="rul"></canvas><canvas id="ldrl" class="rul"></canvas><canvas id="ldcv"></canvas><canvas id="lddim" class="lddim"></canvas></div></div><div class="ldpill" id="ldpill"><button onclick="LD.zbtn(-1)" title="Zoom out">−</button><button onclick="LD.zbtn(0)" id="ldz" title="Reset zoom">100%</button><button onclick="LD.zbtn(1)" title="Zoom in">+</button><button class="ldfit" onclick="LD.fitBtn()" title="Fit label">Fit</button><button onclick="LD.viewRot()" title="Rotate view 90°">${I('rotate',18)}</button></div></div><div class="ldinfo" id="ldinfo"></div>
  <div class="ldsize hide" id="ldsize" aria-label="Size and position"></div>
  <div class="ldalign hide" id="ldalign" aria-label="Align to print area"></div>
  <div class="ldrecbar hide" id="ldrecbar"></div>
  <div class="ldtabstrip hide" id="ldtabstrip"></div>
  <div class="ldtools" id="ldtools"></div>
  <div class="ldb"><button class="btn o" onclick="LD.save()" title="Save label">${tico('save',17)}<span>Save</span></button><button class="btn o" onclick="LD.autoSheet()" title="Auto-generate designs">${tico('sparkles',17)}<span>Auto</span></button>${this.noPrint?'':`<button class="btn b" onclick="LD.printSheet()" title="Print label">${I('printer',17)}<span>Print</span></button>`}<button class="sq" onclick="LD.toggle()" title="Collapse tools">${I('chev',22)}</button></div><div class="ldundo" id="ldundo" role="status" aria-live="polite"></div>`;
  this.head();this.fit();this.draw();this.tools();this.bind();await this.prep(this.T,this.pctx);this.draw()},
 close(){if(this._te)this.textEditClose(true,'close');const o=$('#ld');if(o)o.remove();if(this.afterClose){const f=this.afterClose;this.afterClose=null;f()}else if(location.hash==='#labels')render()},
 toggle(){this.show=!this.show;const l=$('#ld');if(l)l.classList.toggle('dock-min',!this.show);const t=$('#ldtools');if(t)t.style.display=this.show?'grid':'none';const sb=$('#ldtabstrip'),rb=$('#ldrecbar');if(sb&&!this.show){sb.classList.add('hide');sb.innerHTML=''}if(rb&&!this.show){rb.classList.add('hide');rb.innerHTML=''}this.fit();this.draw()},
 zbtn(d){const a=$('#ldc'),cx=a?(a.scrollLeft+a.clientWidth/2)/Math.max(1,a.scrollWidth):.5,cy=a?(a.scrollTop+a.clientHeight/2)/Math.max(1,a.scrollHeight):.5;this.zm=d===0?1:Math.min(8,Math.max(.25,this.zm*(d>0?2:.5)));this.zshow();this.fit();this.draw();if(d===0)this.centerCanvas();else if(a){a.scrollLeft=Math.max(0,cx*a.scrollWidth-a.clientWidth/2);a.scrollTop=Math.max(0,cy*a.scrollHeight-a.clientHeight/2)}},
 fitBtn(){this.zm=1;this.zshow();this.fit();this.draw();this.centerCanvas()},
 viewRot(){this.vrot=this.vrot%180===90?0:90;this.fit();this.draw();this.centerCanvas()},
 zshow(){const z=$('#ldz');if(z)z.textContent=Math.round(this.zm*100)+'%'},
 gridT(){this.grid=!this.grid;const b=$('#ldg');if(b){b.classList.toggle('on',this.grid);b.setAttribute('aria-pressed',this.grid);const e=b.querySelector('em');if(e)e.textContent=this.grid?'ON':'OFF'}this.draw()},
 snapT(){const T=this.T;this.snapOn=!this.snapOn;if(T){if(this.snapOn)T.snap=this._lastSnap||1;else{this._lastSnap=+T.snap||this._lastSnap||1;T.snap=0}}const on=!!(this.snapOn&&T&&+T.snap>0);if(on&&!this._snapOnHint){this._snapOnHint=true;toast('Snap on: objects jump to grid points.')}else if(!on&&!this._snapOffHint){this._snapOffHint=true;toast('Snap off: move freely.')}this.info()},
 lockSel(){if(!this.sel.length)return toast('Select an item first');this.sel.forEach(id=>{const e=this.el(id);if(e)e.locked=!e.locked});this.push();this.tools();this.draw()},
 mm(){this.multi=!this.multi;if(!this.multi&&this.sel.length>1)this.sel=this.sel.slice(0,1);this.tools();this.draw()},
 selBar(){const b=$('#lddone');if(!b||!this.T)return;b.classList.toggle('on',this.sel.length>0)},
 szIco(d,s){return `<svg viewBox="0 0 24 24" width="${s||16}" height="${s||16}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`},
 sizeT(){if(this.sel.length!==1)return;this.szOpen=!this.szOpen;this.sizePanel();this.draw()},
 sizeClose(){this.szOpen=false;this._match=null;this.sizePanel();this.draw()},
 sizeProp(e){return !!e&&(e.type==='qr'||e.type==='image'||e.type==='picture'||e.type==='barcode')},
 sizeArea(){const T=this.T,A=this.getPrintArea(T);return{x:0,y:A.top,w:Math.max(1,A.tailStart),h:Math.max(1,T.h-A.top-A.bottom),A}},
 sizeRatio(e){if(!e)return;if(this._szSel!==e.id){this._szSel=e.id;this.szLock=(e.type==='qr'||e.type==='image'||e.type==='picture')}const b=$('#ldszratio');if(b)b.classList.toggle('on',!!this.szLock)},
 sizeStepT(v){this.szStep=+v||.5;this.sizeStepSync()},
 sizeStepSync(){const b=$('#ldsize');if(!b)return;b.querySelectorAll('[data-szstep]').forEach(x=>x.classList.toggle('on',+x.getAttribute('data-szstep')===this.szStep))},
 sizeLockT(){this.szLock=!this.szLock;const b=$('#ldszratio');if(b)b.classList.toggle('on',!!this.szLock)},
 sizeSync(){const e=this.sel.length===1?this.el(this.sel[0]):null,b=$('#ldsize');if(!e||!b)return;b.querySelectorAll('[data-szv]').forEach(x=>{const k=x.getAttribute('data-szv');x.textContent=String(Math.round((+e[k]||0)*10)/10)})},
 sizeClamp(e){const T=this.T,a=this.sizeArea(),A=a.A;e.w=Math.max(.5,Math.min(+e.w||.5,a.w));e.h=Math.max(.5,Math.min(+e.h||.5,a.h));e.x=Math.max(a.x,Math.min(+e.x||0,Math.max(a.x,a.x+a.w-e.w)));e.y=Math.max(a.y,Math.min(+e.y||0,Math.max(a.y,a.y+a.h-e.h)));const cl=this.clampEl(T,e);if(e.type==='picture')this.picClamp(e);return cl},
 sizeAct(k){const e=this.sel.length===1?this.el(this.sel[0]):null;if(!e)return;const a=this.sizeArea(),m=1,p=this.sizeProp(e),aw=Math.max(1,a.w-2*m),ah=Math.max(1,a.h-2*m),oldW=Math.max(.1,+e.w||.1),oldH=Math.max(.1,+e.h||.1);
  if(k==='fw'){if(p){let f=aw/oldW;if(oldH*f>ah)f=ah/oldH;e.w=+(oldW*f).toFixed(2);e.h=+(oldH*f).toFixed(2)}else e.w=+aw.toFixed(2);if(e.x+e.w>a.w)e.x=Math.max(a.x,a.w-e.w)}
  else if(k==='fh'){if(p){let f=ah/oldH;if(oldW*f>aw)f=aw/oldW;e.w=+(oldW*f).toFixed(2);e.h=+(oldH*f).toFixed(2)}else e.h=+ah.toFixed(2);if(e.y+e.h>a.y+a.h)e.y=Math.max(a.y,a.y+a.h-e.h)}
  else if(k==='fill'){if(p){const f=Math.min(aw/oldW,ah/oldH);e.w=+(oldW*f).toFixed(2);e.h=+(oldH*f).toFixed(2)}else{e.w=+aw.toFixed(2);e.h=+ah.toFixed(2)}}
  else if(k==='ch')e.x=+(a.x+(a.w-e.w)/2).toFixed(2);
  else if(k==='cv')e.y=+(a.y+(a.h-e.h)/2).toFixed(2);
  else if(k==='left')e.x=+(a.x+m).toFixed(2);
  else if(k==='right')e.x=+(a.x+a.w-e.w-m).toFixed(2);
  else if(k==='top')e.y=+(a.y+m).toFixed(2);
  else if(k==='bottom')e.y=+(a.y+a.h-e.h-m).toFixed(2);
  this.sizeClamp(e);this.push();this.sizeSync();this.draw();this.picRefreshSel()},
 sizeApply(k,dir){const e=this.sel.length===1?this.el(this.sel[0]):null;if(!e)return;const st=this.szStep||.5;if(k==='x'||k==='y')e[k]=+(e[k]+dir*st).toFixed(2);else if(k==='w'){const ow=+e.w||.5,nw=Math.max(.5,ow+dir*st);if(this.szLock&&ow>0)e.h=+((+e.h||.5)*(nw/ow)).toFixed(2);e.w=+nw.toFixed(2)}else{const oh=+e.h||.5,nh=Math.max(.5,oh+dir*st);if(this.szLock&&oh>0)e.w=+((+e.w||.5)*(nh/oh)).toFixed(2);e.h=+nh.toFixed(2)}this.sizeClamp(e);this.sizeSync();this.draw()},
 sizePress(k,dir,ev){if(ev&&ev.preventDefault)ev.preventDefault();if(this.sel.length!==1)return;if(this._szStop)return;this.sizeApply(k,dir);const stop=()=>{clearTimeout(this._szT);clearTimeout(this._szA);clearInterval(this._szI);this._szT=this._szA=this._szI=null;this._szStop=null;window.removeEventListener('pointerup',stop);window.removeEventListener('pointercancel',stop);this.push();this.sizeSync();this.picRefreshSel()};this._szStop=stop;window.addEventListener('pointerup',stop);window.addEventListener('pointercancel',stop);this._szT=setTimeout(()=>{this._szI=setInterval(()=>this.sizeApply(k,dir),140);this._szA=setTimeout(()=>{clearInterval(this._szI);this._szI=setInterval(()=>this.sizeApply(k,dir),65)},900)},380)},
 sizePanel(){const b=$('#ldsize');if(!b)return;const root=$('#ld'),e=this.sel.length===1?this.el(this.sel[0]):null,on=!!(this.szOpen&&e);if(root)root.classList.toggle('szopen',on);if(!on){this.szOpen=false;this._match=null;b.classList.add('hide');return}b.classList.remove('hide');if(!b.dataset.built){const ico=d=>this.szIco(d,16);b.innerHTML=`<div class="ldszr ldszhead"><small>Step · mm</small><div class="ldszstep"><button data-szstep="0.1" onclick="LD.sizeStepT(0.1)">0.1</button><button data-szstep="0.5" onclick="LD.sizeStepT(0.5)">0.5</button><button data-szstep="1" onclick="LD.sizeStepT(1)">1</button></div><button class="ldszx" onclick="LD.sizeClose()" title="Close size panel">${I('x',15)}</button></div><div class="ldszr ldszr1"><button class="ldszact" onclick="LD.sizeAct('fw')" title="Fit width">${ico('<path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4"/>')}<span>Fit W</span></button><button class="ldszact" onclick="LD.sizeAct('fh')" title="Fit height">${ico('<path d="M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4"/>')}<span>Fit H</span></button><button class="ldszact" onclick="LD.sizeAct('fill')" title="Fill area">${ico('<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 8h8v8H8z"/>')}<span>Fill</span></button><button class="ldszact" onclick="LD.sizeAct('ch')" title="Center horizontally">${ico('<path d="M12 3v18M7 8h10M7 16h10"/>')}<span>Ctr H</span></button><button class="ldszact" onclick="LD.sizeAct('cv')" title="Center vertically">${ico('<path d="M3 12h18M8 7v10M16 7v10"/>')}<span>Ctr V</span></button></div><div class="ldszr"><button class="ldszsame" data-szm="w" onclick="LD.sizeMatch('w')" title="Match width from another object">Same W</button><button class="ldszsame" data-szm="h" onclick="LD.sizeMatch('h')" title="Match height from another object">Same H</button><button class="ldszsame" data-szm="s" onclick="LD.sizeMatch('s')" title="Match width and height from another object">Same size</button></div><div class="ldszr ldszr2"><button class="ldszal" onclick="LD.sizeAct('left')">${ico('<path d="M4 4v16M8 8h9M8 12h6M8 16h8"/>')}<span>Left</span></button><button class="ldszal" onclick="LD.sizeAct('right')">${ico('<path d="M20 4v16M16 8H7M16 12h-6M16 16H8"/>')}<span>Right</span></button><button class="ldszal" onclick="LD.sizeAct('top')">${ico('<path d="M4 4h16M8 8v9M12 8v6M16 8v8"/>')}<span>Top</span></button><button class="ldszal" onclick="LD.sizeAct('bottom')">${ico('<path d="M4 20h16M8 16V7M12 16v-6M16 16V8"/>')}<span>Bottom</span></button><button class="ldszratio" id="ldszratio" onclick="LD.sizeLockT()">${I('lock',14)}<span>Ratio</span></button></div><div class="ldszgrid"><div class="ldszstp"><b>X</b><button onpointerdown="LD.sizePress('x',-1,event)" title="X minus">−</button><span data-szv="x">0.0</span><button onpointerdown="LD.sizePress('x',1,event)" title="X plus">+</button></div><div class="ldszstp"><b>Y</b><button onpointerdown="LD.sizePress('y',-1,event)" title="Y minus">−</button><span data-szv="y">0.0</span><button onpointerdown="LD.sizePress('y',1,event)" title="Y plus">+</button></div><div class="ldszstp"><b>W</b><button onpointerdown="LD.sizePress('w',-1,event)" title="Width minus">−</button><span data-szv="w">0.0</span><button onpointerdown="LD.sizePress('w',1,event)" title="Width plus">+</button></div><div class="ldszstp"><b>H</b><button onpointerdown="LD.sizePress('h',-1,event)" title="Height minus">−</button><span data-szv="h">0.0</span><button onpointerdown="LD.sizePress('h',1,event)" title="Height plus">+</button></div></div>`;b.dataset.built='1'}this.sizeRatio(e);this.sizeStepSync();this.sizeMatchSync();this.sizeSync()},
 sheetDone(act){return `<button type="button" class="ldsdone" onclick="${act}">${I('check',15)}<span>Done</span></button>`},
 tools(){const t=$('#ldtools');if(!t||!this.T)return;const has=this.sel.length>0;this.selBar();this.sizePanel();this.alignCtxPanel();t.classList.toggle('sel',has);
  const items=has?[['edit','Edit','LD.edit()'],['align','Align','LD.alignCtxT()'],['resize','Size','LD.sizeT()'],['trash','Delete','LD.del()'],['dots','More','LD.moreSheet()']]:[['undo','Undo','LD.undo()'],['redo','Redo','LD.redoo()'],['plus','Add','LD.addSheet()'],['layers','Layers','LD.layers()'],['dots','More','LD.moreSheet()']];
  t.innerHTML=items.map(x=>`<button onclick="${x[2]}" title="${x[1]}">${tico(x[0],21)}<span>${x[1]}</span></button>`).join('');this.tabStrip();this.recBar()},
 moreSheet(){const has=this.sel.length>0,T=this.T,locked=has&&this.sel.every(id=>{const e=this.el(id);return !!(e&&e.locked)}),snapOn=!!(this.snapOn&&T&&+T.snap>0),bgOn=!!(T&&T.bg&&T.bg.src);
  const items=[
   {ic:'undo',lb:'Undo',act:'LD.undo()'},
   {ic:'redo',lb:'Redo',act:'LD.redoo()'},
   {ic:'edit',lb:'Edit',act:'LD.edit()',need:true},
   {ic:'variable',lb:'Variable',act:'LD.srcSheet()',need:true},
   {ic:'resize',lb:'Size',act:'closeAll();LD.sizeT()',need:true},
   {ic:'copy',lb:'Copy',act:'LD.copy()',need:true},
   {ic:'trash',lb:'Delete',act:'LD.del()',need:true},
   {ic:'rotate',lb:'Rotate',act:'LD.rot()',need:true},
   {ic:'align',lb:'Align',act:'LD.alignSheet()',need:true},
   {ic:'layers',lb:'Layers',act:'LD.layers()'},
   {ic:'lock',lb:'Lock',act:'LD.lockSel();LD.moreSheet()',need:true,st:locked,badge:true},
   {ic:'multi',lb:this.multi?'Multi':'Single',act:'LD.mm();LD.moreSheet()',on:this.multi},
   {ic:'textminus',lb:'A−',act:'LD.fs(-.4)',need:true},
   {ic:'textplus',lb:'A+',act:'LD.fs(.4)',need:true},
   {ic:'left',lb:'Left',act:'LD.nudge(-.5,0)',need:true},
   {ic:'right',lb:'Right',act:'LD.nudge(.5,0)',need:true},
   {ic:'up',lb:'Up',act:'LD.nudge(0,-.5)',need:true},
   {ic:'down',lb:'Down',act:'LD.nudge(0,.5)',need:true},
   {ic:'layout',lb:'Layout',act:'LD.layouts()'},
   {ic:'plus',lb:'Add',act:'LD.addSheet()'},
   {ic:'background',lb:'Background',act:'LD.bgSheet()',on:bgOn},
   {ic:'data',lb:'Data',act:'LD.dataSheet()'},
   {ic:'serial',lb:'Serial',act:'LD.serialSheet()'},
   {ic:'snap',lb:'Snap to grid',act:'LD.snapT();LD.moreSheet()',st:snapOn,badge:true},
   {ic:'guides',lb:'Guides',act:'LD.guidesT();LD.moreSheet()',st:this.guidesOn,badge:true}
  ];
  openSheet(`<h3>More tools</h3><p class="mut">All label tools in one place.</p><div class="ldmore">${items.map(x=>{const cls=[(x.badge?x.st:x.on)?'on':'',(x.need&&!has)?'dim':''].filter(Boolean).join(' ');return `<button type="button" class="${cls}"${x.need&&!has?' disabled':''}${x.badge?` aria-pressed="${!!x.st}"`:''} onclick="${x.act}">${tico(x.ic,20)}<span>${x.lb}</span>${x.badge?`<em class="ldmst">${x.st?'ON':'OFF'}</em>`:''}</button>`}).join('')}</div>`)},
 done(){if(this._te)this.textEditClose(true,'done');this.sel=[];this.lt=null;this._alignOpen=false;this.tools();this.draw();toast('Changes applied')},
 addSheet(){this.sel=[];this.tools();this.draw();const L=[['text','Text'],['barcode','Barcode'],['qr','QR Code'],['line','Line'],['shape','Rectangle'],['shapeR','Rounded rect'],['shapeE','Ellipse'],['icon','Icon'],['picture','Picture'],['time','Time'],['table','Table'],['border','Border'],['scan','Scan Code']],AICO={text:'text',barcode:'barcode',qr:'qr',line:'line',shape:'rect',shapeR:'roundrect',shapeE:'ellipse',icon:'smile',picture:'image',time:'clock',table:'table',border:'border',scan:'scan'};openSheet(`<h3>Add item</h3><p class="mut">Pick what to place on the label.</p><div class="ldmore">${L.map(x=>`<button type="button" onclick="closeAll();LD.add('${x[0]}')">${tico(AICO[x[0]]||x[0],20)}<span>${x[1]}</span></button>`).join('')}</div>`)},
 async add(t){if(!this.T)return;const T=this.T;if(t==='picture')return this.picSourceSheet(0);if(t==='table')return this.tableNewSheet();const D={text:{w:Math.min(T.w-2,30),h:5,text:'Text here',fs:3.4,b:0,i:0,u:0,al:'l',font:'sans',inv:0,fit:1},barcode:{w:Math.min(T.w-2,36),h:Math.max(8,T.h*.4),text:'{code}',sym:'code128',show:1,set:'auto'},qr:{w:Math.min(T.h-2,T.w-2,16),h:Math.min(T.h-2,T.w-2,16),text:'{code}'},
  shape:{kind:'rect',w:Math.min(T.w-2,16),h:Math.min(T.h-2,8),sw:.3,fill:'none'},line:{w:Math.min(T.w-2,24),h:1,sw:.3,dash:0},icon:{w:6,h:6,g:'★'},image:{w:12,h:12,src:''},time:{w:25,h:4,fmt:'DD-MM-YYYY',fs:3,b:0,al:'l'},border:{x:.5,y:.5,w:T.w-1,h:T.h-1,sw:.3,r:0},table:{w:Math.min(T.w-2,30),h:Math.min(T.h-2,18),cells:[['',''],['','']],header:0,grid:1,fs:2,al:'l',sw:.18}}[t];
  if(t==='scan')return openScanner(code=>{closeAll();LD.addEl({type:'barcode',w:Math.min(T.w-2,36),h:Math.max(8,T.h*.4),text:code,sym:'code128',show:1,set:'auto'})});
  if(t==='icon')return this.iconPick(0);
  if(t==='shapeR'||t==='shapeE')return this.addEl({type:'shape',kind:t==='shapeR'?'round':'ellipse',w:Math.min(T.w-2,16),h:Math.min(T.h-2,8),sw:.3,fill:'none'});
  if(t==='image')return $('#imgpick')?$('#imgpick').click():this.pick();
  this.addEl({type:t,...D})},
 pick(){const i=document.createElement('input');i.type='file';i.accept='image/*';i.id='imgpick';i.onchange=()=>{const f=i.files[0];if(!f)return;const r=new FileReader();r.onload=()=>this.addEl({type:'image',w:14,h:14,src:r.result});r.readAsDataURL(f)};i.click()},
 async addEl(o){const T=this.T;if(o.x===undefined){o.x=Math.max(0,(T.w-o.w)/2);o.y=Math.max(0,(T.h-o.h)/2)}if(!o.id)o.id=uid();T.els.push(o);this.sel=[o.id];await this.prep(T,this.pctx);this.push();this.tools();this.draw()},
 del(){if(!this.sel.length)return toast('Select an item first');this.T.els=this.T.els.filter(e=>!this.sel.includes(e.id));this.sel=[];this.push();this.tools();this.draw();this.undoBar('Deleted',()=>this.undo())},
 copy(){if(!this.sel.length)return toast('Select an item first');const n=[];this.sel.forEach(id=>{const e=JSON.parse(JSON.stringify(this.el(id)));e.id=uid();e.x+=2;e.y+=2;e.locked=false;this.T.els.push(e);n.push(e.id)});this.sel=n;this.push();this.tools();this.draw()},
 rot(){if(!this.sel.length)return toast('Select an item first');this.sel.forEach(id=>{const e=this.el(id);e.rot=((e.rot||0)+90)%360});this.push();this.draw()},
 fs(d){const e=this.el(this.sel[0]);if(!e)return;if(e.fs)e.fs=Math.max(.8,+(e.fs+d).toFixed(1));else{const k=d>0?1.1:.9;e.w*=k;e.h*=k}this.push();this.draw()},
 nudge(dx,dy){let cl=false;this.sel.forEach(id=>{const e=this.el(id);if(e.locked)return;e.x=this.snapVal(e.x+dx);e.y=this.snapVal(e.y+dy);if(this.clampEl(this.T,e))cl=true});if(cl)toast('Tail area is not printable');this.push();this.draw()},
 /* ---------- layers / align ---------- */
 layers(){if(!this.T)return;const list=[...this.T.els].reverse();openSheet(`<h3>Layers</h3><p class="mut">Top of the list prints last (in front). Lock an item to stop accidental moves.</p>${this.T.bg&&this.T.bg.src?`<div class="lyr"><button class="lyi" onclick="LD.bgSheet()">${I('image',18)}</button><div class="lyt" onclick="LD.bgSheet()"><b>Background</b><small>Locked · full print area</small></div><button class="on" onclick="LD.bgSheet()">${I('lock',16)}</button><button onclick="LD.bgRemove()">${I('trash',16)}</button></div>`:''}${list.length?list.map(e=>`<div class="lyr"><button class="lyi" onclick="LD.selEl('${e.id}')">${I(({icon:'smile',time:'clock',table:'list'})[e.type]||e.type,18)}</button><div class="lyt" onclick="LD.selEl('${e.id}')"><b>${TNAME[e.type]||e.type}</b><small>${esc((e.text||e.g||e.kind||(e.src&&e.src.type)||'').toString().slice(0,42))}${e.rules&&e.rules.length?' <span title="Has rules" style="color:var(--b);font-weight:700">rule</span>':''}</small></div><button onclick="LD.z('${e.id}',1)" title="Bring forward">↑</button><button onclick="LD.z('${e.id}',-1)" title="Send backward">↓</button><button class="${e.locked?'on':''}" onclick="LD.lockEl('${e.id}')">${I('lock',16)}</button><button onclick="LD.delEl('${e.id}')">${I('trash',16)}</button></div>`).join(''):'<p class="mut">Nothing yet.</p>'}`)},
 selEl(id){this.sel=[id];closeAll();this.tools();this.draw()},
 delEl(id){this.T.els=this.T.els.filter(e=>e.id!==id);this.sel=this.sel.filter(x=>x!==id);this.push();this.layers();this.tools();this.draw()},
 lockEl(id){const e=this.el(id);if(e)e.locked=!e.locked;this.push();this.layers();this.draw()},
 z(id,dir){const a=this.T.els,i=a.findIndex(e=>e.id===id);if(i<0)return;const j=i+dir;if(j<0||j>=a.length)return;const [x]=a.splice(i,1);a.splice(j,0,x);this.push();this.layers();this.draw()},
 alignSheet(){if(this.sel.length<1)return toast('Select one or more items');openSheet(`<h3>Align & distribute</h3><p class="mut">${this.sel.length} item(s) selected</p><div class="acts" style="flex-wrap:wrap"><button class="btn o sm" onclick="LD.align('left')">Left</button><button class="btn o sm" onclick="LD.align('hcenter')">Center H</button><button class="btn o sm" onclick="LD.align('right')">Right</button><button class="btn o sm" onclick="LD.align('top')">Top</button><button class="btn o sm" onclick="LD.align('vcenter')">Center V</button><button class="btn o sm" onclick="LD.align('bottom')">Bottom</button><button class="btn o sm" onclick="LD.align('dh')">Distribute H</button><button class="btn o sm" onclick="LD.align('dv')">Distribute V</button></div>`)},
 align(k){const ids=this.sel.map(id=>this.el(id)).filter(Boolean);if(!ids.length)return;const b=ids.map(e=>this.bbox(e)),A=this.area(this.T);
  if(k==='dh'||k==='dv'){if(ids.length<2)return toast('Select 2 or more items to distribute');const hz=k==='dh',order=ids.map((e,i)=>({e,b:b[i]})).sort((a,c)=>hz?a.b.x-c.b.x:a.b.y-c.b.y),start=hz?A.x:A.y,span=hz?A.w:A.h,total=order.reduce((s,o)=>s+(hz?o.b.w:o.b.h),0),gap=(span-total)/(order.length-1);let p=start;order.forEach(o=>{if(!o.e.locked){if(hz)o.e.x+=p-o.b.x;else o.e.y+=p-o.b.y}p+=(hz?o.b.w:o.b.h)+gap});closeAll();this.push();this.draw();return}
  if(k==='left')ids.forEach((e,i)=>{if(!e.locked)e.x+=A.x-b[i].x});
  else if(k==='right')ids.forEach((e,i)=>{if(!e.locked)e.x+=A.x+A.w-(b[i].x+b[i].w)});
  else if(k==='hcenter')ids.forEach((e,i)=>{if(!e.locked)e.x+=A.x+A.w/2-(b[i].x+b[i].w/2)});
  else if(k==='top')ids.forEach((e,i)=>{if(!e.locked)e.y+=A.y-b[i].y});
  else if(k==='bottom')ids.forEach((e,i)=>{if(!e.locked)e.y+=A.y+A.h-(b[i].y+b[i].h)});
  else if(k==='vcenter')ids.forEach((e,i)=>{if(!e.locked)e.y+=A.y+A.h/2-(b[i].y+b[i].h/2)});
  closeAll();this.push();this.draw()},
 selSheet(){openSheet(`<h3>Items on this label</h3>${this.T.els.length?this.T.els.map(e=>`<div class="ar" onclick="LD.sel=['${e.id}'];closeAll();LD.tools();LD.draw()"><span class="ai">${I(({icon:'smile',time:'clock',table:'list'})[e.type]||e.type,20)}</span><span class="at"><b>${TNAME[e.type]}</b><small>${esc((e.text||e.g||e.fmt||e.kind||(e.src&&e.src.type)||'').toString().slice(0,40))}</small></span>${I('right',18)}</div>`).join(''):'<p class="mut">Nothing yet — add items from the tools below.</p>'}<button class="btn o w" style="margin-top:12px" onclick="LD.sel=LD.T.els.map(e=>e.id);closeAll();LD.tools();LD.draw()">Select all</button>`)},
 /* ---------- touch / pointer ---------- */
 bind(){const cv=$('#ldcv');if(!cv)return;this.ptrs={};this.pinch=null;cv.onpointerdown=e=>this.down(e);cv.onpointermove=e=>this.move(e);cv.onpointerup=cv.onpointercancel=e=>this.up(e);const c=$('#ldc');if(c&&!c.dataset.wheel){c.dataset.wheel='1';c.addEventListener('wheel',e=>{e.preventDefault();this.zbtn(e.deltaY<0?1:-1)},{passive:false})}
  if(!this._rzBound){this._rzBound=true;const rz=()=>{if($('#ld')&&this.T){this.fit();this.draw()}};window.addEventListener('resize',rz);if(window.visualViewport)window.visualViewport.addEventListener('resize',rz)}},
 pt(e){const r=$('#ldcv').getBoundingClientRect(),X=(e.clientX-r.left)/this.k,Y=(e.clientY-r.top)/this.k;if(this.vrot%180===90)return{x:Y,y:(+this.T.h||0)-X};return{x:X,y:Y}},
 down(ev){const cv=$('#ldcv'),a=$('#ldc');if(!cv)return;this._guides=[];ev.target.setPointerCapture&&ev.target.setPointerCapture(ev.pointerId);this.ptrs[ev.pointerId]={x:ev.clientX,y:ev.clientY};
  const ids=Object.keys(this.ptrs);if(ids.length===2){const p=ids.map(i=>this.ptrs[i]);this.pinch={d0:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)||1,z0:this.zm,mid:{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2}};this.drag=null;return}
  const p=this.pt(ev),T=this.T,hs=Math.max(3,18/this.k),s1=this.sel.length===1?this.el(this.sel[0]):null;
  if(s1&&!s1.locked&&s1.type==='table'){const gp=this.tabGrip(s1,p);if(gp){const g=this.tabDim(s1),L=this.tabLocal(s1,p);this.drag={m:gp.m,id:s1.id,i:gp.i,sx:L.x,sy:L.y,cw:g.cw.slice(),rh:g.rh.slice(),W:g.W,H:g.H,moved:false};return}}
  if(s1&&!s1.locked){const hd=this.handles(s1);for(const q of hd){if(Math.hypot(p.x-q.x,p.y-q.y)<hs){this.drag={m:'rs',id:s1.id,k:q.k,sx:p.x,sy:p.y,x:s1.x,y:s1.y,w:s1.w,h:s1.h,cx:s1.x+s1.w/2,cy:s1.y+s1.h/2,rot:s1.rot||0,moved:false};return}}}
  if(s1&&!s1.locked&&s1.type==='table'){const g=this.tabDim(s1),L=this.tabLocal(s1,p);if(L.x>=0&&L.y>=0&&L.x<g.W&&L.y<g.H){const now=Date.now();if(this.lt&&this.lt.id===s1.id&&now-this.lt.t<300&&Math.hypot(ev.clientX-(this.lt.x||0),ev.clientY-(this.lt.y||0))<=8){this.lt=null;this.drag=null;this.edit();return}this.lt={id:s1.id,t:now,x:ev.clientX,y:ev.clientY};const rc=this.tabCellAt(s1,L);this._tabSel={r:rc.r,c:rc.c,r2:rc.r,c2:rc.c};this._tabAnchor=rc;if(this._tabMulti)this.drag={m:'tsel',id:s1.id,moved:false};else this.drag={m:'mv',sx:p.x,sy:p.y,o:this.sel.map(id=>{const e=this.el(id);return{id,x:e.x,y:e.y}}),moved:false};this.tools();this.draw();return}}
  let hit=null;for(let i=T.els.length-1;i>=0;i--){const e=T.els[i];if(e.type==='border')continue;const b=this.bbox(e);if(p.x>=b.x-1&&p.x<=b.x+b.w+1&&p.y>=b.y-1&&p.y<=b.y+b.h+1){hit=e;break}}
  if(!hit&&T.mirrorCopy){const A=this.getPrintArea(T);if(A.rat)for(let i=T.els.length-1;i>=0;i--){const e=T.els[i];if(e.type==='border'||e.locked)continue;const b=this.bbox(e);if(b.x+b.w/2>=A.fold)continue;const mb=this.mirrorBBox(e,A.fold);if(p.x>=mb.x-1&&p.x<=mb.x+mb.w+1&&p.y>=mb.y-1&&p.y<=mb.y+mb.h+1){hit=e;break}}}
  if(this._match){if(hit&&!this.sel.includes(hit.id)){this.applyMatch(hit);return}if(!hit){this._match=null;this.sizeMatchSync();toast('Match cancelled')}}
  if(!hit){this.sel=[];this.lt=null;this.tools();this.draw();this.drag={m:'pan',sx:ev.clientX,sy:ev.clientY,sl:a.scrollLeft,st:a.scrollTop};return}
  const now=Date.now();if(this.lt&&this.lt.id===hit.id&&now-this.lt.t<300&&Math.hypot(ev.clientX-(this.lt.x||0),ev.clientY-(this.lt.y||0))<=8){this.lt=null;this.sel=[hit.id];this.drag=null;this.tools();this.draw();if(hit.type==='text')this.textEditOpen(hit.id);else this.edit();return}this.lt={id:hit.id,t:now,x:ev.clientX,y:ev.clientY};
  if(this.multi){const i=this.sel.indexOf(hit.id);i>=0?this.sel.splice(i,1):this.sel.push(hit.id)}else if(!this.sel.includes(hit.id))this.sel=[hit.id];
  this.drag={m:'mv',sx:p.x,sy:p.y,o:this.sel.map(id=>{const e=this.el(id);return{id,x:e.x,y:e.y}}),moved:false};this.tools();this.draw()},
 move(ev){if(this.ptrs[ev.pointerId])this.ptrs[ev.pointerId]={x:ev.clientX,y:ev.clientY};
  if(this.pinch){const ids=Object.keys(this.ptrs);if(ids.length>=2){const a=$('#ldc'),p=ids.map(i=>this.ptrs[i]),mid={x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2},dd=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),cx=a?(a.scrollLeft+a.clientWidth/2)/Math.max(1,a.scrollWidth):.5,cy=a?(a.scrollTop+a.clientHeight/2)/Math.max(1,a.scrollHeight):.5;this.zm=Math.min(8,Math.max(.3,this.pinch.z0*dd/this.pinch.d0));this.zshow();this.fit();this.draw();if(a){a.scrollLeft=Math.max(0,cx*a.scrollWidth-a.clientWidth/2);a.scrollTop=Math.max(0,cy*a.scrollHeight-a.clientHeight/2);if(this.pinch.mid){a.scrollLeft=Math.max(0,a.scrollLeft-(mid.x-this.pinch.mid.x));a.scrollTop=Math.max(0,a.scrollTop-(mid.y-this.pinch.mid.y))}this.pinch.mid=mid}}return}
  const d=this.drag;if(!d)return;
  if(d.m==='pan'){const a=$('#ldc');a.scrollLeft=d.sl-(ev.clientX-d.sx);a.scrollTop=d.st-(ev.clientY-d.sy);return}
  const p=this.pt(ev),dx=p.x-d.sx,dy=p.y-d.sy,sn=v=>this.snapVal(v);
  if(d.m==='mv'){if(Math.abs(dx)+Math.abs(dy)>.6){d.moved=true;this.lt=null}let gx=null,gy=null;
   if(this.guidesOn){const th=this.guideT(),ids=d.o.map(o=>o.id),XS=this.guideXs(ids),YS=this.guideYs(ids);let bx=Infinity,by=Infinity,bX=-Infinity,bY=-Infinity;d.o.forEach(o=>{const e=this.el(o.id);if(!e)return;bx=Math.min(bx,o.x);by=Math.min(by,o.y);bX=Math.max(bX,o.x+(+e.w||0));bY=Math.max(bY,o.y+(+e.h||0))});if(isFinite(bx)){const bw=bX-bx,bh=bY-by;let bd=th;XS.forEach(c=>{[0,bw,bw/2].forEach(off=>{const dd=Math.abs(bx+dx+off-c)+(off===bw/2?1e-4:0);if(dd<bd){bd=dd;gx={c,dx:c-(bx+off)}}})});bd=th;YS.forEach(c=>{[0,bh,bh/2].forEach(off=>{const dd=Math.abs(by+dy+off-c)+(off===bh/2?1e-4:0);if(dd<bd){bd=dd;gy={c,dy:c-(by+off)}}})})}}
   this._guides=[];if(gx)this._guides.push({x:+gx.c.toFixed(2)});if(gy)this._guides.push({y:+gy.c.toFixed(2)});
   d.o.forEach(o=>{const e=this.el(o.id);if(e.locked)return;e.x=gx?+(o.x+gx.dx).toFixed(2):sn(o.x+dx);e.y=gy?+(o.y+gy.dy).toFixed(2):sn(o.y+dy)})}
  else if(d.m==='rs'){const e=this.el(d.id);if(!e||e.locked)return;const a=d.rot*Math.PI/180,lx=dx*Math.cos(a)+dy*Math.sin(a),ly=-dx*Math.sin(a)+dy*Math.cos(a);let nw=d.w,nh=d.h,ax=d.x,ay=d.y;
   if(d.k.includes('e'))nw=Math.max(2,sn(d.w+lx));if(d.k.includes('w'))nw=Math.max(2,sn(d.w-lx));if(d.k.includes('s'))nh=Math.max(1,sn(d.h+ly));if(d.k.includes('n'))nh=Math.max(1,sn(d.h-ly));
   if(d.k==='nw'||d.k==='w'||d.k==='sw')ax=d.x+(d.w-nw);if(d.k==='n'||d.k==='ne'||d.k==='nw')ay=d.y+(d.h-nh);
   e.w=nw;e.h=nh;if(d.k!=='n'&&d.k!=='s')e.x=sn(ax);if(d.k!=='e'&&d.k!=='w')e.y=sn(ay);
   if(this.guidesOn){const th=this.guideT(),gxs=this.guideXs([e.id]),gys=this.guideYs([e.id]),pick=(arr,v)=>{let b=null,bd=th;arr.forEach(c=>{const dd=Math.abs(v-c);if(dd<bd){bd=dd;b=c}});return b};let gs=[];
    if(d.k.indexOf('e')>=0){const c=pick(gxs,e.x+e.w);if(c!=null&&c-e.x>=2){e.w=+(c-e.x).toFixed(2);gs.push({x:+c.toFixed(2)})}}
    if(d.k.indexOf('w')>=0){const c=pick(gxs,e.x);if(c!=null&&e.x+e.w-c>=2){e.w=+(e.x+e.w-c).toFixed(2);e.x=+c.toFixed(2);gs.push({x:+c.toFixed(2)})}}
    if(d.k.indexOf('s')>=0){const c=pick(gys,e.y+e.h);if(c!=null&&c-e.y>=1){e.h=+(c-e.y).toFixed(2);gs.push({y:+c.toFixed(2)})}}
    if(d.k.indexOf('n')>=0){const c=pick(gys,e.y);if(c!=null&&e.y+e.h-c>=1){e.h=+(e.y+e.h-c).toFixed(2);e.y=+c.toFixed(2);gs.push({y:+c.toFixed(2)})}}
    this._guides=gs}
   if((e.type==='qr'||e.type==='icon')&&d.k.length===2){e.h=e.w}if(e.type==='line')e.h=Math.max(1,e.h);d.moved=true}
  else if(d.m==='tc'||d.m==='tr'){const e=this.el(d.id);if(!e||e.locked)return;const L=this.tabLocal(e,p);
   if(d.m==='tc'){const pre=d.cw.slice(0,d.i).reduce((a,b)=>a+b,0),post=pre+d.cw[d.i-1]+d.cw[d.i],mgn=Math.min(3,Math.max(.5,(post-pre)*.4)),nx=Math.max(pre+mgn,Math.min(post-mgn,L.x)),nw=d.cw.slice();nw[d.i-1]=nx-pre;nw[d.i]=post-nx;e.colW=nw}
   else{const pre=d.rh.slice(0,d.i).reduce((a,b)=>a+b,0),post=pre+d.rh[d.i-1]+d.rh[d.i],mgn=Math.min(3,Math.max(.5,(post-pre)*.4)),ny=Math.max(pre+mgn,Math.min(post-mgn,L.y)),nh=d.rh.slice();nh[d.i-1]=ny-pre;nh[d.i]=post-ny;e.rowH=nh}
   d.moved=true}
  else if(d.m==='tsel'){const e=this.el(d.id);if(e&&this._tabAnchor){const rc=this.tabCellAt(e,this.tabLocal(e,p));this._tabSel={r:this._tabAnchor.r,c:this._tabAnchor.c,r2:rc.r,c2:rc.c}}}this.draw()},
 async up(ev){delete this.ptrs[ev.pointerId];if(this.pinch){if(Object.keys(this.ptrs).length<2)this.pinch=null;return}const d=this.drag;this.drag=null;this._guides=[];if(d&&d.moved){let cl=false;this.sel.forEach(id=>{const e=this.el(id);if(d.m==='rs'&&e&&e.type==='picture')this.picClamp(e);if(this.clampEl(this.T,e))cl=true});if(cl)toast('Tail area is not printable');await this.prep(this.T,this.pctx);this.push();this.draw();if(d.m==='rs')this.picRefreshSel()}
  else if(d&&d.m==='tsel'){this.tools();this.draw()}},
 /* ---------- property sheet ---------- */
 autoFit(e){if(!e||!this.T)return;const cv=document.createElement('canvas'),c=cv.getContext('2d');if(!c)return;const w=Math.max(.5,+e.w||1),h=Math.max(.5,+e.h||1),lsp=+e.lsp>0?+e.lsp:1.2,tr=+e.ltr||0,str=e.type==='time'?this.fmtDate(e.fmt||TFMT[0],(this.pctx&&this.pctx.now)||new Date()):this.val(e,this.pctx||this.vars);let fs=Math.max(.5,+e.fs||3),guard=0,lines=[];const set=()=>{c.font=`${e.i?'italic ':''}${e.b?700:500} ${fs}px ${FONTS[e.font||'sans']}`;lines=this.wrap(c,str,w,tr)};set();while(guard++<80&&(lines.length*fs*lsp>h||lines.some(l=>this.lw(c,l,tr)>w+.01))){fs=+(fs*.94).toFixed(3);if(fs<.5){fs=.5;set();break}set()}e.fs=+fs.toFixed(2);this.clampEl(this.T,e)},
 qf(k){const e=this.el(this.sel[0]);if(!e)return;e[k]=e[k]?0:1;if(k==='fit'&&e.fit)this.autoFit(e);this.push();this.draw();this.qfSync()},
 qfAl(al){const e=this.el(this.sel[0]);if(!e)return;e.al=al;this.push();this.draw();this.qfSync()},
 qfStep(k,d){const e=this.el(this.sel[0]);if(!e)return;if(k==='lsp')e.lsp=Math.max(.8,Math.min(2.5,Math.round(((+e.lsp||1.2)+d*.1)*10)/10));else e.ltr=Math.max(-.5,Math.min(2,Math.round(((+e.ltr||0)+d*.1)*10)/10));this.push();this.draw();this.qfSync()},
 qfSync(){const e=this.el(this.sel[0]);if(!e||e.type!=='text')return;const on=(id,v)=>{const b=$('#qf_'+id);if(b)b.classList.toggle('on',!!v)};on('b',e.b);on('i',e.i);on('u',e.u);on('fit',e.fit);['l','c','r'].forEach(a=>on('al_'+a,(e.al||'l')===a));['b','i','u','fit'].forEach(k=>{const f=$('#f_'+k);if(f)f.value=e[k]?1:0});const fa=$('#f_al');if(fa)fa.value=e.al||'l';const l1=$('#qf_lsp'),l2=$('#qf_ltr');if(l1)l1.textContent=(+e.lsp||1.2).toFixed(1);if(l2)l2.textContent=(+e.ltr||0).toFixed(1)},
 qfHtml(e){const al=e.al||'l',num=(v,d)=>(+v||d).toFixed(1);return `<div class="ldqf"><div class="ldqfrow"><button type="button" id="qf_b" class="ldqfb ${e.b?'on':''}" aria-label="Bold" onclick="LD.qf('b')"><b>B</b></button><button type="button" id="qf_i" class="ldqfb ${e.i?'on':''}" aria-label="Italic" onclick="LD.qf('i')"><i>I</i></button><button type="button" id="qf_u" class="ldqfb ${e.u?'on':''}" aria-label="Underline" onclick="LD.qf('u')"><u>U</u></button><span class="ldqfsp"></span>${[['l','Left'],['c','Center'],['r','Right']].map(([k,l])=>`<button type="button" id="qf_al_${k}" class="ldqfb ${al===k?'on':''}" aria-label="${l} align" onclick="LD.qfAl('${k}')"><span class="ldqa">${l}</span></button>`).join('')}</div><div class="ldqfrow"><span class="ldqfl">Line spacing</span><button type="button" class="ldqfs" aria-label="Less line spacing" onclick="LD.qfStep('lsp',-1)">−</button><b id="qf_lsp">${num(e.lsp,1.2)}</b><button type="button" class="ldqfs" aria-label="More line spacing" onclick="LD.qfStep('lsp',1)">+</button><span class="ldqfl">Letter spacing</span><button type="button" class="ldqfs" aria-label="Less letter spacing" onclick="LD.qfStep('ltr',-1)">−</button><b id="qf_ltr">${num(e.ltr,0)}</b><button type="button" class="ldqfs" aria-label="More letter spacing" onclick="LD.qfStep('ltr',1)">+</button></div><div class="ldqfrow"><button type="button" id="qf_fit" class="ldqfb ${e.fit?'on':''}" onclick="LD.qf('fit')">Auto-fit</button></div></div>`},
 varChips(){return `<div class="ldchips">${['{name}','{price}','{code}','{cat}','{date}','{shop}','{purity}','{huid}','{gross}','{net}','{mrp}','{ean}','{order}','{awb}','{weight}'].map(v=>`<button onclick="LD.ins('${v}')">${v}</button>`).join('')}</div>`},
 commonFields(e,skip,cb){const S=skip||[];return `<details class="ldadv"><summary>Position &amp; size</summary><div class="fg">${COMMON.filter(([k])=>!S.includes(k)).map(([k,l])=>{const v=e[k]===undefined?'':e[k];if(k==='rot')return `<div><label class="lb">${l}</label><select id="f_${k}">${[0,90,180,270].map(a=>`<option value="${a}" ${String(+v||0)===String(a)?'selected':''}>${a}°</option>`).join('')}</select></div>`;return `<div><label class="lb">${l}</label><input id="f_${k}" type="number" step="0.1" value="${v}" oninput="${cb||'LD.barCheck()'}"></div>`}).join('')}</div></details>${this.rulesBlock(e)}`},
 barSheet(e){const sym=e.sym||'code128',show=!!e.show,pos=e.pos==='above'?'above':'below',fs=+(e.fs||2.2),bh=+(e.h||Math.max(8,fs+3)),v=k=>e[k]===undefined?'':e[k],data=`<button class="btn o w" style="margin-top:4px" onclick="LD.srcSheet()">${I('sliders',16)} Variable data source (${esc((e.src&&e.src.type)||'direct')})</button>`;
  openSheet(`<h3>Barcode</h3>${this.varChips()}${this.fieldBlock()}
   <label class="lb">Value</label><input id="f_text" value="${esc(v('text'))}" oninput="LD.barCheck()">
   <label class="lb">Type</label><select id="f_sym" onchange="LD.barCheck()">${Object.entries(SYMOPTS).map(([a,b])=>`<option value="${a}" ${a===sym?'selected':''}>${b}</option>`).join('')}</select>
   <div class="fg"><div><label class="lb">Show number</label><div class="ldchips" id="chips_f_show"><button type="button" class="${show?'on':''}" data-v="1" onclick="LD.elChip('f_show','1')">Yes</button><button type="button" class="${!show?'on':''}" data-v="0" onclick="LD.elChip('f_show','0')">No</button></div><select id="f_show" data-mx="chip" hidden tabindex="-1" aria-hidden="true" onchange="LD.barCheck()"><option value="1" ${show?'selected':''}>Yes</option><option value="0" ${!show?'selected':''}>No</option></select></div>
   <div><label class="lb">Number position</label><div class="ldchips" id="chips_f_pos"><button type="button" class="${pos==='below'?'on':''}" data-v="below" onclick="LD.elChip('f_pos','below')">Below</button><button type="button" class="${pos==='above'?'on':''}" data-v="above" onclick="LD.elChip('f_pos','above')">Above</button></div><select id="f_pos" data-mx="chip" hidden tabindex="-1" aria-hidden="true" onchange="LD.barCheck()"><option value="below" ${pos==='below'?'selected':''}>Below</option><option value="above" ${pos==='above'?'selected':''}>Above</option></select></div></div>
   <div class="fg"><div><label class="lb">Number size</label><div class="ldstep"><button type="button" aria-label="Smaller number" onclick="LD.barStep('fs',-1,.2,1.2,6)">−</button><b id="f_fs_v">${fs.toFixed(1)} mm</b><button type="button" aria-label="Larger number" onclick="LD.barStep('fs',1,.2,1.2,6)">+</button></div><input id="f_fs" type="hidden" value="${fs}"></div>
   <div><label class="lb">Bar height</label><div class="ldstep"><button type="button" aria-label="Shorter bars" onclick="LD.barStep('h',-1,.5,6,60)">−</button><b id="f_h_v">${bh.toFixed(1)} mm</b><button type="button" aria-label="Taller bars" onclick="LD.barStep('h',1,.5,6,60)">+</button></div><input id="f_h" type="hidden" value="${bh}"></div></div>
   <div id="barMsg" class="ldmsg bad hide"></div><div id="barHint" class="ldmsg warn hide">Too small to scan reliably</div>
   <details class="ldadv" id="bar1d"><summary>Barcode options</summary><div class="fg"><div><label class="lb">Code 128 set</label><select id="f_set" onchange="LD.barCheck()">${Object.entries({auto:'Auto',A:'A',B:'B',C:'C'}).map(([a,b])=>`<option value="${a}" ${String(e.set||'auto')===a?'selected':''}>${b}</option>`).join('')}</select></div><div><label class="lb">Bearer bars (ITF-14)</label><div class="ldchips" id="chips_f_bearer"><button type="button" class="${e.bearer?'on':''}" data-v="1" onclick="LD.elChip('f_bearer','1')">Yes</button><button type="button" class="${!e.bearer?'on':''}" data-v="0" onclick="LD.elChip('f_bearer','0')">No</button></div><select id="f_bearer" data-mx="chip" hidden tabindex="-1" aria-hidden="true" onchange="LD.barCheck()"><option value="1" ${e.bearer?'selected':''}>Yes</option><option value="0" ${!e.bearer?'selected':''}>No</option></select></div></div></details>
   ${this.askBlock(e)}${this.commonFields(e,['h'])}${data}
   <div class="acts"><button class="btn b" onclick="LD.apply()">Apply</button></div>`);
  setTimeout(()=>{this.barCheck();const f=$('#f_text');if(f&&f.focus){f.focus();f.select&&f.select()}},60)},
 qrSheet(e){const ec=['L','M','Q','H'].includes(e.ec)?e.ec:'M',qz=isFinite(+e.qz)?Math.max(0,Math.min(8,+e.qz)):1,v=k=>e[k]===undefined?'':e[k],data=`<button class="btn o w" style="margin-top:4px" onclick="LD.srcSheet()">${I('sliders',16)} Variable data source (${esc((e.src&&e.src.type)||'direct')})</button>`;
  openSheet(`<h3>QR code</h3>${this.varChips()}${this.fieldBlock()}
   <label class="lb">Value</label><input id="f_text" value="${esc(v('text'))}" oninput="LD.qrCheck()">
   <label class="lb">Error correction</label><div class="ldchips" id="chips_f_ec">${['L','M','Q','H'].map(a=>`<button type="button" class="${ec===a?'on':''}" data-v="${a}" onclick="LD.elChip('f_ec','${a}')">${a}</button>`).join('')}</div><select id="f_ec" data-mx="chip" hidden tabindex="-1" aria-hidden="true" onchange="LD.qrCheck()">${['L','M','Q','H'].map(a=>`<option value="${a}" ${ec===a?'selected':''}>${a}</option>`).join('')}</select>
   <label class="lb">Quiet zone</label><div class="ldstep" style="max-width:240px"><button type="button" aria-label="Smaller quiet zone" onclick="LD.qrStep(-1)">−</button><b id="f_qz_v">${qz} modules</b><button type="button" aria-label="Larger quiet zone" onclick="LD.qrStep(1)">+</button></div><input id="f_qz" type="hidden" value="${qz}">
   <div id="qrMsg" class="ldmsg bad hide"></div>
   ${this.askBlock(e)}${this.commonFields(e)}${data}
   <div class="acts"><button class="btn b" onclick="LD.apply()">Apply</button></div>`);
  setTimeout(()=>{this.qrCheck();const f=$('#f_text');if(f&&f.focus){f.focus();f.select&&f.select()}},60)},
 barCheck(){if(!$('#barMsg'))return;const sym=$('#f_sym')?$('#f_sym').value:'code128',val=$('#f_text')?$('#f_text').value:'',r=Barcode.validate(sym,val),m=$('#barMsg'),hint=$('#barHint'),b1=$('#bar1d');if(m){m.textContent=r.ok?'':r.msg;m.classList.toggle('hide',r.ok)}if(b1)b1.classList.toggle('hide',Barcode.is2D(sym));let thin=false;if(r.ok&&!Barcode.is2D(sym)){try{const b=Barcode.bars(sym,val,{set:$('#f_set')?$('#f_set').value:undefined}),tot=b.mods.reduce((a,x)=>a+x[1],0),q=b.quiet||10,w=+($('#f_w')?$('#f_w').value:0)||0;if(w>0)thin=w/(tot+q*2)<.25}catch(x){}}if(hint)hint.classList.toggle('hide',!thin)},
 barStep(k,d,st,min,max){const f=$('#f_'+k);if(!f)return;let v=Math.round(((+f.value||0)+d*st)*10)/10;v=Math.max(min,Math.min(max,v));f.value=v;const b=$('#f_'+k+'_v');if(b)b.textContent=v.toFixed(1)+' mm';this.barCheck()},
 qrCheck(){const m=$('#qrMsg');if(!m)return;const v=$('#f_text')?$('#f_text').value:'',ok=!!String(v).trim();m.textContent=ok?'':'Enter a value';m.classList.toggle('hide',ok)},
 qrStep(d){const f=$('#f_qz');if(!f)return;const v=Math.max(0,Math.min(8,(+f.value||0)+d));f.value=v;const b=$('#f_qz_v');if(b)b.textContent=v+' modules';this.qrCheck()},
 elStep(k,d,st,min,max){const f=$('#f_'+k);if(!f)return;let v=Math.round(((+f.value||0)+d*st)*100)/100;v=Math.max(min,Math.min(max,v));f.value=v;const b=$('#f_'+k+'_v');if(b)b.textContent=k==='sw'&&v===0?'None':v.toFixed(1)+' mm'},
 lineOrient(v){this.elChip('f_vert',v);const a=$('#f_w'),b=$('#f_h');if(a&&b){const t=a.value;a.value=b.value;b.value=t}},
 shapeRot(d){const f=$('#f_rot');if(!f)return;const v=((((+f.value||0)+d)%360)+360)%360;f.value=v;const b=$('#f_rot_v');if(b)b.textContent=v+'°'},
 shapeRot90(){this.shapeRot(90)},
 shapeSheet(e){const kind=e.kind||'rect',isNm=v=>['none','black','white'].includes(v),mode=isNm(e.fill)?e.fill:(isNm(e.fillc)?e.fillc:((e.fill&&e.fill!=='0')?'black':'none')),fval=isNm(e.fill)?e.fill:'',swv=isFinite(+e.outlineMm)&&e.outlineMm!==''?+e.outlineMm:(e.sw===undefined||e.sw===''?.3:Math.max(0,+e.sw)),rdef=Math.round((isFinite(+e.radiusMm)&&e.radiusMm!==''?+e.radiusMm:(isFinite(+e.r)&&e.r!==''?+e.r:Math.min(+e.w||0,+e.h||0)*.22))*10)/10,rot=((((+e.rot||0)%360)+360)%360);
  openSheet(`<h3>Shape</h3>
   <label class="lb">Fill</label><div class="ldchips" id="chips_f_fill">${[['none','None'],['black','Black'],['white','White']].map(([a,b])=>`<button type="button" class="${mode===a?'on':''}" data-v="${a}" onclick="LD.elChip('f_fill','${a}')">${b}</button>`).join('')}</div><select id="f_fill" data-mx="chip" hidden tabindex="-1" aria-hidden="true"><option value="" ${fval===''?'selected':''}>${mode.charAt(0).toUpperCase()+mode.slice(1)}</option>${[['none','None'],['black','Black'],['white','White']].map(([a,b])=>`<option value="${a}" ${fval===a?'selected':''}>${b}</option>`).join('')}</select>
   <div class="fg"><div><label class="lb">Outline</label><div class="ldstep"><button type="button" aria-label="Thinner outline" onclick="LD.elStep('outlineMm',-1,.1,0,5)">−</button><b id="f_outlineMm_v">${swv>0?swv.toFixed(1)+' mm':'None'}</b><button type="button" aria-label="Thicker outline" onclick="LD.elStep('outlineMm',1,.1,0,5)">+</button></div><input id="f_outlineMm" type="hidden" value="${swv}"></div>${kind==='round'?`<div><label class="lb">Corner radius</label><div class="ldstep"><button type="button" aria-label="Smaller radius" onclick="LD.elStep('radiusMm',-1,.5,0,25)">−</button><b id="f_radiusMm_v">${rdef.toFixed(1)} mm</b><button type="button" aria-label="Larger radius" onclick="LD.elStep('radiusMm',1,.5,0,25)">+</button></div><input id="f_radiusMm" type="hidden" value="${rdef}"></div>`:''}</div>
   <label class="lb">Rotate</label><div style="display:flex;gap:8px;align-items:center;margin:0 0 10px"><div class="ldstep" style="flex:1;margin:0"><button type="button" aria-label="Rotate left" onclick="LD.shapeRot(-15)">−</button><b id="f_rot_v">${rot}°</b><button type="button" aria-label="Rotate right" onclick="LD.shapeRot(15)">+</button></div><button type="button" class="btn o" style="min-height:44px;min-width:72px" onclick="LD.shapeRot90()">90°</button></div><input id="f_rot" type="hidden" value="${rot}">
   ${this.commonFields(e,['rot'],'')}<div class="acts"><button class="btn b" onclick="LD.apply()">Apply</button></div>`);
  setTimeout(()=>{const f=$('#f_outlineMm');if(f&&f.focus)f.focus()},60)},
 patSvg(id){const W=64,H=22,Y=11,L1=(y,wd,d,cap)=>`<line x1="4" y1="${y}" x2="${W-4}" y2="${y}" stroke="currentColor" stroke-width="${wd}"${d?` stroke-dasharray="${d}"`:''} stroke-linecap="${cap||'butt'}"/>`,poly=(pts,wd)=>`<polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="${wd||2}" stroke-linejoin="miter"/>`;let g='';
  if(id==='double')g=L1(Y-3,1)+L1(Y+3,1);
  else if(id==='triple')g=L1(Y-4,1)+L1(Y,1)+L1(Y+4,1);
  else if(id==='thickthin')g=L1(Y-3,2.6)+L1(Y+3,1);
  else if(id==='thinick')g=L1(Y-3,1)+L1(Y+3,2.6);
  else if(id==='zigzag')g=poly('4,15 10,7 16,15 22,7 28,15 34,7 40,15 46,7 52,15 58,7');
  else if(id==='wave'){let p='';for(let x=4;x<=60;x+=2)p+=`${x},${(Y+4.5*Math.sin((x-4)/56*Math.PI*4)).toFixed(2)} `;g=poly(p.trim(),1.6)}
  else if(id==='rail'){g=L1(Y,1.6);let t='';for(let x=8;x<=58;x+=6)t+=`M${x} ${Y-5}V${Y+5}`;g+=`<path d="${t}" stroke="currentColor" stroke-width="1" fill="none"/>`}
  else if(id==='arrow')g=L1(Y,2)+'<polyline points="52,5 58,11 52,17" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="miter"/>';
  else if(id==='round')g=L1(Y,3.4,'','round');
  else if(id==='dash')g=L1(Y,2,'6 4');
  else if(id==='dot')g=L1(Y,2.4,'0.1 3.2','round');
  else if(id==='dashdot')g=L1(Y,2,'6 3 0.1 3');
  else if(id==='long')g=L1(Y,2,'11 4');
  else if(id==='short')g=L1(Y,2,'3 2.6');
  else if(id==='dense')g=L1(Y,2.2,'0.1 2','round');
  else g=L1(Y,2);
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${g}</svg>`},
 lineSheet(e){const sw=(e.sw===undefined||e.sw==='')?.3:Math.max(.1,+e.sw),st=e.lp&&LPATS[e.lp]?e.lp:(['solid','dash','dot'].includes(e.lstyle)?e.lstyle:(e.dash?'dash':'solid')),pat=LPATS[st]?st:'solid',lpval=e.lp&&LPATS[e.lp]?e.lp:'',vert=+e.vert?1:0;
  openSheet(`<h3>Line</h3>
   <label class="lb">Thickness</label><div class="ldstep" style="max-width:240px"><button type="button" aria-label="Thinner line" onclick="LD.elStep('sw',-1,.1,.1,5)">−</button><b id="f_sw_v">${sw.toFixed(1)} mm</b><button type="button" aria-label="Thicker line" onclick="LD.elStep('sw',1,.1,.1,5)">+</button></div><input id="f_sw" type="hidden" value="${sw}">
   <label class="lb">Orientation</label><div class="ldchips" id="chips_f_vert"><button type="button" class="${vert?'':'on'}" data-v="0" onclick="LD.lineOrient('0')">Horizontal</button><button type="button" class="${vert?'on':''}" data-v="1" onclick="LD.lineOrient('1')">Vertical</button></div><select id="f_vert" data-mx="chip" hidden tabindex="-1" aria-hidden="true"><option value="0" ${!vert?'selected':''}>Horizontal</option><option value="1" ${vert?'selected':''}>Vertical</option></select>
   <label class="lb">Pattern</label><div class="ldpat" id="chips_f_lp">${LINE_PATS.map(([a,b])=>`<button type="button" class="${pat===a?'on':''}" data-v="${a}" onclick="LD.elChip('f_lp','${a}')">${this.patSvg(a)}<span>${b}</span></button>`).join('')}</div><select id="f_lp" data-mx="chip" hidden tabindex="-1" aria-hidden="true"><option value="" ${lpval===''?'selected':''}>Current</option>${LINE_PATS.map(([a,b])=>`<option value="${a}" ${lpval===a?'selected':''}>${b}</option>`).join('')}</select>
   ${this.commonFields(e,['rot'],'')}<div class="acts"><button class="btn b" onclick="LD.apply()">Apply</button></div>`);
  setTimeout(()=>{const f=$('#f_sw');if(f&&f.focus)f.focus()},60)},
 iconSvg(id,data){const ic=window.MX_ICONS&&window.MX_ICONS[id];if(ic)return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ic.d}"/></svg>`;const my=this.myIcons().find(o=>o.id===id),src=(my&&my.b)||(data&&data.b);return src?`<img src="${src}" alt="">`:''},
 myIcons(){const a=this.getStore().myIcons;return Array.isArray(a)?a:[]},
 saveMyIcons(a){const s=this.getStore();s.myIcons=(a||[]).slice(0,60);this.saveStore(s);if(typeof StudioStore!=='undefined'&&StudioStore._s)StudioStore._s.myIcons=s.myIcons},
 myName(n){return String(n||'Icon').replace(/\.[a-z0-9]+$/i,'').replace(/\s+/g,' ').trim().slice(0,20)||'Icon'},
 iconSheet(e){const d=this._icDraft||{};this._icDraft=null;
  const icon=d.icon!==undefined?d.icon:(e.icon||''),color=d.color!==undefined?d.color:(e.color==='white'?'white':'black'),rot=d.rot!==undefined?d.rot:((((+e.rot||0)%360)+360)%360),ic=icon&&window.MX_ICONS?window.MX_ICONS[icon]:null,my=!ic&&icon?this.myIcons().find(o=>o.id===icon):null,pvData=d.iconData!==undefined?d.iconData:(e.iconData||null),name=ic?ic.name:(my?my.name:(icon?'Icon':'No icon'));
  openSheet(`<h3>Icon</h3>
   <label class="lb">Icon</label><div class="iccur"><span class="icpv">${icon?this.iconSvg(icon,pvData):''}</span><b>${esc(name)}</b><button type="button" class="btn o" style="min-height:44px" onclick="LD.iconPick(1)">Replace icon</button></div><input id="f_icon" type="hidden" value="${esc(icon)}">
   <label class="lb">Color</label><div class="ldchips" id="chips_f_color">${[['black','Black'],['white','White']].map(([a,b])=>`<button type="button" class="${color===a?'on':''}" data-v="${a}" onclick="LD.elChip('f_color','${a}')">${b}</button>`).join('')}</div><select id="f_color" data-mx="chip" hidden tabindex="-1" aria-hidden="true">${[['black','Black'],['white','White']].map(([a,b])=>`<option value="${a}" ${color===a?'selected':''}>${b}</option>`).join('')}</select>
   <label class="lb">Rotate</label><div style="display:flex;gap:8px;align-items:center;margin:0 0 10px"><div class="ldstep" style="flex:1;margin:0"><b id="f_rot_v">${rot}°</b></div><button type="button" class="btn o" style="min-height:44px;min-width:72px" onclick="LD.shapeRot90()">90°</button></div><input id="f_rot" type="hidden" value="${rot}"><input id="f_iconData" type="hidden" value="${pvData?esc(JSON.stringify(pvData)):''}">
   ${this.commonFields(e,['rot'],'')}<div class="acts"><button class="btn o" onclick="closeAll();LD.del()">Delete</button><button class="btn b" onclick="LD.apply()">Apply</button></div>`);
 },
 iconPick(replace){this._icRep=!!replace;
  if(replace){const e=this.el(this.sel[0]),c=$('#f_color'),r=$('#f_rot'),i=$('#f_icon'),dz=$('#f_iconData');let zd=null;try{zd=dz&&dz.value?JSON.parse(dz.value):null}catch(x){zd=null}
   this._icDraft={icon:i?i.value:(e&&e.icon)||'',iconData:zd||(e&&e.iconData)||null,color:c?c.value:((e&&e.color)||'black'),rot:r?(((+r.value||0)%360)+360)%360:((e&&+e.rot)||0)}}
  else this._icDraft=null;
  this.iconPickPage()},
 iconPickPage(){openSheet(`<h3>Icon</h3><p class="mut">Pick an icon for the label.</p><div class="icbar"><button type="button" class="btn o" onclick="LD.iconImport()">Import icon</button></div><div class="iccats" id="iccats"></div><div class="icpick" id="icgrid"><div class="mut" style="grid-column:1/-1;padding:12px">Loading icons…</div></div>`);
  loadMXIcons().then(()=>{if(!$('#icgrid'))return;this.iconCat(this._icCat||'all')})},
 iconCat(cat){const m=window.MX_ICONS||{};this._icCat=cat||'all';const cats=[['all','All'],['food','Food'],['pack','Pack / Shipping'],['arrows','Arrows / Symbols'],['festival','Festival / Occasion'],['business','Business'],['jewellery','Jewellery'],['garment','Garment'],['care','Care'],['shop','Shop'],['contact','Contact'],['my','My icons']],chips=$('#iccats');if(chips)chips.innerHTML=cats.map(([a,b])=>`<button type="button" class="${this._icCat===a?'on':''}" data-v="${a}" onclick="LD.iconCat('${a}')">${b}</button>`).join('');
  const g=$('#icgrid');if(!g)return;let list;const mine=this.myIcons().map(o=>({id:o.id,name:o.name,my:1,b:o.b,w:o.w}));
  if(this._icCat==='my')list=mine;
  else list=(this._icCat==='all'?mine:[]).concat(Object.keys(m).filter(id=>this._icCat==='all'||m[id].cat===this._icCat).map(id=>({id,name:m[id].name})));
  g.innerHTML=list.length?list.map(o=>o.my?`<button type="button" class="ictile" data-my="${o.id}" title="${esc(o.name)}" onclick="LD.iconTake('${o.id}')" oncontextmenu="event.preventDefault();LD.iconMenu('${o.id}',this)">${this.iconSvg(o.id,o)}<span>${esc(o.name)}</span></button>`:`<button type="button" class="ictile" title="${esc(o.name)}" onclick="LD.iconTake('${o.id}')">${this.iconSvg(o.id)}<span>${esc(o.name)}</span></button>`).join(''):`<div class="mut" style="grid-column:1/-1;padding:12px">${this._icCat==='my'?'No icons yet. Tap Import icon.':'No icons.'}</div>`;
  if(this._icCat==='my')g.querySelectorAll('.ictile[data-my]').forEach(b=>{const id=b.getAttribute('data-my');let tm=null;b.addEventListener('touchstart',()=>{tm=setTimeout(()=>{tm=null;this.iconMenu(id,b)},550)},{passive:true});['touchend','touchmove','touchcancel'].forEach(ev=>b.addEventListener(ev,()=>{if(tm){clearTimeout(tm);tm=null}}));b.addEventListener('contextmenu',e=>{e.preventDefault();this.iconMenu(id,b)})})},
 iconTake(id){const my=this.myIcons().find(o=>o.id===id),data=my?{k:'img',b:my.b,w:my.w}:null;if(this._icRep){const d=this._icDraft||{};d.icon=id;d.iconData=data;this._icDraft=d;this._icRep=false;this.edit();return}closeAll();this.addEl({type:'icon',icon:id,iconData:data||undefined,w:8,h:8,color:'black',rot:0})},
 iconMenu(id,btn){if(typeof mxMenu!=='function')return;mxMenu(btn,[{value:'rename',label:'Rename'},{value:'delete',label:'Delete'}],'',v=>{if(v==='rename')this.iconRename(id);else if(v==='delete')this.iconDel(id)},'My icon')},
 iconRename(id){const list=this.myIcons(),o=list.find(x=>x.id===id);if(!o)return;const ask=typeof mxPrompt==='function'?mxPrompt('Icon name',o.name):Promise.resolve(null);Promise.resolve(ask).then(v=>{if(v===null||v===undefined)return;const n=this.myName(v);if(!n)return;o.name=n;this.saveMyIcons(list);if($('#icgrid'))this.iconCat('my')})},
 iconDel(id){const list=this.myIcons(),i=list.findIndex(x=>x.id===id);if(i<0)return;const ask=typeof mxConfirm==='function'?mxConfirm('Delete this icon? Labels that already use it keep their copy.',{okText:'Delete',danger:1}):Promise.resolve(true);Promise.resolve(ask).then(ok=>{if(!ok)return;const o=list[i];this.saveMyIcons(list.filter(x=>x.id!==id));if($('#icgrid'))this.iconCat('my');const undo=()=>{const l=this.myIcons();l.splice(i,0,o);this.saveMyIcons(l);if($('#icgrid'))this.iconCat('my')};if($('#ldundo'))this.undoBar('Icon deleted',undo);else toast('Icon deleted')})},
 iconImport(){if(this.myIcons().length>=60)return toast('My icons is full (60). Delete one first.');this._impCtx={rep:this._icRep,draft:this._icDraft};this._impSaved=0;const i=document.createElement('input');i.type='file';i.accept='.svg,image/svg+xml,image/png,image/jpeg';i.multiple=true;i.onchange=()=>{const fs=Array.from(i.files||[]);if(fs.length)this.iconImportFiles(fs)};i.click()},
 async iconImportFiles(fs){this._impQueue=fs;this._impSaved=0;if(!this._impCtx)this._impCtx={rep:this._icRep,draft:this._icDraft};await this.iconImportNext()},
 async iconImportNext(){const q=this._impQueue||[];while(q.length){const r=await this.iconImportFile(q.shift());if(r==='sheet')return}this._impQueue=null;this.iconImportDone()},
 async iconImportFile(f){if(!f)return 'done';if(f.size>204800){toast('File is larger than 200 KB');return 'done'}if(this.myIcons().length>=60){toast('My icons is full (60). Delete one first.');return 'done'}
  const isSvg=/svg/i.test(f.type||'')||/\.svg$/i.test(f.name||''),isImg=/^image\/(png|jpeg|jpg)$/i.test(f.type||'')||/\.(png|jpe?g)$/i.test(f.name||'');
  try{if(isSvg){const txt=await this.fileText(f),svg=this.svgClean(txt);if(!svg)return this.impBadSvg();const bits=await this.svgBits(svg);if(!bits||!bits.some(v=>v))return this.impBadSvg();this.saveMyIcon(f.name,bits);return 'done'}
   if(!isImg){toast('Use SVG, PNG or JPG');return 'done'}
   const url=await this.fileData(f),img=await this.loadImg(url),px=this.imgPixels(img);if(!px)return 'done';this._imp={name:f.name,px,thr:128,inv:0};this.iconImportSheet();return 'sheet'}catch(e){toast('This file is not supported');return 'done'}},
 impBadSvg(){toast('This SVG is not supported');return 'done'},
 fileText(f){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result||''));r.onerror=rej;r.readAsText(f)})},
 fileData(f){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(String(r.result||''));r.onerror=rej;r.readAsDataURL(f)})},
 loadImg(url){return new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=url})},
 svgBad(s){s=String(s||'');if(/<\s*(script|foreignObject|iframe|object|embed|image|use|style|animate|set)\b/i.test(s))return true;if(/\bon[a-z]+\s*=/i.test(s))return true;if(/(?:xlink:)?href\s*=\s*["']\s*(?!#)/i.test(s))return true;if(/url\s*\(/i.test(s))return true;return false},
 svgClean(txt){if(this.svgBad(txt))return null;let doc;try{doc=new DOMParser().parseFromString(String(txt||''),'image/svg+xml')}catch(e){return null}if(!doc||doc.querySelector('parsererror'))return null;const ok=new Set(['svg','g','path','rect','circle','ellipse','line','polyline','polygon']);doc.querySelectorAll('*').forEach(el=>{if(!ok.has((el.tagName||'').toLowerCase()))el.remove()});if(!doc.querySelector('path,rect,circle,ellipse,line,polyline,polygon'))return null;const root=doc.documentElement;if(!root)return null;root.setAttribute('xmlns','http://www.w3.org/2000/svg');return new XMLSerializer().serializeToString(root)},
 async svgBits(svg){const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg),img=await this.loadImg(url),px=this.imgPixels(img);if(!px)return null;const n=128,bits=new Uint8Array(n*n);for(let i=0;i<bits.length;i++){const a=px[i*4+3];if(a<25)continue;const l=.299*px[i*4]+.587*px[i*4+1]+.114*px[i*4+2];bits[i]=l<200?1:0}return bits},
 imgPixels(img){const n=128,iw=img.naturalWidth||img.width||0,ih=img.naturalHeight||img.height||0;if(!iw||!ih)return null;const cv=document.createElement('canvas');cv.width=cv.height=n;const x=cv.getContext('2d');x.clearRect(0,0,n,n);const k=Math.min(n/iw,n/ih),dw=Math.max(1,Math.round(iw*k)),dh=Math.max(1,Math.round(ih*k));x.drawImage(img,Math.round((n-dw)/2),Math.round((n-dh)/2),dw,dh);return x.getImageData(0,0,n,n).data},
 impBits(){const im=this._imp;if(!im)return null;const px=im.px,n=128,bits=new Uint8Array(n*n);for(let i=0;i<bits.length;i++){const a=px[i*4+3];if(a<25)continue;const l=.299*px[i*4]+.587*px[i*4+1]+.114*px[i*4+2];bits[i]=(im.inv?l>=im.thr:l<im.thr)?1:0}return bits},
 bitsPng(bits,color){const n=Math.round(Math.sqrt(bits.length)),cv=document.createElement('canvas');cv.width=cv.height=n;const x=cv.getContext('2d'),d=x.createImageData(n,n),v=color==='white'?255:0;for(let i=0;i<bits.length;i++){if(!bits[i])continue;d.data[i*4]=v;d.data[i*4+1]=v;d.data[i*4+2]=v;d.data[i*4+3]=255}x.putImageData(d,0,0);return cv.toDataURL('image/png')},
 saveMyIcon(name,bits){const list=this.myIcons(),id='my_'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),b=this.bitsPng(bits,'black'),w=this.bitsPng(bits,'white');list.unshift({id,name:this.myName(name),b,w,t:Date.now()});this.saveMyIcons(list);this._impSaved=(this._impSaved||0)+1;if($('#icgrid'))this.iconCat('my');toast('Icon saved to My icons')},
 iconImportSheet(){const im=this._imp;if(!im)return;openSheet(`<h3>Import icon</h3><p class="mut">${esc(this.myName(im.name))}</p><canvas id="icimpv" width="128" height="128" style="width:128px;height:128px;border:1.5px solid var(--ln);border-radius:10px;background:#fff;display:block;margin:0 0 10px"></canvas><label class="lb">Threshold</label><div class="ldstep" style="max-width:240px"><button type="button" aria-label="Lower threshold" onclick="LD.iconThr(-10)">−</button><b id="f_icthr_v">${im.thr}</b><button type="button" aria-label="Higher threshold" onclick="LD.iconThr(10)">+</button></div><label class="lb">Invert</label><div class="ldchips" id="chips_icinvt"><button type="button" class="${im.inv?'':'on'}" data-v="0" onclick="LD.iconInv('0')">Off</button><button type="button" class="${im.inv?'on':''}" data-v="1" onclick="LD.iconInv('1')">On</button></div><div class="acts"><button class="btn o" onclick="LD.iconImportCancel()">Cancel</button><button class="btn b" onclick="LD.iconImportSave()">Save icon</button></div>`);this.impPreview()},
 iconThr(d){if(!this._imp)return;this._imp.thr=Math.max(0,Math.min(255,(this._imp.thr|0)+d));const b=$('#f_icthr_v');if(b)b.textContent=this._imp.thr;this.impPreview()},
 iconInv(v){if(!this._imp)return;this._imp.inv=+v;const g=$('#chips_icinvt');if(g)[...g.children].forEach(b=>b.classList.toggle('on',b.dataset.v===String(v)));this.impPreview()},
 impPreview(){const im=this._imp,cv=$('#icimpv');if(!im||!cv)return;const x=cv.getContext('2d'),bits=this.impBits();x.fillStyle='#fff';x.fillRect(0,0,128,128);x.fillStyle='#000';for(let i=0;i<bits.length;i++)if(bits[i])x.fillRect(i%128,(i/128)|0,1,1)},
 iconImportSave(){const im=this._imp;if(!im)return;const bits=this.impBits();this._imp=null;this.saveMyIcon(im.name,bits);this.iconImportNext()},
 iconImportCancel(){this._imp=null;this.iconImportNext()},
 iconImportDone(){const ctx=this._impCtx||{};this._impCtx=null;this._icDraft=ctx.draft;this._icRep=!!ctx.rep;this._icCat='my';const n=this._impSaved||0;this._impSaved=0;if(n)toast(n+' icon'+(n>1?'s':'')+' added to My icons');this.iconPickPage()},
  /* ---------- picture tool ---------- */
  b64e(u8){let s='';for(let i=0;i<u8.length;i+=8192)s+=String.fromCharCode.apply(null,u8.subarray(i,i+8192));return btoa(s)},
  b64d(s){const t=atob(s||''),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u},
  bitsCanvas(w,h,d){const cv=document.createElement('canvas');cv.width=Math.max(1,w);cv.height=Math.max(1,h);const c=cv.getContext('2d'),im=c.createImageData(cv.width,cv.height),rb=Math.ceil(cv.width/8),u=this.b64d(d),p=im.data;
   for(let i=0;i<cv.width*cv.height;i++){const v=(u[(i/cv.width|0)*rb+((i%cv.width)>>3)]&(128>>(i%cv.width)))?0:255;p[i*4]=p[i*4+1]=p[i*4+2]=v;p[i*4+3]=255}
   c.putImageData(im,0,0);return cv},
  picCv(e){const s=e&&e.src;if(!s)return null;if(!this.PCW)this.PCW=new WeakMap();let cv=this.PCW.get(s);if(cv)return cv;if(s.k==='bits'){cv=this.bitsCanvas(s.w,s.h,s.d);this.PCW.set(s,cv)}return cv||null},
  picKey(e){return (this.T&&this.T.id||'')+':'+e.id},
  async picSource(e){if(!this._picSrc)this._picSrc=new Map();const key=this.picKey(e);let cv=this._picSrc.get(key);if(cv)return cv;
   if(e.cb){const im=await this.loadImg(e.cb).catch(()=>null);if(im){cv=document.createElement('canvas');cv.width=Math.max(1,im.naturalWidth||im.width);cv.height=Math.max(1,im.naturalHeight||im.height);const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);c.drawImage(im,0,0,cv.width,cv.height);this._picSrc.set(key,cv);return cv}}
   const s=e.src||{};
   if(s.k==='bits')cv=this.bitsCanvas(s.w,s.h,s.d);
   else if(s.k==='png'){const im=await this.loadImg(s.d).catch(()=>null);if(!im)return null;cv=document.createElement('canvas');cv.width=Math.max(1,s.w||im.naturalWidth);cv.height=Math.max(1,s.h||im.naturalHeight);const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);c.drawImage(im,0,0,cv.width,cv.height)}
   if(cv)this._picSrc.set(key,cv);return cv},
  async picFile(f){const url=await this.fileData(f),img=await this.loadImg(url),iw=img.naturalWidth||img.width,ih=img.naturalHeight||img.height;if(!iw||!ih)return null;const k=Math.min(1,800/Math.max(iw,ih)),w=Math.max(1,Math.round(iw*k)),h=Math.max(1,Math.round(ih*k)),cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,w,h);c.drawImage(img,0,0,w,h);return cv},
  picDots(e){const dm=203/25.4,pw=Math.max(1,Math.min(1200,Math.round((+e.w||1)*dm))),ph=Math.max(1,Math.min(1200,Math.round((+e.h||1)*dm)));return[pw,ph]},
  picAlgo(e){const a=e&&e.algo;return a==='atkinson'||a==='sierra'||a==='halftone'||a==='floyd'?a:'floyd'},
  htMat(){if(this._htM)return this._htM;const N=6,m=new Float32Array(N*N),c=(N-1)/2,arr=[];for(let y=0;y<N;y++)for(let x=0;x<N;x++)arr.push([x,y,Math.hypot(x-c,y-c)+((x+y)%2)*.001]);arr.sort((p,q)=>p[2]-q[2]);arr.forEach((p,i)=>{m[p[1]*N+p[0]]=(N*N-i-.5)/(N*N)*255});this._htM=m;return m},
  clahe(a,pw,ph,st,clip){const s=Math.max(0,Math.min(100,st))/100;if(s<=0)return;const TX=8,TY=8,tw=Math.max(1,Math.ceil(pw/TX)),th=Math.max(1,Math.ceil(ph/TY)),lut=[];
   for(let ty=0;ty<TY;ty++)for(let tx=0;tx<TX;tx++){const x0=tx*tw,x1=Math.min(pw,x0+tw),y0=ty*th,y1=Math.min(ph,y0+th),cnt=new Uint32Array(256),area=Math.max(1,(x1-x0)*(y1-y0));
    for(let y=y0;y<y1;y++){const row=y*pw;for(let x=x0;x<x1;x++){let v=a[row+x];v=v<0?0:v>255?255:v|0;cnt[v]++}}
    const lim=Math.max(1,Math.round(clip*area/256));let ex=0;for(let i=0;i<256;i++){if(cnt[i]>lim){ex+=cnt[i]-lim;cnt[i]=lim}}const add=ex/256,L=new Float32Array(256);let cum=0;
    for(let i=0;i<256;i++){cum+=cnt[i]+add;L[i]=cum*255/area}lut.push(L)}
   const s0=1-s;
   for(let y=0;y<ph;y++){const gy=Math.min(TY-1,Math.max(0,(y+.5)/th-.5)),ty0=Math.floor(gy),ty1=Math.min(TY-1,ty0+1),fy=gy-ty0;
    for(let x=0;x<pw;x++){const gx=Math.min(TX-1,Math.max(0,(x+.5)/tw-.5)),tx0=Math.floor(gx),tx1=Math.min(TX-1,tx0+1),fx=gx-tx0,i=y*pw+x;let v=a[i];v=v<0?0:v>255?255:v|0;
     const L00=lut[ty0*TX+tx0][v],L10=lut[ty0*TX+tx1][v],L01=lut[ty1*TX+tx0][v],L11=lut[ty1*TX+tx1][v],top=L00+(L10-L00)*fx,bot=L01+(L11-L01)*fx,eq=top+(bot-top)*fy;a[i]=v*s0+eq*s}}},
  picClean(bw,pw,ph){const s=bw.slice();
   for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){const i=y*pw+x;
    if(!s[i]){if(x>0&&y>0&&x<pw-1&&y<ph-1){let all=1;for(let dy=-1;dy<=1&&all;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;if(!s[i+dy*pw+dx]){all=0;break}}if(all)bw[i]=1}}
    else{let alone=1;for(let dy=-1;dy<=1&&alone;dy++){const yy=y+dy;if(yy<0||yy>=ph){alone=0;break}for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const xx=x+dx;if(xx<0||xx>=pw){alone=0;break}if(s[yy*pw+xx]){alone=0;break}}}if(alone)bw[i]=0}}},
  picDiff(a,pw,ph,algo,inv){const bw=new Uint8Array(pw*ph),invb=!!inv;
   if(algo==='halftone'){const M=this.htMat(),N=6,c=Math.SQRT1_2;
    for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){const u=(x*c+y*c)|0,v=(y*c-x*c)|0,ix=((u%N)+N)%N,iy=((v%N)+N)%N,i=y*pw+x,bl=a[i]<M[iy*N+ix];bw[i]=(bl!==invb)?1:0}
    return bw}
   const K=algo==='atkinson'?[[1,0,1/8],[2,0,1/8],[-1,1,1/8],[0,1,1/8],[1,1,1/8],[0,2,1/8]]:algo==='sierra'?[[1,0,2/4],[-1,1,1/4],[0,1,1/4]]:[[1,0,7/16],[-1,1,3/16],[0,1,5/16],[1,1,1/16]];
   for(let y=0;y<ph;y++){const R=y%2===0;for(let xi=0;xi<pw;xi++){const x=R?xi:pw-1-xi,i=y*pw+x,old=a[i],nv=old<128?0:255,er=old-nv;a[i]=nv;
    for(let k=0;k<K.length;k++){const xx=x+(R?K[k][0]:-K[k][0]),yy=y+K[k][1];if(xx>=0&&xx<pw&&yy<ph)a[yy*pw+xx]+=er*K[k][2]}bw[i]=((nv===0)!==invb)?1:0}}
   return bw},
  picMake(e,src){if(!src)return null;const mode=e.mode==='photo'?'photo':(e.mode==='dither'?'dither':'threshold'),[pw,ph]=this.picDots(e),cv=document.createElement('canvas');cv.width=pw;cv.height=ph;const c=cv.getContext('2d');if(mode==='photo'){c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high'}c.fillStyle='#fff';c.fillRect(0,0,pw,ph);const cr=e.crop&&+e.crop.w>0&&+e.crop.h>0?e.crop:null;
   if(cr){const sx=Math.max(0,Math.min(1,+cr.x||0))*src.width,sy=Math.max(0,Math.min(1,+cr.y||0))*src.height,sw=Math.min(src.width-sx,Math.max(1,(+cr.w||1)*src.width)),sh=Math.min(src.height-sy,Math.max(1,(+cr.h||1)*src.height));c.drawImage(src,sx,sy,sw,sh,0,0,pw,ph)}else c.drawImage(src,0,0,pw,ph);
   const px=c.getImageData(0,0,pw,ph).data,rb=Math.ceil(pw/8),bits=new Uint8Array(rb*ph),im=c.createImageData(pw,ph),o=im.data,bt=+e.bright||0,ct=+e.contrast||0,th=Math.max(0,Math.min(255,e.th===undefined?128:+e.th)),inv=!!e.invert,
    cf=(259*(ct*2.55+255))/(255*(259-ct*2.55)),adj=l=>{l=(l+bt*1.27-128)*cf+128;return l<0?0:l>255?255:l},put=(i,bl)=>{if(bl){bits[(i/pw|0)*rb+((i%pw)>>3)]|=128>>(i%pw);o[i*4]=o[i*4+1]=o[i*4+2]=0}else{o[i*4]=o[i*4+1]=o[i*4+2]=255}o[i*4+3]=255};
   if(mode==='dither'){const a=new Float32Array(pw*ph);for(let i=0;i<a.length;i++){const j=i*4,al=px[j+3]/255;a[i]=adj((px[j]*.299+px[j+1]*.587+px[j+2]*.114)*al+255*(1-al))}
    for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){const i=y*pw+x,old=a[i],nv=old<128?0:255,er=(old-nv)/8;a[i]=nv;if(x+1<pw)a[i+1]+=er;if(x+2<pw)a[i+2]+=er;if(y+1<ph){const q=i+pw;if(x>0)a[q-1]+=er;a[q]+=er;if(x+1<pw)a[q+1]+=er}if(y+2<ph)a[i+2*pw]+=er;const bl=nv===0?!inv:inv;if(bl){bits[y*rb+(x>>3)]|=128>>(x&7);o[i*4]=o[i*4+1]=o[i*4+2]=0}else{o[i*4]=o[i*4+1]=o[i*4+2]=255}o[i*4+3]=255}}
   else if(mode==='photo'){const n=pw*ph,au=e.auto===undefined?1:+e.auto,cl=Math.max(0,Math.min(100,e.clahe===undefined?0:+e.clahe)),dgc=Math.max(0,Math.min(100,e.dg===undefined?0:+e.dg)),gm=1+Math.max(0,Math.min(100,+e.gamma||0))*.004,alg=this.picAlgo(e),cln=(e.clean===undefined?0:+e.clean)?1:0;
    const ck=this.picKey(e)+'|'+pw+'x'+ph+'|'+cl+'|'+gm+'|'+au+'|'+bt+'|'+ct+'|'+(e.crop?(+e.crop.x+','+ +e.crop.y+','+ +e.crop.w+','+ +e.crop.h):'full');let a=null;
    if(cl>0&&this.PCC&&this.PCC.has(ck))a=this.PCC.get(ck).slice();
    if(!a){a=new Float32Array(n);
     for(let i=0;i<n;i++){const j=i*4,al=px[j+3]/255;a[i]=(px[j]*.299+px[j+1]*.587+px[j+2]*.114)*al+255*(1-al)}
     if(au){const cnt=new Uint32Array(256);for(let i=0;i<n;i++)cnt[Math.max(0,Math.min(255,Math.round(a[i])))]++;
      let lo=0,hi=255,acc=0;const lc=n*.01,hc=n*.99;
      for(let v=0;v<256;v++){acc+=cnt[v];if(acc>=lc){lo=v;break}}
      acc=0;for(let v=0;v<256;v++){acc+=cnt[v];if(acc>=hc){hi=v;break}}
      if(hi-lo>=8){const sc=255/(hi-lo);for(let i=0;i<n;i++)a[i]=(a[i]-lo)*sc}}
     if(bt||ct)for(let i=0;i<n;i++)a[i]=adj(a[i]);
     if(gm>1.001){const ig=1/gm;for(let i=0;i<n;i++){const v=a[i]<0?0:a[i]>255?255:a[i];a[i]=255*Math.pow(v/255,ig)}}
     if(cl>0){this.clahe(a,pw,ph,cl,2);if(!this.PCC)this.PCC=new Map();this.PCC.set(ck,Float32Array.from(a));while(this.PCC.size>8)this.PCC.delete(this.PCC.keys().next().value)}}
    if(dgc>0){const ex=1-dgc*.006;for(let i=0;i<n;i++){const v=a[i]<0?0:a[i]>255?255:a[i];a[i]=255*Math.pow(v/255,ex)}}
    const sh=Math.max(0,Math.min(100,e.sharp===undefined?50:+e.sharp));
    if(sh>0){const s0=a.slice(),amt=sh/100*1.2;
     for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){let sum=0;for(let dy=-1;dy<=1;dy++){const yy=y+dy<0?0:y+dy>=ph?ph-1:y+dy,k=(yy*pw+(x>0?x-1:0))*1;sum+=s0[k]*1;sum+=s0[yy*pw+x]*2;sum+=s0[yy*pw+(x+1<pw?x+1:x)]*1}
       const i=y*pw+x,blur=sum/16,v=s0[i]+amt*(s0[i]-blur);a[i]=v<0?0:v>255?255:v}}
    const bw=this.picDiff(a,pw,ph,alg,inv);
    if(cln)this.picClean(bw,pw,ph);
    for(let i=0;i<n;i++){if(bw[i]){bits[(i/pw|0)*rb+((i%pw)>>3)]|=128>>(i%pw);o[i*4]=o[i*4+1]=o[i*4+2]=0}else{o[i*4]=o[i*4+1]=o[i*4+2]=255}o[i*4+3]=255}}
   else{const adaptive=+e.adaptive||0;
    if(adaptive){const a=new Float32Array(pw*ph),n=pw*ph;for(let i=0;i<n;i++){const j=i*4,al=px[j+3]/255;a[i]=adj((px[j]*.299+px[j+1]*.587+px[j+2]*.114)*al+255*(1-al))}
     const I=new Float64Array((pw+1)*(ph+1)),W=pw+1;for(let y=0;y<ph;y++)for(let x=0;x<pw;x++)I[(y+1)*W+x+1]=a[y*pw+x]+I[y*W+x+1]+I[(y+1)*W+x]-I[y*W+x];
     for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){const x0=Math.max(0,x-7),x1=Math.min(pw-1,x+7),y0=Math.max(0,y-7),y1=Math.min(ph-1,y+7),sum=I[(y1+1)*W+x1+1]-I[y0*W+x1+1]-I[(y1+1)*W+x0]+I[y0*W+x0],mean=sum/((x1-x0+1)*(y1-y0+1)),l=a[y*pw+x],bias=(128-th)*.6;put(y*pw+x,inv?l>=mean+bias:l<mean+bias)}}
    else for(let y=0;y<ph;y++)for(let x=0;x<pw;x++){const i=y*pw+x,j=i*4,al=px[j+3]/255,l=adj((px[j]*.299+px[j+1]*.587+px[j+2]*.114)*al+255*(1-al));put(i,inv?l>=th:l<th)}}
   c.putImageData(im,0,0);
   const bp=this.b64e(bits),png=cv.toDataURL('image/png'),s=png.length<bp.length?{k:'png',w:pw,h:ph,d:png}:{k:'bits',w:pw,h:ph,d:bp};
   if(!this.PCW)this.PCW=new WeakMap();this.PCW.set(s,cv);return{src:s,cv}},
  picPreview(e){const cv=$('#picpv');if(!cv)return;const im=this.picCv(e)||(e.src&&e.src.k==='png'?this.IMG[e.src.d]:null);if(!im||im.complete===false)return;cv.width=im.width||im.naturalWidth;cv.height=im.height||im.naturalHeight;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);c.drawImage(im,0,0)},
  async picApply(e,src){if(!e||e.type!=='picture')return;const s=src||await this.picSource(e);if(!s)return;const r=this.picMake(e,s);if(!r)return;e.src=r.src;if(this.el(e.id)===e){this.draw();this.picPreview(e)}},
  picLater(e){clearTimeout(this._picT);this._picT=setTimeout(()=>{this.picApply(e)},200)},
  async picPick(cam,rep){const i=document.createElement('input');i.type='file';i.accept='image/*';if(cam)i.setAttribute('capture','environment');i.onchange=async()=>{const f=i.files&&i.files[0];if(!f)return;if(f.size>5242880){if(typeof mxAlert==='function')mxAlert('Image too large, max 5 MB');else toast('Image too large, max 5 MB');return}
    let src=null;try{src=await this.picFile(f)}catch(x){}
    if(!src){if(typeof mxAlert==='function')mxAlert('This image is not supported');else toast('This image is not supported');return}
    if(rep){const e=this.el(this.sel[0]);if(!e)return;delete e.crop;delete e.cb;if(!this._picSrc)this._picSrc=new Map();this._picSrc.set(this.picKey(e),src);await this.picApply(e,src);this.picSheet(e);return}
    const T=this.T,ar=src.height/src.width;let w=Math.min(T.w*.6,T.w-2),h=w*ar;if(h>T.h-2){h=Math.max(2,T.h-2);w=h/ar}const e={id:uid(),type:'picture',w:+w.toFixed(1),h:+h.toFixed(1),mode:'photo',th:128,invert:0,bright:0,contrast:0,sharp:40,gamma:0,auto:1,adaptive:0,clahe:60,dg:35,algo:'atkinson',clean:1,rot:0,src:null};
    if(!this._picSrc)this._picSrc=new Map();this._picSrc.set(this.picKey(e),src);await this.picApply(e,src);await this.addEl(e)};i.click()},
  picSourceSheet(rep){this._picRep=!!rep;openSheet(`<h3>${rep?'Replace picture':'Add picture'}</h3><p class="mut">Pick an image. It is resized to a phone-safe working size and converted to 1-bit for thermal print.</p><div class="ldmore"><button type="button" onclick="closeAll();LD.picPick(0,${rep?1:0})">${I('image',20)}<span>Gallery</span></button><button type="button" onclick="closeAll();LD.picPick(1,${rep?1:0})">${I('eye',20)}<span>Camera</span></button></div>`)},
 async bgPick(cam){const i=document.createElement('input');i.type='file';i.accept='image/*';if(cam)i.setAttribute('capture','environment');i.onchange=async()=>{const f=i.files&&i.files[0];if(!f)return;if(f.size>5242880){if(typeof mxAlert==='function')mxAlert('Image too large, max 5 MB');else toast('Image too large, max 5 MB');return}
    let src=null;try{src=await this.picFile(f)}catch(x){}
    if(!src){if(typeof mxAlert==='function')mxAlert('This image is not supported');else toast('This image is not supported');return}
    this.bgSet(src)};i.click()},
 bgSet(src){const T=this.T;if(!T)return;const old=T.bg&&typeof T.bg==='object'?T.bg:{};T.bg={mode:['photo','dither','threshold'].includes(old.mode)?old.mode:'photo',th:old.th===undefined?128:+old.th,bright:old.bright===undefined?20:+old.bright,contrast:0,sharp:old.sharp===undefined?40:+old.sharp,gamma:0,auto:1,adaptive:0,clahe:old.clahe===undefined?50:+old.clahe,dg:old.dg===undefined?30:+old.dg,algo:old.algo||'atkinson',clean:old.clean===undefined?0:+old.clean,invert:0,fit:['fill','fit','stretch'].includes(old.fit)?old.fit:'fill',fade:Math.max(0,Math.min(80,+(old.fade||0))),lock:old.lock===0?0:1,src:null};try{T.bg.cb=src.toDataURL('image/jpeg',.65)}catch(e){}this._bgSrc=src;this.bgApply(src,true)},
 async bgApply(src,sheet){const T=this.T,bg=T&&T.bg;if(!bg)return;src=src||this._bgSrc;if(!src&&bg.cb)src=await this.picSource({cb:bg.cb});if(!src)return;const A=this.getPrintArea(T),ratio=Math.max(.05,A.printW/Math.max(1,T.h)),base=this.bgFitSrc(src,ratio,bg.fit),tmp={id:'bg_'+(bg.fit||'fill')+'_'+(bg.mode||'photo'),...bg,type:'picture',w:Math.max(10,A.printW),h:Math.max(8,T.h),crop:null},r=this.picMake(tmp,base);if(!r)return;bg.src=r.src;if(this.T===T){this.push();this.draw();if(sheet)this.bgSheet();this.bgPreview()}},
 bgFitSrc(src,ratio,fit){const sw=src.width||1,sh=src.height||1;if(fit==='stretch')return src;const W=Math.max(1,Math.round(sw)),H=Math.max(1,Math.round(W/ratio)),cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,W,H);if(fit==='fit'){const k=Math.min(W/sw,H/sh),w=sw*k,h=sh*k;c.fillStyle='#fff';c.drawImage(src,(W-w)/2,(H-h)/2,w,h)}else{const k=Math.max(W/sw,H/sh),w=sw*k,h=sh*k;c.drawImage(src,(W-w)/2,(H-h)/2,w,h)}return cv},
 bgCv(T){const bg=T&&T.bg;if(!bg||!bg.src)return null;const base=this.picCv({src:bg.src});if(!base)return null;const fade=Math.max(0,Math.min(80,+bg.fade||0));if(!fade)return base;const key=(bg.src.d||'')+'|'+fade+'|'+(bg.src.w||0)+'x'+(bg.src.h||0);if(!this._bgF)this._bgF=new Map();if(this._bgF.has(key))return this._bgF.get(key);const cv=document.createElement('canvas');cv.width=base.width;cv.height=base.height;const c=cv.getContext('2d');c.drawImage(base,0,0);try{const im=c.getImageData(0,0,cv.width,cv.height),d=im.data,B=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5],f=fade/100*16;for(let y=0;y<cv.height;y++)for(let x=0;x<cv.width;x++){const i=(y*cv.width+x)*4;if(d[i]<128&&(B[(y&3)*4+(x&3)]+0.5)<f){d[i]=d[i+1]=d[i+2]=255}}c.putImageData(im,0,0)}catch(e){}this._bgF.set(key,cv);while(this._bgF.size>6)this._bgF.delete(this._bgF.keys().next().value);return cv},
 bgPaint(c,T,s,A){const cv=this.bgCv(T);if(!cv)return;const pw=Math.max(1,Math.min(+A.w||1,+A.printW||+A.w||1)),ph=Math.max(1,(+A.h||1)-(+A.y||0)-(+A.bottom||0));c.save();c.beginPath();c.rect((+A.x||0)*s,(+A.y||0)*s,pw*s,ph*s);c.clip();c.imageSmoothingEnabled=false;c.drawImage(cv,0,0,pw*s,ph*s);c.restore()},
 bgPreview(){const cv=$('#bgpv'),T=this.T;if(!cv||!T||!T.bg)return;const im=this.bgCv(T);if(!im)return;cv.width=im.width;cv.height=im.height;const c=cv.getContext('2d');c.imageSmoothingEnabled=false;c.drawImage(im,0,0)},
 bgSheet(){const T=this.T;if(!T)return;const bg=T.bg&&typeof T.bg==='object'?T.bg:null,mode=bg&&bg.mode==='threshold'?'threshold':(bg&&bg.mode==='dither'?'dither':'photo'),fit=bg&&['fill','fit','stretch'].includes(bg.fit)?bg.fit:'fill',fade=Math.max(0,Math.min(80,+(bg&&bg.fade)||0)),br=Math.max(-100,Math.min(100,bg&&bg.bright!==undefined?+bg.bright:20));
  openSheet(`${bg&&bg.src?this.sheetDone('closeAll()'):''}<h3>Background</h3><p class="mut">A locked picture behind the label. It prints only inside the print area and never in the tail.</p>${bg&&bg.src?`<canvas id="bgpv" style="display:block;width:100%;max-width:220px;max-height:160px;margin:0 auto 12px;background:#fff;border:1.5px solid var(--ln);border-radius:10px;image-rendering:pixelated"></canvas>`:`<p class="mut">No background yet. Choose an image to start.</p>`}<div class="ldmore" style="grid-template-columns:1fr 1fr"><button type="button" onclick="closeAll();LD.bgPick(0)">${I('image',20)}<span>Gallery</span></button><button type="button" onclick="closeAll();LD.bgPick(1)">${I('eye',20)}<span>Camera</span></button></div>
  ${bg&&bg.src?`<label class="lb">Mode</label><div class="ldchips" id="bg_mode"><button type="button" class="${mode==='threshold'?'on':''}" onclick="LD.bgMode('threshold')">Threshold</button><button type="button" class="${mode==='photo'?'on':''}" onclick="LD.bgMode('photo')">Photo</button><button type="button" class="${mode==='dither'?'on':''}" onclick="LD.bgMode('dither')">Dither</button></div>
  <label class="lb">Fit</label><div class="ldchips" id="bg_fit"><button type="button" class="${fit==='fill'?'on':''}" onclick="LD.bgFit('fill')">Fill</button><button type="button" class="${fit==='fit'?'on':''}" onclick="LD.bgFit('fit')">Fit</button><button type="button" class="${fit==='stretch'?'on':''}" onclick="LD.bgFit('stretch')">Stretch</button></div>
  <div class="fg"><div><label class="lb">Fade</label><div class="ldstep"><button type="button" aria-label="Less fade" onclick="LD.bgStep('fade',-10)">−</button><b id="bg_fade_v">${fade}%</b><button type="button" aria-label="More fade" onclick="LD.bgStep('fade',10)">+</button></div></div><div><label class="lb">Brightness</label><div class="ldstep"><button type="button" aria-label="Darker" onclick="LD.bgStep('bright',-10)">−</button><b id="bg_br_v">${br}</b><button type="button" aria-label="Brighter" onclick="LD.bgStep('bright',10)">+</button></div></div></div>
  <label class="lb">Lock</label><div class="ldchips" id="bg_lock"><button type="button" class="${bg.lock===0?'on':''}" onclick="LD.bgLock(0)">Off</button><button type="button" class="${bg.lock!==0?'on':''}" onclick="LD.bgLock(1)">On</button></div>
  <div style="display:flex;gap:8px;margin:12px 0 4px"><button type="button" class="btn o" style="flex:1;min-height:44px" onclick="LD.bgRemove()">Remove</button></div>`:''}`);this.bgPreview()},
 bgMode(m){const bg=this.T&&this.T.bg;if(!bg)return;bg.mode=m==='threshold'?'threshold':(m==='dither'?'dither':'photo');this.bgApply(null,true)},
 bgFit(f){const bg=this.T&&this.T.bg;if(!bg)return;bg.fit=['fill','fit','stretch'].includes(f)?f:'fill';this.bgApply(null,true)},
 bgStep(k,d){const bg=this.T&&this.T.bg;if(!bg)return;if(k==='fade'){bg.fade=Math.max(0,Math.min(80,(+bg.fade||0)+d));this.push();this.draw();this.bgPreview();const b=$('#bg_fade_v');if(b)b.textContent=bg.fade+'%';return}bg.bright=Math.max(-100,Math.min(100,(+bg.bright||0)+d));this.bgApply(null,true)},
 bgLock(v){const bg=this.T&&this.T.bg;if(!bg)return;bg.lock=+v?1:0;this.push();this.draw();this.bgSheet()},
 bgRemove(){const T=this.T;if(!T||!T.bg)return;T.bg=null;this._bgF=new Map();this.push();this.draw();toast('Background removed');this.bgSheet()},
 profileList(){const o=this.getStore();return Array.isArray(o.printProfiles)?o.printProfiles:[]},
 profileSaveStore(a,id){const o=this.getStore();o.printProfiles=(a||[]).slice(0,5);if(id)o.printProfileId=id;this.saveStore(o)},
 profileChipHtml(){const T=this.T||{},a=this.profileList(),p=T.profileId?a.find(x=>x.id===T.profileId):null;return `<div class="lpstrip"><div><small>Profile</small><b>${p?esc(p.name):'Current settings'}</b><span class="lpcal2">${p?esc((p.lpDpi||203)+' dpi • '+p.lpDensity+' density • X '+p.lpX+' / Y '+p.lpY):'Not saved to a profile'}</span></div><button class="btn o sm" onclick="LD.profileSheet()">${I('tag',15)} Profile</button></div>`},
 profileSheet(){const T=this.T||{},a=this.profileList(),cur=T.profileId;openSheet(`<h3>Printer profile</h3><p class="mut">Saved print settings. A profile changes printer setup only, never the label design.</p>${a.length?a.map(p=>`<div class="lyr"><div class="lyt" onclick="LD.profileApply('${p.id}')"><b>${esc(p.name)}</b><small>${esc((p.lpDpi||203)+' dpi • '+p.lpSpeed+' speed • '+p.lpDensity+' density • X '+p.lpX+' / Y '+p.lpY)}</small></div><button class="${p.id===cur?'on':''}" onclick="LD.profileApply('${p.id}')" title="Apply">${I('check',16)}</button><button onclick="LD.profileRename('${p.id}')" title="Rename">${I('tag',16)}</button><button onclick="LD.profileDelete('${p.id}')" title="Delete">${I('trash',16)}</button></div>`).join(''):'<p class="mut">No profiles yet.</p>'}<div class="acts" style="margin-top:12px"><button class="btn b" onclick="LD.profileSave()" ${a.length>=5?'disabled':''}>Save as profile</button></div><p class="muted" style="font-size:12px">${a.length}/5 profiles. Current: ${esc(this.profileCurrentName())}</p>`)},
 profileCurrentName(){const s=DB.d.set||{};return `${(s.lpDpi||203)} dpi • ${(s.lpDensity===undefined?8:s.lpDensity)} density • X ${s.lpX||0} / Y ${s.lpY||0}`},
 async profileSave(){const a=this.profileList();if(a.length>=5)return toast('Max 5 profiles');const name=await mxPrompt('Profile name (for example Shop TSC)','Printer '+(a.length+1));if(name===null||name===undefined)return;const nm=String(name).trim().slice(0,32);if(!nm)return toast('Enter a name');const s=DB.d.set||{},p={id:'pp'+Date.now().toString(36)+Math.random().toString(36).slice(2,4),name:nm,lpLang:s.lpLang||'auto',lpDpi:+s.lpDpi===300?300:203,lpSpeed:Math.max(1,Math.min(12,+s.lpSpeed||2)),lpDensity:Math.max(0,Math.min(30,+s.lpDensity||8)),lpPrintMode:s.lpPrintMode==='tt'?'tt':'dt',lpSensor:s.lpSensor||'auto',lpPrintDir:+s.lpPrintDir===180?180:0,lpX:+s.lpX||0,lpY:+s.lpY||0,lpGap:Number.isFinite(+s.lpGap)?+s.lpGap:3,lpDelay:Math.max(0,Math.min(10000,+s.lpDelay||250)),lpCalW:Math.max(10,Number.isFinite(+s.lpCalW)?+s.lpCalW:50),lpCalH:Math.max(5,Number.isFinite(+s.lpCalH)?+s.lpCalH:25),at:Date.now()};a.unshift(p);if(this.T)this.T.profileId=p.id;this.profileSaveStore(a,p.id);this.push();this.profileSheet();toast('Profile saved')},
 profileApply(id){const p=this.profileList().find(x=>x.id===id);if(!p)return;const s=DB.d.set;['lpLang','lpDpi','lpSpeed','lpDensity','lpPrintMode','lpSensor','lpPrintDir','lpX','lpY','lpGap','lpDelay','lpCalW','lpCalH'].forEach(k=>{if(p[k]!==undefined)s[k]=p[k]});DB.save();if(this.T){this.T.profileId=p.id;this.push()}this.profileSaveStore(this.profileList(),p.id);this.profileSheet();try{this.prev()}catch(e){}toast('Profile applied: '+p.name)},
 async profileRename(id){const a=this.profileList(),p=a.find(x=>x.id===id);if(!p)return;const name=await mxPrompt('Profile name',p.name);if(name===null||name===undefined)return;const nm=String(name).trim().slice(0,32);if(!nm)return toast('Enter a name');p.name=nm;this.profileSaveStore(a);this.profileSheet()},
 async profileDelete(id){const a=this.profileList(),p=a.find(x=>x.id===id);if(!p)return;if(!await mxConfirm('Delete profile “'+p.name+'”?',{okText:'Delete',danger:true}))return;const o=this.getStore();o.printProfiles=a.filter(x=>x.id!==id);if(o.printProfileId===id)delete o.printProfileId;this.saveStore(o);if(this.T&&this.T.profileId===id){delete this.T.profileId;this.push()}this.profileSheet()},
 profileOnOpen(id){const a=this.profileList();if(!a.length)return;const o=this.getStore(),pid=id?(this.T&&this.T.profileId):(this.T&&this.T.profileId)||o.printProfileId;if(!pid)return;const p=a.find(x=>x.id===pid);if(!p)return;if(!id&&this.T&&!this.T.profileId)this.T.profileId=p.id;const s=DB.d.set;['lpLang','lpDpi','lpSpeed','lpDensity','lpPrintMode','lpSensor','lpPrintDir','lpX','lpY','lpGap','lpDelay','lpCalW','lpCalH'].forEach(k=>{if(p[k]!==undefined)s[k]=p[k]});try{DB.save()}catch(e){}},
  picSheet(e){e=e||this.el(this.sel[0]);if(!e||e.type!=='picture')return;const mode=e.mode==='photo'?'photo':(e.mode==='dither'?'dither':'threshold'),th=e.th===undefined?128:+e.th,br=+e.bright||0,ct=+e.contrast||0,inv=!!e.invert,sh=e.sharp===undefined?50:+e.sharp,gm=+e.gamma||0,au=e.auto===undefined?1:+e.auto,ad=+e.adaptive||0,clahe=e.clahe===undefined?50:+e.clahe,dg=e.dg===undefined?30:+e.dg,alg=this.picAlgo(e),cle=e.clean===undefined?0:+e.clean,hasCrop=!!(e.crop&&+e.crop.w>0);
   const PR={Portrait:[60,35,40,'atkinson',1],Detail:[40,25,70,'floyd',0],Clean:[50,40,30,'sierra',1],Halftone:[50,20,30,'halftone',0]},cur=Object.keys(PR).find(k=>{const p=PR[k];return mode==='photo'&&clahe===p[0]&&dg===p[1]&&sh===p[2]&&alg===p[3]&&cle===p[4]})||'';
   openSheet(`${this.sheetDone('LD.picDone()')}<h3>Picture</h3>
   <label class="lb">Presets</label><div class="ldchips" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${Object.keys(PR).map(k=>`<button type="button" class="${cur===k?'on':''}" onclick="LD.picPreset('${k.toLowerCase()}')">${k}</button>`).join('')}</div>
   <canvas id="picpv" style="display:block;width:100%;max-width:220px;max-height:180px;margin:0 auto 12px;background:#fff;border:1.5px solid var(--ln);border-radius:10px;image-rendering:pixelated"></canvas>
   <details class="ldadv"><summary>Advanced</summary>
   <label class="lb">Mode</label><div class="ldchips" id="pic_mode"><button type="button" class="${mode==='photo'?'on':''}" data-v="photo" onclick="LD.picMode('photo')">Photo</button><button type="button" class="${mode==='dither'?'on':''}" data-v="dither" onclick="LD.picMode('dither')">Dither</button><button type="button" class="${mode==='threshold'?'on':''}" data-v="threshold" onclick="LD.picMode('threshold')">Threshold</button></div>
   <div id="pic_thr"><label class="lb">Threshold</label><div class="ldstep" style="max-width:240px"><button type="button" aria-label="Lower threshold" onclick="LD.picStep('th',-10,0,255)">−</button><b id="pic_thr_v">${th}</b><button type="button" aria-label="Higher threshold" onclick="LD.picStep('th',10,0,255)">+</button></div><label class="lb">Adaptive</label><div class="ldchips" id="pic_adapt"><button type="button" class="${!ad?'on':''}" data-v="0" onclick="LD.picAdapt(0)">Off</button><button type="button" class="${ad?'on':''}" data-v="1" onclick="LD.picAdapt(1)">On</button></div></div>
   <div id="pic_photo"><label class="lb">Algorithm</label><div class="ldchips" id="pic_algo">${[['atkinson','Atkinson'],['floyd','Floyd'],['sierra','Sierra'],['halftone','Halftone']].map(([v,l])=>`<button type="button" class="${alg===v?'on':''}" data-v="${v}" onclick="LD.picAlgo('${v}')">${l}</button>`).join('')}</div>
    <div class="fg"><div><label class="lb">Local contrast</label><div class="ldstep"><button type="button" onclick="LD.picStep('clahe',-10,0,100)">−</button><b id="pic_cl_v">${clahe}</b><button type="button" onclick="LD.picStep('clahe',10,0,100)">+</button></div></div><div><label class="lb">Dot gain</label><div class="ldstep"><button type="button" onclick="LD.picStep('dg',-10,0,100)">−</button><b id="pic_dg_v">${dg}</b><button type="button" onclick="LD.picStep('dg',10,0,100)">+</button></div></div>
     <div><label class="lb">Sharpen</label><div class="ldstep"><button type="button" onclick="LD.picStep('sharp',-10,0,100)">−</button><b id="pic_sh_v">${sh}</b><button type="button" onclick="LD.picStep('sharp',10,0,100)">+</button></div></div><div><label class="lb">Brightness</label><div class="ldstep"><button type="button" onclick="LD.picStep('bright',-10,-100,100)">−</button><b id="pic_br_v">${br}</b><button type="button" onclick="LD.picStep('bright',10,-100,100)">+</button></div></div>
     <div class="full"><label class="lb">Contrast</label><div class="ldstep"><button type="button" onclick="LD.picStep('contrast',-10,-100,100)">−</button><b id="pic_ct_v">${ct}</b><button type="button" onclick="LD.picStep('contrast',10,-100,100)">+</button></div></div></div>
    <label class="lb">Clean dots</label><div class="ldchips" id="pic_clean"><button type="button" class="${!cle?'on':''}" data-v="0" onclick="LD.picClean(0)">Off</button><button type="button" class="${cle?'on':''}" data-v="1" onclick="LD.picClean(1)">On</button></div>
    <label class="lb">Auto levels</label><div class="ldchips" id="pic_auto"><button type="button" class="${!au?'on':''}" data-v="0" onclick="LD.picAuto(0)">Off</button><button type="button" class="${au?'on':''}" data-v="1" onclick="LD.picAuto(1)">On</button></div><div class="ldchips"><button type="button" onclick="LD.picReset()">Reset</button></div></div>
   <label class="lb">Invert</label><div class="ldchips" id="pic_inv"><button type="button" class="${!inv?'on':''}" data-v="0" onclick="LD.picInv(0)">Off</button><button type="button" class="${inv?'on':''}" data-v="1" onclick="LD.picInv(1)">On</button></div>
   <label class="lb">Rotate</label><div style="display:flex;gap:8px;align-items:center;margin:0 0 12px"><button type="button" class="btn o" style="min-height:44px;min-width:80px" onclick="LD.picRot()">90°</button></div>
   <div style="display:flex;gap:8px;margin:0 0 10px"><button type="button" class="btn o" style="min-height:44px;flex:1" onclick="LD.picCropOpen()">Crop</button><button type="button" class="btn o" style="min-height:44px;flex:1" onclick="closeAll();LD.picSourceSheet(1)">Replace</button><button type="button" class="btn o" style="min-height:44px;flex:1" onclick="closeAll();LD.del()">Delete</button></div>
   ${hasCrop?'<div class="ldchips"><button type="button" onclick="LD.picCropReset()">Reset crop</button></div>':''}
   </details>
   ${this.rulesBlock(e)}`);
   this.picSyncMode();this.picPreview(e)},
  picPreset(k){const e=this.el(this.sel[0]);if(!e||e.type!=='picture')return;const P={portrait:{clahe:60,dg:35,sharp:40,algo:'atkinson',clean:1},detail:{clahe:40,dg:25,sharp:70,algo:'floyd',clean:0},clean:{clahe:50,dg:40,sharp:30,algo:'sierra',clean:1},halftone:{clahe:50,dg:20,sharp:30,algo:'halftone',clean:0}}[k];if(!P)return;e.mode='photo';e.bright=0;e.contrast=0;e.gamma=0;e.auto=1;e.invert=0;Object.assign(e,P);this.picSheet(e);this.picLater(e)},
  picDone(){const e=this.el(this.sel[0]);if(e)this.push();closeAll();this.tools();this.draw()},
  picSyncMode(){const e=this.el(this.sel[0]);if(!e)return;const m=e.mode==='photo'?'photo':(e.mode==='dither'?'dither':'threshold'),set=(id,on)=>{const r=$(id);if(r)r.style.display=on?'':'none'};set('#pic_thr',m==='threshold');set('#pic_photo',m==='photo');set('#pic_adapt',m==='threshold')},
  picMode(v){const e=this.el(this.sel[0]);if(!e)return;e.mode=v==='photo'?'photo':(v==='dither'?'dither':'threshold');const g=$('#pic_mode');if(g)[...g.children].forEach(b=>b.classList.toggle('on',b.dataset.v===e.mode));this.picSyncMode();this.picLater(e)},
  picAlgo(v){const e=this.el(this.sel[0]);if(!e)return;e.algo=['atkinson','floyd','sierra','halftone'].includes(v)?v:'atkinson';if(e.clean===undefined)e.clean=e.algo==='halftone'?0:1;const g=$('#pic_algo');if(g)[...g.children].forEach(b=>b.classList.toggle('on',b.dataset.v===e.algo));const c=$('#pic_clean');if(c)[...c.children].forEach(b=>b.classList.toggle('on',b.dataset.v===String(e.clean)));this.picLater(e)},
  picClean(v){const e=this.el(this.sel[0]);if(!e)return;e.clean=+v?1:0;const g=$('#pic_clean');if(g)[...g.children].forEach(b=>b.classList.toggle('on',b.dataset.v===String(e.clean)));this.picLater(e)},
  picStep(k,d,min,max){const e=this.el(this.sel[0]);if(!e)return;const dv={th:128,clahe:50,dg:30,sharp:50}[k]||0;let v=(e[k]===undefined?dv:+e[k]||0)+d;v=Math.max(min,Math.min(max,v));e[k]=v;const id={th:'#pic_thr_v',bright:'#pic_br_v',contrast:'#pic_ct_v',sharp:'#pic_sh_v',gamma:'#pic_gm_v',clahe:'#pic_cl_v',dg:'#pic_dg_v'}[k],b=id?$(id):null;if(b)b.textContent=String(v);this.picLater(e)},
  picAuto(v){const e=this.el(this.sel[0]);if(!e)return;e.auto=+v?1:0;const g=$('#pic_auto');if(g)[...g.children].forEach(b=>b.classList.toggle('on',b.dataset.v===String(e.auto)));this.picLater(e)},
  picAdapt(v){const e=this.el(this.sel[0]);if(!e)return;e.adaptive=+v?1:0;const g=$('#pic_adapt');if(g)[...g.children].forEach(b=>b.classList.toggle('on',b.dataset.v===String(e.adaptive)));this.picLater(e)},
  picReset(){const e=this.el(this.sel[0]);if(!e)return;e.bright=0;e.contrast=0;e.sharp=50;e.gamma=0;e.auto=1;e.clahe=50;e.dg=30;e.algo='atkinson';e.clean=1;const set=(id,v)=>{const b=$(id);if(b)b.textContent=String(v)};set('#pic_br_v',0);set('#pic_ct_v',0);set('#pic_sh_v',50);set('#pic_gm_v',0);set('#pic_cl_v',50);set('#pic_dg_v',30);const a=$('#pic_auto');if(a)[...a.children].forEach(b=>b.classList.toggle('on',b.dataset.v==='1'));const g=$('#pic_algo');if(g)[...g.children].forEach(b=>b.classList.toggle('on',b.dataset.v==='atkinson'));const c=$('#pic_clean');if(c)[...c.children].forEach(b=>b.classList.toggle('on',b.dataset.v==='1'));this.picLater(e)},
  picRefreshSel(){this.sel.forEach(id=>{const e=this.el(id);if(e&&e.type==='picture'&&e.src)this.picLater(e)})},
  picInv(v){const e=this.el(this.sel[0]);if(!e)return;e.invert=+v?1:0;const g=$('#pic_inv');if(g)[...g.children].forEach(b=>b.classList.toggle('on',b.dataset.v===String(e.invert)));this.picLater(e)},
  picCropRatio(e,a,src){if(a==='free'||!a)return 0;if(a==='label')return Math.max(.05,(+e.w||1)/(+e.h||1));const p=String(a).split(':');return p.length===2?Math.max(.05,(+p[0]||1)/(+p[1]||1)):0},
  picCropClamp(c){c.w=Math.max(.1,Math.min(1,+c.w||.1));c.h=Math.max(.1,Math.min(1,+c.h||.1));c.x=Math.max(0,Math.min(1-c.w,+c.x||0));c.y=Math.max(0,Math.min(1-c.h,+c.y||0));return c},
  picCropFit(r,src){const k=r?r*src.height/src.width:src.height/src.width;let w=1,h=1/k;if(h>1){h=1;w=k}if(w>1){w=1;h=1/k}return this.picCropClamp({x:(1-w)/2,y:(1-h)/2,w,h})},
  picCropChipFor(e,c,src){const rr=(c.w*src.width)/(c.h*src.height),list=[['label',(+e.w||1)/(+e.h||1)],['1:1',1],['3:4',3/4],['4:3',4/3]];for(const k of list)if(Math.abs(rr-k[1])<.025)return k[0];return 'free'},
  async picCropOpen(){const e=this.el(this.sel[0]);if(!e||e.type!=='picture')return;const src=await this.picSource(e);if(!src)return toast('Picture is not ready');closeAll();
   const ov=document.createElement('div');ov.id='piccrop-ov';ov.className='piccrop-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Crop picture');
   ov.innerHTML=`<div class="piccrop-head"><button type="button" class="piccrop-back" onclick="LD.picCropCancel()" aria-label="Cancel">${I('back',20)}</button><b class="piccrop-title">Crop picture</b></div><div class="piccrop-stage" id="piccrop-stage"><canvas id="piccrop-cv"></canvas></div><label class="lb">Aspect</label><div class="piccrop-chips" id="piccrop-chips"></div><div class="piccrop-acts"><button type="button" class="btn o" onclick="LD.picCropFull()">Reset</button><button type="button" class="btn o" onclick="LD.picCropCancel()">Cancel</button><button type="button" class="btn b" onclick="LD.picCropApply()">Apply</button></div>`;
   document.body.appendChild(ov);document.body.classList.add('piccrop-open');
   const box=e.crop&&+e.crop.w>0?{x:+e.crop.x,y:+e.crop.y,w:+e.crop.w,h:+e.crop.h}:this.picCropFit(this.picCropRatio(e,'label',src),src);
   this._crop={e,src,crop:this.picCropClamp(box),aspect:this.picCropChipFor(e,this.picCropClamp({...box}),src),drag:null,ptrs:{},pinch:null};
   let cropEntry=null;
   cropEntry=mxOvPush('piccrop',reason=>{
    const o=$('#piccrop-ov');if(o)o.remove();
    document.body.classList.remove('piccrop-open');
    this._crop=null;
    if(reason!=='all'&&reason!=='nav'&&reason!=='apply'){const cur=this.el(this.sel[0]);if(cur&&cur.type==='picture')this.picSheet(cur)}
   });
   this._crop.entry=cropEntry;
   this.picCropDraw();this.picCropChips();
   const cv=$('#piccrop-cv');if(cv){cv.addEventListener('pointerdown',ev=>this.picCropDown(ev));cv.addEventListener('pointermove',ev=>this.picCropMove(ev));cv.addEventListener('pointerup',ev=>this.picCropUp(ev));cv.addEventListener('pointercancel',ev=>this.picCropUp(ev))}
   requestAnimationFrame(()=>this.picCropDraw())},
  picCropDraw(){const st=this._crop;if(!st)return;const cv=$('#piccrop-cv'),stage=$('#piccrop-stage');if(!cv||!stage)return;const W=Math.max(1,Math.floor(stage.clientWidth)),H=Math.max(1,Math.floor(stage.clientHeight));if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}const ctx=cv.getContext('2d');if(!ctx)return;
   const sc=Math.min(W/st.src.width,H/st.src.height),iw=st.src.width*sc,ih=st.src.height*sc,ix=(W-iw)/2,iy=(H-ih)/2;st.rect={x:ix,y:iy,w:iw,h:ih};ctx.fillStyle='#111';ctx.fillRect(0,0,W,H);
   try{ctx.filter='grayscale(1)'}catch(e){}ctx.drawImage(st.src,ix,iy,iw,ih);try{ctx.filter='none'}catch(e){}
   const c=st.crop,cx=ix+c.x*iw,cy=iy+c.y*ih,cw=c.w*iw,ch=c.h*ih;
   ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(ix,iy,iw,Math.max(0,cy-iy));ctx.fillRect(ix,cy+ch,iw,Math.max(0,iy+ih-(cy+ch)));ctx.fillRect(ix,cy,Math.max(0,cx-ix),ch);ctx.fillRect(cx+cw,cy,Math.max(0,ix+iw-(cx+cw)),ch);
   ctx.save();ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.setLineDash([7,5]);ctx.strokeRect(cx,cy,cw,ch);ctx.restore();
   const hs=18;ctx.fillStyle='#fff';ctx.strokeStyle='#000';ctx.lineWidth=2;[[cx,cy],[cx+cw,cy],[cx,cy+ch],[cx+cw,cy+ch]].forEach(([x,y])=>{ctx.beginPath();ctx.rect(x-hs/2,y-hs/2,hs,hs);ctx.fill();ctx.stroke()})},
  picCropChips(){const st=this._crop,b=$('#piccrop-chips');if(!st||!b)return;const A=[['free','Free'],['label','Label'],['1:1','1:1'],['3:4','3:4'],['4:3','4:3']];b.innerHTML=A.map(([v,l])=>`<button type="button" class="${st.aspect===v?'on':''}" onclick="LD.picCropAspect('${v}')">${l}</button>`).join('')},
  picCropAspect(a){const st=this._crop;if(!st)return;st.aspect=a;const r=this.picCropRatio(st.e,a,st.src);if(!r){this.picCropChips();this.picCropDraw();return}const k=r*st.src.height/st.src.width,c=st.crop,cx=c.x+c.w/2,cy=c.y+c.h/2,area=Math.max(.01,c.w*c.h);let w=Math.sqrt(area*k),h=w/k;
   if(h<.1){h=.1;w=h*k}else if(w<.1){w=.1;h=w/k}if(w>1){w=1;h=w/k}if(h>1){h=1;w=h*k}const z=Math.min(1,1/w,1/h);w*=z;h*=z;
   st.crop=this.picCropClamp({x:cx-w/2,y:cy-h/2,w,h});this.picCropChips();this.picCropDraw()},
  picCropFull(){const st=this._crop;if(!st)return;st.crop={x:0,y:0,w:1,h:1};st.aspect='free';this.picCropChips();this.picCropDraw()},
  picCropPt(ev){const cv=$('#piccrop-cv'),r=cv.getBoundingClientRect();return{x:(ev.clientX-r.left)*cv.width/Math.max(1,r.width),y:(ev.clientY-r.top)*cv.height/Math.max(1,r.height)}},
  picCropFrac(p){const st=this._crop,R=st&&st.rect;return R?{x:Math.max(0,Math.min(1,(p.x-R.x)/R.w)),y:Math.max(0,Math.min(1,(p.y-R.y)/R.h))}:{x:0,y:0}},
  picCropCorner(p){const st=this._crop;if(!st||!st.rect)return null;const c=st.crop,R=st.rect,cx=R.x+c.x*R.w,cy=R.y+c.y*R.h,cw=c.w*R.w,ch=c.h*R.h,pts={nw:[cx,cy],ne:[cx+cw,cy],sw:[cx,cy+ch],se:[cx+cw,cy+ch]};let best=null,bd=26;for(const k in pts){const d=Math.hypot(p.x-pts[k][0],p.y-pts[k][1]);if(d<bd){bd=d;best=k}}return best},
  picCropDown(ev){const st=this._crop;if(!st)return;ev.preventDefault();const p=this.picCropPt(ev);ev.target.setPointerCapture&&ev.target.setPointerCapture(ev.pointerId);st.ptrs[ev.pointerId]=p;const ids=Object.keys(st.ptrs);
   if(ids.length===2){const q=ids.map(i=>st.ptrs[i]),mid={x:(q[0].x+q[1].x)/2,y:(q[0].y+q[1].y)/2};st.pinch={d:Math.hypot(q[0].x-q[1].x,q[0].y-q[1].y)||1,c:{...st.crop},f:this.picCropFrac(mid)};st.drag=null;return}
   const corner=this.picCropCorner(p),c=st.crop,R=st.rect,inside=p.x>=R.x+c.x*R.w&&p.x<=R.x+(c.x+c.w)*R.w&&p.y>=R.y+c.y*R.h&&p.y<=R.y+(c.y+c.h)*R.h;
   st.drag={m:corner?'rs':(inside?'mv':null),k:corner,sx:p.x,sy:p.y,c:{...c}}},
  picCropMove(ev){const st=this._crop;if(!st||!st.ptrs[ev.pointerId])return;const p=this.picCropPt(ev);st.ptrs[ev.pointerId]=p;const ids=Object.keys(st.ptrs);
   if(st.pinch&&ids.length>=2){const q=ids.map(i=>st.ptrs[i]),d=Math.hypot(q[0].x-q[1].x,q[0].y-q[1].y)||1,S=st.pinch.c,f=st.pinch.f;
    const lo=Math.max(.1/S.w,.1/S.h),hi=Math.min(1/S.w,1/S.h),s=Math.max(lo,Math.min(hi,d/st.pinch.d)),w=S.w*s,h=S.h*s;
    st.crop=this.picCropClamp({x:S.x+(S.w-w)*f.x,y:S.y+(S.h-h)*f.y,w,h});this.picCropDraw();return}
   const d=st.drag,R=st.rect;if(!d||!R)return;const dx=(p.x-d.sx)/R.w,dy=(p.y-d.sy)/R.h,S=d.c,k=d.k;
   if(d.m==='mv')st.crop=this.picCropClamp({x:S.x+dx,y:S.y+dy,w:S.w,h:S.h});
   else if(d.m==='rs'){
    if(st.aspect==='free'){let l=S.x,t=S.y,r=S.x+S.w,b=S.y+S.h;if(k.includes('w'))l=S.x+dx;if(k.includes('e'))r=S.x+S.w+dx;if(k.includes('n'))t=S.y+dy;if(k.includes('s'))b=S.y+S.h+dy;
     l=Math.max(0,Math.min(l,r-.1));r=Math.min(1,Math.max(r,l+.1));t=Math.max(0,Math.min(t,b-.1));b=Math.min(1,Math.max(b,t+.1));st.crop={x:l,y:t,w:r-l,h:b-t}}
    else{const r=this.picCropRatio(st.e,st.aspect,st.src),q=r*st.src.height/st.src.width,sx=k.includes('e')?1:-1,sy=k.includes('s')?1:-1,wX=S.w+sx*dx,wY=(S.h+sy*dy)*q;let nw=Math.abs(dx)>=Math.abs(dy)?wX:wY;
     const maxW=Math.min(sx>0?1-S.x:S.x+S.w,(sy>0?1-S.y:S.y+S.h)*q);nw=Math.max(.1,Math.min(maxW,nw));let nh=nw/q;
     if(nh<.1){nh=.1;nw=nh*q}if(nw>maxW){nw=maxW;nh=nw/q}st.crop=this.picCropClamp({x:sx>0?S.x:S.x+S.w-nw,y:sy>0?S.y:S.y+S.h-nh,w:nw,h:nh})}}
   this.picCropDraw()},
  picCropUp(ev){const st=this._crop;if(!st)return;delete st.ptrs[ev.pointerId];if(Object.keys(st.ptrs).length<2)st.pinch=null;if(!Object.keys(st.ptrs).length)st.drag=null},
  picCropCancel(){const st=this._crop;if(st&&st.entry&&typeof MX_OV!=='undefined'&&MX_OV.indexOf(st.entry)>=0){mxOvCloseEntry(st.entry,'user');return}const ov=$('#piccrop-ov');if(ov)ov.remove();document.body.classList.remove('piccrop-open');this._crop=null;const e=this.el(this.sel[0]);if(e&&e.type==='picture')this.picSheet(e)},
  async picCropApply(){const st=this._crop;if(!st)return;const e=st.e,src=st.src,r=(st.crop.w*src.width)/(st.crop.h*src.height);e.crop={x:+st.crop.x.toFixed(5),y:+st.crop.y.toFixed(5),w:+st.crop.w.toFixed(5),h:+st.crop.h.toFixed(5)};
   try{e.cb=src.toDataURL('image/jpeg',.72)}catch(x){}
   if(r>0&&isFinite(r)){let w=+e.w||1,h=+e.h||1;const cx=(+e.x||0)+w/2,cy=(+e.y||0)+h/2;if(w/h>r)w=h*r;else h=w/r;e.w=+w.toFixed(2);e.h=+h.toFixed(2);e.x=+(cx-w/2).toFixed(2);e.y=+(cy-h/2).toFixed(2)}
   this.picClamp(e);this.clampEl(this.T,e);this.szLock=true;
   const entry=st.entry;if(entry&&typeof MX_OV!=='undefined'&&MX_OV.indexOf(entry)>=0)mxOvCloseEntry(entry,'apply');else{const ov=$('#piccrop-ov');if(ov)ov.remove();document.body.classList.remove('piccrop-open');this._crop=null}
   await this.picApply(e,src);this.push();this.picSheet(e)},
  async picCropReset(){const e=this.el(this.sel[0]);if(!e||e.type!=='picture'||!e.crop)return;const src=await this.picSource(e);if(!src)return;const r=src.width/src.height;delete e.crop;delete e.cb;
   let w=+e.w||1,h=+e.h||1;const cx=(+e.x||0)+w/2,cy=(+e.y||0)+h/2;if(w/h>r)w=h*r;else h=w/r;e.w=+w.toFixed(2);e.h=+h.toFixed(2);e.x=+(cx-w/2).toFixed(2);e.y=+(cy-h/2).toFixed(2);this.picClamp(e);this.clampEl(this.T,e);
   if(!this._picSrc)this._picSrc=new Map();this._picSrc.set(this.picKey(e),src);await this.picApply(e,src);this.push();this.picSheet(e)},
  picClamp(e){if(!e||!this.T)return;const A=this.getPrintArea(this.T),x0=0,y0=A.top,x1=Math.max(x0+1,A.tailStart),y1=Math.max(y0+1,(+this.T.h||1)-A.bottom);let b=this.bbox(e);
   if(b.w>x1-x0||b.h>y1-y0){const k=Math.min((x1-x0)/b.w,(y1-y0)/b.h);e.w=+(e.w*k).toFixed(2);e.h=+(e.h*k).toFixed(2);b=this.bbox(e)}
   if(b.x<x0)e.x=+(e.x+x0-b.x).toFixed(2);if(b.y<y0)e.y=+(e.y+y0-b.y).toFixed(2);b=this.bbox(e);
   if(b.x+b.w>x1)e.x=+(e.x-(b.x+b.w-x1)).toFixed(2);if(b.y+b.h>y1)e.y=+(e.y-(b.y+b.h-y1)).toFixed(2)},
  picRot(){const e=this.el(this.sel[0]);if(!e)return;e.rot=((+e.rot||0)+90)%360;this.picClamp(e);this.clampEl(this.T,e);this.draw();this.picLater(e)},
  /* ---------- picture tool end ---------- */
 edit(){const e=this.el(this.sel[0]);if(!e)return toast('Select an item first');if(e.type==='barcode')return this.barSheet(e);if(e.type==='qr')return this.qrSheet(e);if(e.type==='shape')return this.shapeSheet(e);if(e.type==='line')return this.lineSheet(e);if(e.type==='icon')return this.iconSheet(e);if(e.type==='picture')return this.picSheet(e);if(e.type==='table')return this.tableSheet(e);const sc=[...(SCH[e.type]||[]),...COMMON].filter(x=>!(e.type==='text'&&['b','i','u','al','fit'].includes(x[0]))),chips=(e.type==='text'||e.type==='barcode'||e.type==='qr'||e.type==='table')?`<div class="ldchips">${['{name}','{price}','{code}','{cat}','{date}','{shop}','{purity}','{huid}','{gross}','{net}','{mrp}','{ean}','{order}','{awb}','{weight}'].map(v=>`<button onclick="LD.ins('${v}')">${v}</button>`).join('')}</div>`:'';
  const mic=e.type==='text'?`<button class="btn o sm" style="margin:-4px 0 10px" onclick="LD.mic('f_text')">${I('chat',16)} Voice dictation</button>`:'';
  const isText=e.type==='text';
  const fld=isText?this.fieldBlock():'';
  const qf=isText?this.qfHtml(e):'';
  const data=['text','barcode','qr','table','time'].includes(e.type)?`<button class="btn o w" style="margin-top:4px" onclick="LD.srcSheet()">${I('sliders',16)} Variable data source (${esc((e.src&&e.src.type)||'direct')})</button>`:'';
  openSheet(`<h3>${TNAME[e.type]}</h3>${isText?'<div class="ldtextform">':''}${chips}${fld}${mic}${qf}${sc.map(([k,l,kind,o])=>{const v=e[k]===undefined?'':e[k],id='f_'+k;
   if(kind==='area')return `<label class="lb">${l}</label><textarea id="${id}" rows="3">${esc(v)}</textarea>`;
   if(kind==='rows'){const rows=this.tableRows(e).map(r=>r.join('\t')).join('\n');return `<label class="lb">${l}</label><textarea id="${id}" rows="5">${esc(rows)}</textarea>`}
   if(kind==='txt')return `<label class="lb">${l}</label><input id="${id}" value="${esc(v)}">`;
   if(kind==='num')return `<div style="display:inline-block;width:48%;vertical-align:top;margin-right:2%"><label class="lb">${l}</label><input id="${id}" type="number" step="0.1" value="${v}"></div>`;
   if(kind==='tog')return `<label class="lb">${l}</label><div class="ldchips" id="chips_${id}"><button type="button" class="${v?'on':''}" data-v="1" onclick="LD.elChip('${id}','1')">Yes</button><button type="button" class="${!v?'on':''}" data-v="0" onclick="LD.elChip('${id}','0')">No</button></div><select id="${id}" data-mx="chip" hidden tabindex="-1" aria-hidden="true"><option value="1" ${v?'selected':''}>Yes</option><option value="0" ${!v?'selected':''}>No</option></select>`;
   if(kind==='sel'){const es=Object.entries(o),on=a=>String(v)===String(a)||(!v&&String(a)==='0');if(es.length<=4)return `<label class="lb">${l}</label><div class="ldchips" id="chips_${id}">${es.map(([a,b])=>`<button type="button" class="${on(a)?'on':''}" data-v="${a}" onclick="LD.elChip('${id}','${a}')">${b}</button>`).join('')}</div><select id="${id}" data-mx="chip" hidden tabindex="-1" aria-hidden="true">${es.map(([a,b])=>`<option value="${a}" ${on(a)?'selected':''}>${b}</option>`).join('')}</select>`;return `<label class="lb">${l}</label><select id="${id}">${es.map(([a,b])=>`<option value="${a}" ${on(a)?'selected':''}>${b}</option>`).join('')}</select>`}
   if(kind==='icons')return `<input type="hidden" id="${id}" value="${esc(v)}"><div class="icg">${GLYPHS.map(g=>`<button class="${g===v?'on':''}" onclick="$('#${id}').value='${g}';$$('.icg button').forEach(b=>b.classList.toggle('on',b.textContent==='${g}'))">${g}</button>`).join('')}</div>`;
   if(kind==='img')return `<label class="lb">${l}</label><input type="file" accept="image/*" id="${id}">`;return ''}).join('')}${data}${this.askBlock(e)}${this.rulesBlock(e)}<div class="acts${isText?' ldtextacts':''}"><button class="btn b" onclick="LD.apply()">Apply</button></div>${isText?'</div>':''}`);setTimeout(()=>{const f=$('#f_text')||$('#f_g');if(f&&f.focus){f.focus();f.select&&f.select()}},380)},
 ins(t){const f=$('#f_text');if(!f)return;const a=f.selectionStart??f.value.length;f.value=f.value.slice(0,a)+t+f.value.slice(f.selectionEnd??a);f.focus()},
 mic(id){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return toast('Voice dictation is not supported on this browser');const f=$('#'+id);if(!f)return;const r=new SR();r.lang=navigator.language||'en-IN';r.interimResults=false;r.maxAlternatives=1;r.onresult=e=>{const t=e.results[0][0].transcript;const a=f.selectionStart??f.value.length;f.value=f.value.slice(0,a)+(f.value&&a?' ':'')+t+f.value.slice(f.selectionEnd??a);f.focus();toast('Added by voice')};r.onerror=e=>toast('Voice: '+(e.error||'try again'));try{r.start();toast('Listening…')}catch(e){toast('Voice: '+(e.message||e))}},
 async apply(){const e=this.el(this.sel[0]);if(!e)return;[...(SCH[e.type]||[]),...COMMON].forEach(([k,l,kind])=>{const f=$('#f_'+k);if(!f||kind==='img')return;let v=f.value;if(kind==='num')v=+v||0;else if(kind==='tog')v=+v;else if(k==='rot')v=+v;if(k==='fill'&&e.type==='shape'&&v==='')return;if(kind==='rows'){e.rows=v.split(/\n/).filter(x=>x!=='').map(r=>r.split(/\t|,/).map(x=>x.trim()));delete e.rowsText}else e[k]=v});
  const fi=$('#f_src');const done=async()=>{this.askCommit(e);if(e.type==='icon'){const dv=$('#f_iconData');if(dv){if(dv.value){try{e.iconData=JSON.parse(dv.value)}catch(x){}}else delete e.iconData}}if((e.type==='qr'||e.type==='icon')&&e.h!==e.w)e.h=e.w;if(e.type==='text'&&e.fit)this.autoFit(e);if(this.clampEl(this.T,e))toast('Tail area is not printable');closeAll();await this.prep(this.T,this.pctx);this.push();this.tools();this.draw()};
  if(fi&&fi.files&&fi.files[0]){const r=new FileReader();r.onload=()=>{e.src=r.result;done()};r.readAsDataURL(fi.files[0])}else done()},
 elChip(id,v){const s=$('#'+id);if(!s)return;s.value=String(v);const g=$('#chips_'+id);if(g)[...g.children].forEach(b=>b.classList.toggle('on',b.dataset.v===String(v)));try{s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){}},
 /* ---------- variable data source ---------- */
 dataSheet(){const T=this.T;if(!T)return;const ds=T.dsId?this.dsGet(T.dsId):null,n=ds?(ds.rows||[]).length:0,m=ds?(ds.columns||[]).length:0,rec=n?this.tabGroupStart(T,Math.max(0,Math.min(n-1,+T.dsRec||0))):0;
  openSheet(`${this.sheetDone('closeAll()')}<h3>Data</h3>${ds?`<p class="mut"><b>${esc(ds.name||'Dataset')}</b><br>${n} rows, ${m} columns</p><p class="mut" style="font-size:12px">Insert fields as {{Column}} in text, barcode or QR. The label shows the current record.</p>`:'<p class="mut">No data yet. Import a CSV/TSV file or paste rows from Excel or Sheets.</p>'}
   <div class="ldchips" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px"><button type="button" onclick="LD.dsPickFile()">Import file</button><button type="button" onclick="LD.dsPasteSheet()">Paste data</button></div>
   ${ds?`<label class="lb">Preview record</label><div class="ldstep" style="max-width:260px"><button type="button" aria-label="Previous record" onclick="LD.dsRecStep(-1)">−</button><b>Record ${rec+1} of ${n}</b><button type="button" aria-label="Next record" onclick="LD.dsRecStep(1)">+</button></div><button type="button" class="btn o w" style="margin-top:8px" onclick="LD.dsRemove()">Remove data</button>`:''}`)},
 dsPickFile(){this._dsHdr=1;const inp=document.createElement('input');inp.type='file';inp.accept='.csv,.tsv,.txt';inp.onchange=()=>{const f=inp.files&&inp.files[0];if(!f)return;if(+f.size>2*1024*1024)return toast('Data too large, max 5000 rows');const r=new FileReader();r.onload=()=>{const t=String(r.result||'');const p=this.dsParseText(t);if(p.err)return toast(p.err);this._dsParse={rows:p.rows,name:(f.name||'Dataset').replace(/\.[a-z0-9]+$/i,'')};this.dsReviewSheet()};r.onerror=()=>toast('Could not read this file');r.readAsText(f,'UTF-8')};inp.click()},
 dsPasteSheet(){this._dsHdr=1;openSheet(`<h3>Paste data</h3><p class="mut">Copy rows from Excel or Sheets, then paste below. Tab, comma or semicolon separates columns.</p><textarea id="ds_paste" class="ldpaste" rows="6" placeholder="Paste rows here"></textarea><div class="acts"><button type="button" class="btn b" onclick="LD.dsPasteRead()">Preview</button></div>`)},
 dsPasteRead(){const ta=$('#ds_paste'),p=this.dsParseText(ta?ta.value:'');if(p.err)return toast(p.err);this._dsParse={rows:p.rows,name:'Pasted data'};this.dsReviewSheet()},
 dsDetectDelim(t){const line=String(t).split(/\r?\n/).find(l=>l.trim())||'';let q=false,a=[0,0,0];const ds=[',','\t',';'];for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'){if(q&&line[i+1]==='"')i++;else q=!q;continue}if(q)continue;const k=ds.indexOf(ch);if(k>=0)a[k]++}let b=0;for(let i=1;i<3;i++)if(a[i]>a[b])b=i;return ds[b]},
 dsParseText(text){let src=String(text==null?'':text).replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');if(!src.trim())return{err:'Paste data first'};if(src.length>2*1024*1024)return{err:'Data too large, max 5000 rows'};const d=this.dsDetectDelim(src);let rows=[],row=[],cell='',q=false,i=0;
  while(i<src.length){const ch=src[i];
   if(q){if(ch==='"'){if(src[i+1]==='"'){cell+='"';i+=2;continue}q=false;i++;continue}cell+=ch;i++;continue}
   if(ch==='"'){q=true;i++;continue}
   if(ch===d){row.push(cell);cell='';i++;continue}
   if(ch==='\n'){row.push(cell);rows.push(row);row=[];cell='';i++;continue}
   cell+=ch;i++}
  row.push(cell);rows.push(row);rows=rows.filter((r,ix)=>ix<rows.length-1||r.some(v=>String(v).trim()!==''));if(!rows.length)return{err:'Paste data first'};
  if(rows.length>5001)return{err:'Data too large, max 5000 rows'};const cols=Math.max(1,...rows.map(r=>r.length));if(cols>30)return{err:'Data too large, max 5000 rows'};rows.forEach(r=>{while(r.length<cols)r.push('')});return{rows,cols}},
 dsReviewSheet(){const p=this._dsParse;if(!p)return;const hdr=!!this._dsHdr,raw=p.rows,data=hdr?raw.slice(1):raw.slice(),cols=raw[0]?raw[0].length:0,bad=(hdr?data.length:raw.length)>5000||cols>30||cols<1,show=data.slice(0,5);const heads=hdr?(raw[0]||[]).map((c,i)=>String(c==null?'':c).trim()||('Column '+(i+1))):Array.from({length:cols},(_,i)=>'Column '+(i+1));
  const grid=cols?`<div style="display:grid;grid-template-columns:repeat(${Math.max(1,Math.min(cols,12))},minmax(0,1fr));gap:1px;background:var(--ln);border:1px solid var(--ln);border-radius:8px;overflow:hidden;margin:8px 0">${[heads,...show].map((r,ri)=>r.slice(0,12).map(v=>`<span style="background:${ri?'var(--sf)':'var(--bg2)'};padding:6px;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;${ri?'':'font-weight:700'}">${esc(v||'')}</span>`).join('')).join('')}</div>`:'';
  openSheet(`<h3>Import data</h3><p class="mut">${esc(p.name||'Dataset')} — ${data.length} rows, ${cols} columns</p><div class="ldchips"><button type="button" class="${hdr?'on':''}" onclick="LD.dsHdrToggle()">First row is header</button></div>${grid}${bad?'<div class="ldmsg bad">Data too large, max 5000 rows</div>':''}<div class="acts"><button type="button" class="btn o" onclick="LD.dataSheet()">Back</button><button type="button" class="btn b" ${bad?'disabled':''} onclick="LD.dsUse()">Use data</button></div>`)},
 dsHdrToggle(){this._dsHdr=this._dsHdr?0:1;this.dsReviewSheet()},
 dsUse(){const p=this._dsParse;if(!p)return;const hdr=!!this._dsHdr,raw=p.rows,cols=raw[0]?raw[0].length:0;let data=hdr?raw.slice(1):raw.slice();if(cols<1||cols>30||data.length>5000)return toast('Data too large, max 5000 rows');if(!data.length)return toast('No data rows');const T=this.T;if(!T)return;
  const columns=(hdr?(raw[0]||[]):Array.from({length:cols},(_,i)=>'Column '+(i+1))).map((c,i)=>String(c==null?'':c).replace(/[{}]/g,'').trim()||('Column '+(i+1)));
  data=data.map(r=>{const a=r.slice(0,cols).map(v=>String(v==null?'':v));while(a.length<cols)a.push('');return a});
  const o=this.getStore();if(T.dsId&&o.datasets[T.dsId])delete o.datasets[T.dsId];const id='ds'+Date.now().toString(36);o.datasets[id]={id,name:String(p.name||'Dataset').slice(0,60),columns,rows:data,at:Date.now()};this.saveStore(o);T.dsId=id;T.dsRec=0;this._dsParse=null;this._dsHdr=1;closeAll();this.push();this.draw();this.tools();toast('Data ready — '+data.length+' records')},
 dsRemove(){const T=this.T;if(!T||!T.dsId)return;const o=this.getStore();if(o.datasets[T.dsId])delete o.datasets[T.dsId];this.saveStore(o);delete T.dsId;delete T.dsRec;this.push();this.draw();this.tools();toast('Data removed — fields show as text');this.dataSheet()},
 dsRecStep(d){const T=this.T;if(!T)return;const ds=T.dsId?this.dsGet(T.dsId):null;if(!ds)return;const n=(ds.rows||[]).length;if(!n)return;const st=Math.max(1,this.tabDataRpt(T)),base=st>1?this.tabGroupStart(T,+T.dsRec||0):(+T.dsRec||0);T.dsRec=Math.max(0,Math.min(n-1,base+d*st));this.draw();this.recBar();this.dataSheet()},
 recBar(){const b=$('#ldrecbar');if(!b)return;const T=this.T,ds=T&&T.dsId?this.dsGet(T.dsId):null,n=ds?(ds.rows||[]).length:0;if(!n){b.classList.add('hide');b.innerHTML='';return}const st=Math.max(1,this.tabDataRpt(T)),r=this.tabGroupStart(T,Math.max(0,Math.min(n-1,+T.dsRec||0))),last=Math.floor((n-1)/st)*st;b.classList.remove('hide');
  b.innerHTML=`<button type="button" onclick="LD.dsJump(0)" ${r<=0?'disabled':''}>First</button><button type="button" aria-label="Previous record" onclick="LD.dsRecBar(-1)" ${r<=0?'disabled':''}>‹</button><button type="button" class="recno" onclick="LD.dsJumpSheet()">Record ${r+1} of ${n}</button><button type="button" aria-label="Next record" onclick="LD.dsRecBar(1)" ${r>=last?'disabled':''}>›</button><button type="button" onclick="LD.dsJump(${last})" ${r>=last?'disabled':''}>Last</button>`},
 dsRecBar(d){this.dsRecStep(d)},
 dsJump(i){const T=this.T;if(!T)return;const ds=T.dsId?this.dsGet(T.dsId):null;if(!ds)return;const n=(ds.rows||[]).length;if(!n)return;T.dsRec=this.tabGroupStart(T,Math.max(0,Math.min(n-1,+i||0)));this.draw();this.recBar();if($('#sheet')&&$('#sheet').classList.contains('open')&&$('#ds_jump'))this.dataSheet()},
 dsJumpSheet(){const T=this.T,ds=T&&T.dsId?this.dsGet(T.dsId):null,n=ds?(ds.rows||[]).length:0;if(!n)return toast('No data records');const r=this.tabGroupStart(T,Math.max(0,Math.min(n-1,+T.dsRec||0)));openSheet(`<h3>Jump to record</h3><p class="mut">${n} records in this dataset.</p><label class="lb">Record</label><div class="ldstep" style="max-width:260px"><button type="button" aria-label="Previous record" onclick="LD.dsJumpStep(-1)">−</button><input id="ds_jump" type="number" min="1" max="${n}" value="${r+1}" style="margin:0;text-align:center"><button type="button" aria-label="Next record" onclick="LD.dsJumpStep(1)">+</button></div><div class="acts"><button type="button" class="btn o" onclick="closeAll()">Cancel</button><button type="button" class="btn b" onclick="LD.dsJumpUse()">Go</button></div>`)},
 dsJumpStep(d){const f=$('#ds_jump');if(!f)return;const n=(this.T&&this.T.dsId&&this.dsGet(this.T.dsId)?(this.dsGet(this.T.dsId).rows||[]).length:0);if(!n)return;f.value=Math.max(1,Math.min(n,(+f.value||1)+d))},
 dsJumpUse(){const f=$('#ds_jump'),n=(this.T&&this.T.dsId&&this.dsGet(this.T.dsId)?(this.dsGet(this.T.dsId).rows||[]).length:0);if(!n)return;const v=Math.max(1,Math.min(n,+((f&&f.value)||1)));closeAll();this.dsJump(v-1)},
 serialSheet(){const c=this.serialCfg();openSheet(`${this.sheetDone('closeAll()')}<h3>Serial number</h3><p class="mut">Use {{#serial}} in text, barcode or QR. Each printed label gets the next number.</p>
  <label class="lb">Start</label><div class="ldstep" style="max-width:260px"><button type="button" aria-label="Lower start number" onclick="LD.serStep('start',-1)">−</button><b id="ser_start_v">${c.start}</b><button type="button" aria-label="Higher start number" onclick="LD.serStep('start',1)">+</button></div>
  <label class="lb">Step</label><div class="ldstep" style="max-width:260px"><button type="button" aria-label="Smaller step" onclick="LD.serStep('step',-1)">−</button><b id="ser_step_v">${c.step}</b><button type="button" aria-label="Bigger step" onclick="LD.serStep('step',1)">+</button></div>
  <label class="lb">Digits</label><div class="ldstep" style="max-width:260px"><button type="button" aria-label="Fewer digits" onclick="LD.serStep('digits',-1)">−</button><b id="ser_digits_v">${c.digits||'Off'}</b><button type="button" aria-label="More digits" onclick="LD.serStep('digits',1)">+</button></div>
  <label class="lb">Repeat each N labels</label><div class="ldstep" style="max-width:260px"><button type="button" aria-label="Repeat less" onclick="LD.serStep('repeat',-1)">−</button><b id="ser_repeat_v">${c.repeat}</b><button type="button" aria-label="Repeat more" onclick="LD.serStep('repeat',1)">+</button></div>
  <div class="fg"><div><label class="lb">Prefix</label><input id="ser_prefix" value="${esc(c.prefix)}" oninput="LD.serSet('prefix',this.value)"></div><div><label class="lb">Suffix</label><input id="ser_suffix" value="${esc(c.suffix)}" oninput="LD.serSet('suffix',this.value)"></div></div>
  <label class="lb">Continue next time</label><div class="ldchips" id="chips_ser_cont"><button type="button" class="${c.cont?'on':''}" data-v="1" onclick="LD.serSet('cont',1)">On</button><button type="button" class="${!c.cont?'on':''}" data-v="0" onclick="LD.serSet('cont',0)">Off</button></div><p class="mut" style="font-size:12px;margin:0 0 10px">Off is the default. When on, Start moves to the next number after printing.</p>
  <div class="ldmsg" id="ser_ex">Example: ${esc([0,c.repeat,2*c.repeat].map(i=>this.serAt(i,c)).join(', '))}</div>`);this.serSync()},
 serSet(k,v){const T=this.T;if(!T)return;T.serial=Object.assign({},T.serial);T.serial[k]=v;if(k==='cont'){const g=$('#chips_ser_cont');if(g)[...g.children].forEach(b=>b.classList.toggle('on',b.dataset.v===String(v?1:0)))}this.serSync()},
 serStep(k,d){const c=this.serialCfg();let v=c[k]+d;if(k==='start')v=Math.max(0,Math.min(999999999,v));else if(k==='step')v=Math.max(1,Math.min(100,v));else if(k==='digits')v=Math.max(0,Math.min(10,v));else v=Math.max(1,Math.min(999,v));this.serSet(k,v);this.draw();this.prev()},
 serSync(){const c=this.serialCfg(),set=(id,v)=>{const b=$('#'+id);if(b)b.textContent=v};set('ser_start_v',c.start);set('ser_step_v',c.step);set('ser_digits_v',c.digits||'Off');set('ser_repeat_v',c.repeat);const e=$('#ser_ex');if(e)e.textContent='Example: '+[0,c.repeat,2*c.repeat].map(i=>this.serAt(i,c)).join(', ');this.draw()},
 rulesBlock(e){const n=(e.rules||[]).length;return `<details class="ldadv"><summary>Rules${n?' ('+n+')':''}</summary><div id="ldruleswrap">${this.rulesInner(e)}</div></details>`},
 rulesInner(e){const n=(e.rules||[]).length;return this.rulesRows(e)+(n<3?`<button type="button" class="btn o w" style="margin-top:8px;min-height:44px" onclick="LD.ruleAdd('${e.id}')">Add rule</button>`:'<p class="mut" style="font-size:12px;margin:8px 0 0">Max 3 rules per item.</p>')},
 rulesRows(e){const rs=(e.rules||[]).slice(0,3);return rs.length?rs.map((r,i)=>`<div class="lyr"><div class="lyt" onclick="LD.ruleSheet('${e.id}',${i})"><b>${esc(this.ruleSummary(r))}</b><small>${esc(this.ruleAction(r.action))}</small></div><button type="button" style="min-height:44px" onclick="LD.ruleDel('${e.id}',${i})">${I('trash',16)}</button></div>`).join(''):'<p class="mut" style="font-size:12px;margin:0 0 8px">No rules. Item prints as designed.</p>'},
 ruleSummary(r){const f=String(r.field||''),fl=f==='#serial'?'Serial':f,val=['is empty','is not empty'].includes(r.op)?'':(' '+String(r.value==null?'':r.value));return fl+' '+String(r.op||'is')+val+' -> '+({show:'Show',hide:'Hide',replace:'Replace text'}[r.action]||'Hide')},
 ruleAction(a){return a==='show'?'Show only if true':a==='replace'?'Replace text':'Hide if true'},
 ruleAdd(id){const e=this.el(id);if(!e)return;const rs=Array.isArray(e.rules)?e.rules:[];if(rs.length>=3)return toast('Max 3 rules per item');this._ruleEl=e.id;this._ruleIdx=-1;this._ruleDraft={field:(this.ruleFields()[0]||['#serial'])[0],op:'is',value:'',action:'hide'};this.ruleSheet(e.id,-1)},
 ruleSheet(id,idx){const e=this.el(id);if(!e)return;const rs=Array.isArray(e.rules)?e.rules:[],r=Object.assign({field:'#serial',op:'is',value:'',action:'hide'},idx>=0&&rs[idx]?rs[idx]:(this._ruleDraft||{}));this._ruleEl=e.id;this._ruleIdx=idx;this._ruleDraft=r;const flds=this.ruleFields(),need=!['is empty','is not empty'].includes(r.op);
  openSheet(`<h3>Rule</h3><p class="mut">All rules on this item must pass. Missing data is ignored.</p>
   <label class="lb">Field</label><div class="ldchips" id="rule_fields">${flds.map(([k,l],i)=>`<button type="button" class="${String(r.field)===String(k)?'on':''}" data-v="${i}" onclick="LD.ruleSet('field',${i})">${esc(l)}</button>`).join('')}</div>
   <label class="lb">Condition</label><div class="ldchips" id="rule_ops">${['is','is not','contains','is empty','is not empty','>','<'].map(k=>`<button type="button" class="${r.op===k?'on':''}" data-v="${k}" onclick="LD.ruleSet('op','${k}')">${esc(k)}</button>`).join('')}</div>
   <div id="rule_valwrap" class="${need?'':'hide'}"><label class="lb">Value</label><input id="rule_value" value="${esc(r.value==null?'':r.value)}" oninput="LD.ruleSetVal('value',this.value)"></div>
   <label class="lb">Action</label><div class="ldchips" id="rule_actions">${[['show','Show only if true'],['hide','Hide if true']].concat(e.type==='text'?[['replace','Replace text with']]:[]).map(([k,l])=>`<button type="button" class="${r.action===k?'on':''}" data-v="${k}" onclick="LD.ruleSet('action','${k}')">${esc(l)}</button>`).join('')}</div>
   <div id="rule_txtwrap" class="${r.action==='replace'?'':'hide'}"><label class="lb">Replace text with</label><input id="rule_text" value="${esc(r.text==null?'':r.text)}" oninput="LD.ruleSetVal('text',this.value)"></div>
   <div class="acts"><button type="button" class="btn o" onclick="LD.edit()">Cancel</button><button type="button" class="btn b" onclick="LD.ruleSave()">Save rule</button></div>`);this.ruleSync()},
 ruleSet(k,v){if(!this._ruleDraft)return;if(k==='field'){const f=this.ruleFields()[+v];this._ruleDraft.field=f?f[0]:'#serial'}else this._ruleDraft[k]=v;this.ruleSync()},
 ruleSetVal(k,v){if(this._ruleDraft)this._ruleDraft[k]=v},
 ruleSync(){const r=this._ruleDraft;if(!r)return;const mark=(id,v)=>{const g=$('#'+id);if(g)[...g.children].forEach(b=>b.classList.toggle('on',b.dataset.v===String(v)))};mark('rule_fields',this.ruleFields().findIndex(f=>String(f[0])===String(r.field)));mark('rule_ops',r.op);mark('rule_actions',r.action);const vw=$('#rule_valwrap');if(vw)vw.classList.toggle('hide',['is empty','is not empty'].includes(r.op));const tw=$('#rule_txtwrap');if(tw)tw.classList.toggle('hide',r.action!=='replace')},
 ruleSave(){const e=this.el(this._ruleEl);if(!e||!this._ruleDraft)return;e.rules=Array.isArray(e.rules)?e.rules:[];const r=Object.assign({field:'#serial',op:'is',value:'',action:'hide'},this._ruleDraft);if(this._ruleIdx>=0)e.rules[this._ruleIdx]=r;else{if(e.rules.length>=3)return toast('Max 3 rules per item');e.rules.push(r)}e.rules=e.rules.slice(0,3);this._ruleDraft=null;this.push();this.edit();this.draw()},
 ruleDel(id,i){const e=this.el(id);if(!e||!Array.isArray(e.rules))return;e.rules.splice(i,1);if(!e.rules.length)delete e.rules;this.push();this.draw();const w=$('#ldruleswrap');if(w)w.innerHTML=this.rulesInner(e)},
 askBlock(e){const a=(e&&e.ask&&String(e.ask.name||'').trim())?e.ask:null;this._ask={eid:e.id,on:!!a,name:a?a.name:'',type:a?(a.type||'text'):'text',def:a?(a.def==null?'':String(a.def)):'',col:a?(a.col||''):''};
  return `<div class="panel card" style="padding:12px;margin:10px 0"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:13px">Ask at print</b><div class="ldchips" id="ask_on_chips" style="margin:0"><button type="button" class="${this._ask.on?'':'on'}" onclick="LD.askOn(false)">Off</button><button type="button" class="${this._ask.on?'on':''}" onclick="LD.askOn(true)">On</button></div></div><p class="muted" style="font-size:12px;margin:6px 0 0">Collect this value in a Fill fields form before printing.</p><div id="ask_body" class="${this._ask.on?'':'hide'}">${this.askBody()}</div></div>`},
 askBody(){const s=this._ask;if(!s)return '';const cols=this.dsCols(),presets=[['Weight','num'],['MRP','num'],['Customer','text'],['Serial','code'],['Date','date'],['Barcode','code']];
  return `<label class="lb">Field name</label><input id="ask_name" value="${esc(s.name)}" placeholder="e.g. Weight" oninput="LD.askField(this.value)">
   <label class="lb">Type</label><div class="ldchips" id="ask_type_chips">${[['text','Text'],['num','Number'],['date','Date'],['code','Code']].map(([k,l])=>`<button type="button" class="${s.type===k?'on':''}" onclick="LD.askType('${k}')">${l}</button>`).join('')}</div>
   <label class="lb">Default value</label><input id="ask_def" value="${esc(s.def)}" placeholder="Optional" oninput="LD.askDef(this.value)">
   <label class="lb">Quick presets</label><div class="ldchips">${presets.map(([n,t])=>`<button type="button" onclick="LD.askPreset('${n}','${t}')">${n}</button>`).join('')}</div>
   <label class="lb">From data</label><div class="ldchips">${cols.length?`<button type="button" class="${!s.col?'on':''}" onclick="LD.askCol('')">Type value</button>${cols.map(c=>`<button type="button" class="${s.col===c?'on':''}" data-col="${esc(c)}" onclick="LD.askCol(this.dataset.col)">${esc(c)}</button>`).join('')}`:'<span class="mut" style="font-size:12px;padding:4px 0">No dataset yet. Add data to fill this field from a column.</span>'}</div>`},
 askOn(on){if(!this._ask)return;this._ask.on=!!on;const b=$('#ask_body');if(b)b.classList.toggle('hide',!on);const g=$('#ask_on_chips');if(g)[...g.children].forEach(x=>x.classList.toggle('on',(x.textContent.trim()==='On')===!!on))},
 askRefresh(){const b=$('#ask_body');if(b)b.innerHTML=this.askBody()},
 askField(v){if(this._ask)this._ask.name=String(v||'')},
 askType(t){if(!this._ask)return;this._ask.type=['text','num','date','code'].includes(t)?t:'text';this.askRefresh()},
 askDef(v){if(this._ask)this._ask.def=String(v||'')},
 askPreset(n,t){if(!this._ask)return;this._ask.name=n;this._ask.type=t;this.askRefresh()},
 askCol(c){if(!this._ask)return;this._ask.col=String(c||'');this.askRefresh()},
 askCommit(e){const s=this._ask;this._ask=null;if(!s||!e||s.eid!==e.id)return;const name=String(s.name||'').trim();if(!s.on||!name){delete e.ask;return}e.ask={name:name.slice(0,40),type:['text','num','date','code'].includes(s.type)?s.type:'text',def:String(s.def==null?'':s.def).slice(0,120)};if(s.col)e.ask.col=s.col;else delete e.ask.col},
 fieldBlock(){const cols=this.dsCols();return `<details class="ldadv" style="margin-bottom:10px"><summary>Insert field</summary><div class="ldchips" style="margin:0 0 8px"><button type="button" onclick="LD.insTok('{{#serial}}')">Serial number</button><button type="button" onclick="LD.serialSheet()">Serial settings</button></div>${cols.length?`<div class="ldchips" style="max-height:200px;overflow:auto;padding-right:2px">${cols.map((c,i)=>`<button type="button" onclick="LD.insTokCol(${i})">${esc(c)}</button>`).join('')}</div>`:'<p class="mut" style="font-size:12px;margin:0 0 10px">No data yet. Open More → Data to import or paste rows.</p>'}</details>`},
 insTok(t){this.ins(t)},
 insTokCol(i){const c=this.dsCols()[i];if(c===undefined)return;this.ins('{{'+c+'}}')},
 srcSheet(){const e=this.el(this.sel[0]);if(!e)return toast('Select an item first');if(typeof MexigoAccess!=='undefined'&&!MexigoAccess.can('allowVariableDataSources'))return MexigoAccess.lock('allowVariableDataSources');this.srcType=(e.src&&e.src.type)||'direct';const cur=this.srcType;openSheet(`<h3>Variable data</h3><p class="mut">Resolved at print time. The label canvas shows sample values.</p><label class="lb">Source</label><select id="src_type" onchange="LD.srcType=this.value;LD.srcBody()">${[['direct','Direct value (fixed text)'],['input','Input form (ask on print)'],['datetime','Date & time'],['offset','Date with offset (expiry)'],['counter','Counter'],['field','Field link (join fields)'],['db','Database / Excel'],['list','List (pick at print)'],['check','Check digit'],['read','Read & print (scan)'],['math','Math field']].map(([k,l])=>`<option value="${k}" ${cur===k?'selected':''}>${l}</option>`).join('')}</select><div id="src_body">${this.srcForm(cur,e)}</div><div class="acts"><button class="btn b" onclick="LD.srcApply()">Apply source</button></div>`)},
 srcBody(){const e=this.el(this.sel[0]);if(!e)return;const b=$('#src_body');if(b)b.innerHTML=this.srcForm(this.srcType,e)},
 srcForm(t,e){const s=(e.src&&e.src.type===t)?e.src:{},sel=(v,o)=>Object.entries(o).map(([a,b])=>`<option value="${a}" ${String(v??'')===a?'selected':''}>${b}</option>`).join(''),fmt=t==='datetime'?DTFMT:DTFMT;
  if(t==='direct')return `<p class="mut">Uses the element's text/value with <b>{field}</b> placeholders. Example: <b>{shop} • {price}</b></p>`;
  if(t==='input')return `<label class="lb">Field label</label><input id="sx_label" value="${esc(s.label||'Enter value')}"><label class="lb">Default value</label><input id="sx_def" value="${esc(s.def||e.text||'')}"><div class="fg"><div><label class="lb">Min length</label><input id="sx_min" type="number" value="${s.min??''}"></div><div><label class="lb">Max length</label><input id="sx_max" type="number" value="${s.max??''}"></div></div>`;
  if(t==='datetime')return `<label class="lb">Format</label><select id="sx_fmt">${sel(s.fmt||TFMT[0],Object.fromEntries(fmt))}</select>`;
  if(t==='offset')return `<div class="fg"><div><label class="lb">Add / subtract</label><input id="sx_amt" type="number" value="${s.amt??180}"></div><div><label class="lb">Unit</label><select id="sx_unit">${sel(s.unit||'days',{days:'Days',months:'Months',years:'Years'})}</select></div></div><label class="lb">Format</label><select id="sx_fmt">${sel(s.fmt||TFMT[0],Object.fromEntries(DTFMT))}</select>`;
  if(t==='counter')return `<div class="fg"><div><label class="lb">Start</label><input id="sx_start" type="number" value="${s.start??1}"></div><div><label class="lb">Direction</label><select id="sx_dir">${sel(s.dir||'up',{up:'Count up',down:'Count down'})}</select></div><div><label class="lb">Step</label><input id="sx_step" type="number" value="${s.step??1}"></div><div><label class="lb">Length</label><input id="sx_len" type="number" value="${s.len??4}"></div><div><label class="lb">Fill char</label><input id="sx_fill" maxlength="1" value="${esc(s.fill||'0')}"></div><div><label class="lb">Every X labels</label><input id="sx_every" type="number" value="${s.every??1}"></div><div><label class="lb">Min</label><input id="sx_min" type="number" value="${s.min??''}"></div><div><label class="lb">Max</label><input id="sx_max" type="number" value="${s.max??''}"></div></div><p class="muted" style="font-size:12px">Counter state is saved offline in <b>mx_studio_v1</b>.</p>`;
  if(t==='field'){const on=Array.isArray(s.fields)?s.fields:[s.field||'name'];return `<label class="lb">Fields to join</label><div class="fg">${VARFIELDS.map(([k,l])=>`<label class="chk"><input type="checkbox" class="sx_f" value="${k}" ${on.includes(k)?'checked':''}> ${esc(l)}</label>`).join('')}</div><div class="fg"><div><label class="lb">Join with</label><input id="sx_join" value="${esc(s.join===undefined?' ':s.join)}"></div><div><label class="lb">Trim</label><select id="sx_trim">${sel(s.trim||'none',{none:'None',left:'Left spaces',right:'Right spaces',middle:'Collapse middle spaces',both:'Both ends'})}</select></div></div>`}
  if(t==='db'){const rows=this.dataRows(s),keys=rows[0]?Object.keys(rows[0]):[];return `<label class="lb">Data source</label><select id="sx_source" onchange="LD.srcBody()">${sel(s.source||'products',{products:'Products',customers:'Customers',suppliers:'Suppliers',import:'Imported .xlsx / .csv'})}</select><div class="fg"><div><label class="lb">Field / column</label><input id="sx_field" value="${esc(s.field||'name')}" list="sx_cols"><datalist id="sx_cols">${keys.map(k=>`<option value="${esc(k)}">`).join('')}</datalist></div><div><label class="lb">Print mode</label><select id="sx_batch">${sel(s.batch?1:0,{0:'Single row',1:'Batch all rows'})}</select></div></div><p class="muted" style="font-size:12px">${rows.length} row(s) available${s.source==='import'?` • ${keys.slice(0,6).map(esc).join(', ')}`:''}</p><div class="acts"><button class="btn o sm" onclick="LD.importData()">${I('file',16)} Import CSV / XLSX</button></div>`}
  if(t==='list')return `<label class="lb">List items (one per line)</label><textarea id="sx_items" rows="5">${esc((s.items||['Small','Medium','Large']).join('\n'))}</textarea><label class="lb">Default</label><input id="sx_def" value="${esc(s.def||'')}">`;
  if(t==='check')return `<label class="lb">Field to check</label><input id="sx_of" value="${esc(s.of||'{code}')}" placeholder="{code}"><label class="lb">Algorithm</label><select id="sx_algo">${sel(s.algo||'mod10',{mod10:'Mod 10 (GS1 / GTIN)',mod43:'Mod 43 (Code 39)',mod103:'Mod 103 (Code 128)'})}</select><label class="lb">Append to value</label><select id="sx_append">${sel(s.append?1:0,{0:'No — check digit only',1:'Yes — value + check digit'})}</select>`;
  if(t==='read')return `<p class="mut">Scan a barcode with the camera or a USB/Bluetooth scanner, then print instantly.</p><label class="lb">Prompt</label><input id="sx_prompt" value="${esc(s.prompt||'Scan code to print')}"><label class="lb">Instant print after scan</label><select id="sx_instant">${sel(s.instant===false?0:1,{0:'No',1:'Yes'})}</select>`;
  if(t==='math')return `<p class="mut">Up to 3 numeric fields. Use placeholders like <b>{price}</b> or numbers.</p><div class="fg"><div><label class="lb">Field A</label><input id="sx_a" value="${esc(s.a||'{price}')}"></div><div><label class="lb">Operator</label><select id="sx_op1">${sel(s.op1||'+',{'+':'+','-':'−','*':'×','/':'÷','%':'Modulo','^':'Power'})}</select></div><div><label class="lb">Field B</label><input id="sx_b" value="${esc(s.b||'{qty}')}"></div><div><label class="lb">Operator 2</label><select id="sx_op2">${sel(s.op2||'',{'':'—','+':'+','-':'−','*':'×','/':'÷','%':'Modulo','^':'Power'})}</select></div><div><label class="lb">Field C</label><input id="sx_c" value="${esc(s.c||'')}"></div><div><label class="lb">Decimals</label><input id="sx_dec" type="number" value="${s.dec??2}"></div></div>`;
  return ''},
 srcApply(){const e=this.el(this.sel[0]);if(!e)return;const t=this.srcType||'direct',g=k=>{const f=$('#sx_'+k);return f?f.value:''},n=k=>+g(k)||0,o={type:t};
  if(t==='input')Object.assign(o,{label:g('label'),def:g('def'),min:g('min')===''?null:n('min'),max:g('max')===''?null:n('max')});
  else if(t==='datetime')o.fmt=g('fmt');
  else if(t==='offset')Object.assign(o,{amt:n('amt'),unit:g('unit'),fmt:g('fmt')});
  else if(t==='counter')Object.assign(o,{start:n('start'),dir:g('dir'),step:n('step'),len:n('len'),fill:g('fill')||'0',every:n('every'),min:g('min')===''?null:n('min'),max:g('max')===''?null:n('max')});
  else if(t==='field')Object.assign(o,{fields:$$('.sx_f').filter(x=>x.checked).map(x=>x.value),join:g('join'),trim:g('trim')});
  else if(t==='db')Object.assign(o,{source:g('source'),field:g('field'),batch:g('batch')==='1'});
  else if(t==='list')Object.assign(o,{items:g('items').split(/\n/).map(x=>x.trim()).filter(Boolean),def:g('def')});
  else if(t==='check')Object.assign(o,{of:g('of'),algo:g('algo'),append:g('append')==='1'});
  else if(t==='read')Object.assign(o,{prompt:g('prompt'),instant:g('instant')==='1'});
  else if(t==='math')Object.assign(o,{a:g('a'),op1:g('op1'),b:g('b'),op2:g('op2'),c:g('c'),dec:n('dec')});
  e.src=o;closeAll();this.prep(this.T,this.pctx).then(()=>{this.push();this.tools();this.draw()})},
 async importData(){if(typeof MexigoAccess!=='undefined'&&!MexigoAccess.can('allowExcelImport'))return MexigoAccess.lock('allowExcelImport');const inp=document.createElement('input');inp.type='file';inp.accept='.csv,.xlsx,.xls';inp.onchange=async()=>{const f=inp.files&&inp.files[0];if(!f)return;try{let rows=[];const name=(f.name||'').toLowerCase();
   if(name.endsWith('.csv')){const txt=await f.text();rows=this.parseCSV(txt)}else{await loadLib(XLSXLIB);const buf=await f.arrayBuffer(),wb=XLSX.read(buf,{type:'array'}),ws=wb.Sheets[wb.SheetNames[0]],a=XLSX.utils.sheet_to_json(ws,{header:1,defval:''});if(a.length){const h=a[0].map((x,i)=>String(x||('col'+(i+1))).trim());rows=a.slice(1).filter(r=>r.some(x=>x!==''&&x!==null)).map(r=>{const o={};h.forEach((k,i)=>o[k]=r[i]??'');return o})}}
   this.saveImport(rows);toast(rows.length+' row(s) imported');this.srcBody();this.draw()}catch(e){toast('Import failed: '+(e.message||e))}};inp.click()},
 parseCSV(txt){const rows=[];let row=[],cur='',q=false;const s=String(txt||'').replace(/\r\n/g,'\n').replace(/\r/g,'\n');for(let i=0;i<s.length;i++){const ch=s[i];if(q){if(ch==='"'&&s[i+1]==='"'){cur+='"';i++}else if(ch==='"')q=false;else cur+=ch}else{if(ch==='"')q=true;else if(ch===','){row.push(cur);cur=''}else if(ch==='\n'){row.push(cur);rows.push(row);row=[];cur=''}else cur+=ch}}if(cur!==''||row.length){row.push(cur);rows.push(row)}if(!rows.length)return[];const h=rows[0].map((x,i)=>String(x||('col'+(i+1))).trim());return rows.slice(1).filter(r=>r.some(x=>x!==''&&x!==null)).map(r=>{const o={};h.forEach((k,i)=>o[k]=r[i]??'');return o})},
 /* ---------- settings / create ---------- */
 form(T){const O=(v,o)=>Object.entries(o).map(([a,b])=>`<option value="${a}" ${String(v)===a?'selected':''}>${b}</option>`).join(''),unit=T.unit==='in'?'in':'mm',w=unit==='in'?(T.w/25.4).toFixed(2):T.w,h=unit==='in'?(T.h/25.4).toFixed(2):T.h,
  CH=(k,v,o)=>`<div class="ldchips ldchips-s" id="chips_${k}">${Object.entries(o).map(([a,b])=>`<button type="button" class="${String(v)===String(a)?'on':''}" data-v="${a}" onclick="LD.formChip('${k}','${a}')">${b}</button>`).join('')}</div><select id="s_${k}" data-mx="chip" hidden tabindex="-1" aria-hidden="true">${O(v,o)}</select>`,
  mw=(+w||0)*(unit==='in'?25.4:1),mh=(+h||0)*(unit==='in'?25.4:1),szOn=(qw,qh)=>Math.abs(mw-qw)<.2&&Math.abs(mh-qh)<.2,sn=+T.snap||0,snO=[[0,'Off'],[0.5,'0.5 mm'],[1,'1 mm']].concat(sn&&![0,.5,1].includes(sn)?[[sn,sn+' mm']]:[]);
  return `<div class="ldnewform"><label class="lb">Label name</label><input id="s_name" value="${esc(T.name)}" placeholder="My label">
  <label class="lb">Category</label><select id="s_cat" data-mx-theme="1">${CATS.map(c=>`<option value="${c.id}" ${T.cat===c.id?'selected':''}>${c.name}</option>`).join('')}</select>
  <label class="lb">Size (${unit})</label><div class="seg"><button type="button" class="${unit==='mm'?'on':''}" onclick="LD.formUnit('mm')">mm</button><button type="button" class="${unit==='in'?'on':''}" onclick="LD.formUnit('in')">inch</button></div><input type="hidden" id="s_unit" value="${unit}">
  <div class="fg"><div><label class="lb">Width</label><input id="s_w" type="number" step="0.01" value="${w}" oninput="LD.formSizeSync()"></div><div><label class="lb">Height</label><input id="s_h" type="number" step="0.01" value="${h}" oninput="LD.formSizeSync()"></div></div>
  <label class="lb">Quick selection</label><div class="ldchips" id="chips_size">${QSIZES.map(q=>`<button type="button" class="${szOn(q[0],q[1])?'on':''}" data-w="${q[0]}" data-h="${q[1]}" onclick="LD.formSize(${q[0]},${q[1]})">${q[0]}×${q[1]}mm</button>`).join('')}</div><p class="muted ldhint">Jewellery sizes include the real rat-tail: the right tail is shaded and never prints.</p>
  <details class="ds" id="ds_layout"><summary>${I('chev',16)}<span>Layout</span></summary>
  <label class="lb">Labels across</label><div class="ldchips ldchips-s" id="chips_across">${[1,2,3,4].map(v=>`<button type="button" class="${(+T.across||1)===v?'on':''}" data-v="${v}" onclick="LD.formAcross(${v})">${v}</button>`).join('')}</div><select id="s_across" data-mx="chip" hidden tabindex="-1" aria-hidden="true">${[1,2,3,4].map(v=>`<option value="${v}" ${(+T.across||1)===v?'selected':''}>${v}</option>`).join('')}</select>
  <div id="lay_gap" class="${(+T.across||1)>1?'':'hide'}"><label class="lb">Gap between (mm)</label><div class="ldstep" style="max-width:280px"><button type="button" aria-label="Smaller gap" onclick="LD.formGapStep(-0.5)">−</button><b id="lay_gap_v">${(+T.gapMm||0).toFixed(1)} mm</b><button type="button" aria-label="Bigger gap" onclick="LD.formGapStep(0.5)">+</button></div><input id="s_gapMm" type="hidden" value="${+T.gapMm||0}"></div>
  <div class="ldmsg" id="lay_total" style="margin:6px 0">${(()=>{const ac=+T.across||1,gp=+T.gapMm||0,roll=ac*mw+(ac-1)*gp,over=roll>this.printerMaxMm()+.01;return `<span style="color:${over?'var(--bad)':'var(--mut)'}">${ac>1?`${ac} x ${(+mw).toFixed(1)} mm + ${gp.toFixed(1)} mm gap = ${roll.toFixed(1)} mm`:`1 label = ${(+mw).toFixed(1)} mm`}${over?` • Wider than printer (max ${this.printerMaxMm().toFixed(0)} mm)`:""}</span>`})()}</div>
  <label class="lb">Corner shape</label><div class="ldchips ldchips-s" id="chips_lshape"><button type="button" class="${T.shape==='round'?'':'on'}" data-v="rect" onclick="LD.formShape('rect')">Square</button><button type="button" class="${T.shape==='round'?'on':''}" data-v="round" onclick="LD.formShape('round')">Rounded</button></div><select id="s_lshape" data-mx="chip" hidden tabindex="-1" aria-hidden="true"><option value="rect" ${T.shape==='round'?'':'selected'}>Square</option><option value="round" ${T.shape==='round'?'selected':''}>Rounded</option></select>
  <div id="lay_radius" class="${T.shape==='round'?'':'hide'}"><label class="lb">Corner radius</label><div class="ldstep" style="max-width:280px"><button type="button" aria-label="Smaller radius" onclick="LD.formRadiusStep(-0.5)">−</button><b id="lay_radius_v">${(+T.radiusMm||3).toFixed(1)} mm</b><button type="button" aria-label="Bigger radius" onclick="LD.formRadiusStep(0.5)">+</button></div><input id="s_radiusMm" type="hidden" value="${+T.radiusMm||3}"></div>
  </details>
  ${(T.rattail||this.geomFor(mw,mh))?(()=>{const g=T.rattail||this.geomFor(mw,mh),pw=+((T.printArea&&(T.printArea.tailStart||T.printArea.front))||g.printW);return `<details class="ds" id="ds_tail"><summary>${I('chev',16)}<span>Tail</span></summary><label class="lb">Print area (mm)</label><div class="ldstep" style="max-width:280px"><button type="button" aria-label="Smaller print area" onclick="LD.formTail('pw',-0.5)">−</button><b id="tail_pw_v">${pw.toFixed(1)} mm</b><button type="button" aria-label="Bigger print area" onclick="LD.formTail('pw',0.5)">+</button></div><label class="lb">Tail length (mm)</label><div class="ldstep" style="max-width:280px"><button type="button" aria-label="Shorter tail" onclick="LD.formTail('tail',-0.5)">−</button><b id="tail_len_v">${Math.max(0,mw-pw).toFixed(1)} mm</b><button type="button" aria-label="Longer tail" onclick="LD.formTail('tail',0.5)">+</button></div><input id="s_pw" type="hidden" value="${pw}"><div class="ldchips" style="margin-top:6px"><button type="button" onclick="LD.formTailReset(${g.printW})">Reset to default</button></div><p class="muted ldhint">Default print area ${g.printW} mm. The tail is tinted and never prints.</p></details>`})():''}
  <div class="fg"><div><label class="lb">Snap to grid</label><div class="ldchips ldchips-s" id="chips_snap">${snO.map(([a,b])=>`<button type="button" class="${sn===+a?'on':''}" data-v="${a}" onclick="LD.formChip('snap','${a}')">${b}</button>`).join('')}</div><select id="s_snap" data-mx="chip" hidden tabindex="-1" aria-hidden="true">${snO.map(([a,b])=>`<option value="${a}" ${sn===+a?'selected':''}>${b}</option>`).join('')}</select></div><div><label class="lb">Resolution</label><select id="s_dpi" data-mx-theme="1">${O(T.dpi,{203:'203 dpi',300:'300 dpi'})}</select></div></div>
  <details class="ds" id="ds_adv" ontoggle="LD.acc(this)"><summary>${I('chev',16)}<span>Advanced settings</span></summary>
  <label class="lb">Paper type</label>${CH('paper',T.paper,{gap:'Gap labels',cont:'Continuous',black:'Black mark'})}
  <div class="fg"><div><label class="lb">Label gap (mm)</label><input id="s_gap" type="number" step="0.5" value="${T.gap}"></div><div><label class="lb">Print mode</label><select id="s_mode" data-mx-theme="1">${O(T.mode,{auto:'Auto (ESC/POS image)',tsc:'TSC command (TSPL)',zpl:'ZPL command'})}</select></div></div>
  <label class="lb">Print direction</label>${CH('dir',T.dir,{0:'0°',90:'90°',180:'180°',270:'270°'})}<p class="muted ldhint">90° and 270° swap width and height.</p>
  <label class="lb">Paper tearing</label>${CH('tear',T.tear,{off:'Tear off',strip:'Stripping',cut:'Cutting'})}
  <label class="lb">Flip black / white</label>${CH('flip',T.flip?1:0,{0:'No',1:'Yes'})}</details>
  <details class="ds" id="ds_more" ontoggle="LD.acc(this)"><summary>${I('chev',16)}<span>More settings</span></summary>
  <div class="fg"><div><label class="lb">Mirror mode</label>${CH('mir',T.mirror?1:0,{0:'Off',1:'On'})}</div><div><label class="lb">Mirror copy (fold)</label>${CH('mc',T.mirrorCopy?1:0,{0:'Off',1:'On'})}</div></div>
  <p class="muted ldhint">Mirror mode flips the whole print. Mirror copy adds a reflected copy of the front panel on the back panel.</p></details></div>`},
 formAcross(v){v=Math.max(1,Math.min(4,+v||1));const e=$('#s_across');if(e)e.value=String(v);const g=$('#chips_across');if(g)[...g.children].forEach(b=>b.classList.toggle('on',+b.dataset.v===v));const gg=$('#lay_gap');if(gg)gg.classList.toggle('hide',v<2);this.formLayoutSync()},
 formGapStep(d){const e=$('#s_gapMm');if(!e)return;e.value=Math.max(0,Math.min(10,(+e.value||0)+d)).toFixed(1);const b=$('#lay_gap_v');if(b)b.textContent=(+e.value).toFixed(1)+' mm';this.formLayoutSync()},
 formShape(v){v=v==='round'?'round':'rect';const e=$('#s_lshape');if(e)e.value=v;const g=$('#chips_lshape');if(g)[...g.children].forEach(b=>b.classList.toggle('on',b.dataset.v===v));const r=$('#lay_radius');if(r)r.classList.toggle('hide',v!=='round')},
 formRadiusStep(d){const e=$('#s_radiusMm');if(!e)return;e.value=Math.max(0,Math.min(30,(+e.value||0)+d)).toFixed(1);const b=$('#lay_radius_v');if(b)b.textContent=(+e.value).toFixed(1)+' mm'},
 formLayoutSync(){const a=$('#s_across'),g=$('#s_gapMm'),w=$('#s_w'),u=$('#s_unit'),out=$('#lay_total');if(!a||!g||!w)return;const ac=Math.max(1,Math.min(4,+a.value||1)),gap=Math.max(0,Math.min(10,+g.value||0)),mm=(+w.value||0)*(u&&u.value==='in'?25.4:1),roll=ac*mm+(ac-1)*gap;const max=this.printerMaxMm();if(out){const over=roll>max+.01;out.style.color=over?'var(--bad)':'var(--mut)';out.textContent=ac>1?`${ac} x ${(+mm).toFixed(ac===1?0:1)} mm + ${gap.toFixed(1)} mm gap = ${roll.toFixed(1)} mm`:`1 label = ${(+mm).toFixed(1)} mm`;if(over)out.textContent+=` • Wider than printer (max ${max.toFixed(0)} mm)`}},
 printerMaxMm(){try{const d=+(LabelPrint.profile().lpDpi||203),dots=+(Paper.dots()||0);if(dots>0)return dots/d*25.4}catch(e){}return 72},
 formTail(k,d){const w=$('#s_w'),u=$('#s_unit'),pwEl=$('#s_pw');if(!w||!pwEl)return;const mm=(+w.value||0)*(u&&u.value==='in'?25.4:1);let pw=+pwEl.value||0;if(k==='tail'){const tail=Math.max(0,Math.min(mm-10,mm-pw+d));pw=mm-tail}else pw=Math.max(10,Math.min(mm,pw+d));pwEl.value=pw.toFixed(1);const a=$('#tail_pw_v'),b=$('#tail_len_v');if(a)a.textContent=pw.toFixed(1)+' mm';if(b)b.textContent=Math.max(0,mm-pw).toFixed(1)+' mm'},
 formTailReset(pw){const e=$('#s_pw');if(e)e.value=(+pw||0).toFixed(1);const w=$('#s_w'),u=$('#s_unit');const mm=(+((w||{}).value)||0)*(u&&u.value==='in'?25.4:1);const a=$('#tail_pw_v'),b=$('#tail_len_v');if(a)a.textContent=(+pw).toFixed(1)+' mm';if(b)b.textContent=Math.max(0,mm-(+pw)).toFixed(1)+' mm'},
 formChip(k,v){const e=$('#s_'+k);if(e)e.value=String(v);const g=$('#chips_'+k);if(g)[...g.children].forEach(b=>b.classList.toggle('on',b.dataset.v===String(v)))},
 acc(d){if(!d||!d.open)return;$$('#sheet details.ds').forEach(x=>{if(x!==d)x.open=false})},
 formUnit(u){const w=$('#s_w'),h=$('#s_h'),T=this.T;if(!w||!h)return;const cw=+w.value||0,ch=+h.value||0;if(u==='in'&&$('#s_unit').value!=='in'){w.value=(cw/25.4).toFixed(2);h.value=(ch/25.4).toFixed(2)}else if(u==='mm'&&$('#s_unit').value==='in'){w.value=(cw*25.4).toFixed(1);h.value=(ch*25.4).toFixed(1)}$('#s_unit').value=u;const t=document.querySelector('#sheet .seg');if(t)t.innerHTML=`<button type="button" class="${u==='mm'?'on':''}" onclick="LD.formUnit('mm')">mm</button><button type="button" class="${u==='in'?'on':''}" onclick="LD.formUnit('in')">inch</button>`;$$('#sheet .lb').forEach(x=>{if(x.textContent.startsWith('Width ('))x.textContent='Width ('+u+')';if(x.textContent.startsWith('Height ('))x.textContent='Height ('+u+')';if(x.textContent.startsWith('Size ('))x.textContent='Size ('+u+')'});this.formSizeSync()},
 formSize(w,h){const u=$('#s_unit')?$('#s_unit').value:'mm';$('#s_w').value=u==='in'?(w/25.4).toFixed(2):w;$('#s_h').value=u==='in'?(h/25.4).toFixed(2):h;this.formSizeSync()},
 formSizeSync(){const g=$('#chips_size');if(!g)return;const u=$('#s_unit')&&$('#s_unit').value==='in'?25.4:1,w=(+((($('#s_w')||{}).value))||0)*u,h=(+((($('#s_h')||{}).value))||0)*u;[...g.children].forEach(b=>{b.classList.toggle('on',Math.abs(w-(+b.dataset.w))<.2&&Math.abs(h-(+b.dataset.h))<.2)})},
 read(T){const g=k=>{const e=$('#s_'+k);return e?e.value:undefined};T.name=(g('name')||'').trim()||'My label';T.unit=g('unit')||'mm';const u=T.unit==='in'?25.4:1;T.w=Math.max(10,(+g('w')||50)*u);T.h=Math.max(8,(+g('h')||25)*u);T.cat=g('cat')||'food';T.snap=Math.max(0,+g('snap')||0);T.paper=g('paper');T.gap=+g('gap')||0;T.mode=g('mode');T.dir=+g('dir');T.tear=g('tear');T.dpi=+g('dpi');T.flip=g('flip')==='1';T.shape=g('lshape')==='round'?'round':'rect';T.radiusMm=Math.max(0,Math.min(30,+g('radiusMm')||0));T.across=Math.max(1,Math.min(4,+g('across')||1));T.gapMm=Math.max(0,Math.min(10,+g('gapMm')||0));T.mirror=g('mir')==='1';if(g('mc')!==undefined)T.mirrorCopy=g('mc')==='1';T.rattail=this.geomFor(T.w,T.h);const pw=g('pw');if(pw!==undefined&&pw!==''&&T.rattail&&Math.abs(+pw-T.rattail.printW)>=.05){const v=Math.max(10,Math.min(T.w,+pw));T.printArea={fold:v/2,front:v/2,tailStart:v}}else if(T.printArea&&T.rattail)delete T.printArea},
 imgFiles(){return this._imgFiles||(this._imgFiles=[])},
 imgOpts(){if(!this._imgOpts){const rs=this.recentSizes(),t=this.T;this._imgOpts={w:+(t&&t.w)||(rs[0]&&rs[0][0])||50,h:+(t&&t.h)||(rs[0]&&rs[0][1])||25,fit:'fill',mode:'photo',preset:'',rotate:1,copies:1,idx:0,clahe:50,dg:30,sharp:40,algo:'atkinson',clean:0,th:128}}return this._imgOpts},
 imgPick(){const i=document.createElement('input');i.type='file';i.accept='image/*';i.multiple=true;i.onchange=async()=>{const fs=[...(i.files||[])];if(!fs.length)return;let bad=0;for(const f of fs){if(this.imgFiles().length>=50){bad=1;break}if(!/^image\//.test(f.type||'')){bad=2;continue}if(f.size>5242880){bad=3;continue}this.imgFiles().push({file:f,name:f.name||'image.jpg',src:null})}if(bad===1)toast('Max 50 images');else if(bad===2)toast('Some files were not images');else if(bad===3)toast('Some images are over 5 MB');const o=this.imgOpts();o.idx=Math.max(0,Math.min(o.idx||0,this.imgFiles().length-1));this.imgSheet()};i.click()},
 imgSheet(){const fl=this.imgFiles(),o=this.imgOpts(),rs=this.recentSizes(),PRES={Portrait:'portrait',Detail:'detail',Clean:'clean',Halftone:'halftone'};
  openSheet(`<h3>Print image</h3><p class="mut">Print photos as labels. Each image becomes one label; images are processed one at a time.</p>
  <div class="ldmore" style="grid-template-columns:1fr 1fr"><button type="button" onclick="LD.imgPick()">${I('image',20)}<span>Choose images</span></button><button type="button" class="btn o" disabled style="opacity:.55">${I('file',20)}<span>PDF · Coming soon</span></button></div>
  <p class="muted" style="font-size:12px;margin:2px 0 10px">${fl.length?fl.length+' image'+(fl.length===1?'':'s')+' selected · max 50 · 5 MB each':'No images yet · JPG, PNG or WebP · max 50 · 5 MB each'}</p>
  <label class="lb">Label size</label>${rs.length?`<div class="ldchips ldchips-s" style="margin-bottom:8px">${rs.map(x=>`<button type="button" class="${o.w===x[0]&&o.h===x[1]?'on':''}" onclick="LD.imgSizeSet(${x[0]},${x[1]})">${x[0]}×${x[1]} mm</button>`).join('')}</div>`:''}
  <div class="fg"><div><label class="lb">Width (mm)</label><div class="ldstep"><button type="button" onclick="LD.imgStepSize('w',-1)">−</button><b id="img_w_v">${o.w}</b><button type="button" onclick="LD.imgStepSize('w',1)">+</button></div></div><div><label class="lb">Height (mm)</label><div class="ldstep"><button type="button" onclick="LD.imgStepSize('h',-1)">−</button><b id="img_h_v">${o.h}</b><button type="button" onclick="LD.imgStepSize('h',1)">+</button></div></div></div>
  <label class="lb">Fit</label><div class="ldchips" id="img_fit">${[['fill','Fill'],['fit','Fit'],['stretch','Stretch']].map(([v,l])=>`<button type="button" class="${o.fit===v?'on':''}" onclick="LD.imgSet('fit','${v}')">${l}</button>`).join('')}</div>
  <label class="lb">Mode</label><div class="ldchips" id="img_mode">${[['photo','Photo'],['dither','Dither'],['threshold','Threshold']].map(([v,l])=>`<button type="button" class="${o.mode===v?'on':''}" onclick="LD.imgSet('mode','${v}')">${l}</button>`).join('')}</div>
  <label class="lb">Presets</label><div class="ldchips" style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${Object.keys(PRES).map(k=>`<button type="button" class="${o.preset===PRES[k]?'on':''}" onclick="LD.imgSet('preset','${PRES[k]}')">${k}</button>`).join('')}</div>
  <label class="lb">Auto rotate</label><div class="ldchips" id="img_rot"><button type="button" class="${o.rotate?'':'on'}" onclick="LD.imgSet('rotate',0)">Off</button><button type="button" class="${o.rotate?'on':''}" onclick="LD.imgSet('rotate',1)">On</button></div>
  <label class="lb">Preview${fl.length>1?` · ${(o.idx|0)+1} of ${fl.length}`:''}</label><div class="lprev"><canvas id="imgpv"></canvas></div>${fl.length>1?`<div class="acts" style="margin-top:0"><button class="btn o" onclick="LD.imgNav(-1)">Prev</button><button class="btn o" onclick="LD.imgNav(1)">Next</button></div>`:''}
  <label class="lb">Copies</label><div class="ldstep" style="max-width:260px"><button type="button" onclick="LD.imgCopies(-1)">−</button><b id="img_cop_v">${o.copies} ${o.copies===1?'copy':'copies'}</b><button type="button" onclick="LD.imgCopies(1)">+</button></div>
  <div class="acts"><button class="btn b" onclick="LD.imgPrint()" ${fl.length?'':'disabled'}>${I('printer',18)} Print now</button></div>`);this.imgPreview()},
 imgSizeSet(w,h){const o=this.imgOpts();o.w=Math.max(10,Math.min(200,+w||10));o.h=Math.max(8,Math.min(300,+h||8));const a=$('#img_w_v'),b=$('#img_h_v');if(a)a.textContent=o.w;if(b)b.textContent=o.h;this.imgPreview()},
 imgStepSize(k,d){const o=this.imgOpts();o[k]=Math.max(k==='w'?10:8,Math.min(k==='w'?200:300,(+o[k]||0)+d));const b=$(k==='w'?'#img_w_v':'#img_h_v');if(b)b.textContent=o[k];this.imgPreview()},
 imgSet(k,v){const o=this.imgOpts();if(k==='rotate')o.rotate=+v?1:0;else if(k==='mode'){o.mode=v==='photo'?'photo':(v==='dither'?'dither':'threshold');o.preset=''}else if(k==='fit')o.fit=['fill','fit','stretch'].includes(v)?v:'fill';else if(k==='preset'){const P={portrait:{clahe:60,dg:35,sharp:40,algo:'atkinson',clean:1},detail:{clahe:40,dg:25,sharp:70,algo:'floyd',clean:0},clean:{clahe:50,dg:40,sharp:30,algo:'sierra',clean:1},halftone:{clahe:50,dg:20,sharp:30,algo:'halftone',clean:0}}[v];if(P){Object.assign(o,P);o.mode='photo';o.preset=v}}this.imgSheet()},
 imgNav(d){const o=this.imgOpts(),n=this.imgFiles().length;if(!n)return;o.idx=((o.idx|0)+d+n)%n;this.imgSheet()},
 imgCopies(d){const o=this.imgOpts();o.copies=Math.max(1,Math.min(99,(+o.copies||1)+d));const b=$('#img_cop_v');if(b)b.textContent=o.copies+(o.copies===1?' copy':' copies');this.imgPreview()},
 imgRot(src){const cv=document.createElement('canvas');cv.width=src.height;cv.height=src.width;const c=cv.getContext('2d');c.translate(cv.width/2,cv.height/2);c.rotate(Math.PI/2);c.drawImage(src,-src.width/2,-src.height/2);return cv},
 async imgSrc(i){const it=this.imgFiles()[i];if(!it)return null;if(it.src)return it.src;const s=await this.picFile(it.file);if(s)it.src=s;return s},
 async imgMake(i){const it=this.imgFiles()[i];if(!it)return null;let src=await this.imgSrc(i);if(!src)return null;const o=this.imgOpts(),land=src.width>src.height,port=+o.w<+o.h;if(o.rotate&&((land&&port)||(!land&&!port&&src.width<src.height)))src=this.imgRot(src);const base=this.bgFitSrc(src,Math.max(.05,(+o.w||1)/(+o.h||1)),o.fit),e={id:'img',type:'picture',w:+o.w,h:+o.h,mode:o.mode==='photo'?'photo':(o.mode==='dither'?'dither':'threshold'),th:+o.th||128,invert:0,bright:0,contrast:0,sharp:+o.sharp||40,gamma:0,auto:1,adaptive:0,clahe:+o.clahe||0,dg:+o.dg||0,algo:o.algo||'atkinson',clean:+o.clean||0,rot:0,src:null},r=this.picMake(e,base);if(!r)return null;e.src=r.src;return newT({id:'img_'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),name:'Image: '+it.name,w:+o.w,h:+o.h,els:[e],snap:0,cat:'other'})},
 async imgPreview(){const cv=$('#imgpv'),fl=this.imgFiles();if(!cv||!fl.length)return;const T=await this.imgMake(this.imgOpts().idx|0);if(!T)return;const o=this.imgOpts(),s=Math.min(5,300/Math.max(1,T.w),180/Math.max(1,T.h));cv.width=Math.max(1,Math.round(T.w*s));cv.height=Math.max(1,Math.round(T.h*s));const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);this.paint(c,T,s,this.pctx||this.vars,false)},
 imgPrint(){const fl=this.imgFiles();if(!fl.length)return toast('Choose images first');const o=this.imgOpts();this._imgJob={files:fl,opts:{...o},total:fl.length*o.copies};return this.imgRun(0)},
 async imgRun(start){const job=this._imgJob;if(!job)return;const fl=job.files,o=job.opts,total=job.total||fl.length*o.copies;let done=Math.max(0,start|0);this._batchCancel=false;this._batchOpen=false;this._logB='B'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
  const sysMode=(!Native.on&&DB.d.set.conn==='browser'&&printerReady());
  if(!sysMode&&!(await printerOk()))return printerPrompt(()=>this.imgRun(done),'Connect to continue from image '+(Math.floor(done/Math.max(1,o.copies))+1)+'.');
  const cvs=[],lastT=[];let lastI=-1;const sysN={};
  for(let i=Math.floor(done/Math.max(1,o.copies));i<fl.length;i++){if(this._batchCancel)break;const T=await this.imgMake(i);if(!T){done+=o.copies;continue}lastT[0]=T;let imgDone=0;const c0=i===Math.floor(done/Math.max(1,o.copies))?done%o.copies:0;
   for(let c=c0;c<o.copies;c++){if(this._batchCancel)break;
    if(!sysMode&&!printerReady()){this._batchOpen=false;return printerPrompt(()=>this.imgRun(done),'Connect to continue from image '+(i+1)+'.')}
    const cv=await this.bitmap(T,{},LabelPrint.profile(T).lpDpi);
    if(sysMode){cvs.push(cv);sysN[i]=(sysN[i]||0)+1}
    else{const bytes=LabelPrint.bytes(T,this.bits(this.fitCv(cv)),1);try{await Thermal.send(bytes)}catch(e){if(!printerReady()){this._batchOpen=false;return printerPrompt(()=>this.imgRun(done),'Connect to continue from image '+(i+1)+'.')}toast('Printer problem ('+(e.message||e)+')');this._batchOpen=false;closeAll();return}}
    done++;imgDone++;this.batchSheet(done,total,false);const dl=LabelPrint.profile(T).lpDelay;if(dl>0)await new Promise(r=>setTimeout(r,dl))}
   if(imgDone>0&&!sysMode)this.imgLogOne(i,imgDone,T);lastI=i;if(i!==o.idx&&fl[i])fl[i].src=null}
  this._batchOpen=false;closeAll();
  if(sysMode&&cvs.length){try{this.sysPrintList(lastT[0]||await this.imgMake(0),cvs);toast(cvs.length+' image label(s) sent to system print')}catch(e){toast('Print failed: '+(e.message||e))}
   Object.keys(sysN).forEach(k=>this.imgLogOne(+k,sysN[k],lastT[0]))}
  else toast(this._batchCancel?done+' of '+total+' image label(s) printed':done+' image label(s) printed');
  this._imgJob=null},
 imgLogOne(i,copies,T){const it=this.imgFiles()[i];if(!it||!T)return;try{const o=this.getStore(),a=Array.isArray(o.printLog)?o.printLog:[],now=new Date().toISOString();a.push({id:(typeof uid==='function'?uid():'e'+Date.now()),ts:now,labelId:'',name:'Image: '+it.name,size:this.sizeText(T),copies:Math.max(1,+copies||1),values:{},batch:this._logB||''});o.printLog=a.slice(-5000);this.saveStore(o)}catch(e){}},
 newSheet(){const rs=this.recentSizes();openSheet(`<h3>New label</h3>${rs.length?`<label class="lb">Recent sizes</label><div class="ldchips ldchips-s" style="margin-bottom:10px">${rs.map(x=>`<button type="button" data-w="${x[0]}" data-h="${x[1]}" onclick="LD.formSize(this.dataset.w,this.dataset.h)">${x[0]}×${x[1]} mm</button>`).join('')}</div>`:''}${this.form(newT())}<div class="ldnewacts"><button class="btn b" onclick="LD.create()">${I('plus',18)} Create label</button></div>`)},
 create(){const T=newT();this.read(T);this.rememberSize(T.w,T.h);this.T=T;closeAll();this.open()},
 setSheet(){openSheet(`<h3>Label settings</h3>${this.form(this.T)}<div class="ldnewacts"><button class="btn b" onclick="LD.setApply()">Apply</button></div>`)},
 setApply(){this.read(this.T);this.snapOn=+this.T.snap>0;this._lastSnap=+this.T.snap>0?+this.T.snap:1;this.push();closeAll();this.head();this.fit();this.draw()},
 paSheet(){if(!this.T)return;const A=this.getPrintArea(this.T);if(!A.rat)return toast('Print area is only for rat-tail labels');this.push();this._pa={fold:A.fold,tailStart:A.tailStart,top:A.top,bottom:A.bottom};
  const row=(k,label,v,step)=>{const n=v=>String(Math.round(v*10)/10);return `<div class="ldparow"><label>${label}</label><div class="ldpas"><button type="button" onclick="LD.paStep('${k}',-${step})">−</button><input id="pa_${k}" type="number" step="${step}" value="${n(v)}" onchange="LD.paInput('${k}',this.value)"><button type="button" onclick="LD.paStep('${k}',${step})">+</button><small>mm</small></div></div>`};
  openSheet(`${this.sheetDone('closeAll()')}<h3>Print area</h3><p class="mut" style="margin:4px 0 10px;font-size:12.5px;line-height:1.45">Adjust the fold, panels, tail and safe margins. The shipped values stay as the default and can be restored.</p><div class="ldpa"><canvas id="ldpac"></canvas></div><div class="ldpaf">${row('fold','Fold position',A.fold,.5)}${row('front','Front panel width',A.front,.5)}${row('back','Back panel width',A.back,.5)}${row('tailStart','Tail start',A.tailStart,.5)}${row('top','Top margin',A.top,.25)}${row('bottom','Bottom margin',A.bottom,.25)}</div><p class="ldpaerr" id="ldpaerr"></p><div class="acts"><button class="btn o" onclick="LD.paReset()">Reset to default</button></div>`,'bottom');this.paDraw()},
 paSync(){const p=this._pa;if(!p)return;const set=(k,v)=>{const e=$('#pa_'+k);if(e)e.value=String(Math.round(v*10)/10)};set('fold',p.fold);set('front',p.fold);set('back',p.tailStart-p.fold);set('tailStart',p.tailStart);set('top',p.top);set('bottom',p.bottom)},
 paTry(p){const T=this.T,w=+T.w,h=+T.h,e=$('#ldpaerr');let msg='';if(p.fold<1||p.fold>w-1)msg='Fold position must stay inside the label.';else if(p.tailStart<p.fold+1||p.tailStart>w)msg='Tail start must sit between the fold and the right edge.';else if(p.top<0||p.bottom<0||p.top+p.bottom>h-1)msg='Top and bottom margins overlap.';if(e)e.textContent=msg;if(msg)return false;this._pa=p;T.printArea={fold:+p.fold.toFixed(2),front:+p.fold.toFixed(2),back:+(p.tailStart-p.fold).toFixed(2),tailStart:+p.tailStart.toFixed(2),top:+p.top.toFixed(2),bottom:+p.bottom.toFixed(2)};this.paSync();this.draw();this.paDraw();return true},
 paStep(k,d){if(!this._pa)return;const p={...this._pa};if(k==='fold'||k==='front')p.fold=+(p.fold+d).toFixed(2);else if(k==='back')p.tailStart=+(p.tailStart+d).toFixed(2);else if(k==='tailStart')p.tailStart=+(p.tailStart+d).toFixed(2);else p[k]=+((p[k]||0)+d).toFixed(2);this.paTry(p)},
 paInput(k,v){if(!this._pa)return;const n=+v||0,p={...this._pa};if(k==='fold'||k==='front')p.fold=n;else if(k==='back')p.tailStart=+(p.fold+n).toFixed(2);else if(k==='tailStart')p.tailStart=n;else p[k]=n;this.paTry(p)},
 paReset(){this._pa={...this.printAreaDefault(this.T)};this.T.printArea=null;const e=$('#ldpaerr');if(e)e.textContent='';this.paSync();this.draw();this.paDraw();toast('Print area reset to default')},
 paDraw(){const cv=$('#ldpac'),T=this.T;if(!cv||!T)return;const d=window.devicePixelRatio||1,maxW=Math.max(140,Math.min(300,(cv.parentElement&&cv.parentElement.clientWidth||300)-8)),s=Math.min(5,maxW/Math.max(1,T.w)),w=Math.max(1,Math.round(T.w*s)),h=Math.max(1,Math.round(T.h*s));cv.width=Math.round(w*d);cv.height=Math.round(h*d);cv.style.width=w+'px';cv.style.height=h+'px';const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);c.fillStyle='#fff';c.fillRect(0,0,w,h);this.render(c,T,s,this.pctx||this.vars,{label:true,grid:false,sel:false,shape:true,unit:1,mc:T.mirrorCopy?'solid':'off'})},
 legendSheet(){openSheet(`<h3>Label legend</h3><p class="mut" style="margin:4px 0 12px;font-size:12.5px">What the marks on this rat-tail label mean.</p><div class="ldleg"><div><i class="ldsw ok"></i><span><b>Print area</b><small>White panels where objects print.</small></span></div><div><i class="ldsw fold"></i><span><b>Fold</b><small>The dashed line between the front and back panels.</small></span></div><div><i class="ldsw tail"></i><span><b>No-print tail</b><small>Grey tail; nothing prints there.</small></span></div></div><button class="btn b w" onclick="closeAll()">Got it</button>`,'bottom')},
 save(){if(!this.T)return;if(this.hook)return this.hook(JSON.parse(JSON.stringify(this.T)));const D=DB.d,i=D.labels.findIndex(x=>x.id===this.T.id),c=JSON.parse(JSON.stringify(this.T));if(!c.cat)c.cat='food';c.updated=Date.now();if(!c.created)c.created=c.updated;this.rememberSize(c.w,c.h);i>=0?D.labels[i]=c:D.labels.push(c);DB.save();toast('Label saved');this.push()},
 /* ---------- layouts ---------- */
 layouts(){const L=[['pbp','Name + barcode + price'],['pqp','Name + QR + price'],['bar','Barcode only'],['qrt','QR + text'],['big','Big price tag'],['jtag','Jewellery tag (text left, barcode right)'],['table','Nutrition / custom table']];openSheet(`<h3>Layouts</h3><p class="mut">Replaces the items on this label</p>${L.map(l=>`<div class="ar" onclick="LD.lay('${l[0]}')"><span class="ai">${I('layout',20)}</span><span class="at"><b>${l[1]}</b></span>${I('right',18)}</div>`).join('')}`)},
 build(k,T){const w=T.w,h=T.h,m=1.5,t=(x,y,ww,hh,tx,fs,o={})=>({type:'text',x,y,w:ww,h:hh,text:tx,fs,b:0,i:0,u:0,al:'l',font:'sans',inv:0,fit:1,...o}),
  bc=(x,y,ww,hh)=>({type:'barcode',x,y,w:ww,h:hh,text:'{code}',sym:'code128',show:1,set:'auto'}),qr=(x,y,z)=>({type:'qr',x,y,w:z,h:z,text:'{code}'});let E=[];const fs=Math.max(2,Math.min(h/6,4)),wide=w>=h*1.6;
  if(k==='pbp')E=wide?[t(m,m,w*.6,fs*1.6,'{name}',fs,{b:1}),bc(m,m+fs*1.7,w*.6,h-fs*1.7-m*2),t(w*.62,h/2-fs,w*.36-m,fs*2.4,'{price}',fs*1.9,{b:1,al:'r'})]:[t(m,m,w-m*2,fs*1.8,'{name}',fs,{b:1,al:'c'}),bc(m,m+fs*1.9,w-m*2,(h-fs*3.8-m*2)*.7),t(m,h-fs*2-m,w-m*2,fs*1.8,'{price}',fs*1.5,{b:1,al:'c'})];
  if(k==='pqp'){const z=Math.min(h-m*2,w*.4);E=[qr(m,(h-z)/2,z),t(z+m*2,m,w-z-m*3,fs*2.4,'{name}',fs,{b:1}),t(z+m*2,h-fs*2.6-m,w-z-m*3,fs*2.2,'{price}',fs*1.7,{b:1})]}
  if(k==='bar')E=[bc(m,m,w-m*2,h-m*2)];if(k==='qrt'){const z=Math.min(h-m*2,w*.45);E=[qr(m,(h-z)/2,z),t(z+m*2,m,w-z-m*3,h-m*2,'{name}\n{price}\n{code}',fs,{b:1})]}
  if(k==='big')E=[t(m,m,w-m*2,fs*1.6,'{name}',fs,{al:'c'}),t(m,m+fs*1.7,w-m*2,h-fs*1.7-m*2,'{price}',Math.min(h*.45,w*.22),{b:1,al:'c'})];
  if(k==='jtag')E=[t(m,m,w*.36,h-m*2,'{name}\n{price}',Math.max(1.8,Math.min(h/4.2,3)),{b:1}),bc(w*.64,m,w*.34,h-m*2)];
  if(k==='table')E=[t(m,m,w-m*2,fs*1.8,'{name}',fs,{b:1}),{type:'table',x:m,y:m+fs*2,w:w-m*2,h:h-m*2-fs*2,rows:[['Nutrition','Per 100g'],['Energy','450 kcal'],['Protein','12 g'],['Fat','18 g']],header:1,grid:1,fs:Math.max(1.4,fs*.7),al:'l',sw:.18}];
  E.forEach(e=>e.id=uid());return E},
 async lay(k){this.T.els=this.build(k,this.T);this.sel=[];closeAll();await this.prep(this.T,this.pctx);this.push();this.tools();this.draw()},
 /* ---------- paid presets ---------- */
 presets(){if(this._presets)return this._presets;this._presets=this.premiumPresets();return this._presets},
 preset(id){return this.presets().find(p=>p.id===id)},
 premiumPresets(){if(this._prem)return this._prem;
  const r=n=>Math.round((+n||0)*100)/100;
  const TX=(x,y,w,text,fs,o)=>Object.assign({type:'text',x:r(x),y:r(y),w:r(w),h:r(fs*1.2),text,fs:r(fs),b:0,i:0,u:0,al:'l',font:'sans',inv:0,fit:1},o||{});
  const LN=(x,y,w,o)=>Object.assign({type:'line',x:r(x),y:r(y),w:r(w),h:.16,sw:.14,dash:0},o||{});
  const BR=(x,y,w,h,sw,rad)=>({type:'border',x:r(x),y:r(y),w:r(w),h:r(h),sw:sw||.3,r:rad===undefined?.5:rad});
  const FR=(x,y,w,h)=>{const l=Math.min(5,Math.min(w,h)*.3),t=.3,X=r(x+w-.16),Y=r(y+h-.16),seg=(x1,y1,x2,y2)=>{const vt=Math.abs(y2-y1)>Math.abs(x2-x1);return{type:'line',x:r(x1),y:r(y1),w:vt?.16:r(Math.abs(x2-x1)),h:vt?r(Math.abs(y2-y1)):.16,sw:t,dash:0,...(vt?{vert:1}:{})}};return[seg(x,y,x+l,y),seg(x,y,x,y+l),seg(X-l,y,X,y),seg(X,y,X,y+l),seg(x,Y-l,x,Y),seg(x,Y,x+l,Y),seg(X-l,Y,X,Y),seg(X,Y-l,X,Y)]};
  const SF=(x,y,w,h)=>FR(x,y,w,h);
  const IC=(x,y,s,name)=>({type:'icon',x:r(x),y:r(y),w:r(s),h:r(s),icon:name,color:'black',rot:0});
  const BC=(x,y,w,h,text,o)=>Object.assign({type:'barcode',x:r(x),y:r(y),w:r(w),h:r(h),text:text||'{{code}}',sym:'code128',show:1,set:'auto',fs:Math.max(1.95,Math.min(2.6,+h*.3))},o||{});
  const QR=(x,y,s,text)=>Object.assign({type:'qr',x:r(x),y:r(y),w:r(s),h:r(s),text:text||'{{code}}',ec:'M',qz:2});
  const TB=(x,y,w,h,rows,o)=>[Object.assign({type:'table',x:r(x),y:r(y),w:r(w),h:r(h),rows,header:0,grid:1,fs:1.95,al:'l',sw:.16},o||{})];
  const GD=(cx,cy,span,icon)=>{const s=4.2,g=.9;return [LN(cx-span/2,cy,span/2-s/2-g,{lp:'double',sw:.13}),LN(cx+s/2+g,cy,span/2-s/2-g,{lp:'double',sw:.13}),IC(cx-s/2,cy-s/2,s,icon||'gem')]};
  const BAND=(x,y,w,h,text,fs)=>{const ty=r(y+(h-fs)/2);return [{type:'shape',x:r(x),y:r(y),w:r(w),h:r(h),kind:'rect',fill:'black',sw:0},TX(x,ty,w,text,fs,{b:1,al:'c',inv:1})]};
  const sh=(e,dx)=>{const c=Object.assign({},e);c.x=r((+e.x||0)+dx);return c};
  const mk=o=>{(o.els||[]).forEach(e=>{if(!e.id)e.id=uid()});return o};
  const rt=(id,name,w,h,L,R,meta)=>{const g=this.geomFor(w,h),F=g.printW/2;return mk(Object.assign({id,name,w,h,cat:'jewellery',isPaid:true,preset:true,mode:'auto',paper:'gap',gap:3,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',rattail:g,els:[...FR(1.5,1.5,F-3,h-3),...L.map(e=>sh(e,0)),...FR(F+1.5,1.5,F-3,h-3),...R.map(e=>sh(e,F))]},meta||{}))};
  const out=[
   rt('prem_rat_100x15_classic','Jewellery Rat-tail Classic 100×15mm',100,15,
    [TX(1.7,1.65,24.1,'{{#shop}}',2.4,{b:1,al:'c'}),LN(3.1,4.6,21.3,{lp:'double',sw:.14}),TX(1.7,4.9,24.1,'{{purity}}',4.6,{b:1,al:'c'}),TX(1.7,10.9,24.1,'G {{gross}}',1.95,{al:'c'})],
    [TX(1.7,1.65,24.1,'Gold Ring',2.4,{b:1,al:'c',ask:{name:'Item',type:'text'}}),LN(3.1,4.6,21.3,{lp:'double',sw:.14}),TX(1.7,4.9,24.1,'{{price}}',4.6,{b:1,al:'c',ask:{name:'Price',type:'text'}}),TX(1.7,10.9,24.1,'{{code}}',1.95,{al:'c',ask:{name:'Code',type:'code'}})],
    {best:'Everyday gold, diamond and silver price tags',included:'Ask fields, purity, weight, code',what:['Ask fields for price and code','Purity and gross weight slots','Bold price with clean spacing']}),
   rt('prem_rat_100x15_qr','Jewellery Rat-tail with QR 100×15mm',100,15,
    [TX(1.7,1.65,24.1,'{{#shop}}',1.95,{b:1,al:'c'}),LN(3.1,4.6,21.3,{lp:'double',sw:.14}),TX(1.7,4.9,24.1,'{{gross}}',4.6,{b:1,al:'c',ask:{name:'Weight',type:'text'}}),TX(1.7,10.9,24.1,'{{purity}}',1.95,{al:'c'}),LN(3.1,12.9,21.3,{lp:'rail',sw:.1})],
    [QR(13.6,1.5,12,'{{code}}'),TX(1.7,1.7,10.2,'Rs',1.95),TX(1.7,4.1,10.2,'12,500',3.2,{b:1,ask:{name:'Price',type:'text'}}),TX(1.7,8.1,10.2,'{{purity}}',1.95),TX(1.7,10.5,10.2,'{{code}}',1.95,{ask:{name:'Code',type:'code'}}),LN(1.7,12.9,10.2,{lp:'rail',sw:.1})],
    {best:'Jewellery tags with a scan-to-verify QR',included:'Ask fields, QR code, purity, weight',what:['12 mm QR code slot','Ask fields for weight and price','Purity, code and shop name']}),
   rt('prem_rat_92x12_slim','Jewellery Slim Rat-tail 92×12mm',92,12,
    [TX(1.7,1.6,15.4,'{{purity}}',3.4,{b:1,al:'c'}),TX(1.7,6.2,15.4,'{{gross}}',1.95,{al:'c',ask:{name:'Weight',type:'text'}}),LN(1.7,9.1,15.4,{lp:'rail',sw:.1})],
    [TX(1.7,1.55,15.4,'{{#shop}}',1.95,{b:1,al:'c'}),TX(1.7,3.9,15.4,'{{price}}',3.3,{b:1,al:'c',ask:{name:'Price',type:'text'}}),TX(1.7,7.95,15.4,'{{code}}',1.95,{al:'c',ask:{name:'Code',type:'code'}})],
    {best:'Narrow 12 mm jewellery strips',included:'Ask fields, price, purity, code',what:['Fits 12 mm strips','Price and purity hierarchy','Ask fields for price and code']}),
   rt('prem_rat_90x12_weight','Jewellery Weight and Purity 90×12mm',90,12,
    [TX(1.7,1.6,24.1,'{{gross}}',4.2,{b:1,al:'c',ask:{name:'Weight',type:'text'}}),TX(1.7,6.85,24.1,'{{purity}}',2.6,{al:'c'}),LN(1.7,10.05,24.1,{lp:'rail',sw:.1})],
    [TX(1.7,1.6,24.1,'Gold Ring',2.6,{b:1,al:'c',ask:{name:'Item',type:'text'}}),TX(1.7,4.9,24.1,'{{huid}}',1.95,{al:'c',ask:{name:'HUID',type:'text'}}),TX(1.7,7.3,24.1,'{{code}}',1.95,{al:'c',ask:{name:'Code',type:'code'}})],
    {best:'Weight-first tags for gold and bullion',included:'Ask fields, gross weight, HUID',what:['Large gross weight','Purity and HUID line','Ask fields for weight and HUID']}),
   rt('prem_rat_90x15_price','Jewellery Price Hero 90×15mm',90,15,
    [TX(1.7,1.6,24.1,'{{#shop}}',2.2,{b:1,al:'c'}),TX(1.7,4.35,24.1,'{{purity}}',2.4,{b:1,al:'c'}),TX(1.7,7.35,24.1,'{{gross}}',5,{b:1,al:'c',ask:{name:'Weight',type:'text'}})],
    [TX(1.7,1.6,24.1,'Gold Ring',2.4,{b:1,al:'c',ask:{name:'Item',type:'text'}}),TX(1.7,4.6,24.1,'{{price}}',5,{b:1,al:'c',ask:{name:'Price',type:'text'}}),TX(1.7,11,24.1,'{{code}}',1.95,{al:'c',ask:{name:'Code',type:'code'}})],
    {best:'High-value pieces that need a bold price',included:'Ask fields, large price, purity',what:['Bold price and weight','Purity and code lines','Clean double-rule frame']}),
   mk({id:'prem_gold_weight_table',name:'Gold Weight Table 50×25mm',w:50,h:25,cat:'jewellery',isPaid:true,preset:true,mode:'auto',paper:'gap',gap:3,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',
    best:'Gold and bullion tags with weight details',included:'Weight table, purity, HUID, shop',what:['Three-row weight table','Purity and HUID values','Shop name header band'],
    els:[...FR(1.5,1.5,47,22),...BAND(1.8,1.8,46.4,5,'{{#shop}}',2.6),...GD(25,9,20,'gem'),...TB(2,11.5,46,8.9,[['Gross','{{gross}}'],['Purity','{{purity}}'],['HUID','{{huid}}']]),TX(1.8,20.7,46.4,'{{code}}',1.95,{al:'c',ask:{name:'Code',type:'code'}})]}),
   mk({id:'prem_huid_hallmark',name:'HUID Hallmark Tag 40×25mm',w:40,h:25,cat:'jewellery',isPaid:true,preset:true,mode:'auto',paper:'gap',gap:3,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',
    best:'Hallmarked gold and HUID compliance tags',included:'HUID box, purity, shop, ring motif',what:['Outlined HUID box','Purity line and shop band','Ring motif divider'],
    els:[...FR(1.5,1.5,37,22),...BAND(1.8,1.8,36.4,5,'{{#shop}}',2.4),...GD(20,9,18,'ring'),BR(3.2,11.7,33.6,7.9,.32,.4),TX(3.2,12.1,33.6,'HUID',1.95,{b:1,al:'c'}),TX(3.2,14.7,33.6,'{{huid}}',4,{b:1,al:'c',ask:{name:'HUID',type:'text'}}),TX(1.8,20,36.4,'{{purity}}',1.95,{al:'c'})]}),
   mk({id:'prem_price_barcode',name:'Price and Barcode Premium 50×25mm',w:50,h:25,cat:'jewellery',isPaid:true,preset:true,mode:'auto',paper:'gap',gap:3,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',
    best:'Premium showroom price tags with scanning',included:'Ask fields, large price, barcode',what:['Large price hierarchy','Full-width barcode','Ask fields for price and code'],
    els:[...FR(1.5,1.5,47,22),...BAND(1.8,1.8,46.4,5,'{{#shop}}',2.6),LN(3,7.1,44,{lp:'double',sw:.13}),TX(1.8,7.4,46.4,'Gold Ring',2.4,{b:1,al:'c',ask:{name:'Item',type:'text'}}),TX(1.8,10.5,46.4,'{{price}}',7,{b:1,al:'c',ask:{name:'Price',type:'text'}}),BC(2,19.2,46,3.8,'{{code}}',{show:1,fs:1.95,ask:{name:'Code',type:'code'}})]}),
   mk({id:'prem_gem_details',name:'Diamond and Gem Details 50×25mm',w:50,h:25,cat:'jewellery',isPaid:true,preset:true,mode:'auto',paper:'gap',gap:3,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',
    best:'Diamond, gem and certified stone tags',included:'Gem table, diamond motif, code',what:['Carat and clarity table','Diamond motif divider','Code line for stock'],
    els:[...FR(1.5,1.5,47,22),...BAND(1.8,1.8,46.4,5,'{{#shop}}',2.6),TX(1.8,6.9,46.4,'Diamond Ring',2.4,{b:1,al:'c',ask:{name:'Item',type:'text'}}),...GD(25,12,22,'diamond'),...TB(2,14.2,46,5.4,[['Carat','0.52 ct'],['Clarity','VS1']]),TX(1.8,19.8,46.4,'{{code}}',1.95,{al:'c',ask:{name:'Code',type:'code'}})]}),
   mk({id:'prem_silver_light',name:'Silver Light Tag 50×25mm',w:50,h:25,cat:'jewellery',isPaid:true,preset:true,mode:'auto',paper:'gap',gap:3,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',
    best:'Silver, platinum and lightweight jewellery',included:'Minimal frame, ring motif, weight',what:['Light single-rule frame','Ring motif divider','Weight and code lines'],
    els:[...SF(1.5,1.5,47,22),TX(1.8,2.2,46.4,'{{#shop}}',1.95,{b:1,al:'c'}),...GD(25,7.4,20,'ring'),TX(1.8,9.9,46.4,'SILVER 925',3,{b:1,al:'c'}),TX(1.8,13.8,46.4,'{{gross}}',5.2,{b:1,al:'c',ask:{name:'Weight',type:'text'}}),TX(1.8,20.3,46.4,'{{code}}',1.95,{al:'c',ask:{name:'Code',type:'code'}})]}),
   mk({id:'prem_garment_hang',name:'Garment Hang Tag 50×25mm',w:50,h:25,cat:'garment',isPaid:true,preset:true,mode:'auto',paper:'gap',gap:3,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',
    best:'Clothing, saree and boutique hang tags',included:'Ask fields, MRP, barcode, shop',what:['Bold MRP space','Full-width barcode','Ask fields for price and code'],
    els:[...FR(1.5,1.5,47,22),...BAND(1.8,1.8,46.4,5,'{{#shop}}',2.6),TX(1.8,7.2,46.4,'Cotton Shirt',2.6,{b:1,al:'c',ask:{name:'Item',type:'text'}}),TX(1.8,10.8,46.4,'{{price}}',5.8,{b:1,al:'c',ask:{name:'Price',type:'text'}}),BC(2,19.6,46,3.6,'{{code}}',{show:1,fs:1.95,ask:{name:'Code',type:'code'}})]}),
   mk({id:'prem_courier_100x150',name:'Premium Courier 100×150mm',w:100,h:150,cat:'shipping',isPaid:true,preset:true,mode:'auto',paper:'gap',gap:3,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',
    best:'Courier, e-commerce and COD parcels',included:'To/From, QR, order barcode, COD box',what:['To and From blocks','Order barcode and QR','COD and date boxes'],
    els:[...FR(1.5,1.5,97,147),...BAND(1.8,1.8,96.4,13,'{{#shop}}',5),TX(1.8,16.4,96.4,'PRIORITY COURIER',2.8,{b:1,al:'c'}),TX(5,22,55,'TO',2.8,{b:1}),TX(5,26,55,'Ravi Kumar',5,{b:1,ask:{name:'Customer',type:'text'}}),TX(5,33,55,'12 MG Road\nBengaluru 560001\nPh: 98765 43210',2.8,{h:12}),QR(80,22,14,'{{order}}'),TX(76,37,20,'Scan to track',1.95,{al:'c'}),LN(4,49,92,{lp:'double',sw:.16}),TX(5,51,55,'FROM',2.8,{b:1}),TX(5,55,55,'{{seller}}',2.8,{h:16}),TX(5,76,60,'ORDER ID',2.8,{b:1}),TX(5,80,60,'{{order}}',5,{b:1}),BC(5,88,60,16,'{{order}}',{show:1,fs:2.4,ask:{name:'Code',type:'code'}}),BR(68,86,27,24,.4,1),TX(68,88.5,27,'COD',2.8,{b:1,al:'c'}),TX(68,93,27,'{{cod}}',5,{b:1,al:'c'}),TX(68,100.5,27,'Collect on delivery',1.95,{al:'c'}),TX(4,128,92,'{{#gstin}}',1.95),TX(4,132,92,'{{date}}',2.8,{ask:{name:'Date',type:'date'}}),TX(4,140,92,'Thank you for your order',1.95,{al:'c'})]}),
   mk({id:'prem_retail_mrp',name:'Retail MRP and Barcode 50×25mm',w:50,h:25,cat:'retail',isPaid:true,preset:true,mode:'auto',paper:'gap',gap:3,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',
    best:'Retail shelves, stock and product tags',included:'Ask fields, MRP, barcode, shop',what:['MRP with large price','Full-width barcode','Tax-inclusive note'],
    els:[...FR(1.5,1.5,47,22),...BAND(1.8,1.8,46.4,5,'{{#shop}}',2.6),TX(1.8,6.9,46.4,'Cotton Kurta',2.6,{b:1,al:'c',ask:{name:'Item',type:'text'}}),TX(1.8,10.2,46.4,'MRP {{price}}',5.2,{b:1,al:'c',ask:{name:'Price',type:'text'}}),TX(1.8,16.9,46.4,'Incl. of all taxes',1.95,{al:'c'}),BC(2,19.4,46,3.6,'{{code}}',{show:1,fs:1.95,ask:{name:'Code',type:'code'}})]}),
   mk({id:'prem_repair_return',name:'Repair and Return Tag 40×30mm',w:40,h:30,cat:'retail',isPaid:true,preset:true,mode:'auto',paper:'gap',gap:3,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',
    best:'Jewellery repair intake and customer return',included:'Customer, date, item, barcode',what:['Customer and date lines','Item and code slots','Repair / return heading'],
    els:[...FR(1.5,1.5,37,27),...BAND(1.8,1.8,36.4,5.2,'{{#shop}}',2.6),TX(1.8,7.6,36.4,'REPAIR / RETURN',2.6,{b:1,al:'c'}),TX(1.8,10.9,36.4,'Gold Ring',2.6,{al:'c',ask:{name:'Item',type:'text'}}),TX(1.8,14.3,36.4,'Customer',1.95),TX(1.8,16.9,36.4,'Ravi Kumar',3.4,{b:1,al:'c',ask:{name:'Customer',type:'text'}}),TX(1.8,21.3,36.4,'{{date}}',2.6,{al:'c',ask:{name:'Date',type:'date'}}),BC(2,24.6,36,3.6,'{{code}}',{show:1,fs:1.95,ask:{name:'Code',type:'code'}})]})
  ];
  out.forEach(p=>{p.tplSample=1});
  this._prem=out;return out},
 jewelPreset(w,h){const g=this.geomFor(w,h)||{printW:w,fold:w/2,tail:0},F=g.printW/2,pad=Math.max(.3,h*.035),y=pad,ih=h-pad*2,inner=Math.max(4,F-pad*1.7),fs=Math.max(1,h*.16),sm=Math.max(.82,h*.108),E=[];
  const bx=(x,ww)=>({type:'border',x:+(x).toFixed(2),y:+pad.toFixed(2),w:+ww.toFixed(2),h:+ih.toFixed(2),sw:.2,r:.32});
  E.push(bx(pad*.35,F-pad*.7),bx(F+pad*.35,F-pad*.7));
  const tx=(x,ww,ty,hh,text,f,o={})=>({type:'text',x:+(x).toFixed(2),y:+(ty).toFixed(2),w:+ww.toFixed(2),h:+hh.toFixed(2),text,fs:+f.toFixed(2),b:1,al:'c',fit:1,...o});
  const lx=F/2-inner/2,rx=F+(F-inner)/2;
  E.push(tx(lx,inner,y+ih*.03,ih*.21,'{shop}',fs*.86));
  E.push({type:'line',x:+(F/2-inner*.42).toFixed(2),y:+(y+ih*.27).toFixed(2),w:+ (inner*.84).toFixed(2),h:.15,sw:.14,dash:1});
  E.push(tx(lx,inner,y+ih*.30,ih*.23,'{purity}',fs*1.05));
  E.push(tx(lx,inner,y+ih*.55,ih*.18,'HUID {huid}',sm*.88));
  E.push(tx(lx,inner,y+ih*.73,ih*.25,'G {gross}\nN {net}',sm*.86));
  E.push(tx(rx,inner,y+ih*.02,ih*.22,'{name}',fs*.82));
  E.push(tx(rx,inner,y+ih*.25,ih*.27,'{price}',fs*1.08));
  E.push({type:'barcode',x:+(rx).toFixed(2),y:+(y+ih*.55).toFixed(2),w:+inner.toFixed(2),h:+(ih*.23).toFixed(2),text:'{code}',sym:'code128',show:0,set:'auto',fs:sm});
  E.push(tx(rx,inner,y+ih*.80,ih*.18,'{code}',sm*.8,{b:0}));
  E.forEach(e=>e.id=uid());return{id:'preset_jewel_'+w+'x'+h,name:'Jewellery Rat-tail '+w+'×'+h+'mm',w,h,cat:'jewellery',isPaid:true,preset:true,mode:'auto',paper:'gap',gap:3,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',rattail:g,els:E}},
 garmentPreset(w,h){const E=[{type:'border',x:.5,y:.5,w:w-1,h:h-1,sw:.28,r:.6},
  {type:'text',x:2,y:1.6,w:w-15,h:5.4,text:'{brand}',fs:4,b:1,al:'c',fit:1},
  {type:'text',x:2,y:7.1,w:w-15,h:4,text:'{name}',fs:2.5,al:'c',fit:1},
  {type:'text',x:2,y:11.6,w:23,h:4,text:'SIZE {size}',fs:2.5,b:1,al:'l',fit:1},
  {type:'text',x:25,y:11.6,w:23,h:4,text:'ART {article}',fs:2,al:'r',fit:1},
  {type:'line',x:2,y:16.2,w:w-4,h:1,sw:.22,dash:0},
  {type:'text',x:2,y:17.2,w:12,h:3,text:'MRP',fs:2.2,b:1,al:'l'},
  {type:'text',x:13,y:16.6,w:w-15,h:8,text:'{mrp}',fs:6.2,b:1,al:'r',fit:1},
  {type:'text',x:2,y:25.2,w:w-4,h:3,text:'Mfg {mfg}',fs:1.9,al:'l'},
  {type:'barcode',x:2,y:29.5,w:w-4,h:14,text:'{ean}',sym:'ean13',show:1,fs:2},
  {type:'text',x:2,y:44.6,w:w-4,h:2.6,text:'EAN-13 • Scan at billing',fs:1.5,al:'c'},
  {type:'qr',x:w-13,y:1.2,w:11,h:11,text:'{code}'}];
  E.forEach(e=>e.id=uid());return{id:'preset_garment_50x50',name:'Garment / Apparel MRP 50×50mm',w,h,cat:'garments',isPaid:true,preset:true,mode:'auto',paper:'gap',gap:3,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',els:E}},
 retailPreset(w,h){const E=[{type:'border',x:.4,y:.4,w:w-.8,h:h-.8,sw:.25,r:.4},
  {type:'text',x:1.4,y:1,w:24,h:4,text:'{brand}',fs:2.6,b:1,al:'l',fit:1},
  {type:'text',x:25,y:1,w:w-26.4,h:4,text:'SIZE {size}',fs:2.2,b:1,al:'r',fit:1},
  {type:'text',x:1.4,y:5.2,w:w-2.8,h:7.5,text:'{mrp}',fs:6.4,b:1,al:'l',fit:1},
  {type:'text',x:1.4,y:13.2,w:30,h:3,text:'{article}',fs:1.7,al:'l',fit:1},
  {type:'barcode',x:1.4,y:15.6,w:29,h:8.4,text:'{code}',sym:'code128',show:1,set:'auto',fs:1.6},
  {type:'text',x:31.5,y:16.2,w:w-33,h:3,text:'MRP incl. tax',fs:1.5,al:'r'},
  {type:'text',x:31.5,y:19.6,w:w-33,h:3.4,text:'{ean}',fs:1.6,al:'r',fit:1}];
  E.forEach(e=>e.id=uid());return{id:'preset_retail_50x25',name:'Compact Retail MRP 50×25mm',w,h,cat:'garments',isPaid:true,preset:true,mode:'auto',paper:'gap',gap:3,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',els:E}},
 shipPreset(w,h){const u=h/100,Y=v=>+(v*u).toFixed(2),Z=v=>+(v*Math.min(1.45,u)).toFixed(2),E=[{type:'border',x:.5,y:.5,w:w-1,h:h-1,sw:.35,r:.5},
  {type:'text',x:3,y:1.6,w:62,h:5.4,text:'{courier}',fs:Z(3.8),b:1,al:'l',inv:1,fit:1},
  {type:'text',x:3,y:Y(7),w:62,h:Y(4.5),text:'SHIPPING LABEL',fs:Z(2.2),b:1,al:'l',inv:1},
  {type:'border',x:70,y:Y(2),w:27,h:Y(8),sw:.4,r:.8},
  {type:'text',x:70,y:Y(2),w:27,h:Y(8),text:'{cod}',fs:Z(2.8),b:1,al:'c',inv:1,fit:1},
  {type:'barcode',x:3,y:Y(14),w:94,h:Y(16),text:'{awb}',sym:'code128',show:1,set:'auto',fs:Z(2.2)},
  {type:'text',x:3,y:Y(30.5),w:62,h:Y(3.2),text:'AWB: {awb}',fs:Z(2),al:'l',fit:1},
  {type:'border',x:3,y:Y(35),w:62,h:Y(29),sw:.3,r:.3},
  {type:'text',x:4,y:Y(36),w:60,h:Y(3),text:'BUYER ADDRESS',fs:Z(1.8),b:1,al:'l'},
  {type:'text',x:4,y:Y(39.4),w:60,h:Y(23),text:'{buyer}',fs:Z(2.25),al:'l',fit:1},
  {type:'qr',x:69,y:Y(35),w:27,h:27,text:'{order}'},
  {type:'text',x:69,y:Y(63),w:27,h:Y(3),text:'ORDER QR',fs:Z(1.5),al:'c'},
  {type:'border',x:3,y:Y(67),w:94,h:Y(18),sw:.3,r:.3},
  {type:'text',x:4,y:Y(68),w:92,h:Y(3),text:'SELLER / RETURN ADDRESS',fs:Z(1.8),b:1,al:'l'},
  {type:'text',x:4,y:Y(71.4),w:92,h:Y(12),text:'{seller}',fs:Z(2),al:'l',fit:1},
  {type:'line',x:3,y:Y(87),w:94,h:1,sw:.3,dash:0},
  {type:'text',x:3,y:Y(88.5),w:94,h:Y(4.2),text:'Order: {order}    Weight: {weight}',fs:Z(2.15),b:1,al:'l',fit:1},
  {type:'text',x:3,y:Y(93.2),w:94,h:Y(4),text:'Thank you • Handle with care • Scan QR for order details',fs:Z(1.55),al:'c',fit:1}];
  E.forEach(e=>e.id=uid());return{id:'preset_ship_'+w+'x'+h,name:(w===100&&h===100?'E-Commerce Shipping 100×100mm':'E-Commerce Shipping 100×150mm'),w,h,cat:'shipping',isPaid:true,preset:true,mode:'auto',paper:'gap',gap:3,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',els:E}},
 usePreset(id){const t=this.preset(id);if(!t)return;if(!this.pro())return this.paidPreview(id);const c=JSON.parse(JSON.stringify(t));c.id=uid();c.name=t.name+' copy';c.preset=false;c.isPaid=false;DB.d.labels.push(c);DB.save();this.T=c;this.open();toast('Preset added to My labels')},
 printPreset(id){const t=this.preset(id);if(!t)return;if(!this.pro())return this.paidPreview(id);this.T=JSON.parse(JSON.stringify(t));this.printSheet()},
 copyPreset(id){this.usePreset(id)},
 /* ---------- auto-generate designs (25 rat-tail templates) ---------- */
 autoLogoKey(){return 'mx_auto_logo_v1'},
 autoLogoGet(){try{const o=JSON.parse(localStorage.getItem(this.autoLogoKey())||'null');if(!o||typeof o!=='object'||!o.src)return null;const aspect=+o.aspect>0?+o.aspect:1;return{src:String(o.src),aspect,naturalWmm:+o.naturalWmm>0?+o.naturalWmm:null,naturalHmm:+o.naturalHmm>0?+o.naturalHmm:null}}catch(e){return null}},
 autoLogoSet(o){try{if(!o||!o.src){localStorage.removeItem(this.autoLogoKey());return null}const meta={src:String(o.src),aspect:+o.aspect>0?+o.aspect:1,naturalWmm:+o.naturalWmm>0?+o.naturalWmm:null,naturalHmm:+o.naturalHmm>0?+o.naturalHmm:null};localStorage.setItem(this.autoLogoKey(),JSON.stringify(meta));return meta}catch(e){return null}},
 autoLogoClear(){try{localStorage.removeItem(this.autoLogoKey())}catch(e){}},
 autoLogoHtml(){const l=this.autoLogoGet();return l?`<div class="aglogo-prev"><img src="${esc(l.src)}" alt="Logo preview"><span>Logo saved on this device</span></div>`:`<div class="aglogo-prev empty">No logo — shop name will be shown</div>`},
 autoLogoRefresh(){const box=$('#ag_logo_prev');if(box)box.innerHTML=this.autoLogoHtml()},
 autoLogoUpload(input){const f=input&&input.files&&input.files[0];if(!f)return;if(!/^image\//.test(f.type||'')){toast('Choose an image file');return}if(f.size>1048576){toast('Logo must be under 1 MB');return}if(typeof FileReader==='undefined'){toast('Logo upload is not available');return}const r=new FileReader();r.onload=()=>{const src=String(r.result||'');const done=(w,h)=>{const aspect=w>0&&h>0?w/h:1;const meta=this.autoLogoSet({src,aspect,naturalWmm:w>0?w*25.4/96:null,naturalHmm:h>0?h*25.4/96:null});if(!meta){toast('Could not save logo on this device');return}this.autoLogoRefresh();toast('Logo saved on this device')};if(typeof Image==='undefined'){done(0,0);return}const im=new Image();im.onload=()=>done(im.naturalWidth||im.width||0,im.naturalHeight||im.height||0);im.onerror=()=>done(0,0);im.src=src};r.onerror=()=>toast('Could not read logo');r.readAsDataURL(f)},
 autoLogoRemove(){this.autoLogoClear();this.autoLogoRefresh();toast('Logo removed')},
 autoSheet(){const T=this.T||{},g=this.geomFor(T.w,T.h),cur=g?`${+T.w}x${+T.h}`:'90x12',v=this.sampleVars(),shop=(DB.d.set&&DB.d.set.name)||v.shop;
  openSheet(`<h3>Auto-Generate Designs ✨</h3><p class="mut" style="line-height:1.45;margin-top:-4px">Enter the jewellery details. We create 25 rat-tail templates sized to print inside the two flaps. Empty fields are skipped.</p>
  <label class="lb">Tag size</label><select id="ag_size">${JEWEL_SIZES.map(([w,h])=>`<option value="${w}x${h}" ${cur===`${w}x${h}`?'selected':''}>${w}×${h} mm rat-tail</option>`).join('')}</select>
  <label class="lb">Shop name</label><input id="ag_shop" value="${esc(shop)}">
  <label class="lb">Logo <span class="mut">(optional, saved on this device)</span></label>
  <div class="row aglogo"><input id="ag_logo" type="file" accept="image/*" onchange="LD.autoLogoUpload(this)"><button type="button" class="btn o sm" onclick="LD.autoLogoRemove()">Remove</button></div>
  <div id="ag_logo_prev">${this.autoLogoHtml()}</div>
  <div class="fg"><div><label class="lb">Item</label><input id="ag_item" value="Text here"></div><div><label class="lb">Purity</label><input id="ag_purity" value="22K 916"></div></div>
  <div class="fg"><div><label class="lb">Gross weight</label><input id="ag_gross" value="8.420 g"></div><div><label class="lb">Net weight</label><input id="ag_net" value="7.950 g"></div></div>
  <div class="fg"><div><label class="lb">Price</label><input id="ag_price" value="${esc(v.price)}"></div><div><label class="lb">Making charges <span class="mut">(optional)</span></label><input id="ag_making" value="" placeholder="Optional"></div></div>
  <div class="fg"><div><label class="lb">HUID <span class="mut">(optional)</span></label><input id="ag_huid" value="" placeholder="Optional"></div><div><label class="lb">Code data</label><input id="ag_code" value="${esc(v.code)}"></div></div>
  <div class="fg"><div><label class="lb">Code type</label><select id="ag_codetype"><option value="auto">Auto</option><option value="barcode">Barcode (Code 128)</option><option value="qr">QR</option><option value="datamatrix">Data Matrix</option></select></div><div><label class="lb">Code text</label><label class="agswitch"><input type="checkbox" id="ag_showcodetext"><span>Show code text</span></label></div></div>
  <button class="btn b w aggen" onclick="LD.autoGenerate()">✨ Generate 25 designs</button><div id="agGrid"></div>`)},
 autoFields(v){const s=v||{},raw=k=>s[k]===undefined||s[k]===null?'':String(s[k]),str=k=>raw(k).trim();
  const gross=str('grossWeight')||str('gross'),net=str('netWeight')||str('net'),weight=str('weight')||gross,code=raw('code'),codeText=raw('codeText')||code;
  return{shopName:str('shopName')||str('shop'),item:str('item'),purity:str('purity'),weight,grossWeight:gross,netWeight:net,price:str('price'),making:str('making'),huid:str('huid'),code,codeText}},
 autoDesigns(w,h,v,opts){const S=(typeof MX_LABEL_SAMPLES!=='undefined'&&MX_LABEL_SAMPLES)||null;if(!S||typeof S.compileAll!=='function')throw new Error('Label sample templates are not loaded');
  const o=opts||{},fields=this.autoFields(v),codeType=o.codeType||(v&&v.codeType)||'auto';
  const showCodeText=o.showCodeText!==undefined?!!o.showCodeText:!!(v&&v.showCodeText);
  const logo=o.logo!==undefined?o.logo:this.autoLogoGet();
  const results=S.compileAll([+w,+h],fields,{codeType,showCodeText,logo});
  return results.map(res=>{const ok=!!res.ok,codeUsed=ok?res.codeUsed:'',dropped=ok&&Array.isArray(res.droppedFields)?res.droppedFields:[],design=res.design||{};
   return{id:res.designId,number:res.number||design.number,name:res.designName||design.name||res.designId,summary:design.summary||'',layoutId:design.layoutId,contentId:design.contentId,ok,reason:res.reason||'',els:ok?res.els:[],label:ok?res.label:null,result:res,
    warning:ok?(res.note||''):(res.reason||'No layout fits'),note:ok?(res.note||''):'',codeFormat:codeUsed==='barcode'?'code128':codeUsed==='qr'?'qr':codeUsed==='datamatrix'?'datamatrix':'',codeUsed,codeFallback:!!(ok&&(res.barcodeFallback||res.qrFallback)),barcodeFallback:!!(ok&&res.barcodeFallback),qrFallback:!!(ok&&res.qrFallback),codeOmitted:dropped.indexOf('codeText')>=0,droppedFields:dropped.slice(),includedFields:ok&&Array.isArray(res.includedFields)?res.includedFields.slice():[],printable:ok?res.printable:null,codeType:res.codeType||codeType}})},
 autoGenerate(){const grid=$('#agGrid'),gv=id=>{const e=$('#'+id);return e?String(e.value||'').trim():''},gvRaw=id=>{const e=$('#'+id);return e?String(e.value==null?'':e.value):''};
  try{const size=gv('ag_size')||'90x12',[w,h]=size.split('x').map(Number),codeType=gv('ag_codetype')||'auto';
   const cb=$('#ag_showcodetext'),showCodeText=!!(cb&&(cb.checked||cb.value==='1'||cb.value==='true')),logo=this.autoLogoGet();
   const v={shop:gv('ag_shop'),item:gv('ag_item'),purity:gv('ag_purity'),gross:gv('ag_gross'),net:gv('ag_net'),price:gv('ag_price'),making:gv('ag_making'),huid:gv('ag_huid'),code:gvRaw('ag_code'),codeType,showCodeText,logo};
   const list=this.autoDesigns(w,h,v,{codeType,showCodeText,logo});if(!Array.isArray(list)||!list.length)throw new Error('No designs generated');
   const token=(this._autoToken=(this._autoToken||0)+1);this._auto={w,h,v,fields:this.autoFields(v),list,codeType,showCodeText,logo,token};if(!grid)return;
   grid.innerHTML=`<div class="agt">Pick one <span>${w}×${h} mm • ${list.length} templates</span></div><div class="agrid">`+list.map((d,i)=>{
    const warn=d.warning?`<small class="agwarn" role="${d.ok?'status':'alert'}">${esc(d.warning)}</small>`:'';
    const meta=d.ok?`${w}×${h} mm • Rat-tail${d.printable?` • ${d.printable.total} mm printable`:''}`:`${w}×${h} mm • Rat-tail`;
    const thumb=d.ok?`<canvas id="agc_${i}"></canvas>`:`<small class="mut">No preview</small>`;
    const acts=d.ok?`<div class="acts"><button class="btn o sm" onclick="LD.autoPick(${i},0)">Use</button><button class="btn b sm" onclick="LD.autoPick(${i},1)">${I('printer',15)} Print</button></div>`:'';
    return `<div class="acard" data-design="${esc(d.id)}"><div class="athumb">${thumb}</div><b>${esc(d.name)}</b><small>${meta}</small>${warn}${acts}</div>`}).join('')+`</div>`;
   setTimeout(()=>this.autoThumbs(token),30)
  }catch(err){try{console.error('Auto-Generate failed',err)}catch(x){}this._auto=null;
   const msg='Could not generate designs. Please try again.';
   if(grid)grid.innerHTML=`<div class="agmsg" role="alert">${msg}</div>`;else{try{toast(msg)}catch(x){}}
  }},
 autoT(a,i){const d=a&&a.list&&a.list[i];if(!d||!d.ok||!d.label)return null;const L=JSON.parse(JSON.stringify(d.label));
  return Object.assign({},L,{id:'auto_'+Date.now()+'_'+i,name:d.name,cat:'jewellery',isPaid:false,preset:false,warning:d.warning||'',codeFormat:d.codeFormat||'',codeFallback:!!d.codeFallback,codeOmitted:!!d.codeOmitted,els:JSON.parse(JSON.stringify(d.els))})},
 async autoThumbs(token){const a=this._auto;if(!a)return;if(token!==undefined&&token!==a.token)return;const fields=a.fields||a.v||{},batch=3;
  for(let start=0;start<a.list.length;start+=batch){if(this._auto!==a||(token!==undefined&&token!==a.token))return;const end=Math.min(a.list.length,start+batch);
   for(let i=start;i<end;i++){const d=a.list[i];if(!d||!d.ok)continue;const cv=$('#agc_'+i);if(!cv)continue;
    try{const T=this.autoT(a,i);if(!T)throw new Error('no label');const b=await this.bitmap(T,fields,200);const sw=b.width,sh=b.height;
     cv.width=sw;cv.height=sh;if(cv.style){cv.style.width='100%';cv.style.height='auto'}const c=cv.getContext('2d');if(!c)throw new Error('no canvas');
     c.fillStyle='#fff';c.fillRect(0,0,sw,sh);c.drawImage(b,0,0,sw,sh,0,0,sw,sh);const px=c.getImageData(0,0,sw,sh).data;let ink=false;for(let k=0;k<px.length;k+=4){if(px[k]<245||px[k+1]<245||px[k+2]<245){ink=true;break}}if(!ink)throw new Error('blank preview')
    }catch(e){this.autoThumbFail(cv,'Preview unavailable — tap Generate to retry')}
   }
   if(end<a.list.length)await new Promise(r=>setTimeout(r,0))
  }},
 autoPick(i,print){const a=this._auto;if(!a||!a.list[i]||!a.list[i].ok)return;const T=this.autoT(a,i);if(!T)return;T.id=uid();T.name=`${a.list[i].name} ${a.w}×${a.h}`;DB.d.labels.push(T);DB.save();this.T=T;closeAll();this.open();toast('Design added to My labels');if(print)setTimeout(()=>{if(this.T&&!$('#prv'))this.printSheet()},160)},
 autoThumbFail(cv,msg){try{cv.width=320;cv.height=90;if(cv.style){cv.style.width='100%';cv.style.height='auto'}const c=cv.getContext('2d');if(!c)return;c.fillStyle='#fff';c.fillRect(0,0,320,90);c.strokeStyle='#c9d3e6';c.lineWidth=1;c.strokeRect(.5,.5,319,89);c.fillStyle='#111';c.font='600 13px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(msg||'Preview unavailable — tap Generate to retry',160,45)}catch(x){}},
 /* ---------- library UI ---------- */
 catChips(){return `<div class="ldchips ldcats"><button class="${this.filterCat==='all'?'on':''}" onclick="LD.setFilter('all')">All</button>${CATS.map(c=>`<button class="${this.filterCat===c.id?'on':''}" style="--cc:${c.color}" onclick="LD.setFilter('${c.id}')"><i class="catdot"></i>${c.name}</button>`).join('')}</div>`},
 setFilter(id){this.filterCat=id;render()},
 card(t,paid,preset){const c=this.catInfo(t.cat),lock=paid&&!this.pro();return `<div class="card kc lcard2" style="--cc:${c.color}"><div class="lthumb"><img data-${preset?'pid':'lid'}="${t.id}" alt=""></div><div class="lmeta"><div class="lcat"><i class="catdot"></i>${c.name}</div><b>${esc(t.name)}</b><small>${t.w}×${t.h}mm • ${t.els.length} items${t.rattail?' • Rat-tail':''}${paid?' • <span class="paidtag">PRO</span>':''}</small></div><div class="lacts">${preset?`<button class="btn ${lock?'o':'b'} sm" onclick="LD.${lock?'paidPreview':(t.preset?'usePreset':'open')}('${t.id}')">${lock?I('lock',15)+' Preview':'Use'}</button><button class="btn o sm" onclick="LD.printPreset('${t.id}')">${I('printer',15)}</button>`:`<button class="btn b sm" onclick="LD.open('${t.id}')">Edit</button><button class="btn o sm" onclick="LD.dup('${t.id}')">Copy</button><button class="btn o sm danger" onclick="LD.rm('${t.id}')">Delete</button>`}</div></div>`},
 labelCats(){const o=this.getStore(),a=Array.isArray(o.labelCats)?o.labelCats:[],out=[...new Set(a.map(x=>String(x||'').trim()).filter(Boolean))];(DB.d.labels||[]).forEach(t=>{const n=this.catDisplay(t&&t.cat);if(n!=='Uncategorised'&&!out.includes(n))out.push(n)});return out.slice(0,40)},
 labelCatsSet(a){const o=this.getStore();o.labelCats=[...new Set((a||[]).map(x=>String(x||'').trim()).filter(Boolean))].slice(0,40);this.saveStore(o)},
 catDisplay(c){c=String(c||'').trim();if(!c)return 'Uncategorised';const k=CATS.find(x=>x.id===c);return k?k.name:c},
 labelCat(t){const c=t&&typeof t.cat==='string'?t.cat.trim():'';if(!c)return 'Uncategorised';if(CATS.some(x=>x.id===c))return this.catDisplay(c);return this.labelCats().includes(c)?c:'Uncategorised'},
 sizeText(t){const w=+((t||{}).w)||0,h=+((t||{}).h)||0;return `${w} × ${h} mm`},
 fmtWhen(ts){if(!ts)return '—';const d=new Date(+ts);if(isNaN(d))return '—';return d.toLocaleDateString('en-IN')+' '+d.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})},
 recentSizes(){const a=this.getStore().labelSizes;return Array.isArray(a)?a.map(x=>Array.isArray(x)?x:null).filter(x=>x&&+x[0]>0&&+x[1]>0).slice(0,3):[]},
 rememberSize(w,h){w=+w;h=+h;if(!(w>0&&h>0))return;const a=this.recentSizes().filter(x=>!((+x[0])===w&&(+x[1])===h));a.unshift([w,h]);const o=this.getStore();o.labelSizes=a.slice(0,3);this.saveStore(o)},
 labelThumbKey(t){return `${t.id}|${t.updated||0}|${t.w}x${t.h}|${(t.els||[]).length}`},
 async labelThumb(img){if(!img||img.dataset.ldThumb||img.getAttribute('src'))return;img.dataset.ldThumb='1';const id=img.dataset.lid||img.dataset.pid,t=img.dataset.lid?(DB.d.labels||[]).find(x=>x.id===id):this.preset(id);if(!t)return;this._thumbs=this._thumbs||new Map();const k=this.labelThumbKey(t);if(this._thumbs.has(k)){img.src=this._thumbs.get(k);return}try{const b=await this.bitmap(t,this.sampleVars(),100),u=b.toDataURL('image/png');this._thumbs.set(k,u);if(this._thumbs.size>160)this._thumbs.delete(this._thumbs.keys().next().value);img.src=u}catch(e){delete img.dataset.ldThumb}},
 lazyThumbs(){const imgs=[...document.querySelectorAll('img[data-lid],img[data-pid],img[data-tpl],img[data-form]')];if(!imgs.length)return;const run=i=>i.dataset.form?this.formThumb(i):i.dataset.tpl?this.tplThumb(i):this.labelThumb(i);if(!('IntersectionObserver'in window)){imgs.forEach(run);return}if(this._thumbIO)this._thumbIO.disconnect();this._thumbIO=new IntersectionObserver(es=>{es.forEach(e=>{if(e.isIntersecting){this._thumbIO.unobserve(e.target);run(e.target)}})},{rootMargin:'180px'});imgs.forEach(i=>this._thumbIO.observe(i))},
 formsApi(){try{if(typeof MX_LABEL_FORMS!=='undefined'&&MX_LABEL_FORMS)return MX_LABEL_FORMS;if(typeof window!=='undefined'&&window.MX_LABEL_FORMS)return window.MX_LABEL_FORMS}catch(e){}return null},
 _clearFormThumbs(){try{if(this._thumbs)for(const k of [...this._thumbs.keys()])if(String(k).startsWith('form|'))this._thumbs.delete(k)}catch(e){}},
 formCatName(c){return this.tplCatName(String(c||'jewellery').toLowerCase())},
 formFieldsText(t,requiredOnly){const F=this.formsApi();if(!F||!t)return '';const list=F.FIELD_DEFS.map((d,i)=>{const f=(t.fields&&t.fields[d.key])||{};return{key:d.key,label:d.label,used:!!f.used,required:!!f.required&&!!f.used,order:f.order===undefined?i:+f.order}}).filter(x=>x.used&&(!requiredOnly||x.required)).sort((a,b)=>(a.order-b.order)||(F.FIELD_KEYS.indexOf(a.key)-F.FIELD_KEYS.indexOf(b.key)));return list.map(x=>x.label+(x.required?' (required)':'')).join(', ')||'None'},
 formStatusHtml(p){if(!p||!p.ok)return `<div class="ldmsg bad" id="formstatus">${esc((p&&p.reason)||'Preview unavailable')}</div>`;const notes=(p.notes||[]).map(n=>`<div class="ldmsg warn formnote">${esc(n)}</div>`).join('');const flds=(p.includedFields||[]).map(k=>this.formsApi().FIELD_LABELS[k]||k).join(', ');return `<div class="ldmsg ok" id="formstatus">Preview ready • ${esc(p.designName)} • ${p.size[0]} × ${p.size[1]} mm${flds?' • '+esc(flds):''}</div>${notes}`},
 async formDrawPreview(p,id){const cv=$('#'+(id||'formpv'));if(!cv||!p||!p.ok)return;try{const b=await this.bitmap(p.label,p.fields,160);if(cv.isConnected===false)return;cv.width=b.width;cv.height=b.height;cv.style.width='auto';cv.style.height='auto';cv.style.maxWidth='100%';cv.style.maxHeight='220px';cv.getContext('2d').drawImage(b,0,0)}catch(e){}},
 formThumb(img){if(!img||img.dataset.ldThumb||img.getAttribute('src'))return;const F=this.formsApi(),t=F&&F.get(img.dataset.form);if(!F||!t)return;img.dataset.ldThumb='1';this._thumbs=this._thumbs||new Map();const k='form|'+t.id+'|'+(t.updatedAt||0)+'|'+JSON.stringify(t);if(this._thumbs.has(k)){img.src=this._thumbs.get(k);return}const p=F.preview(t);if(!p.ok){img.dataset.formFail=p.reason||'1';return}this.bitmap(p.label,p.fields,100).then(b=>{const u=b.toDataURL('image/png');this._thumbs.set(k,u);if(this._thumbs.size>160)this._thumbs.delete(this._thumbs.keys().next().value);img.src=u}).catch(()=>{delete img.dataset.ldThumb})},
 formCard(t){const F=this.formsApi(),cat=this.formCatName(t.category),src=t.builtIn?'Built-in':'Saved';return `<div class="card tplcard formcard" data-name="${esc(String(t.name||'').toLowerCase())}" data-cat="${esc(String(cat).toLowerCase())}" data-source="${src.toLowerCase()}" onclick="LD.formDetails('${t.id}')"><div class="tplthumb"><img data-form="${t.id}" alt=""></div><div class="tplmeta"><b>${esc(t.name)}</b><small>${t.size.wMm} × ${t.size.hMm} mm</small><div class="tpltags"><span class="tplcat">${esc(cat)}</span><span class="tplcat tplsrc">${src}</span></div></div></div>`},
 formDetails(id){const F=this.formsApi(),t=F&&F.get(id);if(!F||!t)return;const p=F.preview(t),cat=this.formCatName(t.category),src=t.builtIn?'Built-in':'Saved',design=(F.designFor(t.defaultDesignId)||{}),fields=this.formFieldsText(t),req=this.formFieldsText(t,true)||'None',def=t.defaults||{};openSheet(`<h3>${esc(t.name)}</h3><div class="tpldet"><div class="tpldetprev">${p.ok?'<canvas id="formpv"></canvas>':`<div class="formnoimg">${esc(p.reason||'Preview unavailable')}</div>`}</div><div id="formstatus">${this.formStatusHtml(p)}</div>${this.formFillHtml(t,p)}<div class="tplfacts"><div><span>Source</span><b>${src}</b></div><div><span>Size</span><b>${t.size.wMm} × ${t.size.hMm} mm</b></div><div><span>Category</span><b>${esc(cat)}</b></div><div><span>Stock shape</span><b>${esc(t.size.shape==='rect'?'Rectangular':'Rat-tail')}</b></div><div class="full"><span>Design</span><b>${esc(design.name||'None')}</b></div><div><span>Code type</span><b>${esc(t.codeType||'auto')}</b></div><div><span>Copies</span><b>${def.copies||1}</b></div><div class="full"><span>Fields used</span><b>${esc(fields)}</b></div><div class="full"><span>Required fields</span><b>${esc(req)}</b></div><div class="full"><span>Shop default</span><b>${def.shopNameSource==='fixed'?esc(def.fixedShopName||'Fixed shop name'):'From settings'}</b></div><div class="full"><span>Logo</span><b>${t.logo&&t.logo.src?'Saved B/W logo asset':'No logo'}</b></div></div></div><div class="ldnewacts">${t.builtIn?`<button class="btn b" onclick="LD.formClone('${t.id}')">${I('multi',18)} Duplicate &amp; edit</button>`:`<button class="btn b" onclick="LD.formEdit('${t.id}')">${I('edit',18)} Edit form</button><button class="btn o" onclick="LD.formClone('${t.id}')">${I('multi',18)} Duplicate</button><button class="btn o lddanger" onclick="LD.formDelete('${t.id}')">${I('trash',18)} Delete</button>`}<button class="btn o" onclick="LD.quickOpen('${t.id}')">${I('tag',18)} Use in Quick Labels</button><button class="btn o" onclick="closeAll()">Close</button></div>`,'bottom');setTimeout(()=>this.formDrawPreview(p,'formpv'),40)},
 formClone(id){const F=this.formsApi();if(!F)return;const t=F.get(id);if(!t)return;const c=F.clone(id);if(!c)return toast('Could not duplicate form');this._clearFormThumbs();render();toast('Form template duplicated');this.formEdit(c.id)},
 formFillHtml(t,p){const sf=(p&&p.fields)||{},fixed=(t.defaults||{}).shopNameSource==='fixed';const rows=this.formEditSortedFields(t).filter(x=>x.f.used&&x.key!=='logo'&&x.key!=='codeText'&&x.key!=='code'&&x.key in sf&&!(fixed&&x.key==='shopName')).map(x=>[x.key,x.def.label]).concat([['code','Code']]);return `<div class="formfill"><label class="lb">Try your values (not saved)</label>${rows.map(r=>`<label class="lb">${esc(r[1])}</label><input data-fill="${r[0]}" value="${esc(sf[r[0]]||'')}" oninput="LD.formFill('${t.id}')">`).join('')}</div>`},
 formFill(id){const F=this.formsApi(),t=F&&F.get(id);if(!t)return;const v={};document.querySelectorAll('[data-fill]').forEach(i=>{v[i.getAttribute('data-fill')]=i.value});const p=F.preview(t,{fields:v}),s=document.querySelector('#formstatus'),c=document.querySelector('#formpv');if(s)s.innerHTML=this.formStatusHtml(p);if(c){c.style.visibility=p.ok?'':'hidden';if(p.ok)this.formDrawPreview(p,'formpv')}},
 formEdit(id){const F=this.formsApi(),t=F&&F.get(id);if(!F||!t)return;if(t.builtIn||F.isBuiltIn(id)){this._formEdit=null;toast('Built-in form templates cannot be edited. Duplicate it first.');return this.formDetails(id)}this._formEdit={id:t.id,draft:JSON.parse(JSON.stringify(t)),logoPending:false};this.formEditSheet()},
 formEditSortedFields(t){const F=this.formsApi();return F.FIELD_DEFS.map((d,i)=>({def:d,key:d.key,idx:i,f:(t.fields&&t.fields[d.key])||{used:false,required:false,order:i}})).sort((a,b)=>(+a.f.order-(+b.f.order))||(a.idx-b.idx))},
 formDesignList(){const F=this.formsApi();if(F&&Array.isArray(F.DESIGNS))return F.DESIGNS;const S=(typeof MX_LABEL_SAMPLES!=='undefined'&&MX_LABEL_SAMPLES)||(typeof window!=='undefined'&&window.MX_LABEL_SAMPLES);return S&&Array.isArray(S.DESIGNS)?S.DESIGNS:[]},
 formEditSheet(){const F=this.formsApi(),st=this._formEdit;if(!F||!st)return;const t=st.draft,p=F.preview(t);st.preview=p;const dlist=this.formDesignList(),sizes=(typeof JEWEL_SIZES!=='undefined'?JEWEL_SIZES:[[100,15],[100,12],[92,15],[92,12],[90,15],[90,12],[63,11]]);const frows=this.formEditSortedFields(t).map(x=>{const f=x.f,key=x.key,lab=x.def.label;return `<div class="formfrow"><label class="fchk"><input type="checkbox" ${f.used?'checked':''} onchange="LD.formEditField('${key}','used',this.checked)"><span>${esc(lab)}</span></label><label class="fchk formfreq"><input type="checkbox" ${f.required&&f.used?'checked':''} ${f.used?'':'disabled'} onchange="LD.formEditField('${key}','required',this.checked)"><span>Required</span></label><button type="button" class="formfmove" aria-label="Move up" onclick="LD.formEditMove('${key}',-1)">↑</button><button type="button" class="formfmove" aria-label="Move down" onclick="LD.formEditMove('${key}',1)">↓</button></div>`}).join('');const logoSrc=t.logo&&t.logo.src;const def=t.defaults||{};const sy=(document.querySelector('#form_name')&&(document.querySelector('#sheet')||{}).scrollTop)||0;openSheet(`<h3>Edit form template</h3><div class="formpvbox"><div class="tpldetprev">${p.ok?'<canvas id="formpv"></canvas>':'<div class="formnoimg"></div>'}</div><div id="formstatus">${this.formStatusHtml(p)}</div></div><label class="lb">Name</label><input id="form_name" value="${esc(t.name||'')}" oninput="LD.formEditSet('name',this.value)"><div class="fg"><div><label class="lb">Category</label><input id="form_category" value="${esc(t.category||'')}" oninput="LD.formEditSet('category',this.value)"></div><div><label class="lb">Copies</label><input id="form_copies" type="number" min="1" max="99" value="${def.copies||1}" oninput="LD.formEditSet('copies',this.value)"></div></div><label class="lb">Stock shape</label><div class="ldchips" id="form_shape">${F.SHAPES.map(s=>`<button type="button" class="${t.size.shape===s?'on':''}" onclick="LD.formEditShape('${s}')">${s==='rect'?'Rectangular':'Rat-tail'}</button>`).join('')}</div><label class="lb">Size</label><div class="fg"><div><label class="lb">Width (mm)</label><input id="form_w" type="number" min="10" max="150" step="0.5" value="${t.size.wMm}" oninput="LD.formEditSize('w',this.value)"></div><div><label class="lb">Height (mm)</label><input id="form_h" type="number" min="8" max="150" step="0.5" value="${t.size.hMm}" oninput="LD.formEditSize('h',this.value)"></div></div><div class="ldchips" id="form_sizes">${sizes.map(x=>`<button type="button" onclick="LD.formEditPreset(${x[0]},${x[1]})">${x[0]} × ${x[1]}</button>`).join('')}</div><label class="lb">Default design</label><select id="form_design" onchange="LD.formEditDesign(this.value)">${dlist.map(d=>`<option value="${d.id}" ${d.id===t.defaultDesignId?'selected':''}>${esc(d.name)}</option>`).join('')}</select><div class="fg"><div><label class="lb">Code type</label><select id="form_codetype" onchange="LD.formEditCodeType(this.value)">${F.CODE_TYPES.map(c=>`<option value="${c}" ${c===(t.codeType||'auto')?'selected':''}>${c}</option>`).join('')}</select></div><div><label class="lb">Shop defaults</label><div class="ldchips" id="form_shopsrc"><button type="button" class="${def.shopNameSource!=='fixed'?'on':''}" onclick="LD.formEditShopSource('settings')">From settings</button><button type="button" class="${def.shopNameSource==='fixed'?'on':''}" onclick="LD.formEditShopSource('fixed')">Fixed name</button></div></div></div>${def.shopNameSource==='fixed'?`<label class="lb">Fixed shop name</label><input id="form_fixedshop" value="${esc(def.fixedShopName||'')}" oninput="LD.formEditSet('fixedShopName',this.value)">`:''}<label class="lb">Branding logo (B/W)</label><div class="formlogo">${logoSrc?`<img src="${esc(logoSrc)}" alt="Logo"><button type="button" class="btn o sm" onclick="LD.formLogoRemove()">Remove logo</button>`:''}<input id="form_logo" type="file" accept="image/*" onchange="LD.formLogoUpload(this)"></div><label class="lb">Field rules (use, require, order)</label><div class="formfields">${frows}</div><div class="ldnewacts"><button class="btn b" onclick="LD.formEditSave()">${I('save',18)} Save form template</button><button class="btn o" onclick="LD.formEditCancel()">Cancel</button></div>`,'bottom');if(sy)document.querySelector('#sheet').scrollTop=sy;setTimeout(()=>this.formDrawPreview(p,'formpv'),40)},
 formEditPreview(){const F=this.formsApi(),st=this._formEdit;if(!F||!st)return;const p=F.preview(st.draft);st.preview=p;const box=$('#formstatus');if(box)box.innerHTML=this.formStatusHtml(p);if(p.ok)this.formDrawPreview(p,'formpv')},
 formEditSet(key,val){const st=this._formEdit;if(!st)return;const d=st.draft;if(key==='name')d.name=String(val==null?'':val).slice(0,80);else if(key==='category')d.category=String(val==null?'':val).trim().slice(0,32);else if(key==='copies')d.defaults=Object.assign({},d.defaults,{copies:Math.max(1,Math.min(99,Math.trunc(+val||1)))});else if(key==='fixedShopName')d.defaults=Object.assign({},d.defaults,{fixedShopName:String(val==null?'':val).slice(0,80)});this.formEditPreview()},
 formEditSize(axis,val){const st=this._formEdit;if(!st)return;const v=+val;if(!(v>0)||!isFinite(v))return;st.draft.size[axis==='w'?'wMm':'hMm']=Math.round(v*1000)/1000;this.formEditPreview()},
 formEditPreset(w,h){const st=this._formEdit;if(!st)return;st.draft.size.wMm=+w;st.draft.size.hMm=+h;this.formEditSheet()},
 formEditShape(shape){const st=this._formEdit;if(!st)return;st.draft.size.shape=shape==='rect'?'rect':'rattail';this.formEditSheet()},
 formEditDesign(id){const st=this._formEdit;if(!st)return;st.draft.defaultDesignId=id;this.formEditPreview()},
 formEditCodeType(v){const st=this._formEdit;if(!st)return;st.draft.codeType=v;this.formEditPreview()},
 formEditField(key,prop,checked){const st=this._formEdit;if(!st)return;const f=st.draft.fields[key]||(st.draft.fields[key]={used:false,required:false,order:st.draft.fields[key]?.order||0});if(prop==='used'){f.used=!!checked;if(!f.used)f.required=false}else if(prop==='required'){f.required=!!checked;if(f.required)f.used=true}this.formEditSheet()},
 formEditMove(key,dir){const st=this._formEdit;if(!st)return;const ordered=this.formEditSortedFields(st.draft).map(x=>x.key),i=ordered.indexOf(key),j=i+dir;if(i<0||j<0||j>=ordered.length)return;const tmp=ordered[i];ordered[i]=ordered[j];ordered[j]=tmp;ordered.forEach((k,n)=>{const f=st.draft.fields[k]||(st.draft.fields[k]={used:false,required:false,order:n});f.order=n});this.formEditSheet()},
 formEditShopSource(mode){const st=this._formEdit;if(!st)return;st.draft.defaults=Object.assign({},st.draft.defaults,{shopNameSource:mode==='fixed'?'fixed':'settings'});if(mode!=='fixed')st.draft.defaults.fixedShopName='';this.formEditSheet()},
 formLogoUpload(input){const st=this._formEdit,f=input&&input.files&&input.files[0];if(!st||!f)return;if(!/^image\//.test(f.type||''))return toast('Choose an image file');if(f.size>1048576)return toast('Logo must be under 1 MB');if(typeof FileReader==='undefined')return toast('Logo upload is not available');const r=new FileReader();r.onload=()=>{const src=String(r.result||''),done=(w,h)=>{st.draft.logo={src,aspect:w>0&&h>0?w/h:1};this.formEditSheet();toast('Logo added')};if(typeof Image==='undefined'){done(0,0);return}const im=new Image();im.onload=()=>done(im.naturalWidth||im.width||0,im.naturalHeight||im.height||0);im.onerror=()=>done(0,0);im.src=src};r.onerror=()=>toast('Could not read logo');r.readAsDataURL(f)},
 formLogoRemove(){const st=this._formEdit;if(!st)return;st.draft.logo=null;this.formEditSheet()},
 formEditSave(){const F=this.formsApi(),st=this._formEdit;if(!F||!st)return;try{const saved=F.save(st.draft);this._formEdit=null;this._clearFormThumbs();closeAll();render();this.formDetails(saved.id);toast('Form template saved')}catch(e){toast('Could not save form: '+(e&&e.message?e.message:e))}},
 formEditCancel(){this._formEdit=null;closeAll();render()},
 formDelete(id){const F=this.formsApi(),t=F&&F.get(id);if(!F||!t)return;if(t.builtIn||F.isBuiltIn(id))return toast('Built-in form templates cannot be deleted');const go=()=>{F.remove(id);if(this._formEdit&&this._formEdit.id===id)this._formEdit=null;this._clearFormThumbs();closeAll();render();toast('Form template deleted')};if(typeof mxConfirm==='function')mxConfirm('Delete this form template?',{okText:'Delete',danger:1,title:'Delete form template'}).then(ok=>{if(ok)go()}).catch(()=>{});else if(confirm('Delete this form template?'))go()},
 formConvertDrawn(sourceType,id,designId,name){const F=this.formsApi();if(!F)return toast('Form templates are not available');let drawn=null;if(sourceType==='builtin'||sourceType==='preset'){const t=this.tplGet(id);if(t)drawn=JSON.parse(JSON.stringify(t))}else{const rec=(DB.d.labels||[]).find(x=>x.id===id);if(rec)drawn=JSON.parse(JSON.stringify(rec))}if(!drawn)return toast('Drawn template not found');const prev=this._formConv;const same=prev&&prev.id===id&&prev.sourceType===sourceType;const keepName=name!==undefined?name:(same?prev.name:undefined);const shopName=(DB.d&&DB.d.set&&DB.d.set.name)||'';const res=F.convertDrawn(drawn,{designId:designId||undefined,shopName,name:(keepName!==undefined&&keepName!==null&&String(keepName)!==''?String(keepName):undefined)});this._formConv={sourceType,id,designId:(res.template&&res.template.defaultDesignId)||designId||null,name:keepName!==undefined&&keepName!==null?String(keepName):(res.template&&res.template.name)||((drawn.name||'Drawn label')+' form'),source:drawn,result:res};this.formConvertSheet()},
 formConvertSheet(){const F=this.formsApi(),st=this._formConv;if(!F||!st)return;const r=st.result||{},drawn=st.source||{},template=r.template;const lines=(r.diff&&r.diff.lines)||[];const mapped=(r.mapped||[]).map(m=>`<li><b>${esc(m.field)}</b> ← ${esc(m.from||'')}${m.note?' <small>'+esc(m.note)+'</small>':''}</li>`).join('');const unmapped=(r.unmapped||[]).map(u=>`<li>${esc(u.name||u.text||u.label||'')} <small>${esc(u.reason||'')}</small></li>`).join('');const legacy=(r.legacyReasons||[]).map(x=>`<li>${esc(x)}</li>`).join('');const dlist=this.formDesignList();const designs=(r.compatibleDesigns||[]).map(id=>{const d=dlist.find?dlist.find(x=>x.id===id):null;return `<option value="${id}" ${id===st.designId?'selected':''}>${esc(d?d.name:id)}</option>`}).join('');const warn=r.serialWarning?`<div class="ldmsg warn" id="formconvserial">${esc(r.serialWarning)}</div>`:'';const body=r.ok&&template?`<div class="ldmsg warn formconvnotice">${esc(F.NOTICE)}</div>${warn}<div class="fg"><div class="full"><label class="lb">New form template name</label><input id="form_conv_name" value="${esc(st.name||template.name)}" oninput="LD.formConvName(this.value)"></div><div class="full"><label class="lb">Design</label><select id="form_conv_design" onchange="LD.formConvDesign(this.value)">${designs}</select></div></div><div class="tpldetprev">${r.preview&&r.preview.ok?'<canvas id="formconvpv"></canvas>':`<div class="formnoimg">${esc((r.preview&&r.preview.reason)||'Preview unavailable')}</div>`}</div><div id="formconvstatus">${this.formStatusHtml(r.preview)}</div><div class="formdiff"><b>Conversion preview</b><ul>${lines.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>${mapped?`<div class="formdiff"><b>Mapped fields</b><ul>${mapped}</ul></div>`:''}${unmapped?`<div class="formdiff"><b>Unmapped / omitted</b><ul>${unmapped}</ul></div>`:''}<div class="ldnewacts"><button class="btn b" id="form_conv_create" onclick="LD.formConvCreate()">${I('save',18)} Create form template</button><button class="btn o" onclick="LD.formConvertCancel()">Cancel</button></div>`:`<div class="ldmsg warn formconvnotice">${esc(F.NOTICE)}</div>${warn}<div class="ldmsg bad" id="formconvlegacy"><b>Legacy only</b> — ${esc(r.reason||'This drawn template cannot be converted.')}</div>${legacy?`<div class="formdiff"><b>Why it stays legacy only</b><ul>${legacy}</ul></div>`:''}${mapped?`<div class="formdiff"><b>Recognised content</b><ul>${mapped}</ul></div>`:''}${unmapped?`<div class="formdiff"><b>Unmapped / omitted</b><ul>${unmapped}</ul></div>`:''}<p class="muted formconvnote">The original drawn template is untouched and stays available in the existing editor.</p><div class="ldnewacts"><button class="btn o" onclick="LD.formConvertCancel()">Close</button></div>`;openSheet(`<h3>Convert to form</h3><p class="mut formconvsrc">${esc(drawn.name||'Drawn template')}${drawn.w&&drawn.h?' • '+drawn.w+' × '+drawn.h+' mm':''}</p>${body}`,'bottom');if(r.ok&&r.preview&&r.preview.ok)setTimeout(()=>this.formDrawPreview(r.preview,'formconvpv'),40)},
 formConvDesign(id){const st=this._formConv;if(!st)return;this.formConvertDrawn(st.sourceType,st.id,id,st.name)},
 formConvName(v){const st=this._formConv;if(!st)return;st.name=String(v==null?'':v).slice(0,80);if(st.result&&st.result.template)st.result.template.name=st.name},
 formConvCreate(){const F=this.formsApi(),st=this._formConv;if(!F||!st||!st.result||!st.result.ok||!st.result.template)return toast('This drawn template cannot be converted');const draft=JSON.parse(JSON.stringify(st.result.template));draft.name=String(st.name||draft.name||'Form template').slice(0,80);delete draft.id;draft.builtIn=false;try{const saved=F.save(draft);this._formConv=null;this._clearFormThumbs();closeAll();render();this.formDetails(saved.id);toast('Form template created; original drawn template unchanged')}catch(e){toast('Could not create form: '+(e&&e.message?e.message:e))}},
 formConvertCancel(){this._formConv=null;closeAll()},
 lcatSet(c){if(this._catHeld){this._catHeld=false;return}this.lcatFilter=c||'all';render()},
 catHold(el,name){clearTimeout(this._catT);this._catT=setTimeout(()=>{this._catHeld=true;this.labelCatMenu(el,name);setTimeout(()=>{this._catHeld=false},800)},520)},
 catHoldEnd(){clearTimeout(this._catT);this._catT=null},
 labelCatMenu(el,name){mxMenu(el,[{value:'rename',label:'Rename category'},{value:'delete',label:'Delete category'}],'',v=>{if(v==='rename')this.labelCatRename(name);else if(v==='delete')this.labelCatDelete(name)},name)},
 labelCatNew(labelId){mxPrompt('Category name','').then(v=>{const name=String(v==null?'':v).trim().slice(0,24);if(!name)return;if(['all','favourites','recent','uncategorised'].includes(name.toLowerCase()))return toast('That name is reserved');const a=this.labelCats();if(a.some(x=>x.toLowerCase()===name.toLowerCase()))return toast('Category already exists');a.push(name);this.labelCatsSet(a);if(labelId){this.catAssign(labelId,name);this.popRefresh(labelId)}else{this.lcatFilter=name;render()}}).catch(()=>{})},
 labelCatRename(name){mxPrompt('Rename category',name).then(v=>{const n=String(v==null?'':v).trim().slice(0,24);if(!n||n===name)return;if(['all','favourites','recent','uncategorised'].includes(n.toLowerCase()))return toast('That name is reserved');const a=this.labelCats(),i=a.findIndex(x=>x===name);if(i<0)return;if(a.some((x,j)=>j!==i&&x.toLowerCase()===n.toLowerCase()))return toast('Category already exists');a[i]=n;this.labelCatsSet(a);(DB.d.labels||[]).forEach(t=>{if(t.cat===name||this.labelCat(t)===name)t.cat=n});DB.save();if(this.lcatFilter===name)this.lcatFilter=n;render()})},
 labelCatDelete(name){mxConfirm(`Delete category "${name}"? Labels will move to Uncategorised.`,{okText:'Delete',danger:1,title:'Delete category'}).then(ok=>{if(!ok)return;this.labelCatsSet(this.labelCats().filter(x=>x!==name));(DB.d.labels||[]).forEach(t=>{if(t.cat===name||this.labelCat(t)===name){delete t.cat}});DB.save();if(this.lcatFilter===name)this.lcatFilter='all';closeAll();render();toast('Category deleted')})},
 catAssign(id,name){const t=(DB.d.labels||[]).find(x=>x.id===id);if(!t)return;if(name)t.cat=name;else delete t.cat;DB.save();if(!['all','fav','recent','none'].includes(this.lcatFilter))this.lcatFilter='all';render()},
 labelMoveMenu(btn,id){const t=(DB.d.labels||[]).find(x=>x.id===id);if(!t)return;const cur=this.labelCat(t),opts=[{value:'',label:'Uncategorised'}].concat(this.labelCats().map(c=>({value:c,label:c}))).concat([{value:'__new',label:'+ New category'}]);mxMenu(btn,opts,cur==='Uncategorised'?'':cur,v=>{if(v==='__new')this.labelCatNew(id);else this.catAssign(id,v)},'Move to category')},
 labelMoveSheet(id){const t=(DB.d.labels||[]).find(x=>x.id===id);if(!t)return;if(this._move)this.moveClose();const cur=this.labelCat(t),cats=[{v:'',n:'Uncategorised'}].concat(this.labelCats().map(c=>({v:c,n:c})));const el=document.createElement('div');el.id='ldmove-ov';el.className='ldmove-ov';el.innerHTML=`<div class="ldmove-card" role="dialog" aria-modal="true" aria-labelledby="ldmove-title"><div class="ldmove-head"><b id="ldmove-title">Move to category</b><button type="button" class="ldmove-x" aria-label="Close" onclick="LD.moveClose()">${I('x',16)}</button></div><p class="ldmove-sub">${esc(t.name||'Label')}</p><div class="ldmove-list">${cats.map(c=>`<button type="button" class="ldmove-opt ${cur===c.n?'on':''}" data-v="${esc(c.v)}" onclick="LD.movePick('${t.id}',this.dataset.v)">${esc(c.n)}</button>`).join('')}</div><button type="button" class="btn o" onclick="LD.moveNewCat('${t.id}')">+ New category</button><button type="button" class="btn o" onclick="LD.moveClose()">Cancel</button></div>`;el.addEventListener('click',e=>{if(e.target===el)LD.moveClose()});document.body.appendChild(el);const st={id,el};let ent=null;ent=mxOvPush('ldmove',reason=>{if(LD._move===st)LD._move=null;if(el&&el.parentNode)el.parentNode.removeChild(el)});st.entry=ent;this._move=st;const first=el.querySelector('.ldmove-opt.on')||el.querySelector('.ldmove-opt');if(first)setTimeout(()=>{try{if(first.isConnected)first.focus({preventScroll:true})}catch(e){}},30)},
 _moveCloseDom(){const m=this._move;if(!m)return;this._move=null;if(m.entry&&typeof MX_OV!=='undefined'&&MX_OV.indexOf(m.entry)>=0){mxOvCloseEntry(m.entry,'all')}else if(m.el&&m.el.parentNode)m.el.parentNode.removeChild(m.el)},
 moveClose(reason){const m=this._move;if(!m)return;if(m.entry&&typeof MX_OV!=='undefined'&&MX_OV.indexOf(m.entry)>=0){mxOvCloseEntry(m.entry,typeof reason==='string'?reason:'user')}else{this._move=null;if(m.el&&m.el.parentNode)m.el.parentNode.removeChild(m.el)}},
 movePick(id,v){this.catAssign(id,v||'');this.moveClose();this.popRefresh(id)},
 moveNewCat(id){const m=this._move,after=()=>{LD.labelCatNew(id)};if(!m){after();return}this.moveClose();after()},
 labelMovePick(id,name){this.movePick(id,name)},
 hsortMenu(btn){mxMenu(btn,[{value:'recent',label:'Recent'},{value:'name',label:'Name'},{value:'size',label:'Size'}],this.lsortMode||'recent',v=>{this.lsortMode=v;render()},'Sort labels')},
 labelRename(id){const t=(DB.d.labels||[]).find(x=>x.id===id);if(!t)return;mxPrompt('Label name',t.name||'').then(v=>{if(v===null)return;const n=String(v||'').trim();if(!n)return toast('Enter a label name');t.name=n.slice(0,60);t.updated=Date.now();DB.save();render();this.popRefresh(id);toast('Label renamed')})},
 labelDetails(id){const t=(DB.d.labels||[]).find(x=>x.id===id);if(!t)return;if(this._pop&&this._pop.id===id){this.popRefresh(id);return}if(this._pop)this.popClose();this.popOpen(id)},
 popHtml(t){const cat=this.labelCat(t);return `<div class="ldcpop-card" role="dialog" aria-modal="true" aria-labelledby="ldcpop-title"><div class="ldcpop-head"><div class="ldcpop-ttl"><b id="ldcpop-title">${esc(t.name||'Label')}</b><small>${esc(this.sizeText(t))} • ${(t.els||[]).length} items • ${esc(cat)}</small></div><button type="button" class="ldcpop-x" aria-label="Close" onclick="LD.popClose()">${I('x',18)}</button></div><div class="ldcpop-prev" id="ldcpop-prev"><canvas id="ldcpopcv" aria-label="Label preview"></canvas></div><div class="ldcpop-acts"><button type="button" class="btn b" onclick="LD.popOpenAct('${t.id}')">Open</button><button type="button" class="btn o" onclick="LD.popPrintAct('${t.id}')">Print</button><button type="button" class="btn o" onclick="LD.popDupAct('${t.id}')">Duplicate</button><button type="button" class="btn o" onclick="LD.popRenameAct('${t.id}')">Rename</button><button type="button" class="btn o" onclick="LD.popConvertAct('${t.id}')">Convert to form</button><button type="button" class="btn o ldwide" onclick="LD.popMoveAct('${t.id}')">Move to category</button><button type="button" class="btn o lddanger" onclick="LD.popDeleteAct('${t.id}')">Delete</button><button type="button" class="btn o" onclick="LD.popClose()">Close</button></div></div>`},
 popOpen(id){const t=(DB.d.labels||[]).find(x=>x.id===id);if(!t)return;if(this._pop)this._closePopDom();const el=document.createElement('div');el.id='ldcpop-ov';el.className='ldcpop-ov';el.innerHTML=this.popHtml(t);el.addEventListener('click',e=>{if(e.target===el)LD.popClose()});document.body.appendChild(el);const p={id,el};let ent=null;ent=mxOvPush('ldcpop',reason=>{if(LD._pop===p)LD._pop=null;if(el&&el.parentNode)el.parentNode.removeChild(el)});p.entry=ent;this._pop=p;setTimeout(()=>{if(LD._pop&&LD._pop.id===id)LD.popDraw(id)},30)},
 popRefresh(id){const p=this._pop;if(!p||(id&&p.id!==id))return;const t=(DB.d.labels||[]).find(x=>x.id===p.id);if(!t)return;if(p.el)p.el.innerHTML=this.popHtml(t);setTimeout(()=>{if(LD._pop===p)LD.popDraw(p.id)},20)},
 popDraw(id){const t=(DB.d.labels||[]).find(x=>x.id===id);if(!t)return;this.detailDraw(t,'ldcpopcv')},
 _closePopDom(){const p=this._pop;if(!p)return;if(p.entry&&typeof MX_OV!=='undefined'&&MX_OV.indexOf(p.entry)>=0){mxOvCloseEntry(p.entry,'all')}else{this._pop=null;if(p.el&&p.el.parentNode)p.el.parentNode.removeChild(p.el)}},
 popClose(reason){const p=this._pop;if(!p)return;if(p.entry&&typeof MX_OV!=='undefined'&&MX_OV.indexOf(p.entry)>=0){mxOvCloseEntry(p.entry,typeof reason==='string'?reason:'user')}else{this._pop=null;if(p.el&&p.el.parentNode)p.el.parentNode.removeChild(p.el)}},
 popOpenAct(id){this.popClose();LD.open(id)},
 popPrintAct(id){const t=(DB.d.labels||[]).find(x=>x.id===id);if(!t)return;this.popClose();this.T=JSON.parse(JSON.stringify(t));this.profileOnOpen(id);this.printSheet()},
 popDupAct(id){this.popClose();LD.dup(id)},
 popRenameAct(id){LD.rename(id)},
 popMoveAct(id){LD.labelMoveSheet(id)},
 popDeleteAct(id){LD.rm(id)},
 popConvertAct(id){this.popClose();this.formConvertDrawn('label',id)},
 popAfterDelete(id){const p=this._pop;if(!p||p.id!==id)return;this.popClose();},
 async detailDraw(t,canvasId){const cv=$('#'+(canvasId||'ldcpopcv'));if(!cv)return;try{const b=await this.bitmap(t,this.sampleVars(),300);if(!cv.isConnected)return;const A=this.getPrintArea(t);let sx=0,sy=0,sw=b.width,sh=b.height;const dm=b.width/Math.max(1,+t.w||1);if(A.rat&&A.tail>0){sw=Math.max(1,Math.min(b.width,Math.round(A.tailStart*dm)));const top=Math.max(0,Math.min(+t.h||0,A.top||0)),bot=Math.max(top,Math.min(+t.h||0,(+t.h||0)-(A.bottom||0)));sy=Math.max(0,Math.min(b.height-1,Math.round(top*dm)));const ey=Math.max(sy+1,Math.min(b.height,Math.round(bot*dm)));sh=Math.max(1,ey-sy)}cv.width=sw;cv.height=sh;const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,sw,sh);c.drawImage(b,sx,sy,sw,sh,0,0,sw,sh)}catch(e){}},
 fav(id){const t=(DB.d.labels||[]).find(x=>x.id===id);if(!t)return;t.fav=!t.fav;DB.save();const b=document.querySelector(`.lhfav[data-id="${id}"]`);if(b){b.classList.toggle('on',!!t.fav);b.textContent=t.fav?'★':'☆';b.setAttribute('aria-label',t.fav?'Remove from favourites':'Add to favourites');b.setAttribute('aria-pressed',t.fav?'true':'false')}const fe=$('#lrail button:nth-child(2) em');if(fe)fe.textContent=(DB.d.labels||[]).filter(x=>x.fav).length;if(this.lcatFilter==='fav')render()},
 hcard(t){const cat=this.labelCat(t),fav=!!t.fav;return `<div class="card lhcard" data-name="${esc(String(t.name||'').toLowerCase())}" data-size="${esc(this.sizeText(t))}" data-cat="${esc(cat)}" data-fav="${fav?1:0}" onclick="LD.labelDetails('${t.id}')"><div class="lhthumb"><div class="lhact"><button type="button" class="lhfav ${fav?'on':''}" data-id="${t.id}" aria-label="${fav?'Remove from favourites':'Add to favourites'}" aria-pressed="${fav?'true':'false'}" onclick="event.stopPropagation();LD.fav('${t.id}')">${fav?'★':'☆'}</button><button type="button" class="lhmenu" aria-label="Label actions" onclick="event.stopPropagation();LD.labelDetails('${t.id}')">${I('dots',18)}</button></div><div class="lhprev"><img data-lid="${t.id}" alt=""></div></div><div class="lhmeta"><div class="lhm"><b>${esc(t.name)}</b><small>${esc(this.sizeText(t))} • ${(t.els||[]).length} items</small></div></div></div>`},
 hmenu(btn,id){mxMenu(btn,[{value:'rename',label:'Rename'},{value:'dup',label:'Duplicate'},{value:'move',label:'Move to category'},{value:'details',label:'Details'},{value:'delete',label:'Delete'}],'',v=>{if(v==='rename')LD.rename(id);else if(v==='dup')LD.dup(id);else if(v==='move')LD.labelMoveMenu(btn,id);else if(v==='details')LD.labelDetails(id);else if(v==='delete')LD.rm(id)},'Label actions')},
 /* ---------- built-in templates (22K-2) ---------- */
 tplList(){return Array.isArray(window.MX_TEMPLATES)?window.MX_TEMPLATES:[]},
 tplGet(id){return this.tplList().find(t=>t.id===id)||this.preset(id)},
 tplCatName(c){return {jewellery:'Jewellery',garment:'Garment',garments:'Garment',retail:'Retail',food:'Food',shipping:'Shipping',office:'Office'}[c]||c},
 tplBest(t){const m={jewellery:'Ring, bangle and necklace tags',garment:'Clothing size and care tags',garments:'Clothing size and care tags',retail:'Shelf, MRP and product tags',food:'Food packs, batch and expiry labels',shipping:'Courier, parcel and address labels',office:'Files, assets, badges and cables'};return (t&&t.best)||m[t&&t.cat]||'General purpose labels'},
 tplWhat(t){const w=t&&Array.isArray(t.what)?t.what.filter(Boolean).slice(0,3):[];return w.length?w:['Ask fields at print','Thermal-safe 1-bit design','Sample values ready']},
 tplIncluded(t){return (t&&t.included)||'Ask fields, sample values, thermal-safe rules'},
 tplEls(t){return (t&&(t.elements||t.els))||[]},
 tplPaid(t){return !!(t&&(t.isPaid||t.preset))},
 tplCard(t){const cat=this.tplCatName(t.cat),paid=this.tplPaid(t),lock=paid&&!this.pro(),src=paid?'Built-in':'Legacy';return `<div class="card tplcard drawncard" data-name="${esc(String(t.name||'').toLowerCase())}" data-cat="${esc(String(cat).toLowerCase())}" data-source="${esc(src.toLowerCase())}" onclick="LD.tplDetails('${t.id}')"><div class="tplthumb"><img data-tpl="${t.id}" alt=""></div>${paid?`<span class="tplpro" aria-label="Pro template">${I('crown',13)}${lock?`<i class="tpllock" aria-label="Locked">${I('lock',9)}</i>`:''}</span>`:''}<div class="tplmeta"><b>${esc(t.name)}</b><small>${t.w} × ${t.h} mm</small><div class="tpltags"><span class="tplcat">${esc(cat)}</span><span class="tplcat tplsrc">${src}</span></div></div><div class="tplacts"><button type="button" class="tplconv" onclick="event.stopPropagation();LD.formConvertDrawn('builtin','${t.id}')">Convert to form</button></div></div>`},
 drawnLabelCard(t){const cat=this.labelCat(t);return `<div class="card tplcard drawncard" data-name="${esc(String(t.name||'').toLowerCase())}" data-cat="${esc(String(cat).toLowerCase())}" data-source="saved" onclick="LD.labelDetails('${t.id}')"><div class="tplthumb"><img data-lid="${t.id}" alt=""></div><div class="tplmeta"><b>${esc(t.name)}</b><small>${t.w} × ${t.h} mm</small><div class="tpltags"><span class="tplcat">${esc(cat)}</span><span class="tplcat tplsrc">Saved</span></div></div><div class="tplacts"><button type="button" class="tplconv" onclick="event.stopPropagation();LD.formConvertDrawn('label','${t.id}')">Convert to form</button></div></div>`},
 tplFields(t){const a=[],seen={},nice={gross:'Weight',net:'Net weight',price:'Price',purity:'Purity',huid:'HUID',code:'Code',date:'Date',mrp:'MRP',order:'Order ID',buyer:'Customer',seller:'From',shop:'Shop name',gstin:'GSTIN',address:'Address',name:'Name',item:'Item'};const add=n=>{n=String(n||'').trim();if(!n||seen[n.toLowerCase()])return;seen[n.toLowerCase()]=1;a.push(n)},scan=x=>(String(x||'').match(/\{\{\s*([^}#][^}]*?)\s*\}\}/g)||[]).forEach(tok=>{const k=tok.replace(/[{}]/g,'').trim().toLowerCase();add(nice[k]||tok.replace(/[{}]/g,'').trim())});this.tplEls(t).forEach(e=>{if(e.ask&&e.ask.name)add(e.ask.name);scan(e.text);scan(e.rows&&JSON.stringify(e.rows))});return a.slice(0,4).join(', ')||'None — fixed sample values'},
 tplLoad(){if(window.MX_TEMPLATES)return Promise.resolve();if(this._tplP)return this._tplP;this._tplP=new Promise((res,rej)=>{const s=document.createElement('script');s.src='js/templates.js';s.onload=()=>{this._tplP=null;res()};s.onerror=()=>{this._tplP=null;rej(new Error('Templates failed to load'))};(document.head||document.body).appendChild(s)});return this._tplP},
 tplOpen(){this.land='tpl';this.tplCat=this.tplCat||'all';if(this.tplq===undefined)this.tplq='';render();if(!window.MX_TEMPLATES)this.tplLoad().then(()=>{if(this.land==='tpl')render()}).catch(()=>{if(this.land==='tpl'){this.land='home';render();toast('Templates could not load')}})},
 tplCatSet(c){this.tplCat=c||'all';render()},
 tplSearch(v){this.tplq=v;this.tplFilter()},
 tplFilter(){const q=String(this.tplq||'').trim().toLowerCase(),fcards=$$('#formgrid .tplcard'),dcards=$$('#tplgrid .tplcard'),match=c=>!q||String(c.dataset.name||'').includes(q)||String(c.dataset.cat||'').includes(q)||String(c.dataset.source||'').includes(q);let fn=0,dn=0;fcards.forEach(c=>{const ok=match(c);c.classList.toggle('hide',!ok);if(ok)fn++});dcards.forEach(c=>{const ok=match(c);c.classList.toggle('hide',!ok);if(ok)dn++});const n=fn+dn,cnt=$('#tplcount');if(cnt)cnt.textContent=n+' template'+(n===1?'':'s');const fc=$('#formcount');if(fc)fc.textContent=fn;const dc=$('#drawncount');if(dc)dc.textContent=dn;const e=$('#tplnone');if(e)e.classList.toggle('hide',n>0);const fne=$('#formnone');if(fne)fne.classList.toggle('hide',fn>0||n===0);const dne=$('#drawnnone');if(dne)dne.classList.toggle('hide',dn>0||n===0)},
 tplClearSearch(){this.tplq='';render()},
 tplUnlock(id){const t=this.tplGet(id);if(!t)return;this._upT=t;this.buyTemplate()},
 tplPreviewOnly(id){const t=this.tplGet(id);if(t)this.upgradeSheet(t)},
 tplPage(){const F=this.formsApi(),list=this.tplList(),cat=this.tplCat||'all',cats=[['all','All'],['pro','Pro'],['shipping','Shipping'],['jewellery','Jewellery'],['garment','Garment'],['retail','Retail'],['food','Food'],['office','Office']],isPro=cat==='pro',P=this.presets()||[],q=String(this.tplq||'');
  const matchCat=raw=>{const c=String(raw||'').toLowerCase();return cat==='all'||c===cat||(cat==='garment'&&c==='garments')||(cat==='garments'&&c==='garment')};
  const forms=F?F.list():[],fShown=isPro?[]:forms.filter(t=>matchCat(t.category));
  const savedDrawn=isPro?[]:(DB.d.labels||[]),dLabels=savedDrawn.filter(t=>matchCat(String(this.labelCat(t)).toLowerCase())||matchCat(String(t.cat||'').toLowerCase()));
  const dBuilt=isPro?P:list.filter(t=>matchCat(t.cat));
  const formGrid=fShown.map(t=>this.formCard(t)).join('');
  const drawnGrid=dLabels.map(t=>this.drawnLabelCard(t)).join('')+dBuilt.map(t=>this.tplCard(t)).join('');
  const total=fShown.length+dLabels.length+dBuilt.length,loading=!isPro&&!list.length&&!dLabels.length;
  const chips=cats.map(([k,n])=>`<button type="button" class="${cat===k?'on':''}" onclick="LD.tplCatSet('${k}')">${k==='pro'?I('crown',14):''}${n}</button>`).join('');
  const formSec=`<div class="tplsec" data-section="forms"><div class="tplsech"><h2>Form templates</h2><span class="tplcount" id="formcount">${fShown.length}</span></div><div class="tplgrid" id="formgrid">${formGrid}</div><div class="lhempty tplsecnone ${fShown.length?'hide':''}" id="formnone"><b>${F?'No form templates in this view':'Form templates unavailable'}</b><small>${F?'Try another category or search.':'The form template module did not load.'}</small></div></div>`;
  const drawnSec=`<div class="tplsec" data-section="drawn"><div class="tplsech"><h2>Drawn templates</h2><span class="tplcount" id="drawncount">${dLabels.length+dBuilt.length}</span></div><div class="tplgrid" id="tplgrid">${drawnGrid}</div><div class="lhempty tplsecnone ${dLabels.length+dBuilt.length?'hide':''}" id="drawnnone"><b>${loading?'Loading drawn templates…':'No drawn templates in this view'}</b><small>${loading?'One moment while the original designs load.':'Old drawn labels and built-in layouts stay available in the existing editor.'}</small></div></div>`;
  return `<div class="tplpage"><div class="tplhead"><button class="btn o sm" onclick="LD.land='home';render()">${I('back',15)} Labels</button><h1>Templates</h1><p class="tplcount" id="tplcount">${total} template${total===1?'':'s'}</p></div><div class="tplbar"><div class="lsearch">${I('search',18)}<input id="tplq" type="search" placeholder="Search templates" autocomplete="off" value="${esc(q)}" oninput="LD.tplSearch(this.value)"></div><div class="lrail tplrail">${chips}</div></div>${formSec}${drawnSec}<div class="lhempty hide" id="tplnone"><b>No templates found</b><small>Try a different word or category, or clear the search to see all templates.</small><button class="btn b" onclick="LD.tplClearSearch()">Clear search</button></div></div>`},
 tplScaled(t,w,h){w=Math.max(10,+w||t.w);h=Math.max(8,+h||t.h);const A=this.area({w,h}),aw=A.rat?A.w:w,s=Math.min(aw/t.w,h/t.h),ox=(aw-t.w*s)/2,oy=(h-t.h*s)/2;return this.tplEls(t).map(e=>{const c=JSON.parse(JSON.stringify(e));c.x=+((+e.x||0)*s+ox).toFixed(2);c.y=+((+e.y||0)*s+oy).toFixed(2);c.w=+(Math.max(.2,(+e.w||0)*s)).toFixed(2);c.h=+(Math.max(.15,(+e.h||0)*s)).toFixed(2);if(e.fs)c.fs=Math.max(.8,+(e.fs*s).toFixed(2));if(e.sw)c.sw=Math.max(.08,+(e.sw*s).toFixed(2));if(e.r)c.r=+(e.r*s).toFixed(2);if(e.outlineMm)c.outlineMm=Math.max(.05,+(e.outlineMm*s).toFixed(2));if(e.radiusMm)c.radiusMm=+(e.radiusMm*s).toFixed(2);c.id=uid();this.clampEl({w,h},c);return c})},
 tplLabel(t,w,h){const nw=Math.max(10,+w||t.w),nh=Math.max(8,+h||t.h),cat={jewellery:'jewellery',garment:'garments',garments:'garments',retail:'garments',food:'food',shipping:'shipping',office:'other'}[t.cat]||'food',c=newT({name:t.name,w:nw,h:nh,cat,els:this.tplScaled(t,nw,nh)});c.rattail=this.geomFor(nw,nh);c.tplSample=1;return c},
 tplThumb(img){if(!img||img.dataset.ldThumb||img.getAttribute('src'))return;const t=this.tplGet(img.dataset.tpl);if(!t)return;img.dataset.ldThumb='1';this._thumbs=this._thumbs||new Map();const k='tpl|'+t.id;if(this._thumbs.has(k)){img.src=this._thumbs.get(k);return}this.bitmap(this.tplLabel(t,t.w,t.h),this.sampleVars(),100).then(b=>{const u=b.toDataURL('image/png');this._thumbs.set(k,u);if(this._thumbs.size>160)this._thumbs.delete(this._thumbs.keys().next().value);img.src=u}).catch(()=>{delete img.dataset.ldThumb})},
 async tplPreview(id,t,w,h,dpi){const cv=$('#'+id);if(!cv)return;try{const b=await this.bitmap(this.tplLabel(t,w,h),this.sampleVars(),dpi||160);cv.width=b.width;cv.height=b.height;cv.style.width='auto';cv.style.height='auto';cv.style.maxWidth='100%';cv.style.maxHeight='220px';cv.getContext('2d').drawImage(b,0,0)}catch(e){}},
 tplDetails(id){const t=this.tplGet(id);if(!t)return;const paid=this.tplPaid(t),lock=paid&&!this.pro(),cat=this.tplCatName(t.cat),best=this.tplBest(t),fld=this.tplFields(t);openSheet(`<h3>${esc(t.name)}</h3><div class="tpldet"><div class="tpldetprev"><canvas id="tplpv"></canvas></div><div class="tplfacts"><div><span>Source</span><b>${paid?'Built-in drawn':'Legacy drawn'}</b></div><div><span>Size</span><b>${t.w} × ${t.h} mm</b></div><div><span>Category</span><b>${esc(cat)}</b></div>${paid?`<div class="full"><span>Plan</span><b class="tplplan">${I('crown',13)} Pro template${lock?' • Locked':''}</b></div>`:''}<div class="full"><span>Best for</span><b>${esc(best)}</b></div><div class="full"><span>Fields to change at print</span><b>${esc(fld)}</b></div><div class="full"><span>Included</span><b>${esc(this.tplIncluded(t))}</b></div><div class="full tplwhat"><span>What you get</span><ul>${this.tplWhat(t).map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div></div></div><div class="ldnewacts">${lock?`<button class="btn b" onclick="LD.tplUnlock('${t.id}')">${I('crown',18)} Unlock Pro</button><button class="btn o" onclick="LD.tplPreviewOnly('${t.id}')">${I('eye',16)} Preview</button>`:`<button class="btn b" onclick="LD.tplUseSheet('${t.id}')">${I('plus',18)} Use template</button>`}<button class="btn o" onclick="LD.formConvertDrawn('builtin','${t.id}')">${I('edit',16)} Convert to form</button></div>`,'bottom');setTimeout(()=>this.tplPreview('tplpv',t,t.w,t.h,203),40)},
 tplUseSheet(id){const t=this.tplGet(id);if(!t)return;this._tplUse={id,w:t.w,h:t.h,mode:'keep'};const rs=this.recentSizes();openSheet(`<h3>Use template</h3><p class="mut" style="margin:2px 0 10px">${esc(t.name)} • ${t.w} × ${t.h} mm</p><label class="lb">Size</label><div class="ldchips" id="tpl_mode"><button type="button" class="on" data-m="keep" onclick="LD.tplMode('keep')">Template size (${t.w} × ${t.h} mm)</button><button type="button" data-m="custom" onclick="LD.tplMode('custom')">Change size</button></div><div id="tpl_custom" class="hide"><div class="fg"><div><label class="lb">Width</label><div class="ldstep"><button type="button" aria-label="Narrower" onclick="LD.tplStep('w',-.5)">−</button><b id="tpl_w_v">${t.w.toFixed(1)} mm</b><button type="button" aria-label="Wider" onclick="LD.tplStep('w',.5)">+</button></div></div><div><label class="lb">Height</label><div class="ldstep"><button type="button" aria-label="Shorter" onclick="LD.tplStep('h',-.5)">−</button><b id="tpl_h_v">${t.h.toFixed(1)} mm</b><button type="button" aria-label="Taller" onclick="LD.tplStep('h',.5)">+</button></div></div></div>${rs.length?`<label class="lb">Recent sizes</label><div class="ldchips">${rs.map(x=>`<button type="button" data-w="${x[0]}" data-h="${x[1]}" onclick="LD.tplSize(this.dataset.w,this.dataset.h)">${x[0]} × ${x[1]} mm</button>`).join('')}</div>`:''}</div><div class="ldnewacts"><button class="btn o" onclick="LD.tplDetails('${t.id}')">Back</button><button class="btn b" onclick="LD.tplCreate()">Create label</button></div>`,'bottom')},
 tplMode(m){const u=this._tplUse;if(!u)return;u.mode=m;const c=$('#tpl_custom');if(c)c.classList.toggle('hide',m!=='custom');const g=$('#tpl_mode');if(g)[...g.children].forEach(b=>b.classList.toggle('on',b.dataset.m===m));this.tplCustomSync()},
 tplStep(k,d){const u=this._tplUse;if(!u)return;u[k]=Math.max(k==='w'?10:8,Math.min(150,Math.round(((+u[k]||0)+d)*2)/2));this.tplCustomSync()},
 tplSize(w,h){const u=this._tplUse;if(!u)return;u.w=Math.max(10,+w||u.w);u.h=Math.max(8,+h||u.h);this.tplMode('custom');this.tplCustomSync()},
 tplCustomSync(){const u=this._tplUse;if(!u)return;const w=$('#tpl_w_v'),h=$('#tpl_h_v');if(w)w.textContent=(+u.w).toFixed(1)+' mm';if(h)h.textContent=(+u.h).toFixed(1)+' mm'},
 tplCreate(){const u=this._tplUse,t=u&&this.tplGet(u.id);if(!t)return;const w=+u.w||t.w,h=+u.h||t.h,c=this.tplLabel(t,w,h);this.rememberSize(w,h);DB.d.labels.push(c);DB.save();closeAll();this.T=c;this.open();toast('Template added')},
 hsearch(v){this.hq=v;this.hfilter()},
 hsizeSet(v){this.hsz=v||'all';const g=$('#lhsize');if(g)[...g.children].forEach(b=>b.classList.toggle('on',b.dataset.s===this.hsz));const b=$('#lhsizeb');if(b){const on=this.hsz!=='all';b.classList.toggle('on',on);const t=b.querySelector('span');if(t)t.textContent=on?this.hsz:'Size'}this.hfilter()},
 hsizeMenu(btn){const sizes=[...new Set((DB.d.labels||[]).map(t=>this.sizeText(t)))],items=[{value:'all',label:'All sizes'}].concat(sizes.map(s=>({value:s,label:s})));mxMenu(btn,items,this.hsz||'all',v=>this.hsizeSet(v),'Size')},
 hfilter(){const q=String(this.hq||'').trim().toLowerCase(),s=this.hsz||'all';let n=0,all=0;$$('.lhgrid .lhcard').forEach(c=>{all++;const ok=(!q||String(c.dataset.name||'').includes(q))&&(s==='all'||c.dataset.size===s);c.classList.toggle('hide',!ok);if(ok)n++});const e=$('#lhno');if(e)e.classList.toggle('hide',!all||n>0)},
 /* ---------- printing ---------- */
 srcVars(id){const p=DB.d.prods.find(x=>x.id===id),d=new Date(),v={...this.sampleVars()};if(p)Object.assign(v,{name:p.name,price:inr(p.price),mrp:inr(p.price),code:p.bc||'',ean:p.bc||'',cat:p.cat||'',date:d.toLocaleDateString('en-IN'),time:d.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}),shop:DB.d.set.name||v.shop});return v},
 printPlan(){const T=this.T;if(!T)return null;const ds=T.dsId?this.dsGet(T.dsId):null,n=ds?(ds.rows||[]).length:0;if(!n)return null;
  if(this._prLabel!==T.id){this._prLabel=T.id;this._prMode='current';this._prFrom=1;this._prTo=n;this._prCopies=1}
  const cur=Math.max(0,Math.min(n-1,+T.dsRec||0)),mode=['current','all','range'].includes(this._prMode)?this._prMode:'current';let from=Math.max(1,Math.min(n,+this._prFrom||1)),to=Math.max(1,Math.min(n,+this._prTo||n));if(to<from)to=from;const copies=Math.max(1,Math.min(99,+this._prCopies||1)),recs=[];
  const rpt=this.tabDataRpt(T),anc=rpt>0?this.tabAnchor(T,cur):0;
  if(rpt>0){if(mode==='current')recs.push(this.tabGroupStart(T,cur));else if(mode==='all'){for(let i=anc;i<n;i+=rpt)recs.push(i)}else{let st=Math.floor((from-1)/rpt)*rpt,td=this.tabDataEl(T);if(td&&this.tabDataGet(td).start==='current'&&anc>st&&anc<=to-1)st=anc;for(let i=st;i<=to-1&&i<n;i+=rpt)recs.push(i)}}else if(mode==='current')recs.push(cur);else if(mode==='all'){for(let i=0;i<n;i++)recs.push(i)}else{for(let i=from-1;i<to;i++)recs.push(i)}
  return{n,mode,from,to,copies,cur,recs,total:recs.length*copies}},
 prRecSec(p){if(!p)return'';const too=p.total>500;return `<div class="panel card" style="padding:12px;margin:10px 0"><b style="font-size:13px">Records</b><div class="ldchips" style="margin-top:8px">${[['current','Current'],['all','All'],['range','Range']].map(([k,l])=>`<button type="button" class="${p.mode===k?'on':''}" onclick="LD.prRecMode('${k}')">${l}</button>`).join('')}</div>${p.mode==='range'?`<div class="fg"><div><label class="lb">From</label><div class="ldstep"><button type="button" aria-label="Earlier from" onclick="LD.prRecStep('from',-1)">−</button><b>${p.from}</b><button type="button" aria-label="Later from" onclick="LD.prRecStep('from',1)">+</button></div></div><div><label class="lb">To</label><div class="ldstep"><button type="button" aria-label="Earlier to" onclick="LD.prRecStep('to',-1)">−</button><b>${p.to}</b><button type="button" aria-label="Later to" onclick="LD.prRecStep('to',1)">+</button></div></div></div>`:''}<label class="lb">Copies per record</label><div class="ldstep" style="max-width:240px"><button type="button" aria-label="Fewer copies" onclick="LD.prRecStep('copies',-1)">−</button><b>${p.copies}</b><button type="button" aria-label="More copies" onclick="LD.prRecStep('copies',1)">+</button></div><p class="mut" id="pr_total" style="font-size:12px;margin:0">${p.total} labels</p>${too?'<div class="ldmsg bad" style="margin:8px 0 0">Max 500 labels per batch</div>':''}</div>`},
 prRecMode(m){this._prMode=['current','all','range'].includes(m)?m:'current';this.prRecRefresh()},
 prRecStep(k,d){const p=this.printPlan();if(!p)return;if(k==='copies')this._prCopies=Math.max(1,Math.min(99,p.copies+d));else if(k==='from'){this._prFrom=Math.max(1,Math.min(p.n,p.from+d));if(this._prTo<this._prFrom)this._prTo=this._prFrom}else{this._prTo=Math.max(1,Math.min(p.n,p.to+d));if(this._prFrom>this._prTo)this._prFrom=this._prTo}this.prRecRefresh()},
 prRecRefresh(){const p=this.printPlan(),w=$('#pr_recsec');if(w&&p)w.innerHTML=this.prRecSec(p);const g=$('#pr_go');if(g&&p)g.disabled=p.total>500},
 prQty(d){const f=$('#pr_n'),b=$('#pr_qty_v');if(!f)return;const v=Math.max(1,Math.min(500,(+f.value||1)+d));f.value=v;if(b)b.textContent=v+(v===1?' label':' labels');this.prev()},
 batchSheet(done,total,wait){const cur=Math.min(done+1,total);if(!this._batchOpen){this._batchOpen=true;openSheet(`<h3>Printing</h3><p class="mut" id="batch_prog">Printing ${cur} of ${total}</p><div class="acts"><button type="button" class="btn o" onclick="LD.batchCancel()">Cancel</button></div>`)}else{const p=$('#batch_prog');if(p)p.textContent=wait?'Waiting for printer…':'Printing '+cur+' of '+total}},
 batchCancel(){this._batchCancel=true;toast('Cancelling…')},
 /* ---- 22M-5: print direction memory + head/tail test (rat-tail only) ---- */
 printDir(T){const t=T||this.T||{};if(+t.printDir===0||+t.printDir===180)return +t.printDir;if(this.getPrintArea(t).rat&&+t.dir!==180){try{const p=typeof LabelPrint!=='undefined'?LabelPrint.profile(t):{};if(+p.lpPrintDir===180)return 180}catch(e){}}return 0},
 dirView(T){const t=T||this.T||{};const d=this.printDir(t);if(d===180)return 180;if(this.getPrintArea(t).rat&&+t.dir===180)return 180;return d},
 dirUnset(T){const t=T||this.T||{};if(!this.getPrintArea(t).rat)return false;const set=v=>+v===0||+v===180;if(set(t.printDir))return false;if(+t.dir===180)return false;try{const a=typeof this.profileList==='function'?this.profileList():[],p=t.profileId?a.find(x=>x.id===t.profileId):null,own=p&&p.lpPrintDir!==undefined?p.lpPrintDir:(DB.d&&DB.d.set?DB.d.set.lpPrintDir:undefined);if(set(own))return false}catch(e){}return true},
 rot180(cv){const o=document.createElement('canvas');o.width=cv.width;o.height=cv.height;const c=o.getContext('2d');c.translate(cv.width,cv.height);c.rotate(Math.PI);c.drawImage(cv,0,0);return o},
 applyDir(cv,T){return this.printDir(T||this.T)===180?this.rot180(cv):cv},
 applyDirCvs(list,T){const a=list||[];return this.printDir(T||this.T)===180?a.map(cv=>this.rot180(cv)):a},
 savePrinterDir(v){try{const T=this.T||{};if(T.profileId){const a=this.profileList(),p=a.find(x=>x.id===T.profileId);if(p){p.lpPrintDir=v===180?180:0;this.profileSaveStore(a,T.profileId);return}}DB.d.set.lpPrintDir=v===180?180:0;DB.save()}catch(e){}},
 persistDir(){const T=this.T;if(!T)return;T.updated=Date.now();try{const rec=(DB.d.labels||[]).find(x=>x.id===T.id);if(rec){rec.printDir=T.printDir;rec.dir=T.dir;rec.updated=T.updated;DB.save()}}catch(e){}},
 dirSyncDom(){const d=this.dirView(this.T);document.querySelectorAll('[data-dir]').forEach(b=>b.classList.toggle('on',+b.dataset.dir===d));const h=$('#dir_hint');if(h)h.style.display='none'},
 setDir(v){const T=this.T;if(!T)return;const d=v===180?180:0;T.printDir=d;if(+T.dir===180)T.dir=0;if(this._dirRemember!==false&&this.getPrintArea(T).rat)this.savePrinterDir(d);this.push();this.persistDir();this.dirSyncDom();toast(d===180?'Direction: Rotate 180':'Direction: Normal')},
 dirRememberT(){this._dirRemember=this._dirRemember===false;const b=$('#dir_rem');if(b)b.classList.toggle('on',this._dirRemember!==false)},
 dirRowHtml(){const T=this.T;if(!T)return '';if(!this.getPrintArea(T).rat)return '';const d=this.dirView(T),rem=this._dirRemember!==false;return `<label class="lb" style="margin-top:12px">Direction</label><div class="ldchips" style="margin:0 0 8px"><button type="button" data-dir="0" class="${d===0?'on':''}" onclick="LD.setDir(0)">Normal</button><button type="button" data-dir="180" class="${d===180?'on':''}" onclick="LD.setDir(180)">Rotate 180</button></div><div class="ldchips" style="margin:0 0 8px"><button type="button" id="dir_rem" class="${rem?'on':''}" onclick="LD.dirRememberT()">Remember for this printer</button></div><button type="button" class="btn o w" onclick="LD.headTailTest()">${I('printer',16)} Head / Tail test</button>${this.dirUnset(T)?'<p class="ldhint" id="dir_hint">Run Head/Tail test once to set direction</p>':''}`},
 dirAskSheet(){openSheet(`<h3>Head / Tail</h3><p class="mut">Did HEAD print on the head part, away from the tail?</p><div class="ldchips" style="margin:0 0 12px"><button type="button" class="on" onclick="LD.dirAnswer(1)">Yes</button><button type="button" onclick="LD.dirAnswer(0)">No, flip 180</button></div>`)},
 dirAnswer(ok){const T=this.T;if(!T)return;const cur=this.dirView(T);this.setDir(ok?cur:(cur===180?0:180));openSheet(`${this.sheetDone('LD.printSheet()')}<h3>Head / Tail</h3><p class="mut">${ok?'Direction confirmed.':'Direction flipped 180°. '+ (this._dirRemember!==false?'Saved for this printer.':'Not saved for this printer.')}</p><div class="acts"><button class="btn b" onclick="LD.headTailTest()">Print test again</button></div>`)},
 async headTailTest(){const T=this.T;if(!T)return;if(typeof LabelPrint==='undefined'||typeof Thermal==='undefined')return toast('Printer not available');const dpi=LabelPrint.profile(T).lpDpi||203,dm=dpi/25.4,W=Math.max(1,Math.round(T.w*dm)),H=Math.max(1,Math.round(T.h*dm)),A=this.getPrintArea(T),cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,W,H);c.fillStyle='#000';c.strokeStyle='#000';const x1=Math.max(1,Math.round(A.tailStart*dm)),y0=Math.max(0,Math.round((A.top||0)*dm)),y1=Math.min(H,Math.round((T.h-(A.bottom||0))*dm)),ph=Math.max(1,y1-y0),fs=Math.max(8,Math.round(ph*.4));c.font=`800 ${fs}px Sora, system-ui, sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillText('HEAD',x1/2,y0+ph*.34);const ay=y0+ph*.72,bx0=x1*.12,bx1=x1*.88,ah=Math.max(3,Math.round(ph*.08));c.lineWidth=Math.max(2,Math.round(ph*.03));c.beginPath();c.moveTo(bx0,ay);c.lineTo(bx1,ay);c.stroke();c.beginPath();c.moveTo(bx1,ay);c.lineTo(bx1-ah*1.6,ay-ah);c.lineTo(bx1-ah*1.6,ay+ah);c.closePath();c.fill();const out=this.dirView(T)===180?this.rot180(cv):cv;if(!(await printerOk()))return;try{const bytes=LabelPrint.bytes(Object.assign({},T,{dir:0}),this.bits(this.fitCv(out)),1);await Thermal.send(bytes);toast('Head / Tail test sent');this.dirAskSheet()}catch(e){toast('Test failed: '+(e.message||e))}},
 printSheet(){const T=this.T;if(!T)return;if(!T.els.length)return toast('Add something to the label first');if(this.askFields().length)return this.askPrintSheet();this.pctx=this.freshCtx();this.printVars='';const P=DB.d.prods,inputs=this.inputEls(),lists=this.listEls(),reads=this.readEls(),batch=this.dbBatchEl(),rows=batch?this.dataRows(batch.src):[];
  const inp=inputs.map(e=>`<div class="full"><label class="lb">${esc((e.src&&e.src.label)||'Enter value')}</label><input id="pcin_${e.id}" value="${esc((e.src&&e.src.def)||e.text||'')}" ${e.src&&e.src.min?`minlength="${e.src.min}"`:''} ${e.src&&e.src.max?`maxlength="${e.src.max}"`:''} oninput="LD.pctx.inputs['${e.id}']=this.value;LD.prev()"></div>`).join('');
  const lst=lists.map(e=>`<div class="full"><label class="lb">Pick value</label><select onchange="LD.pctx.lists['${e.id}']=this.value;LD.prev()">${((e.src&&e.src.items)||[]).map(x=>`<option value="${esc(x)}" ${((e.src&&e.src.def)===x)?'selected':''}>${esc(x)}</option>`).join('')}</select></div>`).join('');
  const rd=reads.map(e=>`<button class="btn o w" onclick="LD.readScan('${e.id}')">${I('scan',18)} ${esc((e.src&&e.src.prompt)||'Scan code')}</button>`).join('');
  const plan=this.printPlan();
  openSheet(`<h3>Print label</h3><label class="lb">Fill with item</label><select id="pr_item" onchange="LD.printVars=this.value;LD.prev()"><option value="">Sample values</option>${P.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>
  ${plan?'':(this.hasSerial()?`<label class="lb">Quantity</label><div class="ldstep" style="max-width:260px"><button type="button" aria-label="Fewer labels" onclick="LD.prQty(-1)">−</button><b id="pr_qty_v">1 label</b><button type="button" aria-label="More labels" onclick="LD.prQty(1)">+</button></div><input id="pr_n" type="hidden" value="1">`:`<label class="lb">Copies</label><div class="row lpcopies"><input id="pr_n" type="number" min="1" value="1" style="margin:0"><button class="btn o sm" onclick="const p=DB.d.prods.find(x=>x.id===$('#pr_item').value);$('#pr_n').value=Math.max(1,p?p.stock:1)">= stock</button></div>`)}
  ${plan?`<div id="pr_recsec">${this.prRecSec(plan)}</div>`:''}
  ${inp?`<div class="panel card" style="padding:12px;margin:10px 0"><b style="font-size:13px">Input form</b><p class="muted" style="font-size:12px;margin:2px 0 8px">Asked before printing, with min / max length.</p>${inp}</div>`:''}
  ${lst?`<div class="panel card" style="padding:12px;margin:10px 0"><b style="font-size:13px">Pick from list</b>${lst}</div>`:''}
  ${rd?`<div class="panel card" style="padding:12px;margin:10px 0"><b style="font-size:13px">Read &amp; print</b>${rd}</div>`:''}
  ${batch?`<div class="panel card" style="padding:12px;margin:10px 0"><b style="font-size:13px">Database / Excel</b><p class="muted" style="font-size:12px;margin:2px 0 8px">${rows.length} row(s) from ${esc(batch.src.source||'products')}</p><label class="chk"><input id="pr_batch" type="checkbox" checked> Print all rows (batch)</label></div>`:''}
  <label class="lb" style="margin-top:12px">Preview</label><div class="lprev"><canvas id="prv"></canvas></div><p class="muted" style="font-size:12px">Mode: ${({auto:'ESC/POS image',tsc:'TSC (TSPL)',zpl:'ZPL'})[T.mode]} • ${T.w}×${T.h}mm • ${typeof LabelPrint!=='undefined'?LabelPrint.profile().lpDpi:T.dpi} dpi</p>${T.mode==='auto'&&T.w*8>Paper.dots()?`<p class="danger" style="font-size:12.5px">Label is wider than your printer paper (${Math.floor(Paper.dots()/8)}mm). It will be scaled down.</p>`:''}
  ${typeof printerChip==='function'?printerChip():''}
  ${typeof LabelPrint!=='undefined'?(()=>{const lp=LabelPrint.profile(T),lc=LabelPrint.cal(T),ln=(LP_LANGS.find(x=>x[0]===LabelPrint.lang(T))||LP_LANGS[0])[1];return `${this.profileChipHtml()}<div class="lpstrip"><div><small>Printer profile</small><b>${esc(ln)} • ${lp.lpDpi} dpi • ${lp.lpSpeed} speed • ${lp.lpDensity} density</b><span class="lpcal2">X ${lc.x} mm - Y ${lc.y} mm - Gap ${lc.gap} mm</span></div><button class="btn o sm" onclick="LabelPrint.wizard()">${I('sliders',15)} Calibrate</button></div>`})():''}${this.dirRowHtml()}
  <div class="lpacts"><button type="button" class="btn b lpgo" id="pr_go" onclick="LD.doPrint(0)" ${plan&&plan.total>500?'disabled':''}>${I('printer',18)} Print now</button></div>`);this.prev();setTimeout(()=>{try{this.prerender()}catch(e){}},20)},
 async prev(){const T=this.T;if(!T)return;const ctx={...this.pctx,vars:this.srcVars(this.printVars||''),now:new Date()};await this.prep(T,ctx);const cv=$('#prv');if(!cv)return;const tw=this.muxW(T),ac=Math.max(1,Math.min(4,+T.across||1)),tgap=Math.max(0,Math.min(10,+T.gapMm||0)),s=Math.min(5,300/Math.max(1,tw),180/Math.max(1,T.h));cv.width=Math.max(1,Math.round(tw*s));cv.height=Math.max(1,Math.round(T.h*s));const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);for(let i=0;i<ac;i++){c.save();c.translate(i*(T.w+tgap)*s,0);this.paint(c,T,s,ctx,false);c.restore()}clearTimeout(this._preT);this._preT=setTimeout(()=>{try{this.prerender()}catch(e){}},500)},
 /* ---------- prerender one job: final bitmap + encoded bytes ---------- */
 preKey(T,n){try{const p=typeof LabelPrint!=='undefined'?LabelPrint.profile():{},lc=typeof LabelPrint!=='undefined'?LabelPrint.cal(T):{};return [T.id,T.updated||T.lastOpened||'',T.mode,T.w,T.h,T.dir,this.printDir(T),T.flip,T.across||1,T.gapMm||0,T.paper||'',T.gap||0,T.tear||'',T.profileId||'',p.lpDpi,p.lpSpeed,p.lpDensity,p.lpPrintMode,p.lpSensor,p.lpGap,lc.x,lc.y,lc.gap,typeof LabelPrint!=='undefined'?LabelPrint.lang(T):'',JSON.stringify(this.pctx||{}),this.printVars||'',n,T.els.length,JSON.stringify((T.els||[]).map(e=>[e.id,e.type,e.text]))].join('|')}catch(e){return''}},
 preStatic(T){return !T.tplSample&&!(T.els||[]).some(e=>e.type==='time'||(e.src&&['datetime','offset','counter'].includes(e.src.type)))},
 async prerender(){const T=this.T;if(!T||!T.els.length||typeof LabelPrint==='undefined')return;
  try{if(this.askFields().length||this.dbBatchEl()||this.hasSerial()||this.printPlan()||!this.preStatic(T)){this._pre=null;return}
   const n=Math.max(1,+((($('#pr_n')||{}).value))||1);if(n!==1){this._pre=null;return}
   const key=this.preKey(T,1);if(this._pre&&this._pre.key===key)return;
   const ctx={...this.pctx,vars:this.srcVars(this.printVars||''),now:new Date(),counters:{}};await this.prep(T,ctx);
   const dpi=LabelPrint.profile().lpDpi,mt=this.composeT(T),cv=this.applyDir(await this.bitmap(T,ctx,dpi),T),bits=this.bits(this.fitCv(cv)),bytes=LabelPrint.bytes(mt,bits,1);
   if(this.T!==T||this.preKey(T,1)!==key)return;
   this._pre={key,bitmap:cv,bits,bytes,ts:Date.now()}}catch(e){this._pre=null}},
 /* ---------- ask fill form (22J-quick-1) ---------- */
 askPrintSheet(){const T=this.T;if(!T)return;if(!T.els.length)return toast('Add something to the label first');
  if(this._sqT!==T.id){this._sqT=T.id;this._sq={};this._sqDate={};this._sqCopies=1}
  this.pctx=this.freshCtx();this.printVars='';const fields=this.askFields(),keep=this._askKeep;this._askKeep=null;
  this.pctx.asks={};fields.forEach(f=>{const v=keep&&keep[f.name]!==undefined?keep[f.name]:this.askDefault(f);this.pctx.asks[f.name]=v;if(f.type==='date')this.askDateInit(f)});
  const plan=this.printPlan(),mode=this._askMode==='fill'?'fill':'same',form=mode==='fill'?this.askFormHtml(fields):'';
  const seqDrv=mode==='fill'?this.seqInfo().drv:null;
  const copies=seqDrv?'':(plan?`<div id="pr_recsec">${this.prRecSec(plan)}</div>`:`<label class="lb">Copies</label><div class="ldstep" style="max-width:260px"><button type="button" aria-label="Fewer labels" onclick="LD.askQty(-1)">−</button><b id="pr_qty_v">1 label</b><button type="button" aria-label="More labels" onclick="LD.askQty(1)">+</button></div><input id="pr_n" type="hidden" value="1">`);
  const seqBad=seqDrv?this.seqBlocked():false;
  openSheet(`<h3>Print label</h3><div class="ldchips" id="ask_mode_chips"><button type="button" class="${mode==='same'?'on':''}" onclick="LD.askMode('same')">Same label</button><button type="button" class="${mode==='fill'?'on':''}" onclick="LD.askMode('fill')">Fill fields</button></div><p class="muted" style="font-size:12px;margin:0 0 8px">${mode==='same'?'Prints with saved values. Change copies only.':'Fill the asked fields, then print.'}</p>
  ${form}${copies}${seqDrv?`<div class="ldmsg" id="sqtotal" style="margin:8px 0 0">${this.seqTotalTxt()}</div>`:''}
  <label class="lb" style="margin-top:12px">Preview</label><div class="lprev"><canvas id="prv"></canvas></div><p class="muted" style="font-size:12px">Mode: ${({auto:'ESC/POS image',tsc:'TSC (TSPL)',zpl:'ZPL'})[T.mode]} • ${T.w}×${T.h}mm • ${typeof LabelPrint!=='undefined'?LabelPrint.profile().lpDpi:T.dpi} dpi</p>${T.mode==='auto'&&T.w*8>Paper.dots()?`<p class="danger" style="font-size:12.5px">Label is wider than your printer paper (${Math.floor(Paper.dots()/8)}mm). It will be scaled down.</p>`:''}
  ${typeof printerChip==='function'?printerChip():''}
  ${typeof LabelPrint!=='undefined'?(()=>{const lp=LabelPrint.profile(T),lc=LabelPrint.cal(T),ln=(LP_LANGS.find(x=>x[0]===LabelPrint.lang(T))||LP_LANGS[0])[1];return `${this.profileChipHtml()}<div class="lpstrip"><div><small>Printer profile</small><b>${esc(ln)} • ${lp.lpDpi} dpi • ${lp.lpSpeed} speed • ${lp.lpDensity} density</b><span class="lpcal2">X ${lc.x} mm - Y ${lc.y} mm - Gap ${lc.gap} mm</span></div><button class="btn o sm" onclick="LabelPrint.wizard()">${I('sliders',15)} Calibrate</button></div>`})():''}${this.dirRowHtml()}
  <div class="lpacts"><button type="button" class="btn b lpgo" id="pr_go" onclick="LD.doPrint(0)" ${seqBad||(plan&&plan.total>500)?'disabled':''}>${I('printer',18)} Print now</button></div>`);this.prev();const si=seqDrv?fields.indexOf(seqDrv):-1;if(si>=0)this.seqLive(si)},
 askMode(m){const cur=this.pctx&&this.pctx.asks;this._askMode=m==='fill'?'fill':'same';this._askKeep=cur?{...cur}:null;this.askPrintSheet()},
 askFormHtml(fields){return `<div class="panel card" style="padding:12px;margin:10px 0"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><b style="font-size:13px">Fill fields</b><button type="button" class="btn o sm" onclick="LD.askReset()">Reset</button></div>${fields.map((f,i)=>this.askFormField(f,i)).join('')}</div>`},
 askFormField(f,i){if(f.col)return `<div class="full" style="margin-top:10px"><label class="lb" style="margin-top:0">${esc(f.name)}</label><div class="ldmsg" style="margin:0"><b>From data</b> · ${esc(f.col)}</div></div>`;
  if(f.type==='date')return `<div class="full" style="margin-top:10px"><label class="lb" style="margin-top:0">${esc(f.name)}</label><div id="askdate_${i}">${this.askDateHtml(f,i)}</div></div>`;
  const val=(this.pctx.asks||{})[f.name]||'',num=f.type==='num',code=f.type==='code';
  return `<div class="full" style="margin-top:10px"><label class="lb" for="askin_${i}">${esc(f.name)}</label><input id="askin_${i}" value="${esc(val)}" ${num?'type="number" step="any" inputmode="decimal"':'type="text"'} ${code?'inputmode="latin" autocomplete="off" spellcheck="false"':''} oninput="LD.askSet(${i},this.value)"></div>${code?this.seqFieldHtml(f,i):''}<div class="ldmsg bad hide" id="askmsg_${i}"></div>`},
 askQty(d){const f=$('#pr_n'),b=$('#pr_qty_v');if(!f)return;const v=Math.max(1,Math.min(99,(+f.value||1)+d));f.value=v;if(b)b.textContent=v+(v===1?' label':' labels');this.prev()},
 askSet(i,v){const f=this.askFields()[i];if(!f)return;this.pctx.asks=this.pctx.asks||{};this.pctx.asks[f.name]=String(v==null?'':v);this.askCodeCheck(i);this.prev()},
 askCodeCheck(i){const f=this.askFields()[i];if(!f)return;let msg='';if(f.type==='code'&&this.seqCfg(f).mode!=='single'){const box=$('#askmsg_'+i);if(box)box.classList.add('hide');return}if(typeof Barcode!=='undefined'){for(const e of (this.T.els||[])){if(e.type!=='barcode'||!this.hasAsk(e)||String(e.ask.name).trim().toLowerCase()!==f.name.toLowerCase())continue;if(Barcode.is2D(e.sym||'code128'))continue;const r=Barcode.validate(e.sym||'code128',(this.pctx.asks||{})[f.name]||'');if(!r.ok){msg=r.msg||'Invalid code';break}}}const box=$('#askmsg_'+i);if(box){box.textContent=msg;box.classList.toggle('hide',!msg)}},
 askDateHtml(f,i){const n=f.name,d=this._askDates[n]||new Date(),fmt=this._askFmt[n]||'DD/MM/YYYY',inc=Math.max(0,Math.min(365,+((this._sqDate||{})[n]||0)));
  const perLabel=this.seqInfo().drv?`<label class="lb" style="margin-top:8px">Change per label</label><div class="ldstep" style="max-width:260px"><button type="button" aria-label="Fewer days" onclick="LD.askDateInc(${i},-1)">−</button><b>${inc===0?'Fixed':'+'+inc+' day'+(inc===1?'':'s')}</b><button type="button" aria-label="More days" onclick="LD.askDateInc(${i},1)">+</button></div>`:'';
  return `<div class="ldchips" style="margin:0 0 6px"><button type="button" onclick="LD.askDateSet(${i},0)">Today</button><button type="button" onclick="LD.askDateSet(${i},1)">Tomorrow</button><button type="button" onclick="LD.askDatePick(${i})">Pick</button></div><div class="fg"><div><label class="lb">Day</label><div class="ldstep"><button type="button" aria-label="Earlier day" onclick="LD.askDateStep(${i},'day',-1)">−</button><b>${d.getDate()}</b><button type="button" aria-label="Later day" onclick="LD.askDateStep(${i},'day',1)">+</button></div></div><div><label class="lb">Month</label><div class="ldstep"><button type="button" aria-label="Earlier month" onclick="LD.askDateStep(${i},'month',-1)">−</button><b>${d.getMonth()+1}</b><button type="button" aria-label="Later month" onclick="LD.askDateStep(${i},'month',1)">+</button></div></div><div class="full"><label class="lb">Year</label><div class="ldstep" style="max-width:240px"><button type="button" aria-label="Earlier year" onclick="LD.askDateStep(${i},'year',-1)">−</button><b>${d.getFullYear()}</b><button type="button" aria-label="Later year" onclick="LD.askDateStep(${i},'year',1)">+</button></div></div></div><div class="ldmsg" style="margin:4px 0 6px">${esc(this.fmtDate(fmt,d))}</div><div class="ldchips" style="margin:0">${['DD/MM/YYYY','DD-MM-YY','DD MMM YYYY','MMM YYYY'].map(x=>`<button type="button" class="${fmt===x?'on':''}" onclick="LD.askDateFmt(${i},'${x}')">${x}</button>`).join('')}</div>${perLabel}`},
 askDateInit(f){const val=String((this.pctx.asks||{})[f.name]||'').trim(),M=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];let dt=new Date();
  if(val){let m=val.match(/^(\d{1,2})[\/\- ]([A-Za-z]{3,}|\d{1,2})[\/\- ](\d{2,4})$/);
   if(m){const y=+m[3]<100?2000+ +m[3]:+m[3],mo=/^\d+$/.test(m[2])?+m[2]-1:M.indexOf(m[2].slice(0,3).toLowerCase());if(mo>=0&&mo<12)dt=new Date(y,mo,+m[1])}
   else{m=val.match(/^([A-Za-z]{3,})[\/\- ](\d{4})$/);if(m){const mo=M.indexOf(m[1].slice(0,3).toLowerCase());if(mo>=0)dt=new Date(+m[2],mo,1)}}}
  this._askDates[f.name]=dt;if(!this._askFmt[f.name])this._askFmt[f.name]='DD/MM/YYYY';this.pctx.asks[f.name]=this.fmtDate(this._askFmt[f.name],dt)},
 askDateSync(i){const f=this.askFields()[i];if(!f)return;this.pctx.asks[f.name]=this.fmtDate(this._askFmt[f.name]||'DD/MM/YYYY',this._askDates[f.name]||new Date());const w=$('#askdate_'+i);if(w)w.innerHTML=this.askDateHtml(f,i);this.prev()},
 askDateSet(i,add){const f=this.askFields()[i];if(!f)return;const d=new Date();d.setDate(d.getDate()+add);this._askDates[f.name]=d;this.askDateSync(i)},
 askDateStep(i,part,d){const f=this.askFields()[i];if(!f)return;const dt=new Date(this._askDates[f.name]||new Date());if(part==='day')dt.setDate(dt.getDate()+d);else if(part==='month')dt.setMonth(dt.getMonth()+d);else dt.setFullYear(dt.getFullYear()+d);this._askDates[f.name]=dt;this.askDateSync(i)},
 askDateFmt(i,fmt){const f=this.askFields()[i];if(!f)return;this._askFmt[f.name]=fmt;this.askDateSync(i)},
 askDatePick(i){const f=this.askFields()[i];toast('Use Day, Month and Year for '+(f?f.name:'date'))},
 askDateInc(i,d){const f=this.askFields()[i];if(!f)return;this._sqDate=this._sqDate||{};this._sqDate[f.name]=Math.max(0,Math.min(365,+((this._sqDate[f.name]||0))+d));this.askDateSync(i)},
 askReset(){const keep={};for(const f of this.askFields()){keep[f.name]=f.def||'';if(f.type==='date'){this._askDates[f.name]=new Date();this.pctx.asks[f.name]=f.def||''}}this._askKeep=keep;this.askPrintSheet();toast('Fields reset')},
 /* ---------- sequences: range / list (22J-quick-2) ---------- */
 seqCfg(f){const n=f.name,s=this._sq||(this._sq={});return s[n]||(s[n]={mode:'single',first:'',last:'',step:1,list:'',auto:true})},
 seqInfo(){const fs=(this.askFields()||[]).filter(f=>f.type==='code'),drv=[];for(const f of fs){const c=this.seqCfg(f);if(c.mode==='range'||c.mode==='list')drv.push(f)}return{drv:drv[0]||null,extra:Math.max(0,drv.length-1)}},
 seqSym(name){for(const e of (this.T.els||[])){if(e.type!=='barcode'||!this.hasAsk(e))continue;if(String(e.ask.name).trim().toLowerCase()!==String(name).toLowerCase())continue;const s=String(e.sym||'').toLowerCase();if(['ean13','ean8','upca'].includes(s))return s}return ''},
 seqCheck(sym,code){try{const d=String(code||'').replace(/\D/g,'');if(sym==='ean13'&&d.length===12)return Barcode.ean13(d).text;if(sym==='ean8'&&d.length===7)return Barcode.ean8(d).text;if(sym==='upca'&&d.length===11)return Barcode.ean13('0'+d).text.slice(1)}catch(e){}return code},
 seqSplit(s){const m=String(s||'').trim().match(/^(.*?)(\d+)(\D*)$/);return m?{pre:m[1],num:m[2],suf:m[3]}:null},
 seqRange(c,sym){const a=String(c.first||'').trim(),b=String(c.last||'').trim();if(!a||!b)return{err:'Enter First and Last'};
  const pa=this.seqSplit(a),pb=this.seqSplit(b);if(!pa||!pb)return{err:'Use a code like ABC00123'};
  if(pa.pre!==pb.pre)return{err:'Prefix must match: '+pa.pre+' and '+pb.pre};
  if(pa.suf!==pb.suf)return{err:'Suffix must match: '+pa.suf+' and '+pb.suf};
  const w=pa.num.length,from=+pa.num,to=+pb.num,step=Math.max(1,Math.min(100,+c.step||1));
  if(from>to)return{err:'First must be less than or equal to Last'};
  if(sym&&c.auto){const need=sym==='ean13'?12:sym==='ean8'?7:11,why=sym==='ean13'?'EAN-13 needs 12':sym==='ean8'?'EAN-8 needs 7':'UPC-A needs 11';if(pa.num.length!==need||pb.num.length!==need)return{err:why+' digits without the check digit'}}
  const n=Math.floor((to-from)/step)+1;if(n>1000)return{err:'Max 1000 labels per range'};
  const codes=[];for(let v=from;v<=to;v+=step)codes.push(pa.pre+String(v).padStart(w,'0')+pa.suf);return{codes}},
 seqCodes(f){const c=this.seqCfg(f),sym=this.seqSym(f.name),auto=!!c.auto&&!!sym;if(c.mode==='range'){const r=this.seqRange(c,sym);if(r.err)return{err:r.err,chk:auto,sym};const codes=r.codes.map(x=>auto?this.seqCheck(sym,x):x);return{codes,chk:auto,sym}}
  if(c.mode==='list'){const lines=String(c.list||'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);if(!lines.length)return{err:'Add at least one code',chk:auto,sym};if(lines.length>1000)return{err:'Max 1000 labels per list',chk:auto,sym};
   const seen={},dups={};let nd=0;for(const x of lines){if(seen[x]){if(!dups[x]){dups[x]=1;nd++}}else seen[x]=1}const codes=lines.map(x=>auto?this.seqCheck(sym,x):x);return{codes,dups:nd,chk:auto,sym}}
  return{codes:[],chk:auto,sym,mode:'single'}},
 seqBlocked(){const f=this.seqInfo().drv;if(!f)return false;const r=this.seqCodes(f);if(r.err)return true;return r.codes.length*Math.max(1,Math.min(99,+this._sqCopies||1))>1000},
 seqTotalTxt(){const f=this.seqInfo().drv;if(!f)return '';const r=this.seqCodes(f);if(r.err)return r.err;const copies=Math.max(1,Math.min(99,+this._sqCopies||1)),codes=r.codes.length,total=codes*copies;
  if(total>1000)return 'Max 1000 labels (codes × copies)';return `${codes} code${codes===1?'':'s'} × ${copies} cop${copies===1?'y':'ies'} = ${total} label${total===1?'':'s'}`},
 seqFieldHtml(f,i){const c=this.seqCfg(f),sym=this.seqSym(f.name),chkable=['ean13','ean8','upca'].includes(sym),info=this.seqInfo(),isDrv=info.drv===f;
  const chips=`<div class="ldchips" id="sqmode_${i}" style="margin:8px 0 0">${[['single','Single'],['range','Range'],['list','List']].map(([k,l])=>`<button type="button" class="${c.mode===k?'on':''}" onclick="LD.sqMode(${i},'${k}')">${l}</button>`).join('')}</div>`;
  const auto=chkable?`<div class="ldchips" style="margin:6px 0 0"><button type="button" class="${c.auto?'on':''}" onclick="LD.sqAuto(${i})">Auto check digit</button></div>`:'';
  let body='';
  if(c.mode==='range'&&isDrv){body=`<div class="fg"><div><label class="lb">First</label><input id="sqfirst_${i}" value="${esc(c.first)}" inputmode="latin" autocomplete="off" spellcheck="false" oninput="LD.sqType(${i},'first',this.value)"></div><div><label class="lb">Last</label><input id="sqlast_${i}" value="${esc(c.last)}" inputmode="latin" autocomplete="off" spellcheck="false" oninput="LD.sqType(${i},'last',this.value)"></div></div><label class="lb">Step</label><div class="ldstep" style="max-width:240px"><button type="button" aria-label="Smaller step" onclick="LD.sqStep(${i},-1)">−</button><b id="sqstep_${i}">${Math.max(1,Math.min(100,+c.step||1))}</b><button type="button" aria-label="Bigger step" onclick="LD.sqStep(${i},1)">+</button></div><div class="ldmsg bad hide" id="sqmsg_${i}"></div><div class="ldmsg" id="sqline_${i}"></div><div class="ldchips-s" id="sqprev_${i}"></div>`}
  else if(c.mode==='list'&&isDrv){body=`<label class="lb">Codes, one per line</label><textarea id="sqlines_${i}" rows="4" style="min-height:96px" inputmode="latin" autocomplete="off" spellcheck="false" oninput="LD.sqType(${i},'list',this.value)">${esc(c.list)}</textarea><div class="ldmsg bad hide" id="sqmsg_${i}"></div><div class="ldmsg" id="sqline_${i}"></div><div class="ldchips-s" id="sqprev_${i}"></div>`}
  else if((c.mode==='range'||c.mode==='list')&&!isDrv){body=`<div class="ldmsg warn" style="margin:6px 0 0">Only one range at a time</div>`}
  const copies=`<label class="lb" style="margin-top:10px">Copies per code</label><div class="ldstep" style="max-width:240px"><button type="button" aria-label="Fewer copies" onclick="LD.sqCopies(-1)">−</button><b id="sqcopies">${Math.max(1,Math.min(99,+this._sqCopies||1))}</b><button type="button" aria-label="More copies" onclick="LD.sqCopies(1)">+</button></div>`;
  return chips+auto+body+(isDrv&&c.mode!=='single'?copies:'')},
 seqMode(i,m){const f=this.askFields()[i];if(!f)return;const c=this.seqCfg(f),info=this.seqInfo();c.mode=['single','range','list'].includes(m)?m:'single';
  if(c.mode!=='single'&&info.drv&&info.drv!==f){this._askKeep=this.pctx&&this.pctx.asks?{...this.pctx.asks}:null;this.askPrintSheet();return toast('Only one range at a time')}
  this._askKeep=this.pctx&&this.pctx.asks?{...this.pctx.asks}:null;this.askPrintSheet()},
 seqAuto(i){const f=this.askFields()[i];if(!f)return;const c=this.seqCfg(f);c.auto=!c.auto;this._askKeep=this.pctx&&this.pctx.asks?{...this.pctx.asks}:null;this.askPrintSheet()},
 seqStep(i,d){const f=this.askFields()[i];if(!f)return;const c=this.seqCfg(f);c.step=Math.max(1,Math.min(100,(+c.step||1)+d));const b=$('#sqstep_'+i);if(b)b.textContent=c.step;this.seqLive(i)},
 sqType(i,k,v){const f=this.askFields()[i];if(!f)return;this.seqCfg(f)[k]=String(v==null?'':v);this.seqLive(i)},
 sqCopies(d){const v=Math.max(1,Math.min(99,(+this._sqCopies||1)+d));this._sqCopies=v;const b=$('#sqcopies');if(b)b.textContent=v;this.sqTotalSync()},
 seqLive(i){const f=this.askFields()[i];if(!f)return;const r=this.seqCodes(f),msg=$('#sqmsg_'+i),line=$('#sqline_'+i),prev=$('#sqprev_'+i),m=this.seqMessage(f,r);
  if(msg){msg.textContent=m.err||'';msg.classList.toggle('hide',!m.err);msg.classList.toggle('warn',!m.err&&!!m.warn);msg.classList.toggle('bad',!!m.err)}
  if(line){line.innerHTML=m.line;line.classList.toggle('hide',!m.line)}
  if(prev){const c=this.seqCfg(f);prev.innerHTML=(c.mode==='range'&&!m.err)?this.seqPrevHtml(r.codes):''}
  this.sqTotalSync();if(!m.err)this.prev()},
 seqMessage(f,r){const c=this.seqCfg(f);if(r.err)return{err:r.err};
  const list=r.codes,copies=Math.max(1,Math.min(99,+this._sqCopies||1)),total=list.length*copies,chk=r.chk?' · check digit auto':'';
  const head=c.mode==='range'?`${list.length} label${list.length===1?'':'s'}: ${list[0]} … ${list[list.length-1]}`:`${list.length} label${list.length===1?'':'s'}: ${list[0]}${list.length>1?' … '+list[list.length-1]:''}`;
  const dup=r.dups?` · ${r.dups} duplicate${r.dups===1?'':'s'}`:'';
  return{line:`<b>${esc(head)}</b>${chk}${dup}${total>1000?` · <span class="danger">${total} labels</span>`:''}`,warn:total>1000}},
 seqPrevHtml(list){const show=list.length<=4?list:[...list.slice(0,3),list[list.length-1]];return show.map((x,k)=>`<span class="ldmsg" style="display:inline-block;margin:4px 6px 0 0;padding:6px 9px">${k===3&&list.length>4?'… ':''}${esc(x)}</span>`).join('')},
 sqTotalSync(){const w=$('#sqtotal');if(!w)return;const t=this.seqTotalTxt();w.textContent=t;const g=$('#pr_go');if(g)g.disabled=this.seqBlocked()},
 seqCtx(T,lb,i,baseVars,dateF,dInc,dbase,dFmt){const asks={...(this.pctx.asks||{})};asks[this.seqInfo().drv.name]=lb.code;
  if(dateF){const dt=new Date(dbase.getTime());dt.setDate(dt.getDate()+dInc*i);asks[dateF.name]=this.fmtDate(dFmt,dt)}
  return{...this.pctx,vars:{...baseVars},row:null,copy:lb.c,si:i,now:new Date(),counters:{},asks}},
 readScan(id){openScanner(code=>{closeAll();const e=this.el(id);if(e&&e.src)e.src.def=code;this.printSheet();this.pctx.scanned=code;this.prev();setTimeout(()=>{if(e&&e.src&&e.src.instant)this.doPrint(0)},80)})},
 validateInputs(){for(const e of this.inputEls()){const s=e.src||{},el=$('#pcin_'+e.id),v=el?el.value:'';if(s.min!==null&&s.min!==undefined&&s.min!==''&&v.length<+s.min)return toast(`Enter at least ${s.min} characters for “${s.label||'value'}”`),false;if(s.max!==null&&s.max!==undefined&&s.max!==''&&v.length>+s.max)return toast(`Maximum ${s.max} characters for “${s.label||'value'}”`),false}return true},
 async bitmap(T,v,dpi){await this.prep(T,v);const dm=(dpi||T.dpi||203)/25.4,W=Math.max(1,Math.round(T.w*dm)),H=Math.max(1,Math.round(T.h*dm)),b=document.createElement('canvas');b.width=W;b.height=H;const bc=b.getContext('2d');
  if(T.mirror){bc.translate(W,0);bc.scale(-1,1)}this._dsT=T;this.paint(bc,T,dm,v,false);this._dsT=null;const sw=T.dir===90||T.dir===270,f=document.createElement('canvas');f.width=sw?H:W;f.height=sw?W:H;const c=f.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,f.width,f.height);
  if(T.dir===90){c.translate(H,0);c.rotate(Math.PI/2)}else if(T.dir===180){c.translate(W,H);c.rotate(Math.PI)}else if(T.dir===270){c.translate(0,W);c.rotate(Math.PI*1.5)}c.drawImage(b,0,0);return f},
 async assertTailWhite(T,dpi){const t=T||this.T;if(!t)return 0;const A=this.getPrintArea(t);if(!A.rat||A.tail<=0)return 0;const d=+(dpi||203)||203,dm=d/25.4,cv=await this.bitmap(t,this.sampleVars(),d),px=cv.getContext('2d').getImageData(0,0,cv.width,cv.height).data;
  const pt=(x,y)=>{if(t.mirror)x=t.w-x;if(t.dir===90)return[t.h-y,x];if(t.dir===180)return[t.w-x,t.h-y];if(t.dir===270)return[y,t.w-x];return[x,y]},a=pt(A.tailStart,0),b=pt(t.w,t.h),x0=Math.max(0,Math.floor(Math.min(a[0],b[0])*dm)),x1=Math.min(cv.width,Math.ceil(Math.max(a[0],b[0])*dm)),y0=Math.max(0,Math.floor(Math.min(a[1],b[1])*dm)),y1=Math.min(cv.height,Math.ceil(Math.max(a[1],b[1])*dm));
  let n=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const i=(y*cv.width+x)*4;if(px[i]<245||px[i+1]<245||px[i+2]<245)n++}return n},
 bits(cv){const W=cv.width,H=cv.height,px=cv.getContext('2d').getImageData(0,0,W,H).data,rb=Math.ceil(W/8),d=new Uint8Array(rb*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=(y*W+x)*4;if(px[i]*.299+px[i+1]*.587+px[i+2]*.114<150)d[y*rb+(x>>3)]|=128>>(x&7)}return{W,H,rb,d}},
 bytes(T,b,n){const A=s=>Array.from(s,ch=>ch.charCodeAt(0)),mm=x=>(Math.round(x*10)/10),sw=T.dir===90||T.dir===270,w=sw?T.h:T.w,h=sw?T.w:T.h,fl=T.flip;
  if(T.mode==='tsc'){const inv=Uint8Array.from(b.d,x=>fl?x:(~x)&255),head=`SIZE ${mm(w)} mm,${mm(h)} mm\r\n`+(T.paper==='black'?`BLINE ${T.gap} mm,0 mm\r\n`:T.paper==='cont'?'GAP 0 mm,0 mm\r\n':`GAP ${T.gap} mm,0 mm\r\n`)+'DIRECTION 0\r\n'+(T.tear==='strip'?'SET PEEL ON\r\n':T.tear==='cut'?'SET CUTTER ON\r\n':'SET TEAR ON\r\n')+`CLS\r\nBITMAP 0,0,${b.rb},${b.H},0,`,tail=`\r\nPRINT ${n},1\r\n`;
   return Uint8Array.from([...A(head),...inv,...A(tail)])}
  if(T.mode==='zpl'){const hex=Array.from(b.d,x=>((fl?(~x)&255:x)).toString(16).padStart(2,'0')).join('').toUpperCase(),tot=b.d.length;return Uint8Array.from(A(`^XA^PW${b.W}^LL${b.H}^FO0,0^GFA,${tot},${tot},${b.rb},${hex}^FS^PQ${n}^XZ`))}
  const o=[];for(let k=0;k<n;k++){o.push(27,64);for(let y0=0;y0<b.H;y0+=128){const hh=Math.min(128,b.H-y0);o.push(29,118,48,0,b.rb&255,b.rb>>8,hh&255,hh>>8);for(let i=y0*b.rb;i<(y0+hh)*b.rb;i++)o.push(fl?(~b.d[i])&255:b.d[i])}o.push(27,100,2)}return Uint8Array.from(o)},
 fitCv(cv){const mx=Paper.dots();if(cv.width<=mx)return cv;const f=document.createElement('canvas');f.width=mx;f.height=Math.max(1,Math.round(cv.height*mx/cv.width));const c=f.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,f.width,f.height);c.drawImage(cv,0,0,f.width,f.height);return f},
 sysPrintList(T,cvs){const urls=cvs.map(cv=>cv.toDataURL('image/png')),html=urls.map(url=>`<div class="pg"><img src="${url}" style="width:${T.w}mm;height:${T.h}mm;display:block"></div>`).join('');Print.raw(html,`${T.w}mm ${T.h}mm`,0)},
 async doPrint(sys,opt){const T=this.T;if(!T||!T.els.length)return toast('Add something to the label first');if(!this.validateInputs())return;
  const go=$('#pr_go');if(go&&!sys){go.disabled=true;go.dataset.old=go.innerHTML;go.innerHTML='<span class="ldspin"></span> Sending…'}
  const t0=performance.now();if(this.askFields().length)this.askSave();this._logB='B'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);const _sd=this._askMode==='fill'?this.seqInfo().drv:null;if(_sd)return this.doSeqPrint(sys,opt,0,[]);
  const batchEl=this.dbBatchEl(),batch=opt?!!opt.batch:!!(batchEl&&$('#pr_batch')&&$('#pr_batch').checked),baseVars=this.srcVars(this.printVars||''),plan=this.printPlan(),serOn=this.hasSerial(),n0=plan?plan.copies:(opt?Math.max(1,+opt.n||1):Math.max(1,+((($('#pr_n')||{}).value))||1)),n=(!plan&&serOn)?Math.min(500,n0):n0,jobs=[],dpi=LabelPrint.profile().lpDpi;
  if(plan){if(plan.total>500)return toast('Max 500 labels per batch');if(plan.mode!=='current')return this.doBatchPrint(sys,plan,0,0,[])}
  let connect=0;
  if(!sys){const c0=performance.now();const ok=await printerOk();connect=performance.now()-c0;if(!ok){const o={batch,n};if(go){go.disabled=false;go.innerHTML=go.dataset.old||'Print now'}return printerPrompt(()=>this.doPrint(0,o))}}
  if(batch){const rows=this.dataRows(batchEl.src);if(!rows.length)return toast('No rows to print');rows.forEach(row=>jobs.push({row,copies:1}))}else jobs.push({row:null,copies:n});
  const sysMode=sys||(!Native.on&&DB.d.set.conn==='browser'&&printerReady()),pk=this.preKey(T,1),pre=(!sysMode&&!batch&&!plan&&!serOn&&n===1&&this._pre&&this._pre.key===pk&&this.preStatic(T))?this._pre:null;
  const cvs=[],lctx=[];let si=0,lastSi=-1,render=0,encode=0;
  if(pre){const ctx={...this.pctx,vars:{...baseVars},row:null,copy:0,si:0,now:new Date(),counters:{}};lastSi=0;lctx.push(ctx);cvs.push(pre.bitmap)}
  else{const r0=performance.now();for(const job of jobs)for(let i=0;i<job.copies;i++){const ctx={...this.pctx,vars:{...baseVars},row:job.row,copy:i,si,now:new Date(),counters:{}};lastSi=si++;this.advanceCounters(ctx);await this.prep(T,ctx);cvs.push(await this.bitmap(T,ctx,dpi));lctx.push(ctx)}render=performance.now()-r0}
  if(sysMode){try{const mc=this.applyDirCvs(this.compose(T,cvs),T);this.sysPrintList(this.composeT(T),mc);this.logPrint(lctx);this.serAdvance(lastSi);closeAll();toast(cvs.length+' label(s) sent to system print');return}catch(e){if(go){go.disabled=false;go.innerHTML=go.dataset.old||'Print now'}return toast('Print failed: '+(e.message||e))}}
  try{const mt=this.composeT(T);let mc=pre?[pre.bitmap]:null,all=null;
   if(pre){all=pre.bytes;encode=0}
   else{const e0=performance.now();mc=this.applyDirCvs(this.compose(T,cvs),T);const parts=mc.map(cv=>LabelPrint.bytes(mt,this.bits(this.fitCv(cv)),1));encode=performance.now()-e0;const len=parts.reduce((s,p)=>s+p.length,0);all=new Uint8Array(len);let o=0;parts.forEach(p=>{all.set(p,o);o+=p.length})}
   PrintQueue.enqueue({name:T.name||'Label',copies:mc.length,bytes:all,meta:{label:T.name,w:mt.w,h:T.h,lang:LabelPrint.lang(T)}},res=>{
    const th=(typeof Thermal!=='undefined'&&Thermal.last)||{};
    if(typeof LabelPrint!=='undefined')LabelPrint.setTiming({render,encode,connect,send:(res&&res.timing&&res.timing.send)||th.send||0,handoff:(res&&res.timing&&res.timing.handoff)||th.handoff||0,total:performance.now()-t0});
    if(res&&res.ok){toast('Sent to printer');closeAll()}
    else{const o={batch,n};printerPrompt(()=>this.doPrint(0,o),'Printer problem ('+((res&&res.error)||'send failed')+')')}});
   this.logPrint(lctx);this.serAdvance(lastSi)}
  catch(e){if(go){go.disabled=false;go.innerHTML=go.dataset.old||'Print now'}if(!printerReady()){const o={batch,n};return printerPrompt(()=>this.doPrint(0,o))}toast('Printer problem ('+(e.message||e)+') — opening system print');try{const mc=this.applyDirCvs(this.compose(T,cvs),T);this.sysPrintList(this.composeT(T),mc);this.logPrint(lctx);this.serAdvance(lastSi);closeAll()}catch(x){}}}
,
 /* ---------- sequence print: range / list, virtual records (22J-quick-2) ---------- */
 async doSeqPrint(sys,opt,start,parts){const T=this.T;if(!T||!T.els.length)return toast('Add something to the label first');
  const f=this.seqInfo().drv;if(!f)return;const r=this.seqCodes(f);if(r.err)return toast(r.err);
  const codes=r.codes,copies=Math.max(1,Math.min(99,+this._sqCopies||1)),total=codes.length*copies;
  if(total>1000)return toast('Max 1000 labels (codes × copies)');
  const labels=[];codes.forEach((code,ci)=>{for(let c=0;c<copies;c++)labels.push({code,c,ci})});
  const baseVars=this.srcVars(this.printVars||''),dpi=LabelPrint.profile(T).lpDpi,out=parts||[];
  const dateF=this.askFields().find(x=>x.type==='date'),dInc=dateF?Math.max(0,Math.min(365,+((this._sqDate||{})[dateF.name]||0))):0;
  const dbase=dateF?new Date((this._askDates||{})[dateF.name]||new Date()):null,dFmt=dateF?(this._askFmt[dateF.name]||'DD/MM/YYYY'):'';
  let done=out.length,lastSi=-1;this._batchCancel=false;const lctx=[];this._logB='B'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
  if(!sys&&!(await printerOk()))return printerPrompt(()=>this.doSeqPrint(sys,opt,start,out),'Connect to continue from label '+(start+1)+'.');
  const sysMode=sys||(!Native.on&&DB.d.set.conn==='browser'&&printerReady());
  if(sysMode){const cvs=[];for(let i=start;i<labels.length;i++){if(this._batchCancel)break;const ctx=this.seqCtx(T,labels[i],i,baseVars,dateF,dInc,dbase,dFmt);lastSi=i;this.advanceCounters(ctx);await this.prep(T,ctx);cvs.push(await this.bitmap(T,ctx,dpi));lctx.push(ctx);done++;this.batchSheet(done,total,false)}
   this._batchOpen=false;closeAll();if(cvs.length){try{const mc=this.applyDirCvs(this.compose(T,cvs),T);this.sysPrintList(this.composeT(T),mc);this.logPrint(lctx);this.serAdvance(lastSi);toast(cvs.length+' label(s) sent to system print')}catch(e){toast('Print failed: '+(e.message||e))}}return}
  for(let i=start;i<labels.length;i++){if(this._batchCancel)break;
   if(!printerReady()){this._batchOpen=false;return printerPrompt(()=>this.doSeqPrint(sys,opt,i,out),'Connect to continue from label '+(i+1)+'.')}
   const ctx=this.seqCtx(T,labels[i],i,baseVars,dateF,dInc,dbase,dFmt);lastSi=i;this.advanceCounters(ctx);await this.prep(T,ctx);const cv=this.applyDir(await this.bitmap(T,ctx,dpi),T),bytes=LabelPrint.bytes(T,this.bits(this.fitCv(cv)),1);
   try{await Thermal.send(bytes)}catch(e){if(!printerReady()){this._batchOpen=false;return printerPrompt(()=>this.doSeqPrint(sys,opt,i,out),'Connect to continue from label '+(i+1)+'.')}this._batchOpen=false;closeAll();toast('Printer problem ('+(e.message||e)+')');return}
   out.push(bytes);lctx.push(ctx);done++;this.batchSheet(done,total,false);const dl=(typeof Thermal!=='undefined'&&Thermal.fast)?0:LabelPrint.profile().lpDelay;if(dl>0)await new Promise(res=>setTimeout(res,dl))}
  this._batchOpen=false;closeAll();
  if(out.length){try{let len=0;out.forEach(p=>len+=p.length);const all=new Uint8Array(len);let o=0;out.forEach(p=>{all.set(p,o);o+=p.length});PrintQueue.addHistory({name:'Batch: '+done+' labels',copies:done,data:PrintQueue.b64(all),meta:{label:T.name,w:T.w,h:T.h,lang:LabelPrint.lang(T),batch:done}})}catch(e){}}
  if(out.length)this.serAdvance(lastSi);this.logPrint(lctx);this.draw();this.tools();toast(this._batchCancel?done+' of '+total+' label(s) printed':done+' label(s) printed')},

 async doBatchPrint(sys,plan,start,startCopy,sent){const T=this.T;if(!T)return;if(plan.total>500)return toast('Max 500 labels per batch');const origRec=this._batchOrigRec!==undefined?this._batchOrigRec:T.dsRec;this._batchOrigRec=origRec;
  const baseVars=this.srcVars(this.printVars||''),dpi=LabelPrint.profile(T).lpDpi,total=plan.recs.length*plan.copies,parts=sent||[];let done=parts.length,lastSi=-1;this._batchCancel=false;const lctx=[];this._logB='B'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
  const startRec=plan.recs[start]!==undefined?plan.recs[start]+1:1;
  if(!sys&&!(await printerOk())){this._batchOpen=false;return printerPrompt(()=>this.doBatchPrint(sys,plan,start,startCopy,parts),'Connect to continue from record '+startRec+'.')}
  const sysMode=sys||(!Native.on&&DB.d.set.conn==='browser'&&printerReady());
  if(sysMode){const cvs=[];for(let i=start;i<plan.recs.length;i++){if(this._batchCancel)break;const rec=plan.recs[i];T.dsRec=rec;const c0=i===start?startCopy:0;for(let c=c0;c<plan.copies;c++){if(this._batchCancel)break;const si=i*plan.copies+c,ctx={...this.pctx,vars:{...baseVars},row:null,copy:c,si,now:new Date(),counters:{}};lastSi=si;this.advanceCounters(ctx);await this.prep(T,ctx);cvs.push(await this.bitmap(T,ctx,dpi));lctx.push(ctx);done++;this.batchSheet(done,total,false)}}
   this._batchOpen=false;closeAll();if(cvs.length){try{const mc=this.applyDirCvs(this.compose(T,cvs),T);this.sysPrintList(this.composeT(T),mc);this.logPrint(lctx);this.serAdvance(lastSi);toast(cvs.length+' label(s) sent to system print')}catch(e){toast('Print failed: '+(e.message||e))}}T.dsRec=origRec;delete this._batchOrigRec;this.draw();this.tools();return}
  for(let i=start;i<plan.recs.length;i++){if(this._batchCancel)break;const rec=plan.recs[i];T.dsRec=rec;const c0=i===start?startCopy:0;
   for(let c=c0;c<plan.copies;c++){if(this._batchCancel)break;
    if(!printerReady()){this._batchOpen=false;return printerPrompt(()=>this.doBatchPrint(sys,plan,i,c,parts),'Connect to continue from record '+(rec+1)+'.')}
    const si=i*plan.copies+c,ctx={...this.pctx,vars:{...baseVars},row:null,copy:c,si,now:new Date(),counters:{}};lastSi=si;this.advanceCounters(ctx);await this.prep(T,ctx);const cv=this.applyDir(await this.bitmap(T,ctx,dpi),T),bytes=LabelPrint.bytes(T,this.bits(this.fitCv(cv)),1);
    try{await Thermal.send(bytes)}catch(e){if(!printerReady()){this._batchOpen=false;return printerPrompt(()=>this.doBatchPrint(sys,plan,i,c,parts),'Connect to continue from record '+(rec+1)+'.')}this._batchOpen=false;closeAll();toast('Printer problem ('+(e.message||e)+')');return}
    parts.push(bytes);lctx.push(ctx);done++;this.batchSheet(done,total,false);const dl=(typeof Thermal!=='undefined'&&Thermal.fast)?0:LabelPrint.profile().lpDelay;if(dl>0)await new Promise(r=>setTimeout(r,dl))}}
  this._batchOpen=false;closeAll();
  if(parts.length){try{let len=0;parts.forEach(p=>len+=p.length);const all=new Uint8Array(len);let o=0;parts.forEach(p=>{all.set(p,o);o+=p.length});PrintQueue.addHistory({name:'Batch: '+done+' labels',copies:done,data:PrintQueue.b64(all),meta:{label:T.name,w:T.w,h:T.h,lang:LabelPrint.lang(T),batch:done}})}catch(e){}}
  if(parts.length)this.serAdvance(lastSi);this.logPrint(lctx);T.dsRec=origRec;delete this._batchOrigRec;this.draw();this.tools();toast(done+' label(s) printed')},
 /* ---------- print log + CSV export (22J-quick-3) ---------- */
 logAll(){try{const o=this.getStore();return Array.isArray(o.printLog)?o.printLog:[]}catch(e){return[]}},
 logDate(ts){const d=new Date(ts);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')},
 logTime(ts){const d=new Date(ts),p=n=>String(n).padStart(2,'0');return p(d.getHours())+':'+p(d.getMinutes())},
 logValues(ctx){const out={},add=(k,v)=>{k=String(k||'').trim();if(!k)return;let n=2,base=k;while(out[k]!==undefined)k=base+' '+n++;v=v==null?'':String(v);if(v!=='')out[k]=v};const T=this.T;if(!T)return out;
  for(const f of this.askFields()){let v=null;try{v=this.askVal(f.e,ctx)}catch(e){}if(v!==null&&v!==undefined&&String(v)!=='')add(f.name,v)}
  for(const e of (T.els||[])){if(this.hasAsk(e))continue;const s=e.src||{};let k='';
   if(e.type==='barcode')k='Barcode';else if(e.type==='qr')k='QR';else if(s.type==='datetime'||s.type==='offset')k='Date';else if(String(e.text||'').indexOf('{{#serial}}')>=0)k='Serial';else continue;
   let v='';try{v=this.val(e,ctx)}catch(x){v=''}if(v!==''&&v!=null)add(k,v)}
  return out},
 logPrint(ctxs){if(!ctxs||!ctxs.length)return;const T=this.T;if(!T)return;const now=new Date().toISOString(),batch=this._logB||'';
  const list=ctxs.map(ctx=>{let values={};try{values=this.logValues(ctx)}catch(e){}return{id:(typeof uid==='function'?uid():'e'+Date.now()+Math.random().toString(36).slice(2,6)),ts:now,labelId:T.id||'',name:T.name||'Label',size:this.sizeText(T),copies:1,values,batch}});
  try{const o=this.getStore(),a=Array.isArray(o.printLog)?o.printLog:[];o.printLog=a.concat(list).slice(-5000);this.saveStore(o)}catch(e){}},
 logFiltered(){let a=this.logAll().slice().reverse();const r=this._logRange||'all';
  if(r==='today'){const k=this.logDate(new Date().toISOString());a=a.filter(e=>this.logDate(e.ts)===k)}
  else if(r==='7'){const cut=Date.now()-7*864e5;a=a.filter(e=>+new Date(e.ts)>=cut)}
  const id=this._logLabel||'';if(id)a=a.filter(e=>e.labelId===id);return a},
 logMain(e){const v=e.values||{},keys=Object.keys(v);for(const k of ['Serial','Barcode','QR','Code']){const hit=keys.find(x=>x===k||x.indexOf(k)===0);if(hit)return v[hit]}return keys.length?v[keys[0]]:''},
 logSheet(id){const all=this.logAll(),entry=id?all.find(x=>x.id===id):null;if(id&&!entry)return;
  if(!this._logRange)this._logRange='all';const list=this.logFiltered(),total=list.length,labelName=(()=>{if(!this._logLabel)return 'All labels';const l=(DB.d.labels||[]).find(x=>x.id===this._logLabel);return l?l.name:this._logLabel})();
  if(entry){openSheet(`<h3>${esc(entry.name||'Label')}</h3><div class="lddet"><div><span>Date</span><b>${this.logDate(entry.ts)} ${this.logTime(entry.ts)}</b></div><div><span>Size</span><b>${esc(entry.size||'')}</b></div><div><span>Copies</span><b>${entry.copies||1}</b></div><div><span>Batch</span><b>${esc(entry.batch||'—')}</b></div></div>${Object.keys(entry.values||{}).length?`<div class="lddet" style="margin-top:8px">${Object.entries(entry.values).map(([k,v])=>`<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>`:'<p class="mut" style="margin-top:10px">No field values for this label.</p>'}<div class="acts"><button class="btn o" onclick="LD.logSheet()">${I('back',15)} Back</button></div>`,'bottom');return}
  const ranges=[['today','Today'],['7','7 days'],['all','All']];
  openSheet(`<h3>Print log</h3><div class="ldchips" style="margin:6px 0 8px">${ranges.map(([k,l])=>`<button type="button" class="${(this._logRange||'all')===k?'on':''}" onclick="LD.logSet('${k}')">${l}</button>`).join('')}<button type="button" onclick="LD.logPickLabel(this)">${I('list',14)} ${esc(labelName)}</button></div>${this._logNotice?`<div class="ldmsg warn" style="display:flex;align-items:center;justify-content:space-between;gap:8px"><span>${esc(this._logNotice)}</span><button type="button" class="btn o sm" onclick="LD.logUndoClear()">Undo</button></div>`:''}<div class="ldmsg" id="logtotal"><b>${total}</b> label${total===1?'':'s'} printed${all.length>=5000?' • Showing latest 5000':''}</div><div id="loglist" style="max-height:46vh;overflow:auto;margin:0 0 10px">${list.length?list.map(e=>{const main=this.logMain(e);return `<div class="pqitem" role="button" tabindex="0" style="min-height:44px;cursor:pointer" onclick="LD.logSheet('${e.id}')"><span class="pqdot done"></span><div class="pqmain"><b>${esc(e.name||'Label')}</b><small>${this.logTime(e.ts)} • ${esc(main)} • ${e.copies||1} cop${(e.copies||1)===1?'y':'ies'}</small></div>${I('right',14)}</div>`}).join(''):'<div class="pqempty">No prints for this filter.</div>'}</div><div class="acts"><button class="btn b" onclick="LD.logExport()">${I('down',16)} Export CSV</button><button class="btn o" onclick="LD.logCopy()">Copy for Sheets</button><button class="btn o danger" onclick="LD.logClear()">Clear log</button></div>`,'bottom')},
 logSet(r){this._logRange=['today','7','all'].includes(r)?r:'all';this.logSheet()},
 logPickLabel(btn){const seen={},opts=[];for(const e of this.logAll()){const k=e.labelId||'';if(seen[k])continue;seen[k]=1;opts.push({value:k,label:e.name||'Label'})}
  opts.sort((a,b)=>String(a.label).localeCompare(String(b.label)));opts.unshift({value:'',label:'All labels'});
  if(typeof mxMenu!=='function'){this._logLabel='';return this.logSheet()}
  mxMenu(btn,opts,this._logLabel||'',v=>{this._logLabel=v||'';this.logSheet()},'Label')},
 logFields(list){const seen={},cols=[];for(const e of list.slice().reverse())for(const k of Object.keys(e.values||{}))if(!seen[k]){seen[k]=1;cols.push(k)}return cols},
 logCsvText(list){const cols=this.logFields(list),q=v=>'"'+csvSafe(v).replace(/"/g,'""')+'"';
  const head=['Date','Time','Label','Size','Copies'].concat(cols).map(q).join(',');
  const rows=list.slice().reverse().map(e=>{const v=e.values||{};return [this.logDate(e.ts),this.logTime(e.ts),e.name||'',e.size||'',e.copies||1].concat(cols.map(c=>v[c]==null?'':String(v[c]))).map(q).join(',')});
  return '\ufeff'+head+'\r\n'+rows.join('\r\n')+'\r\n'},
 logTsvText(list){const cols=this.logFields(list),cl=v=>csvSafe(v).replace(/[\t\r\n]+/g,' ');
  const head=['Date','Time','Label','Size','Copies'].concat(cols).join('\t');
  const rows=list.slice().reverse().map(e=>{const v=e.values||{};return [this.logDate(e.ts),this.logTime(e.ts),e.name||'',e.size||'',e.copies||1].concat(cols.map(c=>cl(v[c]==null?'':v[c]))).join('\t')});
  return [head].concat(rows).join('\n')},
 logExport(){const list=this.logFiltered();if(!list.length)return toast('No print log entries');const txt=this.logCsvText(list),name='mexigo-print-log-'+this.logDate(new Date().toISOString())+'.csv',blob=new Blob([txt],{type:'text/csv;charset=utf-8'});
  try{if(typeof navigator!=='undefined'&&navigator.share&&typeof File!=='undefined'){const f=new File([blob],name,{type:'text/csv'}),can=!navigator.canShare||navigator.canShare({files:[f]});if(can){navigator.share({files:[f],title:'Print log',text:'Mexigo print log'}).then(()=>toast('Shared')).catch(err=>{if(err&&err.name==='AbortError')return;this.logSave(name,blob)});return}}}catch(e){}
  this.logSave(name,blob)},
 logSave(name,blob){if(typeof Save!=='undefined'&&Save.blob)Save.blob(name,blob);else{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click()}toast('CSV downloaded')},
 logCopy(){const list=this.logFiltered();if(!list.length)return toast('No print log entries');const t=this.logTsvText(list);
  try{if(typeof navigator!=='undefined'&&navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(()=>toast('Copied for Google Sheets')).catch(()=>this.logCopyFallback(t));return}}catch(e){}
  this.logCopyFallback(t)},
 logCopyFallback(t){try{const a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.opacity='0';document.body.appendChild(a);a.select();const ok=document.execCommand&&document.execCommand('copy');document.body.removeChild(a);toast(ok?'Copied for Google Sheets':'Copy not available')}catch(e){toast('Copy not available')}},
 logClear(){const ask=typeof mxConfirm==='function'?mxConfirm('Clear the print log?',{okText:'Clear',danger:1}):Promise.resolve(false);Promise.resolve(ask).then(ok=>{if(!ok)return;this._logUndo=this.logAll();try{const o=this.getStore();o.printLog=[];this.saveStore(o)}catch(e){}this._logNotice='Print log cleared';this.logSheet();toast('Print log cleared')})},
 logUndoClear(){if(!this._logUndo)return;try{const o=this.getStore();o.printLog=this._logUndo.slice(-5000);this.saveStore(o)}catch(e){}this._logUndo=null;this._logNotice='';this.logSheet();toast('Print log restored')},
};

/* line patterns: id, label (SVG preview drawn by LD.patSvg) */
const LINE_PATS=[['solid','Solid'],['dash','Dashed'],['dot','Dotted'],['dashdot','Dash-dot'],['long','Long dash'],['short','Short dash'],['dense','Dense dots'],['double','Double line'],['triple','Triple line'],['thickthin','Thick-thin'],['thinick','Thin-thick'],['zigzag','Zigzag'],['wave','Wavy'],['rail','Rail'],['arrow','Arrow end'],['round','Round ends']];
const LPATS=Object.fromEntries(LINE_PATS);
/* generic property schema */
const SCH={
 text:[['text','Text','area'],['fs','Font size (mm)','num'],['font','Font','sel',{sans:'Sans',serif:'Serif',mono:'Mono'}],['b','Bold','tog'],['i','Italic','tog'],['u','Underline','tog'],['al','Align','sel',{l:'Left',c:'Center',r:'Right'}],['inv','White on black','tog'],['fit','Auto-fit to box','tog']],
 barcode:[['text','Value','txt'],['sym','Type','sel',SYMOPTS],['set','Code 128 set','sel',{auto:'Auto',A:'A',B:'B',C:'C'}],['show','Show number','tog'],['pos','Number position','sel',{below:'Below',above:'Above'}],['fs','Number size (mm)','num'],['bearer','Bearer bars (ITF-14)','tog']],
 qr:[['text','Value','txt'],['ec','Error correction','sel',{L:'L',M:'M',Q:'Q',H:'H'}],['qz','Quiet zone (modules)','num']],
 shape:[['kind','Shape','sel',{rect:'Rectangle',round:'Rounded',ellipse:'Ellipse'}],['fill','Fill','sel',{none:'None',black:'Black',white:'White'}],['outlineMm','Outline (mm)','num'],['radiusMm','Corner radius (mm)','num']],
 line:[['sw','Thickness (mm)','num'],['lstyle','Style','sel',{solid:'Solid',dash:'Dashed',dot:'Dotted'}],['lp','Pattern','sel',LPATS],['vert','Orientation','sel',{0:'Horizontal',1:'Vertical'}]],icon:[['icon','Icon','txt'],['color','Color','sel',{black:'Black',white:'White'}]],image:[['src','Picture','img']],
 time:[['fmt','Format','sel',Object.fromEntries(DTFMT)],['fs','Font size (mm)','num'],['b','Bold','tog'],['al','Align','sel',{l:'Left',c:'Center',r:'Right'}]],
 border:[['sw','Line width (mm)','num'],['r','Corner radius (mm)','num']],
 table:[['rows','Rows (tab or comma separated)','rows'],['fs','Font size (mm)','num'],['header','Bold first row','tog'],['grid','Show grid lines','tog'],['al','Align','sel',{l:'Left',c:'Center',r:'Right'}],['sw','Line width (mm)','num']]
};
const COMMON=[['x','X (mm)','num'],['y','Y (mm)','num'],['w','Width (mm)','num'],['h','Height (mm)','num'],['rot','Rotate','sel',{0:'0°',90:'90°',180:'180°',270:'270°'}]];

/* ---------- Step 5: Quick Labels batch entry + local Drafts ---------- */
/* Quote-safe inline handler argument: JS string escaping, then HTML attribute escaping. */
const ldsJsStr=s=>String(s??'').replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/\r/g,'\\r').replace(/\n/g,'\\n').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
const ldsAttr=s=>esc(ldsJsStr(s));
LD.quickApi=function(){try{if(typeof MX_LABEL_BATCH!=='undefined'&&MX_LABEL_BATCH)return MX_LABEL_BATCH;if(typeof window!=='undefined'&&window.MX_LABEL_BATCH)return window.MX_LABEL_BATCH}catch(e){}return null},
LD.quickHome=function(){this.land='quick';this._quickErr=null;render()},
LD.quickBack=function(){this.land='home';render()},
LD.quickOpen=function(id){
 const F=this.formsApi(),Q=this.quickApi();if(!F||!Q)return toast('Quick Labels are not available');
 const t=F.get(id);if(!t)return toast('Form template not found');
 const settings=(typeof DB!=='undefined'&&DB.d&&DB.d.set)||{};
 try{
  this._quick=Q.createBatchState(t,{shopName:settings.name||'',branchId:settings.branchId||'',userId:(typeof Cloud!=='undefined'&&Cloud&&Cloud.user&&Cloud.user.uid)||''});
  this._quickTemplateId=id;this._quickErr=null;this._quickDrafts=null;this._quickSaving=false;this._quickSel=[];this._quickDetail=null;this.land='quick';
  if(typeof closeAll==='function')closeAll();render();toast('Quick Labels batch ready');
 }catch(e){toast('Could not start batch: '+(e&&e.message?e.message:e))}
},
LD.quickChangeTemplate=function(){this._quick=null;this._quickErr=null;this._quickDrafts=null;this._quickSel=[];this._quickDetail=null;render()},
LD.quickRerender=function(){const y=(typeof window!=='undefined'&&window.scrollY)||0;render();setTimeout(()=>{try{window.scrollTo(0,y)}catch(e){}},0)},
LD.quickRow=function(st,id){return st&&Array.isArray(st.rows)?st.rows.find(r=>r.id===id):null},
LD.quickNetDom=function(r){const Q=this.quickApi(),el=$('#ql_net_'+r.id);if(!Q||!el)return;const w=Q.calcWeights(r);el.textContent=w.ok&&w.netMg!==null&&w.netMg!==undefined?Q.formatMg(w.netMg):(w.errors&&w.errors.length?'Invalid':'—')},
LD.quickSet=function(id,field,val){const st=this._quick,r=this.quickRow(st,id);if(!r)return;r[field]=val===undefined||val===null?'':String(val);if(field==='gross'||field==='stone')this.quickNetDom(r);clearTimeout(this._quickT);this._quickT=setTimeout(()=>this.quickRefreshRowDom(id),120)},
LD.quickSetShared=function(key,val){const st=this._quick;if(!st)return;st[key]=val===undefined||val===null?'':String(val);clearTimeout(this._quickT);if(key==='shopName')this._quickT=setTimeout(()=>this.quickRefreshAllRows(),140);else if(key==='codeType')this.quickRefreshAllRows()},
LD.quickField=function(key,prop,checked){const st=this._quick;if(!st)return;const f=st.fields[key]||(st.fields[key]={used:false,required:false,order:0});if(prop==='used'){f.used=!!checked;if(!f.used)f.required=false}else if(prop==='required'){f.required=!!checked;if(f.required)f.used=true}this.quickRerender()},
LD.quickAddRow=function(){const Q=this.quickApi(),st=this._quick;if(!Q||!st)return;const used=new Set(st.rows.map(r=>r.code).filter(Boolean));st.rows.push(Q.makeRow({},st.template,used));this.quickRerender()},
LD.quickDuplicate=function(id){const Q=this.quickApi(),st=this._quick;if(!Q||!st)return;if(!Q.duplicateRow(st,id))return toast('Could not duplicate row');this.quickRerender()},
LD.quickRemove=function(id){const Q=this.quickApi(),st=this._quick;if(!Q||!st)return;if(!Q.removeRow(st,id))return toast('Keep at least one piece row');this.quickRerender()},
LD.quickDesign=function(id,val){const st=this._quick,r=this.quickRow(st,id);if(!r||!val)return;r.designId=val;this.quickRefreshRowDom(id)},
LD.quickSetLogo=function(logo){const st=this._quick;if(!st)return;st.logo=logo||null;this.quickRerender()},
LD.quickLogoClear=function(){this.quickSetLogo(null)},
LD.quickLogoUpload=function(input){
 const st=this._quick,f=input&&input.files&&input.files[0];if(!st||!f)return;
 if(!/^image\//.test(f.type||''))return toast('Choose an image file');
 if(f.size>1048576)return toast('Logo must be under 1 MB');
 if(typeof FileReader==='undefined'||typeof Image==='undefined'||typeof document==='undefined')return toast('Logo upload is not available');
 const r=new FileReader();
 r.onload=()=>{
  const src=String(r.result||''),im=new Image();
  im.onload=()=>{
   try{
    const nw=im.naturalWidth||im.width||0,nh=im.naturalHeight||im.height||0;if(!(nw>0)||!(nh>0))return toast('Logo image has no usable size');
    const aspect=nw/nh;let w=Math.min(240,nw),h=Math.max(1,Math.round(w/aspect));if(h>240){h=240;w=Math.max(1,Math.round(h*aspect))}
    const c=document.createElement('canvas'),draw=(ww,hh)=>{c.width=ww;c.height=hh;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,ww,hh);x.drawImage(im,0,0,ww,hh);const data=x.getImageData(0,0,ww,hh),d=data.data;for(let i=0;i<d.length;i+=4){const lum=0.299*d[i]+0.587*d[i+1]+0.114*d[i+2];const v=lum<170?0:255;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}x.putImageData(data,0,0);return c.toDataURL('image/png')};
    let out=draw(w,h);while(out.length>120000&&w>32){w=Math.max(1,Math.round(w*.75));h=Math.max(1,Math.round(h*.75));out=draw(w,h)}
    const Q=this.quickApi();if(!Q)return;
    this.quickSetLogo({src:out,aspect:w/h,w:w,h:h,hash:Q.hashString(out)});toast('B/W logo added (shared branding)');
   }catch(e){toast('Could not process logo')}
  };
  im.onerror=()=>toast('Could not read logo');im.src=src;
 };
 r.onerror=()=>toast('Could not read logo');r.readAsDataURL(f);
},
LD.quickRowMessagesHtml=function(res){
 const errs=(res&&res.errors)||[],warns=((res&&res.warnings)||[]).slice();
 if(res&&res.preview&&Array.isArray(res.preview.notes))res.preview.notes.forEach(n=>{if(warns.indexOf(n)<0)warns.push(n)});
 return errs.map(e=>`<div class="ql-msg bad">${esc(e)}</div>`).join('')+warns.map(w=>`<div class="ql-msg warn">${esc(w)}</div>`).join('');
},
LD.quickDesignName=function(id){const F=this.formsApi(),d=F&&id?F.designFor(id):null;return d&&d.name?d.name:(id||'Design')},
LD.quickDate=function(ts){try{return new Date(ts||Date.now()).toLocaleString()}catch(e){return String(ts||'')}},
LD.quickFitHtml=function(fit,row){
 if(!fit.length)return `<span class="ql-warn">No design fits yet. Fill required values or change field rules.</span>`;
 if(!fit.some(f=>f.id===row.designId))return `<span class="ql-warn">Selected design does not fit these values. Pick another.</span>`;
 return 'Only designs that fit this size and required values are listed.';
},
LD.quickFillDesignSelect=function(id,row,fit){
 const sel=$('#qldesign_'+id);if(!sel)return;const has=fit.some(f=>f.id===row.designId);
 sel.innerHTML=(has?'':`<option value="" selected disabled>Choose fitting design</option>`)+fit.map(d=>`<option value="${esc(d.id)}" ${d.id===row.designId?'selected':''}>${esc(d.name)}</option>`).join('');
 sel.disabled=!fit.length;
 const note=$('#qlfitnote_'+id);if(note)note.innerHTML=this.quickFitHtml(fit,row);
},
LD.quickRowHtml=function(st,row,idx,Q,res,fit){
 const id=esc(row.id),idJs=ldsAttr(row.id),used=k=>!!(st.fields[k]&&st.fields[k].used),req=k=>used(k)&&!!st.fields[k].required,lab=k=>esc(Q.FIELD_LABELS[k]||k)+(req(k)?' *':'');
 const fieldHtml=[];
 Q.fieldOrder(st.fields).forEach(k=>{
  if(!used(k)||['shopName','logo','codeText','grossWeight','netWeight','weight','stoneMg'].includes(k))return;
  const v=row[k]!==undefined&&row[k]!==null?String(row[k]):'';
  if(k==='material'){
   fieldHtml.push(`<label class="ql-input"><span>${lab(k)}</span><select id="ql_${k}_${id}" onchange="LD.quickSet('${idJs}','${k}',this.value)"><option value="">Select material</option>${Q.MATERIALS.map(m=>`<option value="${esc(m)}" ${v===m?'selected':''}>${esc(m)}</option>`).join('')}</select></label>`);
  }else if(k==='making'){
   const mode=row.makingMode||'per_gram';
   const modeLabel=mode==='fixed'?'Amount (₹)':mode==='percent'?'Percent (%)':'Rate (₹/g)';
   const ph=mode==='fixed'?'1200':mode==='percent'?'12':'450';
   fieldHtml.push(`<div class="ql-making"><label class="ql-input"><span>${lab(k)} mode</span><select id="ql_makingMode_${id}" onchange="LD.quickSet('${idJs}','makingMode',this.value);setTimeout(()=>LD.quickRefreshRowDom('${idJs}'),0)"><option value="per_gram" ${mode==='per_gram'?'selected':''}>Per gram</option><option value="percent" ${mode==='percent'?'selected':''}>Percent</option><option value="fixed" ${mode==='fixed'?'selected':''}>Fixed</option></select></label><label class="ql-input"><span>${esc(modeLabel)}</span><input id="ql_makingValue_${id}" inputmode="decimal" value="${esc(row.makingValue||'')}" placeholder="${ph}" oninput="LD.quickSet('${idJs}','makingValue',this.value)"></label><label class="ql-input ${mode==='percent'?'':'hide'}" id="qlbasewrap_${id}"><span>Base amount (₹)</span><input id="ql_makingBase_${id}" inputmode="decimal" value="${esc(row.makingBase||'')}" placeholder="Metal value" oninput="LD.quickSet('${idJs}','makingBase',this.value)"></label></div>`);
  }else{
   const mode=k==='price'||k==='gst'?'decimal':'text';
   fieldHtml.push(`<label class="ql-input"><span>${lab(k)}</span><input id="ql_${k}_${id}" type="text" inputmode="${mode}" value="${esc(v)}" oninput="LD.quickSet('${idJs}','${k}',this.value)"></label>`);
  }
 });
 const net=Q.calcWeights(row);const netText=net.ok&&net.netMg!==null?Q.formatMg(net.netMg):(net.errors&&net.errors.length?'Invalid':'—');
 const designOpts=(fit.length&&fit.some(f=>f.id===row.designId)?'':`<option value="" selected disabled>Choose fitting design</option>`)+fit.map(d=>`<option value="${esc(d.id)}" ${d.id===row.designId?'selected':''}>${esc(d.name)}</option>`).join('');
 const p=res&&res.preview;
 return `<div class="ql-row" id="qlrow_${id}">
  <div class="ql-rowhead"><div class="ql-rowtitle"><b>Piece ${idx+1}</b><small class="ql-code">Code ${esc(row.code||'—')}</small></div><div class="ql-rowacts"><button type="button" class="btn o sm" onclick="LD.quickDuplicate('${idJs}')">Duplicate</button><button type="button" class="btn o sm lddanger" onclick="LD.quickRemove('${idJs}')" ${st.rows.length<=1?'disabled':''}>Remove</button></div></div>
  <div class="ql-inputs">${fieldHtml.join('')}</div>
  <div class="ql-weights"><label class="ql-input"><span>Gross (g)</span><input id="ql_gross_${id}" type="text" inputmode="decimal" value="${esc(row.gross||'')}" placeholder="8.420" oninput="LD.quickSet('${idJs}','gross',this.value)"></label><label class="ql-input"><span>Stone (g)</span><input id="ql_stone_${id}" type="text" inputmode="decimal" value="${esc(row.stone||'')}" placeholder="0.000" oninput="LD.quickSet('${idJs}','stone',this.value)"></label><div class="ql-net"><span>Net</span><b id="ql_net_${id}">${esc(netText)}</b></div></div>
  <div class="ql-rowfoot"><label class="ql-input ql-copies"><span>Copies</span><input id="ql_copies_${id}" type="number" min="1" max="99" inputmode="numeric" value="${esc(row.copies)}" oninput="LD.quickSet('${idJs}','copies',this.value)"></label><label class="ql-input ql-design"><span>Design (fit only)</span><select id="qldesign_${id}" onchange="LD.quickDesign('${idJs}',this.value)" ${fit.length?'':'disabled'}>${designOpts}</select></label></div>
  <div class="ql-note" id="qlfitnote_${id}">${this.quickFitHtml(fit,row)}</div>
  <div class="ql-msgs" id="qlerr_${id}">${this.quickRowMessagesHtml(res)}</div>
  <div class="ql-prevbox" id="qlpvbox_${id}">${p&&p.ok?`<canvas id="qlpv_${id}" aria-label="Piece ${idx+1} preview"></canvas>`:`<div class="formnoimg">${esc((p&&p.reason)||'Preview unavailable')}</div>`}</div>
 </div>`;
},
LD.quickSummaryHtml=function(v,st,Q){
 const pieces=st.rows.length,copies=st.rows.reduce((n,r)=>n+Math.max(1,Math.min(99,Math.trunc(+r.copies||1))),0);
 const errs=v.errors||[],warns=v.warnings||[];
 const head=v.ok?`<div class="ql-msg ok">Ready to create ${pieces} Draft${pieces===1?'':'s'} (${copies} sticker${copies===1?'':'s'} total).</div>`:`<div class="ql-msg bad">Fix ${errs.length} issue${errs.length===1?'':'s'} before creating Drafts.</div>`;
 return head+`<div class="ql-totals"><span>${pieces} piece${pieces===1?'':'s'}</span><span>${copies} sticker${copies===1?'':'s'}</span><span>Codes assigned</span></div>`+(errs.length?`<ul class="ql-errlist">${errs.slice(0,4).map(e=>`<li>${esc(e)}</li>`).join('')}${errs.length>4?`<li>+${errs.length-4} more</li>`:''}</ul>`:'')+(warns.length?`<div class="ql-msg warn">${esc(warns[0])}${warns.length>1?` (+${warns.length-1} more)`:''}</div>`:'')+(this._quickErr&&this._quickErr.length?`<div class="ql-msg bad">${esc(this._quickErr[0])}</div>`:'');
},
LD.quickRefreshSummary=function(){const Q=this.quickApi(),st=this._quick,el=$('#qlsummary');if(!Q||!st||!el)return;const v=Q.validateBatch(st);el.innerHTML=this.quickSummaryHtml(v,st,Q)},
LD.quickRefreshRowDom=function(id){
 const Q=this.quickApi(),st=this._quick,r=this.quickRow(st,id);if(!Q||!st||!r)return;
 this.quickNetDom(r);const vb=Q.validateBatch(st),idx=st.rows.indexOf(r),res=(vb.rows&&vb.rows[idx])||Q.validateRow(st,r);
 const errEl=$('#qlerr_'+id);if(errEl)errEl.innerHTML=this.quickRowMessagesHtml(res);
 const fit=Q.fitDesigns(st,r);this.quickFillDesignSelect(id,r,fit);
 const pvEl=$('#qlpvbox_'+id),p=res.preview;
 if(pvEl){if(p&&p.ok){pvEl.innerHTML=`<canvas id="qlpv_${id}" aria-label="Label preview"></canvas>`;this.formDrawPreview(p,'qlpv_'+id)}else{pvEl.innerHTML=`<div class="formnoimg">${esc((p&&p.reason)||'Preview unavailable')}</div>`}}
 const baseWrap=$('#qlbasewrap_'+id);if(baseWrap)baseWrap.classList.toggle('hide',r.makingMode!=='percent');
 this.quickRefreshSummary();
},
LD.quickRefreshAllRows=function(){const st=this._quick;if(!st)return;st.rows.forEach(r=>this.quickRefreshRowDom(r.id));this.quickRefreshSummary()},
LD.quickDrawPreviews=function(){const Q=this.quickApi(),st=this._quick;if(!Q||!st)return;st.rows.forEach(r=>{const cv=$('#qlpv_'+r.id);if(!cv)return;const p=Q.previewRow(st,r);if(p.ok)this.formDrawPreview(p,'qlpv_'+r.id)})},
LD.quickSave=async function(){
 const Q=this.quickApi(),st=this._quick;if(!Q||!st)return;
 if(this._quickSaving)return;this._quickSaving=true;
 const btn=$('#qlsave');if(btn){btn.disabled=true;btn.classList.add('busy')}
 let res;try{res=await Q.saveBatch(st,{userId:st.userId,branchId:st.branchId})}catch(e){res={ok:false,errors:[e&&e.message?e.message:String(e)]}}
 this._quickSaving=false;if(btn){btn.disabled=false;btn.classList.remove('busy')}
 if(!res||!res.ok){this._quickErr=(res&&res.errors)||['Could not save Drafts'];toast('Cannot create Drafts: '+this._quickErr[0]);this.quickRefreshSummary();return}
 this._quick=null;this._quickErr=null;this._quickDrafts=null;this._quickSel=[];this._quickLast={batchId:res.batchId,codes:(res.pieces||[]).map(p=>p.code),at:Date.now()};
 toast((res.pieces||[]).length+' Draft'+((res.pieces||[]).length===1?'':'s')+' saved');this.quickRerender();
 setTimeout(()=>{const el=$('#qldrafts');if(el&&el.scrollIntoView)try{el.scrollIntoView({block:'start'})}catch(e){}},40);
},
LD.quickDraftPrintHtml=function(p){
 const Q=this.quickApi();if(!Q)return '';
 const live=this.quickLivePrintStatus(p);
 const txt=live||Q.printStatusText(p);
 const cls=live?'live':(Q.isPiecePrinted(p)?'done':(p.print&&p.print.status==='failed'?'bad':''));
 return `<span class="ql-pstat ${cls}">${esc(txt)}</span>`;
},
LD.quickLivePrintStatus=function(p){
 if(!p||typeof PrintQueue==='undefined'||!PrintQueue||typeof PrintQueue.q!=='function')return '';
 try{
  const code=p.code,jobs=PrintQueue.q();let job=null,rank=0;
  jobs.forEach(j=>{const m=j&&j.meta||{};if(m.kind!=='label-piece')return;const hit=m.code===code||(Array.isArray(m.codes)&&m.codes.indexOf(code)>=0);if(!hit)return;
   const r=j.status==='active'?3:j.status==='pending'?2:j.status==='error'?1:0;if(r>rank){rank=r;job=j}});
  if(!job)return '';
  if(job.status==='active')return 'Printing…';
  if(job.status==='pending')return (PrintQueue.paused?'Paused':'Queued');
  if(job.status==='error')return 'Failed';
  return '';
 }catch(e){return ''}
},
LD.quickSelectedCodes=function(){
 const cache=this._quickDrafts,drafts=(cache&&cache.drafts)||[],set=new Set(drafts.map(p=>p.code)),out=[];
 (this._quickSel||[]).forEach(c=>{if(set.has(c)&&out.indexOf(c)<0)out.push(c)});
 this._quickSel=out;return out;
},
LD.quickPick=function(code,on){
 const list=this.quickSelectedCodes().slice(),i=list.indexOf(code);
 if(on&&i<0)list.push(code);if(!on&&i>=0)list.splice(i,1);
 this._quickSel=list;this.quickRefreshDraftsDom();
},
LD.quickPickAll=function(on){
 const drafts=(this._quickDrafts&&this._quickDrafts.drafts)||[];
 this._quickSel=on?drafts.map(p=>p.code):[];this.quickRefreshDraftsDom();
},
LD.quickRefreshDraftsDom=function(){const box=$('#qldrafts');if(box)box.innerHTML=this.quickDraftsHtml()},
LD.quickResumeQueue=async function(){
 const PQ=typeof PrintQueue!=='undefined'&&PrintQueue?PrintQueue:null;
 if(!PQ||typeof PQ.resume!=='function')return;
 try{PQ.resume()}catch(e){toast('Could not resume print queue');return}
 try{await this.quickLoadDrafts()}catch(e){}
},
LD.quickDraftsHtml=function(){
 const Q=this.quickApi();if(!Q)return '';
 const cache=this._quickDrafts;
 if(!cache)return `<h2>Saved Drafts</h2><div class="ql-note" id="ql_draft_status">Loading saved Drafts…</div>`;
 if(cache.error)return `<h2>Saved Drafts</h2><div class="ql-msg bad">${esc(cache.error)}</div>`;
 const all=cache.pieces||[],drafts=cache.drafts||all.filter(p=>p.status==='Draft'),counts=Q.activeCounts(all),batches=Q.groupBatches(drafts);
 const selected=this.quickSelectedCodes(),selSet=new Set(selected),allOn=!!drafts.length&&selected.length===drafts.length;
 const selCopies=drafts.filter(p=>selSet.has(p.code)).reduce((n,p)=>n+Q.printCopies(p),0);
 const paused=typeof PrintQueue!=='undefined'&&PrintQueue&&PrintQueue.paused;
 const printSelCls=this._quick?'o':'b';
 const toolbar=drafts.length?`<div class="ql-draftbar"><label class="ql-check ql-pickall"><input type="checkbox" class="ql-pick" id="ql_pick_all" ${allOn?'checked':''} onchange="LD.quickPickAll(this.checked)"><span>Select all</span></label><button type="button" class="btn ${printSelCls} sm" id="ql_print_selected" onclick="LD.quickPrintSelected()" ${selected.length?'':'disabled'}>${I('printer',15)} Print selected${selected.length?` (${selected.length})`:''}</button></div>${selCopies?`<div class="ql-note ql-selmeta">${selCopies} sticker${selCopies===1?'':'s'} selected</div>`:''}${paused?`<div class="ql-msg warn ql-paused">Print queue is paused. New labels stay queued until you resume.<button type="button" class="btn o sm" onclick="LD.quickResumeQueue()">Resume queue</button></div>`:''}`:'';
 const body=drafts.length?toolbar+batches.map(b=>`<div class="ql-batch"><div class="ql-batchhead"><b>${b.pieces.length} Draft${b.pieces.length===1?'':'s'}</b><small>${esc(this.quickDate(b.createdAt))}</small></div>${b.pieces.map(p=>{const f=p.fields||{},codeRaw=String(p.code||''),code=esc(codeRaw),codeJs=ldsAttr(codeRaw),printed=Q.isPiecePrinted(p),c=Q.printCopies(p);return `<div class="ql-draftrow"><label class="ql-pickwrap" title="Select label"><input type="checkbox" class="ql-pick" data-code="${code}" ${selSet.has(codeRaw)?'checked':''} onchange="LD.quickPick('${codeJs}',this.checked)" aria-label="Select ${code}"></label><button type="button" class="ql-draftitem" onclick="LD.quickOpenSaved('${codeJs}')"><div><b>${esc(f.item||'Untitled piece')}</b><small>${code} • ${c} cop${c===1?'y':'ies'} • ${esc(this.quickDesignName(p.template&&p.template.designId))} • ${this.quickDraftPrintHtml(p)}</small></div><span class="pill low">Draft</span></button><button type="button" class="btn o sm ql-draftprint" onclick="LD.quickPrintOne('${codeJs}')">${I('printer',15)} ${printed?'Reprint':'Print'}</button></div>`}).join('')}</div>`).join(''):`<div class="lhempty ql-empty"><b>No saved Drafts yet</b><small>Create Drafts from a batch and they will reappear here offline.</small></div>`;
 return `<h2>Saved Drafts</h2><div class="ql-counts"><div><span>Drafts</span><b>${drafts.length}</b></div><div><span>Active labels</span><b>${counts.activeInventory}</b></div></div>${body}`;
},
LD.quickLoadDrafts=async function(){
 const Q=this.quickApi();if(!Q)return;
 try{const pieces=await Q.listPieces();this._quickDrafts={pieces, drafts:pieces.filter(p=>p.status==='Draft')}}catch(e){this._quickDrafts={error:e&&e.message?e.message:String(e),pieces:[],drafts:[]}}
 if(this._quickDrafts&&this._quickDrafts.drafts){const ok=new Set(this._quickDrafts.drafts.map(p=>p.code));this._quickSel=(this._quickSel||[]).filter(c=>ok.has(c))}
 const box=$('#qldrafts');if(box)box.innerHTML=this.quickDraftsHtml();
},
LD.quickEventLabel=function(ev){
 const t=String(ev&&ev.type||'event'),map={created:'Created',printed:'Printed',reprinted:'Reprinted',print_failed:'Print failed',activated:'Activated',sold:'Sold',returned:'Returned',void:'Void'};
 let label=map[t]||t;
 if(t==='print_failed'&&ev.meta&&ev.meta.cancelled)label='Print cancelled';
 else if((t==='printed'||t==='reprinted')&&ev.meta&&ev.meta.copies)label+=' ('+ev.meta.copies+' cop'+(ev.meta.copies===1?'y':'ies')+')';
 const flow=ev&&ev.from&&ev.to&&ev.from!==ev.to?' → '+ev.to:(ev&&ev.to&&!ev.from?' → '+ev.to:'');
 return label+flow;
},
LD.quickConfirmPrint=function(msg,opts){
 try{
  if(typeof mxConfirm==='function')return Promise.resolve(mxConfirm(msg,opts||{})).then(ok=>!!ok).catch(()=>false);
  if(typeof confirm==='function')return Promise.resolve(!!confirm(msg));
 }catch(e){return Promise.resolve(false)}
 return Promise.resolve(false);
},
LD.quickPrintQueuedResult=async function(piece,res,copies){
 const Q=this.quickApi();if(!Q||!piece)return null;
 const job=(res&&res.job)||{},jobId=String((res&&res.jobId)||job.id||''),attempt=job.tries||1;
 const ok=!!(res&&res.ok),cancelled=!!(res&&res.cancelled);
 const requestId=(jobId?jobId+':'+attempt+':'+(ok?'ok':(cancelled?'cancelled':'fail')):(piece.code+':print:'+Date.now()));
 let saved=null;
 try{saved=await Q.recordPrintResult(piece.code,{ok,cancelled,error:(res&&res.error)||'',copies,jobId,job,requestId},{jobId,requestId})}
 catch(e){toast('Could not save print status: '+((e&&e.message)||e))}
 if(ok){const reprint=saved&&saved.type==='reprinted';toast((reprint?'Reprinted ':'Printed ')+copies+' cop'+(copies===1?'y':'ies'))}
 else if(cancelled)toast('Print cancelled');
 else toast('Print failed: '+((res&&res.error)||'send failed'));
 try{const el=$('#qlsavedprint');if(el&&saved&&saved.piece)el.textContent=Q.printStatusText(saved.piece)}catch(e){}
 try{await this.quickLoadDrafts()}catch(e){}
 try{if(this.land==='inventory'&&this.invReload)await this.invReload()}catch(e){}
 return saved;
},
LD.quickPrintPieces=async function(codes,opts){
 const Q=this.quickApi(),F=this.formsApi();if(!Q)return {ok:false,errors:['Quick Labels are not available']};
 if(typeof LabelPrint==='undefined'||typeof PrintQueue==='undefined')return {ok:false,errors:['Printing is not available']};
 const inv=!!(opts&&opts.inventory);
 const want=[];(codes||[]).forEach(c=>{c=String(c||'');if(c&&want.indexOf(c)<0)want.push(c)});
 if(!want.length){toast(inv?'Select at least one piece to print':'Select at least one Draft to print');return {ok:false,errors:[inv?'No pieces selected':'No Drafts selected']}}
 const cachePieces=(!inv&&this._quickDrafts&&this._quickDrafts.pieces)||[],pieces=[];
 for(const code of want){
  let p=cachePieces.find(x=>x.code===code)||null;
  if(!p){try{p=await Q.getPiece(code)}catch(e){}}
  if(!p){toast((inv?'Piece not found: ':'Draft not found: ')+code);continue}
  if(!inv&&p.status==='Void'){toast('Void labels are history only');continue}
  pieces.push(p);
 }
 if(!pieces.length)return {ok:false,errors:[inv?'Piece not found':'Draft not found']};
 const anyReprint=pieces.some(p=>Q.isPiecePrinted(p));
 const totalCopies=pieces.reduce((n,p)=>n+Q.printCopies(p),0);
 let msg;
 if(pieces.length===1){
  const p=pieces[0],c=Q.printCopies(p),rp=Q.isPiecePrinted(p);
  if(inv){
   if(p.status==='Sold')msg='Print a record copy of '+p.code+'? Sold pieces stay Sold and can never be reactivated by printing.';
   else if(p.status==='Void')msg='Print an audit copy of '+p.code+'? Void pieces stay Void and are historical only.';
   else msg=(rp?'Reprint ':'Print ')+c+' cop'+(c===1?'y':'ies')+' of '+p.code+'? The code stays the same and the lifecycle status ('+p.status+') does not change.';
  }else{
   msg=(rp?'Reprint ':'Print ')+c+' cop'+(c===1?'y':'ies')+' of '+p.code+'? '+(rp?'The code stays the same and the lifecycle status does not change.':'The piece stays Draft and is not marked Active.');
  }
 }else{
  if(inv)msg='Print '+pieces.length+' selected pieces ('+totalCopies+' sticker'+(totalCopies===1?'':'s')+')? Each piece keeps its code and lifecycle status.';
  else msg='Print '+pieces.length+' selected pieces ('+totalCopies+' sticker'+(totalCopies===1?'':'s')+')? Each piece keeps its code and stays Draft until activated.';
 }
 const ok=await this.quickConfirmPrint(msg,{title:anyReprint?'Reprint labels':'Print labels',okText:anyReprint?'Reprint':'Print'});
 if(!ok)return {ok:false,cancelled:true,errors:[]};
 if(typeof printerOk==='function'){
  let ready=false;try{ready=await printerOk()}catch(e){ready=false}
  if(!ready){
   if(typeof printerPrompt==='function'){try{printerPrompt(()=>this.quickPrintPieces(want,opts),'Connect your label printer to print.')}catch(e){}}
   else toast('Printer not connected');
   return {ok:false,printer:false,errors:['Printer not connected']};
  }
 }
 let queued=0,failed=0;const errors=[];
 for(const piece of pieces){
  const copies=Q.printCopies(piece);
  try{
   const t=F?F.get(piece.template&&piece.template.id):null;
   if(!t)throw new Error('Form template is not available on this device');
   const brand=piece.fields&&piece.fields.logoHash?await Q.getBranding(piece.fields.logoHash).catch(()=>null):null;
   const logo=brand?{src:brand.src,aspect:brand.aspect}:null;
   const pv=Q.previewSavedPiece(piece,t,{logo});
   if(!pv||!pv.ok)throw new Error((pv&&pv.reason)||'Label preview is not available');
   const dpi=typeof LabelPrint.profile==='function'?LabelPrint.profile(pv.label).lpDpi:203;
   const rawCv=await this.bitmap(pv.label,pv.fields,dpi);
   const cv=typeof this.applyDir==='function'?this.applyDir(rawCv,pv.label):rawCv;
   const fitCv=typeof this.fitCv==='function'?this.fitCv(cv):cv;
   const bits=this.bits(fitCv);
   const mt=typeof this.composeT==='function'?this.composeT(pv.label):pv.label;
   const one=LabelPrint.bytes(mt,bits,1),parts=[];for(let i=0;i<copies;i++)parts.push(one);
   let len=0;parts.forEach(p=>{len+=p.length});const all=new Uint8Array(len);let off=0;parts.forEach(p=>{all.set(p,off);off+=p.length});
   const lang=typeof LabelPrint.lang==='function'?LabelPrint.lang(mt):'';
   const printW=(pv.compiled&&pv.compiled.printable&&pv.compiled.printable.total!==undefined)?pv.compiled.printable.total:Q.printGeometry(piece).printW;
   const meta=Q.printJobMeta(piece,{lang,w:mt.w,h:mt.h,printW,copies});
   const name=(piece.fields&&piece.fields.item)?piece.fields.item+' • '+piece.code:('Piece '+piece.code);
   PrintQueue.enqueue({name,copies,bytes:all,meta},res=>this.quickPrintQueuedResult(piece,res,copies));
   queued++;
  }catch(e){
   const err=e&&e.message?e.message:String(e);errors.push(piece.code+': '+err);failed++;
   try{await Q.recordPrintResult(piece.code,{ok:false,error:err,copies},{requestId:piece.code+':render:'+Date.now()})}catch(x){}
   toast('Print failed: '+err);
  }
 }
 if(queued){this._quickSel=[];if(opts&&opts.closeSheet&&typeof closeAll==='function')closeAll()}
 await this.quickLoadDrafts();
 if(queued)toast(queued+' print job'+(queued===1?'':'s')+' queued');
 return {ok:failed===0,queued,failed,errors};
},
LD.quickPrintOne=function(code,opts){return this.quickPrintPieces([code],opts)},
LD.quickPrintSelected=function(){return this.quickPrintPieces(this.quickSelectedCodes())},
LD.quickOpenSaved=async function(code){
 const Q=this.quickApi(),F=this.formsApi();if(!Q||!F)return;
 try{
  let p=((this._quickDrafts&&this._quickDrafts.pieces)||[]).find(x=>x.code===code)||null;
  if(!p)p=await Q.getPiece(code);
  if(!p)return toast('Draft not found');
  this._quickDetail=code;
  const t=F.get(p.template&&p.template.id),brand=p.fields&&p.fields.logoHash?await Q.getBranding(p.fields.logoHash).catch(()=>null):null;
  const logo=brand?{src:brand.src,aspect:brand.aspect}:null;
  const pv=t?Q.previewSavedPiece(p,t,{logo}):{ok:false,reason:'Form template is not available on this device.'};
  const events=await Q.listEvents(code).catch(()=>[]);
  const f=p.fields||{},fmtMg=mg=>mg===null||mg===undefined?'':Q.formatMg(mg),fmtP=(pa)=>pa===null||pa===undefined?'':Q.formatPaise(pa);
  const making=f.making?Q.formatMakingRule(f.making)+(f.making.calculatedPaise!==undefined?' = '+fmtP(f.making.calculatedPaise):''):'';
  const facts=[['Status',p.status],['Code',p.code],['Batch',p.batchId||'—'],['Copies',String(p.copies||1)],['Design',this.quickDesignName(p.template&&p.template.designId)],['Item',f.item||'—'],['Material',f.material||'—'],['Purity',f.purity||'—'],['HUID',f.huid||'—'],['Gross',fmtMg(f.grossMg)||'—'],['Stone',fmtMg(f.stoneMg)||'—'],['Net',fmtMg(f.netMg)||'—'],['Making',making||'—'],['Price',fmtP(f.pricePaise)||'—'],['GST',f.gst||'—'],['SKU',f.skuRef||'—'],['Shop',f.shopName||'—'],['Created',this.quickDate(p.createdAt)]];
  const timeline=events.length?`<div class="ql-timeline"><b>History</b>${events.map(ev=>`<div><span>${esc(this.quickEventLabel(ev))}</span><small>${esc(this.quickDate(ev.at))}</small></div>`).join('')}</div>`:'';
  const printed=Q.isPiecePrinted(p),codeJs=ldsAttr(p.code);
  const printBtn=p.status==='Void'?`<button type="button" class="btn o" disabled>${I('printer',18)} Print unavailable</button>`:`<button type="button" class="btn b" id="qlsavedprintbtn" onclick="LD.quickPrintOne('${codeJs}',{closeSheet:true})">${I('printer',18)} ${printed?'Reprint':'Print'}</button>`;
  const lastPrinted=p.print&&p.print.lastPrintedAt?`<small>Last printed ${esc(this.quickDate(p.print.lastPrintedAt))}</small>`:'';
  openSheet(`<h3>Draft ${esc(p.code)}</h3><div class="tpldetprev">${pv.ok?'<canvas id="qlsavedpv"></canvas>':`<div class="formnoimg">${esc(pv.reason||'Preview unavailable')}</div>`}</div>${pv.ok?`<div id="qlsavedstatus">${this.formStatusHtml(pv)}</div>`:''}<div class="ql-printbar"><span>Print status</span><b id="qlsavedprint">${esc(Q.printStatusText(p))}</b>${lastPrinted}</div><div class="ql-facts">${facts.map(x=>`<div><span>${esc(x[0])}</span><b>${esc(x[1])}</b></div>`).join('')}</div>${timeline}<p class="ql-note">Draft fields are immutable. Printing or reprinting keeps the same code and never marks the piece Active.</p><div class="ldnewacts">${printBtn}<button type="button" class="btn o" onclick="closeAll()">Close</button></div>`,'bottom');
  if(pv.ok)setTimeout(()=>this.formDrawPreview(pv,'qlsavedpv'),40);
 }catch(e){toast('Could not open Draft: '+(e&&e.message?e.message:e))}
},
LD.quickPickerHtml=function(Q){
 const F=this.formsApi();if(!F)return `<div class="ql-msg bad">Form templates are not available.</div>`;
 const list=F.list().slice().sort((a,b)=>(a.builtIn?1:0)-(b.builtIn?1:0)||String(a.name||'').localeCompare(String(b.name||'')));
 return `<div class="ql-section ql-card"><h2>Start a Quick Labels batch</h2><p class="ql-note">Pick a form template. Enter pieces, preview labels, then save local Drafts offline.</p><div class="ql-tplgrid">${list.map(t=>`<button type="button" class="ql-tplcard" onclick="LD.quickOpen('${ldsAttr(t.id)}')"><b>${esc(t.name)}</b><small>${t.size.wMm} × ${t.size.hMm} mm • ${esc(t.builtIn?'Built-in':'Saved')}</small></button>`).join('')}</div></div>`;
},
LD.quickPage=function(){
 const Q=this.quickApi();
 const head=`<div class="qlhead"><button type="button" class="btn o sm" onclick="LD.quickBack()">${I('back',15)} Labels</button><h1>Quick Labels</h1><p class="qlsub">Batch entry + local Drafts • works offline</p></div>`;
 if(!Q)return `<div class="qlpage">${head}<div class="ql-msg bad">Quick Labels module did not load.</div></div>`;
 const st=this._quick;
 if(!st)return `<div class="qlpage">${head}${this.quickPickerHtml(Q)}<div id="qldrafts" class="ql-section">${this.quickDraftsHtml()}</div></div>`;
 const v=Q.validateBatch(st),F=this.formsApi();
 const rules=Q.fieldOrder(st.fields).map(k=>{const f=st.fields[k]||{used:false,required:false},kJs=ldsAttr(k);return `<div class="ql-fieldrule"><label class="ql-check"><input type="checkbox" ${f.used?'checked':''} onchange="LD.quickField('${kJs}','used',this.checked)"><span>${esc(Q.FIELD_LABELS[k]||k)}</span></label><label class="ql-check ql-req"><input id="qlreq_${esc(k)}" type="checkbox" ${f.required?'checked':''} ${f.used?'':'disabled'} onchange="LD.quickField('${kJs}','required',this.checked)"><span>Required</span></label></div>`}).join('');
 const logo=st.logo&&st.logo.src?`<img src="${esc(st.logo.src)}" alt="Batch B/W logo" class="ql-logoimg">`: '';
 const rows=st.rows.map((row,idx)=>{const res=(v.rows&&v.rows[idx])||Q.validateRow(st,row),fit=Q.fitDesigns(st,row);return this.quickRowHtml(st,row,idx,Q,res,fit)}).join('');
 return `<div class="qlpage">${head}
  <div class="ql-section ql-card ql-shared">
   <div class="ql-tplbar"><div><b>${esc(st.template.name)}</b><small>${st.template.size.wMm} × ${st.template.size.hMm} mm • ${esc(st.template.size.shape==='rect'?'Rectangular':'Rat-tail')}</small></div><button type="button" class="btn o sm" onclick="LD.quickChangeTemplate()">Change</button></div>
   <label class="ql-input"><span>Shop name (shared)</span><input id="ql_shop" value="${esc(st.shopName||'')}" oninput="LD.quickSetShared('shopName',this.value)"></label>
   <div class="ql-sharedgrid">
    <label class="ql-input"><span>Code type</span><select id="ql_codeType" onchange="LD.quickSetShared('codeType',this.value)">${(F?F.CODE_TYPES:['auto','barcode','qr','datamatrix']).map(c=>`<option value="${c}" ${c===st.codeType?'selected':''}>${c}</option>`).join('')}</select></label>
    <div class="ql-logo"><span>Shared B/W logo</span>${logo}<input id="ql_logo" type="file" accept="image/*" onchange="LD.quickLogoUpload(this)">${st.logo?`<button type="button" class="btn o sm" onclick="LD.quickLogoClear()">Remove logo</button>`:''}</div>
   </div>
   <p class="ql-note">Logo is imported once as a 1-bit black/white mark, keeps its aspect ratio and is referenced by hash from pieces.</p>
  </div>
  <details class="ql-section ql-card ql-details"><summary>Fields &amp; required toggles (this batch only)</summary><p class="ql-note">Changes apply to this batch and never edit the saved template.</p><div class="ql-fieldrules">${rules}</div></details>
  <div class="ql-section ql-pieces"><div class="ql-pieceshead"><h2>Pieces <span>${st.rows.length}</span></h2><button type="button" class="btn o sm" onclick="LD.quickAddRow()">${I('plus',16)} Add row</button></div>${rows}<button type="button" class="btn o ql-addrow" onclick="LD.quickAddRow()">${I('plus',18)} Add piece row</button><div id="qlsummary" class="ql-summary">${this.quickSummaryHtml(v,st,Q)}</div><button type="button" class="btn b ql-save" id="qlsave" onclick="LD.quickSave()">${I('save',18)} Create Drafts</button><p class="ql-note ql-foot">No printing or cloud sync in this step. Drafts are stored locally and are not counted as active labels.</p></div>
  <div id="qldrafts" class="ql-section">${this.quickDraftsHtml()}</div>
 </div>`;
},
LD.quickAfterRender=function(){
 if(this.land!=='quick')return;const Q=this.quickApi();if(!Q)return;
 if(this._quick){this.quickDrawPreviews();this.quickRefreshSummary()}
 this.quickLoadDrafts();
},

/* ---------- Step 7: Label Inventory (local pieces, filters, lifecycle) ---------- */
LD.invState=function(){
 if(!this._inv)this._inv={loaded:false,loading:false,error:'',pieces:[],conflicts:[],query:'',status:'all',sort:'newest',material:'',purity:'',batch:'',from:'',to:'',limit:50,selected:new Set()};
 return this._inv;
},
LD.invEl=function(id){try{return typeof $==='function'?$('#'+id):(typeof document!=='undefined'?document.getElementById(id):null)}catch(e){return null}},
LD.inventoryHome=function(){
 this.land='inventory';this._inv=null;this._invDetail=null;this.invState();
 if(typeof closeAll==='function')closeAll();
 render();
},
LD.invActor=function(){try{if(typeof Cloud!=='undefined'&&Cloud&&Cloud.user&&Cloud.user.uid)return String(Cloud.user.uid)}catch(e){}return ''},
LD.invDevice=function(){try{if(typeof DB!=='undefined'&&DB.d&&DB.d.did)return String(DB.d.did)}catch(e){}return 'local-device'},
LD.invConfirm=function(msg,title,okText){
 if(typeof mxConfirm==='function')return Promise.resolve(mxConfirm(msg,{title:title||'Please confirm',okText:okText||'OK'})).then(v=>!!v).catch(()=>false);
 if(typeof confirm==='function'){try{return Promise.resolve(!!confirm(msg))}catch(e){return Promise.resolve(false)}}
 return Promise.resolve(false);
},
LD.invAskReason=function(title,msg){
 if(typeof mxDialog==='function'){
  return Promise.resolve(mxDialog({title:title||'Void piece',message:msg||'Enter a reason.',input:true,value:'',buttons:[{label:'Cancel',cls:'o',value:null},{label:'Void piece',cls:'danger',value:true}]})).then(v=>v===null||v===undefined?null:String(v));
 }
 if(typeof prompt==='function'){try{return Promise.resolve(prompt(msg||'Reason for voiding',''))}catch(e){return Promise.resolve(null)}}
 return Promise.resolve(null);
},
LD.invAfterRender=function(){
 const st=this.invState();
 if(!st.loaded&&!st.loading)this.invLoad();else this.invSyncSelectAll();
},
LD.invLoad=function(){
 const st=this.invState();
 if(st.loading)return Promise.resolve();
 return this.invReload();
},
LD.invReload=async function(){
 const Q=this.quickApi(),st=this.invState();if(!Q)return;
 st.loading=true;
 try{
  const pieces=await Q.listPieces();
  let conflicts=[];try{if(typeof Q.listConflicts==='function')conflicts=await Q.listConflicts()}catch(e){conflicts=[]}
  st.pieces=Array.isArray(pieces)?pieces:[];st.conflicts=Array.isArray(conflicts)?conflicts:[];
  st.loaded=true;st.error='';
  const valid=new Set(st.pieces.map(p=>String(p.code)));
  st.selected=new Set([...st.selected].filter(c=>valid.has(String(c))));
 }catch(e){
  st.error=e&&e.message?e.message:String(e);
 }finally{st.loading=false}
 this.invRefreshDom();
},
LD.invQuery=function(st,limit){
 const Q=this.quickApi();if(!Q)return {items:[],total:0,offset:0,limit:0,hasMore:false};
 return Q.queryInventory(st.pieces,{query:st.query,status:st.status,material:st.material,purity:st.purity,batchId:st.batch,from:st.from,to:st.to,sort:st.sort,availableOnly:st.status==='Active',limit:limit});
},
LD.invFilteredPieces=function(st){return this.invQuery(st).items||[]},
LD.invStatusPill=function(status){
 const s=String(status||'');const cls=s==='Active'?'ok':s==='Draft'?'low':'';return `<span class="pill inv-status ${cls}" data-status="${esc(s)}">${esc(s)}</span>`;
},
LD.invPrintLabel=function(p){
 const Q=this.quickApi();if(!p)return 'Print';if(p.status==='Sold')return 'Record copy';if(p.status==='Void')return 'Audit copy';
 return Q&&Q.isPiecePrinted(p)?'Reprint':'Print';
},
LD.invSummaryHtml=function(st){
 const Q=this.quickApi();if(!Q)return '';
 if(!st.loaded)return '<div class="ql-note inv-loading">Loading label inventory summary…</div>';
 const c=Q.inventoryCounts(st.pieces);
 return `<div class="inv-stats"><div class="inv-stat primary"><span>Available Active</span><b>${c.activeInventory}</b></div><div class="inv-stat"><span>Draft</span><b>${c.Draft}</b></div><div class="inv-stat"><span>Sold</span><b>${c.Sold}</b></div><div class="inv-stat"><span>Returned</span><b>${c.Returned}</b></div><div class="inv-stat"><span>Void</span><b>${c.Void}</b></div><div class="inv-stat"><span>Total pieces</span><b>${c.total}</b></div></div>
 <div class="inv-buckets"><span class="inv-badge pending">Sync pending ${c.pending}</span><span class="inv-badge conflict">Conflict ${c.conflict}</span></div>
 <p class="ql-note">Available Active includes Sync pending Active pieces and excludes unresolved conflicts. Sold and Returned never count as active.</p>`;
},
LD.invChipsHtml=function(st){
 const Q=this.quickApi();if(!Q)return '';
 const c=st.loaded?Q.inventoryCounts(st.pieces):{total:0,Draft:0,activeInventory:0,Sold:0,Returned:0,Void:0,pending:0,conflict:0};
 const defs=[['all','All',c.total],['Draft','Draft',c.Draft],['Active','Active',c.activeInventory],['Sold','Sold',c.Sold],['Returned','Returned',c.Returned],['Void','Void',c.Void],['pending','Sync pending',c.pending],['conflict','Conflict',c.conflict]];
 return defs.map(d=>`<button type="button" class="inv-chip ${st.status===d[0]?'on':''}" aria-pressed="${st.status===d[0]?'true':'false'}" onclick="LD.invStatus('${d[0]}')">${esc(d[1])} <em>${d[2]}</em></button>`).join('');
},
LD.invBatchBarHtml=function(st){
 const Q=this.quickApi();if(!Q)return '';
 const selected=st.selected?st.selected.size:0;
 if(!selected)return '';
 const chosen=(st.pieces||[]).filter(p=>st.selected.has(String(p.code)));
 const canActivate=chosen.some(p=>p.status==='Draft'&&!p.conflict);
 const canVoid=chosen.some(p=>['Draft','Active','Returned'].includes(p.status)&&!p.conflict);
 return `<div class="inv-batchhead"><span class="inv-selcount">${selected} selected</span><button type="button" class="btn o sm" onclick="LD.invClearSelection()">Clear</button></div>
 <div class="inv-batchacts"><button type="button" class="btn b sm" ${canActivate?'':'disabled'} onclick="LD.invBatchActivate()">Activate</button><button type="button" class="btn o sm" onclick="LD.invBatchReprint()">Reprint</button><span class="inv-batchdanger"><button type="button" class="btn danger sm" ${canVoid?'':'disabled'} onclick="LD.invBatchVoid()">Void…</button></span></div>`;
},
LD.invRowHtml=function(p,Q,st){
 const f=p.fields||{},code=String(p.code||''),item=esc(f.item||'Untitled piece');
 const meta=[];if(f.material)meta.push(esc(f.material));if(f.purity)meta.push(esc(f.purity));
 if(f.netMg!==undefined&&f.netMg!==null)meta.push('Net '+esc(Q.formatMg(f.netMg)));else if(f.grossMg!==undefined&&f.grossMg!==null)meta.push('Gross '+esc(Q.formatMg(f.grossMg)));
 const badges=(p.syncPending?'<span class="inv-badge pending">Sync pending</span>':'')+(p.conflict?'<span class="inv-badge conflict">Conflict</span>':'')+(p.print&&p.print.status==='failed'?'<span class="inv-badge failed">Print failed</span>':'');
 const codeJs=ldsAttr(code);
 return `<div class="inv-row" data-code="${esc(code)}"><label class="inv-pickwrap" title="Select ${esc(code)}"><input type="checkbox" class="inv-pickbox" ${st.selected.has(code)?'checked':''} onchange="LD.invPick('${codeJs}',this.checked)" aria-label="Select ${esc(code)}"></label><button type="button" class="inv-rowmain" onclick="LD.invOpen('${codeJs}')"><span class="inv-rowtop"><b>${item}</b>${this.invStatusPill(p.status)}</span><small class="inv-rowcode">${esc(code)}${meta.length?' • '+meta.join(' • '):''}</small>${badges?`<span class="inv-rowbadges">${badges}</span>`:''}</button><button type="button" class="btn o sm inv-rowprint" onclick="LD.invReprint('${codeJs}')">${I('printer',15)} ${esc(this.invPrintLabel(p))}</button></div>`;
},
LD.invListHtml=function(st){
 const Q=this.quickApi();if(!Q)return '';
 if(!st.loaded)return st.error?`<div class="ql-msg bad">${esc(st.error)}</div>`:'<div class="ql-note inv-loading">Loading pieces from this device…</div>';
 if(st.error&&!st.pieces.length)return `<div class="ql-msg bad">${esc(st.error)}</div>`;
 const res=this.invQuery(st,st.limit);
 const hasFilter=!!(st.query||st.status!=='all'||st.material||st.purity||st.batch||st.from||st.to);
 if(!res.total)return `<div class="lhempty inv-empty"><b>${st.pieces.length?'No pieces match these filters':'No label pieces yet'}</b><small>${st.pieces.length?'Try another search or clear the filters.':'Create Drafts in Quick Labels and they will appear here offline.'}</small>${hasFilter?'<button type="button" class="btn o" onclick="LD.invResetFilters()">Clear filters</button>':'<button type="button" class="btn b" onclick="LD.quickHome()">Open Quick Labels</button>'}</div>`;
 const rows=res.items.map(p=>this.invRowHtml(p,Q,st)).join('');
 const more=res.hasMore?`<button type="button" class="btn o w inv-more" id="invmore" onclick="LD.invMore()">Load more (${res.total-res.items.length} remaining)</button>`:'';
 const filtered=this.invFilteredPieces(st),selectedVisible=filtered.filter(p=>st.selected.has(String(p.code))).length;
 const allOn=filtered.length>0&&selectedVisible===filtered.length;
 return `<div class="inv-listmeta"><span>Showing ${res.items.length} of ${res.total} piece${res.total===1?'':'s'}</span><label class="inv-selectall inv-selectall-inline" title="Select all filtered results"><input type="checkbox" class="inv-pickbox" id="invselall" ${allOn?'checked':''} onchange="LD.invSelectAll(this.checked)" aria-label="Select all filtered results"><span>Select all</span></label></div>${rows}${more}`;
},
LD.invAnalysisHtml=function(st){
 const Q=this.quickApi();if(!Q||!st.loaded)return '';
 const a=Q.inventoryAnalysis(st.pieces),c=Q.inventoryCounts(st.pieces);
 const listBuckets=(obj,limit)=>{
  const rows=Object.entries(obj||{}).sort((x,y)=>y[1].netMg-x[1].netMg).slice(0,limit||6);
  if(!rows.length)return '<span class="muted">None yet</span>';
  return rows.map(([k,v])=>`<div class="inv-anrow"><span>${esc(k)}</span><b>${v.count} • ${esc(Q.formatMg(v.netMg))}</b></div>`).join('');
 };
 const conflictRows=this.invConflictRows(st);
 const conflictHtml=conflictRows.length?conflictRows.map(p=>{
  const cf=p.conflict||{},reason=typeof cf==='string'?cf:(cf.reason||cf.message||cf.summary||'Local and server states differ');
  const server=cf.server&&typeof cf.server==='object'?` • Server: ${cf.server.status||'changed'}`:'';
  return `<div class="inv-conflictrow"><div><b>${esc(p.code)}</b><small>Local: ${esc(p.status)}${esc(server)} • ${esc(String(reason))}</small></div><button type="button" class="btn o sm" onclick="LD.invOpen('${ldsAttr(p.code)}')">View</button></div>`;
 }).join(''):'<div class="ql-note">No unresolved conflicts.</div>';
 return `<details class="ql-card inv-analysis-card"><summary>Analysis (Active only)</summary><div class="inv-antotals"><div><span>Active pieces</span><b>${a.totals.count}</b></div><div><span>Gross</span><b>${esc(Q.formatMg(a.totals.grossMg))}</b></div><div><span>Stone</span><b>${esc(Q.formatMg(a.totals.stoneMg))}</b></div><div><span>Net</span><b>${esc(Q.formatMg(a.totals.netMg))}</b></div></div><div class="inv-ansec"><b>By material (Active)</b>${listBuckets(a.byMaterial)}</div><div class="inv-ansec"><b>By purity (Active)</b>${listBuckets(a.byPurity)}</div><p class="ql-note">Print failures: ${a.printFailures} • Pending: ${a.pending} • Conflicts: ${a.conflicts} • Making rules: ${a.making.per_gram} per gram, ${a.making.percent} percent, ${a.making.fixed} fixed, ${a.making.missing} missing.</p></details>
 <details class="ql-card inv-conflicts" ${conflictRows.length?'open':''}><summary>Conflict review (${conflictRows.length})</summary>${conflictHtml}<p class="ql-note">Conflicted pieces are frozen and excluded from available Active counts until resolved in the sync review step.</p></details>`;
},
LD.invConflictRows=function(st,p){
 const map=new Map();
 (st.conflicts||[]).forEach(cf=>{
  if(!cf)return;const code=String(cf.code||(cf.local&&cf.local.code)||(cf.server&&cf.server.code)||'');
  if(!code)return;const piece=(st.pieces||[]).find(x=>String(x.code)===code)||null;
  map.set(code,Object.assign({},piece||{},{code:code,status:piece?piece.status:'—',conflict:piece&&piece.conflict?piece.conflict:(cf.reason||cf.state||'Conflict')}));
 });
 (st.pieces||[]).forEach(p=>{if(p&&p.conflict&&!map.has(String(p.code)))map.set(String(p.code),p)});
 return [...map.values()];
},
LD.invSyncSelectAll=function(){
 const st=this.invState(),el=this.invEl('invselall');if(!el)return;
 const list=st.loaded?this.invFilteredPieces(st):[];
 const picked=list.filter(p=>st.selected.has(String(p.code))).length;
 el.checked=list.length>0&&picked===list.length;
 el.indeterminate=picked>0&&picked<list.length;
 el.disabled=!st.loaded||!list.length;
},
LD.invRefreshDom=function(){
 const st=this.invState();
 const sum=this.invEl('invsummary');if(sum)sum.innerHTML=this.invSummaryHtml(st);
 const chips=this.invEl('invchips');if(chips)chips.innerHTML=this.invChipsHtml(st);
 const bar=this.invEl('invbatchbar');if(bar)bar.innerHTML=this.invBatchBarHtml(st);
 const list=this.invEl('invlist');if(list)list.innerHTML=this.invListHtml(st);
 const an=this.invEl('invan');if(an)an.innerHTML=this.invAnalysisHtml(st);
 this.invSyncSelectAll();
},
LD.invRenderChips=function(){const el=this.invEl('invchips');if(el)el.innerHTML=this.invChipsHtml(this.invState())},
LD.invRenderBatchBar=function(){const el=this.invEl('invbatchbar');if(el)el.innerHTML=this.invBatchBarHtml(this.invState())},
LD.invRenderList=function(){const el=this.invEl('invlist');if(el)el.innerHTML=this.invListHtml(this.invState());this.invSyncSelectAll()},
LD.invSearch=function(v){const st=this.invState();st.query=v===undefined||v===null?'':String(v);st.limit=50;this.invRenderList();this.invRenderBatchBar()},
LD.invSort=function(v){const st=this.invState();st.sort=v||'newest';st.limit=50;this.invRenderList();this.invRenderBatchBar()},
LD.invStatus=function(v){const st=this.invState();st.status=v||'all';st.limit=50;this.invRenderChips();this.invRenderList();this.invRenderBatchBar()},
LD.invMaterial=function(v){const st=this.invState();st.material=v===undefined||v===null?'':String(v);st.limit=50;this.invRenderList();this.invRenderBatchBar()},
LD.invPurity=function(v){const st=this.invState();st.purity=v===undefined||v===null?'':String(v);st.limit=50;this.invRenderList();this.invRenderBatchBar()},
LD.invBatch=function(v){const st=this.invState();st.batch=v===undefined||v===null?'':String(v);st.limit=50;this.invRenderList();this.invRenderBatchBar()},
LD.invDateFrom=function(v){const st=this.invState();st.from=v||'';st.limit=50;this.invRenderList();this.invRenderBatchBar()},
LD.invDateTo=function(v){const st=this.invState();st.to=v||'';st.limit=50;this.invRenderList();this.invRenderBatchBar()},
LD.invResetFilters=function(){const st=this.invState();st.query='';st.status='all';st.material='';st.purity='';st.batch='';st.from='';st.to='';st.limit=50;if(typeof render==='function')render();else this.invRefreshDom()},
LD.invMore=function(){const st=this.invState();st.limit=Math.max(50,(st.limit||50)+50);this.invRenderList()},
LD.invPick=function(code,on){
 const st=this.invState(),c=String(code||'');if(!c)return;
 if(on)st.selected.add(c);else st.selected.delete(c);
 this.invRenderBatchBar();this.invSyncSelectAll();
},
LD.invSelectAll=function(on){
 const st=this.invState(),list=this.invFilteredPieces(st);
 list.forEach(p=>{const c=String(p.code||'');if(!c)return;if(on)st.selected.add(c);else st.selected.delete(c)});
 this.invRenderBatchBar();this.invRenderList();
},
LD.invClearSelection=function(){const st=this.invState();st.selected=new Set();this.invRenderBatchBar();this.invRenderList()},
LD.inventoryPage=function(){
 const st=this.invState(),Q=this.quickApi();
 const head=`<div class="qlhead invhead"><div class="invheadacts"><button type="button" class="btn o sm" onclick="LD.quickBack()">${I('back',15)} Labels</button><button type="button" class="btn o sm" onclick="LD.quickHome()">Quick Labels</button></div><h1>Label Inventory</h1><p class="qlsub">All pieces stored on this device • works offline</p></div>`;
 if(!Q)return `<div class="qlpage invpage">${head}<div class="ql-msg bad">Label Inventory module did not load.</div></div>`;
 const mats=new Set(Q.MATERIALS||[]);(st.pieces||[]).forEach(p=>{if(p&&p.fields&&p.fields.material)mats.add(p.fields.material)});
 const matOpts='<option value="">All materials</option>'+[...mats].sort().map(m=>`<option value="${esc(m)}" ${st.material===m?'selected':''}>${esc(m)}</option>`).join('');
 const sortOpts=[['newest','Newest first'],['oldest','Oldest first'],['updated','Recently updated'],['code','Code A–Z'],['item','Item A–Z']].map(x=>`<option value="${x[0]}" ${st.sort===x[0]?'selected':''}>${x[1]}</option>`).join('');
 return `<div class="qlpage invpage">${head}
  <div id="invsummary" class="inv-summary">${this.invSummaryHtml(st)}</div>
  <div class="ql-card inv-tools">
   <div class="inv-toolrow"><div class="lsearch inv-search">${I('search',18)}<input id="invq" type="search" placeholder="Search code, HUID or item" autocomplete="off" value="${esc(st.query)}" oninput="LD.invSearch(this.value)" aria-label="Search label inventory"></div><select id="invsort" class="inv-select" aria-label="Sort pieces" onchange="LD.invSort(this.value)">${sortOpts}</select></div>
   <div id="invchips" class="inv-chips">${this.invChipsHtml(st)}</div>
   <details class="inv-filters"><summary>Filters</summary><div class="inv-filtergrid"><label class="ql-input"><span>Material</span><select id="invmat" onchange="LD.invMaterial(this.value)">${matOpts}</select></label><label class="ql-input"><span>Purity</span><input id="invpur" value="${esc(st.purity)}" placeholder="e.g. 22K" oninput="LD.invPurity(this.value)"></label><label class="ql-input"><span>Batch</span><input id="invbat" value="${esc(st.batch)}" placeholder="Batch ID" oninput="LD.invBatch(this.value)"></label><label class="ql-input"><span>From date</span><input id="invfrom" type="date" value="${esc(st.from)}" onchange="LD.invDateFrom(this.value)"></label><label class="ql-input"><span>To date</span><input id="invto" type="date" value="${esc(st.to)}" onchange="LD.invDateTo(this.value)"></label><button type="button" class="btn o sm inv-reset" onclick="LD.invResetFilters()">Reset filters</button></div></details>
  </div>
  <div id="invbatchbar" class="inv-batchbar">${this.invBatchBarHtml(st)}</div>
  <div id="invlist" class="inv-list">${this.invListHtml(st)}</div>
  <div id="invan" class="inv-analysis">${this.invAnalysisHtml(st)}</div>
 </div>`;
},
LD.invEventLabel=function(ev){
 const t=String(ev&&ev.type||'event');
 const map={created:'Created',printed:'Printed',reprinted:'Reprinted',print_failed:'Print failed',failed:'Print failed',activated:'Activated',sold:'Sold',returned:'Returned',restored:'Restored to Active',voided:'Voided',void:'Voided',conflict_flagged:'Conflict flagged',conflict_resolved:'Conflict resolved'};
 let label=map[t]||t;
 if(t==='print_failed'&&ev.meta&&ev.meta.cancelled)label='Print cancelled';
 else if((t==='printed'||t==='reprinted')&&ev.meta&&ev.meta.copies)label+=' ('+ev.meta.copies+' cop'+(ev.meta.copies===1?'y':'ies')+')';
 if(ev.from&&ev.to&&ev.from!==ev.to)label+=' · '+ev.from+' → '+ev.to;
 else if(ev.to&&!ev.from)label+=' → '+ev.to;
 const reason=ev.reason||(ev.meta&&ev.meta.reason);
 if(reason)label+=' — '+String(reason);
 const ref=ev.ref||{};
 if(ref.billNo)label+=' · Bill '+ref.billNo;else if(ref.billId)label+=' · Bill '+ref.billId;
 if(ref.returnId)label+=' · Return '+ref.returnId;
 return label;
},
LD.invConflictText=function(cf){
 if(!cf)return '';
 if(typeof cf==='string')return cf;
 const bits=[];if(cf.reason)bits.push(String(cf.reason));if(cf.message)bits.push(String(cf.message));
 if(cf.server&&typeof cf.server==='object'&&cf.server.status)bits.push('Server status: '+cf.server.status);
 if(cf.localStatus&&!cf.server)bits.push('Local status: '+cf.localStatus);
 if(cf.at||cf.createdAt)bits.push('At: '+this.quickDate(cf.at||cf.createdAt));
 return bits.join(' · ')||'Local and server states differ';
},
LD.invDetailHtml=function(p,events){
 const Q=this.quickApi(),F=this.formsApi();if(!Q||!p)return '';
 const f=p.fields||{},code=String(p.code||''),conflict=!!p.conflict,eventsList=Array.isArray(events)?events:[];
 const fmtMg=mg=>mg===undefined||mg===null?'':Q.formatMg(mg),fmtP=pa=>pa===undefined||pa===null?'':Q.formatPaise(pa);
 const making=f.making?Q.formatMakingRule(f.making)+(f.making.calculatedPaise!==undefined?' = '+fmtP(f.making.calculatedPaise):''):'';
 const tpl=p.template||{};
 const facts=[['Status',p.status],['Code',code],['Sync',conflict?'Conflict':(p.syncPending?'Sync pending':'Synced')],['Batch',p.batchId||'—'],['Copies',String(p.copies||1)],['Template',(tpl.id||'—')+(tpl.version?' v'+tpl.version:'')],['Design',this.quickDesignName&&tpl.designId?this.quickDesignName(tpl.designId):(tpl.designId||'—')],['Size',tpl.wMm&&tpl.hMm?tpl.wMm+' × '+tpl.hMm+' mm':'—'],['Print',Q.printStatusText(p)],['Print count',String((p.print&&p.print.count)||0)],['Item',f.item||'—'],['Material',f.material||'—'],['Purity',f.purity||'—'],['HUID',f.huid||'—'],['Gross',fmtMg(f.grossMg)||'—'],['Stone',fmtMg(f.stoneMg)||'—'],['Net',fmtMg(f.netMg)||'—'],['Making',making||'—'],['Price',fmtP(f.pricePaise)||'—'],['GST',f.gst!==undefined&&f.gst!==null?String(f.gst):'—'],['SKU',f.skuRef||'—'],['Shop',f.shopName||'—'],['Created',this.quickDate(p.createdAt)],['Updated',this.quickDate(p.updatedAt)]];
 if(p.activatedAt)facts.push(['Activated',this.quickDate(p.activatedAt)+(p.activationMethod?' ('+p.activationMethod+')':'')]);
 if(p.restoredAt)facts.push(['Restored',this.quickDate(p.restoredAt)]);
 if(p.sold)facts.push(['Sold',(p.sold.billNo||p.sold.billId||'—')+' · '+this.quickDate(p.sold.at)]);
 if(p.returned)facts.push(['Returned',(p.returned.billId||'—')+' · '+this.quickDate(p.returned.at)]);
 if(p.voided)facts.push(['Voided',this.quickDate(p.voided.at)+' · '+(p.voided.reason||'—')]);
 const timeline=eventsList.length?`<div class="ql-timeline inv-timeline"><b>Event history</b>${eventsList.map(ev=>`<div class="inv-event"><span>${esc(this.invEventLabel(ev))}${ev.syncPending?' <em class="inv-badge pending">Sync pending</em>':''}</span><small>${esc(this.quickDate(ev.at))}</small></div>`).join('')}</div>`:'<div class="ql-note inv-timeline-empty">No events yet.</div>';
 let warning='';
 if(conflict)warning=`<div class="ql-msg bad">Sync conflict — transitions and billing are frozen until resolved. ${esc(this.invConflictText(p.conflict))}</div>`;
 else if(p.syncPending)warning='<div class="ql-msg warn">Sync pending — this change is saved locally and will sync when online.</div>';
 const codeJs=ldsAttr(code);
 let primaryAct='',secondaryActs='',dangerAct='';
 if(!conflict){
  if(p.status==='Draft')primaryAct=`<button type="button" class="btn b" onclick="LD.invActivate('${codeJs}')">${I('check',18)} Activate piece</button>`;
  else if(p.status==='Returned')primaryAct=`<button type="button" class="btn b" onclick="LD.invRestore('${codeJs}')">${I('undo',18)} Restore to Active</button>`;
  if(['Draft','Active','Returned'].includes(p.status))dangerAct=`<div class="inv-dangerzone"><span class="inv-dangerlabel">Danger zone</span><button type="button" class="btn o danger" onclick="LD.invVoid('${codeJs}')">${I('x',18)} Void piece…</button></div>`;
 }else{
  secondaryActs+='<span class="inv-frozen">Actions frozen until conflict is resolved</span>';
 }
 const printPrimary=!primaryAct&&!conflict;
 secondaryActs+=`<button type="button" class="btn ${printPrimary?'b':'o'}" ${conflict?'disabled':''} onclick="LD.invReprint('${codeJs}')">${I('printer',18)} ${esc(this.invPrintLabel(p))}</button>`;
 secondaryActs+='<button type="button" class="btn o" onclick="closeAll()">Close</button>';
 const note=p.status==='Sold'?'Sold pieces are display-only here and cannot be voided directly. Return them through the billing return flow first.':p.status==='Void'?'Void is terminal. History is kept and this piece can only be printed as an audit copy.':p.status==='Returned'?'Returned pieces are not active or billable. Restore after inspection or void them.':p.status==='Active'?'Active pieces are counted in available label inventory. Reprinting keeps the same code and status.':'Draft pieces are not active stock. Confirm the label is applied before activating.';
 return `<h3>${esc(p.status)} piece ${esc(code)}</h3>${warning}<div class="ql-facts">${facts.map(x=>`<div><span>${esc(x[0])}</span><b>${esc(x[1])}</b></div>`).join('')}</div>${timeline}<p class="ql-note">${esc(note)} Fields are an immutable snapshot. No piece or event is ever deleted.</p><div class="ldnewacts inv-detailacts">${primaryAct}${secondaryActs}${dangerAct}</div>`;
},
LD.invOpen=async function(code){
 const Q=this.quickApi();if(!Q)return;
 try{
  const p=await Q.getPiece(String(code));if(!p)return toast('Piece not found');
  const events=await Q.listEvents(String(code)).catch(()=>[]);
  this._invDetail=String(code);
  openSheet(this.invDetailHtml(p,events),'bottom');
 }catch(e){toast('Could not open piece: '+(e&&e.message?e.message:e))}
},
LD.invReopenDetail=async function(code){
 if(String(this._invDetail)!==String(code))return;
 try{const sh=this.invEl('sheet');if(sh&&sh.classList&&sh.classList.contains('open'))await this.invOpen(code)}catch(e){}
},
LD.invActivate=async function(code){
 const Q=this.quickApi();if(!Q)return;
 const ok=await this.invConfirm('Confirm the label is applied to piece '+code+'. This marks it Active and counted in label inventory.','Activate piece','Mark Active');
 if(!ok)return;
 const res=await Q.activatePiece(code,{activationMethod:'list',by:this.invActor(),userId:this.invActor(),deviceId:this.invDevice()});
 if(!res||!res.ok)return toast((res&&res.errors&&res.errors[0])||'Could not activate piece');
 toast('Piece activated');await this.invReload();await this.invReopenDetail(code);
},
LD.invVoid=async function(code){
 const Q=this.quickApi();if(!Q)return;
 const reason=await this.invAskReason('Void piece '+code,'Enter a reason for voiding this piece. Void is terminal and history is kept.');
 if(reason===null)return;
 if(!String(reason||'').trim())return toast('Enter a reason to void this piece');
 const res=await Q.voidPiece(code,{reason:String(reason).trim(),by:this.invActor(),userId:this.invActor(),deviceId:this.invDevice()});
 if(!res||!res.ok)return toast((res&&res.errors&&res.errors[0])||'Could not void piece');
 toast('Piece voided');await this.invReload();await this.invReopenDetail(code);
},
LD.invRestore=async function(code){
 const Q=this.quickApi();if(!Q)return;
 const ok=await this.invConfirm('Confirm this returned piece passed inspection and should be restored to Active.','Restore piece','Restore to Active');
 if(!ok)return;
 const res=await Q.restorePiece(code,{by:this.invActor(),userId:this.invActor(),deviceId:this.invDevice()});
 if(!res||!res.ok)return toast((res&&res.errors&&res.errors[0])||'Could not restore piece');
 toast('Piece restored to Active');await this.invReload();await this.invReopenDetail(code);
},
LD.invReprint=async function(code){
 if(!code)return;
 const res=await this.quickPrintPieces([String(code)],{inventory:true,closeSheet:false});
 await this.invReload();
 if(res&&res.queued)await this.invReopenDetail(code);
 return res;
},
LD.invSelectedPieces=function(){const st=this.invState();return (st.pieces||[]).filter(p=>st.selected.has(String(p.code)))},
LD.invBatchActivate=async function(){
 const Q=this.quickApi();if(!Q)return;
 const st=this.invState(),list=this.invSelectedPieces().filter(p=>p.status==='Draft'&&!p.conflict);
 if(!list.length)return toast('Select at least one Draft piece to activate');
 const ok=await this.invConfirm('Activate '+list.length+' selected Draft piece'+(list.length===1?'':'s')+'? Confirm each label is applied to its piece.','Activate pieces','Mark Active');
 if(!ok)return;
 let done=0,failed=0;const actor=this.invActor(),dev=this.invDevice();
 for(const p of list){const r=await Q.activatePiece(p.code,{activationMethod:'list',by:actor,userId:actor,deviceId:dev});if(r&&r.ok)done++;else failed++}
 toast(done+' activated'+(failed?' • '+failed+' failed':''));st.selected=new Set();await this.invReload();
},
LD.invBatchVoid=async function(){
 const Q=this.quickApi();if(!Q)return;
 const st=this.invState(),list=this.invSelectedPieces().filter(p=>['Draft','Active','Returned'].includes(p.status)&&!p.conflict);
 if(!list.length)return toast('Select at least one Draft, Active or Returned piece to void');
 const reason=await this.invAskReason('Void '+list.length+' piece'+(list.length===1?'':'s'),'Enter one reason for voiding the selected pieces. Void is terminal and history is kept.');
 if(reason===null)return;
 if(!String(reason||'').trim())return toast('Enter a reason to void the selected pieces');
 const ok=await this.invConfirm('Void '+list.length+' selected piece'+(list.length===1?'':'s')+'? Sold pieces cannot be voided directly.','Void pieces','Void pieces');
 if(!ok)return;
 let done=0,failed=0;const actor=this.invActor(),dev=this.invDevice(),why=String(reason).trim();
 for(const p of list){const r=await Q.voidPiece(p.code,{reason:why,by:actor,userId:actor,deviceId:dev});if(r&&r.ok)done++;else failed++}
 toast(done+' voided'+(failed?' • '+failed+' failed':''));st.selected=new Set();await this.invReload();
},
LD.invBatchReprint=async function(){
 const st=this.invState(),codes=this.invSelectedPieces().map(p=>String(p.code));
 if(!codes.length)return toast('Select at least one piece to reprint');
 const res=await this.quickPrintPieces(codes,{inventory:true,closeSheet:false});
 await this.invReload();
 if(res&&res.queued)st.selected=new Set();
 this.invRenderBatchBar();this.invRenderList();
 return res;
},

/* labels page */
V.labels=()=>{const pro=LD.pro(),L=DB.d.labels||[],cat=LD.filterCat||'all',browse=LD.land==='browse',CC={all:'var(--b)',jewellery:'var(--gold)',garments:'var(--b)',shipping:'var(--ok)',custom:'var(--mut)'};
 const sizes=[...new Set(L.map(t=>LD.sizeText(t)))];if(LD.hsz&&LD.hsz!=='all'&&!sizes.includes(LD.hsz))LD.hsz='all';
 const land=`<div class="ldacts"><button type="button" class="ldnew" onclick="LD.newSheet()">${I('plus',20)}<span>New label</span></button>
  <div class="ldtiles"><button type="button" onclick="LD.tplOpen()">${I('layout',20)}<span>Templates</span></button><button type="button" onclick="LD.quickHome()">${I('tag',20)}<span>Quick Labels</span></button><button type="button" onclick="LD.inventoryHome()">${I('list',20)}<span>Label Inventory</span></button><button type="button" onclick="Label.open()">${I('barcode',20)}<span>Item stock labels</span></button><button type="button" onclick="LD.autoSheet()">${I('zap',20)}<span>Auto</span></button><button type="button" onclick="LD.imgSheet()">${I('image',20)}<span>Print image</span></button><button type="button" onclick="LD.logSheet()">${I('list',20)}<span>Print log</span></button></div></div>`;
 const auto=`<div class="panel card ldauth"><div class="row"><div><b>Auto-Generate Designs ✨</b><div class="muted" style="font-size:13px;margin-top:2px">Enter shop, item, purity, weight, price and barcode — get 6 balanced jewellery layouts.</div></div><button class="btn b sm" onclick="LD.autoSheet()">Generate</button></div></div>`;
 const cats=LD.labelCats();let lf=LD.lcatFilter||'all';if(!['all','fav','recent'].includes(lf)&&!cats.includes(lf)){LD.lcatFilter=lf='all'}
 const lsort=LD.lsortMode||'recent';
 let shown=L.filter(t=>lf==='all'?true:lf==='fav'?!!t.fav:lf==='recent'?true:LD.labelCat(t)===lf).sort((a,b)=>lsort==='name'?String(a.name||'').localeCompare(String(b.name||'')):lsort==='size'?((+b.w||0)*(+b.h||0))-((+a.w||0)*(+a.h||0)):((+b.lastOpened||+b.updated||0)-(+a.lastOpened||+a.updated||0)));if(lf==='recent')shown=shown.slice(0,10);
 const rail=`<div class="lrail" id="lrail"><button type="button" class="${lf==='all'?'on':''}" onclick="LD.lcatSet('all')">All <em>${L.length}</em></button><button type="button" class="${lf==='fav'?'on':''}" onclick="LD.lcatSet('fav')">Favourites <em>${L.filter(t=>t.fav).length}</em></button><button type="button" class="${lf==='recent'?'on':''}" onclick="LD.lcatSet('recent')">Recent</button>${cats.map(c=>`<button type="button" class="${lf===c?'on':''}" data-cat="${esc(c)}" onclick="LD.lcatSet(this.dataset.cat)" onpointerdown="LD.catHold(this,this.dataset.cat)" onpointerup="LD.catHoldEnd()" onpointerleave="LD.catHoldEnd()" onpointercancel="LD.catHoldEnd()">${esc(c)}</button>`).join('')}<button type="button" class="lnewcat" onclick="LD.labelCatNew()">+ New category</button></div>`;
 if(LD.land==='tpl')return LD.tplPage();
 if(LD.land==='quick')return LD.quickPage();
 if(LD.land==='inventory')return LD.inventoryPage();
 if(!browse){return `<div class="ldhead"><div class="ldhmain"><div class="ldht"><h1>Label Studio</h1><span class="ldplan ${pro?'on':''}">${pro?'Pro':'Free plan'}</span></div><p class="ldsub">Labels, tags and barcodes</p></div></div>
  <div class="lhome">${land}
  ${L.length?`<div class="lhrow"><div class="lsearch">${I('search',18)}<input id="lhq" type="search" placeholder="Search labels" autocomplete="off" oninput="LD.hsearch(this.value)" value="${esc(LD.hq||'')}"></div><button type="button" class="btn o lsortb" onclick="LD.hsortMenu(this)" aria-label="Sort labels" title="Sort">${I('sort',18)}</button></div>`:''}
  <div class="lhfilters">${rail}<button type="button" class="lhsizeb ${LD.hsz&&LD.hsz!=='all'?'on':''}" id="lhsizeb" onclick="LD.hsizeMenu(this)" aria-label="Size filter">${I('sliders',14)}<span>${LD.hsz&&LD.hsz!=='all'?esc(LD.hsz):'Size'}</span></button></div>
  <div class="ldsec">My labels <span>${shown.length}</span></div>
  ${shown.length?`<div class="lgrid lhgrid">${shown.map(t=>LD.hcard(t)).join('')}</div><p class="lhno hide" id="lhno">No labels match your search.</p>`:`<div class="lhempty"><b>${L.length?'No labels in this category':'No labels yet'}</b><small>${L.length?'Move a label here from its menu, or pick another category.':'Create your first label design and print it on any thermal printer.'}</small><button class="btn b" onclick="LD.newSheet()">${I('plus',18)} Create label</button></div>`}</div>`;}
 const chips=LAND_CATS.map(c=>`<button class="${cat===c.id?'on':''}" style="--cc:${CC[c.id]||'var(--b)'}" onclick="LD.browse('${c.id}')">${c.id==='all'?'':`<i class="catdot"></i>`}${c.name}</button>`).join('');
 const P=(LD.presets()||[]).filter(t=>cat==='all'||t.cat===cat),M=L.filter(t=>cat==='all'||cat==='custom'||(t.cat||'food')===cat),title=cat==='all'?'All Pro Templates':(LAND_CATS.find(c=>c.id===cat)||{name:'Templates'}).name;
 return `<div class="pagehead"><div><button class="btn o sm" onclick="LD.land='home';render()">${I('back',15)} Studio</button><h1 style="margin-top:8px">Browse Pro Templates</h1><p>Rat-tail jewellery tags • MRP / garments • shipping • custom</p></div><span class="pill ${pro?'ok':'low'}">${pro?'Pro templates ON':'Free plan'}</span></div>
  <div class="ldchips ldcats">${chips}</div>
  ${cat!=='custom'?`<div class="agt">${esc(title)} <span>${P.length}</span></div><div class="lgrid">${P.map(t=>LD.card(t,true,true)).join('')||'<div class="emptybox">No presets in this category.</div>'}</div>`:''}
  ${cat!=='jewellery'&&cat!=='garments'&&cat!=='shipping'?`<div class="agt">My designs <span>${M.length}</span></div><div class="lgrid">${M.map(t=>LD.card(t,false,false)).join('')||'<div class="emptybox">No custom designs yet. Create a blank label or auto-generate one.</div>'}</div>`:''}
  <div id="ltpl"></div>${auto}`};

LD.browse=cat=>{LD.land='browse';LD.filterCat=cat||'all';render()};

AFTER.labels=async()=>{if(typeof LT!=='undefined')LT.paint();try{LD.hfilter()}catch(e){}
 for(const t of LD.presets()){const im=document.querySelector(`[data-pid="${t.id}"]`);if(!im)continue;try{im.src=(await LD.bitmap(t,LD.sampleVars(),100)).toDataURL('image/png')}catch(e){}}
 try{if(LD.land==='tpl')LD.tplFilter()}catch(e){}
 try{if(LD.land==='quick')LD.quickAfterRender()}catch(e){}
 try{if(LD.land==='inventory')LD.invAfterRender()}catch(e){}
 try{LD.lazyThumbs()}catch(e){}};

LD.undoToast=function(msg,fn){let b=$('#lundo');if(!b){b=document.createElement('div');b.id='lundo';b.className='lundo';document.body.appendChild(b)}b.innerHTML=`<span>${esc(msg)}</span><button type="button">Undo</button>`;b.classList.add('on');clearTimeout(LD._luT);const btn=b.querySelector('button');if(btn)btn.onclick=()=>{b.classList.remove('on');clearTimeout(LD._luT);fn()};LD._luT=setTimeout(()=>b.classList.remove('on'),5000)};
LD.rename=id=>LD.labelRename(id);
LD.dup=id=>{const s=(DB.d.labels||[]).find(x=>x.id===id);if(!s)return;const t=JSON.parse(JSON.stringify(s));t.id=uid();t.name=String(s.name||'Label')+' copy';t.created=Date.now();t.updated=t.created;delete t.lastOpened;DB.d.labels.push(t);DB.save();render();toast('Label duplicated')};
LD.rm=id=>{const L=DB.d.labels||[],i=L.findIndex(x=>x.id===id);if(i<0)return;const t=L[i],at=i;return mxConfirm('Delete this label design?',{okText:'Delete',danger:1,title:'Delete label'}).then(ok=>{if(!ok)return;DB.d.labels=L.filter(x=>x.id!==id);DB.save();closeAll();if(LD._pop&&LD._pop.id===id)LD.popAfterDelete(id);render();LD.undoToast('Label deleted',()=>{const a=DB.d.labels||[];if(!a.some(x=>x.id===t.id))a.splice(Math.min(at,a.length),0,t);DB.save();render();toast('Label restored')})})};

/* ready-made templates the owner shares from the Admin dashboard */
const LT={list:(()=>{try{return JSON.parse(localStorage.getItem('mx_ltpl')||'[]')}catch(e){return[]}})(),
 async load(){if(typeof Cloud==='undefined'||!Cloud.on||!navigator.onLine)return;try{const a=await Cloud.db.collection('labelTemplates').where('assign','==','all').get(),b=await Cloud.db.collection('labelTemplates').where('users','array-contains',Cloud.user.uid).get(),m={};[...a.docs,...b.docs].forEach(d=>m[d.id]={id:d.id,...d.data()});this.list=Object.values(m);localStorage.setItem('mx_ltpl',JSON.stringify(this.list))}catch(e){console.warn(e)}},
 async paint(){const el=$('#ltpl');if(!el)return;await this.load();const cat=LD.filterCat||'all',list=(this.list||[]).filter(t=>cat==='all'||(cat==='custom'?!['jewellery','garments','shipping'].includes(t.cat):t.cat===cat));if(!list.length){el.innerHTML='';return}
  el.innerHTML=`<div class="agt">Admin Shared Template Store <span>${list.length}</span></div><div class="lgrid">`+list.map(t=>{const lock=t.isPaid&&!LD.pro();return `<div class="card kc lcard2" style="--cc:${t.isPaid?'var(--gold)':'var(--ok)'}"><div class="lthumb"><img data-tid="${t.id}" alt=""></div><div class="lmeta"><div class="lcat"><i class="catdot"></i>Admin ${t.isPaid?'<span class="paidtag">PRO</span>':'<span class="freetag">FREE</span>'}</div><b>${esc(t.name)}</b><small>${t.w}×${t.h}mm${t.cat?' • '+esc(t.cat):''}${t.rattail?' • Rat-tail':''}</small></div><div class="lacts"><button class="btn ${lock?'b':'o'} sm" onclick="${lock?`LT.preview('${t.id}')`:`LT.print('${t.id}')`}">${lock?I('lock',15)+' Preview &amp; Unlock':I('printer',15)+' Print'}</button><button class="btn o sm" onclick="${lock?`LT.preview('${t.id}')`:`LT.copy('${t.id}')`}">${lock?'Unlock':'Use as my design'}</button></div></div>`}).join('')+`</div>`;
  for(const t of list){const im=document.querySelector(`[data-tid="${t.id}"]`);if(!im)continue;try{im.src=(await LD.bitmap(t,LD.sampleVars(),100)).toDataURL('image/png')}catch(e){}}},
 preview(id){const t=this.list.find(x=>x.id===id);if(!t)return;LD.upgradeSheet(t)},
 print(id){const t=this.list.find(x=>x.id===id);if(!t)return;if(t.isPaid&&!LD.pro())return LD.upgradeSheet(t);LD.T=JSON.parse(JSON.stringify(t));LD.printSheet()},
 copy(id){const t=JSON.parse(JSON.stringify(this.list.find(x=>x.id===id)));if(!t)return;if(t.isPaid&&!LD.pro())return LD.upgradeSheet(t);t.id=uid();t.name=(t.name||'Label')+' copy';t.isPaid=false;t.preset=false;delete t.assign;delete t.users;DB.d.labels.push(t);DB.save();toast('Added to My labels');render()}};

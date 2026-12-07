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
const VARFIELDS=[['name','Item / product name'],['price','Selling price'],['code','Barcode / code'],['cat','Category'],['date','Date'],['time','Time'],['shop','Shop name'],['purity','Purity / karat'],['huid','HUID'],['gross','Gross weight'],['net','Net weight'],['brand','Brand'],['size','Size'],['article','Article'],['mrp','MRP'],['ean','EAN / GTIN'],['courier','Courier'],['awb','AWB / tracking'],['buyer','Buyer address'],['seller','Seller address'],['order','Order ID'],['weight','Package weight'],['cod','COD / Prepaid'],['qty','Quantity'],['batch','Batch / lot'],['serial','Serial'],['mfg','Mfg date'],['exp','Expiry date'],['gtin','GTIN'],['sscc','SSCC']];
const CATS=[{id:'jewellery',name:'Jewellery',color:'var(--gold)',icon:'tag'},{id:'garments',name:'Garments / MRP',color:'var(--b)',icon:'file'},{id:'shipping',name:'Shipping',color:'var(--ok)',icon:'truck'},{id:'food',name:'Food / Grocery',color:'var(--bad)',icon:'box'},{id:'other',name:'Other',color:'var(--mut)',icon:'dots'}];
const TNAME={text:'Text',barcode:'Barcode',qr:'QR code',shape:'Shape',line:'Line',icon:'Icon',image:'Picture',time:'Time',border:'Border',table:'Table'};
const SYMOPTS=SYMS.reduce((o,[a,b])=>(o[a]=b,o),{});
const newT=(o={})=>{const st=(typeof DB!=='undefined'&&DB.d&&DB.d.set)||{};return{id:uid(),name:'My label',w:50,h:25,paper:'gap',gap:2,mode:'auto',dir:0,tear:'off',shape:'rect',mirror:false,mirrorCopy:false,flip:false,dpi:203,unit:st.studioUnit==='in'?'in':'mm',snap:st.studioSnap===undefined?1:+st.studioSnap,cat:'food',els:[],rattail:null,autofill:null,...o}};

const LD={T:null,sel:[],hist:[],redo:[],multi:false,show:true,zm:1,k:1,k0:1,vrot:0,drag:null,QRC:{},IMG:{},BIMG:{},pctx:null,printVars:'',filterCat:'all',srcType:'',admin:false,noPrint:false,hook:null,afterClose:null,grid:false,snapOn:true,live:true,actual:false,land:'home',_auto:null,_upT:null,
 CATS,
 /* ---------- storage helpers ---------- */
 getStore(){try{const o=JSON.parse(localStorage.getItem('mx_studio_v1')||'{}');o.cats=o.cats||{};o.counters=o.counters||{};return o}catch(e){return{cats:{},counters:{}}}},
 saveStore(o){try{localStorage.setItem('mx_studio_v1',JSON.stringify(o))}catch(e){}},
 importRows(){try{return JSON.parse(localStorage.getItem('mx_studio_import_v1')||'[]')}catch(e){return[]}},
 saveImport(rows){try{localStorage.setItem('mx_studio_import_v1',JSON.stringify((rows||[]).slice(0,5000)))}catch(e){toast('Imported rows are too large to store offline')}},
 catInfo(id){return CATS.find(c=>c.id===id)||CATS[CATS.length-1]},
 /* ---------- value / date helpers ---------- */
 sub(t,v){return String(t??'').replace(/\{(\w+)\}/g,(m,k)=>v&&v[k]!==undefined?v[k]:m)},
 tcol(n,f){try{return getComputedStyle(document.documentElement).getPropertyValue(n).trim()||f}catch(e){return f}},
 fmtDate(f,d){const x=d instanceof Date?d:new Date(d||Date.now()),p=n=>String(n).padStart(2,'0'),M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const doy=Math.floor((x-new Date(x.getFullYear(),0,0))/864e5);
  return String(f||TFMT[0]).replace(/YYYY|YY|DDD|MMM|MM|DD|HH|mm|ss/g,k=>({YYYY:x.getFullYear(),YY:String(x.getFullYear()).slice(2),DDD:String(doy).padStart(3,'0'),MMM:M[x.getMonth()],MM:p(x.getMonth()+1),DD:p(x.getDate()),HH:p(x.getHours()),mm:p(x.getMinutes()),ss:p(x.getSeconds())}[k]))},
 offsetDate(base,amt,unit){const d=new Date(base instanceof Date?base:Date.now()),n=+amt||0;if(unit==='months')d.setMonth(d.getMonth()+n);else if(unit==='years')d.setFullYear(d.getFullYear()+n);else d.setDate(d.getDate()+n);return d},
 /* compatibility: old callers read LD.vars (Admin previews) */
 get vars(){return this.sampleVars()},
 sampleVars(){const d=new Date();return{name:'Gold Ring',price:'₹2,450',code:'8901234567890',cat:'Jewellery',date:d.toLocaleDateString('en-IN'),time:d.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}),shop:DB.d.set.name||'My Shop',purity:'22K 916',huid:'HUID-AB1234',gross:'8.420 g',net:'7.950 g',brand:'MEXIGO',size:'M',article:'ART-1042',mrp:'₹1,299',ean:'8901234567890',courier:'FLIPKART',awb:'AWB1234567890',buyer:'Ravi Kumar\n12 MG Road\nBengaluru 560001\nPh: 98765 43210',seller:'MEXIGO Retail\n45 Market Road\nMumbai 400001\nGSTIN: 27ABCDE1234F1Z5',order:'OD-99887766',weight:'0.450 kg',cod:'PREPAID',qty:'1',batch:'LOT-2026-A',serial:'SN-000123',mfg:this.fmtDate('DD-MM-YYYY',d),exp:this.fmtDate('DD-MM-YYYY',this.offsetDate(d,180,'days')),gtin:'89012345678903',sscc:'189012345678901234'}},
 /* ---------- geometry ---------- */
 el(id){return this.T&&this.T.els.find(e=>e.id===id)},
 bbox(e){const r=(e.rot||0)%180!==0,cx=e.x+e.w/2,cy=e.y+e.h/2,w=r?e.h:e.w,h=r?e.w:e.h;return{x:cx-w/2,y:cy-h/2,w,h}},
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
 printAreaDefault(T){const t=T||this.T||{},base=this.area(t);return{fold:base.fold,tailStart:base.w,top:0,bottom:0}},
 mirrorBBox(e,fold){const b=this.bbox(e);return{x:fold*2-(b.x+b.w),y:b.y,w:b.w,h:b.h}},
 mirrorEls(T){const t=T||this.T||{},A=this.getPrintArea(t);if(!A.rat||!t.mirrorCopy)return[];return (t.els||[]).filter(e=>{const b=this.bbox(e);return b.x+b.w/2<A.fold-(1e-6)}).map(e=>({e,b:this.mirrorBBox(e,A.fold)}))},
 /* ---------- runtime data ---------- */
 normCtx(c){return c&&c.vars?c:{vars:c||this.vars,inputs:{},lists:{},scanned:'',row:null,now:new Date(),copy:0,counters:{}}},
 val(e,c){const v=this.normCtx(c),s=e.src||{type:'direct'};
  try{switch(s.type){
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
   default:return this.sub(e.text,v.vars)}}catch(x){return e.text||''}},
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
 freshCtx(){return{vars:{...this.sampleVars()},inputs:{},lists:{},scanned:'',row:null,now:new Date(),copy:0,counters:{}}},
 /* ---------- async prep ---------- */
 async prep(T,c){const v=this.normCtx(c);for(const e of T.els){
   if(e.type==='qr'){const s=this.val(e,v)||' ';if(!this.QRC[s]){try{const m=await Barcode.qr(s),d=new Uint8Array(m.n*m.n);for(let r=0;r<m.n;r++)for(let k=0;k<m.n;k++)d[r*m.n+k]=m.dark(r,k)?1:0;this.QRC[s]={n:m.n,d}}catch(x){}}}
   if(e.type==='barcode'&&Barcode.is2D(e.sym||'code128')){const val=this.val(e,v)||' ',key=(e.sym||'')+'|'+val;let im=this.BIMG[key];
    if(!im||!im.src){im=this.BIMG[key]=new Image();try{const url=await Barcode.imageDataUrl(e.sym,val,{scale:3});if(url){const done=new Promise(res=>{im.onload=res;im.onerror=res});im.src=url;await done;if($('#ldcv')||$('#prv'))this.draw()}else delete this.BIMG[key]}catch(x){delete this.BIMG[key]}}
    else if(!im.complete)await new Promise(res=>{im.addEventListener('load',res,{once:true});im.addEventListener('error',res,{once:true})})}
   if(e.type==='image'&&e.src&&!this.IMG[e.src]){const im=this.IMG[e.src]=new Image();await new Promise(res=>{im.onload=()=>{res();if($('#ldcv'))this.draw()};im.onerror=res;im.src=e.src})}}},
 /* ---------- painting ---------- */
 rr(c,x,y,w,h,r){r=Math.max(0,Math.min(r,w/2,h/2));c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()},
 wrap(c,t,w){const out=[];String(t).split('\n').forEach(par=>{let cur='';par.split(' ').forEach(wd=>{const x=cur?cur+' '+wd:wd;if(c.measureText(x).width<=w||!cur)cur=x;else{out.push(cur);cur=wd}});out.push(cur)});return out},
 tableRows(e){if(Array.isArray(e.rows)&&e.rows.length)return e.rows.map(r=>Array.isArray(r)?r:[r]);const txt=String(e.rowsText||'');return txt.split(/\n/).filter(x=>x!=='').map(r=>r.split(/\t|,/).map(x=>x.trim()))},
 paintEl(c,e,s,ctx){const v=this.normCtx(ctx),w=e.w*s,h=e.h*s;c.save();c.translate((e.x+e.w/2)*s,(e.y+e.h/2)*s);c.rotate((e.rot||0)*Math.PI/180);c.translate(-w/2,-h/2);c.fillStyle='#000';c.strokeStyle='#000';const t=e.type;
  if(t==='text'||t==='time'){const str=t==='time'?this.fmtDate(e.fmt||TFMT[0],v.now):this.val(e,v),has=e.inv;c.beginPath();c.rect(0,0,w,h);c.clip();if(has){c.fillRect(0,0,w,h);c.fillStyle='#fff'}
   let fs=Math.max(1,(e.fs||3)*s);const font=()=>`${e.i?'italic ':''}${e.b?700:500} ${fs}px ${FONTS[e.font||'sans']}`;c.font=font();c.textBaseline='top';c.textAlign=e.al==='c'?'center':e.al==='r'?'right':'left';let lines=this.wrap(c,str,w);
   if(e.fit){let guard=0;while(fs>1.5&&lines.length*fs*1.2>h&&guard++<40){fs*=.93;c.font=font();lines=this.wrap(c,str,w)}}
   const x=e.al==='c'?w/2:e.al==='r'?w:0,lh=fs*1.2;lines.forEach((ln,i)=>{c.fillText(ln,x,i*lh);if(e.u){const tw=c.measureText(ln).width,x0=e.al==='c'?x-tw/2:e.al==='r'?x-tw:x;c.fillRect(x0,i*lh+fs*1.05,tw,Math.max(1,fs*.07))}})}
  else if(t==='barcode'){const sym=e.sym||'code128',val=this.val(e,v)||Barcode.sample(sym);
   if(Barcode.is2D(sym)){const im=this.BIMG[sym+'|'+val];if(im&&im.complete&&im.naturalWidth)c.drawImage(im,0,0,w,h);else{c.strokeRect(0,0,w,h);c.font=`500 ${Math.max(8,Math.min(w,h)*.12)}px ${FONTS.sans}`;c.textAlign='center';c.textBaseline='middle';c.fillText('DataMatrix / PDF417',w/2,h/2);c.font=`500 ${Math.max(6,Math.min(w,h)*.07)}px ${FONTS.sans}`;c.fillText('loads offline after first use',w/2,h*.62)}}
   else{const b=Barcode.bars(sym,val,{set:e.set,bearer:e.bearer}),tot=b.mods.reduce((a,x)=>a+x[1],0),q=b.quiet||10,th=e.show?Math.min(h*.3,(e.fs||2.2)*s):0,bh=h-(th?th+.4*s:0),u=w/(tot+q*2);let x=q*u;b.mods.forEach(([bar,wd])=>{if(bar)c.fillRect(x,0,wd*u,bh);x+=wd*u});
    if(b.bearer){const z=Math.max(1,u*1.2);c.fillRect(0,0,w,z);c.fillRect(0,bh-z,w,z)}
    if(th){c.font=`500 ${th}px ${FONTS.sans}`;c.textAlign='center';c.textBaseline='top';c.fillText(b.text||val,w/2,bh+.4*s)}}}
  else if(t==='qr'){const val=this.val(e,v)||' ',m=this.QRC[val],z=Math.min(w,h);if(m){const u=z/(m.n+2);for(let r=0;r<m.n;r++)for(let k=0;k<m.n;k++)if(m.d[r*m.n+k])c.fillRect((k+1)*u,(r+1)*u,u+.3,u+.3)}else{c.strokeRect(0,0,z,z);c.font=`500 ${Math.max(7,z*.1)}px ${FONTS.sans}`;c.textAlign='center';c.textBaseline='middle';c.fillText('QR',z/2,z/2)}}
  else if(t==='shape'){const lw=Math.max(1,(e.sw||.3)*s);c.lineWidth=lw;c.beginPath();if(e.kind==='ellipse')c.ellipse(w/2,h/2,Math.max(1,w/2-lw/2),Math.max(1,h/2-lw/2),0,0,7);else if(e.kind==='round')this.rr(c,lw/2,lw/2,w-lw,h-lw,Math.min(w,h)*.22);else c.rect(lw/2,lw/2,w-lw,h-lw);e.fill?c.fill():c.stroke()}
  else if(t==='line'){c.lineWidth=Math.max(1,(e.sw||.3)*s);if(e.dash)c.setLineDash([3*s,2*s]);c.beginPath();c.moveTo(0,h/2);c.lineTo(w,h/2);c.stroke()}
  else if(t==='icon'){c.font=`${Math.min(w,h)*.92}px ${FONTS.sans}`;c.textAlign='center';c.textBaseline='middle';c.fillText(e.g||'★',w/2,h/2)}
  else if(t==='image'){const im=this.IMG[e.src];if(im&&im.complete&&im.naturalWidth)c.drawImage(im,0,0,w,h);else{c.strokeRect(0,0,w,h);c.beginPath();c.moveTo(0,0);c.lineTo(w,h);c.moveTo(w,0);c.lineTo(0,h);c.stroke()}}
  else if(t==='border'){const lw=Math.max(1,(e.sw||.3)*s);c.lineWidth=lw;c.beginPath();this.rr(c,lw/2,lw/2,w-lw,h-lw,(e.r||0)*s);c.stroke()}
  else if(t==='table'){const rows=this.tableRows(e);if(rows.length){const cols=Math.max(1,...rows.map(r=>r.length)),rh=h/rows.length,cw=w/cols,lw=Math.max(1,(e.sw||.18)*s),fs=Math.max(1,(e.fs||2)*s);c.lineWidth=lw;c.strokeRect(0,0,w,h);
    rows.forEach((row,ri)=>{row.forEach((cell,ci)=>{const x=ci*cw,y=ri*rh;if(e.grid!==0&&(ci>0||ri>0))c.strokeRect(x,y,cw,rh);c.save();c.beginPath();c.rect(x,y,cw,rh);c.clip();c.font=`${ri===0&&e.header?700:500} ${fs}px ${FONTS[e.font||'sans']}`;c.textBaseline='middle';c.textAlign=e.al==='c'?'center':e.al==='r'?'right':'left';const pad=Math.max(1,fs*.35),tx=e.al==='c'?x+cw/2:e.al==='r'?x+cw-pad:x+pad;c.fillText(String(cell),tx,y+rh/2);c.restore()})})}
   else{c.strokeRect(0,0,w,h);c.font=`500 ${Math.max(7,Math.min(w,h)*.12)}px ${FONTS.sans}`;c.textAlign='center';c.textBaseline='middle';c.fillText('Table',w/2,h/2)}}
  c.restore()},
 paintOpt(edit){if(edit&&typeof edit==='object')return Object.assign({label:false,grid:false,sel:false,preview:false,shape:false,unit:1,mc:''},edit);return{label:!!edit,grid:!!edit,sel:!!edit,preview:false,shape:false,unit:1,mc:''}},
 shapePath(c,T,s,inset=0){const w=Math.max(0,T.w*s-inset*2),h=Math.max(0,T.h*s-inset*2);c.beginPath();if(T.shape==='ellipse')c.ellipse(inset+w/2,inset+h/2,w/2,h/2,0,0,Math.PI*2);else if(T.shape==='round')this.rr(c,inset,inset,w,h,Math.min(w,h)*.18);else c.rect(inset,inset,w,h)},
 render(c,T,s,ctx,o){o=Object.assign({label:true,grid:false,sel:false,preview:false,shape:true,unit:1,mc:''},o||{});c.save();if(o.shape){this.shapePath(c,T,s);c.clip()}this.paint(c,T,s,ctx,o);c.restore();if(o.label)this.labelOutline(c,T,s,o)},
 paint(c,T,s,ctx,edit){const o=this.paintOpt(edit),mc=o.mc||((!o.label&&T.mirrorCopy)?'solid':'off');c.fillStyle='#fff';c.fillRect(0,0,T.w*s,T.h*s);
  const A=this.area(T),rat=A.rat;
  if(rat&&o.label)this.labelBase(c,T,s,A,o);
  if(o.grid&&this.grid){c.save();const step=Math.max(1,+T.snap||1),major=step*5;c.lineWidth=1;
   for(let x=step;x<A.w+.01;x+=step){c.strokeStyle=x%major<.01?'rgba(0,0,0,.16)':'rgba(0,0,0,.07)';c.beginPath();c.moveTo(x*s,0);c.lineTo(x*s,T.h*s);c.stroke()}
   for(let y=step;y<T.h;y+=step){c.strokeStyle=y%major<.01?'rgba(0,0,0,.16)':'rgba(0,0,0,.07)';c.beginPath();c.moveTo(0,y*s);c.lineTo(A.w*s,y*s);c.stroke()}c.restore()}
  c.save();if(rat){c.beginPath();c.rect(A.x*s,A.y*s,A.w*s,A.h*s);c.clip()}
  T.els.forEach(e=>this.paintEl(c,e,s,ctx));c.restore();
  if(rat&&T.mirrorCopy&&mc!=='off')this.mirrorPaint(c,T,s,ctx,mc,o);
  if(rat&&!o.label){const pa=this.getPrintArea(T);if(pa.tail>0){c.save();c.fillStyle='#fff';const tx=Math.max(0,pa.tailStart*s-1);c.fillRect(tx,0,Math.max(0,T.w*s-tx),T.h*s);c.restore()}}
  if(rat&&o.label)this.labelTop(c,T,s,A,o);
  if(o.sel){c.save();const accent=this.tcol('--b','#0ea5a4'),u=o.unit||1;
   if(o.preview){c.strokeStyle=accent;c.lineWidth=Math.max(1,u);c.setLineDash([4*u,3*u]);this.sel.forEach(id=>{const e=this.el(id);if(!e)return;const b=this.bbox(e);c.strokeRect(b.x*s,b.y*s,b.w*s,b.h*s)});c.restore()}
   else{c.strokeStyle=accent;c.fillStyle=this.tcol('--sf','#fff');c.lineWidth=1.5;
   let gb=null;if(this.sel.length){const bs=this.sel.map(id=>this.el(id)).filter(Boolean).map(e=>this.bbox(e));if(bs.length){const x=Math.min(...bs.map(b=>b.x)),y=Math.min(...bs.map(b=>b.y));gb={x,y,w:Math.max(...bs.map(b=>b.x+b.w))-x,h:Math.max(...bs.map(b=>b.y+b.h))-y}}}
   if(gb){c.save();c.globalAlpha=.55;c.lineWidth=1;c.setLineDash([3,4]);c.beginPath();c.moveTo(gb.x*s,0);c.lineTo(gb.x*s,gb.y*s);c.stroke();c.beginPath();c.moveTo(0,gb.y*s);c.lineTo(gb.x*s,gb.y*s);c.stroke();c.restore()}
   this.sel.forEach(id=>{const e=this.el(id);if(!e)return;const b=this.bbox(e);c.setLineDash([5,3]);c.strokeRect(b.x*s,b.y*s,b.w*s,b.h*s)});
   if(this.sel.length===1){const e=this.el(this.sel[0]);if(e){const hd=this.handles(e),bb=this.bbox(e);c.setLineDash([]);hd.forEach(p=>{c.fillRect(p.x*s-4,p.y*s-4,8,8);c.strokeRect(p.x*s-4,p.y*s-4,8,8)});if(e.locked){c.font=`600 ${9*devicePixelRatio}px ${FONTS.sans}`;c.fillStyle=accent;c.fillText('LOCKED',bb.x*s+2,bb.y*s+10)}}}c.restore()}}},
 labelBase(c,T,s,A,o){const pa=this.getPrintArea(T);c.save();if(pa.tail>0){c.fillStyle=this.tcol('--mut','#5F6E96');c.globalAlpha=.08;c.fillRect(pa.tailStart*s,0,pa.tail*s,T.h*s)}c.restore()},
 labelTop(c,T,s,A,o){const u=o.unit||1,pa=this.getPrintArea(T),mut=this.tcol('--mut','#5F6E96');if(!pa.rat)return;c.save();c.strokeStyle=mut;c.lineWidth=Math.max(1,u);
  if(pa.tail>0){c.globalAlpha=.55;c.beginPath();c.moveTo(pa.tailStart*s,0);c.lineTo(pa.tailStart*s,T.h*s);c.stroke()}
  if(pa.fold>0&&pa.fold<T.w){c.globalAlpha=.7;c.setLineDash([Math.max(2,2*u),Math.max(2,3*u)]);c.beginPath();c.moveTo(pa.fold*s,0);c.lineTo(pa.fold*s,T.h*s);c.stroke()}
  c.restore()},
 labelOutline(c,T,s,o){const u=o.unit||1,rat=this.area(T).rat;c.save();c.globalAlpha=.9;c.strokeStyle=this.tcol('--ln','#DCE5FA');c.lineWidth=Math.max(1,u);const inset=u/2,w=Math.max(1,T.w*s-u),h=Math.max(1,T.h*s-u);
  if(T.shape==='ellipse'){c.beginPath();c.ellipse(inset+w/2,inset+h/2,w/2,h/2,0,0,Math.PI*2)}
  else if(rat)this.rr(c,inset,inset,w,h,Math.min(2*s,Math.min(w,h)/2));
  else if(T.shape==='round')this.rr(c,inset,inset,w,h,Math.min(w,h)*.18);
  else c.rect(inset,inset,w,h);c.stroke();c.restore()},
 mirrorPaint(c,T,s,ctx,mc,o){const A=this.getPrintArea(T),items=this.mirrorEls(T);if(!A.rat||!items.length)return;const y0=Math.max(0,A.top||0)*s,y1=Math.max(y0+1,(T.h-Math.max(0,A.bottom||0))*s);c.save();c.beginPath();c.rect(A.fold*s,y0,Math.max(1,(A.tailStart-A.fold)*s),Math.max(1,y1-y0));c.clip();
  items.forEach(it=>{c.save();c.globalAlpha=mc==='ghost'?.44:1;c.translate(A.fold*2*s,0);c.scale(-1,1);this.paintEl(c,it.e,s,ctx);c.restore()});
  c.restore()},
 tailPaint(c,T,s,A,o){const x=A.w*s,w=A.tail*s,h=T.h*s;if(w<=0)return;const u=(o&&o.unit)||1;c.save();c.fillStyle=this.tcol('--mut','#5F6E96');c.globalAlpha=.07;c.fillRect(x,0,w,h);c.globalAlpha=.55;c.strokeStyle=this.tcol('--ln','#DCE5FA');c.lineWidth=Math.max(1,u);const step=Math.max(4,3.2*s);for(let i=-h;i<w+h;i+=step){c.beginPath();c.moveTo(x+i,0);c.lineTo(x+i-h,h);c.stroke()}c.restore()},
 tailMarks(c,T,s,A,o){const u=(o&&o.unit)||1;c.save();c.strokeStyle=this.tcol('--b','#1F5BFF');c.lineWidth=Math.max(1,u);c.setLineDash([Math.max(3,2.4*s),Math.max(2,1.8*s)]);c.beginPath();c.moveTo(A.fold*s,0);c.lineTo(A.fold*s,T.h*s);c.stroke();c.strokeStyle=this.tcol('--mut','#5F6E96');c.beginPath();c.moveTo(A.w*s,0);c.lineTo(A.w*s,T.h*s);c.stroke();c.setLineDash([]);
  const fs=Math.max(6*u,Math.min(8*u,T.h*s*.2));c.fillStyle=this.tcol('--mut','#5F6E96');c.textAlign='center';c.textBaseline='middle';c.font=`700 ${fs}px ${FONTS.sans}`;c.save();c.translate((A.w+A.tail/2)*s,T.h*s/2);c.rotate(-Math.PI/2);c.fillText('TAIL - NO PRINT',0,0);c.restore();
  if(A.tail>18){c.fillText('FOLD',A.fold*s,Math.max(fs,8*u))}
  c.restore()},
 handles(e){const a=(e.rot||0)*Math.PI/180,cx=e.x+e.w/2,cy=e.y+e.h/2,pts=[['nw',-e.w/2,-e.h/2],['n',0,-e.h/2],['ne',e.w/2,-e.h/2],['e',e.w/2,0],['se',e.w/2,e.h/2],['s',0,e.h/2],['sw',-e.w/2,e.h/2],['w',-e.w/2,0]];return pts.map(([k,x,y])=>({k,x:cx+x*Math.cos(a)-y*Math.sin(a),y:cy+x*Math.sin(a)+y*Math.cos(a)}))},
 draw(){const cv=$('#ldcv');if(!cv||!this.T)return;const T=this.T,d=window.devicePixelRatio||1;this.liveDraw();this.fit();const V=this.viewDims(),k=this.k;cv.width=Math.round(V.w*k*d);cv.height=Math.round(V.h*k*d);cv.style.width=V.w*k+'px';cv.style.height=V.h*k+'px';
  const c=cv.getContext('2d');c.save();if(this.vrot%180===90){c.translate(V.w*k*d,0);c.rotate(Math.PI/2)}
  this.render(c,T,k*d,this.pctx||this.vars,{label:true,grid:this.grid,sel:true,shape:true,unit:d,mc:T.mirrorCopy?'ghost':'off'});c.restore();this.selGuides(c,T,d);this.rulers();this.dimensions();this.head();this.chips();this.info();this.ensureSelVisible()},
 viewDims(){const T=this.T||{};return this.vrot%180===90?{w:Math.max(1,+T.h||1),h:Math.max(1,+T.w||1)}:{w:Math.max(1,+T.w||1),h:Math.max(1,+T.h||1)}},
 selView(T){if(!this.sel.length)return null;const bs=this.sel.map(id=>this.el(id)).filter(Boolean).map(e=>this.bbox(e));if(!bs.length)return null;const V=this.viewDims(T),x=Math.min(...bs.map(b=>b.x)),y=Math.min(...bs.map(b=>b.y)),X=Math.max(...bs.map(b=>b.x+b.w)),Y=Math.max(...bs.map(b=>b.y+b.h));let a=x,b=y,c=X,d=Y;if(this.vrot%180===90){a=T.h-Y;c=T.h-y;b=x;d=X}
  return{x1:Math.max(0,Math.min(V.w,a)),y1:Math.max(0,Math.min(V.h,b)),x2:Math.max(0,Math.min(V.w,c)),y2:Math.max(0,Math.min(V.h,d))}},
 selGuides(c,T,d){const S=this.selView(T);if(!S)return;const k=this.k,acc=this.tcol('--b','#1F5BFF'),x1=S.x1*k*d,x2=S.x2*k*d,y1=S.y1*k*d,y2=S.y2*k*d;c.save();c.strokeStyle=acc;c.globalAlpha=.5;c.lineWidth=Math.max(1,d);c.setLineDash([3*d,3*d]);
  if(y1>1){c.beginPath();c.moveTo(x1,0);c.lineTo(x1,y1);c.stroke();c.beginPath();c.moveTo(x2,0);c.lineTo(x2,y1);c.stroke()}
  if(x1>1){c.beginPath();c.moveTo(0,y1);c.lineTo(x1,y1);c.stroke();c.beginPath();c.moveTo(0,y2);c.lineTo(x1,y2);c.stroke()}
  c.restore()},
 head(){if(!this.T)return;const a=$('#ldti'),b=$('#ldts'),n=v=>String(Math.round((+v||0)*10)/10);if(a)a.textContent=this.T.name||'Label';if(b)b.textContent=`${n(this.T.w)} × ${n(this.T.h)} mm`},
 chips(){const b=$('#ldchipsx');if(!b||!this.T)return;const A=this.getPrintArea(this.T);let h='';if(!this.live)h+=`<button class="ldchip" onclick="LD.liveT()" title="Show the preview strip">${I('eye',14)} Show preview</button>`;
  if(A.rat)h+=`<button class="ldchip ${this.T.mirrorCopy?'on':''}" onclick="LD.mirrorT()" title="Mirror copy (fold)">${I('copy',14)} Mirror copy</button><button class="ldchip" onclick="LD.paSheet()" title="Adjust print area">${I('sliders',14)} Print area</button><button class="ldchip lic" onclick="LD.legendSheet()" title="Label legend">${I('info',15)}</button>`;
  b.innerHTML=h;b.style.display=h?'flex':'none'},
 liveT(){this.live=!this.live;try{localStorage.setItem('mx_studio_preview',this.live?'1':'0')}catch(e){}const box=$('#ldlive');if(box)box.classList.toggle('hide',!this.live);const b=$('#ldlvt');if(b){b.classList.toggle('on',this.live);const e=b.querySelector('em');if(e)e.textContent=this.live?'ON':'OFF'}const cv=$('#ldlvc');if(!this.live&&cv){cv.width=cv.height=1}this.fit();this.draw()},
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
 liveDraw(){const cv=$('#ldlvc'),box=$('#ldlive');if(!cv||!box||!this.T)return;box.classList.toggle('hide',!this.live);if(!this.live){cv.width=cv.height=1;return}const T=this.T,d=window.devicePixelRatio||1,R=20,boxW=Math.max(60,(box.clientWidth||300)-24),maxH=Math.max(70,Math.min((window.innerHeight||700)*.32,200));
  const cal=this.screenCal(),use=!!(this.actual&&cal&&this.calFits(T,cal));if(this.actual&&!use){this.actual=false;this.actualBtn()}
  const f=use?{s:cal}:this.fitBox(Math.max(20,boxW-R),maxH,T.w,T.h,0,'contain'),lw=use?T.w*f.s:Math.max(1,Math.round(T.w*f.s)),lh=use?T.h*f.s:Math.max(1,Math.round(T.h*f.s)),cw=R+lw,ch=R+lh;cv.width=Math.round(cw*d);cv.height=Math.round(ch*d);cv.style.width=cw+'px';cv.style.height=ch+'px';
  const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,cw,ch);this.previewRulers(c,T,f.s,R);
  c.save();c.translate(R,R);this.render(c,T,f.s,this.pctx||this.vars,{label:false,grid:false,sel:true,preview:true,shape:true,unit:1,mc:T.mirrorCopy?'solid':'off'});c.restore();
  c.save();c.strokeStyle=this.tcol('--ln','#DCE5FA');c.lineWidth=1;c.globalAlpha=.9;c.strokeRect(R+.5,R+.5,lw-1,lh-1);c.restore();
  const info=$('#ldlvinfo');if(info)info.textContent=`What will print · ${this.T.w}×${this.T.h} mm · ${use?'1:1':'Fit'}`},
 previewRulers(c,T,s,R){const w=T.w*s,h=T.h*s,bg=this.tcol('--sf2','#F4F7FF'),ln=this.tcol('--ln','#DCE5FA'),ink=this.tcol('--mut','#5F6E96'),acc=this.tcol('--b','#1F5BFF'),tag=v=>this.rlab(v)+' '+this.unit();c.save();c.fillStyle=bg;c.fillRect(0,0,R+w,R);c.fillRect(0,0,R,R+h);
  const steps=[1,2,5,10,20,25,50,100,200,500,1000];let major=steps.find(v=>v*s>=28)||1000,minor=major/10;if(minor*s<3)minor=major/5;if(minor*s<3)minor=major/2;if(minor*s<3)minor=major;c.strokeStyle=ln;c.fillStyle=ink;c.lineWidth=1;c.font='10px system-ui,sans-serif';c.textBaseline='top';
  for(let mm=0;mm<=T.w+1e-6;mm+=minor){const x=R+mm*s,isMaj=Math.abs(mm/major-Math.round(mm/major))<1e-6,isMid=Math.abs(mm/major/2-Math.round(mm/major/2))<1e-6,len=isMaj?7:isMid?5:3;c.beginPath();c.moveTo(x,R);c.lineTo(x,R-len);c.stroke();if(isMaj&&x<R+w-28){c.fillText(this.rlab(mm),x+1,1)}}
  for(let mm=0;mm<=T.h+1e-6;mm+=minor){const y=R+mm*s,isMaj=Math.abs(mm/major-Math.round(mm/major))<1e-6,isMid=Math.abs(mm/major/2-Math.round(mm/major/2))<1e-6,len=isMaj?7:isMid?5:3;c.beginPath();c.moveTo(R,y);c.lineTo(R-len,y);c.stroke();if(isMaj&&y<R+h-30)c.fillText(this.rlab(mm),1,y+1)}
  c.strokeStyle=acc;c.globalAlpha=.55;c.lineWidth=1;c.beginPath();c.moveTo(R,R-1.5);c.lineTo(R+w,R-1.5);c.stroke();c.beginPath();c.moveTo(R-1.5,R);c.lineTo(R-1.5,R+h);c.stroke();c.beginPath();c.moveTo(R,R-4.5);c.lineTo(R,R);c.moveTo(R+w,R-4.5);c.lineTo(R+w,R);c.moveTo(R-4.5,R);c.lineTo(R,R);c.moveTo(R-4.5,R+h);c.lineTo(R,R+h);c.stroke();c.globalAlpha=1;
  c.font='700 8px system-ui,sans-serif';const t1=tag(T.w),tw1=c.measureText(t1).width;c.fillStyle=bg;c.fillRect(R+w-tw1-2,0,tw1+2,10);c.fillStyle=ink;c.textAlign='right';c.fillText(t1,R+w-1,1);
  c.save();c.translate(9,R+h-1);c.rotate(-Math.PI/2);const t2=tag(T.h),tw2=c.measureText(t2).width;c.fillStyle=bg;c.fillRect(0,-8,tw2+2,9);c.fillStyle=ink;c.textAlign='left';c.fillText(t2,1,0);c.restore();
  c.strokeStyle=ln;c.beginPath();c.moveTo(R,0);c.lineTo(R,R+h);c.moveTo(0,R);c.lineTo(R+w,R);c.stroke();c.restore()},
 dimensions(){const cv=$('#lddim');if(!cv||!this.T)return;const T=this.T,V=this.viewDims();if(this.vrot%180===90){cv.hidden=true;cv.style.display='none';cv.width=cv.height=1;return}cv.hidden=false;cv.style.display='block';const d=window.devicePixelRatio||1,w=Math.max(1,V.w*this.k),h=26;cv.width=Math.round(w*d);cv.height=Math.round(h*d);cv.style.width=w+'px';cv.style.height=h+'px';
  const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);const pa=this.getPrintArea(T),mut=this.tcol('--mut','#5F6E96'),mm=v=>String(Math.round(v*10)/10),rat=pa.rat&&pa.tail>0,segs=rat?[{a:0,b:pa.tailStart,t:'Print',n:pa.tailStart},{a:pa.tailStart,b:T.w,t:'Tail',n:pa.tail}]:[{a:0,b:T.w,t:'',n:T.w}],y=7,X=v=>v*this.k;
  c.strokeStyle=mut;c.globalAlpha=.4;c.lineWidth=1;c.beginPath();c.moveTo(.5,y);c.lineTo(w-.5,y);c.stroke();c.globalAlpha=.75;c.beginPath();segs.forEach(g=>{const a=X(g.a)+.5,b=X(g.b)-.5;c.moveTo(a,y-4);c.lineTo(a,y+4);if(b>a+1){c.moveTo(b,y-4);c.lineTo(b,y+4)}});c.stroke();c.globalAlpha=1;
  c.fillStyle=mut;c.font='600 10px system-ui,sans-serif';c.textAlign='center';c.textBaseline='top';
  segs.forEach(g=>{const a=X(g.a),b=X(g.b),sw=b-a;if(sw<18)return;const full=(g.t?g.t+' ':'')+mm(g.n)+' mm',short=mm(g.n),txt=c.measureText(full).width<=sw-6?full:(c.measureText(short).width<=sw-4?short:'');if(txt)c.fillText(txt,(a+b)/2,12)})},
 rlab(v){return this.unit()==='in'?(+v/25.4).toFixed(1):String(Math.round((+v||0)*10)/10)},
 rulers(){const T=this.T;if(!T)return;const k=this.k,d=window.devicePixelRatio||1,R=20,V=this.viewDims(),rt=$('#ldrt'),rl=$('#ldrl');if(!rt||!rl)return;rt.width=Math.round(V.w*k*d);rt.height=R*d;rt.style.width=V.w*k+'px';rt.style.height=R+'px';rl.width=R*d;rl.height=Math.round(V.h*k*d);rl.style.width=R+'px';rl.style.height=V.h*k+'px';
  const a=rt.getContext('2d'),b=rl.getContext('2d'),bg=this.tcol('--sf2','#eef0f5'),ink=this.tcol('--ink','#444'),ln=this.tcol('--ln','#666'),acc=this.tcol('--b','#1F5BFF'),rot=this.vrot%180===90,topLen=rot?T.h:T.w,leftLen=rot?T.w:T.h;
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
 info(){const el=$('#ldinfo');if(!el||!this.T)return;const T=this.T,e=this.sel.length===1?this.el(this.sel[0]):null,f=n=>this.fu(n);el.textContent=e?`Selected: X ${f(e.x)}  Y ${f(e.y)}  W ${f(e.w)} × H ${f(e.h)} ${this.unit()}${e.locked?'  •  locked':''}   •   Label ${f(T.w)} × ${f(T.h)} ${this.unit()}`:`Label ${f(T.w)} × ${f(T.h)} ${this.unit()}   •   Snap ${T.snap||0}mm ${this.snapOn?'on':'off'}   •   Double-tap to edit`},
 fitBox(availW,availH,w,h,margin=12,mode='contain'){const aw=Math.max(1,(+availW||0)-margin*2),ah=Math.max(1,(+availH||0)-margin*2),W=Math.max(1,+w||1),H=Math.max(1,+h||1),sw=aw/W,sh=ah/H,s=Math.max(.0001,mode==='width'?sw:Math.min(sw,sh));return{s,aw,ah,w:W*s,h:H*s}},
 fit(){const a=$('#ldc');if(!a||!this.T)return;const V=this.viewDims(),b=this.fitBox(a.clientWidth-44,a.clientHeight-92,V.w,V.h,12,'contain');this.k0=b.s;this.k=this.k0*this.zm},
 centerCanvas(){const a=$('#ldc');if(!a)return;a.scrollLeft=Math.max(0,(a.scrollWidth-a.clientWidth)/2);a.scrollTop=Math.max(0,(a.scrollHeight-a.clientHeight)/2)},
 ensureSelVisible(){const S=this.selView(this.T);if(!S)return;const a=$('#ldc'),cv=$('#ldcv');if(!a||!cv)return;const r=cv.getBoundingClientRect(),ar=a.getBoundingClientRect(),pad=20,rx1=r.left+S.x1*this.k,rx2=r.left+S.x2*this.k,ry1=r.top+S.y1*this.k,ry2=r.top+S.y2*this.k;let dx=0,dy=0;
  if(rx1<ar.left+pad)dx=rx1-(ar.left+pad);else if(rx2>ar.right-pad)dx=rx2-(ar.right-pad);if(ry1<ar.top+pad)dy=ry1-(ar.top+pad);else if(ry2>ar.bottom-pad)dy=ry2-(ar.bottom-pad);if(dx)a.scrollLeft+=dx;if(dy)a.scrollTop+=dy},
 /* ---------- history ---------- */
 snapshot(){return JSON.stringify({els:this.T.els,w:this.T.w,h:this.T.h,name:this.T.name,cat:this.T.cat,unit:this.T.unit,snap:this.T.snap,paper:this.T.paper,gap:this.T.gap,mode:this.T.mode,dir:this.T.dir,tear:this.T.tear,dpi:this.T.dpi,flip:this.T.flip,shape:this.T.shape,mirror:this.T.mirror,mirrorCopy:this.T.mirrorCopy,printArea:this.T.printArea,rattail:this.T.rattail,autofill:this.T.autofill})},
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
 /* ---------- editor shell ---------- */
 async open(id){const t=id?DB.d.labels.find(x=>x.id===id):null;if(t)this.T=JSON.parse(JSON.stringify(t));if(!this.T)this.T=newT();this.sel=[];this.zm=1;this.vrot=0;this.actual=false;this.hist=[this.snapshot()];this.redo=[];this.multi=false;this.show=true;this.grid=false;this.snapOn=true;this.live=true;this.pctx=this.freshCtx();try{this.live=localStorage.getItem('mx_studio_preview')!=='0'}catch(e){this.live=true}
  const o=$('#ld')||document.body.appendChild(Object.assign(document.createElement('div'),{id:'ld'}));
  const tb=[['undo','Undo','LD.undo()'],['redo','Redo','LD.redoo()'],['copy','Copy','LD.copy()'],['trash','Delete','LD.del()'],['rotate','Rotate','LD.rot()'],['grid','Align','LD.alignSheet()'],['list','Layers','LD.layers()'],['lock','Lock','LD.lockSel()'],['select',this.multi?'Multi':'Single','LD.mm()'],['layout','Layout','LD.layouts()'],['plus','Add','LD.addSheet()'],['sliders','Data','LD.srcSheet()']];
  o.innerHTML=`<div class="ldt"><button class="ldback" onclick="LD.close()" title="Back">${I('back',24)}</button><div class="ldtitle"><b id="ldti"></b><small id="ldts"></small></div><div class="ldhd"><button id="ldlvt" class="ldhb ${this.live?'on':''}" onclick="LD.liveT()" title="Show or hide the print preview">${I('eye',22)}<span>Preview</span><em>${this.live?'ON':'OFF'}</em></button><button id="ldg" class="ldhb" onclick="LD.gridT()" title="Toggle grid">${I('grid',22)}<span>Grid</span></button><button id="ldset" class="ldhb" onclick="LD.setSheet()" title="Label settings">${I('sliders',22)}<span>Settings</span></button></div></div><div class="ldlive" id="ldlive"><div class="ldlvh"><span>Preview · what will print</span><small id="ldlvinfo"></small><button id="ld1x" class="${this.actual?'on':''}" onclick="LD.actualT()" title="Actual size (1:1)">Actual</button><button id="ldlvb" onclick="LD.liveT()" title="Hide preview">${I('eyeoff',15)} Hide preview</button></div><canvas id="ldlvc"></canvas></div><div class="ldstage"><div class="ldchipsx" id="ldchipsx"></div><div class="ldc" id="ldc"><div class="ldw"><div class="rc0"></div><canvas id="ldrt" class="rul"></canvas><canvas id="ldrl" class="rul"></canvas><canvas id="ldcv"></canvas><canvas id="lddim" class="lddim"></canvas></div></div><div class="ldpill" id="ldpill"><button onclick="LD.zbtn(-1)" title="Zoom out">−</button><button onclick="LD.zbtn(0)" id="ldz" title="Reset zoom">100%</button><button onclick="LD.zbtn(1)" title="Zoom in">+</button><button class="ldfit" onclick="LD.fitBtn()" title="Fit label">Fit</button><button onclick="LD.viewRot()" title="Rotate view 90°">${I('rotate',18)}</button></div></div><div class="ldinfo" id="ldinfo"></div>
  <div class="ldtb">${tb.map(b=>`<button id="tb_${b[1]}" onclick="${b[2]}">${I(b[0],20)}<span>${b[1]}</span></button>`).join('')}<button id="lds" class="${this.snapOn?'on':''}" onclick="LD.snapT()">${I('tag',20)}<span>Snap</span></button></div><div class="ldtools" id="ldtools"></div>
  <div class="ldb"><button class="btn o" onclick="LD.save()">Save</button>${this.noPrint?'':`<button class="btn b" onclick="LD.printSheet()">${I('printer',18)} Print</button>`}<button class="btn o" onclick="LD.autoSheet()">✨ Auto</button><button class="sq" onclick="LD.toggle()">${I('chev',22)}</button></div>`;
  this.head();this.fit();this.draw();this.tools();this.bind();await this.prep(this.T,this.pctx);this.draw()},
 close(){const o=$('#ld');if(o)o.remove();if(this.afterClose){const f=this.afterClose;this.afterClose=null;f()}else if(location.hash==='#labels')render()},
 toggle(){this.show=!this.show;const l=$('#ld');if(l)l.classList.toggle('dock-min',!this.show);$('#ldtools').style.display=this.show?'flex':'none';this.fit();this.draw()},
 zbtn(d){const a=$('#ldc'),cx=a?(a.scrollLeft+a.clientWidth/2)/Math.max(1,a.scrollWidth):.5,cy=a?(a.scrollTop+a.clientHeight/2)/Math.max(1,a.scrollHeight):.5;this.zm=d===0?1:Math.min(8,Math.max(.25,this.zm*(d>0?2:.5)));this.zshow();this.fit();this.draw();if(d===0)this.centerCanvas();else if(a){a.scrollLeft=Math.max(0,cx*a.scrollWidth-a.clientWidth/2);a.scrollTop=Math.max(0,cy*a.scrollHeight-a.clientHeight/2)}},
 fitBtn(){this.zm=1;this.zshow();this.fit();this.draw();this.centerCanvas()},
 viewRot(){this.vrot=this.vrot%180===90?0:90;this.fit();this.draw();this.centerCanvas()},
 zshow(){const z=$('#ldz');if(z)z.textContent=Math.round(this.zm*100)+'%'},
 gridT(){this.grid=!this.grid;const b=$('#ldg');if(b)b.classList.toggle('on',this.grid);this.draw()},
 snapT(){this.snapOn=!this.snapOn;const b=$('#lds');if(b)b.classList.toggle('on',this.snapOn);this.info()},
 lockSel(){if(!this.sel.length)return toast('Select an item first');this.sel.forEach(id=>{const e=this.el(id);if(e)e.locked=!e.locked});this.push();this.tools();this.draw()},
 mm(){this.multi=!this.multi;const b=$('#tb_Single')||$('#tb_Multi');if(b){b.id=this.multi?'tb_Multi':'tb_Single';b.querySelector('span').textContent=this.multi?'Multi':'Single';b.classList.toggle('on',this.multi)}if(!this.multi&&this.sel.length>1)this.sel=this.sel.slice(0,1);this.tools();this.draw()},
 tools(){const t=$('#ldtools');if(!t||!this.T)return;const e=this.sel.length===1?this.el(this.sel[0]):null;t.classList.toggle('sel',!!e);
  if(e){t.innerHTML=`<div class="ldpb"><button class="done" onclick="LD.done()">${I('check',18)} Done</button><button onclick="LD.edit()">${I('sliders',18)} Edit</button><button onclick="LD.srcSheet()">${I('list',18)} Data</button><button onclick="LD.fs(-.4)">A−</button><button onclick="LD.fs(.4)">A+</button><button onclick="LD.nudge(-.5,0)">←</button><button onclick="LD.nudge(.5,0)">→</button><button onclick="LD.nudge(0,-.5)">↑</button><button onclick="LD.nudge(0,.5)">↓</button><button onclick="LD.rot()">${I('rotate',18)} Rotate</button><button onclick="LD.alignSheet()">${I('grid',18)} Align</button><button onclick="LD.del()">${I('trash',18)} Delete</button></div><div class="ldhint">Swipe ↔ for more tools • Tap ✓ Done to deselect and add another item</div>`;return}
  const L=[['text','Text'],['barcode','Barcode'],['qr','QR Code'],['line','Line'],['shape','Shape'],['icon','Icon'],['image','Picture'],['time','Time'],['table','Table'],['border','Border'],['scan','Scan Code']];
  t.innerHTML=L.map(x=>`<button onclick="LD.add('${x[0]}')">${I(({icon:'smile',scan:'scan',time:'clock',table:'list'})[x[0]]||x[0],26)}<span>${x[1]}</span></button>`).join('')},
 done(){this.sel=[];this.lt=null;this.tools();this.draw();toast('Selection cleared — add another item')},
 addSheet(){this.sel=[];this.tools();this.draw();toast('Pick an element from the tools below')},
 async add(t){if(!this.T)return;const T=this.T,D={text:{w:Math.min(T.w-2,30),h:5,text:'{name}',fs:3.4,b:0,i:0,u:0,al:'l',font:'sans',inv:0,fit:1},barcode:{w:Math.min(T.w-2,36),h:Math.max(8,T.h*.4),text:'{code}',sym:'code128',show:1,set:'auto'},qr:{w:Math.min(T.h-2,T.w-2,16),h:Math.min(T.h-2,T.w-2,16),text:'{code}'},
  shape:{kind:'rect',w:Math.min(T.w-2,16),h:Math.min(T.h-2,8),sw:.3,fill:0},line:{w:Math.min(T.w-2,24),h:1,sw:.3,dash:0},icon:{w:6,h:6,g:'★'},image:{w:12,h:12,src:''},time:{w:25,h:4,fmt:'DD-MM-YYYY',fs:3,b:0,al:'l'},border:{x:.5,y:.5,w:T.w-1,h:T.h-1,sw:.3,r:0},table:{w:Math.min(T.w-2,30),h:Math.min(T.h-2,18),rows:[['Item','Qty'],['Protein','12 g']],header:1,grid:1,fs:2,al:'l',sw:.18}}[t];
  if(t==='scan')return openScanner(code=>{closeAll();LD.addEl({type:'barcode',w:Math.min(T.w-2,36),h:Math.max(8,T.h*.4),text:code,sym:'code128',show:1,set:'auto'})});
  if(t==='image')return $('#imgpick')?$('#imgpick').click():this.pick();
  this.addEl({type:t,...D})},
 pick(){const i=document.createElement('input');i.type='file';i.accept='image/*';i.id='imgpick';i.onchange=()=>{const f=i.files[0];if(!f)return;const r=new FileReader();r.onload=()=>this.addEl({type:'image',w:14,h:14,src:r.result});r.readAsDataURL(f)};i.click()},
 async addEl(o){const T=this.T;if(o.x===undefined){o.x=Math.max(0,(T.w-o.w)/2);o.y=Math.max(0,(T.h-o.h)/2)}o.id=uid();T.els.push(o);this.sel=[o.id];await this.prep(T,this.pctx);this.push();this.tools();this.draw()},
 del(){if(!this.sel.length)return toast('Select an item first');this.T.els=this.T.els.filter(e=>!this.sel.includes(e.id));this.sel=[];this.push();this.tools();this.draw()},
 copy(){if(!this.sel.length)return toast('Select an item first');const n=[];this.sel.forEach(id=>{const e=JSON.parse(JSON.stringify(this.el(id)));e.id=uid();e.x+=2;e.y+=2;e.locked=false;this.T.els.push(e);n.push(e.id)});this.sel=n;this.push();this.draw()},
 rot(){if(!this.sel.length)return toast('Select an item first');this.sel.forEach(id=>{const e=this.el(id);e.rot=((e.rot||0)+90)%360});this.push();this.draw()},
 fs(d){const e=this.el(this.sel[0]);if(!e)return;if(e.fs)e.fs=Math.max(.8,+(e.fs+d).toFixed(1));else{const k=d>0?1.1:.9;e.w*=k;e.h*=k}this.push();this.draw()},
 nudge(dx,dy){let cl=false;this.sel.forEach(id=>{const e=this.el(id);if(e.locked)return;e.x=this.snapVal(e.x+dx);e.y=this.snapVal(e.y+dy);if(this.clampEl(this.T,e))cl=true});if(cl)toast('Tail area is not printable');this.push();this.draw()},
 /* ---------- layers / align ---------- */
 layers(){if(!this.T)return;const list=[...this.T.els].reverse();openSheet(`<h3>Layers</h3><p class="mut">Top of the list prints last (in front). Lock an item to stop accidental moves.</p>${list.length?list.map(e=>`<div class="lyr"><button class="lyi" onclick="LD.selEl('${e.id}')">${I(({icon:'smile',time:'clock',table:'list'})[e.type]||e.type,18)}</button><div class="lyt" onclick="LD.selEl('${e.id}')"><b>${TNAME[e.type]||e.type}</b><small>${esc((e.text||e.g||e.kind||(e.src&&e.src.type)||'').toString().slice(0,42))}</small></div><button onclick="LD.z('${e.id}',1)" title="Bring forward">↑</button><button onclick="LD.z('${e.id}',-1)" title="Send backward">↓</button><button class="${e.locked?'on':''}" onclick="LD.lockEl('${e.id}')">${I('lock',16)}</button><button onclick="LD.delEl('${e.id}')">${I('trash',16)}</button></div>`).join(''):'<p class="mut">Nothing yet.</p>'}`)},
 selEl(id){this.sel=[id];closeAll();this.tools();this.draw()},
 delEl(id){this.T.els=this.T.els.filter(e=>e.id!==id);this.sel=this.sel.filter(x=>x!==id);this.push();this.layers();this.draw()},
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
 down(ev){const cv=$('#ldcv'),a=$('#ldc');if(!cv)return;ev.target.setPointerCapture&&ev.target.setPointerCapture(ev.pointerId);this.ptrs[ev.pointerId]={x:ev.clientX,y:ev.clientY};
  const ids=Object.keys(this.ptrs);if(ids.length===2){const p=ids.map(i=>this.ptrs[i]);this.pinch={d0:Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)||1,z0:this.zm,mid:{x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2}};this.drag=null;return}
  const p=this.pt(ev),T=this.T,hs=Math.max(3,18/this.k),s1=this.sel.length===1?this.el(this.sel[0]):null;
  if(s1&&!s1.locked){const hd=this.handles(s1);for(const q of hd){if(Math.hypot(p.x-q.x,p.y-q.y)<hs){this.drag={m:'rs',id:s1.id,k:q.k,sx:p.x,sy:p.y,x:s1.x,y:s1.y,w:s1.w,h:s1.h,cx:s1.x+s1.w/2,cy:s1.y+s1.h/2,rot:s1.rot||0,moved:false};return}}}
  let hit=null;for(let i=T.els.length-1;i>=0;i--){const e=T.els[i];if(e.type==='border'||e.locked)continue;const b=this.bbox(e);if(p.x>=b.x-1&&p.x<=b.x+b.w+1&&p.y>=b.y-1&&p.y<=b.y+b.h+1){hit=e;break}}
  if(!hit&&T.mirrorCopy){const A=this.getPrintArea(T);if(A.rat)for(let i=T.els.length-1;i>=0;i--){const e=T.els[i];if(e.type==='border'||e.locked)continue;const b=this.bbox(e);if(b.x+b.w/2>=A.fold)continue;const mb=this.mirrorBBox(e,A.fold);if(p.x>=mb.x-1&&p.x<=mb.x+mb.w+1&&p.y>=mb.y-1&&p.y<=mb.y+mb.h+1){hit=e;break}}}
  if(!hit){this.sel=[];this.lt=null;this.tools();this.draw();this.drag={m:'pan',sx:ev.clientX,sy:ev.clientY,sl:a.scrollLeft,st:a.scrollTop};return}
  const now=Date.now();if(this.lt&&this.lt.id===hit.id&&now-this.lt.t<380){this.lt=null;this.sel=[hit.id];this.drag=null;this.tools();this.draw();this.edit();return}this.lt={id:hit.id,t:now};
  if(this.multi){const i=this.sel.indexOf(hit.id);i>=0?this.sel.splice(i,1):this.sel.push(hit.id)}else if(!this.sel.includes(hit.id))this.sel=[hit.id];
  this.drag={m:'mv',sx:p.x,sy:p.y,o:this.sel.map(id=>{const e=this.el(id);return{id,x:e.x,y:e.y}}),moved:false};this.tools();this.draw()},
 move(ev){if(this.ptrs[ev.pointerId])this.ptrs[ev.pointerId]={x:ev.clientX,y:ev.clientY};
  if(this.pinch){const ids=Object.keys(this.ptrs);if(ids.length>=2){const a=$('#ldc'),p=ids.map(i=>this.ptrs[i]),mid={x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2},dd=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y),cx=a?(a.scrollLeft+a.clientWidth/2)/Math.max(1,a.scrollWidth):.5,cy=a?(a.scrollTop+a.clientHeight/2)/Math.max(1,a.scrollHeight):.5;this.zm=Math.min(8,Math.max(.3,this.pinch.z0*dd/this.pinch.d0));this.zshow();this.fit();this.draw();if(a){a.scrollLeft=Math.max(0,cx*a.scrollWidth-a.clientWidth/2);a.scrollTop=Math.max(0,cy*a.scrollHeight-a.clientHeight/2);if(this.pinch.mid){a.scrollLeft=Math.max(0,a.scrollLeft-(mid.x-this.pinch.mid.x));a.scrollTop=Math.max(0,a.scrollTop-(mid.y-this.pinch.mid.y))}this.pinch.mid=mid}}return}
  const d=this.drag;if(!d)return;
  if(d.m==='pan'){const a=$('#ldc');a.scrollLeft=d.sl-(ev.clientX-d.sx);a.scrollTop=d.st-(ev.clientY-d.sy);return}
  const p=this.pt(ev),dx=p.x-d.sx,dy=p.y-d.sy,sn=v=>this.snapVal(v);
  if(d.m==='mv'){if(Math.abs(dx)+Math.abs(dy)>.6){d.moved=true;this.lt=null}d.o.forEach(o=>{const e=this.el(o.id);if(e.locked)return;e.x=sn(o.x+dx);e.y=sn(o.y+dy)})}
  else if(d.m==='rs'){const e=this.el(d.id);if(!e||e.locked)return;const a=d.rot*Math.PI/180,lx=dx*Math.cos(a)+dy*Math.sin(a),ly=-dx*Math.sin(a)+dy*Math.cos(a);let nw=d.w,nh=d.h,ax=d.x,ay=d.y;
   if(d.k.includes('e'))nw=Math.max(2,sn(d.w+lx));if(d.k.includes('w'))nw=Math.max(2,sn(d.w-lx));if(d.k.includes('s'))nh=Math.max(1,sn(d.h+ly));if(d.k.includes('n'))nh=Math.max(1,sn(d.h-ly));
   if(d.k==='nw'||d.k==='w'||d.k==='sw')ax=d.x+(d.w-nw);if(d.k==='n'||d.k==='ne'||d.k==='nw')ay=d.y+(d.h-nh);
   e.w=nw;e.h=nh;if(d.k!=='n'&&d.k!=='s')e.x=sn(ax);if(d.k!=='e'&&d.k!=='w')e.y=sn(ay);if((e.type==='qr'||e.type==='icon')&&d.k.length===2){e.h=e.w}if(e.type==='line')e.h=Math.max(1,e.h);d.moved=true}this.draw()},
 async up(ev){delete this.ptrs[ev.pointerId];if(this.pinch){if(Object.keys(this.ptrs).length<2)this.pinch=null;return}const d=this.drag;this.drag=null;if(d&&d.moved){let cl=false;this.sel.forEach(id=>{if(this.clampEl(this.T,this.el(id)))cl=true});if(cl)toast('Tail area is not printable');await this.prep(this.T,this.pctx);this.push();this.draw()}},
 /* ---------- property sheet ---------- */
 edit(){const e=this.el(this.sel[0]);if(!e)return toast('Select an item first');const sc=[...(SCH[e.type]||[]),...COMMON],chips=(e.type==='text'||e.type==='barcode'||e.type==='qr'||e.type==='table')?`<div class="ldchips">${['{name}','{price}','{code}','{cat}','{date}','{shop}','{purity}','{huid}','{gross}','{net}','{mrp}','{ean}','{order}','{awb}','{weight}'].map(v=>`<button onclick="LD.ins('${v}')">${v}</button>`).join('')}</div>`:'';
  const mic=e.type==='text'?`<button class="btn o sm" style="margin:-4px 0 10px" onclick="LD.mic('f_text')">${I('chat',16)} Voice dictation</button>`:'';
  const data=['text','barcode','qr','table','time'].includes(e.type)?`<button class="btn o w" style="margin-top:4px" onclick="LD.srcSheet()">${I('sliders',16)} Variable data source (${esc((e.src&&e.src.type)||'direct')})</button>`:'';
  openSheet(`<h3>${TNAME[e.type]}</h3>${chips}${mic}${sc.map(([k,l,kind,o])=>{const v=e[k]===undefined?'':e[k],id='f_'+k;
   if(kind==='area')return `<label class="lb">${l}</label><textarea id="${id}" rows="3">${esc(v)}</textarea>`;
   if(kind==='rows'){const rows=this.tableRows(e).map(r=>r.join('\t')).join('\n');return `<label class="lb">${l}</label><textarea id="${id}" rows="5">${esc(rows)}</textarea>`}
   if(kind==='txt')return `<label class="lb">${l}</label><input id="${id}" value="${esc(v)}">`;
   if(kind==='num')return `<div style="display:inline-block;width:48%;vertical-align:top;margin-right:2%"><label class="lb">${l}</label><input id="${id}" type="number" step="0.1" value="${v}"></div>`;
   if(kind==='tog')return `<label class="lb">${l}</label><select id="${id}"><option value="1" ${v?'selected':''}>Yes</option><option value="0" ${!v?'selected':''}>No</option></select>`;
   if(kind==='sel')return `<label class="lb">${l}</label><select id="${id}">${Object.entries(o).map(([a,b])=>`<option value="${a}" ${String(v)===a||(!v&&a==='0')?'selected':''}>${b}</option>`).join('')}</select>`;
   if(kind==='icons')return `<input type="hidden" id="${id}" value="${esc(v)}"><div class="icg">${GLYPHS.map(g=>`<button class="${g===v?'on':''}" onclick="$('#${id}').value='${g}';$$('.icg button').forEach(b=>b.classList.toggle('on',b.textContent==='${g}'))">${g}</button>`).join('')}</div>`;
   if(kind==='img')return `<label class="lb">${l}</label><input type="file" accept="image/*" id="${id}">`;return ''}).join('')}${data}<div class="acts"><button class="btn b" onclick="LD.apply()">Apply</button></div>`);setTimeout(()=>{const f=$('#f_text')||$('#f_g');if(f&&f.focus){f.focus();f.select&&f.select()}},380)},
 ins(t){const f=$('#f_text');if(!f)return;const a=f.selectionStart??f.value.length;f.value=f.value.slice(0,a)+t+f.value.slice(f.selectionEnd??a);f.focus()},
 mic(id){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return toast('Voice dictation is not supported on this browser');const f=$('#'+id);if(!f)return;const r=new SR();r.lang=navigator.language||'en-IN';r.interimResults=false;r.maxAlternatives=1;r.onresult=e=>{const t=e.results[0][0].transcript;const a=f.selectionStart??f.value.length;f.value=f.value.slice(0,a)+(f.value&&a?' ':'')+t+f.value.slice(f.selectionEnd??a);f.focus();toast('Added by voice')};r.onerror=e=>toast('Voice: '+(e.error||'try again'));try{r.start();toast('Listening…')}catch(e){toast('Voice: '+(e.message||e))}},
 async apply(){const e=this.el(this.sel[0]);if(!e)return;[...(SCH[e.type]||[]),...COMMON].forEach(([k,l,kind])=>{const f=$('#f_'+k);if(!f||kind==='img')return;let v=f.value;if(kind==='num')v=+v||0;else if(kind==='tog')v=+v;else if(k==='rot')v=+v;if(kind==='rows'){e.rows=v.split(/\n/).filter(x=>x!=='').map(r=>r.split(/\t|,/).map(x=>x.trim()));delete e.rowsText}else e[k]=v});
  const fi=$('#f_src');const done=async()=>{if((e.type==='qr'||e.type==='icon')&&e.h!==e.w)e.h=e.w;if(this.clampEl(this.T,e))toast('Tail area is not printable');closeAll();await this.prep(this.T,this.pctx);this.push();this.tools();this.draw()};
  if(fi&&fi.files&&fi.files[0]){const r=new FileReader();r.onload=()=>{e.src=r.result;done()};r.readAsDataURL(fi.files[0])}else done()},
 /* ---------- variable data source ---------- */
 srcSheet(){const e=this.el(this.sel[0]);if(!e)return toast('Select an item first');if(typeof MexigoAccess!=='undefined'&&!MexigoAccess.can('allowVariableDataSources'))return MexigoAccess.lock('allowVariableDataSources');this.srcType=(e.src&&e.src.type)||'direct';const cur=this.srcType;openSheet(`<h3>Variable data</h3><p class="mut">Resolved at print time. The label canvas shows sample values.</p><label class="lb">Source</label><select id="src_type" onchange="LD.srcType=this.value;LD.srcBody()">${[['direct','Direct value (fixed text)'],['input','Input form (ask on print)'],['datetime','Date & time'],['offset','Date with offset (expiry)'],['counter','Counter'],['field','Field link (join fields)'],['db','Database / Excel'],['list','List (pick at print)'],['check','Check digit'],['read','Read & print (scan)'],['math','Math field']].map(([k,l])=>`<option value="${k}" ${cur===k?'selected':''}>${l}</option>`).join('')}</select><div id="src_body">${this.srcForm(cur,e)}</div><div class="acts"><button class="btn b" onclick="LD.srcApply()">Apply source</button></div>`)},
 srcBody(){const e=this.el(this.sel[0]);if(!e)return;const b=$('#src_body');if(b)b.innerHTML=this.srcForm(this.srcType,e)},
 srcForm(t,e){const s=(e.src&&e.src.type===t)?e.src:{},sel=(v,o)=>Object.entries(o).map(([a,b])=>`<option value="${a}" ${String(v??'')===a?'selected':''}>${b}</option>`).join(''),fmt=t==='datetime'?DTFMT:DTFMT;
  if(t==='direct')return `<p class="mut">Uses the element's text/value with <b>{field}</b> placeholders. Example: <b>{shop} • {price}</b></p>`;
  if(t==='input')return `<label class="lb">Field label</label><input id="sx_label" value="${esc(s.label||'Enter value')}"><label class="lb">Default value</label><input id="sx_def" value="${esc(s.def||e.text||'')}"><div class="fg"><div><label class="lb">Min length</label><input id="sx_min" type="number" value="${s.min??''}"></div><div><label class="lb">Max length</label><input id="sx_max" type="number" value="${s.max??''}"></div></div>`;
  if(t==='datetime')return `<label class="lb">Format</label><select id="sx_fmt">${sel(s.fmt||TFMT[0],Object.fromEntries(fmt))}</select>`;
  if(t==='offset')return `<div class="fg"><div><label class="lb">Add / subtract</label><input id="sx_amt" type="number" value="${s.amt??180}"></div><div><label class="lb">Unit</label><select id="sx_unit">${sel(s.unit||'days',{days:'Days',months:'Months',years:'Years'})}</select></div></div><label class="lb">Format</label><select id="sx_fmt">${sel(s.fmt||TFMT[0],Object.fromEntries(DTFMT))}</select>`;
  if(t==='counter')return `<div class="fg"><div><label class="lb">Start</label><input id="sx_start" type="number" value="${s.start??1}"></div><div><label class="lb">Direction</label><select id="sx_dir">${sel(s.dir||'up',{up:'Count up',down:'Count down'})}</select></div><div><label class="lb">Step</label><input id="sx_step" type="number" value="${s.step??1}"></div><div><label class="lb">Length</label><input id="sx_len" type="number" value="${s.len??4}"></div><div><label class="lb">Fill char</label><input id="sx_fill" maxlength="1" value="${esc(s.fill||'0')}"></div><div><label class="lb">Every X labels</label><input id="sx_every" type="number" value="${s.every??1}"></div><div><label class="lb">Min</label><input id="sx_min" type="number" value="${s.min??''}"></div><div><label class="lb">Max</label><input id="sx_max" type="number" value="${s.max??''}"></div></div><p class="muted" style="font-size:12px">Counter state is saved offline in <b>mx_studio_v1</b>.</p>`;
  if(t==='field'){const on=Array.isArray(s.fields)?s.fields:[s.field||'name'];return `<label class="lb">Fields to join</label><div class="fg">${VARFIELDS.map(([k,l])=>`<label class="chk"><input type="checkbox" class="sx_f" value="${k}" ${on.includes(k)?'checked':''}> ${esc(l)}</label>`).join('')}</div><div class="fg"><div><label class="lb">Join with</label><input id="sx_join" value="${esc(s.join===undefined?' ':s.join)}"></div><div><label class="lb">Trim</label><select id="sx_trim">${sel(s.trim||'none',{none:'None',left:'Left spaces',right:'Right spaces',middle:'Collapse middle spaces',both:'Both ends'})}</select></div></div>`}
  if(t==='db'){const rows=this.dataRows(s),keys=rows[0]?Object.keys(rows[0]):[];return `<label class="lb">Data source</label><select id="sx_source" onchange="LD.srcBody()">${sel(s.source||'products',{products:'Products',customers:'Customers',suppliers:'Suppliers',import:'Imported .xlsx / .csv'})}</select><div class="fg"><div><label class="lb">Field / column</label><input id="sx_field" value="${esc(s.field||'name')}" list="sx_cols"><datalist id="sx_cols">${keys.map(k=>`<option value="${esc(k)}">`).join('')}</datalist></div><div><label class="lb">Print mode</label><select id="sx_batch">${sel(s.batch?1:0,{0:'Single row',1:'Batch all rows'})}</select></div></div><p class="muted" style="font-size:12px">${rows.length} row(s) available${s.source==='import'?` • ${keys.slice(0,6).join(', ')}`:''}</p><div class="acts"><button class="btn o sm" onclick="LD.importData()">${I('file',16)} Import CSV / XLSX</button></div>`}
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
 form(T){const O=(v,o)=>Object.entries(o).map(([a,b])=>`<option value="${a}" ${String(v)===a?'selected':''}>${b}</option>`).join(''),unit=T.unit==='in'?'in':'mm',w=unit==='in'?(T.w/25.4).toFixed(2):T.w,h=unit==='in'?(T.h/25.4).toFixed(2):T.h;
  return `<label class="lb">Label name</label><input id="s_name" value="${esc(T.name)}"><label class="lb">Category</label><select id="s_cat">${CATS.map(c=>`<option value="${c.id}" ${T.cat===c.id?'selected':''}>${c.name}</option>`).join('')}</select>
  <label class="lb">Measurement unit</label><div class="seg"><button class="${unit==='mm'?'on':''}" onclick="LD.formUnit('mm')">mm</button><button class="${unit==='in'?'on':''}" onclick="LD.formUnit('in')">inch</button></div><input type="hidden" id="s_unit" value="${unit}">
  <div class="fg"><div><label class="lb">Width (${unit})</label><input id="s_w" type="number" step="0.01" value="${w}"></div><div><label class="lb">Height (${unit})</label><input id="s_h" type="number" step="0.01" value="${h}"></div></div>
  <label class="lb">Quick selection</label><div class="ldchips">${QSIZES.map(q=>`<button onclick="LD.formSize(${q[0]},${q[1]})">${q[0]}×${q[1]}mm</button>`).join('')}</div><p class="muted" style="font-size:11.5px;margin:-2px 0 10px">Jewellery sizes include the real rat-tail: the right tail is shaded and never prints.</p>
  <div class="fg"><div><label class="lb">Snap to grid (mm)</label><input id="s_snap" type="number" step="0.5" value="${T.snap??1}"></div><div><label class="lb">Resolution</label><select id="s_dpi">${O(T.dpi,{203:'203 dpi',300:'300 dpi'})}</select></div></div>
  <details class="ds"><summary>Advanced settings</summary><label class="lb">Paper type</label><select id="s_paper">${O(T.paper,{gap:'Gap labels',cont:'Continuous',black:'Black mark'})}</select><label class="lb">Label gap (mm)</label><input id="s_gap" type="number" step="0.5" value="${T.gap}">
  <label class="lb">Print mode</label><select id="s_mode">${O(T.mode,{auto:'Auto (ESC/POS image)',tsc:'TSC command (TSPL)',zpl:'ZPL command'})}</select><label class="lb">Print direction</label><select id="s_dir">${O(T.dir,{0:'0°',90:'90° (swaps width/height)',180:'180°',270:'270° (swaps width/height)'})}</select>
  <label class="lb">Paper tearing</label><select id="s_tear">${O(T.tear,{off:'Tear off',strip:'Stripping',cut:'Cutting'})}</select>
  <label class="lb">Flip black / white</label><select id="s_flip">${O(T.flip?1:0,{0:'No',1:'Yes'})}</select></details>
  <details class="ds"><summary>More settings</summary><label class="lb">Label shape</label><select id="s_shape">${O(T.shape,{rect:'Rectangle',round:'Rounded',ellipse:'Ellipse'})}</select><label class="lb">Mirror mode</label><select id="s_mir">${O(T.mirror?1:0,{0:'Off',1:'On'})}</select><label class="lb">Mirror copy (fold)</label><select id="s_mc">${O(T.mirrorCopy?1:0,{0:'Off',1:'On'})}</select><p class="muted" style="font-size:11.5px;margin:2px 0 0">Mirror mode flips the whole print. Mirror copy adds a reflected copy of the front panel on the back panel.</p></details>`},
 formUnit(u){const w=$('#s_w'),h=$('#s_h'),T=this.T;if(!w||!h)return;const cw=+w.value||0,ch=+h.value||0;if(u==='in'&&$('#s_unit').value!=='in'){w.value=(cw/25.4).toFixed(2);h.value=(ch/25.4).toFixed(2)}else if(u==='mm'&&$('#s_unit').value==='in'){w.value=(cw*25.4).toFixed(1);h.value=(ch*25.4).toFixed(1)}$('#s_unit').value=u;const t=document.querySelector('#sheet .seg');if(t)t.innerHTML=`<button class="${u==='mm'?'on':''}" onclick="LD.formUnit('mm')">mm</button><button class="${u==='in'?'on':''}" onclick="LD.formUnit('in')">inch</button>`;$$('#sheet .lb').forEach(x=>{if(x.textContent.startsWith('Width ('))x.textContent='Width ('+u+')';if(x.textContent.startsWith('Height ('))x.textContent='Height ('+u+')'})},
 formSize(w,h){const u=$('#s_unit')?$('#s_unit').value:'mm';$('#s_w').value=u==='in'?(w/25.4).toFixed(2):w;$('#s_h').value=u==='in'?(h/25.4).toFixed(2):h},
 read(T){const g=k=>{const e=$('#s_'+k);return e?e.value:undefined};T.name=(g('name')||'').trim()||'My label';T.unit=g('unit')||'mm';const u=T.unit==='in'?25.4:1;T.w=Math.max(10,(+g('w')||50)*u);T.h=Math.max(8,(+g('h')||25)*u);T.cat=g('cat')||'food';T.snap=Math.max(0,+g('snap')||0);T.paper=g('paper');T.gap=+g('gap')||0;T.mode=g('mode');T.dir=+g('dir');T.tear=g('tear');T.dpi=+g('dpi');T.flip=g('flip')==='1';T.shape=g('shape');T.mirror=g('mir')==='1';if(g('mc')!==undefined)T.mirrorCopy=g('mc')==='1';T.rattail=this.geomFor(T.w,T.h)},
 newSheet(){openSheet(`<h3>New label</h3>${this.form(newT())}<button class="btn b w" onclick="LD.create()">Create</button>`)},
 create(){const T=newT();this.read(T);this.T=T;closeAll();this.open()},
 setSheet(){openSheet(`<h3>Label settings</h3>${this.form(this.T)}<button class="btn b w" onclick="LD.setApply()">Apply</button>`)},
 setApply(){this.read(this.T);this.push();closeAll();this.head();this.fit();this.draw()},
 paSheet(){if(!this.T)return;const A=this.getPrintArea(this.T);if(!A.rat)return toast('Print area is only for rat-tail labels');this.push();this._pa={fold:A.fold,tailStart:A.tailStart,top:A.top,bottom:A.bottom};
  const row=(k,label,v,step)=>{const n=v=>String(Math.round(v*10)/10);return `<div class="ldparow"><label>${label}</label><div class="ldpas"><button type="button" onclick="LD.paStep('${k}',-${step})">−</button><input id="pa_${k}" type="number" step="${step}" value="${n(v)}" onchange="LD.paInput('${k}',this.value)"><button type="button" onclick="LD.paStep('${k}',${step})">+</button><small>mm</small></div></div>`};
  openSheet(`<h3>Print area</h3><p class="mut" style="margin:4px 0 10px;font-size:12.5px;line-height:1.45">Adjust the fold, panels, tail and safe margins. The shipped values stay as the default and can be restored.</p><div class="ldpa"><canvas id="ldpac"></canvas></div><div class="ldpaf">${row('fold','Fold position',A.fold,.5)}${row('front','Front panel width',A.front,.5)}${row('back','Back panel width',A.back,.5)}${row('tailStart','Tail start',A.tailStart,.5)}${row('top','Top margin',A.top,.25)}${row('bottom','Bottom margin',A.bottom,.25)}</div><p class="ldpaerr" id="ldpaerr"></p><div class="acts"><button class="btn o" onclick="LD.paReset()">Reset to default</button><button class="btn b" onclick="closeAll()">Done</button></div>`,'bottom');this.paDraw()},
 paSync(){const p=this._pa;if(!p)return;const set=(k,v)=>{const e=$('#pa_'+k);if(e)e.value=String(Math.round(v*10)/10)};set('fold',p.fold);set('front',p.fold);set('back',p.tailStart-p.fold);set('tailStart',p.tailStart);set('top',p.top);set('bottom',p.bottom)},
 paTry(p){const T=this.T,w=+T.w,h=+T.h,e=$('#ldpaerr');let msg='';if(p.fold<1||p.fold>w-1)msg='Fold position must stay inside the label.';else if(p.tailStart<p.fold+1||p.tailStart>w)msg='Tail start must sit between the fold and the right edge.';else if(p.top<0||p.bottom<0||p.top+p.bottom>h-1)msg='Top and bottom margins overlap.';if(e)e.textContent=msg;if(msg)return false;this._pa=p;T.printArea={fold:+p.fold.toFixed(2),front:+p.fold.toFixed(2),back:+(p.tailStart-p.fold).toFixed(2),tailStart:+p.tailStart.toFixed(2),top:+p.top.toFixed(2),bottom:+p.bottom.toFixed(2)};this.paSync();this.draw();this.paDraw();return true},
 paStep(k,d){if(!this._pa)return;const p={...this._pa};if(k==='fold'||k==='front')p.fold=+(p.fold+d).toFixed(2);else if(k==='back')p.tailStart=+(p.tailStart+d).toFixed(2);else if(k==='tailStart')p.tailStart=+(p.tailStart+d).toFixed(2);else p[k]=+((p[k]||0)+d).toFixed(2);this.paTry(p)},
 paInput(k,v){if(!this._pa)return;const n=+v||0,p={...this._pa};if(k==='fold'||k==='front')p.fold=n;else if(k==='back')p.tailStart=+(p.fold+n).toFixed(2);else if(k==='tailStart')p.tailStart=n;else p[k]=n;this.paTry(p)},
 paReset(){this._pa={...this.printAreaDefault(this.T)};this.T.printArea=null;const e=$('#ldpaerr');if(e)e.textContent='';this.paSync();this.draw();this.paDraw();toast('Print area reset to default')},
 paDraw(){const cv=$('#ldpac'),T=this.T;if(!cv||!T)return;const d=window.devicePixelRatio||1,maxW=Math.max(140,Math.min(300,(cv.parentElement&&cv.parentElement.clientWidth||300)-8)),s=Math.min(5,maxW/Math.max(1,T.w)),w=Math.max(1,Math.round(T.w*s)),h=Math.max(1,Math.round(T.h*s));cv.width=Math.round(w*d);cv.height=Math.round(h*d);cv.style.width=w+'px';cv.style.height=h+'px';const c=cv.getContext('2d');c.setTransform(d,0,0,d,0,0);c.fillStyle='#fff';c.fillRect(0,0,w,h);this.render(c,T,s,this.pctx||this.vars,{label:true,grid:false,sel:false,shape:true,unit:1,mc:T.mirrorCopy?'solid':'off'})},
 legendSheet(){openSheet(`<h3>Label legend</h3><p class="mut" style="margin:4px 0 12px;font-size:12.5px">What the marks on this rat-tail label mean.</p><div class="ldleg"><div><i class="ldsw ok"></i><span><b>Print area</b><small>White panels where objects print.</small></span></div><div><i class="ldsw fold"></i><span><b>Fold</b><small>The dashed line between the front and back panels.</small></span></div><div><i class="ldsw tail"></i><span><b>No-print tail</b><small>Grey tail; nothing prints there.</small></span></div></div><button class="btn b w" onclick="closeAll()">Got it</button>`,'bottom')},
 save(){if(!this.T)return;if(this.hook)return this.hook(JSON.parse(JSON.stringify(this.T)));const D=DB.d,i=D.labels.findIndex(x=>x.id===this.T.id),c=JSON.parse(JSON.stringify(this.T));if(!c.cat)c.cat='food';i>=0?D.labels[i]=c:D.labels.push(c);DB.save();toast('Label saved');this.push()},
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
 presets(){if(this._presets)return this._presets;const out=[];JEWEL_SIZES.forEach(([w,h])=>out.push(this.jewelPreset(w,h)));
  out.push(this.garmentPreset(50,50));out.push(this.retailPreset(50,25));out.push(this.shipPreset(100,100));out.push(this.shipPreset(100,150));this._presets=out;return out},
 preset(id){return this.presets().find(p=>p.id===id)},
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
  E.forEach(e=>e.id=uid());return{id:'preset_jewel_'+w+'x'+h,name:'Jewellery Rat-tail '+w+'×'+h+'mm',w,h,cat:'jewellery',isPaid:true,preset:true,mode:'auto',paper:'gap',gap:2,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',rattail:g,els:E}},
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
  E.forEach(e=>e.id=uid());return{id:'preset_garment_50x50',name:'Garment / Apparel MRP 50×50mm',w,h,cat:'garments',isPaid:true,preset:true,mode:'auto',paper:'gap',gap:2,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',els:E}},
 retailPreset(w,h){const E=[{type:'border',x:.4,y:.4,w:w-.8,h:h-.8,sw:.25,r:.4},
  {type:'text',x:1.4,y:1,w:24,h:4,text:'{brand}',fs:2.6,b:1,al:'l',fit:1},
  {type:'text',x:25,y:1,w:w-26.4,h:4,text:'SIZE {size}',fs:2.2,b:1,al:'r',fit:1},
  {type:'text',x:1.4,y:5.2,w:w-2.8,h:7.5,text:'{mrp}',fs:6.4,b:1,al:'l',fit:1},
  {type:'text',x:1.4,y:13.2,w:30,h:3,text:'{article}',fs:1.7,al:'l',fit:1},
  {type:'barcode',x:1.4,y:15.6,w:29,h:8.4,text:'{code}',sym:'code128',show:1,set:'auto',fs:1.6},
  {type:'text',x:31.5,y:16.2,w:w-33,h:3,text:'MRP incl. tax',fs:1.5,al:'r'},
  {type:'text',x:31.5,y:19.6,w:w-33,h:3.4,text:'{ean}',fs:1.6,al:'r',fit:1}];
  E.forEach(e=>e.id=uid());return{id:'preset_retail_50x25',name:'Compact Retail MRP 50×25mm',w,h,cat:'garments',isPaid:true,preset:true,mode:'auto',paper:'gap',gap:2,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',els:E}},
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
  E.forEach(e=>e.id=uid());return{id:'preset_ship_'+w+'x'+h,name:(w===100&&h===100?'E-Commerce Shipping 100×100mm':'E-Commerce Shipping 100×150mm'),w,h,cat:'shipping',isPaid:true,preset:true,mode:'auto',paper:'gap',gap:2,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',els:E}},
 usePreset(id){const t=this.preset(id);if(!t)return;if(!this.pro())return this.paidPreview(id);const c=JSON.parse(JSON.stringify(t));c.id=uid();c.name=t.name+' copy';c.preset=false;c.isPaid=false;DB.d.labels.push(c);DB.save();this.T=c;this.open();toast('Preset added to My labels')},
 printPreset(id){const t=this.preset(id);if(!t)return;if(!this.pro())return this.paidPreview(id);this.T=JSON.parse(JSON.stringify(t));this.printSheet()},
 copyPreset(id){this.usePreset(id)},
 /* ---------- auto-generate designs ---------- */
 autoSheet(){const T=this.T||{},g=this.geomFor(T.w,T.h),cur=g?`${+T.w}x${+T.h}`:'90x12',v=this.sampleVars(),shop=(DB.d.set&&DB.d.set.name)||v.shop;
  openSheet(`<h3>Auto-Generate Designs ✨</h3><p class="mut" style="line-height:1.45;margin-top:-4px">Enter the jewellery details. We create 6 balanced rat-tail layouts sized to print inside the two flaps.</p>
  <label class="lb">Tag size</label><select id="ag_size">${JEWEL_SIZES.map(([w,h])=>`<option value="${w}x${h}" ${cur===`${w}x${h}`?'selected':''}>${w}×${h} mm rat-tail</option>`).join('')}</select>
  <label class="lb">Shop name</label><input id="ag_shop" value="${esc(shop)}">
  <div class="fg"><div><label class="lb">Item</label><input id="ag_item" value="Gold Ring"></div><div><label class="lb">Purity</label><input id="ag_purity" value="22K 916"></div></div>
  <div class="fg"><div><label class="lb">Gross weight</label><input id="ag_gross" value="8.420 g"></div><div><label class="lb">Net weight</label><input id="ag_net" value="7.950 g"></div></div>
  <div class="fg"><div><label class="lb">Price</label><input id="ag_price" value="${esc(v.price)}"></div><div><label class="lb">Barcode / QR value</label><input id="ag_code" value="${esc(v.code)}"></div></div>
  <button class="btn b w" onclick="LD.autoGenerate()">✨ Generate 6 designs</button><div id="agGrid"></div>`)},
 autoGenerate(){const gv=id=>{const e=$('#'+id);return e?String(e.value||'').trim():''},size=gv('ag_size')||'90x12',[w,h]=size.split('x').map(Number),v=this.sampleVars();
  const a={shop:gv('ag_shop')||v.shop,item:gv('ag_item')||v.name,purity:gv('ag_purity')||v.purity,gross:gv('ag_gross')||v.gross,net:gv('ag_net')||v.net,price:gv('ag_price')||v.price,code:gv('ag_code')||v.code};
  this._auto={w,h,v:a,list:this.autoDesigns(w,h,a)};const grid=$('#agGrid');if(!grid)return;
  grid.innerHTML=`<div class="agt">Pick one <span>${w}×${h} mm • 6 layouts</span></div><div class="agrid">`+this._auto.list.map((d,i)=>`<div class="acard"><div class="athumb"><canvas id="agc_${i}"></canvas></div><b>${esc(d.name)}</b><small>${w}×${h} mm • Rat-tail</small><div class="acts"><button class="btn o sm" onclick="LD.autoPick(${i},0)">Use</button><button class="btn b sm" onclick="LD.autoPick(${i},1)">${I('printer',15)} Print</button></div></div>`).join('')+`</div>`;
  setTimeout(()=>this.autoThumbs(),30)},
 autoT(a,i){const d=a.list[i],g=this.geomFor(a.w,a.h);return{id:'auto_'+Date.now()+'_'+i,name:d.name,w:a.w,h:a.h,cat:'jewellery',rattail:g,isPaid:false,preset:false,mode:'auto',paper:'gap',gap:2,dir:0,tear:'off',dpi:203,unit:'mm',snap:1,shape:'rect',els:JSON.parse(JSON.stringify(d.els))}},
 async autoThumbs(){const a=this._auto;if(!a)return;for(let i=0;i<a.list.length;i++){const cv=$('#agc_'+i);if(!cv)continue;try{const b=await this.bitmap(this.autoT(a,i),a.v,140);cv.width=b.width;cv.height=b.height;cv.style.width='100%';cv.style.height='auto';cv.getContext('2d').drawImage(b,0,0)}catch(e){}}},
 autoPick(i,print){const a=this._auto;if(!a||!a.list[i])return;const T=this.autoT(a,i);T.id=uid();T.name=`${a.list[i].name} ${a.w}×${a.h}`;DB.d.labels.push(T);DB.save();this.T=T;closeAll();this.open();toast('Design added to My labels');if(print)setTimeout(()=>{if(this.T&&!$('#prv'))this.printSheet()},160)},
 autoDesigns(w,h,v){const g=this.geomFor(w,h)||{printW:w,fold:w/2,tail:0},F=g.printW/2,P=Math.max(.28,h*.035),ih=h-P*2,inner=Math.max(4,F-P*1.7),fs=Math.max(1,h*.16),sm=Math.max(.82,h*.108),lx=F/2-inner/2,rx=F+(F-inner)/2,r=n=>+n.toFixed(2);
  const tx=(x,y,ww,hh,t,f,o={})=>({type:'text',x:r(x),y:r(y),w:r(ww),h:r(hh),text:String(t??''),fs:r(f),b:1,al:'c',fit:1,...o}),bd=(x,y,ww,hh)=>({type:'border',x:r(x),y:r(y),w:r(ww),h:r(hh),sw:.2,r:.3}),ln=(x,y,ww,hh,sw=.14,dash=1)=>({type:'line',x:r(x),y:r(y),w:r(ww),h:r(hh),sw,dash}),bc=(x,y,ww,hh,show=0)=>({type:'barcode',x:r(x),y:r(y),w:r(ww),h:r(hh),text:v.code,sym:'code128',show,set:'auto',fs:r(sm)}),qr=(x,y,z)=>({type:'qr',x:r(x),y:r(y),w:r(z),h:r(z),text:v.code});
  const shop=v.shop,item=v.item,purity=v.purity,price=v.price,gross=v.gross,net=v.net,code=v.code,bl=()=>[bd(P*.35,P*.35,F-P*.7,ih),bd(F+P*.35,P*.35,F-P*.7,ih)],out=[];
  out.push({name:'Classic Duo',els:[...bl(),tx(lx,P+ih*.03,inner,ih*.21,shop,fs*.84),ln(F/2-inner*.42,P+ih*.27,inner*.84,.15),tx(lx,P+ih*.3,inner,ih*.23,purity,fs*1.04),tx(lx,P+ih*.55,inner,ih*.18,'HUID '+code,sm*.86),tx(lx,P+ih*.73,inner,ih*.25,'G '+gross+'\nN '+net,sm*.84),tx(rx,P+ih*.02,inner,ih*.22,item,fs*.8),tx(rx,P+ih*.25,inner,ih*.27,price,fs*1.06),bc(rx,P+ih*.55,inner,ih*.23,0),tx(rx,P+ih*.8,inner,ih*.18,code,sm*.78,{b:0})]});
  out.push({name:'Price First',els:[...bl(),tx(lx,P+ih*.08,inner,ih*.22,shop,fs*.8),tx(lx,P+ih*.33,inner,ih*.32,price,fs*1.24),tx(lx,P+ih*.68,inner,ih*.26,item,sm*.94),tx(rx,P+ih*.04,inner,ih*.18,'JEWELLERY',sm*.78,{b:0}),tx(rx,P+ih*.25,inner,ih*.24,purity,fs*.94),tx(rx,P+ih*.52,inner,ih*.18,'Gross '+gross,sm*.76),tx(rx,P+ih*.7,inner,ih*.18,'Net '+net,sm*.76),tx(rx,P+ih*.88,inner,ih*.1,code,sm*.64,{b:0})]});
  out.push({name:'Barcode Focus',els:[...bl(),tx(lx,P+ih*.04,inner,ih*.22,shop,fs*.82),tx(lx,P+ih*.28,inner,ih*.24,item,sm*.9),tx(lx,P+ih*.54,inner,ih*.2,purity,fs*.9),tx(lx,P+ih*.76,inner,ih*.2,'G '+gross+'  N '+net,sm*.7),tx(rx,P+ih*.03,inner,ih*.2,price,fs*1.02),bc(rx,P+ih*.3,inner,ih*.44,0),tx(rx,P+ih*.8,inner,ih*.16,code,sm*.8,{b:0})]});
  out.push({name:'Minimal Line',els:[tx(lx,P+ih*.04,inner,ih*.18,shop.toUpperCase(),sm*.8),ln(lx,P+ih*.25,inner,.15),tx(lx,P+ih*.3,inner,ih*.26,purity,fs*1.1),tx(lx,P+ih*.6,inner,ih*.18,'W '+gross,sm*.82,{b:0}),tx(lx,P+ih*.78,inner,ih*.16,'N '+net,sm*.76,{b:0}),tx(rx,P+ih*.04,inner,ih*.2,item,sm*.9),tx(rx,P+ih*.26,inner,ih*.34,price,fs*1.3),ln(rx,P+ih*.64,inner,.15),tx(rx,P+ih*.7,inner,ih*.18,code,sm*.8,{b:0})]});
  const z=Math.min(F*.46,ih*.4);
  out.push({name:'Boutique QR',els:[...bl(),qr(F/2-z/2,P+ih*.02,z),tx(lx,P+ih*.46,inner,ih*.2,shop,fs*.86),tx(lx,P+ih*.68,inner,ih*.18,purity,sm*.86),tx(lx,P+ih*.86,inner,ih*.12,'G '+gross,sm*.7,{b:0}),tx(rx,P+ih*.03,inner,ih*.22,item,fs*.82),tx(rx,P+ih*.3,inner,ih*.28,price,fs*1.12),ln(rx,P+ih*.62,inner,.15),tx(rx,P+ih*.68,inner,ih*.14,'N '+net,sm*.72,{b:0}),tx(rx,P+ih*.82,inner,ih*.14,code,sm*.68,{b:0})]});
  out.push({name:'Compact All',els:[...bl(),tx(lx,P+ih*.03,inner,ih*.19,shop,fs*.8),tx(lx,P+ih*.24,inner,ih*.19,item,sm*.86),tx(lx,P+ih*.45,inner,ih*.19,purity,sm*.8),tx(lx,P+ih*.66,inner,ih*.28,'G '+gross+'\nN '+net,sm*.72),tx(rx,P+ih*.04,inner,ih*.28,price,fs*1.18),bc(rx,P+ih*.4,inner,ih*.3,0),tx(rx,P+ih*.76,inner,ih*.2,code,sm*.78,{b:0})]});
  return out},
 /* ---------- library UI ---------- */
 catChips(){return `<div class="ldchips ldcats"><button class="${this.filterCat==='all'?'on':''}" onclick="LD.setFilter('all')">All</button>${CATS.map(c=>`<button class="${this.filterCat===c.id?'on':''}" style="--cc:${c.color}" onclick="LD.setFilter('${c.id}')"><i class="catdot"></i>${c.name}</button>`).join('')}</div>`},
 setFilter(id){this.filterCat=id;render()},
 card(t,paid,preset){const c=this.catInfo(t.cat),lock=paid&&!this.pro();return `<div class="card kc lcard2" style="--cc:${c.color}"><div class="lthumb"><img data-${preset?'pid':'lid'}="${t.id}" alt=""></div><div class="lmeta"><div class="lcat"><i class="catdot"></i>${c.name}</div><b>${esc(t.name)}</b><small>${t.w}×${t.h}mm • ${t.els.length} items${t.rattail?' • Rat-tail':''}${paid?' • <span class="paidtag">PRO</span>':''}</small></div><div class="lacts">${preset?`<button class="btn ${lock?'o':'b'} sm" onclick="LD.${lock?'paidPreview':(t.preset?'usePreset':'open')}('${t.id}')">${lock?I('lock',15)+' Preview':'Use'}</button><button class="btn o sm" onclick="LD.printPreset('${t.id}')">${I('printer',15)}</button>`:`<button class="btn b sm" onclick="LD.open('${t.id}')">Edit</button><button class="btn o sm" onclick="LD.dup('${t.id}')">Copy</button><button class="btn o sm danger" onclick="LD.rm('${t.id}')">Delete</button>`}</div></div>`},
 /* ---------- printing ---------- */
 srcVars(id){const p=DB.d.prods.find(x=>x.id===id),d=new Date(),v={...this.sampleVars()};if(p)Object.assign(v,{name:p.name,price:inr(p.price),mrp:inr(p.price),code:p.bc||'',ean:p.bc||'',cat:p.cat||'',date:d.toLocaleDateString('en-IN'),time:d.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}),shop:DB.d.set.name||v.shop});return v},
 printSheet(){const T=this.T;if(!T)return;if(!T.els.length)return toast('Add something to the label first');this.pctx=this.freshCtx();this.printVars='';const P=DB.d.prods,inputs=this.inputEls(),lists=this.listEls(),reads=this.readEls(),batch=this.dbBatchEl(),rows=batch?this.dataRows(batch.src):[];
  const inp=inputs.map(e=>`<div class="full"><label class="lb">${esc((e.src&&e.src.label)||'Enter value')}</label><input id="pcin_${e.id}" value="${esc((e.src&&e.src.def)||e.text||'')}" ${e.src&&e.src.min?`minlength="${e.src.min}"`:''} ${e.src&&e.src.max?`maxlength="${e.src.max}"`:''} oninput="LD.pctx.inputs['${e.id}']=this.value;LD.prev()"></div>`).join('');
  const lst=lists.map(e=>`<div class="full"><label class="lb">Pick value</label><select onchange="LD.pctx.lists['${e.id}']=this.value;LD.prev()">${((e.src&&e.src.items)||[]).map(x=>`<option value="${esc(x)}" ${((e.src&&e.src.def)===x)?'selected':''}>${esc(x)}</option>`).join('')}</select></div>`).join('');
  const rd=reads.map(e=>`<button class="btn o w" onclick="LD.readScan('${e.id}')">${I('scan',18)} ${esc((e.src&&e.src.prompt)||'Scan code')}</button>`).join('');
  openSheet(`<h3>Print label</h3><label class="lb">Fill with item</label><select id="pr_item" onchange="LD.printVars=this.value;LD.prev()"><option value="">Sample values</option>${P.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select>
  <label class="lb">Copies</label><div class="row"><input id="pr_n" type="number" min="1" value="1" style="margin:0"><button class="btn o sm" onclick="const p=DB.d.prods.find(x=>x.id===$('#pr_item').value);$('#pr_n').value=Math.max(1,p?p.stock:1)">= stock</button></div>
  ${inp?`<div class="panel card" style="padding:12px;margin:10px 0"><b style="font-size:13px">Input form</b><p class="muted" style="font-size:12px;margin:2px 0 8px">Asked before printing, with min / max length.</p>${inp}</div>`:''}
  ${lst?`<div class="panel card" style="padding:12px;margin:10px 0"><b style="font-size:13px">Pick from list</b>${lst}</div>`:''}
  ${rd?`<div class="panel card" style="padding:12px;margin:10px 0"><b style="font-size:13px">Read &amp; print</b>${rd}</div>`:''}
  ${batch?`<div class="panel card" style="padding:12px;margin:10px 0"><b style="font-size:13px">Database / Excel</b><p class="muted" style="font-size:12px;margin:2px 0 8px">${rows.length} row(s) from ${esc(batch.src.source||'products')}</p><label class="chk"><input id="pr_batch" type="checkbox" checked> Print all rows (batch)</label></div>`:''}
  <label class="lb" style="margin-top:12px">Preview</label><div class="lprev"><canvas id="prv" style="max-width:100%;background:#fff;box-shadow:0 2px 10px rgba(0,0,0,.25)"></canvas></div><p class="muted" style="font-size:12px">Mode: ${({auto:'ESC/POS image',tsc:'TSC (TSPL)',zpl:'ZPL'})[T.mode]} • ${T.w}×${T.h}mm • ${typeof LabelPrint!=='undefined'?LabelPrint.profile().lpDpi:T.dpi} dpi</p>${T.mode==='auto'&&T.w*8>Paper.dots()?`<p class="danger" style="font-size:12.5px">Label is wider than your printer paper (${Math.floor(Paper.dots()/8)}mm). It will be scaled down.</p>`:''}
  ${typeof LabelPrint!=='undefined'?(()=>{const lp=LabelPrint.profile(),lc=LabelPrint.cal(T),ln=(LP_LANGS.find(x=>x[0]===LabelPrint.lang(T))||LP_LANGS[0])[1];return `<div class="lpstrip"><div><small>Printer profile</small><b>${esc(ln)} • ${lp.lpDpi} dpi • ${lp.lpSpeed} speed • ${lp.lpDensity} density</b></div><button class="btn o sm" onclick="LabelPrint.autoCalibrate()">${I('zap',15)} 1-Tap Calibrate</button></div>
  <div class="lpstrip"><div><small>Saved alignment • ${T.w}×${T.h} mm</small><b>X ${lc.x} mm • Y ${lc.y} mm • Gap ${lc.gap} mm</b></div><button class="btn o sm" onclick="LabelPrint.wizard()">${I('sliders',15)} Align</button></div>`})():''}
  <div class="acts"><button class="btn b" onclick="LD.doPrint(0)">${I('printer',18)} Print to printer</button><button class="btn o" onclick="LD.doPrint(1)">System print</button><button class="btn o" onclick="go('printqueue')">${I('printer',16)} Queue</button></div>`);this.prev()},
 async prev(){const T=this.T;if(!T)return;const ctx={...this.pctx,vars:this.srcVars(this.printVars||''),now:new Date()};await this.prep(T,ctx);const cv=$('#prv');if(!cv)return;const s=Math.min(5,300/T.w);cv.width=Math.max(1,Math.round(T.w*s));cv.height=Math.max(1,Math.round(T.h*s));this.paint(cv.getContext('2d'),T,s,ctx,false)},
 readScan(id){openScanner(code=>{closeAll();const e=this.el(id);if(e&&e.src)e.src.def=code;this.printSheet();this.pctx.scanned=code;this.prev();setTimeout(()=>{if(e&&e.src&&e.src.instant)this.doPrint(0)},80)})},
 validateInputs(){for(const e of this.inputEls()){const s=e.src||{},el=$('#pcin_'+e.id),v=el?el.value:'';if(s.min!==null&&s.min!==undefined&&s.min!==''&&v.length<+s.min)return toast(`Enter at least ${s.min} characters for “${s.label||'value'}”`),false;if(s.max!==null&&s.max!==undefined&&s.max!==''&&v.length>+s.max)return toast(`Maximum ${s.max} characters for “${s.label||'value'}”`),false}return true},
 async bitmap(T,v,dpi){await this.prep(T,v);const dm=(dpi||T.dpi||203)/25.4,W=Math.max(1,Math.round(T.w*dm)),H=Math.max(1,Math.round(T.h*dm)),b=document.createElement('canvas');b.width=W;b.height=H;const bc=b.getContext('2d');
  if(T.mirror){bc.translate(W,0);bc.scale(-1,1)}this.paint(bc,T,dm,v,false);const sw=T.dir===90||T.dir===270,f=document.createElement('canvas');f.width=sw?H:W;f.height=sw?W:H;const c=f.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,f.width,f.height);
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
 async doPrint(sys){const T=this.T;if(!T||!T.els.length)return toast('Add something to the label first');if(!this.validateInputs())return;
  const batchEl=this.dbBatchEl(),batch=batchEl&&$('#pr_batch')&&$('#pr_batch').checked,baseVars=this.srcVars(this.printVars||''),n=Math.max(1,+((($('#pr_n')||{}).value))||1),jobs=[],dpi=LabelPrint.profile().lpDpi;
  if(batch){const rows=this.dataRows(batchEl.src);if(!rows.length)return toast('No rows to print');rows.forEach(row=>jobs.push({row,copies:1}))}else jobs.push({row:null,copies:n});
  const cvs=[];for(const job of jobs)for(let i=0;i<job.copies;i++){const ctx={...this.pctx,vars:{...baseVars},row:job.row,copy:i,now:new Date(),counters:{}};this.advanceCounters(ctx);await this.prep(T,ctx);cvs.push(await this.bitmap(T,ctx,dpi))}
  if(sys||(Native.on?!Native.has():DB.d.set.conn==='browser')){try{this.sysPrintList(T,cvs);closeAll();toast(cvs.length+' label(s) sent to system print');return}catch(e){return toast('Print failed: '+(e.message||e))}}
  try{const parts=cvs.map(cv=>LabelPrint.bytes(T,this.bits(this.fitCv(cv)),1)),len=parts.reduce((s,p)=>s+p.length,0),all=new Uint8Array(len);let o=0;parts.forEach(p=>{all.set(p,o);o+=p.length});
   PrintQueue.enqueue({name:T.name||'Label',copies:cvs.length,bytes:all,meta:{label:T.name,w:T.w,h:T.h,lang:LabelPrint.lang(T)}});closeAll();toast(cvs.length+' label(s) added to print queue')}
  catch(e){toast('Printer problem ('+(e.message||e)+') — opening system print');try{this.sysPrintList(T,cvs);closeAll()}catch(x){}}}
};

/* generic property schema */
const SCH={
 text:[['text','Text','area'],['fs','Font size (mm)','num'],['font','Font','sel',{sans:'Sans',serif:'Serif',mono:'Mono'}],['b','Bold','tog'],['i','Italic','tog'],['u','Underline','tog'],['al','Align','sel',{l:'Left',c:'Center',r:'Right'}],['inv','White on black','tog'],['fit','Auto-fit to box','tog']],
 barcode:[['text','Value','txt'],['sym','Symbology','sel',SYMOPTS],['set','Code 128 set','sel',{auto:'Auto',A:'A',B:'B',C:'C'}],['show','Show text under bars','tog'],['bearer','Bearer bars (ITF-14)','tog'],['fs','Text size (mm)','num']],
 qr:[['text','Value','txt']],
 shape:[['kind','Shape','sel',{rect:'Rectangle',round:'Rounded',ellipse:'Ellipse'}],['sw','Line width (mm)','num'],['fill','Filled','tog']],
 line:[['sw','Thickness (mm)','num'],['dash','Dashed','tog']],icon:[['g','Icon','icons']],image:[['src','Picture','img']],
 time:[['fmt','Format','sel',Object.fromEntries(DTFMT)],['fs','Font size (mm)','num'],['b','Bold','tog'],['al','Align','sel',{l:'Left',c:'Center',r:'Right'}]],
 border:[['sw','Line width (mm)','num'],['r','Corner radius (mm)','num']],
 table:[['rows','Rows (tab or comma separated)','rows'],['fs','Font size (mm)','num'],['header','Bold first row','tog'],['grid','Show grid lines','tog'],['al','Align','sel',{l:'Left',c:'Center',r:'Right'}],['sw','Line width (mm)','num']]
};
const COMMON=[['x','X (mm)','num'],['y','Y (mm)','num'],['w','Width (mm)','num'],['h','Height (mm)','num'],['rot','Rotate','sel',{0:'0°',90:'90°',180:'180°',270:'270°'}]];

/* labels page */
V.labels=()=>{const pro=LD.pro(),L=DB.d.labels||[],cat=LD.filterCat||'all',browse=LD.land==='browse',CC={all:'var(--b)',jewellery:'var(--gold)',garments:'var(--b)',shipping:'var(--ok)',custom:'var(--mut)'};
 const land=`<div class="landgrid"><div class="landcard" onclick="LD.newSheet()"><div class="lic">${I('plus',28)}</div><b>+ Create Blank Label</b><small>Start from a precision mm canvas. Add text, barcode, QR, table, pictures and print on any thermal printer.</small><span class="lgo">Start designing ${I('right',16)}</span></div><div class="landcard pro" onclick="LD.browse('all')"><div class="lic">${I('crown',28)}</div><b>Browse Pro Templates</b><small>Jewellery rat-tail tags, MRP / garments, shipping and admin-shared designs.</small><span class="lgo">Browse library ${I('right',16)}</span></div></div>`;
 const auto=`<div class="panel card ldauth"><div class="row"><div><b>Auto-Generate Designs ✨</b><div class="muted" style="font-size:13px;margin-top:2px">Enter shop, item, purity, weight, price and barcode — get 6 balanced jewellery layouts.</div></div><button class="btn b sm" onclick="LD.autoSheet()">Generate</button></div></div>`;
 if(!browse)return `<div class="pagehead"><div><h1>Pro Label Studio</h1><p>Precision labels • jewellery rat-tail tags • barcodes</p></div><span class="pill ${pro?'ok':'low'}">${pro?'Pro templates ON':'Free plan'}</span></div>${land}${auto}
  <div class="agt">My labels <span>${L.length}</span></div><div class="lgrid">${L.map(t=>LD.card(t,false,false)).join('')||'<div class="emptybox">No custom labels yet. Tap “+ Create Blank Label” to start.</div>'}</div>
  <div class="panel card" style="margin-top:16px"><div class="row"><div><b>Item stock labels</b><div class="muted" style="font-size:13px;margin-top:2px">Quick barcode / QR labels for your items</div></div><button class="btn o sm" onclick="Label.open()">Open</button></div></div>`;
 const chips=LAND_CATS.map(c=>`<button class="${cat===c.id?'on':''}" style="--cc:${CC[c.id]||'var(--b)'}" onclick="LD.browse('${c.id}')">${c.id==='all'?'':`<i class="catdot"></i>`}${c.name}</button>`).join('');
 const P=(LD.presets()||[]).filter(t=>cat==='all'||t.cat===cat),M=L.filter(t=>cat==='all'||cat==='custom'||(t.cat||'food')===cat),title=cat==='all'?'All Pro Templates':(LAND_CATS.find(c=>c.id===cat)||{name:'Templates'}).name;
 return `<div class="pagehead"><div><button class="btn o sm" onclick="LD.land='home';render()">${I('back',15)} Studio</button><h1 style="margin-top:8px">Browse Pro Templates</h1><p>Rat-tail jewellery tags • MRP / garments • shipping • custom</p></div><span class="pill ${pro?'ok':'low'}">${pro?'Pro templates ON':'Free plan'}</span></div>
  <div class="ldchips ldcats">${chips}</div>
  ${cat!=='custom'?`<div class="agt">${esc(title)} <span>${P.length}</span></div><div class="lgrid">${P.map(t=>LD.card(t,true,true)).join('')||'<div class="emptybox">No presets in this category.</div>'}</div>`:''}
  ${cat!=='jewellery'&&cat!=='garments'&&cat!=='shipping'?`<div class="agt">My designs <span>${M.length}</span></div><div class="lgrid">${M.map(t=>LD.card(t,false,false)).join('')||'<div class="emptybox">No custom designs yet. Create a blank label or auto-generate one.</div>'}</div>`:''}
  <div id="ltpl"></div>${auto}`};

LD.browse=cat=>{LD.land='browse';LD.filterCat=cat||'all';render()};

AFTER.labels=async()=>{if(typeof LT!=='undefined')LT.paint();
 for(const t of LD.presets()){const im=document.querySelector(`[data-pid="${t.id}"]`);if(!im)continue;try{im.src=(await LD.bitmap(t,LD.sampleVars(),100)).toDataURL('image/png')}catch(e){}}
 for(const t of DB.d.labels){const im=document.querySelector(`[data-lid="${t.id}"]`);if(!im)continue;try{im.src=(await LD.bitmap(t,LD.sampleVars(),100)).toDataURL('image/png')}catch(e){}}};

LD.dup=id=>{const t=JSON.parse(JSON.stringify(DB.d.labels.find(x=>x.id===id)));if(!t)return;t.id=uid();t.name+=' copy';DB.d.labels.push(t);DB.save();render()};
LD.rm=id=>Dlg.confirm('Delete this label design?',()=>{DB.d.labels=DB.d.labels.filter(x=>x.id!==id);DB.save();closeAll();render()},{yes:'Delete',danger:1});

/* ready-made templates the owner shares from the Admin dashboard */
const LT={list:(()=>{try{return JSON.parse(localStorage.getItem('mx_ltpl')||'[]')}catch(e){return[]}})(),
 async load(){if(typeof Cloud==='undefined'||!Cloud.on||!navigator.onLine)return;try{const a=await Cloud.db.collection('labelTemplates').where('assign','==','all').get(),b=await Cloud.db.collection('labelTemplates').where('users','array-contains',Cloud.user.uid).get(),m={};[...a.docs,...b.docs].forEach(d=>m[d.id]={id:d.id,...d.data()});this.list=Object.values(m);localStorage.setItem('mx_ltpl',JSON.stringify(this.list))}catch(e){console.warn(e)}},
 async paint(){const el=$('#ltpl');if(!el)return;await this.load();const cat=LD.filterCat||'all',list=(this.list||[]).filter(t=>cat==='all'||(cat==='custom'?!['jewellery','garments','shipping'].includes(t.cat):t.cat===cat));if(!list.length){el.innerHTML='';return}
  el.innerHTML=`<div class="agt">Admin Shared Template Store <span>${list.length}</span></div><div class="lgrid">`+list.map(t=>{const lock=t.isPaid&&!LD.pro();return `<div class="card kc lcard2" style="--cc:${t.isPaid?'var(--gold)':'var(--ok)'}"><div class="lthumb"><img data-tid="${t.id}" alt=""></div><div class="lmeta"><div class="lcat"><i class="catdot"></i>Admin ${t.isPaid?'<span class="paidtag">PRO</span>':'<span class="freetag">FREE</span>'}</div><b>${esc(t.name)}</b><small>${t.w}×${t.h}mm${t.cat?' • '+esc(t.cat):''}${t.rattail?' • Rat-tail':''}</small></div><div class="lacts"><button class="btn ${lock?'b':'o'} sm" onclick="${lock?`LT.preview('${t.id}')`:`LT.print('${t.id}')`}">${lock?I('lock',15)+' Preview &amp; Unlock':I('printer',15)+' Print'}</button><button class="btn o sm" onclick="${lock?`LT.preview('${t.id}')`:`LT.copy('${t.id}')`}">${lock?'Unlock':'Use as my design'}</button></div></div>`}).join('')+`</div>`;
  for(const t of list){const im=document.querySelector(`[data-tid="${t.id}"]`);if(!im)continue;try{im.src=(await LD.bitmap(t,LD.sampleVars(),100)).toDataURL('image/png')}catch(e){}}},
 preview(id){const t=this.list.find(x=>x.id===id);if(!t)return;LD.upgradeSheet(t)},
 print(id){const t=this.list.find(x=>x.id===id);if(!t)return;if(t.isPaid&&!LD.pro())return LD.upgradeSheet(t);LD.T=JSON.parse(JSON.stringify(t));LD.printSheet()},
 copy(id){const t=JSON.parse(JSON.stringify(this.list.find(x=>x.id===id)));if(!t)return;if(t.isPaid&&!LD.pro())return LD.upgradeSheet(t);t.id=uid();t.name=(t.name||'Label')+' copy';t.isPaid=false;t.preset=false;delete t.assign;delete t.users;DB.d.labels.push(t);DB.save();toast('Added to My labels');render()}};

/* BARCODE & QR SUITE: native Code128 A/B/C, GS1-128, EAN-13/8, Code39/Extended, Codabar,
   ITF-14 (bearer bars), QR + DataMatrix/PDF417 via cached bwip-js, with offline fallbacks.
   Also keeps the quick stock-label flow and camera / keyboard scanners. */
const LIBS={},QRLIB='https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js',ZXLIB='https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js',BWIPLIB='https://cdn.jsdelivr.net/npm/bwip-js@4.4.0/dist/bwip-js-min.js',XLSXLIB='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
function loadLib(u){return LIBS[u]||(LIBS[u]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{delete LIBS[u];toast('Internet is needed once to load this feature');no(new Error('lib'))};document.head.appendChild(s)}))}
const C128=['212222','222122','222221','121223','121322','131222','122213','122312','132212','221213','221312','231212','112232','122132','122231','113222','123122','123221','223211','221132','221231','213212','223112','312131','311222','321122','321221','312212','322112','322211','212123','212321','232121','111323','131123','131321','112313','132113','132311','211313','231113','231311','112133','112331','132131','113123','113321','133121','313121','211331','231131','213113','213311','213131','311123','311321','331121','312113','312311','332111','314111','221411','431111','111224','111422','121124','121421','141122','141221','112214','112412','122114','122411','142112','142211','241211','221114','413111','241112','134111','111242','121142','121241','114212','124112','124211','411212','421112','421211','212141','214121','412121','111143','111341','131141','114113','114311','411113','411311','113141','114131','311141','411131','211412','211214','211232','2331112'];
/* EAN / UPC tables */
const EAN_L=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'],
 EAN_G=['0100111','0110011','0011011','0100001','0011101','0111001','0000101','0010001','0001001','0010111'],
 EAN_R=['1110010','1100110','1101100','1000010','1011100','1001110','1010000','1000100','1001000','1110100'],
 EAN_P=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
/* Code 39 / Extended */
const C39A='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%',C39E=[0x034,0x121,0x061,0x160,0x031,0x130,0x070,0x025,0x124,0x064,0x109,0x049,0x148,0x019,0x118,0x058,0x00D,0x10C,0x04C,0x01C,0x103,0x043,0x142,0x013,0x112,0x052,0x007,0x106,0x046,0x016,0x181,0x0C1,0x1C0,0x091,0x190,0x0D0,0x085,0x184,0x0C4,0x0A8,0x0A2,0x08A,0x02A],C39STAR=0x15A;
/* Codabar */
const COD_A='0123456789-$:/.+ABCD',COD_E=[0x003,0x006,0x009,0x060,0x012,0x042,0x021,0x024,0x030,0x048,0x00C,0x018,0x045,0x051,0x054,0x015,0x01A,0x029,0x00B,0x00E];
/* Interleaved 2 of 5 */
const ITF_P=['00110','10001','01001','11000','00101','10100','01100','00011','10010','01010'];
const SYMS=[['code128','Code 128 (A/B/C)'],['gs1-128','GS1-128 (Application Identifiers)'],['ean13','EAN-13'],['ean8','EAN-8'],['code39','Code 39'],['code39ext','Code 39 Extended'],['codabar','Codabar'],['itf14','ITF-14 (bearer bars)'],['qr','QR Code'],['datamatrix','DataMatrix'],['pdf417','PDF417']];
const AI_FIX={'00':18,'01':14,'02':14,'11':6,'12':6,'13':6,'15':6,'16':6,'17':6,'20':2,'3100':6,'3101':6,'3102':6,'3103':6,'3104':6,'3105':6,'3200':6,'3201':6,'3202':6,'3203':6,'3204':6,'3205':6};
const AI_VAR={'10':1,'21':1,'22':1,'30':1,'37':1,'400':1,'410':1,'412':1,'7003':1};
const code39Map=(()=>{const m={};for(let i=0;i<128;i++){
 if(i===0)m[i]='%U';else if(i<27)m[i]='$'+String.fromCharCode(64+i);else if(i<32)m[i]='%'+String.fromCharCode(64+i-26);
 else if(i===32)m[i]=' ';else if(i===36||i===43||i===47||i===37)m[i]=String.fromCharCode(i);
 else if(i>32&&i<45)m[i]='/'+String.fromCharCode(64+i-32);else if(i===45)m[i]='-';else if(i===46)m[i]='.';
 else if(i>47&&i<58)m[i]=String.fromCharCode(i);else if(i===58)m[i]='/Z';else if(i>58&&i<64)m[i]='%'+String.fromCharCode(64+i-58);
 else if(i===64)m[i]='%V';else if(i>64&&i<91)m[i]=String.fromCharCode(i);else if(i>90&&i<96)m[i]='%'+String.fromCharCode(64+i-90);
 else if(i===96)m[i]='%W';else if(i>96&&i<123)m[i]='+'+String.fromCharCode(64+i-96);else m[i]='%'+String.fromCharCode(64+i-122);
 }return m})();

const Barcode={
 gen(){return 'BL'+String(Math.floor(Math.random()*1e8)).padStart(8,'0')},
 is2D(sym){return ['qr','datamatrix','pdf417'].includes(String(sym||'').toLowerCase())},
 syms:SYMS,
 /* ---------- Code 128 ---------- */
 c128Codes(txt,opt={}){const data=String(txt),set=opt.set||'auto';let mode=set;
  if(mode==='auto')mode=(/^\d+$/.test(data)&&data.length>=4&&data.length%2===0)?'C':'B';
  const codes=[mode==='A'?103:mode==='C'?105:104];if(opt.gs1)codes.push(102);
  if(mode==='C'){let d=data;if(d.length%2)d='0'+d;for(let i=0;i<d.length;i+=2)codes.push(Math.min(99,+d.slice(i,i+2)))}
  else if(mode==='A'){for(const ch of data){const c=ch.charCodeAt(0);codes.push(c<32?c+64:Math.max(0,Math.min(95,c-32)))}}
  else{for(const ch of data){const c=ch.charCodeAt(0);codes.push(c>=32&&c<=127?c-32:0)}}
  let sum=codes[0];codes.slice(1).forEach((v,i)=>sum+=v*(i+1));codes.push(sum%103,106);return codes},
 c128Bars(txt,opt={}){return this.codesToBars(this.c128Codes(txt,opt))},
 codesToBars(codes){const out=[];codes.forEach(v=>{const p=C128[Math.max(0,Math.min(106,v))]||C128[0];for(let i=0;i<p.length;i++)out.push([i%2===0,+p[i]])});return out},
 /* ---------- GS1-128 ---------- */
 gs1Parse(str){const s=String(str||'').trim(),out=[];if(!s)return out;
  if(/\(\d+\)/.test(s)){const re=/\((\d+)\)([^()]*)/g;let m;while((m=re.exec(s)))out.push({ai:m[1],val:m[2].trim()});return out}
  let i=0;while(i<s.length){let ai=s.slice(i,i+4);if(!AI_FIX[ai]&&!AI_VAR[ai])ai=s.slice(i,i+2);const len=AI_FIX[ai]||AI_VAR[ai];if(!len)break;
   const val=s.slice(i+ai.length,i+ai.length+(len===1?Math.max(1,s.length-i-ai.length):len));out.push({ai,val});i+=ai.length+val.length}return out},
 gs1Codes(str){const parts=this.gs1Parse(str),codes=[104];if(!parts.length){return this.c128Codes(str,{set:'B',gs1:true})}
  codes.push(102);parts.forEach(p=>{const t=p.ai+p.val;for(const ch of t){const c=ch.charCodeAt(0);codes.push(c>=32&&c<=127?c-32:0)}if(AI_VAR[p.ai]||(p.ai.length===4&&p.ai.slice(0,3)==='310'))codes.push(102)});
  if(codes[codes.length-1]===102)codes.pop();let sum=codes[0];codes.slice(1).forEach((v,i)=>sum+=v*(i+1));codes.push(sum%103,106);return codes},
 gs1Human(str){return this.gs1Parse(str).map(p=>`(${p.ai})${p.val}`).join(' ')},
 /* ---------- EAN ---------- */
 ean13(txt){let d=String(txt||'').replace(/\D/g,'');if(d.length===12){let s=0;for(let i=0;i<12;i++)s+=(+d[i])*(i%2?3:1);d+=String((10-s%10)%10)}else if(d.length!==13){d=(d+'0'.repeat(13)).slice(0,13)}
  const par=EAN_P[+d[0]];let bits='101';for(let i=1;i<=6;i++){const n=+d[i];bits+=par[i-1]==='L'?EAN_L[n]:EAN_G[n]}bits+='01010';for(let i=7;i<13;i++)bits+=EAN_R[+d[i]];bits+='101';return{bits,text:d}},
 ean8(txt){let d=String(txt||'').replace(/\D/g,'');if(d.length===7){let s=0;for(let i=0;i<7;i++)s+=(+d[i])*(i%2?3:1);d+=String((10-s%10)%10)}else if(d.length!==8){d=(d+'0'.repeat(8)).slice(0,8)}
  let bits='101';for(let i=0;i<4;i++)bits+=EAN_L[+d[i]];bits+='01010';for(let i=4;i<8;i++)bits+=EAN_R[+d[i]];bits+='101';return{bits,text:d}},
 /* ---------- Code 39 / Extended ---------- */
 code39(txt,opt={}){let s=String(txt||'');if(opt.extended){let o='';for(const ch of s){const c=ch.charCodeAt(0);o+=(code39Map[c]!==undefined?code39Map[c]:ch)}s=o}
  s=s.toUpperCase().replace(/[^0-9A-Z\-. $/+%]/g,'');const chars=['*',...s.split(''),'*'],mods=[];
  chars.forEach((ch,ci)=>{const mask=ch==='*'?C39STAR:C39E[C39A.indexOf(ch)];if(mask===undefined)return;for(let i=0;i<9;i++){const wide=(mask>>(8-i))&1;mods.push([i%2===0,wide?2:1])}if(ci<chars.length-1)mods.push([false,1])});return{mods,text:s}},
 /* ---------- Codabar ---------- */
 codabar(txt){let s=String(txt||'').toUpperCase().replace(/[^0-9\-$:/.+ABCD]/g,'');if(!/^[A-D]/.test(s))s='A'+s;if(!/[A-D]$/.test(s))s+='B';const mods=[];
  s.split('').forEach((ch,ci)=>{const mask=COD_E[COD_A.indexOf(ch)];if(mask===undefined)return;for(let i=0;i<7;i++){const wide=(mask>>(6-i))&1;mods.push([i%2===0,wide?2:1])}if(ci<s.length-1)mods.push([false,1])});return{mods,text:s}},
 /* ---------- ITF-14 ---------- */
 itf14(txt,opt={}){let d=String(txt||'').replace(/\D/g,'');if(d.length===13){let s=0;for(let i=0;i<13;i++)s+=(+d[i])*(i%2?1:3);d+=String((10-s%10)%10)}else if(d.length%2)d='0'+d;if(!d)d='00000000000000';
  const mods=[[true,1],[false,1],[true,1],[false,1]];for(let i=0;i<d.length;i+=2){const a=ITF_P[+d[i]],b=ITF_P[+d[i+1]];for(let k=0;k<5;k++){mods.push([true,a[k]==='1'?2:1]);mods.push([false,b[k]==='1'?2:1])}}mods.push([true,3],[false,1],[true,1]);return{mods,text:d,bearer:opt.bearer!==false}},
 /* ---------- unified 1D ---------- */
 bars(sym,val,opt={}){const s=String(sym||'code128').toLowerCase(),v=String(val??'');
  if(s==='ean13'){const e=this.ean13(v);return{mods:this.bitsToMods(e.bits),text:e.text,quiet:11}}
  if(s==='ean8'){const e=this.ean8(v);return{mods:this.bitsToMods(e.bits),text:e.text,quiet:9}}
  if(s==='code39'||s==='code39ext')return this.code39(v,{extended:s==='code39ext'});
  if(s==='codabar')return this.codabar(v);
  if(s==='itf14')return this.itf14(v,opt);
  if(s==='gs1-128')return{mods:this.codesToBars(this.gs1Codes(v)),text:this.gs1Human(v)||v,quiet:10};
  return{mods:this.c128Bars(v,opt),text:v,quiet:10}},
 bitsToMods(bits){const out=[];let cur=bits[0],n=0;for(const b of bits){if(b===cur)n++;else{out.push([cur==='1',n]);cur=b;n=1}}out.push([cur==='1',n]);return out},
 mods(txt){return this.c128Bars(txt)},
 /* ---------- SVG ---------- */
 svgFromMods(mods,h=40,q=10,opt={}){let x=q,r='';mods.forEach(([b,w])=>{if(b)r+=`<rect x="${x}" y="${opt.bearer?3:0}" width="${w}" height="${opt.bearer?h-6:h}"/>`;x+=w});
  const W=x+q,bearer=opt.bearer?`<rect x="0" y="0" width="${W}" height="3"/><rect x="0" y="${h-3}" width="${W}" height="3"/>`:'';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" preserveAspectRatio="none" fill="#000" shape-rendering="crispEdges">${bearer}${r}</svg>`},
 svg(txt,h=40,q=10){return this.svgFromMods(this.mods(txt),h,q)},
 svgSym(sym,val,h=40,q=10,opt={}){const b=this.bars(sym,val,opt);return this.svgFromMods(b.mods,h,b.quiet||q,{bearer:b.bearer})},
 /* ---------- QR / 2D ---------- */
 async qr(txt,opt={}){await loadLib(QRLIB);const ec=['L','M','Q','H'].includes(opt.ec)?opt.ec:'M';const q=qrcode(0,ec);q.addData(String(txt));q.make();const n=q.getModuleCount();return{n,dark:(r,c)=>q.isDark(r,c)}},
 async qrSvg(txt){const m=await this.qr(txt);let d='';for(let r=0;r<m.n;r++){let c=0;while(c<m.n){if(m.dark(r,c)){const s=c;while(c<m.n&&m.dark(r,c))c++;d+=`M${s+4} ${r+4}h${c-s}v1h-${c-s}z`}else c++}}
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.n+8} ${m.n+8}" shape-rendering="crispEdges"><path d="${d}"/></svg>`},
 async bwip(){if(!window.bwipjs)await loadLib(BWIPLIB);return window.bwipjs},
 bwipOpts(sym,val,opt={}){const s=String(sym).toLowerCase(),o={bcid:s==='datamatrix'?'datamatrix':s==='qr'?'qrcode':'pdf417',text:String(val??''),scale:Math.max(1,+opt.scale||2),includetext:!!opt.show};
  if(s==='pdf417'){o.height=Math.max(3,+opt.height||10);o.columns=Math.max(0,+opt.columns||0)}return o},
 async svg2d(sym,val,opt={}){try{const b=await this.bwip();return b.toSVG(this.bwipOpts(sym,val,opt))}catch(e){return ''}},
 async imageDataUrl(sym,val,opt={}){try{const b=await this.bwip(),cv=document.createElement('canvas');b.toCanvas(cv,this.bwipOpts(sym,val,opt));return cv.toDataURL('image/png')}catch(e){
   try{const m=await this.qr(val),cv=document.createElement('canvas'),z=6,pad=4;cv.width=cv.height=(m.n+pad*2)*z;const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,cv.width,cv.height);c.fillStyle='#000';for(let r=0;r<m.n;r++)for(let k=0;k<m.n;k++)if(m.dark(r,k))c.fillRect((k+pad)*z,(r+pad)*z,z,z);return cv.toDataURL('image/png')}catch(e2){return null}}},
 /* ---------- check digits ---------- */
 checkMod10(s){const d=String(s||'').replace(/\D/g,'');let sum=0;for(let i=d.length-1,j=0;i>=0;i--,j++)sum+=(+d[i])*(j%2?3:1);return String((10-sum%10)%10)},
 checkMod43(s){let sum=0;for(const ch of String(s||'').toUpperCase()){const i=C39A.indexOf(ch);if(i>=0)sum+=i}return C39A[sum%43]||'0'},
 checkMod103(s){const c=this.c128Codes(String(s||''),{set:'B'});return String(c[c.length-2]).padStart(2,'0')},
 check(algo,s){algo=String(algo||'mod10').toLowerCase();return algo==='mod43'?this.checkMod43(s):algo==='mod103'?this.checkMod103(s):this.checkMod10(s)},
 /* ---------- validation / samples ---------- */
 validate(sym,val){const s=String(sym||'code128').toLowerCase(),v=String(val??'').trim();if(!v)return{ok:false,msg:'Enter a value'};
  if(s==='ean13'){const d=v.replace(/\D/g,'');if(![12,13].includes(d.length))return{ok:false,msg:'EAN-13 needs 12 or 13 digits',value:this.ean13(d).text};return{ok:true,value:this.ean13(d).text}}
  if(s==='ean8'){const d=v.replace(/\D/g,'');if(![7,8].includes(d.length))return{ok:false,msg:'EAN-8 needs 7 or 8 digits',value:this.ean8(d).text};return{ok:true,value:this.ean8(d).text}}
  if(s==='itf14'){const d=v.replace(/\D/g,'');if(![13,14].includes(d.length))return{ok:false,msg:'ITF-14 needs 13 or 14 digits',value:this.itf14(d).text};return{ok:true,value:this.itf14(d).text}}
  if(s==='gs1-128'){const p=this.gs1Parse(v);if(!p.length)return{ok:false,msg:'Use (01)GTIN, (10)Batch … format'};return{ok:true,value:this.gs1Human(v)}}
  if(s==='code128'&&v.length>80)return{ok:false,msg:'Code 128 value is too long'};return{ok:true,value:v}},
 sample(sym){const s=String(sym||'code128').toLowerCase();return{code128:'BL12345678',gs1:'(01)89012345678903(10)AB123(17)271231','gs1-128':'(01)89012345678903(10)AB123(17)271231',ean13:'8901234567890',ean8:'12345670',code39:'BL-12345',code39ext:'Item #42',codabar:'A123456B',itf14:'18901234567890',qr:'https://mexigo.app',datamatrix:'MX-DM-2026',pdf417:'MX-PDF417'}[s]||'BL12345678'}
};

/* ---------- quick stock labels (kept backward compatible) ---------- */
function find(code){const c=String(code).trim().toUpperCase();return DB.d.set.bcOn?DB.d.prods.find(p=>p.bc&&p.bc.toUpperCase()===c):null}
const Label={st:{id:'',type:'bar',size:'50x25',w:50,h:25,name:true,price:true,code:true,copies:1},SZ:{'50x25':[50,25],'50x50':[50,50]},
 dims(){const s=this.st;return s.size==='custom'?[Math.max(15,+s.w||50),Math.max(10,+s.h||25)]:this.SZ[s.size]},
 prod(){return DB.d.prods.find(p=>p.id===this.st.id)},
 open(id){const D=DB.d;if(id)this.st.id=id;if(!this.prod())this.st.id=(D.prods[0]||{}).id||'';if(!this.prod())return toast('Add an item first');this.sheet()},
 set(k,v){this.st[k]=v;this.sheet()},
 gen(){const p=this.prod();p.bc=Barcode.gen();DB.save();this.sheet()},
 sheet(){const s=this.st,p=this.prod(),B=(k,v,l)=>`<button class="${s[k]===v?'on':''}" onclick="Label.set('${k}','${v}')">${l}</button>`,T=(k,l)=>`<button class="${s[k]?'on':''}" onclick="Label.set('${k}',${!s[k]})">${l}</button>`;
  openSheet(`<h3>Print labels</h3><label class="lb">Item</label><select onchange="Label.st.id=this.value;Label.sheet()">${DB.d.prods.map(x=>`<option value="${x.id}" ${x.id===s.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select>
  ${p.bc?`<p class="muted" style="margin:-4px 0 8px">Code: <b>${esc(p.bc)}</b></p>`:`<button class="btn o w" onclick="Label.gen()">Generate a code for this item</button>`}
  <label class="lb">Label type</label><div class="seg">${B('type','bar','Barcode')}${B('type','qr','QR code')}</div>
  <label class="lb">Label size (mm)</label><div class="seg">${B('size','50x25','50 × 25')}${B('size','50x50','50 × 50')}${B('size','custom','Custom')}</div>
  ${s.size==='custom'?`<div class="fg"><div><label class="lb">Width mm</label><input type="number" value="${s.w}" onchange="Label.st.w=+this.value;Label.preview()"></div><div><label class="lb">Height mm</label><input type="number" value="${s.h}" onchange="Label.st.h=+this.value;Label.preview()"></div></div>`:''}
  <label class="lb">Show on label</label><div class="seg">${T('name','Name')}${T('price','Price')}${T('code','Code text')}</div>
  <label class="lb">Copies</label><div class="row"><input type="number" min="1" value="${s.copies}" onchange="Label.st.copies=Math.max(1,+this.value||1)" style="margin:0"><button class="btn o sm" onclick="Label.set('copies',Math.max(1,${p.stock}))">= stock (${p.stock})</button></div>
  <label class="lb" style="margin-top:12px">Preview</label><div id="lprev" class="lprev">…</div>
  <div class="acts"><button class="btn b" onclick="Label.print()">${I('printer',18)} Print labels</button><button class="btn o" onclick="Label.thermal()">Thermal printer</button></div>`);this.preview()},
 async html(p){const s=this.st,[w,h]=this.dims(),wide=w>=h*1.5,fs=Math.max(1.9,Math.min(w,h)/9),code=p.bc;let g;
  try{g=!code?'<div style="color:#c00;font-size:3mm">No code</div>':s.type==='qr'?await Barcode.qrSvg(code):Barcode.svg(code,40)}catch(e){g='<div style="color:#c00;font-size:3mm">QR needs internet once</div>'}
  const q=wide?h-4:Math.min(w-4,h*.62),gs=s.type==='qr'?`width:${q}mm;height:${q}mm;flex:none`:`width:100%;height:${wide?h*.42:h*.38}mm`,
  nm=s.name?`<div style="font-weight:700;font-size:${fs}mm;line-height:1.15;max-height:${fs*2.4}mm;overflow:hidden">${esc(p.name)}</div>`:'',cd=s.code&&code?`<div style="font-size:${fs*.85}mm">${esc(code)}</div>`:'',pr=s.price?`<div style="font-weight:800;font-size:${fs*1.25}mm">${inr(p.price)}</div>`:'';
  const inner=wide&&s.type==='qr'?`<div style="display:flex;gap:1.5mm;align-items:center;height:100%"><div style="${gs}">${g}</div><div style="flex:1;text-align:left;min-width:0">${nm}${cd}${pr}</div></div>`
   :`<div style="display:flex;flex-direction:column;align-items:center;justify-content:space-between;height:100%;gap:.6mm">${nm}<div style="${gs};display:flex;justify-content:center">${g}</div><div style="display:flex;gap:2mm;align-items:baseline;justify-content:center;width:100%">${cd}${pr}</div></div>`;
  return `<div class="lbl" style="width:${w}mm;height:${h}mm;padding:1.2mm;box-sizing:border-box;overflow:hidden;background:#fff;color:#000;font-family:Arial,sans-serif;text-align:center">${inner}</div>`},
 async preview(){const p=this.prod(),el=$('#lprev');if(!p||!el)return;const [w,h]=this.dims(),k=Math.min(1.7,300/(w*3.78)),html=await this.html(p);if(!$('#lprev'))return;
  $('#lprev').innerHTML=`<div style="width:${w*3.78*k}px;height:${h*3.78*k}px;margin:auto"><div style="transform:scale(${k*1.0});transform-origin:0 0;width:${w}mm;height:${h}mm;zoom:1;box-shadow:0 2px 10px rgba(0,0,0,.25)">${html}</div></div>`},
 async print(){const p=this.prod();if(!p.bc)return toast('Generate a code first');const one=await this.html(p),n=Math.max(1,this.st.copies),[w,h]=this.dims();
  Print.raw(Array(n).fill(`<div class="pg">${one}</div>`).join(''),`${w}mm ${h}mm`,0)},
 async canvas(p){const s=this.st,[w,h]=this.dims(),W=Math.min(Math.round(w*8),Paper.dots()),H=Math.round(h*8),cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d'),F='system-ui,sans-serif';
  c.fillStyle='#fff';c.fillRect(0,0,W,H);c.fillStyle='#000';c.textBaseline='top';c.textAlign='center';const fs=Math.max(14,Math.round(H/8));let y=4;
  const clip=(t,f)=>{c.font=f;t=String(t);while(t.length>1&&c.measureText(t).width>W-8)t=t.slice(0,-1);return t};
  if(s.name){const f=`700 ${fs}px ${F}`;c.fillText(clip(p.name,f),W/2,y);y+=fs+4}
  const bottom=(s.code?fs:0)+(s.price?fs+4:0)+8,area=Math.max(20,H-y-bottom);
  if(s.type==='qr'){const m=await Barcode.qr(p.bc),sz=Math.max(1,Math.floor(Math.min(area,W-8)/(m.n+2))),x0=Math.round((W-sz*m.n)/2);for(let r=0;r<m.n;r++)for(let k=0;k<m.n;k++)if(m.dark(r,k))c.fillRect(x0+k*sz,y+sz+r*sz,sz,sz);y+=sz*(m.n+2)}
  else{const bb=Barcode.bars('code128',p.bc),mm=bb.mods,tot=mm.reduce((a,b)=>a+b[1],0),u=Math.max(1,Math.floor((W-8)/(tot+(bb.quiet||10)*2)));let x=Math.round((W-u*(tot+(bb.quiet||10)*2))/2)+u*(bb.quiet||10);mm.forEach(([b,wd])=>{if(b)c.fillRect(x,y,wd*u,area);x+=wd*u});y+=area+4}
  if(s.code){c.font=`500 ${Math.round(fs*.85)}px ${F}`;c.fillText(p.bc,W/2,y);y+=fs}
  if(s.price){c.font=`800 ${Math.round(fs*1.2)}px ${F}`;c.fillText(inr(p.price),W/2,y)}
  return cv},
 async thermal(){const p=this.prod();if(!p.bc)return toast('Generate a code first');if(Native.on?!Native.has():DB.d.set.conn==='browser')return toast('Connect a thermal printer in Settings first');
  try{const cv=await this.canvas(p),W=cv.width,H=cv.height,px=cv.getContext('2d').getImageData(0,0,W,H).data,bw=Math.ceil(W/8),o=[],n=Math.max(1,this.st.copies);
   for(let k=0;k<n;k++){o.push(27,64);for(let y0=0;y0<H;y0+=128){const h=Math.min(128,H-y0);o.push(29,118,48,0,bw&255,bw>>8,h&255,h>>8);for(let y=y0;y<y0+h;y++)for(let bx=0;bx<bw;bx++){let v=0;for(let bit=0;bit<8;bit++){const x=bx*8+bit;if(x<W){const i=(y*W+x)*4;if(px[i]*.299+px[i+1]*.587+px[i+2]*.114<150)v|=128>>bit}}o.push(v)}}o.push(27,100,2)}
   await Thermal.send(new Uint8Array(o));toast('Labels sent to printer')}catch(e){toast('Printer: '+(e.message||e))}}
};
/* ---------- scanners ---------- */
async function openScanner(onCode,opts){
 opts=opts||{};
 const big=!!opts.big,vidStyle=big?'width:100%;height:min(46vh,320px);border-radius:16px;background:#000;object-fit:cover':'width:100%;border-radius:16px;background:#000;min-height:230px';
 openSheet('<h3>Scan code</h3><video id="cv" playsinline muted style="'+vidStyle+'"></video><p class="mut" id="cm"'+(big?' style="font-size:12px;color:var(--mut)"':'')+'>'+(big?'Point the camera at a barcode':'Point the camera at a barcode or QR code')+'</p>'+(opts.manual?'<div style="margin-top:12px"><label class="lb">Or enter barcode</label><div class="row" style="gap:8px"><input id="mxScanManual" autocomplete="off" placeholder="Barcode number" style="margin:0;flex:1"><button class="btn o sm" type="button" id="mxScanGo">Add</button></div></div>':''));
 if(big){const sx=document.querySelector('#sheet-body .sx');if(sx)sx.classList.add('scan-sx')}
 let last='',lt=0;const hit=c=>{const n=Date.now();if(c===last&&n-lt<1600)return;last=c;lt=n;navigator.vibrate&&navigator.vibrate(60);onCode(String(c))};
 if(opts.manual){const inp=$('#mxScanManual'),btn=$('#mxScanGo'),go=()=>{const c=(inp&&inp.value||'').trim();if(!c)return;if(inp)inp.value='';hit(c)};if(btn)btn.onclick=go;if(inp)inp.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go()}}}
 try{if('BarcodeDetector' in window){const st=await navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}),v=$('#cv');if(!v){st.getTracks().forEach(t=>t.stop());return}v.srcObject=st;await v.play();
   const det=new BarcodeDetector(),loop=async()=>{if(!$('#cv'))return st.getTracks().forEach(t=>t.stop());try{const r=await det.detect(v);if(r[0])hit(r[0].rawValue)}catch(e){}setTimeout(loop,130)};loop()}
  else{await loadLib(ZXLIB);const rd=new ZXing.BrowserMultiFormatReader(),v=$('#cv');rd.decodeFromConstraints({video:{facingMode:'environment'}},v,(r,e)=>{if(r)hit(r.getText())});const w=setInterval(()=>{if(!$('#cv')){try{rd.reset()}catch(e){}clearInterval(w)}},500)}}
 catch(e){const m=$('#cm');if(m)m.textContent='Camera could not start. Allow camera permission and try again.';if(opts.permissionToast&&e&&/NotAllowed|Permission|Security/i.test(e.name||''))toast('Camera permission needed')}}
/* Reusable camera scanner wrapper: mxScan({onResult, continuous}) */
let mxScanPop=null,mxScanHist=0;
function mxScanCleanup(back){if(mxScanPop){window.removeEventListener('popstate',mxScanPop);mxScanPop=null}if(back&&mxScanHist){mxScanHist=0;try{history.back()}catch(e){}}}
function mxScan(o){o=o||{};mxScanCleanup(false);
 let last='',lt=0;
 const onPop=()=>{mxScanPop=null;mxScanHist=0;closeAll()};
 const onCode=code=>{const c=String(code||'').trim();if(!c)return;const n=Date.now();if(c===last&&n-lt<1500)return;last=c;lt=n;try{if(o.onResult)o.onResult(c)}catch(e){}};
 openScanner(onCode,{manual:true,permissionToast:true,big:true});
 mxScanPop=onPop;window.addEventListener('popstate',onPop);
 if(!mxScanHist){try{history.pushState({mxScan:1},'');mxScanHist=1}catch(e){}}
 const sx=document.querySelector('#sheet-body .sx');
 if(sx)sx.onclick=()=>{mxScanCleanup(true);closeAll()}}
function camScan(){openScanner(code=>{const p=find(code);if(p){addItem(p.id);toast('Added: '+p.name)}else toast('Not found: '+code)})}
/* USB / Bluetooth keyboard scanners (1D and 2D) type the code fast and press Enter */
(function(){let buf='',t=0;document.addEventListener('keydown',e=>{if(location.hash!=='#billing'||!DB.d.set.bcOn)return;if(/INPUT|TEXTAREA|SELECT/.test((e.target||{}).tagName||''))return;const n=Date.now();if(n-t>80)buf='';t=n;
 if(e.key==='Enter'){if(buf.length>=3){const p=find(buf);if(p){addItem(p.id);e.preventDefault()}else toast('Not found: '+buf)}buf='';return}if(e.key&&e.key.length===1)buf+=e.key})})();

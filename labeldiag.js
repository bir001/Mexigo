/* LABEL DIAGNOSTIC: faithful port of the standalone tool (three tabs, original models, fields and commands). */
(function(G){
'use strict';

/* Printer models: TSPL or ZPL */
const MODELS={TSPL:['Gobbler XP-T451B','4BARCODE 4B-2054TH','Xprinter XP-T451B','Xprinter XP-420B','Xprinter XP-460B','TSC TTP-244 Pro','TSC TE244','TSC DA210','Other TSPL printer'],
ZPL:['Zebra GK420t','Zebra GC420t','Zebra ZD220','Zebra ZD230','Other ZPL printer (203 dpi)']};

/* Configuration form */
const F=[['speed','Speed',3],['density','Density (0-15)',8],['width','Width (mm)',100],['height','Height (mm)',15],
['sensor','Media sensor',['GAP','BLINE','CONTINUOUS']],['gap','Gap (mm)',3],['gapoff','Gap offset (mm)',0],['ribbon','Ribbon',['Keep','ON','OFF']],['dir','Direction',['0','1']],['refx','Reference X (dots)',0],['refy','Reference Y (dots)',0],['offset','Offset (mm)',0],['shift','Shift Y (dots)',0],['shiftx','Shift X (dots)',0],
['post','Post-print action',['TEAR','PEEL','CUTTER','NONE']],['head','Head-up sensor',['Keep','ON','OFF']],['reprint','Reprint after error',['Keep','ON','OFF']],
['page','Code page',['Keep','1252','850','437','UTF-8']],['country','Country code',['Keep','001','061','044']],['maxlen','Maximum length (mm)','']];

function doc(){try{return G.document||(typeof document!=='undefined'?document:null)}catch(e){return null}}
function ls(){try{return G.localStorage||(typeof localStorage!=='undefined'?localStorage:null)}catch(e){return null}}
function $(id){const d=doc();return d&&typeof d.getElementById==='function'?d.getElementById(id):null}
function v(id){const e=$(id);return e&&e.value!==undefined&&e.value!==null?String(e.value).trim():''}
function escHtml(s){return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function sayAlert(t){
 if(typeof G.alert==='function'){G.alert(t);return}
 if(typeof alert==='function')alert(t);
}
function themedToast(t){
 try{if(typeof G.toast==='function'){G.toast(t);return true}}catch(e){}
 try{if(typeof toast==='function'){toast(t);return true}}catch(e){}
 return false;
}
function readSavedCfg(){
 try{
  const s=ls(),raw=s?s.getItem('cfg3'):null,o=raw?JSON.parse(raw):{};
  return o&&typeof o==='object'&&!Array.isArray(o)?o:{};
 }catch(e){return{}}
}
function fieldDefaults(){
 const o={};F.forEach(([i,n,d])=>{o[i]=Array.isArray(d)?d[0]:String(d)});return o;
}
function initialValues(){
 const d=fieldDefaults(),saved=readSavedCfg(),o={};
 F.forEach(([i])=>{const has=Object.prototype.hasOwnProperty.call(saved,i)&&saved[i]!==undefined&&saved[i]!==null;o[i]=has?String(saved[i]):d[i]});
 return o;
}
function captionText(vals){
 const a=vals||initialValues();
 return `${String(a.width==null?'':a.width).trim()} × ${String(a.height==null?'':a.height).trim()} mm, gap ${String(a.gap==null?'':a.gap).trim()} mm`;
}
function caption(){const el=$('size');if(el)el.textContent=`${v('width')} × ${v('height')} mm, gap ${v('gap')} mm`}

/* Mexigo themed selects */
function syncSelect(id){
 const e=$(id);if(!e)return;
 try{if(e.__mxBtn&&typeof mxSelSync==='function')mxSelSync(e)}catch(err){}
}
function enhanceSelects(root){
 const scope=root||doc();if(!scope)return;
 try{if(typeof mxEnhanceSelects==='function')mxEnhanceSelects(scope)}catch(err){}
 try{
  const sels=scope.querySelectorAll?scope.querySelectorAll('select'):[];
  if(sels&&sels.forEach)sels.forEach(s=>{if(s&&s.__mxBtn&&typeof mxSelSync==='function'){try{mxSelSync(s)}catch(err){}}});
 }catch(err){}
}

/* Tabs */
function tab(t){
 const root=$('ldg')||doc();
 if(root&&typeof root.querySelectorAll==='function'){
  root.querySelectorAll('[data-tab]').forEach(e=>{
   const k=e.dataset?e.dataset.tab:(e.getAttribute?e.getAttribute('data-tab'):'');
   e.hidden=k!==t;
  });
  root.querySelectorAll('.ldg-tabs button').forEach(b=>{
   const k=b.dataset?b.dataset.t:(b.getAttribute?b.getAttribute('data-t'):'');
   if(b.classList&&typeof b.classList.toggle==='function')b.classList.toggle('on',k===t);
   else b.className=k===t?'on':'';
  });
 }
 if(typeof scrollTo==='function'){try{scrollTo(0,0)}catch(e){}}
}

/* Status line */
function show(t,c){
 const m=$('msg');if(m)m.textContent=t;
 const d=$('dot');if(d&&d.style)d.style.background=c||'var(--mut)';
}

/* Existing Mexigo Bluetooth / USB transport */
function dbSet(){try{return (typeof DB!=='undefined'&&DB&&DB.d&&DB.d.set)||{}}catch(e){return {}}}
function nativeLive(){
 try{
  if(typeof Native==='undefined'||!Native||!Native.on)return false;
  let st=null;
  try{if(typeof btState==='function')st=btState()}catch(e){}
  if(st)return st.k==='ok';
  return !!(Native.pst&&Native.pst.ok);
 }catch(e){return false}
}
function thermalLink(){
 try{
  if(typeof Thermal==='undefined'||!Thermal)return '';
  if(Thermal.usb&&Thermal.usb.opened&&Thermal.ep!==null&&Thermal.ep!==undefined)return 'usb';
  if(Thermal.dev&&Thermal.ch&&Thermal.dev.gatt&&Thermal.dev.gatt.connected)return 'bt';
 }catch(e){}
 return '';
}
function liveLink(){return nativeLive()||!!thermalLink()}
function liveName(){
 if(nativeLive()){
  try{const p=typeof Native.printer==='function'?Native.printer():null;if(p&&p.name)return String(p.name)}catch(e){}
  const n=dbSet().pname;if(n)return String(n);
  return '';
 }
 const mode=thermalLink();
 if(mode==='usb'){
  let n='';try{n=(Thermal.usb&&(Thermal.usb.productName||Thermal.usb.serialNumber))||''}catch(e){}
  return String(n||dbSet().pname||'USB printer');
 }
 if(mode==='bt'){
  let n='';try{n=(Thermal.dev&&Thermal.dev.name)||''}catch(e){}
  return String(n||dbSet().pname||'Bluetooth printer');
 }
 return '';
}
function connectionLabel(){
 const name=liveName();
 if(!name)return 'No printer connected';
 return /^Connected:/.test(name)?name:'Connected: '+name;
}
function refreshConnection(){
 const dev=$('dev');
 if(dev){
  const label=connectionLabel();
  if(dev.__ldgConn!==label){
   dev.__ldgConn=label;
   dev.innerHTML=`<option value="">${escHtml(label)}</option>`;
   try{dev.value=''}catch(e){}
   syncSelect('dev');
  }
 }
 const live=!!liveLink(),m=$('msg');
 if(m){
  if(live&&m.textContent==='Not connected')show('Connected','var(--ok)');
  else if(!live&&m.textContent==='Connected')show('Not connected','var(--mut)');
 }
}
function loadDevices(){refreshConnection()}
let ldgTimer=null;
function startConnectionWatch(){
 try{if(ldgTimer!==null&&typeof clearInterval==='function')clearInterval(ldgTimer)}catch(e){}
 ldgTimer=null;
 if(typeof setInterval!=='function')return;
 ldgTimer=setInterval(()=>{
  if(!$('ldg')){
   try{if(ldgTimer!==null&&typeof clearInterval==='function')clearInterval(ldgTimer)}catch(e){}
   ldgTimer=null;return;
  }
  refreshConnection();
 },600);
}

function connect(){
 try{
  if(typeof printerHub==='function'){printerHub();return true}
  if(typeof printerConnect==='function'){printerConnect();return true}
  if(typeof printerPick==='function'){printerPick(false);return true}
  if(typeof Thermal!=='undefined'&&Thermal&&typeof Thermal.pairBT==='function'){
   const p=Thermal.pairBT(false);
   if(p&&typeof p.catch==='function')p.catch(e=>themedToast(String((e&&e.message)||e||'Pairing cancelled')));
   return true;
  }
 }catch(e){themedToast(String((e&&e.message)||e||'Pairing cancelled'))}
 return false;
}

/* Printer status */
function showStatusNote(){
 const n=$('statusNote');
 if(n){n.hidden=false;n.textContent='Status needs the Android app'}
}
function getStatus(){
 const a=G.Android,z=zpl();
 if(a&&!a._ldgStub&&typeof a.status==='function'){
  if(z)return sayAlert('Live status is not available for ZPL printers yet');
  return a.status();
 }
 showStatusNote();
}
function onStatus(c){
 if(c<0)return show('No status reply','var(--bad)');
 const e=[[1,'Head open'],[2,'Paper jam'],[4,'Out of paper'],[8,'Out of ribbon'],[16,'Paused'],[32,'Printing'],[128,'Error']].filter(([b])=>c&b).map(x=>x[1]);
 show(e.join(', ')||'Ready',e.length?'var(--gold)':'var(--ok)');
}

/* Configuration commands */
function tsplConfig(){
 const s=v('sensor'),p=v('post');
 const c=[`SIZE ${v('width')} mm,${v('height')} mm`,s==='CONTINUOUS'?'GAP 0 mm,0 mm':`${s} ${v('gap')} mm,${v('gapoff')} mm`,
 `SPEED ${v('speed')}`,`DENSITY ${v('density')}`,'SET PEEL '+(p==='PEEL'?'ON':'OFF'),'SET CUTTER '+(p==='CUTTER'?'1':'OFF'),'SET TEAR '+(p==='TEAR'?'ON':'OFF'),
 `DIRECTION ${v('dir')}`,`REFERENCE ${v('refx')},${v('refy')}`,`OFFSET ${v('offset')} mm`,`SHIFT ${v('shiftx')},${v('shift')}`];
 const opt=(i,cmd)=>{if(v(i)&&v(i)!=='Keep')c.push(cmd+v(i))};
 opt('ribbon','SET RIBBON ');opt('head','SET HEAD ');opt('reprint','SET REPRINT ');opt('page','CODEPAGE ');opt('country','COUNTRY ');
 if(v('maxlen'))c.push(`LIMITFEED ${v('maxlen')} mm`);return c.join('\r\n');
}

/* ZPL commands */
function zplConfig(){
 const s=v('sensor'),r=v('ribbon');
 return '^XA'+`^PW${Math.round(v('width')*8)}^LL${Math.round(v('height')*8)}`+(s==='GAP'?'^MNY':s==='BLINE'?'^MNM':'^MNN')+(r==='ON'?'^MTT':r==='OFF'?'^MTD':'')+`^PR${parseInt(v('speed'))||3}`+'^JUS^XZ\r\n~SD'+String(Math.min(30,Math.max(0,parseInt(v('density'))*2||0))).padStart(2,'0');
}
function zpl(){
 const m=$('model');if(!m)return false;
 const o=m.selectedOptions&&m.selectedOptions[0];
 if(o){
  const l=o.dataset?o.dataset.l:(o.getAttribute?o.getAttribute('data-l'):'');
  if(l)return l==='ZPL';
 }
 if(m.options){
  for(let i=0;i<m.options.length;i++){
   const opt=m.options[i],val=opt.value!==undefined?opt.value:(opt.textContent||opt.text||'');
   if(val===m.value){
    const l=opt.dataset?opt.dataset.l:(opt.getAttribute?opt.getAttribute('data-l'):'');
    if(l)return l==='ZPL';
   }
  }
 }
 return MODELS.ZPL.indexOf(String(m.value||''))>=0;
}
function config(){return zpl()?zplConfig():tsplConfig()}

/* Command transport over the live Mexigo Bluetooth/BLE/USB link */
function commandBytes(t){
 const raw=(t+'\r\n').replace(/[^\x00-\xFF]/g,'');
 const out=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)out[i]=raw.charCodeAt(i);
 return out;
}
function ensureLink(){
 if(!liveLink()){themedToast('Connect a printer first');return false}
 return true;
}
function transmit(t){
 const bytes=commandBytes(t);
 const fail=e=>{themedToast(String((e&&e.message)||e||'Printer error'))};
 try{
  if(nativeLive()){
   if(typeof Native==='undefined'||typeof Native.send!=='function'){themedToast('Connect a printer first');return false}
   const r=Native.send(bytes);
   if(r&&typeof r.catch==='function')r.catch(fail);
   return r===undefined?true:r;
  }
  if(thermalLink()){
   if(typeof Thermal==='undefined'||typeof Thermal.send!=='function'){themedToast('Connect a printer first');return false}
   const r=Thermal.send(bytes);
   if(r&&typeof r.catch==='function')r.catch(fail);
   return r===undefined?true:r;
  }
 }catch(e){fail(e);return false}
 themedToast('Connect a printer first');return false;
}
function send(t){if(!ensureLink())return false;return transmit(t)}

/* Printer functions */
function calibrate(){
 if(!ensureLink())return false;
 const z=zpl(),s=v('sensor');
 if(!z&&s==='CONTINUOUS')return sayAlert('Continuous media needs no calibration');
 return send(z?zplConfig()+'\r\n~JC':tsplConfig()+'\r\n'+(s==='GAP'?'GAPDETECT':'BLINEDETECT'));
}
function feed(){return send(zpl()?'~PH':tsplConfig()+'\r\nFORMFEED')}
function baseRun(){
 if(/INITIALPRINTER|KILL|~!F/i.test(v('cmd')))return sayAlert('This command is blocked to protect printer settings');
 if(!ensureLink())return false;
 if(v('cmd'))return send(v('cmd').replace(/\r?\n/g,'\r\n'));
 return true;
}
function run(){
 if(/\^JUF|\^JUN/i.test(v('cmd')))return sayAlert('This command is blocked');
 return baseRun();
}
function testPage(){return send(zpl()?'~WC':'SELFTEST')}
function restart(){return send(zpl()?'~JR':'\x1b!R')}

/* Save profile */
function save(){
 const s=ls();
 if(s)s.setItem('cfg3',JSON.stringify(Object.fromEntries(F.map(([i])=>[i,v(i)]))));
 sayAlert('Profile saved');
}

/* Share and import settings */
function shareCfg(){
 const d={model:v('model')};
 F.forEach(([i])=>d[i]=v(i));
 const text=JSON.stringify(d),a=G.Android;
 if(a&&!a._ldgStub&&typeof a.share==='function'){try{a.share(text);return}catch(e){}}
 let nav=null;try{nav=typeof navigator!=='undefined'?navigator:(G.navigator||null)}catch(e){}
 try{
  if(nav&&typeof nav.share==='function'){
   const p=nav.share({title:'Label Diagnostic settings',text});
   if(p&&typeof p.catch==='function')p.catch(()=>{});
   return;
  }
  if(nav&&nav.clipboard&&typeof nav.clipboard.writeText==='function'){
   const p=nav.clipboard.writeText(text);
   if(p&&typeof p.then==='function')p.then(()=>themedToast('Settings copied')).catch(()=>{});
   else themedToast('Settings copied');
   return;
  }
 }catch(e){}
 const ta=$('code');
 if(ta){ta.value=text;try{ta.focus&&ta.focus();ta.select&&ta.select()}catch(e){}}
 themedToast('Settings ready to copy');
}
function importCfg(){
 try{
  const d=JSON.parse(v('code'));
  ['model',...F.map(f=>f[0])].forEach(i=>{
   const x=String(d[i]??'');
   if(i in d&&/^[\w .()+-]*$/.test(x)){
    const e=$(i),old=e.value;
    e.value=x;
    if(e.tagName==='SELECT'&&e.value!==x)e.value=old;
    syncSelect(i);
   }
  });
  const m=$('model');
  if(m&&typeof m.onchange==='function')m.onchange();
  caption();
  sayAlert('Settings imported. Now tap Apply to printer.');
 }catch(e){sayAlert('This code is not valid')}
}

/* Saved print profiles from the previous Label Diagnostic screen (read-only compatibility) */
function readOldProfiles(){
 try{
  const s=ls(),raw=s?s.getItem('mx_studio_v1'):null,o=raw?JSON.parse(raw):null;
  if(!o||!Array.isArray(o.printProfiles))return [];
  return o.printProfiles.filter(p=>p&&typeof p==='object');
 }catch(e){return[]}
}
function oldNumber(x){
 if(x===null||x===undefined||x==='')return null;
 const n=Number(x);return Number.isFinite(n)?n:null;
}
function setField(id,val){const e=$(id);if(e)e.value=String(val)}
function loadOldProfileIntoForm(p){
 if(!p)return false;
 let x;
 x=oldNumber(p.lpCalW);if(x!==null)setField('width',x);
 x=oldNumber(p.lpCalH);if(x!==null)setField('height',x);
 x=oldNumber(p.lpGap);if(x!==null)setField('gap',x);
 x=oldNumber(p.lpSpeed);if(x!==null)setField('speed',x);
 x=oldNumber(p.lpDensity);if(x!==null)setField('density',Math.max(0,Math.min(15,x)));
 x=oldNumber(p.lpX);if(x!==null)setField('offset',x);
 x=oldNumber(p.lpY);if(x!==null)setField('shift',x);
 const sensor=String(p.lpSensor||'').toLowerCase();
 const sm={gap:'GAP',black:'BLINE',bline:'BLINE',cont:'CONTINUOUS',continuous:'CONTINUOUS'};
 if(sm[sensor])setField('sensor',sm[sensor]);
 const mode=String(p.lpPrintMode||'').toLowerCase();
 if(mode==='tt'||mode==='thermal'||mode==='thermal_transfer')setField('ribbon','ON');
 else if(mode==='dt'||mode==='direct'||mode==='direct_thermal')setField('ribbon','OFF');
 const dir=Number(p.lpPrintDir);
 if(dir===180||dir===1)setField('dir','1');else if(dir===0)setField('dir','0');
 ['sensor','ribbon','dir'].forEach(syncSelect);
 caption();
 return true;
}
function loadSavedProfile(){
 const sel=$('ldg_saved'),list=readOldProfiles();
 let p=null;
 if(sel&&sel.value!==undefined&&sel.value!==null&&sel.value!==''){
  const idx=Number(sel.value);
  if(Number.isInteger(idx)&&idx>=0&&idx<list.length)p=list[idx];
 }
 if(!p)p=list[0];
 if(!p)return false;
 loadOldProfileIntoForm(p);
 themedToast('Profile loaded');
 return true;
}
function savedProfilesHtml(){
 const list=readOldProfiles();
 if(!list.length)return '';
 const opts=list.map((p,i)=>`<option value="${i}">${escHtml(p.name||('Profile '+(i+1)))}</option>`).join('');
 return `<section data-tab="set" class="ldg-saved" hidden><h2>Saved profiles</h2><select id="ldg_saved" aria-label="Saved profile">${opts}</select><div class="ldg-single"><button type="button" class="btn b" onclick="loadSavedProfile()">Load profile</button></div></section>`;
}

function fieldHtml(vals){
 return F.map(([i,n,d])=>{
  if(Array.isArray(d)){
   const opts=d.map(o=>`<option${String(o)===String(vals[i])?' selected':''}>${o}</option>`).join('');
   return `<div class="ldg-row"><label for="${i}">${n}</label><select id="${i}" aria-label="${escHtml(n)}">${opts}</select></div>`;
  }
  return `<div class="ldg-row"><label for="${i}">${n}</label><input id="${i}" type="number" step="0.1" value="${escHtml(vals[i])}"></div>`;
 }).join('');
}
function modelHtml(){
 let saved=null;try{const s=ls();saved=s?s.getItem('model'):null}catch(e){}
 const wanted=saved||MODELS.TSPL[0];
 return Object.entries(MODELS).map(([l,a])=>`<optgroup label="${l}">${a.map(m=>`<option data-l="${l}"${m===wanted?' selected':''}>${m}</option>`).join('')}</optgroup>`).join('');
}
function render(){
 const vals=initialValues();
 return `<div class="ldg" id="ldg">
<div class="ldg-head"><h1>Label Diagnostic</h1><div id="state"><span id="dot"></span><span id="msg">Not connected</span></div></div>
<div class="ldg-main">
<div id="stage" data-tab="home"><svg viewBox="0 0 300 44" role="img" aria-label="Label preview"><path id="tag" class="ldg-tag" d="M8 2H190Q196 2 196 8V17H288a5 5 0 010 10H196V36Q196 42 190 42H8Q2 42 2 36V8Q2 2 8 2Z"/><path class="ldg-perf" d="M76 5V39" stroke-dasharray="3 3"/><path class="ldg-bars" d="M94 12v14m4-14v14m6-14v14m3-14v14m7-14v14m4-14v14m6-14v14m5-14v14m3-14v14m7-14v14m4-14v14" stroke-width="2"/><text class="ldg-brand" x="16" y="28" font-size="16" font-weight="700">MEXIGO</text><text class="ldg-code" x="94" y="37" font-size="10">12345678</text></svg><span id="size">${escHtml(captionText(vals))}</span></div>
<section data-tab="home"><h2>Printer model</h2><select id="model" aria-label="Printer model">${modelHtml()}</select></section>
<section data-tab="home"><h2>Connection</h2><select id="dev" aria-label="Connection"><option value="">${escHtml(connectionLabel())}</option></select>
<div class="g ldg-actions"><button type="button" class="btn b" onclick="connect()">Connect</button><button type="button" class="btn o" onclick="getStatus()">Get status</button></div>
<div id="statusNote" class="ldg-note" hidden>Status needs the Android app</div></section>
<section data-tab="home"><h2>Printer functions</h2><div class="g ldg-actions">
<button type="button" class="btn b" onclick="calibrate()">Calibrate sensor</button><button type="button" class="btn b" onclick="testPage()">Print test page</button>
<button type="button" class="btn o" onclick="feed()">Feed one label</button><button type="button" class="btn o" onclick="restart()">Restart printer</button>
</div></section>
<section data-tab="set" hidden><h2>Configuration</h2><div class="g" id="form">${fieldHtml(vals)}</div>
<div class="g ldg-actions"><button type="button" class="btn b" onclick="send(config())">Apply to printer</button><button type="button" class="btn o" onclick="save()">Save profile</button></div></section>
<section data-tab="set" hidden><h2>Remote support</h2><div class="ldg-stack"><button type="button" class="btn b" onclick="shareCfg()">Share my settings</button><textarea id="code" rows="3" placeholder="Paste settings code here"></textarea><button type="button" class="btn o" onclick="importCfg()">Import settings</button></div></section>
${savedProfilesHtml()}
<section data-tab="con" hidden><h2>Command tool</h2><div class="ldg-stack"><textarea id="cmd" rows="3" placeholder="SELFTEST"></textarea><button type="button" class="btn b" onclick="run()">Send command</button></div></section>
</div>
<nav class="ldg-tabs seg" aria-label="Label Diagnostic"><button type="button" data-t="home" class="on">Printer</button><button type="button" data-t="set">Settings</button><button type="button" data-t="con">Console</button></nav>
</div>`;
}

function init(){
 const root=$('ldg')||doc();
 const note=$('statusNote');if(note)note.hidden=true;
 const saved=readSavedCfg();
 F.forEach(([i])=>{if(Object.prototype.hasOwnProperty.call(saved,i)){const e=$(i);if(e)e.value=saved[i]==null?'':saved[i]}});
 const form=$('form');
 if(form&&!form.__ldgBound){
  form.__ldgBound=true;
  if(typeof form.addEventListener==='function'){
   form.addEventListener('focusin',e=>{
    if(e&&e.target&&e.target.tagName==='INPUT'){
     const runSel=()=>{try{if(typeof e.target.select==='function')e.target.select()}catch(_){}};
     if(typeof setTimeout==='function')setTimeout(runSel,50);else runSel();
    }
   });
   form.addEventListener('input',caption);
  }
 }
 const model=$('model');
 if(model){
  try{model.value=(function(){const s=ls();return s?s.getItem('model'):null})()||MODELS.TSPL[0]}catch(e){}
  model.onchange=()=>{try{const s=ls();if(s)s.setItem('model',model.value)}catch(e){}};
 }
 if(root&&typeof root.querySelectorAll==='function'){
  root.querySelectorAll('.ldg-tabs button').forEach(b=>{
   b.onclick=()=>tab(b.dataset?b.dataset.t:(b.getAttribute?b.getAttribute('data-t'):''));
  });
 }
 loadDevices();
 caption();
 enhanceSelects(root);
 tab('home');
 startConnectionWatch();
}

const api={tab,show,send,config,zplConfig,save,loadDevices,connect,getStatus,onStatus,calibrate,feed,run,testPage,restart,shareCfg,importCfg,caption,loadSavedProfile};
Object.keys(api).forEach(k=>{
 G[k]=api[k];
 if(typeof globalThis!=='undefined'&&globalThis!==G)globalThis[k]=api[k];
});

if(typeof V!=='undefined')V.labeldiag=render;
if(typeof AFTER!=='undefined')AFTER.labeldiag=init;
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:this));

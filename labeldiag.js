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

/* Common */
let fallbackAndroid=null;
const initialAndroid=G.Android||(typeof globalThis!=='undefined'&&globalThis!==G?globalThis.Android:null)||null;
function show(t,c){
 const m=$('msg');if(m)m.textContent=t;
 const d=$('dot');if(d&&d.style)d.style.background=c||'var(--mut)';
}
function notifyNeedsApp(){
 show('Needs the Android app','var(--gold)');
 sayAlert('Needs the Android app');
}
if(!initialAndroid){
 fallbackAndroid={_ldgStub:true,devices:()=>'[]',connect(){notifyNeedsApp()},send(){notifyNeedsApp()},status(){notifyNeedsApp()},share(){notifyNeedsApp()}};
 G.Android=fallbackAndroid;
 if(typeof globalThis!=='undefined'&&globalThis!==G)globalThis.Android=fallbackAndroid;
}else if(G.Android!==initialAndroid){
 G.Android=initialAndroid;
}
function android(){return G.Android||fallbackAndroid}
function isBrowser(){const a=G.Android;return !a||a._ldgStub===true}

function base64Fallback(raw){
 const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
 let out='';
 for(let i=0;i<raw.length;i+=3){
  const a=raw.charCodeAt(i)&255;
  const hasB=i+1<raw.length,hasC=i+2<raw.length;
  const b=hasB?raw.charCodeAt(i+1)&255:0;
  const c=hasC?raw.charCodeAt(i+2)&255:0;
  out+=chars[a>>2]+chars[((a&3)<<4)|(b>>4)]+(hasB?chars[((b&15)<<2)|(c>>6)]:'=')+(hasC?chars[c&63]:'=');
 }
 return out;
}
function encodeCommand(t){
 const raw=(t+'\r\n').replace(/[^\x00-\xFF]/g,'');
 if(typeof btoa==='function')return btoa(raw);
 if(typeof G.btoa==='function')return G.btoa(raw);
 return base64Fallback(raw);
}
function send(t){const a=android();if(a&&a.send)a.send(encodeCommand(t))}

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

/* Bluetooth connection */
function loadDevices(){
 const dev=$('dev');if(!dev)return;
 const list=JSON.parse(android().devices()||'[]');
 dev.innerHTML=list.map(d=>`<option value="${d.mac}">${String(d.name).replace(/</g,'')}</option>`).join('');
}
function connect(){
 if(isBrowser()){notifyNeedsApp();return}
 if(!v('dev'))return loadDevices();
 show('Connecting...');
 android().connect(v('dev'));
}

/* Printer status */
function tsplStatus(){android().status()}
function getStatus(){
 if(isBrowser()){notifyNeedsApp();return}
 return zpl()?sayAlert('Live status is not available for ZPL printers yet'):tsplStatus();
}
function onStatus(c){
 if(c<0)return show('No status reply','var(--bad)');
 const e=[[1,'Head open'],[2,'Paper jam'],[4,'Out of paper'],[8,'Out of ribbon'],[16,'Paused'],[32,'Printing'],[128,'Error']].filter(([b])=>c&b).map(x=>x[1]);
 show(e.join(', ')||'Ready',e.length?'var(--gold)':'var(--ok)');
}

/* Printer functions */
function tsplCalibrate(){
 const s=v('sensor');
 if(s==='CONTINUOUS')return sayAlert('Continuous media needs no calibration');
 send(tsplConfig()+'\r\n'+(s==='GAP'?'GAPDETECT':'BLINEDETECT'));
}
function calibrate(){
 if(isBrowser()){notifyNeedsApp();return}
 return zpl()?send(zplConfig()+'\r\n~JC'):tsplCalibrate();
}
function tsplFeed(){send(tsplConfig()+'\r\nFORMFEED')}
function feed(){return zpl()?send('~PH'):tsplFeed()}
function baseRun(){
 if(/INITIALPRINTER|KILL|~!F/i.test(v('cmd')))return sayAlert('This command is blocked to protect printer settings');
 if(v('cmd'))send(v('cmd').replace(/\r?\n/g,'\r\n'));
}
function run(){
 if(/\^JUF|\^JUN/i.test(v('cmd')))return sayAlert('This command is blocked');
 return baseRun();
}
function testPage(){send(zpl()?'~WC':'SELFTEST')}
function restart(){send(zpl()?'~JR':'\x1b!R')}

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
 const a=android();
 if(a&&a.share)a.share(JSON.stringify(d));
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
 try{if(typeof toast==='function')toast('Profile loaded')}catch(e){}
 return true;
}
function savedProfilesHtml(){
 const list=readOldProfiles();
 if(!list.length)return '';
 const opts=list.map((p,i)=>`<option value="${i}">${escHtml(p.name||('Profile '+(i+1)))}</option>`).join('');
 return `<section data-tab="set" class="ldg-saved" hidden><h2>Saved profiles</h2><select id="ldg_saved" data-native>${opts}</select>
<button onclick="loadSavedProfile()">Load profile</button></section>`;
}

function fieldHtml(vals){
 return F.map(([i,n,d])=>{
  if(Array.isArray(d)){
   const opts=d.map(o=>`<option${String(o)===String(vals[i])?' selected':''}>${o}</option>`).join('');
   return `<label>${n}<select id="${i}" data-native>${opts}</select></label>`;
  }
  return `<label>${n}<input id="${i}" type="number" step="0.1" value="${escHtml(vals[i])}"></label>`;
 }).join('');
}
function modelHtml(){
 let saved=null;try{const s=ls();saved=s?s.getItem('model'):null}catch(e){}
 const wanted=saved||MODELS.TSPL[0];
 return Object.entries(MODELS).map(([l,a])=>`<optgroup label="${l}">${a.map(m=>`<option data-l="${l}"${m===wanted?' selected':''}>${m}</option>`).join('')}</optgroup>`).join('');
}
function render(){
 const vals=initialValues();
 const web=isBrowser()?'<div id="web">Needs the Android app</div>':'<div id="web" hidden>Needs the Android app</div>';
 return `<div class="ldg" id="ldg">
<div class="ldg-head"><h1>Label Diagnostic</h1><div id="state"><span id="dot"></span><span id="msg">Not connected</span></div></div>
<div class="ldg-main">${web}
<div id="stage" data-tab="home"><svg viewBox="0 0 300 44" role="img" aria-label="Label preview"><path id="tag" class="ldg-tag" d="M8 2H190Q196 2 196 8V17H288a5 5 0 010 10H196V36Q196 42 190 42H8Q2 42 2 36V8Q2 2 8 2Z"/><path class="ldg-perf" d="M76 5V39" stroke-dasharray="3 3"/><path class="ldg-bars" d="M94 12v14m4-14v14m6-14v14m3-14v14m7-14v14m4-14v14m6-14v14m5-14v14m3-14v14m7-14v14m4-14v14" stroke-width="2"/><text class="ldg-brand" x="16" y="28" font-size="16" font-weight="700">MEXIGO</text><text class="ldg-code" x="94" y="37" font-size="10">12345678</text></svg><span id="size">${escHtml(captionText(vals))}</span></div>
<section data-tab="home"><h2>Printer model</h2><select id="model" data-native>${modelHtml()}</select></section>
<section data-tab="home"><h2>Connection</h2><select id="dev" data-native></select>
<div class="g" style="margin-top:10px"><button onclick="connect()">Connect</button><button class="s" onclick="getStatus()">Get status</button></div></section>
<section data-tab="home"><h2>Printer functions</h2><div class="g">
<button onclick="calibrate()">Calibrate sensor</button><button onclick="testPage()">Print test page</button>
<button class="s" onclick="feed()">Feed one label</button><button class="s" onclick="restart()">Restart printer</button>
</div></section>
<section data-tab="set" hidden><h2>Configuration</h2><div class="g" id="form">${fieldHtml(vals)}</div>
<div class="g" style="margin-top:12px"><button onclick="send(config())">Apply to printer</button><button class="s" onclick="save()">Save profile</button></div></section>
<section data-tab="set" hidden><h2>Remote support</h2><button onclick="shareCfg()">Share my settings</button><textarea id="code" rows="3" placeholder="Paste settings code here"></textarea><button onclick="importCfg()">Import settings</button></section>
${savedProfilesHtml()}
<section data-tab="con" hidden><h2>Command tool</h2><textarea id="cmd" rows="3" placeholder="SELFTEST"></textarea>
<button onclick="run()">Send command</button></section>
</div>
<nav class="ldg-tabs" aria-label="Label Diagnostic"><button data-t="home">Printer</button><button data-t="set">Settings</button><button data-t="con">Console</button></nav>
</div>`;
}

function init(){
 const web=$('web');if(web)web.hidden=!isBrowser();
 const saved=readSavedCfg();
 F.forEach(([i])=>{if(Object.prototype.hasOwnProperty.call(saved,i)){const e=$(i);if(e)e.value=saved[i]==null?'':saved[i]}});
 const form=$('form');
 if(form&&!form.__ldgBound){
  form.__ldgBound=true;
  if(typeof form.addEventListener==='function'){
   form.addEventListener('focusin',e=>{
    if(e&&e.target&&e.target.tagName==='INPUT'){
     const run=()=>{try{if(typeof e.target.select==='function')e.target.select()}catch(_){}};
     if(typeof setTimeout==='function')setTimeout(run,50);else run();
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
 const root=$('ldg')||doc();
 if(root&&typeof root.querySelectorAll==='function'){
  root.querySelectorAll('.ldg-tabs button').forEach(b=>{
   b.onclick=()=>tab(b.dataset?b.dataset.t:(b.getAttribute?b.getAttribute('data-t'):''));
  });
 }
 loadDevices();
 caption();
 tab('home');
}

const api={tab,show,send,config,zplConfig,save,loadDevices,connect,getStatus,onStatus,calibrate,feed,run,testPage,restart,shareCfg,importCfg,caption,loadSavedProfile};
Object.keys(api).forEach(k=>{
 G[k]=api[k];
 if(typeof globalThis!=='undefined'&&globalThis!==G)globalThis[k]=api[k];
});

if(typeof V!=='undefined')V.labeldiag=render;
if(typeof AFTER!=='undefined')AFTER.labeldiag=init;
})(typeof window!=='undefined'?window:(typeof globalThis!=='undefined'?globalThis:this));

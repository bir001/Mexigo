/* PRINT: any paper size, 8 bill templates, text or graphic ESC/POS, native app / RawBT / Bluetooth / USB / system dialog */
const FMT={58:'2 inch',80:'3 inch',104:'4 inch',a5:'A5',a4:'A4',custom:'Custom'};
const FMTD={58:'58mm roll',80:'80mm roll',104:'104mm roll',a5:'148 × 210 mm',a4:'210 × 297 mm',custom:'Your own width'};
const TPLS=[['classic','Classic','Name, then qty × rate and amount'],['oneline','One line','Name   1x20   40'],['table','Table','Item | Qty | Rate | Amt'],['compact','Compact','Name   x2   amount'],['minimal','Minimal','Name ........ amount'],['gst','GST detail','Shows GST % on every item'],['bold','Bold','Bold items and big total'],['dotted','Dotted','Name .......... amount']];
const Paper={
 sheet:()=>['a4','a5'].includes(DB.d.set.paper),
 mm(){const s=DB.d.set;return s.paper==='custom'?(+s.cw||80):({58:58,80:80,104:104}[s.paper]||80)},
 dots(){const s=DB.d.set;if(s.paper==='custom'){const m=this.mm();return Math.floor(m<=60?m-10:m-8)*8}return{58:384,80:576,104:832}[s.paper]||576},
 chars(){return Math.max(16,Math.floor(this.dots()/12))},
 label(){const s=DB.d.set;return FMT[s.paper]+(s.paper==='custom'?' '+this.mm()+'mm':'')}
};
const SAMPLE={no:101,t:Date.now(),cust:'Ravi',phone:'',items:[{name:'Rice 1kg',qty:1,price:60,gst:5},{name:'Biscuit Pack',qty:2,price:10,gst:12},{name:'Cold Drink',qty:3,price:40,gst:18}],sub:200,disc:0,tax:16.4,total:216,pay:'Cash'};
const itemDiscAmtForPrint=i=>{const g=(+i.price||0)*(+i.qty||0),d=i&&i.itemDiscount;if(!d||!g)return 0;const v=Math.max(0,+d.v||0);return Math.min(g,d.t==='amt'?v:g*v/100)};
const billIdiscForPrint=b=>{const c=(b&&Array.isArray(b.items)?b.items:[]).reduce((s,i)=>s+itemDiscAmtForPrint(i),0);return c||+(b&&b.idisc)||0};
/* STEP 17: amount still payable on a bill. Returns and any recorded paid amount reduce it. */
function billQrAmount(b){if(!b)return 0;const D=(typeof DB!=='undefined'&&DB.d)||{};
 const t=+b.total||0,r=(D.rets||[]).filter(x=>x.billId===b.id).reduce((s,x)=>s+(+x.amt||0),0);
 return Math.max(0,Math.round((t-r-(+b.paidAmt||0))*100)/100)}
/* STEP 9: shared A4/A5 paper geometry. Thermal rolls keep using s.margin. */
const DOC_MARGIN_DEF={A4:12,A5:8};
function docMarginMm(size){
 const sz=String(size||'A4').toUpperCase()==='A5'?'A5':'A4',key=sz==='A5'?'a5Margin':'a4Margin';
 const s=(typeof DB!=='undefined'&&DB.d&&DB.d.set)||{},v=+s[key];
 return Number.isFinite(v)&&v>=0?Math.min(40,v):DOC_MARGIN_DEF[sz];
}
function docPrintCss(size,marginMm,printOnly){
 const sz=String(size||'A4').toUpperCase()==='A5'?'A5':'A4';
 const w=sz==='A5'?148:210,h=sz==='A5'?210:297;
 const mm=marginMm===undefined||marginMm===null?docMarginMm(sz):Math.max(0,Math.min(40,+marginMm||0));
 const layout=`*{box-sizing:border-box}
html,body{margin:0;padding:0;background:#fff}
table{width:100%;max-width:100%;border-collapse:collapse;table-layout:fixed}
th,td{overflow-wrap:anywhere;word-wrap:break-word;word-break:break-word}
thead{display:table-header-group}
tr{page-break-inside:avoid;break-inside:avoid}
.items th:nth-child(1),.items td:nth-child(1){width:6%}
.items th:nth-child(2),.items td:nth-child(2){width:31%}
.items th:nth-child(3),.items td:nth-child(3){width:11%}
.items th:nth-child(4),.items td:nth-child(4){width:10%}
.items th:nth-child(5),.items td:nth-child(5){width:12%}
.items th:nth-child(6),.items td:nth-child(6){width:6%}
.items th:nth-child(7),.items td:nth-child(7){width:8%}
.items th:nth-child(8),.items td:nth-child(8){width:16%}
.a4-table th:first-child,.a4-table td:first-child{width:7%}
.a4-table th:nth-child(2),.a4-table td:nth-child(2){width:30%}
.a4-table th:last-child,.a4-table td:last-child{width:14%}
.a4-bottom,.a4-tax,.a4-grand,.a4-sign,.a4-words,.a4-terms,.sign,.totals,.box.words,.box.hsn,.a4-top,.a4-party,.a4-meta,.box.two,.box.title{page-break-inside:avoid;break-inside:avoid}
.a4-foot,.last{page-break-inside:avoid;break-inside:avoid}`;
 const printBlock=`@media print{@page{size:${sz};margin:${mm}mm}
.page,.doc-sheet,.pg,.rc.a4doc{width:auto;min-height:0;padding:0;margin:0}
${layout}}`;
 if(printOnly)return printBlock;
 return `@page{size:${sz};margin:0}
.page,.doc-sheet,.pg{width:${w}mm;min-height:${h}mm;margin:0 auto;padding:${mm}mm;box-sizing:border-box}
.pg{page-break-after:always;break-after:page}
.pg:last-child{page-break-after:auto;break-after:auto}
.rc.a4doc{width:${w}mm;min-height:${h}mm;margin:0 auto;padding:${mm}mm;box-sizing:border-box}
${layout}
${printBlock}
`;
}
/* ---- printer connection gate: a chosen but offline printer must never fall back to the system print dialog ---- */
let printerResume=null,printerTimer=null;
function printerReady(){try{
 if(typeof Native!=='undefined'&&Native.on){const s=btState();return !!(s&&s.k==='ok')}
 const c=(DB.d.set&&DB.d.set.conn)||'';
 if(c==='rawbt')return true;
 if(c==='browser')return !!String((DB.d.set&&DB.d.set.pname)||'').trim();
 if(c==='bt')return !!(typeof Thermal!=='undefined'&&Thermal.dev&&Thermal.dev.gatt&&Thermal.dev.gatt.connected);
 if(c==='usb')return !!(typeof Thermal!=='undefined'&&Thermal.usb&&Thermal.usb.opened);
 return false}catch(e){return false}}
async function printerOk(){
 if(printerReady())return true;
 toast('Connecting…');
 if(typeof Native!=='undefined'&&Native.on){
  if(Native.has()&&!Native.pst){try{Native.raw('status')}catch(e){}
   for(let i=0;i<10;i++){await new Promise(r=>setTimeout(r,120));if(Native.pst)break}}
  if(printerReady())return true;
  try{Native.raw('reconnect')}catch(e){}
  for(let i=0;i<64;i++){await new Promise(r=>setTimeout(r,125));if(printerReady())return true}
  return false}
 if(typeof Thermal!=='undefined'){try{await Thermal.ready()}catch(e){}
  for(let i=0;i<64;i++){if(printerReady())return true;await new Promise(r=>setTimeout(r,125))}}
 return printerReady()}
function printerStop(){if(printerTimer){clearInterval(printerTimer);printerTimer=null}}
function printerPrompt(resume,msg){
 printerStop();printerResume=typeof resume==='function'?resume:null;
 openSheet(`<h3>Printer not connected</h3><p class="mut" style="margin:0 0 4px">${msg||'Connect your label printer to print.'}</p><div class="acts"><button class="btn b" onclick="printerConnect()">${I('bt',18)} Connect printer</button><button class="btn o" onclick="printerCancel()">Cancel</button></div>`)}
function printerCancel(){printerStop();printerResume=null;closeAll();toast('Printer not connected')}
function printerDone(){printerStop();const cb=printerResume;printerResume=null;closeAll();toast('Printer connected');setTimeout(()=>{try{cb&&cb()}catch(e){}},80)}
function printerState(){try{
 if(typeof Native!=='undefined'&&Native.on){const st=btState(),nm=(Native.printer()||{}).name||'';if(st.k==='ok')return{k:'ok',t:'Connected'+(nm?': '+nm:''),name:nm};if(st.k==='none')return{k:'bad',t:'Not connected',name:''};return{k:'warn',t:'Connecting…',name:nm}}
 const s=DB.d.set||{},c=s.conn||'',nm=String(s.pname||'').trim();
 if(c==='rawbt')return{k:'ok',t:'Connected: RawBT',name:'RawBT'};
 if(c==='browser')return nm?{k:'ok',t:'Connected: '+nm,name:nm}:{k:'bad',t:'Not connected',name:''};
 if(c==='bt'||c==='usb')return printerReady()?{k:'ok',t:'Connected'+(nm?': '+nm:''),name:nm}:{k:'warn',t:'Connecting…',name:nm};
 return{k:'bad',t:'Not connected',name:''}}catch(e){return{k:'bad',t:'Not connected',name:''}}}
function printerChip(){const s=printerState();return `<button type="button" class="pstat ${s.k}" onclick="printerHub()" title="Printer status">${esc(s.t)}</button>`}
function fastChipHtml(){try{const on=typeof Thermal!=='undefined'?Thermal.fast:false;return `<div class="ldchips" style="margin:8px 0 0"><button type="button" class="${on?'on':''}" data-fast onclick="printerFast()" title="Fast sends bigger chunks with almost no wait">⚡ Fast mode ${on?'ON':'OFF'}</button></div>`}catch(e){return''}}
function printerFast(){if(typeof Thermal==='undefined')return;Thermal.setFast(!Thermal.fast);const on=Thermal.fast;document.querySelectorAll('[data-fast]').forEach(b=>{b.classList.toggle('on',on);b.textContent='⚡ Fast mode '+(on?'ON':'OFF')})}
function printerSaved(){const a=DB.d.set&&DB.d.set.savedPrinters;return Array.isArray(a)?a.slice(0,3):[]}
function printerCurProfileId(){try{if(typeof LD!=='undefined'&&LD.T&&LD.T.profileId)return LD.T.profileId;const o=JSON.parse(localStorage.getItem('mx_studio_v1')||'{}');return o.printProfileId||''}catch(e){return''}}
function printerSaveSaved(lang,id){try{const s=DB.d.set||{},nm=String(s.pname||(typeof printerState==='function'?printerState().name:'')||'').trim();if(!nm)return;const a=printerSaved().filter(x=>String(x.name||'').toLowerCase()!==nm.toLowerCase());a.unshift({name:nm,conn:s.conn||'browser',id:String(id||s.pid||''),lang:lang||s.lpLang||'',profileId:printerCurProfileId()});s.savedPrinters=a.slice(0,3);DB.save()}catch(e){}}
function printerSavedState(p){try{const s=DB.d.set||{};if((p.conn||'bt')==='rawbt')return'ok';const same=(p.id&&s.pid&&p.id===s.pid)||(p.name&&s.pname&&p.name===s.pname);return same?(printerReady()?'ok':'warn'):'warn'}catch(e){return'warn'}}
function langLabel(k){return({tspl:'TSPL',escpos:'ESC/POS',cpcl:'CPCL',zpl:'ZPL',epl:'EPL'})[k]||String(k||'').toUpperCase()}
function printerLangRow(){const s=DB.d.set||{},cur=s.lpLang||'auto',txt=cur==='auto'?'Not detected — choose language':'Detected: '+langLabel(cur);return `<div class="lpstrip"><div><small>Printer language</small><b>${esc(txt)}</b><div class="lpcal2">Saved with this printer</div></div><button class="btn o sm" onclick="printerLangSheet()">${I('sliders',15)} Change</button></div>`}
function printerLangSheet(msg){const s=DB.d.set||{},cur=s.lpLang||'auto';openSheet(`<h3>Printer language</h3><p class="mut">${esc(msg||(cur==='auto'?'Not detected — choose language':'Detected: '+langLabel(cur)))}</p><div class="ldchips" style="margin:8px 0">${['tspl','escpos','cpcl','zpl','epl'].map(k=>`<button type="button" class="${cur===k?'on':''}" onclick="printerSetLang('${k}')">${langLabel(k)}</button>`).join('')}</div><button class="btn b w" onclick="printerTestLang()">${I('printer',16)} Test print</button><button class="btn o w" style="margin-top:8px" onclick="printerHub()">Back</button>`)}
function printerSetLang(lang){DB.d.set.lpLang=lang;DB.save();printerSaveSaved(lang);toast('Printer language: '+langLabel(lang));printerLangSheet('Saved: '+langLabel(lang))}
async function printerTestLang(){const lang=(DB.d.set||{}).lpLang;if(!lang||lang==='auto')return toast('Choose a language first');if(!(await printerOk()))return printerFail('Printer not found. Turn it on and keep it close.');try{await Thermal.send(langTestBytes(lang));toast(langLabel(lang)+' test print sent')}catch(e){toast('Test failed: '+(e.message||e))}}
function printerFail(msg){openSheet(`<h3>Printer not connected</h3><p class="mut" style="margin:0 0 10px">${msg||'Printer not found. Turn it on and keep it close.'}</p><div class="acts"><button class="btn b" onclick="printerConnect()">${I('bt',18)} Retry</button><button class="btn o" onclick="printerCancel()">Cancel</button></div>`)}
function printerHub(){if(typeof Native!=='undefined'&&Native.on){printerNativeSheet();try{Native.raw('status')}catch(e){}return}
 const s=DB.d.set||{},st=printerState(),a=printerSaved();
 openSheet(`<h3>Printer</h3><div class="lpstrip"><div><small>Current printer</small><b>${esc(st.name||(s.conn==='rawbt'?'RawBT':'No printer'))}</b><span class="lpcal2">${esc(st.t)} • ${esc(String(s.conn||'browser').toUpperCase())}</span></div><button class="btn o sm" onclick="printerConnect()">${st.k==='ok'?'Reconnect':'Connect'}</button></div>
 <button class="btn b w" onclick="printerAddSheet()">${I('plus',18)} Add printer</button>
 <label class="lb" style="margin-top:12px">Paired printers</label>${a.length?a.map((p,i)=>`<div class="mxrow" role="button" tabindex="0" onclick="printerUseSaved(${i})"><span class="mxdot ${printerSavedState(p)}"></span><div class="mxmain"><b>${esc(p.name)}</b><small>${esc(String(p.conn||'bt').toUpperCase())}${p.lang?' • '+esc(langLabel(p.lang)):''} · ${printerSavedState(p)==='ok'?'Connected':'Tap to connect'}</small></div><button class="btn o sm" onclick="event.stopPropagation();printerUseSaved(${i})">Connect</button><button class="btn o sm" onclick="event.stopPropagation();printerRenameSaved(${i})" title="Rename">${I('tag',16)}</button></div>`).join(''):'<p class="mut" style="font-size:12.5px">None yet. Connect a printer to save it here.</p>'}
 <p class="muted" style="font-size:12px;margin-top:8px">${a.length}/3 saved. Tap a paired printer to connect.</p>${String(s.pname||'').trim()?`<button class="btn o w" style="margin-top:8px" onclick="printerForget()">Forget current printer</button>`:''}`)}
/* native.js falls back to Settings when Native.on is false; keep the header Bluetooth button on the printer sheet. */
function btClick(){printerHub();if(typeof Native!=='undefined'&&Native.on){try{Native.raw('status')}catch(e){}}}
function printerAddSheet(msg){openSheet(`<h3>Add printer</h3><p class="mut" style="margin:0 0 4px">${esc(msg||'Next, your phone will show its Bluetooth list. Pick your label printer.')}</p><div class="acts"><button class="btn b" onclick="printerPick(false)">OK</button><button class="btn o" onclick="printerHub()">Cancel</button></div><p class="mut" style="font-size:12px;margin:10px 0 6px">Can't see your printer?</p><button class="btn o w" onclick="printerPick(true)">Show all devices</button><button class="btn o w" style="margin-top:8px" onclick="printerPickUSB()">USB / OTG printer</button>`)}
function btMsg(e){const m=String((e&&e.message)||e||'');if(/cancel|user cancelled|chooser/i.test(m))return 'Bluetooth list closed. Tap Add printer to try again.';if(/bluetooth|adapter|powered|not available/i.test(m))return 'Bluetooth is off. Turn it on.';if(/permission|denied|notallowed/i.test(m))return 'Bluetooth permission denied. Allow it in Chrome settings.';return 'Printer not found. Turn it on and keep it close.'}
async function printerPick(all){if(typeof Native!=='undefined'&&Native.on){printerNativeSheet();return}if(typeof Thermal==='undefined'||!navigator.bluetooth)return printerFail('Bluetooth is off. Turn it on.');try{await Thermal.pairBT(!!all)}catch(e){return printerFail(btMsg(e))}if(!printerReady())return printerFail('Printer not found. Turn it on and keep it close.');const s=DB.d.set,old=printerSaved().find(x=>String(x.name||'').toLowerCase()===String(s.pname||'').toLowerCase());if(!old||!old.lang)s.lpLang='auto';printerSaveSaved(old&&old.lang);await printerAfterConnect()}
async function printerPickUSB(){if(typeof Thermal==='undefined'||!navigator.usb)return printerFail('USB printing needs Chrome and an OTG cable.');try{await Thermal.pairUSB()}catch(e){return printerFail(btMsg(e))}if(!printerReady())return printerFail('Printer not found. Turn it on and keep it close.');const s=DB.d.set,old=printerSaved().find(x=>String(x.name||'').toLowerCase()===String(s.pname||'').toLowerCase());if(!old||!old.lang)s.lpLang='auto';printerSaveSaved(old&&old.lang);await printerAfterConnect()}
async function printerAfterConnect(){if(typeof LabelPrint==='undefined')return printerHub();const s=DB.d.set||{},cur=printerSaved().find(x=>String(x.name||'').toLowerCase()===String(s.pname||'').toLowerCase());let lang=(cur&&cur.lang&&cur.lang!=='auto')?cur.lang:'';if(!lang)lang=LabelPrint.langFromName(s.pname||'');if(!lang&&typeof Thermal!=='undefined'&&Thermal.probeLang){toast('Detecting printer language…');try{lang=await Thermal.probeLang()}catch(e){}}if(lang){s.lpLang=lang;DB.save();printerSaveSaved(lang);toast('Detected: '+langLabel(lang));printerHub()}else{s.lpLang='auto';DB.save();printerSaveSaved();printerLangSheet('Not detected — choose language')}}
async function printerUseSaved(i){const p=printerSaved()[i];if(!p)return;const s=DB.d.set;s.pname=p.name;s.conn=p.conn||'bt';s.pid=p.id||'';if(p.lang)s.lpLang=p.lang;
 if(p.profileId){try{const a=typeof LD!=='undefined'&&LD.profileList?LD.profileList():[],pr=a.find(x=>x.id===p.profileId);if(pr){['lpDpi','lpSpeed','lpDensity','lpPrintMode','lpSensor','lpPrintDir','lpX','lpY','lpGap','lpDelay'].forEach(k=>{if(pr[k]!==undefined)s[k]=pr[k]});if(!p.lang&&pr.lpLang&&pr.lpLang!=='auto')s.lpLang=pr.lpLang}}catch(e){}}
 DB.save();if((p.conn||'bt')==='rawbt'||(p.conn||'bt')==='browser'){toast('Printer ready: '+p.name);return printerHub()}
 try{await Thermal.connectSaved(p);printerSaveSaved(p.lang,p.id);toast('Connected: '+p.name);printerHub()}catch(e){toast('Saved printer not available. Choose it again.');printerAddSheet('Saved printer not available. '+(p.name?p.name+' is not in this browser\'s Bluetooth list.':''))}}
async function printerRenameSaved(i){const p=printerSaved()[i];if(!p)return;const v=await mxPrompt('Printer name',p.name);if(v===null||v===undefined)return;const nm=String(v).trim().slice(0,32);if(!nm)return toast('Enter a name');const s=DB.d.set,a=printerSaved();a[i]={...p,name:nm};s.savedPrinters=a;if(String(s.pname||'')===p.name)s.pname=nm;DB.save();printerHub()}
function printerForget(){const s=DB.d.set;s.pname='';s.pid='';DB.save();toast('Printer forgotten');printerHub()}
async function printerTestConnection(){if(!printerReady())return printerFail('Printer not found. Turn it on and keep it close.');try{if(typeof Thermal!=='undefined'&&Thermal.send){const b=Uint8Array.from([27,64,10,84,101,115,116,32,79,75,10,10]);await Thermal.send(b)}toast('Test sent — check the printer');printerSaveSaved()}catch(e){toast('Test failed: '+(e.message||e))}}
function printerWatch(){
 printerStop();let n=0;
 printerTimer=setInterval(()=>{n++;
  if(printerReady())return printerDone();
  const sh=$('#sheet');
  if(n>240||!sh||!sh.classList.contains('open')){printerStop();printerResume=null;toast('Printer not connected')}
 },250)}
function printerConnect(){
 printerStop();
 if(typeof Native!=='undefined'&&Native.on){printerNativeSheet();try{Native.raw('status')}catch(e){}return}
 if(DB.d.set.conn==='usb')return printerPickUSB();
 printerAddSheet()
}
/* ---- Native app: themed BLE scan list from the bridge (native.js stays untouched) ---- */
let printerNativeTimer=null;
function printerNativeSheet(){const p=(typeof Native!=='undefined'&&Native.printer())||{};openSheet(`<h3>Printer</h3>${Native.card()}<button class="btn b w" style="margin-top:8px" onclick="printerNativeScan()">${I('bt',18)} ${Native.scanning?'Searching…':'Search nearby printers'}</button><div id="mxnat" style="margin-top:10px">${printerNativeList()}</div><div class="acts" style="margin-top:8px"><button class="btn o" onclick="Native.tab='usb';printerSheet()">USB</button><button class="btn o" onclick="Native.tab='lan';printerSheet()">LAN / Wi-Fi</button></div>${p&&p.type?`<button class="btn o w danger" style="margin-top:8px" onclick="Native.raw('clearPrinter');printerHub()">Remove printer</button>`:''}`);printerNativeWatch()}
function printerNativeList(){const a=(typeof Native!=='undefined'&&Native.devs&&Native.devs.bt)||[];return a.length?a.map((d,i)=>`<div class="mxrow" role="button" tabindex="0" onclick="printerNativePick(${i})"><span class="mxdot ${d.paired?'ok':'warn'}"></span><div class="mxmain"><b>${esc(d.name||'Printer')}</b><small>${esc(d.addr||'')}${d.paired?' • Paired':''}</small></div>${printerSignal(d.rssi)}<button class="btn o sm" onclick="event.stopPropagation();printerNativePick(${i})">Connect</button></div>`).join(''):`<p class="mut" style="font-size:12.5px">${Native.scanning?'Looking for nearby printers…':'Turn your printer on and tap Search.'}</p>`}
function printerSignal(r){if(r===undefined||r===null||!Number.isFinite(+r))return'';const n=Math.max(0,Math.min(4,Math.round((+r+100)/15)));return `<span class="mxbars" title="${Math.round(+r)} dBm">${[1,2,3,4].map(k=>`<i class="${k<=n?'on':''}" style="height:${3+k*3}px"></i>`).join('')}</span>`}
function printerNativeRefresh(){const el=$('#mxnat');if(el)el.innerHTML=printerNativeList()}
function printerNativeWatch(){if(printerNativeTimer)clearInterval(printerNativeTimer);printerNativeTimer=setInterval(()=>{if(!$('#mxnat')){clearInterval(printerNativeTimer);printerNativeTimer=null;return}printerNativeRefresh()},600)}
function printerNativeScan(){Native.scan();printerNativeRefresh()}
function printerNativePick(i){const d=(Native.devs&&Native.devs.bt||[])[i];if(!d)return;const s=DB.d.set;s.pname=d.name||'Bluetooth printer';s.conn='bt';s.pid=d.addr||'';const l=LabelPrint.langFromName(d.name||'');s.lpLang=l||'auto';DB.save();printerSaveSaved(l,d.addr);Native.pick('bt',i)}
const Print={busy:0,
 /* ---- neutral line model: text | LR | hr | cols ---- */
 model(b,kot,sym,tpl){const s=DB.d.set,tp=tpl||s.tpl,m=[],T=(t,al=0,bd=0,sz=0)=>m.push({t:String(t),al,bd,sz}),LR=(l,r,bd=0,sz=0,fill)=>m.push({l:String(l),r:String(r),bd,sz,fill}),H=()=>m.push({hr:1}),C=(c,bd=0)=>m.push({cols:c.map(x=>({t:String(x[0]),w:x[1],a:x[2]})),bd}),f=x=>(+x).toFixed(2);
  T(kot?'KOT':s.name,1,1,1);
  if(!kot){if(s.addr)T(s.addr,1);if(s.phone)T('Ph: '+s.phone,1);if((s.gst||b.gst)&&s.gstin)T('GSTIN: '+s.gstin,1);if(s.hdr)T(s.hdr,1);T(b.head||s.head,1,1)}
  H();T((kot?'KOT #':'Bill #')+b.no+(b.cancelled?' (CANCELLED)':''));T(fmtD(b.t));if(b.cust)T('Customer: '+b.cust+(b.phone?' '+b.phone:''));if(b.note)T(b.note);H();
  if(!kot&&tp==='table'){C([['Item',.44,'l'],['Qty',.12,'r'],['Rate',.22,'r'],['Amt',.22,'r']],1);H()}
  b.items.forEach(i=>{const a=f(i.qty*i.price),q=i.qty+'x'+i.price;
   if(kot)return LR(i.name,'x'+i.qty,1);
   if(tp==='oneline')C([[i.name,.5,'l'],[q,.27,'r'],[a,.23,'r']]);
   else if(tp==='bold')C([[i.name,.5,'l'],[q,.27,'r'],[a,.23,'r']],1);
   else if(tp==='table')C([[i.name,.44,'l'],[i.qty,.12,'r'],[i.price,.22,'r'],[a,.22,'r']]);
   else if(tp==='compact')C([[i.name,.64,'l'],['x'+i.qty,.12,'r'],[a,.24,'r']]);
   else if(tp==='minimal')LR(i.name,a);
   else if(tp==='dotted')LR(i.name+' x'+i.qty,a,0,0,'.');
   else if(tp==='gst'){T(i.name);LR('   '+i.qty+' x '+i.price+(i.gst?' +'+i.gst+'% GST':''),a)}
   else{T(i.name);LR('   '+i.qty+' x '+i.price,a)}});H();
  if(!kot){const idisc=billIdiscForPrint(b),rd=+b.round||0;LR('Subtotal',f(b.sub));if(idisc)LR('Item discounts','-'+f(idisc));if(b.disc)LR('Discount','-'+f(b.disc));if((s.gst||b.gst)&&b.tax)LR('GST'+(b.gst&&+b.gstRate>0?' ('+b.gstRate+'%)':''),f(b.tax));if(Math.abs(rd)>=0.005)LR('Round off',(rd<0?'-':'+')+f(Math.abs(rd)));LR('TOTAL',sym+b.total,1,tp==='bold'||tp==='classic'||tp==='gst'?1:0);T('Paid by: '+b.pay);
   if(s.pay){H();T(s.pay,1)}if(s.terms){H();T(s.terms)}H();T(s.foot,1)}
  return m},
 /* ---- Fast Calc receipt: header, Sr No table, totals, footer ---- */
 calcMode(b){return !!(b&&(b.calc||b.src==='fastcalc'))},
 calcModel(b,sym){const s=DB.d.set,m=[],T=(t,al=0,bd=0,sz=0)=>m.push({t:String(t),al,bd,sz}),LR=(l,r,bd=0)=>m.push({l:String(l),r:String(r),bd}),H=()=>m.push({hr:1}),C=(c,bd=0)=>m.push({cols:c.map(x=>({t:String(x[0]),w:x[1],a:x[2]})),bd}),f=x=>(+x||0).toFixed(2),items=b.items||[],sub=b.sub!==undefined?+b.sub:items.reduce((a,i)=>a+(+i.price||0)*(+i.qty||0),0),disc=+b.disc||0,tax=+b.tax||0,rd=+b.round||0,total=b.total!==undefined?+b.total:sub-disc+tax;
  T(s.name,1,1,1);
  if(s.addr)T(s.addr,1);if(s.phone)T('Ph: '+s.phone,1);if(s.gst&&s.gstin)T('GSTIN: '+s.gstin,1);if(s.hdr)T(s.hdr,1);
  H();
  C([['Sr No',.2,'l'],['Qty',.15,'r'],['Price',.3,'r'],['Total',.35,'r']],1);
  items.forEach((i,k)=>{const q=+i.qty||0,p=+i.price||0;
   C([[String(k+1)+'.',.2,'l'],[String(q),.15,'r'],[f(p),.3,'r'],[f(q*p),.35,'r']]);
   const n=String(i.name||'').trim();if(n&&!/^Item\s+\d+$/i.test(n))C([['  '+n,1,'l']])});
  H();
  LR('Subtotal',f(sub));if(disc>0)LR('Discount','-'+f(disc));if(tax>0)LR('GST'+(+b.gstRate>0?' ('+b.gstRate+'%)':''),f(tax));if(Math.abs(rd)>=0.005)LR('Round off',(rd<0?'-':'+')+f(Math.abs(rd)));LR('TOTAL',sym+f(total),1);
  T('Payment: '+(b.pay||'Cash'));
  H();if(s.foot)T(s.foot,1);
  return m},
 calcHtml(b,sheet,paper){const s=DB.d.set,p=paper||s.paper,isSheet=['a4','a5'].includes(p),mm=p==='custom'?(+s.cw||80):({58:58,80:80,104:104}[p]||80),sz=x=>x.sz?'font-size:1.35em;':'',bd=x=>x.bd?'font-weight:700;':'',rows=this.calcModel(b,'₹').map(x=>x.hr?'<div class="hr2"></div>':x.cols?`<div class="cr" style="grid-template-columns:${x.cols.map(c=>c.w+'fr').join(' ')};${bd(x)}">${x.cols.map(c=>`<span style="text-align:${c.a==='r'?'right':'left'}">${esc(c.t)}</span>`).join('')}</div>`:x.l!==undefined?`<div class="lr ${x.fill?'dot':''}" style="${bd(x)}${sz(x)}"><span>${esc(x.l)}</span><span>${esc(x.r)}</span></div>`:`<div style="text-align:${x.al===1?'center':'left'};${bd(x)}${sz(x)}">${esc(x.t)}</div>`).join('');
  const w=isSheet?(p==='a5'?'max-width:520px;':''):`width:${mm}mm;`;
  return `<div class="rc${isSheet?' a4':''}" style="${w}font-size:${s.font}px">${rows}</div>`},
 fmtLine(x,w,a){const ww=x.sz?Math.floor(w/2):w;
  if(x.hr)return '-'.repeat(w);
  if(x.cols){let used=0;const tot=x.cols.reduce((s,c)=>s+c.w,0),L=x.cols.length;return x.cols.map((c,i)=>{const n=i===L-1?ww-used:Math.floor(ww*c.w/tot);used+=n;let t=a(c.t);const mx=(c.a==='l'&&i<L-1)?n-1:n;if(t.length>mx)t=t.slice(0,Math.max(0,mx));const p=n-t.length;return c.a==='r'?' '.repeat(p)+t:t+' '.repeat(p)}).join('')}
  if(x.l!==undefined){const l=a(x.l),r=a(x.r),g=ww-l.length-r.length;return g>0?l+(x.fill||' ').repeat(g)+r:l.slice(0,Math.max(1,ww-r.length-1))+' '+r}
  const t=a(x.t);return x.al===1&&t.length<ww?' '.repeat((ww-t.length)>>1)+t:t},
 preview(tpl){const w=Paper.chars(),a=t=>String(t).replace(/[^\x20-\x7E]/g,'?');return this.model(SAMPLE,false,'Rs ',tpl).map(x=>this.fmtLine(x,w,a)).join('\n')},
 /* ---- TEXT mode (fast, ASCII) ---- */
 txt(b,kot,n,qr){const w=Paper.chars(),m=this.calcMode(b)?this.calcModel(b,'Rs '):this.model(b,kot,'Rs '),a=t=>String(t).replace(/[^\x20-\x7E]/g,'?'),o=[27,64];
  for(let k=0;k<n;k++){m.forEach(x=>{o.push(27,97,0,27,69,x.bd?1:0,29,33,x.sz?0x11:0);for(const ch of this.fmtLine(x,w,a))o.push(ch.charCodeAt(0));o.push(10)});if(qr)o.push(...qr);o.push(27,69,0,29,33,0,27,100,4,29,86,66,0)}
  return new Uint8Array(o)},
 /* ---- GRAPHIC mode (any language) ---- */
 gfx(b,kot,n,qr){const W=Paper.dots(),m=this.calcMode(b)?this.calcModel(b,'₹'):this.model(b,kot,'₹'),F='system-ui,"Noto Sans","Noto Sans Devanagari","Noto Sans Kannada",sans-serif';
  const wrap=(c,t,w)=>{const out=[];let cur='';for(const word of t.split(/\s+/)){const x=cur?cur+' '+word:word;if(c.measureText(x).width<=w)cur=x;else{if(cur)out.push(cur);cur=word;while(c.measureText(cur).width>w&&cur.length>1){let i=cur.length-1;while(i>1&&c.measureText(cur.slice(0,i)).width>w)i--;out.push(cur.slice(0,i));cur=cur.slice(i)}}}out.push(cur);return out};
  const clip=(c,t,w)=>{t=String(t);while(t.length>1&&c.measureText(t).width>w)t=t.slice(0,-1);return t};
  const paint=(c,draw)=>{let y=8;c.textBaseline='top';c.fillStyle='#000';
   for(const x of m){const sz=x.sz?34:24,lh=Math.round(sz*1.4);c.font=`${x.bd?'700':'500'} ${sz}px ${F}`;
    if(x.hr){if(draw)for(let i=0;i<W;i+=14)c.fillRect(i,y+6,8,2);y+=18;continue}
    if(x.cols){if(draw){const tot=x.cols.reduce((s,k)=>s+k.w,0);let x0=0;for(const k of x.cols){const cw=W*k.w/tot;c.textAlign=k.a==='r'?'right':'left';c.fillText(clip(c,k.t,cw-6),k.a==='r'?x0+cw:x0,y);x0+=cw}}y+=lh;continue}
    if(x.l!==undefined){const rw=c.measureText(x.r).width;if(draw){c.textAlign='left';c.fillText(clip(c,x.l,W-rw-14),0,y);c.textAlign='right';c.fillText(x.r,W,y);if(x.fill){c.fillStyle='#000';const lw=c.measureText(clip(c,x.l,W-rw-14)).width;c.textAlign='left';for(let px=lw+8;px<W-rw-8;px+=10)c.fillRect(px,y+lh-10,3,3)}}y+=lh;continue}
    for(const t of wrap(c,x.t,W)){if(draw){c.textAlign=x.al===1?'center':'left';c.fillText(t,x.al===1?W/2:0,y)}y+=lh}}
   return y+36};
  const tc=document.createElement('canvas');tc.width=W;const H=paint(tc.getContext('2d'),false),cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,W,H);paint(c,true);
  const px=c.getImageData(0,0,W,H).data,bw=Math.ceil(W/8),o=[];
  for(let k=0;k<n;k++){o.push(27,64);for(let y0=0;y0<H;y0+=128){const h=Math.min(128,H-y0);o.push(29,118,48,0,bw&255,bw>>8,h&255,h>>8);
    for(let y=y0;y<y0+h;y++)for(let bx=0;bx<bw;bx++){let v=0;for(let bit=0;bit<8;bit++){const x=bx*8+bit;if(x<W){const i=(y*W+x)*4;if(px[i]*.299+px[i+1]*.587+px[i+2]*.114<150)v|=128>>bit}}o.push(v)}}
   if(qr)o.push(...qr);o.push(27,100,4,29,86,66,0)}
  return new Uint8Array(o)},
 /* ---- HTML (system print / app print / A4 & A5 sheets) ---- */
 async htmlSheet(b,kot){if(this.calcMode(b))return this.calcHtml(b,true);const s=DB.d.set,idisc=billIdiscForPrint(b),rd=+b.round||0,cp=s.tpl==='compact'||s.tpl==='table';
  const gstOn=s.gst||b.gst,rows=b.items.map(i=>kot?`<tr><td>${esc(i.name)}</td><td class="r">x${i.qty}</td></tr>`:`<tr><td>${esc(i.name)}</td><td class="r">${i.qty}</td><td class="r">${i.price}</td>${gstOn&&!cp?`<td class="r">${i.gst||0}%</td>`:''}<td class="r">${(i.qty*i.price).toFixed(2)}</td></tr>`).join('');
  const head=kot?'':`<tr><th>Item</th><th class="r">Qty</th><th class="r">Rate</th>${gstOn&&!cp?'<th class="r">GST</th>':''}<th class="r">Amt</th></tr>`,line=(l,v)=>`<tr><td>${l}</td><td class="r">${v}</td></tr>`,upi=kot?'':await this.upiBlock(b);
  return `<div class="rc a4" style="${s.paper==='a5'?'max-width:520px;':''}font-size:${s.font}px">${s.logo&&!kot?`<div class="c"><img src="${esc(s.logo)}" style="max-height:60px"></div>`:''}<h2>${esc(kot?'KOT':s.name)}</h2>
  ${kot?'':`<div>${esc(s.addr)}${s.phone?'<br>Ph: '+esc(s.phone):''}${gstOn&&s.gstin?'<br>GSTIN: '+esc(s.gstin):''}${s.hdr?'<br>'+esc(s.hdr):''}</div><p><b>${esc(b.head||s.head)}</b></p>`}
  <hr><div>${kot?'KOT':'Bill'} #${b.no} • ${fmtD(b.t)}${b.cust?' • '+esc(b.cust)+(b.phone?' ('+esc(b.phone)+')':''):''}${b.note?' • '+esc(b.note):''}</div><hr><table>${head}${rows}</table><hr>
  ${kot?'':`<table>${line('Subtotal',b.sub.toFixed(2))}${idisc?line('Item discounts','-'+idisc.toFixed(2)):''}${b.disc?line('Discount','-'+b.disc.toFixed(2)):''}${gstOn&&b.tax?line('GST'+(b.gst&&+b.gstRate>0?' ('+b.gstRate+'%)':''),b.tax.toFixed(2)):''}${Math.abs(rd)>=0.005?line('Round off',(rd<0?'-':'+')+Math.abs(rd).toFixed(2)):''}<tr class="t"><td>TOTAL</td><td class="r">${inr(b.total)}</td></tr>${line('Paid by',b.pay)}</table>${s.pay?`<hr><div>${esc(s.pay)}</div>`:''}${s.terms?`<hr><small>${esc(s.terms)}</small>`:''}<hr><div class="c">${esc(s.foot)}</div>`}${upi}</div>`},
 async html(b,kot){if(this.calcMode(b))return this.calcHtml(b,Paper.sheet());if(Paper.sheet())return this.htmlSheet(b,kot);const s=DB.d.set,sz=x=>x.sz?'font-size:1.35em;':'',bd=x=>x.bd?'font-weight:700;':'';
  const rows=this.model(b,kot,'₹').map(x=>x.hr?'<div class="hr2"></div>':x.cols?`<div class="cr" style="grid-template-columns:${x.cols.map(c=>c.w+'fr').join(' ')};${bd(x)}">${x.cols.map(c=>`<span style="text-align:${c.a==='r'?'right':'left'}">${esc(c.t)}</span>`).join('')}</div>`:x.l!==undefined?`<div class="lr ${x.fill?'dot':''}" style="${bd(x)}${sz(x)}"><span>${esc(x.l)}</span><span>${esc(x.r)}</span></div>`:`<div style="text-align:${x.al===1?'center':'left'};${bd(x)}${sz(x)}">${esc(x.t)}</div>`).join('');
  const upi=kot?'':await this.upiBlock(b);
  return `<div class="rc" style="width:${Paper.mm()}mm;font-size:${s.font}px">${s.logo&&!kot?`<div class="c"><img src="${esc(s.logo)}" style="max-height:60px"></div>`:''}${rows}${upi}</div>`},
 raw(h,size,margin){const css=`body{margin:0;font-family:monospace}.pg{page-break-after:always}`;
  const sz=String(size||'').toUpperCase(),isDoc=sz==='A4'||sz==='A5',docCss=isDoc?docPrintCss(sz):'',page=`@page{size:${size};margin:${isDoc?0:margin}mm}`;
  if(Native.on){const rules=[...document.styleSheets].flatMap(sh=>{try{return[...sh.cssRules]}catch(e){return[]}}).filter(r=>r.selectorText&&/^\.(rc|lbl|a4)/.test(r.selectorText)).map(r=>r.cssText).join('');
   return Native.raw('printHtml',`<html><head><meta name="viewport" content="width=device-width"><style>${page}${css}${rules}${docCss}</style></head><body>${h}</body></html>`,size)}
  let st=$('#pgstyle');if(!st){st=document.createElement('style');st.id='pgstyle';document.head.appendChild(st)}
  /* Keep screen untouched: document geometry only exists while printing. */
  st.textContent=page+(isDoc?docPrintCss(sz,undefined,true):'');$('#printarea').innerHTML=h;setTimeout(()=>window.print(),150)},
 async sys(b,kot){const s=DB.d.set,n=kot?1:Math.max(1,+s.copies||1),h=await this.html(b,kot);
  this.raw(Array(n).fill(`<div class="pg">${h}</div>`).join(''),Paper.sheet()?s.paper.toUpperCase():Paper.mm()+'mm auto',s.margin)},
 async run(b,kot){const s=DB.d.set;
  if(Paper.sheet())return this.sys(b,kot);
  if(!(await printerOk()))return printerPrompt(()=>this.run(b,kot),'Connect your thermal printer to print.');
  if(!Native.on&&s.conn==='browser')return this.sys(b,kot);
  const n=kot?1:Math.max(1,+s.copies||1),amt=billQrAmount(b),qr=!kot&&!this.calcMode(b)&&this.payURI(b)?this.escQr(this.payURI(b),amt):null;let bytes;try{bytes=s.style==='gfx'?this.gfx(b,kot,n,qr):this.txt(b,kot,n,qr)}catch(e){return this.sys(b,kot)}
  return Thermal.send(bytes).then(()=>{if(!Native.on)toast(s.conn==='rawbt'?'Sent to RawBT':'Printing…')}).catch(e=>{toast('Printer: '+(e.message||e));if(!printerReady())return printerPrompt(()=>this.run(b,kot),'Connect your thermal printer to print.');this.sys(b,kot)})},
 as(paper,id){DB.d.set.paper=paper;DB.save();this.run(DB.d.bills.find(x=>x.id===id))},
 /* ---- PHASE 2: dynamic UPI payment QR (offline after first load) ---- */
 upiOk(){return typeof MexigoAccess==='undefined'||MexigoAccess.can('allowCustomUpiQr')},
 uri(amount,note){const s=DB.d.set;if(!s||!s.upiId)return '';const q=[['pa',s.upiId],['pn',s.upiName||s.name||'Payee'],['am',(+amount||0).toFixed(2)],['cu','INR'],['tn',String(note||'Bill')]];
  return 'upi://pay?'+q.map(([k,v])=>k+'='+encodeURIComponent(v)).join('&')},
 payURI(b){if(!this.upiOk()||!b)return '';if(b.pay&&b.pay!=='Credit')return '';const amt=billQrAmount(b);if(!(amt>0))return '';
  return this.uri(amt,'Bill '+(b.billNo||b.no||''))},
 async upiSvg(b){if(!this.upiOk())return '';const uri=this.payURI(b);if(!uri)return '';try{return await Barcode.qrSvg(uri)}catch(e){return ''}},
 async upiBlock(b){if(!this.upiOk()||!b)return '';const s=DB.d.set;if(b.pay&&b.pay!=='Credit')return '';const amt=billQrAmount(b);if(!(amt>0))return '';
  const svg=await this.upiSvg(b),sheet=Paper.sheet(),side=sheet?'24mm':(Paper.mm()>=75?'35mm':'28mm'),cap=sheet?'style="font-size:8pt"':'',cls='upi '+(sheet?'upi-a4':'upi-thermal');
  if(svg)return `<div class="${cls}"><div class="upi-qr" style="width:${side};height:${side}">${svg}</div><div class="upi-t"><b ${cap}>Scan to pay</b><small>${esc(s.upiId)}</small><small>Amount ${inr(amt)}</small></div></div>`;
  if(s.upiQr)return `<div class="${cls}"><img class="upi-img" style="width:${side};height:${side}" src="${esc(s.upiQr)}" alt="UPI QR"><div class="upi-t"><b ${cap}>Scan to pay</b><small>Static UPI QR</small><small>Amount ${inr(amt)}</small></div></div>`;return ''},
 escQr(text,amount){const d=[...new TextEncoder().encode(String(text))],len=d.length+3,o=[10,27,97,1],mod=Paper.mm()>=75?8:7,amt=Math.round((+amount||0)*100)/100;
  o.push(29,40,107,4,0,49,65,50,0);o.push(29,40,107,3,0,49,67,mod);o.push(29,40,107,3,0,49,69,49);
  o.push(29,40,107,len&255,(len>>8)&255,49,80,48,...d);o.push(29,40,107,3,0,49,81,48);o.push(10);
  for(const ch of 'Scan to pay')o.push(ch.charCodeAt(0));o.push(10);
  for(const ch of 'Amount Rs '+amt.toFixed(2))o.push(ch.charCodeAt(0));o.push(10,27,97,0);return o},
 /* ---- PHASE 2: A4 Invoice / Purchase / Quotation (separate from thermal TPLS) ---- */
 a4Doc(kind,src){const D=DB.d,s=D.set;let d=null;
  if(kind==='invoice'){const b=typeof src==='string'?D.bills.find(x=>x.id===src):src;if(!b)return null;
   d={kind,title:s.gst?'TAX INVOICE':'RETAIL INVOICE',subtitle:'Original for Recipient',no:'INV-'+String(b.no||'').padStart(4,'0'),id:b.id,billNo:b.no,billQrAmt:billQrAmount(b),t:b.t,cust:b.cust||'Walk-in Customer',phone:b.phone||'',items:(b.items||[]).map(x=>({...x})),idisc:+b.idisc||0,sub:+b.sub||0,disc:+b.disc||0,tax:+b.tax||0,total:+b.total||0,round:+b.round||0,pay:b.pay||'Cash',note:b.note||'',
    meta:[['Invoice No','INV-'+String(b.no||'').padStart(4,'0')],['Invoice Date',fmtD(b.t)],['Order No','—'],['Order Date',fmtD(b.t)],['Payment Mode',b.pay||'Cash']],partyLabel:'Billing To',shipLabel:'Shipping / Customer Details',terms:s.terms}}
  else if(kind==='purchase'){const p=typeof src==='string'?D.buys.find(x=>x.id===src):src;if(!p)return null;const sub=(+p.qty||0)*(+p.cost||0),pn='PUR-'+String(p.id||'').slice(-6).toUpperCase();
   d={kind,title:'PURCHASE BILL',subtitle:'Original for Supplier',no:pn,t:p.t,cust:p.sup||'Cash Supplier',phone:'',items:[{name:p.name,qty:+p.qty||0,price:+p.cost||0,gst:0,hsn:''}],sub,disc:0,tax:0,total:sub,pay:'Credit',note:'',
    meta:[['Bill No',pn],['Bill Date',fmtD(p.t)],['Supplier',p.sup||'—'],['Payment Mode','Credit']],partyLabel:'Billing To (Supplier)',shipLabel:'Delivery / Godown',terms:s.terms}}
  else{const q=typeof src==='string'?((D.quotes||[]).find(x=>x.id===src)||D.bills.find(x=>x.id===src)):src;if(!q)return null;
   const qno=q.no&&/^Q/i.test(String(q.no))?q.no:'Q-'+String(q.no||'').padStart(4,'0');
   d={kind:'quotation',title:'QUOTATION',subtitle:'Price Estimate • Not a Tax Invoice',no:qno,t:q.t,cust:q.cust||'Walk-in Customer',phone:q.phone||'',items:(q.items||[]).map(x=>({...x})),idisc:+q.idisc||0,sub:+q.sub||0,disc:+q.disc||0,tax:+q.tax||0,total:+q.total||0,round:+q.round||0,pay:q.pay||'',note:q.note||'',
    meta:[['Quote No',qno],['Quote Date',fmtD(q.t)],['Valid Until',fmtD(q.valid||(q.t+15*864e5))],['Reference',q.ref||'—']],partyLabel:'Quotation To',shipLabel:'Customer Details',terms:s.terms}}
  d.items=(d.items||[]).map((i,k)=>({name:i.name||('Item '+(k+1)),qty:+i.qty||0,price:+i.price||0,gst:+i.gst||0,hsn:i.hsn||'',itemDiscount:i.itemDiscount}));d.idisc=billIdiscForPrint(d);return d},
 a4Tax(d){const sub=+d.sub||0,idisc=Math.min(sub,Math.max(0,+d.idisc||0)),disc=Math.min(Math.max(0,sub-idisc),Math.max(0,+d.disc||0)),taxable=Math.max(0,sub-idisc-disc),tax=+d.tax||0;return{taxable,cgst:tax/2,sgst:tax/2,tax}},
 a4Words(n){const one=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'],ten=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'],two=x=>x<20?one[x]:ten[Math.floor(x/10)]+(x%10?' '+one[x%10]:''),three=x=>{const h=Math.floor(x/100),r=x%100;return(h?one[h]+' Hundred'+(r?' ':''):'')+(r?two(r):'')};
  n=Math.round((+n||0)*100)/100;const rs=Math.floor(n),ps=Math.round((n-rs)*100),cr=Math.floor(rs/1e7),lk=Math.floor(rs%1e7/1e5),th=Math.floor(rs%1e5/1e3),hd=rs%1e3,out=[];
  if(cr)out.push(three(cr)+' Crore');if(lk)out.push(two(lk)+' Lakh');if(th)out.push(two(th)+' Thousand');if(hd)out.push(three(hd));
  return (out.join(' ')||'Zero')+' Rupees'+(ps?' and '+two(ps)+' Paise':'')+' Only'},
 a4Html(d,qr){const s=DB.d.set,t=this.a4Tax(d),logo=s.logo?`<img class="a4-logo" src="${esc(s.logo)}" alt="">`:`<div class="a4-logo a4-logo-mark">${esc((s.name||'M').slice(0,1).toUpperCase())}</div>`;
  const idisc=+d.idisc||0,base=Math.max(0,(+d.sub||0)-idisc),bdisc=Math.min(base,Math.max(0,+d.disc||0)),bf=base?Math.max(0,1-bdisc/base):1,rd=+d.round||0;
  const rows=d.items.map((i,k)=>{const line=(+i.qty||0)*(+i.price||0),ld=itemDiscAmtForPrint(i),net=Math.max(0,line-ld),rate=+i.gst||0,ta=net*bf*rate/100;return `<tr><td class="c">${k+1}</td><td><b>${esc(i.name)}</b></td><td class="c">${esc(i.hsn||'—')}</td><td class="r">${inr(i.price)}</td><td class="r">${i.qty}</td><td class="r">${ld?'-'+inr(ld):'—'}</td><td class="r">${rate?`${rate/2}% + ${rate/2}%<br><small>${inr(ta)}</small>`:'—'}</td><td class="r"><b>${inr(net)}</b></td></tr>`}).join('');
  const uamt=Math.max(0,d.billQrAmt!=null?+d.billQrAmt:(+billQrAmount(d)||0)),unpaid=d.kind==='invoice'&&d.pay==='Credit'&&uamt>0;
  const upi=!unpaid?'':(!this.upiOk()?`<div class="a4-noup">Add a UPI ID in Settings → UPI QR Setup to print a payment QR.</div>`:(qr?`<div class="a4-upi"><div class="a4-upi-qr">${qr}</div><div><b>Scan to pay</b><small>UPI: ${esc(s.upiId)}</small><small>Amount: ${inr(uamt)}</small></div></div>`:(s.upiQr?`<div class="a4-upi"><img src="${esc(s.upiQr)}" class="a4-upi-img" alt="UPI QR"><div><b>Scan to pay</b><small>Static UPI QR</small><small>Amount: ${inr(uamt)}</small></div></div>`:`<div class="a4-noup">Add a UPI ID in Settings → UPI QR Setup to print a payment QR.</div>`)));
  const meta=d.meta.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('');
  return `<div class="rc a4doc">
   <div class="a4-top"><div class="a4-seller"><div class="a4-brand">${logo}<div><b>${esc(s.name)}</b><small>${esc(s.hdr||'Retail & Wholesale')}</small></div></div>
    <div class="a4-sold"><span>Sold By</span><p>${esc(s.addr||'—')}${s.phone?'<br>Phone: '+esc(s.phone):''}${s.gstin?'<br>GSTIN: '+esc(s.gstin):''}</p></div></div>
    <div class="a4-doct"><h1>${esc(d.title)}</h1><p>${esc(d.subtitle)}</p><table class="a4-meta">${meta}</table></div></div>
   <div class="a4-party"><div><h4>${esc(d.partyLabel)}</h4><b>${esc(d.cust)}</b><p>${d.phone?'Mobile: '+esc(d.phone):'Customer details on file'}${d.note?'<br>'+esc(d.note):''}</p></div>
    <div><h4>${esc(d.shipLabel)}</h4><p>${d.kind==='purchase'?'Delivery at shop / godown':'Deliver to customer address on file.'}${d.phone?'<br>Contact: '+esc(d.phone):''}</p></div></div>
   <table class="a4-table"><thead><tr><th>Sl. No</th><th>Item Description</th><th>HSN</th><th class="r">Unit Price</th><th class="r">Qty</th><th class="r">Discount</th><th class="r">Tax (CGST/SGST)</th><th class="r">Total Amount</th></tr></thead><tbody>${rows}</tbody></table>
   <div class="a4-bottom"><div class="a4-left"><div class="a4-words"><span>Total Amount in Words</span><b>${esc(this.a4Words(d.total))}</b></div>
    ${upi}
    <div class="a4-terms"><span>Terms &amp; Conditions</span><p>${esc(s.terms||'Goods once sold will not be taken back. Subject to local jurisdiction.')}</p></div></div>
    <div class="a4-right"><div class="a4-tax"><h4>Tax Summary</h4><div><span>Taxable Value</span><b>${inr(t.taxable)}</b></div><div><span>CGST</span><b>${inr(t.cgst)}</b></div><div><span>SGST</span><b>${inr(t.sgst)}</b></div><div><span>Total Tax</span><b>${inr(t.tax)}</b></div>${idisc?`<div><span>Item discount</span><b>-${inr(idisc)}</b></div>`:''}${d.disc?`<div><span>Discount</span><b>-${inr(d.disc)}</b></div>`:''}${Math.abs(rd)>=0.005?`<div><span>Round off</span><b>${(rd<0?'-':'+')+inr(Math.abs(rd))}</b></div>`:''}</div>
     <div class="a4-grand"><span>Grand Total</span><b>${inr(d.total)}</b></div>
     <div class="a4-sign"><span>Authorized Signatory</span><div class="a4-stamp">For ${esc(s.name)}<br><br><br>Authorised Signatory</div></div></div></div>
   <div class="a4-foot">${d.kind==='quotation'?'This is a computer generated quotation.':'This is a computer generated invoice.'} • ${esc(s.foot||'Thank you! Visit again.')}</div></div>`},
 async a4Print(kind,src){if(typeof MexigoAccess!=='undefined'&&!MexigoAccess.can('allowA4Templates'))return MexigoAccess.lock('allowA4Templates');const d=this.a4Doc(kind,src);if(!d)return toast('Document not found');
  const qr=(kind==='invoice'&&d.pay==='Credit'&&billQrAmount(d)>0)?await this.upiSvg(d):'';this.raw(this.a4Html(d,qr),'A4',0)},
 a4(kind,src){return this.a4Print(kind,src)},
 page(){this.raw(`<div class="pg">${$('#app').innerHTML}</div>`,'A4',10)}
};
function fmtSheet(){const s=DB.d.set;openSheet(`<h3>Print format</h3><p class="mut">The bill is generated automatically in the size you pick</p>
 <div class="fmts">${Object.keys(FMT).map(f=>`<button class="${s.paper===f?'on':''}" onclick="setFmt('${f}')">${I('printer',22)}<b>${FMT[f]}</b><small>${f==='custom'?(s.cw||80)+'mm roll':FMTD[f]}</small></button>`).join('')}</div>
 <label class="lb">Custom roll width (mm)</label><input type="number" inputmode="numeric" value="${s.cw||''}" placeholder="e.g. 76" onchange="DB.d.set.cw=+this.value;setFmt('custom')">`)}
function setFmt(f){DB.d.set.paper=f;DB.save();closeAll();if($('#cbar'))cartBar();if(location.hash.indexOf('#settings')===0)render()}
function tplSheet(){const s=DB.d.set;openSheet(`<h3>Bill template</h3><p class="mut">Pick how items appear on the bill (${TPLS.length} styles)</p>${TPLS.map(t=>`<button class="tpl ${s.tpl===t[0]?'on':''}" onclick="setTpl('${t[0]}')"><div class="row"><b>${t[1]}</b>${s.tpl===t[0]?I('check',18):''}</div><small>${t[2]}</small><pre>${esc(Print.preview(t[0]))}</pre></button>`).join('')}`)}
function setTpl(t){DB.d.set.tpl=t;DB.save();closeAll();if(location.hash.indexOf('#settings')===0)render();toast('Template: '+(TPLS.find(x=>x[0]===t)||[])[1])}

/* ---- PHASE 2: A4 document hub + quotation list ---- */
V.a4templates=()=>{const D=DB.d,bs=D.bills.slice(0,12),ps=D.buys.slice(0,12),qs=(Array.isArray(D.quotes)?D.quotes:[]).slice(0,12);
 const row=(ic,title,sub,act)=>`<div class="ar" onclick="${act}"><span class="ai">${I(ic,18)}</span><span class="at"><b>${esc(title)}</b><small>${esc(sub)}</small></span>${I('printer',17)}</div>`;
 const inv=bs.map(b=>row('file','Invoice #'+b.no,(b.cust||'Walk-in')+' • '+inr(b.total)+' • '+fmtD(b.t),"Print.a4('invoice','"+b.id+"')")).join('');
 const pur=ps.map(p=>row('truck','Purchase • '+(p.sup||'Supplier'),p.name+' × '+p.qty+' • '+inr(p.qty*p.cost)+' • '+fmtD(p.t),"Print.a4('purchase','"+p.id+"')")).join('');
 const quo=qs.map(q=>row('file','Quote '+q.no,(q.cust||'Walk-in')+' • '+inr(q.total)+' • '+fmtD(q.t),"Print.a4('quotation','"+q.id+"')")).join('');
 return `<div class="pagehead"><div><h1>A4 Documents</h1><p>Invoice • Purchase • Quotation</p></div><button class="btn o sm" onclick="go('settings/format')">${I('sliders',15)} Settings</button></div>
 <div class="panel card"><h3>Tax / Retail Invoice</h3><p class="muted" style="font-size:12.5px;margin:0 0 8px">Amazon / Flipkart / D-Mart style A4 invoice with tax summary and UPI QR.</p><div class="agrp">${inv||'<div class="ar"><span class="at"><b>No bills yet</b><small>Save a bill first</small></span></div>'}</div></div>
 <div class="panel card"><h3>Purchase Bill</h3><div class="agrp">${pur||'<div class="ar"><span class="at"><b>No purchases yet</b><small>Add a purchase from Inventory</small></span></div>'}</div></div>
 <div class="panel card"><h3>Quotation</h3><div class="agrp">${quo||'<div class="ar" onclick="go(&#39;fastcalc&#39;)"><span class="at"><b>Create a quotation</b><small>Use Fast Calc → Quote A4</small></span>'+I('right',17)+'</div>'}</div></div>
 <div class="panel card"><h3>Print tips</h3><p class="muted" style="font-size:12.5px">A4 documents always print on white paper with black ink, even in Dark Mode. Set your printer to A4, 100% scale, margins none.</p></div>`;
};
V.quotation=()=>{const D=DB.d,qs=Array.isArray(D.quotes)?D.quotes:[],bs=D.bills.slice(0,10);
 const row=(title,sub,act)=>`<div class="ar" onclick="${act}"><span class="ai">${I('file',18)}</span><span class="at"><b>${esc(title)}</b><small>${esc(sub)}</small></span>${I('printer',17)}</div>`;
 return `<div class="pagehead"><div><h1>Quotation</h1><p>Price estimates &amp; A4 quotes</p></div><button class="btn b sm" onclick="go('fastcalc')">${I('zap',15)} New Quote</button></div>
 <div class="panel card"><h3>Saved quotations (${qs.length})</h3><div class="agrp">${qs.map(q=>row('Quote '+q.no,`${q.cust||'Walk-in'} • ${inr(q.total)} • ${fmtD(q.t)}`,`Print.a4('quotation','${q.id}')`)).join('')||'<div class="ar"><span class="at"><b>No saved quotations</b><small>Create one from Fast Calc</small></span></div>'}</div></div>
 <div class="panel card"><h3>Print a bill as quotation</h3><div class="agrp">${bs.map(b=>row('Bill #'+b.no+' → Quote',`${b.cust||'Walk-in'} • ${inr(b.total)} • ${fmtD(b.t)}`,`Print.a4('quotation','${b.id}')`)).join('')||'<p class="muted">No bills yet</p>'}</div></div>`;
};

/* =====================================================================
   PHASE 5 — MULTI-LANGUAGE LABEL PIPELINE, CALIBRATION & PRINT QUEUE
   Additive only: receipt printing (Print.run / the 8 templates) is not
   touched. Label JSON is rendered by LD.bitmap(), then encoded here.
   ===================================================================== */
const LP_LANGS=[['auto','Auto — follow label mode'],['tspl','TSPL — TSC / Xprinter / GPrinter / TVS'],['zpl','ZPL — Zebra'],['cpcl','CPCL — mobile Bluetooth labels'],['epl','EPL — older Zebra / Argox'],['escpos','ESC/POS — raster fallback']];
const MX_PRINTER_LANG=[['zebra','zpl'],['ztc','zpl'],['tsc','tspl'],['xprinter','tspl'],['xp-','tspl'],['gprinter','tspl'],['gp-','tspl'],['tvs','tspl'],['idprt','tspl'],['hprt','tspl'],['mpt','tspl'],['sp-','tspl'],['4barcode','tspl'],['4b-2054','tspl'],['4b-','tspl'],['argox','epl'],['cpcl','cpcl'],['rawbt','escpos'],['phomemo','escpos'],['niimbot','escpos'],['mht','escpos'],['hm-','escpos'],['pt-','escpos'],['mp','escpos'],['bt','escpos'],['printer','escpos'],['label','escpos']];
const LP_SENSORS=[['auto','Auto-detect'],['gap','Gap'],['black','Black mark'],['cont','Continuous']];
const LP_DEF={lpLang:'auto',lpDpi:203,lpSpeed:2,lpDensity:8,lpPrintMode:'dt',lpSensor:'auto',lpPrintDir:0,lpX:0,lpY:0,lpGap:0,lpDelay:250,lpCalW:50,lpCalH:25};
const LP_PROFILE_KEYS=['lpLang','lpDpi','lpSpeed','lpDensity','lpPrintMode','lpSensor','lpPrintDir','lpX','lpY','lpGap','lpDelay','lpCalW','lpCalH'];
const LP_NUM=(v,d)=>{const x=+v;return Number.isFinite(x)?x:d};
const LP_MM=x=>Math.round((+x||0)*10)/10;

const LabelPrint={
 wizT:null,timing:null,
 setTiming(t){this.timing={...t,ts:Date.now()};this.paintTiming()},
 timingLine(){const t=this.timing;if(!t)return 'Last print: no timing yet';const r=n=>Math.max(0,Math.round(+n||0));return `Last print: render ${r(t.render)} ms, encode ${r(t.encode)} ms, connect ${r(t.connect)} ms, send ${r(t.send)} ms${t.handoff?' · App handoff '+r(t.handoff)+' ms':''}`},
 paintTiming(){try{const el=document.getElementById('lptime');if(el)el.textContent=this.timingLine()}catch(e){}},
 profiles(){try{const o=JSON.parse(localStorage.getItem('mx_studio_v1')||'{}');return Array.isArray(o.printProfiles)?o.printProfiles:[]}catch(e){return[]}},
 profile(T){const s=DB.d.set||{},p={};Object.keys(LP_DEF).forEach(k=>p[k]=s[k]===undefined?LP_DEF[k]:s[k]);
  const pr=T&&T.profileId?this.profiles().find(x=>x.id===T.profileId):null;if(pr)LP_PROFILE_KEYS.forEach(k=>{if(pr[k]!==undefined)p[k]=pr[k]});
  if(T)LP_PROFILE_KEYS.forEach(k=>{if(T[k]!==undefined)p[k]=T[k]});
  p.lpLang=LP_LANGS.some(x=>x[0]===p.lpLang)?p.lpLang:'auto';
  p.lpDpi=+p.lpDpi===300?300:203;
  p.lpSpeed=Math.max(1,Math.min(12,Math.round(LP_NUM(p.lpSpeed,2))));
  p.lpDensity=Math.max(0,Math.min(30,Math.round(LP_NUM(p.lpDensity,8))));
  p.lpPrintMode=p.lpPrintMode==='tt'?'tt':'dt';
  p.lpSensor=LP_SENSORS.some(x=>x[0]===p.lpSensor)?p.lpSensor:'auto';
  p.lpX=LP_NUM(p.lpX,0);p.lpY=LP_NUM(p.lpY,0);p.lpGap=LP_NUM(p.lpGap,0);
  p.lpDelay=Math.max(0,Math.min(10000,Math.round(LP_NUM(p.lpDelay,250))));
  p.lpCalW=Math.max(10,LP_NUM(p.lpCalW,50));p.lpCalH=Math.max(5,LP_NUM(p.lpCalH,25));
  return p},
 calKey(w,h){return LP_MM(w)+'x'+LP_MM(h)},
 getCalStore(){try{const o=JSON.parse(localStorage.getItem('mx_label_cal_v1')||'{}');return o&&typeof o==='object'?o:{}}catch(e){return{}}},
 saveCalStore(o){try{localStorage.setItem('mx_label_cal_v1',JSON.stringify(o))}catch(e){toast('Calibration could not be saved locally')}},
 cal(T){const p=this.profile(T),w=(T&&T.w)||p.lpCalW,h=(T&&T.h)||p.lpCalH,st=this.getCalStore(),c=st[this.calKey(w,h)]||{};
  if(T&&T.lpInline)return{x:LP_NUM(p.lpX,0),y:LP_NUM(p.lpY,0),gap:LP_NUM(p.lpGap,0)};
  return{x:LP_NUM(c.x,p.lpX),y:LP_NUM(c.y,p.lpY),gap:c.gap===undefined?(p.lpGap||LP_NUM(T&&T.gap,0)):LP_NUM(c.gap,p.lpGap)}},
 setCal(T,x,y,gap){const p=this.profile(),w=(T&&T.w)||p.lpCalW,h=(T&&T.h)||p.lpCalH,st=this.getCalStore(),k=this.calKey(w,h);
  st[k]={x:LP_NUM(x,0),y:LP_NUM(y,0),gap:LP_NUM(gap,0),ts:Date.now()};this.saveCalStore(st);
  DB.d.set.lpX=st[k].x;DB.d.set.lpY=st[k].y;DB.d.set.lpGap=st[k].gap;DB.d.set.lpCalW=LP_MM(w);DB.d.set.lpCalH=LP_MM(h);DB.save();return st[k]},
 clearCal(T){const p=this.profile(),k=this.calKey((T&&T.w)||p.lpCalW,(T&&T.h)||p.lpCalH),st=this.getCalStore();delete st[k];this.saveCalStore(st);DB.d.set.lpX=0;DB.d.set.lpY=0;DB.d.set.lpGap=0;DB.save();toast('Calibration reset for '+k+' mm')},
 langFromName(name){const n=String(name||'').toLowerCase();if(!n)return '';for(const [p,l] of MX_PRINTER_LANG){if(n.indexOf(String(p).toLowerCase())>=0)return l}return ''},
 lang(T){const p=this.profile(T),m=T&&T.mode;if(p.lpLang!=='auto')return p.lpLang;if(m==='tsc')return 'tspl';if(m==='zpl')return 'zpl';return 'escpos'},
 mm2dots(mm,dpi){return Math.round((+mm||0)*(+dpi||203)/25.4)},
 shiftBits(b,dx,dy){if(!dx&&!dy)return b;const W=b.W,H=b.H,rb=b.rb,d=new Uint8Array(rb*H);
  for(let y=0;y<H;y++){const sy=y-dy;if(sy<0||sy>=H)continue;for(let x=0;x<W;x++){const sx=x-dx;if(sx<0||sx>=W)continue;const si=sy*rb+(sx>>3);if(b.d[si]&(128>>(sx&7)))d[y*rb+(x>>3)]|=128>>(x&7)}}
  return{W,H,rb,d}},
 bytes(T,b,n,opt){const p=this.profile(T),lang=(opt&&opt.lang)||this.lang(T),cal=(opt&&opt.cal)||this.cal(T),dpi=(opt&&opt.dpi)||p.lpDpi;
  const A=s=>Array.from(String(s),ch=>ch.charCodeAt(0)),copies=Math.max(1,Math.round(+n||1)),fl=!!T.flip,sw=T.dir===90||T.dir===270,w=sw?T.h:T.w,h=sw?T.w:T.h;
  let ox=this.mm2dots(cal.x,dpi),oy=this.mm2dots(cal.y,dpi);const gap=Math.max(0,LP_NUM(cal.gap,T.gap||0));
  if(ox<0||oy<0){b=this.shiftBits(b,ox,oy);ox=0;oy=0}
  if(lang==='tspl'){const dat=Uint8Array.from(b.d,x=>fl?x:(~x)&255);
   const media=T.paper==='black'?`BLINE ${LP_MM(gap)} mm,0 mm\r\n`:T.paper==='cont'?`GAP 0 mm,0 mm\r\n`:`GAP ${LP_MM(gap)} mm,0 mm\r\n`;
   const head=`SIZE ${LP_MM(w)} mm,${LP_MM(h)} mm\r\n`+media+`DIRECTION 0\r\nSPEED ${p.lpSpeed}\r\nDENSITY ${Math.min(15,p.lpDensity)}\r\nSET RIBBON ${p.lpPrintMode==='tt'?'ON':'OFF'}\r\n`+(T.tear==='strip'?'SET PEEL ON\r\n':T.tear==='cut'?'SET CUTTER ON\r\n':'SET TEAR ON\r\n')+`CLS\r\nBITMAP ${ox},${oy},${b.rb},${b.H},0,`;
   return Uint8Array.from([...A(head),...dat,...A(`\r\nPRINT ${copies},1\r\n`)])}
  if(lang==='zpl'){const hex=Array.from(b.d,x=>((fl?(~x)&255:x)).toString(16).padStart(2,'0')).join('').toUpperCase(),tot=b.d.length;
   const track={auto:'Y',gap:'Y',black:'M',cont:'N'}[p.lpSensor]||'Y';
   return Uint8Array.from(A(`~SD${Math.min(30,Math.round(p.lpDensity))}\r\n^XA^PW${b.W}^LL${b.H}^LH${ox},${oy}^PR${p.lpSpeed}^MT${p.lpPrintMode==='tt'?'T':'D'}^MN${track}^FO0,0^GFA,${tot},${tot},${b.rb},${hex}^FS^PQ${copies}^XZ`))}
  if(lang==='cpcl'){const hex=Array.from(b.d,x=>((fl?(~x)&255:x)).toString(16).padStart(2,'0')).join('').toUpperCase();
   return Uint8Array.from(A(`\r\n! 0 ${p.lpDpi} ${p.lpDpi} ${b.H} 1\r\nPAGE-WIDTH ${b.W}\r\nCONTRAST ${Math.max(-3,Math.min(3,Math.round((p.lpDensity-8)/3)))}\r\nEG ${b.rb} ${b.H} ${ox} ${oy} ${hex}\r\nFORM\r\nPRINT\r\n`))}
  if(lang==='epl'){const dat=Uint8Array.from(b.d,x=>fl?x:(~x)&255);
   return Uint8Array.from([...A(`N\r\nGW ${ox},${oy},${b.rb},${b.H},`),...dat,...A(`\r\nP${copies}\r\n`)])}
  const bb=this.shiftBits(b,ox,oy),o=[];
  for(let k=0;k<copies;k++){o.push(27,64);for(let y0=0;y0<bb.H;y0+=128){const hh=Math.min(128,bb.H-y0);o.push(29,118,48,0,bb.rb&255,bb.rb>>8,hh&255,hh>>8);
    for(let i=y0*bb.rb;i<(y0+hh)*bb.rb;i++)o.push(fl?(~bb.d[i])&255:bb.d[i])}o.push(27,100,3)}
  return Uint8Array.from(o)},
 currentT(){try{if(typeof LD!=='undefined'&&LD.T&&LD.T.els&&LD.T.els.length)return LD.T}catch(e){}const p=this.profile();return this.testLabel(p.lpCalW,p.lpCalH)},
 testLabel(w,h,T){const p=this.profile(T),W=Math.max(10,LP_NUM(w,p.lpCalW)),H=Math.max(5,LP_NUM(h,p.lpCalH)),els=[];
  els.push({id:'cal_b',type:'border',x:0,y:0,w:W,h:H,sw:.3,r:0});
  els.push({id:'cal_h',type:'line',x:0,y:H/2,w:W,h:.3,sw:.25,dash:0});
  els.push({id:'cal_v',type:'line',x:W/2-H/2,y:H/2-.15,w:H,h:.3,rot:90,sw:.25,dash:0});
  const tick=(x,y,len,rot,sw)=>els.push({id:'cal_t'+els.length,type:'line',x,y,w:len,h:.3,rot:rot||0,sw:sw||.15,dash:0});
  for(let x=5;x<W-1;x+=5){tick(x-1,.6,2,90,.15);if(x%10===0)els.push({id:'cal_l'+els.length,type:'text',x:Math.min(W-9,x-3),y:2.6,w:9,h:3,text:String(x),fs:1.35,al:'c',fit:1})}
  for(let y=5;y<H-1;y+=5){tick(.6,y-1,2,0,.15);if(y%10===0)els.push({id:'cal_m'+els.length,type:'text',x:2.8,y:Math.min(H-3,y-1),w:7,h:3,text:String(y),fs:1.25,al:'l',fit:1})}
  els.push({id:'cal_c1',type:'text',x:2,y:H/2+1.2,w:W-4,h:4,text:'X/Y 0,0  •  centre crosshair',fs:2.1,al:'c',fit:1});
  els.push({id:'cal_c2',type:'text',x:2,y:H-4.8,w:W-4,h:3,text:'CAL '+LP_MM(W)+' × '+LP_MM(H)+' mm  •  '+p.lpDpi+' dpi',fs:1.65,al:'c',fit:1});
  els.push({id:'cal_c3',type:'text',x:2,y:.4,w:W-4,h:2,text:'TOP',fs:1.2,al:'c',fit:1});
  const t={id:'cal_'+Date.now().toString(36),name:'Calibration ruler '+LP_MM(W)+'×'+LP_MM(H)+'mm',w:W,h:H,paper:'gap',gap:p.lpGap||3,mode:'auto',dir:0,tear:'off',shape:'rect',mirror:false,flip:false,dpi:p.lpDpi,unit:'mm',snap:1,cat:'other',els};
  if(T&&LP_PROFILE_KEYS.some(k=>Object.prototype.hasOwnProperty.call(T,k))){LP_PROFILE_KEYS.forEach(k=>t[k]=p[k]);if(T.lpInline)t.lpInline=true}
  return t},
 calibrateBytes(T){const p=this.profile(T),lang=this.lang(T||this.currentT()),t=T||this.currentT(),w=(t&&t.w)||p.lpCalW,h=(t&&t.h)||p.lpCalH;
  if(lang==='tspl')return Uint8Array.from(`GAPDETECT\r\nSIZE ${LP_MM(w)} mm,${LP_MM(h)} mm\r\nGAP 0,0\r\n`,ch=>ch.charCodeAt(0));
  if(lang==='zpl')return Uint8Array.from('~JC\r\n',ch=>ch.charCodeAt(0));
  if(lang==='cpcl')return Uint8Array.from(`\r\n! 0 ${p.lpDpi} ${p.lpDpi} ${Math.round(h*p.lpDpi/25.4)} 1\r\nFORM\r\nPRINT\r\n`,ch=>ch.charCodeAt(0));
  return null},
 async autoCalibrate(T){if(typeof MexigoAccess!=='undefined'&&!MexigoAccess.can('allowAutoCalibration'))return MexigoAccess.lock('allowAutoCalibration');const t=T||this.currentT(),b=this.calibrateBytes(t);
  if(!b){toast('ESC/POS printer — use the alignment wizard');return this.wizard(t,true)}
  try{await Thermal.send(b);toast('Hardware calibration sent — printer is measuring media')}catch(e){toast('Printer not ready — opening alignment wizard')}
  setTimeout(()=>this.wizard(t,true),700)},
 async testPrint(T){const t=T||this.wizT||this.currentT(),dpi=this.profile(t).lpDpi;
  try{const cv=await LD.bitmap(t,LD.sampleVars(),dpi),b=LD.bits(LD.fitCv(cv)),bytes=this.bytes(t,b,1);await Thermal.send(bytes);toast('Calibration label sent')}catch(e){toast('Test print failed: '+(e.message||e))}},
 wizard(T,auto){const p=this.profile(T),src=T||this.currentT(),t=this.testLabel((src&&src.w)||p.lpCalW,(src&&src.h)||p.lpCalH,src),c=this.cal(t);this.wizT=t;
  openSheet(`<h3>Smart alignment wizard</h3><p class="mut">Print the millimetre ruler label. If the print is shifted, enter the measured shift or tap a nudge. The offset is saved for <b>${LP_MM(t.w)} × ${LP_MM(t.h)} mm</b> and applied to every print.</p>
  <div class="calprev"><canvas id="calcv"></canvas></div>
  <div class="acts calacts"><button class="btn b" onclick="LabelPrint.testPrint()">${I('printer',16)} Print ruler label</button><button class="btn o" onclick="LabelPrint.autoCalibrate()">${I('zap',16)} Auto calibrate</button></div>
  ${auto?'<p class="calnote">Hardware calibration measures gap / black mark automatically. Use the ruler below for fine X / Y alignment.</p>':''}
  <div class="calgrid"><div><label class="lb">X shift (mm)</label><input id="calx" type="number" step="0.5" value="${c.x}"></div><div><label class="lb">Y shift (mm)</label><input id="caly" type="number" step="0.5" value="${c.y}"></div><div><label class="lb">Gap / mark (mm)</label><input id="calg" type="number" step="0.5" value="${c.gap}"></div></div>
  <label class="lb">Tap where the print shifted (1 mm per tap)</label><div class="calpad calpad-dir"><button onclick="LabelPrint.nudge('calx',-1)">← Left</button><button onclick="LabelPrint.nudge('calx',1)">Right →</button><button onclick="LabelPrint.nudge('caly',-1)">↑ Up</button><button onclick="LabelPrint.nudge('caly',1)">Down ↓</button></div>
  <label class="lb">Fine nudge X</label><div class="calpad calpad-fine">${[-2,-1,-.5,.5,1,2].map(v=>`<button onclick="LabelPrint.nudge('calx',${v})">${v>0?'+':''}${v}</button>`).join('')}</div>
  <label class="lb">Fine nudge Y</label><div class="calpad calpad-fine">${[-2,-1,-.5,.5,1,2].map(v=>`<button onclick="LabelPrint.nudge('caly',${v})">${v>0?'+':''}${v}</button>`).join('')}</div>
  <label class="lb">Offset X · 0.1 mm</label><div class="ldstep" style="max-width:280px"><button type="button" aria-label="Offset X less" onclick="LabelPrint.stepCal('calx',-0.1)">−</button><b id="calx_v">${LP_NUM(c.x,0).toFixed(1)}</b><button type="button" aria-label="Offset X more" onclick="LabelPrint.stepCal('calx',0.1)">+</button></div>
  <label class="lb">Offset Y · 0.1 mm</label><div class="ldstep" style="max-width:280px"><button type="button" aria-label="Offset Y less" onclick="LabelPrint.stepCal('caly',-0.1)">−</button><b id="caly_v">${LP_NUM(c.y,0).toFixed(1)}</b><button type="button" aria-label="Offset Y more" onclick="LabelPrint.stepCal('caly',0.1)">+</button></div>
  <label class="lb">Darkness</label><div class="ldstep" style="max-width:280px"><button type="button" aria-label="Less darkness" onclick="LabelPrint.stepDark(-1)">−</button><b id="cald_v">${p.lpDensity}</b><button type="button" aria-label="More darkness" onclick="LabelPrint.stepDark(1)">+</button></div>
  <div class="calpad" style="grid-template-columns:1fr 1fr"><button onclick="LabelPrint.resetDefaults()">Reset to defaults</button><button onclick="LabelPrint.printTest('grid')">Test print</button></div>
  <label class="lb" style="margin-top:12px">Test prints</label><div class="calpad" style="grid-template-columns:1fr 1fr"><button onclick="LabelPrint.printTest('grid')">Alignment grid</button><button onclick="LabelPrint.printTest('dark')">Darkness strip</button><button onclick="LabelPrint.printTest('gap')">Gap / offset test</button><button onclick="LabelPrint.printCurrent()">Print current label</button></div>
  <p class="calnote">Test prints are black and white at 203 dpi.</p>
  <p class="calnote">Tip: positive X moves the print right, positive Y moves it down. Use the crosshair centre as the reference.</p>
  <div class="acts calacts calacts-save"><button class="btn b" onclick="LabelPrint.saveWizard()">${I('check',18)} Save calibration</button><button class="btn o" onclick="LabelPrint.resetWizard()">Reset</button></div>`);
  this.wizPreview();this.syncCalLabels()},
 nudge(id,d){const el=$('#'+id);if(!el)return;el.value=(Math.round((LP_NUM(el.value,0)+d)*10)/10);},
 async wizPreview(){const t=this.wizT,cv=$('#calcv');if(!t||!cv)return;const s=Math.min(4,300/Math.max(1,t.w),200/Math.max(1,t.h));cv.width=Math.max(1,Math.round(t.w*s));cv.height=Math.max(1,Math.round(t.h*s));
  try{await LD.prep(t,LD.sampleVars());LD.paint(cv.getContext('2d'),t,s,LD.sampleVars(),false)}catch(e){}},
 saveWizard(){const t=this.wizT;if(!t)return;const x=LP_NUM(($('#calx')||{}).value,0),y=LP_NUM(($('#caly')||{}).value,0),g=LP_NUM(($('#calg')||{}).value,0);
  this.setCal(t,x,y,g);closeAll();toast('Calibration saved for '+LP_MM(t.w)+'×'+LP_MM(t.h)+' mm');if(location.hash.indexOf('#settings')===0)render()},
 resetWizard(){const t=this.wizT;if(!t)return;this.clearCal(t);const a=$('#calx'),b=$('#caly'),g=$('#calg');if(a)a.value=0;if(b)b.value=0;if(g)g.value=LP_NUM(t.gap,0);this.syncCalLabels();toast('Calibration reset')},
 stepCal(id,d){const el=$('#'+id);if(!el)return;el.value=Math.max(-5,Math.min(5,Math.round((LP_NUM(el.value,0)+d)*10)/10));this.syncCalLabels()},
 stepDark(d){const s=DB.d.set;s.lpDensity=Math.max(0,Math.min(30,Math.round(LP_NUM(s.lpDensity,8)+d)));DB.save();const b=$('#cald_v');if(b)b.textContent=String(s.lpDensity)},
 syncCalLabels(){const a=$('#calx'),b=$('#caly');const xa=$('#calx_v'),yb=$('#caly_v');if(a&&xa)xa.textContent=LP_NUM(a.value,0).toFixed(1);if(b&&yb)yb.textContent=LP_NUM(b.value,0).toFixed(1)},
 resetDefaults(){const t=this.wizT,x=$('#calx'),y=$('#caly'),g=$('#calg'),s=DB.d.set;if(x)x.value=0;if(y)y.value=0;if(g)g.value=t?LP_NUM(t.gap,0):0;s.lpDensity=LP_DEF.lpDensity;DB.save();this.syncCalLabels();const d=$('#cald_v');if(d)d.textContent=String(s.lpDensity);toast('Calibration defaults restored')},
 testCanvas(kind,T){const p=this.profile(T),dm=(p.lpDpi||203)/25.4,W=Math.max(1,Math.round((T.w||50)*dm)),H=Math.max(1,Math.round((T.h||25)*dm)),cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,W,H);c.fillStyle='#000';c.strokeStyle='#000';c.imageSmoothingEnabled=false;
  if(kind==='dark'){const top=Math.max(2,Math.round(H*.08)),bot=Math.max(top+2,Math.round(H*.8));for(let i=0;i<8;i++){const x0=Math.round(i*W/8),x1=Math.round((i+1)*W/8),dens=(i+1)/8,pw=Math.max(1,x1-x0-2);for(let y=top;y<bot;y++)for(let x=x0+1;x<x1-1;x++){const ox=(x-x0-1)%4,oy=y%4;if((ox/4)*(oy/4)<dens)c.fillRect(x,y,1,1)}c.font=`700 ${Math.max(8,Math.round(H*.11))}px sans-serif`;c.textAlign='center';c.textBaseline='top';c.fillStyle='#000';c.fillText(String(i+1),(x0+x1)/2,bot+Math.max(2,Math.round(H*.03)))}c.fillRect(0,0,W,1);c.fillRect(0,H-1,W,1)}
  else if(kind==='gap'){const m=Math.max(2,Math.round(2*dm)),w2=Math.round(1.5*dm);c.fillRect(0,0,m,w2);c.fillRect(W-m,0,m,w2);c.fillRect(0,H-m,w2,m);c.fillRect(W-w2,H-m,w2,m);const cx=Math.round(W/2),cy=Math.round(H/2),t=Math.max(2,Math.round(dm));c.fillRect(cx-t,cy,2*t+1,1);c.fillRect(cx,cy-t,1,2*t+1);c.font=`600 ${Math.max(8,Math.round(H*.1))}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#000';c.fillText(`X ${LP_NUM(this.cal(T).x,0)}  Y ${LP_NUM(this.cal(T).y,0)}  Gap ${LP_NUM(this.cal(T).gap,0)} mm`,W/2,cy+Math.max(6,Math.round(H*.16)))}
  else{const mm=Math.max(1,Math.round(dm));c.lineWidth=1;c.strokeRect(.5,.5,W-1,H-1);for(let x=0;x<=T.w;x++){const X=Math.min(W-1,Math.round(x*dm)),len=x%10===0?Math.max(4,Math.round(3*dm)):x%5===0?Math.max(3,Math.round(2*dm)):Math.max(2,mm);c.fillRect(X,0,1,len);c.fillRect(X,H-len,1,len)}for(let y=0;y<=T.h;y++){const Y=Math.min(H-1,Math.round(y*dm)),len=y%10===0?Math.max(4,Math.round(3*dm)):y%5===0?Math.max(3,Math.round(2*dm)):Math.max(2,mm);c.fillRect(0,Y,len,1);c.fillRect(W-len,Y,len,1)}const cm=Math.max(3,Math.round(3*dm)),th=Math.max(2,Math.round(dm));[[0,0,1,1],[W-1,0,-1,1],[0,H-1,1,-1],[W-1,H-1,-1,-1]].forEach(([x,y,sx,sy])=>{c.fillRect(x,y,cm*sx||1,th);c.fillRect(x,y,th,cm*sy||1)});c.font=`600 ${Math.max(8,Math.round(H*.1))}px sans-serif`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#000';c.fillText(`${LP_MM(T.w)} × ${LP_MM(T.h)} mm · ${p.lpDpi} dpi`,W/2,H*.55)}
  return cv},
 async sendTest(cv,T){if(!cv||!T)return;if(!(await printerOk()))return printerPrompt(()=>this.sendTest(cv,T),'Connect your printer to print a test page.');try{const bytes=this.bytes(T,LD.bits(cv),1);await Thermal.send(bytes);printerSaveSaved();toast('Test print sent')}catch(e){if(!printerReady())return printerPrompt(()=>this.sendTest(cv,T),'Connect your printer to print a test page.');toast('Test print failed: '+(e.message||e))}},
 printTest(kind){const T=(typeof LD!=='undefined'&&LD.T)||this.currentT();if(!T)return;return this.sendTest(this.testCanvas(kind,T),T)},
 async printCurrent(){const T=(typeof LD!=='undefined'&&LD.T)||this.currentT();if(!T)return;const cv=await LD.bitmap(T,LD.sampleVars(),this.profile(T).lpDpi);return this.sendTest(cv,T)}
};
function langTestBytes(lang){const A=s=>[...String(s)].map(c=>c.charCodeAt(0)),t=({tspl:'TSPL',zpl:'ZPL',cpcl:'CPCL',epl:'EPL',escpos:'ESC/POS'})[lang]||String(lang||'').toUpperCase();
 if(lang==='tspl')return Uint8Array.from([...A(`SIZE 50 mm,25 mm\r\nGAP 2 mm,0 mm\r\nCLS\r\nTEXT 10,10,"3",0,1,1,"${t} TEST OK"\r\nPRINT 1,1\r\n`)]);
 if(lang==='zpl')return Uint8Array.from([...A(`^XA^PW400^LL200^FO20,20^A0N,40,40^FD${t} TEST OK^FS^XZ`)]);
 if(lang==='cpcl')return Uint8Array.from([...A(`\r\n! 0 200 200 120 1\r\nTEXT 4 0 20 30 ${t} TEST OK\r\nFORM\r\nPRINT\r\n`)]);
 if(lang==='epl')return Uint8Array.from([...A(`N\r\nA20,20,0,4,1,1,N,"${t} TEST OK"\r\nP1\r\n`)]);
 return Uint8Array.from([27,64,...A(t+' TEST OK\n\n'),27,100,2])}

/* ------------------------------ PRINT QUEUE ------------------------------ */
const PrintQueue={
 KEY:'mx_print_queue_v1',HKEY:'mx_print_history_v1',PKEY:'mx_print_queue_paused_v1',busy:false,_cb:{},
 get paused(){try{return localStorage.getItem(this.PKEY)==='1'}catch(e){return false}},
 set paused(v){try{localStorage.setItem(this.PKEY,v?'1':'0')}catch(e){}},
 q(){try{const a=JSON.parse(localStorage.getItem(this.KEY)||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}},
 writeArr(key,a){let n=a.length;while(true){const part=a.slice(a.length-n);try{localStorage.setItem(key,JSON.stringify(part));return n}catch(e){if(n===0)return 0;n=Math.floor(n/2)}}},
 setQ(a){const n=this.writeArr(this.KEY,a);if(n<a.length)toast('Print queue storage is full — oldest jobs were dropped')},
 hist(){try{const a=JSON.parse(localStorage.getItem(this.HKEY)||'[]');return Array.isArray(a)?a:[]}catch(e){return[]}},
 setHist(a){this.writeArr(this.HKEY,a)},
 enqueue(job,cb){const q=this.q(),id=uid();q.push({id,ts:Date.now(),name:job.name||'Label',copies:Math.max(1,+job.copies||1),status:'pending',tries:0,data:this.b64(job.bytes||new Uint8Array()),meta:job.meta||{}});this.setQ(q.slice(-40));this.paint();if(typeof cb==='function'){this._cb=this._cb||{};this._cb[id]=cb}this.process();return id},
 b64(bytes){let s='';for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));return btoa(s)},
 unb64(s){const bin=atob(s||''),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u},
 counts(){const q=this.q(),c={pending:0,active:0,error:0};q.forEach(j=>{if(c[j.status]!==undefined)c[j.status]++});return c},
 async process(){if(this.busy||this.paused)return;const q=this.q(),i=q.findIndex(j=>j.status==='pending');if(i<0){this.busy=false;this.paint();return}
  this.busy=true;const id=q[i].id;q[i].status='active';q[i].tries=(q[i].tries||0)+1;this.setQ(q);this.paint();
  try{await Thermal.send(this.unb64(q[i].data));const cur=this.q(),j=cur.find(x=>x.id===id);if(j){j.status='done';this.addHistory(j)}this.setQ(cur.filter(x=>x.id!==id));this.paint();
   if(this._cb&&this._cb[id]){const cb=this._cb[id];delete this._cb[id];try{cb({ok:true,job:j,timing:Thermal.last})}catch(e){}}
   const d=(typeof Thermal!=='undefined'&&Thermal.fast)?0:(typeof LabelPrint!=='undefined'?LabelPrint.profile().lpDelay:0);if(d>0)await new Promise(r=>setTimeout(r,d))}
  catch(e){const cur=this.q(),j=cur.find(x=>x.id===id);if(j){j.status='error';j.error=e&&e.message?e.message:String(e);this.setQ(cur);this.paint();toast('Print queue: '+((e&&e.message)||e));
    const cb=this._cb&&this._cb[id];if(typeof cb==='function'){try{cb({ok:false,error:(e&&e.message)||String(e),job:j,timing:Thermal.last})}catch(x){}}}}
  this.busy=false;if(!this.paused)this.process()},
 pause(){this.paused=true;this.paint();toast('Print queue paused')},
 resume(){this.paused=false;this.paint();this.process();toast('Print queue resumed')},
 retry(id,cb){const q=this.q(),j=q.find(x=>x.id===id);if(!j)return false;j.status='pending';j.error='';if(typeof cb==='function'){this._cb=this._cb||{};this._cb[id]=cb}this.setQ(q);this.paint();this.process();return true},
 cancel(id){const q=this.q(),j=q.find(x=>x.id===id);if(!j)return false;this.setQ(q.filter(x=>x.id!==id));this.paint();const cb=this._cb&&this._cb[id];if(this._cb)delete this._cb[id];toast('Job cancelled');if(typeof cb==='function'){try{cb({ok:false,cancelled:true,error:'Cancelled',job:j})}catch(e){}}if(!this.busy)this.process();return true},
 clearErrors(){const q=this.q(),removed=q.filter(x=>x.status==='error').map(x=>x.id);this.setQ(q.filter(x=>x.status!=='error'));if(this._cb)removed.forEach(id=>{delete this._cb[id]});this.paint()},
 addHistory(job){const a=this.hist();a.unshift({id:uid(),ts:Date.now(),name:job.name,copies:job.copies,data:job.data,meta:job.meta||{}});this.setHist(a.slice(0,30))},
 reprint(id,cb){const h=this.hist().find(x=>x.id===id);if(!h){toast('History item not found');return null}const nid=this.enqueue({name:h.name,copies:h.copies,bytes:this.unb64(h.data),meta:h.meta},cb);toast('Reprint queued');return nid},
 metaText(meta){const m=meta||{};const codes=Array.isArray(m.codes)?m.codes:(m.code||m.pieceCode?[m.code||m.pieceCode]:[]);const parts=[];if(codes.length)parts.push((codes.length>1?'Pieces ':'Piece ')+codes.join(', '));if(m.batchId)parts.push('Batch '+m.batchId);return parts.join(' • ')},
 status(j){return j.status==='active'?'Printing':j.status==='error'?'Failed':j.status==='pending'?'Pending':'Done'},
 item(j){const meta=j.meta||{},mt=this.metaText(meta);return `<div class="pqitem ${j.status}"><span class="pqdot"></span><div class="pqmain"><b>${esc(j.name||'Label')}</b><small>${esc(meta.w?meta.w+'×'+meta.h+' mm • ':'')}${esc((meta.lang||'escpos').toUpperCase())} • ${j.copies} cop${j.copies===1?'y':'ies'} • ${esc(this.status(j))}</small>${mt?`<small class="pqmeta">${esc(mt)}</small>`:''}${j.error?`<small class="pqerr">${esc(j.error)}</small>`:''}</div><div class="pqacts">${j.status==='error'?`<button onclick="PrintQueue.retry('${j.id}')">Retry</button>`:''}${j.status==='pending'||j.status==='active'?`<button onclick="PrintQueue.cancel('${j.id}')">Cancel</button>`:''}</div></div>`},
 body(){const q=this.q();return q.length?q.map(j=>this.item(j)).join(''):'<div class="pqempty">No jobs in the queue. Print a label to add one.</div>'},
 histBody(){const a=this.hist();return a.length?a.map(h=>{const meta=h.meta||{},mt=this.metaText(meta);return `<div class="pqitem done"><span class="pqdot"></span><div class="pqmain"><b>${esc(h.name||'Label')}</b><small>${esc(fmtD(h.ts))} • ${h.copies} cop${h.copies===1?'y':'ies'}${meta.lang?' • '+esc(String(meta.lang).toUpperCase()):''}</small>${mt?`<small class="pqmeta">${esc(mt)}</small>`:''}</div><div class="pqacts"><button onclick="PrintQueue.reprint('${h.id}')">Reprint</button></div></div>`}).join(''):'<div class="pqempty">Printed labels will appear here for one-tap reprint.</div>'},
 mini(){const c=this.counts(),a=this.hist().length;return `<div class="pqmini"><span><b>${c.pending+c.active}</b> waiting</span><span><b>${c.error}</b> failed</span><span><b>${a}</b> printed</span><button class="btn o sm" onclick="go('printqueue')">${I('printer',15)} Queue</button></div>`},
 paint(){const l=$('#pqlist');if(l)l.innerHTML=this.body();const h=$('#pqhist');if(h)h.innerHTML=this.histBody();const m=$('#pqmini');if(m)m.innerHTML=this.mini()}
};

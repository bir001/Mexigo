let SD={};  /* unsaved settings (shown with the Save changes bar) */
function draft(k,v){SD[k]=v;const n=Object.keys(SD).length,b=$('#savebar');if(b){b.classList.remove('hide');$('#sbn').textContent=n+' unsaved change'+(n===1?'':'s')}}
function saveDraft(){Object.assign(DB.d.set,SD);SD={};DB.save();const a=document.activeElement;a&&a.blur&&a.blur();toast('Settings saved');render()}
function discardDraft(){SD={};render()}
function saveBar(){const n=Object.keys(SD).length;return `<div id="savebar" class="savebar ${n?'':'hide'}"><span id="sbn">${n} unsaved change${n===1?'':'s'}</span><button class="btn o sm" onclick="discardDraft()">Discard</button><button class="btn b" onclick="saveDraft()">Save changes</button></div>`}
/* SETTINGS: business, barcode on/off, bill format, printer connection, backup */
const CONNS=[['rawbt','zap','RawBT app — instant, any printer','Bluetooth (classic/BLE), USB and LAN / Wi-Fi printers. Install the free RawBT app once, add your printer in it, then Mexigo prints in one tap.'],
 ['bt','bt','Direct Bluetooth (BLE)','Pair a BLE thermal printer. Chrome shows its own pairing window with the website name. For a pairing list inside the app, use the Mexigo Android app.'],
 ['usb','usb','Direct USB (OTG)','Connect with an OTG cable and pair here. Chrome on Android / desktop.'],
 ['browser','wifi','System print dialog','Any printer installed on the phone or PC: LAN, Wi-Fi, USB, Bluetooth. Shows the print screen each time.']];
V.settings=()=>{const s=DB.d.set,v=k=>SD[k]!==undefined?SD[k]:s[k],t=(k,l,ty='text')=>`<div class="full"><label class="lb">${l}</label><input type="${ty}" value="${esc(v(k))}" oninput="draft('${k}',this.type==='number'?+this.value:this.value)"></div>`,
 yn=(k,l)=>`<div class="full"><label class="lb">${l}</label><select onchange="draft('${k}',this.value==='1')"><option value="1" ${v(k)?'selected':''}>Enabled</option><option value="0" ${!v(k)?'selected':''}>Disabled</option></select></div>`;
 return `<div class="pagehead"><div><h1>Settings</h1><p>Business, bill format and printer</p></div></div>
 <div class="panel card"><h3>Business</h3><div class="fg">${t('name','Business name')}${t('addr','Address')}${t('phone','Mobile')}${t('gstin','GSTIN')}${t('logo','Logo URL')}${yn('gst','GST on bill')}${yn('bcOn','Barcode (scan & labels)')}${yn('kotOn','KOT button on billing screen')}</div></div>
 ${Native.on?nativePrinter(s):browserPrinter(s)}
 ${printerProfileCard(v)}
 <div class="panel card"><h3>Bill Format</h3><button class="sum" style="width:100%;margin-bottom:14px" onclick="fmtSheet()">${I('printer',21)}<span><small>Paper size</small><b>${Paper.label()}</b></span>${I('right',16)}</button>
 <button class="sum" style="width:100%;margin-bottom:14px" onclick="tplSheet()">${I('file',21)}<span><small>Bill template</small><b>${(TPLS.find(x=>x[0]===s.tpl)||TPLS[0])[1]}</b></span>${I('right',16)}</button>
 <button class="sum" style="width:100%;margin-bottom:14px" onclick="MexigoAccess.go('a4templates','allowA4Templates')">${I('file',21)}<span><small>A4 documents</small><b>Invoice · Purchase · Quotation</b></span>${I('right',16)}</button><div class="fg">${t('head','Bill heading')}${t('hdr','Header text')}${t('foot','Footer message')}${t('terms','Terms & conditions')}${t('pay','Payment details (UPI ID etc.)')}${t('font','Font size (A4 / system print)','number')}${t('a4Margin','A4 margin (mm)','number')}${t('a5Margin','A5 margin (mm)','number')}${t('margin','Thermal margin (mm)','number')}${t('copies','Copies (2 = double print)','number')}
 </div></div>
 ${upiCard(v)}
 ${studioCard(v)}
 ${storagePanel()}
 ${Backup.panel()}
 <div class="about"><img src="logo-sm.png" alt=""><div><b>Mexigo POS</b> • v1.0</div><div>Fast touch billing & inventory</div></div>
 ${saveBar()}`};
function testPrint(){Print.run({no:0,t:Date.now(),cust:'Test',items:[{name:'Sample Item',qty:2,price:50,gst:5},{name:'Sample Tea',qty:1,price:20,gst:0}],sub:120,disc:0,tax:5,total:125,pay:'Cash'})}
function setK(k,v){DB.d.set[k]=v;DB.save();toast('Saved')}
async function pair(k){try{k==='bt'?await Thermal.pairBT():await Thermal.pairUSB();toast('Paired: '+DB.d.set.pname);render()}catch(e){toast(e.message||'Pairing cancelled')}}
function setConn(m){if(m==='bt'||m==='usb')return pair(m);DB.d.set.conn=m;DB.save();render();if(m==='rawbt')toast('Make sure RawBT is installed and your printer is added in it')}
function backup(){Backup.download(0)}
function restore(f){Backup.restore(f)}
function studioCard(v){const paid=v('studioPaid')===true,unit=v('studioUnit')==='in'?'in':'mm',cloudOn=typeof Cloud!=='undefined'&&Cloud.enabled,acc=typeof MexigoAccess!=='undefined'?MexigoAccess.can('allowPaidLabelTemplates'):paid;
 const gate=cloudOn?`<div class="full"><label class="lb">Paid templates — account access</label><div class="row" style="align-items:center;gap:10px"><span class="pill ${acc?'ok':''}">${acc?'ON':'OFF'}</span><span class="muted" style="font-size:12.5px;flex:1">${acc?'Enabled by your plan or admin override.':'Upgrade or ask your admin to enable Pro templates.'}</span>${acc?'':`<button class="btn o sm" onclick="MexigoAccess.lock('allowPaidLabelTemplates')">Upgrade Plan</button>`}</div></div>`:`<div class="full"><label class="lb">Paid templates (local preview)</label><select onchange="draft('studioPaid',this.value==='1')"><option value="0" ${!paid?'selected':''}>Free view — lock Pro templates</option><option value="1" ${paid?'selected':''}>Paid view — unlock Pro templates</option></select></div>`;
 return `<div class="panel card"><h3>Label Studio</h3><p class="muted" style="font-size:12.5px;margin:0 0 12px">Custom label tools are free. Paid templates follow your account plan when cloud login is on. The local toggle appears only when login is off.</p><div class="fg">${gate}<div><label class="lb">Default unit</label><select onchange="draft('studioUnit',this.value)"><option value="mm" ${unit==='mm'?'selected':''}>Millimetres</option><option value="in" ${unit==='in'?'selected':''}>Inch</option></select></div><div><label class="lb">Default snap (mm)</label><input type="number" step="0.5" value="${esc(v('studioSnap')??1)}" oninput="draft('studioSnap',+this.value||0)"></div></div><div class="acts"><button class="btn o" onclick="go('labels')">${I('tag',18)} Open Label Studio</button></div></div>`}
function upiCard(v){if(typeof MexigoAccess!=='undefined'&&!MexigoAccess.can('allowCustomUpiQr'))return `<div class="panel card"><h3>UPI QR Setup</h3><div class="paidhero"><div class="qi" style="margin:0;width:52px;height:52px;border-radius:16px">${I('lock',26)}</div><div><b>Custom UPI QR</b><small>Included in Silver and Gold Pro</small></div></div><p class="muted" style="font-size:13px;margin:0 0 12px">Print an amount-embedded UPI QR on receipts and A4 documents. Your bills keep printing without it.</p><button class="btn b w" onclick="MexigoAccess.lock('allowCustomUpiQr')">${I('crown',18)} Upgrade Plan</button></div>`;const qr=v('upiQr');return `<div class="panel card"><h3>UPI QR Setup</h3><p class="muted" style="font-size:12.5px;margin:0 0 12px">Add your UPI ID to print an amount-embedded payment QR on every bill. A static QR can be uploaded as a fallback.</p>
 <div class="fg"><div class="full"><label class="lb">UPI ID</label><input value="${esc(v('upiId'))}" oninput="draft('upiId',this.value)" placeholder="shop@upi"></div><div class="full"><label class="lb">Payee name</label><input value="${esc(v('upiName'))}" oninput="draft('upiName',this.value)" placeholder="My Shop"></div></div>
 <label class="lb">Static QR image (optional)</label><div class="upi-setup">
  <div class="upi-setup-qr">${qr?`<img src="${esc(qr)}" alt="Static UPI QR">`:'<span class="muted">No QR</span>'}</div>
  <div class="upi-setup-act"><label class="btn o sm" style="margin:0">${I('image',16)} Upload QR<input type="file" accept="image/*" class="hide" onchange="upiUpload(this)"></label>${qr?`<button class="btn o sm" onclick="upiQrClear()">${I('trash',16)} Remove</button>`:''}<button class="btn o sm" onclick="upiPreview()">${I('qr',16)} Preview QR</button></div>
 </div><div id="upiPrev" class="upi-prev"></div>
 <p class="muted" style="font-size:12px;margin-top:10px">Bills embed the exact total in <b>upi://pay?pa=…&am=…&cu=INR</b>. QR generation works offline after the first load.</p></div>`}
V.upiqr=()=>{const s=DB.d.set,v=k=>SD[k]!==undefined?SD[k]:s[k];return `<div class="pagehead"><div><h1>UPI QR Setup</h1><p>Collect payments by QR</p></div><button class="btn o sm" onclick="go('settings')">${I('sliders',15)} All settings</button></div>${upiCard(v)}<div class="panel card"><h3>How it works</h3><div class="feat"><div>${I('check',18)}<span>Enter your UPI ID and payee name.</span></div><div>${I('check',18)}<span>Thermal and A4 bills print a QR with the exact amount.</span></div><div>${I('check',18)}<span>No internet needed after the QR library is cached.</span></div></div></div>${saveBar()}`};
function upiUpload(inp){const f=inp&&inp.files&&inp.files[0];if(!f)return;const r=new FileReader();
 r.onload=()=>{const img=new Image();img.onload=()=>{const max=420,k=Math.min(1,max/Math.max(img.width,img.height)),w=Math.max(1,Math.round(img.width*k)),h=Math.max(1,Math.round(img.height*k)),cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,w,h);c.drawImage(img,0,0,w,h);draft('upiQr',cv.toDataURL('image/png'));render()};img.onerror=()=>toast('Could not read this image');img.src=r.result};
 r.onerror=()=>toast('Could not read this file');r.readAsDataURL(f)}
function upiQrClear(){draft('upiQr','');render()}
async function upiPreview(){const el=$('#upiPrev');if(!el)return;const s=DB.d.set,id=String(SD.upiId!==undefined?SD.upiId:s.upiId||'').trim(),nm=String(SD.upiName!==undefined?SD.upiName:s.upiName||s.name||'').trim();
 if(!id){el.innerHTML='<p class="muted" style="font-size:12px">Enter a UPI ID first.</p>';return}
 const uri='upi://pay?'+[['pa',id],['pn',nm||'Payee'],['am','100.00'],['cu','INR'],['tn','Test payment']].map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');
 el.innerHTML='<p class="muted" style="font-size:12px">Loading QR…</p>';
 try{const svg=await Barcode.qrSvg(uri);el.innerHTML=`<div class="upi-prev-qr">${svg}</div><small class="muted">Sample: ${inr(100)} • ${esc(id)}</small>`}catch(e){el.innerHTML='<p class="muted" style="font-size:12px">QR library needs internet once. It is cached after that.</p>'}}

function nativePrinter(s){const p=Native.printer()||{};return `<div class="panel card"><h3>Printer</h3>
 <button class="sum" style="width:100%;margin-bottom:12px" onclick="printerSheet()">${I(p.type==='usb'?'usb':p.type==='lan'?'wifi':'bt',22)}<span><small>${p.type?p.type.toUpperCase()+' printer':'No printer selected'}</small><b>${p.type?esc(p.name):'Search & connect'}</b></span>${I('right',16)}</button>
 <label class="lb">Print style</label><div class="seg"><button class="${s.style!=='gfx'?'on':''}" onclick="setK('style','txt');render()">Text — fastest</button><button class="${s.style==='gfx'?'on':''}" onclick="setK('style','gfx');render()">Graphic — any language</button></div>
 <div class="acts"><button class="btn b" onclick="testPrint()">${I('printer',18)} Test Print</button></div>
 <p class="muted" style="font-size:12px;margin-top:10px">Bluetooth, USB and LAN printers are searched inside this app. A4 / A5 use the Android print screen.</p></div>`}
function browserPrinter(s){const adv=s.conn==='bt'||s.conn==='usb';return `<div class="panel card"><h3>Printer</h3>
 <div class="conn">${CONNS.filter(c=>c[0]==='rawbt'||c[0]==='browser').map(c=>`<button class="${s.conn===c[0]?'on':''}" onclick="setConn('${c[0]}')">${I(c[1],24)}<div><b>${c[2]}</b><small>${c[3]}</small></div>${s.conn===c[0]?`<span class="tick">${I('check',20)}</span>`:''}</button>`).join('')}</div>
 <div class="conn"><a class="sum" href="${APK_URL}" style="text-decoration:none;color:inherit">${I('down',22)}<span><small>Best option</small><b>Mexigo Android app</b><small style="display:block">Search & pair Bluetooth / USB / LAN printers inside the app</small></span>${I('right',16)}</a></div>
 <label class="lb">Print style (thermal)</label><div class="seg"><button class="${s.style!=='gfx'?'on':''}" onclick="setK('style','txt');render()">Text — fastest</button><button class="${s.style==='gfx'?'on':''}" onclick="setK('style','gfx');render()">Graphic — any language</button></div>
 <div class="acts"><button class="btn b" onclick="testPrint()">${I('printer',18)} Test Print</button></div>
 <details style="margin-top:12px"${adv?' open':''}><summary class="muted" style="cursor:pointer;font-size:13px">Advanced: pair directly from Chrome (shows the browser's own pairing window)</summary><div class="conn" style="margin-top:8px">${CONNS.filter(c=>c[0]==='bt'||c[0]==='usb').map(c=>`<button class="${s.conn===c[0]?'on':''}" onclick="setConn('${c[0]}')">${I(c[1],24)}<div><b>${c[2]}</b><small>${c[3]}</small>${s.conn===c[0]&&s.pname?`<small><b style="display:inline">Paired: ${esc(s.pname)}</b></small>`:''}</div>${s.conn===c[0]?`<span class="tick">${I('check',20)}</span>`:''}</button>`).join('')}</div></details></div>`}
function storagePanel(){const g=!!GOOGLE_CLIENT_ID;return `<div class="panel card"><h3>Data export & storage</h3>
 <div class="acts"><button class="btn o" onclick="gSheets()">${I('file',18)} Google Sheets</button><button class="btn o" onclick="gDrive()">${I('cloud',18)} Google Drive</button></div>
 <div class="acts"><button class="btn o" onclick="exportCSV()">${I('down',18)} CSV (Notion / any sheet)</button></div>
 <p class="muted" style="font-size:12px;margin-top:8px">${g?'Google sign-in opens in Chrome / the installed web app. ':'Google export needs a one-time Google Cloud setup (see FIREBASE-SETUP.txt). '}${Native.on?'Google blocks sign-in inside app windows, so use CSV here or Google export from Chrome. ':''}Notion: export CSV, then in Notion choose Import > CSV.</p></div>`}

/* ---- PHASE 5: printer language profile, calibration and queue UI ---- */
function printerProfileCard(v){const p=LabelPrint.profile(),c=PrintQueue.counts(),h=PrintQueue.hist().length;
 const sel=(k,opts,cast)=>`<select onchange="draft('${k}',${cast?"+this.value":"this.value"})">${opts.map(([a,b])=>`<option value="${a}" ${String(v(k))===String(a)?'selected':''}>${b}</option>`).join('')}</select>`;
 const num=(k,min,max,step)=>`<input type="number" min="${min}" max="${max}" step="${step||1}" value="${esc(v(k))}" oninput="draft('${k}',+this.value)">`;
 return `<div class="panel card"><h3>Label printer profile</h3>
 <p class="muted" style="font-size:12.5px;margin:0 0 12px">Choose the command language your label printer understands. Receipt templates stay on ESC/POS and are not affected by these settings.</p>
 <div class="fg">
  <div class="full"><label class="lb">Printer language</label>${sel('lpLang',LP_LANGS)}</div>
  <div><label class="lb">Resolution</label>${sel('lpDpi',[[203,'203 DPI'],[300,'300 DPI']],true)}</div>
  <div><label class="lb">Print mode</label>${sel('lpPrintMode',[['dt','Direct Thermal'],['tt','Thermal Transfer (ribbon)']])}</div>
  <div><label class="lb">Speed (1–12)</label>${num('lpSpeed',1,12,1)}</div>
  <div><label class="lb">Darkness / density (0–30)</label>${num('lpDensity',0,30,1)}</div>
  <div class="full"><label class="lb">Media sensor</label>${sel('lpSensor',LP_SENSORS)}</div>
  <div><label class="lb">X offset (mm)</label>${num('lpX',-50,50,.5)}</div>
  <div><label class="lb">Y offset (mm)</label>${num('lpY',-50,50,.5)}</div>
  <div><label class="lb">Gap / black mark (mm)</label>${num('lpGap',0,20,.5)}</div>
  <div><label class="lb">Inter-label delay (ms)</label>${num('lpDelay',0,10000,50)}</div>
 </div>
 <div class="calbtns"><button class="btn b" onclick="LabelPrint.autoCalibrate()">${I('zap',18)} 1-Tap Auto-Calibrate Paper &amp; Gap</button><button class="btn o" onclick="LabelPrint.wizard()">${I('sliders',18)} Alignment wizard</button></div>
 <div class="acts"><button class="btn o" onclick="LabelPrint.testPrint()">${I('printer',18)} Print ruler label</button><button class="btn o" onclick="go('printqueue')">${I('list',18)} Print queue (${c.pending+c.active})</button></div>
 <div id="pqmini">${PrintQueue.mini()}</div>
 <p class="muted" style="font-size:12px;margin-top:10px">Hardware calibration sends GAPDETECT / SIZE / GAP 0,0 (TSPL), ~JC (ZPL) or FORM (CPCL). ESC/POS printers use the ruler wizard. Saved X / Y offsets apply to every label print, per label size.</p></div>`;
}
V.printqueue=()=>{const c=PrintQueue.counts(),h=PrintQueue.hist().length;
 return `<div class="pagehead"><div><h1>Print Queue</h1><p>Pending jobs, retry and reprint history</p></div><button class="btn o sm" onclick="go('settings')">${I('sliders',15)} Printer settings</button></div>
 <div class="panel card"><h3>Queue ${c.pending+c.active?'• '+(c.pending+c.active)+' waiting':''}</h3>
  <div class="calbtns"><button class="btn ${PrintQueue.paused?'b':'o'}" onclick="PrintQueue.paused?PrintQueue.resume():PrintQueue.pause()">${I('clock',18)} ${PrintQueue.paused?'Resume queue':'Pause queue'}</button>${c.error?`<button class="btn o" onclick="PrintQueue.clearErrors()">${I('trash',18)} Clear failed (${c.error})</button>`:''}</div>
  <div id="pqlist">${PrintQueue.body()}</div></div>
 <div class="panel card"><h3>Print history (${h})</h3><p class="muted" style="font-size:12.5px;margin:0 0 8px">The last 30 label jobs are kept on this device. Tap Reprint to send the exact same bytes again.</p><div id="pqhist">${PrintQueue.histBody()}</div></div>
 <div class="panel card"><h3>How the queue works</h3><div class="feat"><div>${I('check',18)}<span>Every label print is queued and sent one job at a time.</span></div><div>${I('check',18)}<span>Pause stops new jobs; Resume continues from the first pending job.</span></div><div>${I('check',18)}<span>Retry resends a failed job without re-rendering the label.</span></div><div>${I('check',18)}<span>The inter-label delay is set in Printer settings (default 250 ms).</span></div></div></div>`;
};

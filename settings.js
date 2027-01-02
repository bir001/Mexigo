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
/* ---- Settings: each section is its own page (#settings/<section>) ---- */
const SET_PAGES=[
 ['business','Business','Business name, address, GST number and billing options.','sliders'],
 ['format','Bill format','Paper size, bill template and the A4 document layout.','receipt'],
 ['header','Header & footer','Text and logo printed around every bill.','text'],
 ['payment','Payment & QR','Payment details, bank details and the UPI QR.','rupee'],
 ['layout','Print layout','Font, margins, copies and thermal print style.','sliders'],
 ['connect','Connect printer','Choose how Mexigo talks to your printer, then send a test bill.','printer'],
 ['label','Label printer','Language, resolution and calibration for label printers.','tag'],
 ['backup','Backup','Back up or restore all your shop data.','down'],
 ['storage','Data export & storage','Google Sheets, Google Drive and CSV export.','cloud']
];
function setPageMeta(key){return SET_PAGES.find(x=>x[0]===key)||SET_PAGES[0]}
function iosStandalone(){try{const ua=navigator.userAgent||'',ios=/iPad|iPhone|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),st=navigator.standalone===true||(typeof matchMedia==='function'&&matchMedia('(display-mode: standalone)').matches);return ios&&!!st}catch(e){return false}}
function settingsBack(){if(typeof history!=='undefined'&&history.length>1){history.back();return}go('settings')}
function setBackBtn(){return iosStandalone()?`<button type="button" class="btn o sm set-back" onclick="settingsBack()">${I('back',18)} Back</button>`:''}
function setHead(m){return `<div class="pagehead set-head">${setBackBtn()}<div class="set-headtext"><h1>${esc(m[1])}</h1><p>${esc(m[2])}</p></div></div>`}
function openSetting(sec){go(SET_PAGES.some(x=>x[0]===sec)?'settings/'+sec:'settings')}
function setField(k,l,d,ty){const s=DB.d.set,val=SD[k]!==undefined?SD[k]:s[k];return `<label class="set-row set-field"><span class="set-main"><b>${l}</b>${d?`<small>${d}</small>`:''}</span><input type="${ty||'text'}" value="${esc(val??'')}" oninput="draft('${k}',this.type==='number'?+this.value:this.value)"></label>`}
function setFmtHere(f){const y=typeof window!=='undefined'?(window.scrollY||0):0;setFmt(f);try{typeof window!=='undefined'&&window.scrollTo(0,y)}catch(_){}}
function setTplHere(t){const y=typeof window!=='undefined'?(window.scrollY||0):0;setTpl(t);try{typeof window!=='undefined'&&window.scrollTo(0,y)}catch(_){}}
function setTestRow(){return `<div class="set-row"><div class="set-main"><b>Test print</b><small>Send a sample bill to the selected printer.</small></div><button type="button" class="btn b set-btn" onclick="testPrint()">${I('printer',16)} Test print</button></div>`}
function billFormatBody(s){const paper=FMT[s.paper]?s.paper:'80',tpl=TPLS.some(x=>x[0]===s.tpl)?s.tpl:'classic';
 return `<div class="set-sub">Paper size</div><div class="set-card">${Object.keys(FMT).map(f=>`<button type="button" class="set-opt ${paper===f?'on':''}" aria-pressed="${paper===f}" onclick="setFmtHere('${f}')"><span class="set-main"><b>${FMT[f]}</b><small>${f==='custom'?((+s.cw||80)+'mm roll — set the width below'):FMTD[f]}</small></span>${paper===f?`<span class="set-tick">${I('check',18)}</span>`:''}</button>`).join('')}</div>
 ${paper==='custom'?`<div class="set-card set-gap"><label class="set-row set-field"><span class="set-main"><b>Custom roll width (mm)</b><small>Measure the paper roll in millimetres.</small></span><input type="number" inputmode="numeric" value="${esc(s.cw||'')}" placeholder="e.g. 76" onchange="DB.d.set.cw=+this.value;setFmt('custom')"></label></div>`:''}
 <div class="set-sub">Bill template</div><div class="set-card">${TPLS.map(t=>`<button type="button" class="set-opt ${tpl===t[0]?'on':''}" aria-pressed="${tpl===t[0]}" onclick="setTplHere('${t[0]}')"><span class="set-main"><b>${t[1]}</b><small>${t[2]}</small></span>${tpl===t[0]?`<span class="set-tick">${I('check',18)}</span>`:''}</button>`).join('')}</div>
 <div class="set-actions"><button type="button" class="btn o" onclick="tplSheet()">Preview templates</button></div>
 <div class="set-sub">A4 documents</div><div class="set-card"><button type="button" class="set-row set-link" onclick="MexigoAccess.go('a4templates','allowA4Templates')"><span class="set-ico">${I('file',20)}</span><span class="set-main"><b>A4 document template</b><small>Invoice, purchase and quotation layouts.</small></span>${I('right',16)}</button></div>`}
function logoSetup(v){const logo=v('logo');return `<div class="logo-setup"><div class="logo-setup-prev">${logo?`<img src="${esc(logo)}" alt="Shop logo">`:'<span class="muted">No logo</span>'}</div><div class="logo-setup-act"><label class="btn o sm" style="margin:0">${I('image',16)} Upload logo<input type="file" accept="image/*" class="hide" onchange="logoUpload(this)"></label>${logo?`<button type="button" class="btn o sm" onclick="logoClear()">${I('trash',16)} Remove logo</button>`:''}</div></div>`}
function headerBody(v){return `<div class="set-card">${setField('head','Bill heading','Big title at the top of the bill.')}${setField('hdr','Header text','Small line under the shop name.')}${setField('foot','Footer message','Message at the bottom of the bill.')}<div class="set-row set-field"><span class="set-main"><b>Shop logo</b><small>Printed in the seller block of A4 tax invoices and on bills. Aspect ratio is preserved.</small></span>${logoSetup(v)}</div>${setField('terms','Terms & conditions','Printed on A4 documents.')}</div>`}
function paymentBody(v,s){const bank=s.bankName?esc(s.bankName)+(s.bankAcc?' • A/c '+esc(s.bankAcc):''):'Not added yet';
 return `<div class="set-card">${setField('pay','Payment details','UPI ID or bank line printed on every bill.')}<div class="set-row"><span class="set-ico">${I('file',20)}</span><div class="set-main"><b>Bank details</b><small>${bank}</small></div><button type="button" class="btn o set-btn" onclick="dsBankSheet()">Edit</button></div></div><div class="set-sub">UPI QR</div>${upiCard(v)}`}
function layoutBody(s){return `<div class="set-card">${setField('font','Font size','A4 and system print size in pixels.','number')}${setField('margin','Thermal margin (mm)','Only the system-print receipt path.','number')}${setField('a4Margin','A4 margin (mm)','Margin for A4 documents.','number')}${setField('a5Margin','A5 margin (mm)','Margin for A5 documents.','number')}${setField('copies','Copies','2 prints each bill twice.','number')}<div class="set-row set-field set-stack"><span class="set-main"><b>Thermal print style</b><small>Text is fastest. Graphic supports any language.</small></span><div class="seg set-seg"><button type="button" class="${s.style!=='gfx'?'on':''}" onclick="setK('style','txt');render()">Text — fastest</button><button type="button" class="${s.style==='gfx'?'on':''}" onclick="setK('style','gfx');render()">Graphic — any language</button></div></div></div>`}
function businessBody(v){const t=(k,l,ty='text')=>`<div class="full"><label class="lb">${l}</label><input type="${ty}" value="${esc(v(k))}" oninput="draft('${k}',this.type==='number'?+this.value:this.value)"></div>`,
 yn=(k,l)=>`<div class="full"><label class="lb">${l}</label><select onchange="draft('${k}',this.value==='1')"><option value="1" ${v(k)?'selected':''}>Enabled</option><option value="0" ${!v(k)?'selected':''}>Disabled</option></select></div>`;
 return `<div class="panel card" id="set-business"><div class="fg">${t('name','Business name')}${t('addr','Address')}${t('phone','Mobile')}${t('gstin','GSTIN')}${yn('gst','GST on bill')}${yn('bcOn','Barcode (scan & labels)')}${yn('kotOn','KOT button on billing screen')}<div class="full"><label class="lb">Shop logo</label>${logoSetup(v)}<p class="muted" style="font-size:12px;margin:8px 0 0">Shown in the seller block of A4 tax invoices and on bills. Aspect ratio is preserved.</p></div></div></div>`}
function settingsBody(key,v,s){
 if(key==='business')return businessBody(v);
 if(key==='format')return billFormatBody(s);
 if(key==='header')return headerBody(v);
 if(key==='payment')return paymentBody(v,s);
 if(key==='layout')return layoutBody(s);
 if(key==='connect')return Native.on?nativePrinter(s):browserPrinter(s);
 if(key==='label')return printerProfileCard(v)+studioCard(v);
 if(key==='backup')return Backup.panel('set-backup');
 if(key==='storage')return storagePanel();
 return '';
}
function settingsPage(key){const m=setPageMeta(key),s=DB.d.set,v=k=>SD[k]!==undefined?SD[k]:s[k];
 return `<div class="set-page">${setHead(m)}${settingsBody(m[0],v,s)}${saveBar()}</div>`}
V.settings=()=>`<div class="set-page">${setHead(['settings','Settings','Business, bill format and printer'])}<div class="set-card">${SET_PAGES.map(p=>`<button type="button" class="set-row set-link" onclick="go('settings/${p[0]}')"><span class="set-ico">${I(p[3],20)}</span><span class="set-main"><b>${esc(p[1])}</b><small>${esc(p[2])}</small></span>${I('right',16)}</button>`).join('')}</div><div class="about"><img src="icon-192.png" alt=""><div><b>Mexigo POS</b> • v1.0</div><div>Fast touch billing & inventory</div></div>${saveBar()}</div>`;
SET_PAGES.forEach(p=>{V['settings/'+p[0]]=()=>settingsPage(p[0])});
function testPrint(){Print.run({no:0,t:Date.now(),cust:'Test',items:[{name:'Sample Item',qty:2,price:50,gst:5},{name:'Sample Tea',qty:1,price:20,gst:0}],sub:120,disc:0,tax:5,total:125,pay:'Cash'})}
function setK(k,v){DB.d.set[k]=v;DB.save();toast('Saved')}
async function pair(k){try{k==='bt'?await Thermal.pairBT():await Thermal.pairUSB();toast('Paired: '+DB.d.set.pname);render()}catch(e){toast(e.message||'Pairing cancelled')}}
function setConn(m){if(m==='bt'||m==='usb')return pair(m);DB.d.set.conn=m;DB.save();render();if(m==='rawbt')toast('Make sure RawBT is installed and your printer is added in it')}
function backup(){Backup.download(0)}
function restore(f){Backup.restore(f)}
function studioCard(v){const paid=v('studioPaid')===true,unit=v('studioUnit')==='in'?'in':'mm',cloudOn=typeof Cloud!=='undefined'&&Cloud.enabled,acc=typeof MexigoAccess!=='undefined'?MexigoAccess.can('allowPaidLabelTemplates'):paid;
 const gate=cloudOn?`<div class="full"><label class="lb">Paid templates — account access</label><div class="row" style="align-items:center;gap:10px"><span class="pill ${acc?'ok':''}">${acc?'ON':'OFF'}</span><span class="muted" style="font-size:12.5px;flex:1">${acc?'Enabled by your plan or admin override.':'Upgrade or ask your admin to enable Pro templates.'}</span>${acc?'':`<button class="btn o sm" onclick="MexigoAccess.lock('allowPaidLabelTemplates')">Upgrade Plan</button>`}</div></div>`:`<div class="full"><label class="lb">Paid templates (local preview)</label><select onchange="draft('studioPaid',this.value==='1')"><option value="0" ${!paid?'selected':''}>Free view — lock Pro templates</option><option value="1" ${paid?'selected':''}>Paid view — unlock Pro templates</option></select></div>`;
 return `<div class="panel card"><h3>Label Studio</h3><p class="muted" style="font-size:12.5px;margin:0 0 12px">Custom label tools are free. Paid templates follow your account plan when cloud login is on. The local toggle appears only when login is off.</p><div class="fg">${gate}<div><label class="lb">Default unit</label><select onchange="draft('studioUnit',this.value)"><option value="mm" ${unit==='mm'?'selected':''}>Millimetres</option><option value="in" ${unit==='in'?'selected':''}>Inch</option></select></div><div><label class="lb">Default snap (mm)</label><input type="number" step="0.5" value="${esc(v('studioSnap')??0)}" oninput="draft('studioSnap',+this.value||0)"></div></div><div class="acts"><button class="btn o" onclick="go('labels')">${I('tag',18)} Open Label Studio</button></div></div>`}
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
function logoUpload(inp){const f=inp&&inp.files&&inp.files[0];if(!f)return;if(f.type&&!/^image\//i.test(f.type))return toast('Choose an image file');const r=new FileReader();
 r.onload=()=>{const img=new Image();img.onload=()=>{const iw=+img.naturalWidth||+img.width||1,ih=+img.naturalHeight||+img.height||1,max=512,k=Math.min(1,max/Math.max(iw,ih)),w=Math.max(1,Math.round(iw*k)),h=Math.max(1,Math.round(ih*k)),cv=document.createElement('canvas');cv.width=w;cv.height=h;const c=cv.getContext('2d');if(!c)return toast('Could not read this image');c.clearRect(0,0,w,h);c.drawImage(img,0,0,w,h);draft('logo',cv.toDataURL('image/png'));render()};img.onerror=()=>toast('Could not read this image');img.src=r.result};
 r.onerror=()=>toast('Could not read this file');r.readAsDataURL(f)}
function logoClear(){draft('logo','');render()}
async function upiPreview(){const el=$('#upiPrev');if(!el)return;const s=DB.d.set,id=String(SD.upiId!==undefined?SD.upiId:s.upiId||'').trim(),nm=String(SD.upiName!==undefined?SD.upiName:s.upiName||s.name||'').trim();
 if(!id){el.innerHTML='<p class="muted" style="font-size:12px">Enter a UPI ID first.</p>';return}
 const uri='upi://pay?'+[['pa',id],['pn',nm||'Payee'],['am','100.00'],['cu','INR'],['tn','Test payment']].map(([k,v])=>k+'='+encodeURIComponent(v)).join('&');
 el.innerHTML='<p class="muted" style="font-size:12px">Loading QR…</p>';
 try{const svg=await Barcode.qrSvg(uri);el.innerHTML=`<div class="upi-prev-qr">${svg}</div><small class="muted">Sample: ${inr(100)} • ${esc(id)}</small>`}catch(e){el.innerHTML='<p class="muted" style="font-size:12px">QR library needs internet once. It is cached after that.</p>'}}

function printerStatus(){const st=btState(),c=DB.d.set.conn;
 let title='No printer selected',detail='Choose a connection below, then send a test print.',kind='none';
 if(Native.on){const p=Native.printer()||{};if(p.type){kind=st.k||'warn';title=st.k==='ok'?'Connected':st.k==='off'?'Not connected':'Printer saved';detail=(p.name||'Printer')+' • '+String(p.type).toUpperCase()+(st.k==='ok'?'':' — open the printer sheet to reconnect.');}else detail='Tap Search & connect to pair a Bluetooth, USB or LAN printer.'}
 else if(c==='rawbt'){kind='warn';title='RawBT app selected';detail='Add your printer inside RawBT once. Mexigo prints in one tap.'}
 else if(c==='bt'||c==='usb'){kind=st.k==='ok'?'ok':st.k==='off'?'off':'warn';title=st.k==='ok'?'Connected':st.k==='off'?'Not connected':'Printer saved';detail=(DB.d.set.pname||'Direct printer')+' • '+c.toUpperCase();}
 else{title='System print dialog';detail='You will choose a printer in the phone print screen each time.'}
 return `<div class="set-row set-status"><span class="set-dot ${kind}"></span><div class="set-main"><b>${esc(title)}</b><small>${esc(detail)}</small></div></div>`}
function connRow(c,cur,pname){const [k,ic,title,desc]=c;
 return `<button type="button" class="set-opt ${cur===k?'on':''}" aria-pressed="${cur===k}" onclick="setConn('${k}')"><span class="set-ico">${I(ic,20)}</span><span class="set-main"><b>${title}</b><small>${desc}${cur===k&&pname?` Paired: ${esc(pname)}.`:''}</small></span>${cur===k?`<span class="set-tick">${I('check',18)}</span>`:''}</button>`}
function nativePrinter(s){const p=Native.printer()||{};
 return `<div class="set-card">${printerStatus()}<button type="button" class="set-row set-link" onclick="printerHub();try{Native.raw('status')}catch(e){}"><span class="set-ico">${I(p.type==='usb'?'usb':p.type==='lan'?'wifi':'bt',20)}</span><span class="set-main"><b>${p.type?esc(p.name||'Printer'):'Search & connect'}</b><small>${p.type?'Tap to change or reconnect this '+String(p.type).toUpperCase()+' printer.':'Find a Bluetooth, USB or LAN printer inside the Mexigo Android app.'}</small></span>${I('right',16)}</button></div>`}
function browserPrinter(s){const adv=s.conn==='bt'||s.conn==='usb',by=k=>CONNS.find(c=>c[0]===k);
 return `<div class="set-card">${printerStatus()}${connRow(by('rawbt'),s.conn,s.pname)}${connRow(by('browser'),s.conn,s.pname)}${APK_URL?`<a class="set-row set-link" href="${APK_URL}" style="text-decoration:none;color:inherit"><span class="set-ico">${I('down',20)}</span><span class="set-main"><b>Mexigo Android app</b><small>Best option: search and pair Bluetooth, USB or LAN printers inside the app.</small></span>${I('right',16)}</a>`:''}</div>
 <details class="set-adv"${adv?' open':''}><summary>Advanced: pair directly from Chrome</summary><div class="set-card" style="margin-top:8px">${[by('bt'),by('usb')].map(c=>connRow(c,s.conn,s.pname)).join('')}</div></details>`}
function storagePanel(){const g=!!GOOGLE_CLIENT_ID;return `<div class="panel card" id="set-storage"><h3>Data export & storage</h3>
 <div class="acts"><button class="btn o" onclick="gSheets()">${I('file',18)} Google Sheets</button><button class="btn o" onclick="gDrive()">${I('cloud',18)} Google Drive</button></div>
 <div class="acts"><button class="btn o" onclick="exportCSV()">${I('down',18)} CSV (Notion / any sheet)</button></div>
 <p class="muted" style="font-size:12px;margin-top:8px">${g?'Google sign-in opens in Chrome / the installed web app. ':'Google export needs a one-time Google Cloud setup (see FIREBASE-SETUP.txt). '}${Native.on?'Google blocks sign-in inside app windows, so use CSV here or Google export from Chrome. ':''}Notion: export CSV, then in Notion choose Import > CSV.</p></div>`}

/* ---- PHASE 5: printer language profile, calibration and queue UI ---- */
function printerProfileCard(v){const p=LabelPrint.profile(),c=PrintQueue.counts(),h=PrintQueue.hist().length;
 const sel=(k,opts,cast)=>`<select onchange="draft('${k}',${cast?"+this.value":"this.value"})">${opts.map(([a,b])=>`<option value="${a}" ${String(v(k))===String(a)?'selected':''}>${b}</option>`).join('')}</select>`;
 const num=(k,min,max,step)=>`<input type="number" min="${min}" max="${max}" step="${step||1}" value="${esc(v(k)===undefined&&k==='lpGap'?3:v(k))}" oninput="draft('${k}',+this.value)">`;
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
 return `<div class="pagehead"><div><h1>Print Queue</h1><p>Pending jobs, retry and reprint history</p></div><button class="btn o sm" onclick="go('settings/label')">${I('sliders',15)} Printer settings</button></div>
 <div class="panel card"><h3>Queue ${c.pending+c.active?'• '+(c.pending+c.active)+' waiting':''}</h3>
  <div class="calbtns"><button class="btn ${PrintQueue.paused?'b':'o'}" onclick="PrintQueue.paused?PrintQueue.resume():PrintQueue.pause()">${I('clock',18)} ${PrintQueue.paused?'Resume queue':'Pause queue'}</button>${c.error?`<button class="btn o" onclick="PrintQueue.clearErrors()">${I('trash',18)} Clear failed (${c.error})</button>`:''}</div>
  <div id="pqlist">${PrintQueue.body()}</div></div>
 <div class="panel card"><h3>Print history (${h})</h3><p class="muted" style="font-size:12.5px;margin:0 0 8px">The last 30 label jobs are kept on this device. Tap Reprint to send the exact same bytes again.</p><div id="pqhist">${PrintQueue.histBody()}</div></div>
 <div class="panel card"><h3>How the queue works</h3><div class="feat"><div>${I('check',18)}<span>Every label print is queued and sent one job at a time.</span></div><div>${I('check',18)}<span>Pause stops new jobs; Resume continues from the first pending job.</span></div><div>${I('check',18)}<span>Retry resends a failed job without re-rendering the label.</span></div><div>${I('check',18)}<span>The inter-label delay is set in Printer settings (default 250 ms).</span></div></div></div>`;
};

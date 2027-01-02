/* LABEL DIAGNOSTIC: printer status, read-only label profile and calibration shortcuts. */
function labelDiagLang(code){
 const k=String(code||'auto');
 return ({tspl:'TSPL',zpl:'ZPL',cpcl:'CPCL',epl:'EPL',escpos:'ESC/POS',auto:'Auto — follow label mode'})[k]||'Auto — follow label mode';
}
function labelDiagSensor(code){
 return ({auto:'Auto-detect',gap:'Gap',black:'Black mark',cont:'Continuous'})[String(code||'auto')]||'Auto-detect';
}
function labelDiagNum(v,d){const n=+v;return Number.isFinite(n)?Math.round(n*10)/10:d}
/* Derive the status from the live print link only. Saved details alone are never shown as connected. */
function labelDiagPrinter(){
 const s=(typeof DB!=='undefined'&&DB.d&&DB.d.set)||{};
 const name=String(s.pname||'').trim();
 try{
  if(typeof Native!=='undefined'&&Native.on){
   const p=Native.printer()||{},type=String(p.type||'').trim().toUpperCase();
   if(!p.type)return{k:'none',t:'No printer paired',d:'Pair a Bluetooth, USB or LAN printer to print labels.',ok:false};
   const st=typeof btState==='function'?btState():(Native.pst||{k:'none'});
   const label=(p.name||'Printer')+(type?' • '+type:'');
   if(st.k==='ok')return{k:'ok',t:'Connected',d:label,ok:true};
   if(st.k==='off')return{k:'off',t:'Not connected',d:label+' • Reconnect to print.',ok:false};
   return{k:'warn',t:'Saved printer',d:label+' • Connecting…',ok:false};
  }
  const c=String(s.conn||'').trim();
  if(c==='bt'||c==='usb'){
   const live=c==='bt'
    ?!!(typeof Thermal!=='undefined'&&Thermal.ch&&Thermal.dev&&Thermal.dev.gatt&&Thermal.dev.gatt.connected)
    :!!(typeof Thermal!=='undefined'&&Thermal.usb&&Thermal.usb.opened);
   if(live)return{k:'ok',t:'Connected',d:(name||'Printer')+' • '+c.toUpperCase(),ok:true};
   if(name)return{k:'off',t:'Not connected',d:name+' • '+c.toUpperCase()+' • Turn on the printer and pair again.',ok:false};
   return{k:'none',t:'No printer paired',d:'Pair a Bluetooth or USB label printer.',ok:false};
  }
  if(c==='browser')return{k:'none',t:'System print dialog',d:'Choose the printer in the phone print screen each time.',ok:false};
  return{k:'off',t:'Not connected',d:'Pair a Bluetooth or USB label printer to print labels.',ok:false};
 }catch(e){
  return{k:'off',t:'Not connected',d:'Printer status is unavailable right now.',ok:false};
 }
}
function labelDiagProfile(){
 let p=null;
 try{if(typeof LabelPrint!=='undefined'&&typeof LabelPrint.profile==='function')p=LabelPrint.profile()}catch(e){}
 return Object.assign({lpLang:'auto',lpDpi:203,lpSpeed:2,lpDensity:8,lpPrintMode:'dt',lpSensor:'auto',lpX:0,lpY:0,lpGap:0,lpDelay:250,lpCalW:50,lpCalH:25},p||{});
}
function labelDiagProfileRows(p){
 const row=(ic,title,value)=>`<div class="set-row"><span class="set-ico">${I(ic,20)}</span><div class="set-main"><b>${esc(title)}</b><small>${esc(value)}</small></div></div>`;
 const dpi=labelDiagNum(p.lpDpi,203),speed=labelDiagNum(p.lpSpeed,2),density=labelDiagNum(p.lpDensity,8);
 const x=labelDiagNum(p.lpX,0),y=labelDiagNum(p.lpY,0),gap=labelDiagNum(p.lpGap,0),delay=labelDiagNum(p.lpDelay,250);
 const w=labelDiagNum(p.lpCalW,50),h=labelDiagNum(p.lpCalH,25);
 return row('text','Printer language',labelDiagLang(p.lpLang))+
  row('printer','Resolution',dpi+' DPI')+
  row('tag','Print mode',p.lpPrintMode==='tt'?'Thermal Transfer (ribbon)':'Direct Thermal')+
  row('sliders','Speed / darkness','Speed '+speed+' • Darkness '+density)+
  row('scan','Media sensor',labelDiagSensor(p.lpSensor))+
  row('layout','X / Y offset','X '+x+' mm • Y '+y+' mm')+
  row('line','Gap / black mark',gap+' mm')+
  row('clock','Inter-label delay',delay+' ms')+
  row('border','Calibration label size',w+' × '+h+' mm');
}
V.labeldiag=()=>{
 const st=labelDiagPrinter(),p=labelDiagProfile(),back=typeof setBackBtn==='function'?setBackBtn():'';
 return `<div class="set-page labeldiag-page">
 <div class="pagehead set-head">${back}<div class="set-headtext"><h1>Label Diagnostic</h1><p>Printer connection, label profile and calibration</p></div></div>
 <div class="set-sub">Printer connection</div>
 <div class="set-card"><div class="set-row set-status"><span class="set-dot ${st.k}"></span><div class="set-main"><b>${esc(st.t)}</b><small>${esc(st.d)}</small></div></div></div>
 <div class="calbtns">
  <button type="button" class="btn b" onclick="printerConnect()">${I('bt',18)} ${st.ok?'Reconnect printer':'Connect printer'}</button>
  <button type="button" class="btn o" onclick="render()">${I('rotate',18)} Refresh status</button>
 </div>
 <div class="set-sub">Current label profile</div>
 <p class="set-ex">Read-only values from Printer settings. Change them in Printer settings.</p>
 <div class="set-card">${labelDiagProfileRows(p)}</div>
 <div class="set-actions"><button type="button" class="btn o" onclick="go('settings/label')">${I('sliders',18)} Open printer settings</button></div>
 <div class="set-sub">Calibration</div>
 <div class="set-card"><div class="set-row"><span class="set-ico">${I('sliders',20)}</span><div class="set-main"><b>Align the print</b><small>Pair a printer above, then run the existing alignment wizard or measure the paper automatically.</small></div></div></div>
 <div class="calbtns">
  <button type="button" class="btn b" onclick="LabelPrint.wizard()">${I('sliders',18)} Alignment wizard</button>
  <button type="button" class="btn o" onclick="LabelPrint.autoCalibrate()">${I('zap',18)} Auto-calibrate paper &amp; gap</button>
  <button type="button" class="btn o" onclick="LabelPrint.testPrint()">${I('printer',18)} Print ruler label</button>
 </div>
 <p class="set-ex">Calibration uses the same wizard and printer pairing flow as Printer settings. Saved X / Y offsets apply to every label print.</p>
 </div>`;
};

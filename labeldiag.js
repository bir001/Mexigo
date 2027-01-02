/* LABEL DIAGNOSTIC: compact printer tools, editable presets and JSON share/import. */
const LD_DIAG_KEYS=['lpLang','lpDpi','lpSpeed','lpDensity','lpPrintMode','lpSensor','lpPrintDir','lpX','lpY','lpGap','lpDelay','lpCalW','lpCalH'];
const LD_DIAG_DEF={lpLang:'auto',lpDpi:203,lpSpeed:2,lpDensity:8,lpPrintMode:'dt',lpSensor:'auto',lpPrintDir:0,lpX:0,lpY:0,lpGap:0,lpDelay:250,lpCalW:50,lpCalH:25};
const LD_DIAG_MAX=5;
const LD_DIAG_BUILTIN={
 id:'builtin_4barcode_4b2054th',name:'4BARCODE 4B-2054TH',builtin:true,
 lpLang:'tspl',lpDpi:203,lpSpeed:2,lpDensity:8,lpPrintMode:'dt',lpSensor:'gap',
 lpPrintDir:0,lpX:0,lpY:0,lpGap:3,lpDelay:250,lpCalW:100,lpCalH:100
};
const LD_DIAG_LANGS=[['auto','Auto — follow label mode'],['tspl','TSPL — TSC / Xprinter / GPrinter / TVS'],['zpl','ZPL — Zebra'],['cpcl','CPCL — mobile Bluetooth labels'],['epl','EPL — older Zebra / Argox'],['escpos','ESC/POS — raster fallback']];
const LD_DIAG_SENSORS=[['auto','Auto-detect'],['gap','Gap'],['black','Black mark'],['cont','Continuous']];
const LD_DIAG_FALLBACK_SIZES=[[100,15],[100,12],[92,15],[92,12],[90,15],[90,12],[63,11],[50,50],[50,25],[38,25]];
let LD_DIAG={sel:'',draft:null,open:false,pendingImport:null};

function labelDiagLang(code){
 const k=String(code||'auto');
 return ({tspl:'TSPL',zpl:'ZPL',cpcl:'CPCL',epl:'EPL',escpos:'ESC/POS',auto:'Auto — follow label mode'})[k]||'Auto — follow label mode';
}
function labelDiagSensor(code){
 return ({auto:'Auto-detect',gap:'Gap',black:'Black mark',cont:'Continuous'})[String(code||'auto')]||'Auto-detect';
}
function labelDiagNum(v,d){const n=+v;return Number.isFinite(n)?Math.round(n*10)/10:d}
function labelDiagFine(v,d){const n=+v;return Number.isFinite(n)?Math.round(n*100)/100:(d===undefined?0:d)}
function labelDiagEsc(s){
 if(typeof esc==='function')return esc(s==null?'':String(s));
 return String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function labelDiagIcon(name,size){
 try{if(typeof I==='function')return I(name,size||18)}catch(e){}
 return '';
}
function labelDiagLangs(){
 try{if(typeof LP_LANGS!=='undefined'&&Array.isArray(LP_LANGS)&&LP_LANGS.length)return LP_LANGS}catch(e){}
 return LD_DIAG_LANGS;
}
function labelDiagSensors(){
 try{if(typeof LP_SENSORS!=='undefined'&&Array.isArray(LP_SENSORS)&&LP_SENSORS.length)return LP_SENSORS}catch(e){}
 return LD_DIAG_SENSORS;
}
function labelDiagSizes(){
 let src=[];
 try{if(typeof QSIZES!=='undefined'&&Array.isArray(QSIZES)&&QSIZES.length)src=QSIZES}catch(e){}
 if(!src.length){try{if(typeof JEWEL_SIZES!=='undefined'&&Array.isArray(JEWEL_SIZES)&&JEWEL_SIZES.length)src=JEWEL_SIZES}catch(e){}}
 if(!src.length)src=LD_DIAG_FALLBACK_SIZES;
 const out=[],seen={};
 src.forEach(x=>{
  if(!x||!(+x[0]>0)||!(+x[1]>0))return;
  const w=+x[0],h=+x[1],k=w+'x'+h;
  if(seen[k])return;
  seen[k]=1;out.push([w,h]);
 });
 return out.length?out:LD_DIAG_FALLBACK_SIZES;
}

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

function labelDiagNorm(src){
 const input=Object.assign({},LD_DIAG_DEF);
 LD_DIAG_KEYS.forEach(k=>{if(src&&src[k]!==undefined)input[k]=src[k]});
 try{
  if(typeof LabelPrint!=='undefined'&&LabelPrint&&typeof LabelPrint.profile==='function'){
   const p=LabelPrint.profile(input),out={};
   LD_DIAG_KEYS.forEach(k=>out[k]=p[k]===undefined?LD_DIAG_DEF[k]:p[k]);
   return out;
  }
 }catch(e){}
 const p=Object.assign({},LD_DIAG_DEF,input);
 p.lpLang=labelDiagLangs().some(x=>x[0]===p.lpLang)?p.lpLang:'auto';
 p.lpDpi=+p.lpDpi===300?300:203;
 p.lpSpeed=Math.max(1,Math.min(12,Math.round(labelDiagNum(p.lpSpeed,2))));
 p.lpDensity=Math.max(0,Math.min(30,Math.round(labelDiagNum(p.lpDensity,8))));
 p.lpPrintMode=p.lpPrintMode==='tt'?'tt':'dt';
 p.lpSensor=labelDiagSensors().some(x=>x[0]===p.lpSensor)?p.lpSensor:'auto';
 p.lpPrintDir=+p.lpPrintDir===180?180:0;
 p.lpX=labelDiagNum(p.lpX,0);p.lpY=labelDiagNum(p.lpY,0);p.lpGap=labelDiagNum(p.lpGap,0);
 p.lpDelay=Math.max(0,Math.min(10000,Math.round(labelDiagNum(p.lpDelay,250))));
 p.lpCalW=Math.max(10,labelDiagNum(p.lpCalW,50));p.lpCalH=Math.max(5,labelDiagNum(p.lpCalH,25));
 const out={};LD_DIAG_KEYS.forEach(k=>out[k]=p[k]);
 return out;
}
function labelDiagSettings(src){return labelDiagNorm(src)}
function labelDiagProfile(src){return labelDiagNorm(src||((typeof DB!=='undefined'&&DB.d&&DB.d.set)||{}))}

function labelDiagSaved(){
 try{
  if(typeof LD!=='undefined'&&LD&&typeof LD.profileList==='function'){
   const a=LD.profileList();return Array.isArray(a)?a:[];
  }
 }catch(e){}
 try{
  if(typeof LabelPrint!=='undefined'&&LabelPrint&&typeof LabelPrint.profiles==='function'){
   const a=LabelPrint.profiles();return Array.isArray(a)?a:[];
  }
 }catch(e){}
 return [];
}
function labelDiagPersist(list,id){
 const clean=(Array.isArray(list)?list:[]).slice(0,LD_DIAG_MAX);
 try{
  if(typeof LD!=='undefined'&&LD&&typeof LD.profileSaveStore==='function'){LD.profileSaveStore(clean,id);return true}
 }catch(e){}
 try{
  if(typeof localStorage!=='undefined'){
   const o=JSON.parse(localStorage.getItem('mx_studio_v1')||'{}')||{};
   o.printProfiles=clean;if(id)o.printProfileId=id;
   localStorage.setItem('mx_studio_v1',JSON.stringify(o));return true;
  }
 }catch(e){}
 return false;
}
function labelDiagNewId(existing){
 const a=existing||[],used={};
 a.forEach(x=>{if(x&&x.id)used[x.id]=1});
 let id='pp'+Date.now().toString(36)+Math.random().toString(36).slice(2,4),n=1;
 while(used[id])id='pp'+Date.now().toString(36)+(n++);
 return id;
}
function labelDiagPresets(){
 const out=[LD_DIAG_BUILTIN],seen={};
 labelDiagSaved().forEach(p=>{
  if(!p||!p.id||p.id===LD_DIAG_BUILTIN.id||seen[p.id])return;
  seen[p.id]=1;out.push(p);
 });
 return out;
}
function labelDiagFind(id){
 const key=String(id||'');
 return labelDiagPresets().find(p=>String(p.id)===key)||null;
}
function labelDiagState(){
 if(!LD_DIAG||typeof LD_DIAG!=='object')LD_DIAG={sel:'',draft:null,open:false,pendingImport:null};
 if(!LD_DIAG.sel||!labelDiagFind(LD_DIAG.sel)){
  LD_DIAG.sel=LD_DIAG_BUILTIN.id;LD_DIAG.draft=null;
 }
 if(!LD_DIAG.draft){
  const cur=labelDiagFind(LD_DIAG.sel)||LD_DIAG_BUILTIN;
  LD_DIAG.draft=labelDiagNorm(cur);
 }
 return LD_DIAG;
}
function labelDiagDraft(){return Object.assign({},labelDiagState().draft)}
function labelDiagSelect(id){
 const p=labelDiagFind(id);if(!p)return false;
 const st=labelDiagState();
 st.sel=p.id;st.draft=labelDiagNorm(p);
 if(typeof render==='function')render();
 return true;
}
function labelDiagOpen(open){const st=labelDiagState();st.open=!!open}
function labelDiagEdit(key,val){
 if(LD_DIAG_KEYS.indexOf(key)<0)return;
 const st=labelDiagState();
 st.draft=Object.assign({},st.draft,{[key]:val});
 if(key==='lpCalW'||key==='lpCalH')labelDiagSyncSizeDom();
}
function labelDiagPickSize(val){
 const st=labelDiagState();
 if(!val||val==='custom')return;
 const m=String(val).match(/^([0-9]+(?:\.[0-9]+)?)x([0-9]+(?:\.[0-9]+)?)$/);
 if(!m)return;
 st.draft=Object.assign({},st.draft,{lpCalW:+m[1],lpCalH:+m[2]});
 try{
  const wEl=document.getElementById('ldi_w'),hEl=document.getElementById('ldi_h');
  if(wEl)wEl.value=m[1];if(hEl)hEl.value=m[2];
  labelDiagSyncSizeDom();
 }catch(e){}
}
function labelDiagSyncSizeDom(){
 try{
  const st=labelDiagState(),sel=document.getElementById('ldi_size');
  if(sel)sel.value=labelDiagSizeValue(st.draft);
 }catch(e){}
}
function labelDiagSizeValue(draft){
 const w=labelDiagNum(draft&&draft.lpCalW,50),h=labelDiagNum(draft&&draft.lpCalH,25);
 const hit=labelDiagSizes().find(x=>Math.abs(x[0]-w)<.01&&Math.abs(x[1]-h)<.01);
 return hit?hit[0]+'x'+hit[1]:'custom';
}

function labelDiagApplyDb(p){
 try{
  const s=(typeof DB!=='undefined'&&DB.d&&DB.d.set)?DB.d.set:null;
  if(!s)return;
  LD_DIAG_KEYS.forEach(k=>{if(p[k]!==undefined)s[k]=p[k]});
  if(typeof DB.save==='function')DB.save();
 }catch(e){}
}
function labelDiagSave(){
 const st=labelDiagState(),p=labelDiagNorm(st.draft),cur=labelDiagFind(st.sel);
 st.draft=labelDiagSettings(p);
 if(cur&&!cur.builtin){
  const saved=labelDiagSaved(),entry=Object.assign({},cur,labelDiagSettings(p),{id:cur.id,name:cur.name,at:Date.now()});
  let list=saved.map(x=>x.id===cur.id?entry:x);
  if(!saved.some(x=>x.id===cur.id)){
   if(saved.length>=LD_DIAG_MAX){if(typeof toast==='function')toast('Max 5 presets');return false}
   list=[entry].concat(saved).slice(0,LD_DIAG_MAX);
  }
  labelDiagPersist(list,cur.id);
 }
 labelDiagApplyDb(p);
 if(typeof toast==='function')toast(cur&&!cur.builtin?'Preset saved':'Settings saved');
 if(typeof render==='function')render();
 return true;
}
async function labelDiagSaveNew(){
 const st=labelDiagState(),saved=labelDiagSaved();
 if(saved.length>=LD_DIAG_MAX){if(typeof toast==='function')toast('Max 5 presets');return false}
 const cur=labelDiagFind(st.sel)||LD_DIAG_BUILTIN;
 let name=cur.name||'Printer preset';
 try{if(typeof mxPrompt==='function')name=await mxPrompt('Preset name',name)}catch(e){}
 if(name===null||name===undefined)return false;
 name=String(name).trim().slice(0,32);
 if(!name){if(typeof toast==='function')toast('Enter a name');return false}
 const p=labelDiagNorm(st.draft),id=labelDiagNewId(saved);
 st.draft=labelDiagSettings(p);
 const entry=Object.assign({id,name,at:Date.now()},st.draft);
 const list=[entry].concat(saved).slice(0,LD_DIAG_MAX);
 labelDiagPersist(list,id);
 st.sel=id;st.draft=labelDiagNorm(entry);
 if(typeof toast==='function')toast('Preset saved');
 if(typeof render==='function')render();
 return true;
}
async function labelDiagRename(){
 const st=labelDiagState(),cur=labelDiagFind(st.sel);
 if(!cur||cur.builtin){if(typeof toast==='function')toast('Built-in preset cannot be renamed');return false}
 let name=cur.name||'Printer preset';
 try{if(typeof mxPrompt==='function')name=await mxPrompt('Rename preset',name)}catch(e){}
 if(name===null||name===undefined)return false;
 name=String(name).trim().slice(0,32);
 if(!name){if(typeof toast==='function')toast('Enter a name');return false}
 const saved=labelDiagSaved().map(x=>x.id===cur.id?Object.assign({},x,{name}):x);
 labelDiagPersist(saved);
 if(typeof toast==='function')toast('Preset renamed');
 if(typeof render==='function')render();
 return true;
}
async function labelDiagDelete(){
 const st=labelDiagState(),cur=labelDiagFind(st.sel);
 if(!cur||cur.builtin){if(typeof toast==='function')toast('Built-in preset cannot be deleted');return false}
 let ok=false;
 try{if(typeof mxConfirm==='function')ok=await mxConfirm('Delete preset “'+cur.name+'”?',{okText:'Delete',danger:true})}catch(e){ok=false}
 if(!ok)return false;
 const saved=labelDiagSaved().filter(x=>x.id!==cur.id);
 labelDiagPersist(saved);
 st.sel=LD_DIAG_BUILTIN.id;st.draft=labelDiagNorm(LD_DIAG_BUILTIN);
 if(typeof toast==='function')toast('Preset deleted');
 if(typeof render==='function')render();
 return true;
}

function labelDiagCalibration(p){
 const key=(typeof LabelPrint!=='undefined'&&LabelPrint&&typeof LabelPrint.calKey==='function')?LabelPrint.calKey(p.lpCalW,p.lpCalH):(labelDiagNum(p.lpCalW,50)+'x'+labelDiagNum(p.lpCalH,25));
 let x=labelDiagNum(p.lpX,0),y=labelDiagNum(p.lpY,0),gap=labelDiagNum(p.lpGap,0);
 try{
  if(typeof LabelPrint!=='undefined'&&LabelPrint&&typeof LabelPrint.getCalStore==='function'){
   const c=(LabelPrint.getCalStore()||{})[key];
   if(c&&typeof c==='object'){
    if(Number.isFinite(+c.x))x=+c.x;
    if(Number.isFinite(+c.y))y=+c.y;
    if(Number.isFinite(+c.gap))gap=+c.gap;
   }
  }
 }catch(e){}
 return {key,x:labelDiagNum(x,0),y:labelDiagNum(y,0),gap:labelDiagNum(gap,0)};
}
function labelDiagExportData(){
 const st=labelDiagState(),p=labelDiagNorm(st.draft),cur=labelDiagFind(st.sel)||LD_DIAG_BUILTIN;
 const preset={name:cur.name||'Printer preset'};
 if(cur.id&&!cur.builtin)preset.id=cur.id;
 const settings={};LD_DIAG_KEYS.forEach(k=>settings[k]=p[k]);
 return {kind:'mexigo-label-preset',version:1,app:'Mexigo',preset:Object.assign(preset,{settings}),calibration:labelDiagCalibration(p)};
}
function labelDiagJsonName(name){
 const s=String(name||'label-preset').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,40)||'label-preset';
 return 'mexigo-'+s+'.json';
}
function labelDiagDownload(name,json){
 try{
  const blob=new Blob([json],{type:'application/json'});
  if(typeof Save!=='undefined'&&Save&&typeof Save.blob==='function'){Save.blob(name,blob);return true}
  if(typeof document!=='undefined'&&document&&typeof document.createElement==='function'&&typeof URL!=='undefined'&&typeof URL.createObjectURL==='function'){
   const a=document.createElement('a'),url=URL.createObjectURL(blob);
   a.href=url;a.download=name;if(typeof a.click==='function')a.click();
   try{if(typeof URL.revokeObjectURL==='function')setTimeout(()=>URL.revokeObjectURL(url),1000)}catch(e){}
   return true;
  }
 }catch(e){}
 return false;
}
async function labelDiagShare(){
 const data=labelDiagExportData(),json=JSON.stringify(data,null,2),name=labelDiagJsonName(data.preset.name);
 try{
  const nav=typeof navigator!=='undefined'?navigator:null;
  if(nav&&typeof nav.share==='function'&&typeof File==='function'){
   let file=null;
   try{file=new File([json],name,{type:'application/json'})}catch(e){}
   let can=!!file;
   if(file&&typeof nav.canShare==='function'){try{can=!!nav.canShare({files:[file]})}catch(e){can=false}}
   if(file&&can){
    await nav.share({title:'Label preset: '+data.preset.name,text:'Mexigo label printer preset',files:[file]});
    return true;
   }
  }
 }catch(e){
  if(e&&e.name==='AbortError')return false;
 }
 const ok=labelDiagDownload(name,json);
 if(!ok&&typeof toast==='function')toast('Sharing is not available');
 return ok;
}

function labelDiagNumOk(v,min,max,integer){
 if(typeof v!=='number'&&typeof v!=='string')return false;
 if(typeof v==='string'&&!v.trim())return false;
 const n=+v;
 if(!Number.isFinite(n))return false;
 if(integer&&Math.round(n)!==n)return false;
 return n>=min&&n<=max;
}
function labelDiagValidateImport(obj){
 if(!obj||typeof obj!=='object'||Array.isArray(obj))return {ok:false,error:'File is not a preset'};
 let source=obj,settings=null,name,id='';
 if(obj.kind!==undefined||obj.preset!==undefined){
  if(obj.kind!=='mexigo-label-preset')return {ok:false,error:'Unknown preset format'};
  if(obj.version!==1)return {ok:false,error:'Unsupported preset version'};
  source=obj.preset;
  if(!source||typeof source!=='object'||Array.isArray(source))return {ok:false,error:'Missing preset'};
  settings=(source.settings&&typeof source.settings==='object'&&!Array.isArray(source.settings))?source.settings:source;
  name=source.name;
  if(typeof source.id==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(source.id)&&source.id!==LD_DIAG_BUILTIN.id)id=source.id;
 }else{
  if(obj.lpLang===undefined&&obj.settings===undefined)return {ok:false,error:'Not a label preset'};
  settings=(obj.settings&&typeof obj.settings==='object'&&!Array.isArray(obj.settings))?obj.settings:obj;
  name=obj.name;
  if(typeof obj.id==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(obj.id)&&obj.id!==LD_DIAG_BUILTIN.id)id=obj.id;
 }
 if(typeof name!=='string')return {ok:false,error:'Preset name is missing'};
 name=name.trim();
 if(!name||name.length>32)return {ok:false,error:'Preset name must be 1–32 characters'};
 if(!settings||typeof settings!=='object'||Array.isArray(settings))return {ok:false,error:'Missing settings'};
 const langs=labelDiagLangs().map(x=>x[0]),sensors=labelDiagSensors().map(x=>x[0]);
 if(!langs.includes(settings.lpLang))return {ok:false,error:'Invalid printer language'};
 if(!(Number(settings.lpDpi)===203||Number(settings.lpDpi)===300))return {ok:false,error:'DPI must be 203 or 300'};
 if(!labelDiagNumOk(settings.lpSpeed,1,12,true))return {ok:false,error:'Speed must be 1–12'};
 if(!labelDiagNumOk(settings.lpDensity,0,30,true))return {ok:false,error:'Darkness must be 0–30'};
 if(settings.lpPrintMode!=='dt'&&settings.lpPrintMode!=='tt')return {ok:false,error:'Invalid print mode'};
 if(!sensors.includes(settings.lpSensor))return {ok:false,error:'Invalid media sensor'};
 if(!labelDiagNumOk(settings.lpX,-20,20,false))return {ok:false,error:'Invalid X offset'};
 if(!labelDiagNumOk(settings.lpY,-20,20,false))return {ok:false,error:'Invalid Y offset'};
 if(!labelDiagNumOk(settings.lpGap,0,20,false))return {ok:false,error:'Invalid gap'};
 if(!labelDiagNumOk(settings.lpDelay,0,10000,true))return {ok:false,error:'Invalid delay'};
 if(!labelDiagNumOk(settings.lpCalW,10,300,false))return {ok:false,error:'Invalid label width'};
 if(!labelDiagNumOk(settings.lpCalH,5,300,false))return {ok:false,error:'Invalid label height'};
 if(settings.lpPrintDir!==undefined&&Number(settings.lpPrintDir)!==0&&Number(settings.lpPrintDir)!==180)return {ok:false,error:'Invalid print direction'};
 const clean={
  lpLang:settings.lpLang,lpDpi:Number(settings.lpDpi),lpSpeed:Math.round(Number(settings.lpSpeed)),
  lpDensity:Math.round(Number(settings.lpDensity)),lpPrintMode:settings.lpPrintMode,lpSensor:settings.lpSensor,
  lpPrintDir:Number(settings.lpPrintDir)===180?180:0,lpX:Number(settings.lpX),lpY:Number(settings.lpY),
  lpGap:Number(settings.lpGap),lpDelay:Math.round(Number(settings.lpDelay)),
  lpCalW:Number(settings.lpCalW),lpCalH:Number(settings.lpCalH)
 };
 let calibration=null;
 if(obj.calibration!==undefined){
  const c=obj.calibration;
  if(!c||typeof c!=='object'||Array.isArray(c))return {ok:false,error:'Invalid calibration'};
  if(!labelDiagNumOk(c.x,-20,20,false)||!labelDiagNumOk(c.y,-20,20,false)||!labelDiagNumOk(c.gap,0,20,false))return {ok:false,error:'Invalid calibration values'};
  calibration={x:Number(c.x),y:Number(c.y),gap:Number(c.gap)};
 }
 const norm=labelDiagNorm(clean);
 return {ok:true,preset:Object.assign({name,id},norm),calibration};
}
function labelDiagImportCollision(preset){
 const id=String(preset&&preset.id||''),nm=String(preset&&preset.name||'').trim().toLowerCase();
 return labelDiagSaved().find(x=>x&&((id&&x.id===id)||String(x.name||'').trim().toLowerCase()===nm))||null;
}
function labelDiagImportPreviewHtml(res){
 const p=res.preset,c=res.calibration,hit=labelDiagImportCollision(p);
 const row=(l,v)=>`<div class="set-row"><div class="set-main"><b>${labelDiagEsc(l)}</b><small>${labelDiagEsc(v)}</small></div></div>`;
 return `<h3>Import preset preview</h3><p class="set-ex">${labelDiagEsc(p.name)}</p><div class="set-card">${row('Printer language',labelDiagLang(p.lpLang))}${row('Label size',labelDiagNum(p.lpCalW,50)+' × '+labelDiagNum(p.lpCalH,25)+' mm')}${row('DPI',p.lpDpi+' DPI')}${row('Print mode',p.lpPrintMode==='tt'?'Thermal transfer (ribbon)':'Direct thermal')}${row('Speed / darkness','Speed '+p.lpSpeed+' • Darkness '+p.lpDensity)}${row('Media sensor',labelDiagSensor(p.lpSensor))}${row('Gap',labelDiagFine(p.lpGap)+' mm')}${row('X / Y offset','X '+labelDiagFine(p.lpX)+' mm • Y '+labelDiagFine(p.lpY)+' mm')}${row('Delay',p.lpDelay+' ms')}${c?row('Calibration','X '+labelDiagFine(c.x)+' • Y '+labelDiagFine(c.y)+' • Gap '+labelDiagFine(c.gap)+' mm'):''}</div>${hit?`<p class="set-ex">An existing preset “${labelDiagEsc(hit.name)}” will be overwritten only after you confirm.</p>`:''}<div class="acts" style="margin-top:12px"><button type="button" class="btn b" onclick="labelDiagImportApply()">${labelDiagIcon('down',18)} Import preset</button><button type="button" class="btn o" onclick="labelDiagImportCancel()">Cancel</button></div>`;
}
function labelDiagImportText(text){
 let obj;
 try{obj=JSON.parse(String(text==null?'':text))}catch(e){
  if(typeof toast==='function')toast('Invalid preset file');return false;
 }
 const res=labelDiagValidateImport(obj);
 if(!res.ok){if(typeof toast==='function')toast('Invalid preset: '+res.error);return false}
 const st=labelDiagState();
 st.pendingImport=res;
 if(typeof openSheet==='function')openSheet(labelDiagImportPreviewHtml(res));
 return true;
}
function labelDiagImportCancel(){
 const st=labelDiagState();
 st.pendingImport=null;
 if(typeof closeAll==='function')closeAll();
}
async function labelDiagImportApply(){
 const st=labelDiagState(),pend=st.pendingImport;
 if(!pend)return false;
 const p=pend.preset,saved=labelDiagSaved(),hit=labelDiagImportCollision(p);
 if(hit){
  let ok=false;
  try{if(typeof mxConfirm==='function')ok=await mxConfirm('Overwrite existing preset “'+hit.name+'”?',{okText:'Overwrite',danger:true})}catch(e){ok=false}
  if(!ok)return false;
 }
 let id;
 if(hit)id=hit.id;
 else{
  if(saved.length>=LD_DIAG_MAX){if(typeof toast==='function')toast('Max 5 presets');return false}
  id=(p.id&&!saved.some(x=>x.id===p.id))?p.id:labelDiagNewId(saved);
 }
 const settings=labelDiagSettings(p);
 if(pend.calibration){
  settings.lpX=pend.calibration.x;settings.lpY=pend.calibration.y;settings.lpGap=pend.calibration.gap;
 }
 const entry=Object.assign({id,name:p.name,at:Date.now()},settings);
 const list=hit?saved.map(x=>x.id===hit.id?entry:x):[entry].concat(saved).slice(0,LD_DIAG_MAX);
 labelDiagPersist(list,id);
 if(pend.calibration){
  try{
   if(typeof LabelPrint!=='undefined'&&LabelPrint&&typeof LabelPrint.getCalStore==='function'&&typeof LabelPrint.saveCalStore==='function'){
    const cs=LabelPrint.getCalStore()||{};
    const key=typeof LabelPrint.calKey==='function'?LabelPrint.calKey(settings.lpCalW,settings.lpCalH):(labelDiagNum(settings.lpCalW,50)+'x'+labelDiagNum(settings.lpCalH,25));
    cs[key]={x:pend.calibration.x,y:pend.calibration.y,gap:pend.calibration.gap,ts:Date.now()};
    LabelPrint.saveCalStore(cs);
   }
  }catch(e){}
 }
 st.pendingImport=null;st.sel=id;st.draft=labelDiagNorm(settings);
 if(typeof closeAll==='function')closeAll();
 if(typeof toast==='function')toast('Preset imported');
 if(typeof render==='function')render();
 return true;
}
async function labelDiagImportFile(input){
 const f=input&&input.files&&input.files[0];
 if(!f)return false;
 let text='';
 try{
  if(typeof f.text==='function')text=await f.text();
  else if(typeof FileReader!=='undefined')text=await new Promise((resolve,reject)=>{
   const r=new FileReader();r.onload=()=>resolve(String(r.result||''));r.onerror=()=>reject(r.error||new Error('read'));r.readAsText(f);
  });
  else throw new Error('read');
 }catch(e){
  if(typeof toast==='function')toast('Could not read preset file');
  return false;
 }
 try{input.value=''}catch(e){}
 return labelDiagImportText(text);
}
function labelDiagImportPick(){
 try{const el=document.getElementById('ldi_import_file');if(el&&typeof el.click==='function')el.click()}catch(e){}
}

function labelDiagToolT(){
 const p=labelDiagNorm(labelDiagState().draft);
 const T={
  id:'labeldiag_tool',name:'Label Diagnostic',w:p.lpCalW,h:p.lpCalH,
  paper:p.lpSensor==='black'?'black':p.lpSensor==='cont'?'cont':'gap',
  gap:p.lpGap,mode:'auto',dir:0,tear:'off',shape:'rect',mirror:false,flip:false,
  dpi:p.lpDpi,unit:'mm',snap:1,cat:'other',els:[],lpInline:true
 };
 LD_DIAG_KEYS.forEach(k=>T[k]=p[k]);
 return T;
}
function labelDiagWizard(){return LabelPrint.wizard(labelDiagToolT())}
function labelDiagAutoCalibrate(){return LabelPrint.autoCalibrate(labelDiagToolT())}
function labelDiagRuler(){
 const T=labelDiagToolT();
 let t=T;
 try{
  if(typeof LabelPrint!=='undefined'&&LabelPrint&&typeof LabelPrint.testLabel==='function')t=LabelPrint.testLabel(T.w,T.h,T);
 }catch(e){}
 return LabelPrint.testPrint(t);
}

V.labeldiag=()=>{
 const st=labelDiagState(),printer=labelDiagPrinter(),cur=labelDiagFind(st.sel)||LD_DIAG_BUILTIN;
 const saved=labelDiagSaved(),count=saved.length,back=typeof setBackBtn==='function'?setBackBtn():'';
 const p=st.draft,val=k=>(p[k]===undefined?'':p[k]);
 const sizeValue=labelDiagSizeValue(p);
 const sizeOptions=labelDiagSizes().map(x=>{
  const v=x[0]+'x'+x[1];
  return `<option value="${v}" ${v===sizeValue?'selected':''}>${x[0]} × ${x[1]} mm</option>`;
 }).join('')+`<option value="custom" ${sizeValue==='custom'?'selected':''}>Custom size</option>`;
 const langOptions=labelDiagLangs().map(x=>`<option value="${labelDiagEsc(x[0])}" ${String(p.lpLang)===x[0]?'selected':''}>${labelDiagEsc(x[1])}</option>`).join('');
 const sensorOptions=labelDiagSensors().map(x=>`<option value="${labelDiagEsc(x[0])}" ${String(p.lpSensor)===x[0]?'selected':''}>${labelDiagEsc(x[1])}</option>`).join('');
 const presetOptions=labelDiagPresets().map(x=>`<option value="${labelDiagEsc(x.id)}" ${x.id===st.sel?'selected':''}>${labelDiagEsc(x.name)}${x.builtin?' (built-in)':''}</option>`).join('');
 const builtin=!!cur.builtin;
 return `<div class="set-page labeldiag-page">
 <div class="pagehead set-head">${back}<div class="set-headtext"><h1>Label Diagnostic</h1><p>Printer presets, calibration and label tools</p></div></div>
 <div class="set-card labeldiag-status"><div class="set-row set-status"><span class="set-dot ${printer.k}"></span><div class="set-main"><b>${labelDiagEsc(printer.t)}</b><small>${labelDiagEsc(printer.d)}</small></div><button type="button" class="btn b sm" onclick="printerConnect()">${labelDiagIcon('bt',16)} ${printer.ok?'Reconnect':'Connect'}</button></div></div>
 <div class="labeldiag-preset"><label class="labeldiag-sr" for="ldi_preset">Preset</label><select id="ldi_preset" data-mx-theme="1" aria-label="Preset" onchange="labelDiagSelect(this.value)">${presetOptions}</select><span class="labeldiag-count" aria-label="Saved presets ${count} of ${LD_DIAG_MAX}">${count}/${LD_DIAG_MAX} saved</span></div>
 <div class="labeldiag-tools">
  <button type="button" class="btn o" onclick="labelDiagWizard()">${labelDiagIcon('sliders',20)}<span>Alignment wizard</span></button>
  <button type="button" class="btn o" onclick="labelDiagAutoCalibrate()">${labelDiagIcon('zap',20)}<span>Auto-calibrate</span></button>
  <button type="button" class="btn o" onclick="labelDiagRuler()">${labelDiagIcon('printer',20)}<span>Ruler label</span></button>
 </div>
 <details class="set-adv labeldiag-settings" ${st.open?'open':''} ontoggle="labelDiagOpen(this.open)">
  <summary>Label settings</summary>
  <div class="set-card labeldiag-form">
   <div class="fg">
    <div><label class="lb" for="ldi_size">Label size</label><select id="ldi_size" onchange="labelDiagPickSize(this.value)">${sizeOptions}</select></div>
    <div><label class="lb" for="ldi_lang">Printer language</label><select id="ldi_lang" onchange="labelDiagEdit('lpLang',this.value)">${langOptions}</select></div>
    <div><label class="lb" for="ldi_w">Width (mm)</label><input id="ldi_w" type="number" inputmode="decimal" min="10" max="300" step="0.5" value="${labelDiagEsc(val('lpCalW'))}" oninput="labelDiagEdit('lpCalW',this.value)"></div>
    <div><label class="lb" for="ldi_h">Height (mm)</label><input id="ldi_h" type="number" inputmode="decimal" min="5" max="300" step="0.5" value="${labelDiagEsc(val('lpCalH'))}" oninput="labelDiagEdit('lpCalH',this.value)"></div>
    <div><label class="lb" for="ldi_gap">Gap (mm)</label><input id="ldi_gap" type="number" inputmode="decimal" min="0" max="20" step="0.5" value="${labelDiagEsc(val('lpGap'))}" oninput="labelDiagEdit('lpGap',this.value)"></div>
    <div><label class="lb" for="ldi_dpi">DPI</label><select id="ldi_dpi" onchange="labelDiagEdit('lpDpi',this.value)"><option value="203" ${+p.lpDpi===203?'selected':''}>203 DPI</option><option value="300" ${+p.lpDpi===300?'selected':''}>300 DPI</option></select></div>
    <div><label class="lb" for="ldi_mode">Print mode</label><select id="ldi_mode" onchange="labelDiagEdit('lpPrintMode',this.value)"><option value="dt" ${p.lpPrintMode==='dt'?'selected':''}>Direct thermal</option><option value="tt" ${p.lpPrintMode==='tt'?'selected':''}>Thermal transfer (ribbon)</option></select></div>
    <div><label class="lb" for="ldi_sensor">Media sensor</label><select id="ldi_sensor" onchange="labelDiagEdit('lpSensor',this.value)">${sensorOptions}</select></div>
    <div><label class="lb" for="ldi_speed">Speed</label><input id="ldi_speed" type="number" inputmode="numeric" min="1" max="12" step="1" value="${labelDiagEsc(val('lpSpeed'))}" oninput="labelDiagEdit('lpSpeed',this.value)"></div>
    <div><label class="lb" for="ldi_density">Darkness</label><input id="ldi_density" type="number" inputmode="numeric" min="0" max="30" step="1" value="${labelDiagEsc(val('lpDensity'))}" oninput="labelDiagEdit('lpDensity',this.value)"></div>
    <div><label class="lb" for="ldi_x">X offset (mm)</label><input id="ldi_x" type="number" inputmode="decimal" step="0.1" value="${labelDiagEsc(val('lpX'))}" oninput="labelDiagEdit('lpX',this.value)"></div>
    <div><label class="lb" for="ldi_y">Y offset (mm)</label><input id="ldi_y" type="number" inputmode="decimal" step="0.1" value="${labelDiagEsc(val('lpY'))}" oninput="labelDiagEdit('lpY',this.value)"></div>
    <div><label class="lb" for="ldi_delay">Delay (ms)</label><input id="ldi_delay" type="number" inputmode="numeric" min="0" max="10000" step="50" value="${labelDiagEsc(val('lpDelay'))}" oninput="labelDiagEdit('lpDelay',this.value)"></div>
   </div>
   <div class="labeldiag-save"><button type="button" class="btn b" onclick="labelDiagSave()">${labelDiagIcon('check',18)} Save</button></div>
  </div>
 </details>
 <div class="labeldiag-actions">
  <button type="button" class="btn o" onclick="labelDiagSaveNew()" ${count>=LD_DIAG_MAX?'disabled':''}>${labelDiagIcon('plus',17)} Save as new</button>
  <button type="button" class="btn o" onclick="labelDiagRename()" ${builtin?'disabled':''}>${labelDiagIcon('tag',17)} Rename</button>
  <button type="button" class="btn o" onclick="labelDiagDelete()" ${builtin?'disabled':''}>${labelDiagIcon('trash',17)} Delete</button>
  <button type="button" class="btn o" onclick="labelDiagShare()">${labelDiagIcon('file',17)} Share JSON</button>
  <button type="button" class="btn o" onclick="labelDiagImportPick()">${labelDiagIcon('down',17)} Import JSON</button>
 </div>
 <input type="file" id="ldi_import_file" accept=".json,application/json" hidden onchange="labelDiagImportFile(this)">
 </div>`;
};

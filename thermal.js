/* THERMAL: direct ESC/POS printing over Bluetooth (BLE) and USB (OTG) */
const Thermal={dev:null,ch:null,usb:null,ep:null,last:{connect:0,send:0,total:0,handoff:0},_chunk:0,_rc:0,_dc:null,_dcD:null,
 SVC:['000018f0-0000-1000-8000-00805f9b34fb','49535343-fe7d-4ae5-8fa9-9fafd205e455','e7810a71-73ae-499d-8c15-faa9aef0c3f2','0000ffe0-0000-1000-8000-00805f9b34fb','0000ff00-0000-1000-8000-00805f9b34fb','0000fee7-0000-1000-8000-00805f9b34fb'],
 get fast(){try{return !(DB.d.set&&DB.d.set.printFast===false)}catch(e){return true}},
 set fast(v){try{DB.d.set.printFast=!!v;DB.save()}catch(e){}},
 setFast(v){this.fast=!!v;try{toast(v?'Fast mode ON':'Fast mode OFF — safe speed')}catch(e){}},
 watch(d){if(!d||!d.addEventListener)return;if(this._dcD===d&&this._dc)return;
  if(this._dcD&&this._dcD.removeEventListener){try{this._dcD.removeEventListener('gattserverdisconnected',this._dc)}catch(e){}}
  this._dcD=d;this._dc=()=>{this.ch=null;if(this._rc)return;this._rc=1;
   setTimeout(()=>{this._rc=0;try{if(DB.d.set.conn==='bt'&&this.dev&&!(this.dev.gatt&&this.dev.gatt.connected))this.openBT(this.dev).catch(()=>{})}catch(e){}},120)};
  try{d.addEventListener('gattserverdisconnected',this._dc)}catch(e){}},
 async pairBT(){if(Native.on){printerSheet();return}if(!navigator.bluetooth)throw Error('Use Chrome (Android) for Bluetooth printing');
  const d=await navigator.bluetooth.requestDevice({acceptAllDevices:true,optionalServices:this.SVC});await this.openBT(d)},
 async openBT(d){const g=await d.gatt.connect();
  for(const sv of await g.getPrimaryServices()){const c=(await sv.getCharacteristics()).find(x=>x.properties.write||x.properties.writeWithoutResponse);
   if(c){this.dev=d;this.ch=c;this.watch(d);DB.d.set.conn='bt';DB.d.set.pname=d.name||'Bluetooth printer';DB.save();return}}
  throw Error('No BLE write channel found (this may be a classic Bluetooth printer)')},
 async pairUSB(){if(!navigator.usb)throw Error('USB printing needs Chrome and an OTG cable');await this.openUSB(await navigator.usb.requestDevice({filters:[]}))},
 async openUSB(d){await d.open();if(!d.configuration)await d.selectConfiguration(1);let ifc=null,ep=null;
  for(const i of d.configuration.interfaces)for(const a of i.alternates){const o=a.endpoints.find(e=>e.direction==='out');if(o&&(ifc===null||a.interfaceClass===7)){ifc=i.interfaceNumber;ep=o.endpointNumber}}
  if(ifc===null)throw Error('USB printer output endpoint not found');await d.claimInterface(ifc);this.usb=d;this.ep=ep;DB.d.set.conn='usb';DB.d.set.pname=d.productName||'USB printer';DB.save()},
 async ready(){const c=DB.d.set.conn;
  if(c==='bt'){if(this.ch&&this.dev.gatt.connected)return;if(this.dev)return this.openBT(this.dev);
   if(navigator.bluetooth&&navigator.bluetooth.getDevices){const l=await navigator.bluetooth.getDevices();if(l[0])return this.openBT(l[0])}return this.pairBT()}
  if(c==='usb'){if(this.usb&&this.usb.opened)return;if(navigator.usb){const l=await navigator.usb.getDevices();if(l[0])return this.openUSB(l[0])}return this.pairUSB()}},
 rawbt(bytes){const t0=performance.now();let bin='';for(let i=0;i<bytes.length;i+=8192)bin+=String.fromCharCode.apply(null,bytes.subarray(i,i+8192));location.href='rawbt:base64,'+btoa(bin);try{this.last.handoff=performance.now()-t0}catch(e){}},
 async send(bytes){if(Native.on)return Native.send(bytes);const t0=performance.now();this.last={connect:0,send:0,total:0,handoff:0};
  if(DB.d.set.conn==='rawbt'){this.rawbt(bytes);this.last.total=performance.now()-t0;return}
  const c0=performance.now();await this.ready();this.last.connect=performance.now()-c0;
  if(DB.d.set.conn==='usb'){for(let i=0;i<bytes.length;i+=4096)await this.usb.transferOut(this.ep,bytes.slice(i,i+4096));this.last.send=performance.now()-c0;this.last.total=performance.now()-t0;return}
  const nr=!!this.ch.properties.writeWithoutResponse,w=!!this.ch.properties.write,chunkNow=Math.max(20,Math.min(180,Math.round(this._chunk||(DB.d.set&&DB.d.set.printChunk)||180)));
  const s0=performance.now();
  if(this.fast){let chunk=chunkNow,off=0;for(let attempt=0;attempt<2;attempt++){try{
    for(let i=off;i<bytes.length;i+=chunk){const p=bytes.slice(i,i+chunk);if(nr)await this.ch.writeValueWithoutResponse(p);else if(w)await this.ch.writeValue(p);else throw Error('Printer has no write channel');off=i+chunk}
    break}catch(e){if(attempt===0&&chunk>20){chunk=20;this._chunk=20;try{DB.d.set.printChunk=20;DB.save()}catch(x){}continue}throw e}}}
  else{const nrSafe=!w,n=nrSafe?20:100;for(let i=0;i<bytes.length;i+=n){const p=bytes.slice(i,i+n);nrSafe?await this.ch.writeValueWithoutResponse(p):await this.ch.writeValue(p);if(nrSafe)await new Promise(r=>setTimeout(r,12))}}
  this.last.send=performance.now()-s0;this.last.total=performance.now()-t0},
 disconnect(){try{this._dcD&&this._dcD.removeEventListener&&this._dcD.removeEventListener('gattserverdisconnected',this._dc)}catch(e){}this._dc=this._dcD=null;try{this.dev&&this.dev.gatt.disconnect()}catch(e){}this.dev=this.ch=this.usb=null;DB.d.set.conn='browser';DB.d.set.pname='';DB.save()}
};

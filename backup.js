/* BACKUP: JSON snapshot (gzip), copy in Mexigo cloud, download / restore */
const BACKUP_LOCAL_KEYS=['mx_calc_v1','mx_docs_v1','mx_inst_hide','mx_label_cal_v1','mx_ledger_v1','mx_ltpl','mx_open','mx_pv','mx_print_history_v1','mx_print_queue_paused_v1','mx_print_queue_v1','mx_scan_v1','mx_stock_mv_v1','mx_studio_import_v1','mx_studio_preview','mx_studio_screen_v1','mx_studio_v1','mx_tabs','mx_theme'];
const Backup={
 _localVal(k){try{const s=localStorage.getItem(k);if(s===null)return null;try{return JSON.parse(s)}catch(e){return s}}catch(e){return null}},
 _localAll(){const o={};BACKUP_LOCAL_KEYS.forEach(k=>{o[k]=this._localVal(k)});return o},
 data(full=true){const D=DB.d,local=this._localAll();
  const prods=(D.prods||[]).map(p=>full?{...p}:{...p,img:(p.img&&p.img.length>200)?'':p.img});
  const labels=full?structuredClone(D.labels||[]):(D.labels||[]).map(l=>({...l,els:(l.els||[]).map(e=>e.type==='image'?{...e,src:''}:e)}));
  const d={v:full?2:1,app:'mexigo',at:Date.now(),branch:(typeof Branch!=='undefined'&&Branch.cur)||'main',set:structuredClone(D.set),cats:D.cats||[],
   prods,custs:D.custs||[],sups:D.sups||[],bills:D.bills||[],buys:D.buys||[],rets:D.rets||[],prets:D.prets||[],kots:D.kots||[],quotes:D.quotes||[],
   labels,seq:D.seq,kseq:D.kseq,rseq:D.rseq,qseq:D.qseq,srseq:D.srseq,
   ledger:local.mx_ledger_v1,stockmv:local.mx_stock_mv_v1,docs:local.mx_docs_v1};
  if(full)d.local=local;return d},
 text(full=true){return JSON.stringify(this.data(full))},
 async gz(str){if(!window.CompressionStream)return null;const cs=new CompressionStream('gzip'),w=cs.writable.getWriter();w.write(new TextEncoder().encode(str));w.close();return new Uint8Array(await new Response(cs.readable).arrayBuffer())},
 b64(u){let s='';for(let i=0;i<u.length;i+=8192)s+=String.fromCharCode.apply(null,u.subarray(i,i+8192));return btoa(s)},
 async cloud(manual){if(!Cloud.on||!Cloud.db)return manual&&toast('Log in to use cloud backup');if(Cloud.frozen)return;if(Cloud.bootPending&&Cloud.bootPending()){if(manual)toast('Still downloading your data. Please try again shortly.');return}if(!navigator.onLine)return manual&&toast('Offline — backup will run when you are online');
  const tok=typeof SyncGate!=='undefined'?SyncGate.begin(false):1;if(!tok)return;
  try{const t=this.text(false),g=await this.gz(t),data=g?this.b64(g):btoa(unescape(encodeURIComponent(t)));if(data.length>900000){if(tok)SyncGate.ok(tok);return manual&&toast('Too large for cloud backup — download the file instead')}
   await Cloud.db.doc(`users/${Cloud.user.uid}/backups/${Branch.cur}`).set({at:Date.now(),gz:!!g,size:t.length,csize:data.length,bills:DB.d.bills.length,items:DB.d.prods.length,data});
   if(tok)SyncGate.ok(tok);localStorage.setItem('mx_lastbk',Date.now());manual&&toast('Backup saved to Mexigo cloud ('+Math.max(1,Math.round(data.length/1024))+' KB)');if(manual&&location.hash.indexOf('#settings')===0)render()}catch(e){if(tok)SyncGate.fail(tok,e);manual&&toast('Backup failed: '+(e.code||e.message))}},
 auto(){if(!Cloud.on)return;if(Cloud.bootPending&&Cloud.bootPending())return;const l=+(localStorage.getItem('mx_lastbk')||0);if(Date.now()-l>6*36e5)this.cloud(false)},
 async download(gz,prefix){const t=this.text(),n=(prefix||'mexigo-backup-')+new Date().toISOString().slice(0,10);if(gz){const g=await this.gz(t);if(g)return Save.blob(n+'.json.gz',new Blob([g],{type:'application/gzip'}))}Save.blob(n+'.json',new Blob([t],{type:'application/json'}))},
 async read(f){if(/\.gz$/i.test(f.name)&&window.DecompressionStream)return JSON.parse(await new Response(f.stream().pipeThrough(new DecompressionStream('gzip'))).text());return JSON.parse(await f.text())},
 valid(o){if(!o||typeof o!=='object'||Array.isArray(o)||o.app!=='mexigo')return false;
  if(!o.set||typeof o.set!=='object'||Array.isArray(o.set))return false;
  if(!Array.isArray(o.prods)||!Array.isArray(o.bills))return false;
  if(o.v!==undefined&&typeof o.v!=='number')return false;
  if(o.cats!==undefined&&(!Array.isArray(o.cats)||o.cats.some(x=>typeof x!=='string')))return false;
  for(const k of ['prods','custs','sups','bills','buys','rets','prets','kots','labels','quotes'])if(o[k]!==undefined&&(!Array.isArray(o[k])||o[k].some(x=>!x||typeof x!=='object'||Array.isArray(x))))return false;
  for(const k of ['ledger','stockmv','docs'])if(o[k]!==undefined&&o[k]!==null&&typeof o[k]!=='object')return false;
  if(o.local!==undefined&&(!o.local||typeof o.local!=='object'||Array.isArray(o.local)))return false;
  return true},
 summary(o){const n=k=>Array.isArray(o[k])?o[k].length:0,ln=o.local?Object.keys(o.local).filter(k=>o.local[k]!==null&&o.local[k]!==undefined).length:0,p=[];
  p.push(n('prods')+' product'+(n('prods')===1?'':'s'));
  if(n('custs'))p.push(n('custs')+' customer'+(n('custs')===1?'':'s'));
  if(n('bills'))p.push(n('bills')+' bill'+(n('bills')===1?'':'s'));
  if(n('labels'))p.push(n('labels')+' label'+(n('labels')===1?'':'s'));
  if(ln)p.push(ln+' local data item'+(ln===1?'':'s'));
  p.push('shop settings');
  const when=o.at?' from '+new Date(o.at).toLocaleString('en-IN'):'';
  return 'Backup'+when+'. Contains: '+p.join(', ')+'.'},
 async restore(f){if(!f)return;if(typeof Cloud!=='undefined'&&Cloud.sync)return toast('Restore is blocked while cloud sync is on. Your data is already saved in the cloud.');
  let o=null;try{o=await this.read(f)}catch(e){}
  if(!this.valid(o))return toast('Invalid backup file');
  const ok=await mxConfirm(this.summary(o)+' Current data will be replaced. A copy of current data will be downloaded first.',{title:'Restore backup?',okText:'Restore',cancelText:'Cancel',danger:1,center:1,icon:'down'});
  if(!ok)return;
  try{await this.download(0,'mexigo-before-restore-')}catch(e){return toast('Could not download current data copy. Restore cancelled.')}
  try{this.apply(o);toast('Backup restored');render()}catch(e){toast('Restore failed. Your downloaded copy is safe.')}},
 apply(o){const d=structuredClone(DEF);
  ['set','cats','prods','custs','sups','bills','buys','rets','prets','kots','labels','quotes','seq','kseq','rseq','qseq','srseq'].forEach(k=>{if(o[k]!==undefined)d[k]=structuredClone(o[k])});
  d.set=Object.assign({},DEF.set,d.set);d.sy=structuredClone(DEF.sy);d.did=DB.d.did;
  const local=o.local&&typeof o.local==='object'?o.local:null;
  if(local){Object.keys(local).forEach(k=>{try{if(!BACKUP_LOCAL_KEYS.includes(k))return;const v=local[k];if(v===null||v===undefined)localStorage.removeItem(k);else localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v))}catch(e){}})}
  else{try{if(o.ledger)localStorage.setItem('mx_ledger_v1',JSON.stringify(o.ledger));else localStorage.removeItem('mx_ledger_v1');
   if(o.stockmv)localStorage.setItem('mx_stock_mv_v1',JSON.stringify(o.stockmv));else localStorage.removeItem('mx_stock_mv_v1');
   if(o.docs)localStorage.setItem('mx_docs_v1',JSON.stringify(o.docs));else localStorage.removeItem('mx_docs_v1')}catch(e){}}
  DB.d=d;
  if(typeof Ledger!=='undefined')Ledger._s=null;if(typeof StockLog!=='undefined')StockLog._c=null;if(typeof DocStore!=='undefined')DocStore._s=null;
  if(typeof DS!=='undefined'){DS.inv=null;DS.quo=null;DS.chl=null;DS.cn=null;DS.q=''}
  DB.save()},
 panel(id){const l=+(localStorage.getItem('mx_lastbk')||0);return `<div class="panel card"${id?` id="${id}"`:''}><h3>Backup</h3><p class="muted" style="font-size:13px;margin:0 0 4px">Your data is saved as one small JSON file (compressed copy available).</p>
  <p class="muted" style="font-size:12.5px;margin:0 0 12px">${Cloud.on?(l?'Last cloud backup: '+new Date(l).toLocaleString('en-IN'):'No cloud backup yet'):'Log in to enable automatic cloud backup'}</p>
  <div class="acts"><button class="btn b" onclick="Backup.cloud(1)">${I('cloud',18)} Back up to Mexigo cloud</button></div>
  <div class="acts"><button class="btn o" onclick="Backup.download(0)">${I('down',18)} JSON</button><button class="btn o" onclick="Backup.download(1)">Small .gz</button><button class="btn o" onclick="$('#imp').click()">Restore</button></div>
  <input id="imp" type="file" accept=".json,.gz,application/json" class="hide" onchange="Backup.restore(this.files[0])"></div>`}
};

/* CLOUD: Firebase login, subscription state, branches, offline-first sync (per-record + stock/due movements) */
const COLS=['prods','custs','sups','bills','buys','rets','prets','kots','labels','quotes'];
/* Firestore rejects undefined anywhere in a payload ("Unsupported field value: undefined").
   clean() builds a copy for the cloud only — local data is never touched: undefined object keys
   and undefined array entries are dropped, while null / 0 / "" / false and special values
   (Date, Timestamp, FieldValue, Blob) pass through untouched. */
const isPlain=v=>{if(!v||typeof v!=='object')return false;const p=Object.getPrototypeOf(v);return p===Object.prototype||p===null};
const clean=v=>{if(v===undefined||typeof v==='function')return undefined;
 if(Array.isArray(v))return v.filter(x=>x!==undefined&&typeof x!=='function').map(x=>clean(x));
 if(!isPlain(v))return v;
 const o={};Object.keys(v).forEach(k=>{const x=clean(v[k]);if(x!==undefined)o[k]=x});return o};
const Sub={
 cache(){try{return JSON.parse(localStorage.getItem('mx_sub'))}catch(e){return null}},
 plans(){try{const p=JSON.parse(localStorage.getItem('mx_plans'));if(p&&p.length)return p}catch(e){}return DEFAULT_PLANS},
 plan(){const s=this.cache();return s&&this.plans().find(p=>p.id===s.plan)},
 state(){const s=this.cache();if(!s)return{k:'none'};if(s.status==='suspended')return{k:'suspended'};const now=Date.now();
  if(now<=s.accessUntil){const left=Math.max(0,Math.ceil(((s.plan==='trial'?s.trialEnds:s.planEnds)-now)/864e5));return{k:s.plan==='trial'?'trial':'active',left,plan:s.plan,grace:left===0&&(s.plan==='trial'?s.trialEnds:s.planEnds)<now}}
  return{k:'expired'}},
 limit(){const s=this.state();if(s.k==='trial')return{branches:3,cloud:true,designer:true};const p=this.plan();return{branches:p?p.limits.branches:1,cloud:p?p.cloud!==false:false,designer:!!(p&&p.designer)}},
 label(){const s=this.state(),p=this.plan();return s.k==='trial'?'Free trial':s.k==='active'?(p?p.name:'Active'):s.k==='expired'?'Expired':s.k==='suspended'?'Suspended':'—'}
};
const Branch={cur:localStorage.getItem('mx_branch')||'main',
 list(){const p=Cloud.prof;return(p&&p.branches&&p.branches.length)?p.branches:[{id:'main',name:'Main branch'}]},
 name(){const b=this.list().find(x=>x.id===this.cur);return b?b.name:'Main branch'},
 go(id){localStorage.setItem('mx_branch',id);localStorage.removeItem('mx_tabs');location.reload()},
add(){if(this.list().length>=Sub.limit().branches)return toast('Branch limit reached — upgrade your plan');Dlg.prompt('Add a branch','Branch name','',async n=>{n=(n||'').trim();if(!n)return;try{await Cloud.db.doc('users/'+Cloud.user.uid).update(clean({branches:[...Branch.list(),{id:'b'+uid(),name:n}]}));toast('Branch added')}catch(e){toast('Could not add branch')}},'Add branch')}
};

/* PHASE 6 (A): feature permissions — plan presets + per-user overrides.
   The resolved payload is cached in LocalStorage so gating works with zero network. */
const ACCESS_FEATURES=[
 {key:'allowCalculatorBilling',name:'Calculator Billing',desc:'Fast Qty × Amount keypad billing',icon:'zap'},
 {key:'allowA4Templates',name:'A4 Documents',desc:'Invoice, Purchase and Quotation A4 layouts',icon:'file'},
 {key:'allowCustomUpiQr',name:'Custom UPI QR',desc:'Amount-embedded UPI QR on bills and A4 docs',icon:'qr'},
 {key:'allowPaidLabelTemplates',name:'Paid Label Templates',desc:'Ready-made Pro label designs and presets',icon:'tag'},
 {key:'allowVariableDataSources',name:'Variable Data Sources',desc:'Excel rows, counters, field links and print-time inputs',icon:'list'},
 {key:'allowExcelImport',name:'Excel Import',desc:'Bulk .xlsx / .csv item and label imports',icon:'down'},
 {key:'allowAutoCalibration',name:'Auto Calibration',desc:'One-tap printer gap detection and alignment setup',icon:'printer'}
];
const ACCESS_PLANS=[
 {id:'free',name:'Free',features:[]},
 {id:'silver',name:'Silver',features:['allowCalculatorBilling','allowA4Templates','allowCustomUpiQr','allowExcelImport']},
 {id:'goldpro',name:'Gold Pro',features:ACCESS_FEATURES.map(f=>f.key)}
];
const MexigoAccess={
 key:'mx_access_v1',pending:'',
 plans(){return ACCESS_PLANS},
 features(){return ACCESS_FEATURES},
 feature(key){return ACCESS_FEATURES.find(f=>f.key===key)||null},
 planDef(id){return ACCESS_PLANS.find(p=>p.id===this.norm(id))||ACCESS_PLANS[0]},
 norm(v){v=String(v??'').toLowerCase().replace(/[^a-z0-9]/g,'');return v==='goldpro'||v==='gold'||v==='business'||v==='premium'?'goldpro':v==='silver'||v==='pro'||v==='standard'?'silver':v==='free'||v==='starter'||v==='basic'?'free':''},
 planOf(d){let p=this.norm(d&&(d.accessPlan||d.featurePlan));if(p)return p;
  const raw=String((d&&d.plan)||'').toLowerCase(),status=String((d&&d.status)||'').toLowerCase();
  if(raw==='trial'||status==='trial')return 'goldpro';
  return this.norm(raw)||'free'},
 resolve(d){const plan=this.planOf(d),set={};ACCESS_FEATURES.forEach(f=>set[f.key]=false);
  (this.planDef(plan).features||[]).forEach(k=>{if(k in set)set[k]=true});
  const raw=(d&&(d.features||d.featureFlags))||{},truth=v=>v===true||v===1||v==='1'||v==='true'||v==='on'||v==='ON';
  Object.keys(raw).forEach(k=>{if(k in set)set[k]=truth(raw[k])});
  return{plan,planName:this.planDef(plan).name,features:set}},
 cached(){try{const c=JSON.parse(localStorage.getItem(this.key));return c&&c.features?c:null}catch(e){return null}},
 save(x){try{localStorage.setItem(this.key,JSON.stringify(x))}catch(e){}},
 apply(d){if(!d)return;const r=this.resolve(d);this.save({uid:(Cloud.user&&Cloud.user.uid)||d.uid||'',plan:r.plan,planName:r.planName,features:r.features,at:Date.now()})},
 current(){const c=this.cached();if(c)return c;let d=null;try{d=Cloud.prof||JSON.parse(localStorage.getItem('mx_prof'))}catch(e){}return d?this.resolve(d):null},
 can(key){if(!this.feature(key))return true;
  if(typeof Cloud==='undefined'||!Cloud.enabled)return true;
  if(Cloud.isAdmin)return true;
  try{const k=Sub.state().k;if(k==='expired'||k==='suspended')return false}catch(e){}
  let c=this.cached();
  if(!c){let d=Cloud.prof||null;if(!d)try{d=JSON.parse(localStorage.getItem('mx_prof'))}catch(e){}if(!d)return true;c=this.resolve(d);this.save({plan:c.plan,planName:c.planName,features:c.features,at:Date.now()})}
  return !!c.features[key]},
 routeFeature(n){return{fastcalc:'allowCalculatorBilling',a4templates:'allowA4Templates',quotation:'allowA4Templates',upiqr:'allowCustomUpiQr'}[n]||''},
 go(route,key){if(key&&!this.can(key))return this.lock(key);go(route)},
 lock(key,title){const f=this.feature(key)||{name:title||'This feature',desc:'This tool is included in a higher plan.',icon:'lock'};
  openSheet(`<h3>Upgrade Plan</h3><div class="paidhero"><div class="qi" style="margin:0;width:52px;height:52px;border-radius:16px">${I('lock',26)}</div><div><b>${esc(title||f.name)}</b><small>Not included in your current plan</small></div></div>
  <p class="mut" style="line-height:1.5">${esc(f.desc)}. Upgrade to Silver or Gold Pro and this tool unlocks instantly on all your devices.</p>
  <div class="feat"><div>${I('check',18)}<span>Your current data and bills stay safe on this device.</span></div><div>${I('check',18)}<span>Admin can enable this for your account without a reinstall.</span></div><div>${I('check',18)}<span>Works offline after the upgrade is saved.</span></div></div>
  <div class="acts"><button class="btn o" onclick="closeAll()">Not now</button><button class="btn b" onclick="closeAll();go('plans')">${I('crown',18)} View plans</button></div>`)},
 page(){const f=this.feature(this.routeFeature(this.pending))||{name:'Premium feature',desc:'This tool is included in a higher plan.'};
  return `<div class="pagehead"><div><h1>Upgrade Plan</h1><p>Unlock ${esc(f.name)}</p></div></div><div class="card auth2" style="text-align:center"><div class="qi" style="margin:0 auto 12px;width:64px;height:64px;border-radius:20px">${I('lock',30)}</div><h2>${esc(f.name)}</h2><p class="mut">${esc(f.desc)}. Choose a plan to unlock it on this device.</p><button class="btn b w" onclick="go('plans')">${I('crown',18)} View plans</button><button class="btn o w" onclick="go('home')">Back to home</button></div>`},
 accountCard(){if(typeof Cloud!=='undefined'&&!Cloud.enabled)return `<div class="agt">Feature access <span>Local mode</span></div><div class="agrp"><div class="ar"><span class="ai">${I('check',20)}</span><span class="at"><b>All tools unlocked</b><small>Cloud login is not set up on this device</small></span></div></div>`;
  const c=this.current()||{plan:'free',planName:'Free',features:{}},admin=typeof Cloud!=='undefined'&&Cloud.isAdmin;
  return `<div class="agt">Feature access <span>${esc(admin?'Admin':(c.planName||'Free'))}</span></div><div class="agrp">${ACCESS_FEATURES.map(f=>{const on=admin||!!(c.features&&c.features[f.key]);return `<div class="ar" onclick="${on?'':`MexigoAccess.lock('${f.key}')`}"><span class="ai">${I(f.icon,20)}</span><span class="at"><b>${esc(f.name)}</b><small>${on?(admin?'Enabled for admin':'Included in your plan'):'Locked — tap to upgrade'}</small></span><span class="pill ${on?'ok':''}">${on?'ON':'OFF'}</span></div>`}).join('')}</div>`}
};

/* Shared cloud failure gate (memory only): closed = normal, open = cooldown, probe = one test request. */
const SyncGate={
 state:'closed',mode:'',until:0,step:0,probeTok:0,openTok:0,_seq:0,_wakeT:null,
 classify(e){const c=String((e&&e.code)||'').replace('firestore/','').toLowerCase();
  if(c==='resource-exhausted')return 'quota';
  if(c==='permission-denied')return 'perm';
  if(c==='unauthenticated')return 'unauth';
  return 'transient'},
 log(t){try{console.warn('Cloud sync: '+t)}catch(e){}},
 begin(manual){const now=Date.now();
  if(this.state==='closed'){this._seq++;return this._seq}
  if(this.state==='probe')return 0;
  if(manual||now>=this.until){this._seq++;this.probeTok=this._seq;this.state='probe';return this.probeTok}
  return 0},
 ok(tok){if(this.state==='open')return;if(this.state==='probe'&&tok!==this.probeTok)return;
  this.step=0;this.until=0;this.mode='';this.probeTok=0;this.clearWake();
  if(this.state!=='closed'){this.state='closed';this.log('resumed')}},
 fail(tok,e){const now=Date.now();
  if(this.state==='open'){if(tok===this.openTok)this.arm();return}
  if(this.state==='probe'&&tok!==this.probeTok)return;
  const k=this.classify(e);let ms;
  if(k==='quota'){ms=15*60e3;this.step=0}
  else if(k==='perm'){ms=10*60e3;this.step=0}
  else if(k==='unauth'){ms=Infinity;this.step=0}
  else{const base=Math.min(300000,2000*Math.pow(2,Math.min(this.step,8)));this.step++;ms=Math.round(base*(0.8+Math.random()*0.4))}
  this.mode=k;this.state='open';this.probeTok=0;this.openTok=tok;this.until=ms===Infinity?Infinity:now+ms;
  this.log('paused ('+k+(ms===Infinity?'':', '+Math.round(ms/1000)+'s')+')');this.arm()},
 arm(){this.clearWake();if(this.until===Infinity||typeof setTimeout!=='function')return;
  const d=Math.max(0,this.until-Date.now())+50;
  this._wakeT=setTimeout(()=>{this._wakeT=null;if(this.state!=='open')return;
   if(Date.now()<this.until){this.arm();return}
   if(typeof Cloud!=='undefined'&&!Cloud.frozen){if(Cloud.sync&&Cloud.touch)Cloud.touch(100);
    if(typeof CloudPrefs!=='undefined'&&CloudPrefs.off&&!CloudPrefs.off()&&CloudPrefs.touch)setTimeout(()=>{try{CloudPrefs.touch(100)}catch(e){}},700)}
  },Math.min(d,2147483000))},
 clearWake(){if(this._wakeT){clearTimeout(this._wakeT);this._wakeT=null}},
 reset(){this.clearWake();const was=this.state!=='closed';this.state='closed';this.mode='';this.until=0;this.step=0;this.probeTok=0;this.openTok=0;if(was)this.log('resumed')}
};

/* PHASE 6 (B): offline-first user preference batch sync.
   Settings (UPI + printer calibration) and custom label templates live in users/{uid}.
   One debounced write per change burst, skipped entirely when the payload hash matches
   the last successful write, so Firestore Free Tier write counts stay low. */
const PREF_SET_KEYS=['name','addr','phone','gstin','head','hdr','foot','terms','pay','paper','font','margin','a4Margin','a5Margin','copies','tpl','gst','logo','bcOn','kotOn','conn','pname','style','cw','upiId','upiName','upiQr','studioPaid','studioUnit','studioSnap','lpLang','lpDpi','lpSpeed','lpDensity','lpPrintMode','lpSensor','lpPrintDir','lpX','lpY','lpGap','lpDelay','lpCalW','lpCalH'];
const CloudPrefs={
 KEY:'mx_prefs_v1',V:1,DELAY:2500,GAP:15000,MAX:700000,
 _t:null,_busy:false,_again:false,_last:0,_online:false,_warned:false,_armed:false,
 uid(){return (typeof Cloud!=='undefined'&&Cloud.user&&Cloud.user.uid)||''},
 rawOff(){return typeof Cloud==='undefined'||!Cloud.enabled||!Cloud.on||!Cloud.user||!Cloud.db},
 off(){return !this._armed||this.rawOff()},
 meta(){const uid=this.uid();let m=null;try{m=JSON.parse(localStorage.getItem(this.KEY)||'{}')}catch(e){}
  return m&&m.uid===uid?{uid,sig:m.sig||'',at:+m.at||0,pending:m.pending||''}:{uid,sig:'',at:0,pending:''}},
 saveMeta(m){try{localStorage.setItem(this.KEY,JSON.stringify(m))}catch(e){}},
 hash(s){let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}
  h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);
  return (4294967296*(2097151&h2)+(h1>>>0)).toString(36)},
 ck(k){return String(k).replace(/\./g,'p')},
 ckBack(k){return String(k).replace(/p/g,'.')},
 bytes(s){try{return new TextEncoder().encode(s).length}catch(e){return s.length}},
 build(){const src=(typeof DB!=='undefined'&&DB.d&&DB.d.set)||{},settings={};PREF_SET_KEYS.forEach(k=>{const v=clean(src[k]);if(v!==undefined&&!(typeof v==='number'&&!isFinite(v)))settings[k]=v});
  const calibration={};try{const c=JSON.parse(localStorage.getItem('mx_label_cal_v1')||'{}');if(c&&typeof c==='object')Object.keys(c).forEach(k=>calibration[this.ck(k)]=c[k])}catch(e){}
  let labelTemplates=((typeof DB!=='undefined'&&DB.d&&Array.isArray(DB.d.labels))?DB.d.labels:[]).map(x=>JSON.parse(JSON.stringify(x)));
  const make=()=>({settings,calibration,labelTemplates,prefsV:this.V});
  let data=make(),size=()=>this.bytes(JSON.stringify(data));
  if(size()>this.MAX){if(!this._warned){this._warned=true;console.warn('CloudPrefs: settings or label templates exceed the sync size budget; saved on this phone only');
   if(typeof toast==='function')toast('Settings or label templates are too big to sync. Saved on this phone only.')}return null}
  this._warned=false;
  return{data,sig:this.hash(JSON.stringify(data))}},
 applyRemote(d){if(!d||!d.prefsAt)return false;
  const has=(d.settings&&typeof d.settings==='object')||(d.calibration&&typeof d.calibration==='object')||Array.isArray(d.labelTemplates);
  if(!has)return false;
  const m=this.meta(),remoteAt=+d.prefsAt||0;
  if(!(remoteAt>+m.at||0))return false;
  const local=this.build();
  if(!local)return false;   /* local settings too big to sync: keep them */
  if(m.sig&&local.sig!==m.sig)return false;   /* keep un-synced local edits */
  if(m.pending)return false;
  if(typeof SD!=='undefined'&&SD&&Object.keys(SD).length)return false; /* unsaved settings draft */
  let changed=false;
  if(d.settings&&typeof d.settings==='object')PREF_SET_KEYS.forEach(k=>{if(k in d.settings){DB.d.set[k]=d.settings[k];changed=true}});
  if(d.calibration&&typeof d.calibration==='object'){try{const cal={};Object.keys(d.calibration).forEach(k=>cal[this.ckBack(k)]=d.calibration[k]);localStorage.setItem('mx_label_cal_v1',JSON.stringify(cal));changed=true}catch(e){}}
  if(Array.isArray(d.labelTemplates)){DB.d.labels=d.labelTemplates.map(t=>JSON.parse(JSON.stringify(t)));changed=true}
  if(!changed)return false;
  DB.save();
  const p=this.build();
  this.saveMeta({uid:this.uid(),sig:p?p.sig:'',at:remoteAt,pending:''});
  this._last=Date.now();return true},
 init(){if(this.rawOff()||Cloud.warn)return;   /* only sync after an authoritative profile read */
  this._armed=true;
  try{this.applyRemote(Cloud.prof)}catch(e){console.warn('CloudPrefs restore',e)}
  if(!this._online){this._online=true;window.addEventListener('online',()=>this.touch(900))}
  this.touch(1500)},
 touch(ms){if(this.off())return;if(this._busy){this._again=true;return}
  if(this._t)return;   /* keep the first pending flush so busy billing cannot starve it */
  const d=Math.max(300,ms===undefined?this.DELAY:+ms||this.DELAY);
  this._t=setTimeout(()=>{this._t=null;this.flush()},d)},
 async flush(force,manual){if(this._busy||this.off())return;if(typeof Cloud!=='undefined'&&Cloud.bootPending&&Cloud.bootPending())return;
  const p=this.build();if(!p)return;
  const m=this.meta();
  if(p.sig===m.sig){if(m.pending){m.pending='';this.saveMeta(m)}return}
  if(m.pending!==p.sig){m.pending=p.sig;m.at=Date.now();this.saveMeta(m)}
  if(!force&&typeof navigator!=='undefined'&&navigator.onLine===false)return;
  if(typeof Cloud!=='undefined'&&Cloud.frozen)return;
  const wait=this.GAP-(Date.now()-this._last);
  if(wait>0&&!force){this.touch(wait+100);return}
  const tok=SyncGate.begin(!!manual);if(!tok)return;
  this._busy=true;
  try{await Cloud.tm(Cloud.db.doc('users/'+this.uid()).update(clean({settings:p.data.settings,calibration:p.data.calibration,labelTemplates:p.data.labelTemplates,prefsAt:m.at,prefsV:this.V})),12000);
   m.sig=p.sig;m.pending='';this.saveMeta(m);this._last=Date.now();SyncGate.ok(tok)}
  catch(e){this._last=Date.now();SyncGate.fail(tok,e);console.warn('CloudPrefs sync paused',(e&&(e.code||e.message))||e)}
  finally{this._busy=false;if(this._again){this._again=false;this.touch(400)}}}
};
const Cloud={enabled:false,on:false,sync:false,gate:false,user:null,prof:null,db:null,auth:null,isAdmin:false,warn:'',msg:'',frozen:false,_delUn:null,_delBusy:false,_delT:null,_lockHash:'',_cancelBusy:false,_cancelSent:false,_cancelReq:0,_hbOn:false,_hbInt:null,_hbVis:null,_hbLast:0,_hbStatsSig:'',_hbWarned:false,_t:null,_busy:false,_again:false,_chg:false,_un:null,_unT:null,_unStep:0,_unWarned:false,_pl:false,_plUn:null,_plT:null,_plStep:0,_plWarned:false,_inflight:null,_inflSeq:0,_rcBusy:false,_bootPending:false,
 ui(t){const e=$('#cs');if(e)e.textContent=t},
 prefsTouch(ms){return CloudPrefs.touch(ms)},
 prefsInit(){return CloudPrefs.init()},
 tm(p,ms=12000){return Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(new Error('timeout')),ms))])},
 blocked(){if(!this.enabled)return false;const k=Sub.state().k;return k==='expired'||k==='suspended'},
 form(k,o){const x={...o};if(k==='prods')delete x.stock;if(k==='custs')delete x.due;return x},
 maxNo(list,re){let m=0;(Array.isArray(list)?list:[]).forEach(o=>{const x=re.exec(String(o&&o.no!=null?o.no:'').trim());if(x){const n=+x[1];if(n>m)m=n}});return m},
 /* After sync, next number = higher of local counter and highest record number + 1. Old records are never renumbered. */
 bumpSeq(){const D=typeof DB!=='undefined'&&DB.d?DB.d:null;if(!D)return false;let ch=false;
  const up=(f,m)=>{const cur=+(D[f]||1),v=Math.max(cur,m+1);if(v>cur){D[f]=v;ch=true}};
  up('seq',this.maxNo(D.bills,/^(\d+)$/));
  up('kseq',this.maxNo(D.kots,/^(\d+)$/));
  up('rseq',this.maxNo(D.rets,/^R-?(\d+)$/i));
  up('qseq',this.maxNo(D.quotes,/^(?:Q[-\s]?)?(\d+)$/i));
  up('srseq',this.maxNo(D.rets,/^SR-(\d+)$/i));
  return ch},
 bootPending(){const D=typeof DB!=='undefined'&&DB.d?DB.d:null,sy=D&&D.sy;return !!this._bootPending||!!(sy&&(sy.boot||(!sy.since&&!sy.bid)))},
 keepLocal(D){const billIds={};(D.bills||[]).forEach(b=>(b.items||[]).forEach(it=>{if(it&&it.id)billIds[it.id]=1}));
  const seed=p=>SEED_PRODS.some(s=>p.name===s[0]&&p.cat===s[1]&&+p.price===s[2]&&+p.cost===s[3]&&+p.gst===s[4]&&+p.stock===s[5]&&+p.min===10&&(p.bc||'')===''&&(p.img||'')==='');
  const prods=(D.prods||[]).filter(p=>billIds[p.id]||!seed(p));
  const cats=(D.cats||[]).filter(c=>!SEED_CATS.includes(c));
  const add=c=>{const t=String(c||'').trim();if(t&&!cats.some(x=>String(x).trim().toLowerCase()===t.toLowerCase()))cats.push(t)};
  prods.forEach(p=>add(p.cat));(D.bills||[]).forEach(b=>(b.items||[]).forEach(it=>add(it&&it.cat)));
  return{bills:D.bills||[],buys:D.buys||[],rets:D.rets||[],prets:D.prets||[],kots:D.kots||[],quotes:D.quotes||[],custs:D.custs||[],sups:D.sups||[],labels:D.labels||[],seq:D.seq,kseq:D.kseq,rseq:D.rseq,qseq:D.qseq,prods,cats}},
 bootDone(){this._bootPending=false;DB.fresh=false;if(DB.d&&DB.d.sy)DB.d.sy.boot=false;this.bumpSeq();DB.raw();if(typeof CloudPrefs!=='undefined'&&CloudPrefs.touch)CloudPrefs.touch(300);this.touch(300)},
 async init(){if(!FIREBASE_CONFIG.apiKey)return;this.enabled=true;this._bootPending=!!(DB.d&&DB.d.sy&&DB.d.sy.boot);
  if(!window.firebase){const c=localStorage.getItem('mx_prof');if(c){this.prof=JSON.parse(c);this.warn='Offline mode';ME.name=this.prof.name||'Owner';return}this.gate='login';this.msg='Internet is needed for the first login.';return}
  firebase.initializeApp(FIREBASE_CONFIG);this.auth=firebase.auth();this.db=firebase.firestore();try{this.db.settings({experimentalAutoDetectLongPolling:true})}catch(e){}
  /* Remember me decides persistence at login time only (LOCAL when checked, SESSION when not). */
  const u=await new Promise(res=>{const un=this.auth.onAuthStateChanged(x=>{un();res(x)})});
  if(!u){this.gate='login';return}
  this.user=u;await this.profile();if(!this.warn)SyncGate.reset();
  this.on=true;this.listenProfile();this.listenDeletion();this.isAdmin=await this.tm(this.db.doc('admins/'+u.uid).get(),5000).then(s=>s.exists).catch(()=>false);
  if(this.warn)setTimeout(()=>toast(this.errPlain()),1500);this.loadPlans();this.startHeartbeat();
  if(Sub.limit().cloud&&!this.blocked())await this.startSync().catch(e=>console.warn(e));
  try{this.prefsInit()}catch(e){console.warn('prefs init',e)}},
 /* Re-bootstrap after a network drop: re-init app/auth if needed, refresh the profile (this clears
    the sticky "not connected" warning), restart sync when it never started, and flush pending data. */
 async reconnect(manual){if(!this.enabled)return false;if(!window.firebase)return false;if(this._rcBusy)return false;
  const tok=SyncGate.begin(!!manual);if(!tok)return false;
  this._rcBusy=true;
  try{
   if(!this.auth||!this.db){try{if(!(firebase.apps&&firebase.apps.length))firebase.initializeApp(FIREBASE_CONFIG)}catch(e){}
    this.auth=this.auth||firebase.auth();this.db=this.db||firebase.firestore();try{this.db.settings({experimentalAutoDetectLongPolling:true})}catch(e){}}
   if(!this.user){const u=await new Promise(res=>{const un=this.auth.onAuthStateChanged(x=>{un();res(x)})});if(!u){SyncGate.ok(tok);this.gate='login';return false}this.user=u}
   const pok=await this.profile(tok);
   if(!pok)return false;
   this.on=true;this.listenProfile();if(!this._delUn)this.listenDeletion();
   if(!this.isAdmin)this.isAdmin=await this.tm(this.db.doc('admins/'+this.user.uid).get(),5000).then(s=>s.exists).catch(()=>false);
   if(this.warn)return false;
   if(Sub.limit().cloud&&!this.blocked()){if(!this.sync)await this.startSync().catch(e=>console.warn(e));else this.touch(300)}
   try{this.prefsInit()}catch(e){}
   SyncGate.ok(tok);
   return true
  }catch(e){SyncGate.fail(tok,e);console.warn('Cloud reconnect',e);return false}
  finally{this._rcBusy=false}},
 errText(e){const c=(e&&e.code||'').replace('firestore/','');
  if(c==='permission-denied')return 'Database says permission denied — publish firestore.rules in Firebase (Firestore > Rules).';
  if(c==='not-found')return 'Firestore database is not created yet (Firebase > Firestore Database > Create).';
  if(c==='unavailable'||(e&&e.message==='timeout'))return 'Cannot reach the database. Check internet, and that Firestore is created.';
  /* Keep the "(found in field … in document …)" part intact — it names the exact key for debugging.
     This text is for console.warn only; users see errPlain(). */
  const msg=String((e&&e.message)||'').replace(/\s+/g,' ').trim();
  const field=(msg.match(/\(found in field ([^)]+)\)/)||msg.match(/\(found in document ([^)]+)\)/)||[])[1]||'';
  const base=msg.replace(/\(found in [^)]*\)/g,'').trim();
  return (field?'Field '+field+' — ':'')+(c||'error')+': '+base},
 offline(){return typeof navigator!=='undefined'&&navigator.onLine===false},
 /* Plain-language text users see; the technical reason (errText) goes to console.warn only. */
 errPlain(e){const c=String((e&&e.code)||'').replace('firestore/','');
  if(this.offline()||c==='unavailable'||(e&&e.message==='timeout'))return 'You are offline. Your work is saved on this device and will sync automatically when you are back online.';
  return 'Could not sync right now. We will try again shortly.'},
 fallback(){const m=JSON.parse(localStorage.getItem('mx_pending')||'{}'),t0=+(this.user.metadata&&this.user.metadata.createdAt)||Date.now(),ends=t0+TRIAL_DAYS*864e5;
  return{email:this.user.email,name:m.name||(this.user.email||'').split('@')[0],phone:m.phone||'',shop:m.shop||'',createdAt:t0,plan:'trial',status:'trial',trialEnds:ends,planEnds:0,accessUntil:ends,branches:[{id:'main',name:'Main branch'}],lead:{status:'new',note:''},lastActive:Date.now(),stats:{bills:0},local:true}},
 async profile(tok){if(!tok){tok=SyncGate.begin(false);if(!tok)return false}
  const ref=this.db.doc('users/'+this.user.uid);let d=null,err=null;
  for(let k=0;k<2&&!d;k++){try{const s=await this.tm(ref.get(),15000);d=s.exists?s.data():null;err=null;
   if(!s.exists){const x=this.fallback();delete x.local;await this.tm(ref.set(clean(x)),15000);d=x;localStorage.removeItem('mx_pending')}}catch(e){err=e;d=null;await new Promise(r=>setTimeout(r,800))}}
  if(!d){const c=localStorage.getItem('mx_prof');d=c?JSON.parse(c):this.fallback();this.warn=this.errText(err);console.warn('profile',err);SyncGate.fail(tok,err)}else{this.warn='';SyncGate.ok(tok)}
  this.setProf(d);return !err},
 setProf(d){this.prof=d;ME.name=d.name||'Owner';
  const cache={...d};delete cache.settings;delete cache.calibration;delete cache.labelTemplates;delete cache.prefsAt;delete cache.prefsV;
  localStorage.setItem('mx_prof',JSON.stringify(cache));
  localStorage.setItem('mx_sub',JSON.stringify({plan:d.plan,status:d.status,accessUntil:d.accessUntil,planEnds:d.planEnds,trialEnds:d.trialEnds,v:Date.now()}));
  if(typeof MexigoAccess!=='undefined')MexigoAccess.apply(d);
  if(!d.branches.some(b=>b.id===Branch.cur)){Branch.cur='main';localStorage.setItem('mx_branch','main')}},
 profSig(d){const ks=['name','shop','email','phone','plan','status','trialEnds','planEnds','accessUntil','accessPlan','features','branches'],o={};ks.forEach(k=>o[k]=d&&d[k]!==undefined?d[k]:null);return JSON.stringify(o)},
 /* Account hold: requests/del_<uid> exists and its status is not 'cancelled' (same rule as Firestore). */
 listenDeletion(){if(!this.enabled||!this.db||!this.user)return;
  this.stopDeletion();
  try{this._delUn=this.db.collection('requests').doc('del_'+this.user.uid).onSnapshot(s=>{
   clearTimeout(this._delT);this._delBusy=false;
   const d=s.exists?(s.data()||{}):{};
   this.setFrozen(s.exists&&d.status!=='cancelled')},
  e=>{clearTimeout(this._delT);this._delBusy=false;this._delUn=null;console.warn('Deletion request check',(e&&(e.code||e.message))||e);this.setFrozen(false)})}
  catch(e){this._delBusy=false;this._delUn=null;console.warn('Deletion request check',e);this.setFrozen(false)}},
 stopDeletion(){try{if(this._delUn){this._delUn();this._delUn=null}}catch(e){}clearTimeout(this._delT);this._delBusy=false},
 recheckDeletion(){if(!this.db||!this.user)return;this.listenDeletion();this._delBusy=true;this._delUI();
  clearTimeout(this._delT);this._delT=setTimeout(()=>{this._delBusy=false;this._delUI()},12000)},
 _delUI(){const b=document.getElementById('mx-lock-check');if(!b)return;b.disabled=!!this._delBusy;b.textContent=this._delBusy?'Checking...':'Check again'},
 setFrozen(f){const was=this.frozen;this.frozen=!!f;
  if(this.frozen){if(!this._lockHash)this._lockHash=location.hash||'#home';this.showLock();return}
  this._cancelBusy=false;this._cancelSent=false;this._cancelReq=(this._cancelReq||0)+1;
  this._lockHash='';this.hideLock();
  if(was){SyncGate.reset();if(this.sync)this.touch(300);if(typeof CloudPrefs!=='undefined'&&CloudPrefs.touch)CloudPrefs.touch(300);try{render()}catch(e){}}},
 showLock(){if(!this._lockHash)this._lockHash=location.hash||'#home';
  try{closeAll()}catch(e){}
  ['#mx-dlg-ov','#mx-menu-ov','.mx-cal-ov'].forEach(s=>{const e=document.querySelector(s);if(e)e.remove()});
  let ov=document.getElementById('mx-lock');
  if(!ov){ov=document.createElement('div');ov.id='mx-lock';ov.className='lock-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-labelledby','mx-lock-t');
   ov.innerHTML=`<div class="lock-card"><div class="lock-ico">${I('lock',26)}</div><h2 id="mx-lock-t">Account on hold</h2><p class="lock-text">We received your request to delete your account. Your data is safe, but you cannot make changes right now. If this was a mistake, ask us to cancel it.</p><div class="lock-actions"><input id="mx-cancel-note" class="lock-note" maxlength="200" placeholder="Add a note (optional)" autocomplete="off"><button class="btn b w" id="mx-lock-cancel" onclick="Cloud.askCancelDeletion()">Ask to cancel deletion</button><div class="lock-sent" id="mx-lock-sent"><span class="lock-sent-ico">${I('check',18)}</span><div class="lock-sent-txt"><b>Request sent</b><small>We will contact you soon.</small></div></div><button class="btn o w" id="mx-lock-check" onclick="Cloud.recheckDeletion()">Check again</button><button type="button" class="lock-logout" onclick="Cloud.logout()">Log out</button></div></div>`;
   document.body.appendChild(ov);this.checkCancelState()}
  document.documentElement.classList.add('mx-lock');
  if(location.hash!==this._lockHash){try{history.replaceState(null,'',this._lockHash)}catch(e){}}
  this._delUI();this._cancelUI()},
 _cancelUI(){const b=document.getElementById('mx-lock-cancel');if(!b)return;
  const sent=this._cancelSent,busy=this._cancelBusy;
  b.disabled=sent||busy;b.classList.toggle('lock-busy',busy&&!sent);b.textContent=busy&&!sent?'Sending...':'Ask to cancel deletion';
  const inp=document.getElementById('mx-cancel-note');if(inp)inp.disabled=sent||busy;
  const card=document.querySelector('#mx-lock .lock-card');if(card)card.classList.toggle('sent',!!sent)},
 async checkCancelState(){const uid=this.user&&this.user.uid;if(!uid||!this.db)return;
  const token=this._cancelReq=(this._cancelReq||0)+1;
  try{const s=await this.tm(this.db.collection('requests').where('uid','==',uid).get(),12000);
   if(token!==this._cancelReq)return;
   const sent=s.docs.some(d=>{const r=d.data()||{};return r.type==='report'&&String(r.message||'').indexOf('Cancel deletion:')===0&&r.status!=='resolved'});
   if(sent&&!this._cancelSent){this._cancelSent=true;this._cancelUI()}}
  catch(e){console.warn('Cancel request check',(e&&(e.code||e.message))||e)}},
 async askCancelDeletion(){if(this._cancelBusy||this._cancelSent)return;
  const inp=document.getElementById('mx-cancel-note'),note=((inp&&inp.value)||'').trim();
  const msg=('Cancel deletion: '+note).slice(0,500);
  this._cancelBusy=true;this._cancelUI();
  try{await sendUserReport(msg);this._cancelBusy=false;this._cancelSent=true;this._cancelUI()}
  catch(e){this._cancelBusy=false;this._cancelUI();console.error('cancel deletion request failed',(e&&e.code)||'',e);
   mxAlert('Could not send your request. Please check your internet and try again.','Not sent')}},
 hideLock(){const ov=document.getElementById('mx-lock');if(ov&&ov.parentNode)ov.parentNode.removeChild(ov);document.documentElement.classList.remove('mx-lock')},
 listenProfile(){if(this._pl||!this.enabled||!this.db||!this.user)return;
  clearTimeout(this._plT);this._plT=null;this._pl=true;
  if(this._plUn){try{this._plUn()}catch(e){};this._plUn=null}
  let first=true;
  try{this._plUn=this.db.doc('users/'+this.user.uid).onSnapshot(s=>{this._plStep=0;this._plWarned=false;if(!s.exists)return;const d=s.data(),sig=this.profSig(d);
   if(first){first=false;this._psig=sig;this.setProf(d);return}
   if(sig===this._psig)return;   /* prefs-only writes (settings/calibration/templates) do not re-render */
   this._psig=sig;const was=JSON.stringify(Sub.state());this.setProf(d);
   if(was!==JSON.stringify(Sub.state()))location.reload();else if(!/INPUT|SELECT|TEXTAREA/.test((document.activeElement||{}).tagName||''))render()},e=>this._plErr(e))}
  catch(e){this._pl=false;this._plUn=null;this._plErr(e)}},
 _plErr(e){this._pl=false;
  if(this._plUn){try{this._plUn()}catch(x){};this._plUn=null}
  if(!this._plWarned){this._plWarned=true;console.warn('Profile listener',(e&&(e.code||e.message))||e)}
  if(!this.enabled||!this.user||!this.db)return;
  clearTimeout(this._plT);
  const base=Math.min(300000,5000*Math.pow(2,Math.min(this._plStep,6)));this._plStep++;
  let d=Math.round(base*(0.8+Math.random()*0.4));
  if(SyncGate.state==='open'&&Number.isFinite(SyncGate.until)){const g=SyncGate.until-Date.now();if(g>d)d=Math.round(g+50)}
  this._plT=setTimeout(()=>{this._plT=null;this.listenProfile()},Math.min(d,2147483000))},
 async loadPlans(){try{const q=await this.tm(this.db.collection('plans').get(),6000);const l=q.docs.map(d=>({id:d.id,...d.data()}));if(l.length)localStorage.setItem('mx_plans',JSON.stringify(l.sort((a,b)=>(a.m||0)-(b.m||0))))}catch(e){}},
 /* Heartbeat: lastActive at login, then only while visible and at least 60 min after the last slot
    (or 30+ min after returning to the tab). stats/ua are sent only when their JSON value changes. */
 startHeartbeat(){this.stopHeartbeat();this._hbOn=true;this._hbLast=0;this._hbStatsSig='';this._hbWarned=false;
  this._hbVis=()=>{if(!this._hbOn)return;if(document.visibilityState!=='visible')return;
   if(Date.now()-this._hbLast>=30*60000)this.heartbeat()};
  document.addEventListener('visibilitychange',this._hbVis);
  this._hbInt=setInterval(()=>{if(!this._hbOn)return;if(document.visibilityState!=='visible')return;
   if(Date.now()-this._hbLast>=60*60000)this.heartbeat()},60000);
  this.heartbeat()},
 stopHeartbeat(){this._hbOn=false;
  if(this._hbInt){clearInterval(this._hbInt);this._hbInt=null}
  if(this._hbVis){document.removeEventListener('visibilitychange',this._hbVis);this._hbVis=null}
  this._hbLast=0;this._hbStatsSig='';this._hbWarned=false},
 heartbeat(){if(!this.on||!this.user||!this.db||this.frozen)return;
  if(SyncGate.state!=='closed')return;
  const tok=SyncGate.begin(false);if(!tok)return;
  const now=Date.now();this._hbLast=now;
  if(!navigator.onLine){SyncGate.ok(tok);this.hbWarn('offline');return}
  const D=typeof DB!=='undefined'&&DB.d?DB.d:null;if(!D){SyncGate.ok(tok);return}
  const stats={bills:D.bills.length,items:D.prods.length},ua=(navigator.userAgent||'').slice(0,90);
  const sig=JSON.stringify({stats,ua}),changed=sig!==this._hbStatsSig,data={lastActive:now};
  if(changed){data.stats=stats;data.ua=ua}
  this.db.doc('users/'+this.user.uid).update(clean(data)).then(()=>{SyncGate.ok(tok);if(changed)this._hbStatsSig=sig},e=>{SyncGate.fail(tok,e);this.hbWarn(e)})},
 hbWarn(e){if(this._hbWarned)return;this._hbWarned=true;console.warn('Heartbeat',(e&&(e.code||e.message))||e)},
 /* ---------- auth ---------- */
 err(e){const m={'auth/invalid-credential':'Wrong email or password','auth/wrong-password':'Wrong email or password','auth/user-not-found':'No account with this email','auth/email-already-in-use':'This email already has an account — log in','auth/weak-password':'Password must be at least 6 characters','auth/invalid-email':'Enter a valid email','auth/network-request-failed':'No internet connection','auth/too-many-requests':'Too many tries. Please wait a few minutes and try again.'};return m[e&&e.code]||'Something went wrong. Please try again.'},
 async login(){const p=this.remember?firebase.auth.Auth.Persistence.LOCAL:firebase.auth.Auth.Persistence.SESSION;
  try{await this.auth.setPersistence(p)}catch(e){}
  try{await this.auth.signInWithEmailAndPassword($('#ae').value.trim(),$('#ap').value);location.hash='#home';location.reload()}catch(e){toast(this.err(e))}},
 async signup(){const n=$('#an').value.trim(),sh=$('#as').value.trim(),ph=$('#aph').value.trim();if(!n||!sh)return toast('Enter your name and shop name');if(!this.consent)return toast('Please agree to the Terms and Privacy Policy');
  try{localStorage.setItem('mx_consent_v1',JSON.stringify({at:Date.now(),v:1}))}catch(e){}
  localStorage.setItem('mx_pending',JSON.stringify({name:n,shop:sh,phone:ph}));try{await this.auth.createUserWithEmailAndPassword($('#ae').value.trim(),$('#ap').value);location.hash='#home';location.reload()}catch(e){const c=e&&e.code;toast(c==='auth/admin-restricted-operation'||c==='auth/operation-not-allowed'?'New sign-ups are closed right now. Please try again later or email help@mexigoindia.com.':this.err(e))}},
 resetLeft(){const ms=(this._resetUntil||0)-Date.now();return ms>0?Math.ceil(ms/1000):0},
 stopResetTimer(){if(this._resetTimer){clearInterval(this._resetTimer);this._resetTimer=null}},
 updateResetBtn(){const b=$('#rsend');if(!b)return;const left=this.resetLeft();
  if(this._resetBusy){b.disabled=true;b.textContent='Sending...';return}
  if(left>0){b.disabled=true;b.textContent='Resend in '+left+'s';return}
  b.disabled=false;b.textContent='Send reset link'},
 startResetTimer(){if(this._resetTimer)return;if(this.resetLeft()<=0){this._resetUntil=0;return}
  this._resetTimer=setInterval(()=>{if(this.resetLeft()<=0){this.stopResetTimer();this._resetUntil=0;this.updateResetBtn();return}this.updateResetBtn()},1000)},
 startResetCooldown(){this._resetUntil=Date.now()+60000;this.startResetTimer();this.updateResetBtn()},
 openReset(){const e=$('#ae');this._resetEmail=e?e.value.trim():'';this._resetMsg='';this._resetOk=false;this._resetBusy=false;this.resetView=true;this.screen();if(this.resetLeft()>0)this.startResetTimer();else this.updateResetBtn()},
 backLogin(){this.resetView=false;this._resetMsg='';this._resetOk=false;this._resetBusy=false;this.stopResetTimer();this.screen()},
 resetErr(e){const m={'auth/invalid-email':'Enter a valid email address.','auth/missing-email':'Enter your email address.','auth/network-request-failed':'No internet connection. Check your connection and try again.','auth/too-many-requests':'Too many requests. Please wait a few minutes and try again.'};return m[e&&e.code]||'Could not send the reset link. Please try again.'},
 async sendReset(){if(this._resetBusy||this.resetLeft()>0)return;
  const inp=$('#re'),e=inp?inp.value.trim():'',msg=$('#rmsg');
  const say=(ok,t)=>{if(!msg)return;msg.textContent=t;msg.className=(ok?'auth-ok':'danger')+' auth-msg'};
  if(!e){say(false,'Enter your email address.');return}
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)){say(false,'Enter a valid email address.');return}
  if(navigator.onLine===false){say(false,'No internet connection. Check your connection and try again.');return}
  const b=$('#rsend');this._resetBusy=true;if(b){b.disabled=true;b.textContent='Sending...'}say(false,'');
  let ok=false,limited=false;
  try{await this.auth.sendPasswordResetEmail(e);say(true,'If an account exists for this email, a reset link has been sent. Check your inbox and spam folder.');ok=true}
  catch(x){say(false,this.resetErr(x));limited=!!(x&&x.code==='auth/too-many-requests')}
  finally{this._resetBusy=false;if(ok||limited)this.startResetCooldown();else this.updateResetBtn()}},
 eyeBtn(){return `<button type="button" class="pw-eye" onclick="Cloud.togglePw(this)" aria-label="Show password" aria-pressed="false"><svg class="i-on" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg><svg class="i-off" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.8 10.8 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2"/><path d="M6.2 6.2A17.3 17.3 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4.1-.9"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg></button>`},
 togglePw(btn){const f=btn&&btn.closest('.pw-field'),i=f&&f.querySelector('input');if(!i)return;
  const show=i.type==='password';i.type=show?'text':'password';btn.classList.toggle('on',show);btn.setAttribute('aria-label',show?'Hide password':'Show password');btn.setAttribute('aria-pressed',show?'true':'false')},
 pwErr(e){const m={'auth/wrong-password':'Current password is wrong. Please try again.','auth/invalid-credential':'Current password is wrong. Please try again.','auth/user-mismatch':'Current password is wrong. Please try again.','auth/weak-password':'New password must be at least 6 characters.','auth/network-request-failed':'No internet connection. Check your connection and try again.','auth/too-many-requests':'Too many requests. Please wait a few minutes and try again.','auth/requires-recent-login':'Please log in again, then try changing your password.','auth/user-not-found':'Account not found. Please log in again.'};return m[e&&e.code]||'Could not change password. Please try again.'},
 async changePassword(){if(this._cpBusy)return;
  const oldEl=$('#cpOld'),nwEl=$('#cpNew'),cfEl=$('#cpNew2'),msg=$('#cpmsg'),b=$('#cpbtn');
  const say=t=>{if(!msg)return;msg.textContent=t||'';msg.className='danger auth-msg'};
  const oldP=oldEl?oldEl.value:'',newP=nwEl?nwEl.value:'',cfP=cfEl?cfEl.value:'';
  if(!oldP||!newP||!cfP){say('Please fill in all password fields.');return}
  if(newP.length<6){say('New password must be at least 6 characters.');return}
  if(newP!==cfP){say('New password and confirm password do not match.');return}
  if(newP===oldP){say('New password must be different from current password.');return}
  if(!this.user||!this.auth||!this.user.email){say('You need to be logged in to change your password.');return}
  if(navigator.onLine===false){say('No internet connection. Check your connection and try again.');return}
  this._cpBusy=true;if(b){b.disabled=true;b.textContent='Updating...'}say('');
  try{
   const cred=firebase.auth.EmailAuthProvider.credential(this.user.email,oldP);
   await this.user.reauthenticateWithCredential(cred);
   await this.user.updatePassword(newP);
   ['cpOld','cpNew','cpNew2'].forEach(id=>{const el=$('#'+id);if(el)el.value=''});
   closeAll();toast('Password changed');
  }catch(e){say(this.pwErr(e))}
  finally{this._cpBusy=false;if(b){b.disabled=false;b.textContent='Update password'}}},
 /* Logout never deletes without a confirmed sync: first count pending local records, then either block or confirm.
    While the account is on hold, cloud writes are blocked, so skip the sync check and confirm plainly. */
 logout(){if(!this.on||!this.user)return this.reconnect().then(ok=>ok?this.logout():toast(this.errPlain())).catch(()=>toast(this.errPlain()));
  if(this.frozen){this.logoutPrompt('Changes made while your account is on hold are not saved to the cloud and will be lost if you log out.','Log out anyway',1);return}
  this.checkSync().then(s=>s==='ok'?this.logoutConfirm():s==='nosync'?Dlg.confirm('Log out of Mexigo? You will need to log in again.',()=>this.logoutNow(),{yes:'Log out',danger:1}):this.logoutBlock())},
 async checkSync(){ /* 'ok' | 'pending' | 'unknown' | 'nosync' — pending is counted locally, never guessed from the network flag */
  if(!this.on||!this.user||!this.db)return 'local';
  if(!this.sync)return 'nosync';   /* no cloud sync on this plan: nothing to confirm and no restore path */
  try{const n=this.pending();if(n<0)return 'unknown';let prefs=0;
   if(typeof CloudPrefs!=='undefined'&&!CloudPrefs.off()){const p=CloudPrefs.build(),m=CloudPrefs.meta();if(m.pending||(p&&p.sig!==m.sig))prefs=1}
   return n+prefs>0?'pending':'ok'}catch(e){return 'unknown'}},
 logoutBlock(){closeAll();mxDialog({title:'Sync needed',message:'Some data is not saved to the cloud yet. Connect to the internet and sync before logging out.',center:1,icon:'cloud',buttons:[{label:'Cancel',cls:'o',value:false},{label:'Sync now',cls:'b',value:true}]}).then(v=>{if(v===true)this.syncNow()})},
 async _syncAll(manual){const ot=SyncGate.openTok;let used=false;
  if(!this.on||!this.db||!this.user||(!this.sync&&Sub.limit().cloud&&!this.blocked())){const r=await this.tm(this.reconnect(!!manual),15000).catch(()=>false);used=true;if(!r&&(!this.on||!this.db||!this.user))return false}
  else if(this.warn){await this.tm(this.reconnect(!!manual),15000).catch(()=>{});used=true}
  const stillOpen=SyncGate.state==='open'&&SyncGate.openTok===ot;
  await this.push(!!manual&&(!used||stillOpen));
  try{DB.raw()}catch(e){}
  this.warn='';
  const pm=!!manual&&SyncGate.state==='open'&&SyncGate.openTok===ot;
  if(typeof CloudPrefs!=='undefined'&&!CloudPrefs.off())await this.tm(CloudPrefs.flush(true,pm),15000);
  return true},
 async syncNow(){if(this._bootPending){toast('Still downloading your data. Please try again shortly.');return}if(this.frozen){toast('Sync is paused while your account is on hold.');return}closeAll();this.ui('Syncing...');let ok=0,e=null;const end=Date.now()+45000;
  for(let n=0;n<3&&!ok&&Date.now()<end;n++){
   try{await this._syncAll(n===0);ok=(await this.checkSync())==='ok'?1:0}
   catch(x){e=x;console.warn('syncNow',x);ok=0}
   if(!ok&&SyncGate.state!=='closed')break;
   if(!ok&&n<2&&Date.now()<end)await new Promise(r=>setTimeout(r,800))}
  if(ok){this.ui('Synced');toast('All data synced');this.logoutConfirm()}
  else{if(e)console.warn('Cloud sync:',this.errText(e));this.ui('Will sync later');toast('Cloud is busy right now. Your data is safe on this phone and will sync later.')}},
 logoutPrompt(extra,btn,skip){const ask=()=>{const lost=this.localOnlyList(),list=lost.length?lost.join(', '):'No local-only data found on this phone.';
   return mxDialog({title:'Log out?',message:(extra?extra+' ':'')+'Only on this phone and will be removed: '+list+'. Download a copy first if you need it.',center:1,icon:'logout',stack:1,buttons:[{label:'Download copy',cls:'o',value:'download'},{label:'Cancel',cls:'o',value:false},{label:btn||'Log out',cls:'danger',value:true}]})};
  return (async()=>{for(;;){const v=await ask();if(v==='download'){try{this.downloadLocalCopy();toast('Download copy saved')}catch(e){toast('Could not create download copy. Please try again.')}continue}if(v!==true)return false;await this.logoutNow(skip);return true}})()},
 logoutConfirm(){return this.logoutPrompt('Your data is saved in the cloud. It will come back when you log in again.')},
 /* Removed only after a confirmed sync. Firestore holds synced records, so the next login restores them.
    Kept on purpose (device-only): mx_theme, mx_open, mx_inst_hide, mx_pv, mx_label_cal_v1, mx_studio_screen_v1,
    mx_studio_preview and mx_lastbk. Local-only data, drafts, scans and print history can be downloaded first, then removed. */
 localOnlyList(){const x=[['mx_docs_v1','Saved documents'],['mx_ledger_v1','Manual ledger entries'],['mx_stock_mv_v1','Stock movement history'],['mx_studio_v1','Document studio data'],['mx_studio_import_v1','Imported studio rows'],['mx_ltpl','Label templates'],['mx_tabs','Bill and customer drafts'],['mx_calc_v1','Calculator draft'],['mx_scan_v1','Scanned bills'],['mx_print_queue_v1','Print queue'],['mx_print_history_v1','Print history'],['mx_print_queue_paused_v1','Print queue pause']];
  if(typeof CloudPrefs!=='undefined'&&!CloudPrefs.off()&&CloudPrefs.build()===null)x.push(['__cloudprefs__','Settings or label templates too big to sync']);
  return x.filter(([k])=>{try{return k==='__cloudprefs__'||localStorage.getItem(k)!==null}catch(e){return false}}).map(([,l])=>l)},
 wipeKeys(){return ['mx_prof','mx_sub','mx_branch','mx_access_v1','mx_pending','mx_prefs_v1','mx_docs_v1','mx_ledger_v1','mx_stock_mv_v1','mx_studio_v1','mx_studio_import_v1','mx_ltpl','mx_tabs','mx_calc_v1','mx_scan_v1','mx_print_queue_v1','mx_print_history_v1','mx_print_queue_paused_v1'].concat(Object.keys(localStorage).filter(k=>k==='mx_pos_v2'||k.indexOf('mx_pos_v2_')===0))},
 downloadLocalCopy(){const keys={};this.wipeKeys().forEach(k=>{try{const v=localStorage.getItem(k);if(v!==null)keys[k]=v}catch(e){}});
  const name='mexigo-local-data-'+new Date().toISOString().slice(0,10)+'.json',blob=new Blob([JSON.stringify({app:'mexigo',at:Date.now(),keys},null,2)],{type:'application/json'});
  if(typeof Save!=='undefined'&&Save.blob)Save.blob(name,blob);else{const a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}},
 logoutWipe(){const keys=this.wipeKeys();
  console.log('Logout: removing cloud-synced business data + account cache:',keys);keys.forEach(k=>{try{localStorage.removeItem(k)}catch(e){}})},
 async logoutNow(skip){if(!skip&&this.on&&this.user&&this.sync){const s=await this.checkSync();if(s!=='ok'){this.logoutBlock();return}}
  const wipe=!!(this.on&&this.user&&this.sync);
  try{await this.auth.signOut()}catch(e){await mxAlert('Could not log out. Please try again.','Log out failed');return}
  if(wipe)this.logoutWipe();
  SyncGate.reset();this.stopHeartbeat();this.stopDeletion();
  clearTimeout(this._plT);this._plT=null;this._plStep=0;this._plWarned=false;this._pl=false;
  if(this._plUn){try{this._plUn()}catch(e){};this._plUn=null}
  clearTimeout(this._unT);this._unT=null;this._unStep=0;this._unWarned=false;
  if(this._un){try{this._un()}catch(e){};this._un=null}
  location.reload()},
 mode:'login',
 resetView:false,
 _resetBusy:false,
 _resetMsg:'',
 _resetOk:false,
 _resetEmail:'',
 _resetUntil:0,
 _resetTimer:null,
 _intro:false,
 _introQueued:false,
 remember:true,
 consent:false,
 screen(){$('#nav').innerHTML='';document.documentElement.classList.add('mx-auth');const m=this.mode,su=m==='signup',rv=this.resetView,anim=!this._intro&&!this._introQueued;
  if(anim)this._introQueued=true;
  const eye=this.eyeBtn(),rl=this.resetLeft(),rdis=this._resetBusy||rl>0,rtxt=this._resetBusy?'Sending...':rl>0?'Resend in '+rl+'s':'Send reset link';
  const logo=`<div class="auth-logo"><span class="brand-swap"><img class="brand-white" src="mexigo-logo.png" alt="Mexigo" width="512" height="90"><img class="brand-ink" src="mexigo-logo-light.png" alt="Mexigo" width="512" height="90"></span></div>`;
  $('#app').innerHTML=`<div class="authwrap"><div class="card auth2 authcard">${logo}
  ${rv?`<h2 class="auth-title">Reset password</h2><p class="auth-reset-sub">Enter your email to get a reset link.</p>
  <div class="auth-fields"><input id="re" type="email" placeholder="Email" autocomplete="email" value="${esc(this._resetEmail||'')}"></div>
  <p id="rmsg" class="${this._resetOk?'auth-ok':'danger'} auth-msg" role="status" aria-live="polite">${esc(this._resetMsg||'')}</p>
  <button id="rsend" type="button" class="btn b w" onclick="Cloud.sendReset()" ${rdis?'disabled':''}>${rtxt}</button>
  <p class="auth-sw"><b onclick="Cloud.backLogin()">Back to log in</b></p>`:
  `${this.msg?`<p class="danger auth-msg">${esc(this.msg)}</p>`:''}
  <div class="auth-fields">${su?`<input id="an" placeholder="Your name" autocomplete="name"><input id="as" placeholder="Shop / business name"><input id="aph" type="tel" inputmode="numeric" placeholder="Mobile number (optional)">`:''}<input id="ae" type="email" placeholder="Email" autocomplete="email"><div class="pw-field"><input id="ap" type="password" placeholder="Password" autocomplete="${su?'new-password':'current-password'}">${eye}</div></div>
  ${su?`<label class="auth-chk auth-consent"><input type="checkbox" id="ac" onchange="Cloud.consent=this.checked;$('#asub').disabled=!this.checked"><span>I agree to the <b onclick="event.preventDefault();event.stopPropagation();openLegal('terms')">Terms</b> and <b onclick="event.preventDefault();event.stopPropagation();openLegal('privacy')">Privacy Policy</b></span></label>`:`<div class="auth-row"><label class="auth-chk"><input type="checkbox" id="arm" ${this.remember?'checked':''} onchange="Cloud.remember=this.checked"><span>Remember me</span></label><button type="button" class="auth-link" onclick="Cloud.openReset()">Forgot password?</button></div>`}
  <button id="asub" class="btn b w" ${su&&!this.consent?'disabled':''} onclick="Cloud.${su?'signup':'login'}()">${su?'Create account':'Log in'}</button>
  <p class="auth-sw">${su?'Already have an account?':'New to Mexigo?'} <b onclick="Cloud.mode='${su?'login':'signup'}';Cloud.resetView=false;Cloud.screen()">${su?'Log in':'Start free trial'}</b></p>`}
  <p class="auth-legal"><b onclick="openLegal('terms')">Terms</b> · <b onclick="openLegal('privacy')">Privacy Policy</b></p></div></div>`;
  if(anim)this.introStart();},
 /* Apply the intro only when the current card is actually visible (splash gone). */
 introStart(){let tries=0;
  const go=()=>{const app=$('#app'),el=app&&app.querySelector('.authcard'),sp=document.getElementById('splash');
   const spOn=!!sp&&sp.getClientRects().length>0&&getComputedStyle(sp).visibility!=='hidden'&&+getComputedStyle(sp).opacity>.01;
   if(el&&el.getClientRects().length>0&&!spOn){this._intro=true;el.classList.add('mx-in');return true}
   return false};
  const tick=()=>{if(go())return;if(tries++<200)setTimeout(tick,50);else this._introQueued=false};
  requestAnimationFrame(tick)},
 /* ---------- sync ---------- */
 base(){return this.db.collection('users').doc(this.user.uid).collection('br').doc(Branch.cur).collection('rec')},
 async startSync(){const D=DB.d,key=this.user.uid+'/'+Branch.cur,never=!D.sy.since&&!D.sy.bid,pending=!!D.sy.boot||never;
  if(pending){this._bootPending=true;D.sy.boot=true;DB.raw()}
  if(D.sy.bid!==key){const q=await this.tm(this.base().limit(1).get(),10000);
   if(q.size>0){const keep=never?this.keepLocal(D):{};DB.d=Object.assign(structuredClone(DEF),{did:D.did},keep)}
   DB.d.sy=structuredClone(DEF.sy);DB.d.sy.bid=key;DB.d.sy.boot=pending;DB.raw()}
  this.sync=true;this.listen();if(!this._onl){this._onl=true;window.addEventListener('online',()=>this.touch(300))}this.touch(500)},
 apply(r){const D=DB.d,sy=D.sy,k=r.k+':'+r.i;this._chg=true;
  if(r.k==='mv'){if(sy.seen[r.i]||r.i.startsWith(D.did))return;sy.seen[r.i]=1;const x=r.d,stk=x.t==='stk',o=(stk?D.prods:D.custs).find(z=>z.id===x.ref),f=stk?'stock':'due';if(o){o[f]=(o[f]||0)+x.d;sy[x.t][o.id]=(sy[x.t][o.id]||0)+x.d}return}
  if(r.k==='cfg'){const cur=JSON.stringify(r.i==='set'?D.set:D.cats);if(sy.h[k]!==undefined&&sy.h[k]!==cur)return;if(r.i==='set'){D.set=Object.assign({},DEF.set,r.d);sy.h[k]=JSON.stringify(D.set)}else{D.cats=r.d||[];sy.h[k]=JSON.stringify(D.cats)}return}
  const l=D[r.k];if(!l)return;const i=l.findIndex(z=>z.id===r.i),old=i>=0?l[i]:null;
  if(old&&sy.h[k]!==undefined&&sy.h[k]!==JSON.stringify(this.form(r.k,old)))return;
  if(r.x){if(i>=0)l.splice(i,1);sy.h[k]='x';return}
  const o={...r.d};if(r.k==='prods'){o.stock=old?old.stock:0;if(!old)sy.stk[o.id]=0}if(r.k==='custs'){o.due=old?old.due:0;if(!old)sy.due[o.id]=0}
  i>=0?l[i]=o:l.push(o);sy.h[k]=JSON.stringify(this.form(r.k,o))},
 listen(){if(!this.db||!this.user)return;
  clearTimeout(this._unT);this._unT=null;
  if(this._un){try{this._un()}catch(e){};this._un=null}
  const sy=DB.d.sy,from=firebase.firestore.Timestamp.fromMillis(Math.max(0,(sy.since||0)-5000));
  try{this._un=this.base().where('u','>=',from).orderBy('u').onSnapshot(snap=>{this._unStep=0;this._unWarned=false;
   const cached=!!(snap.metadata&&snap.metadata.fromCache);
   if((this._bootPending||this.bootPending())&&cached)return;
   const boot=this._bootPending||this.bootPending();
   const rows=[];snap.docChanges().forEach(c=>{if(c.type!=='removed'&&!c.doc.metadata.hasPendingWrites)rows.push(c.doc.data())});
   if(!rows.length){if(boot)this.bootDone();return}
   const localCats=boot?(DB.d.cats||[]).slice():null;
   if(boot){const ids={};rows.forEach(r=>{if(r.k==='prods')ids[r.i]=1});if(Object.keys(ids).length)DB.d.prods=(DB.d.prods||[]).filter(p=>!ids[p.id])}
   this._chg=false;rows.sort((a,b)=>(a.k==='mv')-(b.k==='mv')).forEach(r=>this.apply(r));
   if(boot){const cats=DB.d.cats||[],seen={};cats.forEach(c=>{seen[String(c).trim().toLowerCase()]=1});
    (localCats||[]).forEach(c=>{const t=String(c||'').trim(),n=t.toLowerCase();if(!t||seen[n])return;seen[n]=1;cats.push(t)});
    (DB.d.prods||[]).forEach(p=>{const t=String(p.cat||'').trim(),n=t.toLowerCase();if(t&&!seen[n]){seen[n]=1;cats.push(t)}});DB.d.cats=cats}
   rows.forEach(r=>{const t=r.u&&r.u.toMillis?r.u.toMillis():0;if(t>sy.since)sy.since=t});['bills','buys','rets','prets','kots','quotes'].forEach(c=>DB.d[c].sort((a,b)=>b.t-a.t));
   if(boot)this.bootDone();else{this.bumpSeq();DB.raw()}
   if(this._chg&&!$('#sheet.open')&&!/INPUT|SELECT|TEXTAREA/.test((document.activeElement||{}).tagName||''))render()},e=>this._unErr(e))}
  catch(e){this._un=null;this._unErr(e)}},
 _unErr(e){if(this._un){try{this._un()}catch(x){};this._un=null}
  if(!this._unWarned){this._unWarned=true;console.warn('Records listener',(e&&(e.code||e.message))||e)}
  if(!this.sync||!this.db||!this.user)return;
  clearTimeout(this._unT);
  const base=Math.min(300000,5000*Math.pow(2,Math.min(this._unStep,6)));this._unStep++;
  let d=Math.round(base*(0.8+Math.random()*0.4));
  if(SyncGate.state==='open'&&Number.isFinite(SyncGate.until)){const g=SyncGate.until-Date.now();if(g>d)d=Math.round(g+50)}
  this._unT=setTimeout(()=>{this._unT=null;if(this.sync&&this.db&&this.user)this.listen()},Math.min(d,2147483000))},
 /* Pure diff of local records vs the last pushed hashes. No network, no mutation: used by push() and by the logout guard. */
 diff(){const D=DB.d,sy=D.sy,out=[],commit=[];
  const put=(k,i,d,x)=>{const h=x?'x':JSON.stringify(d),key=k+':'+i;if(sy.h[key]===h)return;out.push({k,i,d:x?null:JSON.parse(h),x:!!x});commit.push(()=>{sy.h[key]=h})};
  COLS.forEach(c=>{const live={};(D[c]||[]).forEach(o=>{live[o.id]=1;put(c,o.id,this.form(c,o))});Object.keys(sy.h).forEach(k=>{if(k.startsWith(c+':')){const id=k.slice(c.length+1);if(!live[id]&&sy.h[k]!=='x')put(c,id,null,true)}})});
  put('cfg','set',D.set);put('cfg','cats',D.cats);
  [['prods','stk','stock'],['custs','due','due']].forEach(([c,f,fld])=>D[c].forEach(o=>{if(!o.id)return;const cur=o[fld]||0,base=sy[f][o.id]||0,d=cur-base;if(d){const id=D.did+'_'+o.id+'_'+base+'_'+cur;out.push({k:'mv',i:id,d:{t:f,ref:o.id,d}});commit.push(()=>{sy.seen[id]=1;sy[f][o.id]=base+d})}}));
  return{out,commit}},
 pending(){try{return this.diff().out.length}catch(e){return -1}},
 async push(manual){if(this._bootPending)return false;if(this._inflight){this._again=true;return this.tm(this._inflight,45000)}
  if(this.frozen)return false;const {out,commit}=this.diff();if(!out.length)return true;const T=firebase.firestore.FieldValue.serverTimestamp;
  const tok=SyncGate.begin(!!manual);if(!tok)return false;
  const gen=++this._inflSeq;this._busy=true;let timedOut=false;
  const work=(async()=>{for(let n=0;n<out.length;n+=400){const b=this.db.batch();out.slice(n,n+400).forEach(o=>b.set(this.base().doc(o.k+'__'+o.i),clean({k:o.k,i:o.i,d:o.d,x:o.x,u:T()})));await b.commit();if(n===0&&gen===this._inflSeq)SyncGate.ok(tok)}
   if(gen===this._inflSeq)commit.forEach(f=>f());if(gen===this._inflSeq)SyncGate.ok(tok);return true})();
  this._inflight=work;
  const finish=(ok,e)=>{if(!ok&&timedOut&&gen===this._inflSeq){SyncGate.fail(tok,e);try{console.warn('Cloud push failed after timeout',(e&&(e.code||e.message))||e)}catch(x){}}
   else if(ok&&timedOut&&gen===this._inflSeq){try{DB.raw()}catch(x){}}
   if(this._inflight===work){this._inflight=null;this._busy=false}
   if(gen===this._inflSeq&&this._again){this._again=false;if(this.sync)this.touch(500)}};
  work.then(()=>finish(true),e=>finish(false,e));
  return this.tm(work,25000).catch(e=>{if(e&&e.message==='timeout')timedOut=true;if(gen===this._inflSeq)SyncGate.fail(tok,e);throw e})},
 touch(ms=1500){if(!this.sync)return;clearTimeout(this._t);this._t=setTimeout(()=>this.run(),ms)},
 async run(){if(this._busy||this._inflight){this._again=true;return}if(!navigator.onLine){this.ui('Offline — will sync later');return}if(this.frozen){this.ui('Will sync later');return}if(this._bootPending){this.ui('Downloading data...');return}this.ui('Syncing...');
  try{const ok=await this.push();if(ok){DB.raw();this.warn='';this.ui('Synced');if(typeof Backup!=='undefined')Backup.auto()}else this.ui('Will sync later')}catch(e){console.warn(e);this.ui('Will sync later')}}
};
window.addEventListener('offline',()=>Cloud.ui&&Cloud.ui('Offline — will sync later'));
/* Coming back online must recover on its own: re-init/retry the cloud, then flush records + prefs. */
window.addEventListener('online',()=>{if(typeof Cloud==='undefined')return;
 Cloud.reconnect().then(()=>{if(Cloud.sync){if(Cloud.bootPending&&Cloud.bootPending())Cloud.listen();Cloud.touch(300)}if(typeof CloudPrefs!=='undefined')CloudPrefs.touch(600)}).catch(()=>{})});

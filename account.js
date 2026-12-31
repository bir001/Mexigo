/* ACCOUNT: profile, plan status, branches, Plans & Pricing (with "why extra" + comparison), paywall */
let PERIOD='y';
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN');
const dfmt=t=>new Date(t).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});
const arow=(ic,t,sub,act,end)=>`<div class="ar" onclick="${act}"><span class="ai">${I(ic,20)}</span><span class="at"><b>${esc(t)}</b><small>${esc(sub)}</small></span>${end===undefined?I('right',18):end}</div>`;
const planPill=()=>{const s=Sub.state();return s.k==='trial'?`<span class="pill low">${s.left} day${s.left===1?'':'s'} left</span>`:s.k==='active'?`<span class="pill ok">${s.grace?'Grace period':s.left+' days left'}</span>`:'<span class="pill bad">'+(s.k==='suspended'?'Suspended':'Expired')+'</span>'};
const aThemeName=()=>{try{const c=typeof curTheme==='function'?curTheme():'dark';return ((typeof THEMES!=='undefined'?THEMES.find(t=>t[0]===c):null)||[])[1]||''}catch(e){return''}};
const accountSettings=()=>{
 const th=aThemeName();
 const test=typeof setTestRow==='function'?setTestRow():'';
 const lang=typeof printerLangRow==='function'?printerLangRow():'';
 const fast=typeof fastChipHtml==='function'?fastChipHtml():'';
 const time=typeof LabelPrint!=='undefined'&&typeof LabelPrint.timingLine==='function'?`<div class="lptime" id="lptime">${LabelPrint.timingLine()}</div>`:'';
 return `<div class="agt">Business</div><div class="agrp">
 ${arow('sliders','Shop & billing details','Business name, address, GST number, logo',"openSetting('business')")}</div>
 <div class="agt">Bill format</div><div class="agrp">
 ${arow('receipt','Bill format','Paper size, bill template and A4 documents',"openSetting('format')")}
 ${arow('text','Header & footer','Text and logo printed around every bill',"openSetting('header')")}
 ${arow('rupee','Payment & QR','Payment details, bank details and UPI QR',"openSetting('payment')")}
 ${arow('sliders','Print layout','Font, margins, copies and thermal print style',"openSetting('layout')")}</div>
 <div class="agt">Printer</div><div class="agrp">
 ${arow('printer','Connect printer','Choose how Mexigo talks to your printer',"openSetting('connect')")}
 ${arow('tag','Label printer','Language, resolution and calibration for label printers',"openSetting('label')")}</div>
 <div class="panel card" style="margin:8px 0 0">
 ${test?`<div class="set-card" style="margin-bottom:8px">${test}</div>`:''}${lang}${fast}${time}</div>
 <div class="agt">App</div><div class="agrp">
 ${arow('palette','Theme',th?'Current: '+th:'Choose the app colours',"themeSheet()")}</div>
 <div class="agt">Data</div><div class="agrp">
 ${arow('down','Backup & export','Download your data, Google Sheets, CSV',"openSetting('backup')")}
 ${arow('cloud','Data export & storage','Google Sheets, Google Drive and CSV export',"openSetting('storage')")}</div>`};
V.account=()=>{const p=Cloud.prof||{};
 if(!Cloud.enabled)return `<div class="acct-page"><div class="pagehead"><div><h1>Account</h1><p>Cloud login is not set up yet</p></div></div>${accountSettings()}<p class="muted" style="font-size:13px;margin-top:12px">Add your Firebase keys in <b>firebase-config.js</b> to enable login, plans and sync.</p></div>`;
 const s=Sub.state(),br=Branch.list(),lim=Sub.limit(),endAt=(p.plan==='trial'||!p.planEnds)?p.trialEnds:p.planEnds,
 st=s.k==='trial'?`Free trial · ends on ${dfmt(endAt)}`:s.k==='active'?(s.grace?'Your plan ended — renew now to avoid interruption':'Active · valid till '+dfmt(endAt)):s.k==='suspended'?'Your account is suspended. Please contact support.':'Your plan has expired. Choose a plan to continue billing.';
 return `<div class="acct-page"><div class="pagehead"><div><h1>Account</h1><p>${Cloud.frozen?'Account on hold':!navigator.onLine?'Offline — will sync later':!Cloud.sync?'Saved on this device':Cloud.warn?'Will sync later':'Synced'}</p></div></div>
 <div class="prof"><div class="avt big">${esc((p.name||'U')[0].toUpperCase())}</div><div class="pi2"><b>${esc(p.name||'')}</b><span>${esc(p.shop||'No shop name yet')}</span><small>${esc(p.email||'')}</small></div><button class="ed" onclick="editProfile()">${I('sliders',15)} Edit</button></div>
 ${Cloud.warn&&!navigator.onLine?`<div class="panel card" style="border-color:var(--ln);margin:0 0 14px"><p class="muted" style="font-size:13px;margin:0;line-height:1.45">You are offline. Your work is saved on this device and will sync automatically when you are back online.</p></div>`:Cloud.warn?`<div class="panel card" style="border-color:var(--ln);margin:0 0 14px"><b>Could not sync right now</b><p class="muted" style="font-size:13px;margin:4px 0 10px;line-height:1.45">We will try again shortly. Your work is saved on this device.</p><button class="btn o" onclick="location.reload()">Retry</button></div>`:''}
 <div class="plc"><div class="row"><div><small>Your plan</small><b class="plt">${esc(Sub.label())}</b></div>${planPill()}</div><p>${st}</p><button class="btn b w" onclick="go('plans')">${I('crown',18)} ${s.k==='active'?'Change or renew plan':'See plans & upgrade'}</button></div>
 ${typeof MexigoAccess!=='undefined'?MexigoAccess.accountCard():''}
 ${accountSettings()}
 <div class="agt">Branches <span>${br.length} of ${lim.branches} used on your plan</span></div><div class="agrp">
 ${br.map(b=>b.id===Branch.cur?arow('store',b.name,'Currently open','',`<span class="pill ok">Current</span>`):arow('store',b.name,'Tap to switch to this branch',`Branch.go('${b.id}')`)).join('')}
 ${arow('plus','Add a branch','Separate items, stock and bills for each shop','Branch.add()')}</div>
 <div class="agt">More</div><div class="agrp">
 ${Cloud.user?arow('lock','Change password','Update your login password',"changePassword()"):''}
 ${arow('crown','Plans & pricing','Compare plans, upgrade or renew',"go('plans')")}
 ${Native.on||!APK_URL?'':arow('down','Download Android app','In-app printer pairing and a faster experience',`location.href='${APK_URL}'`)}
 ${Cloud.isAdmin?arow('chart','Admin dashboard','Users, plans, trials and leads',"location.href='admin.html'"):''}</div>
 <div class="agt">Support</div><div class="agrp">
 ${arow('chat','Help center','Answers to common questions',"helpCenter()")}
 ${arow('alert','Report a problem','Tell us what went wrong',"reportProblem()")}
 ${arow('list','My reports','Check the status of your reports',"myReports()")}
 ${arow('trash','Request account deletion','Ask us to delete your account and data',"requestDeletion()")}</div>
 <div class="agt">Sign out</div>
 <button class="logout" style="margin-top:0" onclick="Cloud.logout()">${I('lock',18)} Log out</button>
 <p class="muted" style="text-align:center;font-size:12px;margin:12px 0 0">Signed in as ${esc(p.email||'')}<br>You stay signed in on this device until you log out.</p>
 <p class="muted" style="text-align:center;font-size:11.5px">Running in ${Native.on?'Mexigo Android app':'browser'}</p>
 <p class="auth-legal"><b onclick="openLegal('terms')">Terms</b> · <b onclick="openLegal('privacy')">Privacy Policy</b></p></div>`};
function editProfile(){const p=Cloud.prof||{};openSheet(`<h3>Edit profile</h3><label class="lb">Your name</label><input id="ep1" value="${esc(p.name)}"><label class="lb">Shop name</label><input id="ep2" value="${esc(p.shop)}"><label class="lb">Mobile</label><input id="ep3" type="tel" value="${esc(p.phone)}"><button class="btn b w" onclick="saveProfile()">Save profile</button>`)}
async function saveProfile(){const o={name:$('#ep1').value.trim(),shop:$('#ep2').value.trim(),phone:$('#ep3').value.trim()};if(!o.name)return toast('Enter your name');
 try{await Cloud.db.doc('users/'+Cloud.user.uid).update(o);Cloud.setProf({...Cloud.prof,...o});if(o.shop&&DB.d.set.name==='My Shop'){DB.d.set.name=o.shop;DB.save()}closeAll();render();toast('Profile saved')}catch(e){toast('Could not save — check internet')}}
function changePassword(){const f=(id,label,ac)=>`<label class="lb" for="${id}">${label}</label><div class="pw-field"><input id="${id}" type="password" placeholder="${label}" autocomplete="${ac}">${Cloud.eyeBtn()}</div>`;
 openSheet(`<h3>Change password</h3><p class="mut" style="margin:2px 0 14px;font-size:13px">Enter your current password, then choose a new one.</p><div class="cp-form">${f('cpOld','Current password','current-password')}${f('cpNew','New password','new-password')}${f('cpNew2','Confirm new password','new-password')}</div><p id="cpmsg" class="danger auth-msg" role="status" aria-live="polite"></p><button id="cpbtn" type="button" class="btn b w" onclick="Cloud.changePassword()">Update password</button>`)}
/* ---------- plans ---------- */
const isEv=f=>/^everything in/i.test(f);
V.plans=()=>{const pl=Sub.plans(),y=PERIOD==='y',pr=p=>y?Math.round(p.y/12):p.m,cur=Sub.cache(),act=Sub.state().k==='active';
 const ex=(p,i)=>{const base=(p.feat||[]).filter(f=>!isEv(f)),prev=pl[i-1];return prev?base.filter(f=>!(prev.feat||[]).includes(f)):base};
 const cards=pl.map((p,i)=>{const prev=pl[i-1],e=ex(p,i),d=prev?pr(p)-pr(prev):0,isCur=cur&&cur.plan===p.id&&act;
  return `<div class="plan ${p.pop?'pop':''}">${p.pop?'<div class="ribbon">Most popular</div>':''}<h3>${esc(p.name)}</h3><p class="muted">${esc(p.tag||'')}</p>
  <div class="pr2">${p.was?`<s>${money(p.was)}</s>`:''}<b>${money(pr(p))}</b><span>/month</span></div><small class="muted">${y?'Billed '+money(p.y)+' every year':'Billed every month'}</small>
  ${prev?`<div class="why">${I('plus',16)}<div><b>${money(d)} per month more than ${esc(prev.name)}</b><small>You pay extra for: ${e.map(esc).join(', ')||'higher limits'}</small></div></div>`:''}
  <button class="btn ${p.pop?'b':'o'} w" style="margin:14px 0" onclick="buyPlan('${p.id}')">${isCur?'Renew '+esc(p.name):'Choose '+esc(p.name)}</button>
  <div class="fh">${prev?'Everything in '+esc(prev.name)+', plus:':'What you get'}</div>
  <div class="feat">${e.map(f=>prev?`<div class="x">${I('plus',16)}<span>${esc(f)}</span><em>EXTRA</em></div>`:`<div>${I('check',16)}<span>${esc(f)}</span></div>`).join('')}</div>
  <small class="muted">${p.limits.branches} branch${p.limits.branches>1?'es':''} • ${p.limits.devices} device${p.limits.devices>1?'s':''}${p.cloud?' • cloud sync':''}</small></div>`}).join('');
 const all=[];pl.forEach(p=>(p.feat||[]).forEach(f=>{if(!isEv(f)&&!all.includes(f))all.push(f)}));const has=(i,f)=>pl.slice(0,i+1).some(p=>(p.feat||[]).includes(f)),ck=b=>b?`<span class="y">${I('check',16)}</span>`:'<span class="n">—</span>';
 const table=`<div class="agt">Compare plans</div><div class="agrp cmp"><table><tr><th>Feature</th>${pl.map(p=>`<th>${esc(p.name)}</th>`).join('')}</tr><tr><td>Branches</td>${pl.map(p=>`<td><b>${p.limits.branches}</b></td>`).join('')}</tr><tr><td>Devices</td>${pl.map(p=>`<td><b>${p.limits.devices}</b></td>`).join('')}</tr><tr><td>Cloud sync</td>${pl.map(p=>`<td>${ck(p.cloud)}</td>`).join('')}</tr><tr><td>Label designer</td>${pl.map(p=>`<td>${ck(p.designer)}</td>`).join('')}</tr>${all.map(f=>`<tr><td>${esc(f)}</td>${pl.map((p,i)=>`<td>${ck(has(i,f))}</td>`).join('')}</tr>`).join('')}</table></div>`;
 return `<div class="pagehead"><div><h1>Plans & Pricing</h1><p>${TRIAL_DAYS}-day free trial included • cancel anytime</p></div></div>
 <div class="seg" style="justify-content:center"><button class="${!y?'on':''}" onclick="PERIOD='m';render()">Monthly</button><button class="${y?'on':''}" onclick="PERIOD='y';render()">Yearly <small>save up to 40%</small></button></div>${cards}${table}
 <p class="muted" style="font-size:12px;text-align:center;margin:14px 0">Prices in Indian rupees. Your plan is activated as soon as the payment is confirmed.</p>`};
async function buyPlan(id){const p=Sub.plans().find(x=>x.id===id),y=PERIOD==='y',price=y?p.y:p.m,pr=Cloud.prof||{};
 try{if(Cloud.db)await Cloud.db.collection('requests').add({uid:Cloud.user.uid,email:pr.email||'',name:pr.name||'',phone:pr.phone||'',shop:pr.shop||'',planId:id,planName:p.name,period:y?'yearly':'monthly',price,status:'pending',createdAt:Date.now()})}catch(e){}
 const msg=`Hi, I want the ${p.name} plan (${y?'yearly':'monthly'}, ${money(price)}) for Mexigo. Shop: ${pr.shop||''}. Email: ${pr.email||''}`,url=p.link||('https://wa.me/'+ADMIN_WHATSAPP+'?text='+encodeURIComponent(msg));
 openSheet(`<h3>${esc(p.name)} — ${money(price)} ${y?'/ year':'/ month'}</h3><p class="mut">Your request is sent. Complete the payment on the next screen. Your plan is activated right after payment confirmation.</p><a class="btn b w" href="${esc(url)}" target="_blank" rel="noopener" style="display:block;text-align:center">${p.link?'Pay now':'Continue on WhatsApp'}</a><button class="btn o w" onclick="closeAll()" style="margin-top:8px">Not now</button>`)}
V.upgrade=()=>typeof MexigoAccess!=='undefined'?MexigoAccess.page():V.paywall();
V.paywall=()=>{const s=Sub.state(),sus=s.k==='suspended';
 return `<div class="card auth2" style="text-align:center"><div class="qi" style="margin:0 auto 12px;width:64px;height:64px;border-radius:20px">${I('lock',30)}</div><h2>${sus?'Account suspended':'Your plan has expired'}</h2><p class="mut">${sus?'Please contact support to restore access.':'Your data is safe. Choose a plan to continue billing.'}</p>
 <button class="btn b w" onclick="go('plans')">${I('crown',18)} View plans</button><button class="btn o w" onclick="backup()">${I('down',18)} Download my data backup</button><button class="btn o w" onclick="Cloud.logout()">Log out</button></div>`};
/* ---------- help & support ---------- */
const FAQS=[
 ['How do I make a bill?','Open New Bill from the bottom bar, add your items and tap Save. You can print or share the bill right away.'],
 ['How do I print a label?','Open Labels, choose a design, pick the item and tap Print. Set up your printer first in Settings.'],
 ['Can I use it without internet?','Yes. Billing, stock and labels keep working. Your work is saved on this phone and updates when you are back online.'],
 ['How do I back up my data?','Open Settings, then Backup & export. You can download a copy or send it to Google Sheets.'],
 ['How do I change my plan?','Open Plans & pricing, pick a plan and send the request. Your plan starts once the payment is confirmed.'],
 ['Why does it say my plan has expired?','Your paid period has ended. Choose a plan to start billing again. Your data stays safe.'],
 ['How do I reach support?','Use Report a problem below, or message us on WhatsApp from the Plans page.']
];
function helpCenter(){openSheet(`<h3>Help center</h3><p class="mut" style="margin:2px 0 10px;font-size:13px">Tap a question to see the answer.</p><div class="faqs">${FAQS.map((f,i)=>`<div class="faq" id="faq${i}"><button type="button" onclick="faqToggle(${i})" aria-expanded="false"><span>${esc(f[0])}</span>${I('down',16)}</button><p>${esc(f[1])}</p></div>`).join('')}</div>`)}
function faqToggle(i){const el=$('#faq'+i);if(!el)return;const on=el.classList.toggle('on');const b=el.querySelector('button');if(b)b.setAttribute('aria-expanded',on?'true':'false')}
function reportProblem(){openSheet(`<h3>Report a problem</h3><p class="mut" style="margin:2px 0 12px;font-size:13px">Tell us what went wrong. We will look into it.</p><textarea id="rpm" rows="5" maxlength="500" placeholder="What happened?" oninput="reportCount()"></textarea><div class="rcnt"><span id="rpc">0</span> / 500</div><button class="btn b w" id="rps" onclick="sendReport()" disabled>Send</button>`)}
function reportCount(){const t=$('#rpm'),c=$('#rpc'),b=$('#rps');if(!t||!c||!b)return;c.textContent=String(t.value.length);b.disabled=!t.value.trim()}
/* Shared report send: one of 5 fixed IDs per UTC day. The My reports query finds used n values. */
async function sendUserReport(msg){
 const err=c=>{const e=new Error(c);e.code=c;return e};
 if(navigator.onLine===false)throw err('report-offline');
 const pr=Cloud.prof||{},uid=Cloud.user.uid,d=new Date(),y=d.getUTCFullYear(),mo=d.getUTCMonth()+1,day=d.getUTCDate(),prefix=`rep_${uid}_${y}_${mo}_${day}_`;
 const s=await Cloud.tm(Cloud.db.collection('requests').where('uid','==',uid).get(),12000);
 const used=new Set();
 s.docs.forEach(x=>{if(x.id.indexOf(prefix)===0){const n=Number(x.id.slice(prefix.length));if(n>=1&&n<=5)used.add(n)}});
 let n=1;while(n<=5&&used.has(n))n++;
 if(n>5)throw err('report-limit');
 await Cloud.tm(Cloud.db.collection('requests').doc(prefix+n).set({uid,email:pr.email||'',name:pr.name||'',type:'report',message:String(msg||'').slice(0,500),status:'pending',createdAt:Date.now()}),12000)}
async function sendReport(){const t=$('#rpm');if(!t)return;const msg=t.value.trim();if(!msg)return;const b=$('#rps');if(b)b.disabled=true;
 try{await sendUserReport(msg);closeAll();mxAlert('Thanks, we got your report.','Report sent')}
 catch(e){if(b)b.disabled=false;const c=e&&e.code;
  if(c==='report-limit')mxAlert('You have sent the maximum 5 reports today. Please try again tomorrow or email help@mexigoindia.com.','Daily limit reached');
  else if(c==='report-offline'||!navigator.onLine)mxAlert('You are offline. Connect to the internet and try again.','Not sent');
  else mxAlert('Could not send. Check your internet and try again.','Not sent')}}
/* ---------- my reports ---------- */
const RSTAT={pending:['Received','pending'],in_review:['In review','review'],resolved:['Resolved','done']};
function myReports(){openSheet(`<h3>My reports</h3><p class="mut" style="margin:2px 0 12px;font-size:13px">Check the status of your reports.</p><div id="myr" class="myr"><p class="muted" style="font-size:13px;margin:0">Loading…</p></div>`);loadMyReports()}
async function loadMyReports(){const el=$('#myr');if(!el)return;
 try{const s=await Cloud.tm(Cloud.db.collection('requests').where('uid','==',Cloud.user.uid).get(),12000);
  const list=s.docs.map(d=>d.data()||{}).filter(r=>r.type==='report').sort((a,b)=>(b.createdAt||0)-(a.createdAt||0)).slice(0,20);
  el.innerHTML=list.length?list.map(r=>{const st=RSTAT[r.status]||RSTAT.pending,line=String(r.message||'').split('\n')[0],short=line.length>90?line.slice(0,88)+'…':line;
   return `<div class="myr-item"><div class="myr-top"><span class="myr-date">${esc(dfmt(r.createdAt||Date.now()))}</span><span class="myr-b ${st[1]}">${st[0]}</span></div><p class="myr-msg">${esc(short||'No message')}</p></div>`}).join(''):'<p class="muted" style="font-size:13px;margin:0">You have not sent any reports yet.</p>'}
 catch(e){console.error('reports list failed',e&&e.code,e);el.innerHTML='<p class="muted" style="font-size:13px;margin:0">Could not load your reports. Please check your internet and try again.</p>'}}
function requestDeletion(){mxConfirm('We will review your request. Your data is not deleted right now.',{center:true,title:'Request account deletion',okText:'Send request',icon:'trash'}).then(ok=>{if(ok)sendDeletion()})}
async function sendDeletion(){const pr=Cloud.prof||{},uid=Cloud.user.uid,ref=Cloud.db.collection('requests').doc('del_'+uid);
 /* A missing request cannot be read (only your own saved request can), so a failed check is ignored, not treated as "already sent". */
 try{if((await Cloud.tm(ref.get(),12000)).exists)return mxAlert('Your request is already with us. We will review it and contact you.','Request already sent')}catch(_){}
 try{await Cloud.tm(ref.set({uid,email:pr.email||'',name:pr.name||'',type:'deletion',message:'Please delete my account and all my saved data.',status:'pending',createdAt:Date.now()}),12000);
  mxAlert('Your request has been sent. We will review it and contact you.','Request sent')}
 catch(e){console.error('deletion request failed',e&&e.code,e);const c=(e&&e.code)||'';
  if(c==='already-exists')mxAlert('Your request is already with us. We will review it and contact you.','Request already sent');
  else mxAlert('Could not send your request. Please check your internet and try again.','Not sent')}}

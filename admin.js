/* MEXIGO ADMIN: users, trials, leads, requests, plans */
const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const csvSafe=s=>{s=String(s??'');if(!s)return s;return /^\s*[=+\-@\t\r]/.test(s)&&!/^[+-]?\d+(\.\d+)?$/.test(s.trim())?"'"+s:s};
const money=n=>'₹'+Number(n||0).toLocaleString('en-IN');
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2300)}
/* Compact unified overlay stack for the admin page (no core.js here).
   One history guard protects all overlays; Back/Escape/X/backdrop close only
   the top layer and the guard is removed when the last layer closes. */
let MX_OV=[],mxOvActive=false,mxOvToken=0,mxOvPurge=0,mxOvDropTimer=null;
function mxOvHas(){return MX_OV.length>0}
function mxOvTop(){return MX_OV[MX_OV.length-1]||null}
function mxOvEnsureGuard(){if(!MX_OV.length||mxOvActive||mxOvPurge)return;mxOvToken++;try{history.pushState({mxOv:mxOvToken},'');mxOvActive=true}catch(e){mxOvActive=false}}
function mxOvPush(id,onClose){const entry={id:String(id||''),onClose:typeof onClose==='function'?onClose:null};MX_OV.push(entry);if(mxOvDropTimer!=null){clearTimeout(mxOvDropTimer);mxOvDropTimer=null}mxOvEnsureGuard();return entry}
function mxOvScheduleDrop(){if(mxOvActive&&mxOvDropTimer==null)mxOvDropTimer=setTimeout(mxOvFlushDrop,0)}
function mxOvFlushDrop(){mxOvDropTimer=null;if(MX_OV.length||!mxOvActive)return;mxOvActive=false;mxOvPurge++;try{history.back()}catch(e){mxOvPurge=Math.max(0,mxOvPurge-1);if(MX_OV.length)mxOvEnsureGuard()}}
function mxOvPopState(){if(mxOvPurge>0){mxOvPurge--;if(MX_OV.length&&!mxOvActive)mxOvEnsureGuard();return}if(!MX_OV.length){if(mxOvDropTimer!=null){clearTimeout(mxOvDropTimer);mxOvDropTimer=null}mxOvActive=false;return}if(!mxOvActive)return;mxOvActive=false;const top=MX_OV.pop();try{if(top&&top.onClose)top.onClose('back')}catch(e){console.warn('overlay back',e)}if(MX_OV.length)mxOvEnsureGuard()}
function mxOvCloseEntry(entry,reason){const i=MX_OV.indexOf(entry);if(i<0)return false;MX_OV.splice(i,1);try{if(entry.onClose)entry.onClose(reason||'user')}catch(e){console.warn('overlay close',e)}if(!MX_OV.length&&mxOvActive)mxOvScheduleDrop();return true}
function mxOvCloseTop(reason){const top=mxOvTop();if(!top)return false;return mxOvCloseEntry(top,reason||'user')}
function mxOvKeydown(e){if(e.key!=='Escape'||!MX_OV.length||e.defaultPrevented)return;e.preventDefault();mxOvCloseTop('escape')}
window.addEventListener('popstate',mxOvPopState);
document.addEventListener('keydown',mxOvKeydown);
let mxAdmSheetEntry=null,mxAdmSheetHook=null;
function mxAdmSyncBackdrop(){const ov=$('#ov');if(!ov)return;ov.classList.toggle('on',!!(mxAdmSheetEntry&&MX_OV.indexOf(mxAdmSheetEntry)>=0))}
function openSheet(h,cls,hook){
 const sh=$('#sheet');
 if(!mxAdmSheetEntry||MX_OV.indexOf(mxAdmSheetEntry)<0){
  mxAdmSheetEntry=mxOvPush('sheet',reason=>{
   mxAdmSheetEntry=null;const s=$('#sheet');if(s)s.classList.remove('open');
   const apps=document.querySelectorAll('video');apps.forEach(v=>{try{v.srcObject&&v.srcObject.getTracks().forEach(t=>t.stop())}catch(e){}try{v.remove()}catch(e){}});
   mxAdmSyncBackdrop();
   const hk=mxAdmSheetHook;mxAdmSheetHook=null;if(hk)try{hk(reason||'user')}catch(e){}
  });
 }else{const old=mxAdmSheetHook;mxAdmSheetHook=null;if(old)try{old('replace')}catch(e){}}
 mxAdmSheetHook=typeof hook==='function'?hook:null;
 $('#sheet-body').innerHTML=`<button class="sx" onclick="mxOvCloseTop()">${I('x',18)}</button>`+h;
 if(sh){if(sh.classList)sh.classList.toggle('ldbottom',cls==='bottom');sh.scrollTop=0;sh.classList.add('open')}
 mxAdmSyncBackdrop();
}
function closeAll(){
 if(mxOvDropTimer!=null){clearTimeout(mxOvDropTimer);mxOvDropTimer=null}
 const list=MX_OV.slice();MX_OV.length=0;
 for(let i=list.length-1;i>=0;i--){try{if(list[i].onClose)list[i].onClose('all')}catch(e){}}
 if(A.liveUn){try{A.liveUn()}catch(e){};A.liveUn=null}
 const sh=$('#sheet');if(sh)sh.classList.remove('open');
 document.querySelectorAll('video').forEach(v=>{try{v.srcObject&&v.srcObject.getTracks().forEach(t=>t.stop())}catch(e){}try{v.remove()}catch(e){}});
 const ov=$('#ov');if(ov)ov.classList.remove('on');
 if(mxOvActive)mxOvScheduleDrop();
}
/* Admin-only themed confirm (admin.html does not load core.js; Label Studio keeps its own shim). */
let mxAdmDlgEntry=null,mxAdmDlgRes=null;
function mxAdmDlgClose(v,reason){
 const r=mxAdmDlgRes;mxAdmDlgRes=null;
 const e=mxAdmDlgEntry;mxAdmDlgEntry=null;
 if(e&&MX_OV.indexOf(e)>=0)mxOvCloseEntry(e,reason||'user');else{const o=$('#mx-adm-dlg');if(o)o.remove()}
 if(r)r(v);
}
function mxAdminConfirm(msg,okText){if(mxAdmDlgEntry)mxAdmDlgClose(false,'replace');
 return new Promise(res=>{mxAdmDlgRes=res;const ov=document.createElement('div');ov.id='mx-adm-dlg';ov.className='mx-dlg-ov';
  ov.innerHTML=`<div class="mx-dlg-card" role="dialog" aria-modal="true" aria-label="Please confirm"><div class="mx-dlg-title">Please confirm</div><div class="mx-dlg-msg">${esc(msg)}</div><div class="mx-dlg-acts"><button type="button" class="mx-dlg-btn o" data-a="0">Cancel</button><button type="button" class="mx-dlg-btn danger" data-a="1">${esc(okText||'Delete')}</button></div></div>`;
  document.body.appendChild(ov);ov.addEventListener('click',e=>{if(e.target===ov)mxAdmDlgClose(false)});
  ov.querySelectorAll('[data-a]').forEach(b=>b.addEventListener('click',()=>mxAdmDlgClose(b.getAttribute('data-a')==='1')));
  let ent=null;
  ent=mxOvPush('mxadmdlg',reason=>{if(mxAdmDlgEntry===ent)mxAdmDlgEntry=null;const e=$('#mx-adm-dlg');if(e)e.remove();const rr=mxAdmDlgRes;mxAdmDlgRes=null;if(rr)rr(false)});
  mxAdmDlgEntry=ent;
 })}
$('#lo').innerHTML=I('lock',20);
const A={users:[],reqs:[],plans:[],tab:'ov',q:'',f:'all',lead:'all'};
const DAY=864e5,LEADS=['new','contacted','interested','converted','lost'];
const st=u=>u.status==='suspended'?'suspended':Date.now()>u.accessUntil?'expired':(u.plan&&u.plan!=='trial'?'active':'trial');
const left=u=>Math.ceil(((u.plan==='trial'?u.trialEnds:u.planEnds)-Date.now())/DAY);
const ago=t=>{if(!t)return 'never';const m=Math.round((Date.now()-t)/6e4);return m<2?'just now':m<60?m+'m ago':m<1440?Math.round(m/60)+'h ago':Math.round(m/1440)+'d ago'};
const pill=s=>`<span class="pill ${{active:'ok',trial:'low',expired:'bad',suspended:'bad'}[s]||''}">${s}</span>`;
let db,auth;
if(!FIREBASE_CONFIG.apiKey){$('#app').innerHTML='<div class="card auth2"><h2>Firebase not set up</h2><p class="mut">Fill firebase-config.js first.</p></div>'}
else{firebase.initializeApp(FIREBASE_CONFIG);auth=firebase.auth();db=firebase.firestore();
 auth.onAuthStateChanged(async u=>{if(!u)return loginUI();let ok=false;try{ok=(await db.doc('admins/'+u.uid).get()).exists}catch(e){}
  if(!ok){$('#app').innerHTML=`<div class="card auth2"><h2>Not an admin</h2><p class="mut">Your user id:<br><b style="word-break:break-all">${u.uid}</b><br>Add this id as a document in the <b>admins</b> collection in Firebase (see FIREBASE-SETUP.txt).</p><button class="btn o w" onclick="signOut()">Log out</button></div>`;return}
  await loadAll();view()})}
function signOut(){auth&&auth.signOut().then(()=>location.reload())}
function loginUI(){$('#app').innerHTML=`<div class="card auth2"><h2>Admin login</h2><p class="mut">Mexigo owner access</p><input id="ae" type="email" placeholder="Email"><input id="ap" type="password" placeholder="Password"><button class="btn b w" onclick="doLogin()">Log in</button></div>`}
async function doLogin(){try{await auth.signInWithEmailAndPassword($('#ae').value.trim(),$('#ap').value)}catch(e){toast(e.message)}}
async function loadAll(){const [u,r,p]=await Promise.all([db.collection('users').get(),db.collection('requests').orderBy('createdAt','desc').limit(200).get(),db.collection('plans').get()]);
 A.users=u.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));A.reqs=r.docs.map(d=>({id:d.id,...d.data()}));A.plans=p.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>a.m-b.m)}
function view(){const pend=A.reqs.filter(r=>r.status==='pending').length;
 $('#app').innerHTML=`<div class="seg" style="margin-top:14px">${[['ov','Overview'],['us','Users'],['rq','Requests'+(pend?' ('+pend+')':'')],['pl','Plans'],['lb','Template store'],['ar','Archive']].map(t=>`<button class="${A.tab===t[0]?'on':''}" onclick="A.tab='${t[0]}';view()">${t[1]}</button>`).join('')}</div><div id="tab">${({ov,us,rq,pl,lb,ar})[A.tab]()}</div>`}
function ov(){const c={trial:0,active:0,expired:0,suspended:0};A.users.forEach(u=>c[st(u)]++);const wk=A.users.filter(u=>Date.now()-u.createdAt<7*DAY).length,act=A.users.filter(u=>Date.now()-(u.lastActive||0)<DAY).length;
 const soon=A.users.filter(u=>st(u)!=='suspended'&&u.accessUntil>Date.now()&&left(u)<=3&&left(u)>=0),lost=A.users.filter(u=>st(u)==='expired');
 const mrr=A.users.filter(u=>st(u)==='active').reduce((s,u)=>{const p=A.plans.find(x=>x.id===u.plan);return s+(p?p.m:0)},0);
 const row=u=>`<div class="card li" onclick="userSheet('${u.id}')"><div class="fl"><h4>${esc(u.shop||u.name)}</h4><small class="muted">${esc(u.name)} • ${esc(u.phone||u.email)}</small></div>${pill(st(u))}</div>`;
 return `<div class="stats"><div class="stat"><small>Total users</small><strong>${A.users.length}</strong></div><div class="stat"><small>Paid active</small><strong>${c.active}</strong></div><div class="stat"><small>On trial</small><strong>${c.trial}</strong></div><div class="stat"><small>Expired</small><strong>${c.expired}</strong></div><div class="stat"><small>New (7 days)</small><strong>${wk}</strong></div><div class="stat"><small>Active today</small><strong>${act}</strong></div><div class="stat"><small>Est. monthly revenue</small><strong>${money(mrr)}</strong></div><div class="stat"><small>Pending requests</small><strong>${A.reqs.filter(r=>r.status==='pending').length}</strong></div></div>
 <div class="gh">Ending in 3 days — call now</div><div class="list">${soon.map(row).join('')||'<div class="emptybox">None</div>'}</div><div class="gh">Expired — win back</div><div class="list">${lost.slice(0,15).map(row).join('')||'<div class="emptybox">None</div>'}</div>`}
function us(){const q=A.q.toLowerCase(),l=A.users.filter(u=>(A.f==='all'||st(u)===A.f)&&(A.lead==='all'||(u.lead&&u.lead.status)===A.lead)&&(!q||[u.name,u.shop,u.email,u.phone,u.id].join(' ').toLowerCase().includes(q)));
 return `<input placeholder="Search name, shop, email, phone, user ID…" value="${esc(A.q)}" oninput="A.q=this.value;$('#ul').innerHTML=ulist()"><div class="chips">${['all','trial','active','expired','suspended'].map(f=>`<button class="${A.f===f?'on':''}" onclick="A.f='${f}';view()">${f}</button>`).join('')}</div><div class="chips">${['all',...LEADS].map(f=>`<button class="${A.lead===f?'on':''}" onclick="A.lead='${f}';view()">lead: ${f}</button>`).join('')}</div>
 <button class="btn o w" onclick="csv()">${I('down',16)} Export CSV</button><div class="list" id="ul" style="margin-top:10px">${ulist()}</div>`}
function ulist(){const q=A.q.toLowerCase();return A.users.filter(u=>(A.f==='all'||st(u)===A.f)&&(A.lead==='all'||(u.lead&&u.lead.status)===A.lead)&&(!q||[u.name,u.shop,u.email,u.phone,u.id].join(' ').toLowerCase().includes(q))).map(u=>`<div class="card li" onclick="userSheet('${u.id}')"><div class="fl"><h4>${esc(u.shop||u.name)}</h4><small class="muted">${esc(u.name)} • ${esc(u.phone||u.email)}<br>Last seen ${ago(u.lastActive)} • ${(u.stats&&u.stats.bills)||0} bills • access: ${esc(accInfo(u).planName)} • lead: ${(u.lead&&u.lead.status)||'new'}</small></div><div style="text-align:right">${pill(st(u))}<br><small class="muted">${u.plan==='trial'?'trial':esc(u.plan)} ${st(u)==='expired'?'':left(u)+'d'}</small></div></div>`).join('')||'<div class="emptybox">No users</div>'}
function csv(){const rows=[['Name','Shop','Email','Phone','Plan','Status','Days left','Joined','Last active','Bills','Lead','Note']].concat(A.users.map(u=>[u.name,u.shop,u.email,u.phone,u.plan,st(u),left(u),new Date(u.createdAt).toLocaleDateString(),u.lastActive?new Date(u.lastActive).toLocaleString():'',(u.stats&&u.stats.bills)||0,(u.lead&&u.lead.status)||'',(u.lead&&u.lead.note)||'']));
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([rows.map(r=>r.map(x=>`"${csvSafe(x).replace(/"/g,'""')}"`).join(',')).join('\n')],{type:'text/csv'}));a.download='mexigo-users.csv';a.click()}
/* ---- Phase 6(A): access plan + per-user feature permissions (shared MexigoAccess registry) ---- */
const accPlan=u=>typeof MexigoAccess!=='undefined'?MexigoAccess.planOf(u):'free';
const accInfo=u=>typeof MexigoAccess!=='undefined'?MexigoAccess.resolve(u):{plan:'free',planName:'Free',features:{}};
function accFlags(u){const info=accInfo(u),id=u.id;
 return `<div id="accflags">${(typeof MexigoAccess!=='undefined'?MexigoAccess.features():[]).map(f=>{const on=!!info.features[f.key];return `<label class="card li" style="cursor:pointer;margin:0 0 8px;padding:10px 12px;gap:12px"><input type="checkbox" style="width:22px;height:22px;margin:0;accent-color:var(--b)" ${on?'checked':''} onchange="setFeature('${id}','${f.key}',this.checked)"><div class="fl"><h4>${esc(f.name)}</h4><small class="muted">${esc(f.desc)}</small></div><span class="pill ${on?'ok':''}">${on?'ON':'OFF'}</span></label>`}).join('')}</div>`}
function paintAccess(id,withPlan){const u=A.users.find(x=>x.id===id);if(!u)return;if(withPlan){const sel=$('#accplan');if(sel)sel.value=accPlan(u)}const box=$('#accflags');if(box)box.innerHTML=accFlags(u);const nm=$('#accplanname');if(nm)nm.textContent=accInfo(u).planName}
function watchAccess(id){if(A.liveUn){try{A.liveUn()}catch(e){};A.liveUn=null}
 A.liveUn=db.doc('users/'+id).onSnapshot(s=>{if(!s.exists)return;const d={id,...s.data()},i=A.users.findIndex(x=>x.id===id);if(i>=0)A.users[i]=d;else A.users.push(d);paintAccess(id,true)},()=>{})}
async function setAccessPlan(id){const u=A.users.find(x=>x.id===id),plan=$('#accplan').value;if(!u)return;
 try{await db.doc('users/'+id).update({accessPlan:plan,accessPlanAt:Date.now()});u.accessPlan=plan;paintAccess(id,true);toast('Access plan: '+accInfo(u).planName)}catch(e){toast(e.message)}}
async function setFeature(id,key,on){const u=A.users.find(x=>x.id===id);if(!u)return;u.features={...(u.features||{}),[key]:!!on};paintAccess(id,false);
 try{await db.doc('users/'+id).update({['features.'+key]:!!on});const f=typeof MexigoAccess!=='undefined'?MexigoAccess.feature(key):null;toast((f?f.name:key)+': '+(on?'ON':'OFF'))}catch(e){toast(e.message);try{const s=await db.doc('users/'+id).get();if(s.exists){Object.assign(u,s.data());paintAccess(id,false)}}catch(x){}}}
async function resetAccess(id){const u=A.users.find(x=>x.id===id);if(!u)return;u.features={};paintAccess(id,false);
 try{await db.doc('users/'+id).update({features:{}});toast('Feature overrides cleared — plan defaults applied')}catch(e){toast(e.message)}}
function userSheet(id){const u=A.users.find(x=>x.id===id),s=st(u),ph=(u.phone||'').replace(/\D/g,'');setTimeout(()=>bkInfo(id),50);
 openSheet(`<h3>${esc(u.shop||u.name)}</h3><p class="mut">${esc(u.name)} • ${esc(u.email)}<br>${esc(u.phone||'no phone')} • joined ${new Date(u.createdAt).toLocaleDateString()}<br>${pill(s)} plan: <b>${esc(u.plan)}</b> • ${s==='expired'?'expired':left(u)+' days left'} • branches ${(u.branches||[]).length} • ${(u.stats&&u.stats.bills)||0} bills • ${(u.stats&&u.stats.items)||0} items</p>
 <div class="acts">${ph?`<a class="btn o" href="https://wa.me/${ph.length===10?'91'+ph:ph}" target="_blank">WhatsApp</a><a class="btn o" href="tel:${ph}">Call</a>`:''}<a class="btn o" href="mailto:${esc(u.email)}">Email</a></div>
 <div class="gh">Activate plan</div><div class="fg"><div><label class="lb">Plan</label><select id="ap2">${(A.plans.length?A.plans:DEFAULT_PLANS).map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></div><div><label class="lb">Days</label><select id="ad"><option value="30">30 (monthly)</option><option value="365">365 (yearly)</option><option value="7">7</option><option value="90">90</option></select></div></div><button class="btn b w" onclick="activate('${id}',$('#ap2').value,+$('#ad').value)">Activate</button>
 <div class="acts"><button class="btn o" onclick="upd('${id}',{trialEnds:${Math.max(Date.now(),u.trialEnds||0)}+7*${DAY},accessUntil:${Math.max(Date.now(),u.accessUntil||0)}+7*${DAY},status:'trial',plan:'trial'},'Trial +7 days')">Trial +7 days</button><button class="btn o danger" onclick="upd('${id}',{status:'${s==='suspended'?'active':'suspended'}'},'Updated')">${s==='suspended'?'Unsuspend':'Suspend'}</button></div>
 <div class="gh">Feature permissions <span id="accplanname" style="text-transform:none;letter-spacing:0;color:var(--b)">${esc(accInfo(u).planName)}</span></div>
 <p class="muted" style="font-size:12.5px;margin:0 0 8px;line-height:1.45">Assign an access plan, then flip any feature ON/OFF for this user. Changes save to Firebase immediately and apply on the customer's next load. Overrides are kept when you change the plan.</p>
 <div class="fg"><div class="full"><label class="lb">Access plan</label><select id="accplan" onchange="setAccessPlan('${id}')">${(typeof MexigoAccess!=='undefined'?MexigoAccess.plans():[]).map(p=>`<option value="${p.id}" ${accPlan(u)===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select></div></div>
 <div class="acts" style="margin-bottom:10px"><button class="btn o sm" onclick="resetAccess('${id}')">Use plan defaults</button></div>
 ${accFlags(u)}
 <p class="muted" style="font-size:12px;margin:6px 0 0">ON/OFF overrides apply to this user only. The app uses a LocalStorage cache, so the customer stays offline-safe.</p>
 <div class="gh">Customer data</div><div id="bkinfo" class="muted" style="font-size:13px;margin-bottom:8px">Checking backup…</div><div class="acts"><button class="btn o" onclick="dlUser('${id}')">Download JSON</button><button class="btn o" onclick="pdfUser('${id}')">Make PDF</button></div>
 <div class="gh">Lead</div><select id="ls" onchange="saveLead('${id}')">${LEADS.map(l=>`<option ${((u.lead&&u.lead.status)||'new')===l?'selected':''}>${l}</option>`).join('')}</select><input id="ln" placeholder="Note (e.g. call tomorrow 5pm)" value="${esc((u.lead&&u.lead.note)||'')}" onchange="saveLead('${id}')">`);watchAccess(id)}
async function upd(id,o,m){try{await db.doc('users/'+id).update(o);Object.assign(A.users.find(x=>x.id===id),o);toast(m||'Saved');closeAll();view()}catch(e){toast(e.message)}}
async function activate(id,plan,days){const u=A.users.find(x=>x.id===id),base=Math.max(Date.now(),u.plan!=='trial'?u.planEnds||0:0),ends=base+days*DAY;
 await upd(id,{plan,status:'active',planEnds:ends,accessUntil:ends+GRACE_DAYS*DAY,'lead.status':'converted'},'Plan activated');await loadAll();view()}
async function saveLead(id){try{await db.doc('users/'+id).update({lead:{status:$('#ls').value,note:$('#ln').value}});const u=A.users.find(x=>x.id===id);u.lead={status:$('#ls').value,note:$('#ln').value};toast('Lead saved')}catch(e){toast(e.message)}}
function rq(){return `<div class="list">${A.reqs.map(r=>`<div class="card kc"><div class="row"><b>${esc(r.shop||r.name)} → ${esc(r.planName)}</b><span class="pill ${r.status==='pending'?'low':r.status==='approved'?'ok':'bad'}">${r.status}</span></div><small class="muted">${esc(r.name)} • ${esc(r.phone||r.email)} • ${r.period} • ${money(r.price)} • ${ago(r.createdAt)}</small>${r.status==='pending'?`<div class="acts"><button class="btn b sm" onclick="approve('${r.id}')">Approve & activate</button><button class="btn o sm" onclick="reject('${r.id}')">Reject</button></div>`:''}</div>`).join('')||'<div class="emptybox">No requests</div>'}</div>`}
async function approve(id){const r=A.reqs.find(x=>x.id===id);await activate(r.uid,r.planId,r.period==='yearly'?365:30);await db.doc('requests/'+id).update({status:'approved'});await loadAll();view()}
async function reject(id){await db.doc('requests/'+id).update({status:'rejected'});await loadAll();view()}
function pl(){const l=A.plans.length?A.plans:[];return `${l.length?'':'<p class="muted">No plans saved yet — the app shows sample plans. Tap below to save them, then edit prices.</p><button class="btn b w" onclick="seed()">Save sample plans to Firebase</button>'}<div class="list">${l.map(p=>`<div class="card li" onclick="planSheet('${p.id}')"><div class="fl"><h4>${esc(p.name)}</h4><small class="muted">${money(p.m)}/mo • ${money(p.y)}/yr • ${p.limits.branches} branches</small></div>${I('right',16)}</div>`).join('')}</div>${l.length?`<button class="btn o w" style="margin-top:10px" onclick="planSheet('new')">+ New plan</button>`:''}`}
async function seed(){for(const p of DEFAULT_PLANS)await db.doc('plans/'+p.id).set(p);await loadAll();view();toast('Plans saved')}
function planSheet(id){const p=id==='new'?{id:'',name:'',tag:'',m:0,y:0,was:0,limits:{branches:1,devices:1},cloud:false,pop:false,link:'',feat:[]}:A.plans.find(x=>x.id===id),f=(k,l,v,t='text')=>`<div><label class="lb">${l}</label><input id="p_${k}" type="${t}" value="${esc(v)}"></div>`;
 openSheet(`<h3>${id==='new'?'New plan':esc(p.name)}</h3><div class="fg">${f('name','Name',p.name)}${f('tag','Tagline',p.tag)}${f('m','Monthly ₹',p.m,'number')}${f('y','Yearly ₹ (total)',p.y,'number')}${f('was','Strike-through ₹',p.was,'number')}${f('br','Branches',p.limits.branches,'number')}${f('dv','Devices',p.limits.devices,'number')}<div><label class="lb">Cloud sync</label><select id="p_cloud"><option value="1" ${p.cloud?'selected':''}>Yes</option><option value="0" ${!p.cloud?'selected':''}>No</option></select></div><div><label class="lb">Label designer</label><select id="p_des"><option value="1" ${p.designer?'selected':''}>Yes</option><option value="0" ${!p.designer?'selected':''}>No</option></select></div><div><label class="lb">Most popular</label><select id="p_pop"><option value="0">No</option><option value="1" ${p.pop?'selected':''}>Yes</option></select></div><div class="full">${f('link','Payment link (Razorpay / UPI link, optional)',p.link)}</div><div class="full"><label class="lb">Features (one per line)</label><textarea id="p_feat" rows="6" style="width:100%">${esc((p.feat||[]).join('\n'))}</textarea></div></div><button class="btn b w" onclick="savePlan('${id}')">Save</button>${id!=='new'?`<button class="btn o w danger" style="margin-top:8px" onclick="delPlan('${id}')">Delete</button>`:''}`)}
async function savePlan(id){const g=k=>$('#p_'+k).value,pid=id==='new'?g('name').toLowerCase().replace(/[^a-z0-9]+/g,'-'):id;if(!pid)return toast('Enter a name');
 await db.doc('plans/'+pid).set({id:pid,name:g('name'),tag:g('tag'),m:+g('m'),y:+g('y'),was:+g('was'),limits:{branches:+g('br')||1,devices:+g('dv')||1},cloud:g('cloud')==='1',designer:g('des')==='1',pop:g('pop')==='1',link:g('link').trim(),feat:g('feat').split('\n').map(x=>x.trim()).filter(Boolean)});closeAll();await loadAll();view();toast('Plan saved')}
async function delPlan(id){if(!(await mxAdminConfirm('Delete plan?','Delete')))return;await db.doc('plans/'+id).delete();closeAll();await loadAll();view()}

/* ---------- customer data archive (JSON files in the owner's Google Drive, PDF on demand) ---------- */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function lib(u){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(new Error('Could not load Google script'));document.head.appendChild(s)})}
const GA={tok:null,exp:0,async token(){if(this.tok&&Date.now()<this.exp)return this.tok;if(!GOOGLE_CLIENT_ID)throw new Error('Set GOOGLE_CLIENT_ID in firebase-config.js');if(!window.google)await lib('https://accounts.google.com/gsi/client');
 return new Promise((ok,no)=>google.accounts.oauth2.initTokenClient({client_id:GOOGLE_CLIENT_ID,scope:'https://www.googleapis.com/auth/drive.file',callback:r=>{if(r.error)return no(new Error(r.error));this.tok=r.access_token;this.exp=Date.now()+(r.expires_in-60)*1000;ok(this.tok)}}).requestAccessToken())},
 async api(url,o={}){const t=await this.token(),r=await fetch(url,{...o,headers:{...(o.headers||{}),Authorization:'Bearer '+t}});if(!r.ok)throw new Error('Drive '+r.status);return r.json()},
 async folder(){const q=encodeURIComponent("name='Mexigo Archive' and mimeType='application/vnd.google-apps.folder' and trashed=false"),f=await this.api('https://www.googleapis.com/drive/v3/files?fields=files(id)&q='+q);if(f.files.length)return f.files[0].id;
  return (await this.api('https://www.googleapis.com/drive/v3/files',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Mexigo Archive',mimeType:'application/vnd.google-apps.folder'})})).id},
 async put(fid,name,text){const q=encodeURIComponent(`name='${name.replace(/'/g,'')}' and '${fid}' in parents and trashed=false`),f=await this.api('https://www.googleapis.com/drive/v3/files?fields=files(id)&q='+q);
  if(f.files.length)return this.api(`https://www.googleapis.com/upload/drive/v3/files/${f.files[0].id}?uploadType=media`,{method:'PATCH',headers:{'Content-Type':'application/json'},body:text});
  const b='bl'+Date.now();return this.api('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart',{method:'POST',headers:{'Content-Type':'multipart/related; boundary='+b},body:`--${b}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify({name,parents:[fid],mimeType:'application/json'})}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${text}\r\n--${b}--`})}};
async function decodeBk(d){if(d.gz&&window.DecompressionStream){const bin=atob(d.data),u=Uint8Array.from(bin,c=>c.charCodeAt(0));return new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text()}return decodeURIComponent(escape(atob(d.data)))}
async function bkDocs(uid){const q=await db.collection('users/'+uid+'/backups').get();return q.docs.map(d=>({branch:d.id,...d.data()}))}
async function bkInfo(id){const el=$('#bkinfo');if(!el)return;try{const l=await bkDocs(id);el.innerHTML=l.length?l.map(b=>`Branch ${esc(b.branch)}: ${new Date(b.at).toLocaleString('en-IN')} • ${Math.max(1,Math.round(b.csize/1024))} KB • ${b.items} items • ${b.bills} bills`).join('<br>'):'No cloud backup yet'}catch(e){el.textContent='Cannot read backup ('+(e.code||e.message)+')'}}
async function dlUser(id){const u=A.users.find(x=>x.id===id),l=await bkDocs(id);if(!l.length)return toast('No backup for this user');for(const b of l){const t=await decodeBk(b),a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'application/json'}));a.download=`${(u.shop||u.name||'user').replace(/\W+/g,'_')}_${id.slice(0,6)}_${b.branch}.json`;a.click();await sleep(400)}}
async function pdfUser(id){const u=A.users.find(x=>x.id===id),l=await bkDocs(id);if(!l.length)return toast('No backup for this user');let h='';
 for(const b of l){const o=JSON.parse(await decodeBk(b)),rows=(a,f)=>(a||[]).map(f).join('');
  h+=`<h2>${esc(u.shop||u.name)} — ${esc(b.branch)} branch</h2><p>${esc(u.name)} • ${esc(u.email)} • ${esc(u.phone||'')}<br>Backup taken ${new Date(b.at).toLocaleString('en-IN')} • ${(o.prods||[]).length} items • ${(o.custs||[]).length} customers • ${(o.bills||[]).length} bills</p>
  <h3>Items</h3><table><tr><th>Item</th><th>Category</th><th>Price</th><th>Stock</th></tr>${rows(o.prods,p=>`<tr><td>${esc(p.name)}</td><td>${esc(p.cat)}</td><td>${p.price}</td><td>${p.stock}</td></tr>`)}</table>
  <h3>Customers</h3><table><tr><th>Name</th><th>Mobile</th><th>Due</th></tr>${rows(o.custs,c=>`<tr><td>${esc(c.name)}</td><td>${esc(c.phone||'')}</td><td>${c.due||0}</td></tr>`)}</table>
  <h3>Bills</h3><table><tr><th>No</th><th>Date</th><th>Customer</th><th>Payment</th><th>Total</th><th>Status</th></tr>${rows((o.bills||[]).slice(0,1500),x=>`<tr><td>${x.no}</td><td>${new Date(x.t).toLocaleString('en-IN')}</td><td>${esc(x.cust||'')}</td><td>${x.pay}</td><td>${x.total}</td><td>${x.cancelled?'Cancelled':''}</td></tr>`)}</table>`}
 closeAll();let r=$('#rep');if(!r){r=document.createElement('div');r.id='rep';document.body.appendChild(r)}r.innerHTML=h;setTimeout(()=>window.print(),200)}
function ar(){return `<div class="panel card"><h3>Customer data archive</h3><p class="muted" style="font-size:13px;line-height:1.5">Each customer's data is saved as one small JSON backup in Firebase. Connect <b>your own</b> Google Drive and press Archive: a file per customer is saved in the folder <b>Mexigo Archive</b> (updated, not duplicated). When a customer leaves, open them in <b>Users</b> and press <b>Make PDF</b> to give them a printable copy.</p>
 <p class="muted" style="font-size:12.5px">${GOOGLE_CLIENT_ID?'Google client id found.':'<b class="danger">GOOGLE_CLIENT_ID is empty</b> — see FIREBASE-SETUP.txt, step "Drive archive".'}</p>
 <button class="btn b w" onclick="archiveAll()">${I('cloud',18)} Connect Drive & archive all customers</button><div id="arlog" class="muted" style="font-size:13px;margin-top:10px"></div></div>
 <div class="panel card"><h3>Notion</h3><p class="muted" style="font-size:13px;line-height:1.5">Notion does not allow direct connections from a web page, so it needs a small server. Use Google Drive for archiving; for reporting you can import any exported CSV into Notion.</p></div>`}
async function archiveAll(){const log=$('#arlog'),say=t=>{log.innerHTML+=t+'<br>'};log.innerHTML='';try{const fid=await GA.folder();let n=0,m=0;for(const u of A.users){const l=await bkDocs(u.id).catch(()=>[]);for(const b of l){const t=await decodeBk(b);await GA.put(fid,`${(u.shop||u.name||'user').replace(/\W+/g,'_')}_${u.id.slice(0,6)}_${b.branch}.json`,t);n++}if(!l.length)m++}say(`Done: ${n} file(s) saved to Google Drive > Mexigo Archive. ${m} customer(s) have no backup yet.`)}catch(e){say('<span class="danger">'+esc(e.message)+'</span>')}}

/* shims so the shared label designer (labeldesign.js) can run inside the admin page */
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const inr=n=>'₹'+(Math.round((+n||0)*100)/100).toLocaleString('en-IN');
const V={},AFTER={},DB={d:{labels:[],prods:[],custs:[],set:{bcOn:true,conn:'browser'}},save(){}};
const Native={on:false,has:()=>false,raw(){}},Thermal={send:()=>Promise.resolve()},Paper={dots:()=>384},Print={raw(){}},Dlg={confirm(m,f){if(window.confirm(m))f()}};
function render(){}

/* CORE: storage, helpers, router, drawer, themes, sheet */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const inr=n=>'₹'+(Math.round((+n||0)*100)/100).toLocaleString('en-IN');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const fmtD=t=>new Date(t).toLocaleString('en-IN',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
const V={},AFTER={};
const DEF={set:{name:'My Shop',addr:'',phone:'',gstin:'',head:'TAX INVOICE',hdr:'',foot:'Thank you! Visit again.',terms:'',pay:'',paper:'80',font:12,margin:2,a4Margin:12,a5Margin:8,copies:1,tpl:'classic',gst:true,logo:'',bcOn:true,kotOn:false,conn:'browser',pname:'',style:'txt',cw:0},
 cats:[],prods:[],custs:[],sups:[],bills:[],buys:[],rets:[],prets:[],kots:[],labels:[],quotes:[],seq:1,kseq:1,rseq:1,qseq:1,did:'',sy:{h:{},stk:{},due:{},seen:{},since:0,bid:''}};
const DB={get k(){const b=(typeof Branch!=='undefined'&&Branch.cur)||'main';return b==='main'?'mx_pos_v2':'mx_pos_v2_'+b},d:null,
 load(){let x=null;try{x=JSON.parse(localStorage.getItem(this.k))}catch(e){}
  const d=this.d=Object.assign(structuredClone(DEF),x||{});d.set=Object.assign({},DEF.set,d.set);d.sy=Object.assign({},DEF.sy,d.sy);if(!d.did)d.did=uid();
  if(!x){d.cats=['Grocery','Snacks','Drinks'];d.prods=[['Rice 1kg','Grocery',60,48,5,50],['Sugar 1kg','Grocery',45,38,5,40],['Biscuit Pack','Snacks',10,8,12,100],['Chips','Snacks',20,16,12,60],['Cold Drink','Drinks',40,32,18,30],['Water Bottle','Drinks',20,12,0,80]].map(p=>({id:uid(),name:p[0],cat:p[1],price:p[2],cost:p[3],gst:p[4],stock:p[5],min:10,bc:'',img:''}));this.save()}},
 raw(){localStorage.setItem(this.k,JSON.stringify(this.d))},
 save(){this.raw();if(typeof Cloud!=='undefined'){Cloud.touch();if(Cloud.prefsTouch)Cloud.prefsTouch()}}};
const ME={name:'Owner',role:'owner'},can=()=>true;
const THEMES=[['royal','Royal Blue','#1F5BFF','#0B3BD6'],['dark','Dark','#22C55E','#000000'],['ocean','Ocean','#0A93C9','#066E9C'],['light','Light','#FFFFFF','#000000'],['emerald','Emerald','#12A150','#0A6B36'],['rose','Rose','#E11D69','#A3124B']];
const THEME_IDS=THEMES.map(t=>t[0]);
(()=>{const t=document.documentElement.dataset.theme;if(!THEME_IDS.includes(t)){document.documentElement.dataset.theme='royal';try{localStorage.removeItem('mx_theme')}catch(e){}}})();
const MENU=[
 {t:'Sell',items:[['home','home','Dashboard'],['billing','receipt','Fast Billing'],['scanbill','scan','Scan Billing'],['bills','file','All Bills'],['kot','kot','KOT Management'],['creditnote','file','Credit Note'],['salesreturn','undo','Sales Return'],['returns','truck','Purchase Returns']]},
 {t:'Buy & Stock',items:[['stock','store','Inventory & Purchase'],['products','box','Products & Categories'],['suppliers','truck','Suppliers']]},
 {t:'People',items:[['customers','users','Customers'],['suppliers','truck','Suppliers']]},
 {t:'Insights',items:[['reports','chart','Reports']]},
 {t:'Tools',items:[['labels','tag','Label Designer'],['settings','printer','Printers & Bill Format']]},
 {t:'Account',items:[['account','user','Account'],['plans','crown','Plans & Pricing'],['settings','sliders','Settings']]}];
function menuLinks(cur=location.hash.slice(1)||'home'){return MENU.map(g=>`<h5>${g.t}</h5>`+g.items.map(m=>`<a class="${m[0]===cur?'on':''}" onclick="go('${m[0]}')"${m[0]===cur?' aria-current="page"':''}>${I(m[1],21)} ${m[2]}</a>`).join('')).join('')}
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2300)}
function openSheet(h){$('#sheet-body').innerHTML=`<button class="sx" onclick="closeAll()" aria-label="Close">${I('x',18)}</button>`+h;$('#sheet').scrollTop=0;$('#sheet').classList.add('open');$('#ov').classList.add('on')}
function closeAll(){$$('video').forEach(v=>{v.srcObject&&v.srcObject.getTracks().forEach(t=>t.stop());v.remove()});$('#sheet').classList.remove('open');$('#drawer').classList.remove('open');$('#ov').classList.remove('on')}

/* Shared themed menu (bottom sheet). mxMenu(anchorEl, options, selectedValue, onPick). */
const MX_TICK='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
let mxMenuOpen=false,mxMenuCb=null,mxMenuGuard=false;
function mxMenuKey(e){if(e.key==='Escape'){e.preventDefault();mxMenuClose(true)}}
function mxMenuPop(){if(mxMenuOpen)mxMenuClose(false)}
function mxMenuClose(back){if(!mxMenuOpen)return;mxMenuOpen=false;const ov=$('#mx-menu-ov');if(ov)ov.remove();document.removeEventListener('keydown',mxMenuKey);window.removeEventListener('popstate',mxMenuPop);mxMenuCb=null;
 if(back&&mxMenuGuard){mxMenuGuard=false;try{history.back()}catch(e){}}else mxMenuGuard=false}
function mxMenu(anchor,options,selected,onPick,title){mxMenuClose(false);mxMenuCb=onPick;
 const ov=document.createElement('div');ov.id='mx-menu-ov';ov.className='mx-menu-ov';
 const card=document.createElement('div');card.className='mx-menu-card';card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-label',title||'Select');
 card.innerHTML=`<div class="mx-menu-grab" aria-hidden="true"></div>
  <div class="mx-menu-head"><div class="mx-menu-title">${esc(title||'Select')}</div><button type="button" class="mx-menu-x" aria-label="Close">${I('x',16)}</button></div>
  <div class="mx-menu-list" role="menu">`+(options||[]).map(o=>`<button type="button" class="mx-menu-item ${o.value===selected?'on':''}" role="menuitemradio" aria-checked="${o.value===selected}" data-v="${esc(o.value)}"><span class="mx-menu-label">${esc(o.label)}</span>${o.value===selected?`<span class="mx-menu-tick">${MX_TICK}</span>`:''}</button>`).join('')+`</div>`;
 ov.appendChild(card);document.body.appendChild(ov);
 card.querySelector('.mx-menu-x').addEventListener('click',()=>mxMenuClose(true));
 card.querySelectorAll('.mx-menu-item').forEach(b=>b.addEventListener('click',()=>{const v=b.getAttribute('data-v'),f=mxMenuCb;mxMenuClose(true);if(f)f(v)}));
 ov.addEventListener('click',e=>{if(e.target===ov)mxMenuClose(true)});
 mxMenuOpen=true;document.addEventListener('keydown',mxMenuKey);window.addEventListener('popstate',mxMenuPop);
 try{history.pushState({mxMenu:1},'');mxMenuGuard=true}catch(e){mxMenuGuard=false}
 const first=card.querySelector('.mx-menu-item.on')||card.querySelector('.mx-menu-item');if(first&&first.focus)try{first.focus({preventScroll:true})}catch(e){first.focus()}}
const curTheme=()=>{const t=document.documentElement.dataset.theme;return THEME_IDS.includes(t)?t:'royal'};
function openDrawer(){const c=curTheme(),cur=location.hash.slice(1)||'home',tn=(THEMES.find(t=>t[0]===c)||THEMES[0])[1];
 $('#drawer').innerHTML=`<div class="dh"><div class="logo"><i class="wm"><span class="wmx">mexi</span><span class="wmg">go</span></i></div><button class="ib" onclick="closeAll()">${I('x',20)}</button></div>
 <a class="dme" onclick="newBillGo()">${I('plus',22)}<div>New Bill<small>Start touch billing</small></div></a>
 ${menuLinks(cur)}
 <button class="dthr" onclick="themeSheet()"><span>Theme:</span><b>${tn}</b>${I('right',16)}</button>`;
 $('#drawer').classList.add('open');$('#ov').classList.add('on')}
function themeSheet(){const c=curTheme();
 openSheet(`<h3>Theme</h3><p class="mut">Choose how Mexigo looks</p><div class="dth dths">${THEMES.map(t=>`<button class="${t[0]===c?'on':''}" onclick="setTheme('${t[0]}',1)"><i style="--c:${t[2]};--bgc:${t[3]}">${t[0]===c?I('check',16):''}</i><span>${t[1]}</span></button>`).join('')}</div>`)}
function setTheme(n,silent){if(!THEME_IDS.includes(n))n='royal';document.documentElement.dataset.theme=n;localStorage.setItem('mx_theme',n);if(silent)themeSheet();else openDrawer()}
function go(n){closeAll();if(location.hash==='#'+n)render();else location.hash=n}
function newBillGo(){closeAll();if(typeof Cart!=='undefined'&&Cart.items.length)tabNew();else go('billing')}
function hdr(){if(typeof hdrBT==='function')hdrBT();const p=typeof Cloud!=='undefined'&&Cloud.prof,e=$('#hset');if(e)e.innerHTML=p?`<span class="avt">${esc((p.name||p.email||'U')[0].toUpperCase())}</span>`:I('user',22)}
function render(){if(typeof Cloud!=='undefined'&&Cloud.gate)return Cloud.screen();hdr();let n=location.hash.slice(1)||'home';if(!V[n])n='home';if(typeof MexigoAccess!=='undefined'){const af=MexigoAccess.routeFeature(n);if(af&&!MexigoAccess.can(af)){MexigoAccess.pending=n;n='upgrade'}}if(typeof Cloud!=='undefined'&&Cloud.blocked()&&!['plans','account','settings'].includes(n))n='paywall';document.body.classList.toggle('posmode',n==='billing'||n==='fastcalc');
 document.body.classList.toggle('calcmode',n==='fastcalc');document.body.classList.toggle('scanmode',n==='scanbill');$('#app').innerHTML=V[n]();(AFTER[n]||(()=>{}))();window.scrollTo(0,0);
 const L=[['home','home','Home'],['bills','receipt','Bills'],['fab','plus','New Bill'],['labels','tag','Labels'],['parties','store','Stock/Parties']];
 const navOn=k=>k==='parties'?['parties','stock','customers','suppliers','products','party'].includes(n):k==='bills'?['bills','billing'].includes(n):k===n;
 $('#nav').innerHTML=n==='billing'?'':L.map(m=>m[0]==='fab'?`<a class="fab" onclick="newBillGo()" aria-label="New Bill">${I('plus',30)}<span class="lab">New Bill</span></a>`:`<a class="${navOn(m[0])?'on':''}" onclick="go('${m[0]}')">${I(m[1],22)}<span>${m[2]}</span></a>`).join('')}

/* In-app dialogs (replace browser confirm/prompt so no website address shows) */
const Dlg={cb:null,
 confirm(msg,ok,o={}){this.cb=ok;openSheet(`<h3>${esc(o.title||'Please confirm')}</h3><p class="mut" style="margin:6px 0 18px;line-height:1.45">${esc(msg)}</p><div class="acts"><button class="btn o" onclick="closeAll()">Cancel</button><button class="btn ${o.danger?'dng':'b'}" onclick="Dlg.go()">${esc(o.yes||'OK')}</button></div>`)},
 prompt(title,label,def,ok,btn){this.cb=ok;openSheet(`<h3>${esc(title)}</h3><label class="lb">${esc(label)}</label><input id="dlgin" value="${esc(def)}" onkeydown="if(event.key==='Enter')Dlg.go(1)"><div class="acts"><button class="btn o" onclick="closeAll()">Cancel</button><button class="btn b" onclick="Dlg.go(1)">${esc(btn||'Save')}</button></div>`);setTimeout(()=>{const e=$('#dlgin');e&&e.focus()},350)},
 go(p){const v=p?($('#dlgin')||{}).value:undefined,f=this.cb;closeAll();this.cb=null;f&&f(v)}};

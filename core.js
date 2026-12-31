/* CORE: storage, helpers, router, drawer, themes, sheet */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* CSV/Excel export: neutralise formula cells, leave real numbers (-250, +40.5) untouched. */
const csvSafe=s=>{s=String(s??'');if(!s)return s;return /^\s*[=+\-@\t\r]/.test(s)&&!/^[+-]?\d+(\.\d+)?$/.test(s.trim())?"'"+s:s};
const inr=n=>'₹'+(Math.round((+n||0)*100)/100).toLocaleString('en-IN');
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const fmtD=t=>new Date(t).toLocaleString('en-IN',{day:'2-digit',month:'short',hour:'2-digit',minute:'2-digit'});
const V={},AFTER={};
const DEF={set:{name:'My Shop',addr:'',phone:'',gstin:'',head:'TAX INVOICE',hdr:'',foot:'Thank you! Visit again.',terms:'',pay:'',paper:'80',font:12,margin:2,a4Margin:12,a5Margin:8,copies:1,tpl:'classic',gst:true,logo:'',bcOn:true,kotOn:false,conn:'browser',pname:'',style:'txt',cw:0},
 cats:[],prods:[],custs:[],sups:[],bills:[],buys:[],rets:[],prets:[],kots:[],labels:[],quotes:[],seq:1,kseq:1,rseq:1,qseq:1,did:'',sy:{h:{},stk:{},due:{},seen:{},since:0,bid:'',boot:false}};
const SEED_CATS=['Grocery','Snacks','Drinks'];
const SEED_PRODS=[['Rice 1kg','Grocery',60,48,5,50],['Sugar 1kg','Grocery',45,38,5,40],['Biscuit Pack','Snacks',10,8,12,100],['Chips','Snacks',20,16,12,60],['Cold Drink','Drinks',40,32,18,30],['Water Bottle','Drinks',20,12,0,80]];
const DB={get k(){const b=(typeof Branch!=='undefined'&&Branch.cur)||'main';return b==='main'?'mx_pos_v2':'mx_pos_v2_'+b},d:null,
 load(){let x=null;try{x=JSON.parse(localStorage.getItem(this.k))}catch(e){}this.fresh=!x;
  const d=this.d=Object.assign(structuredClone(DEF),x||{});d.set=Object.assign({},DEF.set,d.set);d.sy=Object.assign({},DEF.sy,d.sy);if(!d.did)d.did=uid();
  if(!x){d.cats=SEED_CATS.slice();d.prods=SEED_PRODS.map(p=>({id:uid(),name:p[0],cat:p[1],price:p[2],cost:p[3],gst:p[4],stock:p[5],min:10,bc:'',img:''}));this.save()}},
 raw(){localStorage.setItem(this.k,JSON.stringify(this.d))},
 save(){this.raw();if(typeof Cloud!=='undefined'){Cloud.touch();if(Cloud.prefsTouch)Cloud.prefsTouch()}}};
const ME={name:'Owner',role:'owner'},can=()=>true;
const THEMES=[['royal','Royal Blue','#1F5BFF','#0B3BD6'],['dark','Dark','#22C55E','#000000'],['ocean','Ocean','#0A93C9','#066E9C'],['light','Light','#FFFFFF','#000000'],['emerald','Emerald','#12A150','#0A6B36'],['rose','Rose','#E11D69','#A3124B']];
const THEME_IDS=THEMES.map(t=>t[0]);
const DEFAULT_THEME='dark';
(()=>{const t=document.documentElement.dataset.theme;if(!THEME_IDS.includes(t)){document.documentElement.dataset.theme=DEFAULT_THEME;try{localStorage.removeItem('mx_theme')}catch(e){}}})();
const MENU=[
 {t:'Sell',items:[['home','home','Dashboard'],['billing','receipt','Fast Billing'],['scanbill','scan','Scan Billing'],['bills','file','All Bills'],['kot','kot','KOT Management'],['creditnote','file','Credit Note'],['salesreturn','undo','Sales Return'],['returns','truck','Purchase Returns']]},
 {t:'Buy & Stock',items:[['stock','store','Inventory & Purchase'],['products','box','Products & Categories'],['suppliers','truck','Suppliers']]},
 {t:'People',items:[['customers','users','Customers'],['suppliers','truck','Suppliers']]},
 {t:'Insights',items:[['reports','chart','Reports']]},
 {t:'Tools',items:[['labels','tag','Label Designer'],['settings/connect','printer','Connect printer']]},
 {t:'Account',items:[['account','user','Account'],['plans','crown','Plans & Pricing'],['settings','sliders','Settings']]}];
function menuLinks(cur=location.hash.slice(1)||'home'){return MENU.map(g=>`<h5>${g.t}</h5>`+g.items.map(m=>`<a class="${m[0]===cur?'on':''}" onclick="go('${m[0]}')"${m[0]===cur?' aria-current="page"':''}>${I(m[1],21)} ${m[2]}</a>`).join('')).join('')}
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2300)}
function openSheet(h,cls){$('#sheet-body').innerHTML=`<button class="sx" onclick="closeAll()" aria-label="Close">${I('x',18)}</button>`+h;$('#sheet').classList.toggle('ldbottom',cls==='bottom');$('#sheet').scrollTop=0;$('#sheet').classList.add('open');$('#ov').classList.add('on');try{mxEnhanceSelects($('#sheet-body'))}catch(e){}}
function closeAll(){$$('video').forEach(v=>{v.srcObject&&v.srcObject.getTracks().forEach(t=>t.stop());v.remove()});$('#sheet').classList.remove('open');$('#drawer').classList.remove('open');$('#ov').classList.remove('on')}

/* Shared themed menu (bottom sheet). mxMenu(anchorEl, options, selectedValue, onPick). */
const MX_TICK='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
let mxMenuOpen=false,mxMenuCb=null,mxMenuGuard=false,mxMenuPrev=0,mxMenuStale=false;
function mxSeq(){try{return (history.state&&+history.state.mxSeq)||0}catch(e){return 0}}
function mxMenuKey(e){if(e.key==='Escape'){e.preventDefault();mxMenuClose(true)}}
function mxMenuPop(e){if(mxMenuOpen&&((e&&e.state&&(+e.state.mxSeq||0))||0)===mxMenuPrev)mxMenuClose(false)}
function mxMenuClose(back,defer){if(!mxMenuOpen)return;mxMenuOpen=false;const ov=$('#mx-menu-ov');if(ov)ov.remove();document.removeEventListener('keydown',mxMenuKey);window.removeEventListener('popstate',mxMenuPop);mxMenuCb=null;
 if(back&&mxMenuGuard){mxMenuGuard=false;if(defer){mxMenuStale=true;return}try{history.back()}catch(e){}}else mxMenuGuard=false}
function mxMenu(anchor,options,selected,onPick,title,menuOpts){mxMenuClose(false);mxMenuCb=onPick;
 const opts=options||[],searchable=opts.length>8;
 const ov=document.createElement('div');ov.id='mx-menu-ov';ov.className='mx-menu-ov';
 const card=document.createElement('div');card.className='mx-menu-card'+(menuOpts&&menuOpts.select?' mx-menu-select':'');card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-label',title||'Select');
 card.innerHTML=`<div class="mx-menu-grab" aria-hidden="true"></div>
  <div class="mx-menu-head"><div class="mx-menu-title">${esc(title||'Select')}</div><button type="button" class="mx-menu-x" aria-label="Close">${I('x',16)}</button></div>
  ${searchable?'<div class="mx-menu-search"><input type="search" id="mx-menu-q" placeholder="Search" autocomplete="off" aria-label="Search options"></div>':''}
  <div class="mx-menu-list" role="menu">`+opts.map(o=>{const on=o.value===selected;return `<button type="button" class="mx-menu-item ${on?'on':''}" role="menuitemradio" aria-checked="${on}" data-v="${esc(o.value)}"${o.disabled?' disabled aria-disabled="true"':''}><span class="mx-menu-label">${esc(o.label)}</span>${on?`<span class="mx-menu-tick">${MX_TICK}</span>`:''}</button>`}).join('')+`</div>`;
 ov.appendChild(card);document.body.appendChild(ov);
 const anchored=opts.length<=6&&anchor&&anchor.getBoundingClientRect;
 if(anchored){try{const r=anchor.getBoundingClientRect(),vw=window.innerWidth,vh=window.innerHeight;ov.classList.add('mx-menu-anchored');card.classList.add('mx-menu-pop');const width=Math.max(200,Math.min(340,r.width||240,vw-16));card.style.width=width+'px';const want=Math.min(vh*.7,opts.length*52+78),below=r.bottom+6,topFit=vh-8-below;let top,maxH;if(topFit>=Math.min(want,160)){top=below;maxH=Math.min(want,topFit)}else{const above=Math.max(0,r.top-14);maxH=Math.min(want,Math.max(140,above));top=Math.max(8,r.top-6-maxH)}card.style.maxHeight=Math.round(maxH)+'px';card.style.top=Math.round(top)+'px';card.style.left=Math.round(Math.max(8,Math.min(r.left,vw-width-8)))+'px'}catch(e){}}
 const list=card.querySelector('.mx-menu-list');
 card.querySelector('.mx-menu-x').addEventListener('click',()=>mxMenuClose(true));
 list.addEventListener('click',e=>{const b=e.target.closest('.mx-menu-item');if(!b||b.disabled)return;const v=b.getAttribute('data-v'),f=mxMenuCb;mxMenuClose(true,true);try{if(f)f(v)}finally{if(mxMenuStale){mxMenuStale=false;try{history.back()}catch(e){}}}});
 if(searchable){const q=card.querySelector('#mx-menu-q');q.addEventListener('input',()=>{const s=q.value.trim().toLowerCase();list.querySelectorAll('.mx-menu-item').forEach(b=>{b.style.display=(!s||b.textContent.toLowerCase().includes(s))?'':'none'})});q.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const b=[...list.querySelectorAll('.mx-menu-item')].find(x=>x.style.display!=='none'&&!x.disabled);if(b)b.click()}})}
 ov.addEventListener('click',e=>{if(e.target===ov)mxMenuClose(true)});
 mxMenuOpen=true;document.addEventListener('keydown',mxMenuKey);window.addEventListener('popstate',mxMenuPop);
 if(mxMenuStale){mxMenuStale=false;const hp=mxMenuPrev;try{history.replaceState({mxSeq:hp+1,mxMenu:1},'');mxMenuGuard=true}catch(e){mxMenuGuard=false}}
 else{const hp=mxSeq();mxMenuPrev=hp;try{history.pushState({mxSeq:hp+1,mxMenu:1},'');mxMenuGuard=true}catch(e){mxMenuGuard=false}}
 const first=card.querySelector('.mx-menu-item.on:not(:disabled)')||card.querySelector('.mx-menu-item:not(:disabled)')||card.querySelector('.mx-menu-item');if(first&&first.focus)try{first.focus({preventScroll:true})}catch(e){first.focus()}}

/* Themed select enhancer: keeps the native select in the DOM and opens mxMenu instead of the OS picker. */
const MX_CHEV='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
let mxSelStarted=false,mxSelTimer=null;

function mxSelSkip(sel){if(!sel||sel.tagName!=='SELECT'||sel.__mx||sel.getAttribute('data-mx')||sel.hasAttribute('data-native'))return true;
 if(sel.multiple||(sel.size&&sel.size>1))return true;
 if(sel.closest&&sel.closest('#printarea'))return true;
 return false}

function mxSelTitle(sel){try{const l=sel.labels&&sel.labels[0];if(l&&l.textContent.trim())return l.textContent.trim().replace(/\s+/g,' ')}catch(e){}
 const al=sel.getAttribute&&sel.getAttribute('aria-label');if(al&&al.trim())return al.trim();
 let host=sel,p=sel.parentNode;if(p&&p.classList&&p.classList.contains('mx-select-wrap')){host=p;p=p.parentNode}
 if(host){const prev=host.previousElementSibling;if(prev&&prev.tagName==='LABEL'&&prev.textContent.trim())return prev.textContent.trim().replace(/\s+/g,' ')}
 if(p){const lab=p.children&&[...p.children].find(c=>c.tagName==='LABEL');if(lab&&lab.textContent.trim())return lab.textContent.trim().replace(/\s+/g,' ')}
 return 'Select'}

function mxSelSync(sel){const btn=sel&&sel.__mxBtn;if(!btn)return;
 const opt=sel.selectedIndex>=0?sel.options[sel.selectedIndex]:null,txt=opt?String(opt.textContent||opt.label||'').trim():'';
 const v=btn.querySelector('.mx-select-val');if(v)v.textContent=txt||'Select';
 btn.disabled=!!sel.disabled;if(sel.disabled)btn.setAttribute('aria-disabled','true');else btn.removeAttribute('aria-disabled');
 const cls='mx-select-btn'+(sel.className?' '+sel.className:'');if(btn.className!==cls)btn.className=cls;
 const t=mxSelTitle(sel);btn.setAttribute('aria-label',t+(txt?': '+txt:''));
 if(sel.required)btn.setAttribute('aria-required','true');else btn.removeAttribute('aria-required')}

function mxEnhanceSelect(sel){if(mxSelSkip(sel))return false;
 let wrap=null;
 try{
  sel.__mx=1;sel.setAttribute('data-mx','1');sel.setAttribute('tabindex','-1');
  wrap=document.createElement('span');wrap.className='mx-select-wrap'+(sel.classList&&sel.classList.contains('ds-reg-filter')?' mx-select-wrap-auto':'');
  const btn=document.createElement('button');btn.type='button';btn.className='mx-select-btn'+(sel.className?' '+sel.className:'');
  btn.setAttribute('aria-haspopup','dialog');btn.innerHTML=`<span class="mx-select-val"></span><span class="mx-select-chev">${MX_CHEV}</span>`;
  sel.parentNode.insertBefore(wrap,sel);wrap.appendChild(sel);wrap.appendChild(btn);
  sel.__mxWrap=wrap;sel.__mxBtn=btn;
  mxSelSync(sel);
  sel.addEventListener('input',()=>mxSelSync(sel));sel.addEventListener('change',()=>mxSelSync(sel));
  btn.addEventListener('click',e=>{e.preventDefault();if(sel.disabled)return;
   const list=[...sel.options].map(o=>({value:o.value,label:String(o.textContent||o.label||'').trim(),disabled:!!o.disabled}));
   if(!list.length)return;
   mxMenu(btn,list,sel.value,v=>{const old=sel.value;sel.value=v;if(sel.value!==old){sel.dispatchEvent(new Event('input',{bubbles:true}));sel.dispatchEvent(new Event('change',{bubbles:true}))}},mxSelTitle(sel),{select:true})});
  try{const mo=new MutationObserver(()=>mxSelSync(sel));mo.observe(sel,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['disabled','class','required','aria-label','selected','value']});sel.__mxObs=mo}catch(e){}
  return true;
 }catch(e){
  try{if(wrap){if(wrap.parentNode)wrap.parentNode.insertBefore(sel,wrap);wrap.remove()}}catch(_){}
  try{sel.__mx=0;delete sel.__mx;sel.removeAttribute('data-mx');sel.__mxWrap=null;sel.__mxBtn=null}catch(_){}
  console.warn('select enhance',e);return false;
 }}

function mxEnhanceSelects(root){const scope=root||document;let list=[];let n=0;
 if(scope.nodeType===1&&scope.tagName==='SELECT')list=[scope];
 else if(scope.querySelectorAll)list=[...scope.querySelectorAll('select')];
 list.forEach(s=>{try{if(mxEnhanceSelect(s))n++}catch(e){console.warn('select enhance',e)}});
 return n}

function mxEnhanceStart(){if(mxSelStarted)return;mxSelStarted=true;
 try{mxEnhanceSelects(document)}catch(e){console.warn('select enhance',e)}
 try{const mo=new MutationObserver(()=>{if(mxSelTimer)clearTimeout(mxSelTimer);mxSelTimer=setTimeout(()=>{mxSelTimer=null;try{mxEnhanceSelects(document)}catch(e){}},60)});
  mo.observe(document.body,{childList:true,subtree:true})}catch(e){}}

/* Keep trigger text in sync when JS sets select.value directly. */
(function(){try{const P=window.HTMLSelectElement&&HTMLSelectElement.prototype;if(!P)return;const d=Object.getOwnPropertyDescriptor(P,'value');if(!d||!d.set||d.set.__mxHook)return;
 const set=d.set;const hooked=function(v){const r=set.call(this,v);try{mxSelSync(this)}catch(e){}return r};hooked.__mxHook=1;
 Object.defineProperty(P,'value',{get:d.get,set:hooked,configurable:true,enumerable:d.enumerable})}catch(e){}})();
/* Themed date input enhancer: native input stays in the DOM, a themed trigger opens a calendar sheet. */
const MX_CAL='<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/></svg>';
const MX_LEFT='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>';
const MX_RIGHT='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>';
let mxDateStarted=false,mxDateTimer=null,mxCalOpen=false,mxCalGuard=false,mxCalPrev=0;

function mxDateSkip(inp){if(!inp||inp.tagName!=='INPUT'||String(inp.type).toLowerCase()!=='date'||inp.__mxDate||inp.getAttribute('data-mx'))return true;
 if(inp.closest&&(inp.closest('#printarea')||inp.closest('#ld')))return true;
 return location.hash==='#labels'}

function mxDateISO(y,m,d){return y+'-'+String(m+1).padStart(2,'0')+'-'+String(d).padStart(2,'0')}
function mxDateParts(v){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v||''));if(!m)return null;const y=+m[1],mo=+m[2]-1,d=+m[3],t=new Date(y,mo,d);if(t.getFullYear()!==y||t.getMonth()!==mo||t.getDate()!==d)return null;return{y,mo,d}}
function mxDateShow(v){const p=mxDateParts(v);return p?String(p.d).padStart(2,'0')+'/'+String(p.mo+1).padStart(2,'0')+'/'+p.y:''}
function mxDateToday(){const d=new Date();return mxDateISO(d.getFullYear(),d.getMonth(),d.getDate())}
function mxDateClamp(v){const p=mxDateParts(v);return p?mxDateISO(p.y,p.mo,p.d):''}
function mxDateBounds(inp){const min=mxDateClamp(inp.getAttribute('min')),max=mxDateClamp(inp.getAttribute('max'));return{min:min||'',max:max||''}}
function mxDateIn(v,b){return !!v&&(!b.min||v>=b.min)&&(!b.max||v<=b.max)}

function mxDateTitle(inp){try{const l=inp.labels&&inp.labels[0];if(l&&l.textContent.trim())return l.textContent.trim().replace(/\s+/g,' ')}catch(e){}
 const al=inp.getAttribute&&inp.getAttribute('aria-label');if(al&&al.trim())return al.trim();
 let host=inp,p=inp.parentNode;if(p&&p.classList&&p.classList.contains('mx-date-wrap')){host=p;p=p.parentNode}
 if(host){const prev=host.previousElementSibling;if(prev&&prev.tagName==='LABEL'&&prev.textContent.trim())return prev.textContent.trim().replace(/\s+/g,' ')}
 if(p){const lab=p.children&&[...p.children].find(c=>c.tagName==='LABEL');if(lab&&lab.textContent.trim())return lab.textContent.trim().replace(/\s+/g,' ')}
 return 'Date'}

function mxDateSync(inp){const btn=inp&&inp.__mxDateBtn;if(!btn)return;
 const v=mxDateClamp(inp.value),txt=mxDateShow(v),el=btn.querySelector('.mx-date-val');
 if(el)el.textContent=txt||'Select date';
 btn.disabled=!!inp.disabled;if(inp.disabled)btn.setAttribute('aria-disabled','true');else btn.removeAttribute('aria-disabled');
 const cls='mx-date-btn'+(inp.className?' '+inp.className:'');if(btn.className!==cls)btn.className=cls;
 const t=mxDateTitle(inp);btn.setAttribute('aria-label',t+(txt?': '+txt:''));
 if(inp.required)btn.setAttribute('aria-required','true');else btn.removeAttribute('aria-required')}

function mxCalKey(e){if(e.key==='Escape'){e.preventDefault();mxCalClose(true)}}
function mxCalPop(e){if(mxCalOpen&&((e&&e.state&&(+e.state.mxSeq||0))||0)===mxCalPrev)mxCalClose(false)}
function mxCalClose(back){if(!mxCalOpen)return;mxCalOpen=false;const ov=$('#mx-cal-ov');if(ov)ov.remove();document.removeEventListener('keydown',mxCalKey);window.removeEventListener('popstate',mxCalPop);
 if(back&&mxCalGuard){mxCalGuard=false;try{history.back()}catch(e){}}else mxCalGuard=false}

function mxDateOpen(inp){mxCalClose(false);const b=mxDateBounds(inp),cur=mxDateClamp(inp.value),today=mxDateToday();
 let sel=mxDateIn(cur,b)?cur:(mxDateIn(today,b)?today:(b.min&&mxDateIn(b.min,b)?b.min:(b.max&&mxDateIn(b.max,b)?b.max:today)));
 let p=mxDateParts(sel)||mxDateParts(today)||{y:new Date().getFullYear(),mo:new Date().getMonth(),d:1},view={y:p.y,mo:p.mo};
 const ov=document.createElement('div');ov.id='mx-cal-ov';ov.className='mx-cal-ov';
 const card=document.createElement('div');card.className='mx-cal-card';card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-label',mxDateTitle(inp));
 card.innerHTML=`<div class="mx-cal-grab" aria-hidden="true"></div><div class="mx-cal-head"><button type="button" class="mx-cal-nav" data-nav="-1" aria-label="Previous month">${MX_LEFT}</button><div class="mx-cal-title"></div><button type="button" class="mx-cal-nav" data-nav="1" aria-label="Next month">${MX_RIGHT}</button></div><div class="mx-cal-week" aria-hidden="true">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>`<span>${d}</span>`).join('')}</div><div class="mx-cal-grid" role="grid"></div><div class="mx-cal-acts"><button type="button" class="mx-cal-btn o" data-cal="today">Today</button><button type="button" class="mx-cal-btn o" data-cal="cancel">Cancel</button><button type="button" class="mx-cal-btn b" data-cal="ok">OK</button></div>`;
 ov.appendChild(card);document.body.appendChild(ov);
 const grid=card.querySelector('.mx-cal-grid'),title=card.querySelector('.mx-cal-title');
 const commit=v=>{v=mxDateClamp(v);if(!v||!mxDateIn(v,b))return;inp.value=v;try{inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){}mxCalClose(true)};
 const render=()=>{title.textContent=new Date(view.y,view.mo,1).toLocaleDateString('en-IN',{month:'long',year:'numeric'});
  const first=new Date(view.y,view.mo,1).getDay(),days=new Date(view.y,view.mo+1,0).getDate(),mname=new Date(view.y,view.mo,1).toLocaleDateString('en-IN',{month:'long'});
  let h='';for(let i=0;i<first;i++)h+='<span class="mx-cal-day mx-cal-blank" aria-hidden="true"></span>';
  for(let d=1;d<=days;d++){const iso=mxDateISO(view.y,view.mo,d),on=iso===sel,isToday=iso===today,off=!mxDateIn(iso,b);h+=`<button type="button" class="mx-cal-day${on?' sel':''}${isToday?' today':''}" data-d="${iso}"${off?' disabled aria-disabled="true"':''} aria-label="${d} ${mname} ${view.y}"${on?' aria-pressed="true"':''}>${d}</button>`}
  grid.innerHTML=h};
 card.addEventListener('click',e=>{const nav=e.target.closest('[data-nav]');if(nav){view.mo+=+nav.getAttribute('data-nav');if(view.mo<0){view.mo=11;view.y--}if(view.mo>11){view.mo=0;view.y++}render();return}
  const day=e.target.closest('[data-d]');if(day&&!day.disabled){commit(day.getAttribute('data-d'));return}
  const act=e.target.closest('[data-cal]');if(!act)return;const a=act.getAttribute('data-cal');
  if(a==='cancel')mxCalClose(true);else if(a==='ok'){if(sel)commit(sel)}else if(a==='today'){let v=today;if(!mxDateIn(v,b))v=b.max&&today>b.max?b.max:(b.min||today);commit(v)}});
 ov.addEventListener('click',e=>{if(e.target===ov)mxCalClose(true)});
 render();mxCalOpen=true;document.addEventListener('keydown',mxCalKey);window.addEventListener('popstate',mxCalPop);
 const stale=mxMenuStale;if(stale)mxMenuStale=false;const hp=stale?mxMenuPrev:mxSeq();mxCalPrev=hp;try{if(stale)history.replaceState({mxSeq:hp+1,mxCal:1},'');else history.pushState({mxSeq:hp+1,mxCal:1},'');mxCalGuard=true}catch(e){mxCalGuard=false}
 const pick=grid.querySelector('.mx-cal-day.sel')||grid.querySelector('.mx-cal-day:not(.mx-cal-blank):not(:disabled)');if(pick&&pick.focus)try{pick.focus({preventScroll:true})}catch(e){pick.focus()}}

function mxEnhanceDate(inp){if(mxDateSkip(inp))return false;let wrap=null;
 try{
  inp.__mxDate=1;inp.setAttribute('data-mx','1');inp.setAttribute('tabindex','-1');
  wrap=document.createElement('span');wrap.className='mx-date-wrap';
  const btn=document.createElement('button');btn.type='button';btn.className='mx-date-btn'+(inp.className?' '+inp.className:'');
  btn.setAttribute('aria-haspopup','dialog');btn.innerHTML=`<span class="mx-date-val"></span><span class="mx-date-ico">${MX_CAL}</span>`;
  inp.parentNode.insertBefore(wrap,inp);wrap.appendChild(inp);wrap.appendChild(btn);
  inp.__mxDateWrap=wrap;inp.__mxDateBtn=btn;
  mxDateSync(inp);
  inp.addEventListener('input',()=>mxDateSync(inp));inp.addEventListener('change',()=>mxDateSync(inp));
  btn.addEventListener('click',e=>{e.preventDefault();if(inp.disabled)return;mxDateOpen(inp)});
  try{const mo=new MutationObserver(()=>mxDateSync(inp));mo.observe(inp,{attributes:true,attributeFilter:['disabled','class','min','max','required','aria-label']});inp.__mxDateObs=mo}catch(e){}
  return true;
 }catch(e){
  try{if(wrap){if(wrap.parentNode)wrap.parentNode.insertBefore(inp,wrap);wrap.remove()}}catch(_){}
  try{inp.__mxDate=0;delete inp.__mxDate;inp.removeAttribute('data-mx');inp.__mxDateWrap=null;inp.__mxDateBtn=null}catch(_){}
  console.warn('date enhance',e);return false}}

function mxEnhanceDates(root){const scope=root||document;let list=[];let n=0;
 if(scope.nodeType===1&&scope.tagName==='INPUT')list=[scope];
 else if(scope.querySelectorAll)list=[...scope.querySelectorAll('input[type="date"]')];
 list.forEach(i=>{try{if(mxEnhanceDate(i))n++}catch(e){console.warn('date enhance',e)}});
 return n}

function mxDateStart(){if(mxDateStarted)return;mxDateStarted=true;
 try{mxEnhanceDates(document)}catch(e){console.warn('date enhance',e)}
 try{const mo=new MutationObserver(()=>{if(mxDateTimer)clearTimeout(mxDateTimer);mxDateTimer=setTimeout(()=>{mxDateTimer=null;try{mxEnhanceDates(document)}catch(e){}},60)});
  mo.observe(document.body,{childList:true,subtree:true})}catch(e){}}

/* Keep trigger text in sync when JS sets date input.value directly. */
(function(){try{const P=window.HTMLInputElement&&HTMLInputElement.prototype;if(!P)return;const d=Object.getOwnPropertyDescriptor(P,'value');if(!d||!d.set||d.set.__mxDateHook)return;
 const set=d.set;const hooked=function(v){const r=set.call(this,v);try{if(String(this.type).toLowerCase()==='date')mxDateSync(this)}catch(e){}return r};hooked.__mxDateHook=1;
 Object.defineProperty(P,'value',{get:d.get,set:hooked,configurable:true,enumerable:d.enumerable})}catch(e){}})();

const curTheme=()=>{const t=document.documentElement.dataset.theme;return THEME_IDS.includes(t)?t:DEFAULT_THEME};
function openDrawer(){const c=curTheme(),cur=location.hash.slice(1)||'home',tn=(THEMES.find(t=>t[0]===c)||THEMES[0])[1];
 $('#drawer').innerHTML=`<div class="dh"><div class="logo"><img class="brand-white" src="mexigo-logo.png" alt="Mexigo" width="512" height="90"><img class="brand-ink" src="mexigo-logo-light.png" alt="Mexigo" width="512" height="90"></div><button class="ib" onclick="closeAll()">${I('x',20)}</button></div>
 <a class="dme" onclick="newBillGo()">${I('plus',22)}<div>New Bill<small>Start touch billing</small></div></a>
 ${menuLinks(cur)}
 <button class="dthr" onclick="themeSheet()"><span>Theme:</span><b>${tn}</b>${I('right',16)}</button>`;
 $('#drawer').classList.add('open');$('#ov').classList.add('on')}
function themeSheet(){const c=curTheme();
 openSheet(`<h3>Theme</h3><p class="mut">Choose how Mexigo looks</p><div class="dth dths">${THEMES.map(t=>`<button class="${t[0]===c?'on':''}" onclick="setTheme('${t[0]}',1)"><i style="--c:${t[2]};--bgc:${t[3]}">${t[0]===c?I('check',16):''}</i><span>${t[1]}</span></button>`).join('')}</div>`)}
function setTheme(n,silent){if(!THEME_IDS.includes(n))n=DEFAULT_THEME;document.documentElement.dataset.theme=n;localStorage.setItem('mx_theme',n);if(window.__mxThemeColor)window.__mxThemeColor();if(silent)themeSheet();else openDrawer()}
function go(n){closeAll();if(location.hash==='#'+n)render();else location.hash=n}
function newBillGo(){closeAll();if(typeof Cart!=='undefined'&&Cart.items.length)tabNew();else go('billing')}
function hdr(){if(typeof hdrBT==='function')hdrBT();const p=typeof Cloud!=='undefined'&&Cloud.prof,e=$('#hset');if(e)e.innerHTML=p?`<span class="avt">${esc((p.name||p.email||'U')[0].toUpperCase())}</span>`:I('user',22)}
function render(){if(typeof Cloud!=='undefined'&&Cloud.gate)return Cloud.screen();if(typeof Cloud!=='undefined'&&Cloud.frozen){Cloud.showLock();return}document.documentElement.classList.remove('mx-auth');hdr();let raw=location.hash.slice(1)||'home',n=V[raw]?raw:(raw.indexOf('settings/')===0?'settings':'home');if(typeof MexigoAccess!=='undefined'){const af=MexigoAccess.routeFeature(n);if(af&&!MexigoAccess.can(af)){MexigoAccess.pending=n;n='upgrade'}}if(typeof Cloud!=='undefined'&&Cloud.blocked()&&!['plans','account','settings'].includes(n.split('/')[0]))n='paywall';document.body.classList.toggle('posmode',n==='billing'||n==='fastcalc');
 document.body.classList.toggle('calcmode',n==='fastcalc');document.body.classList.toggle('scanmode',n==='scanbill');$('#app').innerHTML=V[n]();(AFTER[n]||(()=>{}))();window.scrollTo(0,0);
 const L=[['home','home','Home'],['bills','receipt','Bills'],['fab','plus','New Bill'],['labels','tag','Labels'],['parties','store','Stock/Parties']];
 const navOn=k=>k==='parties'?['parties','stock','customers','suppliers','products','party'].includes(n):k==='bills'?['bills','billing'].includes(n):k===n;
 $('#nav').innerHTML=n==='billing'?'':L.map(m=>m[0]==='fab'?`<a class="fab" onclick="newBillGo()" aria-label="New Bill">${I('plus',30)}<span class="lab">New Bill</span></a>`:`<a class="${navOn(m[0])?'on':''}" onclick="go('${m[0]}')">${I(m[1],22)}<span>${m[2]}</span></a>`).join('')}

/* In-app dialogs (replace browser confirm/prompt so no website address shows) */
const Dlg={cb:null,
 confirm(msg,ok,o={}){this.cb=ok;openSheet(`<h3>${esc(o.title||'Please confirm')}</h3><p class="mut" style="margin:6px 0 18px;line-height:1.45">${esc(msg)}</p><div class="acts"><button class="btn o" onclick="closeAll()">Cancel</button><button class="btn ${o.danger?'dng':'b'}" onclick="Dlg.go()">${esc(o.yes||'OK')}</button></div>`)},
 prompt(title,label,def,ok,btn){this.cb=ok;openSheet(`<h3>${esc(title)}</h3><label class="lb">${esc(label)}</label><input id="dlgin" value="${esc(def)}" onkeydown="if(event.key==='Enter')Dlg.go(1)"><div class="acts"><button class="btn o" onclick="closeAll()">Cancel</button><button class="btn b" onclick="Dlg.go(1)">${esc(btn||'Save')}</button></div>`);setTimeout(()=>{const e=$('#dlgin');e&&e.focus()},350)},
 go(p){const v=p?($('#dlgin')||{}).value:undefined,f=this.cb;closeAll();this.cb=null;f&&f(v)}};

/* Promise-based themed dialogs. Call sites only; window.alert/confirm/prompt are not overridden. */
let mxDlgOpen=false,mxDlgResolve=null,mxDlgGuard=false,mxDlgPrev=0;
function mxDlgKey(e){if(e.key==='Escape'){e.preventDefault();mxDlgClose(null)}}
function mxDlgPop(e){if(mxDlgOpen&&((e&&e.state&&(+e.state.mxSeq||0))||0)===mxDlgPrev)mxDlgClose(null,false)}
function mxDlgClose(v,back){if(!mxDlgOpen)return;mxDlgOpen=false;const ov=$('#mx-dlg-ov');if(ov)ov.remove();document.removeEventListener('keydown',mxDlgKey);window.removeEventListener('popstate',mxDlgPop);
 const r=mxDlgResolve;mxDlgResolve=null;if(back!==false&&mxDlgGuard){mxDlgGuard=false;try{history.back()}catch(e){}}else mxDlgGuard=false;if(r)r(v)}
function mxDialog(o){o=o||{};if(mxDlgOpen)mxDlgClose(null,false);
 return new Promise(res=>{mxDlgResolve=res;
  const ov=document.createElement('div');ov.id='mx-dlg-ov';ov.className='mx-dlg-ov'+(o.center?' center':'');
  const card=document.createElement('div');card.className='mx-dlg-card'+(o.center?' center':'')+(o.stack?' stack':'');card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-label',o.title||'Dialog');
  const input=o.input?`<input id="mx-dlg-in" class="mx-dlg-in" value="${esc(o.value||'')}" autocomplete="off">`:'';
  const btns=(o.buttons||[]).map((b,i)=>`<button type="button" class="mx-dlg-btn ${b.cls||''}" data-mx-act="${i}">${esc(b.label)}</button>`).join('');
  const icon=o.center&&o.icon?`<div class="mx-dlg-ico">${I(o.icon,26)}</div>`:'';
  card.innerHTML=`${icon}${o.title?`<div class="mx-dlg-title">${esc(o.title)}</div>`:''}${o.message?`<div class="mx-dlg-msg">${esc(o.message)}</div>`:''}${input}<div class="mx-dlg-acts">${btns}</div>`;
  ov.appendChild(card);document.body.appendChild(ov);
  const inp=card.querySelector('#mx-dlg-in');
  ov.addEventListener('click',e=>{if(e.target===ov)mxDlgClose(null)});
  card.querySelectorAll('[data-mx-act]').forEach(btn=>btn.addEventListener('click',()=>{const b=(o.buttons||[])[+btn.getAttribute('data-mx-act')];if(!b)return;if(o.input)mxDlgClose(b.value===null?null:(inp?inp.value:''));else mxDlgClose(b.value)}));
  if(inp){inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();mxDlgClose(inp.value)}});setTimeout(()=>{try{inp.focus();inp.select()}catch(e){}},80)}
  mxDlgOpen=true;document.addEventListener('keydown',mxDlgKey);window.addEventListener('popstate',mxDlgPop);
  const stale=mxMenuStale;if(stale)mxMenuStale=false;const hp=stale?mxMenuPrev:mxSeq();mxDlgPrev=hp;try{if(stale)history.replaceState({mxSeq:hp+1,mxDlg:1},'');else history.pushState({mxSeq:hp+1,mxDlg:1},'');mxDlgGuard=true}catch(e){mxDlgGuard=false}})}

function mxAlert(message,title){return mxDialog({title:title||'Notice',message:message,buttons:[{label:'OK',cls:'b',value:true}]})}
function mxConfirm(message,o){o=o||{};return mxDialog({title:o.title||'Please confirm',message:message,center:!!o.center,icon:o.icon,buttons:[{label:o.cancelText||'Cancel',cls:'o',value:false},{label:o.okText||'OK',cls:o.danger?'danger':'b',value:true}]}).then(v=>v===true)}
function mxPrompt(message,def){return mxDialog({title:'Enter value',message:message,input:true,value:def||'',buttons:[{label:'Cancel',cls:'o',value:null},{label:'OK',cls:'b',value:true}]})}

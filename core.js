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
/* Unified overlay stack + history guard.
   One history entry protects all open overlays. Phone/browser Back closes only
   the topmost overlay; X/backdrop close only the top; the guard entry is
   removed when the last overlay closes so no extra history entries remain. */
let MX_OV=[],mxOvActive=false,mxOvToken=0,mxOvPurge=0,mxOvDropTimer=null;
function mxOvHas(){return MX_OV.length>0}
function mxOvTop(){return MX_OV[MX_OV.length-1]||null}
function mxOvPush(id,onClose){const entry={id:String(id||''),onClose:typeof onClose==='function'?onClose:null};MX_OV.push(entry);if(mxOvDropTimer!=null){clearTimeout(mxOvDropTimer);mxOvDropTimer=null}mxOvEnsureGuard();return entry}
function mxOvEnsureGuard(){if(!MX_OV.length||mxOvActive||mxOvPurge)return;mxOvToken++;try{history.pushState({mxOv:mxOvToken},'');mxOvActive=true}catch(e){mxOvActive=false}}
function mxOvScheduleDrop(){if(mxOvActive&&mxOvDropTimer==null)mxOvDropTimer=setTimeout(mxOvFlushDrop,0)}
function mxOvFlushDrop(){mxOvDropTimer=null;if(MX_OV.length||!mxOvActive)return;mxOvActive=false;mxOvPurge++;try{history.back()}catch(e){mxOvPurge=Math.max(0,mxOvPurge-1);if(MX_OV.length)mxOvEnsureGuard()}}
function mxOvPopState(){if(mxOvPurge>0){mxOvPurge--;if(MX_OV.length&&!mxOvActive)mxOvEnsureGuard();return}if(!MX_OV.length){if(mxOvDropTimer!=null){clearTimeout(mxOvDropTimer);mxOvDropTimer=null;mxOvActive=false}return}if(!mxOvActive)return;mxOvActive=false;const top=MX_OV.pop();try{if(top&&top.onClose)top.onClose('back')}catch(e){console.warn('overlay back',e)}if(MX_OV.length)mxOvEnsureGuard()}
function mxOvCloseEntry(entry,reason){const i=MX_OV.indexOf(entry);if(i<0)return false;MX_OV.splice(i,1);try{if(entry.onClose)entry.onClose(reason||'user')}catch(e){console.warn('overlay close',e)}if(!MX_OV.length&&mxOvActive)mxOvScheduleDrop();return true}
function mxOvCloseTop(reason){const top=mxOvTop();if(!top)return false;return mxOvCloseEntry(top,reason||'user')}
function mxOvKeydown(e){if(e.key!=='Escape'||!MX_OV.length||e.defaultPrevented)return;e.preventDefault();mxOvCloseTop('escape')}
function mxStopVideos(){try{$$('video').forEach(v=>{try{v.srcObject&&v.srcObject.getTracks().forEach(t=>t.stop())}catch(e){}try{v.remove()}catch(e){}})}catch(e){}}
window.addEventListener('popstate',mxOvPopState);
document.addEventListener('keydown',mxOvKeydown);
let mxSheetEntry=null,mxSheetHook=null,mxDrawerEntry=null;
function mxOvSyncBackdrop(){const ov=$('#ov');if(!ov)return;const on=(mxSheetEntry&&MX_OV.indexOf(mxSheetEntry)>=0)||(mxDrawerEntry&&MX_OV.indexOf(mxDrawerEntry)>=0);ov.classList.toggle('on',!!on)}
function openSheet(h,cls,hook){
 const sh=$('#sheet');
 if(!mxSheetEntry||MX_OV.indexOf(mxSheetEntry)<0){
  mxSheetEntry=mxOvPush('sheet',reason=>{
   mxSheetEntry=null;const s=$('#sheet');if(s)s.classList.remove('open');
   mxStopVideos();mxOvSyncBackdrop();
   const hk=mxSheetHook;mxSheetHook=null;
   if(hk)try{hk(reason||'user')}catch(e){}
  });
 }else{
  const old=mxSheetHook;mxSheetHook=null;if(old)try{old('replace')}catch(e){}
 }
 mxSheetHook=typeof hook==='function'?hook:null;
 $('#sheet-body').innerHTML=`<button class="sx" onclick="mxOvCloseTop()" aria-label="Close">${I('x',18)}</button>`+h;
 if(sh){sh.classList.toggle('ldbottom',cls==='bottom');sh.scrollTop=0;sh.classList.add('open')}
 mxOvSyncBackdrop();
 try{mxEnhanceSelects($('#sheet-body'))}catch(e){}
}
function closeAll(){
 if(mxOvDropTimer!=null){clearTimeout(mxOvDropTimer);mxOvDropTimer=null}
 const list=MX_OV.slice();MX_OV.length=0;
 for(let i=list.length-1;i>=0;i--){try{if(list[i].onClose)list[i].onClose('all')}catch(e){}}
 const sh=$('#sheet');if(sh)sh.classList.remove('open');
 const dr=$('#drawer');if(dr)dr.classList.remove('open');
 mxStopVideos();
 const ov=$('#ov');if(ov)ov.classList.remove('on');
 if(mxOvActive)mxOvScheduleDrop();
}

/* Shared themed menu (bottom sheet). mxMenu(anchorEl, options, selectedValue, onPick). */
const MX_TICK='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
let mxMenuCb=null,mxMenuEntry=null;
function mxMenuClose(reason){
 const cb=mxMenuCb;mxMenuCb=null;
 const e=mxMenuEntry;mxMenuEntry=null;
 if(e&&MX_OV.indexOf(e)>=0)mxOvCloseEntry(e,reason||'user');
 else{const ov=$('#mx-menu-ov');if(ov)ov.remove()}
 return cb;
}
function mxMenu(anchor,options,selected,onPick,title,menuOpts){mxMenuClose('replace');mxMenuCb=onPick;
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
 card.querySelector('.mx-menu-x').addEventListener('click',()=>mxMenuClose('user'));
 list.addEventListener('click',e=>{const b=e.target.closest('.mx-menu-item');if(!b||b.disabled)return;const v=b.getAttribute('data-v'),f=mxMenuCb;mxMenuClose('pick');try{if(f)f(v)}catch(err){console.warn('menu pick',err)}});
 if(searchable){const q=card.querySelector('#mx-menu-q');q.addEventListener('input',()=>{const s=q.value.trim().toLowerCase();list.querySelectorAll('.mx-menu-item').forEach(b=>{b.style.display=(!s||b.textContent.toLowerCase().includes(s))?'':'none'})});q.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const b=[...list.querySelectorAll('.mx-menu-item')].find(x=>x.style.display!=='none'&&!x.disabled);if(b)b.click()}})}
 ov.addEventListener('click',e=>{if(e.target===ov)mxMenuClose('user')});
 let ent=null;
 ent=mxOvPush('menu',reason=>{if(mxMenuEntry===ent)mxMenuEntry=null;mxMenuCb=null;const o=$('#mx-menu-ov');if(o)o.remove()});
 mxMenuEntry=ent;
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
let mxDateStarted=false,mxDateTimer=null,mxCalEntry=null;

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

function mxCalClose(reason){const e=mxCalEntry;mxCalEntry=null;if(e&&MX_OV.indexOf(e)>=0){mxOvCloseEntry(e,reason||'user');return}const ov=$('#mx-cal-ov');if(ov)ov.remove()}

function mxDateOpen(inp){mxCalClose('replace');const b=mxDateBounds(inp),cur=mxDateClamp(inp.value),today=mxDateToday();
 let sel=mxDateIn(cur,b)?cur:(mxDateIn(today,b)?today:(b.min&&mxDateIn(b.min,b)?b.min:(b.max&&mxDateIn(b.max,b)?b.max:today)));
 let p=mxDateParts(sel)||mxDateParts(today)||{y:new Date().getFullYear(),mo:new Date().getMonth(),d:1},view={y:p.y,mo:p.mo};
 const ov=document.createElement('div');ov.id='mx-cal-ov';ov.className='mx-cal-ov';
 const card=document.createElement('div');card.className='mx-cal-card';card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-label',mxDateTitle(inp));
 card.innerHTML=`<div class="mx-cal-grab" aria-hidden="true"></div><div class="mx-cal-head"><button type="button" class="mx-cal-nav" data-nav="-1" aria-label="Previous month">${MX_LEFT}</button><div class="mx-cal-title"></div><button type="button" class="mx-cal-nav" data-nav="1" aria-label="Next month">${MX_RIGHT}</button></div><div class="mx-cal-week" aria-hidden="true">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>`<span>${d}</span>`).join('')}</div><div class="mx-cal-grid" role="grid"></div><div class="mx-cal-acts"><button type="button" class="mx-cal-btn o" data-cal="today">Today</button><button type="button" class="mx-cal-btn o" data-cal="cancel">Cancel</button><button type="button" class="mx-cal-btn b" data-cal="ok">OK</button></div>`;
 ov.appendChild(card);document.body.appendChild(ov);
 const grid=card.querySelector('.mx-cal-grid'),title=card.querySelector('.mx-cal-title');
 const commit=v=>{v=mxDateClamp(v);if(!v||!mxDateIn(v,b))return;inp.value=v;try{inp.dispatchEvent(new Event('input',{bubbles:true}));inp.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){}mxCalClose('pick')};
 const render=()=>{title.textContent=new Date(view.y,view.mo,1).toLocaleDateString('en-IN',{month:'long',year:'numeric'});
  const first=new Date(view.y,view.mo,1).getDay(),days=new Date(view.y,view.mo+1,0).getDate(),mname=new Date(view.y,view.mo,1).toLocaleDateString('en-IN',{month:'long'});
  let h='';for(let i=0;i<first;i++)h+='<span class="mx-cal-day mx-cal-blank" aria-hidden="true"></span>';
  for(let d=1;d<=days;d++){const iso=mxDateISO(view.y,view.mo,d),on=iso===sel,isToday=iso===today,off=!mxDateIn(iso,b);h+=`<button type="button" class="mx-cal-day${on?' sel':''}${isToday?' today':''}" data-d="${iso}"${off?' disabled aria-disabled="true"':''} aria-label="${d} ${mname} ${view.y}"${on?' aria-pressed="true"':''}>${d}</button>`}
  grid.innerHTML=h};
 card.addEventListener('click',e=>{const nav=e.target.closest('[data-nav]');if(nav){view.mo+=+nav.getAttribute('data-nav');if(view.mo<0){view.mo=11;view.y--}if(view.mo>11){view.mo=0;view.y++}render();return}
  const day=e.target.closest('[data-d]');if(day&&!day.disabled){commit(day.getAttribute('data-d'));return}
  const act=e.target.closest('[data-cal]');if(!act)return;const a=act.getAttribute('data-cal');
  if(a==='cancel')mxCalClose('user');else if(a==='ok'){if(sel)commit(sel)}else if(a==='today'){let v=today;if(!mxDateIn(v,b))v=b.max&&today>b.max?b.max:(b.min||today);commit(v)}});
 ov.addEventListener('click',e=>{if(e.target===ov)mxCalClose('user')});
 render();
 const ent=mxOvPush('cal',reason=>{if(mxCalEntry===ent)mxCalEntry=null;const o=$('#mx-cal-ov');if(o)o.remove()});
 mxCalEntry=ent;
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
 $('#drawer').innerHTML=`<div class="dh"><div class="logo"><img class="brand-white" src="mexigo-logo.png" alt="Mexigo" width="512" height="90"><img class="brand-ink" src="mexigo-logo-light.png" alt="Mexigo" width="512" height="90"></div><button class="ib" onclick="mxOvCloseTop()">${I('x',20)}</button></div>
 <a class="dme" onclick="newBillGo()">${I('plus',22)}<div>New Bill<small>Start touch billing</small></div></a>
 ${menuLinks(cur)}
 <button class="dthr" onclick="themeSheet()"><span>Theme:</span><b>${tn}</b>${I('right',16)}</button>`;
 if(!mxDrawerEntry||MX_OV.indexOf(mxDrawerEntry)<0){mxDrawerEntry=mxOvPush('drawer',reason=>{mxDrawerEntry=null;const d=$('#drawer');if(d)d.classList.remove('open');mxOvSyncBackdrop()})}
 $('#drawer').classList.add('open');mxOvSyncBackdrop()}
function themeSheet(){const c=curTheme();
 openSheet(`<h3>Theme</h3><p class="mut">Choose how Mexigo looks</p><div class="dth dths">${THEMES.map(t=>`<button class="${t[0]===c?'on':''}" onclick="setTheme('${t[0]}',1)"><i style="--c:${t[2]};--bgc:${t[3]}">${t[0]===c?I('check',16):''}</i><span>${t[1]}</span></button>`).join('')}</div>`)}
function setTheme(n,silent){if(!THEME_IDS.includes(n))n=DEFAULT_THEME;document.documentElement.dataset.theme=n;localStorage.setItem('mx_theme',n);if(window.__mxThemeColor)window.__mxThemeColor();if(silent)themeSheet();else openDrawer()}
function go(n){
 const target='#'+n,hadOv=MX_OV.length>0||mxOvDropTimer!=null;
 if(hadOv){
  if(location.hash===target){closeAll();render();return}
  if(mxOvDropTimer!=null){clearTimeout(mxOvDropTimer);mxOvDropTimer=null}
  const list=MX_OV.slice();MX_OV.length=0;
  for(let i=list.length-1;i>=0;i--){try{if(list[i].onClose)list[i].onClose('nav')}catch(e){}}
  if(mxOvActive){mxOvActive=false;try{history.replaceState(null,'',target)}catch(e){try{location.hash=n}catch(_){}}render();return}
 }
 if(location.hash===target)render();else location.hash=n;
}
function newBillGo(){closeAll();if(typeof Cart!=='undefined'&&Cart.items.length)tabNew();else go('billing')}
function hdr(){if(typeof hdrBT==='function')hdrBT();const p=typeof Cloud!=='undefined'&&Cloud.prof,e=$('#hset');if(e)e.innerHTML=p?`<span class="avt">${esc((p.name||p.email||'U')[0].toUpperCase())}</span>`:I('user',22)}
function render(){if(typeof Cloud!=='undefined'&&Cloud.gate)return Cloud.screen();if(typeof Cloud!=='undefined'&&Cloud.frozen){Cloud.showLock();return}document.documentElement.classList.remove('mx-auth');hdr();let raw=location.hash.slice(1)||'home',n=V[raw]?raw:(raw.indexOf('settings/')===0?'settings':'home');if(typeof MexigoAccess!=='undefined'){const af=MexigoAccess.routeFeature(n);if(af&&!MexigoAccess.can(af)){MexigoAccess.pending=n;n='upgrade'}}if(typeof Cloud!=='undefined'&&Cloud.blocked()&&!['plans','account','settings'].includes(n.split('/')[0]))n='paywall';document.body.classList.toggle('posmode',n==='billing'||n==='fastcalc');
 document.body.classList.toggle('calcmode',n==='fastcalc');document.body.classList.toggle('scanmode',n==='scanbill');$('#app').innerHTML=V[n]();(AFTER[n]||(()=>{}))();window.scrollTo(0,0);
 const L=[['home','home','Home'],['bills','receipt','Bills'],['fab','plus','New Bill'],['labels','tag','Labels'],['parties','store','Stock/Parties']];
 const navOn=k=>k==='parties'?['parties','stock','customers','suppliers','products','party'].includes(n):k==='bills'?['bills','billing'].includes(n):k===n;
 $('#nav').innerHTML=n==='billing'?'':L.map(m=>m[0]==='fab'?`<a class="fab" onclick="newBillGo()" aria-label="New Bill">${I('plus',30)}<span class="lab">New Bill</span></a>`:`<a class="${navOn(m[0])?'on':''}" onclick="go('${m[0]}')">${I(m[1],22)}<span>${m[2]}</span></a>`).join('')}

/* In-app dialogs (replace browser confirm/prompt so no website address shows) */
const Dlg={cb:null,_tok:0,
 confirm(msg,ok,o={}){const t=++this._tok;this.cb=ok;
  mxDialog({title:o.title||'Please confirm',message:msg,buttons:[{label:'Cancel',cls:'o',value:false},{label:o.yes||'OK',cls:o.danger?'danger':'b',value:true}]}).then(v=>{
   if(this._tok!==t)return;const f=this.cb;this.cb=null;if(v===true&&f)f()})},
 prompt(title,label,def,ok,btn){const t=++this._tok;this.cb=ok;
  mxDialog({title,message:label,input:true,value:def||'',buttons:[{label:'Cancel',cls:'o',value:null},{label:btn||'Save',cls:'b',value:true}]}).then(v=>{
   if(this._tok!==t)return;const f=this.cb;this.cb=null;if(v!==null&&v!==undefined&&f)f(v)})},
 cancel(){this._tok++;this.cb=null;mxDlgClose(null,'user')},
 go(p){this._tok++;const f=this.cb;this.cb=null;const inp=$('#mx-dlg-in');mxDlgClose(p&&inp?inp.value:undefined,'user');f&&f(p&&inp?inp.value:undefined)}};

/* Promise-based themed dialogs. Call sites only; window.alert/confirm/prompt are not overridden. */
let mxDlgEntry=null,mxDlgResolve=null;
function mxDlgClose(v,reason){
 const r=mxDlgResolve;mxDlgResolve=null;
 const e=mxDlgEntry;mxDlgEntry=null;
 if(e&&MX_OV.indexOf(e)>=0)mxOvCloseEntry(e,reason||'user');
 else{const o=$('#mx-dlg-ov');if(o)o.remove()}
 if(r)r(v===undefined?null:v);
}
function mxDialog(o){o=o||{};if(mxDlgEntry)mxDlgClose(null,'replace');
 return new Promise(res=>{mxDlgResolve=res;
  const ov=document.createElement('div');ov.id='mx-dlg-ov';ov.className='mx-dlg-ov'+(o.center?' center':'');
  const card=document.createElement('div');card.className='mx-dlg-card'+(o.center?' center':'')+(o.stack?' stack':'');card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-label',o.title||'Dialog');
  const input=o.input?`<input id="mx-dlg-in" class="mx-dlg-in" value="${esc(o.value||'')}" autocomplete="off">`:'';
  const btns=(o.buttons||[]).map((b,i)=>`<button type="button" class="mx-dlg-btn ${b.cls||''}" data-mx-act="${i}">${esc(b.label)}</button>`).join('');
  const icon=o.center&&o.icon?`<div class="mx-dlg-ico">${I(o.icon,26)}</div>`:'';
  card.innerHTML=`${icon}${o.title?`<div class="mx-dlg-title">${esc(o.title)}</div>`:''}${o.message?`<div class="mx-dlg-msg">${esc(o.message)}</div>`:''}${input}<div class="mx-dlg-acts">${btns}</div>`;
  ov.appendChild(card);document.body.appendChild(ov);
  const inp=card.querySelector('#mx-dlg-in');
  ov.addEventListener('click',e=>{if(e.target===ov)mxDlgClose(null,'user')});
  card.querySelectorAll('[data-mx-act]').forEach(btn=>btn.addEventListener('click',()=>{const b=(o.buttons||[])[+btn.getAttribute('data-mx-act')];if(!b)return;if(o.input)mxDlgClose(b.value===null?null:(inp?inp.value:''),'user');else mxDlgClose(b.value,'user')}));
  if(inp){inp.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();mxDlgClose(inp.value,'user')}});setTimeout(()=>{try{inp.focus();inp.select()}catch(e){}},80)}
  let ent=null;
  ent=mxOvPush('dlg',reason=>{if(mxDlgEntry===ent)mxDlgEntry=null;const e=$('#mx-dlg-ov');if(e)e.remove();const rr=mxDlgResolve;mxDlgResolve=null;if(rr)rr(null)});
  mxDlgEntry=ent;
 })}

function mxAlert(message,title){return mxDialog({title:title||'Notice',message:message,buttons:[{label:'OK',cls:'b',value:true}]})}
function mxConfirm(message,o){o=o||{};return mxDialog({title:o.title||'Please confirm',message:message,center:!!o.center,icon:o.icon,buttons:[{label:o.cancelText||'Cancel',cls:'o',value:false},{label:o.okText||'OK',cls:o.danger?'danger':'b',value:true}]}).then(v=>v===true)}
function mxPrompt(message,def){return mxDialog({title:'Enter value',message:message,input:true,value:def||'',buttons:[{label:'Cancel',cls:'o',value:null},{label:'OK',cls:'b',value:true}]})}

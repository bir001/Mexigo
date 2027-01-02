DB.load();try{mxEnhanceStart()}catch(e){console.warn('select enhancer',e)}try{mxDateStart()}catch(e){console.warn('date enhancer',e)}
$('#hset').innerHTML=I('user',22);$('#hmenu').innerHTML=I('dots',22);$('#hbt').innerHTML=I('bt',20)+'<i class="dot none"></i>';
const opens=+(localStorage.getItem('mx_open')||0);localStorage.setItem('mx_open',opens+1);if(opens<6)$('#hmenu').classList.add('pulse');
try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
const keepTextFocus=()=>{if(!document.body.classList.contains('kb'))return;const a=document.activeElement;if(!a||!a.closest||!a.closest('.ldtextform'))return;setTimeout(()=>{const t=document.activeElement;if(t&&t.closest&&t.closest('.ldtextform')&&t.scrollIntoView){try{t.scrollIntoView({block:'center',behavior:'smooth'})}catch(e){}}},60)};
const vv=window.visualViewport,setVh=()=>{document.documentElement.style.setProperty('--vh',(vv?vv.height:innerHeight)+'px');keepTextFocus()};
setVh();vv&&vv.addEventListener('resize',setVh);addEventListener('resize',setVh);
const isF=t=>t&&/INPUT|TEXTAREA|SELECT/.test(t.tagName);
document.addEventListener('focusin',e=>{if(isF(e.target)){document.body.classList.add('kb');const t=e.target;setTimeout(()=>t.scrollIntoView({block:'center',behavior:'smooth'}),320)}});
document.addEventListener('focusout',()=>setTimeout(()=>{if(!isF(document.activeElement))document.body.classList.remove('kb')},150));
window.addEventListener('hashchange',render);
const t0=window.__mxSplashAt||performance.now();let done=0,rendered=0;
function hideSplash(){if(done)return;done=1;const s=$('#splash');if(!s)return;setTimeout(()=>{if(!s)return;s.classList.add('hide');setTimeout(()=>{if(s.parentNode)s.parentNode.removeChild(s)},250)},Math.max(0,900-(performance.now()-t0)))}
/* Firebase is loaded only when a project is configured. The old blocking CDN
   <script> tags kept boot.js from ever running on a cold cache / slow CDN. */
const MX_FB=['https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js','https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js'];
function loadFirebase(){return new Promise(ok=>{if(window.firebase)return ok(true);let i=0;const next=()=>{if(i>=MX_FB.length)return ok(!!window.firebase);const s=document.createElement('script');s.src=MX_FB[i++];s.onload=next;s.onerror=()=>ok(false);document.head.appendChild(s)};next()})}
function finish(){if(rendered)return;rendered=1;try{render();if(window.__mxStarted)window.__mxStarted()}catch(e){console.warn('render',e);if(window.__mxError)window.__mxError(e&&e.message?e.message:e)}if(window.__mxThemeColor)window.__mxThemeColor();hideSplash();try{if(Native.on&&Native.has()){Native.raw('reconnect');setInterval(()=>Native.raw('status'),25000)}}catch(e){}}
const needFb=typeof FIREBASE_CONFIG!=='undefined'&&!!FIREBASE_CONFIG.apiKey&&!window.firebase;
const ready=needFb?Promise.race([loadFirebase(),new Promise(ok=>setTimeout(()=>ok(false),5000))]):Promise.resolve(false);
setTimeout(()=>{hideSplash()},4000);setTimeout(()=>{finish()},7000);
ready.then(()=>Cloud.init()).catch(e=>console.warn(e)).finally(finish);
setTimeout(()=>{if(typeof Backup!=='undefined')Backup.auto()},9000);addEventListener('online',()=>{if(typeof Backup!=='undefined')Backup.auto()});
addEventListener('offline',()=>toast('You are offline — everything is saved on this device'));addEventListener('online',()=>toast('Back online — syncing your data'));

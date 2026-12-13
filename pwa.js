/* PWA: Home install card + service worker */
let DP=null;
const MX_INST_HIDE='mx_inst_hide',MX_INST_DAYS=14;
function instStandalone(){try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}}
function instNative(){return typeof Native!=='undefined'&&!!Native.on}
function instDismissed(){try{const t=+localStorage.getItem(MX_INST_HIDE)||0;return !!t&&Date.now()-t<MX_INST_DAYS*864e5}catch(e){return false}}
function installBanner(){if(instStandalone()||instNative()||instDismissed()||!DP)return '';
 return `<div id="inst" class="inst-card"><img class="inst-ic" src="icon-192.png" alt=""><div class="inst-txt"><b>Get the Mexigo app</b><span>Add to your home screen for faster access</span></div><div class="inst-acts"><button class="inst-go" onclick="doInstall()">Install</button><button class="inst-x" onclick="hideInstall(1)" aria-label="Dismiss">${I('x',16)}</button></div></div>`}
async function doInstall(){if(!DP)return;const d=DP;DP=null;try{d.prompt();await d.userChoice}catch(e){}hideInstall()}
function hideInstall(p){const b=$('#inst');if(b)b.remove();if(p){try{localStorage.setItem(MX_INST_HIDE,String(Date.now()))}catch(e){}}}
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();DP=e;if(window.__mxStarted&&(location.hash===''||location.hash==='#home')){try{render()}catch(err){}}});
window.addEventListener('appinstalled',()=>hideInstall());
/* SW lifecycle: a new worker waits until the user taps Refresh. version.json (network-only) is the kill switch. */
const MX_KILL='mx_kill1';let mxApplying=0;
function updCard(w){if(!w||$('#upd'))return;const d=document.createElement('div');d.id='upd';d.innerHTML='<span class="upd-t">Update available</span><button class="upd-b" type="button">Refresh</button>';d.querySelector('.upd-b').onclick=()=>{mxApplying=1;try{w.postMessage({type:'SKIP_WAITING'})}catch(e){}};document.body.appendChild(d)}
async function mxKill(){try{const rs=await navigator.serviceWorker.getRegistrations();await Promise.all(rs.map(r=>r.unregister()))}catch(e){}try{const ks=await caches.keys();await Promise.all(ks.filter(k=>/^mexigo-v/.test(k)).map(k=>caches.delete(k)))}catch(e){}try{if(sessionStorage.getItem(MX_KILL)==='1')return;sessionStorage.setItem(MX_KILL,'1')}catch(e){return}location.reload()}
async function mxSwStart(){let v=null;try{const r=await fetch('version.json',{cache:'no-store'});if(r.ok)v=await r.json()}catch(e){}if(v&&v.kill){mxKill().catch(()=>{});return}
 try{const reg=await navigator.serviceWorker.register('sw.js');if(reg.waiting&&navigator.serviceWorker.controller)updCard(reg.waiting);reg.addEventListener('updatefound',()=>{const w=reg.installing;if(!w)return;w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)updCard(w)})});setTimeout(()=>{reg.update().catch(()=>{})},4000)}catch(e){}}
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('controllerchange',()=>{if(mxApplying)location.reload()});
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))mxSwStart();

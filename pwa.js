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
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});

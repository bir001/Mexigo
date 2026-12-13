const FB=['https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js','https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js','https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js','https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js','https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js','https://cdn.jsdelivr.net/npm/bwip-js@4.4.0/dist/bwip-js-min.js'];
const C='mexigo-v159',F=['./','index.html','style.css','pos.css','icons.js','core.js','barcode.js','firebase-config.js','labeldesign.js','js/templates.js','mxicons.js','backup.js','cloud.js','account.js','native.js','thermal.js','print.js','billing.js','catalog.js','stock.js','returns.js','kot.js','ledger.js','people.js','statement.js','reports.js','phase1.js','docstudio.js','settings.js','gdrive.js','pwa.js','boot.js','manifest.json','icon-192.png','icon-512.png','icon-maskable-512.png','mexigo-logo.png','mexigo-logo-light.png','favicon.png','apple-touch-icon.png'];
/* API traffic (Firestore/Auth/Drive/Sheets) must never enter Cache Storage: it carries customer data and tokens. */
const API=/(^|\.)(googleapis\.com|accounts\.google\.com|firebaseio\.com|cloudfunctions\.net)$/i;
function apiNoCache(u){try{return API.test(new URL(u,self.location.href).hostname)}catch(e){return false}}
/* Only the app shell and the pinned CDN libraries are cacheable. */
function shellOnly(u){try{const x=new URL(u,self.location.href);if(x.origin===self.location.origin)return true;return x.hostname==='cdn.jsdelivr.net'||(x.hostname==='www.gstatic.com'&&x.pathname.indexOf('/firebasejs/')===0)}catch(e){return false}}
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.all([c.addAll(F),...FB.map(u=>fetch(u).then(r=>c.put(u,r)).catch(()=>0))])))});
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const ks=await caches.keys();
  await Promise.all(ks.map(async k=>{
    if(k!==C){await caches.delete(k);return}
    const c=await caches.open(k),reqs=await c.keys();
    await Promise.all(reqs.filter(r=>apiNoCache(r.url)).map(r=>c.delete(r)));
  }));
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{const r=e.request,u=r.url;
  /* Non-GET and every API host bypass the SW entirely: network only, nothing read from or written to a cache. */
  if(r.method!=='GET'||apiNoCache(u)||!shellOnly(u))return;
  e.respondWith(fetch(r).then(res=>{if(res&&(res.ok||res.type==='opaque')){const c=res.clone();caches.open(C).then(x=>x.put(r,c)).catch(()=>0)}return res}).catch(()=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match('index.html'):null)).then(m=>m||new Response('Offline',{status:504,statusText:'Offline'}))))})

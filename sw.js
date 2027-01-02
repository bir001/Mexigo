const FB=['https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js','https://www.gstatic.com/firebasejs/10.12.2/firebase-auth-compat.js','https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js','https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js','https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js','https://cdn.jsdelivr.net/npm/bwip-js@4.4.0/dist/bwip-js-min.js'];
/* V and C move together, and V must match the ?v= asset URLs in index.html, admin.html, datamatrix-scan-test.html and label-samples.html. */
const V='239',C='mexigo-v'+V;
const F0=['./','index.html','datamatrix-scan-test.html','admin.html','js/label-codecs.js','js/label-fit.js','js/label-samples.js','js/label-forms.js','js/label-domain.js','js/label-batch.js','style.css','pos.css','icons.js','core.js','barcode.js','firebase-config.js','labeldesign.js','js/templates.js','mxicons.js','backup.js','legal.js','cloud.js','account.js','admin.js','admin-labels.js','native.js','thermal.js','print.js','billing.js','catalog.js','stock.js','returns.js','kot.js','ledger.js','people.js','statement.js','reports.js','phase1.js','docstudio.js','settings.js','labeldiag.js','gdrive.js','pwa.js','boot.js','manifest.json','icon-192.png','icon-512.png','icon-maskable-512.png','mexigo-logo.png','mexigo-logo-light.png','favicon.png','apple-touch-icon.png'];
const F=F0.map(p=>/\.(?:js|css)$/.test(p)?p+'?v='+V:p);
/* API traffic (Firestore/Auth/Drive/Sheets) must never enter Cache Storage: it carries customer data and tokens. */
const API=/(^|\.)(googleapis\.com|accounts\.google\.com|firebaseio\.com|cloudfunctions\.net)$/i;
function apiNoCache(u){try{return API.test(new URL(u,self.location.href).hostname)}catch(e){return false}}
/* version.json drives the kill switch: it must always come from the network, never from Cache Storage. */
function verNoCache(u){try{return /(^|\/)version\.json$/.test(new URL(u,self.location.href).pathname)}catch(e){return false}}
/* Only the app shell and the pinned CDN libraries are cacheable. */
function shellOnly(u){try{const x=new URL(u,self.location.href);if(x.origin===self.location.origin)return true;return x.hostname==='cdn.jsdelivr.net'||(x.hostname==='www.gstatic.com'&&x.pathname.indexOf('/firebasejs/')===0)}catch(e){return false}}
function sameOrigin(u){try{return new URL(u,self.location.href).origin===self.location.origin}catch(e){return false}}
/* No skipWaiting here: a new worker installs and waits, so an open bill is never reloaded. The page's update toast sends SKIP_WAITING when the user taps Refresh. */
self.addEventListener('install',e=>{e.waitUntil((async()=>{
  const c=await caches.open(C);
  /* cache:'reload' bypasses the browser HTTP cache, so install never re-caches stale app files. */
  const put=async u=>{const r=await fetch(u,{cache:'reload'});if(!(r&&(r.ok||r.type==='opaque')))throw new Error('Cache fetch failed: '+u);await c.put(u,r)};
  await Promise.all([...F.map(put),...FB.map(u=>put(u).catch(()=>0))]);
})())});
self.addEventListener('message',e=>{if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting()});
/* Activate: drop old app caches, scrub forbidden entries from the current cache, then take control. Cache Storage only — localStorage/IndexedDB saved labels are untouched. */
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  const ks=await caches.keys();
  await Promise.all(ks.map(async k=>{
    if(k!==C){await caches.delete(k);return}
    const c=await caches.open(k),reqs=await c.keys();
    await Promise.all(reqs.filter(r=>apiNoCache(r.url)||verNoCache(r.url)).map(r=>c.delete(r)));
  }));
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{const r=e.request,u=r.url;
  /* Non-GET, every API host and version.json bypass the SW entirely: network only, nothing read from or written to a cache. */
  if(r.method!=='GET'||apiNoCache(u)||verNoCache(u)||!shellOnly(u))return;
  const net=sameOrigin(u)?fetch(r,{cache:'no-cache'}):fetch(r);
  e.respondWith(net.then(res=>{if(res&&(res.ok||res.type==='opaque')){const c=res.clone();caches.open(C).then(x=>x.put(r,c)).catch(()=>0)}return res}).catch(()=>caches.match(r,{ignoreSearch:true}).then(m=>m||(r.mode==='navigate'?caches.match('index.html',{ignoreSearch:true}):null)).then(m=>m||new Response('Offline',{status:504,statusText:'Offline'}))))})

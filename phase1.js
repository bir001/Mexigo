/* PHASE 1: new routes only.
   - Stock & Parties hub for the 5-item bottom nav.
   - Clean placeholders for Phase 2 / Phase 4 features.
   Existing modules (billing.js, print.js, settings.js, cloud.js) are NOT modified. */

const p1Tile=(ic,label,act)=>`<button class="hd-tile" onclick="${act}"><span class="hd-ic">${I(ic,21)}</span><span>${label}</span></button>`;

function p1Screen(o){
 return `<div class="pagehead"><div><h1>${o.title}</h1><p>${o.sub}</p></div></div>
 <div class="card auth2" style="text-align:center">
  <div class="qi" style="margin:0 auto 12px;width:64px;height:64px;border-radius:20px">${I(o.icon,30)}</div>
  <h2>${o.head}</h2><p class="mut">${o.body}</p>
  ${o.list?`<div class="agrp" style="text-align:left;margin:16px 0">${o.list.map(x=>`<div class="ar" style="cursor:default"><span class="ai">${I('check',18)}</span><span class="at"><b>${x}</b></span></div>`).join('')}</div>`:''}
  <button class="btn b w" onclick="${o.act}">${o.actLabel}</button>
 </div>`}

/* ---- Stock & Parties hub (bottom nav: Stock/Parties) ---- */
V.parties=()=>{const D=DB.d,low=D.prods.filter(p=>p.stock<=p.min);
 return `<div class="pagehead"><div><h1>Stock &amp; Parties</h1><p>Inventory, customers and suppliers</p></div></div>
 <div class="hd-grid cols3">
  ${p1Tile('store','Inventory',"go('stock')")}
  ${p1Tile('users','Customers',"go('customers')")}
  ${p1Tile('truck','Suppliers',"go('suppliers')")}
 </div>
 <div class="panel card"><h3>Low stock (${low.length})</h3>${low.slice(0,8).map(p=>`<div class="ln"><span>${esc(p.name)}</span><b>${p.stock}</b></div>`).join('')||'<p class="muted">All items are above their minimum.</p>'}</div>
 <div class="hd-sec">More</div>
 <div class="agrp">
  <div class="ar" onclick="go('reports')"><span class="ai">${I('chart',20)}</span><span class="at"><b>Reports</b><small>Sales, profit and payment summary</small></span>${I('right',18)}</div>
  <div class="ar" onclick="go('products')"><span class="ai">${I('box',20)}</span><span class="at"><b>Items &amp; Categories</b><small>Product list, prices and categories</small></span>${I('right',18)}</div>
 </div>`};

/* ---- Phase 2 placeholders still pending ---- */
V.challan=()=>p1Screen({title:'Delivery Challan',sub:'Move stock without a sale',icon:'list',head:'Coming in Phase 2',body:'Delivery challans for stock movement that do not change sales totals or customer dues.',list:['Item & quantity list','Receiver details','A4 print layout'],act:"go('billing')",actLabel:'Go to Billing'});
V.creditnote=()=>p1Screen({title:'Credit Note',sub:'Formal return / refund note',icon:'undo',head:'Coming in Phase 2',body:'Formal credit notes for returns and refunds, linked to the original bill and customer.',list:['Linked to original bill','Refund amount','Print / share'],act:"go('returns')",actLabel:'Open Returns'});

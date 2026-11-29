/* REPORTS: dashboard, all bills, sales/profit, custom range, Excel + PDF export */
let RG='today',RF='',RT='';
const sod=d=>{d=new Date(d);d.setHours(0,0,0,0);return d.getTime()};
function span(){const t0=sod(Date.now()),m={today:[t0,1e15],week:[t0-6*864e5,1e15],month:[t0-29*864e5,1e15],year:[t0-364*864e5,1e15],all:[0,1e15]};
 return RG==='custom'?[RF?sod(RF):0,RT?sod(RT)+864e5-1:1e15]:m[RG]}
const inSpan=(t,s)=>t>=s[0]&&t<=s[1];
function summary(s){const D=DB.d,l=D.bills.filter(b=>!b.cancelled&&inSpan(b.t,s)),r={n:l.length,gross:0,disc:0,tax:0,net:0,cost:0,Cash:0,UPI:0,Card:0,Credit:0},top={},cat={};
 l.forEach(b=>{r.gross+=b.sub;r.disc+=b.disc;r.tax+=b.tax;r.net+=b.total;r[b.pay]+=b.total;b.items.forEach(i=>{r.cost+=i.cost*i.qty;(top[i.name]=top[i.name]||{q:0,a:0}).q+=i.qty;top[i.name].a+=i.price*i.qty;cat[i.cat||'—']=(cat[i.cat||'—']||0)+i.price*i.qty})});
 r.ret=D.rets.filter(x=>inSpan(x.t,s)).reduce((a,x)=>a+x.amt,0);r.buy=D.buys.filter(x=>inSpan(x.t,s)).reduce((a,x)=>a+x.qty*x.cost,0);
 r.profit=r.net-r.tax-r.cost-r.ret;r.top=Object.entries(top).sort((a,b)=>b[1].q-a[1].q).slice(0,5);r.cat=Object.entries(cat).sort((a,b)=>b[1]-a[1]);return r}
V.home=()=>{const D=DB.d,t0=sod(Date.now()),s=summary([t0,1e15]),low=D.prods.filter(p=>p.stock<=p.min);
 return `<div class="pagehead"><div><h1>${esc(D.set.name)}</h1><p>Today's business at a glance</p></div></div>
 <div class="hero2"><small>Today's sales</small><strong>${inr(s.net)}</strong><div class="hrow"><span>${s.n} bills</span><span>Profit ${inr(s.profit)}</span><span>${low.length} low stock</span></div></div>
 <div class="quick"><button onclick="newBillGo()"><span class="qi">${I('plus',22)}</span>New Bill</button><button onclick="go('products')"><span class="qi">${I('box',22)}</span>Items</button><button onclick="go('stock')"><span class="qi">${I('store',22)}</span>Stock</button><button onclick="go('reports')"><span class="qi">${I('chart',22)}</span>Reports</button></div>
 <div class="panel card"><h3>Menu</h3><div class="hmenu">${menuLinks()}</div></div>
 ${low.length?`<div class="panel card"><h3>Low stock</h3>${low.slice(0,8).map(p=>`<div class="ln"><span>${esc(p.name)}</span><b>${p.stock}</b></div>`).join('')}</div>`:''}`};
let BR='today',BF='',BT='',BS='all';
const retAmt=b=>DB.d.rets.filter(x=>x.billId===b.id).reduce((s,x)=>s+x.amt,0);
V.bills=()=>{const D=DB.d,t0=sod(Date.now()),M={all:[0,1e15],today:[t0,1e15],week:[t0-6*864e5,1e15],month:[t0-29*864e5,1e15],custom:[BF?sod(BF):0,BT?sod(BT)+864e5-1:1e15]},sp=M[BR],ret=b=>!b.cancelled&&retAmt(b)>0;
 const all=D.bills.filter(b=>inSpan(b.t,sp)),l=all.filter(b=>BS==='all'||(BS==='cancelled'&&b.cancelled)||(BS==='returned'&&ret(b))||(BS==='paid'&&!b.cancelled&&!ret(b)));
 const ok=all.filter(b=>!b.cancelled),net=ok.reduce((s,b)=>s+b.total-retAmt(b),0),can=all.filter(b=>b.cancelled),rt=ok.reduce((s,b)=>s+retAmt(b),0);
 return `<div class="pagehead"><div><h1>All Bills</h1><p>${l.length} of ${all.length} bills</p></div></div>
 <div class="seg">${[['today','Today'],['week','7 Days'],['month','30 Days'],['all','All'],['custom','Custom']].map(r=>`<button class="${BR===r[0]?'on':''}" onclick="BR='${r[0]}';render()">${r[1]}</button>`).join('')}</div>
 ${BR==='custom'?`<div class="fg"><div><label class="lb">From</label><input type="date" value="${BF}" onchange="BF=this.value;render()"></div><div><label class="lb">To</label><input type="date" value="${BT}" onchange="BT=this.value;render()"></div></div>`:''}
 <div class="bsum"><div><small>Net sales</small><b>${inr(net)}</b></div><div><small>Cancelled (${can.length})</small><b class="danger">${inr(can.reduce((s,b)=>s+b.total,0))}</b></div><div><small>Returned</small><b>${inr(rt)}</b></div></div>
 <div class="chips">${[['all','All'],['paid','Paid'],['cancelled','Cancelled'],['returned','Returned']].map(x=>`<button class="${BS===x[0]?'on':''}" onclick="BS='${x[0]}';render()">${x[1]}</button>`).join('')}</div>
 <div class="list">${l.map(b=>{const ra=retAmt(b);return `<div class="card li" onclick="billView('${b.id}')"><div class="fl"><h4>#${b.no} ${b.cust?'• '+esc(b.cust):b.note?'• '+esc(b.note):''}</h4><small class="muted">${fmtD(b.t)} • ${b.pay}</small></div><div style="text-align:right"><b style="${b.cancelled?'text-decoration:line-through;color:var(--bad)':''}">${inr(b.total)}</b><br>${b.cancelled?'<span class="tg c">CANCELLED</span>':ra>0?`<span class="tg r">RETURNED ${inr(ra)}</span>`:'<span class="tg k">PAID</span>'}</div></div>`}).join('')||'<div class="emptybox">No bills for this filter</div>'}</div>`};
function billView(id){const b=DB.d.bills.find(x=>x.id===id);openSheet(`<h3>Bill #${b.no}</h3><p class="mut">${b.cust?esc(b.cust)+(b.phone?' • '+esc(b.phone):'')+' • ':''}${b.disc?'Discount '+inr(b.disc):''}</p>${b.items.map(i=>`<div class="ln"><span>${esc(i.name)} × ${i.qty}${i.rq?' (ret '+i.rq+')':''}</span><b>${inr(i.qty*i.price)}</b></div>`).join('')}<div class="ln tt"><span>Total (${b.pay})</span><b>${inr(b.total)}</b></div>
 <p class="lb" style="margin-top:12px">Print in format</p><div class="acts" style="margin-top:0">${Object.keys(FMT).filter(f=>f!=='custom').map(f=>`<button class="btn sm ${DB.d.set.paper===f?'b':'o'}" onclick="Print.as('${f}','${id}')">${FMT[f]}</button>`).join('')}</div><div class="acts">${b.cancelled?'':`<button class="btn o" onclick="retForm('${id}')">Return</button>`}${b.cancelled?'':`<button class="btn o danger" onclick="billCancel('${id}')">Cancel</button>`}</div>`)}
function billCancel(id){Dlg.confirm('Cancel this bill? Stock will be restored.',()=>billCancelDo(id),{yes:'Cancel bill',danger:1})}
function billCancelDo(id){const D=DB.d,b=D.bills.find(x=>x.id===id);b.cancelled=true;
 b.items.forEach(i=>{const p=D.prods.find(x=>x.id===i.id);if(p)p.stock+=i.qty-(i.rq||0)});const c=D.custs.find(x=>x.id===b.custId);if(c&&b.pay==='Credit')c.due=Math.max(0,c.due-b.total);DB.save();closeAll();render()}
V.reports=()=>{const s=summary(span()),R=(l,v)=>`<div class="ln"><span>${l}</span><b>${inr(v)}</b></div>`;
 return `<div class="pagehead"><div><h1>Reports</h1><p>Sales, profit, payments</p></div><div class="acts" style="margin:0"><button class="btn o sm" onclick="exportSales()">Excel</button><button class="btn o sm" onclick="Print.page()">PDF</button></div></div>
 <div class="seg">${[['today','Today'],['week','7 Days'],['month','30 Days'],['year','Year'],['all','All'],['custom','Custom']].map(r=>`<button class="${RG===r[0]?'on':''}" onclick="RG='${r[0]}';render()">${r[1]}</button>`).join('')}</div>
 ${RG==='custom'?`<div class="fg"><div><label class="lb">From</label><input type="date" value="${RF}" onchange="RF=this.value;render()"></div><div><label class="lb">To</label><input type="date" value="${RT}" onchange="RT=this.value;render()"></div></div>`:''}
 <div class="stats"><div class="stat"><small>Net sales</small><strong>${inr(s.net-s.ret)}</strong></div><div class="stat"><small>Bills</small><strong>${s.n}</strong></div><div class="stat"><small>Profit</small><strong>${inr(s.profit)}</strong></div><div class="stat"><small>Purchase</small><strong>${inr(s.buy)}</strong></div></div>
 <div class="panel card"><h3>Payments</h3>${R('Cash',s.Cash)}${R('UPI',s.UPI)}${R('Card',s.Card)}${R('Credit',s.Credit)}${R('Gross sales',s.gross)}${R('Discount',s.disc)}${R('GST collected',s.tax)}${R('Sales returns',s.ret)}</div>
 <div class="panel card"><h3>Best selling</h3>${s.top.map(t=>`<div class="ln"><span>${esc(t[0])} × ${t[1].q}</span><b>${inr(t[1].a)}</b></div>`).join('')||'<p class="muted">No data</p>'}</div>
 <div class="panel card"><h3>Category-wise</h3>${s.cat.map(c=>R(esc(c[0]),c[1])).join('')||'<p class="muted">No data</p>'}</div>`};
/* Excel export (SheetJS loaded on demand) */
function xlsx(){return window.XLSX?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';s.onload=ok;s.onerror=()=>{toast('Internet chahiye');no()};document.head.appendChild(s)})}
async function saveX(name,rows){await xlsx();const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),'Sheet1');Save.blob(name+'.xlsx',new Blob([XLSX.write(wb,{bookType:'xlsx',type:'array'})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))}
function exportSales(){const s=span();saveX('mexigo-sales',[['Bill','Date','Customer','Payment','Subtotal','Discount','GST','Total','Status']].concat(DB.d.bills.filter(b=>inSpan(b.t,s)).map(b=>[b.no,new Date(b.t).toLocaleString(),b.cust,b.pay,b.sub,b.disc,b.tax,b.total,b.cancelled?'Cancelled':'OK'])))}
function exportStock(){saveX('mexigo-stock',[['Product','Category','Barcode','Stock','Cost','Price','Value']].concat(DB.d.prods.map(p=>[p.name,p.cat,p.bc,p.stock,p.cost,p.price,p.stock*p.cost])))}

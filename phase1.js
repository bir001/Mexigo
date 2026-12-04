/* PHASE 1 + POLISH BATCH 2: Stock & Parties hub.
   Rich Tally-style overview with KPI cards, receivable/payable + cashflow graph,
   quick masters and a day book. Existing stock / people routes stay intact. */

const p1Tile=(ic,label,act)=>`<button class="hd-tile" onclick="${act}"><span class="hd-ic">${I(ic,21)}</span><span>${label}</span></button>`;

function partyTotals(){Ledger.reconcileAll();
 const sum=k=>{const lk=partyKind(k);return (DB.d[k]||[]).reduce((s,p)=>{const b=Ledger.balance(lk,p.id);return s+(b>0?b:0)},0)};
 return{rec:sum('custs'),pay:sum('sups')}}

function cashflowSeries(){const now=new Date(),out=[];
 for(let i=5;i>=0;i--){const start=new Date(now.getFullYear(),now.getMonth()-i,1).getTime(),end=new Date(now.getFullYear(),now.getMonth()-i+1,1).getTime()-1;
  const sales=DB.d.bills.filter(b=>!b.cancelled&&b.t>=start&&b.t<=end).reduce((s,b)=>s+(+b.total||0),0);
  const buy=DB.d.buys.filter(b=>b.t>=start&&b.t<=end).reduce((s,b)=>s+(+b.qty||0)*(+b.cost||0),0);
  out.push({label:new Date(start).toLocaleDateString('en-IN',{month:'short'}),sales,buy})}
 return out}

function lowStockGo(){SLOW=1;go('stock')}

function partyMasters(){const D=DB.d,rec=partyTotals();
 const row=(ic,title,sub,act)=>`<div class="ar" onclick="${act}"><span class="ai">${I(ic,20)}</span><span class="at"><b>${title}</b><small>${sub}</small></span>${I('right',18)}</div>`;
 return `<div class="agrp tally-masters">
  ${row('store','Inventory &amp; Stock','Items, stock value and purchases',"go('stock')")}
  ${row('users','Customer Ledgers',`${(D.custs||[]).length} customers • ${inr(rec.rec)} receivable`,"go('customers')")}
  ${row('truck','Supplier Ledgers',`${(D.sups||[]).length} suppliers • ${inr(rec.pay)} payable`,"go('suppliers')")}
  ${row('alert','Low Stock Alerts',`${D.prods.filter(p=>p.stock<=p.min).length} items need attention`,'lowStockGo()')}
  ${row('list','Day Book / All Vouchers','Sales, purchases, payments and returns','dayBook()')}
 </div>`}

function topBalances(){const all=[];
 (DB.d.custs||[]).forEach(p=>{const b=Ledger.balance('cust',p.id);if(Math.abs(b)>0.004)all.push({kind:'custs',p,b})});
 (DB.d.sups||[]).forEach(p=>{const b=Ledger.balance('sup',p.id);if(Math.abs(b)>0.004)all.push({kind:'sups',p,b})});
 all.sort((a,b)=>Math.abs(b.b)-Math.abs(a.b));
 if(!all.length)return '<div class="emptybox">No party balances yet.</div>';
 return all.slice(0,6).map(x=>{const bi=partyBalInfo(x.kind,x.b);
  return `<div class="card li party-li" onclick="partyOpen('${x.kind}','${x.p.id}')"><div class="av sm">${esc((x.p.name||'?')[0])}</div><div class="fl"><h4>${esc(x.p.name)}</h4><small class="muted">${x.kind==='custs'?'Customer':'Supplier'} • ${esc(x.p.phone||'No mobile')}</small></div><span class="pill ${bi.c}">${bi.t} ${inr(bi.a)}</span></div>`}).join('')}

function dayBook(){const rows=[],D=DB.d;
 (D.bills||[]).forEach(b=>{if(b.cancelled)return;rows.push({t:b.t,type:'Sales invoice',party:b.cust||b.note||'Walk-in',amt:+b.total||0,ic:'receipt',act:`billView('${b.id}')`})});
 (D.buys||[]).forEach(b=>rows.push({t:b.t,type:'Purchase',party:b.sup||'Supplier',amt:(+b.qty||0)*(+b.cost||0),ic:'truck',act:"go('stock')"}));
 (D.rets||[]).forEach(r=>rows.push({t:r.t,type:'Sales return',party:'Bill #'+r.billNo,amt:-(+r.amt||0),ic:'undo',act:"go('salesreturn')"}));
 (D.prets||[]).forEach(r=>rows.push({t:r.t,type:'Purchase return',party:r.sup||r.name||'Supplier',amt:-((+r.qty||0)*(+r.cost||0)),ic:'undo',act:"go('returns')"}));
 ['cust','sup'].forEach(k=>{(k==='cust'?(D.custs||[]):(D.sups||[])).forEach(p=>{(Ledger.raw(k,p.id)||[]).forEach(e=>{
  const label=e.type==='jama'?'Payment received':e.type==='pay'?'Payment paid':e.type==='credit'?'Credit note':k==='cust'?'Credit sale':'Credit purchase';
  const sign=(e.type==='jama'||e.type==='pay'||e.type==='credit')?-1:1;
  rows.push({t:e.t,type:label,party:p.name,amt:sign*(+e.amt||0),ic:k==='cust'?'users':'truck',act:`partyOpen('${k==='cust'?'custs':'sups'}','${p.id}')`})})})});
 rows.sort((a,b)=>b.t-a.t);
 openSheet(`<h3>Day Book / All Vouchers</h3><p class="muted" style="margin:4px 0 12px">Latest ${Math.min(rows.length,60)} transactions across sales, purchases, returns and party payments.</p>
 <div class="ledger">${rows.slice(0,60).map(r=>`<div class="lgrow" onclick="${r.act}" style="cursor:pointer"><div class="lgd"><b>${esc(r.type)}</b><small>${fmtD(r.t)} • ${esc(r.party)}</small></div><div class="lgamt"><b class="${r.amt<0?'cr':'dr'}">${r.amt<0?'-':''}${inr(Math.abs(r.amt))}</b><small>${r.amt<0?'Out':'In'}</small></div></div>`).join('')||'<div class="emptybox">No vouchers yet.</div>'}</div>
 <button class="btn o w" onclick="closeAll()">Close</button>`)}

V.parties=()=>{const D=DB.d,low=D.prods.filter(p=>p.stock<=p.min),flow=cashflowSeries(),rec=partyTotals();
 const stockVal=D.prods.reduce((s,p)=>s+(+p.stock||0)*(+p.cost||0),0);
 const maxFlow=Math.max(1,...flow.map(x=>Math.max(x.sales,x.buy))),maxParty=Math.max(1,rec.rec,rec.pay);
 const pct=v=>Math.max(3,Math.round(v/maxFlow*100)),bpct=v=>v>0?Math.max(2,Math.round(v/maxParty*100)):0;
 return `<div class="pagehead"><div><h1>Stock &amp; Parties</h1><p>Tally overview • inventory, receivables and payables</p></div><button class="btn o sm" onclick="go('stock')">${I('store',15)} Inventory</button></div>
 <div class="tally-kpis">
  <div class="tally-kpi"><span class="tk-ic">${I('store',19)}</span><small>Total Stock Value</small><b>${inr(stockVal)}</b><em>${D.prods.length} items • ${low.length} low</em></div>
  <div class="tally-kpi rec"><span class="tk-ic">${I('users',19)}</span><small>Total Receivable</small><b>${inr(rec.rec)}</b><em>To collect from customers</em></div>
  <div class="tally-kpi pay"><span class="tk-ic">${I('truck',19)}</span><small>Total Payable</small><b>${inr(rec.pay)}</b><em>To pay suppliers</em></div>
 </div>
 <div class="panel card tally-flow">
  <div class="tally-flow-head"><div><h3>Receivable vs Payable</h3><p class="muted">Money to collect and money to pay</p></div><button class="pill" onclick="go('customers')">Open ledgers</button></div>
  <div class="flowcmp">
   <div><div class="flowlab"><span><i class="dot rec"></i>Receivable</span><b class="dr">${inr(rec.rec)}</b></div><div class="flowbar"><i style="width:${bpct(rec.rec)}%"></i></div></div>
   <div><div class="flowlab"><span><i class="dot pay"></i>Payable</span><b>${inr(rec.pay)}</b></div><div class="flowbar pay"><i style="width:${bpct(rec.pay)}%"></i></div></div>
  </div>
  <div class="flowchart-head"><b>Cashflow</b><small>Sales vs purchases • last 6 months</small></div>
  <div class="flowchart">${flow.map(x=>`<div class="flowcol"><div class="flowcols"><i class="in" style="height:${x.sales?pct(x.sales):0}%"></i><i class="out" style="height:${x.buy?pct(x.buy):0}%"></i></div><small>${esc(x.label)}</small></div>`).join('')}</div>
  <div class="flowlegend"><span><i class="in"></i>Sales in</span><span><i class="out"></i>Purchases out</span></div>
 </div>
 <div class="hd-sec">Quick Tally Masters</div>
 ${partyMasters()}
 <div class="hd-sec">Top Balances</div>
 <div class="list">${topBalances()}</div>`};

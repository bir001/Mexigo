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
/* ---- Home dashboard (Phase 1: swipe-style compact business dashboard) ---- */
let HP='today',HDS=[],HDX=null;
const HP_LABEL={today:'Today',month:'This Month',year:'This Year'};
function homeSpan(p){const d=new Date();d.setHours(0,0,0,0);
 if(p==='month')return [new Date(d.getFullYear(),d.getMonth(),1).getTime(),1e15];
 if(p==='year')return [new Date(d.getFullYear(),0,1).getTime(),1e15];
 return [d.getTime(),1e15]}
function homeSeries(p){const d=new Date(),b=[];d.setHours(0,0,0,0);
 if(p==='year'){for(let i=11;i>=0;i--){const s=new Date(d.getFullYear(),d.getMonth()-i,1),e=new Date(d.getFullYear(),d.getMonth()-i+1,1).getTime()-1;b.push({label:s.toLocaleDateString('en-IN',{month:'short'}),start:s.getTime(),end:e})}}
 else if(p==='month'){for(let i=5;i>=0;i--){const e=d.getTime()+864e5-1-i*7*864e5;b.push({label:i===0?'This wk':'W'+(6-i),start:e-7*864e5+1,end:e})}}
 else{for(let i=6;i>=0;i--){const s=d.getTime()-i*864e5;b.push({label:new Date(s).toLocaleDateString('en-IN',{weekday:'short'}),start:s,end:s+864e5-1})}}
 return b.map(x=>({...x,sales:DB.d.bills.filter(v=>!v.cancelled&&v.t>=x.start&&v.t<=x.end).reduce((a,v)=>a+v.total,0),buy:DB.d.buys.filter(v=>v.t>=x.start&&v.t<=x.end).reduce((a,v)=>a+v.qty*v.cost,0)}))}
function homeBarInfo(i){const x=HDS[i];if(x)toast(x.label+' — Sales '+inr(x.sales)+' · Purchase '+inr(x.buy))}
function hdSwipeStart(e){HDX=e.changedTouches&&e.changedTouches[0]?e.changedTouches[0].clientX:null}
function hdSwipeEnd(e){if(HDX==null||!e.changedTouches||!e.changedTouches[0])return;const dx=e.changedTouches[0].clientX-HDX;HDX=null;if(Math.abs(dx)<40)return;
 const order=['today','month','year'];let i=order.indexOf(HP);i=dx<0?Math.min(order.length-1,i+1):Math.max(0,i-1);if(order[i]!==HP){HP=order[i];render()}}
const homeTile=(ic,label,act)=>`<button class="hd-tile" onclick="${act}"><span class="hd-ic">${I(ic,27)}</span><span>${label}</span></button>`;
const moreTile=()=>`<button class="hd-tile hd-more-btn" id="hd-more-btn" onclick="hdMoreToggle()" aria-expanded="false" aria-controls="hd-more-panel"><span class="hd-ic">${I('dots',27)}<i class="hd-chev">${I('chev',12)}</i></span><span>More</span></button>`;
function hdMoreToggle(force){const p=$('#hd-more-panel'),b=$('#hd-more-btn');if(!p||!b)return;
 const open=force===1?true:!p.classList.contains('on');
 p.classList.toggle('on',open);p.inert=!open;p.setAttribute('aria-hidden',open?'false':'true');
 b.setAttribute('aria-expanded',open?'true':'false');
 const l=b.querySelector('span:last-child');if(l)l.textContent=open?'Less':'More'}
V.home=()=>{const D=DB.d,sp=homeSpan(HP),s=summary(sp),low=D.prods.filter(p=>p.stock<=p.min),series=homeSeries(HP);HDS=series;
 const max=Math.max(1,...series.map(x=>Math.max(x.sales,x.buy)));
 const bar=(v,c)=>`<i class="hd-bar ${c}" style="height:${v?Math.max(3,Math.round(v/max*100)):0}%"></i>`;
 return `<div class="hd-home"><div class="pagehead"><div><h1>${esc(D.set.name)}</h1><p>Business dashboard • ${navigator.onLine?'Online':'Offline'}</p></div><button class="ib" onclick="openDrawer()" aria-label="All tools">${I('grid',20)}</button></div>
 <div class="hero2 hd-hero" ontouchstart="hdSwipeStart(event)" ontouchend="hdSwipeEnd(event)">
  <div class="hd-hero-top"><small>${HP_LABEL[HP]} overview</small><div class="hd-toggle">${[['today','Today'],['month','This Month'],['year','This Year']].map(t=>`<button class="${HP===t[0]?'on':''}" onclick="HP='${t[0]}';render()">${t[1]}</button>`).join('')}</div></div>
  <div class="hd-split"><div><small>Sales</small><strong>${inr(s.net-s.ret)}</strong></div><div class="hd-div"></div><div><small>Purchases</small><strong>${inr(s.buy)}</strong></div></div>
  <div class="hrow"><span>${s.n} Bill${s.n===1?'':'s'}</span><span>Profit ${inr(s.profit)}</span><span>${low.length} Low stock</span></div>
  <button class="hd-link" onclick="go('bills')">View Bills ${I('right',15)}</button>
 </div>
 <div class="hd-sec">Create <a onclick="hdMoreToggle(1)">All tools</a></div>
 <div class="hd-card"><div class="hd-grid">
  ${homeTile('receipt','Invoice','newBillGo()')}
  ${homeTile('zap','Fast Calc Bill',"MexigoAccess.go('fastcalc','allowCalculatorBilling')")}
  ${homeTile('truck','Purchase','buyForm()')}
  ${homeTile('file','Quotation',"MexigoAccess.go('quotation','allowA4Templates')")}
  ${homeTile('tag','Print Label',"go('labels')")}
  ${homeTile('list','Challan',"go('challan')")}
  ${homeTile('undo','Credit Note',"go('creditnote')")}
  ${moreTile()}
 </div>
 <div class="hd-more" id="hd-more-panel" aria-hidden="true" inert>
  <div class="bl-more-sec">Sales</div>
  <div class="hd-grid">
   ${homeTile('receipt','Invoice','newBillGo()')}
   ${homeTile('file','Tax Invoice',"MexigoAccess.go('taxinvoice','allowA4Templates')")}
   ${homeTile('zap','Fast Calc Bill',"MexigoAccess.go('fastcalc','allowCalculatorBilling')")}
   ${homeTile('scan','Scan Billing',"go('scanbill')")}
   ${homeTile('file','Quotation',"MexigoAccess.go('quotation','allowA4Templates')")}
   ${homeTile('list','Challan',"go('challan')")}
  </div>
  <div class="bl-more-sec">Returns</div>
  <div class="hd-grid">
   ${homeTile('file','Credit Note',"go('creditnote')")}
   ${homeTile('undo','Sales Return',"go('salesreturn')")}
   ${homeTile('truck','Purchase Returns',"go('returns')")}
  </div>
  <div class="bl-more-sec">Purchases</div>
  <div class="hd-grid">
   ${homeTile('truck','Purchase','buyForm()')}
  </div>
  <div class="bl-more-sec">People</div>
  <div class="hd-grid">
   ${homeTile('users','Customers',"go('customers')")}
   ${homeTile('truck','Suppliers',"go('suppliers')")}
  </div>
  <div class="bl-more-sec">Stock</div>
  <div class="hd-grid">
   ${homeTile('store','Stock',"go('stock')")}
   ${homeTile('alert','Low Stock','lowStockGo()')}
   ${homeTile('list','Stock Take',"go('stock')")}
  </div>
  <div class="bl-more-sec">Reports</div>
  <div class="hd-grid">
   ${homeTile('chart','Reports',"go('reports')")}
  </div>
  <div class="bl-more-sec">Tools</div>
  <div class="hd-grid">
   ${homeTile('tag','Print Label',"go('labels')")}
   ${homeTile('qr','UPI QR Setup',"MexigoAccess.go('upiqr','allowCustomUpiQr')")}
   ${homeTile('printer','Printers',"go('settings')")}
  </div>
 </div></div>
 <div class="hd-sec">Quick Access</div>
 <div class="hd-card"><div class="hd-grid">
  ${homeTile('layout','Label Studio',"go('labels')")}
  ${homeTile('users','Customers',"go('customers')")}
  ${homeTile('truck','Suppliers',"go('suppliers')")}
  ${homeTile('chart','Reports',"go('reports')")}
  ${homeTile('file','Tax Invoice',"MexigoAccess.go('taxinvoice','allowA4Templates')")}
  ${homeTile('qr','UPI QR Setup',"MexigoAccess.go('upiqr','allowCustomUpiQr')")}
  ${homeTile('printer','Printers',"go('settings')")}
  ${homeTile('store','Stock',"go('stock')")}
 </div></div>
 <div class="panel card hd-chart">
  <div class="hd-chart-head"><div><h3>Sales vs Purchase</h3><p class="muted">${HP==='year'?'Last 12 months':HP==='month'?'Last 6 weeks':'Last 7 days'}</p></div><div class="hd-legend"><i class="s"></i>Sales<i class="b"></i>Purchase</div></div>
  <div class="hd-bars ${HP==='year'?'y12':''}">${series.map((x,i)=>`<div class="hd-bucket" onclick="homeBarInfo(${i})"><div class="hd-cols">${bar(x.sales,'s')}${bar(x.buy,'b')}</div><small>${esc(x.label)}</small></div>`).join('')}</div>
  <div class="hd-axis"><span>${inr(0)}</span><span>${inr(max)}</span></div>
 </div>
 ${low.length?`<div class="hd-alert" onclick="go('stock')"><span class="hd-ic">${I('alert',18)}</span><div><b>${low.length} item${low.length===1?'':'s'} low on stock</b><small>${esc(low.slice(0,3).map(p=>p.name).join(', '))}${low.length>3?'…':''}</small></div>${I('right',16)}</div>`:''}</div>`};
const retAmt=b=>DB.d.rets.filter(x=>x.billId===b.id).reduce((s,x)=>s+x.amt,0);
/* ---- Bills history: Sales / Purchases / Quotations / More ---- */
let BLT='sales',BLP='all',BLQ='',BLF='all';
const BL_TABS=[['sales','Sales'],['fastcalc','Fast Calc'],['purchases','Purchases'],['quotations','Quotations'],['more','More']];
const BL_FILTERS={
 sales:[['all','All'],['paid','Paid'],['pending','Pending'],['cancelled','Cancelled'],['drafts','Drafts']],
 fastcalc:[['all','All']],
 purchases:[['all','All'],['paid','Paid'],['pending','Pending']],
 quotations:[['all','All'],['open','Open'],['closed','Closed'],['cancelled','Cancelled'],['drafts','Drafts']]
};
function blSpan(){const d=new Date();d.setHours(0,0,0,0);if(BLP==='all')return[0,1e15];
 if(BLP==='month')return[new Date(d.getFullYear(),d.getMonth(),1).getTime(),1e15];
 if(BLP==='year')return[new Date(d.getFullYear(),0,1).getTime(),1e15];
 return[d.getTime(),1e15]}
function blTime(x){return +x.t||+x.updated||(typeof dsDateT==='function'?dsDateT(x.date):0)||0}
function blIn(t){const s=blSpan();t=+t||0;return t>=s[0]&&t<=s[1]}
const blMatch=(q,...vals)=>!q||vals.some(v=>String(v||'').toLowerCase().includes(q));
function blQuoteAmt(q){try{if(typeof dsInvTotals==='function')return dsInvTotals(q).grand}catch(e){}return +q.total||0}
function blQuoteState(q){const st=String(q.status||'draft').toLowerCase();if(st==='accepted')return'closed';if(st==='expired')return'cancelled';if(st==='sent')return'open';return'draft'}
function blPurchasePaid(p){return !p.supId}
function blSalesMatch(b){if(BLF==='all')return true;if(BLF==='cancelled')return !!b.cancelled;
 if(BLF==='pending')return !b.cancelled&&b.pay==='Credit';if(BLF==='paid')return !b.cancelled&&b.pay!=='Credit';return false}
function blPurchaseMatch(p){if(BLF==='all')return true;if(BLF==='paid')return blPurchasePaid(p);if(BLF==='pending')return !blPurchasePaid(p);return false}
function blQuoteMatch(q){if(BLF==='all')return true;const st=blQuoteState(q);return BLF==='drafts'?st==='draft':st===BLF}
function blData(){const q=BLQ.trim().toLowerCase(),D=DB.d;let base=[],total=0,pending=0;
 if(BLT==='sales'){
  base=D.bills.filter(b=>!isCalcBill(b)&&blIn(b.t)&&blMatch(q,b.cust,b.no,b.note)).sort((a,b)=>b.t-a.t);
  total=base.filter(b=>!b.cancelled).reduce((s,b)=>s+b.total-retAmt(b),0);
  pending=base.filter(b=>!b.cancelled&&b.pay==='Credit').reduce((s,b)=>s+b.total-retAmt(b),0);
 }else if(BLT==='fastcalc'){
  base=D.bills.filter(b=>isCalcBill(b)&&blIn(b.t)&&blMatch(q,b.cust,b.no,b.note)).sort((a,b)=>b.t-a.t);
  total=base.filter(b=>!b.cancelled).reduce((s,b)=>s+(+b.total||0),0);
  pending=base.filter(b=>!b.cancelled&&b.pay==='Credit').reduce((s,b)=>s+(+b.total||0),0);
 }else if(BLT==='purchases'){
  base=D.buys.filter(p=>blIn(p.t)&&blMatch(q,p.sup,p.name,p.note,p.id)).sort((a,b)=>b.t-a.t);
  total=base.reduce((s,p)=>s+(+p.qty||0)*(+p.cost||0),0);
  pending=base.filter(p=>!blPurchasePaid(p)).reduce((s,p)=>s+(+p.qty||0)*(+p.cost||0),0);
 }else if(BLT==='quotations'){
  base=(typeof StudioStore!=='undefined'?StudioStore.allQuotes():[]).filter(x=>blIn(blTime(x))&&blMatch(q,x.party,x.no,x.phone)).sort((a,b)=>blTime(b)-blTime(a));
  total=base.reduce((s,x)=>s+blQuoteAmt(x),0);
  pending=base.filter(x=>['open','draft'].includes(blQuoteState(x))).reduce((s,x)=>s+blQuoteAmt(x),0);
 }
 return {base,total,pending}}
function blSumHTML(d){return `<div><small>Total Amount</small><b>${inr(d.total)}</b></div><div><small>Pending</small><b>${inr(d.pending)}</b></div>`}
function blSalesRow(b){const ra=retAmt(b),cancelled=!!b.cancelled,pending=!cancelled&&b.pay==='Credit';
 const badge=cancelled?'<span class="bl-badge bad">Cancelled</span>':pending?'<span class="bl-badge low">Pending</span>':'<span class="bl-badge ok">Paid</span>';
 return `<div class="bl-row" onclick="billView('${b.id}')"><div class="fl"><h4>${esc(b.cust||b.note||'Walk-in Customer')}</h4><small>#${esc(b.no)} • ${fmtD(b.t)}${b.pay?' • '+esc(b.pay):''}</small></div><div class="bl-amt"><b>${inr(b.total-ra)}</b>${badge}</div></div>`}
function blCalcRow(b){const n=(b.items||[]).reduce((s,i)=>s+(+i.qty||0),0);
 return `<div class="bl-row" onclick="calcBillView('${b.id}')"><div class="fl"><h4>Fast Calc #${esc(b.no)}</h4><small>${fmtD(b.t)} • ${n} item${n===1?'':'s'}${b.pay?' • '+esc(b.pay):''}</small></div><div class="bl-amt"><b>${inr(b.total)}</b><span class="bl-badge info">Calc</span></div></div>`}
function blPurchaseRow(p){const paid=blPurchasePaid(p),amt=(+p.qty||0)*(+p.cost||0),pno=p.note||('PUR-'+String(p.id||'').slice(-6).toUpperCase());
 return `<div class="bl-row" onclick="blPurchaseView('${p.id}')"><div class="fl"><h4>${esc(p.sup||'Cash Supplier')}</h4><small>${esc(pno)} • ${fmtD(p.t)} • ${esc(p.name)} × ${p.qty}</small></div><div class="bl-amt"><b>${inr(amt)}</b><span class="bl-badge ${paid?'ok':'low'}">${paid?'Paid':'Pending'}</span></div></div>`}
function blQuoteRow(q){const st=blQuoteState(q),meta={open:['Open','info'],closed:['Closed','ok'],cancelled:['Cancelled','bad'],draft:['Draft','mut']}[st];
 return `<div class="bl-row" onclick="dsOpen('quo','${q.id}')"><div class="fl"><h4>${esc(q.party||'Walk-in Customer')}</h4><small>${esc(q.no||'—')} • ${fmtD(blTime(q)||Date.now())}</small></div><div class="bl-amt"><b>${inr(blQuoteAmt(q))}</b><span class="bl-badge ${meta[1]}">${meta[0]}</span></div></div>`}
function blEmpty(d){const has=d&&d.base&&d.base.length>0,cfg={
 sales:['No bills yet','Save your first bill and it will appear here.','newBillGo()','Create Bill'],
 fastcalc:['No Fast Calc entries yet','Save from Fast Calc and it will appear here.',"MexigoAccess.go('fastcalc','allowCalculatorBilling')",'Open Fast Calc'],
 purchases:['No purchases yet','Add a purchase from Inventory to see it here.','buyForm()','Add Purchase'],
 quotations:['No quotations yet','Create a quotation and it will appear here.',"MexigoAccess.go('quotation','allowA4Templates')",'Create Quotation']}[BLT]||['Nothing here yet','Try another filter.','render()','Refresh'];
 const title=has?'Nothing for this filter':cfg[0],msg=has?'Try another status or period.':cfg[1],act=has?"BLF='all';render()":cfg[2],label=has?'Show All':cfg[3];
 return `<div class="bl-empty"><div class="bl-empty-ic">${I(BLT==='sales'?'receipt':BLT==='fastcalc'?'clock':BLT==='purchases'?'truck':'file',26)}</div><b>${title}</b><p>${msg}</p><button class="btn b" onclick="${act}">${label}</button></div>`}
function blListHTML(d){let rows=[];
 if(BLT==='sales')rows=d.base.filter(blSalesMatch).map(blSalesRow);
 else if(BLT==='fastcalc')rows=d.base.map(blCalcRow);
 else if(BLT==='purchases')rows=d.base.filter(blPurchaseMatch).map(blPurchaseRow);
 else if(BLT==='quotations')rows=d.base.filter(blQuoteMatch).map(blQuoteRow);
 return rows.length?rows.join(''):blEmpty(d)}
function blRefresh(){const d=blData(),s=$('#blSum'),l=$('#blList');if(s)s.innerHTML=blSumHTML(d);if(l)l.innerHTML=blListHTML(d)}
function blTabs(){return `<div class="bl-tabs">${BL_TABS.map(t=>`<button class="${BLT===t[0]?'on':''}" onclick="BLT='${t[0]}';BLF='all';render()">${t[1]}</button>`).join('')}</div>`}
/* Fix 12B: keep the active segmented tab in view when the row scrolls. */
function blTabsFit(){const t=document.querySelector('.bl-tabs'),b=t&&t.querySelector('button.on');if(!t||!b)return;
 const pad=4,left=b.offsetLeft-pad,right=left+b.offsetWidth+pad;
 if(left<t.scrollLeft)t.scrollLeft=left;else if(right>t.scrollLeft+t.clientWidth)t.scrollLeft=right-t.clientWidth}
AFTER.bills=()=>{blTabsFit();if(typeof mxStickyWatch==='function')mxStickyWatch()};
function blFab(){if(BLT==='more')return '';
 const act=BLT==='sales'?'newBillGo()':BLT==='purchases'?'buyForm()':BLT==='fastcalc'?"MexigoAccess.go('fastcalc','allowCalculatorBilling')":"MexigoAccess.go('quotation','allowA4Templates')";
 const lab=BLT==='sales'?'New Bill':BLT==='purchases'?'New Purchase':BLT==='fastcalc'?'New Calc':'New Quotation';
 return `<button class="bl-fab" onclick="${act}" aria-label="${lab}">${I('plus',28)}</button>`}
function blPurchaseView(id){const p=DB.d.buys.find(x=>x.id===id);if(!p)return toast('Purchase not found');const amt=(+p.qty||0)*(+p.cost||0),pno=p.note||('PUR-'+String(p.id||'').slice(-6).toUpperCase());
 openSheet(`<h3>Purchase • ${esc(p.name)}</h3><p class="mut">${esc(pno)} • ${esc(p.sup||'Cash Supplier')} • ${fmtD(p.t)}</p>
 <div class="ln"><span>Quantity</span><b>${p.qty}</b></div><div class="ln"><span>Cost / unit</span><b>${inr(p.cost)}</b></div><div class="ln tt"><span>Total</span><b>${inr(amt)}</b></div>
 ${p.note?`<p class="lb" style="margin-top:12px">Note</p><p>${esc(p.note)}</p>`:''}
 <div class="acts"><button class="btn o" onclick="Print.a4('purchase','${p.id}')">A4 Purchase Bill</button><button class="btn o" onclick="closeAll()">Close</button></div>`)}
function blMore(){const tile=(ic,label,act)=>`<button class="hd-tile" onclick="${act}"><span class="hd-ic">${I(ic,21)}</span><span>${label}</span></button>`;
 return `<div class="bl-card bl-more">
  <div class="bl-more-sec">Sales &amp; Orders</div><div class="hd-grid">${tile('file','Credit Notes',"go('creditnote')")}${tile('undo','Sales Return',"go('salesreturn')")}${tile('truck','Purchase Returns',"go('returns')")}</div>
  <div class="bl-more-sec">Purchases</div><div class="hd-grid">${tile('truck','Purchase','buyForm()')}</div>
  <div class="bl-more-sec">Compliance</div><div class="hd-grid">${tile('list','Challan',"go('challan')")}</div>
  <div class="bl-more-sec">Finance &amp; Tools</div><div class="hd-grid">${tile('store','Stock',"go('stock')")}</div>
 </div>`}
V.bills=()=>{const d=blData();
 return `<div class="bl-wrap">${blTabs()}
 ${BLT==='more'?blMore():`<div class="bl-sticky">
  <div class="bl-filters"><div class="bl-search">${I('search',18)}<input id="blSearch" value="${esc(BLQ)}" placeholder="Search party / bill no." oninput="BLQ=this.value;blRefresh()"></div>
  <div class="bl-period"><select onchange="BLP=this.value;blRefresh()">${[['today','Today'],['month','This Month'],['year','This Year'],['all','All']].map(p=>`<option value="${p[0]}" ${BLP===p[0]?'selected':''}>${p[1]}</option>`).join('')}</select></div></div>
  <div class="bl-chips">${BL_FILTERS[BLT].map(f=>`<button class="${BLF===f[0]?'on':''}" onclick="BLF='${f[0]}';render()">${f[1]}</button>`).join('')}</div>
 </div>
 <div class="bl-card bl-sumcard"><div class="bl-sum" id="blSum">${blSumHTML(d)}</div></div>
 <div class="bl-list" id="blList">${blListHTML(d)}</div>`}
 ${blFab()}</div>`};
function billView(id){const b=DB.d.bills.find(x=>x.id===id);openSheet(`<h3>Bill #${b.no}</h3><p class="mut">${b.cust?esc(b.cust)+(b.phone?' • '+esc(b.phone):'')+' • ':''}${b.disc?'Discount '+inr(b.disc):''}</p>${b.items.map(i=>`<div class="ln"><span>${esc(i.name)} × ${i.qty}${i.rq?' (ret '+i.rq+')':''}</span><b>${inr(i.qty*i.price)}</b></div>`).join('')}<div class="ln tt"><span>Total (${b.pay})</span><b>${inr(b.total)}</b></div>
 <p class="lb" style="margin-top:12px">Print in format</p><div class="acts" style="margin-top:0">${Object.keys(FMT).filter(f=>f!=='custom').map(f=>`<button class="btn sm ${DB.d.set.paper===f?'b':'o'}" onclick="Print.as('${f}','${id}')">${FMT[f]}</button>`).join('')}</div><div class="acts"><button class="btn o" onclick="Print.a4('invoice','${id}')">A4 Invoice</button><button class="btn o" onclick="Print.a4('quotation','${id}')">A4 Quote</button></div><div class="acts">${b.cancelled?'':`<button class="btn o" onclick="retForm('${id}')">Return</button>`}${b.cancelled?'':`<button class="btn o danger" onclick="billCancel('${id}')">Cancel</button>`}</div>`)}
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
function xlsx(){return window.XLSX?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';s.onload=ok;s.onerror=()=>{toast('Internet connection required');no()};document.head.appendChild(s)})}
async function saveX(name,rows){await xlsx();const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),'Sheet1');Save.blob(name+'.xlsx',new Blob([XLSX.write(wb,{bookType:'xlsx',type:'array'})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))}
function exportSales(){const s=span();saveX('mexigo-sales',[['Bill','Date','Customer','Payment','Subtotal','Discount','GST','Total','Status']].concat(DB.d.bills.filter(b=>inSpan(b.t,s)).map(b=>[b.no,new Date(b.t).toLocaleString(),b.cust,b.pay,b.sub,b.disc,b.tax,b.total,b.cancelled?'Cancelled':'OK'])))}
function exportStock(){saveX('mexigo-stock',[['Product','Category','Barcode','Stock','Cost','Price','Value']].concat(DB.d.prods.map(p=>[p.name,p.cat,p.bc,p.stock,p.cost,p.price,p.stock*p.cost])))}

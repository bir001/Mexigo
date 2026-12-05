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
let HG='7',HGTIP=null;
function hdShort(v){v=Math.abs(+v||0);
 if(v>=1e7)return (v/1e7).toFixed(1).replace(/\.0$/,'')+'Cr';
 if(v>=1e5)return (v/1e5).toFixed(1).replace(/\.0$/,'')+'L';
 if(v>=1e3)return (v/1e3).toFixed(1).replace(/\.0$/,'')+'k';
 return String(Math.round(v))}
function hdNice(v){v=+v||0;if(v<=0)return 100;const p=Math.pow(10,Math.floor(Math.log10(v))),n=v/p;
 return (n<=1?1:n<=2?2:n<=5?5:10)*p}
function hdGraphSeries(){const d=new Date();d.setHours(0,0,0,0);const out=[],t0=d.getTime();
 if(HG==='30'){const st0=t0-29*864e5;
  for(let i=0;i<6;i++){const st=st0+i*5*864e5,en=st+5*864e5-1;
   out.push({label:new Date(st).toLocaleDateString('en-IN',{day:'2-digit',month:'short'}),start:st,end:en})}}
 else for(let i=6;i>=0;i--){const st=t0-i*864e5;
  out.push({label:new Date(st).toLocaleDateString('en-IN',{weekday:'short'}),start:st,end:st+864e5-1})}
 return out.map(x=>{const bills=DB.d.bills.filter(b=>!b.cancelled&&b.t>=x.start&&b.t<=x.end);
  const sales=bills.reduce((a,b)=>a+(+b.total||0),0),tax=bills.reduce((a,b)=>a+(+b.tax||0),0);
  const cost=bills.reduce((a,b)=>a+(b.items||[]).reduce((q,i)=>q+(+i.cost||0)*(+i.qty||0),0),0);
  const ret=DB.d.rets.filter(r=>r.t>=x.start&&r.t<=x.end).reduce((a,r)=>a+(+r.amt||0),0);
  return {...x,sales,buy:DB.d.buys.filter(b=>b.t>=x.start&&b.t<=x.end).reduce((a,b)=>a+(+b.qty||0)*(+b.cost||0),0),profit:sales-tax-cost-ret}})}
function hdNet(){const d=new Date();d.setHours(0,0,0,0);const t0=d.getTime(),dur=HG==='30'?30:7,start=t0-(dur-1)*864e5;
 const cur=summary([start,1e15]),prev=summary([start-dur*864e5,start-1]);
 const net=cur.net-cur.ret,pnet=prev.net-prev.ret;
 return{net,pnet,delta:pnet?(net-pnet)/Math.abs(pnet)*100:(net?100:0)}}
function hdGraphSvg(rows){const W=304,H=164,L=38,R=6,T=18,B=24,pw=W-L-R,ph=H-T-B;
 const max=Math.max(1,...rows.map(x=>Math.max(x.sales,x.buy))),top=hdNice(max),mid=top/2,n=rows.length;
 const gw=pw/n,bw=Math.min(11,Math.max(3,gw*.26)),gap=Math.max(1.5,bw*.22);
 const grid=[0,mid,top].map(v=>{const y=H-B-(v/top)*ph;
  return`<line x1="${L}" y1="${y.toFixed(1)}" x2="${W-R}" y2="${y.toFixed(1)}" stroke="var(--ln)" stroke-width="1"/><text x="${L-4}" y="${(y+3).toFixed(1)}" text-anchor="end" font-size="10" fill="var(--mut)">₹${hdShort(v)}</text>`}).join('');
 const bars=rows.map((x,i)=>{const c=L+gw*(i+.5),sH=x.sales/top*ph,bH=x.buy/top*ph;
  const sx=c-(bw+gap)/2,bx=c+(gap/2),sy=H-B-sH,by=H-B-bH;
  const sl=x.sales>0?`<text x="${(sx+bw/2).toFixed(1)}" y="${(sy-3).toFixed(1)}" text-anchor="middle" font-size="7" fill="var(--mut)">${hdShort(x.sales)}</text>`:'';
  const bl=x.buy>0?`<text x="${(bx+bw/2).toFixed(1)}" y="${(by-3).toFixed(1)}" text-anchor="middle" font-size="7" fill="var(--mut)">${hdShort(x.buy)}</text>`:'';
  return`<rect x="${sx.toFixed(1)}" y="${sy.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0,sH).toFixed(1)}" rx="2" fill="var(--b)"/>`+
   `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0,bH).toFixed(1)}" rx="2" fill="var(--gold)"/>`+sl+bl+
   `<text x="${c.toFixed(1)}" y="${H-7}" text-anchor="middle" font-size="10" fill="var(--mut)">${esc(x.label)}</text>`}).join('');
 const hits=rows.map((x,i)=>`<rect data-hit="${i}" x="${(L+gw*i).toFixed(1)}" y="${T}" width="${gw.toFixed(1)}" height="${ph}" fill="transparent" style="cursor:pointer" onclick="hdGraphPick(${i})"/>`).join('');
 return `<svg id="hdGraph" class="hd-graph-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Sales versus purchase chart">${grid}${bars}${hits}</svg>`}
function hdGraphPick(i){const x=HDS[i],tip=$('#hdTip');if(!x||!tip)return;
 if(HGTIP===i){HGTIP=null;tip.classList.remove('on');return}
 HGTIP=i;const pc=x.profit>=0?'ok':'bad';
 tip.innerHTML=`<b>${esc(x.label)}</b><span><i class="s"></i>Sales<b>${inr(x.sales)}</b></span><span><i class="b"></i>Purchase<b>${inr(x.buy)}</b></span><span><i class="${pc}"></i>Profit<b class="${pc}">${inr(x.profit)}</b></span>`;
 tip.classList.add('on');
 const svg=$('#hdGraph'),hit=svg&&svg.querySelector('[data-hit="'+i+'"]');
 if(!svg||!hit)return;
 const sr=svg.getBoundingClientRect(),hr=hit.getBoundingClientRect(),br=tip.parentNode.getBoundingClientRect();
 const left=hr.left+hr.width/2-br.left,w=Math.min(190,br.width-8);
 tip.style.left=Math.max(w/2+2,Math.min(left,br.width-w/2-2))+'px';tip.style.top='2px'}
function hdGraphBody(){const rows=hdGraphSeries();HDS=rows;HGTIP=null;
 const n=hdNet(),cls=n.delta>.05?'up':n.delta<-.05?'down':'flat';
 const cmp=n.pnet>0?`<span class="hd-delta ${cls}">${n.delta>0?'+':''}${(Math.round(n.delta*10)/10)}% vs ${HG==='30'?'previous 30 days':'last week'}</span>`:'';
 const empty=!rows.some(x=>x.sales>0||x.buy>0);
 return `<div class="hd-graph-head"><div><h3>Sales vs Purchase</h3><p class="hd-net">Net ${HG==='30'?'last 30 days':'this week'}: <b>${inr(n.net)}</b> ${cmp}</p></div>
  <div class="hd-graph-toggle">${[['7','7 Days'],['30','30 Days']].map(t=>`<button type="button" class="${HG===t[0]?'on':''}" onclick="hdGraphSet('${t[0]}')">${t[1]}</button>`).join('')}</div></div>
 <div class="hd-legend"><span><i class="s"></i>Sales</span><span><i class="b"></i>Purchase</span><span class="hd-legend-hint">Tap a bar for profit</span></div>
 <div class="hd-chart-body">${empty?`<div class="hd-graph-empty">No sales yet - make your first bill</div>`:hdGraphSvg(rows)}<div class="hd-tip" id="hdTip" aria-live="polite"></div></div>
 <div class="hd-graph-foot"><span>Amounts in ₹</span><a class="hd-report-link" onclick="go('reports')">View in Reports ${I('right',14)}</a></div>`}
function hdGraphSet(p){HG=p;const el=$('#hdGraphCard');if(el)el.innerHTML=hdGraphBody()}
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
V.home=()=>{const D=DB.d,sp=homeSpan(HP),s=summary(sp),low=D.prods.filter(p=>p.stock<=p.min);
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
 <div class="panel card hd-chart hd-graph-card" id="hdGraphCard">${hdGraphBody()}</div>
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
/* ---- Step 15: Reports analytics helpers (plain SVG, existing data only) ---- */
let RIM='top-profit';
const rpPct=n=>{const v=Math.round((+n||0)*10)/10;return (isFinite(v)?v:0)+'%'};
function rpPrevSpan(s){if(RG==='all')return null;const now=Date.now();let a,b,off;
 if(RG==='custom'){if(!RF)return null;a=sod(RF);b=RT?Math.min(sod(RT)+864e5-1,now):now;off=b-a+1}
 else{const t0=sod(now);a={today:t0,week:t0-6*864e5,month:t0-29*864e5,year:t0-364*864e5}[RG];
  off={today:864e5,week:7*864e5,month:30*864e5,year:365*864e5}[RG];b=now;if(a==null)return null}
 if(!(off>0)||a<=0)return null;return [a-off,b-off]}
function rpDelta(cur,prev){if(prev==null)return null;if(!prev)return cur?100:0;return (cur-prev)/Math.abs(prev)*100}
function rpKpi(label,value,d,mode){let cls='rp-flat',txt='';
 if(d!=null&&isFinite(d)){const up=d>0.05,down=d<-0.05;cls=mode==='neutral'?'rp-flat':up?'rp-up':down?'rp-down':'rp-flat';
  txt=(d>0?'+':'')+(Math.round(d*10)/10)+(mode==='pp'?' pp':'%')+' vs prev'}
 return `<div class="rp-kpi"><small>${label}</small><strong>${value}</strong>${txt?`<span class="rp-delta ${cls}">${txt}</span>`:''}</div>`}
function rpMonths(n){const d=new Date();d.setHours(0,0,0,0);const out=[];
 for(let i=n-1;i>=0;i--){const x=new Date(d.getFullYear(),d.getMonth()-i,1),y=new Date(d.getFullYear(),d.getMonth()-i+1,1).getTime()-1;
  out.push({label:x.toLocaleDateString('en-IN',{month:'short'}),start:x.getTime(),end:y})}
 return out}
function rpBuckets(s){const now=Date.now();let a=s[0]||0,b=Math.min(s[1],now);
 if(RG==='all'||!a)return rpMonths(12);
 if(RG==='today'){const out=[],t0=sod(now);
  for(let i=0;i<6;i++){const h=i*4;out.push({label:h===0?'12a':h<12?h+'a':h===12?'12p':(h-12)+'p',start:t0+i*4*3600e3,end:t0+(i+1)*4*3600e3-1})}return out}
 if(RG==='week'){const out=[],t0=sod(now);
  for(let i=6;i>=0;i--){const st=t0-i*864e5;out.push({label:new Date(st).toLocaleDateString('en-IN',{weekday:'short'}),start:st,end:st+864e5-1})}return out}
 if(RG==='month'){const out=[],st0=sod(now)-29*864e5;
  for(let i=0;i<10;i++){const st=st0+i*3*864e5;out.push({label:new Date(st).toLocaleDateString('en-IN',{day:'2-digit'}),start:st,end:st+3*864e5-1})}return out}
 if(RG==='year')return rpMonths(12);
 const dur=Math.max(864e5,b-a+1),days=Math.ceil(dur/864e5),n=Math.min(12,Math.max(1,days)),step=dur/n,out=[];
 for(let i=0;i<n;i++){const st=Math.round(a+i*step),en=Math.round(a+(i+1)*step)-1;
  out.push({label:new Date(st).toLocaleDateString('en-IN',{day:'2-digit',month:'short'}),start:st,end:en})}
 return out}
function rpTrendRows(s){return rpBuckets(s).map(x=>{
 const bills=DB.d.bills.filter(b=>!b.cancelled&&inSpan(b.t,[x.start,x.end]));
 const sales=bills.reduce((a,b)=>a+(+b.total||0),0),tax=bills.reduce((a,b)=>a+(+b.tax||0),0);
 const cost=bills.reduce((a,b)=>a+(b.items||[]).reduce((q,i)=>q+(+i.cost||0)*(+i.qty||0),0),0);
 const ret=DB.d.rets.filter(r=>inSpan(r.t,[x.start,x.end])).reduce((a,r)=>a+(+r.amt||0),0);
 const buy=DB.d.buys.filter(r=>inSpan(r.t,[x.start,x.end])).reduce((a,r)=>a+(+r.qty||0)*(+r.cost||0),0);
 return {...x,sales,tax,cost,buy,ret,profit:sales-tax-cost-ret}})}
function rpEmpty(msg){return `<div class="rp-empty">${msg||'No data'}</div>`}
function rpTrendChart(rows,s){if(!s.n)return rpEmpty();
 const W=320,H=104,pad=5,top=8,bottom=18,max=Math.max(1,...rows.map(r=>r.sales));
 const n=rows.length,inner=W-pad*2,gap=Math.max(2,Math.min(6,inner/n*.3)),bw=Math.max(2,(inner-gap*(n-1))/n);
 const bars=[],pts=[];
 rows.forEach((r,i)=>{const h=Math.max(0,Math.round(r.sales/max*(H-top-bottom))),x=pad+i*(bw+gap);
  bars.push(`<rect x="${x.toFixed(1)}" y="${(H-bottom-h).toFixed(1)}" width="${bw.toFixed(1)}" height="${h}" rx="2" fill="var(--b)" opacity=".85"/>`);
  pts.push(`${(x+bw/2).toFixed(1)},${(H-bottom-h).toFixed(1)}`)});
 const step=Math.ceil(n/6);
 const labels=rows.map((r,i)=>i%step===0||i===n-1?`<text x="${(pad+i*(bw+gap)+bw/2).toFixed(1)}" y="${H-4}" text-anchor="middle" font-size="8" fill="var(--mut)">${esc(r.label)}</text>`:'').join('');
 return `<svg class="rp-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Sales trend">${bars.join('')}<polyline points="${pts.join(' ')}" fill="none" stroke="var(--b)" stroke-width="1.5" opacity=".6"/>${labels}</svg>`}
function rpCompareChart(s){if(!s.n&&!s.buy)return rpEmpty();
 const net=Math.max(0,s.net-s.ret);
 const vals=[['Sales',net,'var(--b)'],['Purchase',s.buy,'var(--b2)'],['Profit',s.profit,s.profit<0?'var(--bad)':'var(--ok)']];
 const W=320,rowH=28,H=vals.length*rowH+4,labelW=62,maxW=W-labelW-78,max=Math.max(1,...vals.map(v=>Math.abs(v[1])));
 return `<svg class="rp-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Sales, purchase and profit">${vals.map((v,i)=>{
  const w=Math.max(0,Math.round(Math.abs(v[1])/max*maxW)),y=i*rowH+4;
  return `<text x="0" y="${y+13}" font-size="10" fill="var(--mut)">${v[0]}</text><rect x="${labelW}" y="${y+4}" width="${w}" height="12" rx="3" fill="${v[2]}"/><text x="${W-2}" y="${y+13}" text-anchor="end" font-size="10" fill="var(--ink)" font-weight="600">${inr(v[1])}</text>`}).join('')}</svg>`}
function rpDonutChart(s){const parts=[['Cash',+s.Cash||0,'var(--b)'],['UPI',+s.UPI||0,'var(--b2)'],['Card',+s.Card||0,'var(--gold)'],['Credit',+s.Credit||0,'var(--ok)']].filter(x=>x[1]>0);
 const total=parts.reduce((a,x)=>a+x[1],0);if(!total)return rpEmpty();
 const C=2*Math.PI*30;let off=0;
 const segs=parts.map(p=>{const len=p[1]/total*C,el=`<circle cx="45" cy="45" r="30" fill="none" stroke="${p[2]}" stroke-width="14" stroke-dasharray="${len.toFixed(2)} ${(C-len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 45 45)"/>`;off+=len;return el}).join('');
 const legend=parts.map(p=>`<div class="rp-leg"><i style="background:${p[2]}"></i><span>${p[0]}</span><b>${inr(p[1])}</b><small>${Math.round(p[1]/total*100)}%</small></div>`).join('');
 return `<div class="rp-donut"><svg class="rp-chart rp-donut-svg" viewBox="0 0 90 90" role="img" aria-label="Payment split">${segs}<text x="45" y="47" text-anchor="middle" font-size="8" fill="var(--mut)">Total</text></svg><div class="rp-legend">${legend}</div></div>`}
function rpCatChart(s){const cats=s.cat.slice(0,6);if(!cats.length)return rpEmpty();
 const W=320,rowH=26,H=cats.length*rowH+4,labelW=86,maxW=W-labelW-56,max=Math.max(1,...cats.map(c=>c[1]));
 return `<svg class="rp-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Category-wise sales">${cats.map((c,i)=>{
  const y=i*rowH+4,w=Math.max(0,Math.round(c[1]/max*maxW)),name=String(c[0]||'—'),nm=name.length>14?name.slice(0,13)+'…':name;
  return `<text x="0" y="${y+13}" font-size="9.5" fill="var(--mut)">${esc(nm)}</text><rect x="${labelW}" y="${y+4}" width="${w}" height="11" rx="3" fill="var(--b)"/><text x="${W-2}" y="${y+13}" text-anchor="end" font-size="9.5" fill="var(--ink)" font-weight="600">${inr(c[1])}</text>`}).join('')}</svg>`}
function rpItemStats(s){const m={};
 DB.d.bills.filter(b=>!b.cancelled&&inSpan(b.t,s)).forEach(b=>(b.items||[]).forEach(i=>{
  const id=i.id||('n:'+i.name),x=m[id]||(m[id]={id:i.id||'',name:i.name||'Item',qty:0,revenue:0,cost:0});
  const q=+i.qty||0;x.qty+=q;x.revenue+=(+i.price||0)*q;x.cost+=(+i.cost||0)*q}));
 const out=Object.values(m);
 out.forEach(x=>{x.profit=x.revenue-x.cost;x.margin=x.revenue?x.profit/x.revenue*100:0;
  const p=x.id?DB.d.prods.find(v=>v.id===x.id):null;x.stock=p?+p.stock||0:null;x.cat=p?p.cat:''});
 return out}
function rpDeadStock(s){const sold={};
 DB.d.bills.filter(b=>!b.cancelled&&inSpan(b.t,s)).forEach(b=>(b.items||[]).forEach(i=>{if(i.id)sold[i.id]=1}));
 return DB.d.prods.filter(p=>!sold[p.id]&&(+p.stock||0)>0).sort((a,b)=>(+b.stock||0)*(+b.cost||0)-(+a.stock||0)*(+a.cost||0))}
const rpKeyArg=k=>encodeURIComponent(String(k)).replace(/'/g,'%27');
function rpItem(k){try{k=decodeURIComponent(k)}catch(e){}const sp=span(),x=rpItemStats(sp).find(v=>(v.id||('n:'+v.name))===k);
 const p=(x&&x.id?DB.d.prods.find(v=>v.id===x.id):null)||DB.d.prods.find(v=>v.id===k),name=x?x.name:(p?p.name:'Item'),stock=p?+p.stock||0:null;
 openSheet(`<h3>${esc(name)}</h3><p class="mut">${p&&p.cat?esc(p.cat)+' • ':''}${RG==='custom'?'Selected range':'Current period'}</p>
 <div class="ln"><span>Quantity sold</span><b>${x?x.qty:0}</b></div>
 <div class="ln"><span>Revenue</span><b>${inr(x?x.revenue:0)}</b></div>
 <div class="ln"><span>Cost</span><b>${inr(x?x.cost:0)}</b></div>
 <div class="ln"><span>Profit</span><b>${inr(x?x.profit:0)}</b></div>
 <div class="ln"><span>Margin</span><b>${rpPct(x?x.margin:0)}</b></div>
 <div class="ln"><span>Stock left</span><b>${stock==null?'—':stock}</b></div>
 <div class="acts"><button class="btn o" onclick="closeAll()">Close</button></div>`)}
function rpItemsHTML(sp){const items=rpItemStats(sp),dead=rpDeadStock(sp);
 if(RIM==='dead'){if(!dead.length)return rpEmpty('No dead stock');
  return `<div class="rp-list">${dead.slice(0,10).map(p=>`<button type="button" class="rp-row" onclick="rpItem('${rpKeyArg(p.id)}')"><div class="rp-main"><b>${esc(p.name)}</b><small>${esc(p.cat||'—')} • ${+p.stock||0} in stock</small></div><div class="rp-end"><b>${inr((+p.stock||0)*(+p.cost||0))}</b><small>stock value</small></div></button>`).join('')}</div>`}
 if(!items.length)return rpEmpty();
 let arr;
 if(RIM==='top-qty')arr=[...items].sort((a,b)=>b.qty-a.qty).slice(0,10);
 else if(RIM==='bottom-profit')arr=[...items].sort((a,b)=>a.profit-b.profit).slice(0,10);
 else arr=[...items].sort((a,b)=>b.profit-a.profit).slice(0,10);
 return `<div class="rp-list">${arr.map(x=>`<button type="button" class="rp-row" onclick="rpItem('${rpKeyArg(x.id||('n:'+x.name))}')"><div class="rp-main"><b>${esc(x.name)}</b><small>Qty ${x.qty} • Rev ${inr(x.revenue)} • ${rpPct(x.margin)} margin</small></div><div class="rp-end"><b>${inr(x.profit)}</b><small>${x.stock==null?'—':x.stock+' left'}</small></div></button>`).join('')}</div>`}
function rpItemSort(mode,btn){RIM=mode;const box=$('#rpItems');if(box)box.innerHTML=rpItemsHTML(span());
 const p=btn&&btn.parentNode;if(p)p.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===btn))}
function rpCustStats(s){const m={};
 DB.d.bills.filter(b=>!b.cancelled&&inSpan(b.t,s)).forEach(b=>{
  if(!b.cust&&!b.custId)return;const k=b.custId||('n:'+b.cust),x=m[k]||(m[k]={id:b.custId||'',name:b.cust||'Customer',bills:0,revenue:0,due:0});
  x.bills++;x.revenue+=(+b.total||0)});
 const out=Object.values(m);
 out.forEach(x=>{const c=x.id?DB.d.custs.find(v=>v.id===x.id):null;x.due=c?+c.due||0:0});
 return out.sort((a,b)=>b.revenue-a.revenue)}
function rpCustHTML(sp){const arr=rpCustStats(sp),dues=DB.d.custs.filter(c=>(+c.due||0)>0).sort((a,b)=>(+b.due||0)-(+a.due||0));let h='';
 if(arr.length)h+=`<div class="rp-sub">Top customers</div><div class="rp-list">${arr.slice(0,5).map(x=>`<div class="rp-row"><div class="rp-main"><b>${esc(x.name)}</b><small>${x.bills} bill${x.bills===1?'':'s'}</small></div><div class="rp-end"><b>${inr(x.revenue)}</b>${x.due>0?`<small class="rp-gold">Due ${inr(x.due)}</small>`:''}</div></div>`).join('')}</div>`;
 if(dues.length)h+=`<div class="rp-sub">Pending dues</div><div class="rp-list">${dues.slice(0,5).map(c=>`<div class="rp-row"><div class="rp-main"><b>${esc(c.name)}</b><small>${esc(c.phone||'Credit balance')}</small></div><div class="rp-end"><b class="rp-gold">${inr(c.due)}</b><small>due</small></div></div>`).join('')}</div>`;
 return h||rpEmpty('No customers')}
function rpHour(h){const f=x=>x===0?'12 AM':x<12?x+' AM':x===12?'12 PM':(x-12)+' PM';return f(h)+' – '+f((h+1)%24)}
function rpTimeHTML(sp){const bills=DB.d.bills.filter(b=>!b.cancelled&&inSpan(b.t,sp));if(!bills.length)return rpEmpty();
 const hours=Array(24).fill(0),days=Array(7).fill(0);
 bills.forEach(b=>{const d=new Date(b.t);hours[d.getHours()]++;days[d.getDay()]++});
 const top=a=>a.reduce((bi,v,i,ar)=>v>ar[bi]?i:bi,0),bh=top(hours),bd=top(days),dn=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
 return `<div class="rp-list">
  <div class="rp-row"><div class="rp-main"><b>Busiest hour</b><small>Most bills saved</small></div><div class="rp-end"><b>${rpHour(bh)}</b><small>${hours[bh]} bill${hours[bh]===1?'':'s'}</small></div></div>
  <div class="rp-row"><div class="rp-main"><b>Busiest day</b><small>Most bills saved</small></div><div class="rp-end"><b>${dn[bd]}</b><small>${days[bd]} bill${days[bd]===1?'':'s'}</small></div></div>
  <div class="rp-row"><div class="rp-main"><b>Bills this period</b><small>Current range</small></div><div class="rp-end"><b>${bills.length}</b><small>total</small></div></div>
 </div>`}
function rpInsights(sp){const out=[],cm={};
 DB.d.bills.filter(b=>!b.cancelled&&inSpan(b.t,sp)).forEach(b=>(b.items||[]).forEach(i=>{
  const c=i.cat||'—',q=+i.qty||0,x=cm[c]||(cm[c]={rev:0,cost:0});x.rev+=(+i.price||0)*q;x.cost+=(+i.cost||0)*q}));
 const cats=Object.entries(cm).map(([name,v])=>({name,rev:v.rev,margin:v.rev?(v.rev-v.cost)/v.rev*100:0})).filter(x=>x.rev>0).sort((a,b)=>a.margin-b.margin);
 if(cats.length)out.push(`${cats[0].name} has the lowest margin at ${rpPct(cats[0].margin)}.`);
 const d30=[sod(Date.now())-29*864e5,Date.now()],sold={};
 DB.d.bills.filter(b=>!b.cancelled&&inSpan(b.t,d30)).forEach(b=>(b.items||[]).forEach(i=>{if(i.id)sold[i.id]=1}));
 const dead=DB.d.prods.filter(p=>!sold[p.id]&&(+p.stock||0)>0);
 if(dead.length)out.push(`${dead.length} item${dead.length===1?'':'s'} have not sold in 30 days.`);
 const low=DB.d.prods.filter(p=>(+p.stock||0)<=(+p.min||0));
 if(low.length)out.push(`Low stock: ${low.slice(0,3).map(p=>p.name).join(', ')}${low.length>3?'…':''}.`);
 const dueCust=DB.d.custs.filter(c=>(+c.due||0)>0),due=dueCust.reduce((a,c)=>a+(+c.due||0),0);
 if(due>0)out.push(`${inr(due)} pending across ${dueCust.length} customer${dueCust.length===1?'':'s'}.`);
 if(!out.length)out.push('Not enough data yet. Add a few bills to see insights.');
 return `<div class="rp-list">${out.slice(0,5).map(t=>`<div class="rp-insight"><i></i><span>${esc(t)}</span></div>`).join('')}</div>`}
function rpSec(title,sub,body){return `<div class="rp-sec"><h3>${title}</h3>${sub?`<p class="rp-sub">${sub}</p>`:''}${body}</div>`}
V.reports=()=>{const sp=span(),s=summary(sp),ps=rpPrevSpan(sp),pv=ps?summary(ps):null;
 const net=s.net-s.ret,margin=net?s.profit/net*100:0,avg=s.n?net/s.n:0;
 const pnet=pv?pv.net-pv.ret:0,pmargin=pv&&pnet?pv.profit/pnet*100:0,pavg=pv&&pv.n?pnet/pv.n:0;
 const dlt=(cur,prev)=>pv?rpDelta(cur,prev):null;
 const kpis=[
  rpKpi('Net sales',inr(net),dlt(net,pnet)),
  rpKpi('Bills',String(s.n),dlt(s.n,pv?pv.n:0)),
  rpKpi('Profit',inr(s.profit),dlt(s.profit,pv?pv.profit:0)),
  rpKpi('Margin',rpPct(margin),pv?rpDelta(margin,pmargin):null,'pp'),
  rpKpi('Purchase',inr(s.buy),dlt(s.buy,pv?pv.buy:0),'neutral'),
  rpKpi('Avg bill value',inr(avg),dlt(avg,pavg)),
  rpKpi('GST collected',inr(s.tax),dlt(s.tax,pv?pv.tax:0))
 ].join(''),rows=rpTrendRows(sp);
 return `<div class="rp-page">
 <div class="pagehead"><div><h1>Reports</h1><p>Sales, profit, payments</p></div><div class="acts" style="margin:0"><button class="btn o sm" onclick="exportSales()">Excel</button><button class="btn o sm" onclick="Print.page()">PDF</button></div></div>
 <div class="seg rp-period">${[['today','Today'],['week','7 Days'],['month','30 Days'],['year','Year'],['all','All'],['custom','Custom']].map(r=>`<button type="button" class="${RG===r[0]?'on':''}" onclick="RG='${r[0]}';render()">${r[1]}</button>`).join('')}</div>
 ${RG==='custom'?`<div class="fg"><div><label class="lb">From</label><input type="date" value="${RF}" onchange="RF=this.value;render()"></div><div><label class="lb">To</label><input type="date" value="${RT}" onchange="RT=this.value;render()"></div></div>`:''}
 <div class="rp-kpis">${kpis}</div>
 ${rpSec('Sales trend','Sales by period',rpTrendChart(rows,s))}
 ${rpSec('Sales vs Purchase vs Profit','',rpCompareChart(s))}
 ${rpSec('Payment split','',rpDonutChart(s))}
 ${rpSec('Category-wise sales','',rpCatChart(s))}
 ${rpSec('Item analysis','Tap an item for details',`<div class="rp-chips"><button type="button" class="${RIM==='top-profit'?'on':''}" onclick="rpItemSort('top-profit',this)">Top profit</button><button type="button" class="${RIM==='bottom-profit'?'on':''}" onclick="rpItemSort('bottom-profit',this)">Bottom profit</button><button type="button" class="${RIM==='top-qty'?'on':''}" onclick="rpItemSort('top-qty',this)">Top qty</button><button type="button" class="${RIM==='dead'?'on':''}" onclick="rpItemSort('dead',this)">Dead stock</button></div><div id="rpItems">${rpItemsHTML(sp)}</div>`)}
 ${rpSec('Customer analysis','',rpCustHTML(sp))}
 ${rpSec('Time analysis','',rpTimeHTML(sp))}
 ${rpSec('Insights','',rpInsights(sp))}
 </div>`};
AFTER.reports=()=>{const t=document.querySelector('.rp-period'),b=t&&t.querySelector('button.on');if(!t||!b)return;
 const l=b.offsetLeft-6,r=l+b.offsetWidth+6;
 if(l<t.scrollLeft)t.scrollLeft=l;else if(r>t.scrollLeft+t.clientWidth)t.scrollLeft=r-t.clientWidth};
/* Excel export (SheetJS loaded on demand) */
function xlsx(){return window.XLSX?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';s.onload=ok;s.onerror=()=>{toast('Internet connection required');no()};document.head.appendChild(s)})}
async function saveX(name,rows){await xlsx();const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),'Sheet1');Save.blob(name+'.xlsx',new Blob([XLSX.write(wb,{bookType:'xlsx',type:'array'})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}))}
function exportSales(){const s=span();saveX('mexigo-sales',[['Bill','Date','Customer','Payment','Subtotal','Discount','GST','Total','Status']].concat(DB.d.bills.filter(b=>inSpan(b.t,s)).map(b=>[b.no,new Date(b.t).toLocaleString(),b.cust,b.pay,b.sub,b.disc,b.tax,b.total,b.cancelled?'Cancelled':'OK'])))}
function exportStock(){saveX('mexigo-stock',[['Product','Category','Barcode','Stock','Cost','Price','Value']].concat(DB.d.prods.map(p=>[p.name,p.cat,p.bc,p.stock,p.cost,p.price,p.stock*p.cost])))}

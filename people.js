/* PEOPLE: customer (receivable) & supplier (payable) ledgers.
   Bills / returns / purchases are derived live; payments / credit entries are
   stored offline by ledger.js. Balances stay reconciled with party.due.
   Every party opens a full Tally-style ledger / statement page (#party). */
const PPL={custs:{q:'',sort:'balance',bal:false},sups:{q:'',sort:'balance',bal:false}};
function ppState(kind){if(!PPL[kind])PPL[kind]={q:'',sort:'balance',bal:false};return PPL[kind]}
function ppSearch(kind,v){ppState(kind).q=v;const el=$('#partyList');if(el)el.innerHTML=partyRows(kind,partyKind(kind))}
function ppSort(kind,v){ppState(kind).sort=v;render()}
function ppSortMenu(btn,kind){const st=ppState(kind);mxMenu(btn,[{value:'balance',label:'Balance'},{value:'name',label:'Name'}],st.sort,v=>ppSort(kind,v),'Sort by')}
function ppBal(kind){const st=ppState(kind);st.bal=!st.bal;render()}
function partyBalText(kind,bal){if(Math.abs(bal||0)<0.005)return 'Settled';if(kind==='custs')return bal>0?'To receive':'Advance';return bal>0?'To pay':'Advance paid'}
const PARTYV={kind:'custs',id:'',filter:'all',from:'',to:''};
let PARTY_PAY_BUSY=false;

const partyKind=k=>k==='custs'?'cust':'sup';
const partyToday=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
function partyBalInfo(kind,bal){const a=Math.abs(bal||0);
 if(a<0.005)return{t:'Settled',c:'ok',a:0};
 if(kind==='custs')return bal>0?{t:'Receivable',c:'bad',a}:{t:'Advance',c:'ok',a};
 return bal>0?{t:'Payable',c:'low',a}:{t:'Advance paid',c:'ok',a}}

/* Tally-style Dr / Cr tag for a running balance. */
function partyBalTag(kind,bal){if(Math.abs(bal||0)<0.005)return '';return kind==='custs'?(bal>0?'Dr':'Cr'):(bal>0?'Cr':'Dr')}
function partyLegs(kind,e){return{gave:kind==='custs'?(+e.dr||0):(+e.cr||0),got:kind==='custs'?(+e.cr||0):(+e.dr||0)}}
function partyDate(t){return t?fmtD(t).split(',')[0]:'Opening'}
function partyTypeMeta(kind,e){
 if(e.kind==='open')return{t:'Opening',c:''};
 if(e.kind==='bill')return{t:'Sale',c:'bad'};
 if(e.kind==='buy')return{t:'Purchase',c:'low'};
 if(e.kind==='ret'||e.kind==='pret')return{t:'Return',c:'low'};
 const r=e.raw||'';
 if(r==='jama'||r==='pay')return{t:'Payment',c:'ok'};
 if(r==='credit')return{t:'Credit Note',c:'ok'};
 if(r==='udhaar')return kind==='custs'?{t:'Sale',c:'bad'}:{t:'Purchase',c:'low'};
 return{t:'Entry',c:''}}
function partyFilterSet(f){PARTYV.filter=f;if(f!=='custom'){PARTYV.from='';PARTYV.to=''}render()}
function partyFilterCustom(){const f=$('#pdFrom'),t=$('#pdTo');PARTYV.from=f?f.value:PARTYV.from;PARTYV.to=t?t.value:PARTYV.to;PARTYV.filter='custom';render()}
function partyPeriod(kind,id){const st=PARTYV,now=new Date();let fromT=0,toT=0;
 if(st.filter==='month'){fromT=new Date(now.getFullYear(),now.getMonth(),1).getTime();toT=new Date(now.getFullYear(),now.getMonth()+1,0,23,59,59,999).getTime()}
 else if(st.filter==='last'){fromT=new Date(now.getFullYear(),now.getMonth()-1,1).getTime();toT=new Date(now.getFullYear(),now.getMonth(),0,23,59,59,999).getTime()}
 else if(st.filter==='custom'){fromT=st.from?new Date(st.from+'T00:00:00').getTime():0;toT=st.to?new Date(st.to+'T23:59:59').getTime():0}
 const all=Ledger.entries(partyKind(kind),id);
 const start=fromT?all.filter(e=>(e.t||0)<fromT).reduce((s,e)=>s+(+e.dr||0)-(+e.cr||0),0):Ledger.open(partyKind(kind),id);
 const rows=all.filter(e=>!e.t?!fromT:(!fromT||e.t>=fromT)&&(!toT||e.t<=toT));
 const closing=rows.length?rows[0].bal:start;
 return{all,rows,start:Ledger.round(start),closing:Ledger.round(closing),fromT,toT}}

/* Inline WhatsApp glyph (bubble + handset); inherits the green .wa colour. */
const PARTY_WA_ICON='<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>';

function partyWAUrl(kind,id,bal){const p=DB.d[kind].find(x=>x.id===id);if(!p||!p.phone)return '';
 if(bal===undefined)bal=Ledger.balance(partyKind(kind),id);if(Math.abs(bal)<0.005)return '';
 let ph=String(p.phone).replace(/\D/g,'');
 if(ph.length===10)ph='91'+ph;else if(ph.length===11&&ph[0]==='0')ph='91'+ph.slice(1);
 if(ph.length<10)return '';
 const s=DB.d.set||{},amt=inr(Math.abs(bal));
 const msg=kind==='custs'
  ?`Hello ${p.name}, your balance with ${s.name||'Mexigo'} is ${amt} (Receivable). Please arrange the payment.${s.upiId?'\nUPI: '+s.upiId:''}`
  :`Hello ${p.name}, ${s.name||'Mexigo'} has a payable balance of ${amt} to you. Please share the settlement details.`;
 return 'https://wa.me/'+ph+'?text='+encodeURIComponent(msg)}

/* True when the saved mobile can become a valid wa.me number. */
function partyHasPhone(p){if(!p||!p.phone)return false;let ph=String(p.phone).replace(/\D/g,'');if(ph.length===10)ph='91'+ph;else if(ph.length===11&&ph[0]==='0')ph='91'+ph.slice(1);return ph.length>=10}
/* Normalized wa.me number (country code included) or '' when unusable. */
function partyWaPhone(p){if(!p||!p.phone)return '';let ph=String(p.phone).replace(/\D/g,'');if(ph.length===10)ph='91'+ph;else if(ph.length===11&&ph[0]==='0')ph='91'+ph.slice(1);return ph.length>=10?ph:''}

function partyRows(kind,lk){const st=ppState(kind),q=st.q.trim().toLowerCase();
 let rows=(DB.d[kind]||[]).filter(p=>!q||String(p.name||'').toLowerCase().includes(q)||String(p.phone||'').includes(q)).map(p=>({p,b:Ledger.balance(lk,p.id)}));
 if(st.bal)rows=rows.filter(r=>Math.abs(r.b)>0.004);
 if(st.sort==='name')rows.sort((a,b)=>String(a.p.name||'').localeCompare(String(b.p.name||'')));
 else rows.sort((a,b)=>Math.abs(b.b)-Math.abs(a.b)||String(a.p.name||'').localeCompare(String(b.p.name||'')));
 return rows.map(({p,b})=>{const bi=partyBalInfo(kind,b),label=partyBalText(kind,b),wa=partyWAUrl(kind,p.id,b),phoneOk=partyHasPhone(p),waLabel=kind==='custs'?'Remind':'Message',waTitle=kind==='custs'?'Send reminder on WhatsApp':'Message on WhatsApp';
  const act=wa?`<a class="wa wa-btn" href="${wa}" target="_blank" rel="noopener" onclick="event.stopPropagation()" title="${waTitle}" aria-label="${waTitle}">${PARTY_WA_ICON}<span>${waLabel}</span></a>`
   :`<button type="button" class="wa wa-btn off" aria-disabled="true" title="${waTitle}" aria-label="${waTitle}" onclick="event.stopPropagation();toast('${phoneOk?'No pending balance':'Add a mobile number first'}')">${PARTY_WA_ICON}<span>${waLabel}</span></button>`;
  return `<div class="card li party-li" onclick="partyOpen('${kind}','${p.id}')"><div class="party-main"><div class="av sm">${esc((p.name||'?')[0])}</div>
   <div class="fl"><h4>${esc(p.name)}</h4><small class="muted">${esc(p.phone||'No mobile')}</small></div></div>
   <div class="party-actions">${act}<span class="pill bal-pill ${bi.c}">${label}${bi.a?' '+inr(bi.a):''}</span></div></div>`}).join('')||`<div class="emptybox">${st.bal?`No ${kind==='custs'?'customers':'suppliers'} with a balance`:st.q?`No matching ${kind==='custs'?'customers':'suppliers'}`:`No ${kind==='custs'?'customers':'suppliers'} yet — tap + Add`}</div>`}

function parties(kind){const lk=partyKind(kind),L=DB.d[kind]||[],st=ppState(kind),title=kind==='custs'?'Customers':'Suppliers';Ledger.reconcileAll();
 const rows=L.map(p=>({p,b:Ledger.balance(lk,p.id)}));
 const total=rows.reduce((s,r)=>s+(r.b>0?r.b:0),0),adv=rows.reduce((s,r)=>s+(r.b<0?-r.b:0),0),open=rows.filter(r=>Math.abs(r.b)>0.004).length;
 return `<div class="pagehead"><div><h1>${title}</h1><p>${L.length} ${title.toLowerCase()} • ${open} with balance</p></div><div class="acts" style="margin:0"><button class="btn o sm" onclick="go('${kind==='custs'?'suppliers':'customers'}')">${kind==='custs'?'Suppliers':'Customers'}</button><button class="btn b sm" onclick="perForm('${kind}')">+ Add</button></div></div>
 <div class="pstats"><div class="rec"><small>${title}</small><b>${L.length}</b></div><div><small>${kind==='custs'?'To receive':'To pay'}</small><b class="${kind==='custs'?'dr':'pay'}">${inr(total)}</b></div><div><small>Advance</small><b>${inr(adv)}</b></div></div>
 <div class="pp-tools"><div class="sf">${I('search',18)}<input placeholder="Search name or mobile…" value="${esc(st.q)}" oninput="ppSearch('${kind}',this.value)"></div><button type="button" class="pp-sort" onclick="ppSortMenu(this,'${kind}')" aria-haspopup="menu" aria-expanded="false"><span>Sort: ${st.sort==='name'?'Name':'Balance'}</span>${I('chev',12)}</button></div>
 <div class="pp-chips"><button class="pp-chip ${st.bal?'on':''}" onclick="ppBal('${kind}')">With balance</button></div>
 <div id="partyList">${partyRows(kind,lk)}</div>`}

V.customers=()=>parties('custs');
V.suppliers=()=>parties('sups');

function partyOpen(kind,id){if(PARTYV.kind!==kind||PARTYV.id!==id){PARTYV.filter='all';PARTYV.from='';PARTYV.to=''}PARTYV.kind=kind;PARTYV.id=id;go('party')}
function partyDetail(kind,id){const p=(DB.d[kind]||[]).find(x=>x.id===id);if(!p)return toast('Party not found');
 Ledger.reconcileAll();const lk=partyKind(kind),bal=Ledger.balance(lk,id),open=Ledger.open(lk,id),label=partyBalText(kind,bal),bi=partyBalInfo(kind,bal);
 openSheet(`<h3>${esc(p.name)}</h3><p class="muted" style="margin:4px 0 12px">${kind==='custs'?'Customer':'Supplier'} • <span class="pill ${bi.c}">${label}</span></p>
 <div class="ln"><span>Mobile</span><b>${esc(p.phone||'—')}</b></div>
 <div class="ln"><span>GSTIN</span><b>${esc(p.gstin||'—')}</b></div>
 <div class="ln"><span>Address</span><b>${esc(p.addr||'—')}</b></div>
 <div class="ln"><span>Opening balance</span><b>${inr(open)}</b></div>
 <div class="ln tt"><span>${label}</span><b>${inr(Math.abs(bal))}</b></div>
 <div class="acts"><button class="btn o" onclick="partyOpen('${kind}','${id}')">Open ledger</button><button class="btn b" onclick="perForm('${kind}','${id}')">Edit party</button></div>`)}
function partyView(kind,id){partyOpen(kind,id)}

/* ---- Full Tally ledger / khata statement ---- */
V.party=()=>{const kind=PARTYV.kind||'custs',id=PARTYV.id,p=(DB.d[kind]||[]).find(x=>x.id===id);
 if(!p)return `<div class="pagehead"><div><h1>Ledger</h1><p>Party not found</p></div><button class="btn o sm" onclick="go('${kind==='custs'?'customers':'suppliers'}')">Back</button></div><div class="emptybox">This party may have been deleted.</div>`;
 Ledger.reconcileAll();
 const lk=partyKind(kind),bal=Ledger.balance(lk,id),bi=partyBalInfo(kind,bal),open=Ledger.open(lk,id),period=partyPeriod(kind,id);
 const back=kind==='custs'?'customers':'suppliers',st=PARTYV,filt=st.filter||'all';
 const chips=[['all','All'],['month','This month'],['last','Last month'],['custom','Custom']].map(x=>`<button class="pp-chip ${filt===x[0]?'on':''}" onclick="partyFilterSet('${x[0]}')">${x[1]}</button>`).join('');
 const custom=filt==='custom'?`<div class="pd-dates"><div><label class="lb">From</label><input id="pdFrom" type="date" value="${esc(st.from)}" onchange="partyFilterCustom()"></div><div><label class="lb">To</label><input id="pdTo" type="date" value="${esc(st.to)}" onchange="partyFilterCustom()"></div></div>`:'';
 const rows=period.rows.map(e=>{const meta=partyTypeMeta(kind,e),dr=+e.dr||0,cr=+e.cr||0,tag=partyBalTag(kind,e.bal),canOpen=e.kind==='bill'||e.kind==='buy',canDel=e.kind==='manual'&&(e.raw==='jama'||e.raw==='pay'),act=canOpen?(e.kind==='bill'?`billView('${e.ref}')`:`blPurchaseView('${e.ref}')`):'';
  const del=canDel?` oncontextmenu="event.preventDefault();partyPayMenu(this,'${kind}','${id}','${e.id}')"`:'';
  const more=canDel?`<button type="button" class="pd-more" aria-label="Payment options" onclick="event.stopPropagation();partyPayMenu(this,'${kind}','${id}','${e.id}')">${I('menu',16)}</button>`:'';
  return `<div class="pd-row${canOpen?' tap':''}"${canOpen?` onclick="${act}"`:''}${del}><div class="pd-l"><div class="pd-l1"><span class="pill ${meta.c}">${meta.t}</span><b>${esc(e.label)}</b></div><small>${partyDate(e.t)}${e.note?' • '+esc(e.note):''}</small></div><div class="pd-r">${dr?`<b class="pd-dr">${inr(dr)} Dr</b>`:cr?`<b class="pd-cr">${inr(cr)} Cr</b>`:'<b>—</b>'}<small>Bal ${inr(Math.abs(e.bal))}${tag?' '+tag:''}</small></div>${more}</div>`}).join('');
 const gst=p.gstin?`<small>GSTIN ${esc(p.gstin)}</small>`:'',addr=p.addr?`<small>${esc(p.addr)}</small>`:'';
 return `<div class="pagehead"><div><h1>Party Ledger</h1><p>${esc(p.name)} • ${kind==='custs'?'Customer':'Supplier'}</p></div><button class="btn o sm" onclick="go('${back}')">${I('back',15)} Back</button></div>
 <div class="card pd-head"><div class="pd-top"><div class="av">${esc((p.name||'?')[0])}</div><div class="pd-id"><b>${esc(p.name)}</b><small>${esc(p.phone||'No mobile number')}</small>${gst}${addr}</div><span class="pill ${bi.c}">${partyBalText(kind,bal)}</span></div>
  <div class="pd-nums"><div class="pd-num"><small>Account opening</small><b>${inr(Math.abs(open))} ${partyBalTag(kind,open)}</b></div><div class="pd-num"><small>Current balance</small><b>${inr(Math.abs(bal))}</b></div></div>
  <div class="acts" style="margin-top:10px"><button class="btn b" onclick="perPay('${kind}','${id}')">${I('rupee',16)} ${kind==='custs'?'Receive payment':'Make payment'}</button></div>
  <div class="acts" style="margin-top:8px"><button class="btn o" onclick="perForm('${kind}','${id}')">Edit party</button><button class="btn o" onclick="partyStatementMenu(this,'${kind}','${id}')">${I('file',16)} Statement</button></div></div>
 <div class="pp-chips">${chips}</div>${custom}
 <div class="pd-period"><div><small>Opening</small><b>${inr(Math.abs(period.start))} ${partyBalTag(kind,period.start)}</b></div><div><small>Closing</small><b>${inr(Math.abs(period.closing))} ${partyBalTag(kind,period.closing)}</b></div></div>
 <div class="lgh"><b>Ledger</b><small>${period.rows.length} entr${period.rows.length===1?'y':'ies'} • newest first</small></div>
 <div class="pd-list">${rows||'<div class="emptybox">No transactions yet</div>'}</div>
 <p class="muted" style="font-size:11.5px;margin-top:10px">Credit bills, returns, purchases and payments appear here automatically. Cash bills do not affect this ledger.</p>`}

/* A4 ledger statement (white paper / black ink only). */
function khataPdf(kind,id){const p=(DB.d[kind]||[]).find(x=>x.id===id);if(!p)return toast('Party not found');
 const lk=partyKind(kind),bal=Ledger.balance(lk,id),bi=partyBalInfo(kind,bal),ents=Ledger.entries(lk,id).slice().reverse(),s=DB.d.set||{};
 const rows=ents.map(e=>{const l=partyLegs(kind,e),tag=partyBalTag(kind,e.bal);return `<tr><td>${e.t?fmtD(e.t):'Opening'}</td><td><b>${esc(e.label)}</b>${e.note?'<br><small>'+esc(e.note)+'</small>':''}</td><td class="r">${l.gave?inr(l.gave):'—'}</td><td class="r">${l.got?inr(l.got):'—'}</td><td class="r"><b>${inr(Math.abs(e.bal))}</b> ${tag||''}</td></tr>`}).join('');
 const html=`<div class="rc a4doc a4-khata">
  <div class="a4-top"><div class="a4-seller"><div class="a4-brand"><div class="a4-logo a4-logo-mark">${esc((s.name||'M').slice(0,1).toUpperCase())}</div><div><b>${esc(s.name||'Mexigo')}</b><small>${esc(s.hdr||'Retail & Wholesale')}</small></div></div><div class="a4-sold"><span>Statement From</span><p>${esc(s.addr||'—')}${s.phone?'<br>Phone: '+esc(s.phone):''}${s.gstin?'<br>GSTIN: '+esc(s.gstin):''}</p></div></div>
   <div class="a4-doct"><h1>LEDGER</h1><p>Statement of Account • ${kind==='custs'?'Receivable':'Payable'}</p><table class="a4-meta"><tr><td>Party</td><td>${esc(p.name)}</td></tr><tr><td>Mobile</td><td>${esc(p.phone||'—')}</td></tr><tr><td>Date</td><td>${new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</td></tr><tr><td>Status</td><td>${esc(bi.t)} ${inr(bi.a)}</td></tr></table></div></div>
  <div class="a4-party"><div><h4>${kind==='custs'?'Receivable From':'Payable To'}</h4><b>${esc(p.name)}</b><p>${esc(p.phone||'No mobile')}<br>${kind==='custs'?'Customer account':'Supplier account'}</p></div><div><h4>Closing Balance</h4><b>${inr(bi.a)} ${partyBalTag(kind,bal)||''}</b><p>${esc(bi.t)} • This is a computer generated statement.</p></div></div>
  <table class="a4-table a4-khata-table"><thead><tr><th>Date</th><th>Particulars</th><th class="r">You Gave</th><th class="r">You Got</th><th class="r">Balance</th></tr></thead><tbody>${rows||'<tr><td colspan="5">No entries</td></tr>'}</tbody></table>
  <div class="a4-bottom"><div class="a4-left"><div class="a4-words"><span>Closing Balance in Words</span><b>${esc(Print.a4Words(bi.a))}</b></div><div class="a4-terms"><span>Note</span><p>Credit bills, returns and credit purchases are included automatically. Please report any difference within 7 days.</p></div></div><div class="a4-right"><div class="a4-tax"><h4>Summary</h4><div><span>Closing Balance</span><b>${inr(bi.a)}</b></div><div><span>Status</span><b>${esc(bi.t)}</b></div><div><span>Entries</span><b>${ents.length}</b></div></div><div class="a4-sign"><span>Authorised Signatory</span><div class="a4-stamp">For ${esc(s.name||'Mexigo')}<br><br><br>Authorised Signatory</div></div></div></div>
  <div class="a4-foot">${esc(s.foot||'Thank you!')} • Ledger statement generated on ${new Date().toLocaleDateString('en-IN')}</div></div>`;
 Print.raw(html,'A4',0);toast('Choose Save as PDF in the print dialog')}

function partyEntry(kind,id,type,def){const p=DB.d[kind].find(x=>x.id===id);if(!p)return;
 PARTY_PAY_BUSY=false;
 const lk=partyKind(kind),bal=Ledger.balance(lk,id),bi=partyBalInfo(kind,bal);
 const title=type==='jama'?'Receive payment':type==='pay'?'Make payment':kind==='custs'?'Credit sale':'Credit purchase';
 const hint=type==='jama'?'Money received from the customer.':type==='pay'?'Money paid to the supplier.':type==='udhaar'?(kind==='custs'?'Money the customer will pay later (increases receivable)':'Credit purchase (increases payable)'):'Money received / paid now (reduces the balance)';
 const modes=['Cash','UPI','Card','Bank'];
 openSheet(`<h3>${title}</h3><p class="muted" style="margin:4px 0 12px">${esc(p.name)} • ${bi.t} ${inr(bi.a)}</p>
 <label class="lb">Amount</label><input id="peAmt" type="number" inputmode="decimal" min="0" step="0.01" value="${def>0?def:''}" placeholder="0" oninput="partyPayInput()">
 <p id="peErr" class="pe-err" role="alert"></p>
 <label class="lb">Date</label><input id="peDate" type="date" value="${partyToday()}">
 <label class="lb">Mode</label><input id="peMode" type="hidden" value="Cash"><div class="pay-row" role="group" aria-label="Payment mode">${modes.map(m=>`<button type="button" class="${m==='Cash'?'on':''}" aria-pressed="${m==='Cash'}" onclick="partyPayMode(this,'${m}')">${m}</button>`).join('')}</div>
 <label class="lb">Note (optional)</label><input id="peNote" placeholder="e.g. reference or remark">
 <p class="muted" style="font-size:12px;margin:0 0 8px">${hint}</p>
 <div class="acts"><button class="btn o" onclick="closeAll()">Cancel</button><button id="peSave" class="btn b" onclick="partyEntrySave('${kind}','${id}','${type}')">Save</button></div>`)}

function partyPayInput(){const e=$('#peErr');if(e)e.classList.remove('on')}
function partyPayMode(btn,m){if(!btn||!btn.parentNode)return;btn.parentNode.querySelectorAll('button').forEach(b=>{const on=b===btn;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on?'true':'false')});const i=$('#peMode');if(i)i.value=m}

function partyEntrySave(kind,id,type){if(PARTY_PAY_BUSY)return;
 const amt=$('#peAmt'),a=Math.abs(+((amt&&amt.value)||0));
 if(!(a>0)){const e=$('#peErr');if(e){e.textContent='Enter an amount greater than 0';e.classList.add('on')}if(amt)amt.focus();return}
 PARTY_PAY_BUSY=true;const saveBtn=$('#peSave');if(saveBtn)saveBtn.disabled=true;
 const d=$('#peDate')?$('#peDate').value:'';let t=Date.now();if(d){const x=new Date(d+'T12:00:00');if(!isNaN(x.getTime()))t=x.getTime()}
 const modeEl=$('#peMode'),mode=modeEl?String(modeEl.value||'').trim():'';
 const rawNote=($('#peNote')?$('#peNote').value:'').trim(),note=mode?(rawNote?mode+' · '+rawNote:mode):rawNote;
 Ledger.add(partyKind(kind),id,type,a,note,t);Ledger.sync(partyKind(kind),id);DB.save();
 closeAll();partyOpen(kind,id);toast('Payment saved')}

function partyEntryDel(kind,id,eid){const it=Ledger.raw(partyKind(kind),id).find(x=>x.id===eid);
 if(!it||(it.type!=='jama'&&it.type!=='pay'))return toast('Only payment entries can be deleted');
 Dlg.confirm('Delete this payment? The party balance will be updated.',()=>{Ledger.del(partyKind(kind),id,eid);Ledger.sync(partyKind(kind),id);DB.save();partyOpen(kind,id);toast('Payment deleted')},{yes:'Delete',danger:1})}

function partyPayMenu(btn,kind,id,eid){mxMenu(btn,[{value:'del',label:'Delete payment'}],'',v=>{if(v==='del')partyEntryDel(kind,id,eid)},'Payment')}

function perForm(kind,id){const c=DB.d[kind].find(x=>x.id===id)||{name:'',phone:''},lk=partyKind(kind);
 const open=id?Ledger.open(lk,id):0,dir=kind==='custs'?'To receive':'To pay';
 openSheet(`<h3>${id?'Edit':'New'} ${kind==='custs'?'Customer':'Supplier'}</h3>
 <label class="lb">Name</label><input id="pn" value="${esc(c.name)}">
 <label class="lb">Mobile (for WhatsApp reminder)</label><input id="pp" type="tel" inputmode="numeric" value="${esc(c.phone||'')}" placeholder="10-digit mobile">
 <label class="lb">GSTIN (optional)</label><input id="pg" value="${esc(c.gstin||'')}" placeholder="GSTIN">
 <label class="lb">Address (optional)</label><input id="pa" value="${esc(c.addr||'')}" placeholder="Party address">
 <label class="lb">Opening balance (${dir})</label><input id="po" type="number" inputmode="decimal" value="${open}" placeholder="0">
 <p class="muted" style="font-size:12px;margin:0 0 8px">Positive = ${kind==='custs'?'customer owes you':'you owe the supplier'}. Use 0 if settled.</p>
 <div class="acts"><button class="btn o" onclick="closeAll()">Cancel</button><button class="btn b" onclick="perSave('${kind}','${id||''}')">Save</button></div>
 ${id?`<div class="acts"><button class="btn o danger" onclick="perDel('${kind}','${id}')">Delete party</button></div>`:''}`)}

function perSave(kind,id){const name=$('#pn').value.trim(),phone=$('#pp').value.trim(),gstin=$('#pg').value.trim(),addr=$('#pa').value.trim(),open=+$('#po').value||0;if(!name)return toast('Enter a name');
 let p=id?DB.d[kind].find(x=>x.id===id):null;
 if(p){p.name=name;p.phone=phone;p.gstin=gstin;p.addr=addr}else{p={id:uid(),name,phone,gstin,addr,due:0};DB.d[kind].push(p)}
 Ledger.setOpen(partyKind(kind),p.id,open);Ledger.sync(partyKind(kind),p.id);
 DB.save();closeAll();render();toast('Party saved')}

function perPay(kind,id){partyEntry(kind,id,kind==='custs'?'jama':'pay',0)}

function perDel(kind,id){Dlg.confirm('Delete this party? Ledger entries on this device will also be removed.',()=>{
 Ledger.drop(partyKind(kind),id);DB.d[kind]=DB.d[kind].filter(x=>x.id!==id);DB.save();closeAll();
 if(location.hash==='#party'&&PARTYV.id===id)go(kind==='custs'?'customers':'suppliers');else render()},{yes:'Delete',danger:1})}

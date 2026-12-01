/* PEOPLE: customer (receivable) & supplier (payable) ledgers.
   Bills / returns / purchases are derived live; Jama / Udhaar / payments are
   stored offline by ledger.js. Balances stay reconciled with party.due. */
let PPS='';

const partyKind=k=>k==='custs'?'cust':'sup';
const partyToday=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
function partyBalInfo(kind,bal){const a=Math.abs(bal||0);
 if(a<0.005)return{t:'Settled',c:'ok',a:0};
 if(kind==='custs')return bal>0?{t:'To Receive',c:'bad',a}:{t:'Advance',c:'ok',a};
 return bal>0?{t:'To Pay',c:'low',a}:{t:'Advance paid',c:'ok',a}}

function partyWAUrl(kind,id,bal){const p=DB.d[kind].find(x=>x.id===id);if(!p||!p.phone)return '';
 if(bal===undefined)bal=Ledger.balance(partyKind(kind),id);if(Math.abs(bal)<0.005)return '';
 let ph=String(p.phone).replace(/\D/g,'');
 if(ph.length===10)ph='91'+ph;else if(ph.length===11&&ph[0]==='0')ph='91'+ph.slice(1);
 if(ph.length<10)return '';
 const s=DB.d.set||{},amt=inr(Math.abs(bal));
 const msg=kind==='custs'
  ?`Namaste ${p.name}, ${s.name||'Mexigo'} me aapka ${amt} balance (To Receive) baaki hai. Kripya payment karein.${s.upiId?'\nUPI: '+s.upiId:''}`
  :`Hello ${p.name}, ${s.name||'Mexigo'} ko ${amt} payment (To Pay) karna hai. Kripya settle karein.`;
 return 'https://wa.me/'+ph+'?text='+encodeURIComponent(msg)}

function partyRows(kind,lk){const q=PPS.trim().toLowerCase(),l=(DB.d[kind]||[]).filter(p=>!q||p.name.toLowerCase().includes(q)||(p.phone||'').includes(q));
 const rows=l.map(p=>({p,b:Ledger.balance(lk,p.id)})).sort((a,b)=>Math.abs(b.b)-Math.abs(a.b)||a.p.name.localeCompare(b.p.name));
 return rows.map(({p,b})=>{const bi=partyBalInfo(kind,b),wa=partyWAUrl(kind,p.id,b);
  return `<div class="card li party-li" onclick="partyView('${kind}','${p.id}')"><div class="av sm">${esc((p.name||'?')[0])}</div>
   <div class="fl"><h4>${esc(p.name)}</h4><small class="muted">${esc(p.phone||'No mobile')}</small></div>
   <div class="pacts">${wa?`<a class="wa" href="${wa}" target="_blank" rel="noopener" onclick="event.stopPropagation()" aria-label="WhatsApp reminder">${I('chat',16)}</a>`:''}
    <span class="pill ${bi.c}">${bi.t}${bi.a?' '+inr(bi.a):''}</span></div></div>`}).join('')||`<div class="emptybox">No ${kind==='custs'?'customers':'suppliers'} yet — tap + Add</div>`}

function parties(kind){const lk=partyKind(kind),L=DB.d[kind]||[];Ledger.reconcileAll();
 const rows=L.map(p=>({p,b:Ledger.balance(lk,p.id)}));
 const total=rows.reduce((s,r)=>s+(r.b>0?r.b:0),0),adv=rows.reduce((s,r)=>s+(r.b<0?-r.b:0),0),open=rows.filter(r=>Math.abs(r.b)>0.004).length;
 return `<div class="pagehead"><div><h1>Parties</h1><p>${L.length} ${kind==='custs'?'customers':'suppliers'} • ${open} with balance</p></div><button class="btn b sm" onclick="perForm('${kind}')">+ Add</button></div>
 <div class="seg ptabs"><button class="${kind==='custs'?'on':''}" onclick="go('customers')">Customers <small>Receivable · लेनदार</small></button><button class="${kind==='sups'?'on':''}" onclick="go('suppliers')">Suppliers <small>Payable · देनदार</small></button></div>
 <p class="muted" style="font-size:12px;margin:-4px 0 12px">Customers owe you (To Receive) · Suppliers are owed by you (To Pay)</p>
 <div class="pstats"><div class="rec"><small>${kind==='custs'?'Customers':'Suppliers'}</small><b>${L.length}</b></div><div><small>${kind==='custs'?'To Receive':'To Pay'}</small><b class="${kind==='custs'?'dr':'pay'}">${inr(total)}</b></div><div><small>Advance</small><b>${inr(adv)}</b></div></div>
 <div class="srow"><div class="sf">${I('search',18)}<input placeholder="Search name or mobile…" value="${esc(PPS)}" oninput="PPS=this.value;$('#partyList').innerHTML=partyRows('${kind}','${lk}')"></div></div>
 <div id="partyList">${partyRows(kind,lk)}</div>`}

V.customers=()=>parties('custs');
V.suppliers=()=>parties('sups');

function partyView(kind,id){const p=DB.d[kind].find(x=>x.id===id);if(!p)return closeAll();
 const lk=partyKind(kind),bal=Ledger.balance(lk,id),bi=partyBalInfo(kind,bal),ents=Ledger.entries(lk,id),wa=partyWAUrl(kind,id,bal);
 const payType=kind==='custs'?'jama':'pay',def=Math.abs(bal)>0.004?Math.abs(bal):0;
 openSheet(`<h3>${esc(p.name)}</h3><p class="muted" style="margin:4px 0 10px">${esc(p.phone||'No mobile number')}</p>
 <div class="pbal ${bal>0.005?(kind==='custs'?'due':'pay'):bal<-0.005?'adv':'ok'}"><small>${bi.t}</small><strong>${inr(bi.a)}</strong></div>
 <div class="acts"><button class="btn b" onclick="partyEntry('${kind}','${id}','${payType}',${def})">${kind==='custs'?'Jama · Received':'Payment · Paid'}</button>
  <button class="btn o" onclick="partyEntry('${kind}','${id}','udhaar',0)">${kind==='custs'?'Udhaar · Credit':'Bill · Credit'}</button></div>
 ${wa?`<div class="acts"><a class="btn o w" href="${wa}" target="_blank" rel="noopener">${I('chat',17)} WhatsApp payment reminder</a></div>`:'<p class="muted" style="font-size:12px;margin:8px 0 0">Add a mobile number in Edit party to send a WhatsApp reminder.</p>'}
 <div class="lgh"><b>Transaction history</b><small>${ents.length} entr${ents.length===1?'y':'ies'}</small></div>
 <div class="ledger">${ents.map(e=>`<div class="lgrow"><div class="lgd"><b>${esc(e.label)}</b><small>${e.t?fmtD(e.t):'Carried forward'}${e.note?' • '+esc(e.note):''}</small></div>
  <div class="lgamt"><b class="${e.dr?'dr':'cr'}">${e.dr?'+':'-'}${inr(e.dr||e.cr)}</b><small>Bal ${inr(e.bal)}</small></div>
  ${e.manual?`<button class="lgdel" onclick="partyEntryDel('${kind}','${id}','${e.id}')" aria-label="Delete entry">${I('x',13)}</button>`:''}</div>`).join('')||'<div class="emptybox">No ledger entries yet.</div>'}</div>
 <p class="muted" style="font-size:11.5px;margin-top:8px">Credit bills, returns and credit purchases appear here automatically. Cash bills do not affect this ledger.</p>
 <div class="acts"><button class="btn o" onclick="perForm('${kind}','${id}')">Edit party</button><button class="btn o danger" onclick="perDel('${kind}','${id}')">Delete</button></div>`)}

function partyEntry(kind,id,type,def){const p=DB.d[kind].find(x=>x.id===id);if(!p)return;
 const lk=partyKind(kind),bal=Ledger.balance(lk,id),bi=partyBalInfo(kind,bal);
 const title=type==='jama'?'Jama · Payment received':type==='pay'?'Payment paid':kind==='custs'?'Udhaar · Credit given':'Bill · Credit purchase';
 const hint=type==='udhaar'?(kind==='custs'?'Money the customer will pay later (increases receivable)':'Purchase on credit (increases payable)'):'Money received / paid now (reduces the balance)';
 openSheet(`<h3>${title}</h3><p class="muted" style="margin:4px 0 12px">${esc(p.name)} • ${bi.t} ${inr(bi.a)}</p>
 <label class="lb">Amount</label><input id="peAmt" type="number" inputmode="decimal" min="0" value="${def>0?def:''}" placeholder="0">
 <label class="lb">Date</label><input id="peDate" type="date" value="${partyToday()}">
 <label class="lb">Note (optional)</label><input id="peNote" placeholder="e.g. cash / UPI reference">
 <p class="muted" style="font-size:12px;margin:0 0 8px">${hint}</p>
 <div class="acts"><button class="btn o" onclick="partyView('${kind}','${id}')">Back</button><button class="btn b" onclick="partyEntrySave('${kind}','${id}','${type}')">Save entry</button></div>`)}

function partyEntrySave(kind,id,type){const a=Math.abs(+$('#peAmt').value||0);if(!(a>0))return toast('Enter an amount');
 const d=$('#peDate').value;let t=Date.now();if(d){const x=new Date(d+'T12:00:00');if(!isNaN(x.getTime()))t=x.getTime()}
 Ledger.add(partyKind(kind),id,type,a,$('#peNote').value,t);Ledger.sync(partyKind(kind),id);DB.save();
 partyView(kind,id);toast('Ledger entry saved')}

function partyEntryDel(kind,id,eid){Dlg.confirm('Delete this ledger entry?',()=>{Ledger.del(partyKind(kind),id,eid);Ledger.sync(partyKind(kind),id);DB.save();partyView(kind,id)},{yes:'Delete',danger:1})}

function perForm(kind,id){const c=DB.d[kind].find(x=>x.id===id)||{name:'',phone:''},lk=partyKind(kind);
 const open=id?Ledger.open(lk,id):0,dir=kind==='custs'?'To Receive':'To Pay';
 openSheet(`<h3>${id?'Edit':'New'} ${kind==='custs'?'Customer':'Supplier'}</h3>
 <label class="lb">Name</label><input id="pn" value="${esc(c.name)}">
 <label class="lb">Mobile (for WhatsApp reminder)</label><input id="pp" type="tel" inputmode="numeric" value="${esc(c.phone||'')}" placeholder="10-digit mobile">
 <label class="lb">Opening balance (${dir})</label><input id="po" type="number" inputmode="decimal" value="${open}" placeholder="0">
 <p class="muted" style="font-size:12px;margin:0 0 8px">Positive = ${kind==='custs'?'customer owes you':'you owe the supplier'}. Use 0 if settled.</p>
 <div class="acts"><button class="btn o" onclick="closeAll()">Cancel</button><button class="btn b" onclick="perSave('${kind}','${id||''}')">Save</button></div>
 ${id?`<div class="acts"><button class="btn o danger" onclick="perDel('${kind}','${id}')">Delete party</button></div>`:''}`)}

function perSave(kind,id){const name=$('#pn').value.trim(),phone=$('#pp').value.trim(),open=+$('#po').value||0;if(!name)return toast('Enter a name');
 let p=id?DB.d[kind].find(x=>x.id===id):null;
 if(p){p.name=name;p.phone=phone}else{p={id:uid(),name,phone,due:0};DB.d[kind].push(p)}
 Ledger.setOpen(partyKind(kind),p.id,open);Ledger.sync(partyKind(kind),p.id);
 DB.save();closeAll();render();toast('Party saved')}

function perPay(kind,id){partyEntry(kind,id,kind==='custs'?'jama':'pay',0)}

function perDel(kind,id){Dlg.confirm('Delete this party? Ledger entries on this device will also be removed.',()=>{
 Ledger.drop(partyKind(kind),id);DB.d[kind]=DB.d[kind].filter(x=>x.id!==id);DB.save();closeAll();render()},{yes:'Delete',danger:1})}

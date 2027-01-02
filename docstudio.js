/* DOCSTUDIO: Tally-style A4 document studio.
   Tax invoices, quotations, delivery challans / e-way bills and credit notes.
   All documents are stored offline in mx_docs_v1. A4 preview / print / PDF uses
   crisp white paper + black ink only (the app itself keeps the active theme). */

const DS_KEYS={inv:'invoices',quo:'quotes',chal:'challans',cn:'credits'};
const DS_TITLES={inv:'Tax Invoices',quo:'Quotations / Estimates',chal:'Delivery Challans',cn:'Credit Notes'};
const DocStore={
 KEY:'mx_docs_v1',_s:null,
 blank(){return{v:1,at:0,seq:{inv:1,quo:1,chal:1,cn:1},invoices:[],quotes:[],challans:[],credits:[]}},
 load(){if(this._s)return this._s;let s=null;try{s=JSON.parse(localStorage.getItem(this.KEY))}catch(e){}
  if(!s||s.v!==1)s=this.blank();
  ['invoices','quotes','challans','credits'].forEach(k=>{if(!Array.isArray(s[k]))s[k]=[]});
  s.seq=Object.assign(this.blank().seq,s.seq||{});
  this._s=s;
  /* Bring older Fast Calc quotations into the new register once. */
  if(!s.migQ&&typeof DB!=='undefined'&&DB.d&&Array.isArray(DB.d.quotes)&&DB.d.quotes.length){
   DB.d.quotes.forEach(q=>{if(!q||s.quotes.some(x=>x.id===q.id))return;
    s.quotes.push({id:q.id||uid(),no:q.no||('QTN-'+String(s.quotes.length+1).padStart(4,'0')),date:q.t?new Date(q.t).toISOString().slice(0,10):dsDateISO(),valid:q.valid?new Date(q.valid).toISOString().slice(0,10):dsAddDays(15),party:q.cust||'Walk-in Customer',phone:q.phone||'',gstin:'',addr:'',pos:'',items:(q.items||[]).map(i=>({name:i.name||'',hsn:i.hsn||'',qty:+i.qty||1,rate:+i.price||0,disc:0,cgst:(+i.gst||0)/2,sgst:(+i.gst||0)/2,igst:0})),terms:q.note||'',note:q.note||'',t:q.t||Date.now(),validT:q.valid||0,total:+q.total||0,legacy:1})});
   s.migQ=1;try{localStorage.setItem(this.KEY,JSON.stringify(s))}catch(e){}
  }else s.migQ=1;
  return s},
 save(){const s=this.load();s.at=Date.now();try{localStorage.setItem(this.KEY,JSON.stringify(s))}catch(e){toast('Could not save document — storage is full')}},
 peek(k){return this.load().seq[k]||1},
 take(k){const s=this.load(),n=s.seq[k]||1;s.seq[k]=n+1;return n},
 get(k,id){return (this.load()[DS_KEYS[k]]||[]).find(x=>x.id===id)||null},
 upsert(k,d){const s=this.load(),a=s[DS_KEYS[k]]||[],i=a.findIndex(x=>x.id===d.id);if(i>=0)a[i]=d;else a.unshift(d);this.save()},
 del(k,id){const s=this.load();s[DS_KEYS[k]]=(s[DS_KEYS[k]]||[]).filter(x=>x.id!==id);this.save()}
};
const DS={tab:'invoice',q:'',qf:'all',cf:'all',cnf:'all',inv:null,quo:null,chl:null,cn:null,qrToken:0};

/* STEP 3B: additive Tax Invoice register in mx_studio_v1.
   Old mx_docs_v1 invoices are migrated across once so nothing disappears. */
const StudioStore={
 KEY:'mx_studio_v1',_s:null,
 blank(){return{v:1,at:0,invSeq:1,quoteSeq:1,invoices:[],quotes:[]}},
 load(){
  if(this._s)return this._s;
  let s=null;try{s=JSON.parse(localStorage.getItem(this.KEY))}catch(e){}
  if(!s||typeof s!=='object')s=this.blank();
  if(!Array.isArray(s.invoices))s.invoices=[];
  if(!Array.isArray(s.quotes))s.quotes=[];
  s.invSeq=+s.invSeq||1;s.quoteSeq=+s.quoteSeq||1;this._s=s;
  if(!s.migInv){
   try{(DocStore.load().invoices||[]).forEach(o=>{if(!o||!o.id)return;if(s.invoices.some(x=>x.id===o.id))return;
    const c=Object.assign({},o);c.items=(o.items||[]).map(i=>dsInvItem(i));c.sameConsignee=o.sameConsignee!==false;c.paid=!!o.paid;s.invoices.push(c)});
    s.invSeq=Math.max(s.invSeq,DocStore.peek('inv'));
    s.invoices.forEach(x=>{const m=String(x.no||'').match(/(\d+)\s*$/);if(m)s.invSeq=Math.max(s.invSeq,+m[1]+1)});
   }catch(e){}
   s.migInv=1;this._persist();
  }
  if(!s.migQuote){
   try{(DocStore.load().quotes||[]).forEach(o=>{if(!o||!o.id)return;if(s.quotes.some(x=>x.id===o.id))return;
    const c=Object.assign({},o);c.items=(o.items||[]).map(i=>dsInvItem(i));c.valid=c.valid||dsAddDays(15);c.status=String(c.status||'draft').toLowerCase();s.quotes.push(c)});
    s.quoteSeq=Math.max(s.quoteSeq,DocStore.peek('quo'));
    s.quotes.forEach(x=>{const m=String(x.no||'').match(/(\d+)\s*$/);if(m)s.quoteSeq=Math.max(s.quoteSeq,+m[1]+1)});
   }catch(e){}
   s.migQuote=1;this._persist();
  }
  return s},
 _persist(){const s=this.load();s.at=Date.now();try{localStorage.setItem(this.KEY,JSON.stringify(s))}catch(e){toast('Could not save document — storage is full')}},
 save(){this._persist()},
 peek(){return this.load().invSeq||1},
 next(){const s=this.load(),n=s.invSeq||1;s.invSeq=n+1;this._persist();return n},
 all(){return this.load().invoices||[]},
 get(id){return this.all().find(x=>x.id===id)||null},
 upsert(d){const s=this.load(),a=s.invoices,i=a.findIndex(x=>x.id===d.id);if(i>=0)a[i]=d;else a.unshift(d);this._persist()},
 del(id){const s=this.load();s.invoices=s.invoices.filter(x=>x.id!==id);this._persist()},
 quotePeek(){return this.load().quoteSeq||1},
 quoteNext(){const s=this.load(),n=s.quoteSeq||1;s.quoteSeq=n+1;this._persist();return n},
 allQuotes(){return this.load().quotes||[]},
 getQuote(id){return this.allQuotes().find(x=>x.id===id)||null},
 upsertQuote(d){const s=this.load(),a=s.quotes,i=a.findIndex(x=>x.id===d.id);if(i>=0)a[i]=d;else a.unshift(d);this._persist()},
 delQuote(id){const s=this.load();s.quotes=s.quotes.filter(x=>x.id!==id);this._persist()}
};

const dsPad=n=>String(Math.max(1,+n||1)).padStart(4,'0');
const dsNum=n=>Math.round((+n||0)*100)/100;
const dsDateISO=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const dsDateT=v=>{const d=new Date((v||dsDateISO())+'T12:00:00');return isNaN(d.getTime())?Date.now():d.getTime()};
const dsAddDays=n=>{const d=new Date();d.setDate(d.getDate()+(+n||0));d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const dsDateF=t=>new Date(t).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});
const dsToday=()=>new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});

function dsDefaults(){const s=DB.d.set||{};return{bankName:s.bankName||'',bankAcc:s.bankAcc||'',bankIfsc:s.bankIfsc||'',bankBranch:s.bankBranch||'',upiId:s.upiId||'',upiName:s.upiName||s.name||''}}
function dsBlankItem(){return{name:'',hsn:'',qty:1,rate:0,disc:0,discPct:0,gst:0,cgst:0,sgst:0,igst:0}}
function dsLine(i){const gross=dsNum((+i.qty||0)*(+i.rate||0)),pct=(i.discPct!==undefined&&i.discPct!==null&&i.discPct!=='')?+i.discPct||0:null,disc=Math.min(gross,Math.max(0,pct>0?gross*pct/100:(+i.disc||0))),taxable=Math.max(0,gross-disc),cgst=dsNum(taxable*(+i.cgst||0)/100),sgst=dsNum(taxable*(+i.sgst||0)/100),igst=dsNum(taxable*(+i.igst||0)/100),tax=dsNum(cgst+sgst+igst);return{gross,disc,taxable,cgst,sgst,igst,tax,amount:dsNum(taxable+tax)}}
/* Normalise an invoice line: GST % is the single input; discount is a %. */
function dsInvItem(i){i=i||{};const qty=i.qty!==undefined?+i.qty||0:1,rate=+i.rate||0,gross=qty*rate,
 gst=+((i.gst!==undefined&&i.gst!==null)?i.gst:((+i.cgst||0)+(+i.sgst||0)+(+i.igst||0)))||0,
 discPct=(i.discPct!==undefined&&i.discPct!==null&&i.discPct!=='')?+i.discPct||0:(gross?Math.min(100,(+i.disc||0)/gross*100):0);
 return{name:i.name||'',hsn:i.hsn||'',qty,rate,discPct,gst,cgst:gst/2,sgst:gst/2,igst:0,unit:i.unit||''}}
function dsTotals(items){let gross=0,disc=0,taxable=0,cgst=0,sgst=0,igst=0,tax=0,total=0;(items||[]).forEach(i=>{const l=dsLine(i);gross+=l.gross;disc+=l.disc;taxable+=l.taxable;cgst+=l.cgst;sgst+=l.sgst;igst+=l.igst;tax+=l.tax;total+=l.amount});return{gross:dsNum(gross),disc:dsNum(disc),taxable:dsNum(taxable),cgst:dsNum(cgst),sgst:dsNum(sgst),igst:dsNum(igst),tax:dsNum(tax),total:dsNum(total)}}
function dsCreditLine(i){const taxable=dsNum((+i.qty||0)*(+i.rate||0)),cgst=dsNum(taxable*(+i.cgst||0)/100),sgst=dsNum(taxable*(+i.sgst||0)/100),igst=dsNum(taxable*(+i.igst||0)/100),tax=dsNum(cgst+sgst+igst);return{taxable,cgst,sgst,igst,tax,amount:dsNum(taxable+tax)}}
function dsCreditTotals(items){let taxable=0,cgst=0,sgst=0,igst=0,tax=0,total=0;(items||[]).forEach(i=>{const l=dsCreditLine(i);taxable+=l.taxable;cgst+=l.cgst;sgst+=l.sgst;igst+=l.igst;tax+=l.tax;total+=l.amount});return{taxable:dsNum(taxable),cgst:dsNum(cgst),sgst:dsNum(sgst),igst:dsNum(igst),tax:dsNum(tax),total:dsNum(total)}}
function dsChallanTotals(items){let qty=0,val=0;(Array.isArray(items)?items:[]).forEach(i=>{if(!i)return;qty+=(+i.qty||0);val+=dsNum((+i.qty||0)*(+i.rate||0))});return{qty:dsNum(qty),total:dsNum(val)}}

function dsNewInv(src){const s=DB.d.set||{},d=dsDefaults(),q=src||{},items=(q.items&&q.items.length?q.items:[dsBlankItem()]).map(i=>dsInvItem(i));
 return{id:'',no:q.no||('INV-'+dsPad(StudioStore.peek())),date:q.date||dsDateISO(),party:q.party||q.cust||'',gstin:q.gstin||'',phone:q.phone||'',addr:q.addr||q.address||'',pos:q.pos||'',state:q.state||'',sameConsignee:q.sameConsignee!==false,consignee:q.consignee||'',shipAddr:q.shipAddr||'',consigneeGstin:q.consigneeGstin||'',shipState:q.shipState||'',pay:q.pay||'Credit',note:q.note||'',paid:!!q.paid,items,
  bankName:q.bankName!==undefined?q.bankName:d.bankName,bankAcc:q.bankAcc!==undefined?q.bankAcc:d.bankAcc,bankIfsc:q.bankIfsc!==undefined?q.bankIfsc:d.bankIfsc,bankBranch:q.bankBranch!==undefined?q.bankBranch:d.bankBranch,upiId:q.upiId!==undefined?q.upiId:d.upiId,upiName:q.upiName||d.upiName}}

function dsNewQuote(src){const s=DB.d.set||{},d=dsDefaults(),q=src||{},items=(q.items&&q.items.length?q.items:[dsBlankItem()]).map(i=>dsInvItem(i));
 return{id:'',no:q.no||('QT-'+dsPad(StudioStore.quotePeek())),date:q.date||dsDateISO(),valid:q.valid||dsAddDays(15),party:q.party||q.cust||'',gstin:q.gstin||'',phone:q.phone||'',addr:q.addr||q.address||'',pos:q.pos||'',state:q.state||'',items,terms:q.terms||s.terms||'Prices are valid till the date mentioned above. Taxes as applicable.','note':q.note||'',status:q.status||'draft',
  bankName:q.bankName!==undefined?q.bankName:d.bankName,bankAcc:q.bankAcc!==undefined?q.bankAcc:d.bankAcc,bankIfsc:q.bankIfsc!==undefined?q.bankIfsc:d.bankIfsc,bankBranch:q.bankBranch!==undefined?q.bankBranch:d.bankBranch,upiId:q.upiId!==undefined?q.upiId:d.upiId,upiName:q.upiName||d.upiName}}

function dsNewChallan(src){const q=src||{};return{id:'',no:q.no||('DC-'+dsPad(DocStore.peek('chal'))),date:q.date||dsDateISO(),consignee:q.consignee||q.party||'',phone:q.phone||'',gstin:q.gstin||'',addr:q.addr||'',transport:q.transport||'',vehicle:q.vehicle||'',eway:q.eway||'',distance:q.distance||'',pos:q.pos||'',invRef:q.invRef||'',notes:q.notes||'',status:String(q.status||'draft').toLowerCase(),items:(q.items&&q.items.length?q.items:[{name:'',hsn:'',qty:1,unit:'PCS',rate:0}]).map(i=>({name:i.name||'',hsn:i.hsn||'',qty:+i.qty||1,unit:i.unit||'PCS',rate:+i.rate||0}))}}

function dsNewCredit(billId){const bill=billId?DB.d.bills.find(x=>x.id===billId):null,c=bill?DB.d.custs.find(x=>x.id===bill.custId):null,f=bill&&bill.sub?Math.max(0,1-(+bill.disc||0)/bill.sub):1;
 const items=bill?(bill.items||[]).map(i=>({id:i.id,name:i.name||'',hsn:i.hsn||'',max:Math.max(0,(+i.qty||0)-(+i.rq||0)),qty:0,rate:dsNum((+i.price||0)*f),gst:+i.gst||0,cgst:(+i.gst||0)/2,sgst:(+i.gst||0)/2,igst:0})):[{name:'',hsn:'',qty:1,rate:0,gst:0,cgst:0,sgst:0,igst:0}];
 return{id:'',no:'CN-'+dsPad(DocStore.peek('cn')),date:dsDateISO(),kind:'credit',billId:bill?bill.id:'',billNo:bill?bill.no:'',custId:bill?bill.custId||'':'',party:bill?bill.cust||(c&&c.name)||'':'',phone:bill?bill.phone||(c&&c.phone)||'':'',gstin:(c&&c.gstin)||'',addr:(c&&c.addr)||'',reason:bill?'Rate difference':'Discount',items,notes:''}}

function dsEnsure(){if(!DS.inv)DS.inv=dsNewInv();if(!DS.quo)DS.quo=dsNewQuote();if(!DS.chl)DS.chl=dsNewChallan();if(!DS.cn)DS.cn=dsNewCredit()}
function dsCur(){const h=location.hash;if(h==='#challan')return'chal';if(h==='#creditnote')return'cn';return DS.tab==='quote'?'quo':'inv'}
function dsState(kind){return kind==='inv'?DS.inv:kind==='quo'?DS.quo:kind==='chal'?DS.chl:DS.cn}

function dsUpiUri(d){if(!d||!d.upiId)return'';const amt=dsTotals(d.items).total;return'upi://pay?pa='+encodeURIComponent(d.upiId)+'&pn='+encodeURIComponent(d.upiName||DB.d.set.name||'Payee')+'&am='+(+amt||0).toFixed(2)+'&cu=INR&tn='+encodeURIComponent('Invoice '+d.no)}
async function dsInjectQr(html,uri){if(!uri)return html;try{const svg=await Barcode.qrSvg(uri);if(!svg)return html;return html.replace('<div class="a4-upi-qr" data-dsqr="1"></div>',`<div class="a4-upi-qr">${svg}</div>`)}catch(e){return html}}
function dsLogo(){const s=DB.d.set||{};return s.logo?`<img class="a4-logo" src="${esc(s.logo)}" alt="">`:`<div class="a4-logo a4-logo-mark">${esc((s.name||'M').slice(0,1).toUpperCase())}</div>`}
function dsSeller(){const s=DB.d.set||{};return`<div class="a4-brand">${dsLogo()}<div><b>${esc(s.name||'Mexigo')}</b><small>${esc(s.hdr||'Retail & Wholesale')}</small></div></div><div class="a4-sold"><span>Sold By</span><p>${esc(s.addr||'—')}${s.phone?'<br>Phone: '+esc(s.phone):''}${s.gstin?'<br>GSTIN: '+esc(s.gstin):''}</p></div>`}
function dsBank(d){if(!d.bankName&&!d.bankAcc&&!d.bankIfsc&&!d.bankBranch)return'<div class="a4-noup">Bank details not added.</div>';return`<div class="a4-bank"><span>Bank Details</span><p><b>${esc(d.bankName||'—')}</b><br>A/c: ${esc(d.bankAcc||'—')}<br>IFSC: ${esc(d.bankIfsc||'—')}${d.bankBranch?'<br>Branch: '+esc(d.bankBranch):''}</p></div>`}
function dsQrBlock(d,qr){if(d.upiId)return`<div class="a4-upi"><div class="a4-upi-qr" data-dsqr="1">${qr||''}</div><div><b>Scan to Pay</b><small>UPI: ${esc(d.upiId)}</small><small>Amount: ${inr(dsTotals(d.items).total)}</small></div></div>`;const s=DB.d.set||{};return s.upiQr?`<div class="a4-upi"><img src="${esc(s.upiQr)}" class="a4-upi-img" alt="UPI QR"><div><b>Scan to Pay</b><small>Static UPI QR</small></div></div>`:'<div class="a4-noup">Add a UPI ID in Settings → UPI QR Setup to print a payment QR.</div>'}

/* ---------- A4 HTML: tax invoice ---------- */
function dsInvHtml(d){const s=DB.d.set||{},t=dsTotals(d.items),items=(d.items||[]).filter(i=>String(i.name||'').trim()||+i.qty||+i.rate);
 const rows=items.map((i,k)=>{const l=dsLine(i);return`<tr><td class="c">${k+1}</td><td><b>${esc(i.name||'Item')}</b></td><td class="c">${esc(i.hsn||'—')}</td><td class="r">${i.qty}</td><td class="r">${inr(i.rate)}</td><td class="r">${i.disc?inr(i.disc):'—'}</td><td class="r">${i.cgst?i.cgst+'%<br><small>'+inr(l.cgst)+'</small>':'—'}</td><td class="r">${i.sgst?i.sgst+'%<br><small>'+inr(l.sgst)+'</small>':'—'}</td><td class="r">${i.igst?i.igst+'%<br><small>'+inr(l.igst)+'</small>':'—'}</td><td class="r"><b>${inr(l.amount)}</b></td></tr>`}).join('')||'<tr><td colspan="10" class="c">No items added</td></tr>';
 return`<div class="rc a4doc a4-tally">
  <div class="a4-top"><div class="a4-seller">${dsSeller()}</div><div class="a4-doct"><h1>TAX INVOICE</h1><p>Original for Recipient</p><table class="a4-meta"><tr><td>Invoice No.</td><td>${esc(d.no||'—')}</td></tr><tr><td>Invoice Date</td><td>${dsDateF(dsDateT(d.date))}</td></tr><tr><td>Place of Supply</td><td>${esc(d.pos||'—')}</td></tr><tr><td>Payment Mode</td><td>${esc(d.pay||'—')}</td></tr></table></div></div>
  <div class="a4-party"><div><h4>Billed To</h4><b>${esc(d.party||'Party name')}</b><p>${esc(d.addr||'Address not added')}${d.gstin?'<br>GSTIN: '+esc(d.gstin):''}${d.phone?'<br>Mobile: '+esc(d.phone):''}</p></div><div><h4>Ship To / Place of Supply</h4><p>${esc(d.addr||'Same as billing address')}<br>Place of Supply: ${esc(d.pos||'—')}</p></div></div>
  <table class="a4-table a4-tally-table"><thead><tr><th>#</th><th>Item Description</th><th>HSN/SAC</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Disc.</th><th class="r">CGST</th><th class="r">SGST</th><th class="r">IGST</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="a4-bottom"><div class="a4-left"><div class="a4-words"><span>Total Amount in Words</span><b>${esc(Print.a4Words(t.total))}</b></div>${dsBank(d)}${dsQrBlock(d)}<div class="a4-terms"><span>Terms &amp; Conditions</span><p>${esc(d.note||s.terms||'Goods once sold will not be taken back. Subject to local jurisdiction.')}</p></div></div>
   <div class="a4-right"><div class="a4-tax"><h4>Tax Summary</h4><div><span>Taxable Value</span><b>${inr(t.taxable)}</b></div>${t.disc?`<div><span>Discount</span><b>-${inr(t.disc)}</b></div>`:''}<div><span>CGST</span><b>${inr(t.cgst)}</b></div><div><span>SGST</span><b>${inr(t.sgst)}</b></div><div><span>IGST</span><b>${inr(t.igst)}</b></div><div><span>Total Tax</span><b>${inr(t.tax)}</b></div></div><div class="a4-grand"><span>Grand Total</span><b>${inr(t.total)}</b></div><div class="a4-sign"><span>Authorised Signatory</span><div class="a4-stamp">For ${esc(s.name||'Mexigo')}<br><br><br>Authorised Signatory</div></div></div></div>
  <div class="a4-foot">This is a computer generated tax invoice. • ${esc(s.foot||'Thank you! Visit again.')}</div></div>`}

/* ---------- A4 HTML: quotation ---------- */
function dsQuoteHtml(d){const s=DB.d.set||{},t=dsTotals(d.items),items=(d.items||[]).filter(i=>String(i.name||'').trim()||+i.qty||+i.rate);
 const rows=items.map((i,k)=>{const l=dsLine(i);return`<tr><td class="c">${k+1}</td><td><b>${esc(i.name||'Item')}</b></td><td class="c">${esc(i.hsn||'—')}</td><td class="r">${i.qty}</td><td class="r">${inr(i.rate)}</td><td class="r">${i.disc?inr(i.disc):'—'}</td><td class="r">${i.gst||(+i.cgst||0)+(+i.sgst||0)+(+i.igst||0)}%</td><td class="r"><b>${inr(l.amount)}</b></td></tr>`}).join('')||'<tr><td colspan="8" class="c">No items added</td></tr>';
 return`<div class="rc a4doc a4-quote">
  <div class="a4-top"><div class="a4-seller">${dsSeller()}</div><div class="a4-doct"><h1>QUOTATION</h1><p>Price Estimate • Not a Tax Invoice</p><table class="a4-meta"><tr><td>Quote No.</td><td>${esc(d.no||'—')}</td></tr><tr><td>Quote Date</td><td>${dsDateF(dsDateT(d.date))}</td></tr><tr><td>Valid Till</td><td>${dsDateF(dsDateT(d.valid))}</td></tr><tr><td>Place of Supply</td><td>${esc(d.pos||'—')}</td></tr></table></div></div>
  <div class="a4-party"><div><h4>Quotation To</h4><b>${esc(d.party||'Party name')}</b><p>${esc(d.addr||'Address not added')}${d.gstin?'<br>GSTIN: '+esc(d.gstin):''}${d.phone?'<br>Mobile: '+esc(d.phone):''}</p></div><div><h4>Customer Details</h4><p>${d.phone?'Contact: '+esc(d.phone):'Contact details on file'}<br>Place of Supply: ${esc(d.pos||'—')}</p></div></div>
  <table class="a4-table a4-tally-table"><thead><tr><th>#</th><th>Item Description</th><th>HSN/SAC</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Disc.</th><th class="r">Tax</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="a4-bottom"><div class="a4-left"><div class="a4-words"><span>Total Amount in Words</span><b>${esc(Print.a4Words(t.total))}</b></div><div class="a4-terms"><span>Terms &amp; Conditions</span><p>${esc(d.terms||'Prices are valid till the date mentioned above. Taxes as applicable.')}</p></div></div>
   <div class="a4-right"><div class="a4-tax"><h4>Estimate Summary</h4><div><span>Taxable Value</span><b>${inr(t.taxable)}</b></div>${t.disc?`<div><span>Discount</span><b>-${inr(t.disc)}</b></div>`:''}<div><span>CGST</span><b>${inr(t.cgst)}</b></div><div><span>SGST</span><b>${inr(t.sgst)}</b></div><div><span>IGST</span><b>${inr(t.igst)}</b></div><div><span>Total Tax</span><b>${inr(t.tax)}</b></div></div><div class="a4-grand"><span>Estimated Total</span><b>${inr(t.total)}</b></div><div class="a4-sign"><span>Authorised Signatory</span><div class="a4-stamp">For ${esc(s.name||'Mexigo')}<br><br><br>Authorised Signatory</div></div></div></div>
  <div class="a4-foot">This is a computer generated quotation. • ${esc(s.foot||'Thank you! Visit again.')}</div></div>`}

/* ---------- A4 HTML: delivery challan / e-way bill ---------- */
function dsChallanHtml(d){const s=DB.d.set||{},all=Array.isArray(d.items)?d.items.filter(Boolean):[],t=dsChallanTotals(all),items=all.filter(i=>String(i.name||'').trim()||+i.qty);
 const rows=items.map((i,k)=>`<tr><td class="c">${k+1}</td><td><b>${esc(i.name||'Item')}</b></td><td class="c">${esc(i.hsn||'—')}</td><td class="r">${i.qty}</td><td class="c">${esc(i.unit||'PCS')}</td><td class="r">${inr(i.rate)}</td><td class="r"><b>${inr((+i.qty||0)*(+i.rate||0))}</b></td></tr>`).join('')||'<tr><td colspan="7" class="c">No items added</td></tr>';
 return`<div class="rc a4doc a4-challan">
  <div class="a4-top"><div class="a4-seller">${dsSeller()}</div><div class="a4-doct"><h1>DELIVERY CHALLAN</h1><p>Goods Dispatch Note • E-Way Bill</p><table class="a4-meta"><tr><td>Challan No.</td><td>${esc(d.no||'—')}</td></tr><tr><td>Challan Date</td><td>${dsDateF(dsDateT(d.date))}</td></tr><tr><td>E-Way Bill No.</td><td>${esc(d.eway||'—')}</td></tr><tr><td>Vehicle No.</td><td>${esc(d.vehicle||'—')}</td></tr></table></div></div>
  <div class="a4-party"><div><h4>Consignee</h4><b>${esc(d.consignee||'Consignee name')}</b><p>${esc(d.addr||'Address not added')}${d.gstin?'<br>GSTIN: '+esc(d.gstin):''}${d.phone?'<br>Mobile: '+esc(d.phone):''}</p></div><div><h4>Transport &amp; E-Way Details</h4><p>Transporter: ${esc(d.transport||'—')}<br>Vehicle: ${esc(d.vehicle||'—')}<br>Distance: ${esc(d.distance||'—')} km<br>Place of Supply: ${esc(d.pos||'—')}</p></div></div>
  <table class="a4-table a4-tally-table"><thead><tr><th>#</th><th>Item Description</th><th>HSN/SAC</th><th class="r">Qty</th><th class="c">Unit</th><th class="r">Rate</th><th class="r">Value</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="a4-bottom"><div class="a4-left"><div class="a4-words"><span>Total Value in Words</span><b>${esc(Print.a4Words(t.total))}</b></div><div class="a4-terms"><span>Declaration</span><p>${esc(d.notes||'Goods are dispatched as per the above details. This challan is not a tax invoice.')}</p></div></div><div class="a4-right"><div class="a4-tax"><h4>Dispatch Summary</h4><div><span>Total Quantity</span><b>${t.qty}</b></div><div><span>Total Value</span><b>${inr(t.total)}</b></div><div><span>E-Way Bill</span><b>${esc(d.eway||'Not added')}</b></div><div><span>Distance</span><b>${esc(d.distance||'—')} km</b></div></div><div class="a4-grand"><span>Total</span><b>${inr(t.total)}</b></div><div class="a4-sign"><span>Receiver's Signature</span><div class="a4-stamp">Received goods in good condition<br><br><br>Receiver's Signature</div></div><div class="a4-sign"><span>Authorised Signatory</span><div class="a4-stamp">For ${esc(s.name||'Mexigo')}<br><br><br>Authorised Signatory</div></div></div></div>
  <div class="a4-foot">This is a computer generated delivery challan. • ${esc(s.foot||'Thank you! Visit again.')}</div></div>`}

/* ---------- A4 HTML: credit note ---------- */
function dsCreditHtml(d){const s=DB.d.set||{},t=dsCreditTotals(d.items),items=(d.items||[]).filter(i=>String(i.name||'').trim()||+i.qty);
 const rows=items.map((i,k)=>{const l=dsCreditLine(i);return`<tr><td class="c">${k+1}</td><td><b>${esc(i.name||'Item')}</b></td><td class="c">${esc(i.hsn||'—')}</td><td class="r">${i.qty}</td><td class="r">${inr(i.rate)}</td><td class="r">${i.gst||0}%<br><small>${inr(l.tax)}</small></td><td class="r"><b>${inr(l.amount)}</b></td></tr>`}).join('')||'<tr><td colspan="7" class="c">No items added</td></tr>';
 return`<div class="rc a4doc a4-credit">
  <div class="a4-top"><div class="a4-seller">${dsSeller()}</div><div class="a4-doct"><h1>CREDIT NOTE</h1><p>Customer Account Credit</p><table class="a4-meta"><tr><td>Credit Note No.</td><td>${esc(d.no||'—')}</td></tr><tr><td>Date</td><td>${dsDateF(dsDateT(d.date))}</td></tr><tr><td>Original Bill</td><td>${d.billNo?'#'+esc(d.billNo):'—'}</td></tr><tr><td>Reason</td><td>${esc(d.reason||'—')}</td></tr></table></div></div>
  <div class="a4-party"><div><h4>Credit To</h4><b>${esc(d.party||'Party name')}</b><p>${esc(d.addr||'Address not added')}${d.gstin?'<br>GSTIN: '+esc(d.gstin):''}${d.phone?'<br>Mobile: '+esc(d.phone):''}</p></div><div><h4>Credit Reference</h4><p>Bill No: ${d.billNo?'#'+esc(d.billNo):'—'}<br>Reason: ${esc(d.reason||'Credit adjustment')}<br>This credit reduces the party receivable balance.</p></div></div>
  <table class="a4-table a4-tally-table"><thead><tr><th>#</th><th>Item Description</th><th>HSN/SAC</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Tax</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="a4-bottom"><div class="a4-left"><div class="a4-words"><span>Credit Amount in Words</span><b>${esc(Print.a4Words(t.total))}</b></div><div class="a4-terms"><span>Note</span><p>${esc(d.notes||'Credit is adjusted against the party account.')}</p></div></div><div class="a4-right"><div class="a4-tax"><h4>Credit Summary</h4><div><span>Taxable Value</span><b>${inr(t.taxable)}</b></div><div><span>CGST</span><b>${inr(t.cgst)}</b></div><div><span>SGST</span><b>${inr(t.sgst)}</b></div><div><span>IGST</span><b>${inr(t.igst)}</b></div><div><span>Total Tax</span><b>${inr(t.tax)}</b></div></div><div class="a4-grand"><span>Credit Total</span><b>${inr(t.total)}</b></div><div class="a4-sign"><span>Authorised Signatory</span><div class="a4-stamp">For ${esc(s.name||'Mexigo')}<br><br><br>Authorised Signatory</div></div></div></div>
  <div class="a4-foot">This is a computer generated credit note. • ${esc(s.foot||'Thank you! Visit again.')}</div></div>`}

function dsHtmlFor(kind,d){return kind==='inv'?dsInvHtml(d):kind==='quo'?dsQuoteHtml(d):kind==='chal'?dsChallanHtml(d):dsCreditHtml(d)}
/* Preview-only wrapper: gives the challan/credit fragment the same isolated
   A4 document + scaled iframe treatment as the quotation preview. Print keeps
   using the plain dsHtmlFor() fragment through Print.raw(). */
let dsA4Css=null,dsA4CssP=null;
function dsA4CssText(){if(dsA4Css!=null)return Promise.resolve(dsA4Css);
 try{for(let i=0;i<document.styleSheets.length;i++){const s=document.styleSheets[i],h=s.href||'';if(h.indexOf('/pos.css')<0||!s.cssRules||!s.cssRules.length)continue;
  dsA4Css=Array.prototype.map.call(s.cssRules,r=>r.cssText).join('\n');return Promise.resolve(dsA4Css)}}catch(e){}
 if(!dsA4CssP){const u=new URL('pos.css',document.baseURI).href;dsA4CssP=fetch(u).then(r=>r.ok?r.text():'').catch(()=>'').then(t=>dsA4Css=t)}return dsA4CssP}
async function dsA4PreviewDoc(body){const href=new URL('pos.css',document.baseURI).href,css=await dsA4CssText(),styles=css?`<style>${css}</style>`:`<link rel="stylesheet" href="${href}">`;return`<!doctype html><html><head><meta charset="utf-8">${styles}<style>*{box-sizing:border-box;margin:0}html,body{margin:0;padding:0;background:#fff}</style></head><body>${body}</body></html>`}
/* STEP 9: the live preview uses exactly the same paper margin as Print/PDF. */
function dsPreviewPadCss(){const mm=docMarginMm('A4');return `<style id="dsPreviewPad">@media screen{html,body{margin:0;padding:0;background:#fff}.page{width:210mm;margin:0 auto;padding:${mm}mm;box-sizing:border-box}.rc.a4doc{width:210mm;margin:0 auto;padding:${mm}mm;box-sizing:border-box}}</style>`}
function dsPreviewPad(html){return String(html||'').replace('</head>',dsPreviewPadCss()+'</head>')}

/* ---------- STEP 3A: standalone Tally-style A4 tax invoice renderer ----------
   Doc.invoiceHTML(inv, shop, qrSvg) returns one complete A4 HTML document.
   The UPI QR is generated asynchronously by Barcode.qrSvg() and passed in as
   the optional qrSvg string, so this renderer itself stays synchronous. */
const IN_STATE_NAMES={'01':'Jammu & Kashmir','02':'Himachal Pradesh','03':'Punjab','04':'Chandigarh','05':'Uttarakhand','06':'Haryana','07':'Delhi','08':'Rajasthan','09':'Uttar Pradesh','10':'Bihar','11':'Sikkim','12':'Arunachal Pradesh','13':'Nagaland','14':'Manipur','15':'Mizoram','16':'Tripura','17':'Meghalaya','18':'Assam','19':'West Bengal','20':'Jharkhand','21':'Odisha','22':'Chhattisgarh','23':'Madhya Pradesh','24':'Gujarat','26':'Dadra & Nagar Haveli and Daman & Diu','27':'Maharashtra','29':'Karnataka','30':'Goa','31':'Lakshadweep','32':'Kerala','33':'Tamil Nadu','34':'Puducherry','35':'Andaman & Nicobar Islands','36':'Telangana','37':'Andhra Pradesh','38':'Ladakh','97':'Other Territory'};

function rupeesInWords(n){
 const one=['','One','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Eleven','Twelve','Thirteen','Fourteen','Fifteen','Sixteen','Seventeen','Eighteen','Nineteen'],
  ten=['','','Twenty','Thirty','Forty','Fifty','Sixty','Seventy','Eighty','Ninety'],
  two=x=>x<20?one[x]:ten[Math.floor(x/10)]+(x%10?' '+one[x%10]:''),
  three=x=>{const h=Math.floor(x/100),r=x%100;return(h?one[h]+' Hundred'+(r?' ':''):'')+(r?two(r):'')};
 const val=Math.round((Math.abs(+n)||0)*100)/100,rs=Math.floor(val),ps=Math.round((val-rs)*100),out=[];
 const cr=Math.floor(rs/1e7),lk=Math.floor((rs%1e7)/1e5),th=Math.floor((rs%1e5)/1e3),hd=rs%1e3;
 if(cr)out.push(three(cr)+' Crore');if(lk)out.push(two(lk)+' Lakh');if(th)out.push(two(th)+' Thousand');if(hd)out.push(three(hd));
 return 'INR '+(out.join(' ')||'Zero')+(ps?' and '+two(ps)+' Paise':'')+' Only';
}

/* Shared A4 page CSS for the Tally-style invoice and quotation renderers.
   White paper and black ink are intentional inside the print document. */
const A4_CSS=`@page{size:A4;margin:0}
*{box-sizing:border-box}
html,body{margin:0;padding:0;background:#fff;color:#000}
body{font:11px Arial,Helvetica,sans-serif;line-height:1.35;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:210mm;margin:0 auto}
table{width:100%;max-width:100%;border-collapse:collapse;table-layout:fixed}
th,td{border:1px solid #000;padding:2px 4px;vertical-align:top;font-size:11px;overflow-wrap:anywhere;word-wrap:break-word;word-break:break-word}
thead{display:table-header-group}
tr{page-break-inside:avoid;break-inside:avoid}
.box{border:1px solid #000;margin-top:-1px}
.box:first-child{margin-top:0}
.two{display:flex;align-items:stretch}
.two>.cell{width:50%}
.two>.cell+.cell{border-left:1px solid #000}
.cell{padding:3px 6px}
.title{position:relative;text-align:center;padding:4px 4px}
.title h1{margin:0;font-size:17px;letter-spacing:.12em}
.title .orig{position:absolute;right:5px;top:5px;font-size:9px;font-weight:700}
.shopname{font-size:14px;font-weight:700;margin-bottom:2px}
.meta td{padding:2px 4px}.meta .mk{width:44%;font-weight:600}
.subbox{padding:3px 0}.subbox+.subbox{border-top:1px solid #000;margin-top:3px;padding-top:4px}
.cap{font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin-bottom:2px}
.r{text-align:right}.c{text-align:center}
.items th{font-size:10px;text-transform:uppercase}
.taxrow td{font-size:10.5px}
.totalrow td{font-weight:700}
.words{padding:3px 6px}
.words span{display:block;font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;margin-bottom:1px}
.words b{font-size:11px}
.hsn .totalrow td{font-weight:700}
.taxwords{border:1px solid #000;border-top:0;padding:4px 6px}
.upiwrap{margin-top:4px}
.qrsvg{width:26mm;height:26mm;padding:1mm;border:1px solid #000;background:#fff}
.qrsvg svg{display:block;width:100%;height:100%}
.upiid{font-size:9.5px;margin-top:1px}
.sign .signspace{height:24mm}
.sign .for{text-align:right;font-weight:700}
.sign .sig{text-align:right;margin-top:2mm}
.last{text-align:center;font-size:10px;margin-top:2px;padding:2px 0}`;
const A4_QUOTE_CSS=`
.shoplogo{max-height:14mm;max-width:40mm;object-fit:contain;display:block;margin-bottom:2mm}
.qhead{text-align:center;padding:1px 4px 5px}
.qhead h1{margin:0;font-size:17px;letter-spacing:.12em}
.qhead p{margin:2px 0 0;font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.08em}
.totals .totalrow td{font-size:13px}
.qnote{margin-top:4px}`;

const INV_CSS=`
.inv-title{text-align:center;margin:0 0 1.2mm}
.inv-title h1{margin:0;font:700 14.5px Arial,Helvetica,sans-serif;line-height:1.15;letter-spacing:.02em;text-align:center;text-transform:none}
.inv-box{border:1px solid #000;width:100%;box-sizing:border-box}
.inv-box .top{display:flex;align-items:stretch;border-bottom:1px solid #000}
.inv-box .top-left{width:53%;flex:none;border-right:1px solid #000}
.inv-box .top-right{width:47%;flex:1;min-width:0;padding:0;display:flex;flex-direction:column}
.inv-box .sub{padding:1mm 2mm;border-bottom:1px solid #000;font-size:8.3px;line-height:1.2;overflow-wrap:anywhere;word-wrap:break-word}
.inv-box .top-left .sub:last-child{border-bottom:0}
.inv-box .cap{font-size:6.8px;line-height:1.08;font-weight:700;text-transform:uppercase;letter-spacing:.05em;margin-bottom:.35mm}
.inv-box .shopname{font-size:10.8px;font-weight:700;line-height:1.15;margin-bottom:.35mm}
.inv-box .pname{font-size:8.8px;font-weight:700;line-height:1.18;margin-bottom:.25mm}
.inv-box .addr{white-space:normal;overflow-wrap:anywhere;word-wrap:break-word}
.seller-body{display:flex;gap:2mm;align-items:flex-start}
.seller-main{min-width:0;flex:1}
.seller-logo{display:block;flex:none;width:auto;height:auto;max-width:22mm;max-height:12mm;object-fit:contain}
.inv-box .top.compact{display:flex;justify-content:space-between;align-items:flex-start;padding:1.2mm 2mm;font-size:8.3px;line-height:1.2}
.inv-box .compact-left,.inv-box .compact-right{min-width:0;overflow-wrap:anywhere;word-wrap:break-word}
.inv-box .compact-right{text-align:right}
.meta-grid{width:100%;border-collapse:collapse;table-layout:fixed;margin:0}
.meta-grid td{border:1px solid #000;padding:1mm 1.4mm;vertical-align:top;font-size:8px;line-height:1.2;overflow-wrap:anywhere;word-wrap:break-word}
.meta-grid td:first-child{border-left:0}
.meta-grid td:last-child{border-right:0}
.meta-grid tr:first-child td{border-top:0}
.meta-grid tr:last-child td{border-bottom:0}
.meta-grid .mk{display:block;font-size:6.8px;line-height:1.12;font-weight:700;text-transform:uppercase;letter-spacing:.03em;margin-bottom:.2mm}
.meta-grid .mv{display:block;font-weight:700;line-height:1.2;overflow-wrap:anywhere;word-wrap:break-word}
.termsdel{padding:1.2mm 2mm;border-top:1px solid #000;font-size:8.3px;line-height:1.2;overflow-wrap:anywhere;word-wrap:break-word}
.inv-items{width:100%;border-collapse:collapse;table-layout:fixed;margin:0}
.inv-items th,.inv-items td{border:1px solid #000;padding:.9mm 1.2mm;vertical-align:top;font-size:8.3px;line-height:1.22;overflow-wrap:anywhere;word-wrap:break-word;word-break:break-word}
.inv-items th{border-top:0;font-size:7px;line-height:1.2;font-weight:700;text-transform:uppercase;letter-spacing:.02em;text-align:left}
.inv-items th:first-child,.inv-items td:first-child{border-left:0}
.inv-items th:last-child,.inv-items td:last-child{border-right:0}
.inv-items .c{text-align:center}
.inv-items .r{text-align:right}
.inv-items .desc{font-weight:500}
.inv-items tr.taxrow td,.inv-items tr.totalrow td{font-size:8.3px;padding-top:.9mm;padding-bottom:.9mm}
.inv-items tr.totalrow td{font-weight:700}
.inv-items tr.fillrow td{padding:0;border-top:0}
.words{display:flex;justify-content:space-between;align-items:flex-start;gap:4mm;border-top:1px solid #000;padding:1.4mm 2mm;font-size:8.3px;line-height:1.22}
.words .eoe{font-weight:700;white-space:nowrap;font-size:8.3px}
.hsnsec{border-top:1px solid #000;padding:1.1mm 2mm 0}
.hsntable{width:100%;border-collapse:collapse;table-layout:fixed;margin-top:.4mm}
.hsntable th,.hsntable td{border:1px solid #000;padding:.75mm .9mm;font-size:7.5px;line-height:1.18;vertical-align:top;overflow-wrap:anywhere;word-wrap:break-word}
.hsntable th{font-size:6.8px;line-height:1.2;font-weight:700;text-transform:uppercase;text-align:left}
.hsntable .r{text-align:right}
.hsntable .c{text-align:center}
.hsntable tr.totalrow td{font-weight:700}
.taxwords{border-top:1px solid #000;margin:0;padding:1.1mm 2mm;box-sizing:border-box;width:100%;font-size:8.3px;line-height:1.2;overflow-wrap:anywhere;word-wrap:break-word}
.taxwords b{display:block;margin-top:.2mm}
.bottom{display:flex;align-items:stretch;border-top:1px solid #000;font-size:8.3px;line-height:1.25}
.bottom .bot-left{width:54%;flex:none;border-right:1px solid #000;padding:1.2mm 2mm;box-sizing:border-box}
.bottom .bot-right{width:46%;flex:1;min-width:0;padding:1.2mm 2mm;box-sizing:border-box}
.panline{margin-bottom:.8mm;font-size:8.3px}
.declaration{margin-bottom:.9mm}
.declaration .cap{margin-bottom:.3mm}
.bank{margin-bottom:.7mm}
.bank div{line-height:1.25;overflow-wrap:anywhere;word-wrap:break-word}
.payrow{display:flex;align-items:flex-start;justify-content:space-between;gap:2mm}
.upiwrap{margin:0;flex:none;min-width:0}
.qrsvg{width:22mm;height:22mm;padding:.8mm;border:1px solid #000;background:#fff;box-sizing:border-box}
.qrsvg svg{display:block;width:100%;height:100%}
.upiqr-img{width:22mm;height:22mm;object-fit:contain;border:1px solid #000;background:#fff;display:block}
.upiid{font-size:7.4px;line-height:1.2;margin-top:.4mm;max-width:34mm;overflow-wrap:anywhere;word-wrap:break-word}
.sign{margin-top:0;flex:1;min-width:0;text-align:right}
.sign .for{text-align:right;font-weight:700;font-size:8.6px;line-height:1.2}
.sign .signspace{height:14mm}
.sign .sig{text-align:right;font-size:8.2px;line-height:1.2}
.inv-below{padding:1mm 2mm 0;font-size:7.8px;line-height:1.25;text-align:center}
.inv-below .juris{text-align:left;overflow-wrap:anywhere;word-wrap:break-word}
@media print{
 .page{page-break-after:always;break-after:page}
 .page:last-child{page-break-after:auto;break-after:auto}
 .inv-items tr{page-break-inside:avoid;break-inside:avoid}
}
`;const Doc={
 /* Template registry — future admin templates plug in here. */
 templates:{tally:{name:'Tally Standard'}},
 rupeesInWords,
 _n(v){const x=Math.round((+v||0)*100)/100;return x.toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})},
 _amt(v){return '₹'+this._n(v)},
 _date(v){try{return dsDateF(dsDateT(v))}catch(e){return String(v||'—')}},
 _nl(v){return esc(v||'').replace(/\n/g,'<br>')},
 _stateCode(v){
  if(v===undefined||v===null)return'';
  if(typeof v==='number')return String(v).padStart(2,'0');
  const s=String(v).trim();if(!s)return'';
  if(/^\d{1,2}$/.test(s))return s.padStart(2,'0');
  const m=s.match(/(?:^|\D)(\d{2})(?:\D|$)/);if(m)return m[1];
  const k=Object.keys(IN_STATE_NAMES).find(c=>IN_STATE_NAMES[c].toLowerCase()===s.toLowerCase());
  return k||''
 },
 _gstState(g){const m=String(g||'').match(/^(\d{2})/);return m?m[1]:''},
 _stateLabel(code,fallback){const name=IN_STATE_NAMES[code]||fallback||'';return code?(name?name+' ('+code+')':'State code '+code):(name||'—')},
 _calc(inv,shop){
  inv=inv||{};shop=shop||{};
  const shopCode=this._stateCode(shop.stateCode||shop.state||shop.gstStateCode)||this._gstState(shop.gstin);
  const posCode=this._stateCode(inv.pos||inv.placeOfSupply)||shopCode;
  const inter=!!(posCode&&shopCode&&posCode!==shopCode);
  const items=[],groups={},r2=x=>Math.round((+x||0)*100)/100;
  const isIncl=i=>[i.taxInclusive,i.taxIncl,i.incl,i.inclusive,i.priceIncl,i.priceInclusive,i.gstInclusive,i.gstIncluded,i.taxIncluded,i.inclusivePrice,i.inclusiveTax,i.priceIncludesTax,i.rateIncludesTax,i.gstIncl].some(v=>v===true||v===1||v==='true'||v==='1'||v==='yes')||/incl/i.test(String(i.taxType||i.priceMode||i.taxMode||i.gstMode||''));
  (inv.items||[]).forEach(i=>{
   const qty=+i.qty||0,rawRate=(i.rate!==undefined&&i.rate!==null)?i.rate:i.price,rateIn=+rawRate||0;
   if(!String(i.name||'').trim()&&!rateIn)return;
   const discPct=Math.max(0,+((i.discPct!==undefined&&i.discPct!==null)?i.discPct:(i.disc||0)));
   const gst=+((i.gst!==undefined&&i.gst!==null)?i.gst:((+i.cgst||0)+(+i.sgst||0)+(+i.igst||0)));
   const grossIn=qty*rateIn,discIn=grossIn*discPct/100,base=Math.max(0,grossIn-discIn);
   const incl=isIncl(i)&&gst>0;
   let taxable,rate;
   if(incl){
    taxable=base/(1+gst/100);
    rate=qty?taxable/qty:0;
    taxable=r2(taxable);rate=r2(rate);
   }else{
    taxable=r2(base);rate=rateIn;
   }
   let cgst=0,sgst=0,igst=0;
   if(gst>0){
    if(inter)igst=r2(taxable*gst/100);
    else{cgst=r2(taxable*(gst/2)/100);sgst=cgst}
   }
   const taxLine=r2(cgst+sgst+igst);
   const it={name:String(i.name||'').trim(),hsn:String(i.hsn||'').trim(),unit:String(i.unit||'').trim(),qty,rate,discPct,gst,
    disc:r2(discIn),taxable,tax:taxLine,amount:taxable,total:r2(taxable+taxLine),inclusive:incl,
    cgst:inter?0:cgst,sgst:inter?0:sgst,igst:inter?igst:0};
   items.push(it);
   const key=(it.hsn||'')+'|'+gst,g=groups[key]||(groups[key]={hsn:it.hsn||'',gst,taxable:0,tax:0,cgst:0,sgst:0,igst:0});
   g.taxable+=it.taxable;g.tax+=it.tax;g.cgst+=it.cgst;g.sgst+=it.sgst;g.igst+=it.igst;
  });
  const groupList=Object.values(groups).map(g=>Object.assign({},g,{taxable:r2(g.taxable),tax:r2(g.tax),cgst:r2(g.cgst),sgst:r2(g.sgst),igst:r2(g.igst)}));
  const taxable=r2(items.reduce((a,i)=>a+i.taxable,0)),cgst=r2(items.reduce((a,i)=>a+i.cgst,0)),sgst=r2(items.reduce((a,i)=>a+i.sgst,0)),igst=r2(items.reduce((a,i)=>a+i.igst,0));
  const taxTotal=r2(cgst+sgst+igst),raw=r2(taxable+taxTotal),grand=Math.round(raw),roundOff=r2(grand-raw);
  return{inter,shopCode,posCode,items,groupList,raw,grand,roundOff,
   gross:r2(items.reduce((a,i)=>a+i.qty*i.rate,0)),discount:r2(items.reduce((a,i)=>a+i.disc,0)),
   qty:r2(items.reduce((a,i)=>a+i.qty,0)),taxable,cgst,sgst,igst,taxTotal}
 },
 invoiceHTML(inv,shop,qr,tplId='tally'){
  inv=inv||{};shop=shop||{};tplId=tplId||'tally';const c=this._calc(inv,shop),s=shop;
  const clean=v=>String(v===undefined||v===null?'':v).replace(/^\s+|\s+$/g,'');
  const fmtDate=v=>{const x=clean(v);if(!x)return'';return /^\d{4}-\d{2}-\d{2}/.test(x)?this._date(x.slice(0,10)):x};
  const N=v=>this._n(v), pct=v=>String(Math.round((+v||0)*100)/100);
  const panOf=g=>{const m=clean(g).toUpperCase().match(/^\d{2}([A-Z]{5}\d{4}[A-Z])[0-9A-Z]Z[0-9A-Z]$/);return m?m[1]:''};
  const stInfo=(code,extra)=>{
   const cc=this._stateCode(code)||'',nm=cc?(IN_STATE_NAMES[cc]||''):'',ex=clean(extra),exNm=ex&&!/^\d+$/.test(ex)?ex:'',name=nm||exNm;
   if(name&&cc)return 'State Name: '+name+', Code: '+cc;
   if(cc)return 'State Code: '+cc;
   if(name)return 'State Name: '+name;
   return '';
  };
  const shopCode=this._stateCode(s.stateCode||s.state)||this._gstState(s.gstin);
  const shopStateExtra=clean(s.state);
  const shopState=stInfo(shopCode,shopStateExtra);
  const shopStateName=shopCode?(IN_STATE_NAMES[shopCode]||(!/^\d+$/.test(shopStateExtra)?shopStateExtra:'')):(!/^\d+$/.test(shopStateExtra)?shopStateExtra:'');
  const sameC=inv.sameConsignee!==false;
  const buyerCode=this._stateCode(inv.pos||inv.state)||this._gstState(inv.gstin);
  const buyerState=stInfo(buyerCode,inv.state);
  const shipCode=sameC?buyerCode:(this._stateCode(inv.shipState)||this._gstState(inv.consigneeGstin));
  const shipState=stInfo(shipCode,inv.shipState);
  const sellerName=clean(s.name),sellerAddr=clean(s.addr),sellerPhone=clean(s.phone),sellerGstin=clean(s.gstin),sellerEmail=clean(s.email);
  const shopLogo=clean(s.logo);
  const sellerDetails=`${sellerName?`<div class="shopname">${esc(sellerName)}</div>`:''}${sellerAddr?`<div class="addr">${this._nl(sellerAddr)}</div>`:''}${sellerPhone?`<div><b>Phone:</b> ${esc(sellerPhone)}</div>`:''}${sellerGstin?`<div><b>GSTIN/UIN:</b> ${esc(sellerGstin)}</div>`:''}${shopState?`<div>${esc(shopState)}</div>`:''}${sellerEmail?`<div><b>E-Mail:</b> ${esc(sellerEmail)}</div>`:''}`;
  const sellerHtml=`<div class="sub seller"><div class="cap">Seller</div><div class="seller-body">${shopLogo?`<img class="seller-logo" src="${esc(shopLogo)}" alt="">`:''}<div class="seller-main">${sellerDetails}</div></div></div>`;
  const partyBlock=(cap,name,addr,gstin,state,phone)=>`<div class="sub"><div class="cap">${cap}</div>${name?`<div class="pname">${esc(name)}</div>`:''}${addr?`<div class="addr">${this._nl(addr)}</div>`:''}${gstin?`<div><b>GSTIN/UIN:</b> ${esc(gstin)}</div>`:''}${state?`<div>${esc(state)}</div>`:''}${phone?`<div><b>Phone:</b> ${esc(phone)}</div>`:''}</div>`;
  const shipName=sameC?clean(inv.party):clean(inv.consignee),shipAddr=sameC?clean(inv.addr):clean(inv.shipAddr),shipGstin=sameC?clean(inv.gstin):clean(inv.consigneeGstin);
  const consigneeHtml=partyBlock('Consignee (Ship to)',shipName,shipAddr,shipGstin,shipState,'');
  const buyerHtml=partyBlock('Buyer (Bill to)',clean(inv.party),clean(inv.addr),clean(inv.gstin),buyerState,clean(inv.phone));
  const invNo=clean(inv.no),dated=fmtDate(inv.date);
  const deliveryNote=clean(inv.deliveryNote||inv.deliveryNoteNo);
  const payTerms=clean(inv.pay||inv.mode||inv.paymentTerms||inv.paymentMode);
  const refNo=clean(inv.referenceNo||inv.refNo||inv.reference),refDate=fmtDate(inv.referenceDate||inv.refDate);
  const refVal=[refNo,refDate].filter(Boolean).join(' & ');
  const otherRefs=clean(inv.otherReferences||inv.otherRef||inv.otherRefs);
  const orderNo=clean(inv.orderNo||inv.buyerOrderNo||inv.poNo),orderDate=fmtDate(inv.orderDate||inv.buyerOrderDate||inv.poDate);
  const dispatchDoc=clean(inv.dispatchDocNo||inv.dispatchNo||inv.dispatchDoc),deliveryNoteDate=fmtDate(inv.deliveryNoteDate);
  const dispatchedThrough=clean(inv.dispatchedThrough||inv.dispatch||inv.transport||inv.transporter),destination=clean(inv.destination);
  const metaPairs=[
   [['Invoice No.',invNo],['Dated',dated]],
   [['Delivery Note',deliveryNote],['Mode/Terms of Payment',payTerms]],
   [['Reference No. & Date',refVal],['Other References',otherRefs]],
   [["Buyer's Order No.",orderNo],['Dated',orderDate]],
   [['Dispatch Doc No.',dispatchDoc],['Delivery Note Date',deliveryNoteDate]],
   [['Dispatched through',dispatchedThrough],['Destination',destination]]
  ];
  const metaHtml=metaPairs.map(pair=>{
   const cells=pair.map(([l,v])=>({l,v:clean(v)}));
   if(!cells.some(x=>x.v))return'';
   return '<tr>'+cells.map(x=>x.v?`<td><span class="mk">${esc(x.l)}</span><span class="mv">${esc(x.v)}</span></td>`:'<td></td>').join('')+'</tr>';
  }).join('');
  const savedTerms=clean(s.terms||inv.terms);
  const deliveryTerms=clean(inv.deliveryTerms||s.deliveryTerms||inv.note)||((savedTerms&&!/jurisdiction/i.test(savedTerms))?savedTerms:'');
  const fullTop=`<div class="top"><div class="top-left">${sellerHtml}${consigneeHtml}${buyerHtml}</div><div class="top-right"><table class="meta-grid"><tbody>${metaHtml}</tbody></table>${deliveryTerms?`<div class="termsdel"><div class="cap">Terms of Delivery</div><div>${this._nl(deliveryTerms)}</div></div>`:''}</div></div>`;
  const compactTop=`<div class="top compact"><div class="compact-left">${sellerName?`<b>${esc(sellerName)}</b>`:''}${sellerGstin?`<div><b>GSTIN/UIN:</b> ${esc(sellerGstin)}</div>`:''}</div><div class="compact-right">${invNo?`<div><b>Invoice No.:</b> ${esc(invNo)}</div>`:''}${dated?`<div><b>Dated:</b> ${esc(dated)}</div>`:''}</div></div>`;
  const numRows=(v)=>{const x=+v||0;return this._n(x)};
  const itemRows=c.items.map((i,k)=>{
   const qs=numRows(i.qty),rs=numRows(i.rate),as=numRows(i.amount);
   const html=`<tr class="itemrow"><td class="c">${k+1}</td><td class="desc">${esc(i.name)}</td><td class="c">${esc(i.hsn)}</td><td class="r">${qs}</td><td class="r">${rs}</td><td class="c">${esc(i.unit)}</td><td class="r">${as}</td></tr>`;
   const lines=Math.max(hdLines(i.name,44),hdLines(i.hsn,9),hdLines(qs,7),hdLines(rs,10),hdLines(i.unit,5),hdLines(as,12),1);
   return{html,h:2.05+lines*2.72};
  });
  const taxRows=[];
  if(c.taxTotal>0){
   if(c.inter){const gs=c.groupList.filter(g=>+g.gst>0);taxRows.push(`<tr class="taxrow"><td colspan="6" class="r">IGST${gs.length===1?' @ '+pct(gs[0].gst)+'%':''}</td><td class="r">${N(c.igst)}</td></tr>`)}
   else{const gs=c.groupList.filter(g=>+g.gst>0),one=gs.every(g=>+g.gst===+gs[0].gst),rl=gs.length&&one?' @ '+pct(gs[0].gst/2)+'%':'';taxRows.push(`<tr class="taxrow"><td colspan="6" class="r">CGST${rl}</td><td class="r">${N(c.cgst)}</td></tr>`);taxRows.push(`<tr class="taxrow"><td colspan="6" class="r">SGST/UTGST${rl}</td><td class="r">${N(c.sgst)}</td></tr>`)}
  }
  taxRows.push(`<tr class="taxrow"><td colspan="6" class="r">Round Off</td><td class="r">${N(c.roundOff)}</td></tr>`);
  const taxRowsHtml=taxRows.join('');
  const totalRowHtml=`<tr class="totalrow"><td colspan="3" class="r">Total</td><td class="r">${numRows(c.qty)}</td><td colspan="2"></td><td class="r">${N(c.grand)}</td></tr>`;
  const hsnHead=c.inter
   ?`<tr><th>HSN/SAC</th><th class="r">Taxable Value</th><th class="r">IGST Rate</th><th class="r">IGST Amount</th><th class="r">Total Tax Amount</th></tr>`
   :`<tr><th>HSN/SAC</th><th class="r">Taxable Value</th><th class="r">CGST Rate</th><th class="r">CGST Amount</th><th class="r">SGST/UTGST Rate</th><th class="r">SGST/UTGST Amount</th><th class="r">Total Tax Amount</th></tr>`;
  const hsnRows=c.groupList.map(g=>c.inter
   ?`<tr><td>${esc(g.hsn)}</td><td class="r">${N(g.taxable)}</td><td class="r">${pct(g.gst)}%</td><td class="r">${N(g.igst)}</td><td class="r">${N(g.tax)}</td></tr>`
   :`<tr><td>${esc(g.hsn)}</td><td class="r">${N(g.taxable)}</td><td class="r">${pct(g.gst/2)}%</td><td class="r">${N(g.cgst)}</td><td class="r">${pct(g.gst/2)}%</td><td class="r">${N(g.sgst)}</td><td class="r">${N(g.tax)}</td></tr>`).join('')||`<tr><td colspan="${c.inter?5:7}" class="c"></td></tr>`;
  const hsnTotal=c.inter
   ?`<tr class="totalrow"><td>Total</td><td class="r">${N(c.taxable)}</td><td></td><td class="r">${N(c.igst)}</td><td class="r">${N(c.taxTotal)}</td></tr>`
   :`<tr class="totalrow"><td>Total</td><td class="r">${N(c.taxable)}</td><td></td><td class="r">${N(c.cgst)}</td><td></td><td class="r">${N(c.sgst)}</td><td class="r">${N(c.taxTotal)}</td></tr>`;
  const wordsHtml=`<div class="words"><div class="wtext"><div class="cap">Amount Chargeable (in words)</div><b>${esc(rupeesInWords(c.grand))}</b></div><div class="eoe">E. & O.E</div></div>`;
  const hsnHtml=`<div class="hsnsec"><div class="cap">HSN / SAC Tax Summary</div><table class="hsntable"><thead>${hsnHead}</thead><tbody>${hsnRows}${hsnTotal}</tbody></table></div><div class="taxwords"><span class="cap">Tax Amount (in words)</span><b>${esc(rupeesInWords(c.taxTotal))}</b></div>`;
  const upiId=clean(inv.upiId||s.upiId),upiImg=qr||clean(s.upiQr);
  const upiHtml=(upiId||qr||clean(s.upiQr))?`<div class="upiwrap"><div class="cap">UPI QR</div>${qr?`<div class="qrsvg">${qr}</div>`:(clean(s.upiQr)?`<img class="upiqr-img" src="${esc(s.upiQr)}" alt="UPI QR">`:'')}${upiId?`<div class="upiid">${esc(upiId)}${c.grand?' • '+esc(this._amt(c.grand)):''}</div>`:''}</div>`:'';
  const bankFields=[['Bank Name',clean(inv.bankName||s.bankName)],['A/c No.',clean(inv.bankAcc||s.bankAcc)],['IFSC Code',clean(inv.bankIfsc||s.bankIfsc)],['Branch',clean(inv.bankBranch||s.bankBranch)]].filter(x=>x[1]);
  const bankHtml=bankFields.length?`<div class="bank"><div class="cap">Company's Bank Details</div>${bankFields.map(([l,v])=>`<div><b>${esc(l)}:</b> ${esc(v)}</div>`).join('')}</div>`:'';
  const pan=clean(s.pan||inv.pan)||panOf(s.gstin);
  const panHtml=pan?`<div class="panline"><b>Company's PAN:</b> ${esc(pan)}</div>`:'';
  const decl=clean(s.declaration||inv.declaration)||'We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.';
  const signHtml=`<div class="sign"><div class="for">${sellerName?'for '+esc(sellerName):''}</div><div class="signspace"></div><div class="sig">Authorised Signatory</div></div>`;
  const bottomHtml=`<div class="bottom"><div class="bot-left">${panHtml}<div class="declaration"><div class="cap">Declaration</div><div>${this._nl(decl)}</div></div>${bankHtml}</div><div class="bot-right"><div class="payrow">${upiHtml}${signHtml}</div></div></div>`;
  let juris='';const jraw=clean(inv.jurisdiction||s.jurisdiction);
  if(jraw)juris=/jurisdiction/i.test(jraw)?jraw:('Subject to '+jraw+' Jurisdiction');
  else if(savedTerms&&/jurisdiction/i.test(savedTerms))juris=savedTerms;
  else if(shopStateName)juris='Subject to '+shopStateName+' Jurisdiction';
  const belowHtml=`<div class="inv-below">${juris?`<div class="juris">${this._nl(juris)}</div>`:''}<div class="cgen">This is a Computer Generated Invoice</div></div>`;
  /* Estimate A4 heights in millimetres so printing and on-screen preview use the same page breaks. */
  function hdLines(text,cols){return String(text||'').split(/\r?\n/).reduce((n,l)=>n+Math.max(1,Math.ceil(String(l).length/cols)),0)}
  const PX=0.264583,subLine=8.3*1.2*PX,subCap=6.8*1.08*PX+0.35,subPad=2+0.13,pnameH=8.8*1.18*PX+0.25,shopNameH=10.8*1.15*PX+0.35;
  const sellerOtherLines=(sellerAddr?hdLines(sellerAddr,44):0)+(sellerPhone?hdLines('Phone: '+sellerPhone,44):0)+(sellerGstin?hdLines('GSTIN/UIN: '+sellerGstin,44):0)+(shopState?hdLines(shopState,44):0)+(sellerEmail?hdLines('E-Mail: '+sellerEmail,44):0);
  const sellerBodyH=Math.max(shopLogo?12:0,(sellerName?shopNameH:0)+sellerOtherLines*subLine);
  const sellerH=subCap+sellerBodyH+subPad;
  const partyH=(name,addr,gstin,state,phone)=>{
   const rest=(addr?hdLines(addr,44):0)+(gstin?hdLines('GSTIN/UIN: '+gstin,44):0)+(state?hdLines(state,44):0)+(phone?hdLines('Phone: '+phone,44):0);
   return subCap+(name?pnameH:0)+rest*subLine+subPad;
  };
  const leftH=sellerH+partyH(shipName,shipAddr,shipGstin,shipState,'')+partyH(clean(inv.party),clean(inv.addr),clean(inv.gstin),buyerState,clean(inv.phone));
  const metaCellPad=2.05,mkH=6.8*1.12*PX+0.2,mvLine=8*1.2*PX;
  const metaRowH=v=>metaCellPad+mkH+Math.max(1,hdLines(v,32))*mvLine;
  const metaRowsH=metaPairs.reduce((sum,pair)=>{
   const cells=pair.map(([l,v])=>({l,v:clean(v)}));
   if(!cells.some(x=>x.v))return sum;
   return sum+Math.max(...cells.map(x=>x.v?metaRowH(x.v):metaCellPad));
  },0);
  const termsH=deliveryTerms?(subCap+hdLines(deliveryTerms,55)*subLine+2.4+0.3):0;
  const rightH=metaRowsH+termsH;
  const topH=Math.max(leftH,rightH,8)+0.3;
  const compactLeft=(sellerName?hdLines(sellerName,35):0)+(sellerGstin?hdLines('GSTIN/UIN: '+sellerGstin,35):0);
  const compactRight=(invNo?hdLines('Invoice No.: '+invNo,35):0)+(dated?hdLines('Dated: '+dated,35):0);
  const compactH=Math.max(1,compactLeft,compactRight)*subLine+2.4+0.3;
  const titleH=14.5*1.15*PX+1.2+0.2,thH=4.15;
  const wordsH=2.8+subCap+Math.max(1,hdLines(rupeesInWords(c.grand),100))*8.3*1.22*PX;
  const hsnHeadH=1.5+6.8*1.2*PX+0.1,hsnRowH=1.5+7.5*1.18*PX+0.12;
  const hsnH=1.1+subCap+0.4+hsnHeadH+(Math.max(1,c.groupList.length)+1)*hsnRowH;
  const taxWordsH=2.2+subCap+8.3*1.2*PX;
  const declLines=hdLines(decl,62);
  const botLine=8.3*1.25*PX;
  const leftBottomH=2.4+(pan?botLine+0.8:0)+(subCap+0.3+declLines*botLine+0.9)+(bankFields.length?subCap+bankFields.length*botLine:0);
  const qrPresent=!!qr||!!clean(s.upiQr),hasUpi=!!(upiId||qrPresent);
  const upiH=hasUpi?(subCap+(qrPresent?22:0)+(upiId?2.75:0)):0;
  const signH=(sellerName?hdLines('for '+sellerName,28):0)*8.6*1.2*PX+14+8.2*1.2*PX;
  const rightBottomH=2.4+Math.max(upiH,signH);
  const bottomH=Math.max(leftBottomH,rightBottomH)+0.3;
  const belowH=1+(juris?hdLines(juris,95)*2.6:0)+2.6+0.4;
  const endH=(taxRows.length+1)*4.75+wordsH+hsnH+taxWordsH+bottomH+belowH+2.5;
  const margin=(typeof docMarginMm==='function')?docMarginMm('A4'):12;
  const usable=297-2*Math.max(0,Math.min(40,+margin||0));
  const firstAvail=Math.max(25,usable-titleH-topH-thH-2);
  const contAvail=Math.max(25,usable-titleH-compactH-thH-2);
  const chunks=[];let idx=0,pno=0;
  while(idx<itemRows.length){
   const isFirst=pno===0,avail=isFirst?firstAvail:contAvail;
   let remH=0;for(let j=idx;j<itemRows.length;j++)remH+=itemRows[j].h;
   if(remH+endH<=avail){chunks.push({rows:itemRows.slice(idx),first:isFirst,last:true});idx=itemRows.length}
   else if(itemRows.length-idx===1){chunks.push({rows:[itemRows[idx]],first:isFirst,last:true});idx++}
   else{
    let h=0,taken=0;
    for(let j=idx;j<itemRows.length-1;j++){if(h+itemRows[j].h<=avail){h+=itemRows[j].h;taken++}else break}
    if(taken===0)taken=1;
    chunks.push({rows:itemRows.slice(idx,idx+taken),first:isFirst,last:false});idx+=taken;
   }
   pno++;
  }
  if(!chunks.length)chunks.push({rows:[],first:true,last:true});
  const colgroup='<colgroup><col style="width:6%"><col style="width:38%"><col style="width:13%"><col style="width:11%"><col style="width:12%"><col style="width:7%"><col style="width:13%"></colgroup>';
  const itemsHead='<thead><tr><th class="c">Sl No.</th><th>Description of Goods</th><th class="c">HSN/SAC</th><th class="r">Quantity</th><th class="r">Rate</th><th class="c">per</th><th class="r">Amount</th></tr></thead>';
  const title='<div class="inv-title"><h1>Tax Invoice</h1></div>';
  const css=(typeof docPrintCss==='function')?docPrintCss('A4'):'';
  const pages=chunks.map(ch=>{
   const rowsH=ch.rows.reduce((a,r)=>a+r.h,0),topUsed=ch.first?topH:compactH,endUsed=ch.last?endH:0;
   const fillH=Math.max(0,usable-titleH-topUsed-thH-rowsH-endUsed-1);
   const filler=fillH>1?`<tr class="fillrow">${Array.from({length:7},()=>`<td style="height:${fillH.toFixed(1)}mm"></td>`).join('')}</tr>`:'';
   const table=`<table class="inv-items">${colgroup}${itemsHead}<tbody>${ch.rows.map(r=>r.html).join('')}${ch.last?taxRowsHtml:''}${filler}${ch.last?totalRowHtml:''}</tbody></table>`;
   return `<div class="page inv-page">${title}<div class="inv-box">${ch.first?fullTop:compactTop}${table}${ch.last?`${wordsHtml}${hsnHtml}${bottomHtml}`:''}</div>${ch.last?belowHtml:''}</div>`;
  }).join('');
  return `<!doctype html><html lang="en" data-tpl="${esc(tplId)}"><head><meta charset="utf-8"><title>${esc(invNo?'Tax Invoice '+invNo:'Tax Invoice')}</title><style>${A4_CSS}${INV_CSS}${css}</style></head><body>${pages}</body></html>`;
 },
 /* Tally-style A4 quotation. Shares the invoice page CSS, totals, state and
    rupees-in-words helpers; the QR SVG is generated by the caller. */
 quotationHTML(q,shop,qr,tplId='tally'){
  q=q||{};shop=shop||{};tplId=tplId||'tally';const c=this._calc(q,shop),s=shop;
  const shopState=this._stateLabel(c.shopCode,s.state||'');
  const posState=this._stateLabel(c.posCode||c.shopCode,s.state||'');
  const pct=v=>String(Math.round((+v||0)*100)/100);
  const items=c.items,gross=c.gross,disc=c.discount;
  const rows=items.map((i,k)=>`<tr><td class="c">${k+1}</td><td><b>${esc(i.name)}</b></td><td class="c">${esc(i.hsn||'—')}</td><td class="r">${this._n(i.qty)}</td><td class="r">${this._n(i.rate)}</td><td class="r">${i.discPct?pct(i.discPct)+'%':'—'}</td><td class="r">${i.gst?pct(i.gst)+'%':'—'}</td><td class="r"><b>${this._n(i.amount)}</b></td></tr>`).join('')||`<tr><td colspan="8" class="c">No items</td></tr>`;
  const upiId=q.upiId||s.upiId||'';
  const upiBlock=upiId?`<div class="upiwrap"><div class="cap">UPI / Scan to Pay</div>${qr?`<div class="qrsvg">${qr}</div>`:''}<div class="upiid">${esc(upiId)}${c.grand?' • '+this._amt(c.grand):''}</div></div>`:'';
  const bank=[['Bank',q.bankName||s.bankName||'—'],['A/c No.',q.bankAcc||s.bankAcc||'—'],['IFSC',q.bankIfsc||s.bankIfsc||'—'],['Branch',q.bankBranch||s.bankBranch||'—']];
  const terms=q.terms||s.terms||'Prices are valid till the date mentioned above. Taxes as applicable.';
  const note=q.note?`<div class="cap qnote">Notes</div><div>${this._nl(q.note)}</div>`:'';
  const logo=s.logo?`<img class="shoplogo" src="${esc(s.logo)}" alt="">`:'';
  const meta=[['Quotation No.',q.no||'—'],['Date',this._date(q.date)],['Valid Till',this._date(q.valid)],['Place of Supply',posState]];
  return`<!doctype html><html lang="en" data-tpl="${esc(tplId)}"><head><meta charset="utf-8"><title>${esc(q.no?'Quotation '+q.no:'Quotation')}</title><style>${A4_CSS}${A4_QUOTE_CSS}${docPrintCss('A4')}</style></head><body><div class="page">
 <div class="box two"><div class="cell">${logo}<div class="shopname">${esc(s.name||'My Shop')}</div><div>${this._nl(s.addr)}</div><div>GSTIN: <b>${esc(s.gstin||'—')}</b></div><div>State: ${esc(shopState)}</div><div>${s.phone?'Phone: '+esc(s.phone):''}${s.phone&&s.email?' · ':''}${s.email?'Email: '+esc(s.email):''}</div></div><div class="cell"><div class="qhead"><h1>QUOTATION</h1><p>Price Estimate • Not a Tax Invoice</p></div><table class="meta">${meta.map(([k,v])=>`<tr><td class="mk">${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')}</table></div></div>
 <div class="box two"><div class="cell"><div class="cap">Quotation For</div><b>${esc(q.party||'—')}</b><div>${this._nl(q.addr)}</div>${q.gstin?'<div>GSTIN: '+esc(q.gstin)+'</div>':''}${q.phone?'<div>Mobile: '+esc(q.phone)+'</div>':''}<div>Place of Supply: ${esc(posState)}</div></div><div class="cell"><div class="cap">Validity</div><div>Quotation Date: <b>${esc(this._date(q.date))}</b></div><div>Valid Till: <b>${esc(this._date(q.valid))}</b></div><div>Payment Terms: As per agreed terms.</div><div>This is an estimate, not a tax invoice.</div></div></div>
 <table class="items"><thead><tr><th class="c">Sl</th><th>Item / Description</th><th>HSN/SAC</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Disc %</th><th class="r">GST %</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table>
 <div class="box words"><span>Amount in Words</span><b>${esc(rupeesInWords(c.grand))}</b></div>
 <div class="box two"><div class="cell"><div class="cap">Terms &amp; Conditions</div><div>${this._nl(terms)}</div>${note}<div class="cap" style="margin-top:5px">Bank Details</div>${bank.map(([k,v])=>`<div>${esc(k)}: <b>${esc(v)}</b></div>`).join('')}${upiBlock}</div><div class="cell"><div class="cap">Quotation Summary</div><table class="meta totals"><tr><td class="mk">Subtotal</td><td class="r">${this._n(gross)}</td></tr>${disc?`<tr><td class="mk">Discount</td><td class="r">-${this._n(disc)}</td></tr>`:''}<tr><td class="mk">Taxable Value</td><td class="r">${this._n(c.taxable)}</td></tr><tr><td class="mk">GST</td><td class="r">${this._n(c.taxTotal)}</td></tr>${c.roundOff?`<tr><td class="mk">Round Off</td><td class="r">${this._n(c.roundOff)}</td></tr>`:''}<tr class="totalrow"><td class="mk">Grand Total</td><td class="r">${this._n(c.grand)}</td></tr></table><div class="sign" style="margin-top:4mm"><div class="for">for ${esc(s.name||'My Shop')}</div><div class="signspace"></div><div class="sig">Authorised Signatory</div></div></div></div>
 <div class="last">Thank you for your business • This is a Computer Generated Quotation</div>
 </div></body></html>`;
 },
 async invoiceDemo(){
  const s=(typeof DB!=='undefined'&&DB.d&&DB.d.set)||{};
  const shop={name:s.name||'Shree Ganesh Traders',addr:s.addr||'12, Ring Road, Ahmedabad, Gujarat 380001',gstin:s.gstin||'24ABCDE1234F1Z5',stateCode:s.stateCode||this._stateCode(s.gstin)||'24',state:s.state||'Gujarat',phone:s.phone||'+91 98765 43210',email:s.email||'accounts@shreeganesh.example',bankName:s.bankName||'State Bank of India',bankAcc:s.bankAcc||'32123456789',bankIfsc:s.bankIfsc||'SBIN0001234',bankBranch:s.bankBranch||'Ring Road, Ahmedabad',upiId:s.upiId||'shreeganesh@upi',terms:s.terms||'Goods once sold will not be taken back. Subject to Ahmedabad jurisdiction.',declaration:'We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.'};
  const inv={no:'INV-0001',date:dsDateISO(),party:'Ramesh Patel',addr:'45, Ashram Road, Ahmedabad, Gujarat 380009',gstin:'24AAAPR1234B1Z2',pos:'24',pay:'Credit',terms:'Payment due within 15 days.',items:[{name:'Basmati Rice 5kg',hsn:'1006',qty:2,rate:500,unit:'PCS',gst:5},{name:'Sunflower Oil 1L',hsn:'1512',qty:3,rate:180,unit:'PCS',gst:12},{name:'Detergent Powder 1kg',hsn:'3402',qty:4,rate:120,unit:'PCS',gst:18}]};
  const w=window.open('','_blank');
  if(!w)return toast('Allow pop-ups to open the demo invoice');
  w.document.write('<p style="font:14px Arial;padding:20px">Preparing demo invoice…</p>');
  let qr='';
  try{if(shop.upiId&&typeof Barcode!=='undefined'&&Barcode.qrSvg){const t=this._calc(inv,shop).grand;const uri='upi://pay?pa='+encodeURIComponent(shop.upiId)+'&pn='+encodeURIComponent(shop.name)+'&am='+(+t||0).toFixed(2)+'&cu=INR&tn='+encodeURIComponent('Invoice '+inv.no);qr=await Barcode.qrSvg(uri)}}catch(e){}
  const html=this.invoiceHTML(inv,shop,qr);
  w.document.open();w.document.write(html);w.document.close();w.focus();
  setTimeout(()=>{try{w.print()}catch(e){}},500)
 }
};

/* ---------- builder refresh ---------- */
function dsShop(){const s=DB.d.set||{};return Object.assign({},s,{stateCode:Doc._stateCode(s.stateCode||s.state||'')||Doc._gstState(s.gstin)})}
function dsInvTotals(d){return Doc._calc(d||{},dsShop())}
function dsTotalsBox(kind){const d=dsState(kind);if(!d)return'';
 if(kind==='inv'){const t=dsInvTotals(d);return`<span>Taxable <b>${inr(t.taxable)}</b></span><span>Tax <b>${inr(t.taxTotal)}</b></span><span class="tt">Total <b>${inr(t.grand)}</b></span>`}
 if(kind==='quo'){const t=dsInvTotals(d);return`<span>Subtotal <b>${inr(t.gross)}</b></span><span>GST <b>${inr(t.taxTotal)}</b></span><span class="tt">Total <b>${inr(t.grand)}</b></span>`}
 if(kind==='cn'){const t=dsCreditTotals(d.items);return`<span>Taxable <b>${inr(t.taxable)}</b></span><span>Tax <b>${inr(t.tax)}</b></span><span class="tt">Credit <b>${inr(t.total)}</b></span>`}
 const t=dsChallanTotals(d.items);return`<span>Quantity <b>${t.qty}</b></span><span class="tt">Value <b>${inr(t.total)}</b></span>`}
function dsUpdateAmounts(kind){const d=dsState(kind);if(!d)return;(d.items||[]).forEach((i,k)=>{const el=$('#dsAmt-'+k);if(el)el.textContent=inr(kind==='cn'?dsCreditLine(i).amount:dsLine(i).amount)});const box=$('#dsTotals');if(box)box.innerHTML=dsTotalsBox(kind)}
function dsSet(kind,field,val){const d=dsState(kind);if(!d)return;d[field]=val;dsUpdateAmounts(kind);dsPreviewSoon()}
function dsItemSet(kind,i,field,val){const d=dsState(kind),it=d&&d.items&&d.items[i];if(!it)return;
 if((kind==='inv'||kind==='quo')&&field==='gst'){it.gst=+val||0;it.cgst=it.gst/2;it.sgst=it.gst/2;it.igst=0}
 else it[field]=(field==='name'||field==='hsn'||field==='unit')?val:(+val||0);
 dsUpdateAmounts(kind);dsPreviewSoon()}
function dsCreditQty(i,val){const it=DS.cn&&DS.cn.items&&DS.cn.items[i];if(!it)return;it.qty=Math.max(0,Math.min(+it.max||0,+val||0));dsUpdateAmounts('cn');dsPreview()}
function dsCreditManualSet(i,field,val){const it=DS.cn&&DS.cn.items&&DS.cn.items[i];if(!it)return;if(field==='name'||field==='hsn')it[field]=val;else if(field==='gst'){it.gst=+val||0;it.cgst=it.gst/2;it.sgst=it.gst/2;it.igst=0}else it[field]=+val||0;dsUpdateAmounts('cn');dsPreviewSoon();if(field==='name')dsSuggestShow('cn',i)}
function dsCreditManualAdd(){if(!DS.cn)return;DS.cn.items=DS.cn.items||[];DS.cn.items.push({name:'',hsn:'',qty:1,rate:0,gst:0,cgst:0,sgst:0,igst:0});const k=DS.cn.items.length-1,w=$('#dsCnRows');if(w)w.insertAdjacentHTML('beforeend',dsCreditManualRowHtml(DS.cn.items[k],k));dsUpdateAmounts('cn');dsPreviewSoon();dsFocusRow('cn',k,'qty')}
function dsCreditManualDel(i){if(!DS.cn||!DS.cn.items)return;DS.cn.items.splice(i,1);if(!DS.cn.items.length&&!DS.cn.billId)DS.cn.items.push({name:'',hsn:'',qty:1,rate:0,gst:0,cgst:0,sgst:0,igst:0});render()}
function dsCreditParty(id){const d=DS.cn;if(!d)return;const c=(DB.d.custs||[]).find(x=>x.id===id);d.custId=c?c.id:'';if(c){d.party=c.name||d.party;d.phone=c.phone||'';d.gstin=c.gstin||'';d.addr=c.addr||''}render()}
function dsItemAdd(kind){const d=dsState(kind);if(!d)return;if(kind==='cn')return toast('Credit note items come from the original bill');d.items.push(kind==='chal'?{name:'',hsn:'',qty:1,unit:'PCS',rate:0}:dsBlankItem());render()}
function dsItemDel(kind,i){const d=dsState(kind);if(!d)return;d.items.splice(i,1);if(!d.items.length)d.items.push(kind==='chal'?{name:'',hsn:'',qty:1,unit:'PCS',rate:0}:dsBlankItem());render()}

/* ---------- STEP 3B: live iframe preview + clean print ---------- */
let dsPrevTimer=0;
function dsPreviewSoon(){const k=dsCur();if(k!=='inv'&&k!=='quo'){dsPreview();return}clearTimeout(dsPrevTimer);dsPrevTimer=setTimeout(()=>dsPreview(),300)}
function dsFitPreview(){const f=$('#dsPreview');if(!f||f.tagName!=='IFRAME')return;const wrap=f.parentElement;if(!wrap)return;
 const avail=Math.max(120,wrap.clientWidth-2),sc=Math.max(.2,Math.min(1,avail/794)),h=+f.dataset.h||1123;
 f.style.width='794px';f.style.height=h+'px';f.style.transform='scale('+sc+')';f.style.transformOrigin='top left';
 wrap.style.height=Math.round(h*sc)+'px'}
async function dsInvHtmlFull(d,shop){const s=shop||dsShop(),upi=d.upiId||s.upiId||'';let qr='';
 if(upi){try{const c=Doc._calc(d,s),uri='upi://pay?pa='+encodeURIComponent(upi)+'&pn='+encodeURIComponent(d.upiName||s.name||'Payee')+'&am='+(+c.grand||0).toFixed(2)+'&cu=INR&tn='+encodeURIComponent('Invoice '+(d.no||''));if(typeof Barcode!=='undefined'&&Barcode.qrSvg)qr=await Barcode.qrSvg(uri)}catch(e){}}
 return Doc.invoiceHTML(d,s,qr)}
async function dsQuoteHtmlFull(d,shop){const s=shop||dsShop(),upi=d.upiId||s.upiId||'';let qr='';
 if(upi){try{const c=Doc._calc(d,s),uri='upi://pay?pa='+encodeURIComponent(upi)+'&pn='+encodeURIComponent(d.upiName||s.name||'Payee')+'&am='+(+c.grand||0).toFixed(2)+'&cu=INR&tn='+encodeURIComponent('Quotation '+(d.no||''));if(typeof Barcode!=='undefined'&&Barcode.qrSvg)qr=await Barcode.qrSvg(uri)}catch(e){}}
 return Doc.quotationHTML(d,s,qr)}
async function dsPreview(){const kind=dsCur(),el=$('#dsPreview');if(!el)return;const d=dsState(kind);if(!d)return;
 const my=++DS.qrToken;
 if(el.tagName==='IFRAME'){
  const fast=kind==='chal'||kind==='cn';
  if(fast&&el.dataset.dsReady==='1'&&el.dataset.dsKind===kind&&el.contentDocument&&el.contentDocument.body){
   el.contentDocument.body.innerHTML=dsHtmlFor(kind,d);
   try{el.dataset.h=String(Math.max(1123,el.contentDocument.documentElement.scrollHeight||0))}catch(e){el.dataset.h='1123'}
   dsFitPreview();return}
  const html=dsPreviewPad((kind==='inv'||kind==='quo')?(kind==='inv'?await dsInvHtmlFull(d):await dsQuoteHtmlFull(d)):await dsA4PreviewDoc(dsHtmlFor(kind,d)));if(my!==DS.qrToken||!el.isConnected)return;
  el.dataset.dsKind=kind;el.dataset.dsReady='0';
  el.onload=()=>{el.dataset.dsReady='1';try{const h=el.contentDocument&&el.contentDocument.documentElement?el.contentDocument.documentElement.scrollHeight:0;el.dataset.h=String(Math.max(1123,+h||0))}catch(e){el.dataset.h='1123'}dsFitPreview();if(typeof requestAnimationFrame==='function')requestAnimationFrame(()=>{try{dsFitPreview()}catch(e){}})};
  dsFitPreview();el.srcdoc=html;dsFitPreview();return}
 el.innerHTML=dsHtmlFor(kind,d);
 if(kind==='inv'&&d.upiId){const slot=el.querySelector('[data-dsqr]');if(slot){const svg=await Barcode.qrSvg(dsUpiUri(d)).catch(()=>'');if(my===DS.qrToken&&slot.isConnected)slot.innerHTML=svg}}}
function dsPrintHtml(html){const f=document.createElement('iframe');f.setAttribute('aria-hidden','true');
 f.style.cssText='position:fixed;left:-10000px;top:0;width:210mm;height:297mm;border:0;opacity:0;pointer-events:none';
 document.body.appendChild(f);
 f.onload=()=>{setTimeout(()=>{try{f.contentWindow.focus();f.contentWindow.print()}catch(e){toast('Print is not available in this browser')}setTimeout(()=>{try{f.remove()}catch(e){}},60000)},150)};
 f.srcdoc=html}
let dsRsTimer=0;
window.addEventListener('resize',()=>{clearTimeout(dsRsTimer);dsRsTimer=setTimeout(()=>{const f=$('#dsPreview');if(f&&f.tagName==='IFRAME')dsFitPreview()},150)});
AFTER.a4templates=()=>dsPreview();
AFTER.challan=()=>dsPreview();
AFTER.creditnote=()=>dsPreview();

/* ---------- form fragments ---------- */
function dsField(label,val,handler,type='text',attrs=''){return`<div><label class="lb">${label}</label><input type="${type}" value="${esc(val)}" oninput="${handler}" ${attrs}></div>`}
function dsFull(label,val,handler,type='text'){return`<div class="full"><label class="lb">${label}</label><input type="${type}" value="${esc(val)}" oninput="${handler}"></div>`}
function dsArea(label,val,handler,placeholder=''){return`<div class="full"><label class="lb">${label}</label><textarea rows="3" placeholder="${esc(placeholder)}" oninput="${handler}">${esc(val)}</textarea></div>`}
function dsItemEditor(kind){const d=dsState(kind);
 if(kind==='cn')return dsCreditItems(d);
 if(kind==='chal')return dsFastItemEditor('chal','Challan Items');
 const rows=(d.items||[]).map((i,k)=>{const l=dsLine(i);return`<div class="ds-item-row"><input value="${esc(i.name)}" placeholder="Item name" oninput="dsItemSet('${kind}',${k},'name',this.value)"><input value="${esc(i.hsn)}" placeholder="HSN/SAC" oninput="dsItemSet('${kind}',${k},'hsn',this.value)"><input type="number" inputmode="decimal" value="${i.qty}" oninput="dsItemSet('${kind}',${k},'qty',this.value)"><input type="number" inputmode="decimal" value="${i.rate}" oninput="dsItemSet('${kind}',${k},'rate',this.value)"><input type="number" inputmode="decimal" value="${i.disc||''}" placeholder="0" oninput="dsItemSet('${kind}',${k},'disc',this.value)"><input type="number" inputmode="decimal" value="${i.cgst||''}" placeholder="0" oninput="dsItemSet('${kind}',${k},'cgst',this.value)"><input type="number" inputmode="decimal" value="${i.sgst||''}" placeholder="0" oninput="dsItemSet('${kind}',${k},'sgst',this.value)"><input type="number" inputmode="decimal" value="${i.igst||''}" placeholder="0" oninput="dsItemSet('${kind}',${k},'igst',this.value)"><b class="ds-line-amt" id="dsAmt-${k}">${inr(l.amount)}</b><button class="ds-del" onclick="dsItemDel('${kind}',${k})" aria-label="Remove">${I('x',14)}</button></div>`}).join('');
 return`<div class="ds-items"><div class="ds-items-head"><b>Items &amp; Tax</b><button class="btn o sm" onclick="dsItemAdd('${kind}')">${I('plus',14)} Add item</button></div><div class="ds-items-scroll"><div class="ds-item-row ds-item-head"><span>Item</span><span>HSN/SAC</span><span>Qty</span><span>Rate</span><span>Disc ₹</span><span>CGST %</span><span>SGST %</span><span>IGST %</span><span>Amount</span><span></span></div>${rows}</div></div>`}
function dsCreditManualRowHtml(i,k){const l=dsCreditLine(i);return`<div class="ds-cn-card">
 <div class="ds-cn-top">
  <input id="dsIt-cn-name-${k}" class="ds-cn-name" value="${esc(i.name)}" placeholder="Credit description" oninput="dsCreditManualSet(${k},'name',this.value)">
  <input id="dsIt-cn-hsn-${k}" class="ds-cn-hsn" value="${esc(i.hsn)}" placeholder="HSN/SAC" inputmode="numeric" oninput="dsCreditManualSet(${k},'hsn',this.value)">
  <button class="ds-del" onclick="dsCreditManualDel(${k})" aria-label="Remove">${I('x',14)}</button>
 </div>
 <div class="ds-cn-grid">
  <label><span>Qty</span><input id="dsIt-cn-qty-${k}" type="number" inputmode="decimal" min="0" value="${i.qty||''}" placeholder="0" oninput="dsCreditManualSet(${k},'qty',this.value)"></label>
  <label><span>Rate</span><input id="dsIt-cn-rate-${k}" type="number" inputmode="decimal" min="0" value="${i.rate||''}" placeholder="0" oninput="dsCreditManualSet(${k},'rate',this.value)"></label>
  <label><span>GST %</span><input id="dsIt-cn-gst-${k}" type="number" inputmode="decimal" min="0" value="${i.gst||''}" placeholder="0" oninput="dsCreditManualSet(${k},'gst',this.value)"></label>
  <label><span>Amount</span><b class="ds-cn-amt" id="dsAmt-${k}">${inr(l.amount)}</b></label>
 </div>
</div>`}
function dsCreditItems(d){if(!d.billId){const rows=(d.items||[]).map((i,k)=>dsCreditManualRowHtml(i,k)).join('');
 return`<div class="ds-items ds-fast-items"><div class="ds-items-head"><b>Credit items</b><span class="ds-items-tools"><button type="button" class="ds-scan-mini" title="Scan barcode" aria-label="Scan barcode" onclick="dsScanAdd('cn')">${I('scan',16)}</button><button class="btn o sm" onclick="dsCreditManualAdd()">${I('plus',14)} Add item</button></span></div><div id="dsCnRows">${rows}</div></div>`}
 const rows=(d.items||[]).map((i,k)=>{const l=dsCreditLine(i);return`<div class="ds-cn-card">
  <div class="ds-cn-top"><div class="ds-cn-title"><b>${esc(i.name)}</b><small>Max ${i.max} available</small></div><button class="ds-del" onclick="dsCreditManualDel(${k})" aria-label="Remove">${I('x',14)}</button></div>
  <div class="ds-cn-grid">
   <label><span>Credit Qty</span><input type="number" inputmode="decimal" min="0" max="${i.max}" value="${i.qty||''}" placeholder="0" oninput="dsCreditQty(${k},this.value)"></label>
   <label><span>Rate</span><b class="ds-cn-amt">${inr(i.rate)}</b></label>
   <label><span>GST %</span><b class="ds-cn-amt">${i.gst||0}%</b></label>
   <label><span>Amount</span><b class="ds-cn-amt" id="dsAmt-${k}">${inr(l.amount)}</b></label>
  </div>
 </div>`}).join('');
 return`<div class="ds-items ds-fast-items"><div class="ds-items-head"><b>Credit items from bill</b><small>Enter credit quantity</small></div><div id="dsCnRows">${rows||'<div class="emptybox">No items in this bill.</div>'}</div></div>`}

/* ---------- A4 studio: tax invoice tab ---------- */
function dsStateOptions(cur){const code=Doc._stateCode(cur||'');return'<option value="">Select state…</option>'+Object.keys(IN_STATE_NAMES).map(c=>`<option value="${c}" ${c===code?'selected':''}>${esc(IN_STATE_NAMES[c])} (${c})</option>`).join('')}
function dsInvState(v){const d=DS.inv;if(!d)return;d.pos=v;d.state=IN_STATE_NAMES[v]||'';dsUpdateAmounts('inv');dsPreviewSoon()}
function dsInvSame(v){const d=DS.inv;if(!d)return;d.sameConsignee=!!v;render()}
function dsInvRowHtml(i,k){const l=dsLine(i);return`<div class="ds-fast-row">
 <div class="ds-fast-main">
  <input id="dsItName-${k}" class="ds-fast-name" value="${esc(i.name)}" placeholder="Item name or search product" oninput="dsInvProdPick(${k},this.value)" onkeydown="dsInvKey(event,${k},'name')">
  <b class="ds-fast-amt" id="dsAmt-${k}">${inr(l.amount)}</b>
  <div class="ds-fast-btns"><button title="Duplicate item" aria-label="Duplicate item" onclick="dsInvItemDup(${k})">${I('copy',14)}</button><button class="del" title="Remove item" aria-label="Remove item" onclick="dsInvDelRow(${k})">${I('x',14)}</button></div>
 </div>
 <div class="ds-fast-fields">
  <label><span>HSN</span><input id="dsItHsn-${k}" inputmode="numeric" value="${esc(i.hsn)}" placeholder="HSN" oninput="dsItemSet('inv',${k},'hsn',this.value)" onkeydown="dsInvKey(event,${k},'hsn')"></label>
  <label><span>Qty</span><input id="dsItQty-${k}" type="number" inputmode="decimal" value="${i.qty}" placeholder="Qty" oninput="dsItemSet('inv',${k},'qty',this.value)" onkeydown="dsInvKey(event,${k},'qty')"></label>
  <label><span>Rate</span><input id="dsItRate-${k}" type="number" inputmode="decimal" value="${i.rate}" placeholder="Rate" oninput="dsItemSet('inv',${k},'rate',this.value)" onkeydown="dsInvKey(event,${k},'rate')"></label>
  <label><span>Disc %</span><input id="dsItDisc-${k}" type="number" inputmode="decimal" value="${i.discPct||''}" placeholder="0" oninput="dsItemSet('inv',${k},'discPct',this.value)" onkeydown="dsInvKey(event,${k},'disc')"></label>
  <label><span>GST %</span><input id="dsItGst-${k}" type="number" inputmode="decimal" value="${i.gst||''}" placeholder="0" oninput="dsItemSet('inv',${k},'gst',this.value)" onkeydown="dsInvKey(event,${k},'gst')"></label>
 </div>
</div>`}
function dsInvRowsHtml(){return ((DS.inv&&DS.inv.items)||[]).map((i,k)=>dsInvRowHtml(i,k)).join('')}
function dsInvPaintRows(){const w=$('#dsInvRows');if(w)w.innerHTML=dsInvRowsHtml();dsUpdateAmounts('inv');dsPreviewSoon()}
function dsInvFocus(k,field){const map={name:'dsItName',hsn:'dsItHsn',qty:'dsItQty',rate:'dsItRate',disc:'dsItDisc',gst:'dsItGst'},e=$('#'+(map[field]||map.name)+'-'+k);if(!e)return;try{e.focus({preventScroll:true});if(e.select&&e.type==='number')e.select()}catch(x){try{e.focus()}catch(y){}}}
function dsInvAddRow(){const d=DS.inv;if(!d)return;d.items.push(dsBlankItem());const k=d.items.length-1,w=$('#dsInvRows');if(w)w.insertAdjacentHTML('beforeend',dsInvRowHtml(d.items[k],k));dsUpdateAmounts('inv');dsPreviewSoon();dsFocusRow('inv',k,'qty')}
function dsInvDelRow(i){const d=DS.inv;if(!d)return;d.items.splice(i,1);if(!d.items.length)d.items.push(dsBlankItem());dsInvPaintRows()}
function dsInvItemDup(i){const d=DS.inv;if(!d||!d.items||!d.items[i])return;d.items.splice(i+1,0,dsInvItem(JSON.parse(JSON.stringify(d.items[i]))));dsInvPaintRows();dsInvFocus(i+1,'name')}
function dsInvKey(e,k,field){if(!e||e.key!=='Enter')return;e.preventDefault();const order=['name','hsn','qty','rate','disc','gst'],at=order.indexOf(field);if(at<0)return;if(at<order.length-1){dsInvFocus(k,order[at+1]);return}if(k===(((DS.inv&&DS.inv.items)||[]).length-1))dsInvAddRow();else dsInvFocus(k+1,'name')}
/* STEP 14F: compact item suggestions, scan-to-add and smooth row add */
function dsSuggestClose(){const e=$('#dsSuggest');if(e)e.remove()}
function dsSuggestInput(kind,k){return kind==='inv'?$('#dsItName-'+k):$('#'+dsFastId(kind,'name',k))}
function dsSuggestShow(kind,k){const input=dsSuggestInput(kind,k);if(!input)return;
 const q=String(input.value||'').trim().toLowerCase(),box=$('#dsSuggest');
 if(!q){dsSuggestClose();return}
 const prods=(DB.d.prods||[]).filter(p=>String(p.name||'').toLowerCase().includes(q)).slice(0,5);
 if(!prods.length||(kind!=='cn'&&prods.some(p=>String(p.name||'').toLowerCase()===q))){dsSuggestClose();return}
 let el=box;if(!el){el=document.createElement('div');el.id='dsSuggest';el.className='ds-suggest';document.body.appendChild(el)}
 el.innerHTML=prods.map((p,i)=>`<button type="button" class="ds-sug-row" data-si="${i}"><span>${esc(p.name)}</span><small>${inr(p.price)}${p.stock!==undefined?' • Stock '+p.stock:''}</small></button>`).join('');
 const r=input.getBoundingClientRect(),w=Math.max(180,Math.min(r.width||220,window.innerWidth-16));
 el.style.width=w+'px';el.style.left=Math.max(8,Math.min(r.left,window.innerWidth-w-8))+'px';el.style.top=(r.bottom+4)+'px';el.style.maxHeight=Math.max(90,Math.min(220,window.innerHeight-r.bottom-12))+'px';
 el.querySelectorAll('.ds-sug-row').forEach((b,i)=>b.onclick=()=>{dsSuggestClose();dsSuggestFill(kind,k,prods[i])})}
function dsSuggestSync(kind,k,it){const set=(id,v)=>{const e=$('#'+id);if(e)e.value=v===undefined||v===null?'':v};
 if(kind==='inv'){set('dsItName-'+k,it.name);set('dsItHsn-'+k,it.hsn);set('dsItRate-'+k,it.rate);set('dsItGst-'+k,it.gst||'')}
 else if(kind==='cn'){set(dsFastId('cn','name',k),it.name);set(dsFastId('cn','hsn',k),it.hsn);set(dsFastId('cn','qty',k),it.qty);set(dsFastId('cn','rate',k),it.rate);set(dsFastId('cn','gst',k),it.gst||'')}
 else{set(dsFastId(kind,'name',k),it.name);set(dsFastId(kind,'hsn',k),it.hsn);set(dsFastId(kind,'rate',k),it.rate);if(kind==='quo')set(dsFastId(kind,'gst',k),it.gst||'');if(kind==='chal')set(dsFastId(kind,'unit',k),it.unit||'PCS')}}
function dsSuggestFill(kind,k,p){const d=dsState(kind),it=d&&d.items&&d.items[k];if(!it)return;
 it.name=p.name||'';if(p.hsn)it.hsn=p.hsn;if(p.price!==undefined)it.rate=+p.price||0;
 if(kind==='inv'||kind==='quo'||kind==='cn'){const g=+p.gst||0;it.gst=g;it.cgst=g/2;it.sgst=g/2;it.igst=0}
 if(kind==='chal'&&p.unit)it.unit=p.unit;
 dsSuggestSync(kind,k,it);dsUpdateAmounts(kind);dsPreviewSoon();dsFocusRow(kind,k,'qty')}
function dsFocusRow(kind,k,field){const e=kind==='inv'?$('#'+({name:'dsItName-',hsn:'dsItHsn-',qty:'dsItQty-',rate:'dsItRate-',disc:'dsItDisc-',gst:'dsItGst-'}[field]||'dsItQty-')+k):$('#'+dsFastId(kind,field,k));if(!e)return;
 const row=e.closest&&(e.closest('.ds-fast-row')||e.closest('.ds-cn-card'));if(row&&row.scrollIntoView){try{row.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(x){}}
 try{e.focus({preventScroll:true})}catch(x){try{e.focus()}catch(y){}}}
function dsItemBlank(i){return !!i&&!String(i.name||'').trim()&&!String(i.hsn||'').trim()&&(!(+i.qty)||+i.qty===1)&&!(+i.rate)}
function dsScanAdd(kind){if(typeof mxScan!=='function')return toast('Scanner not available');
 mxScan({onResult:code=>{const c=String(code||'').trim().toLowerCase(),p=(DB.d.prods||[]).find(x=>String(x.bc||'').trim().toLowerCase()===c);
  if(!p){toast('Item not found');return}
  if(typeof mxScanCleanup==='function')mxScanCleanup(true);closeAll();dsScanProduct(kind,p)}})}
function dsScanProduct(kind,p){const d=dsState(kind);if(!d)return;d.items=d.items||[];let k=d.items.length-1,reuse=k>=0&&dsItemBlank(d.items[k]);
 if(!reuse){d.items.push(kind==='chal'?{name:'',hsn:'',qty:1,unit:'PCS',rate:0}:kind==='cn'?{name:'',hsn:'',qty:1,rate:0,gst:0,cgst:0,sgst:0,igst:0}:dsBlankItem());k=d.items.length-1;
  if(kind==='inv'){const w=$('#dsInvRows');if(w)w.insertAdjacentHTML('beforeend',dsInvRowHtml(d.items[k],k))}
  else if(kind==='cn'){const w=$('#dsCnRows');if(w)w.insertAdjacentHTML('beforeend',dsCreditManualRowHtml(d.items[k],k))}
  else{const w=$('#dsFastRows-'+kind);if(w)w.insertAdjacentHTML('beforeend',dsFastRowHtml(kind,d.items[k],k))}}
 dsSuggestFill(kind,k,p)}
document.addEventListener('click',e=>{const s=$('#dsSuggest');if(s&&!s.contains(e.target)&&!(e.target.closest&&(e.target.closest('.ds-fast-name')||e.target.closest('.ds-cn-name'))))dsSuggestClose()},true);
window.addEventListener('scroll',e=>{const s=$('#dsSuggest');if(s&&e.target&&s.contains(e.target))return;dsSuggestClose()},true);window.addEventListener('resize',dsSuggestClose);
/* STEP 11: shared compact item rows for Quotation and Challan (Step 10 component). */
function dsFastId(kind,field,k){return 'dsIt-'+kind+'-'+field+'-'+k}
function dsFastFocus(kind,k,field){const e=$('#'+dsFastId(kind,field,k));if(!e)return;try{e.focus({preventScroll:true});if(e.select&&e.type==='number')e.select()}catch(x){try{e.focus()}catch(y){}}}
function dsFastRowHtml(kind,i,k){const chal=kind==='chal',l=dsLine(i),f=field=>{let raw=field[0]==='unit'?(i.unit||'PCS'):i[field[0]];if((field[0]==='discPct'||field[0]==='gst')&&!raw)raw='';return`<label><span>${field[1]}</span><input id="${dsFastId(kind,field[0],k)}" ${field[2]||''} value="${esc(raw!==undefined&&raw!==null?raw:'')}" placeholder="${field[1]}" oninput="dsItemSet('${kind}',${k},'${field[0]}',this.value)" onkeydown="dsFastKey('${kind}',event,${k},'${field[0]}')"></label>`};
 const fields=chal
  ?f(['hsn','HSN','inputmode="numeric"'])+f(['qty','Qty','type="number" inputmode="decimal"'])+f(['unit','Unit'])+f(['rate','Rate','type="number" inputmode="decimal"'])
  :f(['hsn','HSN','inputmode="numeric"'])+f(['qty','Qty','type="number" inputmode="decimal"'])+f(['rate','Rate','type="number" inputmode="decimal"'])+f(['discPct','Disc %','type="number" inputmode="decimal"'])+f(['gst','GST %','type="number" inputmode="decimal"']);
 return`<div class="ds-fast-row${chal?' chal':''}">
  <div class="ds-fast-main">
   <input id="${dsFastId(kind,'name',k)}" class="ds-fast-name" value="${esc(i.name)}" placeholder="Item name or search product" oninput="dsFastProdPick('${kind}',${k},this.value)" onkeydown="dsFastKey('${kind}',event,${k},'name')">
   <b class="ds-fast-amt" id="dsAmt-${k}">${inr(chal?dsNum((+i.qty||0)*(+i.rate||0)):l.amount)}</b>
   <div class="ds-fast-btns"><button title="Duplicate item" aria-label="Duplicate item" onclick="dsFastDup('${kind}',${k})">${I('copy',14)}</button><button class="del" title="Remove item" aria-label="Remove item" onclick="dsFastDel('${kind}',${k})">${I('x',14)}</button></div>
  </div>
  <div class="ds-fast-fields${chal?' chal':''}">${fields}</div>
 </div>`}
function dsFastRowsHtml(kind){const d=dsState(kind);return ((d&&d.items)||[]).map((i,k)=>dsFastRowHtml(kind,i,k)).join('')}
function dsFastPaint(kind){const w=$('#dsFastRows-'+kind);if(w)w.innerHTML=dsFastRowsHtml(kind);dsUpdateAmounts(kind);dsPreviewSoon()}
function dsFastAdd(kind){const d=dsState(kind);if(!d)return;d.items.push(kind==='chal'?{name:'',hsn:'',qty:1,unit:'PCS',rate:0}:dsBlankItem());const k=d.items.length-1,w=$('#dsFastRows-'+kind);if(w)w.insertAdjacentHTML('beforeend',dsFastRowHtml(kind,d.items[k],k));dsUpdateAmounts(kind);dsPreviewSoon();dsFocusRow(kind,k,'qty')}
function dsFastDel(kind,i){const d=dsState(kind);if(!d)return;d.items.splice(i,1);if(!d.items.length)d.items.push(kind==='chal'?{name:'',hsn:'',qty:1,unit:'PCS',rate:0}:dsBlankItem());dsFastPaint(kind)}
function dsFastDup(kind,i){const d=dsState(kind);if(!d||!d.items||!d.items[i])return;const copy=JSON.parse(JSON.stringify(d.items[i]));d.items.splice(i+1,0,kind==='chal'?{name:copy.name||'',hsn:copy.hsn||'',qty:+copy.qty||1,unit:copy.unit||'PCS',rate:+copy.rate||0}:dsInvItem(copy));dsFastPaint(kind);dsFastFocus(kind,i+1,'name')}
function dsFastKey(kind,e,k,field){if(!e||e.key!=='Enter')return;e.preventDefault();const order=kind==='chal'?['name','hsn','qty','unit','rate']:['name','hsn','qty','rate','discPct','gst'],at=order.indexOf(field);if(at<0)return;if(at<order.length-1){dsFastFocus(kind,k,order[at+1]);return}const d=dsState(kind);if(k===(((d&&d.items)||[]).length-1))dsFastAdd(kind);else dsFastFocus(kind,k+1,'name')}
function dsFastProdPick(kind,k,val){const d=dsState(kind),it=d&&d.items&&d.items[k];if(!it)return;it.name=val;const name=String(val||'').trim().toLowerCase();
 if(name){const p=(DB.d.prods||[]).find(x=>String(x.name||'').toLowerCase()===name);
  if(p){if(p.hsn)it.hsn=p.hsn;if(p.price!==undefined)it.rate=+p.price||0;const g=+p.gst||0;if(kind==='quo'){it.gst=g;it.cgst=g/2;it.sgst=g/2;it.igst=0}
   const set=(f,v)=>{const e=$('#'+dsFastId(kind,f,k));if(e)e.value=v};set('hsn',it.hsn);set('rate',it.rate);if(kind==='quo')set('gst',it.gst)}}
 dsUpdateAmounts(kind);dsPreviewSoon();dsSuggestShow(kind,k)}
function dsFastItemEditor(kind,title){
 return`<div class="ds-items ds-fast-items"><div class="ds-items-head"><b>${title}</b><span class="ds-items-tools"><button type="button" class="ds-scan-mini" title="Scan barcode" aria-label="Scan barcode" onclick="dsScanAdd('${kind}')">${I('scan',16)}</button><button class="btn o sm" onclick="dsFastAdd('${kind}')">${I('plus',14)} Add item</button></span></div><div id="dsFastRows-${kind}">${dsFastRowsHtml(kind)}</div></div>`}
function dsInvProdPick(k,val){const d=DS.inv,it=d&&d.items&&d.items[k];if(!it)return;it.name=val;const name=String(val||'').trim().toLowerCase();
 if(name){const p=(DB.d.prods||[]).find(x=>String(x.name||'').toLowerCase()===name);
  if(p){if(p.hsn)it.hsn=p.hsn;if(p.price!==undefined)it.rate=+p.price||0;const g=+p.gst||0;it.gst=g;it.cgst=g/2;it.sgst=g/2;it.igst=0;
   const set=(id,v)=>{const e=$('#'+id+'-'+k);if(e)e.value=v};set('dsItHsn',it.hsn);set('dsItRate',it.rate);set('dsItGst',it.gst)}}
 dsUpdateAmounts('inv');dsPreviewSoon();dsSuggestShow('inv',k)}
function dsInvPartyPick(val){const d=DS.inv;if(!d)return;d.party=val;const name=String(val||'').trim().toLowerCase();
 if(!name){dsPreviewSoon();return}
 const c=(DB.d.custs||[]).find(x=>String(x.name||'').toLowerCase()===name);if(!c){dsPreviewSoon();return}
 let phone=c.phone||'',gstin=c.gstin||'',addr=c.addr||c.address||'',state=c.state||c.pos||'';
 if(!gstin||!addr||!state){const prev=(StudioStore.all()||[]).slice().sort((a,b)=>(b.updated||b.t||0)-(a.updated||a.t||0)).find(x=>{
  if(phone&&x.phone)return String(x.phone).replace(/\D/g,'')===String(phone).replace(/\D/g,'');
  return String(x.party||'').toLowerCase()===name});
  if(prev){gstin=gstin||prev.gstin||'';addr=addr||prev.addr||'';state=state||prev.pos||prev.state||'';phone=phone||prev.phone||''}}
 if(phone)d.phone=phone;if(gstin)d.gstin=gstin;if(addr)d.addr=addr;
 const code=Doc._stateCode(state)||Doc._gstState(gstin);if(code){d.pos=code;d.state=IN_STATE_NAMES[code]||d.state||''}
 const set=(id,v)=>{const e=$('#'+id);if(e)e.value=v};set('dsPartyPhone',d.phone||'');set('dsPartyGstin',d.gstin||'');set('dsPartyAddr',d.addr||'');
 const sel=$('#dsPartyState');if(sel&&code)sel.value=code;dsUpdateAmounts('inv');dsPreviewSoon()}
function dsInvItemEditor(d){
 return`<div class="ds-items ds-fast-items"><div class="ds-items-head"><b>Items &amp; GST</b><span class="ds-items-tools"><button type="button" class="ds-scan-mini" title="Scan barcode" aria-label="Scan barcode" onclick="dsScanAdd('inv')">${I('scan',16)}</button><button class="btn o sm" onclick="dsInvAddRow()">${I('plus',14)} Add item</button></span></div><div id="dsInvRows">${(d.items||[]).map((i,k)=>dsInvRowHtml(i,k)).join('')}</div></div>`}

function dsBankSheet(){const s=DB.d.set||{},f=(id,l,v)=>`<div class="full"><label class="lb">${l}</label><input id="${id}" value="${esc(v||'')}"></div>`;
 openSheet(`<h3>Bank details</h3><p class="muted" style="font-size:12.5px;margin:0 0 10px">Saved in Settings and printed on every A4 invoice.</p>
  <div class="fg">${f('dsBkName','Bank name',s.bankName)}${f('dsBkAcc','A/c No.',s.bankAcc)}${f('dsBkIfsc','IFSC',s.bankIfsc)}${f('dsBkBranch','Branch',s.bankBranch)}${f('dsBkUpi','UPI ID',s.upiId)}</div>
  <div class="acts"><button class="btn b w" onclick="dsBankSave()">${I('check',17)} Save bank details</button></div>`)}

function dsBankSave(){const s=DB.d.set||{},g=id=>{const e=$('#'+id);return e?String(e.value).trim():''};
 s.bankName=g('dsBkName');s.bankAcc=g('dsBkAcc');s.bankIfsc=g('dsBkIfsc');s.bankBranch=g('dsBkBranch');s.upiId=g('dsBkUpi');
 if(DS.inv){DS.inv.bankName=s.bankName;DS.inv.bankAcc=s.bankAcc;DS.inv.bankIfsc=s.bankIfsc;DS.inv.bankBranch=s.bankBranch;DS.inv.upiId=s.upiId}
 if(DS.quo){DS.quo.bankName=s.bankName;DS.quo.bankAcc=s.bankAcc;DS.quo.bankIfsc=s.bankIfsc;DS.quo.bankBranch=s.bankBranch;DS.quo.upiId=s.upiId}
 DB.save();closeAll();render();toast('Bank details saved')}

function dsInvoiceTab(){const d=DS.inv,same=d.sameConsignee!==false;
 const bankLine=[d.bankName,d.bankAcc?'A/c '+d.bankAcc:'',d.upiId?'UPI '+d.upiId:''].filter(Boolean).join(' • ')||'Not set yet';
 return`<div class="ds-studio"><div class="ds-form panel card ds-inv-form">
  <div class="ds-form-head"><div><h3>${d.id?'Edit':'New'} Tax Invoice</h3><p class="muted">GST invoice with bank details and UPI QR</p></div><span class="pill ${d.id?'ok':'low'}">${d.paid?'Paid':d.id?'Saved':'Draft'}</span></div>
  <div class="fg">
   <div><label class="lb">Party Name</label><input id="dsPartyName" list="dsCustList" value="${esc(d.party)}" placeholder="Type or pick a saved customer" oninput="dsInvPartyPick(this.value)"></div>
   <div><label class="lb">GSTIN</label><input id="dsPartyGstin" value="${esc(d.gstin)}" oninput="dsSet('inv','gstin',this.value)"></div>
   <div><label class="lb">Mobile</label><input id="dsPartyPhone" type="tel" inputmode="numeric" value="${esc(d.phone)}" oninput="dsSet('inv','phone',this.value)"></div>
   <div><label class="lb">State / State code</label><select id="dsPartyState" onchange="dsInvState(this.value)">${dsStateOptions(d.pos||d.state)}</select></div>
   ${dsField('Invoice No.',d.no,"dsSet('inv','no',this.value)")}
   ${dsField('Invoice Date',d.date,"dsSet('inv','date',this.value)",'date')}
   <div><label class="lb">Payment Mode</label><select onchange="dsSet('inv','pay',this.value)">${['Cash','UPI','Card','Credit','Bank'].map(p=>`<option ${d.pay===p?'selected':''}>${p}</option>`).join('')}</select></div>
   <div class="full"><label class="lb">Billing Address</label><textarea id="dsPartyAddr" rows="3" placeholder="Party address" oninput="dsSet('inv','addr',this.value)">${esc(d.addr)}</textarea></div>
   <datalist id="dsCustList">${(DB.d.custs||[]).map(c=>`<option value="${esc(c.name)}">${esc(c.phone||'')}</option>`).join('')}</datalist>
   <div class="full ds-check"><label><input type="checkbox" ${same?'checked':''} onchange="dsInvSame(this.checked)"> Consignee same as buyer</label></div>
   ${same?'':`${dsField('Consignee Name',d.consignee,"dsSet('inv','consignee',this.value)")}${dsField('Consignee GSTIN',d.consigneeGstin,"dsSet('inv','consigneeGstin',this.value)")}<div><label class="lb">Consignee State</label><select onchange="dsSet('inv','shipState',this.value)">${dsStateOptions(d.shipState)}</select></div>${dsArea('Shipping Address',d.shipAddr,"dsSet('inv','shipAddr',this.value)",'Delivery address')}`}
  </div>
  ${dsInvItemEditor(d)}
  <div class="ds-bankline"><div><b>Bank details</b><small>${esc(bankLine)}</small></div><button class="btn o sm" onclick="dsBankSheet()">${I('sliders',14)} Edit bank details</button></div>
  <div class="fg">${dsArea('Terms / Note',d.note,"dsSet('inv','note',this.value)",'Optional terms printed on the invoice')}</div>
  <div class="ds-actions"><div class="ds-actions-grid"><button class="btn o" onclick="dsPrint('inv')">${I('printer',17)} Print</button><button class="btn o" onclick="dsPrint('inv',null,1)">${I('down',17)} Download PDF</button></div><button class="btn o" onclick="dsReset('inv')">New invoice</button></div>
  <div class="ds-fast-bar doc-sticky-bar" id="dsFastBar"><div class="ds-fast-totals doc-sticky-totals" id="dsTotals">${dsTotalsBox('inv')}</div><button class="btn b ds-fast-save" onclick="dsSave('inv')">${I('check',16)} Save</button></div>
 </div><div class="ds-preview panel card"><div class="ds-preview-head"><b>A4 Preview</b><span class="pill">A4 • 210 × 297 mm</span></div><div class="a4-live ds-a4-wrap"><iframe id="dsPreview" class="ds-a4-frame" title="Tax invoice preview"></iframe></div></div></div>
 ${dsInvRegister()}<div class="ds-fast-gap doc-sticky-gap" aria-hidden="true"></div>`}

/* ---------- A4 studio: quotation tab ---------- */
const DS_QSTATUS={draft:['Draft','low'],sent:['Sent',''],accepted:['Accepted','ok'],rejected:['Rejected','bad'],expired:['Expired','bad']};
function dsQuoteStatus(q){if(!q)return'draft';const st=String(q.status||'').toLowerCase();
 if(st==='accepted')return'accepted';
 if(st==='rejected')return'rejected';
 if(q.valid&&dsDateT(q.valid)<dsDateT(dsDateISO()))return'expired';
 if(st==='sent')return'sent';
 if(q.converted)return'accepted';
 return'draft'}
function dsQuoteStatusMeta(q){const k=dsQuoteStatus(q);return{key:k,label:DS_QSTATUS[k][0],cls:DS_QSTATUS[k][1]}}
function dsQuoteState(v){const d=DS.quo;if(!d)return;d.pos=v;d.state=IN_STATE_NAMES[v]||'';dsUpdateAmounts('quo');dsPreviewSoon()}
function dsQuoteItemDup(i){const d=DS.quo;if(!d||!d.items||!d.items[i])return;d.items.splice(i+1,0,dsInvItem(JSON.parse(JSON.stringify(d.items[i]))));render()}
function dsQuoteItemEditor(d){return dsFastItemEditor('quo','Quotation Items &amp; GST')}
function dsQuoteTab(){const d=DS.quo,meta=dsQuoteStatusMeta(d);
 const bankLine=[d.bankName,d.bankAcc?'A/c '+d.bankAcc:'',d.upiId?'UPI '+d.upiId:''].filter(Boolean).join(' • ')||'Not set yet';
 return`<div class="ds-studio"><div class="ds-form panel card">
  <div class="ds-form-head"><div><h3>${d.id?'Edit':'New'} Quotation</h3><p class="muted">Price quote with GST, validity and terms</p></div><span class="pill ${meta.cls}">${meta.label}</span></div>
  <div class="fg">
   ${dsField('Party Name',d.party,"dsSet('quo','party',this.value)")}
   ${dsField('GSTIN',d.gstin,"dsSet('quo','gstin',this.value)")}
   ${dsField('Mobile',d.phone,"dsSet('quo','phone',this.value)",'tel')}
   <div><label class="lb">State / Place of Supply</label><select onchange="dsQuoteState(this.value)">${dsStateOptions(d.pos||d.state)}</select></div>
   ${dsField('Quotation No.',d.no,"dsSet('quo','no',this.value)")}
   ${dsField('Quotation Date',d.date,"dsSet('quo','date',this.value)",'date')}
   ${dsField('Valid Till',d.valid,"dsSet('quo','valid',this.value)",'date')}
   <div><label class="lb">Status</label><select onchange="dsSet('quo','status',this.value)">${['draft','sent','accepted','rejected'].map(k=>`<option value="${k}" ${String(d.status||'draft').toLowerCase()===k?'selected':''}>${DS_QSTATUS[k][0]}</option>`).join('')}</select></div>
   ${dsArea('Party Address',d.addr,"dsSet('quo','addr',this.value)",'Party address')}
  </div>
  ${dsQuoteItemEditor(d)}
  <div class="ds-bankline"><div><b>Bank details</b><small>${esc(bankLine)}</small></div><button class="btn o sm" onclick="dsBankSheet()">${I('sliders',14)} Edit bank details</button></div>
  <div class="fg">${dsArea('Terms &amp; Conditions',d.terms,"dsSet('quo','terms',this.value)",'Payment terms, delivery time, validity…')}${dsArea('Notes',d.note,"dsSet('quo','note',this.value)",'Optional note printed on the quotation')}</div>
  <div class="ds-actions"><div class="ds-actions-grid"><button class="btn o" onclick="dsPrint('quo')">${I('printer',17)} Print</button><button class="btn o" onclick="dsPrint('quo',null,1)">${I('down',17)} Download PDF</button></div><button class="btn o" onclick="dsReset('quo')">New quotation</button>${d.id?`<button class="btn y" onclick="dsConvert('${d.id}')">${I('zap',17)} Convert to Tax Invoice</button>`:''}</div>
  <div class="ds-fast-bar doc-sticky-bar" id="dsFastBar"><div class="ds-fast-totals doc-sticky-totals" id="dsTotals">${dsTotalsBox('quo')}</div><button class="btn b ds-fast-save" onclick="dsSave('quo')">${I('check',16)} Save</button></div>
 </div><div class="ds-preview panel card"><div class="ds-preview-head"><b>A4 Preview</b><span class="pill">A4 • estimate</span></div><div class="a4-live ds-a4-wrap"><iframe id="dsPreview" class="ds-a4-frame" title="Quotation preview"></iframe></div></div></div>
 ${dsQuoteRegister()}<div class="ds-fast-gap doc-sticky-gap" aria-hidden="true"></div>`}

/* ---------- STEP 4: quotation manager (mx_studio_v1 quotes) ---------- */
function dsQuoteRows(){const arr=StudioStore.allQuotes().slice().sort((a,b)=>(b.updated||b.t||0)-(a.updated||a.t||0)),q=DS.q.trim().toLowerCase(),f=DS.qf||'all';
 const list=arr.filter(d=>{if(f!=='all'&&dsQuoteStatus(d)!==f)return false;return !q||[d.no,d.party,d.phone,d.date,d.valid].some(v=>String(v||'').toLowerCase().includes(q))});
 if(!list.length)return'<div class="emptybox">No quotations yet. Save one above.</div>';
 return list.map(d=>{const meta=dsQuoteStatusMeta(d),c=Doc._calc(d,dsShop()),amt=c.items.length?c.grand:(+d.total||0);
  return`<div class="doc-reg-row tap" onclick="dsOpen('quo','${d.id}')"><div class="doc-reg-main"><b>${esc(d.no||'—')}</b><small>${esc(d.party||'—')} • ${esc(dsDateF(dsDateT(d.date)))} • Valid till ${esc(dsDateF(dsDateT(d.valid)))}</small></div><div class="doc-reg-amt">${inr(amt)} <span class="pill ${meta.cls}" style="font-size:9.5px;padding:2px 6px;vertical-align:middle">${meta.label}</span></div><div class="doc-reg-acts" onclick="event.stopPropagation()"><button title="Open / edit" onclick="dsOpen('quo','${d.id}')">${I('file',15)}</button><button title="Print / PDF" onclick="dsPrint('quo','${d.id}')">${I('printer',15)}</button><button title="Duplicate" onclick="dsQuoteDup('${d.id}')">${I('copy',15)}</button><button class="conv" title="Convert to Tax Invoice" onclick="dsConvert('${d.id}')">${I('zap',15)}</button><button class="del" title="Delete" onclick="dsDel('quo','${d.id}')">${I('x',15)}</button></div></div>`}).join('')}
function dsQuoteRegister(){const arr=StudioStore.allQuotes();return`<div class="panel card ds-register"><div class="ds-reg-head ds-reg-head--stack"><div class="ds-reg-title"><h3>Quotations <small>${arr.length}</small></h3><p class="muted">Tap a quotation to open, edit or print again</p></div><div class="sf">${I('search',16)}<input placeholder="Search no. or party…" value="${esc(DS.q)}" oninput="DS.q=this.value;$('#dsQuoteRows').innerHTML=dsQuoteRows()"></div><div class="ds-reg-chips">${[['all','All statuses'],['draft','Draft'],['sent','Sent'],['accepted','Accepted'],['rejected','Rejected'],['expired','Expired']].map(x=>`<button type="button" class="${(DS.qf||'all')===x[0]?'on':''}" onclick="DS.qf='${x[0]}';$('#dsQuoteRows').innerHTML=dsQuoteRows();this.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===this))">${x[1]}</button>`).join('')}</div></div><div id="dsQuoteRows">${dsQuoteRows()}</div></div>`}
function dsQuoteDup(id){const d=StudioStore.getQuote(id);if(!d)return toast('Quotation not found');
 const c=JSON.parse(JSON.stringify(d));c.id=uid();c.no='QT-'+dsPad(StudioStore.quoteNext());c.date=dsDateISO();c.valid=dsAddDays(15);c.t=dsDateT(c.date);c.validT=dsDateT(c.valid);c.status='draft';c.converted=false;c.acceptedAt=0;c.updated=Date.now();
 StudioStore.upsertQuote(c);DS.quo=c;DS.tab='quote';go('quotation');render();toast('Duplicated as '+c.no)}

/* ---------- history registers ---------- */
function dsRegRows(kind){const arr=DocStore.load()[DS_KEYS[kind]]||[],q=DS.q.trim().toLowerCase();const list=arr.filter(d=>!q||[d.no,d.party,d.consignee,d.billNo,d.phone].some(v=>String(v||'').toLowerCase().includes(q)));
 if(!list.length)return`<div class="emptybox">No ${DS_TITLES[kind].toLowerCase()} yet.</div>`;
 return list.map(d=>{const name=d.party||d.consignee||'—',amt=kind==='chal'?dsChallanTotals(d.items).total:kind==='cn'?dsCreditTotals(d.items).total:dsTotals(d.items).total;
  return`<div class="doc-reg-row"><div class="doc-reg-main"><b>${esc(d.no||'—')}</b><small>${esc(name)} • ${d.t?fmtD(d.t):dsDateF(dsDateT(d.date))}${d.billNo?' • Bill #'+esc(d.billNo):''}${d.converted?' • converted':''}</small></div><div class="doc-reg-amt">${inr(amt)}</div><div class="doc-reg-acts"><button title="Open" onclick="dsOpen('${kind}','${d.id}')">${I('file',15)}</button><button title="Print / PDF" onclick="dsPrint('${kind}','${d.id}')">${I('printer',15)}</button>${kind==='quo'?`<button class="conv" title="Convert to invoice" onclick="dsConvert('${d.id}')">${I('zap',15)}</button>`:''}<button class="del" title="Delete" onclick="dsDel('${kind}','${d.id}')">${I('x',15)}</button></div></div>`}).join('')}
function dsRegister(kind){const arr=DocStore.load()[DS_KEYS[kind]]||[];return`<div class="panel card ds-register"><div class="ds-reg-head"><div><h3>${DS_TITLES[kind]} <small>${arr.length}</small></h3><p class="muted">Searchable history register</p></div><div class="sf">${I('search',16)}<input placeholder="Search no. or party…" value="${esc(DS.q)}" oninput="DS.q=this.value;$('#dsRegRows').innerHTML=dsRegRows('${kind}')"></div></div><div id="dsRegRows">${dsRegRows(kind)}</div></div>`}
function dsCreditRows(){const arr=(DocStore.load().credits||[]).slice().sort((a,b)=>(b.updated||b.t||0)-(a.updated||a.t||0)),q=DS.q.trim().toLowerCase(),f=DS.cnf||'all';
 const list=arr.filter(d=>(f==='all'||String(d.reason||'').toLowerCase()===f)&&(!q||[d.no,d.party,d.billNo,d.phone].some(v=>String(v||'').toLowerCase().includes(q))));
 return list.map(d=>{const amt=dsCreditTotals(d.items).total;return`<div class="doc-reg-row tap" onclick="dsOpen('cn','${d.id}')"><div class="doc-reg-main"><b>${esc(d.no||'—')}</b><small>${esc(d.party||'—')} • ${d.t?fmtD(d.t):dsDateF(dsDateT(d.date))}${d.billNo?' • Bill #'+esc(d.billNo):''} • ${esc(d.reason||'Credit')}</small></div><div class="doc-reg-amt">${inr(amt)}</div><div class="doc-reg-acts" onclick="event.stopPropagation()"><button title="Open / edit" onclick="dsOpen('cn','${d.id}')">${I('file',15)}</button><button title="Print" onclick="dsPrint('cn','${d.id}')">${I('printer',15)}</button><button title="Download PDF" onclick="dsPrint('cn','${d.id}',1)">${I('down',15)}</button><button class="del" title="Delete" onclick="dsDel('cn','${d.id}')">${I('x',15)}</button></div></div>`}).join('')||'<div class="emptybox">No credit notes found.</div>'}
function dsCreditRegister(){const arr=DocStore.load().credits||[];return`<div class="panel card ds-register"><div class="ds-reg-head ds-reg-head--stack"><div class="ds-reg-title"><h3>Credit Notes <small>${arr.length}</small></h3><p class="muted">Tap a credit note to open, reprint or download PDF</p></div><div class="sf">${I('search',16)}<input placeholder="Search no., party or bill…" value="${esc(DS.q)}" oninput="DS.q=this.value;$('#dsCnList').innerHTML=dsCreditRows()"></div><div class="ds-reg-chips">${[['all','All reasons'],['discount','Discount'],['rate difference','Rate difference'],['sales return','Sales return'],['damaged goods','Damaged goods'],['order cancelled','Order cancelled'],['other','Other']].map(x=>`<button type="button" class="${(DS.cnf||'all')===x[0]?'on':''}" onclick="DS.cnf='${x[0]}';$('#dsCnList').innerHTML=dsCreditRows();this.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===this))">${x[1]}</button>`).join('')}</div></div><div id="dsCnList">${dsCreditRows()}</div></div>`}

/* STEP 11: challan history with consignee, vehicle, e-way, qty, value and status. */
const DS_CSTATUS={draft:['Draft','low'],dispatched:['Dispatched',''],delivered:['Delivered','ok']};
function dsChallanStatus(c){const st=String((c&&c.status)||'draft').toLowerCase();return DS_CSTATUS[st]?st:'draft'}
function dsChallanRows(){const arr=(DocStore.load().challans||[]).slice().sort((a,b)=>(b.updated||b.t||0)-(a.updated||a.t||0)),q=DS.q.trim().toLowerCase(),f=DS.cf||'all';
 const list=arr.filter(d=>{if(f!=='all'&&dsChallanStatus(d)!==f)return false;return !q||[d.no,d.consignee,d.party,d.vehicle,d.eway,d.phone].some(v=>String(v||'').toLowerCase().includes(q))});
 if(!list.length)return'<div class="emptybox">No challans yet. Save one above.</div>';
 return list.map(d=>{const t=dsChallanTotals(d.items),meta=DS_CSTATUS[dsChallanStatus(d)];
  return`<div class="doc-reg-row tap" onclick="dsOpen('chal','${d.id}')"><div class="doc-reg-main"><b>${esc(d.no||'—')}</b><small>${esc(d.consignee||d.party||'—')} • ${esc(dsDateF(dsDateT(d.date)))}${d.vehicle?' • '+esc(d.vehicle):''}${d.eway?' • E-way '+esc(d.eway):''}</small><small>${t.qty} qty • ${inr(t.total)}</small></div><div class="doc-reg-amt">${inr(t.total)} <span class="pill ${meta[1]}" style="font-size:9.5px;padding:2px 6px;vertical-align:middle">${meta[0]}</span></div><div class="doc-reg-acts" onclick="event.stopPropagation()"><button title="Open / edit" onclick="dsOpen('chal','${d.id}')">${I('file',15)}</button><button title="Print / PDF" onclick="dsPrint('chal','${d.id}')">${I('printer',15)}</button><button title="Duplicate" onclick="dsChallanDup('${d.id}')">${I('copy',15)}</button><button class="conv" title="Convert to Tax Invoice" onclick="dsConvertChal('${d.id}')">${I('zap',15)}</button><button class="del" title="Delete" onclick="dsDel('chal','${d.id}')">${I('x',15)}</button></div></div>`}).join('')}
function dsChallanRegister(){const arr=DocStore.load().challans||[];return`<div class="panel card ds-register"><div class="ds-reg-head ds-reg-head--stack"><div class="ds-reg-title"><h3>Delivery Challans <small>${arr.length}</small></h3><p class="muted">Tap a challan to open, edit or print again</p></div><div class="sf">${I('search',16)}<input placeholder="Search no., consignee or vehicle…" value="${esc(DS.q)}" oninput="DS.q=this.value;$('#dsChallanRows').innerHTML=dsChallanRows()"></div><div class="ds-reg-chips">${[['all','All statuses'],['draft','Draft'],['dispatched','Dispatched'],['delivered','Delivered']].map(x=>`<button type="button" class="${(DS.cf||'all')===x[0]?'on':''}" onclick="DS.cf='${x[0]}';$('#dsChallanRows').innerHTML=dsChallanRows();this.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===this))">${x[1]}</button>`).join('')}</div></div><div id="dsChallanRows">${dsChallanRows()}</div></div>`}
function dsChallanDup(id){const d=DocStore.get('chal',id);if(!d)return toast('Challan not found');
 const c=JSON.parse(JSON.stringify(d));c.id=uid();c.no='DC-'+dsPad(DocStore.take('chal'));c.date=dsDateISO();c.t=dsDateT(c.date);c.status='draft';c.updated=Date.now();
 DocStore.upsert('chal',c);DS.chl=c;go('challan');render();toast('Duplicated as '+c.no)}
function dsConvertChal(id){const c=DocStore.get('chal',id);if(!c)return toast('Challan not found');if(!(c.items||[]).some(i=>String(i.name).trim()&&+i.qty>0))return toast('This challan has no items');
 const inv=dsNewInv({party:c.consignee||c.party,gstin:c.gstin,phone:c.phone,addr:c.addr,pos:c.pos,items:(c.items||[]).map(i=>({...i})),note:c.notes||'',pay:'Credit'});
 inv.fromChallan=c.no||'';DS.inv=inv;DS.chl=c;DS.tab='invoice';go('taxinvoice');toast('Challan '+c.no+' opened in Tax Invoice — review and save');return inv}

/* ---------- STEP 3B: Tax Invoice register (mx_studio_v1) ---------- */
function dsInvRows(){const arr=StudioStore.all(),q=DS.q.trim().toLowerCase();
 const list=arr.filter(d=>!q||[d.no,d.party,d.gstin,d.phone,d.state,d.pos].some(v=>String(v||'').toLowerCase().includes(q)));
 if(!list.length)return'<div class="emptybox">No tax invoices yet.</div>';
 return list.map(d=>{const amt=dsInvTotals(d).grand;
  return`<div class="doc-reg-row tap" onclick="dsOpen('inv','${d.id}')"><div class="doc-reg-main"><b>${esc(d.no||'—')}</b><small>${esc(d.party||'—')} • ${esc(dsDateF(dsDateT(d.date)))}${d.state?' • '+esc(d.state):''}</small></div><div class="doc-reg-amt">${inr(amt)}</div><div class="doc-reg-acts" onclick="event.stopPropagation()"><button class="doc-reg-paid ${d.paid?'on':''}" onclick="dsInvPaid('${d.id}')">${d.paid?'Paid':'Unpaid'}</button><button title="Print / PDF" onclick="dsPrint('inv','${d.id}')">${I('printer',15)}</button><button title="Duplicate" onclick="dsInvDup('${d.id}')">${I('copy',15)}</button><button class="del" title="Delete" onclick="dsDel('inv','${d.id}')">${I('x',15)}</button></div></div>`}).join('')}
function dsInvRegister(){const arr=StudioStore.all();return`<div class="panel card ds-register"><div class="ds-reg-head"><div><h3>Tax Invoices <small>${arr.length}</small></h3><p class="muted">Tap an invoice to open it</p></div><div class="sf">${I('search',16)}<input placeholder="Search no. or party…" value="${esc(DS.q)}" oninput="DS.q=this.value;$('#dsRegRows').innerHTML=dsInvRows()"></div></div><div id="dsRegRows">${dsInvRows()}</div></div>`}
function dsInvPaid(id){const d=StudioStore.get(id);if(!d)return;d.paid=!d.paid;d.updated=Date.now();StudioStore.upsert(d);if(DS.inv&&DS.inv.id===id)DS.inv.paid=d.paid;render();toast(d.paid?'Invoice marked Paid':'Invoice marked Unpaid')}
function dsInvDup(id){const d=StudioStore.get(id);if(!d)return toast('Invoice not found');
 const c=JSON.parse(JSON.stringify(d));c.id=uid();c.no='INV-'+dsPad(StudioStore.next());c.date=dsDateISO();c.t=dsDateT(c.date);c.paid=false;c.updated=Date.now();
 StudioStore.upsert(c);DS.inv=c;DS.tab='invoice';render();toast('Duplicated as '+c.no)}

/* ---------- save / open / convert / delete ---------- */
function dsRememberBank(d){const s=DB.d.set;s.bankName=d.bankName||'';s.bankAcc=d.bankAcc||'';s.bankIfsc=d.bankIfsc||'';s.bankBranch=d.bankBranch||'';if(d.upiId)s.upiId=d.upiId;if(d.upiName)s.upiName=d.upiName}
function dsSave(kind){const d=dsState(kind);if(!d)return;
 if(kind==='inv'){if(!String(d.party).trim())return toast('Enter the party name');if(!(d.items||[]).some(i=>String(i.name).trim()&&+i.qty>0))return toast('Add at least one item');
  const doc=JSON.parse(JSON.stringify(d)),tot=dsInvTotals(doc);doc.t=dsDateT(doc.date);doc.total=tot.grand;doc.taxable=tot.taxable;doc.cgst=tot.cgst;doc.sgst=tot.sgst;doc.igst=tot.igst;doc.taxTotal=tot.taxTotal;doc.roundOff=tot.roundOff;doc.paid=!!d.paid;
  if(!doc.id){doc.id=uid();const n=StudioStore.next();if(!String(doc.no).trim())doc.no='INV-'+dsPad(n)}
  doc.updated=Date.now();StudioStore.upsert(doc);DS.inv=doc;dsRememberBank(doc);DB.save();toast('Invoice '+doc.no+' saved');render();return doc}
 if(kind==='quo'){if(!String(d.party).trim())return toast('Enter the party name');if(!(d.items||[]).some(i=>String(i.name).trim()&&+i.qty>0))return toast('Add at least one item');
  const doc=JSON.parse(JSON.stringify(d));doc.t=dsDateT(doc.date);doc.validT=dsDateT(doc.valid);doc.total=dsInvTotals(doc).grand;doc.status=String(doc.status||'draft').toLowerCase();
  if(!doc.id){doc.id=uid();const n=StudioStore.quoteNext();if(!String(doc.no).trim())doc.no='QT-'+dsPad(n)}doc.updated=Date.now();StudioStore.upsertQuote(doc);DS.quo=doc;dsRememberBank(doc);DB.save();toast('Quotation '+doc.no+' saved');render();return doc}
 if(kind==='chal'){if(!String(d.consignee).trim())return toast('Enter the consignee name');if(!(d.items||[]).some(i=>String(i.name).trim()&&+i.qty>0))return toast('Add at least one item');
  const doc=JSON.parse(JSON.stringify(d));doc.t=dsDateT(doc.date);doc.total=dsChallanTotals(doc.items).total;if(!doc.id){doc.id=uid();const n=DocStore.take('chal');if(!String(doc.no).trim())doc.no='DC-'+dsPad(n)}doc.updated=Date.now();DocStore.upsert('chal',doc);DS.chl=doc;toast('Challan '+doc.no+' saved');render();return doc}
 return dsSaveCredit()}

function dsSaveCredit(){const d=DS.cn;if(!d)return;
 const items=(d.items||[]).filter(i=>+i.qty>0&&(String(i.name||'').trim()||+i.rate>0)).map(i=>({...i}));if(!items.length)return toast('Add at least one credit item');
 if(!String(d.party||'').trim()&&!d.custId)return toast('Enter the party name');
 if(!d.billId&&!d.custId)return toast('Select a customer for the ledger credit');
 const t=dsCreditTotals(items),doc=JSON.parse(JSON.stringify(d)),old=doc.id?DocStore.get('cn',doc.id):null;
 const legacy=!!old&&old.kind!=='credit';if(!legacy&&!t.total)return toast('Enter a credit amount');doc.kind=old?(old.kind||'legacy'):'credit';
 doc.items=items;doc.total=t.total;doc.t=dsDateT(doc.date);if(!doc.id){doc.id=uid();const n=DocStore.take('cn');if(!String(doc.no).trim())doc.no='CN-'+dsPad(n)}doc.updated=Date.now();
 if(legacy){const bill=DB.d.bills.find(x=>x.id===doc.billId),oldQ={},newQ={};
  if(old){(old.items||[]).forEach(i=>oldQ[i.id]=(oldQ[i.id]||0)+(+i.qty||0))}
  items.forEach(i=>newQ[i.id]=(newQ[i.id]||0)+(+i.qty||0));
  Object.keys(Object.assign({},oldQ,newQ)).forEach(id=>{const delta=(newQ[id]||0)-(oldQ[id]||0);if(!delta)return;
   const p=DB.d.prods.find(x=>x.id===id);if(p){p.stock=(+p.stock||0)+delta;if(typeof StockLog!=='undefined')StockLog.log(p.id,p.name,delta,'Credit note',doc.no,p.stock)}
   const bi=bill&&(bill.items||[]).find(x=>x.id===id);if(bi)bi.rq=Math.max(0,(+bi.rq||0)+delta)})}
 if(typeof Ledger!=='undefined'){
  if(old&&old.ledgerId&&old.custId)Ledger.del('cust',old.custId,old.ledgerId);
  if(doc.custId){const ent=Ledger.add('cust',doc.custId,'credit',t.total,'Credit note '+doc.no,doc.t);doc.ledgerId=ent.id;Ledger.sync('cust',doc.custId)}
  else delete doc.ledgerId}
 DocStore.upsert('cn',doc);DS.cn=JSON.parse(JSON.stringify(doc));
 DB.save();toast('Credit note '+doc.no+' saved • '+inr(t.total)+(legacy?' adjusted':' credited'));render();return doc}

function dsOpen(kind,id){const d=kind==='inv'?StudioStore.get(id):kind==='quo'?StudioStore.getQuote(id):DocStore.get(kind,id);if(!d)return toast('Document not found');const copy=JSON.parse(JSON.stringify(d));
 if(kind==='inv'){DS.inv=copy;DS.tab='invoice';go('a4templates')}
 else if(kind==='quo'){DS.quo=copy;DS.tab='quote';go('quotation')}
 else if(kind==='chal'){DS.chl=copy;go('challan')}
 else{DS.cn=copy;go('creditnote')}}

function dsConvert(id){const q=StudioStore.getQuote(id);if(!q)return toast('Quotation not found');if(!(q.items||[]).some(i=>String(i.name).trim()&&+i.qty>0))return toast('This quotation has no items');
 const inv=dsNewInv({party:q.party,gstin:q.gstin,phone:q.phone,addr:q.addr,pos:q.pos,items:q.items.map(i=>({...i})),note:q.note||q.terms||'',pay:'Credit'});
 inv.fromQuote=q.no||'';
 q.status='accepted';q.acceptedAt=Date.now();q.updated=Date.now();StudioStore.upsertQuote(q);
 DS.inv=inv;DS.quo=q;DS.tab='invoice';go('taxinvoice');toast('Quotation '+q.no+' opened in Tax Invoice — review and save');return inv}

function dsDel(kind,id){Dlg.confirm('Delete this '+DS_TITLES[kind].replace(/s$/,'').toLowerCase()+'? This cannot be undone.',()=>{
 if(kind==='inv'){StudioStore.del(id);if(DS.inv&&DS.inv.id===id)DS.inv=dsNewInv();render();toast('Invoice deleted');return}
 if(kind==='quo'){StudioStore.delQuote(id);if(DS.quo&&DS.quo.id===id)DS.quo=dsNewQuote();render();toast('Quotation deleted');return}
 const d=kind==='cn'?DocStore.get('cn',id):null;
 if(d){const legacy=d.kind!=='credit',bill=DB.d.bills.find(x=>x.id===d.billId);
  if(legacy)(d.items||[]).forEach(i=>{const q=+(+i.qty||0);if(!q)return;
   const p=DB.d.prods.find(x=>x.id===i.id);if(p){p.stock=(+p.stock||0)-q;if(typeof StockLog!=='undefined')StockLog.log(p.id,p.name,-q,'Credit note deleted',d.no,p.stock)}
   const bi=bill&&(bill.items||[]).find(x=>x.id===i.id);if(bi)bi.rq=Math.max(0,(+bi.rq||0)-q)});
  if(d.custId&&d.ledgerId&&typeof Ledger!=='undefined'){Ledger.del('cust',d.custId,d.ledgerId);Ledger.sync('cust',d.custId)}
  DB.save()}
 DocStore.del(kind,id);const cur=dsState(kind);if(cur&&cur.id===id){if(kind==='inv')DS.inv=dsNewInv();else if(kind==='quo')DS.quo=dsNewQuote();else if(kind==='chal')DS.chl=dsNewChallan();else DS.cn=dsNewCredit()}
 render();toast(kind==='cn'?'Credit note deleted • stock and ledger reversed':'Deleted')},{yes:'Delete',danger:1})}

function dsReset(kind){if(kind==='inv')DS.inv=dsNewInv();else if(kind==='quo')DS.quo=dsNewQuote();else if(kind==='chal')DS.chl=dsNewChallan();else DS.cn=dsNewCredit();render()}

async function dsPrint(kind,id,pdf){let d=id?(kind==='inv'?StudioStore.get(id):kind==='quo'?StudioStore.getQuote(id):DocStore.get(kind,id)):dsState(kind);if(!d)return toast('Document not found');
 if(kind==='inv'){
  if(!id&&!String(d.party).trim())return toast('Enter the party name');
  if(!(d.items||[]).some(i=>String(i.name).trim()&&+i.qty>0))return toast('Add at least one item');
  const html=await dsInvHtmlFull(d);dsPrintHtml(html);
  if(pdf)toast('Choose "Save as PDF" in the print dialog');
  return}
 if(kind==='quo'){
  if(!String(d.party).trim())return toast('Enter the party name');
  if(!(d.items||[]).some(i=>String(i.name).trim()&&+i.qty>0))return toast('Add at least one item');
  const html=await dsQuoteHtmlFull(d);dsPrintHtml(html);
  if(pdf)toast('Choose "Save as PDF" in the print dialog');
  return}
 if(!id&&kind==='chal'&&!String(d.consignee).trim())return toast('Enter the consignee name');
 if(!id&&kind==='cn'){const items=(d.items||[]).filter(i=>+i.qty>0&&(String(i.name||'').trim()||+i.rate>0));if(!items.length)return toast('Add at least one credit item');d=Object.assign({},d,{items});d.total=dsCreditTotals(items).total}
 let html=dsHtmlFor(kind,d);
 Print.raw(html,'A4',0);toast('Choose Save as PDF in the print dialog')}

/* ---------- page routes ---------- */
V.a4templates=()=>{dsEnsure();const invN=StudioStore.all().length,quoN=StudioStore.allQuotes().length;
 return`<div class="ds-screen"><div class="pagehead"><div><h1>A4 Document Studio</h1><p>Tax invoices, quotations and history registers</p></div><span class="acts"><button class="btn o sm" onclick="go('settings/format')">${I('sliders',15)} Settings</button></span></div>
 <div class="seg dstabs"><button class="${DS.tab==='invoice'?'on':''}" onclick="DS.tab='invoice';render()">Tax Invoices <small>${invN} saved</small></button><button class="${DS.tab==='quote'?'on':''}" onclick="DS.tab='quote';render()">Quotations / Estimates <small>${quoN} saved</small></button></div>
 ${DS.tab==='invoice'?dsInvoiceTab():dsQuoteTab()}</div>`};

V.challan=()=>{dsEnsure();const chals=DocStore.load().challans||[],n=chals.length,chalSug=k=>[...new Set(chals.map(x=>String(x[k]||'').trim()).filter(Boolean))].map(v=>`<option value="${esc(v)}">`).join('');
 return`<div class="pagehead"><div><h1>Delivery Challan &amp; E-Way Bill</h1><p>Consignee, transporter, vehicle and e-way details</p></div><button class="btn o sm" onclick="dsReset('chal')">+ New</button></div>
 <div class="ds-studio"><div class="ds-form panel card"><div class="ds-form-head"><div><h3>${DS.chl.id?'Edit':'New'} Delivery Challan</h3><p class="muted">Delivery challan with e-way details</p></div><span class="pill ${DS.chl.id?'ok':'low'}">${DS.chl.id?'Saved':'Draft'}</span></div>
  <div class="fg">${dsField('Consignee Name',DS.chl.consignee,"dsSet('chal','consignee',this.value)")}${dsField('Mobile',DS.chl.phone,"dsSet('chal','phone',this.value)",'tel')}${dsField('GSTIN',DS.chl.gstin,"dsSet('chal','gstin',this.value)")}${dsField('Place of Supply',DS.chl.pos,"dsSet('chal','pos',this.value)")}${dsField('Challan No.',DS.chl.no,"dsSet('chal','no',this.value)")}${dsField('Challan Date',DS.chl.date,"dsSet('chal','date',this.value)",'date')}<div><label class="lb">Status</label><select onchange="dsSet('chal','status',this.value)">${[['draft','Draft'],['dispatched','Dispatched'],['delivered','Delivered']].map(s=>`<option value="${s[0]}" ${String(DS.chl.status||'draft').toLowerCase()===s[0]?'selected':''}>${s[1]}</option>`).join('')}</select></div>${dsField('Transporter Name',DS.chl.transport,"dsSet('chal','transport',this.value)",'text','list="dsChalTransport" placeholder="Transporter name"')}${dsField('Vehicle No.',DS.chl.vehicle,"dsSet('chal','vehicle',this.value)",'text','list="dsChalVehicle" placeholder="Vehicle no."')}${dsField('E-Way Bill No.',DS.chl.eway,"dsSet('chal','eway',this.value)")}${dsField('Distance (km)',DS.chl.distance,"dsSet('chal','distance',this.value)",'number','list="dsChalDistance" placeholder="Distance"')}<div class="full"><label class="lb">Consignee Address</label><input value="${esc(DS.chl.addr)}" oninput="dsSet('chal','addr',this.value)" placeholder="Delivery address"></div><div class="full"><label class="lb">Notes</label><input value="${esc(DS.chl.notes)}" oninput="dsSet('chal','notes',this.value)" placeholder="Optional declaration"></div><datalist id="dsChalTransport">${chalSug('transport')}</datalist><datalist id="dsChalVehicle">${chalSug('vehicle')}</datalist><datalist id="dsChalDistance">${chalSug('distance')}</datalist></div>
  ${dsItemEditor('chal')}
  <div class="ds-actions"><div class="ds-actions-grid"><button class="btn o" onclick="dsPrint('chal')">${I('printer',17)} Print</button><button class="btn o" onclick="dsPrint('chal')">${I('down',17)} Download PDF</button></div></div>
  <div class="ds-fast-bar doc-sticky-bar doc-sticky-bar--inline doc-sticky-bar--compact" id="dsFastBar"><div class="ds-fast-totals ds-fast-totals-2 doc-sticky-totals doc-sticky-totals-2" id="dsTotals">${dsTotalsBox('chal')}</div><button class="btn b ds-fast-save" onclick="dsSave('chal')">${I('check',16)} Save</button></div>
 </div><div class="ds-preview panel card"><div class="ds-preview-head"><b>A4 Preview</b><span class="pill">${n} saved</span></div><div class="a4-live ds-a4-wrap"><iframe id="dsPreview" class="ds-a4-frame" title="Delivery challan preview"></iframe></div></div></div>
 ${dsChallanRegister()}`};

V.creditnote=()=>{dsEnsure();const D=DB.d,bills=D.bills.filter(b=>!b.cancelled).slice(0,120),custs=D.custs||[],n=(DocStore.load().credits||[]).length;
 return`<div class="pagehead ds-pagehead"><div class="ds-pagehead-title"><h1>Credit Note</h1><p>Party account credit • discount, rate difference or adjustment</p></div><div class="ds-pagehead-acts"><button class="btn o sm" onclick="go('salesreturn')">${I('undo',15)} Sales Return</button><button class="btn o sm" onclick="dsReset('cn')">${I('plus',15)} New</button></div></div>
 <div class="ds-studio"><div class="ds-form panel card"><div class="ds-form-head"><div><h3>${DS.cn.id?'Edit':'New'} Credit Note</h3><p class="muted">Accounting credit • customer ledger adjustment</p></div><span class="pill ${DS.cn.id?'ok':'low'}">${DS.cn.id?'Saved':'Draft'}</span></div>
  <div class="fg"><div class="full"><label class="lb">Original Bill (optional)</label><select onchange="dsBillPick(this.value)"><option value="">Direct party / no bill…</option>${bills.map(b=>`<option value="${b.id}" ${DS.cn.billId===b.id?'selected':''}>#${b.no} • ${esc(b.cust||b.note||'Walk-in')} • ${inr(b.total)}</option>`).join('')}</select></div>
   <div class="full"><label class="lb">Customer (for ledger)</label><select onchange="dsCreditParty(this.value)"><option value="">Select customer…</option>${custs.map(c=>`<option value="${c.id}" ${DS.cn.custId===c.id?'selected':''}>${esc(c.name)}${c.phone?' • '+esc(c.phone):''}</option>`).join('')}</select></div>
   ${dsField('Credit Note No.',DS.cn.no,"dsSet('cn','no',this.value)")}${dsField('Date',DS.cn.date,"dsSet('cn','date',this.value)",'date')}${dsField('Party Name',DS.cn.party,"dsSet('cn','party',this.value)")}${dsField('Mobile',DS.cn.phone,"dsSet('cn','phone',this.value)",'tel')}
   <div><label class="lb">Reason</label><select onchange="dsSet('cn','reason',this.value)">${['Discount','Rate difference','Sales return','Damaged goods','Order cancelled','Other'].map(r=>`<option ${DS.cn.reason===r?'selected':''}>${r}</option>`).join('')}</select></div>
   <div class="full"><label class="lb">Party Address</label><input value="${esc(DS.cn.addr)}" oninput="dsSet('cn','addr',this.value)" placeholder="Party address"></div>
   <div class="full"><label class="lb">Notes</label><input value="${esc(DS.cn.notes)}" oninput="dsSet('cn','notes',this.value)" placeholder="Optional note printed on the credit note"></div></div>
  ${dsItemEditor('cn')}
  <p class="muted" style="font-size:12px;margin:4px 0 0">Saving posts a credit entry to the selected customer ledger. Stock is not changed here; use Sales Return when goods come back.</p>
  <div class="ds-fast-bar doc-sticky-bar doc-sticky-bar--inline doc-sticky-bar--stack" id="dsFastBar"><div class="ds-fast-totals doc-sticky-totals" id="dsTotals">${dsTotalsBox('cn')}</div><button class="btn b ds-fast-save" onclick="dsSave('cn')">${I('check',16)} Save</button></div>
  <div class="ds-actions"><div class="ds-actions-grid"><button class="btn o" onclick="dsPrint('cn')">${I('printer',17)} Print</button><button class="btn o" onclick="dsPrint('cn',null,1)">${I('down',17)} Download PDF</button></div><button class="btn o" onclick="dsReset('cn')">New credit note</button></div>
 </div><div class="ds-preview panel card"><div class="ds-preview-head"><b>Live A4 Credit Note Preview</b><span class="pill">${n} saved</span></div><div class="a4-live ds-a4-wrap"><iframe id="dsPreview" class="ds-a4-frame" title="Credit note preview"></iframe></div></div></div>
 ${dsCreditRegister()}`};

function dsBillPick(id){const old=DS.cn||{},fresh=dsNewCredit(id);DS.cn=Object.assign(fresh,{no:old.no||fresh.no,date:old.date||fresh.date,reason:old.reason||fresh.reason,notes:old.notes||fresh.notes});if(old.id&&old.kind!=='credit')DS.cn.kind=old.kind||'legacy';render()}

/* STEP 3C: Home opens Tax Invoice and Quotation as separate routes. */
V.taxinvoice=()=>{dsEnsure();DS.tab='invoice';const n=StudioStore.all().length;
 return`<div class="ds-screen ds-screen-docs"><div class="pagehead ds-pagehead"><div class="ds-pagehead-title"><h1>Tax Invoice</h1><p>Create GST invoices • ${n} saved</p></div></div>${dsInvoiceTab()}</div>`};
AFTER.taxinvoice=()=>dsPreview();

/* STEP 4: real Quotation manager with A4 preview, print / PDF and conversion. */
V.quotation=()=>{dsEnsure();DS.tab='quote';const n=StudioStore.allQuotes().length;
 return`<div class="ds-screen ds-screen-docs"><div class="pagehead ds-pagehead"><div class="ds-pagehead-title"><h1>Quotation</h1><p>Create price quotes • ${n} saved</p></div><div class="ds-pagehead-acts"><button class="btn o" onclick="DS.quo=dsNewQuote();render()">${I('plus',15)} New</button><button class="btn o" onclick="go('taxinvoice')">${I('file',15)} Tax Invoice</button></div></div>${dsQuoteTab()}</div>`};
AFTER.quotation=()=>dsPreview();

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
const DS={tab:'invoice',q:'',inv:null,quo:null,chl:null,cn:null,qrToken:0};

const dsPad=n=>String(Math.max(1,+n||1)).padStart(4,'0');
const dsNum=n=>Math.round((+n||0)*100)/100;
const dsDateISO=()=>{const d=new Date();d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const dsDateT=v=>{const d=new Date((v||dsDateISO())+'T12:00:00');return isNaN(d.getTime())?Date.now():d.getTime()};
const dsAddDays=n=>{const d=new Date();d.setDate(d.getDate()+(+n||0));d.setMinutes(d.getMinutes()-d.getTimezoneOffset());return d.toISOString().slice(0,10)};
const dsDateF=t=>new Date(t).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});
const dsToday=()=>new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});

function dsDefaults(){const s=DB.d.set||{};return{bankName:s.bankName||'',bankAcc:s.bankAcc||'',bankIfsc:s.bankIfsc||'',bankBranch:s.bankBranch||'',upiId:s.upiId||'',upiName:s.upiName||s.name||''}}
function dsBlankItem(){return{name:'',hsn:'',qty:1,rate:0,disc:0,cgst:0,sgst:0,igst:0}}
function dsLine(i){const gross=dsNum((+i.qty||0)*(+i.rate||0)),disc=Math.min(gross,Math.max(0,+i.disc||0)),taxable=Math.max(0,gross-disc),cgst=dsNum(taxable*(+i.cgst||0)/100),sgst=dsNum(taxable*(+i.sgst||0)/100),igst=dsNum(taxable*(+i.igst||0)/100),tax=dsNum(cgst+sgst+igst);return{gross,disc,taxable,cgst,sgst,igst,tax,amount:dsNum(taxable+tax)}}
function dsTotals(items){let gross=0,disc=0,taxable=0,cgst=0,sgst=0,igst=0,tax=0,total=0;(items||[]).forEach(i=>{const l=dsLine(i);gross+=l.gross;disc+=l.disc;taxable+=l.taxable;cgst+=l.cgst;sgst+=l.sgst;igst+=l.igst;tax+=l.tax;total+=l.amount});return{gross:dsNum(gross),disc:dsNum(disc),taxable:dsNum(taxable),cgst:dsNum(cgst),sgst:dsNum(sgst),igst:dsNum(igst),tax:dsNum(tax),total:dsNum(total)}}
function dsCreditLine(i){const taxable=dsNum((+i.qty||0)*(+i.rate||0)),cgst=dsNum(taxable*(+i.cgst||0)/100),sgst=dsNum(taxable*(+i.sgst||0)/100),igst=dsNum(taxable*(+i.igst||0)/100),tax=dsNum(cgst+sgst+igst);return{taxable,cgst,sgst,igst,tax,amount:dsNum(taxable+tax)}}
function dsCreditTotals(items){let taxable=0,cgst=0,sgst=0,igst=0,tax=0,total=0;(items||[]).forEach(i=>{const l=dsCreditLine(i);taxable+=l.taxable;cgst+=l.cgst;sgst+=l.sgst;igst+=l.igst;tax+=l.tax;total+=l.amount});return{taxable:dsNum(taxable),cgst:dsNum(cgst),sgst:dsNum(sgst),igst:dsNum(igst),tax:dsNum(tax),total:dsNum(total)}}
function dsChallanTotals(items){let qty=0,val=0;(items||[]).forEach(i=>{qty+=(+i.qty||0);val+=dsNum((+i.qty||0)*(+i.rate||0))});return{qty:dsNum(qty),total:dsNum(val)}}

function dsNewInv(src){const s=DB.d.set||{},d=dsDefaults(),q=src||{},items=(q.items&&q.items.length?q.items:[dsBlankItem()]).map(i=>({name:i.name||'',hsn:i.hsn||'',qty:+i.qty||1,rate:+i.rate||0,disc:+i.disc||0,cgst:i.cgst!==undefined?+i.cgst||0:(i.gst?+i.gst/2:0),sgst:i.sgst!==undefined?+i.sgst||0:(i.gst?+i.gst/2:0),igst:+i.igst||0}));
 return{id:'',no:q.no||('INV-'+dsPad(DocStore.peek('inv'))),date:q.date||dsDateISO(),party:q.party||q.cust||'',gstin:q.gstin||'',phone:q.phone||'',addr:q.addr||q.address||'',pos:q.pos||'',pay:q.pay||'Credit',note:q.note||'',items,
  bankName:q.bankName!==undefined?q.bankName:d.bankName,bankAcc:q.bankAcc!==undefined?q.bankAcc:d.bankAcc,bankIfsc:q.bankIfsc!==undefined?q.bankIfsc:d.bankIfsc,bankBranch:q.bankBranch!==undefined?q.bankBranch:d.bankBranch,upiId:q.upiId!==undefined?q.upiId:d.upiId,upiName:q.upiName||d.upiName}}

function dsNewQuote(src){const s=DB.d.set||{},q=src||{},items=(q.items&&q.items.length?q.items:[dsBlankItem()]).map(i=>({name:i.name||'',hsn:i.hsn||'',qty:+i.qty||1,rate:+i.rate||0,disc:+i.disc||0,cgst:i.cgst!==undefined?+i.cgst||0:(i.gst?+i.gst/2:0),sgst:i.sgst!==undefined?+i.sgst||0:(i.gst?+i.gst/2:0),igst:+i.igst||0}));
 return{id:'',no:q.no||('QTN-'+dsPad(DocStore.peek('quo'))),date:q.date||dsDateISO(),valid:q.valid||dsAddDays(15),party:q.party||q.cust||'',gstin:q.gstin||'',phone:q.phone||'',addr:q.addr||'',pos:q.pos||'',items,terms:q.terms||s.terms||'Prices are valid till the date mentioned above. Taxes as applicable.','note':q.note||''}}

function dsNewChallan(src){const q=src||{};return{id:'',no:q.no||('DC-'+dsPad(DocStore.peek('chal'))),date:q.date||dsDateISO(),consignee:q.consignee||q.party||'',phone:q.phone||'',gstin:q.gstin||'',addr:q.addr||'',transport:q.transport||'',vehicle:q.vehicle||'',eway:q.eway||'',distance:q.distance||'',pos:q.pos||'',invRef:q.invRef||'',notes:q.notes||'',items:(q.items&&q.items.length?q.items:[{name:'',hsn:'',qty:1,unit:'PCS',rate:0}]).map(i=>({name:i.name||'',hsn:i.hsn||'',qty:+i.qty||1,unit:i.unit||'PCS',rate:+i.rate||0}))}}

function dsNewCredit(billId){const bill=billId?DB.d.bills.find(x=>x.id===billId):null,c=bill?DB.d.custs.find(x=>x.id===bill.custId):null,f=bill&&bill.sub?Math.max(0,1-(+bill.disc||0)/bill.sub):1;
 const items=bill?(bill.items||[]).map(i=>({id:i.id,name:i.name||'',hsn:i.hsn||'',max:Math.max(0,(+i.qty||0)-(+i.rq||0)),qty:0,rate:dsNum((+i.price||0)*f),gst:+i.gst||0,cgst:(+i.gst||0)/2,sgst:(+i.gst||0)/2,igst:0})):[];
 return{id:'',no:'CN-'+dsPad(DocStore.peek('cn')),date:dsDateISO(),billId:bill?bill.id:'',billNo:bill?bill.no:'',custId:bill?bill.custId||'':'',party:bill?bill.cust||(c&&c.name)||'':'',phone:bill?bill.phone||(c&&c.phone)||'':'',gstin:(c&&c.gstin)||'',addr:(c&&c.addr)||'',reason:'Sales return',items,notes:''}}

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
function dsChallanHtml(d){const s=DB.d.set||{},t=dsChallanTotals(d.items),items=(d.items||[]).filter(i=>String(i.name||'').trim()||+i.qty);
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
  <div class="a4-top"><div class="a4-seller">${dsSeller()}</div><div class="a4-doct"><h1>CREDIT NOTE</h1><p>Sales Return / Refund</p><table class="a4-meta"><tr><td>Credit Note No.</td><td>${esc(d.no||'—')}</td></tr><tr><td>Date</td><td>${dsDateF(dsDateT(d.date))}</td></tr><tr><td>Original Bill</td><td>${d.billNo?'#'+esc(d.billNo):'—'}</td></tr><tr><td>Reason</td><td>${esc(d.reason||'—')}</td></tr></table></div></div>
  <div class="a4-party"><div><h4>Credit To</h4><b>${esc(d.party||'Party name')}</b><p>${esc(d.addr||'Address not added')}${d.gstin?'<br>GSTIN: '+esc(d.gstin):''}${d.phone?'<br>Mobile: '+esc(d.phone):''}</p></div><div><h4>Original Bill Reference</h4><p>Bill No: ${d.billNo?'#'+esc(d.billNo):'—'}<br>Reason: ${esc(d.reason||'Sales return')}<br>This credit reduces the party receivable / payable balance.</p></div></div>
  <table class="a4-table a4-tally-table"><thead><tr><th>#</th><th>Item Description</th><th>HSN/SAC</th><th class="r">Qty</th><th class="r">Rate</th><th class="r">Tax</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="a4-bottom"><div class="a4-left"><div class="a4-words"><span>Refund Amount in Words</span><b>${esc(Print.a4Words(t.total))}</b></div><div class="a4-terms"><span>Note</span><p>${esc(d.notes||'Credit is adjusted against the party account. Stock is restored for returned items.')}</p></div></div><div class="a4-right"><div class="a4-tax"><h4>Refund Summary</h4><div><span>Taxable Value</span><b>${inr(t.taxable)}</b></div><div><span>CGST</span><b>${inr(t.cgst)}</b></div><div><span>SGST</span><b>${inr(t.sgst)}</b></div><div><span>IGST</span><b>${inr(t.igst)}</b></div><div><span>Total Tax</span><b>${inr(t.tax)}</b></div></div><div class="a4-grand"><span>Credit Total</span><b>${inr(t.total)}</b></div><div class="a4-sign"><span>Authorised Signatory</span><div class="a4-stamp">For ${esc(s.name||'Mexigo')}<br><br><br>Authorised Signatory</div></div></div></div>
  <div class="a4-foot">This is a computer generated credit note. • ${esc(s.foot||'Thank you! Visit again.')}</div></div>`}

function dsHtmlFor(kind,d){return kind==='inv'?dsInvHtml(d):kind==='quo'?dsQuoteHtml(d):kind==='chal'?dsChallanHtml(d):dsCreditHtml(d)}

/* ---------- builder refresh ---------- */
function dsTotalsBox(kind){const d=dsState(kind);if(!d)return'';
 if(kind==='inv'){const t=dsTotals(d.items);return`<span>Taxable <b>${inr(t.taxable)}</b></span><span>CGST <b>${inr(t.cgst)}</b></span><span>SGST <b>${inr(t.sgst)}</b></span>${t.igst?`<span>IGST <b>${inr(t.igst)}</b></span>`:''}<span class="tt">Total <b>${inr(t.total)}</b></span>`}
 if(kind==='quo'){const t=dsTotals(d.items);return`<span>Taxable <b>${inr(t.taxable)}</b></span><span>Tax <b>${inr(t.tax)}</b></span><span class="tt">Estimate <b>${inr(t.total)}</b></span>`}
 if(kind==='cn'){const t=dsCreditTotals(d.items);return`<span>Taxable <b>${inr(t.taxable)}</b></span><span>Tax <b>${inr(t.tax)}</b></span><span class="tt">Credit <b>${inr(t.total)}</b></span>`}
 const t=dsChallanTotals(d.items);return`<span>Quantity <b>${t.qty}</b></span><span class="tt">Value <b>${inr(t.total)}</b></span>`}
function dsUpdateAmounts(kind){const d=dsState(kind);if(!d)return;(d.items||[]).forEach((i,k)=>{const el=$('#dsAmt-'+k);if(el)el.textContent=inr(kind==='cn'?dsCreditLine(i).amount:dsLine(i).amount)});const box=$('#dsTotals');if(box)box.innerHTML=dsTotalsBox(kind)}
function dsSet(kind,field,val){const d=dsState(kind);if(!d)return;d[field]=val;dsUpdateAmounts(kind);dsPreview()}
function dsItemSet(kind,i,field,val){const d=dsState(kind),it=d&&d.items&&d.items[i];if(!it)return;it[field]=(field==='name'||field==='hsn'||field==='unit')?val:(+val||0);dsUpdateAmounts(kind);dsPreview()}
function dsCreditQty(i,val){const it=DS.cn&&DS.cn.items&&DS.cn.items[i];if(!it)return;it.qty=Math.max(0,Math.min(+it.max||0,+val||0));dsUpdateAmounts('cn');dsPreview()}
function dsItemAdd(kind){const d=dsState(kind);if(!d)return;if(kind==='cn')return toast('Credit note items come from the original bill');d.items.push(kind==='chal'?{name:'',hsn:'',qty:1,unit:'PCS',rate:0}:dsBlankItem());render()}
function dsItemDel(kind,i){const d=dsState(kind);if(!d)return;d.items.splice(i,1);if(!d.items.length)d.items.push(kind==='chal'?{name:'',hsn:'',qty:1,unit:'PCS',rate:0}:dsBlankItem());render()}

async function dsPreview(){const kind=dsCur(),el=$('#dsPreview');if(!el)return;const d=dsState(kind);if(!d)return;
 const my=++DS.qrToken;el.innerHTML=dsHtmlFor(kind,d);
 if(kind==='inv'&&d.upiId){const slot=el.querySelector('[data-dsqr]');if(slot){const svg=await Barcode.qrSvg(dsUpiUri(d)).catch(()=>'');if(my===DS.qrToken&&slot.isConnected)slot.innerHTML=svg}}}
AFTER.a4templates=()=>dsPreview();
AFTER.challan=()=>dsPreview();
AFTER.creditnote=()=>dsPreview();

/* ---------- form fragments ---------- */
function dsField(label,val,handler,type='text',attrs=''){return`<div><label class="lb">${label}</label><input type="${type}" value="${esc(val)}" oninput="${handler}" ${attrs}></div>`}
function dsFull(label,val,handler,type='text'){return`<div class="full"><label class="lb">${label}</label><input type="${type}" value="${esc(val)}" oninput="${handler}"></div>`}
function dsItemEditor(kind){const d=dsState(kind);
 if(kind==='cn')return dsCreditItems(d);
 if(kind==='chal'){const rows=(d.items||[]).map((i,k)=>`<div class="ds-item-row chal"><input value="${esc(i.name)}" placeholder="Item" oninput="dsItemSet('chal',${k},'name',this.value)"><input value="${esc(i.hsn)}" placeholder="HSN" oninput="dsItemSet('chal',${k},'hsn',this.value)"><input type="number" inputmode="decimal" value="${i.qty}" placeholder="Qty" oninput="dsItemSet('chal',${k},'qty',this.value)"><input value="${esc(i.unit||'PCS')}" placeholder="Unit" oninput="dsItemSet('chal',${k},'unit',this.value)"><input type="number" inputmode="decimal" value="${i.rate}" placeholder="Rate" oninput="dsItemSet('chal',${k},'rate',this.value)"><b class="ds-line-amt" id="dsAmt-${k}">${inr((+i.qty||0)*(+i.rate||0))}</b><button class="ds-del" onclick="dsItemDel('chal',${k})" aria-label="Remove">${I('x',14)}</button></div>`).join('');
  return`<div class="ds-items"><div class="ds-items-head"><b>Items</b><button class="btn o sm" onclick="dsItemAdd('chal')">${I('plus',14)} Add item</button></div><div class="ds-items-scroll"><div class="ds-item-row chal ds-item-head"><span>Item</span><span>HSN/SAC</span><span>Qty</span><span>Unit</span><span>Rate</span><span>Value</span><span></span></div>${rows}</div></div>`}
 const rows=(d.items||[]).map((i,k)=>{const l=dsLine(i);return`<div class="ds-item-row"><input value="${esc(i.name)}" placeholder="Item name" oninput="dsItemSet('${kind}',${k},'name',this.value)"><input value="${esc(i.hsn)}" placeholder="HSN/SAC" oninput="dsItemSet('${kind}',${k},'hsn',this.value)"><input type="number" inputmode="decimal" value="${i.qty}" oninput="dsItemSet('${kind}',${k},'qty',this.value)"><input type="number" inputmode="decimal" value="${i.rate}" oninput="dsItemSet('${kind}',${k},'rate',this.value)"><input type="number" inputmode="decimal" value="${i.disc||''}" placeholder="0" oninput="dsItemSet('${kind}',${k},'disc',this.value)"><input type="number" inputmode="decimal" value="${i.cgst||''}" placeholder="0" oninput="dsItemSet('${kind}',${k},'cgst',this.value)"><input type="number" inputmode="decimal" value="${i.sgst||''}" placeholder="0" oninput="dsItemSet('${kind}',${k},'sgst',this.value)"><input type="number" inputmode="decimal" value="${i.igst||''}" placeholder="0" oninput="dsItemSet('${kind}',${k},'igst',this.value)"><b class="ds-line-amt" id="dsAmt-${k}">${inr(l.amount)}</b><button class="ds-del" onclick="dsItemDel('${kind}',${k})" aria-label="Remove">${I('x',14)}</button></div>`}).join('');
 return`<div class="ds-items"><div class="ds-items-head"><b>Items &amp; Tax</b><button class="btn o sm" onclick="dsItemAdd('${kind}')">${I('plus',14)} Add item</button></div><div class="ds-items-scroll"><div class="ds-item-row ds-item-head"><span>Item</span><span>HSN/SAC</span><span>Qty</span><span>Rate</span><span>Disc ₹</span><span>CGST %</span><span>SGST %</span><span>IGST %</span><span>Amount</span><span></span></div>${rows}</div></div>`}
function dsCreditItems(d){if(!d.billId)return'<div class="emptybox">Select the original bill above to load its items.</div>';const rows=(d.items||[]).map((i,k)=>{const l=dsCreditLine(i);return`<div class="ds-item-row credit"><div class="ds-credit-name"><b>${esc(i.name)}</b><small>Max ${i.max} • ${inr(i.rate)}${i.gst?' + GST '+i.gst+'%':''}</small></div><input type="number" inputmode="decimal" min="0" max="${i.max}" value="${i.qty||''}" placeholder="0" oninput="dsCreditQty(${k},this.value)"><b class="ds-line-amt" id="dsAmt-${k}">${inr(l.amount)}</b></div>`}).join('');
 return`<div class="ds-items"><div class="ds-items-head"><b>Refunded items</b><small>Enter return quantity</small></div><div class="ds-items-scroll"><div class="ds-item-row credit ds-item-head"><span>Item</span><span>Return Qty</span><span>Refund</span></div>${rows}</div></div>`}

/* ---------- A4 studio: tax invoice tab ---------- */
function dsInvoiceTab(){const d=DS.inv;
 return`<div class="ds-studio"><div class="ds-form panel card">
  <div class="ds-form-head"><div><h3>${d.id?'Edit':'New'} Tax Invoice</h3><p class="muted">Tally Prime style • GST • bank details • UPI QR</p></div><span class="pill ${d.id?'ok':'low'}">${d.id?'Saved':'Draft'}</span></div>
  <div class="fg">
   ${dsField('Party Name',d.party,"dsSet('inv','party',this.value)")}
   ${dsField('GSTIN',d.gstin,"dsSet('inv','gstin',this.value)")}
   ${dsField('Mobile',d.phone,"dsSet('inv','phone',this.value)",'tel')}
   ${dsField('Place of Supply',d.pos,"dsSet('inv','pos',this.value)")}
   ${dsField('Invoice No.',d.no,"dsSet('inv','no',this.value)")}
   ${dsField('Invoice Date',d.date,"dsSet('inv','date',this.value)",'date')}
   <div><label class="lb">Payment Mode</label><select onchange="dsSet('inv','pay',this.value)">${['Cash','UPI','Card','Credit','Bank'].map(p=>`<option ${d.pay===p?'selected':''}>${p}</option>`).join('')}</select></div>
   <div class="full"><label class="lb">Billing Address</label><input value="${esc(d.addr)}" oninput="dsSet('inv','addr',this.value)" placeholder="Party address"></div>
  </div>
  ${dsItemEditor('inv')}
  <div class="ds-mini-totals" id="dsTotals">${dsTotalsBox('inv')}</div>
  <details class="ds-details" ${d.bankName||d.bankAcc||d.upiId?'open':''}><summary>Bank details &amp; dynamic UPI QR</summary><div class="fg">
   ${dsField('Bank Name',d.bankName,"dsSet('inv','bankName',this.value)")}
   ${dsField('Account No.',d.bankAcc,"dsSet('inv','bankAcc',this.value)")}
   ${dsField('IFSC',d.bankIfsc,"dsSet('inv','bankIfsc',this.value)")}
   ${dsField('Branch',d.bankBranch,"dsSet('inv','bankBranch',this.value)")}
   ${dsField('UPI ID',d.upiId,"dsSet('inv','upiId',this.value)")}
   ${dsField('UPI Payee Name',d.upiName,"dsSet('inv','upiName',this.value)")}
   <div class="full"><label class="lb">Terms / Note</label><input value="${esc(d.note)}" oninput="dsSet('inv','note',this.value)" placeholder="Optional terms printed on the invoice"></div>
  </div><p class="muted" style="font-size:12px;margin:0">The UPI QR is generated offline from your UPI ID and the invoice total. Bank details are remembered for the next invoice.</p></details>
  <div class="acts"><button class="btn b" onclick="dsSave('inv')">${I('check',17)} Save Invoice</button><button class="btn o" onclick="dsPrint('inv')">${I('printer',17)} Print</button><button class="btn o" onclick="dsPrint('inv')">${I('down',17)} Download PDF</button></div>
  <div class="acts"><button class="btn o" onclick="dsReset('inv')">New invoice</button><button class="btn o" onclick="dsPreview()">${I('file',16)} Refresh preview</button></div>
 </div><div class="ds-preview panel card"><div class="ds-preview-head"><b>Live A4 Tally Preview</b><span class="pill">A4 • 210 × 297 mm</span></div><div class="a4-live" id="dsPreview"></div></div></div>
 ${dsRegister('inv')}`}

/* ---------- A4 studio: quotation tab ---------- */
function dsQuoteTab(){const d=DS.quo;
 return`<div class="ds-studio"><div class="ds-form panel card">
  <div class="ds-form-head"><div><h3>${d.id?'Edit':'New'} Quotation</h3><p class="muted">Estimate • valid till • terms &amp; conditions</p></div><span class="pill ${d.id?'ok':'low'}">${d.id?'Saved':'Draft'}</span></div>
  <div class="fg">
   ${dsField('Party Name',d.party,"dsSet('quo','party',this.value)")}
   ${dsField('GSTIN',d.gstin,"dsSet('quo','gstin',this.value)")}
   ${dsField('Mobile',d.phone,"dsSet('quo','phone',this.value)",'tel')}
   ${dsField('Place of Supply',d.pos,"dsSet('quo','pos',this.value)")}
   ${dsField('Quote No.',d.no,"dsSet('quo','no',this.value)")}
   ${dsField('Quote Date',d.date,"dsSet('quo','date',this.value)",'date')}
   ${dsField('Valid Till',d.valid,"dsSet('quo','valid',this.value)",'date')}
   <div class="full"><label class="lb">Party Address</label><input value="${esc(d.addr)}" oninput="dsSet('quo','addr',this.value)" placeholder="Party address"></div>
  </div>
  ${dsItemEditor('quo')}
  <div class="ds-mini-totals" id="dsTotals">${dsTotalsBox('quo')}</div>
  <div class="fg"><div class="full"><label class="lb">Terms &amp; Conditions</label><input value="${esc(d.terms)}" oninput="dsSet('quo','terms',this.value)" placeholder="Payment terms, delivery time, validity…"></div></div>
  <div class="acts"><button class="btn b" onclick="dsSave('quo')">${I('check',17)} Save Quotation</button><button class="btn o" onclick="dsPrint('quo')">${I('printer',17)} Print</button><button class="btn o" onclick="dsPrint('quo')">${I('down',17)} Download PDF</button></div>
  <div class="acts"><button class="btn o" onclick="dsReset('quo')">New quotation</button>${d.id?`<button class="btn y" onclick="dsConvert('${d.id}')">${I('zap',17)} Convert to Tax Invoice</button>`:''}</div>
 </div><div class="ds-preview panel card"><div class="ds-preview-head"><b>Live A4 Preview</b><span class="pill">A4 • estimate</span></div><div class="a4-live" id="dsPreview"></div></div></div>
 ${dsRegister('quo')}`}

/* ---------- history registers ---------- */
function dsRegRows(kind){const arr=DocStore.load()[DS_KEYS[kind]]||[],q=DS.q.trim().toLowerCase();const list=arr.filter(d=>!q||[d.no,d.party,d.consignee,d.billNo,d.phone].some(v=>String(v||'').toLowerCase().includes(q)));
 if(!list.length)return`<div class="emptybox">No ${DS_TITLES[kind].toLowerCase()} yet.</div>`;
 return list.map(d=>{const name=d.party||d.consignee||'—',amt=kind==='chal'?dsChallanTotals(d.items).total:kind==='cn'?dsCreditTotals(d.items).total:dsTotals(d.items).total;
  return`<div class="doc-reg-row"><div class="doc-reg-main"><b>${esc(d.no||'—')}</b><small>${esc(name)} • ${d.t?fmtD(d.t):dsDateF(dsDateT(d.date))}${d.billNo?' • Bill #'+esc(d.billNo):''}${d.converted?' • converted':''}</small></div><div class="doc-reg-amt">${inr(amt)}</div><div class="doc-reg-acts"><button title="Open" onclick="dsOpen('${kind}','${d.id}')">${I('file',15)}</button><button title="Print / PDF" onclick="dsPrint('${kind}','${d.id}')">${I('printer',15)}</button>${kind==='quo'?`<button class="conv" title="Convert to invoice" onclick="dsConvert('${d.id}')">${I('zap',15)}</button>`:''}<button class="del" title="Delete" onclick="dsDel('${kind}','${d.id}')">${I('x',15)}</button></div></div>`}).join('')}
function dsRegister(kind){const arr=DocStore.load()[DS_KEYS[kind]]||[];return`<div class="panel card ds-register"><div class="ds-reg-head"><div><h3>${DS_TITLES[kind]} <small>${arr.length}</small></h3><p class="muted">Searchable history register</p></div><div class="sf">${I('search',16)}<input placeholder="Search no. or party…" value="${esc(DS.q)}" oninput="DS.q=this.value;$('#dsRegRows').innerHTML=dsRegRows('${kind}')"></div></div><div id="dsRegRows">${dsRegRows(kind)}</div></div>`}

/* ---------- save / open / convert / delete ---------- */
function dsRememberBank(d){const s=DB.d.set;s.bankName=d.bankName||'';s.bankAcc=d.bankAcc||'';s.bankIfsc=d.bankIfsc||'';s.bankBranch=d.bankBranch||'';if(d.upiId)s.upiId=d.upiId;if(d.upiName)s.upiName=d.upiName}
function dsSave(kind){const d=dsState(kind);if(!d)return;
 if(kind==='inv'){if(!String(d.party).trim())return toast('Enter the party name');if(!(d.items||[]).some(i=>String(i.name).trim()&&+i.qty>0))return toast('Add at least one item');
  const doc=JSON.parse(JSON.stringify(d));doc.t=dsDateT(doc.date);doc.total=dsTotals(doc.items).total;if(!doc.id){doc.id=uid();const n=DocStore.take('inv');if(!String(doc.no).trim())doc.no='INV-'+dsPad(n)}doc.updated=Date.now();DocStore.upsert('inv',doc);DS.inv=doc;dsRememberBank(doc);DB.save();toast('Invoice '+doc.no+' saved');render();return doc}
 if(kind==='quo'){if(!String(d.party).trim())return toast('Enter the party name');if(!(d.items||[]).some(i=>String(i.name).trim()&&+i.qty>0))return toast('Add at least one item');
  const doc=JSON.parse(JSON.stringify(d));doc.t=dsDateT(doc.date);doc.validT=dsDateT(doc.valid);doc.total=dsTotals(doc.items).total;if(!doc.id){doc.id=uid();const n=DocStore.take('quo');if(!String(doc.no).trim())doc.no='QTN-'+dsPad(n)}doc.updated=Date.now();DocStore.upsert('quo',doc);DS.quo=doc;toast('Quotation '+doc.no+' saved');render();return doc}
 if(kind==='chal'){if(!String(d.consignee).trim())return toast('Enter the consignee name');if(!(d.items||[]).some(i=>String(i.name).trim()&&+i.qty>0))return toast('Add at least one item');
  const doc=JSON.parse(JSON.stringify(d));doc.t=dsDateT(doc.date);doc.total=dsChallanTotals(doc.items).total;if(!doc.id){doc.id=uid();const n=DocStore.take('chal');if(!String(doc.no).trim())doc.no='DC-'+dsPad(n)}doc.updated=Date.now();DocStore.upsert('chal',doc);DS.chl=doc;toast('Challan '+doc.no+' saved');render();return doc}
 return dsSaveCredit()}

function dsSaveCredit(){const d=DS.cn;if(!d)return;if(!d.billId)return toast('Select the original bill');
 const items=(d.items||[]).filter(i=>+i.qty>0).map(i=>({...i}));if(!items.length)return toast('Enter at least one return quantity');
 const t=dsCreditTotals(items),doc=JSON.parse(JSON.stringify(d)),old=doc.id?DocStore.get('cn',doc.id):null;
 doc.items=items;doc.total=t.total;doc.t=dsDateT(doc.date);if(!doc.id){doc.id=uid();const n=DocStore.take('cn');if(!String(doc.no).trim())doc.no='CN-'+dsPad(n)}doc.updated=Date.now();
 const bill=DB.d.bills.find(x=>x.id===doc.billId),oldQ={},newQ={};
 if(old){(old.items||[]).forEach(i=>oldQ[i.id]=(oldQ[i.id]||0)+(+i.qty||0))}
 items.forEach(i=>newQ[i.id]=(newQ[i.id]||0)+(+i.qty||0));
 Object.keys(Object.assign({},oldQ,newQ)).forEach(id=>{const delta=(newQ[id]||0)-(oldQ[id]||0);if(!delta)return;
  const p=DB.d.prods.find(x=>x.id===id);if(p){p.stock=(+p.stock||0)+delta;if(typeof StockLog!=='undefined')StockLog.log(p.id,p.name,delta,'Credit note',doc.no,p.stock)}
  const bi=bill&&(bill.items||[]).find(x=>x.id===id);if(bi)bi.rq=Math.max(0,(+bi.rq||0)+delta)});
 if(doc.custId&&typeof Ledger!=='undefined'){
  if(old&&old.ledgerId)Ledger.del('cust',doc.custId,old.ledgerId);
  const ent=Ledger.add('cust',doc.custId,'credit',t.total,'Credit note '+doc.no,doc.t);doc.ledgerId=ent.id;Ledger.sync('cust',doc.custId)}
 DocStore.upsert('cn',doc);DS.cn=doc;
 DB.save();toast('Credit note '+doc.no+' saved • '+inr(t.total)+' adjusted');render();return doc}

function dsOpen(kind,id){const d=DocStore.get(kind,id);if(!d)return toast('Document not found');const copy=JSON.parse(JSON.stringify(d));
 if(kind==='inv'){DS.inv=copy;DS.tab='invoice';go('a4templates')}
 else if(kind==='quo'){DS.quo=copy;DS.tab='quote';go('a4templates')}
 else if(kind==='chal'){DS.chl=copy;go('challan')}
 else{DS.cn=copy;go('creditnote')}}

function dsConvert(id){const q=DocStore.get('quo',id);if(!q)return toast('Quotation not found');if(!(q.items||[]).some(i=>String(i.name).trim()&&+i.qty>0))return toast('This quotation has no items');
 const inv=dsNewInv({party:q.party,gstin:q.gstin,phone:q.phone,addr:q.addr,pos:q.pos,items:q.items.map(i=>({...i})),note:q.note||q.terms||'',pay:'Credit'});
 inv.id=uid();inv.no='INV-'+dsPad(DocStore.take('inv'));inv.date=dsDateISO();inv.t=dsDateT(inv.date);inv.total=dsTotals(inv.items).total;inv.fromQuote=q.no||'';inv.updated=Date.now();
 DocStore.upsert('inv',inv);q.converted=Date.now();q.convertedTo=inv.id;DocStore.upsert('quo',q);
 DS.inv=inv;DS.tab='invoice';render();toast('Quotation converted to '+inv.no);return inv}

function dsDel(kind,id){Dlg.confirm('Delete this '+DS_TITLES[kind].replace(/s$/,'').toLowerCase()+'? This cannot be undone.',()=>{
 const d=kind==='cn'?DocStore.get('cn',id):null;
 if(d){const bill=DB.d.bills.find(x=>x.id===d.billId);
  (d.items||[]).forEach(i=>{const q=+(+i.qty||0);if(!q)return;
   const p=DB.d.prods.find(x=>x.id===i.id);if(p){p.stock=(+p.stock||0)-q;if(typeof StockLog!=='undefined')StockLog.log(p.id,p.name,-q,'Credit note deleted',d.no,p.stock)}
   const bi=bill&&(bill.items||[]).find(x=>x.id===i.id);if(bi)bi.rq=Math.max(0,(+bi.rq||0)-q)});
  if(d.custId&&d.ledgerId&&typeof Ledger!=='undefined'){Ledger.del('cust',d.custId,d.ledgerId);Ledger.sync('cust',d.custId)}
  DB.save()}
 DocStore.del(kind,id);const cur=dsState(kind);if(cur&&cur.id===id){if(kind==='inv')DS.inv=dsNewInv();else if(kind==='quo')DS.quo=dsNewQuote();else if(kind==='chal')DS.chl=dsNewChallan();else DS.cn=dsNewCredit()}
 render();toast(kind==='cn'?'Credit note deleted • stock and ledger reversed':'Deleted')},{yes:'Delete',danger:1})}

function dsReset(kind){if(kind==='inv')DS.inv=dsNewInv();else if(kind==='quo')DS.quo=dsNewQuote();else if(kind==='chal')DS.chl=dsNewChallan();else DS.cn=dsNewCredit();render()}

async function dsPrint(kind,id){let d=id?DocStore.get(kind,id):dsState(kind);if(!d)return toast('Document not found');
 if(!id&&kind==='inv'&&!String(d.party).trim())return toast('Enter the party name');
 if(!id&&kind==='quo'&&!String(d.party).trim())return toast('Enter the party name');
 if(!id&&kind==='chal'&&!String(d.consignee).trim())return toast('Enter the consignee name');
 if(!id&&kind==='cn'){const items=(d.items||[]).filter(i=>+i.qty>0);if(!items.length)return toast('Enter at least one return quantity');d=Object.assign({},d,{items});d.total=dsCreditTotals(items).total}
 let html=dsHtmlFor(kind,d);if(kind==='inv')html=await dsInjectQr(html,dsUpiUri(d));
 Print.raw(html,'A4',0);toast('Choose Save as PDF in the print dialog')}

/* ---------- page routes ---------- */
V.a4templates=()=>{dsEnsure();const invN=(DocStore.load().invoices||[]).length,quoN=(DocStore.load().quotes||[]).length;
 return`<div class="pagehead"><div><h1>A4 Document Studio</h1><p>Tally-style tax invoices, quotations &amp; history registers</p></div><button class="btn o sm" onclick="go('settings')">${I('sliders',15)} Settings</button></div>
 <div class="seg dstabs"><button class="${DS.tab==='invoice'?'on':''}" onclick="DS.tab='invoice';render()">Tax Invoices <small>Tally style • ${invN}</small></button><button class="${DS.tab==='quote'?'on':''}" onclick="DS.tab='quote';render()">Quotations / Estimates <small>${quoN} saved</small></button></div>
 ${DS.tab==='invoice'?dsInvoiceTab():dsQuoteTab()}`};

V.challan=()=>{dsEnsure();const n=(DocStore.load().challans||[]).length;
 return`<div class="pagehead"><div><h1>Delivery Challan &amp; E-Way Bill</h1><p>Consignee, transporter, vehicle and e-way details</p></div><button class="btn o sm" onclick="dsReset('chal')">+ New</button></div>
 <div class="ds-studio"><div class="ds-form panel card"><div class="ds-form-head"><div><h3>${DS.chl.id?'Edit':'New'} Delivery Challan</h3><p class="muted">A4 challan / e-way slip • saved history</p></div><span class="pill ${DS.chl.id?'ok':'low'}">${DS.chl.id?'Saved':'Draft'}</span></div>
  <div class="fg">${dsField('Consignee Name',DS.chl.consignee,"dsSet('chal','consignee',this.value)")}${dsField('Mobile',DS.chl.phone,"dsSet('chal','phone',this.value)",'tel')}${dsField('GSTIN',DS.chl.gstin,"dsSet('chal','gstin',this.value)")}${dsField('Place of Supply',DS.chl.pos,"dsSet('chal','pos',this.value)")}${dsField('Challan No.',DS.chl.no,"dsSet('chal','no',this.value)")}${dsField('Challan Date',DS.chl.date,"dsSet('chal','date',this.value)",'date')}${dsField('Transporter Name',DS.chl.transport,"dsSet('chal','transport',this.value)")}${dsField('Vehicle No.',DS.chl.vehicle,"dsSet('chal','vehicle',this.value)")}${dsField('E-Way Bill No.',DS.chl.eway,"dsSet('chal','eway',this.value)")}${dsField('Distance (km)',DS.chl.distance,"dsSet('chal','distance',this.value)",'number')}<div class="full"><label class="lb">Consignee Address</label><input value="${esc(DS.chl.addr)}" oninput="dsSet('chal','addr',this.value)" placeholder="Delivery address"></div><div class="full"><label class="lb">Notes</label><input value="${esc(DS.chl.notes)}" oninput="dsSet('chal','notes',this.value)" placeholder="Optional declaration"></div></div>
  ${dsItemEditor('chal')}<div class="ds-mini-totals" id="dsTotals">${dsTotalsBox('chal')}</div>
  <div class="acts"><button class="btn b" onclick="dsSave('chal')">${I('check',17)} Save Challan</button><button class="btn o" onclick="dsPrint('chal')">${I('printer',17)} Print</button><button class="btn o" onclick="dsPrint('chal')">${I('down',17)} Download PDF</button></div>
 </div><div class="ds-preview panel card"><div class="ds-preview-head"><b>Live A4 Challan Preview</b><span class="pill">${n} saved</span></div><div class="a4-live" id="dsPreview"></div></div></div>
 ${dsRegister('chal')}`};

V.creditnote=()=>{dsEnsure();const bills=DB.d.bills.filter(b=>!b.cancelled).slice(0,80),n=(DocStore.load().credits||[]).length;
 return`<div class="pagehead"><div><h1>Credit Note / Sales Return</h1><p>Link a bill, refund items and adjust the party balance</p></div><button class="btn o sm" onclick="dsReset('cn')">+ New</button></div>
 <div class="ds-studio"><div class="ds-form panel card"><div class="ds-form-head"><div><h3>${DS.cn.id?'Edit':'New'} Credit Note</h3><p class="muted">Refund • stock restore • ledger adjustment</p></div><span class="pill ${DS.cn.id?'ok':'low'}">${DS.cn.id?'Saved':'Draft'}</span></div>
  <div class="fg"><div class="full"><label class="lb">Original Bill</label><select onchange="dsBillPick(this.value)"><option value="">Select original bill…</option>${bills.map(b=>`<option value="${b.id}" ${DS.cn.billId===b.id?'selected':''}>#${b.no} • ${esc(b.cust||b.note||'Walk-in')} • ${inr(b.total)}</option>`).join('')}</select></div>
   ${dsField('Credit Note No.',DS.cn.no,"dsSet('cn','no',this.value)")}${dsField('Date',DS.cn.date,"dsSet('cn','date',this.value)",'date')}${dsField('Party Name',DS.cn.party,"dsSet('cn','party',this.value)")}${dsField('Mobile',DS.cn.phone,"dsSet('cn','phone',this.value)",'tel')}
   <div><label class="lb">Reason</label><select onchange="dsSet('cn','reason',this.value)">${['Sales return','Damaged goods','Rate difference','Order cancelled','Other'].map(r=>`<option ${DS.cn.reason===r?'selected':''}>${r}</option>`).join('')}</select></div>
   <div class="full"><label class="lb">Party Address</label><input value="${esc(DS.cn.addr)}" oninput="dsSet('cn','addr',this.value)" placeholder="Party address"></div>
   <div class="full"><label class="lb">Notes</label><input value="${esc(DS.cn.notes)}" oninput="dsSet('cn','notes',this.value)" placeholder="Optional note printed on the credit note"></div></div>
  ${dsItemEditor('cn')}<div class="ds-mini-totals" id="dsTotals">${dsTotalsBox('cn')}</div>
  <p class="muted" style="font-size:12px;margin:4px 0 0">Saving restores stock for the returned quantities and posts a credit entry to the customer ledger.</p>
  <div class="acts"><button class="btn b" onclick="dsSave('cn')">${I('check',17)} Save &amp; Adjust Balance</button><button class="btn o" onclick="dsPrint('cn')">${I('printer',17)} Print</button><button class="btn o" onclick="dsPrint('cn')">${I('down',17)} Download PDF</button></div>
 </div><div class="ds-preview panel card"><div class="ds-preview-head"><b>Live A4 Credit Note Preview</b><span class="pill">${n} saved</span></div><div class="a4-live" id="dsPreview"></div></div></div>
 ${dsRegister('cn')}`};

function dsBillPick(id){const old=DS.cn||{},fresh=dsNewCredit(id);DS.cn=Object.assign(fresh,{no:old.no||fresh.no,date:old.date||fresh.date,reason:old.reason||fresh.reason,notes:old.notes||fresh.notes});render()}

/* The old quotation route now opens the dedicated Quotation tab. */
V.quotation=()=>{dsEnsure();DS.tab='quote';return V.a4templates()};

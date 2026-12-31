/* STOCK: live inventory, quick +/- adjustment, reason codes, movement history,
   purchase entry and offline-friendly Excel/CSV bulk import + export. */
let SQ='',SC='All',SLOW=0,SOUT=0,SSORT='',SIMP=[],SIMP_HAS={},SIMP_BAD=0;

/* ---- local movement log (small, capped, offline) ---- */
const StockLog={
 KEY:'mx_stock_mv_v1',_c:null,cap:800,
 all(){if(this._c)return this._c;try{this._c=JSON.parse(localStorage.getItem(this.KEY))||[]}catch(e){this._c=[]}return this._c},
 save(l){this._c=l;try{localStorage.setItem(this.KEY,JSON.stringify(l))}catch(e){}},
 log(pid,name,delta,reason,note,after){const l=this.all();
  l.unshift({id:uid(),t:Date.now(),pid,name,delta:+delta,reason:reason||'Adjust',note:note||'',after:after==null?null:after});
  if(l.length>this.cap)l.length=this.cap;this.save(l)},
 isQuick(m){return !!m&&(m.q===1||m.reason==='Quick add'||m.reason==='Quick remove')},
 /* Quick taps merge into one entry when the latest entry for the item is a quick
    entry from the last 2 seconds and no bill/purchase happened in between. */
 quick(pid,name,delta,after,lastActivity){const l=this.all(),now=Date.now(),i=l.findIndex(x=>x.pid===pid),m=i>=0?l[i]:null;
  if(m&&this.isQuick(m)&&now-(+m.t||0)<=2000){
   const act=typeof lastActivity==='function'?(+lastActivity()||0):(+lastActivity||0);
   if(!(act>+m.t)){const nd=(+m.delta||0)+(+delta||0);
    if(!nd){l.splice(i,1);this.save(l);return}
    m.delta=nd;m.after=after==null?null:after;m.t=now;m.q=1;m.name=name;m.reason=nd>0?'Quick add':'Quick remove';
    this.save(l);return}}
  l.unshift({id:uid(),t:now,pid,name,delta:+delta,reason:delta>0?'Quick add':'Quick remove',note:'+ / − button',after:after==null?null:after,q:1});
  if(l.length>this.cap)l.length=this.cap;this.save(l)}
};

const stkLow=p=>p.stock<=p.min;
const stkVal=p=>Math.max(0,+p.stock||0)*(+p.cost||0);
const stkPill=p=>`<span class="pill ${p.stock<=0?'bad':p.stock<=p.min?'low':'ok'}">${p.stock<=0?'Out':p.stock}</span>`;
const stkCat=c=>c||'Uncategorised';
function stockStats(){const D=DB.d,low=D.prods.filter(stkLow),out=D.prods.filter(p=>p.stock<=0);
 return{n:D.prods.length,low:low.length,out:out.length,val:D.prods.reduce((s,p)=>s+stkVal(p),0),
  sale:D.prods.reduce((s,p)=>s+Math.max(0,+p.stock||0)*(+p.price||0),0)}}
function stockAlert(){const low=DB.d.prods.filter(stkLow);if(!low.length)return '';
 return `<div class="hd-alert" onclick="SLOW=1;SOUT=0;render()"><span class="hd-ic">${I('alert',18)}</span><div><b>${low.length} item${low.length===1?'':'s'} low on stock</b><small>${esc(low.slice(0,3).map(p=>p.name).join(', '))}${low.length>3?'…':''}</small></div>${I('right',16)}</div>`}

function stockFiltered(){const D=DB.d,q=SQ.trim().toLowerCase();
 const l=D.prods.filter(p=>{
  if(SC!=='All'&&p.cat!==SC)return false;
  if(SLOW&&!stkLow(p))return false;
  if(SOUT&&!(+p.stock<=0))return false;
  if(q&&!(p.name.toLowerCase().includes(q)||(p.cat||'').toLowerCase().includes(q)||(p.bc||'').toLowerCase()===q))return false;
  return true});
 if(SSORT==='name')l.sort((a,b)=>a.name.localeCompare(b.name));
 else if(SSORT==='qty')l.sort((a,b)=>(+a.stock||0)-(+b.stock||0)||a.name.localeCompare(b.name));
 else if(SSORT==='qtyDesc')l.sort((a,b)=>(+b.stock||0)-(+a.stock||0)||a.name.localeCompare(b.name));
 else if(SSORT==='value')l.sort((a,b)=>stkVal(b)-stkVal(a)||a.name.localeCompare(b.name));
 else l.sort((a,b)=>((stkLow(a)?0:1)-(stkLow(b)?0:1))||a.name.localeCompare(b.name));
 return l}
function stockCount(){const n=stockFiltered().length;return n+' item'+(n===1?'':'s')}
function stockList(){const l=stockFiltered();
 if(!l.length){const any=SQ.trim()||SC!=='All'||SLOW||SOUT;
  return `<div class="emptybox">No items found${any?'<br><button type="button" class="stk-clear" onclick="stockClearFilters()">Clear filters</button>':''}</div>`}
 return `<div class="list">${l.map(p=>`<div class="card li stock-li">
  <div class="stock-main"><h4 class="stock-nm">${esc(p.name)}</h4><div class="stock-sub">${esc(stkCat(p.cat))} • Cost ${inr(p.cost)} • Sell ${inr(p.price)}</div><div class="stock-alert ${(stkLow(p)||p.stock<=0)?'low':''}">Alert at ${p.min||0}</div></div>
  <div class="stock-side"><div class="qmini"><button class="minus" onclick="event.stopPropagation();stockQuick('${p.id}',-1)" aria-label="Decrease stock">${I('minus',16)}</button><span>${p.stock}</span><button class="plus" onclick="event.stopPropagation();stockQuick('${p.id}',1)" aria-label="Increase stock">${I('plus',16)}</button></div>
   <button type="button" class="stock-more" onclick="event.stopPropagation();stockRowMenu(this,'${p.id}')" aria-label="Item actions" title="Item actions">${I('dots',20)}</button></div>
 </div>`).join('')}</div>`}
function stockRowMenu(btn,id){if(!DB.d.prods.find(x=>x.id===id))return;
 mxMenu(btn,[{value:'adjust',label:'Adjust stock'},{value:'history',label:'Stock history'},{value:'edit',label:'Edit item'}],'',v=>{
  if(v==='adjust')adjForm(id);else if(v==='history')stockHistSheet(id);else if(v==='edit')prodForm(id)},'Item actions')}

function stockRefresh(){const el=$('#slist');if(el)el.innerHTML=stockList();
 const s=stockStats(),set=(id,v)=>{const e=$('#'+id);if(e)e.textContent=v};
 set('stkItems',s.n);set('stkValue',inr(s.val));set('stkSale',inr(s.sale));set('stkLow',s.low);set('stkOut',s.out);
 const l=$('#stkLow');if(l)l.className=s.low?'danger':'';
 const o=$('#stkOut');if(o)o.className=s.out?'danger':'';
 const al=$('#stkAlert');if(al)al.innerHTML=stockAlert();
 const lc=$('#stkLowChip');if(lc)lc.textContent='Low stock ('+s.low+')';
 const oc=$('#stkOutChip');if(oc)oc.textContent='Out of stock ('+s.out+')';
 const cnt=$('#stkCount');if(cnt)cnt.textContent=stockCount()}

function setStockCat(c){SC=c;render()}
function stockSearch(v){SQ=v;const el=$('#slist');if(el)el.innerHTML=stockList();const c=$('#stkCount');if(c)c.textContent=stockCount()}
function stockToggleLow(){SLOW=SLOW?0:1;render()}
function stockToggleOut(){SOUT=SOUT?0:1;render()}
function stockCardLow(){SLOW=1;SOUT=0;render()}
function stockCardOut(){SOUT=1;SLOW=0;render()}
function stockClearFilters(){SQ='';SC='All';SLOW=0;SOUT=0;render()}
function stockCatMenu(btn){const opts=[{value:'All',label:'All categories'}].concat((DB.d.cats||[]).map(c=>({value:c,label:c})));
 mxMenu(btn,opts,SC,v=>setStockCat(v),'Category')}
function stockSortMenu(btn){mxMenu(btn,[{value:'name',label:'Name (A-Z)'},{value:'qty',label:'Quantity (low to high)'},{value:'qtyDesc',label:'Quantity (high to low)'},{value:'value',label:'Value (high to low)'}],SSORT,v=>{SSORT=v;render()},'Sort by')}

/* ---- scan to add stock (reuses shared mxScan camera helper) ---- */
let SSC='',SSBusy=false;
function stockScan(){mxScan({continuous:true,onResult:stockScanCode})}
function stockScanFind(code){const c=String(code||'').trim().toLowerCase();if(!c)return null;
 return DB.d.prods.find(p=>String(p.bc||'').trim().toLowerCase()===c)||null}
function stockScanCode(code){const c=String(code||'').trim();if(!c)return;SSC=c;const p=stockScanFind(c);if(p)stockScanSheet(p);else stockScanNew(c)}
function stockScanSheet(p){openSheet(`<h3>Add stock</h3><p class="mut" style="margin:4px 0 12px">${esc(p.name)}</p>
 <div class="ln"><span>Current stock</span><b>${p.stock}</b></div>
 <div class="fg" style="margin-top:10px"><div class="full"><label class="lb">Quantity to add</label><input id="ssQty" type="number" inputmode="numeric" min="1" step="1" value="1"></div></div>
 <div class="pe-err" id="ssErr"></div>
 <div class="acts"><button class="btn o" onclick="closeAll()">Cancel</button><button class="btn b" onclick="stockScanSave('${p.id}')">Save</button></div>`);
 setTimeout(()=>{const e=$('#ssQty');if(e){e.focus();try{e.select()}catch(x){}}},300)}
function stockScanSave(id){const p=DB.d.prods.find(x=>x.id===id);if(!p||SSBusy)return;
 const raw=$('#ssQty')?$('#ssQty').value:'',q=+raw,err=$('#ssErr');
 if(raw===''||!isFinite(q)||q<=0){if(err){err.style.display='block';err.textContent='Enter a quantity greater than 0'}return}
 SSBusy=true;p.stock=(+p.stock||0)+q;
 StockLog.log(p.id,p.name,q,'Scan add',SSC?'Barcode '+SSC:'Scan',p.stock);
 DB.save();SSBusy=false;
 if($('#slist'))stockRefresh();
 toast('Stock added');stockScan()}
function stockScanNew(code){openSheet(`<h3>New barcode</h3><p class="mut" style="margin:4px 0 10px">This barcode is not linked to any item yet.</p>
 <div class="ln"><span>Barcode</span><b>${esc(code)}</b></div>
 <div class="acts"><button class="btn o" onclick="stockScan()">Skip</button><button class="btn b" onclick="stockScanCreate()">Create item</button></div>`)}
function stockScanCreate(){const code=SSC;closeAll();prodForm('',code)}

/* ---- stock take: scan/search items, enter counted qty, apply differences ---- */
let STKT=null;
function stockTakeOpen(){STKT={rows:[]};stockTakeRender()}
function stockTakeSheetHtml(){
 return `<div class="stk-take-sheet"><h3>Stock take</h3><p class="mut" style="margin:4px 0 10px">Scan or search each item, enter the counted quantity, then apply.</p>
  <div class="stk-take-search"><div class="sf">${I('search',18)}<input id="stkTakeSearch" placeholder="Search item or scan barcode…" autocomplete="off" oninput="stockTakeSearch(this.value)"></div><button type="button" class="pp-scan" onclick="stockTakeScan()" aria-label="Scan item" title="Scan item">${I('scan',18)}</button></div>
  <div class="stk-take-sug" id="stkTakeSug"></div>
  <div id="stkTakeRows">${stockTakeRowsHtml()}</div>
  <div class="stk-take-sum" id="stkTakeSum">${stockTakeSummaryHtml()}</div>
  <div class="acts"><button class="btn o" onclick="stockTakeCancel()">Cancel</button><button class="btn b" onclick="stockTakeApply()">Apply</button></div></div>`}
function stockTakeRender(){openSheet(stockTakeSheetHtml(),undefined,()=>{const ov=$('#ov');if(ov)ov.onclick=()=>mxOvCloseTop('user')});
 const sx=document.querySelector('#sheet-body .sx');if(sx)sx.onclick=()=>stockTakeCancel();
 const ov=$('#ov');if(ov)ov.onclick=()=>stockTakeCancel()}
function stockTakeRowsHtml(){if(!STKT||!STKT.rows.length)return '<div class="emptybox">Scan a barcode or search an item to start counting.</div>';
 return STKT.rows.map(r=>{const d=(+r.count||0)-(+r.sys||0),cls=d>0?'pos':d<0?'neg':'zero';
  return `<div class="stk-take-row" id="stkTakeRow-${r.id}"><div class="stk-take-rowhead"><b>${esc(r.name)}</b><button type="button" class="stk-take-del" onclick="stockTakeRemove('${r.id}')" aria-label="Remove">${I('x',14)}</button></div>
   <div class="stk-take-grid"><div><span>System</span><b class="stk-take-sys">${r.sys}</b></div><label><span>Counted</span><input id="stkTakeQty-${r.id}" type="number" inputmode="numeric" min="0" value="${r.count}" oninput="stockTakeCount('${r.id}',this.value)"></label><div class="stk-take-diff"><span>Diff</span><b id="stkTakeDiff-${r.id}" class="${cls}">${d>0?'+':''}${d}</b></div></div></div>`}).join('')}
function stockTakeSummaryHtml(){const rows=STKT&&STKT.rows||[],n=rows.length,total=rows.reduce((s,r)=>s+((+r.count||0)-(+r.sys||0)),0),cls=total>0?'pos':total<0?'neg':'zero';
 return `<span class="stk-take-chip">Items counted <b>${n}</b></span><span class="stk-take-chip">Total difference <b class="${cls}">${total>0?'+':''}${total}</b></span>`}
function stockTakeSearch(v){const box=$('#stkTakeSug');if(!box)return;const q=String(v||'').trim().toLowerCase();
 if(!q){box.innerHTML='';return}
 const l=DB.d.prods.filter(p=>p.name.toLowerCase().includes(q)||String(p.bc||'').toLowerCase()===q).slice(0,6);
 box.innerHTML=l.length?l.map(p=>`<button type="button" class="ds-sug-row" onclick="stockTakePick('${p.id}')"><span>${esc(p.name)}</span><small>Stock ${p.stock}${p.bc?' • '+esc(p.bc):''}</small></button>`).join(''):'<div class="ln"><span>No items found</span></div>'}
function stockTakePick(id){const p=DB.d.prods.find(x=>x.id===id);if(p)stockTakeAdd(p)}
function stockTakeAdd(p){if(!STKT)STKT={rows:[]};let r=STKT.rows.find(x=>x.id===p.id);
 if(r)r.count=(+r.count||0)+1;else{const sys=+p.stock||0;r={id:p.id,name:p.name,sys,count:sys};STKT.rows.push(r)}
 stockTakeRender();stockTakeFocus(r.id)}
function stockTakeFocus(id){setTimeout(()=>{const row=$('#stkTakeRow-'+id);if(row&&row.scrollIntoView){try{row.scrollIntoView({block:'nearest',behavior:'smooth'})}catch(e){}}const inp=$('#stkTakeQty-'+id);if(inp){inp.focus();try{inp.select()}catch(e){}}},80)}
function stockTakeRemove(id){if(!STKT)return;STKT.rows=STKT.rows.filter(x=>x.id!==id);stockTakeRender()}
function stockTakeCount(id,val){const r=STKT&&STKT.rows.find(x=>x.id===id);if(!r)return;r.count=val===''?0:Math.max(0,+val||0);
 const d=(+r.count||0)-(+r.sys||0),el=$('#stkTakeDiff-'+id);if(el){el.className=d>0?'pos':d<0?'neg':'zero';el.textContent=(d>0?'+':'')+d}
 const sum=$('#stkTakeSum');if(sum)sum.innerHTML=stockTakeSummaryHtml()}
function stockTakeScan(){if(!STKT)STKT={rows:[]};mxScan({continuous:true,onResult:stockTakeScanCode,onClose:reason=>{const ov=$('#ov');if(ov)ov.onclick=()=>mxOvCloseTop('user');if(reason!=='all'&&reason!=='nav'&&reason!=='replace')stockTakeRender()}});
 const ov=$('#ov');if(ov)ov.onclick=()=>mxScanCleanup(true)}
function stockTakeScanCode(code){const p=stockScanFind(code);mxScanCleanup(true);if(!p){toast('Item not found for this barcode');stockTakeRender();return}stockTakeAdd(p)}
async function stockTakeApply(){const rows=STKT&&STKT.rows||[];if(!rows.length)return toast('Scan or add items first');
 const changes=rows.filter(r=>(+r.count||0)!==(+r.sys||0));if(!changes.length)return toast('No differences to apply');
 const ok=await mxConfirm(`Adjust stock for ${changes.length} item${changes.length===1?'':'s'}?`,{title:'Apply stock take',okText:'Apply'});
 if(!ok)return;let n=0;
 changes.forEach(r=>{const d=stockApplyAdjust(r.id,r.count,'Stock take','Counted '+r.count);if(d!==null&&d!==0)n++});
 DB.save();STKT={rows:[]};closeAll();const ov=$('#ov');if(ov)ov.onclick=()=>mxOvCloseTop('user');render();
 toast(`${n} item${n===1?'':'s'} adjusted`)}
async function stockTakeCancel(){if(STKT&&STKT.rows.length){const ok=await mxConfirm('Discard stock take?',{title:'Discard stock take',okText:'Discard',danger:true});if(!ok)return}
 STKT={rows:[]};closeAll();const ov=$('#ov');if(ov)ov.onclick=()=>mxOvCloseTop('user')}

V.stock=()=>{const D=DB.d;
 if(SC!=='All'&&!D.cats.includes(SC))SC='All';
 const s=stockStats(),sortTxt={name:'Name',qty:'Qty ↑',qtyDesc:'Qty ↓',value:'Value'}[SSORT]||'Low stock',n=stockFiltered().length;
 return `<div class="stock-page"><div class="pagehead"><div><h1>Inventory</h1><p>${s.n} items • ${s.low} low stock alert${s.low===1?'':'s'}</p></div><div class="acts" style="margin:0"><button class="btn o sm" onclick="stockBulkSheet()">${I('file',16)} Excel</button><button class="btn b sm" onclick="buyForm()">+ Purchase</button></div></div>
 <div class="stockstats">
  <div><small>Total items</small><b id="stkItems">${s.n}</b></div>
  <div><small>Stock value</small><b id="stkValue">${inr(s.val)}</b></div>
  <div><small>Sale value</small><b id="stkSale">${inr(s.sale)}</b></div>
  <div class="stat-tap" onclick="stockCardLow()"><small>Low stock</small><b id="stkLow" class="${s.low?'danger':''}">${s.low}</b></div>
  <div class="stat-tap" onclick="stockCardOut()"><small>Out of stock</small><b id="stkOut" class="${s.out?'danger':''}">${s.out}</b></div>
 </div>
 <div id="stkAlert">${stockAlert()}</div>
 <div class="stock-sticky">
 <div class="stock-search"><div class="sf">${I('search',18)}<input placeholder="Search item or barcode" value="${esc(SQ)}" oninput="stockSearch(this.value)"></div><button type="button" class="stock-scan" onclick="stockScan()" aria-label="Scan to add stock" title="Scan to add stock">${I('scan',20)}</button></div>
 <div class="pp-chips stock-chips">
  <button type="button" class="pp-chip" onclick="stockTakeOpen()">${I('list',14)} Stock take</button>
  <button type="button" class="pp-chip ${SC!=='All'?'on':''}" onclick="stockCatMenu(this)" aria-haspopup="menu" aria-expanded="false"><span>${SC==='All'?'All categories':esc(SC)}</span>${I('chev',12)}</button>
  <button type="button" class="pp-chip ${SLOW?'on':''}" onclick="stockToggleLow()" id="stkLowChip">Low stock (${s.low})</button>
  <button type="button" class="pp-chip ${SOUT?'on':''}" onclick="stockToggleOut()" id="stkOutChip">Out of stock (${s.out})</button>
  <button type="button" class="pp-chip" onclick="stockSortMenu(this)" aria-haspopup="menu" aria-expanded="false"><span>Sort: ${sortTxt}</span>${I('chev',12)}</button>
 </div>
 </div>
 <div class="stk-count" id="stkCount">${n} item${n===1?'':'s'}</div>
 <div id="slist">${stockList()}</div>
 <div class="panel card"><h3>Recent purchases</h3>${D.buys.slice(0,10).map(b=>`<div class="ln"><span>${esc(b.name)} × ${b.qty} <small>(${esc(b.sup||'—')}) ${fmtD(b.t)}</small></span><b>${inr(b.qty*b.cost)}</b></div>`).join('')||'<p class="muted">No purchases yet</p>'}
  <div class="acts"><button class="btn o" onclick="stockHistSheet()">${I('clock',17)} Movement history</button></div></div>
</div>`};

/* ---- quick +/- and reason-coded adjustment ---- */
function stockLastActivity(pid){const D=DB.d;let t=0;
 (D.bills||[]).forEach(b=>{if(b.cancelled)return;const bt=+b.t||0;if(bt>t&&(b.items||[]).some(i=>i.id===pid))t=bt});
 (D.buys||[]).forEach(b=>{const bt=+b.t||0;if(bt>t&&b.pid===pid)t=bt});
 (D.rets||[]).forEach(r=>{const rt=+r.t||0;if(rt>t&&(r.items||[]).some(i=>i.id===pid))t=rt});
 (D.prets||[]).forEach(r=>{const rt=+r.t||0;if(rt>t&&r.pid===pid)t=rt});
 return t}
function stockQuick(id,d){const p=DB.d.prods.find(x=>x.id===id);if(!p)return;
 const n=(+p.stock||0)+d;if(n<0)return toast('Stock cannot go below 0');
 p.stock=n;StockLog.quick(p.id,p.name,d,n,()=>stockLastActivity(p.id));DB.save();
 if($('#slist'))stockRefresh();else if($('#plist'))$('#plist').innerHTML=prodList();
 if(navigator.vibrate)navigator.vibrate(12)}

function adjForm(id){const p=DB.d.prods.find(x=>x.id===id);if(!p)return;
 openSheet(`<div class="adj-sheet"><h3>Adjust: ${esc(p.name)}</h3><p class="adj-help">Set the exact count. A history entry is saved.</p><p class="mut" style="margin:0 0 14px">Current stock: <b>${p.stock}</b> ${p.stock<=p.min?'<span class="pill low">Low</span>':''}</p>
 <div class="fg"><div class="full"><label class="lb">New stock</label><input id="adj" type="number" inputmode="decimal" value="${p.stock}"></div>
 <div class="full"><label class="lb">Reason</label><select id="adjR"><option>Stock take</option><option>Damage / breakage</option><option>Theft / loss</option><option>Purchase correction</option><option>Sale correction</option><option>Customer return</option><option>Supplier return</option><option>Other</option></select></div>
 <div class="full"><label class="lb">Note (optional)</label><input id="adjN" placeholder="e.g. broken packet"></div></div>
 <div class="acts"><button class="btn o" onclick="stockHistSheet('${id}')">${I('clock',16)} History</button><button class="btn b" onclick="adjSave('${id}')">Update stock</button></div>
 <button class="btn o w" onclick="closeAll()">Cancel</button></div>`)}

function stockApplyAdjust(id,n,reason,note){const p=DB.d.prods.find(x=>x.id===id);if(!p)return null;
 const nn=Math.max(0,+n||0),d=nn-(+p.stock||0);if(d)StockLog.log(p.id,p.name,d,reason,note||'',nn);p.stock=nn;return d}

function adjSave(id){const p=DB.d.prods.find(x=>x.id===id);if(!p)return;
 const n=Math.max(0,+$('#adj').value||0),reason=$('#adjR').value,note=$('#adjN').value.trim();
 const d=stockApplyAdjust(id,n,reason,note);DB.save();closeAll();render();
 toast(d?`Stock ${d>0?'+':''}${d} → ${n}`:'Stock unchanged')}

function stockHistory(pid){const D=DB.d,p=pid?D.prods.find(x=>x.id===pid):null,out=[];
 StockLog.all().forEach(m=>{if(pid&&m.pid!==pid)return;out.push({t:m.t,pid:m.pid,name:m.name,delta:m.delta,reason:m.reason,note:m.note})});
 const match=r=>!pid||(r.pid?r.pid===pid:!!(p&&r.name===p.name));
 (D.bills||[]).forEach(b=>{if(b.cancelled)return;(b.items||[]).forEach(i=>{if(pid&&i.id!==pid)return;
  out.push({t:b.t,pid:i.id,name:i.name,delta:-(+i.qty||0),reason:'Sale',note:'Bill #'+b.no})})});
 (D.rets||[]).forEach(r=>{(r.items||[]).forEach(i=>{if(pid&&i.id!==pid)return;
  out.push({t:r.t,pid:i.id,name:i.name,delta:+i.qty||0,reason:'Sales return',note:'Bill '+r.billNo})})});
 (D.buys||[]).forEach(b=>{if(!match(b))return;out.push({t:b.t,pid:b.pid||'',name:b.name,delta:+b.qty||0,reason:'Purchase',note:b.sup||''})});
 (D.prets||[]).forEach(r=>{if(!match(r))return;out.push({t:r.t,pid:r.pid||'',name:r.name,delta:-(+r.qty||0),reason:'Purchase return',note:r.sup||''})});
 return out.sort((a,b)=>b.t-a.t).slice(0,200)}

function stockHistSheet(pid){const p=pid?DB.d.prods.find(x=>x.id===pid):null,h=stockHistory(pid);
 openSheet(`<h3>${p?'History: '+esc(p.name):'Movement history'}</h3><p class="mut" style="margin:4px 0 12px">${p?'Current stock: '+p.stock:'Latest stock movements across all items'}</p>
 <div class="ledger">${h.map(m=>`<div class="lgrow"><div class="lgd"><b>${esc(m.reason)}${p?'':' · '+esc(m.name)}</b><small>${fmtD(m.t)}${m.note?' • '+esc(m.note):''}</small></div><div class="lgamt"><b class="${m.delta>0?'cr':'dr'}">${m.delta>0?'+':''}${m.delta}</b><small>${esc(m.name)}</small></div></div>`).join('')||'<div class="emptybox">No movements yet</div>'}</div>
 <button class="btn o w" onclick="closeAll()">Close</button>`)}

/* ---- purchase entry (updates stock + supplier payable safely) ---- */
function buyForm(){const D=DB.d;
 openSheet(`<h3>Purchase entry</h3><label class="lb">Supplier</label><select id="bs"><option value="">— No supplier —</option>${D.sups.map(s=>`<option value="${s.id}">${esc(s.name)}</option>`).join('')}</select>
 <label class="lb">Product</label><select id="bp">${D.prods.map(p=>`<option value="${p.id}">${esc(p.name)} (${p.stock})</option>`).join('')}</select>
 <div class="fg"><div><label class="lb">Quantity</label><input id="bq2" type="number" inputmode="decimal"></div><div><label class="lb">Cost / unit</label><input id="bc2" type="number" inputmode="decimal"></div></div>
 <label class="lb">Payment</label><select id="bpay"><option value="credit">Add to supplier payable (credit)</option><option value="paid">Paid now (cash / UPI)</option></select>
 <label class="lb">Note (optional)</label><input id="bn" placeholder="Bill number or remark">
 <button class="btn b w" onclick="buySave()">Save purchase</button>
 <div class="acts"><button class="btn o" onclick="stockBulkSheet()">${I('file',16)} Bulk import</button><button class="btn o" onclick="go('suppliers')">Suppliers</button></div>`)}

function buySave(){const D=DB.d,p=D.prods.find(x=>x.id===$('#bp').value),q=+$('#bq2').value,c=+$('#bc2').value||(p&&p.cost)||0;
 if(!p||q<=0)return toast('Enter a valid quantity');
 const sup=D.sups.find(x=>x.id===$('#bs').value),note=$('#bn').value.trim(),amt=Math.round(q*c*100)/100;
 if(sup&&typeof Ledger!=='undefined')Ledger.load();
 p.stock+=q;p.cost=c;
 const b={id:uid(),t:Date.now(),name:p.name,qty:q,cost:c,sup:sup?sup.name:'',supId:sup?sup.id:'',pid:p.id,amt,note};
 D.buys.unshift(b);
 if(sup&&typeof Ledger!=='undefined'){if($('#bpay').value==='paid')Ledger.add('sup',sup.id,'pay',amt,'Paid at purchase');
  Ledger.sync('sup',sup.id)}
 DB.save();closeAll();render();toast('Purchase saved'+(sup?' · '+sup.name:''))}

/* ---- bulk import / export (.xlsx when available, .csv offline fallback) ---- */
const STOCK_HEAD={'name':'name','product':'name','productname':'name','item':'name','itemname':'name','particulars':'name','description':'name',
 'category':'cat','cat':'cat','group':'cat',
 'price':'price','sellingprice':'price','mrp':'price','rate':'price','sp':'price','sellprice':'price',
 'cost':'cost','costprice':'cost','purchaseprice':'cost','cp':'cost','buyprice':'cost',
 'gst':'gst','gstpercent':'gst','tax':'gst','taxpercent':'gst',
 'stock':'stock','qty':'stock','quantity':'stock','openingstock':'stock','instock':'stock',
 'min':'min','minimum':'min','minstock':'min','lowstock':'min','lowstockalert':'min','reorder':'min','reorderlevel':'min','alert':'min',
 'barcode':'bc','bc':'bc','ean':'bc','sku':'bc','code':'bc'};
const STOCK_DEFAULT=['name','cat','price','cost','gst','stock','min','bc'];
const stockNorm=s=>String(s??'').toLowerCase().replace(/[^a-z0-9]/g,'');
const stockNum=v=>{const n=parseFloat(String(v??'').replace(/[^0-9.\-]/g,''));return isNaN(n)?0:Math.round(n*100)/100};
const stockCsv=rows=>rows.map(r=>r.map(v=>{const s=csvSafe(v);return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}).join(',')).join('\r\n');
const stockDate=()=>new Date().toISOString().slice(0,10);

function stockRows(){return [['Product','Category','Barcode','Cost','Price','GST %','Stock','Low stock alert','Stock value']].concat(
 DB.d.prods.map(p=>[p.name,p.cat||'',p.bc||'',+p.cost||0,+p.price||0,+p.gst||0,+p.stock||0,+p.min||0,Math.round((+p.stock||0)*(+p.cost||0)*100)/100]))}

function stockXlsxLoad(){return new Promise((ok,no)=>{
 if(window.XLSX)return ok(window.XLSX);
 let fin=0;const end=good=>{if(fin)return;fin=1;good&&window.XLSX?ok(window.XLSX):no()};
 const s=document.createElement('script');
 s.src='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
 s.onload=()=>end(true);s.onerror=()=>end(false);document.head.appendChild(s);
 setTimeout(()=>end(true),9000)})}

function stockBulkSheet(){openSheet(`<h3>Bulk items</h3><p class="mut" style="margin:4px 0 12px">Import your item list from Excel or CSV, or export the current stock. CSV works fully offline.</p>
 <div class="bulk"><button class="btn b" onclick="stockXlsxExport()">${I('down',17)} Excel .xlsx</button><button class="btn o" onclick="stockCsvExport()">${I('down',17)} CSV .csv</button></div>
 ${typeof MexigoAccess==='undefined'||MexigoAccess.can('allowExcelImport')?`<label class="btn o w" style="cursor:pointer">${I('file',17)} Import .xlsx / .csv<input type="file" accept=".xlsx,.xls,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" class="hide" onchange="stockImportFile(this)"></label>`:`<button class="btn o w" onclick="MexigoAccess.lock('allowExcelImport')">${I('lock',17)} Import .xlsx / .csv — Upgrade Plan</button>`}
 <div class="acts"><button class="btn o" onclick="stockTemplate()">${I('file',16)} Download template</button><button class="btn o" onclick="stockHistSheet()">${I('clock',16)} History</button></div>
 <p class="muted" style="font-size:12px;margin-top:12px;line-height:1.5"><b>Columns:</b> Product, Category, Barcode, Cost, Price, GST %, Stock, Low stock alert.<br>
 Existing items are matched by barcode first, then by name. Only the columns present in your file are updated. Stock changes are added to movement history.</p>`)}

function stockCsvExport(){const rows=stockRows();Save.blob('mexigo-stock-'+stockDate()+'.csv',new Blob(['\ufeff'+stockCsv(rows)],{type:'text/csv;charset=utf-8'}));toast('CSV exported');closeAll()}
async function stockXlsxExport(){try{const X=await stockXlsxLoad(),wb=X.utils.book_new(),ws=X.utils.aoa_to_sheet(stockRows());X.utils.book_append_sheet(wb,ws,'Stock');
  Save.blob('mexigo-stock-'+stockDate()+'.xlsx',new Blob([X.write(wb,{bookType:'xlsx',type:'array'})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));toast('Excel exported');closeAll()}
 catch(e){toast('Excel library is offline — downloading CSV instead');stockCsvExport()}}
function stockTemplate(){const rows=[['Product','Category','Barcode','Cost','Price','GST %','Stock','Low stock alert'],['Sample Rice 1kg','Grocery','8900000000001',48,60,5,50,10]];Save.blob('mexigo-stock-template.csv',new Blob(['\ufeff'+stockCsv(rows)],{type:'text/csv;charset=utf-8'}));toast('Template downloaded')}

function parseCSV(text){const rows=[];let row=[],f='',q=false;text=String(text||'').replace(/^\ufeff/,'');
 for(let i=0;i<text.length;i++){const c=text[i];
  if(q){if(c==='"'){if(text[i+1]==='"'){f+='"';i++}else q=false}else f+=c}
  else if(c==='"')q=true;
  else if(c===','){row.push(f);f=''}
  else if(c==='\n'){row.push(f);rows.push(row);row=[];f=''}
  else if(c!=='\r')f+=c}
 if(f!==''||row.length){row.push(f);rows.push(row)}
 return rows.map(r=>r.map(x=>String(x).trim()))}

function stockImportFile(inp){if(typeof MexigoAccess!=='undefined'&&!MexigoAccess.can('allowExcelImport'))return MexigoAccess.lock('allowExcelImport');const f=inp&&inp.files&&inp.files[0];if(!f)return;
 if(/\.(xlsx|xls)$/i.test(f.name)){stockXlsxRead(f)}
 else{const r=new FileReader();r.onload=()=>{try{stockImportRows(parseCSV(r.result),f.name)}catch(e){toast('Could not read this CSV file')}};
  r.onerror=()=>toast('Could not read this file');r.readAsText(f,'utf-8')}}

async function stockXlsxRead(f){toast('Reading Excel…');
 try{const X=await stockXlsxLoad(),buf=await f.arrayBuffer(),wb=X.read(buf,{type:'array'}),ws=wb.Sheets[wb.SheetNames[0]];
  const rows=X.utils.sheet_to_json(ws,{header:1,defval:'',raw:false});stockImportRows(rows,f.name)}
 catch(e){toast('Excel needs internet once — save the file as CSV to import offline')}}

function stockImportRows(rows,name){rows=(rows||[]).filter(r=>Array.isArray(r)&&r.some(c=>String(c??'').trim()!==''));
 if(!rows.length)return toast('This file has no rows');
 const head=rows[0].map(stockNorm),hasHead=head.some(h=>['name','product','productname','item','itemname','particulars','description'].includes(h));
 const keys=hasHead?head.map(h=>STOCK_HEAD[h]||''):STOCK_DEFAULT.slice(),body=hasHead?rows.slice(1):rows;
 const present={};keys.forEach(k=>{if(k)present[k]=1});
 const out=[];let bad=0;
 body.forEach(r=>{const o={};keys.forEach((k,i)=>{if(k)o[k]=r[i]});
  const nm=String(o.name??'').trim();if(!nm){bad++;return}
  const hasMin=String(o.min??'').trim()!=='';
  out.push({name:nm,cat:String(o.cat??'').trim(),bc:String(o.bc??'').trim(),
   price:stockNum(o.price),cost:stockNum(o.cost),gst:stockNum(o.gst),stock:stockNum(o.stock),min:hasMin?stockNum(o.min):5})});
 if(!out.length){toast('No valid items found — check the Product column');return}
 SIMP=out;SIMP_HAS=present;SIMP_BAD=bad;stockImportPreview(name)}

function stockFindRow(r){if(r.bc){const b=DB.d.prods.find(x=>x.bc&&x.bc===r.bc);if(b)return b}
 return DB.d.prods.find(x=>x.name.toLowerCase()===r.name.toLowerCase())||null}

function stockImportPreview(fileName){const newN=SIMP.filter(r=>!stockFindRow(r)).length,upd=SIMP.length-newN,cols=Object.keys(SIMP_HAS);
 openSheet(`<h3>Import preview</h3><p class="mut" style="margin:4px 0 8px">${esc(fileName||'File')} • ${SIMP.length} valid row${SIMP.length===1?'':'s'}${SIMP_BAD?' • '+SIMP_BAD+' skipped':''}</p>
 <div class="imp-preview"><table><tr><th>Product</th><th>Category</th><th>Stock</th><th>Price</th><th>Cost</th></tr>${SIMP.slice(0,5).map(r=>`<tr><td>${esc(r.name)}</td><td>${esc(r.cat||'—')}</td><td>${r.stock}</td><td>${inr(r.price)}</td><td>${inr(r.cost)}</td></tr>`).join('')}</table></div>
 <div class="ln"><span>New items</span><b>${newN}</b></div><div class="ln"><span>Update existing</span><b>${upd}</b></div>
 <div class="ln"><span>Detected columns</span><b>${esc(cols.join(', '))}</b></div>
 <div class="acts"><button class="btn o" onclick="stockBulkSheet()">Back</button><button class="btn b" onclick="stockImportApply()">Import ${SIMP.length} item${SIMP.length===1?'':'s'}</button></div>
 <p class="muted" style="font-size:11.5px;margin-top:10px">Matched by barcode first, then product name. Only detected columns are changed.</p>`)}

function stockImportApply(){const D=DB.d;let added=0,updated=0,stockChanges=0;
 SIMP.forEach(r=>{let p=stockFindRow(r);
  const cat=r.cat||(D.cats[0]||'General');
  if(p){
   if(SIMP_HAS.bc&&r.bc&&r.bc!==p.bc&&!D.prods.some(x=>x.id!==p.id&&x.bc===r.bc))p.bc=r.bc;
   p.name=r.name;if(SIMP_HAS.cat&&r.cat)p.cat=r.cat;
   if(SIMP_HAS.price)p.price=r.price;if(SIMP_HAS.cost)p.cost=r.cost;
   if(SIMP_HAS.gst)p.gst=r.gst;if(SIMP_HAS.min)p.min=r.min;
   if(SIMP_HAS.stock&&r.stock!==(+p.stock||0)){const d=r.stock-(+p.stock||0);p.stock=r.stock;StockLog.log(p.id,p.name,d,'Import','Bulk import updated stock',p.stock);stockChanges++}
   updated++;
  }else{
   const o={id:uid(),name:r.name,cat:cat,price:r.price,cost:r.cost,gst:r.gst,stock:SIMP_HAS.stock?r.stock:0,min:SIMP_HAS.min?r.min:5,bc:r.bc||'',img:''};
   D.prods.push(o);if(o.stock)StockLog.log(o.id,o.name,o.stock,'Import','Bulk import opening stock',o.stock);
   added++;
  }
  if(r.cat&&!D.cats.includes(r.cat))D.cats.push(r.cat);
 });
 SIMP=[];SIMP_HAS={};SIMP_BAD=0;DB.save();closeAll();render();
 toast(`${added} added · ${updated} updated${stockChanges?' · '+stockChanges+' stock changed':''}`)}

/* Step 14I: keep the search/chips bar pinned and add its divider only while stuck. */
let mxStickyBound=0;
function mxStickyTick(){const els=document.querySelectorAll('.stock-sticky,.bl-sticky');
 for(let i=0;i<els.length;i++){const r=els[i].getBoundingClientRect();els[i].classList.toggle('stuck',r.top<=0.5)}}
function mxStickyWatch(){if(!mxStickyBound){mxStickyBound=1;window.addEventListener('scroll',mxStickyTick,{passive:true})}mxStickyTick()}
AFTER.stock=mxStickyWatch;

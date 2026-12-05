/* FAST BILLING: full-touch POS, parallel bills (tabs), sticky checkout bar */
const isCalcBill=b=>!!(b&&(b.calc||b.src==='fastcalc'));
const newCart=()=>({id:uid(),items:[],disc:0,dtype:'amt',pay:'Cash',cname:'',cphone:'',q:'',cat:'All',note:'',view:'grid'});
const isEmptyTab=c=>!!c&&!(c.items&&c.items.length)&&!String(c.cname||'').trim()&&!String(c.cphone||'').trim()&&!String(c.note||'').trim();
const TAB={l:[],i:0};
try{const s=JSON.parse(localStorage.getItem('mx_tabs'));if(s&&s.l&&s.l.length){TAB.l=s.l;TAB.i=Math.min(s.i,s.l.length-1)}}catch(e){}
if(!TAB.l.length)TAB.l=[newCart()];
let Cart=TAB.l[TAB.i];
const tabSave=()=>localStorage.setItem('mx_tabs',JSON.stringify(TAB));
function tabKeep(target){for(let i=TAB.l.length-1;i>=0;i--){if(TAB.l[i]!==target&&TAB.l.length>1&&isEmptyTab(TAB.l[i]))TAB.l.splice(i,1)}TAB.i=Math.max(0,TAB.l.indexOf(target));Cart=TAB.l[TAB.i]}
(function(){const t=TAB.l[TAB.i]||TAB.l[0];if(!t)return;tabKeep(t);tabSave()})();
function tabSet(i){const target=TAB.l[i]||TAB.l[0];if(!target)return;tabKeep(target);tabSave();render()}
function tabNew(){tabKeep(Cart);if(TAB.l.length>=10){if(isEmptyTab(Cart))return tabSet(TAB.i);return toast('Maximum 10 bill tabs')}TAB.l.push(newCart());tabSet(TAB.l.length-1)}
function tabRemove(i){const c=TAB.l[i],wasActive=i===TAB.i,active=TAB.l[TAB.i];if(!c)return;TAB.l.splice(i,1);if(!TAB.l.length)TAB.l.push(newCart());let target=wasActive?(TAB.l[Math.min(i,TAB.l.length-1)]||TAB.l[0]):active;if(!target||TAB.l.indexOf(target)<0)target=TAB.l[0];tabKeep(target);tabSave();render()}
function tabClose(i){const c=TAB.l[i];if(!c)return;if(TAB.l.length<=1)return toast('Keep at least one bill tab');if(!isEmptyTab(c))return Dlg.confirm('Discard this bill?',()=>tabRemove(i),{yes:'Discard',danger:1});tabRemove(i)}
function tabDrop(){tabRemove(TAB.i);closeAll()}
const itemDiscAmt=i=>{const g=(+i.price||0)*(+i.qty||0),d=i.itemDiscount;if(!d||!g)return 0;const v=Math.max(0,+d.v||0);return Math.min(g,d.t==='amt'?v:g*v/100)};
const itemNet=i=>(+i.price||0)*(+i.qty||0)-itemDiscAmt(i);
function calc(items,disc,dtype){const sub=items.reduce((s,i)=>s+(+i.price||0)*(+i.qty||0),0),idisc=items.reduce((s,i)=>s+itemDiscAmt(i),0),base=Math.max(0,sub-idisc),
 d=Math.min(base,dtype==='pct'?base*disc/100:+disc||0),f=base?1-d/base:1,
 tax=items.reduce((s,i)=>s+itemNet(i)*f*((+i.gst||0)/100),0),raw=sub-idisc-d+tax,total=Math.round(raw);
 return{sub,disc:d,tax,idisc,total,round:total-raw}}
V.billing=()=>{const D=DB.d,bc=D.set.bcOn;return `<div class="pos">
 <div class="tabs-row"><div class="tabs">${TAB.l.map((c,i)=>{const n=c.items.reduce((s,x)=>s+x.qty,0);return `<button class="${i===TAB.i?'on':''}" onclick="tabSet(${i})">Bill ${i+1}${n?' • '+n:''}${TAB.l.length>1?`<span class="tx" onclick="event.stopPropagation();tabClose(${i})" aria-label="Close Bill ${i+1}">${I('x',11)}</span>`:''}</button>`}).join('')}</div><div class="tabs-acts"><button class="plus" onclick="tabNew()">${I('plus',15)} New Bill</button><button class="plus" onclick="MexigoAccess.go('fastcalc','allowCalculatorBilling')">${I('zap',15)} Fast Calc</button><button class="fmt-chip" onclick="fmtSheet()">${I('printer',14)} ${Paper.label()}</button></div></div>
 <div class="srow"><div class="sf">${I('search',18)}<input id="bq" placeholder="${bc?'Search or scan barcode…':'Search items…'}" value="${esc(Cart.q)}" oninput="Cart.q=this.value;billGrid()" onkeydown="if(event.key==='Enter')scanEnter()"></div>${bc?`<button class="ib" onclick="camScan()" aria-label="Scan">${I('scan',20)}</button>`:''}<button class="ib" onclick="Cart.view=Cart.view==='list'?'grid':'list';tabSave();billGrid()" aria-label="Toggle list or grid">${I(Cart.view==='list'?'grid':'list',20)}</button></div>
 <div class="chips">${['All',...D.cats].map(c=>`<button class="${Cart.cat===c?'on':''}" onclick="Cart.cat='${esc(c)}';render()">${esc(c)}</button>`).join('')}</div>
 <div class="pgrid" id="bgrid"></div></div><div class="chk" id="cbar"></div>`};
AFTER.billing=()=>{billGrid();cartBar()};
const tile=p=>{const c=Cart.items.find(i=>i.id===p.id),q=c?c.qty:0;return `<div class="pt ${q?'sel':''} ${p.stock<=0?'out':''}" data-id="${p.id}" onclick="addItem('${p.id}')"><div class="pn">${esc(p.name)}</div><div class="pp">${inr(p.price)}</div><div class="ps"><span class="stk ${p.stock<=p.min?'low':''}">${p.stock<=0?'Out of stock':'Stock '+p.stock}</span>${q?`<span class="qb" onclick="event.stopPropagation();subItem('${p.id}')">${I('minus',13)}${q}</span>`:''}</div></div>`};
function billGrid(){const D=DB.d,q=Cart.q.toLowerCase(),l=D.prods.filter(p=>(Cart.cat==='All'||p.cat===Cart.cat)&&(!q||p.name.toLowerCase().includes(q)||(D.set.bcOn&&p.bc&&p.bc.toLowerCase().includes(q))));
 const g=$('#bgrid');if(!g)return;g.className='pgrid'+(Cart.view==='list'?' lview':'');g.innerHTML=l.map(tile).join('')||'<div class="emptybox" style="grid-column:1/-1">No items found. Add products from the Items page.</div>'}
function updTile(id){const e=$(`#bgrid [data-id="${id}"]`),p=DB.d.prods.find(x=>x.id===id);if(e&&p)e.outerHTML=tile(p)}
function scanEnter(){const p=find(Cart.q);if(p){addItem(p.id);Cart.q='';$('#bq').value='';billGrid()}}
function addItem(id){const p=DB.d.prods.find(x=>x.id===id),c=Cart.items.find(i=>i.id===id);if(p.stock<=(c?c.qty:0))return toast('Out of stock: '+p.name);
 c?c.qty++:Cart.items.push({id,name:p.name,price:p.price,cost:p.cost,gst:p.gst,cat:p.cat,qty:1});updTile(id);cartBar()}
function subItem(id){const c=Cart.items.find(i=>i.id===id);if(!c)return;c.qty--;if(c.qty<=0)Cart.items=Cart.items.filter(i=>i!==c);updTile(id);cartBar()}
function setPay(p){const was=Cart.pay;Cart.pay=p;cartBar();if($('#sheet').classList.contains('open'))cartSheet();if(p==='UPI'&&was!=='UPI'&&Cart.items.length)upiCartSheet()}
function cartBar(){tabSave();const el=$('#cbar');if(!el)return;const n=Cart.items.reduce((s,i)=>s+i.qty,0),t=calc(Cart.items,Cart.disc,Cart.dtype),d=n?'':'disabled';
 el.innerHTML=`<div class="chk-in"><div class="pay-row" role="group" aria-label="Payment mode">${['Cash','UPI','Card','Credit'].map(p=>`<button class="${Cart.pay===p?'on':''}" onclick="setPay('${p}')" aria-pressed="${Cart.pay===p}">${p}</button>`).join('')}</div><div class="chk-row"><button class="sum" onclick="cartSheet()" ${d}>${I('cart',21)}<span><small>${n} item${n===1?'':'s'}</small><b>${inr(t.total)}</b></span>${I('right',16)}</button><button class="btn o kb2" onclick="saveBill(false)" ${d} ${Print.busy?'disabled':''}>Save</button><button class="btn ${Print.busy?'busy':'b'} kb2" onclick="saveBill(true)" ${d} ${Print.busy?'disabled':''}>${Print.busy?I('check',18)+' Printing…':I('printer',18)+' Print'}</button></div></div>`}
function qtyChg(id,d){const i=Cart.items.find(x=>x.id===id),p=DB.d.prods.find(x=>x.id===id);if(!i)return;if(d>0&&i.qty>=p.stock)return toast('Not enough stock');i.qty+=d;if(i.qty<=0)Cart.items=Cart.items.filter(x=>x!==i);tabSave();updTile(id);cartBar();Cart.items.length?cartSheet():closeAll()}
function lineDel(id){Cart.items=Cart.items.filter(x=>x.id!==id);tabSave();updTile(id);cartBar();Cart.items.length?cartSheet():closeAll()}
function itemDiscSheet(id){const i=Cart.items.find(x=>x.id===id);if(!i)return;const d=i.itemDiscount||{t:'pct',v:''},g=(+i.price||0)*(+i.qty||0);
 openSheet(`<h3>Item discount</h3><p class="mut">${esc(i.name)} • ${inr(g)}</p><div class="fg">
 <div><label class="lb">Discount</label><input id="idv" type="number" min="0" inputmode="decimal" value="${d.v||''}" placeholder="0"></div>
 <div><label class="lb">Type</label><select id="idt"><option value="pct" ${d.t!=='amt'?'selected':''}>% Percent</option><option value="amt" ${d.t==='amt'?'selected':''}>₹ Amount</option></select></div></div>
 <div class="acts"><button class="btn o" onclick="cartSheet()">Back</button><button class="btn b" onclick="itemDiscSave('${id}')">Apply</button></div>${i.itemDiscount?`<div class="acts"><button class="btn o" onclick="itemDiscClear('${id}')">Remove discount</button></div>`:''}`)}
function itemDiscSave(id){const i=Cart.items.find(x=>x.id===id);if(!i)return;const v=Math.max(0,+((($('#idv')||{}).value)||0)),t=($('#idt')||{}).value==='amt'?'amt':'pct';if(v>0)i.itemDiscount={t,v:t==='pct'?Math.min(100,v):v};else delete i.itemDiscount;tabSave();cartBar();cartSheet()}
function itemDiscClear(id){const i=Cart.items.find(x=>x.id===id);if(i)delete i.itemDiscount;tabSave();cartBar();cartSheet()}
function custFill(v){Cart.cphone=v.trim();const c=DB.d.custs.find(x=>x.phone===Cart.cphone);if(c){Cart.cname=c.name;cartSheet()}tabSave()}
function cartSheet(){const D=DB.d,t=calc(Cart.items,Cart.disc,Cart.dtype),n=Cart.items.reduce((s,i)=>s+i.qty,0);
 const rows=Cart.items.map(i=>{const ld=itemDiscAmt(i),g=(+i.price||0)*(+i.qty||0),net=g-ld,d=i.itemDiscount;
  return `<div class="cl"><div class="fl"><h4>${esc(i.name)}</h4><small>${inr(i.price)} × ${i.qty}${i.gst?' • GST '+i.gst+'%':''}</small><div class="cl-disc">${ld?`<span class="cl-save">-${d.t==='amt'?inr(ld):(d.v+'%')}</span>`:''}<button class="cl-dbtn" onclick="itemDiscSheet('${i.id}')">${I('tag',13)} ${ld?'Edit discount':'Discount'}</button></div></div><div class="qty"><button onclick="qtyChg('${i.id}',-1)">−</button><span>${i.qty}</span><button onclick="qtyChg('${i.id}',1)">+</button></div><div class="cl-end"><b>${inr(net)}</b>${ld?`<small class="cl-was">${inr(g)}</small>`:''}<button class="cl-del" onclick="lineDel('${i.id}')" aria-label="Remove item">${I('trash',14)}</button></div></div>`}).join('');
 openSheet(`<h3>Bill ${TAB.i+1} - ${n} item${n===1?'':'s'} - ${inr(t.total)}</h3>${rows}
 <div class="pay-head">Payment mode <span>${Cart.pay}</span></div>
 <div class="pays">${['Cash','UPI','Card','Credit'].map(p=>`<button class="${Cart.pay===p?'on':''}" onclick="setPay('${p}')" aria-pressed="${Cart.pay===p}">${Cart.pay===p?I('check',13):''}${p}</button>`).join('')}</div>
 ${Cart.pay==='UPI'?`<button type="button" class="btn o w upi-show" onclick="upiCartSheet()">${I('qr',16)} Show QR</button>`:''}
 <div class="fg" style="margin-top:12px"><div><label class="lb">Bill discount</label><input type="number" min="0" value="${Cart.disc||''}" onchange="Cart.disc=+this.value;cartSheet();cartBar()"></div><div><label class="lb">Type</label><select onchange="Cart.dtype=this.value;cartSheet();cartBar()"><option value="amt" ${Cart.dtype==='amt'?'selected':''}>₹ Amount</option><option value="pct" ${Cart.dtype==='pct'?'selected':''}>% Percent</option></select></div>
 <div><label class="lb">Customer mobile</label><input type="tel" inputmode="numeric" list="cl" value="${esc(Cart.cphone)}" onchange="custFill(this.value)" placeholder="Optional"><datalist id="cl">${D.custs.filter(c=>c.phone).map(c=>`<option value="${esc(c.phone)}">${esc(c.name)}</option>`).join('')}</datalist></div>
 <div><label class="lb">Customer name</label><input value="${esc(Cart.cname)}" onchange="Cart.cname=this.value;tabSave()" placeholder="Optional"></div>
 <div class="full"><label class="lb">Note / Table (for KOT)</label><input value="${esc(Cart.note)}" onchange="Cart.note=this.value;tabSave()" placeholder="e.g. Table 3"></div></div>
 <div class="ln"><span>Subtotal</span><b>${inr(t.sub)}</b></div>${t.idisc?`<div class="ln ok"><span>Item discounts</span><b>-${inr(t.idisc)}</b></div>`:''}${t.disc?`<div class="ln ok"><span>Bill discount</span><b>-${inr(t.disc)}</b></div>`:''}${D.set.gst?`<div class="ln"><span>GST</span><b>${inr(t.tax)}</b></div>`:''}${Math.abs(t.round)>=0.005?`<div class="ln"><span>Round off</span><b>${(t.round<0?'-':'+')+inr(Math.abs(t.round))}</b></div>`:''}<div class="ln tt"><span>Grand Total (${Cart.pay})</span><b>${inr(t.total)}</b></div>
 <div class="acts"><button class="btn b" onclick="saveBill(true)">${I('printer',18)} Save & Print</button><button class="btn o" onclick="saveBill(false)">Save</button></div><div class="acts">${D.set.kotOn?`<button class="btn o" onclick="kotSave()">KOT</button>`:''}<button class="btn o danger" onclick="Dlg.confirm('Discard this bill?',tabDrop,{yes:'Discard',danger:1})">Discard</button></div>`)}
function saveBill(pr,viaUpi){const D=DB.d;if(!Cart.items.length)return;const ph=(Cart.cphone||'').trim(),nm=(Cart.cname||'').trim();
 if(Cart.pay==='Credit'&&!ph&&!nm){toast('Enter customer name or mobile for Credit');return cartSheet()}
 let c=null;if(ph||nm){c=D.custs.find(x=>ph&&x.phone===ph)||(!ph&&D.custs.find(x=>x.name.toLowerCase()===nm.toLowerCase()));if(!c){c={id:uid(),name:nm||'Customer',phone:ph,due:0};D.custs.push(c)}}
 const t=calc(Cart.items,Cart.disc,Cart.dtype),b={id:uid(),no:D.seq++,t:Date.now(),items:structuredClone(Cart.items),...t,itemDiscount:t.idisc,pay:Cart.pay,custId:c?c.id:'',cust:c?c.name:'',phone:c?c.phone:'',note:Cart.note};
 b.items.forEach(i=>{const p=D.prods.find(x=>x.id===i.id);if(p)p.stock-=i.qty});if(c&&b.pay==='Credit')c.due=(c.due||0)+b.total;
 D.bills.unshift(b);DB.save();if(pr){Print.busy=1;setTimeout(()=>{Print.busy=0;cartBar()},2800)}TAB.l.splice(TAB.i,1);if(!TAB.l.length)TAB.l.push(newCart());TAB.i=Math.min(TAB.i,TAB.l.length-1);Cart=TAB.l[TAB.i];tabSave();closeAll();toast(viaUpi?'Payment recorded':'Bill #'+b.no+' saved');render();if(pr)Print.run(b);return true}

/* ---- PHASE 2: ultra-fast calculator billing (keypad-first, additive) ---- */
const Calc={qty:'',amt:'',f:'q',label:'',items:[],pay:'Cash',disc:0,dtype:'amt',gstOn:false,gstRate:18,round:1,cust:'',phone:'',note:'',cash:'',paper:''};
try{const s=JSON.parse(localStorage.getItem('mx_calc_v1'));if(s&&typeof s==='object'){Object.assign(Calc,s);if(s.q!=null&&!s.qty)Calc.qty=String(s.q);if(s.a!=null&&!s.amt)Calc.amt=String(s.a);delete Calc.q;delete Calc.a}}catch(e){}
let CALC_NM=false;
const calcSave=()=>localStorage.setItem('mx_calc_v1',JSON.stringify(Calc));
function calcTotals(){const sub=Calc.items.reduce((s,i)=>s+(+i.price||0)*(+i.qty||0),0),dtype=Calc.dtype==='pct'?'pct':'amt',disc=Math.min(sub,Math.max(0,dtype==='pct'?sub*(+Calc.disc||0)/100:+Calc.disc||0)),base=sub-disc,rate=Calc.gstOn?Math.max(0,+Calc.gstRate||0):0,tax=base*rate/100,raw=base+tax,total=Calc.round?Math.round(raw):Math.round(raw*100)/100,qty=Calc.items.reduce((s,i)=>s+(+i.qty||0),0);return{sub,disc,dtype,rate,tax,raw,total,round:total-raw,lines:Calc.items.length,qty,count:qty}}
function calcFocus(f){Calc.f=f==='a'?'a':'q';calcSave();calcUI()}
function calcKey(k){const key=Calc.f==='a'?'amt':'qty';let v=String(Calc[key]??'');if(k==='del')v=v.slice(0,-1);else if(k==='clear')v='';else if(k==='.'){if(!v.includes('.'))v=(v||'0')+'.'}else v=(v==='0'?k:v+k);Calc[key]=v;calcSave();calcUI()}
function calcAdd(){const q=+Calc.qty||1,a=+Calc.amt;if(!(a>0))return toast('Enter an amount');if(q<=0)return toast('Enter a quantity');
 const nm=(Calc.label||'').trim()||('Item '+(Calc.items.length+1));
 Calc.items.push({id:uid(),name:nm,qty:q,price:a,gst:0,cat:'',cost:0,hsn:''});
 Calc.qty='';Calc.amt='';Calc.label='';Calc.f='q';calcSave();calcUI();if(navigator.vibrate)navigator.vibrate(25)}
function calcNext(){if(Calc.f==='q')calcFocus('a');else calcAdd()}
function calcDel(i){Calc.items.splice(i,1);calcSave();calcUI()}
function calcQty(i,d){const it=Calc.items[i];if(!it)return;it.qty=Math.max(0,(+it.qty||0)+d);if(it.qty<=0)Calc.items.splice(i,1);calcSave();calcUI()}
function calcEdit(i){const it=Calc.items[i];if(!it)return;
 openSheet(`<h3>Edit item</h3><div class="fg">
  <div><label class="lb">Quantity</label><input id="ceQ" type="number" min="0" inputmode="decimal" value="${it.qty||1}"></div>
  <div><label class="lb">Amount / Rate</label><input id="ceA" type="number" min="0" inputmode="decimal" value="${it.price||0}"></div>
  <div class="full"><label class="lb">Item name</label><input id="ceN" value="${esc(it.name||'')}" placeholder="Optional"></div>
 </div><div class="acts"><button class="btn o" onclick="closeAll()">Cancel</button><button class="btn b" onclick="calcEditSave(${i})">Save</button></div>`)}
function calcEditSave(i){const it=Calc.items[i];if(!it)return;const q=+((($('#ceQ')||{}).value)||0),a=+((($('#ceA')||{}).value)||0);if(!(q>0))return toast('Enter a quantity');if(!(a>0))return toast('Enter an amount');
 it.qty=q;it.price=a;const n=((($('#ceN')||{}).value)||'').trim();if(n)it.name=n;calcSave();calcUI();closeAll()}
function calcResetEntry(){Calc.items=[];Calc.qty='';Calc.amt='';Calc.label='';Calc.disc=0;Calc.dtype='amt';Calc.gstOn=false;Calc.gstRate=18;Calc.pay='Cash';Calc.cash='';Calc.note='';Calc.f='q';CALC_NM=false;calcSave()}
function calcNameHTML(){return (CALC_NM||Calc.label)?`<input id="calcLabel" class="calc-label" placeholder="Item name (optional)" value="${esc(Calc.label)}" oninput="Calc.label=this.value;calcSave()" onkeydown="if(event.key==='Enter'){event.preventDefault();calcNext()}">`:`<button class="calc-addname" onclick="CALC_NM=true;calcNameUI();const e=$('#calcLabel');if(e)e.focus()">${I('plus',14)} Add name</button>`}
function calcNameUI(){const el=$('#calcName');if(!el)return;el.innerHTML=calcNameHTML()}
function calcListHTML(){const rows=Calc.items.map((i,k)=>{const nm=String(i.name||'').trim(),show=nm&&!/^Item\s+\d+$/i.test(nm);return `<div class="calc-tr"><span class="calc-sr">${k+1}</span><div class="calc-qty"><button onclick="calcQty(${k},-1)" aria-label="Decrease quantity">−</button><b>${i.qty}</b><button onclick="calcQty(${k},1)" aria-label="Increase quantity">+</button></div><span class="calc-price">${inr(i.price)}</span><span class="calc-total">${inr(i.qty*i.price)}</span><button class="calc-del" onclick="calcDel(${k})" aria-label="Remove">${I('x',15)}</button></div>${show?`<div class="calc-name">${esc(nm)}</div>`:''}`}).join('');
 if(!Calc.items.length)return '<div class="calc-empty">Type Qty × Amount and tap Add</div>';
 return `<div class="calc-table"><div class="calc-tr calc-th"><span>Sr No</span><span>Qty</span><span>Price</span><span>Total</span><span></span></div>${rows}</div>`}
function calcClear(){if(!Calc.items.length)return;Dlg.confirm('Clear all calculator items?',()=>{Calc.items=[];calcSave();calcUI()},{yes:'Clear',danger:1})}
function calcUI(){const t=calcTotals(),el=id=>$('#'+id),money=x=>(x<0?'-':'+')+inr(Math.abs(x));
 const qv=$('#calcQ b'),av=$('#calcA b');if(qv)qv.textContent=Calc.qty||'1';if(av)av.textContent=Calc.amt||'0';
 if(el('calcCount'))el('calcCount').textContent=t.lines;
 if(el('calcQty'))el('calcQty').textContent=t.qty;
 if(el('calcTotal'))el('calcTotal').textContent=inr(t.total);
 if(el('calcSub'))el('calcSub').textContent=inr(t.sub);
 if(el('calcDiscRow'))el('calcDiscRow').style.display=t.disc>0?'flex':'none';
 if(el('calcDisc'))el('calcDisc').textContent='-'+inr(t.disc);
 if(el('calcTaxRow'))el('calcTaxRow').style.display=t.tax>0?'flex':'none';
 if(el('calcTax'))el('calcTax').textContent=inr(t.tax);
 if(el('calcItems'))el('calcItems').innerHTML=calcListHTML();
 if(el('calcNext'))el('calcNext').textContent=Calc.f==='q'?'Next →':'Add +';
 if(el('calcRound'))el('calcRound').textContent=money(t.round);
 if(el('calcRoundRow'))el('calcRoundRow').style.display=Math.abs(t.round)>=0.005?'flex':'none';
 const q=$('#calcQ'),a=$('#calcA');if(q)q.classList.toggle('on',Calc.f==='q');if(a)a.classList.toggle('on',Calc.f==='a');
 const pr=$('#calcPayRow');if(pr)[...pr.children].forEach(b=>b.classList.toggle('on',b.dataset.pay===Calc.pay))}
V.fastcalc=()=>{if(!Calc.qty&&!Calc.amt)Calc.f='q';if(!['Cash','UPI','Card'].includes(Calc.pay))Calc.pay='Cash';const t=calcTotals();
 return `<div class="pagehead"><div><h1>Fast Calc</h1><p>Keypad billing • Qty × Amount</p></div><div class="acts" style="margin:0"><button class="btn o sm" onclick="calcClear()">${I('trash',14)} Clear</button><button class="btn o sm" onclick="calcHistory()">${I('clock',15)} History</button></div></div>
 <div class="calc-wrap">
  <div class="panel card calc-entry">
   <div class="calc-display">
    <button id="calcQ" class="calc-field ${Calc.f==='q'?'on':''}" onclick="calcFocus('q')"><small>Quantity</small><b>${Calc.qty||'1'}</b></button>
    <span class="calc-x">×</span>
    <button id="calcA" class="calc-field ${Calc.f==='a'?'on':''}" onclick="calcFocus('a')"><small>Amount / Rate</small><b>${Calc.amt||'0'}</b></button>
   </div>
   <div id="calcName">${calcNameHTML()}</div>
   <div class="calc-pad">
    ${['7','8','9','del','4','5','6','clear','1','2','3','.','0','00'].map(k=>`<button class="calc-key ${k==='del'||k==='clear'?'calc-fn':''}" onclick="${k==='del'?"calcKey('del')":k==='clear'?"calcKey('clear')":`calcKey('${k}')`}">${k==='del'?I('back',18):k==='clear'?'C':k}</button>`).join('')}
    <button id="calcNext" class="calc-key calc-next" onclick="calcNext()">${Calc.f==='q'?'Next →':'Add +'}</button>
   </div>
  </div>
  <div class="panel card calc-cart">
   <div class="calc-stats"><div><small>Total Items</small><b id="calcCount">${t.lines}</b></div><div><small>Total Qty</small><b id="calcQty">${t.qty}</b></div><div><small>Total Amount</small><b id="calcTotal">${inr(t.total)}</b></div></div>
   <div class="calc-list" id="calcItems">${calcListHTML()}</div>
   <div class="ln"><span>Subtotal</span><b id="calcSub">${inr(t.sub)}</b></div>
   <div class="ln" id="calcDiscRow" style="display:${t.disc>0?'flex':'none'}"><span>Discount</span><b id="calcDisc">-${inr(t.disc)}</b></div>
   <div class="ln" id="calcTaxRow" style="display:${t.tax>0?'flex':'none'}"><span>GST${t.rate?' ('+t.rate+'%)':''}</span><b id="calcTax">${inr(t.tax)}</b></div>
   <div class="ln" id="calcRoundRow" style="display:${Math.abs(t.round)>=0.005?'flex':'none'}"><span>Round off</span><b id="calcRound">${(t.round<0?'-':'+')+inr(Math.abs(t.round))}</b></div>
   <div id="calcOpts">${calcOptsHTML()}</div>
  </div>
 </div>
 <div class="calcbar">
  <div class="calcbar-in calcbar-pay"><div class="pay-row" id="calcPayRow">${['Cash','UPI','Card'].map(p=>`<button data-pay="${p}" class="${Calc.pay===p?'on':''}" onclick="calcPay('${p}')">${p}</button>`).join('')}</div></div>
  <div class="calcbar-in"><button class="calc-sum" onclick="calcPreview()"><small>${t.lines} item${t.lines===1?'':'s'} • ${t.qty} qty</small><b>${inr(t.total)}</b></button><button class="btn o" onclick="calcStore(false)">Save</button><button class="btn b" onclick="calcSavePrint()">${I('printer',16)} Print</button><button class="btn b" onclick="calcPreview()">${I('file',16)} Preview</button></div>
 </div>`;
};
function calcDetailSum(){const t=calcTotals(),set=(id,v)=>{const e=$('#'+id);if(e)e.textContent=v},show=(id,on)=>{const e=$('#'+id);if(e)e.style.display=on?'flex':'none'};
 set('cdSub',inr(t.sub));set('cdDisc','-'+inr(t.disc));set('cdTax',inr(t.tax));set('cdTotal',inr(t.total));
 set('cdRound',(t.round<0?'-':'+')+inr(Math.abs(t.round)));
 show('cdDiscRow',t.disc>0);show('cdTaxRow',t.tax>0);show('cdRoundRow',Math.abs(t.round)>=0.005);
 const cr=$('#cdChangeRow');if(cr)cr.style.display=Calc.cash>t.total?'flex':'none';
 set('cdChange',inr(Math.max(0,Calc.cash-t.total)))}
function calcDetails(){const t=calcTotals();
 openSheet(`<h3>Checkout details</h3><div class="fg">
  <div><label class="lb">Customer name</label><input value="${esc(Calc.cust)}" oninput="Calc.cust=this.value;calcSave()" placeholder="Optional"></div>
  <div><label class="lb">Mobile</label><input type="tel" inputmode="numeric" value="${esc(Calc.phone)}" oninput="Calc.phone=this.value;calcSave()" placeholder="Optional"></div>
  <div><label class="lb">Discount ${Calc.dtype==='pct'?'%':'₹'}</label><input type="number" min="0" value="${Calc.disc||''}" oninput="Calc.disc=+this.value||0;calcSave();calcDetailSum()"></div>
  <div><label class="lb">Discount type</label><select onchange="Calc.dtype=this.value;calcSave();calcDetails()"><option value="amt" ${Calc.dtype!=='pct'?'selected':''}>₹ Amount</option><option value="pct" ${Calc.dtype==='pct'?'selected':''}>% Percent</option></select></div>
  <div><label class="lb">GST</label><select onchange="Calc.gstOn=this.value==='1';calcSave();calcDetailSum()"><option value="0" ${!Calc.gstOn?'selected':''}>Off</option><option value="1" ${Calc.gstOn?'selected':''}>Add GST</option></select></div>
  <div><label class="lb">GST %</label><input type="number" min="0" inputmode="decimal" value="${Calc.gstRate||''}" oninput="Calc.gstRate=+this.value||0;calcSave();calcDetailSum()" placeholder="18"></div>
  <div><label class="lb">Payment</label><select onchange="Calc.pay=this.value;calcSave()">${['Cash','UPI','Card','Credit'].map(p=>`<option ${Calc.pay===p?'selected':''}>${p}</option>`).join('')}</select></div>
  <div><label class="lb">Round off</label><select onchange="Calc.round=this.value==='1';calcSave();calcDetailSum()"><option value="1" ${Calc.round?'selected':''}>Round to nearest ₹</option><option value="0" ${!Calc.round?'selected':''}>Keep paise</option></select></div>
  <div><label class="lb">Cash received</label><input type="number" min="0" value="${Calc.cash||''}" oninput="Calc.cash=+this.value||0;calcSave();calcDetailSum()" placeholder="Optional"></div>
  <div class="full"><label class="lb">Note</label><input value="${esc(Calc.note)}" oninput="Calc.note=this.value;calcSave()" placeholder="Optional"></div>
 </div>
 <div class="ln"><span>Subtotal</span><b id="cdSub">${inr(t.sub)}</b></div>
 <div class="ln" id="cdDiscRow" style="display:${t.disc>0?'flex':'none'}"><span>Discount</span><b id="cdDisc">-${inr(t.disc)}</b></div>
 <div class="ln" id="cdTaxRow" style="display:${t.tax>0?'flex':'none'}"><span>GST${t.rate?' ('+t.rate+'%)':''}</span><b id="cdTax">${inr(t.tax)}</b></div>
 <div class="ln" id="cdRoundRow" style="display:${Math.abs(t.round)>=0.005?'flex':'none'}"><span>Round off</span><b id="cdRound">${(t.round<0?'-':'+')+inr(Math.abs(t.round))}</b></div>
 <div class="ln tt"><span>Grand Total</span><b id="cdTotal">${inr(t.total)}</b></div>
 <div class="ln" id="cdChangeRow" style="display:${Calc.cash>t.total?'flex':'none'}"><span>Change</span><b id="cdChange">${inr(Math.max(0,Calc.cash-t.total))}</b></div>
 <div class="acts"><button class="btn o" onclick="closeAll();calcStore(false)">Save</button><button class="btn b" onclick="closeAll();calcStore(true)">${I('printer',18)} Print</button><button class="btn b" onclick="closeAll();calcCheckout()">Checkout</button></div>`)}
function calcOptsHTML(){return `<div class="fg calc-opts">
 <div><label class="lb">Discount ${Calc.dtype==='pct'?'%':'₹'}</label><input type="number" min="0" inputmode="decimal" value="${Calc.disc||''}" oninput="Calc.disc=+this.value||0;calcSave();calcUI()" placeholder="0"></div>
 <div><label class="lb">Discount type</label><select onchange="Calc.dtype=this.value;calcSave();calcOptsUI();calcUI()"><option value="amt" ${Calc.dtype!=='pct'?'selected':''}>₹ Amount</option><option value="pct" ${Calc.dtype==='pct'?'selected':''}>% Percent</option></select></div>
 <div><label class="lb">GST</label><select onchange="Calc.gstOn=this.value==='1';calcSave();calcUI()"><option value="0" ${!Calc.gstOn?'selected':''}>Off</option><option value="1" ${Calc.gstOn?'selected':''}>Add GST</option></select></div>
 <div><label class="lb">GST %</label><input type="number" min="0" inputmode="decimal" value="${Calc.gstRate||''}" oninput="Calc.gstRate=+this.value||0;calcSave();calcUI()" placeholder="18"></div>
</div>`}
function calcOptsUI(){const el=$('#calcOpts');if(el)el.innerHTML=calcOptsHTML()}
function calcPay(p){Calc.pay=p;calcSave();const r=$('#calcPayRow');if(r)[...r.children].forEach(b=>b.classList.toggle('on',b.dataset.pay===p))}
function calcBillObj(){const t=calcTotals();return{id:'preview',no:'PREVIEW',t:Date.now(),items:Calc.items.map(i=>({...i})),sub:t.sub,disc:t.disc,dtype:t.dtype,tax:t.tax,gstRate:t.rate,gstOn:!!Calc.gstOn,total:t.total,round:t.round,pay:Calc.pay||'Cash',cust:(Calc.cust||'').trim(),phone:(Calc.phone||'').trim(),note:Calc.note,calc:true,src:'fastcalc'}}
const CALC_PAPERS=[['58','2 inch'],['80','3 inch'],['104','4 inch'],['a5','A5'],['a4','A4']];
function calcPaper(){return Calc.paper||DB.d.set.paper}
function calcPaperSet(p){Calc.paper=p;calcSave();calcPreview()}
function calcPrintNow(){if(!Calc.items.length)return toast('Add at least one item');const s=DB.d.set,old=s.paper,p=calcPaper();s.paper=p;const b=calcBillObj(),restore=()=>{s.paper=old};
 try{const r=Print.run(b);if(r&&typeof r.then==='function')r.finally(()=>setTimeout(restore,400));else setTimeout(restore,400)}catch(e){restore();throw e}}
function calcSavePrint(){if(!Calc.items.length)return toast('Add at least one item');const s=DB.d.set,old=s.paper,p=calcPaper();calcStore(false);const b=DB.d.bills[0];if(!b)return;if(p===old)return Print.run(b);s.paper=p;
 try{const r=Print.run(b);if(r&&typeof r.then==='function')r.finally(()=>setTimeout(()=>{s.paper=old},400));else setTimeout(()=>{s.paper=old},400)}catch(e){s.paper=old;throw e}}
function calcPreview(){if(!Calc.items.length)return toast('Add at least one item');const b=calcBillObj(),p=calcPaper(),sheet=['a4','a5'].includes(p),lbl=(CALC_PAPERS.find(x=>x[0]===p)||[,'Receipt'])[1];
 openSheet(`<h3>Bill Preview</h3><p class="mut">Choose paper size, then print the same receipt format</p>
 <div class="calc-papers">${CALC_PAPERS.map(([k,l])=>`<button class="calc-paper ${p===k?'on':''}" onclick="calcPaperSet('${k}')">${l}</button>`).join('')}</div>
 <div class="calc-preview">${Print.calcHtml(b,sheet,p)}</div>
 <div class="acts"><button class="btn o" onclick="closeAll()">Close</button><button class="btn b" onclick="calcPrintNow()">${I('printer',18)} Print ${lbl}</button></div>`)}
function calcStore(pr){const D=DB.d;if(!Calc.items.length)return toast('Add at least one item');const ph=(Calc.phone||'').trim(),nm=(Calc.cust||'').trim();
 let c=null;if(ph||nm){c=D.custs.find(x=>ph&&x.phone===ph)||(!ph&&D.custs.find(x=>x.name.toLowerCase()===nm.toLowerCase()));if(!c){c={id:uid(),name:nm||'Customer',phone:ph,due:0};D.custs.push(c)}}
 const b=calcBillObj();b.id=uid();b.no=D.seq++;b.t=Date.now();b.custId=c?c.id:'';b.cust=c?c.name:(nm||'');b.phone=c?c.phone:(ph||'');
 if(c&&b.pay==='Credit')c.due=(c.due||0)+b.total;
 D.bills.unshift(b);DB.save();calcResetEntry();
 toast('Fast Calc #'+b.no+' saved');render();if(pr)Print.run(b)}
function calcCheckout(){if(!Calc.items.length)return toast('Add at least one item');const t=calcTotals();
 const items=Calc.items.map(i=>({id:uid(),name:i.name,price:+i.price||0,cost:+i.cost||0,gst:Calc.gstOn?t.rate:0,cat:i.cat||'',qty:+i.qty||1}));
 if(Cart.items.length){if(TAB.l.length>=10)return toast('Maximum 10 bill tabs');Cart=newCart();TAB.l.push(Cart);TAB.i=TAB.l.length-1}
 Cart.items=items;Cart.pay=Calc.pay||'Cash';Cart.cname=(Calc.cust||'').trim();Cart.cphone=(Calc.phone||'').trim();Cart.note=Calc.note||'';Cart.disc=t.disc;Cart.dtype='amt';
 tabSave();calcResetEntry();go('billing')}
const calcBills=()=>DB.d.bills.filter(isCalcBill).sort((a,b)=>(+b.t||0)-(+a.t||0));
function calcHistoryClear(){const list=calcBills();if(!list.length)return toast('No Fast Calc history');
 Dlg.confirm('Clear all Fast Calc history? Normal bills will not be affected.',()=>{const ids=new Set(list.map(b=>b.id));DB.d.bills=DB.d.bills.filter(b=>!ids.has(b.id));DB.save();toast('Fast Calc history cleared');calcHistory()},{yes:'Clear',danger:1})}
function calcHistory(){const list=calcBills();
 openSheet(`<h3>Fast Calc History</h3><p class="mut">Saved calculator entries • tap to view or reprint</p>${list.length?`<div class="calc-hist-bar"><button class="btn o sm" onclick="calcHistoryClear()">${I('trash',14)} Clear History</button></div><div class="bl-list">${list.map(b=>{const n=(b.items||[]).reduce((s,i)=>s+(+i.qty||0),0);return `<div class="bl-row" onclick="calcBillView('${b.id}')"><div class="fl"><h4>${fmtD(b.t)}</h4><small>${n} qty${b.pay?' • '+esc(b.pay):''}${b.cust?' • '+esc(b.cust):''}</small></div><div class="bl-amt"><b>${inr(b.total)}</b><span class="bl-badge info">Calc</span></div></div>`}).join('')}</div>`:`<div class="calc-empty">No Fast Calc entries yet. Tap Save on Fast Calc to keep one.</div>`}`)}
function calcBillView(id){const b=DB.d.bills.find(x=>x.id===id);if(!b)return toast('Entry not found');const items=b.items||[];
 openSheet(`<h3>Fast Calc • ${esc(b.no)}</h3><p class="mut">${fmtD(b.t)} • ${esc(b.pay||'Cash')}${b.cust?' • '+esc(b.cust):''}</p>
 ${items.map(i=>`<div class="ln"><span>${esc(i.name)} × ${i.qty}</span><b>${inr((+i.qty||0)*(+i.price||0))}</b></div>`).join('')}
 <div class="ln"><span>Subtotal</span><b>${inr(b.sub)}</b></div>${b.disc?`<div class="ln ok"><span>Discount</span><b>-${inr(b.disc)}</b></div>`:''}${b.tax?`<div class="ln"><span>GST${b.gstRate?' ('+b.gstRate+'%)':''}</span><b>${inr(b.tax)}</b></div>`:''}${Math.abs(+b.round||0)>=0.005?`<div class="ln"><span>Round off</span><b>${(+b.round<0?'-':'+')+inr(Math.abs(+b.round))}</b></div>`:''}
 <div class="ln tt"><span>Total</span><b>${inr(b.total)}</b></div>
 <div class="acts"><button class="btn b" onclick="Print.run(DB.d.bills.find(x=>x.id==='${b.id}'))">${I('printer',18)} Print</button><button class="btn o" onclick="calcHistory()">Back</button></div>`)}
function calcQuote(){const D=DB.d;if(!Calc.items.length)return toast('Add at least one item');if(typeof MexigoAccess!=='undefined'&&!MexigoAccess.can('allowA4Templates'))return MexigoAccess.lock('allowA4Templates');
 D.quotes=Array.isArray(D.quotes)?D.quotes:[];D.qseq=+D.qseq||1;
 const t=calcTotals(),items=Calc.items.map(i=>({...i,gst:Calc.gstOn?t.rate:0})),q={id:uid(),no:'Q'+String(D.qseq++).padStart(4,'0'),t:Date.now(),items,sub:t.sub,disc:t.disc,dtype:t.dtype,tax:t.tax,gstRate:t.rate,total:t.total,cust:(Calc.cust||'').trim()||'Walk-in Customer',phone:(Calc.phone||'').trim(),note:Calc.note,valid:Date.now()+15*864e5};
 D.quotes.unshift(q);DB.save();calcResetEntry();
 toast('Quotation '+q.no+' saved');render();Print.a4('quotation',q.id)}
(function(){document.addEventListener('keydown',e=>{if(location.hash!=='#fastcalc')return;
 const tg=(e.target||{}).tagName||'';if(/INPUT|TEXTAREA|SELECT/.test(tg))return;
 if(/^[0-9]$/.test(e.key)){e.preventDefault();calcKey(e.key)}
 else if(e.key==='.'){e.preventDefault();calcKey('.')}
 else if(e.key==='Backspace'){e.preventDefault();calcKey('del')}
 else if(e.key==='Enter'||e.key==='+'){e.preventDefault();calcNext()}
 else if(e.key==='Tab'){e.preventDefault();calcFocus(Calc.f==='q'?'a':'q')}
 else if(e.key==='Escape'){calcKey('clear')}
})})();

/* ---- STEP 8: dedicated scan-only billing ---- */
const Scan={items:[],pay:'Cash',disc:0,dtype:'amt',gstOn:false,gstRate:18,cust:'',phone:'',note:'',opts:false,busy:false};
try{const s=JSON.parse(localStorage.getItem('mx_scan_v1'));if(s&&typeof s==='object')Object.assign(Scan,s)}catch(e){}
Scan.busy=false;
const scanSave=()=>localStorage.setItem('mx_scan_v1',JSON.stringify(Scan));
function scanFind(code){const c=String(code||'').trim().toUpperCase();if(!c)return null;return DB.d.prods.find(p=>p.bc&&String(p.bc).trim().toUpperCase()===c)||null}
function scanTotals(){const sub=Scan.items.reduce((s,i)=>s+(+i.price||0)*(+i.qty||0),0),dtype=Scan.dtype==='pct'?'pct':'amt',disc=Math.min(sub,Math.max(0,dtype==='pct'?sub*(+Scan.disc||0)/100:+Scan.disc||0)),base=sub-disc,rate=Scan.gstOn?Math.max(0,+Scan.gstRate||0):0,tax=base*rate/100,raw=base+tax,total=Math.round(raw),qty=Scan.items.reduce((s,i)=>s+(+i.qty||0),0);return{sub,disc,dtype,rate,tax,raw,total,round:total-raw,lines:Scan.items.length,qty,idisc:0}}
function scanBeep(ok){try{const A=window.AudioContext||window.webkitAudioContext;if(A){const ac=scanBeep.ac||(scanBeep.ac=new A()),o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=ok?1250:280;g.gain.value=.07;o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+(ok?0.08:0.18))}}catch(e){}if(navigator.vibrate)navigator.vibrate(ok?60:[40,60,40])}
function scanAdd(id){const p=DB.d.prods.find(x=>x.id===id);if(!p)return toast('Product not found');const it=Scan.items.find(x=>x.id===id);if((+p.stock||0)<=0)return toast('Out of stock: '+p.name);if((+p.stock||0)<=(it?it.qty:0))return toast('Not enough stock: '+p.name);
 if(it)it.qty++;else Scan.items.push({id:p.id,name:p.name,price:+p.price||0,cost:+p.cost||0,gst:+p.gst||0,cat:p.cat||'',qty:1,bc:p.bc||''});
 scanBeep(true);scanSave();scanUI();scanScrollLatest(it?it.id:id)}
function scanCode(code){const c=String(code||'').trim();if(!c)return false;const p=scanFind(c);if(p){scanAdd(p.id);return true}
 scanBeep(false);if($('#sheet')&&$('#sheet').classList.contains('open'))closeAll();scanNewProduct(c);return false}
function scanScrollLatest(id){const l=$('#scanList');if(!l)return;const row=id?[...l.querySelectorAll('.scan-item')].find(e=>e.dataset.id===id):null;if(row&&row.scrollIntoView){try{row.scrollIntoView({block:'nearest'})}catch(e){}}else l.scrollTop=l.scrollHeight}
function scanFocus(){if($('#sheet')&&$('#sheet').classList.contains('open'))return;const e=$('#scanInput');if(!e)return;try{e.setAttribute('inputmode','none');e.focus({preventScroll:true})}catch(x){try{e.focus()}catch(y){}}}
function scanListHTML(){if(!Scan.items.length)return `<div class="scan-empty">Scan a product to start</div>`;
 return Scan.items.map((i,k)=>`<div class="scan-item" data-id="${esc(i.id)}"><span class="scan-sr">${k+1}</span><div class="scan-info"><b>${esc(i.name)}</b><small>${inr(i.price)} each${i.bc?' • '+esc(i.bc):''}</small></div><div class="scan-qty"><button onclick="scanQty(${k},-1)" aria-label="Decrease quantity">−</button><span>${i.qty}</span><button onclick="scanQty(${k},1)" aria-label="Increase quantity">+</button></div><b class="scan-line">${inr(i.qty*i.price)}</b><button class="scan-del" onclick="scanDel(${k})" aria-label="Remove">${I('x',15)}</button></div>`).join('')}
function scanExtraHTML(t){const p=[];if(t.disc)p.push(`<span>Discount <b>-${inr(t.disc)}</b></span>`);if(t.tax)p.push(`<span>GST${t.rate?' '+t.rate+'%':''} <b>${inr(t.tax)}</b></span>`);if(Math.abs(t.round)>=0.005)p.push(`<span>Round <b>${(t.round<0?'-':'+')+inr(Math.abs(t.round))}</b></span>`);return p.join('')}
function scanUI(){const t=scanTotals(),set=(id,v)=>{const e=$('#'+id);if(e)e.textContent=v};
 const l=$('#scanList'),st=l?l.scrollTop:0;if(l)l.innerHTML=scanListHTML();if(l)l.scrollTop=st;
 set('scanItems',t.lines);set('scanSub',inr(t.sub));set('scanTotal',inr(t.total));
 set('scanQtyHead',t.lines+' item'+(t.lines===1?'':'s')+' • '+t.qty+' qty');
 set('scanDiscVal','-'+inr(t.disc));set('scanTaxVal',inr(t.tax));set('scanRoundVal',(t.round<0?'-':'+')+inr(Math.abs(t.round)));
 const x=$('#scanExtra');if(x)x.innerHTML=scanExtraHTML(t);
 const b=$('#scanCreateBtn');if(b){b.disabled=!Scan.items.length;b.classList.toggle('disabled',!Scan.items.length)}
 const o=$('#scanOpts');if(o)o.style.display=Scan.opts?'block':'none';const sb=$('.scanbill');if(sb)sb.classList.toggle('scan-opt-open',Scan.opts)}
function scanQty(i,d){const it=Scan.items[i];if(!it)return;if(d>0){const p=DB.d.prods.find(x=>x.id===it.id);if(p&&it.qty>=(+p.stock||0))return toast('Not enough stock: '+it.name)}it.qty+=d;if(it.qty<=0)Scan.items.splice(i,1);scanSave();scanUI()}
function scanDel(i){Scan.items.splice(i,1);scanSave();scanUI()}
function scanClear(){if(!Scan.items.length)return;Dlg.confirm('Clear this scanned bill?',()=>{scanReset();scanUI()},{yes:'Clear',danger:1})}
function scanOptsHTML(){const t=scanTotals();return `<div class="scan-optgrid">
 <div><label class="lb">Discount ${Scan.dtype==='pct'?'%':'₹'}</label><input type="number" min="0" inputmode="decimal" value="${Scan.disc||''}" oninput="Scan.disc=+this.value||0;scanSave();scanUI()" placeholder="0"></div>
 <div><label class="lb">Discount type</label><select onchange="Scan.dtype=this.value;scanSave();scanOptsUI();scanUI()"><option value="amt" ${Scan.dtype!=='pct'?'selected':''}>₹ Amount</option><option value="pct" ${Scan.dtype==='pct'?'selected':''}>% Percent</option></select></div>
 <div><label class="lb">GST</label><select onchange="Scan.gstOn=this.value==='1';scanSave();scanUI()"><option value="0" ${!Scan.gstOn?'selected':''}>Off</option><option value="1" ${Scan.gstOn?'selected':''}>Add GST</option></select></div>
 <div><label class="lb">GST %</label><input type="number" min="0" inputmode="decimal" value="${Scan.gstRate||''}" oninput="Scan.gstRate=+this.value||0;scanSave();scanUI()" placeholder="18"></div>
 <div class="full scan-optlines"><span>Discount <b id="scanDiscVal">-${inr(t.disc)}</b></span><span>GST <b id="scanTaxVal">${inr(t.tax)}</b></span>${Math.abs(t.round)>=0.005?`<span>Round <b id="scanRoundVal">${(t.round<0?'-':'+')+inr(Math.abs(t.round))}</b></span>`:''}</div>
</div>`}
function scanOptsUI(){const e=$('#scanOpts');if(e&&Scan.opts)e.innerHTML=scanOptsHTML()}
function scanOpts(){Scan.opts=!Scan.opts;scanSave();const e=$('#scanOpts');if(e){e.style.display=Scan.opts?'block':'none';if(Scan.opts)e.innerHTML=scanOptsHTML()}
 const sb=$('.scanbill');if(sb)sb.classList.toggle('scan-opt-open',Scan.opts)}
function scanNewProduct(bc){const D=DB.d,cat=D.cats[0]||'';
 openSheet(`<h3>New Product</h3><p class="mut">Barcode not found. Add this product once and it will be added to the bill.</p><div class="fg">
 <div class="full"><label class="lb">Barcode</label><input id="sp_bc" value="${esc(bc)}"></div>
 <div class="full"><label class="lb">Product name</label><input id="sp_name" placeholder="e.g. Parle-G 100g"></div>
 <div class="full"><label class="lb">Category</label><select id="sp_cat">${D.cats.map(c=>`<option ${c===cat?'selected':''}>${esc(c)}</option>`).join('')}</select></div>
 <div><label class="lb">Selling price</label><input id="sp_price" type="number" min="0" inputmode="decimal" placeholder="0"></div>
 <div><label class="lb">Cost price</label><input id="sp_cost" type="number" min="0" inputmode="decimal" placeholder="0"></div>
 <div><label class="lb">GST %</label><input id="sp_gst" type="number" min="0" inputmode="decimal" value="0"></div>
 <div><label class="lb">Stock</label><input id="sp_stock" type="number" min="0" inputmode="numeric" value="1"></div>
 <div><label class="lb">Low stock alert</label><input id="sp_min" type="number" min="0" inputmode="numeric" value="5"></div>
 </div><div class="acts"><button class="btn o" onclick="closeAll()">Cancel</button><button class="btn b" onclick="scanProdSave()">${I('check',17)} Save & Add</button></div>`);
 setTimeout(()=>{const e=$('#sp_name');if(e)e.focus()},320)}
function scanProdSave(){const D=DB.d,g=k=>($('#sp_'+k)?$('#sp_'+k).value.trim():''),n=k=>+g(k)||0,name=g('name'),bc=g('bc');
 if(!name)return toast('Enter product name');if(bc&&D.prods.some(p=>p.bc&&String(p.bc).toUpperCase()===bc.toUpperCase()))return toast('This barcode is already used by another item');
 const p={id:uid(),name,cat:$('#sp_cat').value,price:n('price'),cost:n('cost'),gst:n('gst'),stock:g('stock')===''?1:n('stock'),min:g('min')===''?5:n('min'),bc,img:''};
 D.prods.push(p);DB.save();closeAll();scanAdd(p.id);toast('Product added: '+p.name);scanFocus()}
function scanCustFill(phone){const c=DB.d.custs.find(x=>x.phone===String(phone||'').trim());if(!c)return;Scan.cust=c.name||'';Scan.phone=c.phone||'';scanSave();const e=$('#scanCustName');if(e)e.value=Scan.cust}
function scanPay(p){Scan.pay=p;scanSave();const r=$('#scanPay');if(r)r.innerHTML=['Cash','UPI','Card','Credit'].map(x=>`<button data-pay="${x}" class="${x===p?'on':''}" onclick="scanPay('${x}')">${x===p?I('check',13):''}${x}</button>`).join('');const e=$('#scanSheetPay');if(e)e.textContent='('+p+')';const h=$('#scanPayHead');if(h)h.textContent=p}
function scanCreate(){if(!Scan.items.length)return toast('Scan at least one product');const t=scanTotals(),D=DB.d;
 openSheet(`<h3>Create Bill</h3><p class="mut">${t.lines} item${t.lines===1?'':'s'} • ${t.qty} qty • ${inr(t.total)}</p>
 <div class="pay-head">Payment mode <span id="scanPayHead">${Scan.pay}</span></div><div class="pays" id="scanPay">${['Cash','UPI','Card','Credit'].map(p=>`<button data-pay="${p}" class="${Scan.pay===p?'on':''}" onclick="scanPay('${p}')">${Scan.pay===p?I('check',13):''}${p}</button>`).join('')}</div>
 <div class="fg" style="margin-top:12px"><div><label class="lb">Customer mobile</label><input type="tel" inputmode="numeric" list="scanCl" value="${esc(Scan.phone)}" oninput="Scan.phone=this.value;scanSave()" onchange="scanCustFill(this.value)" placeholder="Optional"><datalist id="scanCl">${D.custs.filter(c=>c.phone).map(c=>`<option value="${esc(c.phone)}">${esc(c.name)}</option>`).join('')}</datalist></div><div><label class="lb">Customer name</label><input id="scanCustName" value="${esc(Scan.cust)}" oninput="Scan.cust=this.value;scanSave()" placeholder="Optional"></div><div class="full"><label class="lb">Note</label><input value="${esc(Scan.note)}" oninput="Scan.note=this.value;scanSave()" placeholder="Optional"></div></div>
 <div class="ln"><span>Subtotal</span><b>${inr(t.sub)}</b></div>${t.disc?`<div class="ln ok"><span>Discount</span><b>-${inr(t.disc)}</b></div>`:''}${t.tax?`<div class="ln"><span>GST${t.rate?' ('+t.rate+'%)':''}</span><b>${inr(t.tax)}</b></div>`:''}${Math.abs(t.round)>=0.005?`<div class="ln"><span>Round off</span><b>${(t.round<0?'-':'+')+inr(Math.abs(t.round))}</b></div>`:''}
 <div class="ln tt"><span>Grand Total <small id="scanSheetPay">(${Scan.pay})</small></span><b>${inr(t.total)}</b></div>
 <div class="acts"><button class="btn o" onclick="closeAll()">Cancel</button><button class="btn b" onclick="scanCommit(false)">${I('check',18)} Complete Bill</button></div>
 <div class="acts"><button class="btn b" onclick="scanCommit(true)">${I('printer',18)} Complete & Print</button></div>`)}
function scanCommit(pr){const D=DB.d;if(Scan.busy)return;if(!Scan.items.length)return toast('Scan at least one product');const ph=(Scan.phone||'').trim(),nm=(Scan.cust||'').trim();
 if(Scan.pay==='Credit'&&!ph&&!nm)return toast('Enter customer name or mobile for Credit');
 let c=null;if(ph||nm){c=D.custs.find(x=>ph&&x.phone===ph)||(!ph&&D.custs.find(x=>x.name.toLowerCase()===nm.toLowerCase()));if(!c){c={id:uid(),name:nm||'Customer',phone:ph,due:0};D.custs.push(c)}}
 Scan.busy=true;const t=scanTotals(),items=Scan.items.map(i=>({...i,gst:Scan.gstOn?t.rate:0}));
 const b={id:uid(),no:D.seq++,t:Date.now(),items,sub:t.sub,disc:t.disc,dtype:t.dtype,tax:t.tax,gstRate:t.rate,gst:!!Scan.gstOn,round:t.round,total:t.total,itemDiscount:0,pay:Scan.pay,custId:c?c.id:'',cust:c?c.name:'',phone:c?c.phone:'',note:Scan.note,type:'sale',src:'scan'};
 b.items.forEach(i=>{const p=D.prods.find(x=>x.id===i.id);if(p)p.stock=Math.max(0,(+p.stock||0)-(+i.qty||0))});
 if(c&&b.pay==='Credit')c.due=(c.due||0)+b.total;
 D.bills.unshift(b);DB.save();scanReset();closeAll();toast('Bill #'+b.no+' saved • Ready to scan');render();Scan.busy=false;if(pr){try{Print.run(b)}catch(e){toast('Print failed: '+(e.message||e))}}}
function scanReset(){Scan.items=[];Scan.disc=0;Scan.dtype='amt';Scan.gstOn=false;Scan.gstRate=18;Scan.pay='Cash';Scan.cust='';Scan.phone='';Scan.note='';Scan.opts=false;scanSave()}
V.scanbill=()=>{if(!['Cash','UPI','Card','Credit'].includes(Scan.pay))Scan.pay='Cash';const t=scanTotals();
 return `<div class="scanbill${Scan.opts?' scan-opt-open':''}">
 <div class="panel card scan-top">
  <div class="scan-inputrow"><div class="sf">${I('scan',18)}<input id="scanInput" placeholder="Scan or type barcode" inputmode="none" autocomplete="off" onpointerdown="this.inputMode='text'" onkeydown="if(event.key==='Enter'){event.preventDefault();scanManual(this.value)}"></div><button class="btn b scan-cam-btn" onclick="scanCam()" aria-label="Camera scan" title="Camera scan">${I('scan',20)}</button><button class="btn o scan-add-btn" onclick="scanManual(($('#scanInput')||{}).value)">Add</button></div>
 </div>
 <div class="panel card scan-mid">
  <div class="scan-mid-head"><h3>Scanned Products</h3><div class="scan-mid-meta"><small id="scanQtyHead">${t.lines} item${t.lines===1?'':'s'} • ${t.qty} qty</small><button class="scan-clear" onclick="scanClear()">Clear</button></div></div>
  <div class="scan-list" id="scanList">${scanListHTML()}</div>
 </div>
 </div>
 <div class="scanbar">
  <div class="scanbar-in"><div class="scan-stats"><div><small>Total Items</small><b id="scanItems">${t.lines}</b></div><div><small>Subtotal</small><b id="scanSub">${inr(t.sub)}</b></div><div><small>Grand Total</small><b id="scanTotal">${inr(t.total)}</b></div><div class="scan-extra" id="scanExtra">${scanExtraHTML(t)}</div></div>
   <div class="scanbar-btns"><button class="btn o" onclick="scanOpts()">${I('sliders',16)} Discount / GST</button><button id="scanCreateBtn" class="btn b" onclick="scanCreate()" ${Scan.items.length?'':'disabled'}>${I('receipt',18)} Create Bill</button></div>
  </div>
  <div id="scanOpts" class="scan-opts" style="display:${Scan.opts?'block':'none'}">${Scan.opts?scanOptsHTML():''}</div>
 </div>`};
AFTER.scanbill=()=>{scanUI();scanFocus()};
function scanCam(){openScanner(code=>{if(scanCode(code)){closeAll();scanFocus()}})}
function scanManual(v){const el=$('#scanInput'),c=String(v||'').trim();if(el)el.value='';if(c&&scanCode(c))scanFocus()}
(function(){let buf='',t=0;document.addEventListener('keydown',e=>{if(location.hash!=='#scanbill')return;const tg=(e.target||{}).tagName||'';if(/INPUT|TEXTAREA|SELECT/.test(tg))return;const n=Date.now();if(n-t>80)buf='';t=n;
 if(e.key==='Enter'){if(buf.length>=3){if(scanCode(buf))scanFocus();e.preventDefault()}buf='';return}if(e.key&&e.key.length===1)buf+=e.key})})();

/* ---- Step 17: full-screen UPI QR collection (reuses Barcode.qrSvg + bill pay state) ---- */
let UPIQ=null,UPIQ_TOKEN=0,UPIQ_OPEN=false,UPIQ_GUARD=false;
function upiShop(){const s=(DB.d&&DB.d.set)||{};return{id:String(s.upiId||'').trim(),name:String(s.upiName||s.name||'Payee').trim()||'Payee',qr:s.upiQr||''}}
function upiReady(){return !!upiShop().id}
function upiSetupPrompt(){return mxDialog({title:'Set up your UPI ID first',message:'Add your UPI ID in Settings so customers can scan and pay the exact amount.',buttons:[{label:'Cancel',cls:'o',value:false},{label:'Open UPI QR Setup',cls:'b',value:true}]}).then(v=>{if(v)go('upiqr')})}
function upiQrPop(){if(UPIQ_OPEN)upiSheetClose(false)}
function upiQrKey(e){if(e.key==='Escape'){e.preventDefault();upiSheetClose(true)}}
function upiSheetClose(back){
 const ov=document.getElementById('upi-qr-ov');if(ov)ov.remove();
 document.body.classList.remove('upi-qr-open');
 document.removeEventListener('keydown',upiQrKey);window.removeEventListener('popstate',upiQrPop);
 UPIQ=null;UPIQ_OPEN=false;
 if(back&&UPIQ_GUARD){UPIQ_GUARD=false;try{history.back()}catch(e){}}else UPIQ_GUARD=false}
function upiSheetOpen(o){if(UPIQ_OPEN)return;const shop=upiShop();if(!shop.id)return upiSetupPrompt();
 const amount=Math.round((+o.amount||0)*100)/100;if(!(amount>0))return toast('Amount is zero');
 UPIQ={kind:o.kind,id:o.id||'',amount,note:o.note||'',busy:false,token:++UPIQ_TOKEN};
 const ov=document.createElement('div');ov.id='upi-qr-ov';ov.className='upi-qr-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Scan to pay');
 ov.innerHTML=`<div class="upi-qr-head"><button type="button" class="upi-qr-back" onclick="upiSheetClose(true)" aria-label="Back">${I('back',20)}</button><b class="upi-qr-title">Scan to pay</b></div>
 <div class="upi-qr-body"><div class="upi-qr-box" id="upiQrBox"><div class="upi-qr-wait">Creating QR…</div></div>
 <div class="upi-qr-amt">${inr(amount)}</div>
 <div class="upi-qr-meta"><b>${esc(shop.name)}</b><span>${esc(shop.id)}</span></div></div>
 <div class="upi-qr-acts"><button type="button" id="upiQrPay" class="btn b upi-qr-pay" onclick="upiReceive()">Payment received</button><button type="button" class="btn o upi-qr-cancel" onclick="upiSheetClose(true)">Cancel</button></div>`;
 document.body.appendChild(ov);document.body.classList.add('upi-qr-open');
 UPIQ_OPEN=true;document.addEventListener('keydown',upiQrKey);window.addEventListener('popstate',upiQrPop);
 try{history.pushState({upiQr:1},'');UPIQ_GUARD=true}catch(e){UPIQ_GUARD=false}
 upiFillQr(UPIQ.token)}
async function upiFillQr(token){const st=UPIQ;if(!st)return;let svg='';
 try{const uri=Print.uri(st.amount,st.note||'Bill');svg=uri?await Barcode.qrSvg(uri):''}catch(e){svg=''}
 if(!UPIQ||UPIQ.token!==token)return;const box=document.getElementById('upiQrBox');if(!box)return;
 if(svg){box.innerHTML=svg;return}
 const shop=upiShop();if(shop.qr){box.innerHTML=`<img src="${esc(shop.qr)}" alt="UPI QR">`;return}
 box.innerHTML='<div class="upi-qr-fail">QR is not ready. Connect to the internet once, then try again.</div>'}
function upiReceive(){const st=UPIQ;if(!st||st.busy)return;st.busy=true;
 const btn=document.getElementById('upiQrPay');if(btn){btn.disabled=true;btn.textContent='Recording…'}
 try{
  if(st.kind==='cart'){
   if(!Cart.items.length){toast('Add items first');return}
   Cart.pay='UPI';tabSave();saveBill(false,true);
  }else{
   const b=DB.d.bills.find(x=>x.id===st.id);
   if(!b){toast('Bill not found');return}
   if(b.cancelled||b.pay!=='Credit'){toast('This bill is already paid');return}
   const amt=Math.min(+st.amount||0,billQrAmount(b));if(!(amt>0)){toast('Nothing left to collect');return}
   b.pay='UPI';b.paidAmt=Math.round(((+b.paidAmt||0)+amt)*100)/100;b.paidAt=Date.now();
   if(b.custId&&typeof Ledger!=='undefined'){try{Ledger.sync('cust',b.custId)}catch(e){}}
   DB.save();closeAll();render();toast('Payment recorded');
  }
 }finally{upiSheetClose(true)}}
function upiCartSheet(){const t=calc(Cart.items,Cart.disc,Cart.dtype);if(!Cart.items.length||!(t.total>0))return toast('Add items first');
 if(!upiReady())return upiSetupPrompt();upiSheetOpen({kind:'cart',amount:t.total,note:'Bill '+(DB.d.seq||'')})}
function upiBillSheet(id){const b=DB.d.bills.find(x=>x.id===id);if(!b)return;
 if(b.cancelled)return toast('This bill is cancelled');if(b.pay!=='Credit')return toast('This bill is already paid');
 const amt=billQrAmount(b);if(!(amt>0))return toast('Nothing left to collect');
 if(!upiReady())return upiSetupPrompt();upiSheetOpen({kind:'bill',id,amount:amt,note:'Bill '+b.no})}

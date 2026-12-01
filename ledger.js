/* LEDGER: offline-first party ledger (customers receivable / suppliers payable).
   Keeps manual payment / credit entries in its own versioned key so the
   existing cloud sync schema is untouched. Bills, returns and purchases are
   derived live from DB.d, so the ledger always reconciles with them. */
const Ledger={
 KEY:'mx_ledger_v1',_s:null,
 round(n){return Math.round((+n||0)*100)/100},
 party(k,id){if(typeof DB==='undefined'||!DB.d)return null;const l=k==='cust'?(DB.d.custs||[]):(DB.d.sups||[]);return l.find(x=>x.id===id)||null},
 load(){if(this._s)return this._s;let s=null;try{s=JSON.parse(localStorage.getItem(this.KEY))}catch(e){}
  if(s&&s.v===1){this._s=s;return s}return this.migrate()},
 migrate(){const s={v:1,at:Date.now(),cust:{},sup:{}};this._s=s;
  if(typeof DB!=='undefined'&&DB.d){(DB.d.custs||[]).forEach(p=>{s.cust[p.id]={open:this.round((+p.due||0)-this.nat('cust',p.id)),items:[]}});
   (DB.d.sups||[]).forEach(p=>{s.sup[p.id]={open:this.round((+p.due||0)-this.nat('sup',p.id)),items:[]}})}
  this.persist();return s},
 persist(){try{localStorage.setItem(this.KEY,JSON.stringify(this._s))}catch(e){}},
 group(k){return k==='cust'?'cust':'sup'},
 raw(k,id){const s=this._s||this.load(),g=this.group(k);return (s[g]&&s[g][id]&&s[g][id].items)||[]},
 rec(k,id){const s=this.load(),g=this.group(k);if(!s[g][id]){const p=this.party(k,id),base=p?(+p.due||0):0;s[g][id]={open:this.round(base-this.nat(k,id)),items:[]};this.persist()}return s[g][id]},
 open(k,id){return this.rec(k,id).open},
 sign(k,type){return type==='udhaar'?'dr':'cr'},
 derived(k,id){const D=(typeof DB!=='undefined'&&DB.d)?DB.d:{custs:[],sups:[],bills:[],rets:[],buys:[],prets:[]},out=[];
  if(k==='cust'){
   (D.bills||[]).forEach(b=>{if(b.custId!==id||b.cancelled||b.pay!=='Credit')return;
    out.push({t:b.t,label:'Bill #'+b.no,kind:'bill',ref:b.id,dr:+b.total||0,cr:0,manual:false,note:b.note||''})});
   (D.rets||[]).forEach(r=>{const b=(D.bills||[]).find(x=>x.id===r.billId);if(!b||b.custId!==id||b.cancelled||b.pay!=='Credit')return;
    out.push({t:r.t,label:'Return · Bill #'+b.no,kind:'ret',ref:r.id,dr:0,cr:+r.amt||0,manual:false,note:''})});
  }else{
   const p=this.party('sup',id),nm=((p&&p.name)||'').toLowerCase(),match=o=>o.supId?o.supId===id:!!(nm&&(o.sup||'').toLowerCase()===nm);
   (D.buys||[]).forEach(b=>{if(!match(b))return;
    out.push({t:b.t,label:'Purchase · '+b.name+' × '+b.qty,kind:'buy',ref:b.id,dr:this.round((+b.qty||0)*(+b.cost||0)),cr:0,manual:false,note:b.sup||''})});
   (D.prets||[]).forEach(r=>{if(!match(r))return;
    out.push({t:r.t,label:'Purchase return · '+r.name+' × '+r.qty,kind:'pret',ref:r.id,dr:0,cr:this.round((+r.qty||0)*(+r.cost||0)),manual:false,note:r.sup||''})});
  }
  return out},
 nat(k,id){let n=0;this.derived(k,id).forEach(e=>n+=e.dr-e.cr);
  this.raw(k,id).forEach(e=>n+=(this.sign(k,e.type)==='dr'?1:-1)*(+e.amt||0));return this.round(n)},
 label(k,type){if(type==='jama')return 'Payment received';if(type==='pay')return 'Payment paid';
  if(type==='credit')return 'Credit note';
  if(type==='udhaar')return k==='cust'?'Credit sale':'Credit purchase';return 'Entry'},
 entries(k,id){const rec=this.rec(k,id),arr=[];
  if(Math.abs(rec.open)>0.004)arr.push({t:0,label:'Opening balance',kind:'open',dr:rec.open>0?rec.open:0,cr:rec.open<0?-rec.open:0,manual:false,note:''});
  this.derived(k,id).forEach(e=>arr.push(e));
  rec.items.forEach(e=>{const s=this.sign(k,e.type);arr.push({id:e.id,t:e.t,label:this.label(k,e.type),kind:'manual',ref:e.id,dr:s==='dr'?(+e.amt||0):0,cr:s==='cr'?(+e.amt||0):0,manual:true,note:e.note||'',raw:e.type})});
  arr.sort((a,b)=>(a.t||0)-(b.t||0));let bal=0;
  arr.forEach(e=>{bal=this.round(bal+e.dr-e.cr);e.bal=bal});
  return arr.reverse()},
 balance(k,id){const e=this.entries(k,id);return e.length?e[0].bal:0},
 sync(k,id){const p=this.party(k,id);if(!p)return false;const b=this.balance(k,id);
  if(Math.abs((+p.due||0)-b)>0.004){p.due=b;return true}return false},
 /* Cloud sync transfers party dues as movements, while manual ledger items are
    local. Absorb any outside due change into the opening balance so the ledger
    follows due without re-pushing an opposing movement on every render. */
 reconcile(k,id){const p=this.party(k,id);if(!p)return false;
  const d=this.round((+p.due||0)-this.balance(k,id));if(Math.abs(d)<0.005)return false;
  const rec=this.rec(k,id);rec.open=this.round(rec.open+d);this.persist();return true},
 reconcileAll(){if(typeof DB==='undefined'||!DB.d)return false;let ch=false;
  (DB.d.custs||[]).forEach(p=>{if(this.reconcile('cust',p.id))ch=true});
  (DB.d.sups||[]).forEach(p=>{if(this.reconcile('sup',p.id))ch=true});
  if(ch)DB.save();return ch},
 add(k,id,type,amt,note,t){const rec=this.rec(k,id);
  rec.items.push({id:uid(),t:+t||Date.now(),type,amt:this.round(Math.abs(+amt||0)),note:(note||'').trim()});
  this.persist();this.sync(k,id);return rec.items[rec.items.length-1]},
 del(k,id,eid){const rec=this.rec(k,id);rec.items=rec.items.filter(e=>e.id!==eid);this.persist();this.sync(k,id)},
 setOpen(k,id,amt){const rec=this.rec(k,id);rec.open=this.round(+amt||0);this.persist();this.sync(k,id)},
 drop(k,id){const s=this.load();delete s[this.group(k)][id];this.persist()}
};

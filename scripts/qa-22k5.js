/* 22K-5 static QA: Pro template geometry, type sizes, barcodes, QR, metadata. */
const fs=require('fs');
const src=fs.readFileSync(require('path').join(__dirname,'..','labeldesign.js'),'utf8');
const a=src.indexOf('premiumPresets(){');
const b=src.indexOf('this._prem=out;return out}',a);
if(a<0||b<0)throw new Error('premiumPresets not found');
const body=src.slice(a+'premiumPresets'.length,b+'this._prem=out;return out}'.length);
const isJewel=(w,h)=>[[100,15],[100,12],[92,15],[92,12],[90,15],[90,12],[63,11]].some(([x,y])=>Math.abs(x-w)<.51&&Math.abs(y-h)<.51);
const geomFor=(w,h)=>{if(!isJewel(w,h))return null;const pw=w>=90?55:w>=62?38:Math.min(w,Math.round(w*.6*10)/10);return{printW:Math.min(w,pw),fold:Math.min(w,pw)/2,tail:Math.max(0,w-pw)}};
let n=0;
const fake={_prem:null,isJewel,geomFor};
const fn=new Function('uid','return function'+body);
fake.premiumPresets=fn(()=> 'id'+(++n));
const P=fake.premiumPresets();
const fails=[];const E=.06;
const bb=e=>({x:+e.x||0,y:+e.y||0,w:+e.w||0,h:+(e.h||(+e.fs?+e.fs*1.2:0))||0});
const overlap=(a,b)=>a.x<b.x+b.w-E&&b.x<a.x+a.w-E&&a.y<b.y+b.h-E&&b.y<a.y+a.h-E;
const kind=e=>e.type==='shape'?'shape':e.type==='line'||e.type==='border'?'line':e.type==='icon'?'icon':e.type==='table'?'table':e.type==='barcode'?'barcode':e.type==='qr'?'qr':'text';
for(const t of P){
  const g=t.rattail||geomFor(t.w,t.h), lim=g?g.printW:t.w;
  const els=t.els||[];
  if(!t.best)fails.push(t.id+': missing best');
  if(!t.included)fails.push(t.id+': missing included');
  if(!Array.isArray(t.what)||t.what.length<3)fails.push(t.id+': what < 3');
  if(!t.tplSample)fails.push(t.id+': not sampleable');
  els.forEach((e,i)=>{
    const q=bb(e), k=kind(e);
    if(q.x<1.5-E||q.y<1.5-E||q.x+q.w>lim-1.5+E||q.y+q.h>t.h-1.5+E)fails.push(`${t.id}: ${k}#${i} outside safe margin (${q.x},${q.y},${q.w},${q.h})`);
    if(q.x>=lim-E)fails.push(`${t.id}: ${k}#${i} in tail`);
    if(k==='text'&&(+e.fs<1.95-E))fails.push(`${t.id}: text#${i} fs ${e.fs}`);
    if(k==='table'&&(+e.fs<1.95-E))fails.push(`${t.id}: table#${i} fs ${e.fs}`);
    if(k==='barcode'){
      const min=Math.max(25,lim*.45);
      if(q.w<min-E)fails.push(`${t.id}: barcode#${i} width ${q.w} < ${min}`);
      if(+e.fs<1.95-E)fails.push(`${t.id}: barcode#${i} text fs ${e.fs}`);
    }
    if(k==='qr'&&(q.w<12-E||q.h<12-E))fails.push(`${t.id}: QR#${i} ${q.w}x${q.h} < 12`);
  });
  for(let i=0;i<els.length;i++)for(let j=i+1;j<els.length;j++){
    const A=els[i],B=els[j],ka=kind(A),kb=kind(B);if(ka==='line'||kb==='line'||ka==='shape'||kb==='shape')continue;
    if(ka==='icon'||kb==='icon')continue;
    if(overlap(bb(A),bb(B)))fails.push(`${t.id}: ${ka}#${i} overlaps ${kb}#${j}`);
  }
}
console.log('templates:',P.length);
console.log('ids:',P.map(t=>t.id).join(', '));
if(fails.length){console.log('FAIL ('+fails.length+')');fails.forEach(x=>console.log(' -',x));process.exit(1)}
console.log('PASS: safe margins, tail, min type 5.5pt, barcode width, QR 12mm, metadata');

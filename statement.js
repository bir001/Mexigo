/* STATEMENT: A4 account statement for a party ledger.
   Print uses the shared Step 9 A4 geometry (Print.raw). PDF is a small
   dependency-free generator so the file can also be shared through Web Share.
   The statement always uses the date filter currently selected on #party. */
const PS_W=595.28,PS_H=841.89;
function psEsc(s){return String(s??'').replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)').replace(/[^\x20-\x7E]/g,'?')}
function psWidth(t,size,bold){let w=0;for(const c of String(t)){let u=0.52;if(" .,:;|!ilI'`".includes(c))u=0.28;else if('MW@'.includes(c))u=0.9;else if(c>='0'&&c<='9')u=0.556;else if(c>='A'&&c<='Z')u=0.667;else if(c==='-')u=0.333;w+=u}return w*size*(bold?1.04:1)}
function psClip(t,max,size,bold){t=String(t??'');if(psWidth(t,size,bold)<=max)return t;let s=t;while(s.length>3&&psWidth(s+'...',size,bold)>max)s=s.slice(0,-1);return s+'...'}
function psMoney(n){return 'Rs '+Math.abs(+n||0).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2})}
function psDate(t){if(!t)return '-';return new Date(t).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'2-digit'})}
function psPeriodLabel(){const st=PARTYV,f=st.filter||'all',d=x=>x.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}),now=new Date();
 if(f==='all')return 'All time';
 if(f==='month')return d(new Date(now.getFullYear(),now.getMonth(),1))+' to '+d(new Date(now.getFullYear(),now.getMonth()+1,0));
 if(f==='last')return d(new Date(now.getFullYear(),now.getMonth()-1,1))+' to '+d(new Date(now.getFullYear(),now.getMonth(),0));
 return (st.from?d(new Date(st.from+'T00:00:00')):'Beginning')+' to '+(st.to?d(new Date(st.to+'T00:00:00')):'Today')}

const PartyStatement={
 info(kind,id){
  const p=(DB.d[kind]||[]).find(x=>x.id===id);if(!p)return null;
  Ledger.reconcileAll();
  const lk=partyKind(kind),bal=Ledger.balance(lk,id),open=Ledger.open(lk,id),period=partyPeriod(kind,id);
  const rows=period.rows.slice().reverse().filter(e=>e.kind!=='open').map(e=>({
   date:psDate(e.t),type:partyTypeMeta(kind,e).t,ref:e.label+(e.note?' - '+e.note:''),dr:+e.dr||0,cr:+e.cr||0,bal:+e.bal||0,tag:partyBalTag(kind,e.bal)}));
  const totalDr=rows.reduce((s,e)=>s+e.dr,0),totalCr=rows.reduce((s,e)=>s+e.cr,0);
  return{p,kind,id,lk,bal,open,start:period.start,closing:period.closing,rows,totalDr,totalCr,periodLabel:psPeriodLabel()};
 },
 fileName(info){const n=String(info.p.name||'party').replace(/[^a-z0-9]+/gi,'-').replace(/^-+|-+$/g,'').slice(0,40)||'party',d=new Date();
  return 'mexigo-statement-'+n+'-'+d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+'.pdf'},
 message(info){const shop=(DB.d.set&&DB.d.set.name)||'Mexigo';return `Hello ${info.p.name}, your account statement from ${shop} is ready. Closing balance: ${inr(Math.abs(info.closing))} (${partyBalText(info.kind,info.closing)}).`},
 html(kind,id){
  const info=this.info(kind,id);if(!info)return '';
  const s=DB.d.set||{},p=info.p,shopLines=[s.addr,s.phone?'Mobile: '+s.phone:'',s.gstin?'GSTIN: '+s.gstin:''].filter(Boolean);
  const partyLines=[p.phone?'Mobile: '+p.phone:'',p.gstin?'GSTIN: '+p.gstin:'',p.addr?'Address: '+p.addr:''].filter(Boolean);
  const balTag=partyBalTag(kind,info.closing),startTag=partyBalTag(kind,info.start),rows=info.rows.map(e=>`<tr><td>${esc(e.date)}</td><td>${esc(e.type)}</td><td>${esc(e.ref)}</td><td class="r">${e.dr?inr(e.dr):'—'}</td><td class="r">${e.cr?inr(e.cr):'—'}</td><td class="r"><b>${inr(Math.abs(e.bal))}</b>${e.tag?' '+e.tag:''}</td></tr>`).join('');
  const opening=`<tr class="opening"><td>—</td><td>Opening</td><td>Opening balance</td><td class="r">—</td><td class="r">—</td><td class="r"><b>${inr(Math.abs(info.start))}</b>${startTag?' '+startTag:''}</td></tr>`;
  const closing=`<tr class="closing"><td>—</td><td>Closing</td><td>Closing balance</td><td class="r">—</td><td class="r">—</td><td class="r"><b>${inr(Math.abs(info.closing))}</b>${balTag?' '+balTag:''}</td></tr>`;
  return `<div class="rc a4doc a4-statement">
  <div class="a4-top"><div class="a4-seller"><div class="a4-brand"><div class="a4-logo a4-logo-mark">${esc((s.name||'M').slice(0,1).toUpperCase())}</div><div><b>${esc(s.name||'Mexigo')}</b><small>${esc(shopLines.join(' • '))}</small></div></div></div>
   <div class="a4-doct"><h1>Account Statement</h1><p>${esc(info.periodLabel)}</p><table class="a4-meta"><tr><td>Party</td><td>${esc(p.name)}</td></tr>${p.phone?`<tr><td>Mobile</td><td>${esc(p.phone)}</td></tr>`:''}${p.gstin?`<tr><td>GSTIN</td><td>${esc(p.gstin)}</td></tr>`:''}<tr><td>Period</td><td>${esc(info.periodLabel)}</td></tr></table></div></div>
  <div class="a4-party"><div><h4>${kind==='custs'?'Receivable From':'Payable To'}</h4><b>${esc(p.name)}</b><p>${partyLines.map(esc).join('<br>')||'—'}</p></div><div><h4>Account Summary</h4><b>${inr(Math.abs(info.closing))} ${balTag}</b><p>${esc(partyBalText(kind,info.closing))} • Opening ${inr(Math.abs(info.start))} ${startTag}</p></div></div>
  <table class="a4-table a4-statement-table"><thead><tr><th>Date</th><th>Type</th><th>Ref</th><th class="r">Debit</th><th class="r">Credit</th><th class="r">Balance</th></tr></thead><tbody>${opening}${rows}${closing}</tbody></table>
  <div class="a4-statement-sum"><div><span>Total debit</span><b>${inr(info.totalDr)}</b></div><div><span>Total credit</span><b>${inr(info.totalCr)}</b></div><div><span>Closing balance</span><b>${inr(Math.abs(info.closing))} ${balTag}</b></div></div>
  <p class="a4-statement-note">${esc(partyBalText(kind,info.closing))} • This is a computer generated account statement.</p>
  <div class="a4-foot">${esc(s.foot||'Thank you!')} • Statement generated on ${new Date().toLocaleDateString('en-IN')}</div></div>`;
 },
 print(kind,id){const html=this.html(kind,id);if(!html)return toast('Party not found');Print.raw(html,'A4',0);toast('Opening print dialog')},
 pdfBlob(kind,id){
  const info=this.info(kind,id);if(!info)return null;
  const s=DB.d.set||{},p=info.p,margin=Math.max(0,Math.min(40,docMarginMm('A4')))*72/25.4,left=margin,right=PS_W-margin,top=PS_H-margin,bottom=margin,W=right-left;
  const frac=[0.13,0.13,0.32,0.13,0.13,0.16],xs=[left];frac.forEach(f=>xs.push(xs[xs.length-1]+f*W));
  const pages=[];let cur='',y=top,pageNo=0;
  const T=(x,yy,size,bold,txt)=>{if(txt===''||txt==null)return;cur+=`BT /${bold?'F2':'F1'} ${size} Tf 1 0 0 1 ${x.toFixed(2)} ${yy.toFixed(2)} Tm (${psEsc(txt)}) Tj ET\n`};
  const TR=(xr,yy,size,bold,txt)=>T(xr-psWidth(txt,size,bold),yy,size,bold,txt);
  const L=(x1,y1,x2,y2)=>{cur+=`${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S\n`};
  const RECT=(x,yy,w,h,g)=>{cur+=`${g} g ${x.toFixed(2)} ${yy.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f 0 g\n`};
  const tableHead=()=>{const h=17;RECT(left,y-h,W,h,0.9);T(xs[0]+2,y-12,8,true,'Date');T(xs[1]+2,y-12,8,true,'Type');T(xs[2]+2,y-12,8,true,'Ref');TR(xs[4]-2,y-12,8,true,'Debit');TR(xs[5]-2,y-12,8,true,'Credit');TR(xs[6]-2,y-12,8,true,'Balance');y-=h;L(left,y,right,y)};
  const first=()=>{y=top;T(left,y,14,true,psClip(s.name||'Mexigo',W*0.55,14,true));TR(right,y,12,true,'ACCOUNT STATEMENT');let ly=y-14,ry=y-14;
   [s.addr,s.phone?'Mobile: '+s.phone:'',s.gstin?'GSTIN: '+s.gstin:''].filter(Boolean).forEach(line=>{T(left,ly,8.5,false,psClip(line,W*0.6,8.5,false));ly-=10});
   TR(right,ry,8.5,false,'Period: '+info.periodLabel);ry-=10;TR(right,ry,8.5,false,'Generated: '+new Date().toLocaleDateString('en-IN'));ry-=10;
   y=Math.min(ly,ry)-4;L(left,y,right,y);y-=14;const partyTop=y;
   T(left,y,9,true,'Party: '+p.name);y-=11;
   [p.phone?'Mobile: '+p.phone:'',p.gstin?'GSTIN: '+p.gstin:'',p.addr?'Address: '+p.addr:''].filter(Boolean).forEach(line=>{T(left,y,8.5,false,psClip(line,W*0.62,8.5,false));y-=10});
   TR(right,partyTop,8.5,false,'Opening: '+psMoney(info.start)+' '+partyBalTag(kind,info.start));
   TR(right,partyTop-10,8.5,false,'Closing: '+psMoney(info.closing)+' '+partyBalTag(kind,info.closing));
   y-=4;L(left,y,right,y);y-=12;tableHead()};
  const cont=()=>{y=top;T(left,y,10,true,'Account Statement - '+(p.name||'Party'));TR(right,y,8,false,'Period: '+info.periodLabel);y-=10;L(left,y,right,y);y-=12;tableHead()};
  const newPage=()=>{if(cur){pages.push(cur);cur=''}pageNo++;if(pageNo===1)first();else cont()};
  newPage();
  const rowH=15,row=(r,strong)=>{if(y-rowH<bottom+26)newPage();if(strong)L(left,y,right,y);
   T(xs[0]+2,y-10,7.5,strong,r.date);T(xs[1]+2,y-10,7.5,strong,r.type);T(xs[2]+2,y-10,7.5,strong,psClip(r.ref,xs[3]-xs[2]-4,7.5,strong));
   if(r.dr)TR(xs[4]-2,y-10,7.5,strong,psMoney(r.dr));else TR(xs[4]-2,y-10,7.5,strong,'-');
   if(r.cr)TR(xs[5]-2,y-10,7.5,strong,psMoney(r.cr));else TR(xs[5]-2,y-10,7.5,strong,'-');
   TR(xs[6]-2,y-10,7.5,strong,psMoney(r.bal)+(r.tag?' '+r.tag:''));y-=rowH;L(left,y,right,y)};
  row({date:'-',type:'Opening',ref:'Opening balance',dr:0,cr:0,bal:info.start,tag:partyBalTag(kind,info.start)},true);
  info.rows.forEach(r=>row(r,false));
  row({date:'-',type:'Closing',ref:'Closing balance',dr:0,cr:0,bal:info.closing,tag:partyBalTag(kind,info.closing)},true);
  if(y-50<bottom+26){if(cur){pages.push(cur);cur=''}pageNo++;y=top;T(left,y,10,true,'Account Statement - '+(p.name||'Party'));y-=10;L(left,y,right,y);y-=14}
  y-=8;L(left,y,right,y);y-=14;
  T(left,y,9,true,'Total debit');TR(right,y,9,false,psMoney(info.totalDr));y-=12;
  T(left,y,9,true,'Total credit');TR(right,y,9,false,psMoney(info.totalCr));y-=12;
  T(left,y,9,true,'Closing balance');TR(right,y,9,true,psMoney(info.closing)+' '+partyBalTag(kind,info.closing));y-=12;
  TR(right,y,8,false,partyBalText(kind,info.closing));
  if(cur)pages.push(cur);
  const total=pages.length,out=pages.map((c,i)=>c+`BT /F1 7.5 Tf 1 0 0 1 ${left.toFixed(2)} 18 Tm (Computer generated account statement) Tj ET\nBT /F1 7.5 Tf 1 0 0 1 ${(right-psWidth('Page '+(i+1)+' of '+total,7.5)).toFixed(2)} 18 Tm (Page ${i+1} of ${total}) Tj ET\n`);
  const objs=[],add=o=>{objs.push(o);return objs.length},catalogId=add(''),pagesId=add(''),f1=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'),f2=add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'),kids=[];
  out.forEach(c=>{const contentId=add(`<< /Length ${c.length} >>\nstream\n${c}\nendstream`),pageId=add(`<< /Type /Page /Parent ${pagesId} 0 R /MediaBox [0 0 ${PS_W} ${PS_H}] /Resources << /Font << /F1 ${f1} 0 R /F2 ${f2} 0 R >> >> /Contents ${contentId} 0 R >>`);kids.push(pageId)});
  objs[catalogId-1]=`<< /Type /Catalog /Pages ${pagesId} 0 R >>`;
  objs[pagesId-1]=`<< /Type /Pages /Kids [${kids.map(x=>x+' 0 R').join(' ')}] /Count ${kids.length} >>`;
  let pdf='%PDF-1.4\n';const off=[];objs.forEach((o,i)=>{off.push(pdf.length);pdf+=`${i+1} 0 obj\n${o}\nendobj\n`});
  const xref=pdf.length;pdf+=`xref\n0 ${objs.length+1}\n0000000000 65535 f \n`;off.forEach(o=>{pdf+=String(o).padStart(10,'0')+' 00000 n \n'});
  pdf+=`trailer\n<< /Size ${objs.length+1} /Root ${catalogId} 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([pdf],{type:'application/pdf'});
 },
 download(kind,id){const info=this.info(kind,id);if(!info)return toast('Party not found');let blob=null;try{blob=this.pdfBlob(kind,id)}catch(e){blob=null}if(!blob)return toast('Could not create the PDF');Save.blob(this.fileName(info),blob);toast('Statement PDF saved')},
 async share(kind,id){
  const info=this.info(kind,id);if(!info)return toast('Party not found');
  if(!partyHasPhone(info.p))return toast('Add a mobile number first');
  const phone=partyWaPhone(info.p);if(!phone)return toast('Add a mobile number first');
  const text=this.message(info);let blob=null;try{blob=this.pdfBlob(kind,id)}catch(e){blob=null}
  if(blob&&navigator.share&&navigator.canShare){try{const file=new File([blob],this.fileName(info),{type:'application/pdf'});if(navigator.canShare({files:[file]})){await navigator.share({files:[file],title:'Account Statement',text});return}}catch(e){if(e&&e.name==='AbortError')return}}
  const a=document.createElement('a');a.href='https://wa.me/'+phone+'?text='+encodeURIComponent(text);a.target='_blank';a.rel='noopener';a.click();
 }
};
function partyStatementMenu(btn,kind,id){mxMenu(btn,[{value:'pdf',label:'Download PDF'},{value:'print',label:'Print'},{value:'share',label:'Share on WhatsApp'}],'',v=>{if(v==='pdf')PartyStatement.download(kind,id);else if(v==='print')PartyStatement.print(kind,id);else if(v==='share')PartyStatement.share(kind,id)},'Statement')}

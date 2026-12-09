/* Label Studio 22K-2: original built-in templates.
   Loaded only when the Templates page opens. Elements use the existing
   label element schema, so previews and printing stay on the same renderer. */
(function(){
 const t=(x,y,w,h,text,fs,o)=>Object.assign({type:'text',x,y,w,h,text,fs,b:0,i:0,u:0,al:'l',font:'sans',inv:0,fit:1},o||{});
 const bc=(x,y,w,h,val)=>Object.assign({type:'barcode',x,y,w,h,text:val||'MEX-000123',sym:'code128',show:1,set:'auto',fs:Math.max(1.2,Math.min(2.4,h*.26))});
 const qr=(x,y,s,val)=>({type:'qr',x,y,w:s,h:s,text:val||'MEXIGO-0001',ec:'M',qz:2});
 const ln=(x,y,w,o)=>Object.assign({type:'line',x,y,w,h:.18,sw:.16,dash:0},o||{});
 const bx=(x,y,w,h,o)=>Object.assign({type:'border',x,y,w,h,sw:.2,r:.4},o||{});
 const ic=(x,y,s,name)=>({type:'icon',x,y,w:s,h:s,icon:name,color:'black',rot:0});
 const tb=(x,y,w,h,rows,o)=>Object.assign({type:'table',x,y,w,h,rows,header:1,grid:1,fs:1.8,al:'l',sw:.15},o||{});
 const mk=(id,cat,name,w,h,elements)=>({id,cat,name,w,h,elements});

 const TPL=[
 /* ---------- Jewellery ---------- */
 mk('tpl-j-price','jewellery','Jewellery Price Tag',50,25,[
  bx(.4,.4,49.2,24.2),
  t(2,1.3,30,3,'MEXIGO',2.4,{b:1}),
  t(33,1.6,15,2.4,'JEWELLERY',1.4,{al:'r'}),
  t(2,4.7,46,4,'{{Name}}',2.6,{b:1}),
  t(2,9.4,27,7,'{{Price}}',6,{b:1}),
  t(31,9.8,17,3,'22K 916',1.8,{al:'r',b:1}),
  ln(2,17.2,46),
  bc(2,18.2,30,4.8,'MEX-000123'),
  t(33,18.4,15,2,'MEX-000123',1.3,{al:'r'}),
  t(33,21.4,15,2,'HUID MEX-1234',1.2,{al:'r'})
 ]),
 mk('tpl-j-weight','jewellery','Gold Weight & Purity Tag',40,25,[
  bx(.4,.4,39.2,24.2),
  t(2,1.5,22,2.7,'GOLD PURITY',2,{b:1}),
  ln(2,4.7,36),
  t(2,6,12,2.4,'Purity',1.6),
  t(14,5.9,14,2.6,'22K 916',2,{b:1}),
  t(2,9.4,12,2.4,'Gross',1.6),
  t(14,9.3,14,2.6,'8.420 g',1.9,{b:1}),
  t(2,12.8,12,2.4,'Net',1.6),
  t(14,12.7,14,2.6,'7.950 g',1.9,{b:1}),
  qr(28.2,4.5,10.4,'MEX-J-2001'),
  ln(2,16.3,36),
  t(2,17.4,36,2.3,'HUID MEX-1234',1.4),
  t(2,20.2,36,2.6,'{{Name}}',1.8,{b:1})
 ]),
 mk('tpl-j-rattail','jewellery','Rat-tail Tag Small',44,22,[
  bx(.4,.4,43.2,21.2),
  {type:'line',x:22,y:1.4,w:.18,h:19,sw:.14,vert:1},
  t(1.5,1.4,19,2.4,'MEXIGO',1.5,{b:1,al:'c'}),
  t(1.5,4.2,19,3.2,'22K 916',2.2,{b:1,al:'c'}),
  t(1.5,7.8,19,2.2,'G 8.420 g',1.4,{al:'c'}),
  t(1.5,10.4,19,5,'{{Price}}',3.6,{b:1,al:'c'}),
  t(1.5,15.8,19,2,'HUID MEX-1234',1.2,{al:'c'}),
  t(23.5,1.4,19,3,'{{Name}}',1.7,{b:1,al:'c'}),
  bc(23.5,5,19,8,'MEX-000123'),
  t(23.5,13.4,19,2,'MEX-000123',1.3,{al:'c'}),
  t(23.5,15.9,19,2,'SCAN AT BILLING',1.1,{al:'c'})
 ]),
 mk('tpl-j-ring','jewellery','Ring Tag',30,18,[
  bx(.4,.4,29.2,17.2),
  t(1.5,1.4,13,2.5,'RING',1.8,{b:1}),
  t(17,1.5,11,2.3,'Size 14',1.5,{al:'r'}),
  t(1.5,4.6,18,6,'{{Price}}',5,{b:1}),
  t(1.5,11,18,2.4,'22K 916 • 3.2 g',1.4),
  qr(21.5,9,6.6,'MEX-R-001'),
  t(1.5,14.3,19,2,'MEX-R-001',1.2)
 ]),
 /* ---------- Garment ---------- */
 mk('tpl-g-size','garment','Size & Price Tag',50,30,[
  bx(.4,.4,49.2,29.2),
  t(2,1.5,46,3.2,'MEXIGO',2.4,{b:1,al:'c'}),
  ln(2,5.1,46),
  t(2,6.2,46,3.4,'{{Name}}',2.1,{al:'c'}),
  t(5,10.3,40,4,'S    M    L    XL',2.4,{b:1,al:'c'}),
  t(2,15.1,24,6,'{{Price}}',4.6,{b:1}),
  t(28,15.6,20,2,'MRP incl. tax',1.3,{al:'r'}),
  bc(2,21.2,32,5.6,'MEX-G-1001'),
  t(35,22.2,13,2,'MEX-G-1001',1.2,{al:'r'})
 ]),
 mk('tpl-g-care','garment','Care Label',50,40,[
  bx(.4,.4,49.2,39.2),
  t(2,1.6,46,3,'CARE INSTRUCTIONS',2.2,{b:1,al:'c'}),
  ln(2,5.2,46),
  ic(5,7.2,6,'wash30'),
  t(13,8.4,34,3,'Machine wash 30°',1.7),
  ic(5,15.2,6,'nobleach'),
  t(13,16.4,34,3,'Do not bleach',1.7),
  ic(5,23.2,6,'iron'),
  t(13,24.4,34,3,'Iron low heat',1.7),
  ic(5,29.6,6,'hangdry'),
  t(13,30.8,34,3,'Hang dry',1.7),
  t(2,36.6,46,2,'100% Cotton • Made in India',1.3,{al:'c'})
 ]),
 mk('tpl-g-brand','garment','Brand Hang Tag',40,60,[
  bx(.4,.4,39.2,59.2),
  t(2,5,36,7,'MEXIGO',4.8,{b:1,al:'c'}),
  ln(2,13.4,36),
  t(2,14.6,36,3,'ORIGINAL GOODS',1.6,{al:'c'}),
  ic(17,19,6,'star'),
  t(2,27,36,4,'{{Name}}',2.1,{al:'c'}),
  t(2,32,36,3,'SIZE M',1.9,{al:'c'}),
  t(2,36.2,36,7,'{{Price}}',5,{b:1,al:'c'}),
  ln(2,44,36),
  bc(5,46,30,8,'MEX-G-2001'),
  t(2,55,36,2,'MEX-G-2001',1.2,{al:'c'})
 ]),
 mk('tpl-g-sticker','garment','Barcode Sticker',40,20,[
  t(1.5,1.2,37,3,'{{Name}}',1.7,{b:1}),
  t(1.5,4.5,24,2,'Size M • Black',1.3),
  t(26,4.2,12,3,'{{Price}}',2.6,{b:1,al:'r'}),
  bc(1.5,7.2,37,8.6,'MEX-G-3001'),
  t(1.5,16.6,37,1.8,'MEX-G-3001',1.1,{al:'c'})
 ]),
 /* ---------- Retail ---------- */
 mk('tpl-r-shelf','retail','Shelf Price Label',60,30,[
  bx(.4,.4,59.2,29.2),
  t(2,1.5,40,4,'{{Name}}',2.4,{b:1}),
  t(2,5.9,40,2.4,'MEXIGO Retail',1.3),
  t(2,9.2,27,9,'{{Price}}',6.8,{b:1}),
  t(2,19,27,2.4,'₹ 249 / 100 g',1.4),
  t(2,22.2,27,2.4,'MRP incl. of all taxes',1.1),
  bx(31.5,8.8,26.2,5.6,{sw:.25,r:.8}),
  t(32.5,9.6,24,3.6,'SAVE 10%',2,{b:1,al:'c'}),
  bc(32,16,25,8,'8901234567892'),
  t(32,25,25,2,'8901234567892',1.1,{al:'c'})
 ]),
 mk('tpl-r-product','retail','Product Barcode Label',50,25,[
  t(2,1.5,30,4,'{{Name}}',2.1,{b:1}),
  t(2,5.6,30,2.2,'MEXIGO Retail',1.3),
  t(2,8,20,6,'{{Price}}',4.6,{b:1}),
  qr(38,2,10,'MEX-P-1001'),
  bc(2,15,34,7,'MEX-P-1001'),
  t(2,22.3,34,1.6,'MEX-P-1001',1.1)
 ]),
 mk('tpl-r-mrp','retail','MRP Label',40,30,[
  bx(.4,.4,39.2,29.2),
  t(2,2,20,4,'MRP',2.3,{b:1}),
  t(2,6.4,36,10,'{{Price}}',7.6,{b:1,al:'c'}),
  ln(2,17.2,36),
  t(2,18.3,36,2.4,'Inclusive of all taxes',1.3,{al:'c'}),
  t(2,21.4,36,3,'{{Name}}',1.7,{b:1,al:'c'}),
  bc(6,24.6,28,3.8,'MEX-MRP-001')
 ]),
 mk('tpl-r-sale','retail','Sale Tag',50,30,[
  t(1,1,48,6,'SALE',4,{b:1,al:'c',inv:1}),
  t(2,8,46,3,'{{Name}}',1.7),
  t(2,12,22,2.6,'Was ₹999',1.7),
  t(2,15.3,30,7,'{{Price}}',5.2,{b:1}),
  t(32,17,16,2,'Limited offer',1.3,{al:'r'}),
  bc(2,23,32,5,'MEX-SALE-001'),
  t(35,24.2,13,1.6,'MEX-SALE-001',1)
 ]),
 /* ---------- Food ---------- */
 mk('tpl-f-nutrition','food','Nutrition Table',60,50,[
  t(2,1.5,56,3.4,'NUTRITION FACTS',2.6,{b:1,al:'c'}),
  ln(2,5.4,56),
  tb(2,7,56,34,[['Per 100 g',''],['Energy','450 kcal'],['Protein','12 g'],['Carbohydrate','58 g'],['Fat','18 g'],['Sugar','6 g'],['Sodium','0.4 g']],{fs:2.2,hdr:1,bpreset:'outer'}),
  t(2,42.6,56,2.4,'All values are approximate.',1.2),
  t(2,45.8,56,2.6,'{{Name}}',1.6,{b:1})
 ]),
 mk('tpl-f-expiry','food','Expiry & Batch Label',50,30,[
  t(2,1.5,46,3.4,'{{Name}}',2.1,{b:1}),
  ln(2,5.2,46),
  t(2,6.4,10,2.2,'BATCH',1.3,{b:1}),
  t(13,6.4,35,2.2,'LOT-2026-A',1.4),
  t(2,10,10,2.2,'MFG',1.3,{b:1}),
  t(13,10,35,2.2,'01-12-2026',1.4),
  t(2,13.6,10,2.2,'EXP',1.3,{b:1}),
  t(13,13.6,35,2.2,'31-05-2027',1.5,{b:1}),
  bc(2,18,32,7,'MEX-F-1001'),
  qr(37,18,9,'MEX-F-1001'),
  t(2,25.8,32,1.6,'MEX-F-1001',1.1)
 ]),
 mk('tpl-f-ingredient','food','Ingredient Label',60,40,[
  t(2,1.5,56,3,'INGREDIENTS',2.4,{b:1}),
  ln(2,4.9,56),
  t(2,6,56,13,'Wheat flour, sugar, edible vegetable oil, salt, raising agents and permitted flavours.',1.8),
  t(2,20.3,24,2,'ALLERGENS',1.4,{b:1}),
  t(2,22.8,56,5,'Contains wheat. May contain traces of milk and nuts.',1.5),
  ln(2,28.4,56),
  t(2,29.6,28,2.4,'Net weight: 200 g',1.4),
  t(30,29.6,28,2.4,'Best before: 6 months',1.4,{al:'r'}),
  t(2,33.4,36,2.4,'{{Name}}',1.5,{b:1}),
  qr(48,32.6,5.6,'MEX-F-2001')
 ]),
 mk('tpl-f-price','food','Price Sticker',40,25,[
  t(2,1.5,36,3.4,'{{Name}}',2,{b:1}),
  t(2,5.4,23,7,'{{Price}}',5.2,{b:1}),
  t(2,12.6,22,2,'per 100 g',1.3),
  qr(26,5,11,'MEX-F-3001'),
  bc(2,16,36,6,'MEX-F-3001'),
  t(2,22.4,36,1.5,'MEX-F-3001',1)
 ]),
 /* ---------- Shipping ---------- */
 mk('tpl-s-address','shipping','Shipping Address Label',100,100,[
  bx(.5,.5,99,99),
  t(3,3,62,7,'MEXIGO SHIP',3.8,{b:1,inv:1}),
  t(3,11,40,3,'SHIPPING LABEL',1.7),
  bx(72,3,24,10,{sw:.35,r:.8}),
  t(72,3,24,10,'PREPAID',2.4,{b:1,al:'c',inv:1}),
  bc(3,17,94,18,'MEX-AWB-000123'),
  t(3,36,60,3,'AWB MEX-AWB-000123',1.7),
  bx(3,42,62,34),
  t(5,44,58,3,'DELIVER TO',1.7,{b:1}),
  t(5,48,58,26,'{{Buyer}}',2.3),
  qr(68,42,28,'MEX-ORDER-0001'),
  t(68,71,28,2.4,'ORDER QR',1.2,{al:'c'}),
  bx(3,78,94,14),
  t(5,80,92,2.4,'RETURN TO',1.4,{b:1}),
  t(5,83,92,7,'{{Seller}}',1.7),
  t(3,95,94,2.4,'Handle with care • Keep dry',1.3,{al:'c'})
 ]),
 mk('tpl-s-fragile','shipping','Fragile / Handle With Care',60,40,[
  bx(.4,.4,59.2,39.2),
  ic(4,4,9,'fragile'),
  t(15,4.4,41,4,'FRAGILE',3.2,{b:1}),
  t(15,9.6,41,2.6,'Handle with care',1.5),
  ic(4,14.4,8,'thissideup'),
  t(14,16,42,3,'This side up',1.6),
  ic(4,24,8,'keepdry'),
  t(14,25.6,42,3,'Keep dry',1.6),
  bc(4,32,52,4.8,'MEX-FR-001')
 ]),
 mk('tpl-s-parcel','shipping','Parcel With Serial',75,50,[
  bx(.5,.5,74,49),
  t(3,2,30,4,'PARCEL',2.8,{b:1}),
  t(45,2,27,4,'{{#serial}}',2.2,{b:1,al:'r'}),
  ln(3,7,69),
  bc(3,9,69,14,'MEX-PARCEL-0001'),
  t(3,24,44,2.4,'AWB MEX-PARCEL-0001',1.4),
  t(48,24,24,2.4,'WEIGHT 0.450 kg',1.4,{al:'r'}),
  bx(3,29,69,14),
  t(5,31,40,2.4,'DELIVER TO',1.4,{b:1}),
  t(5,34,50,7,'{{Buyer}}',1.7),
  qr(58,30,11,'MEX-ORDER-0001'),
  t(3,45,55,2.4,'Order {{Order}}',1.4)
 ]),
 mk('tpl-s-return','shipping','Return Label',75,50,[
  bx(.5,.5,74,49),
  t(3,2,69,4,'RETURN LABEL',2.8,{b:1,al:'c'}),
  ln(3,7,69),
  bx(3,9,69,22),
  t(5,11,65,2.4,'RETURN TO',1.4,{b:1}),
  t(5,14,65,14,'{{Seller}}',1.8),
  bx(3,33,34,14),
  t(5,35,30,2.2,'ORDER',1.2,{b:1}),
  t(5,37.4,30,3,'{{Order}}',1.8,{b:1}),
  t(5,41.8,30,2,'Reason: ________',1.2),
  qr(42,33,12,'MEX-RET-0001'),
  t(42,46,28,2,'Scan to return',1.1,{al:'c'})
 ]),
 /* ---------- Office ---------- */
 mk('tpl-o-badge','office','Name Badge',80,50,[
  bx(.5,.5,79,49),
  t(3,2,74,3,'NAME BADGE',1.6,{al:'c'}),
  ln(3,6,74),
  t(3,9,74,10,'{{Name}}',5.4,{b:1,al:'c'}),
  t(3,20,74,4,'Sales Executive',2.2,{al:'c'}),
  ln(3,26,74),
  t(3,28,74,4,'MEXIGO RETAIL',2.1,{b:1,al:'c'}),
  qr(56,34,12,'MEX-STAFF-001'),
  t(4,37,48,3,'STAFF ID MEX-001',1.5),
  t(4,41,48,2.4,'Scan for contact',1.2)
 ]),
 mk('tpl-o-file','office','File Label',60,20,[
  bx(.4,.4,59.2,19.2),
  t(2,1.5,10,2.5,'FILE',1.4,{b:1}),
  t(2,4.4,38,5,'{{Name}}',2.8,{b:1}),
  t(2,10,40,2.5,'REF MEX-FILE-001',1.4),
  t(2,13.2,30,2,'Updated 09-12-2026',1.2),
  qr(48,4,12,'MEX-FILE-001')
 ]),
 mk('tpl-o-asset','office','Asset Tag With QR',40,40,[
  bx(.4,.4,39.2,39.2),
  t(2,1.5,36,3,'ASSET',1.9,{b:1}),
  t(2,5,36,3,'MEX-AST-001',1.7),
  qr(8,9,24,'MEX-AST-001'),
  t(2,34,36,2.2,'Scan for records',1.2,{al:'c'})
 ]),
 mk('tpl-o-box','office','Storage Box Label',70,40,[
  bx(.4,.4,69.2,39.2),
  t(3,2,64,2.8,'STORAGE BOX',1.7),
  t(3,6,42,12,'A-01',8.6,{b:1}),
  qr(50,6,16,'MEX-BOX-A01'),
  ln(3,22,64),
  t(3,23.8,20,2.2,'CONTENTS',1.3,{b:1}),
  t(3,26.4,64,3.5,'{{Name}}',1.7),
  t(3,31,34,2.4,'SHELF 2 • ROW 3',1.3),
  bc(3,34.2,38,4.2,'MEX-BOX-A01')
 ])
 ];
 window.MX_TEMPLATES=TPL;
})();

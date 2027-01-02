'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const SOURCE = fs.readFileSync(path.join(ROOT, 'docstudio.js'), 'utf8');

function escapeHtml(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function loadDoc(extra) {
  const storage = new Map();
  const ctx = Object.assign({
    console, setTimeout, clearTimeout, requestAnimationFrame() {},
    esc: escapeHtml,
    toast() {},
    $() { return null; },
    document: {
      addEventListener() {}, getElementById() { return null; }, querySelector() { return null; }
    },
    window: { addEventListener() {} },
    AFTER: {}, V: {},
    DB: { d: { set: {}, custs: [], prods: [], bills: [], quotes: [] } },
    localStorage: {
      getItem(k) { return storage.has(k) ? storage.get(k) : null; },
      setItem(k, v) { storage.set(k, String(v)); },
      removeItem(k) { storage.delete(k); }
    },
    location: { hash: '' },
    docMarginMm() { return 12; },
    docPrintCss() {
      return '@page{size:A4;margin:0}.page{width:210mm;min-height:297mm;margin:0 auto;padding:12mm;box-sizing:border-box}@media print{@page{size:A4;margin:12mm}.page{width:auto;min-height:0;padding:0;margin:0}}';
    }
  }, extra || {});
  vm.createContext(ctx);
  vm.runInContext(SOURCE, ctx);
  return ctx;
}

const shop = {
  name: 'Gupta Traders',
  addr: '12 Market Road\nSurat, Gujarat',
  phone: '+91 90000 00000',
  gstin: '24ABCDE1234F1Z5',
  stateCode: '24',
  email: 'billing@gupta.test',
  bankName: 'HDFC Bank',
  bankAcc: '501000123456',
  bankIfsc: 'HDFC0000123',
  bankBranch: 'Surat Main',
  upiId: 'gupta@upi',
  terms: 'Payment due within 15 days.'
};

const invoice = {
  no: 'INV-0042',
  date: '2027-01-02',
  party: 'Shah & Sons',
  addr: '9 Station Road\nSurat',
  phone: '98765 43210',
  gstin: '24AAAPS1234C1Z7',
  pos: '24',
  pay: 'Credit',
  note: 'Deliver before 10 Jan',
  deliveryNote: 'DN-7',
  referenceNo: 'REF-9',
  referenceDate: '2027-01-01',
  otherReferences: 'Other Ref',
  orderNo: 'PO-11',
  orderDate: '2026-12-30',
  dispatchDocNo: 'DD-5',
  deliveryNoteDate: '2027-01-01',
  dispatchedThrough: 'Blue Dart',
  destination: 'Surat',
  items: [
    { name: 'Basmati Rice 5kg', hsn: '1006', unit: 'BAG', qty: 2, rate: 1500, gst: 5 },
    { name: 'Sunflower Oil 1L', hsn: '1512', unit: 'BTL', qty: 12, rate: 180, gst: 12 }
  ]
};

test('Tax Invoice renders the full Tally layout using only saved shop and bill data', () => {
  const ctx = loadDoc();
  const Doc = vm.runInContext('Doc', ctx);
  const html = Doc.invoiceHTML(invoice, shop, '<svg data-test="qr"><rect/></svg>');

  [
    'Tax Invoice', 'Seller', 'Consignee (Ship to)', 'Buyer (Bill to)',
    'Invoice No.', 'Dated', 'Delivery Note', 'Mode/Terms of Payment',
    'Reference No. &amp; Date', 'Other References', 'Buyer&#39;s Order No.',
    'Dispatch Doc No.', 'Delivery Note Date', 'Dispatched through', 'Destination',
    'Terms of Delivery', 'Sl No.', 'Description of Goods', 'HSN/SAC',
    'Quantity', 'Rate', 'per', 'Amount', 'Round Off', 'Total',
    'Amount Chargeable (in words)', 'E. & O.E', 'HSN / SAC Tax Summary',
    'Taxable Value', 'CGST Rate', 'CGST Amount', 'SGST/UTGST Rate', 'SGST/UTGST Amount',
    'Total Tax Amount', 'Tax Amount (in words)', "Company's PAN:",
    'ABCDE1234F', 'Declaration', "Company's Bank Details", 'HDFC Bank',
    '501000123456', 'HDFC0000123', 'Surat Main', 'Authorised Signatory',
    'for Gupta Traders', 'Subject to Gujarat Jurisdiction',
    'This is a Computer Generated Invoice'
  ].forEach(label => assert.ok(html.includes(label), 'missing label/value: ' + label));

  assert.ok(html.includes('State Name: Gujarat, Code: 24'));
  assert.ok(html.includes('billing@gupta.test'));
  assert.ok(html.includes('Gupta Traders'));
  assert.ok(html.includes('12 Market Road'));
  assert.ok(html.includes('Basmati Rice 5kg'));
  assert.ok(html.includes('>BAG<'));
  assert.ok(html.includes('>BTL<'));
  assert.ok(html.includes('5,160.00'));
  assert.ok(html.includes('204.60'));
  assert.ok(html.includes('409.20'));
  assert.ok(html.includes('-0.20'));
  assert.ok(html.includes('5,569.00'));
  assert.ok(html.includes('INR Five Thousand Five Hundred Sixty Nine Only'));
  assert.ok(html.includes('INR Four Hundred Nine and Twenty Paise Only'));
  assert.ok(html.includes('Ref-9') || html.includes('REF-9'));
  assert.ok(html.includes('01 Jan 2027'));
  assert.ok(html.includes('PO-11'));
  assert.ok(html.includes('Blue Dart'));
  assert.ok(html.includes('Deliver before 10 Jan'));
  assert.ok(html.includes('<svg data-test="qr"><rect/></svg>'));
  assert.ok(html.includes('gupta@upi'));
  assert.ok(html.includes('@page{size:A4;margin:0}'));
  assert.ok(html.includes('@media print'));
  assert.ok(html.includes('page-break-after:always'));
  assert.ok(html.includes('#000') && html.includes('#fff'));
  assert.ok(html.includes('tbody') && html.includes('class="fillrow"'));
  assert.doesNotMatch(html, /\.chk\b|class="[^"]*\bchk\b/);
  assert.doesNotMatch(html, /\bundefined\b|\bNaN\b/);
});

test('empty values and unavailable settings are hidden instead of showing placeholders', () => {
  const ctx = loadDoc();
  const Doc = vm.runInContext('Doc', ctx);
  const html = Doc.invoiceHTML({
    no: 'INV-1',
    party: 'Buyer',
    items: [{ name: 'Goods', qty: 1, rate: 100, gst: 0 }]
  }, { name: 'Solo Store' });

  [
    'Phone:', 'GSTIN/UIN:', 'E-Mail:', 'State Name:', 'State Code:',
    'Delivery Note', 'Mode/Terms of Payment', 'Reference No. &amp; Date',
    'Other References', 'Buyer&#39;s Order No.', 'Dispatch Doc No.', 'Delivery Note Date',
    'Dispatched through', 'Destination', 'Terms of Delivery',
    "Company's Bank Details", "Company's PAN:", 'UPI QR'
  ].forEach(label => assert.ok(!html.includes(label), 'empty value label should be hidden: ' + label));

  assert.ok(!html.includes('My Shop'));
  assert.ok(!html.includes('Shree Ganesh'));
  assert.ok(!html.includes('No items'));
  assert.ok(!html.includes('—'));
  assert.ok(!/\bundefined\b|\bNaN\b/.test(html));
  assert.ok(html.includes('Solo Store'));
  assert.ok(html.includes('Buyer'));
  assert.ok(html.includes('Goods'));
  assert.ok(html.includes('Declaration'));
  assert.ok(html.includes('for Solo Store'));
  assert.ok(html.includes('Authorised Signatory'));
  assert.ok(html.includes('This is a Computer Generated Invoice'));
});

test('intra-state invoices show CGST/SGST and inter-state invoices show only IGST', () => {
  const ctx = loadDoc();
  const Doc = vm.runInContext('Doc', ctx);
  const base = {
    no: 'INV-2', date: '2027-01-02', party: 'Buyer', pos: '24',
    items: [{ name: 'Goods', hsn: '1234', qty: 2, rate: 100, gst: 18 }]
  };
  const intra = Doc.invoiceHTML(base, shop);
  assert.ok(intra.includes('CGST Rate'));
  assert.ok(intra.includes('SGST/UTGST Rate'));
  assert.ok(intra.includes('CGST @ 9%'));
  assert.ok(intra.includes('SGST/UTGST @ 9%'));
  assert.ok(intra.includes('18.00'));
  assert.ok(intra.includes('236.00'));
  assert.ok(!intra.includes('IGST Rate'));
  assert.ok(!intra.includes('IGST Amount'));
  assert.ok(!intra.includes('IGST @'));

  const inter = Doc.invoiceHTML(Object.assign({}, base, { pos: '27' }), shop);
  assert.ok(inter.includes('State Name: Maharashtra, Code: 27'));
  assert.ok(inter.includes('IGST Rate'));
  assert.ok(inter.includes('IGST Amount'));
  assert.ok(inter.includes('IGST @ 18%'));
  assert.ok(inter.includes('36.00'));
  assert.ok(!inter.includes('CGST Rate'));
  assert.ok(!inter.includes('SGST/UTGST Rate'));
  assert.ok(!inter.includes('CGST @'));
  assert.ok(!inter.includes('SGST/UTGST @'));
});

test('PAN is derived from GSTIN when not separately stored', () => {
  const ctx = loadDoc();
  const Doc = vm.runInContext('Doc', ctx);
  const inv = { no: 'INV-3', party: 'Buyer', items: [{ name: 'Goods', qty: 1, rate: 10, gst: 0 }] };
  const derived = Doc.invoiceHTML(inv, Object.assign({}, shop, { gstin: '29XYZAB9876Q1Z3' }));
  assert.ok(derived.includes("Company's PAN:") && derived.includes('XYZAB9876Q'));

  const invalid = Doc.invoiceHTML(inv, Object.assign({}, shop, { gstin: 'NOT-A-GSTIN' }));
  assert.ok(!invalid.includes("Company's PAN:"));
  assert.ok(!invalid.includes('ABCDE1234F'));
});

test('bill text and shop values are escaped and static UPI image is used as fallback', () => {
  const ctx = loadDoc();
  const Doc = vm.runInContext('Doc', ctx);
  const maliciousShop = {
    name: 'A <Shop> & "Co"',
    addr: 'Line 1\nLine 2',
    stateCode: '24',
    upiQr: 'qr.png?a=1&b="x"'
  };
  const html = Doc.invoiceHTML({
    no: 'INV-4',
    party: '<img src=x onerror=alert(1)>',
    addr: '<script>bad()</script>',
    note: 'Terms <b>bold</b>',
    items: [{ name: 'Tea & <i>Coffee</i>', hsn: '0902', qty: 1, rate: 50, gst: 5 }]
  }, maliciousShop);

  assert.ok(html.includes('A &lt;Shop&gt; &amp; &quot;Co&quot;'));
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt;'));
  assert.ok(!html.includes('<script>bad()</script>'));
  assert.ok(html.includes('&lt;script&gt;bad()&lt;/script&gt;'));
  assert.ok(html.includes('Tea &amp; &lt;i&gt;Coffee&lt;/i&gt;'));
  assert.ok(html.includes('Terms &lt;b&gt;bold&lt;/b&gt;'));
  assert.ok(html.includes('class="upiqr-img"'));
  assert.ok(html.includes('src="qr.png?a=1&amp;b=&quot;x&quot;"'));
  assert.ok(!html.includes('class="qrsvg"'));

  const noUpi = Doc.invoiceHTML({ no: 'INV-5', party: 'Buyer', items: [{ name: 'Goods', qty: 1, rate: 10, gst: 0 }] }, { name: 'Plain Shop', stateCode: '24' });
  assert.ok(!noUpi.includes('UPI QR'));
  assert.ok(!noUpi.includes('class="upiqr-img"'));
  assert.ok(!noUpi.includes('class="qrsvg"'));
});

test('dsInvHtmlFull builds the amount-embedded UPI URI and embeds the generated QR', async () => {
  let seen = '';
  const ctx = loadDoc({
    Barcode: {
      async qrSvg(uri) {
        seen = uri;
        return '<svg data-generated="1"></svg>';
      }
    }
  });
  const dsInvHtmlFull = vm.runInContext('dsInvHtmlFull', ctx);
  const html = await dsInvHtmlFull({ no: 'INV-6', party: 'Buyer', pos: '24', items: [{ name: 'Goods', qty: 2, rate: 100, gst: 18 }] }, shop);
  assert.match(seen, /^upi:\/\/pay\?/);
  assert.ok(seen.includes('pa=gupta%40upi'));
  assert.ok(seen.includes('pn=Gupta%20Traders'));
  assert.ok(seen.includes('am=236.00'));
  assert.ok(seen.includes('cu=INR'));
  assert.ok(seen.includes('tn=Invoice%20INV-6'));
  assert.ok(html.includes('<svg data-generated="1"></svg>'));
});

test('long item lists paginate without dropping or duplicating rows and keep totals on the last page', () => {
  const ctx = loadDoc();
  const Doc = vm.runInContext('Doc', ctx);
  const items = [];
  for (let i = 1; i <= 140; i++) {
    items.push({
      name: i % 5 === 0
        ? `Item ${i} with a much longer description that wraps across several lines on the invoice table`
        : `Item ${i}`,
      hsn: String(1000 + (i % 10)),
      unit: 'PCS',
      qty: 1,
      rate: 10 + i,
      gst: 5
    });
  }
  const html = Doc.invoiceHTML({
    no: 'INV-LONG', date: '2027-01-02', party: 'Long List Buyer', pos: '24', pay: 'Credit', items
  }, shop);

  const pages = (html.match(/class="page inv-page"/g) || []).length;
  assert.ok(pages > 1, 'expected multiple A4 pages');
  assert.equal((html.match(/<h1>Tax Invoice<\/h1>/g) || []).length, pages);
  assert.equal((html.match(/class="top compact"/g) || []).length, pages - 1);
  assert.equal((html.match(/class="sub seller"/g) || []).length, 1);
  assert.equal((html.match(/<table class="inv-items">/g) || []).length, pages);
  assert.equal((html.match(/<thead>/g) || []).length >= pages, true);
  assert.equal((html.match(/Amount Chargeable \(in words\)/g) || []).length, 1);
  assert.equal((html.match(/HSN \/ SAC Tax Summary/g) || []).length, 1);
  assert.equal((html.match(/Tax Amount \(in words\)/g) || []).length, 1);
  assert.equal((html.match(/Authorised Signatory/g) || []).length, 1);
  assert.equal((html.match(/This is a Computer Generated Invoice/g) || []).length, 1);
  assert.ok(html.includes('class="fillrow"'));

  const rows = [];
  const re = /<tr class="itemrow"><td class="c">(\d+)<\/td><td class="desc">([\s\S]*?)<\/td>/g;
  let m;
  while ((m = re.exec(html))) rows.push({ n: +m[1], name: m[2] });
  assert.equal(rows.length, 140, 'all item rows must be rendered exactly once');
  assert.deepEqual(rows.map(r => r.n), items.map((_, i) => i + 1));
  assert.deepEqual(rows.map(r => r.name), items.map(i => i.name));
  items.forEach(item => assert.ok(html.includes(item.name), 'missing item: ' + item.name));
});

test('_calc trims item text, preserves unit and filters blank lines', () => {
  const ctx = loadDoc();
  const Doc = vm.runInContext('Doc', ctx);
  const c = Doc._calc({
    items: [
      { name: '  Tea  ', hsn: ' 0902 ', unit: ' KG ', qty: 2, rate: 100, gst: 5 },
      { name: '   ', hsn: '', unit: '', qty: 1, rate: 0, gst: 0 }
    ]
  }, shop);
  assert.equal(c.items.length, 1);
  assert.equal(c.items[0].name, 'Tea');
  assert.equal(c.items[0].hsn, '0902');
  assert.equal(c.items[0].unit, 'KG');
  assert.equal(c.grand, 210);
});

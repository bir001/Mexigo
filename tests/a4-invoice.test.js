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

function itemRowCells(html) {
  const rows = [];
  const trRe = /<tr class="itemrow">([\s\S]*?)<\/tr>/g;
  let m;
  while ((m = trRe.exec(html))) {
    rows.push([...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(x => x[1]));
  }
  return rows;
}

test('short invoices up to 12 items fit one A4 page with every required section', () => {
  const ctx = loadDoc();
  const Doc = vm.runInContext('Doc', ctx);
  const makeItems = n => Array.from({ length: n }, (_, k) => ({
    name: `Item ${k + 1}`,
    hsn: String(1000 + (k % 10)),
    unit: 'PCS',
    qty: 1,
    rate: 100 + k,
    gst: 18
  }));
  for (const count of [3, 12]) {
    const html = Doc.invoiceHTML({
      no: 'INV-' + count, date: '2027-01-02', party: 'Shah & Sons',
      addr: '9 Station Road\nSurat', phone: '98765 43210',
      gstin: '24AAAPS1234C1Z7', pos: '24', pay: 'Credit',
      note: 'Deliver before 10 Jan', deliveryNote: 'DN-7',
      referenceNo: 'REF-9', referenceDate: '2027-01-01',
      orderNo: 'PO-11', orderDate: '2026-12-30',
      dispatchDocNo: 'DD-5', deliveryNoteDate: '2027-01-01',
      dispatchedThrough: 'Blue Dart', destination: 'Surat',
      items: makeItems(count)
    }, shop, '<svg data-test="qr"></svg>');
    const pages = (html.match(/class="page inv-page"/g) || []).length;
    assert.equal(pages, 1, count + ' item bill should fit one A4 page');
    assert.equal((html.match(/<tr class="itemrow">/g) || []).length, count);
    assert.equal((html.match(/class="top compact"/g) || []).length, 0);
    for (const section of [
      'Seller', 'Buyer (Bill to)', 'HSN / SAC Tax Summary',
      'Amount Chargeable (in words)', 'Tax Amount (in words)',
      "Company's Bank Details", 'UPI QR', 'Authorised Signatory',
      'This is a Computer Generated Invoice', 'Round Off', '>Total<'
    ]) assert.ok(html.includes(section), 'missing section: ' + section);
  }
});

test('Rate and Amount are taxable values and item amounts + taxes + round off equal Total', () => {
  const ctx = loadDoc();
  const Doc = vm.runInContext('Doc', ctx);
  const html = Doc.invoiceHTML(invoice, shop, '<svg></svg>');
  const rows = itemRowCells(html);
  assert.equal(rows.length, 2);
  assert.equal(rows[0][4], '1,500.00', 'Rate is taxable rate');
  assert.equal(rows[0][6], '3,000.00', 'Amount is taxable amount before GST');
  assert.equal(rows[1][4], '180.00');
  assert.equal(rows[1][6], '2,160.00');

  const c = Doc._calc(invoice, shop);
  assert.equal(c.taxable, 5160);
  assert.equal(c.cgst, 204.6);
  assert.equal(c.sgst, 204.6);
  assert.equal(c.igst, 0);
  assert.equal(c.taxTotal, 409.2);
  assert.deepEqual(Array.from(c.items, i => i.amount), [3000, 2160]);
  assert.equal(c.grand, 5569);
  assert.equal(c.roundOff, -0.2);
  assert.equal(Math.round((c.items.reduce((s, i) => s + i.amount, 0) + c.cgst + c.sgst + c.igst + c.roundOff) * 100) / 100, c.grand);

  const inter = Doc._calc(Object.assign({}, invoice, { pos: '27' }), shop);
  assert.equal(inter.cgst, 0);
  assert.equal(inter.sgst, 0);
  assert.equal(inter.igst, 409.2);
  assert.equal(inter.grand, 5569);
  assert.equal(Math.round((inter.items.reduce((s, i) => s + i.amount, 0) + inter.igst + inter.roundOff) * 100) / 100, inter.grand);
});

test('tax-inclusive and tax-exclusive lines both reconcile to the total', () => {
  const ctx = loadDoc();
  const Doc = vm.runInContext('Doc', ctx);
  const mixed = {
    no: 'INV-MIX', date: '2027-01-02', party: 'Buyer', pos: '24',
    items: [
      { name: 'Inclusive line', hsn: '1006', unit: 'PCS', qty: 2, rate: 118, gst: 18, taxInclusive: true },
      { name: 'Exclusive line', hsn: '1006', unit: 'PCS', qty: 1, rate: 100, gst: 18 }
    ]
  };
  const c = Doc._calc(mixed, shop);
  assert.equal(c.items[0].inclusive, true);
  assert.equal(c.items[0].rate, 100, 'inclusive Rate is back-calculated before GST');
  assert.equal(c.items[0].amount, 200);
  assert.equal(c.items[0].tax, 36);
  assert.equal(c.items[0].total, 236);
  assert.equal(c.items[1].inclusive, false);
  assert.equal(c.items[1].rate, 100);
  assert.equal(c.items[1].amount, 100);
  assert.equal(c.items[1].tax, 18);
  assert.equal(c.taxable, 300);
  assert.equal(c.cgst, 27);
  assert.equal(c.sgst, 27);
  assert.equal(c.taxTotal, 54);
  assert.equal(c.grand, 354);
  assert.equal(c.roundOff, 0);
  assert.equal(Math.round((c.items.reduce((s, i) => s + i.amount, 0) + c.cgst + c.sgst + c.roundOff) * 100) / 100, c.grand);

  const html = Doc.invoiceHTML(mixed, shop, '<svg></svg>');
  const rows = itemRowCells(html);
  assert.equal(rows[0][4], '100.00');
  assert.equal(rows[0][6], '200.00');
  assert.equal(rows[1][4], '100.00');
  assert.equal(rows[1][6], '100.00');
  assert.ok(html.includes('354.00'));
  assert.ok(html.includes('300.00'));

  const inter = Doc._calc(Object.assign({}, mixed, { pos: '27' }), Object.assign({}, shop, { taxMode: 'inclusive' }));
  assert.equal(inter.cgst, 0);
  assert.equal(inter.sgst, 0);
  assert.equal(inter.igst, 54);
  assert.equal(inter.grand, 354);

  const odd = Doc._calc({
    no: 'INV-ODD', pos: '24',
    items: [{ name: 'Odd paise', qty: 1, rate: 10.5, gst: 5 }]
  }, shop);
  assert.equal(odd.taxable, 10.5);
  assert.equal(odd.cgst, 0.26);
  assert.equal(odd.sgst, 0.26);
  assert.equal(odd.taxTotal, 0.52);
  assert.equal(odd.grand, 11);
  assert.equal(odd.roundOff, -0.02);
  assert.equal(Math.round((odd.items[0].amount + odd.cgst + odd.sgst + odd.roundOff) * 100) / 100, odd.grand);
  const oddHtml = Doc.invoiceHTML({
    no: 'INV-ODD', pos: '24', items: [{ name: 'Odd paise', qty: 1, rate: 10.5, gst: 5 }]
  }, shop);
  assert.ok(oddHtml.includes('-0.02'));
  assert.ok(oddHtml.includes('11.00'));
});

test('intrastate 945 at 5% keeps CGST and SGST equal in tax rows, HSN, words and saved totals', () => {
  const ctx = loadDoc();
  const Doc = vm.runInContext('Doc', ctx);
  const inv = {
    no: 'INV-945', date: '2027-01-02', party: 'Buyer', pos: '24',
    items: [{ name: 'Goods', hsn: '1006', unit: 'PCS', qty: 1, rate: 945, gst: 5 }]
  };

  const c = Doc._calc(inv, shop);
  assert.equal(c.taxable, 945);
  assert.equal(c.cgst, 23.63);
  assert.equal(c.sgst, 23.63);
  assert.equal(c.cgst, c.sgst);
  assert.equal(c.taxTotal, 47.26);
  assert.equal(c.grand, 992);
  assert.equal(c.roundOff, -0.26);
  assert.equal(c.items[0].cgst, c.items[0].sgst);
  assert.equal(c.groupList[0].taxable, 945);
  assert.equal(c.groupList[0].cgst, 23.63);
  assert.equal(c.groupList[0].sgst, 23.63);
  assert.equal(c.groupList[0].tax, 47.26);
  assert.equal(Math.round((c.items[0].amount + c.cgst + c.sgst + c.roundOff) * 100) / 100, c.grand);

  const html = Doc.invoiceHTML(inv, shop);
  assert.equal((html.match(/class="page inv-page"/g) || []).length, 1);

  const table = /<table class="inv-items">([\s\S]*?)<\/table>/.exec(html)[1];
  const rowClasses = [...table.matchAll(/<tr class="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(rowClasses, ['itemrow', 'taxrow', 'taxrow', 'taxrow', 'fillrow', 'totalrow'],
    'tax rows sit directly under the last item, filler follows, Total stays last');

  const taxRows = [...table.matchAll(/<tr class="taxrow">([\s\S]*?)<\/tr>/g)].map(m =>
    [...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(x => x[1].replace(/<[^>]+>/g, '').trim()));
  assert.equal(taxRows.length, 3);
  assert.match(taxRows[0][0], /^CGST @ 2\.5%$/);
  assert.equal(taxRows[0][1], '23.63');
  assert.match(taxRows[1][0], /^SGST\/UTGST @ 2\.5%$/);
  assert.equal(taxRows[1][1], '23.63');
  assert.equal(taxRows[0][1], taxRows[1][1], 'CGST and SGST rows show the same amount');
  assert.equal(taxRows[2][0], 'Round Off');
  assert.equal(taxRows[2][1], '-0.26');
  assert.match(table, /<tr class="totalrow">[\s\S]*992\.00<\/td><\/tr>/);

  const hsnBody = /<table class="hsntable">[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/.exec(html)[1];
  const hsnRow = [...hsnBody.matchAll(/<tr>([\s\S]*?)<\/tr>/g)][0][1];
  const hsnCells = [...hsnRow.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(x => x[1]);
  assert.deepEqual(hsnCells, ['1006', '945.00', '2.5%', '23.63', '2.5%', '23.63', '47.26']);
  assert.equal(hsnCells[3], hsnCells[5], 'HSN CGST and SGST are equal');
  assert.ok(html.includes('Tax Amount (in words)</span><b>INR Forty Seven and Twenty Six Paise Only</b>'));

  const saveCtx = loadDoc({
    render() {},
    uid() { return 'new-inv-945'; },
    DB: {
      d: { set: Object.assign({}, shop), custs: [], prods: [], bills: [], quotes: [] },
      save() {}
    }
  });
  vm.runInContext('DS.inv=' + JSON.stringify(inv), saveCtx);
  const saved = vm.runInContext("dsSave('inv')", saveCtx);
  assert.equal(saved.total, 992);
  assert.equal(saved.taxable, 945);
  assert.equal(saved.cgst, 23.63);
  assert.equal(saved.sgst, 23.63);
  assert.equal(saved.cgst, saved.sgst);
  assert.equal(saved.taxTotal, 47.26);
  assert.equal(saved.roundOff, -0.26);
  const stored = vm.runInContext("StudioStore.get('new-inv-945')", saveCtx);
  assert.equal(stored.total, 992);
  assert.equal(stored.cgst, stored.sgst);
  assert.equal(stored.roundOff, -0.26);
});

test('invoice CSS keeps tax words, HSN summary and meta grid inside one shared border', () => {
  const ctx = loadDoc();
  const css = vm.runInContext('INV_CSS', ctx);
  const rule = sel => {
    const i = css.indexOf(sel + '{');
    assert.ok(i >= 0, 'missing rule ' + sel);
    const j = css.indexOf('}', i);
    return css.slice(i + sel.length + 1, j);
  };
  const taxwords = rule('.taxwords');
  assert.match(taxwords, /margin:0(?:;|$)/);
  assert.match(taxwords, /width:100%/);
  assert.match(taxwords, /box-sizing:border-box/);
  assert.doesNotMatch(taxwords, /-\d/);
  const topRight = rule('.inv-box .top-right');
  assert.match(topRight, /padding:0(?:;|$)/);
  const metaGrid = rule('.meta-grid');
  assert.match(metaGrid, /width:100%/);
  const metaCell = rule('.meta-grid td');
  assert.match(metaCell, /border:1px solid #000/);
  const terms = rule('.termsdel');
  assert.match(terms, /border-top:1px solid #000/);
  assert.match(terms, /padding:1\.2mm 2mm/);
  const hsn = rule('.hsntable');
  assert.match(hsn, /width:100%/);
  const invBox = rule('.inv-box');
  assert.match(invBox, /width:100%/);
  assert.match(invBox, /box-sizing:border-box/);

  const Doc = vm.runInContext('Doc', ctx);
  const html = Doc.invoiceHTML(invoice, shop, '<svg></svg>');
  assert.ok(html.includes('<div class="inv-box">'));
  assert.ok(html.includes('<div class="taxwords">'));
  const taxIdx = html.indexOf('<div class="taxwords">');
  assert.ok(taxIdx > html.indexOf('class="hsnsec"'));
  assert.ok(taxIdx < html.indexOf('class="bottom"'));
});

test('seller block prints the uploaded shop logo with aspect ratio and hides it when empty', () => {
  const ctx = loadDoc();
  const Doc = vm.runInContext('Doc', ctx);
  const logo = 'data:image/png;base64,iVBORw0KGgo=';
  const withLogo = Doc.invoiceHTML(invoice, Object.assign({}, shop, { logo }), '<svg></svg>');
  assert.match(withLogo, /<div class="sub seller">[\s\S]*?<img class="seller-logo" src="data:image\/png;base64,iVBORw0KGgo=" alt="">/);
  assert.ok(withLogo.indexOf('seller-logo') < withLogo.indexOf('class="shopname"'));
  const css = vm.runInContext('INV_CSS', ctx);
  const i = css.indexOf('.seller-logo{');
  const style = css.slice(i, css.indexOf('}', i));
  assert.match(style, /object-fit:contain/);
  assert.match(style, /max-width:\d/);
  assert.match(style, /max-height:\d/);
  assert.match(style, /width:auto/);
  assert.match(style, /height:auto/);
  assert.match(css, /\.seller-body\{[^}]*display:flex/);

  const withoutLogo = Doc.invoiceHTML(invoice, shop, '<svg></svg>');
  assert.ok(!withoutLogo.includes('<img class="seller-logo"'));
  assert.doesNotMatch(withoutLogo, /class="sub seller">[\s\S]*?<img/);
});

test('preview, print and PDF paths use the same invoice HTML and page geometry', async () => {
  const ctx = loadDoc({
    Barcode: { async qrSvg() { return '<svg data-generated="1"></svg>'; } }
  });
  ctx.DB.d.set = Object.assign({}, shop);
  const Doc = vm.runInContext('Doc', ctx);
  const dsInvHtmlFull = vm.runInContext('dsInvHtmlFull', ctx);
  const dsShop = vm.runInContext('dsShop', ctx);
  const dsPreviewPad = vm.runInContext('dsPreviewPad', ctx);
  const base = await dsInvHtmlFull(Object.assign({}, invoice), dsShop());
  const preview = dsPreviewPad(base);
  const bodyOf = h => /<body>([\s\S]*)<\/body>/.exec(h)[1];
  assert.equal(bodyOf(preview), bodyOf(base), 'preview adds only page geometry, not different content');
  assert.ok(preview.includes('<style id="dsPreviewPad">'));
  assert.match(preview, /@media screen\{[\s\S]*?\.page\{width:210mm;margin:0 auto;padding:12mm;box-sizing:border-box\}/);
  assert.match(base, /@media print\{@page\{size:A4;margin:12mm\}/);

  vm.runInContext('DS.inv=' + JSON.stringify(invoice) + ';__printed=null;dsPrintHtml=function(h){__printed=h};', ctx);
  await vm.runInContext("dsPrint('inv',null,true)", ctx);
  const printed = vm.runInContext('__printed', ctx);
  assert.equal(printed, base, 'print and PDF receive the exact same rendered invoice');
});

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const B = require('../js/label-batch.js');
const F = require('../js/label-forms.js');

const plain = v => JSON.parse(JSON.stringify(v));

/* -------------------------------------------------------------------------- */
/* Minimal in-memory IndexedDB for local Draft persistence tests              */
/* -------------------------------------------------------------------------- */

function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }

class FakeRequest {
  constructor() { this.result = undefined; this.error = null; this.onsuccess = null; this.onerror = null; }
}

class FakeObjectStore {
  constructor(tx, name, keyPath) {
    this.tx = tx;
    this.name = name;
    this.keyPath = keyPath;
    this.map = tx.db.data.get(name);
    this.indexes = new Map();
  }
  createIndex(name, keyPath, opts) { this.indexes.set(name, { keyPath, opts }); }
  _op(fn) {
    const req = new FakeRequest();
    this.tx.ops.push(() => fn(req));
    return req;
  }
  put(value) {
    return this._op(req => {
      const v = clone(value);
      this.map.set(String(v[this.keyPath]), v);
      req.result = v[this.keyPath];
      if (req.onsuccess) req.onsuccess();
    });
  }
  add(value) {
    return this._op(req => {
      const v = clone(value);
      const key = String(v[this.keyPath]);
      if (this.map.has(key)) {
        const err = new Error('ConstraintError: key already exists: ' + key);
        req.error = err;
        this.tx.error = err;
        if (req.onerror) req.onerror();
        if (this.tx.onerror) this.tx.onerror();
        if (this.tx.onabort) this.tx.onabort();
        return;
      }
      this.map.set(key, v);
      req.result = key;
      if (req.onsuccess) req.onsuccess();
    });
  }
  get(key) {
    return this._op(req => {
      const v = this.map.get(String(key));
      req.result = v ? clone(v) : undefined;
      if (req.onsuccess) req.onsuccess();
    });
  }
  getAll() {
    return this._op(req => {
      req.result = [...this.map.values()].map(clone);
      if (req.onsuccess) req.onsuccess();
    });
  }
  delete(key) {
    return this._op(req => {
      this.map.delete(String(key));
      req.result = undefined;
      if (req.onsuccess) req.onsuccess();
    });
  }
}

class FakeTransaction {
  constructor(db, names) {
    this.db = db;
    this.names = Array.isArray(names) ? names : [names];
    this.ops = [];
    this.error = null;
    this.oncomplete = null;
    this.onerror = null;
    this.onabort = null;
    this._done = false;
    setTimeout(() => this._run(), 0);
  }
  objectStore(name) {
    if (!this.db.stores.has(name)) throw new Error('Unknown object store ' + name);
    const st = this.db.stores.get(name);
    return new FakeObjectStore(this, name, st.keyPath);
  }
  _run() {
    for (const op of this.ops) {
      if (this.error) break;
      op();
    }
    this._done = true;
    if (this.error) {
      if (this.onerror) this.onerror();
      if (this.onabort) this.onabort();
    } else if (this.oncomplete) {
      this.oncomplete();
    }
  }
}

class FakeDB {
  constructor(name) {
    this.name = name;
    this.data = new Map();
    this.stores = new Map();
    this.objectStoreNames = { contains: name => this.stores.has(name) };
  }
  createObjectStore(name, opts) {
    this.data.set(name, new Map());
    this.stores.set(name, { keyPath: opts && opts.keyPath });
    return {};
  }
  transaction(names) { return new FakeTransaction(this, names); }
  close() {}
}

class FakeIndexedDB {
  constructor() { this.dbs = new Map(); }
  open(name, version) {
    const req = new FakeRequest();
    Promise.resolve().then(() => {
      let db = this.dbs.get(name);
      if (!db) { db = new FakeDB(name); db.version = 0; this.dbs.set(name, db); }
      req.result = db;
      if ((version || 1) > db.version) {
        db.version = version || 1;
        if (req.onupgradeneeded) req.onupgradeneeded();
      }
      if (req.onsuccess) req.onsuccess();
    });
    return req;
  }
}

function template(overrides) {
  const base = plain(F.BUILT_INS[0]);
  base.fields = {
    item: { used: true, required: true, order: 0 },
    purity: { used: true, required: false, order: 1 },
    weight: { used: true, required: false, order: 2 },
    price: { used: true, required: false, order: 3 },
    making: { used: false, required: false, order: 4 },
    huid: { used: false, required: false, order: 5 },
    material: { used: false, required: false, order: 6 },
    skuRef: { used: false, required: false, order: 7 },
    gst: { used: false, required: false, order: 8 },
    shopName: { used: true, required: false, order: 9 }
  };
  return Object.assign(base, overrides || {});
}

function filledState(overrides) {
  const st = B.createBatchState(template(), { shopName: 'Mexigo', userId: 'u1' });
  st.rows[0].item = 'Gold Ring';
  st.rows[0].purity = '22K 916';
  st.rows[0].price = '42500';
  st.rows[0].gross = '8.420';
  st.rows[0].stone = '0.470';
  st.rows[0].copies = 2;
  if (overrides) overrides(st);
  return st;
}

test('codes are 12-digit Luhn strings with leading zeros preserved and offline generation', () => {
  for (let i = 0; i < 200; i++) {
    const code = B.generateCode();
    assert.match(code, /^\d{12}$/);
    assert.equal(B.isValidCode(code), true);
    assert.equal(B.luhnCheckDigit(code.slice(0, 11)), code[11]);
  }
  assert.equal(B.isValidCode('001234567897'), true);
  assert.equal(B.isValidCode('001234567898'), false);
  assert.equal(B.isValidCode('123'), false);
  assert.equal(B.luhnCheckDigit('00000000000'), '0');
  const avoid = new Set(['001234567897']);
  const next = B.generateCode(avoid);
  assert.notEqual(next, '001234567897');
  assert.equal(B.isValidCode(next), true);
});

test('weights use integer milligrams and net = gross - stone, never negative', () => {
  const w = B.calcWeights({ gross: '8.420 g', stone: '0.470' });
  assert.deepEqual(w, { ok: true, grossMg: 8420, stoneMg: 470, netMg: 7950, errors: [] });
  assert.equal(B.formatMg(w.netMg), '7.950 g');
  assert.equal(B.calcWeights({ gross: '8.420', stone: '' }).netMg, 8420);
  assert.equal(B.calcWeights({ gross: '8', stone: '0' }).netMg, 8000);
  const neg = B.calcWeights({ gross: '1.000', stone: '1.001' });
  assert.equal(neg.ok, false);
  assert.match(neg.errors.join(' '), /negative/i);
  const stoneOnly = B.calcWeights({ gross: '', stone: '0.200' });
  assert.equal(stoneOnly.ok, false);
  assert.match(stoneOnly.errors.join(' '), /gross/i);
  assert.equal(B.calcWeights({ gross: 'abc' }).ok, false);
  assert.equal(B.calcWeights({ gross: '', stone: '' }).ok, true);
});

test('making charges use integer paise and percent requires an explicit base amount', () => {
  assert.equal(B.makingAmountPaise({ mode: 'per_gram', ratePaisePerGram: 45000 }, { netMg: 7950 }), 357750);
  assert.equal(B.makingAmountPaise({ mode: 'fixed', amountPaise: 120000 }), 120000);
  assert.equal(B.makingAmountPaise({ mode: 'percent', percent: 12, baseAmountPaise: 4250000 }), 510000);
  assert.equal(B.makingAmountPaise({ mode: 'percent', percent: 12 }, {}), null);
  const missing = B.rowMakingRule({ makingMode: 'percent', makingValue: '12', makingBase: '' });
  assert.match(missing.error, /base amount/i);
  const rule = B.rowMakingRule({ makingMode: 'per_gram', makingValue: '450' });
  assert.deepEqual(rule.rule, { mode: 'per_gram', ratePaisePerGram: 45000 });
  assert.equal(rule.display, '₹450/g');
  assert.equal(B.rowMakingRule({ makingMode: 'fixed', makingValue: '1200' }).display, '₹1,200');
});

test('optional blanks are omitted, required-empty fields block Draft creation', () => {
  const st = B.createBatchState(template(), { shopName: 'Mexigo' });
  let v = B.validateBatch(st);
  assert.equal(v.ok, false);
  assert.ok(v.errors.some(e => /Item/.test(e) && /required/i.test(e)));
  st.rows[0].item = 'Ring';
  v = B.validateBatch(st);
  assert.equal(v.ok, true, v.errors.join('; '));
  const built = B.buildBatch(st, { now: 1000, deviceId: 'dev-1' });
  assert.equal(built.ok, true, built.errors.join('; '));
  const fields = built.pieces[0].fields;
  assert.equal(fields.item, 'Ring');
  assert.equal('huid' in fields, false);
  assert.equal('material' in fields, false);
  assert.equal('pricePaise' in fields, false);
  assert.equal('making' in fields, false);
  assert.equal('grossMg' in fields, false);
  assert.equal(fields.shopName, 'Mexigo');

  const st2 = B.createBatchState(template(), { shopName: '' });
  st2.rows[0].item = 'Ring';
  st2.fields.purity.used = true;
  st2.fields.purity.required = true;
  const v2 = B.validateBatch(st2);
  assert.equal(v2.ok, false);
  assert.ok(v2.errors.some(e => /Purity/.test(e)));
});

test('two rows with copies 2 create two Drafts with two unique codes and two created events', () => {
  const st = filledState(s => {
    B.duplicateRow(s, s.rows[0].id);
    s.rows[1].item = 'Gold Chain';
    s.rows[1].gross = '5.100';
    s.rows[1].stone = '0';
  });
  assert.equal(st.rows.length, 2);
  assert.notEqual(st.rows[0].code, st.rows[1].code);
  const built = B.buildBatch(st, { now: 2000, deviceId: 'dev-a', userId: 'u1' });
  assert.equal(built.ok, true, built.errors.join('; '));
  assert.equal(built.pieces.length, 2);
  assert.equal(built.events.length, 2);
  const codes = built.pieces.map(p => p.code);
  assert.equal(new Set(codes).size, 2);
  codes.forEach(c => assert.equal(B.isValidCode(c), true));
  built.pieces.forEach(p => {
    assert.equal(p.status, 'Draft');
    assert.equal(p.version, 1);
    assert.equal(p.copies, 2);
    assert.equal(p.print.status, 'not_printed');
    assert.equal(p.template.designId, st.rows[0].designId);
    assert.equal(p.template.wMm, 100);
    assert.equal(p.template.hMm, 15);
  });
  assert.equal(built.pieces[0].fields.netMg, 7950);
  assert.equal(built.pieces[0].fields.pricePaise, 4250000);
  assert.equal(built.pieces[1].fields.netMg, 5100);
  assert.equal(built.events[0].type, 'created');
  assert.equal(built.events[0].to, 'Draft');
  assert.equal(built.events[0].syncPending, false);
  assert.notEqual(built.events[0].requestId, built.events[1].requestId);
  assert.equal(built.pieces[0].code, codes[0]);
  assert.equal(built.events[0].code, codes[0]);
});

test('only designs that fit the actual required values are listed and changing design does not mutate data', () => {
  const st = filledState();
  const fit = B.fitDesigns(st, st.rows[0]);
  assert.ok(fit.length > 0);
  assert.ok(fit.length < 25, 'strict fit filtering should hide unreadable designs');
  fit.forEach(d => {
    assert.equal(d.preview.ok, true);
    assert.equal(d.preview.designId, d.id);
  });
  const before = plain(st);
  const other = fit.find(d => d.id !== st.rows[0].designId);
  assert.ok(other, 'another fitting design exists');
  st.rows[0].designId = other.id;
  const after = plain(st);
  assert.equal(after.rows[0].code, before.rows[0].code);
  assert.equal(after.rows[0].item, before.rows[0].item);
  assert.equal(after.rows[0].gross, before.rows[0].gross);
  assert.equal(after.rows[0].price, before.rows[0].price);
  const built = B.buildBatch(st, { now: 3000 });
  assert.equal(built.ok, true, built.errors.join('; '));
  assert.equal(built.pieces[0].template.designId, other.id);
  assert.equal(built.pieces[0].fields.item, before.rows[0].item);
  // A non-fitting design is rejected instead of rendered.
  st.rows[0].designId = 'does-not-exist';
  const bad = B.validateBatch(st);
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.some(e => /design/i.test(e)));
});

test('saving creates only mexigo_labels_v1 pieces/events and never touches legacy localStorage keys', async () => {
  const idb = new FakeIndexedDB();
  const calls = [];
  const prevLS = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const probe = new Proxy({}, {
    get() { calls.push('get'); throw new Error('localStorage must not be touched'); },
    set() { calls.push('set'); throw new Error('localStorage must not be touched'); }
  });
  Object.defineProperty(globalThis, 'localStorage', { value: probe, configurable: true, writable: true });
  try {
    const st = filledState(s => {
      B.duplicateRow(s, s.rows[0].id);
      s.rows[1].item = 'Gold Chain';
      s.rows[1].gross = '5.000';
      s.rows[1].stone = '0.100';
      s.logo = { src: 'data:image/png;base64,AAAA', aspect: 2, w: 80, h: 40, hash: B.hashString('data:image/png;base64,AAAA') };
    });
    const res = await B.saveBatch(st, { indexedDB: idb, now: 4000, deviceId: 'dev-1', userId: 'u1' });
    assert.equal(res.ok, true, (res.errors || []).join('; '));
    assert.equal(res.pieces.length, 2);
    assert.equal(res.events.length, 2);
    assert.equal(calls.length, 0, 'module must not touch localStorage');
    assert.deepEqual([...idb.dbs.keys()], ['mexigo_labels_v1']);
    const db = idb.dbs.get('mexigo_labels_v1');
    assert.ok(db.stores.has('pieces'));
    assert.ok(db.stores.has('events'));
    assert.equal(db.data.get('pieces').size, 2);
    assert.equal(db.data.get('events').size, 2);
    // Logo is stored once and only its hash is referenced by pieces.
    assert.equal(db.data.get('branding').size, 1);
    res.pieces.forEach(p => {
      assert.equal(p.fields.logoHash, res.branding.hash);
      assert.equal('logo' in p.fields, false);
      assert.equal('logo' in p, false);
    });
    // Reopen from the same additive database offline (fresh module calls, no network).
    const pieces = await B.listPieces({ indexedDB: idb });
    assert.equal(pieces.length, 2);
    const drafts = await B.listDrafts({ indexedDB: idb });
    assert.equal(drafts.length, 2);
    const events = await B.listEvents(res.pieces[0].code, { indexedDB: idb });
    assert.equal(events.length, 1);
    assert.equal(events[0].type, 'created');
    const batchMeta = await B.listBatchMeta({ indexedDB: idb });
    assert.equal(batchMeta.length, 1);
    assert.equal(batchMeta[0].codes.length, 2);
    // Draft count is zero in active counts and Draft status is not Active.
    const counts = B.activeCounts(pieces);
    assert.equal(counts.draft, 2);
    assert.equal(counts.activeInventory, 0);
    assert.equal(counts.active, 0);
    assert.equal(B.countStatuses(pieces).Draft, 2);
    assert.equal(B.countStatuses(pieces).Active, 0);
    // Saved Draft reopens with a preview using the shared preview compiler.
    const pv = B.previewSavedPiece(pieces[0], F.get(pieces[0].template.id));
    assert.equal(pv.ok, true, pv.reason);
    assert.equal(pv.fields.code, pieces[0].code);
  } finally {
    if (prevLS) Object.defineProperty(globalThis, 'localStorage', prevLS);
    else delete globalThis.localStorage;
  }
});

test('saving rejects an existing code instead of overwriting a saved Draft', async () => {
  const idb = new FakeIndexedDB();
  const st = filledState();
  const first = await B.saveBatch(st, { indexedDB: idb, now: 5000 });
  assert.equal(first.ok, true, (first.errors || []).join('; '));
  const before = plain((await B.listPieces({ indexedDB: idb }))[0]);
  const second = await B.saveBatch(st, { indexedDB: idb, now: 6000 });
  assert.equal(second.ok, false);
  assert.ok(second.errors.some(e => /already exists/i.test(e)));
  const after = await B.listPieces({ indexedDB: idb });
  assert.equal(after.length, 1);
  assert.deepEqual(plain(after[0]), before);
});

test('batch field toggles are local and never mutate the form template', () => {
  const idb = new FakeIndexedDB();
  return (async () => {
    const t = template();
    const before = plain(t);
    const st = B.createBatchState(t, { shopName: 'Mexigo' });
    st.rows[0].item = 'Ring';
    st.fields.item.required = false;
    st.fields.material.used = true;
    st.fields.material.required = false;
    st.rows[0].material = 'Gold';
    const built = B.buildBatch(st, { now: 7000 });
    assert.equal(built.ok, true, built.errors.join('; '));
    assert.deepEqual(plain(t), before);
    assert.equal(st.fields.item.required, false);
    assert.equal(built.pieces[0].fields.item, 'Ring');
    assert.equal(built.pieces[0].fields.material, 'Gold');
    assert.equal((await B.listPieces({ indexedDB: idb })).length, 0);
    // Unsupported printable field marked required blocks Draft creation instead of silently dropping it.
    st.fields.material.required = true;
    const blocked = B.buildBatch(st, { now: 7001 });
    assert.equal(blocked.ok, false);
    assert.ok(blocked.errors.some(e => /Material/i.test(e)));
  })();
});

test('UI Quick Labels entry exists, renders English mobile batch form, and reuses form preview', async () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const vm = require('node:vm');
  const ROOT = path.join(__dirname, '..');
  const storage = new Map();
  const localStorage = {
    getItem: k => storage.has(k) ? storage.get(k) : null,
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: k => storage.delete(k)
  };
  storage.set('mx_pos_v2', JSON.stringify({ set: { name: 'Mexigo' }, labels: [], prods: [] }));
  const sheet = { innerHTML: '', scrollTop: 0 };
  const doc = {
    documentElement: { dataset: {} }, body: {},
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    addEventListener: () => {}, removeEventListener: () => {},
    createElement: () => ({ style: {}, getContext: () => ({}) })
  };
  const win = { document: doc, localStorage, addEventListener: () => {}, matchMedia: () => ({ matches: false }), scrollTo: () => {} };
  const idb = new FakeIndexedDB();
  const sb = {
    console, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, JSON, Promise, Map, Set, WeakMap,
    Uint8Array, Uint8ClampedArray, Float32Array, Float64Array, Uint32Array, TextEncoder, URL, Blob,
    location: { hash: '#labels' }, navigator: { onLine: false, userAgent: '' }, localStorage,
    sessionStorage: { getItem: () => null, setItem: () => {} },
    document: doc, window: win, AFTER: {}, indexedDB: idb,
    DB: { d: { set: { name: 'Mexigo' }, labels: [], prods: [] }, save() { throw new Error('DB.save must not be called'); } },
    toast: () => {}, render: () => {}, closeAll: () => {}, openSheet: html => { sheet.innerHTML = html; },
    uid: () => 'uid1', esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    I: () => '', $: () => null, $$: () => [], confirm: () => true, V: {}
  };
  sb.window.localStorage = localStorage; sb.globalThis = sb;
  const ctx = vm.createContext(sb);
  const bundle = [
    'js/label-codecs.js', 'js/label-fit.js', 'js/label-samples.js', 'js/label-forms.js', 'js/label-batch.js',
    'barcode.js', 'labeldesign.js', 'js/templates.js'
  ].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n') +
    '\n;globalThis.__LD=LD;globalThis.__BATCH=MX_LABEL_BATCH;';
  vm.runInContext(bundle, sb, { filename: 'label-batch-ui-bundle.js' });
  const LD = sb.__LD;
  const Q = sb.__BATCH;
  LD.bitmap = async function (label) {
    return { width: Math.max(1, Math.round((+label.w || 10) * 4)), height: Math.max(1, Math.round((+label.h || 10) * 4)), getContext: () => ({ drawImage() {} }) };
  };
  // The Labels landing page exposes the Quick Labels entry.
  const home = sb.V.labels();
  assert.match(home, /Quick Labels/);
  assert.match(home, /LD\.quickHome\(\)/);
  // Built-in form details also offer Quick Labels.
  LD.formDetails(F.BUILT_INS[0].id);
  assert.match(sheet.innerHTML, /Use in Quick Labels/);
  // Open a batch from a template and check the mobile-first form markup.
  LD.quickOpen(F.BUILT_INS[0].id);
  assert.equal(LD.land, 'quick');
  const html = LD.quickPage();
  assert.match(html, /Quick Labels batch ready|Quick Labels/);
  assert.match(html, /Create Drafts/);
  assert.match(html, /Add piece row/);
  assert.match(html, /Gross \(g\)/);
  assert.match(html, /Stone \(g\)/);
  assert.match(html, /Net/);
  assert.match(html, /Copies/);
  assert.match(html, /Design \(fit only\)/);
  assert.match(html, /Shared B\/W logo/);
  assert.match(html, /Required/);
  assert.match(html, /ql-prevbox/);
  assert.doesNotMatch(html, /class="[^"]*\bchk\b/);
  // Fill values through the same state setters, select another fitting design, and save to IndexedDB.
  const st = LD._quick;
  const id = st.rows[0].id;
  LD.quickSet(id, 'item', 'Gold Ring');
  LD.quickSet(id, 'purity', '22K 916');
  LD.quickSet(id, 'price', '42500');
  LD.quickSet(id, 'gross', '8.420');
  LD.quickSet(id, 'stone', '0.470');
  LD.quickSet(id, 'copies', '2');
  assert.match(LD.quickPage(), /<canvas id="qlpv_/);
  LD.quickAddRow();
  const second = st.rows[1].id;
  LD.quickSet(second, 'item', 'Gold Chain');
  LD.quickSet(second, 'purity', '22K 916');
  LD.quickSet(second, 'price', '51000');
  LD.quickSet(second, 'gross', '5.100');
  LD.quickSet(second, 'stone', '0.100');
  LD.quickSet(second, 'copies', '2');
  const before = plain(st);
  const fit = Q.fitDesigns(st, st.rows[0]);
  const alt = fit.find(d => d.id !== st.rows[0].designId);
  assert.ok(alt);
  LD.quickDesign(id, alt.id);
  assert.equal(st.rows[0].designId, alt.id);
  assert.equal(st.rows[0].item, before.rows[0].item);
  assert.equal(st.rows[0].gross, before.rows[0].gross);
  assert.equal(st.rows[0].code, before.rows[0].code);
  await LD.quickSave();
  assert.equal(LD._quick, null);
  const pieces = await Q.listDrafts({ indexedDB: idb });
  assert.equal(pieces.length, 2);
  assert.equal(new Set(pieces.map(p => p.code)).size, 2);
  pieces.forEach(p => assert.equal(p.copies, 2));
  assert.equal(B.activeCounts(pieces).activeInventory, 0);
  // Reopen offline and render saved Drafts from the same IndexedDB.
  LD.land = 'quick';
  LD._quickDrafts = null;
  await LD.quickLoadDrafts();
  const draftsHtml = LD.quickPage();
  assert.match(draftsHtml, /Saved Drafts/);
  assert.match(draftsHtml, /Active labels/);
  assert.match(draftsHtml, /Gold Ring/);
  assert.match(draftsHtml, /Gold Chain/);
  // Legacy storage untouched by the UI path.
  assert.equal(storage.get('mx_pos_v2'), JSON.stringify({ set: { name: 'Mexigo' }, labels: [], prods: [] }));
});

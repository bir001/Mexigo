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

/* -------------------------------------------------------------------------- */
/* Step 6: print / reprint linkage                                            */
/* -------------------------------------------------------------------------- */

async function waitUntil(fn, timeout) {
  const limit = timeout || 2000;
  const start = Date.now();
  let last;
  while (Date.now() - start < limit) {
    try { last = await fn(); if (last) return last; } catch (e) { last = e; }
    await new Promise(r => setTimeout(r, 5));
  }
  throw new Error('Timed out waiting' + (last instanceof Error ? ': ' + last.message : ''));
}

function makePrintSandbox(opts) {
  const fs = require('node:fs');
  const path = require('node:path');
  const vm = require('node:vm');
  const ROOT = path.join(__dirname, '..');
  const o = opts || {};
  const storage = new Map();
  const localStorage = {
    getItem: k => storage.has(k) ? storage.get(k) : null,
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: k => storage.delete(k)
  };
  const doc = {
    documentElement: { dataset: {} }, body: {}, head: { appendChild() {} },
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    addEventListener: () => {}, removeEventListener: () => {},
    createElement: () => ({ style: {}, getContext: () => ({}) })
  };
  const sb = {
    console, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, JSON, Promise, Map, Set, WeakMap,
    Uint8Array, Uint8ClampedArray, Uint16Array, Uint32Array, Float32Array, Float64Array, ArrayBuffer, TextEncoder, TextDecoder, URL, Blob,
    btoa: s => Buffer.from(s, 'binary').toString('base64'),
    atob: s => Buffer.from(s, 'base64').toString('binary'),
    location: { hash: '#labels' }, navigator: { onLine: false, userAgent: '' }, localStorage,
    sessionStorage: { getItem: () => null, setItem: () => {} },
    document: doc, window: { document: doc, localStorage, addEventListener: () => {}, matchMedia: () => ({ matches: false }), scrollTo: () => {} },
    V: {}, AFTER: {},
    DB: {
      d: {
        set: Object.assign({ name: 'Mexigo', paper: '58', lpLang: 'tspl', lpDpi: 203, lpDelay: 0, lpX: 0, lpY: 0, lpGap: 0, lpCalW: 50, lpCalH: 25 }, o.settings || {}),
        labels: [], prods: []
      },
      save() {}
    },
    toast: () => {}, openSheet: () => {}, closeAll: () => {},
    uid: (() => { let i = 0; return () => 'u' + (++i); })(),
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    I: () => '', $: () => null, $$: () => [], fmtD: t => String(t), go: () => {},
    performance: { now: () => 0 },
    Thermal: { fast: true, last: {}, send: o.send || (async () => {}) }
  };
  sb.window.localStorage = localStorage; sb.globalThis = sb;
  const ctx = vm.createContext(sb);
  const src = fs.readFileSync(path.join(ROOT, 'print.js'), 'utf8') +
    '\n;globalThis.__LP=LabelPrint;globalThis.__PQ=PrintQueue;';
  vm.runInContext(src, sb, { filename: 'print.js' });
  return { sb, storage, localStorage, LP: sb.__LP, PQ: sb.__PQ };
}

function makeQuickSandbox(opts) {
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
    documentElement: { dataset: {} }, body: {}, head: { appendChild() {} },
    getElementById: () => null, querySelector: () => null, querySelectorAll: () => [],
    addEventListener: () => {}, removeEventListener: () => {},
    createElement: () => ({ style: {}, getContext: () => ({}) })
  };
  const idb = new FakeIndexedDB();
  const control = { confirmResult: true, printerReady: true };
  const confirms = [], prompts = [], sent = [], toasts = [];
  const sb = {
    console, setTimeout, clearTimeout, setInterval, clearInterval, Date, Math, JSON, Promise, Map, Set, WeakMap,
    Uint8Array, Uint8ClampedArray, Uint16Array, Uint32Array, Float32Array, Float64Array, ArrayBuffer, TextEncoder, TextDecoder, URL, Blob,
    btoa: s => Buffer.from(s, 'binary').toString('base64'),
    atob: s => Buffer.from(s, 'base64').toString('binary'),
    location: { hash: '#labels' }, navigator: { onLine: false, userAgent: '' }, localStorage,
    sessionStorage: { getItem: () => null, setItem: () => {} },
    document: doc, window: { document: doc, localStorage, addEventListener: () => {}, matchMedia: () => ({ matches: false }), scrollTo: () => {} },
    V: {}, AFTER: {}, indexedDB: idb,
    DB: {
      d: {
        set: { name: 'Mexigo', paper: '58', lpLang: 'tspl', lpDpi: 203, lpDelay: 0, lpX: 0, lpY: 0, lpGap: 0, lpCalW: 50, lpCalH: 25 },
        labels: [], prods: []
      },
      save() { throw new Error('DB.save must not be called'); }
    },
    toast: m => toasts.push(String(m)), render: () => {}, closeAll: () => {},
    openSheet: html => { sheet.innerHTML = html; },
    uid: (() => { let i = 0; return () => 'uid' + (++i); })(),
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    I: () => '', $: () => null, $$: () => [], fmtD: t => String(t), go: () => {},
    confirm: () => { throw new Error('native confirm must not be used when mxConfirm exists'); },
    mxConfirm: (msg, o) => { confirms.push({ msg, opts: o }); return Promise.resolve(control.confirmResult); },
    Thermal: { fast: true, last: {}, send: async bytes => { sent.push(bytes); } },
    performance: { now: () => 0 }
  };
  sb.window.localStorage = localStorage; sb.globalThis = sb;
  const ctx = vm.createContext(sb);
  const bundle = [
    'js/label-codecs.js', 'js/label-fit.js', 'js/label-samples.js', 'js/label-forms.js', 'js/label-batch.js',
    'barcode.js', 'labeldesign.js', 'js/templates.js', 'print.js'
  ].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n') +
    '\n;globalThis.__LD=LD;globalThis.__BATCH=MX_LABEL_BATCH;globalThis.__FORMS=MX_LABEL_FORMS;globalThis.__LP=LabelPrint;globalThis.__PQ=PrintQueue;';
  vm.runInContext(bundle, sb, { filename: 'label-step6-ui-bundle.js' });
  sb.printerOk = async () => { prompts.push({ ok: true }); return control.printerReady; };
  sb.printerPrompt = (resume, msg) => { prompts.push({ resume, msg }); };
  const LD = sb.__LD, Q = sb.__BATCH;
  const rendered = [];
  LD.bitmap = async function (label, vars) {
    rendered.push({ code: vars && vars.code, w: label.w, h: label.h });
    return {
      width: Math.max(1, Math.round((+label.w || 10) * 4)),
      height: Math.max(1, Math.round((+label.h || 10) * 4)),
      getContext: () => ({ drawImage() {} })
    };
  };
  LD.fitCv = cv => cv;
  LD.bits = cv => ({ W: cv.width, H: cv.height, rb: Math.ceil(cv.width / 8), d: new Uint8Array(Math.ceil(cv.width / 8) * cv.height) });
  return { sb, storage, idb, LD, Q, F: sb.__FORMS, LP: sb.__LP, PQ: sb.__PQ, control, confirms, prompts, sent, toasts, sheet, rendered };
}

function fillQuickDraft(LD, item, price, gross, stone, copies, rowIndex) {
  const st = LD._quick, id = st.rows[rowIndex || 0].id;
  LD.quickSet(id, 'item', item);
  LD.quickSet(id, 'purity', '22K 916');
  LD.quickSet(id, 'price', price);
  LD.quickSet(id, 'gross', gross);
  LD.quickSet(id, 'stone', stone);
  LD.quickSet(id, 'copies', copies);
  return id;
}

test('Step 6 print helpers expose exact stock/printable geometry, job metadata and status text', () => {
  assert.equal(B.printGeometry({ template: { wMm: 100, hMm: 15 } }).printW, 58);
  assert.equal(B.printGeometry({ template: { wMm: 92, hMm: 12 } }).printW, 50);
  assert.equal(B.printGeometry({ template: { wMm: 100, hMm: 15 } }).w, 100);
  assert.equal(B.printGeometry({ template: { wMm: 100, hMm: 15 } }).h, 15);
  assert.equal(B.printCopies({ copies: 2 }), 2);
  assert.equal(B.printCopies({ copies: 0 }), 1);
  assert.equal(B.printStatusText({ print: { status: 'not_printed' } }), 'Not printed');
  assert.equal(B.printStatusText({ print: { status: 'printed', count: 2 } }), 'Printed 2 copies');
  assert.equal(B.printStatusText({ print: { status: 'printed', count: 4, lastAction: 'reprinted' } }), 'Reprinted 4 copies');
  assert.equal(B.printStatusText({ print: { status: 'failed' } }), 'Print failed');
  assert.equal(B.printStatusText({ print: { status: 'failed', lastAttempt: 'cancelled' } }), 'Print cancelled');
  const piece = { code: '001234567897', batchId: 'batch-1', copies: 2, template: { wMm: 100, hMm: 15 } };
  assert.equal(B.isPiecePrinted(piece), false);
  assert.equal(B.isPiecePrinted({ print: { status: 'printed', count: 2 } }), true);
  const meta = B.printJobMeta(piece, { lang: 'tspl' });
  assert.equal(meta.kind, 'label-piece');
  assert.equal(meta.pieceCode, piece.code);
  assert.equal(meta.code, piece.code);
  assert.equal(meta.batchId, 'batch-1');
  assert.deepEqual(meta.codes, [piece.code]);
  assert.equal(meta.pieces.length, 1);
  assert.equal(meta.pieces[0].code, piece.code);
  assert.equal(meta.pieces[0].copies, 2);
  assert.equal(meta.w, 100);
  assert.equal(meta.h, 15);
  assert.equal(meta.printW, 58);
  assert.equal(meta.lang, 'tspl');
  const many = B.printJobMeta([piece, { code: '001234567897', batchId: 'batch-1', copies: 1, template: { wMm: 92, hMm: 12 } }], { lang: 'cpcl' });
  assert.equal(many.codes.length, 1);
  assert.equal(many.pieces.length, 2);
  assert.equal(many.copies, 3);
  assert.equal(many.pieces[1].printW, 50);
});

test('Step 6 recordPrintResult stores print metadata and append-only events without changing lifecycle state', async () => {
  const idb = new FakeIndexedDB();
  const st = filledState(s => {
    B.duplicateRow(s, s.rows[0].id);
    s.rows[1].item = 'Gold Chain';
    s.rows[1].gross = '5.000';
    s.rows[1].stone = '0.100';
  });
  const saved = await B.saveBatch(st, { indexedDB: idb, now: 10000, deviceId: 'dev-1', userId: 'u1' });
  assert.equal(saved.ok, true, (saved.errors || []).join('; '));
  const codeA = saved.pieces[0].code, codeB = saved.pieces[1].code;
  const beforeA = plain(await B.getPiece(codeA, { indexedDB: idb }));
  const beforeB = plain(await B.getPiece(codeB, { indexedDB: idb }));

  let r = await B.recordPrintResult(codeA, { ok: true, copies: 2, jobId: 'job-a1' }, { indexedDB: idb, at: 11000, requestId: 'req-a1' });
  assert.equal(r.ok, true, (r.errors || []).join('; '));
  assert.equal(r.type, 'printed');
  let p = await B.getPiece(codeA, { indexedDB: idb });
  assert.equal(p.status, 'Draft');
  assert.equal(p.version, beforeA.version);
  assert.deepEqual(p.fields, beforeA.fields);
  assert.deepEqual(p.template, beforeA.template);
  assert.equal(p.print.status, 'printed');
  assert.equal(p.print.count, 2);
  assert.equal(p.print.lastAt, 11000);
  assert.equal(p.print.lastAction, 'printed');
  let ev = await B.listEvents(codeA, { indexedDB: idb });
  assert.equal(ev.length, 2);
  assert.equal(ev[1].type, 'printed');
  assert.equal(ev[1].from, 'Draft');
  assert.equal(ev[1].to, 'Draft');
  assert.equal(ev[1].seq, 2);
  assert.equal(ev[1].meta.printW, 58);
  assert.equal(ev[1].meta.copies, 2);

  // Replaying the same request is idempotent.
  const dup = await B.recordPrintResult(codeA, { ok: true, copies: 2, jobId: 'job-a1' }, { indexedDB: idb, at: 11500, requestId: 'req-a1' });
  assert.equal(dup.duplicate, true);
  p = await B.getPiece(codeA, { indexedDB: idb });
  assert.equal(p.print.count, 2);
  assert.equal((await B.listEvents(codeA, { indexedDB: idb })).length, 2);

  // A second successful run is a reprint with the same code and no new piece.
  r = await B.recordPrintResult(codeA, { ok: true, copies: 2, jobId: 'job-a2' }, { indexedDB: idb, at: 12000, requestId: 'req-a2' });
  assert.equal(r.type, 'reprinted');
  p = await B.getPiece(codeA, { indexedDB: idb });
  assert.equal(p.print.count, 4);
  assert.equal(p.print.lastAction, 'reprinted');
  ev = await B.listEvents(codeA, { indexedDB: idb });
  assert.equal(ev.length, 3);
  assert.equal(ev[2].type, 'reprinted');
  assert.equal((await B.listPieces({ indexedDB: idb })).length, 2);

  // Failure and cancellation leave the lifecycle Draft and keep an append-only failure event.
  r = await B.recordPrintResult(codeB, { ok: false, error: 'Paper jam', copies: 2, jobId: 'job-b1' }, { indexedDB: idb, at: 13000, requestId: 'req-b1' });
  assert.equal(r.ok, true, (r.errors || []).join('; '));
  assert.equal(r.type, 'print_failed');
  let pb = await B.getPiece(codeB, { indexedDB: idb });
  assert.equal(pb.status, 'Draft');
  assert.equal(pb.version, beforeB.version);
  assert.deepEqual(pb.fields, beforeB.fields);
  assert.deepEqual(pb.template, beforeB.template);
  assert.equal(pb.print.status, 'failed');
  assert.equal(pb.print.count, 0);
  assert.equal(pb.print.lastAttempt, 'failed');
  assert.equal(pb.print.lastError, 'Paper jam');
  let evB = await B.listEvents(codeB, { indexedDB: idb });
  assert.equal(evB.length, 2);
  assert.equal(evB[1].type, 'print_failed');

  r = await B.recordPrintResult(codeB, { ok: true, copies: 2, jobId: 'job-b2' }, { indexedDB: idb, at: 14000, requestId: 'req-b2' });
  assert.equal(r.type, 'printed');
  pb = await B.getPiece(codeB, { indexedDB: idb });
  assert.equal(pb.print.status, 'printed');
  assert.equal(pb.print.count, 2);
  assert.equal(pb.status, 'Draft');

  const prevA = plain(await B.getPiece(codeA, { indexedDB: idb }));
  r = await B.recordPrintResult(codeA, { ok: false, cancelled: true, copies: 2, jobId: 'job-a3' }, { indexedDB: idb, at: 15000, requestId: 'req-a3' });
  assert.equal(r.type, 'print_failed');
  p = await B.getPiece(codeA, { indexedDB: idb });
  assert.equal(p.status, 'Draft');
  assert.equal(p.print.status, 'failed');
  assert.equal(p.print.lastAttempt, 'cancelled');
  assert.equal(p.print.count, prevA.print.count);
  assert.equal(p.print.lastPrintedAt, prevA.print.lastPrintedAt);
  ev = await B.listEvents(codeA, { indexedDB: idb });
  assert.equal(ev[ev.length - 1].type, 'print_failed');
  assert.equal(ev[ev.length - 1].meta.cancelled, true);

  r = await B.recordPrintResult(codeA, { ok: true, copies: 2, jobId: 'job-a4' }, { indexedDB: idb, at: 16000, requestId: 'req-a4' });
  assert.equal(r.type, 'reprinted');
  p = await B.getPiece(codeA, { indexedDB: idb });
  assert.equal(p.print.count, 6);
  assert.equal(p.status, 'Draft');
  assert.equal(Q_activeCounts(await B.listPieces({ indexedDB: idb })).activeInventory, 0);
  function Q_activeCounts(list) { return B.activeCounts(list); }

  const missing = await B.recordPrintResult('999999999999', { ok: true }, { indexedDB: idb });
  assert.equal(missing.ok, false);
  assert.match(missing.errors[0], /not found/i);
});

test('Step 6 LabelPrint.bytes uses exact stock sizes and PrintQueue keeps callbacks for retry/reprint/cancel', async () => {
  let attempt = 0;
  const env = makePrintSandbox({
    send: async () => {
      attempt++;
      if (attempt === 1) throw new Error('Offline');
    }
  });
  const { LP, PQ, sb } = env;
  const bits = { W: 800, H: 120, rb: 100, d: new Uint8Array(100 * 120) };
  const t100 = { w: 100, h: 15, gap: 3, paper: 'gap', mode: 'auto', dir: 0, flip: false, tear: 'off' };
  const t92 = { w: 92, h: 12, gap: 3, paper: 'gap', mode: 'auto', dir: 0, flip: false, tear: 'off' };
  const b100 = Buffer.from(LP.bytes(t100, bits, 1)).toString('binary');
  const b92 = Buffer.from(LP.bytes(t92, bits, 1)).toString('binary');
  assert.match(b100, /SIZE 100 mm,15 mm/);
  assert.match(b92, /SIZE 92 mm,12 mm/);
  assert.equal(B.printGeometry({ template: { wMm: 100, hMm: 15 } }).printW, 58);
  assert.equal(B.printGeometry({ template: { wMm: 92, hMm: 12 } }).printW, 50);

  const calls = [];
  const id = PQ.enqueue({
    name: 'Gold Ring', copies: 2, bytes: new Uint8Array([1, 2, 3]),
    meta: {
      kind: 'label-piece', code: '001234567897', pieceCode: '001234567897', batchId: 'batch-1',
      codes: ['001234567897'], pieces: [{ code: '001234567897' }], w: 100, h: 15, printW: 58, lang: 'tspl'
    }
  }, r => calls.push(r));
  await waitUntil(() => calls.length === 1);
  assert.equal(calls[0].ok, false);
  assert.equal(calls[0].error, 'Offline');
  let q = PQ.q();
  assert.equal(q.length, 1);
  assert.equal(q[0].id, id);
  assert.equal(q[0].status, 'error');
  assert.match(PQ.item(q[0]), /001234567897/);
  assert.match(PQ.item(q[0]), /Batch batch-1/);

  // Retry keeps the original callback; success invokes it again and stores metadata in history.
  assert.equal(PQ.retry(id), true);
  await waitUntil(() => calls.length === 2);
  assert.equal(calls[1].ok, true);
  assert.equal(PQ.q().length, 0);
  const hist = PQ.hist();
  assert.equal(hist.length, 1);
  assert.equal(hist[0].meta.kind, 'label-piece');
  assert.equal(hist[0].meta.codes[0], '001234567897');
  assert.match(PQ.histBody(), /001234567897/);
  assert.match(PQ.histBody(), /Batch batch-1/);

  // History reprint accepts a callback and keeps the same piece metadata.
  const rc = [];
  const rid = PQ.reprint(hist[0].id, r => rc.push(r));
  assert.ok(rid);
  await waitUntil(() => rc.length === 1);
  assert.equal(rc[0].ok, true);
  assert.equal(PQ.hist().length, 2);
  assert.equal(PQ.hist()[0].meta.code, '001234567897');

  // Cancel while active invokes the cancelled callback once and never adds history on late send.
  let resolveSend;
  const pending = new Promise(r => { resolveSend = r; });
  sb.Thermal.send = () => pending;
  const cc = [];
  const cid = PQ.enqueue({ name: 'Cancel me', copies: 1, bytes: new Uint8Array([9]), meta: { kind: 'label-piece', code: 'cancel-code' } }, r => cc.push(r));
  await waitUntil(() => PQ.q().some(j => j.id === cid && j.status === 'active'));
  assert.equal(PQ.cancel(cid), true);
  assert.equal(cc.length, 1);
  assert.equal(cc[0].ok, false);
  assert.equal(cc[0].cancelled, true);
  assert.equal(cc[0].error, 'Cancelled');
  resolveSend();
  await new Promise(r => setTimeout(r, 20));
  assert.equal(PQ.hist().length, 2);
  assert.equal(cc.length, 1);
  assert.equal(PQ.q().length, 0);

  // clearErrors drops failed jobs and their retained callbacks.
  const bad = makePrintSandbox({ send: async () => { throw new Error('No printer'); } });
  let badCalls = 0;
  const badId = bad.PQ.enqueue({ name: 'Bad', copies: 1, bytes: new Uint8Array([7]), meta: { kind: 'label-piece', code: 'bad' } }, () => { badCalls++; });
  await waitUntil(() => badCalls === 1);
  assert.equal(bad.PQ.q().length, 1);
  bad.PQ.clearErrors();
  assert.equal(bad.PQ.q().length, 0);
  assert.equal(bad.PQ._cb[badId], undefined);
  assert.equal(bad.PQ.retry(badId), false);
  // Pause holds jobs until resume.
  bad.sb.Thermal.send = async () => {};
  bad.PQ.pause();
  bad.PQ.enqueue({ name: 'Paused', copies: 1, bytes: new Uint8Array([8]), meta: { kind: 'label-piece', code: 'paused' } });
  await new Promise(r => setTimeout(r, 10));
  assert.equal(bad.PQ.q()[0].status, 'pending');
  assert.equal(bad.PQ.hist().length, 0);
  bad.PQ.resume();
  await waitUntil(() => bad.PQ.hist().length === 1);
});

test('Step 6 Quick Labels UI prints selected Drafts, respects copies, retries failures and reprints same code', async () => {
  const env = makeQuickSandbox();
  const { LD, Q, PQ, idb, storage, control, confirms, prompts, sent, sheet, rendered } = env;
  LD.quickOpen(F.BUILT_INS[0].id);
  fillQuickDraft(LD, 'Gold Ring', '42500', '8.420', '0.470', '2');
  LD.quickAddRow();
  fillQuickDraft(LD, 'Gold Chain', '51000', '5.100', '0.100', '2', 1);
  await LD.quickSave();
  const pieces = await Q.listDrafts({ indexedDB: idb });
  assert.equal(pieces.length, 2);
  const codes = pieces.map(p => p.code);
  assert.equal(new Set(codes).size, 2);
  const before = {};
  pieces.forEach(p => { before[p.code] = plain(p); });
  await LD.quickLoadDrafts();
  const html = LD.quickPage();
  assert.match(html, /Print selected/);
  assert.match(html, /Saved Drafts/);
  assert.match(html, /Not printed/);
  assert.match(html, /class="[^"]*ql-pick/);
  assert.doesNotMatch(html, /class="[^"]*\bchk\b/);

  LD.quickPick(codes[0], true);
  assert.deepEqual(Array.from(LD.quickSelectedCodes()), [codes[0]]);
  assert.match(LD.quickDraftsHtml(), /Print selected \(1\)/);
  LD.quickPickAll(true);
  assert.equal(LD.quickSelectedCodes().length, 2);

  // Confirmation cancel: nothing queued, printed or recorded.
  control.confirmResult = false;
  const cancelled = await LD.quickPrintPieces([codes[0]]);
  assert.equal(cancelled.cancelled, true);
  assert.equal(confirms.length, 1);
  assert.match(confirms[0].msg, /Print 2 copies of/);
  assert.equal(sent.length, 0);
  assert.equal((await Q.getPiece(codes[0], { indexedDB: idb })).print.status, 'not_printed');

  // Confirmed selection prints each piece with its own copies and code.
  control.confirmResult = true;
  rendered.length = 0;
  const res = await LD.quickPrintPieces(codes);
  assert.equal(res.ok, true, (res.errors || []).join('; '));
  assert.equal(res.queued, 2);
  await waitUntil(() => PQ.hist().length === 2);
  assert.equal(sent.length, 2);
  assert.deepEqual(rendered.map(r => r.code).sort(), codes.slice().sort());
  sent.forEach(bytes => {
    const s = Buffer.from(bytes).toString('binary');
    assert.match(s, /SIZE 100 mm,15 mm/);
    const half = bytes.length / 2;
    assert.equal(half, Math.floor(half));
    assert.equal(Buffer.compare(Buffer.from(bytes.slice(0, half)), Buffer.from(bytes.slice(half))), 0);
  });
  await waitUntil(async () => {
    const a = await Q.getPiece(codes[0], { indexedDB: idb });
    const b = await Q.getPiece(codes[1], { indexedDB: idb });
    return a.print.status === 'printed' && b.print.status === 'printed';
  });
  const hist = PQ.hist();
  assert.equal(hist.length, 2);
  hist.forEach(h => {
    assert.equal(h.meta.kind, 'label-piece');
    assert.equal(h.meta.codes.length, 1);
    assert.ok(codes.includes(h.meta.code));
    assert.equal(h.meta.pieceCode, h.meta.code);
    assert.equal(h.meta.batchId, pieces[0].batchId);
    assert.equal(h.meta.w, 100);
    assert.equal(h.meta.h, 15);
    assert.equal(h.meta.printW, 58);
    assert.equal(h.meta.lang, 'tspl');
    assert.equal(h.copies, 2);
  });
  assert.notEqual(hist[0].meta.code, hist[1].meta.code);
  let after = await Q.listPieces({ indexedDB: idb });
  assert.equal(after.length, 2);
  after.forEach(p => {
    assert.equal(p.status, 'Draft');
    assert.equal(p.version, before[p.code].version);
    assert.deepEqual(p.fields, before[p.code].fields);
    assert.deepEqual(p.template, before[p.code].template);
    assert.equal(p.print.status, 'printed');
    assert.equal(p.print.count, 2);
  });
  assert.equal(B.activeCounts(after).activeInventory, 0);
  for (const code of codes) {
    const ev = await Q.listEvents(code, { indexedDB: idb });
    assert.equal(ev.length, 2);
    assert.equal(ev[1].type, 'printed');
  }
  assert.match(PQ.histBody(), new RegExp(codes[0]));
  assert.match(PQ.histBody(), /Piece /);
  assert.match(PQ.histBody(), /Batch /);

  // Reprint keeps the same code, adds no piece and logs a reprint event.
  const rep = await LD.quickPrintPieces([codes[0]]);
  assert.equal(rep.queued, 1);
  await waitUntil(() => PQ.hist().length === 3);
  await waitUntil(async () => {
    const p = await Q.getPiece(codes[0], { indexedDB: idb });
    return p.print.lastAction === 'reprinted' && p.print.count === 4;
  });
  const rp = await Q.getPiece(codes[0], { indexedDB: idb });
  assert.equal(rp.status, 'Draft');
  assert.equal(rp.version, 1);
  assert.deepEqual(rp.fields, before[codes[0]].fields);
  assert.equal((await Q.listPieces({ indexedDB: idb })).length, 2);
  const evR = await Q.listEvents(codes[0], { indexedDB: idb });
  assert.equal(evR[evR.length - 1].type, 'reprinted');
  assert.equal(evR[evR.length - 1].from, 'Draft');
  assert.equal(evR[evR.length - 1].to, 'Draft');

  // Detail sheet shows print status and history in English.
  await LD.quickOpenSaved(codes[0]);
  await waitUntil(() => sheet.innerHTML.includes('Draft ' + codes[0]));
  assert.match(sheet.innerHTML, /Reprinted 4 copies/);
  assert.match(sheet.innerHTML, /Reprint/);
  assert.match(sheet.innerHTML, /Printing or reprinting keeps the same code/);
  assert.doesNotMatch(sheet.innerHTML, /arrive in later steps/);
  assert.doesNotMatch(sheet.innerHTML, /class="[^"]*\bchk\b/);

  // Failed print stays Draft and can be retried from the queue.
  env.sb.Thermal.send = async () => { throw new Error('Paper jam'); };
  const failRes = await LD.quickPrintPieces([codes[1]]);
  assert.equal(failRes.queued, 1);
  await waitUntil(async () => {
    const p = await Q.getPiece(codes[1], { indexedDB: idb });
    return p.print.status === 'failed';
  });
  const fp = await Q.getPiece(codes[1], { indexedDB: idb });
  assert.equal(fp.status, 'Draft');
  assert.equal(fp.version, 1);
  assert.deepEqual(fp.fields, before[codes[1]].fields);
  assert.equal(fp.print.lastError, 'Paper jam');
  assert.equal(fp.print.count, 2);
  const evF = await Q.listEvents(codes[1], { indexedDB: idb });
  assert.equal(evF[evF.length - 1].type, 'print_failed');
  const errJob = PQ.q().find(j => j.meta && j.meta.code === codes[1] && j.status === 'error');
  assert.ok(errJob);
  env.sb.Thermal.send = async bytes => { sent.push(bytes); };
  assert.equal(PQ.retry(errJob.id), true);
  await waitUntil(() => PQ.hist().length === 4);
  await waitUntil(async () => {
    const p = await Q.getPiece(codes[1], { indexedDB: idb });
    return p.print.status === 'printed' && p.print.count === 4;
  });
  const evRetry = await Q.listEvents(codes[1], { indexedDB: idb });
  assert.equal(evRetry[evRetry.length - 1].type, 'reprinted');
  assert.equal((await Q.getPiece(codes[1], { indexedDB: idb })).status, 'Draft');

  // Printer readiness guard blocks sending without touching print state.
  const countBeforeGuard = (await Q.getPiece(codes[0], { indexedDB: idb })).print.count;
  control.printerReady = false;
  const guardRes = await LD.quickPrintPieces([codes[0]]);
  assert.equal(guardRes.printer, false);
  assert.ok(prompts.some(p => p.resume && p.msg));
  assert.equal(sent.length, 4);
  assert.equal((await Q.getPiece(codes[0], { indexedDB: idb })).print.count, countBeforeGuard);
  control.printerReady = true;

  // Paused queue shows Paused and sends on resume.
  PQ.pause();
  sent.length = 0;
  const pauseRes = await LD.quickPrintPieces([codes[0]]);
  assert.equal(pauseRes.queued, 1);
  await new Promise(r => setTimeout(r, 20));
  assert.equal(sent.length, 0);
  assert.match(LD.quickDraftsHtml(), /Print queue is paused/);
  assert.match(LD.quickDraftsHtml(), /Paused/);
  PQ.resume();
  await waitUntil(() => PQ.hist().length === 5);
  await waitUntil(async () => {
    const p = await Q.getPiece(codes[0], { indexedDB: idb });
    return p.print.count === 6;
  });
  assert.equal(sent.length, 1);

  // Queue cancellation records a cancelled failure attempt and never printed status.
  let resolvePending;
  env.sb.Thermal.send = () => new Promise(r => { resolvePending = r; });
  const cancelRes = await LD.quickPrintPieces([codes[1]]);
  assert.equal(cancelRes.queued, 1);
  const activeJob = PQ.q().find(j => j.meta && j.meta.code === codes[1]);
  assert.ok(activeJob);
  assert.equal(PQ.cancel(activeJob.id), true);
  await waitUntil(async () => {
    const p = await Q.getPiece(codes[1], { indexedDB: idb });
    return p.print.status === 'failed' && p.print.lastAttempt === 'cancelled';
  });
  const cp = await Q.getPiece(codes[1], { indexedDB: idb });
  assert.equal(cp.status, 'Draft');
  assert.equal(cp.print.count, 4);
  const evC = await Q.listEvents(codes[1], { indexedDB: idb });
  assert.equal(evC[evC.length - 1].type, 'print_failed');
  assert.equal(evC[evC.length - 1].meta.cancelled, true);
  resolvePending(new Uint8Array([1]));
  await new Promise(r => setTimeout(r, 20));
  assert.equal(PQ.hist().length, 5);

  // Legacy storage and active label counts remain untouched.
  assert.equal(storage.get('mx_pos_v2'), JSON.stringify({ set: { name: 'Mexigo' }, labels: [], prods: [] }));
  assert.deepEqual(env.sb.DB.d.labels, []);
  assert.equal(B.activeCounts(await Q.listPieces({ indexedDB: idb })).activeInventory, 0);
});

test('Step 7 local lifecycle follows status rules, keeps history and never deletes pieces', async () => {
  const idb = new FakeIndexedDB();
  const st = filledState(s => {
    B.duplicateRow(s, s.rows[0].id);
    B.duplicateRow(s, s.rows[0].id);
    s.rows[1].item = 'Gold Chain';
    s.rows[2].item = 'Silver Ring';
  });
  const saved = await B.saveBatch(st, { indexedDB: idb, now: 10000, deviceId: 'dev-1', userId: 'u1' });
  assert.equal(saved.ok, true, (saved.errors || []).join('; '));
  const codes = saved.pieces.map(p => p.code);
  const beforeA = plain(await B.getPiece(codes[0], { indexedDB: idb }));
  assert.deepEqual([...idb.dbs.keys()], ['mexigo_labels_v1']);

  // Draft -> Active is optimistic (Sync pending), appends event + outbox, preserves fields and version.
  let res = await B.activatePiece(codes[0], { indexedDB: idb, at: 11000, by: 'alice', deviceId: 'dev-1' });
  assert.equal(res.ok, true, (res.errors || []).join('; '));
  assert.equal(res.type, 'activated');
  assert.equal(res.op, 'activate');
  let p = await B.getPiece(codes[0], { indexedDB: idb });
  assert.equal(p.status, 'Active');
  assert.equal(p.syncPending, true);
  assert.equal(p.version, beforeA.version);
  assert.equal(p.activatedAt, 11000);
  assert.equal(p.activatedBy, 'alice');
  assert.equal(p.activationMethod, 'list');
  assert.deepEqual(p.fields, beforeA.fields);
  assert.deepEqual(p.template, beforeA.template);
  assert.deepEqual(p.print, beforeA.print);
  assert.equal(p.pending.baseStatus, 'Draft');
  assert.equal(p.pending.baseVersion, 1);
  let ev = await B.listEvents(codes[0], { indexedDB: idb });
  assert.equal(ev.length, 2);
  assert.equal(ev[0].type, 'created');
  assert.equal(ev[1].type, 'activated');
  assert.equal(ev[1].from, 'Draft');
  assert.equal(ev[1].to, 'Active');
  assert.equal(ev[1].syncPending, true);
  assert.equal(ev[1].requestId, res.outbox.requestId);
  let outbox = await B.listOutbox({ indexedDB: idb });
  assert.equal(outbox.length, 1);
  assert.equal(outbox[0].state, 'pending');
  assert.equal(outbox[0].op, 'activate');
  assert.equal(outbox[0].baseStatus, 'Draft');
  assert.equal(outbox[0].toStatus, 'Active');
  assert.equal((await B.listPieces({ indexedDB: idb })).length, 3);

  // Invalid transitions and blank void reasons are rejected without writing anything.
  const badActive = await B.activatePiece(codes[0], { indexedDB: idb, at: 11500 });
  assert.equal(badActive.ok, false);
  assert.match(badActive.errors[0], /not allowed/i);
  const blankVoid = await B.voidPiece(codes[0], { reason: '   ', indexedDB: idb, at: 11600 });
  assert.equal(blankVoid.ok, false);
  assert.match(blankVoid.errors[0], /reason/i);
  assert.equal((await B.listEvents(codes[0], { indexedDB: idb })).length, 2);
  assert.equal((await B.listOutbox({ indexedDB: idb })).length, 1);

  // Draft can also be voided directly with a reason; history is retained.
  res = await B.voidPiece(codes[1], { reason: 'Damaged blank', indexedDB: idb, at: 12000, by: 'bob', deviceId: 'dev-1' });
  assert.equal(res.ok, true, (res.errors || []).join('; '));
  p = await B.getPiece(codes[1], { indexedDB: idb });
  assert.equal(p.status, 'Void');
  assert.equal(p.syncPending, true);
  assert.deepEqual(p.voided, { at: 12000, by: 'bob', reason: 'Damaged blank' });
  ev = await B.listEvents(codes[1], { indexedDB: idb });
  assert.equal(ev.length, 2);
  assert.equal(ev[1].type, 'voided');
  assert.equal(ev[1].reason, 'Damaged blank');

  // Active -> Void keeps history; Void is terminal.
  res = await B.voidPiece(codes[0], { reason: 'Lost', indexedDB: idb, at: 12500, by: 'alice' });
  assert.equal(res.ok, true, (res.errors || []).join('; '));
  assert.equal((await B.getPiece(codes[0], { indexedDB: idb })).status, 'Void');
  assert.equal((await B.activatePiece(codes[0], { indexedDB: idb, at: 12600 })).ok, false);
  assert.equal((await B.voidPiece(codes[0], { reason: 'Again', indexedDB: idb, at: 12600 })).ok, false);
  assert.equal((await B.listEvents(codes[0], { indexedDB: idb })).length, 3);
  assert.equal((await B.listPieces({ indexedDB: idb })).length, 3);

  // Draft cannot be sold directly; it must be Active first. Sold then cannot be voided or restored directly; it must be Returned first, then restored after inspection.
  const draftSold = await B.transitionPiece(codes[2], 'Sold', { billId: 'bill-1', billNo: 'INV-1', indexedDB: idb, at: 12900, by: 'alice' });
  assert.equal(draftSold.ok, false);
  assert.match(draftSold.errors[0], /not allowed/i);
  res = await B.activatePiece(codes[2], { indexedDB: idb, at: 12950, by: 'alice' });
  assert.equal(res.ok, true, (res.errors || []).join('; '));
  res = await B.transitionPiece(codes[2], 'Sold', { billId: 'bill-1', billNo: 'INV-1', indexedDB: idb, at: 13000, by: 'alice' });
  assert.equal(res.ok, true, (res.errors || []).join('; '));
  assert.equal((await B.voidPiece(codes[2], { reason: 'nope', indexedDB: idb, at: 13100 })).ok, false);
  assert.equal((await B.restorePiece(codes[2], { indexedDB: idb, at: 13100 })).ok, false);
  res = await B.transitionPiece(codes[2], 'Returned', { billId: 'bill-1', returnId: 'ret-1', reason: 'Resize', indexedDB: idb, at: 13200, by: 'alice' });
  assert.equal(res.ok, true, (res.errors || []).join('; '));
  p = await B.getPiece(codes[2], { indexedDB: idb });
  assert.equal(p.status, 'Returned');
  assert.equal(p.returned.billId, 'bill-1');
  assert.equal(p.returned.returnId, 'ret-1');
  assert.equal(p.returned.reason, 'Resize');
  res = await B.restorePiece(codes[2], { indexedDB: idb, at: 13300, by: 'bob', deviceId: 'dev-1' });
  assert.equal(res.ok, true, (res.errors || []).join('; '));
  p = await B.getPiece(codes[2], { indexedDB: idb });
  assert.equal(p.status, 'Active');
  assert.equal(p.restoredAt, 13300);
  assert.equal(p.syncPending, true);
  ev = await B.listEvents(codes[2], { indexedDB: idb });
  assert.deepEqual(ev.map(e => e.type), ['created', 'activated', 'sold', 'returned', 'restored']);
  assert.equal(ev[4].from, 'Returned');
  assert.equal(ev[4].to, 'Active');
  assert.equal((await B.listPieces({ indexedDB: idb })).length, 3, 'no piece is ever deleted');

  // A conflicted piece is frozen: transitions are rejected and its history/outbox stay untouched.
  const rawDb = idb.dbs.get('mexigo_labels_v1');
  const rawPieces = rawDb.data.get('pieces');
  const conflicted = plain(rawPieces.get(codes[2]));
  conflicted.conflict = { reason: 'Changed on another device', server: { status: 'Sold' } };
  rawPieces.set(codes[2], conflicted);
  const outboxBefore = (await B.listOutbox({ indexedDB: idb })).length;
  const frozen = await B.voidPiece(codes[2], { reason: 'Should not pass', indexedDB: idb, at: 14000 });
  assert.equal(frozen.ok, false);
  assert.match(frozen.errors[0], /conflict/i);
  assert.equal((await B.getPiece(codes[2], { indexedDB: idb })).status, 'Active');
  assert.equal((await B.listOutbox({ indexedDB: idb })).length, outboxBefore);
  assert.equal((await B.listEvents(codes[2], { indexedDB: idb })).length, 5);
});

test('Step 7 inventory counts and analysis include pending Active and exclude conflicted Active', () => {
  const list = [
    { code: '1', status: 'Active', syncPending: true, fields: { grossMg: 1000, stoneMg: 100, netMg: 900, material: 'Gold', purity: '22K', mode: 'x' } },
    { code: '2', status: 'Active', conflict: { reason: 'mismatch' }, syncPending: true, fields: { grossMg: 5000, stoneMg: 500, netMg: 4500, material: 'Gold', purity: '22K' } },
    { code: '3', status: 'Draft', syncPending: true, fields: { material: 'Silver' } },
    { code: '4', status: 'Sold', fields: { grossMg: 2000, stoneMg: 0, netMg: 2000, material: 'Gold' } },
    { code: '5', status: 'Returned', fields: { material: 'Gold' }, returned: { reason: 'Resize' } },
    { code: '6', status: 'Void', voided: { reason: 'Damaged' }, fields: { material: 'Gold' } },
    { code: '7', status: 'Active', syncPending: true, fields: { grossMg: 3000, stoneMg: 0, netMg: 3000, material: 'Silver', purity: '925', making: { mode: 'fixed' } }, print: { status: 'failed' } }
  ];
  const c = B.inventoryCounts(list);
  assert.equal(c.total, 7);
  assert.equal(c.Draft, 1);
  assert.equal(c.Active, 3);
  assert.equal(c.Sold, 1);
  assert.equal(c.Returned, 1);
  assert.equal(c.Void, 1);
  assert.equal(c.activeInventory, 2, 'pending Active 1 and 7 count; conflicted Active 2 does not');
  assert.equal(c.countedActive, 2);
  assert.equal(c.pending, 4);
  assert.equal(c.pendingActive, 2);
  assert.equal(c.conflict, 1);
  assert.equal(c.conflictActive, 1);

  const a = B.inventoryAnalysis(list);
  assert.equal(a.totals.count, 2);
  assert.equal(a.totals.grossMg, 4000);
  assert.equal(a.totals.stoneMg, 100);
  assert.equal(a.totals.netMg, 3900);
  assert.deepEqual(a.byMaterial.Gold, { count: 1, grossMg: 1000, stoneMg: 100, netMg: 900 });
  assert.deepEqual(a.byMaterial.Silver, { count: 1, grossMg: 3000, stoneMg: 0, netMg: 3000 });
  assert.equal(a.byStatus.Active.count, 3);
  assert.equal(a.byStatus.Draft.count, 1);
  assert.equal(a.byStatus.Sold.count, 1);
  assert.equal(a.byStatus.Returned.count, 1);
  assert.equal(a.byStatus.Void.count, 1);
  assert.equal(a.printFailures, 1);
  assert.equal(a.pending, 4);
  assert.equal(a.conflicts, 1);
  assert.equal(a.voidReasons.Damaged, 1);
  assert.equal(a.returnedReasons.Resize, 1);
  assert.equal(a.making.missing, 1);
  assert.equal(a.making.fixed, 1);
});

test('Step 7 inventory search, status filters and lazy paging stay smooth over 1000+ pieces', () => {
  const pieces = [];
  for (let i = 0; i < 1050; i++) {
    const code = B.generateCode(new Set(pieces.map(p => p.code)));
    pieces.push({
      code: code,
      batchId: i % 3 === 0 ? 'batch-a' : 'batch-b',
      status: ['Draft', 'Active', 'Sold', 'Returned', 'Void'][i % 5],
      syncPending: i % 7 === 0,
      conflict: i % 101 === 0 ? { reason: 'mismatch' } : undefined,
      createdAt: 1000 + i,
      updatedAt: 1000 + i,
      fields: {
        item: i === 777 ? 'Emerald Pendant' : (i % 2 ? 'Gold Ring ' + i : 'Silver Chain ' + i),
        material: i % 2 ? 'Gold' : 'Silver',
        purity: i % 5 === 0 ? '22K 916' : '925',
        huid: i === 777 ? 'HUID-EMERALD' : ''
      }
    });
  }
  const byCode = B.queryInventory(pieces, { query: pieces[777].code, limit: 50 });
  assert.equal(byCode.total, 1);
  assert.equal(byCode.items[0].fields.item, 'Emerald Pendant');
  const byItem = B.queryInventory(pieces, { query: 'emerald pendant', limit: 50 });
  assert.equal(byItem.total, 1);
  assert.equal(byItem.items[0].code, pieces[777].code);
  const byHuid = B.queryInventory(pieces, { query: 'HUID-EMERALD', limit: 50 });
  assert.equal(byHuid.total, 1);
  const active = B.queryInventory(pieces, { status: 'Active', availableOnly: true, limit: 50 });
  assert.ok(active.total > 0);
  assert.equal(active.items.length, 50);
  assert.equal(active.hasMore, true);
  assert.ok(active.items.every(p => p.status === 'Active' && !p.conflict));
  const pending = B.queryInventory(pieces, { status: 'pending', limit: 20 });
  assert.ok(pending.total > 0);
  assert.ok(pending.items.every(p => p.syncPending));
  const conflict = B.queryInventory(pieces, { status: 'conflict', limit: 20 });
  assert.ok(conflict.total > 0);
  assert.ok(conflict.items.every(p => p.conflict));
  const page2 = B.queryInventory(pieces, { status: 'all', sort: 'code', limit: 50, offset: 50 });
  assert.equal(page2.items.length, 50);
  assert.equal(page2.offset, 50);
  assert.equal(page2.total, 1050);
  assert.equal(page2.hasMore, true);
  const material = B.queryInventory(pieces, { material: 'gold', purity: '22k', batchId: 'batch-a', sort: 'newest', limit: 30 });
  assert.ok(material.total > 0);
  assert.ok(material.items.every(p => p.fields.material === 'Gold' && p.fields.purity === '22K 916' && p.batchId === 'batch-a'));
  const dated = B.queryInventory(pieces, { from: 1000, to: 1009, limit: 100 });
  assert.equal(dated.total, 10);
});

test('Step 7 Label Inventory UI lists pieces, filters, opens history and supports confirm/void/reprint', async () => {
  const env = makeQuickSandbox();
  const { LD, Q, idb, sheet, control } = env;
  const st = filledState(s => {
    B.duplicateRow(s, s.rows[0].id);
    s.rows[1].item = 'Gold Chain';
    s.rows[1].gross = '5.000';
  });
  const saved = await Q.saveBatch(st, { indexedDB: idb, now: 20000, deviceId: 'dev-1', userId: 'u1' });
  assert.equal(saved.ok, true, (saved.errors || []).join('; '));
  const codeA = saved.pieces[0].code, codeB = saved.pieces[1].code;

  // Home screen exposes the separate inventory entry.
  assert.match(env.LD.quickHome && env.sb.V.labels(), /Label Inventory/);
  assert.match(env.sb.V.labels(), /LD\.inventoryHome\(\)/);

  LD.inventoryHome();
  await LD.invReload();
  assert.equal(LD.land, 'inventory');
  let html = LD.inventoryPage();
  assert.match(html, /<h1>Label Inventory<\/h1>/);
  assert.match(html, /Search code, HUID or item/);
  assert.match(html, /LD\.invStatus\('all'\)/);
  assert.match(html, /LD\.invStatus\('Draft'\)/);
  assert.match(html, /LD\.invStatus\('pending'\)/);
  assert.match(html, /LD\.invStatus\('conflict'\)/);
  assert.match(html, /Available Active/);
  assert.match(html, /Sync pending/);
  assert.match(html, /Conflict review/);
  assert.match(html, /Analysis \(Active only\)/);
  assert.match(html, /LD\.invOpen\('/);
  assert.match(html, /LD\.invReprint\('/);
  assert.doesNotMatch(html, /LD\.invBatchActivate\(\)|LD\.invBatchVoid\(\)|LD\.invBatchReprint\(\)/);
  assert.match(html, /aria-pressed="true"[^>]*onclick="LD\.invStatus\('all'\)"/);
  assert.doesNotMatch(html, /class="[^"]*\bchk\b/);
  assert.doesNotMatch(html, /Delete piece|Hard delete|Delete selected/i);

  // Selection bar appears only with a selection, with one primary action and separated destructive Void.
  LD.invPick(codeA, true);
  const selectedHtml = LD.inventoryPage();
  assert.match(selectedHtml, /LD\.invBatchActivate\(\)/);
  assert.match(selectedHtml, /LD\.invBatchVoid\(\)/);
  assert.match(selectedHtml, /LD\.invBatchReprint\(\)/);
  assert.match(selectedHtml, /inv-batchdanger[^>]*>[\s\S]*?btn danger/);
  assert.equal((selectedHtml.match(/class="btn[^"]*\bb\b/g) || []).length, 1);
  LD.invClearSelection();
  assert.doesNotMatch(LD.inventoryPage(), /LD\.invBatchActivate\(\)/);

  // Filters and search narrow the same list without touching storage.
  LD.invStatus('Draft');
  assert.match(LD.inventoryPage(), /Showing 2 of 2 pieces/);
  LD.invStatus('Active');
  assert.match(LD.inventoryPage(), /No pieces match these filters/);
  LD.invStatus('all');
  LD.invSearch('Gold Chain');
  assert.match(LD.inventoryPage(), /Showing 1 of 1 piece/);
  assert.match(LD.inventoryPage(), new RegExp(codeB));
  LD.invSearch('');

  // Detail sheet shows immutable facts and full event history.
  await LD.invOpen(codeA);
  assert.match(sheet.innerHTML, new RegExp('Draft piece ' + codeA));
  assert.match(sheet.innerHTML, /Event history/);
  assert.match(sheet.innerHTML, /Created/);
  assert.match(sheet.innerHTML, /Gold Ring/);
  assert.match(sheet.innerHTML, /Activate piece/);
  assert.match(sheet.innerHTML, /Void piece/);
  assert.match(sheet.innerHTML, /Print/);
  assert.doesNotMatch(sheet.innerHTML, /Delete/);

  // List activation asks for confirmation, writes optimistic status/event/outbox, and shows Sync pending.
  const confirmsBefore = env.confirms.length;
  await LD.invActivate(codeA);
  assert.ok(env.confirms.length > confirmsBefore, 'activation from the list asks for confirmation');
  assert.match(env.confirms[env.confirms.length - 1].msg, /Confirm the label is applied/);
  let pieceA = await Q.getPiece(codeA, { indexedDB: idb });
  assert.equal(pieceA.status, 'Active');
  assert.equal(pieceA.syncPending, true);
  assert.equal(pieceA.activationMethod, 'list');
  assert.equal((await Q.listEvents(codeA, { indexedDB: idb })).slice(-1)[0].type, 'activated');
  assert.equal((await Q.listOutbox({ indexedDB: idb })).length, 1);
  assert.match(LD.inventoryPage(), /Available Active<\/span><b>1<\/b>/);

  // Void requires a reason and freezes the piece in terminal Void while keeping history.
  env.sb.mxDialog = () => Promise.resolve('Damaged during handling');
  await LD.invVoid(codeA);
  pieceA = await Q.getPiece(codeA, { indexedDB: idb });
  assert.equal(pieceA.status, 'Void');
  assert.equal(pieceA.voided.reason, 'Damaged during handling');
  const eventsA = await Q.listEvents(codeA, { indexedDB: idb });
  assert.deepEqual(eventsA.map(e => e.type), ['created', 'activated', 'voided']);
  await LD.invOpen(codeA);
  assert.match(sheet.innerHTML, /Void piece v?|Void piece/);
  assert.match(sheet.innerHTML, /Voided/);
  assert.match(sheet.innerHTML, /Audit copy/);
  assert.doesNotMatch(sheet.innerHTML, /Void piece…|Activate piece/);
  assert.equal((await Q.listPieces({ indexedDB: idb })).length, 2);

  // Reprinting a Void piece is an audit copy: same code, same Void status, no new piece.
  control.confirmResult = true;
  const voidPrint = await LD.invReprint(codeA);
  assert.equal(voidPrint.queued, 1);
  await waitUntil(async () => {
    const p = await Q.getPiece(codeA, { indexedDB: idb });
    return p.print && p.print.status === 'printed';
  });
  const afterVoidPrint = await Q.getPiece(codeA, { indexedDB: idb });
  assert.equal(afterVoidPrint.code, codeA);
  assert.equal(afterVoidPrint.status, 'Void');
  assert.equal((await Q.listPieces({ indexedDB: idb })).length, 2);

  // Batch activation skips invalid selections and activates only Draft pieces.
  LD.invPick(codeB, true);
  await LD.invBatchActivate();
  const pieceB = await Q.getPiece(codeB, { indexedDB: idb });
  assert.equal(pieceB.status, 'Active');
  assert.equal(pieceB.syncPending, true);
  assert.equal((await Q.listEvents(codeB, { indexedDB: idb })).slice(-1)[0].type, 'activated');
  assert.equal((await Q.listPieces({ indexedDB: idb })).length, 2);
  assert.equal(env.storage.get('mx_pos_v2'), JSON.stringify({ set: { name: 'Mexigo' }, labels: [], prods: [] }));
  assert.deepEqual(env.sb.DB.d.labels, []);
});

test('Step 7 mobile UX: all Quick Labels and Inventory handlers are wired and quote-safe', async () => {
  const env = makeQuickSandbox();
  const { LD, Q, idb, sheet, PQ } = env;
  const st = filledState(s => {
    B.duplicateRow(s, s.rows[0].id);
    s.rows[1].item = 'Gold Chain';
    s.rows[1].gross = '5.000';
  });
  const saved = await Q.saveBatch(st, { indexedDB: idb, now: 20000, deviceId: 'dev-1', userId: 'u1' });
  assert.equal(saved.ok, true, (saved.errors || []).join('; '));
  const codeA = saved.pieces[0].code, codeB = saved.pieces[1].code;

  // Inventory page + selection bar + Draft detail sheet.
  LD.inventoryHome();
  await LD.invReload();
  LD.invPick(codeA, true);
  const invHtml = LD.inventoryPage();
  assert.match(invHtml, /LD\.invSearch\(this\.value\)/);
  assert.match(invHtml, /LD\.invSort\(this\.value\)/);
  assert.match(invHtml, /LD\.invMaterial\(this\.value\)/);
  assert.match(invHtml, /LD\.invPurity\(this\.value\)/);
  assert.match(invHtml, /LD\.invBatch\(this\.value\)/);
  assert.match(invHtml, /LD\.invDateFrom\(this\.value\)/);
  assert.match(invHtml, /LD\.invDateTo\(this\.value\)/);
  assert.match(invHtml, /LD\.invPick\('[^']+',this\.checked\)/);
  assert.match(invHtml, /LD\.invOpen\('[^']+'\)/);
  assert.match(invHtml, /LD\.invReprint\('[^']+'\)/);
  assert.match(invHtml, /LD\.invSelectAll\(this\.checked\)/);
  const invStForMore = LD.invState();
  invStForMore.limit = 1;
  assert.match(LD.invListHtml(invStForMore), /LD\.invMore\(\)/);
  invStForMore.limit = 50;
  assert.match(invHtml, /LD\.invResetFilters\(\)/);
  assert.match(invHtml, /LD\.invBatchActivate\(\)/);
  assert.match(invHtml, /LD\.invBatchReprint\(\)/);
  assert.match(invHtml, /LD\.invBatchVoid\(\)/);
  assert.match(invHtml, /LD\.invClearSelection\(\)/);

  const draftPiece = await Q.getPiece(codeA, { indexedDB: idb });
  const draftDetail = LD.invDetailHtml(draftPiece, []);
  const primary = html => (html.match(/\bclass="btn [^"]*\bb\b[^"]*"/g) || []).length;
  assert.equal(primary(invHtml), 1, 'inventory page has one primary action with a selection');
  assert.equal(primary(draftDetail), 1, 'Draft detail sheet has one primary action');
  assert.match(draftDetail, /class="btn b"\s+onclick="LD\.invActivate\('/);
  assert.match(draftDetail, /class="btn o"\s+onclick="LD\.invReprint\('/);
  assert.match(draftDetail, /class="inv-dangerzone"[\s\S]*?class="btn o danger"\s+onclick="LD\.invVoid\('/);
  assert.ok(draftDetail.indexOf('inv-dangerzone') > draftDetail.indexOf('LD.invReprint'), 'Void is separated after normal actions');
  assert.match(draftDetail, /class="btn o"\s+onclick="closeAll\(\)">Close/);

  const voidPiece = Object.assign({}, draftPiece, { status: 'Void', voided: { at: Date.now(), reason: 'Damaged' } });
  const voidDetail = LD.invDetailHtml(voidPiece, []);
  assert.equal(primary(voidDetail), 1, 'Void detail keeps a single primary audit-copy action');
  assert.match(voidDetail, /class="btn b"\s+onclick="LD\.invReprint\('/);
  assert.match(voidDetail, /Audit copy/);
  assert.doesNotMatch(voidDetail, /inv-dangerzone|LD\.invVoid\(|LD\.invActivate\(/);

  // Quick Labels active batch with saved Drafts: Create Drafts stays the only primary action.
  LD.quickOpen(F.BUILT_INS[0].id);
  await LD.quickLoadDrafts();
  const quickHtml = LD.quickPage();
  assert.equal(primary(quickHtml), 1, 'active batch has one primary action');
  assert.match(quickHtml, /class="btn b ql-save" id="qlsave"/);
  assert.match(quickHtml, /class="btn o sm" id="ql_print_selected"/);
  assert.match(quickHtml, /LD\.quickSet\('[^']+','(?:item|purity|price|gross|stone|copies|makingMode|makingValue|makingBase|material)',this\.value\)/);
  assert.match(quickHtml, /LD\.quickDuplicate\('[^']+'\)/);
  assert.match(quickHtml, /LD\.quickRemove\('[^']+'\)/);
  assert.match(quickHtml, /LD\.quickDesign\('[^']+',this\.value\)/);
  assert.match(quickHtml, /LD\.quickField\('[^']+','used',this\.checked\)/);
  assert.match(quickHtml, /LD\.quickField\('[^']+','required',this\.checked\)/);
  assert.match(quickHtml, /LD\.quickPick\('[^']+',this\.checked\)/);
  assert.match(quickHtml, /LD\.quickPickAll\(this\.checked\)/);
  assert.match(quickHtml, /LD\.quickOpenSaved\('[^']+'\)/);
  assert.match(quickHtml, /LD\.quickPrintOne\('[^']+'\)/);
  assert.match(quickHtml, /LD\.quickPrintSelected\(\)/);
  assert.match(quickHtml, /LD\.quickAddRow\(\)/);
  assert.match(quickHtml, /LD\.quickSave\(\)/);
  assert.match(quickHtml, /LD\.quickChangeTemplate\(\)/);
  assert.match(quickHtml, /LD\.quickLogoUpload\(this\)/);
  assert.match(quickHtml, /LD\.quickSetShared\('shopName',this\.value\)/);
  assert.match(quickHtml, /LD\.quickSetShared\('codeType',this\.value\)/);

  // Picker screen (no active batch) makes Print selected the only primary action.
  LD._quick = null;
  const pickerHtml = LD.quickPage();
  assert.equal(primary(pickerHtml), 1, 'picker screen has one primary action');
  assert.match(pickerHtml, /class="btn b sm" id="ql_print_selected"/);

  // Draft detail sheet has one primary Print action.
  LD._quickDrafts = { pieces: await Q.listPieces({ indexedDB: idb }), drafts: await Q.listDrafts({ indexedDB: idb }) };
  await LD.quickOpenSaved(codeA);
  assert.equal(primary(sheet.innerHTML), 1, 'Draft detail sheet has one primary action');
  assert.match(sheet.innerHTML, /class="btn b" id="qlsavedprintbtn" onclick="LD\.quickPrintOne\('/);
  assert.doesNotMatch(sheet.innerHTML, /class="[^"]*\bchk\b/);

  // Every inline handler in these views resolves to a real LD method; none calls PrintQueue.resume directly.
  const allHtml = [invHtml, draftDetail, voidDetail, quickHtml, pickerHtml, sheet.innerHTML].join('\n');
  const handlers = [...allHtml.matchAll(/(?:onclick|onchange|oninput)="([^"]+)"/g)].map(m => m[1]);
  assert.ok(handlers.length > 30);
  for (const h of handlers) {
    assert.doesNotMatch(h, /PrintQueue\.resume\(/);
    for (const m of h.matchAll(/\bLD\.([A-Za-z0-9_]+)/g)) {
      assert.equal(typeof LD[m[1]], 'function', `handler ${h} points to LD.${m[1]}`);
    }
  }

  // Paused banner uses the refresh-aware handler.
  PQ.pause();
  const pausedHtml = LD.quickDraftsHtml();
  assert.match(pausedHtml, /onclick="LD\.quickResumeQueue\(\)"/);
  assert.doesNotMatch(pausedHtml, /PrintQueue\.resume\(/);
  let resumed = 0, reloaded = 0;
  const origResume = PQ.resume, origLoad = LD.quickLoadDrafts;
  PQ.resume = function () { resumed++; this.paused = false; };
  LD.quickLoadDrafts = async function () { reloaded++; };
  await LD.quickResumeQueue();
  assert.equal(resumed, 1);
  assert.equal(reloaded, 1);
  PQ.resume = origResume;
  LD.quickLoadDrafts = origLoad;
  PQ.paused = false;

  // Quote/backslash-containing codes stay inside their inline JS string arguments.
  const tricky = "A'B\\C";
  const trickyPiece = Object.assign({}, draftPiece, { code: tricky, fields: { item: "O'Reilly\\Ring" }, template: {} });
  const trickyRow = LD.invRowHtml(trickyPiece, Q, { selected: new Set() });
  assert.ok(trickyRow.includes("LD.invOpen('A\\'B\\\\C')"), trickyRow);
  assert.ok(trickyRow.includes("LD.invPick('A\\'B\\\\C',this.checked)"), trickyRow);
  const trickyDetail = LD.invDetailHtml(trickyPiece, []);
  assert.ok(trickyDetail.includes("LD.invActivate('A\\'B\\\\C')"), trickyDetail);
  LD._quickDrafts = { pieces: [trickyPiece], drafts: [trickyPiece] };
  LD._quickSel = [];
  const trickyDrafts = LD.quickDraftsHtml();
  assert.ok(trickyDrafts.includes("LD.quickPick('A\\'B\\\\C',this.checked)"), trickyDrafts);
  assert.ok(trickyDrafts.includes("LD.quickOpenSaved('A\\'B\\\\C')"), trickyDrafts);
  assert.ok(trickyDrafts.includes("LD.quickPrintOne('A\\'B\\\\C')"), trickyDrafts);
});

test('Step 7 inventory selection, gating, select-all state and mobile CSS invariants', async () => {
  const env = makeQuickSandbox();
  const { LD, Q, idb } = env;
  const st = filledState(s => {
    B.duplicateRow(s, s.rows[0].id);
    s.rows[1].item = 'Gold Chain';
    s.rows[1].gross = '5.000';
  });
  const saved = await Q.saveBatch(st, { indexedDB: idb, now: 20000, deviceId: 'dev-1', userId: 'u1' });
  const codeA = saved.pieces[0].code, codeB = saved.pieces[1].code;
  LD.inventoryHome();
  await LD.invReload();

  // Empty selection bar is empty string and CSS hides the container.
  const invSt = LD.invState();
  assert.equal(LD.invBatchBarHtml(invSt), '');
  LD.invPick(codeA, true);
  const bar = LD.invBatchBarHtml(invSt);
  assert.match(bar, /1 selected/);
  assert.match(bar, /btn b sm"\s+onclick="LD\.invBatchActivate\(\)"/);
  assert.match(bar, /inv-batchdanger"><button type="button" class="btn danger sm"\s+onclick="LD\.invBatchVoid\(\)"/);

  // Gating: only eligible selected statuses enable Activate/Void; conflicted pieces stay frozen.
  invSt.selected = new Set(['V']);
  invSt.pieces.push({ code: 'V', status: 'Void', fields: {}, attempt: 0, conflict: false });
  const voidBar = LD.invBatchBarHtml(invSt);
  assert.match(voidBar, /disabled onclick="LD\.invBatchActivate\(\)"/);
  assert.match(voidBar, /disabled onclick="LD\.invBatchVoid\(\)"/);
  assert.match(voidBar, /class="btn o sm" onclick="LD\.invBatchReprint\(\)"/);

  invSt.selected = new Set(['C']);
  invSt.pieces.push({ code: 'C', status: 'Draft', fields: {}, attempt: 0, conflict: { reason: 'Mismatch' } });
  const conflictBar = LD.invBatchBarHtml(invSt);
  assert.match(conflictBar, /disabled onclick="LD\.invBatchActivate\(\)"/);
  assert.match(conflictBar, /disabled onclick="LD\.invBatchVoid\(\)"/);

  // Select-all reflects visible filtered results and clears/indeterminates with picks.
  invSt.pieces = invSt.pieces.filter(p => p.code !== 'V' && p.code !== 'C');
  invSt.selected = new Set();
  const box = { checked: false, indeterminate: false, disabled: false };
  const origEl = LD.invEl;
  LD.invEl = id => id === 'invselall' ? box : null;
  LD.invSyncSelectAll();
  assert.equal(box.disabled, false);
  assert.equal(box.checked, false);
  assert.equal(box.indeterminate, false);
  LD.invPick(codeA, true);
  assert.equal(box.checked, false);
  assert.equal(box.indeterminate, true);
  LD.invSelectAll(true);
  assert.equal(box.checked, true);
  assert.equal(box.indeterminate, false);
  assert.equal(invSt.selected.size, 2);
  LD.invPick(codeB, false);
  assert.equal(box.checked, false);
  assert.equal(box.indeterminate, true);
  LD.invSearch('does-not-match');
  assert.equal(box.disabled, true);
  assert.equal(box.checked, false);
  assert.equal(box.indeterminate, false);
  LD.invSearch('');
  LD.invSelectAll(false);
  assert.equal(invSt.selected.size, 0);
  LD.invEl = origEl;

  // Static mobile CSS guards for hit targets, empty selection bar, single-column sort layout and danger styles.
  const fs = require('node:fs'), path = require('node:path');
  const css = fs.readFileSync(path.join(__dirname, '..', 'pos.css'), 'utf8');
  assert.match(css, /\.inv-batchbar:empty\{display:none\}/);
  assert.match(css, /\.btn\.danger,\.btn\.o\.danger,\.btn\.lddanger,\.btn\.o\.lddanger\{/);
  assert.match(css, /main:has\(\.qlpage\)\{padding-bottom:calc\(var\(--nav-h\) \+ env\(safe-area-inset-bottom,0px\) \+ 24px\)\}/);
  assert.match(css, /\.ql-rowacts \.btn\{min-height:44px/);
  assert.match(css, /\.ql-draftprint\{min-height:44px/);
  assert.match(css, /\.ql-fieldrule\{min-height:44px/);
  assert.match(css, /\.ql-check\{min-height:44px\}/);
  assert.match(css, /\.inv-chip\{min-height:44px/);
  assert.match(css, /\.inv-rowprint\{min-height:44px/);
  assert.match(css, /\.inv-toolrow\{display:grid;grid-template-columns:minmax\(0,1fr\) minmax\(112px,38%\)/);
  assert.match(css, /\.ql-net\{grid-column:1\/-1/);
  assert.match(css, /@media\(min-width:520px\)\{[\s\S]*?\.ql-weights\{grid-template-columns:repeat\(3,minmax\(0,1fr\)\)\}/);
  assert.match(css, /#sheet \.sx,#sheet\.ldbottom \.sx\{width:44px;height:44px/);
  assert.match(css, /\.ql-input \.mx-select-btn,\.ql-input \.mx-date-btn\{/);
  assert.match(css, /\.inv-toolrow \.inv-select,\.inv-toolrow \.mx-select-btn\{/);
  assert.match(css, /\.inv-detailacts \.inv-dangerzone\{/);
});

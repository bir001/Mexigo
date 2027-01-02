'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

const CP_KEYS = ['lpLang','lpDpi','lpSpeed','lpDensity','lpPrintMode','lpSensor','lpPrintDir','lpX','lpY','lpGap','lpDelay','lpCalW','lpCalH'];
const CP_DEF = {
  lpLang: 'auto', lpDpi: 203, lpSpeed: 2, lpDensity: 8, lpPrintMode: 'dt',
  lpSensor: 'auto', lpPrintDir: 0, lpX: 0, lpY: 0, lpGap: 0, lpDelay: 250, lpCalW: 50, lpCalH: 25
};
const CP_LANGS = [['auto','Auto'],['tspl','TSPL'],['zpl','ZPL'],['cpcl','CPCL'],['epl','EPL'],['escpos','ESC/POS']];
const CP_SENSORS = [['auto','Auto-detect'],['gap','Gap'],['black','Black mark'],['cont','Continuous']];
const num = (v, d) => { const n = +v; return Number.isFinite(n) ? n : d; };

function normProfile(src) {
  const p = Object.assign({}, CP_DEF);
  CP_KEYS.forEach(k => { if (src && src[k] !== undefined) p[k] = src[k]; });
  p.lpLang = CP_LANGS.some(x => x[0] === p.lpLang) ? p.lpLang : 'auto';
  p.lpDpi = +p.lpDpi === 300 ? 300 : 203;
  p.lpSpeed = Math.max(1, Math.min(12, Math.round(num(p.lpSpeed, 2))));
  p.lpDensity = Math.max(0, Math.min(30, Math.round(num(p.lpDensity, 8))));
  p.lpPrintMode = p.lpPrintMode === 'tt' ? 'tt' : 'dt';
  p.lpSensor = CP_SENSORS.some(x => x[0] === p.lpSensor) ? p.lpSensor : 'auto';
  p.lpPrintDir = +p.lpPrintDir === 180 ? 180 : 0;
  p.lpX = num(p.lpX, 0); p.lpY = num(p.lpY, 0); p.lpGap = num(p.lpGap, 0);
  p.lpDelay = Math.max(0, Math.min(10000, Math.round(num(p.lpDelay, 250))));
  p.lpCalW = Math.max(10, num(p.lpCalW, 50)); p.lpCalH = Math.max(5, num(p.lpCalH, 25));
  return p;
}

function loadDiag(opts = {}) {
  const calls = {
    printerConnect: 0, render: 0, go: [], wizard: [], autoCalibrate: [], testPrint: [],
    persist: [], dbSave: 0, toast: [], sheet: [], confirm: [], prompt: [], downloads: [], shared: []
  };
  const profiles = (opts.profiles || []).map(p => Object.assign({}, p));
  const store = { printProfiles: profiles };
  const calStore = opts.calStore || {};
  const dbSet = Object.assign({
    conn: 'bt', pname: 'XP-80', lpLang: 'tspl', lpDpi: 203, lpSpeed: 2, lpDensity: 8,
    lpPrintMode: 'dt', lpSensor: 'auto', lpX: 0.5, lpY: -1, lpGap: 3, lpDelay: 250,
    lpCalW: 50, lpCalH: 25, upiId: 'secret@upi', token: 'SECRET-TOKEN', email: 'owner@example.com'
  }, opts.set || {});
  const labelsBefore = [{ id: 'keep-label', name: 'Keep' }];
  const state = {
    promptValue: opts.promptValue === undefined ? 'My Preset' : opts.promptValue,
    confirmValue: opts.confirmValue === undefined ? true : opts.confirmValue,
    share: opts.share,
    canShare: opts.canShare
  };
  class FakeBlob {
    constructor(parts, o) { this.parts = parts || []; this.type = (o && o.type) || ''; }
    async text() { return this.parts.map(String).join(''); }
  }
  class FakeFile extends FakeBlob {
    constructor(parts, name, o) { super(parts, o); this.name = name; }
  }
  const nav = {};
  if (state.share !== false) nav.share = async payload => {
    if (state.share === false) throw new Error('share unsupported');
    calls.shared.push(payload);
    if (opts.shareThrows) throw opts.shareThrows;
  };
  if (state.canShare !== undefined) nav.canShare = payload => state.canShare;
  const fileInput = { value: '' };
  const document = {
    getElementById: id => id === 'ldi_import_file' ? fileInput : null,
    createElement: () => ({ style: {}, click() {} })
  };
  const sb = {
    console, Date, Math, JSON, Promise, Number, String, Object, Array, Blob: FakeBlob, File: FakeFile,
    navigator: nav,
    document,
    V: {},
    DB: {
      d: { set: dbSet, labels: labelsBefore },
      save() { calls.dbSave++; }
    },
    esc: s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    I: (name) => `[${name}]`,
    render() { calls.render++; },
    go(route) { calls.go.push(route); },
    printerConnect() { calls.printerConnect++; },
    Native: opts.native || { on: false },
    Thermal: opts.thermal || {},
    btState: opts.btState || (() => ({ k: 'none' })),
    toast(m) { calls.toast.push(String(m)); },
    openSheet(html) { calls.sheet.push(String(html)); },
    closeAll() {},
    mxPrompt: async (msg, def) => { calls.prompt.push({ msg, def }); return state.promptValue; },
    mxConfirm: async (msg, o) => { calls.confirm.push({ msg, opts: o }); return state.confirmValue; },
    Save: { blob(name, blob) { calls.downloads.push({ name, blob }); } },
    LD: {
      profileList() { return profiles.slice(); },
      profileSaveStore(a, id) {
        calls.persist.push({ names: (a || []).map(x => x.name), id: id || '' });
        store.printProfiles = (a || []).slice(0, 5);
        profiles.splice(0, profiles.length, ...store.printProfiles);
        if (id) store.printProfileId = id;
      }
    },
    LabelPrint: {
      profile: src => normProfile(src),
      wizard(T) { calls.wizard.push(T); },
      autoCalibrate(T) { calls.autoCalibrate.push(T); },
      testPrint(T) { calls.testPrint.push(T); },
      testLabel(w, h, T) { return Object.assign({}, T, { w, h, ruler: true }); },
      calKey: (w, h) => Number(w) + 'x' + Number(h),
      getCalStore: () => calStore,
      saveCalStore: o => { const copy = Object.assign({}, o); Object.keys(calStore).forEach(k => delete calStore[k]); Object.assign(calStore, copy); }
    }
  };
  sb.LP_LANGS = CP_LANGS; sb.LP_SENSORS = CP_SENSORS;
  sb.QSIZES = [[100,15],[100,12],[92,15],[92,12],[90,15],[90,12],[63,11],[50,50],[50,25],[38,25]];
  sb.globalThis = sb;
  const ctx = vm.createContext(sb);
  vm.runInContext(read('labeldiag.js'), ctx, { filename: 'labeldiag.js' });
  return { sb, calls, profiles, store, calStore, dbSet, labels: labelsBefore, setPrompt: v => { state.promptValue = v; }, setConfirm: v => { state.confirmValue = v; }, setShare: v => { state.share = v; }, setCanShare: v => { state.canShare = v; } };
}

function loadPrintIntegration(opts = {}) {
  const storage = new Map();
  const localStorage = {
    getItem: k => storage.has(k) ? storage.get(k) : null,
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: k => storage.delete(k)
  };
  const sent = [];
  let rendered = null;
  const sb = {
    console, Date, Math, JSON, Number, String, Object, Array, Promise, Uint8Array, TextEncoder,
    setTimeout, clearTimeout,
    localStorage, V: {},
    DB: {
      d: { set: Object.assign({ lpLang: 'escpos', lpDpi: 203, lpSpeed: 2, lpDensity: 8, lpPrintMode: 'dt', lpSensor: 'auto', lpPrintDir: 0, lpX: 0, lpY: 0, lpGap: 0, lpDelay: 250, lpCalW: 50, lpCalH: 25 }, opts.set || {}) },
      save() {}
    },
    toast() {},
    Thermal: { send: async bytes => { sent.push(bytes); } },
    printerOk: async () => true,
    printerReady: () => true,
    printerPrompt() {},
    printerSaveSaved() {},
    document: { createElement: () => ({ getContext: () => ({}), width: 0, height: 0 }) },
    LD: {
      sampleVars: () => ({}),
      vars: () => ({}),
      bitmap: async (label, vars, dpi) => { rendered = { w: label.w, h: label.h, dpi }; return {}; },
      bits: () => ({ W: 8, H: 8, rb: 1, d: new Uint8Array([255]) }),
      fitCv: cv => cv
    }
  };
  sb.globalThis = sb;
  const ctx = vm.createContext(sb);
  vm.runInContext(read('print.js'), ctx, { filename: 'print.js' });
  const LP = vm.runInContext('LabelPrint', ctx);
  return { sb, LP, storage, sent, rendered: () => rendered };
}

test('Label Diagnostic is a real route with Home Quick Access tile and cache v235', () => {
  const { sb } = loadDiag();
  assert.equal(typeof sb.V.labeldiag, 'function');
  const start = read('reports.js').indexOf('<div class="hd-sec">Quick Access</div>');
  const end = read('reports.js').indexOf('id="hdGraphCard"', start);
  assert.ok(start >= 0 && end > start);
  assert.match(read('reports.js').slice(start, end), /\$\{homeTile\('sliders','Label Diagnostic',"go\('labeldiag'\)"\)\}/);
  assert.match(read('index.html'), /<script src="labeldiag\.js\?v=235"><\/script>/);
  assert.match(read('sw.js'), /const V='235'/);
  assert.match(read('sw.js'), /'labeldiag\.js'/);
});

test('Connection status only reports Connected from a live link and never exposes RawBT', () => {
  let env = loadDiag({ set: { conn: 'browser' } });
  let html = env.sb.V.labeldiag();
  assert.match(html, /System print dialog/);
  assert.doesNotMatch(html, /<b>Connected<\/b>/);
  assert.doesNotMatch(html, /\bReady\b/i);

  env = loadDiag({ set: { conn: 'bt' }, thermal: { ch: null, dev: { gatt: { connected: false } } } });
  assert.match(env.sb.V.labeldiag(), /<b>Not connected<\/b>/);
  assert.doesNotMatch(env.sb.V.labeldiag(), /<b>Connected<\/b>/);

  env = loadDiag({ set: { conn: 'bt' }, thermal: { ch: {}, dev: { gatt: { connected: true } } } });
  assert.match(env.sb.V.labeldiag(), /<b>Connected<\/b>/);
  env = loadDiag({ set: { conn: 'usb' }, thermal: { usb: { opened: true } } });
  assert.match(env.sb.V.labeldiag(), /<b>Connected<\/b>/);

  env = loadDiag({ set: { conn: 'rawbt', pname: 'Old' } });
  html = env.sb.V.labeldiag();
  assert.doesNotMatch(html, /rawbt/i);
  assert.doesNotMatch(html, /<b>Connected<\/b>/);
  assert.doesNotMatch(read('labeldiag.js'), /rawbt/i);

  env = loadDiag({
    native: { on: true, printer: () => ({ name: 'BT Printer', type: 'bt' }) },
    btState: () => ({ k: 'warn' })
  });
  html = env.sb.V.labeldiag();
  assert.match(html, /Saved printer/);
  assert.doesNotMatch(html, /<b>Connected<\/b>/);
  env = loadDiag({
    native: { on: true, printer: () => ({ name: 'BT Printer', type: 'bt' }) },
    btState: () => ({ k: 'ok' })
  });
  assert.match(env.sb.V.labeldiag(), /<b>Connected<\/b>/);
});

test('Screen is compact: status row, preset selector, three tools, collapsible fields and one Save', () => {
  const { sb } = loadDiag();
  const html = sb.V.labeldiag();
  assert.match(html, /labeldiag-status/);
  assert.match(html, /class="btn b sm" onclick="printerConnect\(\)"/);
  assert.match(html, /4BARCODE 4B-2054TH/);
  assert.match(html, /4Barcode 4B-2054TH|4BARCODE 4B-2054TH/);
  assert.match(html, /<option value="tspl" selected>TSPL/);
  assert.match(html, /0\/5 saved/);
  assert.match(html, /<details class="set-adv labeldiag-settings"/);
  assert.match(html, /<summary>Label settings<\/summary>/);
  assert.match(html, /Alignment wizard/);
  assert.match(html, /Auto-calibrate/);
  assert.match(html, /Ruler label/);
  assert.doesNotMatch(html, /Current label profile/);
  assert.doesNotMatch(html, /\bchk\b/);
  assert.doesNotMatch(html, /[\u0900-\u097F]/);
  assert.doesNotMatch(html, /rawbt/i);

  const labels = ['Label size','Printer language','Width (mm)','Height (mm)','Gap (mm)','DPI','Print mode','Media sensor','Speed','Darkness','X offset (mm)','Y offset (mm)','Delay (ms)'];
  labels.forEach(l => assert.match(html, new RegExp(l.replace(/[()]/g, '\\$&'))));
  const fields = ['ldi_size','ldi_lang','ldi_w','ldi_h','ldi_gap','ldi_dpi','ldi_mode','ldi_sensor','ldi_speed','ldi_density','ldi_x','ldi_y','ldi_delay'];
  fields.forEach(id => assert.match(html, new RegExp('id="' + id + '"')));
  assert.match(html, /id="ldi_size"[\s\S]*100 × 15 mm/);
  assert.match(html, /value="custom"[^>]*>Custom size/);
  const saveButtons = [...html.matchAll(/<button\b[^>]*onclick="labelDiagSave\(\)"[^>]*>([\s\S]*?)<\/button>/g)];
  assert.equal(saveButtons.length, 1, 'single Save button');
  assert.match(saveButtons[0][1], /Save/);
  const handlers = [...html.matchAll(/onclick="([^"]+)"/g)].map(m => m[1]);
  assert.ok(handlers.every(h => h && !/^#|void\(/.test(h)), 'no dummy handlers');
  assert.ok(handlers.includes('labelDiagWizard()'));
  assert.ok(handlers.includes('labelDiagAutoCalibrate()'));
  assert.ok(handlers.includes('labelDiagRuler()'));
});

test('Edits stay in memory until Save and tools receive the selected values', () => {
  const { sb, calls, profiles, dbSet, labels } = loadDiag();
  sb.labelDiagSelect('builtin_4barcode_4b2054th');
  sb.labelDiagEdit('lpLang', 'zpl');
  sb.labelDiagEdit('lpDpi', '300');
  sb.labelDiagEdit('lpSpeed', '7');
  sb.labelDiagEdit('lpDensity', '12');
  sb.labelDiagEdit('lpSensor', 'black');
  sb.labelDiagEdit('lpCalW', '80');
  sb.labelDiagEdit('lpCalH', '40');
  sb.labelDiagEdit('lpGap', '2.5');
  sb.labelDiagEdit('lpX', '1.5');
  sb.labelDiagEdit('lpY', '-2');
  sb.labelDiagEdit('lpDelay', '400');

  // Nothing persisted just by editing.
  assert.equal(profiles.length, 0);
  assert.equal(calls.persist.length, 0);
  assert.equal(calls.dbSave, 0);
  assert.equal(dbSet.lpLang, 'tspl');
  assert.equal(dbSet.lpDpi, 203);

  sb.labelDiagWizard();
  sb.labelDiagAutoCalibrate();
  sb.labelDiagRuler();
  assert.equal(calls.wizard.length, 1);
  assert.equal(calls.autoCalibrate.length, 1);
  assert.equal(calls.testPrint.length, 1);
  for (const T of [calls.wizard[0], calls.autoCalibrate[0], calls.testPrint[0]]) {
    assert.equal(T.lpLang, 'zpl');
    assert.equal(T.lpDpi, 300);
    assert.equal(T.lpSpeed, 7);
    assert.equal(T.lpDensity, 12);
    assert.equal(T.lpSensor, 'black');
    assert.equal(T.w, 80);
    assert.equal(T.h, 40);
    assert.equal(T.lpCalW, 80);
    assert.equal(T.lpCalH, 40);
    assert.equal(T.lpGap, 2.5);
    assert.equal(T.lpX, 1.5);
    assert.equal(T.lpY, -2);
    assert.equal(T.lpDelay, 400);
    assert.equal(T.lpInline, true);
  }

  // Save persists normalized values to current settings once.
  sb.labelDiagSave();
  assert.equal(calls.dbSave, 1);
  assert.equal(dbSet.lpLang, 'zpl');
  assert.equal(dbSet.lpDpi, 300);
  assert.equal(dbSet.lpSpeed, 7);
  assert.equal(dbSet.lpDensity, 12);
  assert.equal(dbSet.lpCalW, 80);
  assert.equal(dbSet.lpCalH, 40);
  assert.equal(dbSet.lpX, 1.5);
  assert.equal(dbSet.lpY, -2);
  assert.equal(dbSet.lpGap, 2.5);
  assert.equal(dbSet.lpDelay, 400);
  assert.deepEqual(JSON.parse(JSON.stringify(labels)), [{ id: 'keep-label', name: 'Keep' }], 'label data untouched');
});

test('Presets support save as new, rename, delete, limit and count', async () => {
  const { sb, calls, profiles, setPrompt, setConfirm } = loadDiag();
  sb.labelDiagSelect('builtin_4barcode_4b2054th');
  sb.labelDiagEdit('lpSpeed', '5');

  setPrompt('Shop Printer');
  assert.equal(await sb.labelDiagSaveNew(), true);
  assert.equal(profiles.length, 1);
  assert.equal(profiles[0].name, 'Shop Printer');
  assert.equal(profiles[0].lpLang, 'tspl');
  assert.equal(profiles[0].lpSpeed, 5);
  assert.equal(calls.persist.at(-1).id, profiles[0].id);

  let html = sb.V.labeldiag();
  assert.match(html, /1\/5 saved/);
  assert.match(html, /Shop Printer/);
  assert.doesNotMatch(html, /<button[^>]*onclick="labelDiagRename\(\)"[^>]*disabled/);
  assert.doesNotMatch(html, /<button[^>]*onclick="labelDiagDelete\(\)"[^>]*disabled/);

  // Editing saved preset does not persist until Save.
  const before = JSON.stringify(profiles[0]);
  sb.labelDiagEdit('lpDensity', '15');
  assert.equal(JSON.stringify(profiles[0]), before);
  sb.labelDiagSave();
  assert.equal(profiles[0].lpDensity, 15);
  assert.equal(calls.persist.at(-1).id, profiles[0].id);

  setPrompt('Counter TSPL');
  assert.equal(await sb.labelDiagRename(), true);
  assert.equal(profiles[0].name, 'Counter TSPL');

  // Fill up to the existing limit of 5.
  for (let i = 2; i <= 5; i++) {
    setPrompt('Preset ' + i);
    sb.labelDiagSelect('builtin_4barcode_4b2054th');
    assert.equal(await sb.labelDiagSaveNew(), true);
  }
  assert.equal(profiles.length, 5);
  html = sb.V.labeldiag();
  assert.match(html, /5\/5 saved/);
  assert.match(html, /<button[^>]*onclick="labelDiagSaveNew\(\)"[^>]*disabled/);
  setPrompt('Overflow');
  assert.equal(await sb.labelDiagSaveNew(), false);
  assert.equal(profiles.length, 5);

  // Delete requires confirmation.
  const deletedId = profiles[0].id;
  sb.labelDiagSelect(deletedId);
  setConfirm(false);
  assert.equal(await sb.labelDiagDelete(), false);
  assert.equal(profiles.length, 5);
  setConfirm(true);
  assert.equal(await sb.labelDiagDelete(), true);
  assert.equal(profiles.length, 4);
  assert.equal(sb.labelDiagFind(deletedId), null);

  // Built-in cannot be renamed or deleted.
  sb.labelDiagSelect('builtin_4barcode_4b2054th');
  assert.equal(await sb.labelDiagRename(), false);
  assert.equal(await sb.labelDiagDelete(), false);
});

test('Built-in model name maps to TSPL and selected values flow through LabelPrint', async () => {
  const { LP, storage, sent, rendered } = loadPrintIntegration();
  assert.equal(LP.langFromName('4BARCODE 4B-2054TH'), 'tspl');
  assert.equal(LP.langFromName('4barcode 4b-2054th'), 'tspl');

  // A saved preset must not beat explicit selected inline values.
  storage.set('mx_studio_v1', JSON.stringify({
    printProfiles: [{ id: 'p_old', name: 'Old', lpLang: 'zpl', lpDpi: 203, lpSpeed: 2, lpDensity: 8, lpCalW: 50, lpCalH: 25 }]
  }));
  storage.set('mx_label_cal_v1', JSON.stringify({ '100x150': { x: 9, y: 9, gap: 9 } }));
  const selected = {
    profileId: 'p_old', lpInline: true,
    lpLang: 'tspl', lpDpi: 300, lpSpeed: 5, lpDensity: 12, lpPrintMode: 'tt',
    lpSensor: 'black', lpPrintDir: 0, lpX: 1.5, lpY: -2, lpGap: 4, lpDelay: 300,
    lpCalW: 100, lpCalH: 150, w: 100, h: 150, paper: 'black', gap: 4, mode: 'auto', dir: 0, tear: 'off', els: []
  };
  const p = LP.profile(selected);
  assert.equal(p.lpLang, 'tspl');
  assert.equal(p.lpDpi, 300);
  assert.equal(p.lpSpeed, 5);
  assert.equal(p.lpDensity, 12);
  assert.equal(p.lpCalW, 100);
  assert.equal(p.lpCalH, 150);
  assert.equal(LP.lang(selected), 'tspl');
  assert.deepEqual(JSON.parse(JSON.stringify(LP.cal(selected))), { x: 1.5, y: -2, gap: 4 });
  assert.match(Array.from(LP.calibrateBytes(selected), c => String.fromCharCode(c)).join(''), /GAPDETECT\r\nSIZE 100 mm,150 mm/);

  const ruler = LP.testLabel(100, 150, selected);
  assert.equal(ruler.w, 100);
  assert.equal(ruler.h, 150);
  assert.equal(ruler.lpDpi, 300);
  assert.equal(ruler.lpInline, true);
  assert.equal(ruler.lpLang, 'tspl');

  await LP.testPrint(selected);
  assert.equal(rendered().dpi, 300);
  assert.equal(sent.length, 1);
  const text = Array.from(sent[0], c => String.fromCharCode(c)).join('');
  assert.match(text, /SIZE 100 mm,150 mm/);
  assert.match(text, /SPEED 5/);
  assert.match(text, /DENSITY 12/);
  assert.match(text, /SET RIBBON ON/);
});

test('Share exports all preset settings + calibration as JSON with no account secrets', async () => {
  const env = loadDiag({ calStore: { '100x100': { x: 1.5, y: -1, gap: 2.5 } } });
  const { sb, calls, calStore } = env;
  sb.labelDiagSelect('builtin_4barcode_4b2054th');
  sb.labelDiagEdit('lpLang', 'tspl');
  sb.labelDiagEdit('lpDpi', '300');
  sb.labelDiagEdit('lpSpeed', '4');
  sb.labelDiagEdit('lpDensity', '10');
  sb.labelDiagEdit('lpGap', '2.5');

  assert.equal(await sb.labelDiagShare(), true);
  assert.equal(calls.shared.length, 1);
  const shared = calls.shared[0];
  assert.ok(Array.isArray(shared.files) && shared.files.length === 1);
  const file = shared.files[0];
  assert.match(file.name, /\.json$/);
  assert.equal(file.type, 'application/json');
  const data = JSON.parse(await file.text());
  assert.equal(data.kind, 'mexigo-label-preset');
  assert.equal(data.version, 1);
  assert.equal(data.preset.name, '4BARCODE 4B-2054TH');
  assert.equal(data.preset.settings.lpLang, 'tspl');
  assert.equal(data.preset.settings.lpDpi, 300);
  assert.equal(data.preset.settings.lpSpeed, 4);
  assert.equal(data.preset.settings.lpDensity, 10);
  assert.equal(data.preset.settings.lpCalW, 100);
  assert.equal(data.preset.settings.lpCalH, 100);
  assert.equal(data.preset.settings.lpGap, 2.5);
  assert.equal(data.calibration.key, '100x100');
  assert.equal(data.calibration.x, 1.5);
  assert.equal(data.calibration.y, -1);
  assert.equal(data.calibration.gap, 2.5);
  const raw = JSON.stringify(data);
  for (const secret of ['secret@upi', 'SECRET-TOKEN', 'owner@example.com', 'upiId', 'token', 'email', 'password', 'gstin', 'uid']) {
    assert.equal(raw.includes(secret), false, 'export must not contain ' + secret);
  }
  assert.deepEqual(Object.keys(data.preset.settings).sort(), CP_KEYS.slice().sort());
  assert.ok(calStore['100x100']);

  // Unsupported share falls back to a JSON download.
  env.setShare(false);
  assert.equal(await sb.labelDiagShare(), true);
  assert.equal(calls.downloads.length, 1);
  assert.match(calls.downloads[0].name, /\.json$/);
  const downloaded = JSON.parse(await calls.downloads[0].blob.text());
  assert.equal(downloaded.preset.name, '4BARCODE 4B-2054TH');
  assert.equal(downloaded.preset.settings.lpDpi, 300);

  // canShare false also falls back to download.
  env.setShare(undefined);
  env.setCanShare(false);
  sb.labelDiagShare.toString();
  // reload with a share function that rejects file sharing
  const env2 = loadDiag();
  env2.sb.navigator.share = async () => { throw new Error('no files'); };
  env2.sb.navigator.canShare = () => false;
  assert.equal(await env2.sb.labelDiagShare(), true);
  assert.equal(env2.calls.downloads.length, 1);
});

test('Import validates, previews, requires confirmation before overwrite and stores calibration', async () => {
  const env = loadDiag();
  const { sb, calls, profiles, calStore, setConfirm } = env;
  const exported = sb.labelDiagExportData();
  exported.preset.name = 'Imported Printer';
  exported.preset.settings.lpLang = 'tspl';
  exported.preset.settings.lpDpi = 300;
  exported.preset.settings.lpCalW = 100;
  exported.preset.settings.lpCalH = 150;
  exported.preset.settings.lpSpeed = 6;
  exported.preset.settings.lpDensity = 11;
  exported.calibration = { key: '100x150', x: 1.25, y: -0.5, gap: 2.5 };
  const json = JSON.stringify(exported);

  // Invalid inputs are rejected without opening preview or saving.
  assert.equal(sb.labelDiagImportText('{not json'), false);
  const bad = JSON.parse(json); bad.preset.settings.lpLang = 'unknown';
  assert.equal(sb.labelDiagImportText(JSON.stringify(bad)), false);
  const bad2 = JSON.parse(json); bad2.preset.settings.lpSpeed = 99;
  assert.equal(sb.labelDiagImportText(JSON.stringify(bad2)), false);
  assert.equal(calls.sheet.length, 0);
  assert.equal(profiles.length, 0);

  // Valid import shows a preview with all settings + calibration.
  assert.equal(sb.labelDiagImportText(json), true);
  assert.equal(calls.sheet.length, 1);
  const preview = calls.sheet[0];
  assert.match(preview, /Import preset preview/);
  assert.match(preview, /Imported Printer/);
  assert.match(preview, /Import preset/);
  assert.match(preview, /300 DPI/);
  assert.match(preview, /100 × 150 mm/);
  assert.match(preview, /X 1\.25/);
  assert.equal(profiles.length, 0, 'preview does not save');

  assert.equal(await sb.labelDiagImportApply(), true);
  assert.equal(profiles.length, 1);
  assert.equal(profiles[0].name, 'Imported Printer');
  assert.equal(profiles[0].lpLang, 'tspl');
  assert.equal(profiles[0].lpDpi, 300);
  assert.equal(profiles[0].lpSpeed, 6);
  assert.equal(profiles[0].lpX, 1.25);
  assert.equal(profiles[0].lpY, -0.5);
  assert.equal(profiles[0].lpGap, 2.5);
  assert.equal(calStore['100x150'].x, 1.25);
  assert.equal(calStore['100x150'].y, -0.5);
  assert.equal(calStore['100x150'].gap, 2.5);
  assert.match(sb.V.labeldiag(), /1\/5 saved/);
  assert.match(sb.V.labeldiag(), /Imported Printer/);

  // Importing the same preset must ask before overwrite; Cancel changes nothing.
  const changed = JSON.parse(json);
  changed.preset.name = 'Imported Printer';
  changed.preset.settings.lpSpeed = 9;
  changed.calibration = { x: 2, y: 1, gap: 3 };
  assert.equal(sb.labelDiagImportText(JSON.stringify(changed)), true);
  assert.match(calls.sheet.at(-1), /overwritten only after you confirm/);
  const before = JSON.stringify(profiles[0]);
  setConfirm(false);
  assert.equal(await sb.labelDiagImportApply(), false);
  assert.equal(JSON.stringify(profiles[0]), before);
  assert.equal(calls.confirm.length, 1);

  setConfirm(true);
  assert.equal(await sb.labelDiagImportApply(), true);
  assert.equal(profiles.length, 1, 'overwrite replaces instead of adding');
  assert.equal(profiles[0].lpSpeed, 9);
  assert.equal(profiles[0].lpX, 2);
  assert.equal(calls.confirm.length, 2);
  assert.match(calls.confirm.at(-1).opts.okText, /Overwrite/);

  // Full store blocks new imports but still allows confirmed overwrite.
  env.setPrompt('A'); sb.labelDiagSelect('builtin_4barcode_4b2054th'); await sb.labelDiagSaveNew();
  env.setPrompt('B'); sb.labelDiagSelect('builtin_4barcode_4b2054th'); await sb.labelDiagSaveNew();
  env.setPrompt('C'); sb.labelDiagSelect('builtin_4barcode_4b2054th'); await sb.labelDiagSaveNew();
  env.setPrompt('D'); sb.labelDiagSelect('builtin_4barcode_4b2054th'); await sb.labelDiagSaveNew();
  assert.equal(profiles.length, 5);
  const fresh = JSON.parse(json); fresh.preset.name = 'Sixth Printer'; fresh.preset.id = '';
  assert.equal(sb.labelDiagImportText(JSON.stringify(fresh)), true);
  assert.equal(await sb.labelDiagImportApply(), false);
  assert.equal(profiles.length, 5);
});

test('Import file reader handles a picked JSON file', async () => {
  const env = loadDiag();
  const json = JSON.stringify(env.sb.labelDiagExportData());
  const input = { files: [{ text: async () => json }], value: 'C:\\fakepath\\preset.json' };
  assert.equal(await env.sb.labelDiagImportFile(input), true);
  assert.equal(env.calls.sheet.length, 1);
  assert.equal(input.value, '');
});

test('Diagnostic CSS uses theme variables, responsive 360px layout and clears the bottom nav', () => {
  const css = read('pos.css');
  const block = css.slice(css.indexOf('/* Label Diagnostic:'), css.indexOf('/* ---- Account ---- */'));
  assert.ok(block.length > 0, 'diagnostic CSS block exists');
  assert.match(block, /\.set-page\.labeldiag-page\{padding-bottom:calc\(var\(--nav-h\) \+ var\(--mx-s3\) \+ env\(safe-area-inset-bottom,0px\)\)\}/);
  assert.match(block, /\.labeldiag-tools\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(block, /@media\(max-width:380px\)/);
  assert.doesNotMatch(block, /#[0-9a-f]{3,8}\b/i);
  assert.doesNotMatch(block, /\b(?:rgba?|hsla?)\(/i);
  assert.doesNotMatch(block, /\.chk\b/);
  const src = read('labeldiag.js');
  assert.doesNotMatch(src, /rawbt/i);
  assert.doesNotMatch(src, /\.chk\b/);
  assert.doesNotMatch(src, /[\u0900-\u097F]/);
  assert.match(src, /4BARCODE 4B-2054TH/);
  assert.match(read('print.js'), /\['4barcode','tspl'\]/);
  assert.match(read('print.js'), /\['4b-2054','tspl'\]/);
});

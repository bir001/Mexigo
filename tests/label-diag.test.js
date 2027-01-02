'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

const F_FIELDS = [
  ['speed', 'Speed', '3'], ['density', 'Density (0-15)', '8'], ['width', 'Width (mm)', '100'],
  ['height', 'Height (mm)', '15'], ['sensor', 'Media sensor', 'GAP'], ['gap', 'Gap (mm)', '3'],
  ['gapoff', 'Gap offset (mm)', '0'], ['ribbon', 'Ribbon', 'Keep'], ['dir', 'Direction', '0'],
  ['refx', 'Reference X (dots)', '0'], ['refy', 'Reference Y (dots)', '0'], ['offset', 'Offset (mm)', '0'],
  ['shift', 'Shift Y (dots)', '0'], ['shiftx', 'Shift X (dots)', '0'], ['post', 'Post-print action', 'TEAR'],
  ['head', 'Head-up sensor', 'Keep'], ['reprint', 'Reprint after error', 'Keep'],
  ['page', 'Code page', 'Keep'], ['country', 'Country code', 'Keep'], ['maxlen', 'Maximum length (mm)', '']
];
const F_DEFAULTS = Object.fromEntries(F_FIELDS.map(([id,,def]) => [id, def]));
const SELECT_OPTIONS = {
  sensor: ['GAP', 'BLINE', 'CONTINUOUS'],
  ribbon: ['Keep', 'ON', 'OFF'],
  dir: ['0', '1'],
  post: ['TEAR', 'PEEL', 'CUTTER', 'NONE'],
  head: ['Keep', 'ON', 'OFF'],
  reprint: ['Keep', 'ON', 'OFF'],
  page: ['Keep', '1252', '850', '437', 'UTF-8'],
  country: ['Keep', '001', '061', '044'],
  model: ['Gobbler XP-T451B', '4BARCODE 4B-2054TH', 'Xprinter XP-T451B', 'Xprinter XP-420B', 'Xprinter XP-460B', 'TSC TTP-244 Pro', 'TSC TE244', 'TSC DA210', 'Other TSPL printer', 'Zebra GK420t', 'Zebra GC420t', 'Zebra ZD220', 'Zebra ZD230', 'Other ZPL printer (203 dpi)']
};

function makeEl(id, opts = {}) {
  const allowed = opts.allowed;
  let value = opts.value === undefined ? '' : String(opts.value);
  const el = {
    id, tagName: opts.tagName || 'INPUT', hidden: !!opts.hidden,
    innerHTML: '', textContent: opts.textContent || '', style: {},
    dataset: opts.dataset || {},
    listeners: {},
    addEventListener(type, fn) { (this.listeners[type] = this.listeners[type] || []).push(fn); },
    querySelectorAll() { return []; }
  };
  if (opts.select) {
    el.tagName = 'SELECT';
    Object.defineProperty(el, 'value', {
      get() { return value; },
      set(x) { const s = String(x); value = allowed.includes(s) ? s : ''; }
    });
  } else {
    el.value = value;
  }
  if (opts.classList) el.classList = opts.classList;
  return el;
}

function liveThermal(mode, sent, name) {
  const t = {
    last: {}, dev: null, ch: null, usb: null, ep: null,
    send(bytes) { sent.push(Array.from(bytes)); return true; }
  };
  if (mode === 'bt') {
    t.dev = { name: name || 'Shop BLE printer', gatt: { connected: true } };
    t.ch = { writeValue() {} };
  } else if (mode === 'usb') {
    t.usb = { opened: true, productName: name || 'Shop USB printer' };
    t.ep = 1;
  }
  return t;
}

function liveNative(sent, name) {
  return {
    on: true, pst: { ok: true },
    printer() { return { name: name || 'Android printer', type: 'bt' }; },
    send(bytes) { sent.push(Array.from(bytes)); return Promise.resolve(); }
  };
}

function byteText(bytes) { return Buffer.from(bytes || []).toString('latin1'); }

function loadDiag(opts = {}) {
  const calls = {
    sent: [], toasts: [], alerts: [], shared: [], writes: [],
    enhanced: 0, synced: 0, hub: 0, status: 0, modelChanges: 0
  };
  const storage = new Map(Object.entries(opts.storage || {}));
  const localStorage = {
    getItem(k) { return storage.has(k) ? storage.get(k) : null; },
    setItem(k, val) { const s = String(val); storage.set(k, s); calls.writes.push([k, s]); },
    removeItem(k) { storage.delete(k); }
  };
  const values = Object.assign({}, F_DEFAULTS, opts.values || {});
  const elements = {};
  F_FIELDS.forEach(([id]) => {
    const select = Object.prototype.hasOwnProperty.call(SELECT_OPTIONS, id);
    elements[id] = makeEl(id, { select, allowed: SELECT_OPTIONS[id] || [], value: values[id], tagName: select ? 'SELECT' : 'INPUT' });
  });
  const modelValue = opts.model || '4BARCODE 4B-2054TH';
  elements.model = makeEl('model', { select: true, allowed: SELECT_OPTIONS.model, value: modelValue, tagName: 'SELECT' });
  elements.model.onchange = () => { calls.modelChanges++; };
  elements.dev = makeEl('dev', { value: opts.dev || '', tagName: 'SELECT' });
  elements.ldg_saved = makeEl('ldg_saved', { value: opts.savedProfileValue || '0', tagName: 'SELECT' });
  elements.code = makeEl('code', { tagName: 'TEXTAREA', value: '' });
  elements.cmd = makeEl('cmd', { tagName: 'TEXTAREA', value: '' });
  elements.msg = makeEl('msg', { tagName: 'SPAN', textContent: 'Not connected' });
  elements.dot = makeEl('dot', { tagName: 'SPAN' });
  elements.statusNote = makeEl('statusNote', { tagName: 'DIV', hidden: true, textContent: 'Status needs the Android app' });
  elements.size = makeEl('size', { tagName: 'SPAN' });
  elements.form = makeEl('form', { tagName: 'DIV' });

  const tabEls = [
    makeEl('stage', { hidden: false, dataset: { tab: 'home' } }),
    makeEl('sec_home', { hidden: false, dataset: { tab: 'home' } }),
    makeEl('sec_set', { hidden: true, dataset: { tab: 'set' } }),
    makeEl('sec_con', { hidden: true, dataset: { tab: 'con' } })
  ];
  const navButtons = ['home', 'set', 'con'].map(t => {
    const b = makeEl('nav_' + t, { tagName: 'BUTTON', dataset: { t } });
    const classes = new Set();
    b.classList = {
      toggle(name, on) { if (on) classes.add(name); else classes.delete(name); },
      contains(name) { return classes.has(name); }
    };
    return b;
  });
  const selectEls = [elements.model, elements.dev, elements.ldg_saved,
    ...F_FIELDS.filter(([id]) => Object.prototype.hasOwnProperty.call(SELECT_OPTIONS, id)).map(([id]) => elements[id])];
  selectEls.forEach(el => { el.__mxBtn = {}; });
  elements.ldg = makeEl('ldg', { tagName: 'DIV' });
  elements.ldg.querySelectorAll = sel => sel === '[data-tab]' ? tabEls : sel === '.ldg-tabs button' ? navButtons : sel === 'select' ? selectEls : [];

  const document = {
    getElementById(id) { return Object.prototype.hasOwnProperty.call(elements, id) ? elements[id] : null; },
    querySelectorAll() { return []; }
  };
  const sb = {
    console, Date, Math, JSON, Promise, Number, String, Object, Array, Buffer, Uint8Array,
    localStorage, document, V: {}, AFTER: {},
    setTimeout: fn => { fn(); return 0; }, clearTimeout() {},
    alert: m => { calls.alerts.push(String(m)); },
    toast: m => { calls.toasts.push(String(m)); },
    mxEnhanceSelects: () => { calls.enhanced++; return 0; },
    mxSelSync: () => { calls.synced++; },
    printerHub: () => { calls.hub++; }
  };
  if (opts.android) sb.Android = opts.android;
  if (opts.thermal) sb.Thermal = opts.thermal;
  if (opts.native) sb.Native = opts.native;
  if (opts.navigator !== null) sb.navigator = opts.navigator || { share(info) { calls.shared.push(info.text); return Promise.resolve(); } };
  sb.window = sb;
  sb.globalThis = sb;
  const ctx = vm.createContext(sb);
  vm.runInContext(read('labeldiag.js'), ctx, { filename: 'labeldiag.js' });
  return {
    sb, calls, storage, els: elements, tabEls, navButtons,
    set(id, val) { elements[id].value = String(val); }
  };
}

const TSPL_DEFAULT = [
  'SIZE 100 mm,15 mm', 'GAP 3 mm,0 mm', 'SPEED 3', 'DENSITY 8',
  'SET PEEL OFF', 'SET CUTTER OFF', 'SET TEAR ON', 'DIRECTION 0',
  'REFERENCE 0,0', 'OFFSET 0 mm', 'SHIFT 0,0'
].join('\r\n');

test('Route, cache version, preview, three-tab order and real themed buttons are present', () => {
  const env = loadDiag();
  const { sb } = env;
  assert.equal(typeof sb.V.labeldiag, 'function');
  assert.equal(typeof sb.AFTER.labeldiag, 'function');
  assert.match(read('index.html'), /<script src="labeldiag\.js\?v=238"><\/script>/);
  assert.match(read('sw.js'), /const V='238'/);
  assert.match(read('sw.js'), /'labeldiag\.js'/);
  assert.match(read('reports.js'), /\$\{homeTile\('sliders','Label Diagnostic',"go\('labeldiag'\)"\)\}/);
  const html = sb.V.labeldiag();
  assert.match(html, /<h1>Label Diagnostic<\/h1>/);
  assert.match(html, /<div id="state"><span id="dot"><\/span><span id="msg">Not connected<\/span><\/div>/);
  assert.match(html, />MEXIGO<\/text>/);
  assert.doesNotMatch(html, />VS<\/text>/);
  assert.match(html, /aria-label="Label preview"/);
  assert.match(html, /<span id="size">100 × 15 mm, gap 3 mm<\/span>/);
  assert.doesNotMatch(html, /id="web"/);
  assert.doesNotMatch(html, />Needs the Android app</);
  assert.equal((html.match(/Status needs the Android app/g) || []).length, 1);
  assert.match(html, /<div id="statusNote" class="ldg-note" hidden>Status needs the Android app<\/div>/);
  assert.doesNotMatch(html, /data-native/);
  assert.match(html, /<select id="model" aria-label="Printer model">/);
  assert.match(html, /<select id="dev" aria-label="Connection"><option value="">No printer connected<\/option><\/select>/);
  assert.doesNotMatch(html, /\.chk\b/);

  const nav = /<nav class="ldg-tabs seg"[\s\S]*?<\/nav>/.exec(html);
  assert.ok(nav, 'segmented bottom tab bar exists');
  const tabs = [...nav[0].matchAll(/<button type="button" data-t="([^"]+)"(?: class="([^"]*)")?>([^<]+)<\/button>/g)].map(m => [m[1], m[3]]);
  assert.deepEqual(tabs, [['home', 'Printer'], ['set', 'Settings'], ['con', 'Console']]);
  assert.match(nav[0], /data-t="home" class="on">Printer/);
  assert.match(nav[0], /class="ldg-tabs seg"/);

  const order = [
    'id="stage"', 'Printer model', 'id="model"', 'Connection', 'id="dev"',
    'onclick="connect()"', 'onclick="getStatus()"', 'id="statusNote"', 'Printer functions',
    'onclick="calibrate()"', 'onclick="testPage()"', 'onclick="feed()"', 'onclick="restart()"',
    '>Configuration<', 'id="form"', 'onclick="send(config())"', 'onclick="save()"',
    'Remote support', 'onclick="shareCfg()"', 'id="code"', 'onclick="importCfg()"',
    'Command tool', 'id="cmd"', 'onclick="run()"'
  ];
  let pos = -1;
  order.forEach(part => { const next = html.indexOf(part, pos + 1); assert.ok(next > pos, 'order: ' + part); pos = next; });
  ['Printer', 'Settings', 'Console', 'Connect', 'Get status', 'Calibrate sensor', 'Print test page',
    'Feed one label', 'Restart printer', 'Apply to printer', 'Save profile', 'Share my settings',
    'Import settings', 'Send command'].forEach(label => assert.ok(html.includes(label), label));

  for (const [fn, label] of [
    ['connect()', 'Connect'], ['getStatus()', 'Get status'], ['calibrate()', 'Calibrate sensor'],
    ['testPage()', 'Print test page'], ['feed()', 'Feed one label'], ['restart()', 'Restart printer'],
    ['send(config())', 'Apply to printer'], ['save()', 'Save profile'], ['shareCfg()', 'Share my settings'],
    ['importCfg()', 'Import settings'], ['run()', 'Send command']
  ]) {
    const re = new RegExp(`<button type="button" class="btn [^"]*" onclick="${fn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}">${label}<\\/button>`);
    assert.match(html, re, label + ' is a themed .btn button');
  }
  assert.doesNotMatch(html, /rawbt/i);
  assert.doesNotMatch(html, /Install the APK/i);
});

test('Every original model and Settings field/default is rendered in order with themed selects', () => {
  const { sb, calls, els } = loadDiag({ storage: { cfg3: JSON.stringify({ speed: '6', width: '80', sensor: 'BLINE', maxlen: '50' }) } });
  const html = sb.V.labeldiag();
  const models = [
    'Gobbler XP-T451B', '4BARCODE 4B-2054TH', 'Xprinter XP-T451B', 'Xprinter XP-420B', 'Xprinter XP-460B',
    'TSC TTP-244 Pro', 'TSC TE244', 'TSC DA210', 'Other TSPL printer',
    'Zebra GK420t', 'Zebra GC420t', 'Zebra ZD220', 'Zebra ZD230', 'Other ZPL printer (203 dpi)'
  ];
  let last = -1;
  models.forEach(m => { const at = html.indexOf('>' + m + '<'); assert.ok(at > last, 'model order: ' + m); last = at; });
  assert.match(html, /<optgroup label="TSPL">/);
  assert.match(html, /<optgroup label="ZPL">/);

  let fpos = -1;
  F_FIELDS.forEach(([id, label]) => {
    const labelAt = html.indexOf(`<label for="${id}">${label}</label>`);
    assert.ok(labelAt > fpos, 'field order: ' + label);
    fpos = labelAt;
    assert.match(html, new RegExp(`id="${id}"`));
  });
  assert.doesNotMatch(html, /data-native/);
  assert.match(html, /<div class="ldg-row"><label for="sensor">Media sensor<\/label><select id="sensor" aria-label="Media sensor">/);
  assert.match(html, /id="speed"[^>]*value="6"/);
  assert.match(html, /id="width"[^>]*value="80"/);
  assert.match(html, /id="maxlen"[^>]*value="50"/);
  assert.match(html, /<select id="sensor" aria-label="Media sensor"><option>GAP<\/option><option selected>BLINE<\/option><option>CONTINUOUS<\/option><\/select>/);
  assert.match(html, /<span id="size">80 × 15 mm, gap 3 mm<\/span>/);
  assert.match(html, /<option data-l="TSPL" selected>Gobbler XP-T451B<\/option>/);
  assert.ok(html.includes('<select id="post" aria-label="Post-print action"><option selected>TEAR</option><option>PEEL</option><option>CUTTER</option><option>NONE</option></select>'));
  const savedModel = loadDiag({ storage: { model: 'Zebra ZD230' } });
  assert.match(savedModel.sb.V.labeldiag(), /<option data-l="ZPL" selected>Zebra ZD230<\/option>/);
  assert.match(read('labeldiag.js'), /F=\[\['speed','Speed',3\],\['density','Density \(0-15\)',8\]/);
  assert.match(read('labeldiag.js'), /mxEnhanceSelects/);
  assert.equal(calls.enhanced, 0, 'enhancement happens in init');
  assert.ok(els);
});

test('Init applies saved values, never shows an empty connection, enhances selects and activates Printer', () => {
  const env = loadDiag({
    storage: { cfg3: JSON.stringify({ width: '60', gap: '2' }) },
    savedProfileValue: '0'
  });
  const { sb, els, tabEls, navButtons, calls, storage } = env;
  sb.AFTER.labeldiag();
  assert.equal(els.width.value, '60');
  assert.equal(els.gap.value, '2');
  assert.equal(els.size.textContent, '60 × 15 mm, gap 2 mm');
  assert.match(els.dev.innerHTML, /No printer connected/);
  assert.equal(els.statusNote.hidden, true);
  assert.equal(tabEls[0].hidden, false);
  assert.equal(tabEls[2].hidden, true);
  assert.equal(navButtons[0].classList.contains('on'), true);
  assert.equal(navButtons[1].classList.contains('on'), false);
  assert.ok(calls.enhanced >= 1, 'Mexigo select enhancer is called');
  sb.tab('set');
  assert.equal(tabEls[2].hidden, false);
  assert.equal(tabEls[0].hidden, true);
  assert.equal(navButtons[1].classList.contains('on'), true);
  assert.equal(typeof els.model.onchange, 'function');
  els.model.value = 'Zebra GC420t';
  els.model.onchange();
  assert.equal(storage.get('model'), 'Zebra GC420t');

  const liveSent = [];
  const liveEnv = loadDiag({ thermal: liveThermal('bt', liveSent, 'Counter Printer') });
  liveEnv.sb.AFTER.labeldiag();
  assert.match(liveEnv.els.dev.innerHTML, /Connected: Counter Printer/);
  assert.equal(liveEnv.els.msg.textContent, 'Connected');
  assert.equal(liveEnv.els.dot.style.background, 'var(--ok)');
});

test('TSPL configuration matches the original command lines and optional fields', () => {
  const env = loadDiag();
  assert.equal(env.sb.config(), TSPL_DEFAULT);

  env.set('sensor', 'BLINE');
  env.set('width', '100'); env.set('height', '50'); env.set('gap', '2'); env.set('gapoff', '1');
  env.set('speed', '6'); env.set('density', '12'); env.set('post', 'CUTTER');
  env.set('ribbon', 'ON'); env.set('head', 'OFF'); env.set('reprint', 'ON');
  env.set('page', '850'); env.set('country', '044'); env.set('maxlen', '120');
  env.set('dir', '1'); env.set('refx', '2'); env.set('refy', '3'); env.set('offset', '-1.5');
  env.set('shift', '4'); env.set('shiftx', '-2');
  assert.equal(env.sb.config(), [
    'SIZE 100 mm,50 mm', 'BLINE 2 mm,1 mm', 'SPEED 6', 'DENSITY 12',
    'SET PEEL OFF', 'SET CUTTER 1', 'SET TEAR OFF', 'DIRECTION 1',
    'REFERENCE 2,3', 'OFFSET -1.5 mm', 'SHIFT -2,4',
    'SET RIBBON ON', 'SET HEAD OFF', 'SET REPRINT ON', 'CODEPAGE 850', 'COUNTRY 044', 'LIMITFEED 120 mm'
  ].join('\r\n'));

  env.set('post', 'PEEL'); env.set('sensor', 'CONTINUOUS'); env.set('ribbon', 'Keep');
  env.set('maxlen', '');
  assert.match(env.sb.config(), /^SIZE 100 mm,50 mm\r\nGAP 0 mm,0 mm\r\nSPEED 6\r\nDENSITY 12\r\nSET PEEL ON\r\nSET CUTTER OFF\r\nSET TEAR OFF/);
  assert.doesNotMatch(env.sb.config(), /SET RIBBON|LIMITFEED/);
  assert.match(env.sb.config(), /SET CUTTER OFF/);
  env.set('page', 'Keep'); env.set('country', 'Keep');
  assert.doesNotMatch(env.sb.config(), /CODEPAGE|COUNTRY/);
});

test('ZPL configuration and TSPL/ZPL commands send original bytes over live BLE', () => {
  const sent = [];
  const env = loadDiag({ model: 'Zebra GK420t', thermal: liveThermal('bt', sent) });
  assert.equal(env.sb.zplConfig(), '^XA^PW800^LL120^MNY^PR3^JUS^XZ\r\n~SD16');
  env.set('width', '50.5'); env.set('height', '25.4'); env.set('sensor', 'BLINE'); env.set('ribbon', 'ON');
  env.set('speed', '5'); env.set('density', '20');
  assert.equal(env.sb.zplConfig(), '^XA^PW404^LL203^MNM^MTT^PR5^JUS^XZ\r\n~SD30');
  env.set('sensor', 'CONTINUOUS'); env.set('ribbon', 'OFF'); env.set('speed', ''); env.set('density', '-5');
  assert.equal(env.sb.zplConfig(), '^XA^PW404^LL203^MNN^MTD^PR3^JUS^XZ\r\n~SD00');
  env.set('density', '0'); env.set('speed', '0'); env.set('ribbon', 'Keep');
  assert.match(env.sb.zplConfig(), /\^MNN\^PR3\^JUS\^XZ\r\n~SD00$/);

  env.set('density', '8'); env.set('speed', '3'); env.set('sensor', 'GAP');
  env.sb.calibrate();
  assert.equal(byteText(sent.at(-1)), '^XA^PW404^LL203^MNY^PR3^JUS^XZ\r\n~SD16\r\n~JC\r\n');
  env.sb.feed();
  assert.equal(byteText(sent.at(-1)), '~PH\r\n');
  env.sb.testPage();
  assert.equal(byteText(sent.at(-1)), '~WC\r\n');
  env.sb.restart();
  assert.equal(byteText(sent.at(-1)), '~JR\r\n');
  assert.equal(env.calls.status, 0);

  const tsplSent = [];
  const tspl = loadDiag({ thermal: liveThermal('bt', tsplSent) });
  tspl.sb.testPage();
  assert.equal(byteText(tsplSent.at(-1)), 'SELFTEST\r\n');
  tspl.sb.restart();
  assert.deepEqual(tsplSent.at(-1), [0x1b, 0x21, 0x52, 0x0d, 0x0a]);
  tspl.sb.feed();
  assert.equal(byteText(tsplSent.at(-1)), TSPL_DEFAULT + '\r\nFORMFEED\r\n');
  tspl.sb.calibrate();
  assert.equal(byteText(tsplSent.at(-1)), TSPL_DEFAULT + '\r\nGAPDETECT\r\n');
  tspl.set('sensor', 'BLINE');
  tspl.sb.calibrate();
  assert.match(byteText(tsplSent.at(-1)), /\r\nBLINEDETECT\r\n$/);
  tspl.set('sensor', 'CONTINUOUS');
  const n = tsplSent.length;
  tspl.calls.alerts.length = 0;
  tspl.sb.calibrate();
  assert.equal(tsplSent.length, n);
  assert.deepEqual(tspl.calls.alerts, ['Continuous media needs no calibration']);
});

test('USB and Native live links use the existing transport; Connect opens Mexigo pairing flow', () => {
  const usbSent = [];
  const usb = loadDiag({ thermal: liveThermal('usb', usbSent, 'OTG Printer') });
  usb.sb.send('USB TEST');
  assert.equal(byteText(usbSent.at(-1)), 'USB TEST\r\n');

  const nativeSent = [];
  const native = loadDiag({ native: liveNative(nativeSent, 'Phone Printer') });
  native.sb.send('NATIVE TEST');
  assert.equal(byteText(nativeSent.at(-1)), 'NATIVE TEST\r\n');
  assert.match(native.sb.V.labeldiag(), /Connected: Phone Printer/);

  const env = loadDiag();
  assert.equal(env.sb.connect(), true);
  assert.equal(env.calls.hub, 1, 'Connect opens printerHub pairing flow');
  assert.deepEqual(env.calls.alerts, []);
  assert.deepEqual(env.calls.toasts, []);
});

test('Not connected shows one themed toast for every printer action and never fakes success', () => {
  const env = loadDiag();
  env.sb.AFTER.labeldiag();
  env.set('cmd', 'SELFTEST');
  const actions = [
    () => env.sb.calibrate(),
    () => env.sb.testPage(),
    () => env.sb.feed(),
    () => env.sb.restart(),
    () => env.sb.send(env.sb.config()),
    () => env.sb.run()
  ];
  for (const action of actions) {
    env.calls.toasts.length = 0;
    env.calls.alerts.length = 0;
    env.calls.sent.length = 0;
    action();
    assert.deepEqual(env.calls.toasts, ['Connect a printer first']);
    assert.deepEqual(env.calls.alerts, []);
    assert.deepEqual(env.calls.sent, []);
    assert.equal(env.els.msg.textContent, 'Not connected');
  }
  env.set('sensor', 'CONTINUOUS');
  env.calls.toasts.length = 0;
  env.calls.alerts.length = 0;
  env.sb.calibrate();
  assert.deepEqual(env.calls.toasts, ['Connect a printer first'], 'connection check happens before media no-op');
  assert.deepEqual(env.calls.alerts, []);
});

test('Get status shows one inline note in browser, never a fake status or alert', () => {
  const env = loadDiag();
  const html = env.sb.V.labeldiag();
  assert.equal((html.match(/Status needs the Android app/g) || []).length, 1);
  assert.equal(env.els.statusNote.hidden, true);
  env.sb.getStatus();
  assert.equal(env.els.statusNote.hidden, false);
  assert.equal(env.els.statusNote.textContent, 'Status needs the Android app');
  assert.equal(env.els.msg.textContent, 'Not connected');
  assert.equal(env.els.dot.style.background, undefined);
  assert.deepEqual(env.calls.alerts, []);
  assert.deepEqual(env.calls.toasts, []);
  env.sb.getStatus();
  assert.equal((env.sb.V.labeldiag().match(/Status needs the Android app/g) || []).length, 1);

  const zpl = loadDiag({ model: 'Zebra GK420t' });
  zpl.sb.getStatus();
  assert.equal(zpl.els.statusNote.hidden, false);
  assert.deepEqual(zpl.calls.alerts, []);

  const android = loadDiag({ android: { status() { android.calls.status++; } } });
  android.sb.getStatus();
  assert.equal(android.calls.status, 1);
  assert.equal(android.els.statusNote.hidden, true);

  const status = loadDiag();
  status.sb.onStatus(-1);
  assert.equal(status.els.msg.textContent, 'No status reply');
  assert.equal(status.els.dot.style.background, 'var(--bad)');
  status.sb.onStatus(0);
  assert.equal(status.els.msg.textContent, 'Ready');
  assert.equal(status.els.dot.style.background, 'var(--ok)');
  status.sb.onStatus(1);
  assert.equal(status.els.msg.textContent, 'Head open');
  assert.equal(status.els.dot.style.background, 'var(--gold)');
  status.sb.onStatus(255);
  assert.equal(status.els.msg.textContent, 'Head open, Paper jam, Out of paper, Out of ribbon, Paused, Printing, Error');
  status.sb.onStatus(32 | 128);
  assert.equal(status.els.msg.textContent, 'Printing, Error');
  status.sb.show('Connected');
  assert.equal(status.els.msg.textContent, 'Connected');
  assert.equal(status.els.dot.style.background, 'var(--mut)');
});

test('Send encodes CRLF-terminated Latin-1 bytes over live transport and console blocklists are enforced', () => {
  const sent = [];
  const env = loadDiag({ thermal: liveThermal('bt', sent) });
  env.sb.send('A🙂B');
  assert.equal(byteText(sent.at(-1)), 'AB\r\n');
  assert.deepEqual(sent.at(-1), [65, 66, 13, 10]);

  env.set('cmd', 'SELFTEST\nLINE2');
  env.sb.run();
  assert.equal(byteText(sent.at(-1)), 'SELFTEST\r\nLINE2\r\n');

  for (const bad of ['INITIALPRINTER', 'kill', '~!f', 'xINITIALPRINTERy']) {
    const n = sent.length;
    env.calls.alerts.length = 0;
    env.set('cmd', bad);
    env.sb.run();
    assert.equal(sent.length, n, bad + ' must not send');
    assert.deepEqual(env.calls.alerts, ['This command is blocked to protect printer settings']);
  }
  for (const zbad of ['^JUF', 'X^JUNY', '^juf']) {
    const n = sent.length;
    env.calls.alerts.length = 0;
    env.set('cmd', zbad);
    env.sb.run();
    assert.equal(sent.length, n, zbad + ' must not send');
    assert.deepEqual(env.calls.alerts, ['This command is blocked']);
  }
  const n = sent.length;
  env.set('cmd', 'JUF');
  env.sb.run();
  assert.equal(sent.length, n + 1, 'plain JUF is not the ZPL blocklist');
  env.set('cmd', '   ');
  const m = sent.length;
  env.calls.alerts.length = 0;
  env.sb.run();
  assert.equal(sent.length, m);
  assert.deepEqual(env.calls.alerts, []);
});

test('Save profile writes only cfg3 with all original fields', () => {
  const env = loadDiag({ storage: { mx_studio_v1: '{"keep":1}', mx_pos_v2: '{"keep":2}' } });
  env.set('speed', ' 5 '); env.set('width', '75'); env.set('maxlen', '90');
  env.sb.save();
  assert.deepEqual(env.calls.alerts, ['Profile saved']);
  const saved = JSON.parse(env.storage.get('cfg3'));
  assert.deepEqual(Object.keys(saved), F_FIELDS.map(x => x[0]));
  assert.equal(saved.speed, '5');
  assert.equal(saved.width, '75');
  assert.equal(saved.maxlen, '90');
  assert.equal(saved.sensor, 'GAP');
  assert.equal(env.storage.get('mx_studio_v1'), '{"keep":1}');
  assert.equal(env.storage.get('mx_pos_v2'), '{"keep":2}');
  assert.deepEqual(env.calls.writes.map(w => w[0]), ['cfg3']);
});

test('Share exports model plus every field; import validates, restores selects and updates caption/model', () => {
  const env = loadDiag({ model: 'Zebra ZD230', values: { speed: ' 4 ', page: 'UTF-8' } });
  env.sb.shareCfg();
  assert.equal(env.calls.shared.length, 1);
  const shared = JSON.parse(env.calls.shared[0]);
  assert.deepEqual(Object.keys(shared), ['model', ...F_FIELDS.map(x => x[0])]);
  assert.equal(shared.model, 'Zebra ZD230');
  assert.equal(shared.speed, '4');
  assert.equal(shared.page, 'UTF-8');
  assert.deepEqual(env.calls.alerts, []);
  assert.deepEqual(env.calls.toasts, []);

  const before = new Map(env.storage);
  env.set('code', JSON.stringify({
    model: 'Zebra GK420t', speed: 7, density: '9', width: '80', height: '25', gap: '2.5',
    sensor: 'bad-option?', ribbon: 'ON', post: 'NONE', head: 'ON', maxlen: '50', unknown: 'ignored'
  }));
  env.sb.importCfg();
  assert.equal(env.calls.modelChanges, 1);
  assert.equal(env.els.model.value, 'Zebra GK420t');
  assert.equal(env.els.speed.value, '7');
  assert.equal(env.els.density.value, '9');
  assert.equal(env.els.width.value, '80');
  assert.equal(env.els.height.value, '25');
  assert.equal(env.els.gap.value, '2.5');
  assert.equal(env.els.sensor.value, 'GAP', 'invalid select option rolls back');
  assert.equal(env.els.ribbon.value, 'ON');
  assert.equal(env.els.post.value, 'NONE');
  assert.equal(env.els.head.value, 'ON');
  assert.equal(env.els.maxlen.value, '50');
  assert.equal(env.els.size.textContent, '80 × 25 mm, gap 2.5 mm');
  assert.deepEqual(env.calls.alerts, ['Settings imported. Now tap Apply to printer.']);
  assert.deepEqual(env.storage, before, 'import does not write storage');
  assert.ok(env.calls.synced > 0, 'synced enhanced selects after import');

  env.set('code', '{not json');
  env.calls.alerts.length = 0;
  env.sb.importCfg();
  assert.deepEqual(env.calls.alerts, ['This code is not valid']);
  env.set('code', JSON.stringify({ speed: '5;DROP' }));
  env.calls.alerts.length = 0;
  env.els.speed.value = '3';
  env.sb.importCfg();
  assert.equal(env.els.speed.value, '3', 'disallowed characters are not applied');
  assert.deepEqual(env.calls.alerts, ['Settings imported. Now tap Apply to printer.']);
});

test('Saved profiles from the current screen appear in Settings and load read-only mapping', () => {
  const oldStore = JSON.stringify({
    cats: { keep: true }, printProfileId: 'p1',
    printProfiles: [
      { id: 'p1', name: 'Shop TSC', lpCalW: 100, lpCalH: 150, lpGap: 2.5, lpSensor: 'black', lpSpeed: 6, lpDensity: 20, lpPrintMode: 'tt', lpPrintDir: 180, lpX: 1.5, lpY: -3 },
      { id: 'p2', name: 'Counter Zebra', lpCalW: 50, lpCalH: 25, lpGap: 0, lpSensor: 'cont', lpSpeed: 2, lpDensity: 8, lpPrintMode: 'dt', lpPrintDir: 0, lpX: 0, lpY: 0 }
    ]
  });
  const env = loadDiag({ storage: { mx_studio_v1: oldStore, cfg3: JSON.stringify({ speed: '3' }) }, savedProfileValue: '0' });
  const html = env.sb.V.labeldiag();
  assert.match(html, /<section data-tab="set" class="ldg-saved" hidden><h2>Saved profiles<\/h2><select id="ldg_saved" aria-label="Saved profile">/);
  assert.match(html, /<option value="0">Shop TSC<\/option><option value="1">Counter Zebra<\/option>/);
  assert.match(html, /<button type="button" class="btn b" onclick="loadSavedProfile\(\)">Load profile<\/button>/);

  const writesBefore = env.calls.writes.length;
  assert.equal(env.sb.loadSavedProfile(), true);
  assert.equal(env.els.width.value, '100');
  assert.equal(env.els.height.value, '150');
  assert.equal(env.els.gap.value, '2.5');
  assert.equal(env.els.sensor.value, 'BLINE');
  assert.equal(env.els.speed.value, '6');
  assert.equal(env.els.density.value, '15');
  assert.equal(env.els.ribbon.value, 'ON');
  assert.equal(env.els.dir.value, '1');
  assert.equal(env.els.offset.value, '1.5');
  assert.equal(env.els.shift.value, '-3');
  assert.equal(env.els.size.textContent, '100 × 150 mm, gap 2.5 mm');

  env.els.ldg_saved.value = '1';
  assert.equal(env.sb.loadSavedProfile(), true);
  assert.equal(env.els.width.value, '50');
  assert.equal(env.els.height.value, '25');
  assert.equal(env.els.gap.value, '0');
  assert.equal(env.els.sensor.value, 'CONTINUOUS');
  assert.equal(env.els.ribbon.value, 'OFF');
  assert.equal(env.els.dir.value, '0');
  assert.equal(env.storage.get('mx_studio_v1'), oldStore, 'old store is read-only');
  assert.equal(env.calls.writes.length, writesBefore, 'loading never writes storage');

  const noOld = loadDiag();
  assert.doesNotMatch(noOld.sb.V.labeldiag(), /Saved profiles/);
});

test('CSS uses Mexigo buttons, segmented tabs, themed selects, theme vars and bottom-nav clearance', () => {
  const css = read('pos.css');
  const start = css.indexOf('/* Label Diagnostic:');
  const end = css.indexOf('/* ---- Account ---- */', start);
  assert.ok(start >= 0 && end > start, 'diagnostic CSS block exists');
  const block = css.slice(start, end);
  assert.match(block, /\.ldg\{/);
  assert.match(block, /\.ldg \.ldg-tabs\{[^}]*bottom:calc\(var\(--nav-h\) \+ 14px \+ env\(safe-area-inset-bottom,0px\)\)/);
  assert.match(block, /\.ldg\{[^}]*padding:0 0 calc\(var\(--nav-h\) \+ 84px \+ env\(safe-area-inset-bottom,0px\)\)/);
  assert.match(block, /\.ldg \.mx-select-btn/);
  assert.match(block, /\.ldg \.ldg-actions \.btn/);
  assert.match(block, /\.ldg \.ldg-tabs button/);
  assert.doesNotMatch(block, /\.ldg \.g>button/);
  assert.doesNotMatch(block, /\.ldg section>button/);
  assert.match(block, /'Plus Jakarta Sans'/);
  assert.match(block, /Sora/);
  assert.match(block, /var\(--b\)/);
  assert.doesNotMatch(block, /#[0-9a-f]{3,8}\b/i);
  assert.doesNotMatch(block, /\b(?:rgba?|hsla?)\(/i);
  assert.doesNotMatch(block, /\.chk\b/);
  assert.doesNotMatch(block, /\.labeldiag-/);

  const src = read('labeldiag.js');
  assert.match(src, /<text class="ldg-brand"[^>]*>MEXIGO<\/text>/);
  assert.doesNotMatch(src, />VS</);
  assert.match(src, /class="ldg-tabs seg"/);
  assert.match(src, /class="btn b"/);
  assert.match(src, /class="btn o"/);
  assert.match(src, /mxEnhanceSelects/);
  assert.doesNotMatch(src, /data-native/);
  assert.match(src, /Status needs the Android app/);
  assert.match(src, /n\.textContent='Status needs the Android app'/);
  assert.doesNotMatch(src, /notifyNeedsApp|Needs the Android app'\)|sayAlert\('Needs/);
  assert.doesNotMatch(src, /rawbt/i);
  assert.doesNotMatch(src, /\.chk\b/);
  assert.doesNotMatch(src, /Install the APK/i);
  assert.doesNotMatch(src, /LabelPrint|autoCalibrate|testPrint/);
  assert.doesNotMatch(src, /DB\.save\(/);
  assert.doesNotMatch(src, /mx_label_cal_v1|mx_label_forms_v1/);
  assert.match(src, /\/INITIALPRINTER\|KILL\|~!F\/i/);
  assert.ok(src.includes('/\\^JUF|\\^JUN/i'));
  assert.match(src, /MODELS=\{TSPL:\['Gobbler XP-T451B','4BARCODE 4B-2054TH'/);
  assert.match(src, /Thermal\.send\(/);
  assert.match(src, /Native\.send\(/);
  assert.match(src, /printerHub\(\)/);
  assert.match(src, /'Connect a printer first'/);
});

test('All versioned HTML assets and service worker use the bumped cache version', () => {
  const sw = read('sw.js');
  assert.match(sw, /const V='238'/);
  for (const f of ['index.html', 'admin.html', 'datamatrix-scan-test.html', 'label-samples.html']) {
    const vs = [...read(f).matchAll(/\?v=(\d+)/g)].map(x => x[1]);
    assert.ok(vs.length > 0, f + ' has versioned assets');
    assert.ok(vs.every(v => v === '238'), f + ' uses only v=238');
  }
});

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
  if (opts.options) el.options = opts.options;
  if (opts.selectedOptions) el.selectedOptions = opts.selectedOptions;
  return el;
}

function loadDiag(opts = {}) {
  const calls = { sent: [], alerts: [], shared: [], connect: [], status: 0, devices: 0, writes: [], modelChanges: 0 };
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
  elements.web = makeEl('web', { tagName: 'DIV', hidden: true });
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
  elements.ldg = makeEl('ldg', { tagName: 'DIV' });
  elements.ldg.querySelectorAll = sel => sel === '[data-tab]' ? tabEls : sel === '.ldg-tabs button' ? navButtons : [];

  const document = {
    getElementById(id) { return Object.prototype.hasOwnProperty.call(elements, id) ? elements[id] : null; },
    querySelectorAll() { return []; }
  };
  const callsForAndroid = {
    devices: () => { calls.devices++; return JSON.stringify(opts.devices || []); },
    connect: mac => { calls.connect.push(mac); },
    send: b64 => { calls.sent.push(b64); },
    status: () => { calls.status++; },
    share: text => { calls.shared.push(text); }
  };
  const android = opts.noAndroid ? undefined : (opts.android || callsForAndroid);
  const sb = {
    console, Date, Math, JSON, Promise, Number, String, Object, Array, Buffer,
    btoa: s => Buffer.from(String(s), 'latin1').toString('base64'),
    localStorage, document, V: {}, AFTER: {},
    setTimeout: fn => { fn(); return 0; }, clearTimeout() {},
    alert: m => { calls.alerts.push(String(m)); }
  };
  if (android) sb.Android = android;
  sb.window = sb;
  sb.globalThis = sb;
  const ctx = vm.createContext(sb);
  vm.runInContext(read('labeldiag.js'), ctx, { filename: 'labeldiag.js' });
  return {
    sb, calls, storage, els: elements, tabEls, navButtons,
    set(id, val) { elements[id].value = String(val); },
    decoded(index = -1) { const b = calls.sent.at(index); return b === undefined ? '' : Buffer.from(b, 'base64').toString('latin1'); },
    rawDecoded(index = -1) { const b = calls.sent.at(index); return b === undefined ? null : Buffer.from(b, 'base64'); }
  };
}

const TSPL_DEFAULT = [
  'SIZE 100 mm,15 mm', 'GAP 3 mm,0 mm', 'SPEED 3', 'DENSITY 8',
  'SET PEEL OFF', 'SET CUTTER OFF', 'SET TEAR ON', 'DIRECTION 0',
  'REFERENCE 0,0', 'OFFSET 0 mm', 'SHIFT 0,0'
].join('\r\n');

test('Route, cache version, preview and original three-tab order are present', () => {
  const { sb } = loadDiag({ noAndroid: true });
  assert.equal(typeof sb.V.labeldiag, 'function');
  assert.equal(typeof sb.AFTER.labeldiag, 'function');
  assert.match(read('index.html'), /<script src="labeldiag\.js\?v=236"><\/script>/);
  assert.match(read('sw.js'), /const V='236'/);
  assert.match(read('sw.js'), /'labeldiag\.js'/);
  assert.match(read('reports.js'), /\$\{homeTile\('sliders','Label Diagnostic',"go\('labeldiag'\)"\)\}/);
  const html = sb.V.labeldiag();
  assert.match(html, /<h1>Label Diagnostic<\/h1>/);
  assert.match(html, /<div id="state"><span id="dot"><\/span><span id="msg">Not connected<\/span><\/div>/);
  assert.match(html, /id="web">Needs the Android app<\/div>/);
  assert.match(html, />MEXIGO<\/text>/);
  assert.doesNotMatch(html, />VS<\/text>/);
  assert.match(html, /aria-label="Label preview"/);
  assert.match(html, /<span id="size">100 × 15 mm, gap 3 mm<\/span>/);
  const nav = /<nav class="ldg-tabs"[\s\S]*?<\/nav>/.exec(html);
  assert.ok(nav, 'tab nav exists');
  const tabs = [...nav[0].matchAll(/<button data-t="([^"]+)">([^<]+)<\/button>/g)].map(m => [m[1], m[2]]);
  assert.deepEqual(tabs, [['home', 'Printer'], ['set', 'Settings'], ['con', 'Console']]);
  const order = [
    'id="stage"', 'Printer model', 'id="model"', 'Connection', 'id="dev"',
    'onclick="connect()"', 'onclick="getStatus()"', 'Printer functions',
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
  assert.doesNotMatch(html, /rawbt/i);
  assert.doesNotMatch(html, /\.chk\b/);
  assert.doesNotMatch(html, /Install the APK/i);
});

test('Every original model and Settings field/default is rendered in the original order', () => {
  const { sb } = loadDiag({ storage: { cfg3: JSON.stringify({ speed: '6', width: '80', sensor: 'BLINE', maxlen: '50' }) } });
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
    const labelAt = html.indexOf('>' + label);
    assert.ok(labelAt > fpos, 'field order: ' + label);
    fpos = labelAt;
    assert.match(html, new RegExp('id="' + id + '"'));
  });
  assert.match(html, /<select id="sensor" data-native>/);
  assert.match(html, /<select id="model" data-native>/);
  assert.match(html, /id="speed"[^>]*value="6"/);
  assert.match(html, /id="width"[^>]*value="80"/);
  assert.match(html, /id="maxlen"[^>]*value="50"/);
  assert.match(html, /<select id="sensor" data-native><option>GAP<\/option><option selected>BLINE<\/option><option>CONTINUOUS<\/option><\/select>/);
  assert.match(html, /<span id="size">80 × 15 mm, gap 3 mm<\/span>/);
  assert.match(html, /<option data-l="TSPL" selected>Gobbler XP-T451B<\/option>/);
  assert.ok(html.includes('<select id="post" data-native><option selected>TEAR</option><option>PEEL</option><option>CUTTER</option><option>NONE</option></select>'));
  const savedModel = loadDiag({ storage: { model: 'Zebra ZD230' } });
  assert.match(savedModel.sb.V.labeldiag(), /<option data-l="ZPL" selected>Zebra ZD230<\/option>/);
  assert.match(read('labeldiag.js'), /F=\[\['speed','Speed',3\],\['density','Density \(0-15\)',8\]/);
});

test('Init applies saved values, loads devices, selects Printer and keeps tabs south of bottom nav', () => {
  const { sb, els, tabEls, navButtons, storage } = loadDiag({
    devices: [{ name: 'Zebra <BT>', mac: 'AA:BB' }],
    storage: { cfg3: JSON.stringify({ width: '60', gap: '2' }) },
    savedProfileValue: '0'
  });
  sb.AFTER.labeldiag();
  assert.equal(els.width.value, '60');
  assert.equal(els.gap.value, '2');
  assert.equal(els.size.textContent, '60 × 15 mm, gap 2 mm');
  assert.equal(els.dev.innerHTML, '<option value="AA:BB">Zebra BT></option>');
  assert.equal(els.web.hidden, true);
  assert.equal(tabEls[0].hidden, false);
  assert.equal(tabEls[2].hidden, true);
  assert.equal(navButtons[0].classList.contains('on'), true);
  assert.equal(navButtons[1].classList.contains('on'), false);
  sb.tab('set');
  assert.equal(tabEls[2].hidden, false);
  assert.equal(tabEls[0].hidden, true);
  assert.equal(navButtons[1].classList.contains('on'), true);
  assert.equal(typeof els.model.onchange, 'function');
  els.model.value = 'Zebra GC420t';
  els.model.onchange();
  assert.equal(storage.get('model'), 'Zebra GC420t');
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

test('ZPL configuration and TSPL/ZPL printer commands match the original branches', () => {
  const env = loadDiag({ model: 'Zebra GK420t' });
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
  assert.equal(env.decoded(), '^XA^PW404^LL203^MNY^PR3^JUS^XZ\r\n~SD16\r\n~JC\r\n');
  env.calls.sent.length = 0;
  env.sb.feed();
  assert.equal(env.decoded(), '~PH\r\n');
  env.calls.sent.length = 0;
  env.sb.testPage();
  assert.equal(env.decoded(), '~WC\r\n');
  env.calls.sent.length = 0;
  env.sb.restart();
  assert.equal(env.decoded(), '~JR\r\n');
  env.calls.alerts.length = 0;
  env.sb.getStatus();
  assert.deepEqual(env.calls.alerts, ['Live status is not available for ZPL printers yet']);
  assert.equal(env.calls.status, 0);

  const tspl = loadDiag();
  tspl.sb.getStatus();
  assert.equal(tspl.calls.status, 1);
  tspl.calls.sent.length = 0;
  tspl.sb.testPage();
  assert.equal(tspl.decoded(), 'SELFTEST\r\n');
  tspl.calls.sent.length = 0;
  tspl.sb.restart();
  assert.deepEqual(Array.from(tspl.rawDecoded()), [0x1b, 0x21, 0x52, 0x0d, 0x0a]);
  tspl.calls.sent.length = 0;
  tspl.sb.feed();
  assert.equal(tspl.decoded(), TSPL_DEFAULT + '\r\nFORMFEED\r\n');
  tspl.calls.sent.length = 0;
  tspl.sb.calibrate();
  assert.equal(tspl.decoded(), TSPL_DEFAULT + '\r\nGAPDETECT\r\n');
  tspl.set('sensor', 'BLINE'); tspl.calls.sent.length = 0;
  tspl.sb.calibrate();
  assert.match(tspl.decoded(), /\r\nBLINEDETECT\r\n$/);
  tspl.set('sensor', 'CONTINUOUS'); tspl.calls.sent.length = 0; tspl.calls.alerts.length = 0;
  tspl.sb.calibrate();
  assert.equal(tspl.calls.sent.length, 0);
  assert.deepEqual(tspl.calls.alerts, ['Continuous media needs no calibration']);
});

test('Send base64-encodes CRLF-terminated Latin-1 text and console blocklists are enforced', () => {
  const env = loadDiag();
  env.sb.send('A🙂B');
  assert.equal(env.decoded(), 'AB\r\n');
  assert.equal(env.calls.sent[0], Buffer.from('AB\r\n', 'latin1').toString('base64'));

  env.set('cmd', 'SELFTEST\nLINE2');
  env.sb.run();
  assert.equal(env.decoded(), 'SELFTEST\r\nLINE2\r\n');

  for (const bad of ['INITIALPRINTER', 'kill', '~!f', 'xINITIALPRINTERy']) {
    const n = env.calls.sent.length;
    env.calls.alerts.length = 0;
    env.set('cmd', bad);
    env.sb.run();
    assert.equal(env.calls.sent.length, n, bad + ' must not send');
    assert.deepEqual(env.calls.alerts, ['This command is blocked to protect printer settings']);
  }
  for (const zbad of ['^JUF', 'X^JUNY', '^juf']) {
    const n = env.calls.sent.length;
    env.calls.alerts.length = 0;
    env.set('cmd', zbad);
    env.sb.run();
    assert.equal(env.calls.sent.length, n, zbad + ' must not send');
    assert.deepEqual(env.calls.alerts, ['This command is blocked']);
  }
  const n = env.calls.sent.length;
  env.set('cmd', 'JUF');
  env.sb.run();
  assert.equal(env.calls.sent.length, n + 1, 'plain JUF is not the ZPL blocklist');
  env.set('cmd', '   ');
  const m = env.calls.sent.length;
  env.calls.alerts.length = 0;
  env.sb.run();
  assert.equal(env.calls.sent.length, m);
  assert.deepEqual(env.calls.alerts, []);
});

test('Status bits, show colors and global native callbacks use original bit mapping', () => {
  const env = loadDiag();
  assert.equal(typeof env.sb.show, 'function');
  assert.equal(typeof env.sb.onStatus, 'function');
  env.sb.onStatus(-1);
  assert.equal(env.els.msg.textContent, 'No status reply');
  assert.equal(env.els.dot.style.background, 'var(--bad)');
  env.sb.onStatus(0);
  assert.equal(env.els.msg.textContent, 'Ready');
  assert.equal(env.els.dot.style.background, 'var(--ok)');
  env.sb.onStatus(1);
  assert.equal(env.els.msg.textContent, 'Head open');
  assert.equal(env.els.dot.style.background, 'var(--gold)');
  env.sb.onStatus(255);
  assert.equal(env.els.msg.textContent, 'Head open, Paper jam, Out of paper, Out of ribbon, Paused, Printing, Error');
  env.sb.onStatus(32 | 128);
  assert.equal(env.els.msg.textContent, 'Printing, Error');
  env.sb.show('Connected');
  assert.equal(env.els.msg.textContent, 'Connected');
  assert.equal(env.els.dot.style.background, 'var(--mut)');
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

test('Share exports model plus every field; import validates, restores selects, updates caption and model', () => {
  const env = loadDiag({ model: 'Zebra ZD230', values: { speed: ' 4 ', page: 'UTF-8' } });
  env.sb.shareCfg();
  assert.equal(env.calls.shared.length, 1);
  const shared = JSON.parse(env.calls.shared[0]);
  assert.deepEqual(Object.keys(shared), ['model', ...F_FIELDS.map(x => x[0])]);
  assert.equal(shared.model, 'Zebra ZD230');
  assert.equal(shared.speed, '4');
  assert.equal(shared.page, 'UTF-8');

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

test('Browser mode always says Needs the Android app instead of faking status or doing nothing', () => {
  const env = loadDiag({ noAndroid: true });
  assert.equal(typeof env.sb.Android, 'object');
  assert.equal(env.sb.Android.devices(), '[]');
  assert.match(env.sb.V.labeldiag(), /id="web">Needs the Android app<\/div>/);
  assert.doesNotMatch(env.sb.V.labeldiag(), /<b>Connected<\/b>|>Ready</);

  for (const action of [
    () => env.sb.connect(),
    () => env.sb.getStatus(),
    () => { env.set('sensor', 'CONTINUOUS'); env.sb.calibrate(); },
    () => env.sb.testPage(),
    () => env.sb.feed(),
    () => env.sb.restart(),
    () => env.sb.shareCfg(),
    () => { env.set('cmd', 'SELFTEST'); env.sb.run(); }
  ]) {
    env.calls.alerts.length = 0;
    action();
    assert.ok(env.calls.alerts.includes('Needs the Android app'), 'browser action says Needs the Android app');
    assert.equal(env.els.msg.textContent, 'Needs the Android app');
  }
  env.calls.alerts.length = 0;
  env.set('code', JSON.stringify({ speed: '4' }));
  env.els.msg.textContent = 'Not connected';
  env.sb.importCfg();
  assert.equal(env.els.speed.value, '4', 'browser can still import settings');
  assert.equal(env.els.msg.textContent, 'Not connected', 'local import does not fake connection');
  assert.doesNotMatch(read('labeldiag.js'), /Install the APK|rawbt/i);
});

test('Native bridge contract is used when window.Android exists', () => {
  const env = loadDiag({ devices: [{ name: 'Printer', mac: '11:22:33' }] });
  assert.match(env.sb.V.labeldiag(), /<div id="web" hidden>Needs the Android app<\/div>/);
  env.sb.loadDevices();
  env.els.dev.value = '11:22:33';
  env.sb.connect();
  assert.deepEqual(env.calls.connect, ['11:22:33']);
  assert.equal(env.els.msg.textContent, 'Connecting...');
  env.sb.send('X');
  assert.equal(env.decoded(), 'X\r\n');
  env.sb.getStatus();
  assert.equal(env.calls.status, 1);
  env.sb.shareCfg();
  assert.equal(env.calls.shared.length, 1);
  env.sb.AFTER.labeldiag();
  assert.equal(env.els.web.hidden, true);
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
  assert.match(html, /<section data-tab="set" class="ldg-saved" hidden><h2>Saved profiles<\/h2>/);
  assert.match(html, /<option value="0">Shop TSC<\/option><option value="1">Counter Zebra<\/option>/);
  assert.match(html, /onclick="loadSavedProfile\(\)">Load profile<\/button>/);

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

test('CSS uses theme variables/fonts, keeps tool tabs clear of the bottom nav, and stays original-scoped', () => {
  const css = read('pos.css');
  const start = css.indexOf('/* Label Diagnostic:');
  const end = css.indexOf('/* ---- Account ---- */', start);
  assert.ok(start >= 0 && end > start, 'diagnostic CSS block exists');
  const block = css.slice(start, end);
  assert.match(block, /\.ldg\{/);
  assert.match(block, /\.ldg \.ldg-tabs\{[^}]*bottom:calc\(var\(--nav-h\) \+ 14px \+ env\(safe-area-inset-bottom,0px\)\)/);
  assert.match(block, /\.ldg\{[^}]*padding:0 0 calc\(var\(--nav-h\) \+ 84px \+ env\(safe-area-inset-bottom,0px\)\)/);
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
  assert.doesNotMatch(src, /rawbt/i);
  assert.doesNotMatch(src, /\.chk\b/);
  assert.doesNotMatch(src, /Install the APK/i);
  assert.doesNotMatch(src, /LabelPrint|autoCalibrate|testPrint|printerConnect|Thermal|Native\b/);
  assert.doesNotMatch(src, /mx_label_cal_v1|mx_pos_v2|mx_label_forms_v1|DB\.d/);
  assert.match(src, /\/INITIALPRINTER\|KILL\|~!F\/i/);
  assert.match(src, /\/\\\^JUF\|\\\^JUN\/i/);
  assert.match(src, /MODELS=\{TSPL:\['Gobbler XP-T451B','4BARCODE 4B-2054TH'/);
});

test('All versioned HTML assets and service worker use the bumped cache version', () => {
  const sw = read('sw.js');
  assert.match(sw, /const V='236'/);
  for (const f of ['index.html', 'admin.html', 'datamatrix-scan-test.html', 'label-samples.html']) {
    const vs = [...read(f).matchAll(/\?v=(\d+)/g)].map(x => x[1]);
    assert.ok(vs.length > 0, f + ' has versioned assets');
    assert.ok(vs.every(v => v === '236'), f + ' uses only v=236');
  }
});

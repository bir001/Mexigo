'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function loadDiag(opts = {}) {
  const calls = { printerConnect: 0, render: 0, go: [], wizard: 0, autoCalibrate: 0, testPrint: 0 };
  const profile = opts.profile || {
    lpLang: 'tspl', lpDpi: 203, lpSpeed: 2, lpDensity: 8, lpPrintMode: 'dt',
    lpSensor: 'auto', lpX: 0.5, lpY: -1, lpGap: 3, lpDelay: 250, lpCalW: 50, lpCalH: 25
  };
  const sb = {
    console, Date, Math, JSON, Promise, Number, String, Object, Array,
    V: {},
    DB: { d: { set: opts.set || {} }, save() { throw new Error('diagnostic must not save device data'); } },
    esc: s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    I: (name) => `[${name}]`,
    render() { calls.render++; },
    go(route) { calls.go.push(route); },
    printerConnect() { calls.printerConnect++; },
    Native: opts.native || { on: false },
    Thermal: opts.thermal || {},
    btState: opts.btState || (() => ({ k: 'none' })),
    LabelPrint: {
      profile: () => profile,
      wizard() { calls.wizard++; },
      autoCalibrate() { calls.autoCalibrate++; },
      testPrint() { calls.testPrint++; }
    }
  };
  sb.globalThis = sb;
  const ctx = vm.createContext(sb);
  vm.runInContext(read('labeldiag.js'), ctx, { filename: 'labeldiag.js' });
  return { sb, calls, profile };
}

test('Label Diagnostic is a real route with a Home Quick Access tile', () => {
  const { sb } = loadDiag();
  assert.equal(typeof sb.V.labeldiag, 'function');
  const start = read('reports.js').indexOf('<div class="hd-sec">Quick Access</div>');
  const end = read('reports.js').indexOf('id="hdGraphCard"', start);
  assert.ok(start >= 0 && end > start);
  assert.match(read('reports.js').slice(start, end), /\$\{homeTile\('sliders','Label Diagnostic',"go\('labeldiag'\)"\)\}/);
  assert.match(read('index.html'), /<script src="labeldiag\.js\?v=234"><\/script>/);
  assert.match(read('sw.js'), /'labeldiag\.js'/);
});

test('Connection status only reports Connected from a live link and never exposes RawBT', () => {
  // Browser system print dialog is not a live label-printer connection.
  let env = loadDiag({ set: { conn: 'browser', pname: 'XP-80' } });
  let html = env.sb.V.labeldiag();
  assert.match(html, /System print dialog/);
  assert.doesNotMatch(html, /<b>Connected<\/b>/);
  assert.doesNotMatch(html, /\bReady\b/i);

  // Saved Bluetooth printer with no live GATT link is not connected.
  env = loadDiag({ set: { conn: 'bt', pname: 'XP-80' }, thermal: { ch: null, dev: { gatt: { connected: false } } } });
  assert.match(env.sb.V.labeldiag(), /<b>Not connected<\/b>/);
  assert.doesNotMatch(env.sb.V.labeldiag(), /<b>Connected<\/b>/);

  // Live GATT link and open USB handle are real connections.
  env = loadDiag({ set: { conn: 'bt', pname: 'XP-80' }, thermal: { ch: {}, dev: { gatt: { connected: true } } } });
  assert.match(env.sb.V.labeldiag(), /<b>Connected<\/b>/);
  env = loadDiag({ set: { conn: 'usb', pname: 'USB Label' }, thermal: { usb: { opened: true } } });
  assert.match(env.sb.V.labeldiag(), /<b>Connected<\/b>/);

  // A legacy connection mode is never named or treated as connected in this tool.
  env = loadDiag({ set: { conn: 'rawbt', pname: 'Old' } });
  html = env.sb.V.labeldiag();
  assert.doesNotMatch(html, /rawbt/i);
  assert.doesNotMatch(html, /<b>Connected<\/b>/);
  assert.doesNotMatch(read('labeldiag.js'), /rawbt/i);

  // Native bridge status: saved but not connected stays distinct.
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

test('Profile is read-only and calibration/pairing actions reuse existing functions', () => {
  const { sb, calls } = loadDiag();
  const html = sb.V.labeldiag();
  assert.doesNotMatch(html, /<(?:input|select|textarea)\b/i, 'profile has no editable fields');
  assert.match(html, /TSPL/);
  assert.match(html, /203 DPI/);
  assert.match(html, /Speed 2 • Darkness 8/);
  assert.match(html, /X 0\.5 mm • Y -1 mm/);
  assert.match(html, /50 × 25 mm/);

  const handlers = [...html.matchAll(/onclick="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(handlers, [
    'printerConnect()',
    'render()',
    "go('settings/label')",
    'LabelPrint.wizard()',
    'LabelPrint.autoCalibrate()',
    'LabelPrint.testPrint()'
  ]);
  assert.ok(handlers.every(h => !/^$|#|void\(/.test(h)), 'no dummy button handlers');
  const buttons = [...html.matchAll(/<button\b[^>]*>/g)];
  assert.equal(buttons.length, handlers.length, 'every button is wired');
  assert.doesNotMatch(html, /\bchk\b/);

  // Exercise the mocked handlers to confirm the existing APIs are reused.
  vm.runInContext('printerConnect(); LabelPrint.wizard(); LabelPrint.autoCalibrate(); LabelPrint.testPrint(); go(\'settings/label\'); render();', sb);
  assert.deepEqual(calls, { printerConnect: 1, render: 1, go: ['settings/label'], wizard: 1, autoCalibrate: 1, testPrint: 1 });
});

test('Diagnostic CSS uses theme variables, 8-point spacing and clears the bottom nav', () => {
  const css = read('pos.css');
  const block = css.slice(css.indexOf('/* Label Diagnostic:'), css.indexOf('/* ---- Account ---- */'));
  assert.ok(block.length > 0, 'diagnostic CSS block exists');
  assert.match(block, /\.set-page\.labeldiag-page\{padding-bottom:calc\(var\(--nav-h\) \+ var\(--mx-s3\) \+ env\(safe-area-inset-bottom,0px\)\)\}/);
  assert.doesNotMatch(block, /#[0-9a-f]{3,8}\b/i);
  assert.doesNotMatch(block, /\b(?:rgba?|hsla?)\(/i);
  assert.doesNotMatch(block, /\.chk\b/);
});

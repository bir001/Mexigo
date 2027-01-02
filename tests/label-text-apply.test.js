'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function loadDesigner() {
  let sheetHtml = '';
  const noop = () => {};
  const doc = {
    addEventListener: noop,
    removeEventListener: noop,
    querySelector: () => null,
    querySelectorAll: () => [],
    getElementById: () => null,
    createElement: () => ({ style: {}, getContext: () => ({}), addEventListener: noop }),
    body: { classList: { add: noop, remove: noop, contains: () => false } },
    documentElement: { style: { setProperty: noop } }
  };
  const localStorage = { getItem: () => null, setItem: noop, removeItem: noop };
  const sb = {
    console, setTimeout: () => 0, clearTimeout: noop, setInterval: () => 0, clearInterval: noop,
    Date, Math, JSON, Promise, Map, Set, WeakMap,
    Uint8Array, Uint8ClampedArray, Float32Array, Float64Array, Uint32Array,
    TextEncoder, URL, Blob,
    document: doc,
    window: {
      document: doc, localStorage,
      addEventListener: noop, removeEventListener: noop,
      matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }),
      devicePixelRatio: 1
    },
    location: { hash: '#labels' },
    navigator: { onLine: false, userAgent: '' },
    localStorage,
    AFTER: {}, V: {},
    DB: { d: { set: { name: 'Mexigo' }, labels: [] }, save: noop },
    toast: noop, render: noop, closeAll: noop,
    openSheet: html => { sheetHtml = String(html); },
    uid: () => 'uid1',
    esc: s => String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    I: () => '', icon: () => '', $: () => null, confirm: () => true
  };
  sb.globalThis = sb;
  const src = ['js/label-codecs.js', 'js/label-fit.js', 'js/label-samples.js', 'barcode.js', 'labeldesign.js']
    .map(read).join('\n') + '\n;globalThis.__LD=LD;';
  const ctx = vm.createContext(sb);
  vm.runInContext(src, ctx, { filename: 'label-text-apply-test.js' });
  return { LD: sb.__LD, get sheetHtml() { return sheetHtml; } };
}

function textEl(id) {
  return { id, type: 'text', text: 'Hello', x: 4, y: 4, w: 30, h: 8, fs: 3 };
}

test('Text form wraps fields in the sticky-Apply shell with English Apply button', () => {
  const env = loadDesigner();
  const LD = env.LD;
  LD.T = { id: 'lbl1', w: 50, h: 25, els: [textEl('t1')] };
  LD.sel = ['t1'];
  LD.edit();
  const html = env.sheetHtml;

  assert.match(html, /^<h3>Text<\/h3><div class="ldtextform">/);
  assert.match(html, /<textarea id="f_text"[^>]*>Hello<\/textarea>/);
  assert.match(html, /id="f_fs"/);
  assert.match(html, /id="f_x"/);
  assert.match(html, /<div class="acts ldtextacts"><button class="btn b" onclick="LD\.apply\(\)">Apply<\/button><\/div><\/div>$/);
  assert.equal((html.match(/<div class="acts ldtextacts">/g) || []).length, 1);
  assert.ok(html.indexOf('id="f_text"') < html.indexOf('class="acts ldtextacts"'), 'fields come before the sticky Apply footer');
  assert.ok(html.indexOf('class="acts ldtextacts"') > html.indexOf('class="ldadv"'), 'rules/details stay above Apply');
  const footer = html.slice(html.indexOf('<div class="acts ldtextacts">'));
  assert.equal(footer.replace(/<[^>]*>/g, '').trim(), 'Apply', 'Apply footer visible text stays English');
  assert.doesNotMatch(footer, /[^\x00-\x7F]/, 'added Apply footer markup is ASCII/English');
});

test('Other generic edit() sheets such as Time keep the original scrollable acts markup', () => {
  const env = loadDesigner();
  const LD = env.LD;
  LD.T = {
    id: 'lbl1', w: 50, h: 25,
    els: [{ id: 'tm1', type: 'time', fmt: 'DD-MM-YYYY', x: 4, y: 4, w: 30, h: 8, fs: 3 }]
  };
  LD.sel = ['tm1'];
  LD.edit();
  const html = env.sheetHtml;

  assert.match(html, /^<h3>Time<\/h3>/);
  assert.doesNotMatch(html, /ldtextform|ldtextacts/);
  assert.match(html, /<div class="acts"><button class="btn b" onclick="LD\.apply\(\)">Apply<\/button><\/div>$/);
});

test('Text-form sticky CSS is scoped, safe-area aware, theme based and clears the last field', () => {
  const css = read('pos.css');
  const start = css.indexOf('/* Text form:');
  const end = css.indexOf('.lcard{', start);
  assert.ok(start >= 0 && end > start, 'text form CSS block exists');
  const block = css.slice(start, end);

  assert.match(block, /#sheet-body:has\(\.ldtextform\)\{scroll-padding-bottom:calc\(80px \+ env\(safe-area-inset-bottom,0px\)\)\}/);
  assert.match(block, /\.ldtextform input,\.ldtextform textarea,\.ldtextform select\{scroll-margin-bottom:calc\(80px \+ env\(safe-area-inset-bottom,0px\)\)\}/);
  assert.match(block, /\.ldtextform \.ldtextacts\{position:sticky;bottom:0;z-index:3;/);
  assert.match(block, /padding:10px 0 calc\(10px \+ env\(safe-area-inset-bottom,0px\)\)/);
  assert.match(block, /background:var\(--bg\)/);
  assert.match(block, /border-top:1px solid var\(--ln\)/);
  assert.match(block, /\.ldtextform \.ldtextacts \.btn\{[^}]*height:48px;min-height:48px/);
  assert.doesNotMatch(block, /position:fixed/, 'Apply stays inside the sheet instead of overlapping the bottom nav/viewport');
  assert.doesNotMatch(block, /\.chk\b/);
  assert.deepEqual(block.match(/#[0-9a-f]{3,8}\b/gi) || [], [], 'theme variables only, no hard-coded colors');
  assert.doesNotMatch(block, /\b(?:rgba?|hsla?)\(/i, 'theme variables only, no hard-coded colors');
  assert.ok(start < css.indexOf('BETA STEP 5: layered glass + ambient light'), 'text form CSS stays outside the Step 5 slice');

  // Base sheet geometry: mobile width fits 360px and --vh follows the keyboard-shrunk viewport.
  assert.match(read('style.css'), /#sheet\{[^}]*max-width:560px/);
  assert.match(css, /#sheet\{[^}]*max-height:calc\(var\(--vh,100dvh\) - 6px\)!important/);
  assert.match(css, /#sheet-body\{flex:1 1 auto;min-height:0;overflow-y:auto/);
  assert.match(css, /body\.kb \.chk,body\.kb nav,body\.kb #inst\{display:none!important\}/);
});

test('Keyboard viewport resize keeps the focused Text-form field in view', () => {
  const boot = read('boot.js');
  assert.match(boot, /const keepTextFocus=\(\)=>\{[^\n]*closest\('\.ldtextform'\)/);
  assert.match(boot, /scrollIntoView\(\{block:'center',behavior:'smooth'\}\)/);
  assert.match(boot, /const vv=window\.visualViewport,setVh=\(\)=>\{[^\n]*keepTextFocus\(\)\}/);
  assert.match(boot, /vv&&vv\.addEventListener\('resize',setVh\)/);
  assert.match(boot, /classList\.add\('kb'\)/);

  // Inline double-tap editor CSS remains separate from the sticky sheet footer.
  const css = read('pos.css');
  assert.match(css, /\/\* ===== Inline text editor ===== \*\/[\s\S]*?\.ldte\{[^}]*max-width:calc\(100vw - 16px\)/);
});

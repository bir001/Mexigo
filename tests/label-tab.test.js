'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function loadLabelsView() {
  const noop = () => {};
  const el = { innerHTML: '', style: {}, classList: { add: noop, remove: noop, toggle: noop, contains: () => false } };
  const doc = {
    addEventListener: noop, removeEventListener: noop, querySelector: () => null,
    querySelectorAll: () => [], createElement: () => ({ style: {}, getContext: () => ({}) }),
    getElementById: () => null, body: el, head: el, documentElement: el, readyState: 'complete'
  };
  const sb = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    Date, Math, JSON, Promise, Map, Set, WeakMap,
    Uint8Array, Uint8ClampedArray, Float32Array, Float64Array, Uint32Array, TextEncoder, URL, Blob,
    location: { hash: '#labels' }, navigator: { onLine: false, userAgent: '' },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    sessionStorage: { getItem: () => null, setItem: noop },
    document: doc,
    window: { addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop }), devicePixelRatio: 1 },
    AFTER: {}, DB: { d: { set: { name: 'Mexigo' }, labels: [], prods: [] }, save: noop },
    toast: noop, render: noop, closeAll: noop, openSheet: noop,
    uid: () => 'uid', esc: s => String(s), I: () => '', $: () => null, confirm: () => true, V: {}
  };
  sb.window.document = doc;
  sb.window.localStorage = sb.localStorage;
  sb.globalThis = sb;
  const ctx = vm.createContext(sb);
  const src = ['js/label-codecs.js', 'js/label-fit.js', 'js/label-samples.js', 'barcode.js', 'labeldesign.js']
    .map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
  vm.runInContext(src, ctx, { filename: 'label-tab-view.js' });
  return { sb, LD: sb.LD, V: sb.V };
}

test('Labels landing has one stock-label tile in the shared tile grid and no duplicate printer button', () => {
  const { sb } = loadLabelsView();
  const html = sb.V.labels();

  assert.doesNotMatch(html, /\bldbt\b/, 'local printer button beside the title must be removed');
  assert.doesNotMatch(html, /Printer status/, 'only the global header printer button remains');
  assert.doesNotMatch(read('labeldesign.js'), /\bldbt\b/);

  const tiles = html.match(/<div class="ldtiles">([\s\S]*?)<\/div>/);
  assert.ok(tiles, 'shared tile grid must render');
  assert.match(tiles[1], /onclick="Label\.open\(\)"[\s\S]*?<span>Item stock labels<\/span>/);
  for (const name of ['Templates', 'Quick Labels', 'Label Inventory', 'Auto', 'Print image', 'Print log']) {
    assert.match(tiles[1], new RegExp('<span>' + name + '</span>'), name + ' stays in the tile grid');
  }
  assert.equal((html.match(/Item stock labels/g) || []).length, 1, 'old wide card must be removed');
  assert.doesNotMatch(html, /Quick barcode \/ QR labels for your items/);
  assert.ok(html.indexOf('Item stock labels') < html.indexOf('My labels'), 'tiles stay above saved labels');
});

test('Home Quick Access includes Stock Labels opening the item stock label screen', () => {
  const src = read('reports.js');
  const start = src.indexOf('<div class="hd-sec">Quick Access</div>');
  assert.ok(start >= 0, 'Quick Access section must exist');
  const end = src.indexOf('id="hdGraphCard"', start);
  assert.ok(end > start, 'Quick Access ends before the graph card');
  const quick = src.slice(start, end);
  assert.match(quick, /\$\{homeTile\('tag','Stock Labels',"Label\.open\(\)"\)\}/);
});

test('Label tab cleanup keeps shared tile CSS and removes only the old local printer styles', () => {
  const css = read('pos.css');
  assert.match(css, /\.ldtiles\{display:grid;grid-template-columns:repeat\(4,minmax\(0,1fr\)\);gap:8px;margin-top:8px\}/);
  assert.match(css, /\.ldtiles button\{[^}]*height:64px;min-height:64px;[^}]*border:1\.5px solid var\(--ln\);border-radius:14px;background:var\(--sf\);color:var\(--ink\)/);
  assert.doesNotMatch(css, /\.ldbt\b|\.lddot\b/);
});

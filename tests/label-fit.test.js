'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Fit = require('../js/label-fit.js');
const Samples = require('../js/label-samples.js');

const CODE = '001234567897';
const ROOT = path.join(__dirname, '..');
const close = (a, b, eps) => Math.abs(a - b) <= (eps === undefined ? 1e-6 : eps);

function charRatio(ch) {
  const cp = ch.codePointAt(0);
  if (cp > 126) return 0.72;
  if (ch === ' ') return 0.32;
  if ('.liI!:;|,\''.indexOf(ch) >= 0) return 0.3;
  if ('ftrj'.indexOf(ch) >= 0) return 0.4;
  if ('mwMW@%#'.indexOf(ch) >= 0) return 0.88;
  if (ch >= '0' && ch <= '9') return 0.62;
  if (ch >= 'A' && ch <= 'Z') return 0.68;
  if (ch >= 'a' && ch <= 'z') return 0.56;
  return 0.68;
}

// Minimal software canvas so the real labeldesign.js renderer can run in plain Node.
function createMockCanvas() {
  let w = 0, h = 0, buf = new Uint8ClampedArray(0);
  function reset() {
    buf = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < buf.length; i += 4) {
      buf[i] = buf[i + 1] = buf[i + 2] = 255;
      buf[i + 3] = 255;
    }
  }
  function white(style) {
    const s = String(style || '').toLowerCase().replace(/\s+/g, '');
    return s === '#fff' || s === '#ffffff' || s === 'white' || s === 'rgb(255,255,255)';
  }
  function rect(x0, y0, x1, y1, isWhite) {
    if (x1 < x0) { const t = x0; x0 = x1; x1 = t; }
    if (y1 < y0) { const t = y0; y0 = y1; y1 = t; }
    const X0 = Math.max(0, Math.floor(x0)), X1 = Math.min(w, Math.ceil(x1));
    const Y0 = Math.max(0, Math.floor(y0)), Y1 = Math.min(h, Math.ceil(y1));
    const v = isWhite ? 255 : 0;
    for (let y = Y0; y < Y1; y++) {
      for (let x = X0; x < X1; x++) {
        const i = (y * w + x) * 4;
        buf[i] = buf[i + 1] = buf[i + 2] = v;
        buf[i + 3] = 255;
      }
    }
  }
  const ctx = {
    fillStyle: '#000', strokeStyle: '#000', font: '10px sans-serif',
    textAlign: 'left', textBaseline: 'alphabetic', globalAlpha: 1,
    lineWidth: 1, lineCap: 'butt', lineJoin: 'miter', imageSmoothingEnabled: true,
    _m: [1, 0, 0, 1, 0, 0], _stack: [],
    save() { this._stack.push(this._m.slice()); },
    restore() { if (this._stack.length) this._m = this._stack.pop(); },
    setTransform(a, b, c, d, e, f) { this._m = [a, b, c, d, e, f]; },
    translate(x, y) {
      const m = this._m;
      m[4] += m[0] * x + m[2] * y;
      m[5] += m[1] * x + m[3] * y;
    },
    scale(x, y) {
      const m = this._m;
      m[0] *= x; m[1] *= x; m[2] *= y; m[3] *= y;
    },
    rotate(a) {
      const m = this._m, co = Math.cos(a), si = Math.sin(a);
      const a0 = m[0], b0 = m[1], c0 = m[2], d0 = m[3];
      m[0] = a0 * co + c0 * si; m[1] = b0 * co + d0 * si;
      m[2] = -a0 * si + c0 * co; m[3] = -b0 * si + d0 * co;
    },
    apply(x, y) {
      const m = this._m;
      return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
    },
    fillRect(x, y, rw, rh) {
      const pts = [this.apply(x, y), this.apply(x + rw, y), this.apply(x, y + rh), this.apply(x + rw, y + rh)];
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      rect(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), white(this.fillStyle));
    },
    strokeRect() {},
    clearRect(x, y, rw, rh) { rect(x, y, x + rw, y + rh, true); },
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arcTo() {}, rect() {},
    ellipse() {}, fill() {}, stroke() {}, clip() {}, setLineDash() {},
    measureText(text) {
      const mt = /(\d+(?:\.\d+)?)px/.exec(this.font || '');
      const fsPx = mt ? +mt[1] : 10;
      let ratio = 0;
      for (const ch of String(text == null ? '' : text)) ratio += charRatio(ch);
      return { width: ratio * fsPx };
    },
    fillText(text, x, y) {
      const mt = /(\d+(?:\.\d+)?)px/.exec(this.font || '');
      const fsPx = mt ? +mt[1] : 10;
      const tw = this.measureText(text).width;
      let tx = x;
      if (this.textAlign === 'center') tx -= tw / 2;
      else if (this.textAlign === 'right') tx -= tw;
      const pts = [
        this.apply(tx, y), this.apply(tx + tw, y),
        this.apply(tx, y + fsPx * 0.72), this.apply(tx + tw, y + fsPx * 0.72)
      ];
      const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
      rect(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), white(this.fillStyle));
    },
    drawImage(src, sx, sy, ssw, ssh, dx, dy, dw, dh) {
      if (!src || !src._buf || !src._pw || !src._ph) return;
      let SX = 0, SY = 0, SW = src._pw, SH = src._ph, DX = 0, DY = 0, DW = w, DH = h;
      if (arguments.length === 3) { DX = sx; DY = sy; }
      else if (arguments.length === 5) { DX = sx; DY = sy; DW = ssw; DH = ssh; }
      else if (arguments.length === 9) { SX = sx; SY = sy; SW = ssw; SH = ssh; DX = dx; DY = dy; DW = dw; DH = dh; }
      else return;
      const sBuf = src._buf, sW = src._pw, sH = src._ph;
      const x0 = Math.floor(DX), y0 = Math.floor(DY);
      const x1 = Math.min(w, Math.ceil(DX + DW)), y1 = Math.min(h, Math.ceil(DY + DH));
      for (let yy = Math.max(0, y0); yy < y1; yy++) {
        const v = Math.floor((yy - DY + 0.5) / DH * SH) + SY;
        if (v < 0 || v >= sH) continue;
        for (let xx = Math.max(0, x0); xx < x1; xx++) {
          const u = Math.floor((xx - DX + 0.5) / DW * SW) + SX;
          if (u < 0 || u >= sW) continue;
          const si = (v * sW + u) * 4, di = (yy * w + xx) * 4;
          if (si + 3 < sBuf.length && di + 3 < buf.length) {
            buf[di] = sBuf[si]; buf[di + 1] = sBuf[si + 1]; buf[di + 2] = sBuf[si + 2]; buf[di + 3] = sBuf[si + 3];
          }
        }
      }
    },
    getImageData(x, y, sw, sh) {
      const data = new Uint8ClampedArray(sw * sh * 4);
      for (let yy = 0; yy < sh; yy++) {
        for (let xx = 0; xx < sw; xx++) {
          const sx = x + xx, sy = y + yy;
          if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
          const si = (sy * w + sx) * 4, di = (yy * sw + xx) * 4;
          data[di] = buf[si]; data[di + 1] = buf[si + 1]; data[di + 2] = buf[si + 2]; data[di + 3] = buf[si + 3];
        }
      }
      return { width: sw, height: sh, data };
    },
    putImageData(im, dx, dy) {
      if (!im || !im.data) return;
      for (let yy = 0; yy < im.height; yy++) {
        for (let xx = 0; xx < im.width; xx++) {
          const sx = dx + xx, sy = dy + yy;
          if (sx < 0 || sy < 0 || sx >= w || sy >= h) continue;
          const si = (yy * im.width + xx) * 4, di = (sy * w + sx) * 4;
          buf[di] = im.data[si]; buf[di + 1] = im.data[si + 1]; buf[di + 2] = im.data[si + 2]; buf[di + 3] = im.data[si + 3];
        }
      }
    },
    createImageData(sw, sh) { return { width: sw, height: sh, data: new Uint8ClampedArray(sw * sh * 4) }; }
  };
  const canvas = { getContext: () => ctx, toDataURL: () => 'data:image/png;base64,', style: {} };
  Object.defineProperties(canvas, {
    width: { get: () => w, set: v => { w = Math.max(0, Math.round(+v || 0)); reset(); } },
    height: { get: () => h, set: v => { h = Math.max(0, Math.round(+v || 0)); reset(); } },
    _buf: { get: () => buf },
    _pw: { get: () => w },
    _ph: { get: () => h }
  });
  return canvas;
}

function loadRenderer() {
  const noop = () => {};
  let uidSeq = 0;
  const el = {
    addEventListener: noop, removeEventListener: noop, style: {},
    classList: { add: noop, remove: noop, toggle: noop },
    querySelector: () => null, querySelectorAll: () => [], appendChild: noop,
    getContext: () => null, dataset: {}, setAttribute: noop, getAttribute: () => null
  };
  const doc = {
    addEventListener: noop, removeEventListener: noop, querySelector: () => null,
    querySelectorAll: () => [], createElement: tag => tag === 'canvas' ? createMockCanvas() : Object.assign({}, el),
    getElementById: () => null, body: el, head: el, documentElement: el, readyState: 'complete'
  };
  const sb = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    Date, Math, JSON, Promise, Map, Set, WeakMap,
    Uint8Array, Uint8ClampedArray, Float32Array, Float64Array, Uint32Array,
    TextEncoder, URL, Blob,
    location: { hash: '' }, navigator: { onLine: false, userAgent: '' },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    sessionStorage: { getItem: () => null, setItem: noop },
    document: doc,
    window: { addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop }), devicePixelRatio: 1 },
    AFTER: {}, DB: { d: { set: {}, labels: [] }, save: noop },
    toast: noop, render: noop, closeAll: noop, openSheet: noop,
    uid: () => 'uid' + (++uidSeq),
    esc: s => String(s), I: () => '', icon: () => '', $: () => null, confirm: () => true, V: {}
  };
  sb.window.document = doc;
  sb.window.localStorage = sb.localStorage;
  sb.globalThis = sb;
  vm.createContext(sb);
  const src = fs.readFileSync(path.join(ROOT, 'js/label-codecs.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(ROOT, 'js/label-fit.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(ROOT, 'js/label-samples.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(ROOT, 'barcode.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(ROOT, 'labeldesign.js'), 'utf8') +
    '\n;globalThis.__LD=LD;globalThis.__Barcode=Barcode;';
  vm.runInContext(src, sb, { filename: 'renderer-bundle.js' });
  return { LD: sb.__LD, Barcode: sb.__Barcode };
}

const RENDER = loadRenderer();

// Interactive DOM harness for tests that click the actual Auto-Generate button.
function loadInteractionRenderer(sharedStorage) {
  const noop = () => {};
  let uidSeq = 0;
  const elements = new Map();
  const buttons = [];
  let context = null;
  const storageMap = sharedStorage || new Map();
  const localStorage = {
    getItem: k => storageMap.has(k) ? storageMap.get(k) : null,
    setItem: (k, v) => { storageMap.set(k, String(v)); },
    removeItem: k => { storageMap.delete(k); },
    clear: () => { storageMap.clear(); }
  };
  const decode = s => String(s || '').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  function mkEl(id) {
    const node = {
      id: id || '', value: '', _html: '', _onclick: '', textContent: '',
      style: {}, dataset: {},
      classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
      addEventListener: noop, removeEventListener: noop, appendChild: noop,
      getContext: () => null, setAttribute: noop, getAttribute: () => null,
      click() { if (this._onclick) vm.runInContext(this._onclick, context, { filename: 'labeldesign-click.js' }); },
      querySelector: () => null,
      querySelectorAll: sel => sel === '.acard' ? node._cards : []
    };
    Object.defineProperty(node, 'innerHTML', {
      get: () => node._html,
      set: v => {
        node._html = String(v);
        node._cards = (node._html.match(/<div class="acard"/g) || []).map((x, i) => ({ className: 'acard', index: i }));
        node._canvases = [...node._html.matchAll(/<canvas id="([^"]+)"/g)].map(m => m[1]);
        node._cardButtons = [];
        for (const m of node._html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
          const onclick = decode((/\bonclick="([^"]*)"/.exec(m[1]) || [])[1] || '');
          const text = decode(m[2].replace(/<[^>]*>/g, '')).trim();
          const pick = /LD\.autoPick\((\d+),\s*(\d+)\)/.exec(onclick);
          if (!pick) continue;
          const b = mkEl('');
          b._onclick = onclick;
          b.textContent = text;
          b.cardIndex = +pick[1];
          b.action = +pick[2] ? 'print' : 'use';
          node._cardButtons.push(b);
        }
        for (const id of node._canvases) {
          if (!elements.has(id)) {
            const cv = createMockCanvas();
            cv.id = id;
            elements.set(id, cv);
          }
        }
      }
    });
    node._cards = [];
    node._canvases = [];
    node._cardButtons = [];
    if (id) elements.set(id, node);
    return node;
  }
  const grid = mkEl('agGrid');
  const el = mkEl('');
  let sheetHtml = '';
  const doc = {
    addEventListener: noop, removeEventListener: noop,
    createElement: tag => tag === 'canvas' ? createMockCanvas() : Object.assign({}, el),
    querySelector: sel => sel.startsWith('#') ? (elements.get(sel.slice(1)) || null) : null,
    querySelectorAll: sel => sel === 'button' ? buttons : [],
    getElementById: id => elements.get(id) || null,
    body: el, head: el, documentElement: el, readyState: 'complete'
  };
  function openSheet(html) {
    sheetHtml = String(html);
    const body = mkEl('sheet-body');
    body.innerHTML = html;
    for (const m of html.matchAll(/<input\b([^>]*)>/g)) {
      const attrs = m[1], id = (/\bid="([^"]+)"/.exec(attrs) || [])[1];
      const val = (/\bvalue="([^"]*)"/.exec(attrs) || [])[1];
      if (id) {
        const node = mkEl(id);
        node.value = decode(val || '');
        node.checked = /\bchecked\b/.test(attrs);
      }
    }
    for (const m of html.matchAll(/<select\b([^>]*)>([\s\S]*?)<\/select>/g)) {
      const id = (/\bid="([^"]+)"/.exec(m[1]) || [])[1];
      const opts = [...m[2].matchAll(/<option\b([^>]*)>/g)];
      const pick = opts.find(o => /\bselected\b/.test(o[1])) || opts[0];
      const val = pick ? (/\bvalue="([^"]*)"/.exec(pick[1]) || [])[1] : '';
      if (id) mkEl(id).value = decode(val || '');
    }
    buttons.length = 0;
    for (const m of html.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
      const b = mkEl('');
      b._onclick = decode((/\bonclick="([^"]*)"/.exec(m[1]) || [])[1] || '');
      b.textContent = decode(m[2].replace(/<[^>]*>/g, '')).trim();
      buttons.push(b);
    }
  }
  const sb = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    Date, Math, JSON, Promise, Map, Set, WeakMap,
    Uint8Array, Uint8ClampedArray, Float32Array, Float64Array, Uint32Array,
    TextEncoder, URL, Blob,
    location: { hash: '#labels' }, navigator: { onLine: false, userAgent: '' },
    localStorage: localStorage,
    sessionStorage: { getItem: () => null, setItem: noop },
    document: doc,
    window: { addEventListener: noop, removeEventListener: noop, matchMedia: () => ({ matches: false, addEventListener: noop }), devicePixelRatio: 1 },
    AFTER: {},
    DB: { d: { set: { name: 'Mexigo' }, labels: [{ id: 'saved-old', name: 'Old saved label', w: 90, h: 12, els: [] }] }, save: noop },
    toast: noop, render: noop, closeAll: noop, openSheet,
    uid: () => 'uid' + (++uidSeq),
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    I: () => '', icon: () => '', $: doc.querySelector, confirm: () => true, V: {}
  };
  sb.window.document = doc;
  sb.window.localStorage = sb.localStorage;
  sb.globalThis = sb;
  context = vm.createContext(sb);
  const src = fs.readFileSync(path.join(ROOT, 'js/label-codecs.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(ROOT, 'js/label-fit.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(ROOT, 'js/label-samples.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(ROOT, 'barcode.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(ROOT, 'labeldesign.js'), 'utf8') +
    '\n;globalThis.__LD=LD;globalThis.__Barcode=Barcode;';
  vm.runInContext(src, context, { filename: 'interactive-labeldesign.js' });
  return {
    LD: sb.__LD, Barcode: sb.__Barcode, Samples: sb.MX_LABEL_SAMPLES, DB: sb.DB, doc, grid, buttons,
    localStorage: localStorage, storageMap: storageMap,
    get sheetHtml() { return sheetHtml; },
    input: id => elements.get(id),
    clickGenerate() {
      const b = buttons.find(x => /Generate 25 designs/.test(x.textContent));
      assert.ok(b, 'Generate 25 designs button must be rendered');
      b.click();
    },
    cardButton(index, action) {
      const b = (grid._cardButtons || []).find(x => x.cardIndex === index && x.action === action);
      assert.ok(b, 'card ' + index + ' ' + action + ' button must be rendered');
      return b;
    }
  };
}

function sampleFields(extra) {
  return Object.assign({
    shopName: 'Mexigo Jewellers',
    item: 'Gold Ring',
    material: 'Gold',
    purity: '22K 916',
    huid: 'AB12CD',
    grossWeight: '8.420 g',
    netWeight: '7.950 g',
    price: 'Rs 42,500',
    code: CODE
  }, extra || {});
}

function fit50(overrides) {
  return Fit.fitLayout(Object.assign({
    size: [50, 25],
    fields: sampleFields(),
    required: ['shopName', 'item', 'purity', 'codeText'],
    symbology: 'barcode',
    code: CODE
  }, overrides || {}));
}

function types(issues) {
  return [...new Set((issues || []).map(i => i.type))];
}

function cloneLabel(label) {
  return JSON.parse(JSON.stringify(label));
}

// VM-created renderer objects have a different realm prototype; normalize before deep comparison.
function plain(v) {
  return JSON.parse(JSON.stringify(v));
}

test('printedWidths reports 203 dpi Code 128 and QR widths including quiet zones', () => {
  const w203 = Fit.printedWidths({ dpi: 203, code: CODE });
  assert.equal(w203.dpi, 203);
  assert.equal(w203.code128.ok, true);
  assert.equal(w203.code128.value, CODE);
  assert.equal(w203.code128.mode, 'C');
  assert.equal(w203.code128.symbolModules, 101);
  assert.equal(w203.code128.quietModulesEach, 10);
  assert.equal(w203.code128.totalModules, 121);
  assert.equal(w203.code128.minDotsPerModule, 2);
  assert.equal(w203.code128.preferredDotsPerModule, 3);
  assert.equal(w203.code128.minWidthDots, 242);
  assert.equal(w203.code128.preferredWidthDots, 363);
  assert.ok(close(w203.code128.minModuleMm, 2 * 25.4 / 203));
  assert.ok(close(w203.code128.preferredModuleMm, 3 * 25.4 / 203));
  assert.ok(close(w203.code128.minWidthMm, 242 * 25.4 / 203));
  assert.ok(close(w203.code128.preferredWidthMm, 363 * 25.4 / 203));
  assert.ok(close(w203.code128.minWidthMm, 30.2798029557, 1e-6));
  assert.ok(close(w203.code128.preferredWidthMm, 45.4197044335, 1e-6));
  assert.ok(close(w203.code128.minQuietZoneEachMm, 20 * 25.4 / 203));

  assert.equal(w203.qr.ok, true);
  assert.equal(w203.qr.ec, 'M');
  assert.equal(w203.qr.version, 1);
  assert.equal(w203.qr.bytes, 12);
  assert.equal(w203.qr.modulesPerSide, 21);
  assert.equal(w203.qr.quietModulesEach, 4);
  assert.equal(w203.qr.totalModulesPerSide, 29);
  assert.equal(w203.qr.moduleDots, 3);
  assert.equal(w203.qr.sideDots, 87);
  assert.ok(close(w203.qr.moduleMm, 3 * 25.4 / 203));
  assert.ok(close(w203.qr.sideMm, 87 * 25.4 / 203));
  assert.ok(close(w203.qr.sideMm, 10.8857142857, 1e-6));
  assert.ok(close(w203.qr.quietZoneEachMm, 12 * 25.4 / 203));

  assert.equal(w203.datamatrix.ok, true);
  assert.equal(w203.datamatrix.format, 'datamatrix');
  assert.equal(w203.datamatrix.value, '001234567897');
  assert.equal(w203.datamatrix.modulesPerSide, 14);
  assert.equal(w203.datamatrix.symbolModules, 14);
  assert.equal(w203.datamatrix.quietModulesEach, 1);
  assert.equal(w203.datamatrix.totalModulesPerSide, 16);
  assert.equal(w203.datamatrix.totalModules, 16);
  assert.equal(w203.datamatrix.minDotsPerModule, 2);
  assert.equal(w203.datamatrix.preferredDotsPerModule, 3);
  assert.equal(w203.datamatrix.minSideDots, 32);
  assert.equal(w203.datamatrix.preferredSideDots, 48);
  assert.equal(w203.datamatrix.moduleDots, 3);
  assert.equal(w203.datamatrix.sideDots, 48);
  assert.equal(w203.datamatrix.widthMm, w203.datamatrix.heightMm);
  assert.ok(close(w203.datamatrix.minModuleMm, 2 * 25.4 / 203));
  assert.ok(close(w203.datamatrix.preferredModuleMm, 3 * 25.4 / 203));
  assert.ok(close(w203.datamatrix.minSideMm, 32 * 25.4 / 203));
  assert.ok(close(w203.datamatrix.preferredSideMm, 48 * 25.4 / 203));
  assert.ok(close(w203.datamatrix.sideMm, 48 * 25.4 / 203));
  assert.ok(close(w203.datamatrix.sideMm, 6.0059113300, 1e-6));
  assert.ok(close(w203.datamatrix.minQuietZoneEachMm, 1 * 2 * 25.4 / 203));
  assert.ok(close(w203.datamatrix.preferredQuietZoneEachMm, 1 * 3 * 25.4 / 203));

  const w300 = Fit.printedWidths({ dpi: 300, code: CODE });
  assert.equal(w300.code128.minDotsPerModule, 3);
  assert.equal(w300.code128.preferredDotsPerModule, 4);
  assert.equal(w300.code128.preferredWidthDots, 484);
  assert.ok(close(w300.code128.preferredWidthMm, 484 * 25.4 / 300));
  assert.equal(w300.qr.moduleDots, 4);
  assert.equal(w300.qr.sideDots, 116);
  assert.ok(close(w300.qr.sideMm, 116 * 25.4 / 300));
  assert.equal(w300.datamatrix.minDotsPerModule, 3);
  assert.equal(w300.datamatrix.preferredDotsPerModule, 4);
  assert.equal(w300.datamatrix.minSideDots, 48);
  assert.equal(w300.datamatrix.preferredSideDots, 64);
  assert.ok(close(w300.datamatrix.preferredSideMm, 64 * 25.4 / 300));
});

test('tagCapabilities reports which of the 10 stock sizes hold each code at 203 dpi', () => {
  const cap = Fit.tagCapabilities({ dpi: 203 });
  assert.equal(cap.ok, true);
  assert.equal(cap.dpi, 203);
  assert.equal(cap.tags.length, Fit.TAG_SIZES.length);
  assert.deepEqual(cap.tags.map(t => t.tag), [
    '100x15', '100x12', '92x15', '92x12', '90x15', '90x12', '63x11', '50x50', '50x25', '38x25'
  ]);
  const byTag = {};
  cap.tags.forEach(t => { byTag[t.tag] = t; });

  assert.deepEqual(cap.code128.fitsTags, ['50x50', '50x25', '38x25']);
  assert.deepEqual(cap.code128.preferredTags, ['50x50', '50x25']);
  assert.deepEqual(cap.qr.fitsTags, ['100x15', '92x15', '90x15', '50x50', '50x25', '38x25']);

  for (const tag of ['100x12', '92x12', '90x12', '63x11']) {
    assert.equal(byTag[tag].code128.fits, false, tag + ' barcode must not fit');
    assert.equal(byTag[tag].qr.fits, false, tag + ' QR must not fit');
    assert.ok(byTag[tag].code128.reason);
    assert.ok(byTag[tag].qr.reason);
  }
  for (const tag of ['100x15', '92x15', '90x15']) {
    assert.equal(byTag[tag].code128.fits, false, tag + ' barcode must not fit');
    assert.equal(byTag[tag].qr.fits, true, tag + ' QR must fit');
    assert.equal(byTag[tag].qr.fits && byTag[tag].qr.moduleDots, 3);
    assert.equal(byTag[tag].printable.region, 'front');
    assert.ok(close(byTag[tag].printable.w, 25.9, 1e-9));
    assert.ok(close(byTag[tag].printable.h, 13.4, 1e-9));
  }
  assert.equal(byTag['63x11'].printable.region, 'front');
  assert.ok(close(byTag['63x11'].printable.w, 17.4, 1e-9));
  assert.ok(close(byTag['63x11'].printable.h, 9.4, 1e-9));

  assert.equal(byTag['50x50'].code128.level, 'preferred');
  assert.equal(byTag['50x25'].code128.level, 'preferred');
  assert.equal(byTag['38x25'].code128.level, 'hard-floor');
  assert.equal(byTag['38x25'].code128.moduleTier, 'floor');
  assert.equal(byTag['38x25'].code128.moduleDots, 2);
  assert.ok(close(byTag['38x25'].code128.widthMm, 121 * 2 * 25.4 / 203));
  assert.equal(byTag['50x25'].code128.moduleDots, 3);
  assert.equal(byTag['50x25'].printable.w, 48.4);
  assert.equal(byTag['50x25'].printable.h, 23.4);
  for (const tag of ['50x50', '50x25', '38x25']) {
    assert.equal(byTag[tag].qr.fits, true, tag + ' QR must fit');
    assert.ok(close(byTag[tag].qr.widthMm, 87 * 25.4 / 203));
  }

  const allTags = cap.tags.map(t => t.tag);
  assert.equal(cap.datamatrix.ok, true);
  assert.equal(cap.datamatrix.format, 'datamatrix');
  assert.deepEqual(cap.datamatrix.fitsTags, allTags);
  assert.deepEqual(cap.datamatrix.preferredTags, allTags);
  assert.deepEqual(cap.formats.datamatrix.testFirstTags, []);
  assert.deepEqual(cap.formats.datamatrix.scanOkTags, allTags);
  assert.deepEqual(cap.formats.datamatrix.mayNotScanTags, []);
  for (const tag of allTags) {
    const dm = byTag[tag].formats.datamatrix;
    assert.equal(dm.fits, true, tag + ' Data Matrix must fit');
    assert.equal(dm.level, 'preferred');
    assert.equal(dm.preferred, true);
    assert.equal(dm.moduleTier, 'preferred');
    assert.equal(dm.moduleDots, 3);
    assert.equal(dm.grade, 'Scan OK');
    assert.match(dm.gradeReason, /real scan confirmed/);
    assert.ok(close(dm.widthMm, 16 * 3 * 25.4 / 203));
    assert.ok(close(dm.widthMm, dm.heightMm));
  }
});

test('50x25 barcode design compiles into existing label els and passes strict preflight', () => {
  const r = fit50();
  assert.equal(r.ok, true, r.reason || '');
  assert.equal(r.template, 'stack');
  assert.deepEqual(r.size, [50, 25]);
  assert.equal(r.dpi, 203);
  assert.equal(r.symbology, 'barcode');
  assert.equal(r.arrangement, 'stack');
  assert.equal(Fit.compileLayout, Fit.fitLayout);

  const label = r.label;
  assert.equal(label.w, 50);
  assert.equal(label.h, 25);
  assert.equal(label.dpi, 203);
  assert.equal(label.unit, 'mm');
  assert.equal(r.els, label.els);
  assert.equal(r.elements, label.els);
  assert.ok(Array.isArray(label.els) && label.els.length >= 2);
  assert.doesNotThrow(() => JSON.parse(JSON.stringify(label)));

  const code = r.els.find(e => e.type === 'barcode');
  assert.ok(code);
  assert.equal(code.sym, 'code128');
  assert.equal(code.text, CODE);
  assert.equal(code.show, 0);
  assert.equal(code.fit, 0);
  assert.equal(code.moduleTier, 'preferred');
  assert.equal(code.moduleDots, 3);
  assert.equal(code.totalModules, 121);
  assert.ok(close(code.moduleMm, 3 * 25.4 / 203));
  assert.ok(close(code.w, 121 * 3 * 25.4 / 203));
  assert.equal(code.h, Fit.FLOORS.barcode.preferredBarHeightMm);

  const texts = r.els.filter(e => e.type === 'text');
  assert.ok(texts.length >= 4);
  const codeText = texts.find(e => e.field === 'codeText');
  assert.ok(codeText);
  assert.equal(codeText.text, CODE);
  assert.equal(codeText.humanCode, true);
  for (const t of texts) {
    assert.equal(t.fit, 0, 'never shrink-to-fit');
    assert.ok(t.fs >= Fit.EFFECTIVE_TEXT_FLOORS.secondary - 1e-9);
    if (t.required) assert.ok(t.fs >= Fit.EFFECTIVE_TEXT_FLOORS.primary - 1e-9);
    assert.ok(t.fs * 0.72 >= 1.5 - 1e-9);
    if (t.required) assert.ok(t.fs * 0.72 >= 1.8 - 1e-9);
  }

  // Every element stays inside the 0.8 mm safe box and pairwise boxes do not overlap.
  for (const e of r.els) {
    const b = Fit.bbox(e);
    assert.ok(b.x >= 0.8 - 1e-4, e.id + ' left safe edge');
    assert.ok(b.y >= 0.8 - 1e-4, e.id + ' top safe edge');
    assert.ok(b.x + b.w <= 49.2 + 1e-4, e.id + ' right safe edge');
    assert.ok(b.y + b.h <= 24.2 + 1e-4, e.id + ' bottom safe edge');
  }
  for (let i = 0; i < r.els.length; i++) {
    for (let j = i + 1; j < r.els.length; j++) {
      const a = Fit.bbox(r.els[i]), b = Fit.bbox(r.els[j]);
      const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      assert.ok(ix <= 1e-4 || iy <= 1e-4, 'elements must not overlap');
    }
  }

  const pf = Fit.preflight(label);
  assert.equal(pf.ok, true, JSON.stringify(pf.issues));
  assert.equal(r.preflight.ok, true);
});

test('compiled geometry and bitmap rendering match the existing LD renderer', async () => {
  const r = fit50({ required: ['shopName', 'item', 'purity', 'codeText'] });
  assert.equal(r.ok, true, r.reason || '');

  const ldArea = plain(RENDER.LD.area(r.label));
  const ldPrint = plain(RENDER.LD.getPrintArea(r.label));
  assert.deepEqual(ldArea, Fit.area(r.label));
  assert.deepEqual(ldPrint, Fit.getPrintArea(r.label));
  assert.deepEqual(r.geometry.area, Fit.getPrintArea(r.label));
  assert.deepEqual(r.geometry.regions, Fit.safeRegions(r.label).regions);
  assert.equal(ldArea.rat, false);
  assert.equal(Fit.getPrintArea(r.label).rat, false);
  assert.equal(ldPrint.printW, 50);
  for (const e of r.els) {
    assert.deepEqual(Fit.bbox(e), plain(RENDER.LD.bbox(e)), e.id + ' bbox parity');
  }

  // The actual LD renderer preloads QR matrices from Barcode.qr; preload one for offline Node.
  const dark = new Uint8Array(21 * 21);
  for (let i = 0; i < dark.length; i += 3) dark[i] = 1;
  RENDER.LD.QRC[CODE + '|M'] = { n: 21, d: dark };

  const cv = await RENDER.LD.bitmap(r.label, {}, 203);
  assert.equal(cv.width, Math.round(50 * 203 / 25.4));
  assert.equal(cv.height, Math.round(25 * 203 / 25.4));
  const px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  let ink = 0, minX = cv.width, minY = cv.height, maxX = -1, maxY = -1;
  for (let y = 0; y < cv.height; y++) {
    for (let x = 0; x < cv.width; x++) {
      const i = (y * cv.width + x) * 4;
      if (px[i] < 245 || px[i + 1] < 245 || px[i + 2] < 245) {
        ink++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const dm = 203 / 25.4;
  assert.ok(ink > 500, 'compiled label must actually render ink');
  assert.ok(minX >= Math.floor(0.8 * dm) - 1);
  assert.ok(minY >= Math.floor(0.8 * dm) - 1);
  assert.ok(maxX <= Math.ceil(49.2 * dm) + 1);
  assert.ok(maxY <= Math.ceil(24.2 * dm) + 1);
});

test('oversized required text hides the design with a structured does-not-fit reason', () => {
  const tooWide = Fit.fitLayout({
    size: [50, 25],
    fields: { shopName: 'A'.repeat(120), code: CODE },
    required: ['shopName'],
    symbology: 'barcode'
  });
  assert.equal(tooWide.ok, false);
  assert.match(tooWide.reason, /Does not fit/);
  assert.equal(tooWide.label, undefined);
  assert.ok(Array.isArray(tooWide.blockers) && tooWide.blockers.length > 0);
  assert.ok(tooWide.blockers.some(b =>
    b.type === 'text-too-wide' && b.field === 'shopName' && b.required === true));
  assert.equal(tooWide.els, undefined);

  const tooTall = Fit.fitLayout({
    size: [50, 25],
    fields: { shopName: 'long words that wrap into many lines '.repeat(12), code: CODE },
    required: ['shopName'],
    symbology: 'barcode'
  });
  assert.equal(tooTall.ok, false);
  assert.ok(tooTall.blockers.some(b =>
    b.type === 'text-overflow' && b.field === 'shopName' && b.required === true));
  assert.ok(tooTall.reason.length > 0);
});

test('missing required values, code, or logo return explicit blockers', () => {
  const missingField = Fit.fitLayout({
    size: [50, 25],
    fields: { shopName: 'Mexigo', item: '', code: CODE },
    required: ['shopName', 'item', 'price'],
    symbology: 'barcode'
  });
  assert.equal(missingField.ok, false);
  assert.deepEqual(missingField.blockers.map(b => b.field).sort(), ['item', 'price']);
  assert.ok(missingField.blockers.every(b => b.type === 'missing-required' && b.required === true));

  const missingCode = Fit.fitLayout({ size: [50, 25], fields: { shopName: 'Mexigo' }, required: ['shopName'] });
  assert.equal(missingCode.ok, false);
  assert.ok(missingCode.blockers.some(b => b.type === 'missing-code' && b.required === true));

  const missingLogo = Fit.fitLayout({
    size: [50, 25],
    fields: { shopName: 'Mexigo' },
    required: ['shopName', 'logo'],
    code: CODE,
    symbology: 'barcode'
  });
  assert.equal(missingLogo.ok, false);
  assert.ok(missingLogo.blockers.some(b => b.type === 'missing-required' && b.field === 'logo'));

  const unknownReq = Fit.fitLayout({
    size: [50, 25], fields: { shopName: 'Mexigo' }, required: ['shopName', 'nope'], code: CODE
  });
  assert.equal(unknownReq.ok, false);
  assert.ok(unknownReq.blockers.some(b => b.type === 'unknown-required-field'));

  const badTemplate = Fit.fitLayout({ size: [50, 25], template: 'missing', fields: { shopName: 'Mexigo' }, code: CODE });
  assert.equal(badTemplate.ok, false);
  assert.equal(badTemplate.blockers[0].type, 'unknown-template');

  const badSize = Fit.fitLayout({ size: [0, 25], fields: {}, code: CODE });
  assert.equal(badSize.ok, false);
  assert.equal(badSize.blockers[0].type, 'invalid-size');

  const badSym = Fit.fitLayout({ size: [50, 25], fields: {}, code: CODE, symbology: 'pdf417' });
  assert.equal(badSym.ok, false);
  assert.equal(badSym.blockers[0].type, 'unsupported-symbology');
  assert.match(badSym.blockers[0].message, /PDF417.*Skipped/);

  const badArr = Fit.fitLayout({ size: [50, 25], fields: {}, code: CODE, arrangement: 'grid' });
  assert.equal(badArr.ok, false);
  assert.equal(badArr.blockers[0].type, 'invalid-arrangement');

  const longCode = Fit.fitLayout({ size: [50, 25], fields: {}, code: 'X'.repeat(81) });
  assert.equal(longCode.ok, false);
  assert.equal(longCode.blockers[0].type, 'invalid-barcode');

  const hugeQr = Fit.fitLayout({ size: [50, 50], fields: {}, code: 'a'.repeat(2332), symbology: 'qr' });
  assert.equal(hugeQr.ok, false);
  assert.equal(hugeQr.blockers[0].type, 'invalid-qr');
});

test('optional fields and optional logo are dropped before required content fails', () => {
  const optionalField = Fit.fitLayout({
    size: [38, 25],
    fields: { shopName: 'Mexigo', item: 'A'.repeat(80), code: CODE },
    required: ['shopName'],
    symbology: 'barcode'
  });
  assert.equal(optionalField.ok, true, optionalField.reason || '');
  assert.ok(optionalField.includedFields.includes('shopName'));
  assert.ok(!optionalField.includedFields.includes('item'));
  assert.ok(optionalField.droppedOptionalFields.includes('item'));
  assert.equal(optionalField.els.some(e => e.field === 'item'), false);

  const optionalLogo = Fit.fitLayout({
    size: [38, 25],
    fields: { shopName: 'Mexigo', item: 'Gold Ring', purity: '22K', code: CODE },
    required: ['shopName', 'item', 'purity'],
    logo: { aspect: 1, src: 'data:image/png;base64,AA', naturalWmm: 20, naturalHmm: 20 },
    symbology: 'barcode'
  });
  assert.equal(optionalLogo.ok, true, optionalLogo.reason || '');
  assert.equal(optionalLogo.droppedOptionalLogo, true);
  assert.equal(optionalLogo.includedLogo, false);
  assert.equal(optionalLogo.els.some(e => e.role === 'logo'), false);
  assert.ok(optionalLogo.els.some(e => e.type === 'text' && e.field === 'shopName'));

  // Invalid optional logo source is simply ignored, while a required one blocks.
  const badOptLogo = Fit.fitLayout({
    size: [50, 25],
    fields: { shopName: 'Mexigo', code: CODE },
    required: ['shopName'],
    logo: { aspect: 1, src: 'x', naturalWmm: 2, naturalHmm: 2 },
    symbology: 'barcode'
  });
  assert.equal(badOptLogo.ok, true, badOptLogo.reason || '');
  assert.equal(badOptLogo.includedLogo, false);

  const badReqLogo = Fit.fitLayout({
    size: [50, 25],
    fields: { shopName: 'Mexigo', code: CODE },
    required: ['shopName', 'logo'],
    logo: { aspect: 1, src: 'x', naturalWmm: 2, naturalHmm: 2 },
    symbology: 'barcode'
  });
  assert.equal(badReqLogo.ok, false);
  assert.ok(badReqLogo.blockers.some(b => b.type === 'logo-source-too-small' && b.field === 'logo'));
});

test('barcode uses preferred module/height first and falls back to hard floors only when needed', () => {
  const r38 = fit50({ size: [38, 25] });
  assert.equal(r38.ok, true, r38.reason || '');
  assert.equal(r38.moduleTier, 'floor');
  const bc38 = r38.els.find(e => e.type === 'barcode');
  assert.equal(bc38.moduleDots, 2);
  assert.equal(bc38.moduleTier, 'floor');
  assert.ok(close(bc38.moduleMm, 2 * 25.4 / 203));
  assert.ok(close(bc38.w, 121 * 2 * 25.4 / 203));
  assert.equal(bc38.h, Fit.FLOORS.barcode.preferredBarHeightMm);
  assert.equal(Fit.preflight(r38.label).ok, true);

  const r50 = fit50();
  const bc50 = r50.els.find(e => e.type === 'barcode');
  assert.equal(bc50.moduleDots, 3);
  assert.ok(close(bc50.w, 121 * 3 * 25.4 / 203));

  const r300 = fit50({ size: [38, 25], dpi: 300 });
  assert.equal(r300.ok, true, r300.reason || '');
  const bc300 = r300.els.find(e => e.type === 'barcode');
  assert.equal(bc300.moduleDots, 3);
  assert.ok(close(bc300.w, 121 * 3 * 25.4 / 300));

  const r90x15 = Fit.fitLayout({
    size: [90, 15],
    fields: { shopName: 'Mexigo', code: CODE },
    required: ['shopName'],
    symbology: 'barcode'
  });
  assert.equal(r90x15.ok, false);
  assert.ok(r90x15.blockers.some(b => b.type === 'code-too-wide' && b.required === true));
  assert.match(r90x15.reason, /Code 128 needs/);

  // 300 dpi QR uses the 4-dot integer threshold (~0.3387 mm, above the 0.33 mm floor).
  const q300 = fit50({ size: [50, 25], dpi: 300, symbology: 'qr' });
  assert.equal(q300.ok, true, q300.reason || '');
  const qr300 = q300.els.find(e => e.type === 'qr');
  assert.equal(qr300.moduleDots, 4);
  assert.ok(close(qr300.w, 29 * 4 * 25.4 / 300));
  assert.ok(close(qr300.h, qr300.w));

  const W = RENDER.Barcode;
  for (const value of [CODE, 'AB12', '12345678']) {
    const info = Fit.code128Info(value);
    const bars = W.bars('code128', value, { set: 'auto' });
    const modules = bars.mods.reduce((sum, m) => sum + m[1], 0);
    assert.equal(modules, info.symbolModules, 'symbol module parity for ' + value);
    assert.equal(bars.quiet, info.quietModulesEach);
    assert.equal(info.quietModulesEach, 10);
    assert.equal(info.totalModules, modules + 20);
  }
});

test('QR uses ECC M, real versions, quiet zones, and only fits where the floor side fits', () => {
  const q100 = Fit.fitLayout({
    size: [100, 15],
    fields: { shopName: 'Mexigo', code: CODE },
    required: ['shopName'],
    symbology: 'qr'
  });
  assert.equal(q100.ok, true, q100.reason || '');
  assert.equal(q100.arrangement, 'side');
  assert.ok(q100.droppedOptionalFields.includes('codeText'));
  const qr = q100.els.find(e => e.type === 'qr');
  assert.equal(qr.ec, 'M');
  assert.equal(qr.qz, 4);
  assert.equal(qr.version, 1);
  assert.equal(qr.modulesPerSide, 21);
  assert.equal(qr.totalModulesPerSide, 29);
  assert.equal(qr.moduleDots, 3);
  assert.ok(close(qr.w, 87 * 25.4 / 203));
  assert.ok(close(qr.h, qr.w));
  assert.equal(Fit.preflight(q100.label).ok, true);

  for (const size of [[100, 12], [90, 12], [63, 11]]) {
    const fail = Fit.fitLayout({
      size,
      fields: { shopName: 'Mexigo', code: CODE },
      required: ['shopName'],
      symbology: 'qr'
    });
    assert.equal(fail.ok, false, size.join('x') + ' must not fit QR');
    assert.ok(fail.blockers.some(b => b.type === 'code-too-tall' && b.required === true));
    assert.match(fail.reason, /QR code/);
  }

  assert.equal(Fit.qrMetrics('a'.repeat(14)).version, 1);
  const v2 = Fit.qrMetrics('a'.repeat(15));
  assert.equal(v2.version, 2);
  assert.equal(v2.modulesPerSide, 25);
  assert.equal(v2.totalModulesPerSide, 33);
  assert.ok(close(v2.sideMm, 99 * 25.4 / 203));
});

test('rat-tail labels use separate printable flaps and never print in the fold or tail', async () => {
  const r = Fit.fitLayout({
    size: [90, 15],
    fields: { shopName: 'Mexigo', code: CODE },
    required: ['shopName'],
    symbology: 'qr'
  });
  assert.equal(r.ok, true, r.reason || '');
  const label = r.label;
  assert.ok(label.rattail);
  assert.deepEqual(Fit.getPrintArea(label), plain(RENDER.LD.getPrintArea(label)));
  const A = Fit.getPrintArea(label);
  assert.equal(A.rat, true);
  assert.equal(A.fold, 27.5);
  assert.equal(A.tailStart, 55);
  assert.equal(A.tail, 35);
  assert.equal(r.geometry.selected.id, 'front');
  assert.ok(close(r.geometry.selected.w, 25.9, 1e-9));
  assert.ok(close(r.geometry.selected.h, 13.4, 1e-9));

  for (const e of r.els) {
    const b = Fit.bbox(e);
    assert.ok(b.x >= 0.8 - 1e-4, e.id + ' inside safe left edge');
    assert.ok(b.x + b.w <= A.fold - 0.8 + 1e-4, e.id + ' stays in front flap before fold');
    assert.ok(b.x + b.w <= A.tailStart - 0.8 + 1e-4, e.id + ' never enters tail');
    assert.ok(b.y >= 0.8 - 1e-4 && b.y + b.h <= 15 - 0.8 + 1e-4);
  }
  const pf = Fit.preflight(label);
  assert.equal(pf.ok, true, JSON.stringify(pf.issues));

  // Real renderer print bitmap keeps the tail white.
  const dark = new Uint8Array(21 * 21);
  for (let i = 0; i < dark.length; i += 3) dark[i] = 1;
  RENDER.LD.QRC[CODE + '|M'] = { n: 21, d: dark };
  const cv = await RENDER.LD.bitmap(label, {}, 203);
  assert.equal(cv.width, Math.round(90 * 203 / 25.4));
  assert.equal(cv.height, Math.round(15 * 203 / 25.4));
  assert.equal(await RENDER.LD.assertTailWhite(label, 203), 0);

  const dm = 203 / 25.4;
  const px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  let ink = 0;
  const tailStartPx = Math.floor((A.tailStart + 0.4) * dm);
  for (let y = 0; y < cv.height; y++) {
    for (let x = 0; x < cv.width; x++) {
      const i = (y * cv.width + x) * 4;
      if (px[i] < 245 || px[i + 1] < 245 || px[i + 2] < 245) {
        ink++;
        assert.ok(x < tailStartPx, 'rendered ink must not reach the tail');
      }
    }
  }
  assert.ok(ink > 100);

  // Flat labels have no rattail/tail and use the full safe rectangle.
  const flat = fit50();
  assert.equal(flat.label.rattail, undefined);
  assert.equal(Fit.getPrintArea(flat.label).rat, false);
  assert.equal(flat.geometry.regions.length, 1);
  assert.equal(flat.geometry.regions[0].id, 'full');
});

test('preflight rejects shrink, overflow, minima, overlap, and unsafe geometry', () => {
  const r = fit50();
  assert.equal(r.ok, true, r.reason || '');
  const base = r.label;

  let l = cloneLabel(base);
  l.els.find(e => e.type === 'text').fit = 1;
  let pf = Fit.preflight(l);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('shrink-to-fit'));

  l = cloneLabel(base);
  l.els.find(e => e.type === 'text').fs = 1.8;
  pf = Fit.preflight(l);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('text-minimum'));
  assert.ok(types(pf.issues).includes('text-cap-height'));

  l = cloneLabel(base);
  l.els.find(e => e.type === 'text').w = 2;
  pf = Fit.preflight(l);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('text-overflow-x'));

  l = cloneLabel(base);
  l.els.find(e => e.type === 'text').h = 1;
  pf = Fit.preflight(l);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('text-overflow-y'));

  l = cloneLabel(base);
  l.els.find(e => e.type === 'barcode').w = 20;
  pf = Fit.preflight(l);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('barcode-x-dimension'));

  l = cloneLabel(base);
  l.els.find(e => e.type === 'barcode').h = 5;
  pf = Fit.preflight(l);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('barcode-height'));

  l = cloneLabel(base);
  l.els[1].x = l.els[0].x;
  l.els[1].y = l.els[0].y;
  pf = Fit.preflight(l);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('overlap'));

  l = cloneLabel(base);
  l.els[0].x = 0.2;
  pf = Fit.preflight(l);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('safe-edge'));

  l = cloneLabel(base);
  l.els[0].x = 49;
  pf = Fit.preflight(l);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('out-of-bounds'));

  const q = fit50({ symbology: 'qr' });
  assert.equal(q.ok, true, q.reason || '');
  let ql = cloneLabel(q.label);
  ql.els.find(e => e.type === 'qr').qz = 1;
  pf = Fit.preflight(ql);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('qr-quiet-zone'));

  ql = cloneLabel(q.label);
  ql.els.find(e => e.type === 'qr').ec = 'L';
  pf = Fit.preflight(ql);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('qr-ecc'));

  ql = cloneLabel(q.label);
  const qrEl = ql.els.find(e => e.type === 'qr');
  qrEl.w = qrEl.h = 9;
  pf = Fit.preflight(ql);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('qr-module-size'));
  assert.ok(types(pf.issues).includes('qr-dots'));

  ql = cloneLabel(q.label);
  ql.els.find(e => e.type === 'qr').w = 12;
  pf = Fit.preflight(ql);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('qr-square'));

  const rat = Fit.fitLayout({
    size: [90, 15],
    fields: { shopName: 'Mexigo', code: CODE },
    required: ['shopName'],
    symbology: 'qr'
  });
  assert.equal(rat.ok, true, rat.reason || '');
  const A = Fit.getPrintArea(rat.label);
  let rl = cloneLabel(rat.label);
  rl.els[0].x = A.tailStart + 1;
  pf = Fit.preflight(rl);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('tail-print'));

  rl = cloneLabel(rat.label);
  rl.els.find(e => e.type === 'text').x = A.fold - 1;
  pf = Fit.preflight(rl);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('fold-crossing'));

  const logoFit = Fit.fitLayout({
    size: [50, 25],
    fields: { shopName: 'Mexigo', code: CODE },
    required: ['shopName', 'logo'],
    logo: { aspect: 2, src: 'data:image/png;base64,AA', naturalWmm: 20, naturalHmm: 20 },
    symbology: 'barcode'
  });
  assert.equal(logoFit.ok, true, logoFit.reason || '');
  const logoEl = logoFit.els.find(e => e.role === 'logo');
  assert.ok(logoEl);
  assert.ok(close(logoEl.w, 8));
  assert.ok(close(logoEl.h, 4));
  assert.equal(logoEl.fit, 0);

  let ll = cloneLabel(logoFit.label);
  let le = ll.els.find(e => e.role === 'logo');
  le.w = 3; le.h = 1.5;
  pf = Fit.preflight(ll);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('logo-minimum'));

  ll = cloneLabel(logoFit.label);
  le = ll.els.find(e => e.role === 'logo');
  le.w = 4; le.h = 4;
  pf = Fit.preflight(ll);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('logo-aspect'));

  ll = cloneLabel(logoFit.label);
  le = ll.els.find(e => e.role === 'logo');
  le.naturalWmm = 2;
  pf = Fit.preflight(ll);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('logo-upscale'));

  assert.equal(Fit.logoGeometry({ aspect: 1, naturalWmm: 2, naturalHmm: 2 }).ok, false);
  assert.equal(Fit.logoGeometry({ aspect: 1, maxWmm: 3 }).type, 'logo-too-large');
});

test('input parsing keeps leading zeros, accepts size strings, and defaults required fields', () => {
  const r = Fit.fitLayout({
    size: '38x25',
    fields: { shopName: 'Mexigo', item: 'Gold Ring', code: CODE },
    symbology: 'barcode'
  });
  assert.equal(r.ok, true, r.reason || '');
  assert.deepEqual(r.size, [38, 25]);
  assert.deepEqual(r.required.slice().sort(), ['item', 'shopName']);
  assert.equal(r.payload, CODE);
  assert.equal(r.els.find(e => e.type === 'barcode').text, CODE);
  assert.ok(r.els.some(e => e.type === 'text' && e.text === CODE));

  // Auto codeText is optional by default and can be dropped; explicit required codeText is required.
  const explicit = Fit.fitLayout({
    size: [50, 25],
    fields: { shopName: 'Mexigo', item: '', code: CODE },
    required: ['shopName'],
    symbology: 'barcode'
  });
  assert.equal(explicit.ok, true, explicit.reason || '');
  assert.equal(explicit.els.some(e => e.field === 'item'), false);

  const noRequired = Fit.fitLayout({
    size: [50, 25],
    fields: { shopName: 'Mexigo', code: CODE },
    symbology: 'qr'
  });
  assert.equal(noRequired.ok, true, noRequired.reason || '');
  assert.deepEqual(noRequired.required, ['shopName']);
  assert.ok(noRequired.els.some(e => e.type === 'qr'));

  const zeroRequired = Fit.fitLayout({ size: [50, 25], fields: { code: CODE }, symbology: 'qr' });
  assert.equal(zeroRequired.ok, true, zeroRequired.reason || '');
  assert.deepEqual(zeroRequired.required, []);
  assert.ok(zeroRequired.els.some(e => e.type === 'qr'));

  // Input objects are not mutated.
  const input = { size: [50, 25], fields: { shopName: 'Mexigo', code: CODE }, symbology: 'barcode' };
  const snap = JSON.stringify(input);
  assert.equal(Fit.fitLayout(input).ok, true);
  assert.equal(JSON.stringify(input), snap);
});


test('all 14 verified formats are offered and graded on every stock tag size', () => {
  const C = require('../js/label-codecs.js');
  const cap = Fit.tagCapabilities({ dpi: 203 });
  const ids = C.FORMAT_IDS.slice();
  assert.deepEqual(ids.slice().sort(), [
    'codabar', 'code128', 'code39', 'code93', 'datamatrix', 'ean13', 'ean8',
    'gs1-128', 'itf', 'itf14', 'msi', 'qr', 'upca', 'upce'
  ]);
  assert.equal(cap.ok, true);
  assert.deepEqual(Object.keys(cap.formats).sort(), ids.slice().sort());
  assert.deepEqual(cap.skippedFormats.map(s => s.id), ['pdf417', 'aztec', 'microqr']);
  for (const s of cap.skippedFormats) assert.match(s.reason, /^Skipped:/);

  const allowed = new Set(['Scan OK', 'Test first', 'May not scan']);
  assert.equal(cap.gradeTable.length, Fit.TAG_SIZES.length);
  assert.deepEqual(cap.gradeTable.map(r => r.tag), cap.tags.map(t => t.tag));
  for (const row of cap.gradeTable) {
    assert.equal(Object.keys(row.grades).length, ids.length);
    for (const id of ids) {
      assert.ok(allowed.has(row.grades[id]), row.tag + ' ' + id + ' grade');
      assert.ok(typeof row.reasons[id] === 'string' && row.reasons[id].length > 0);
    }
  }

  for (const t of cap.tags) {
    assert.deepEqual(Object.keys(t.formats).sort(), ids.slice().sort());
    assert.deepEqual(t.code128, t.formats.code128);
    assert.deepEqual(t.qr, t.formats.qr);
    assert.deepEqual(t.datamatrix, t.formats.datamatrix);
    for (const id of ids) {
      const f = t.formats[id];
      assert.equal(f.format, id);
      assert.ok(allowed.has(f.grade), t.tag + ' ' + id + ' grade');
      assert.ok(typeof f.gradeReason === 'string' && f.gradeReason.length > 0);
      if (f.grade === 'May not scan') {
        assert.equal(f.fits, false);
        assert.ok(f.reason && f.reason.length > 0, t.tag + ' ' + id + ' reason');
        assert.ok(Array.isArray(f.blockers) && f.blockers.length > 0);
      } else {
        assert.equal(f.fits, true);
        assert.equal(f.reason, null);
        assert.deepEqual(f.blockers, []);
        assert.ok(f.widthMm > 0 && f.heightMm > 0);
      }
    }
  }

  assert.deepEqual(cap.formats.qr.scanOkTags, ['100x15', '92x15', '90x15', '50x50', '50x25', '38x25']);
  assert.deepEqual(cap.formats.qr.mayNotScanTags, ['100x12', '92x12', '90x12', '63x11']);
  assert.deepEqual(cap.formats.code128.scanOkTags, ['50x50', '50x25']);
  assert.deepEqual(cap.formats.code128.testFirstTags, ['38x25']);
  assert.deepEqual(cap.formats['gs1-128'].scanOkTags, []);
  assert.deepEqual(cap.formats['gs1-128'].testFirstTags, ['50x50', '50x25', '38x25']);

  const byTag = Object.fromEntries(cap.tags.map(t => [t.tag, t]));
  assert.equal(byTag['90x15'].formats.ean8.grade, 'Test first');
  assert.equal(byTag['90x15'].formats.upce.grade, 'Test first');
  assert.equal(byTag['90x15'].formats.itf.grade, 'Test first');
  assert.equal(byTag['90x15'].formats.ean13.grade, 'May not scan');
  assert.equal(byTag['50x25'].formats.ean13.grade, 'Scan OK');
  assert.equal(byTag['38x25'].formats.ean8.grade, 'Scan OK');
  assert.equal(byTag['38x25'].formats.code128.grade, 'Test first');
  assert.equal(byTag['100x12'].formats.qr.grade, 'May not scan');
  assert.equal(byTag['100x15'].formats.datamatrix.grade, 'Scan OK');
  assert.equal(byTag['38x25'].formats.datamatrix.grade, 'Scan OK');
});

test('fitLayout compiles every verified format with canonical codec output and grades', () => {
  const C = require('../js/label-codecs.js');
  const expected = {
    code128: '001234567897',
    'gs1-128': '(10)AB123',
    code39: 'CODE39',
    code93: 'TEST93',
    ean13: '4006381333931',
    ean8: '96385074',
    upca: '042100005264',
    upce: '04252614',
    itf: '123456',
    itf14: '18901234567897',
    codabar: 'A123456B',
    msi: '12345674',
    qr: '001234567897',
    datamatrix: '001234567897'
  };
  for (const id of C.FORMAT_IDS) {
    const code = C.sample(id);
    const r = Fit.fitLayout({
      size: [50, 25], format: id, code,
      fields: { shopName: 'Mexigo' }, required: ['shopName']
    });
    assert.equal(r.ok, true, id + ': ' + r.reason);
    assert.equal(r.format, id);
    assert.equal(r.symbology, id === 'qr' ? 'qr' : 'barcode');
    assert.equal(r.code.grade, undefined, 'grade lives on the result, not the element');
    assert.ok(r.grade === 'Scan OK' || r.grade === 'Test first', id + ' grade ' + r.grade);
    assert.ok(typeof r.gradeReason === 'string' && r.gradeReason.length > 0);
    assert.ok(r.dpi === 203);

    if (id === 'qr') {
      assert.equal(r.grade, 'Scan OK');
      assert.equal(r.code.type, 'qr');
      assert.equal(r.code.ec, 'M');
      assert.equal(r.code.qz, 4);
      assert.equal(r.code.text, expected[id]);
      assert.equal(r.code.version, 1);
      assert.equal(r.code.modulesPerSide, 21);
      assert.equal(r.code.totalModulesPerSide, 29);
      assert.equal(r.code.moduleDots, 3);
      assert.ok(r.code.w > 0 && close(r.code.w, r.code.h));
    } else {
      assert.equal(r.code.type, 'barcode');
      assert.equal(r.code.sym, id);
      assert.equal(r.code.text, expected[id], id + ' canonical text');
      assert.ok(r.code.totalModules > 0);
      assert.ok(r.code.symbolModules > 0);
      assert.ok(r.code.quietModulesEach > 0);
      assert.ok(r.code.w > 0 && r.code.h > 0);
      assert.ok(close(r.code.w, r.code.totalModules * r.code.moduleMm));
      if (id === 'datamatrix') {
        assert.equal(r.grade, 'Scan OK');
        assert.match(r.gradeReason, /real scan confirmed/);
        assert.equal(r.moduleTier, 'preferred');
        assert.equal(r.code.sym, 'datamatrix');
        assert.equal(r.code.qz, 1);
        assert.equal(r.code.quietModulesEach, 1);
        assert.equal(r.code.quietModules, 2);
        assert.equal(r.code.modulesPerSide, 14);
        assert.equal(r.code.symbolModules, 14);
        assert.equal(r.code.totalModulesPerSide, 16);
        assert.equal(r.code.totalModules, 16);
        assert.equal(r.code.moduleDots, 3);
        assert.ok(close(r.code.moduleMm, 3 * 25.4 / 203));
        assert.ok(close(r.code.w, 48 * 25.4 / 203));
        assert.ok(close(r.code.w, r.code.h));
      }
      if (id === 'itf14') assert.equal(r.code.bearer, true);
      if (id === 'msi') {
        assert.equal(Fit.fitLayout({
          size: [50, 25], format: 'msi', code: '12345674',
          fields: { shopName: 'Mexigo' }, required: ['shopName']
        }).code.text, '12345674');
      }
    }
    const pf = Fit.preflight(r.label);
    assert.equal(pf.ok, true, id + ': ' + JSON.stringify(pf.issues));

    // Grades are metadata-only: never encoded into the printable label or its elements.
    const json = JSON.stringify(r.label);
    assert.equal(json.includes('"grade"'), false, id + ' label must not contain grade');
    assert.equal(json.includes('"gradeReason"'), false, id + ' label must not contain gradeReason');
    for (const e of r.els) {
      assert.equal('grade' in e, false);
      assert.equal('gradeReason' in e, false);
      assert.notEqual(e.text, 'Scan OK');
      assert.notEqual(e.text, 'Test first');
      assert.notEqual(e.text, 'May not scan');
    }
  }
  assert.equal(Fit.fitLayout({
    size: [50, 25], format: 'gs1-128', code: '(10)AB123',
    fields: { shopName: 'Mexigo' }, required: ['shopName']
  }).grade, 'Test first');
});

test('grading explains hard floors, failures, invalid payloads, and skipped formats', () => {
  // Hard-floor 1D fit: 90x15 rat-tail front flap fits EAN-8 only at 2-dot modules.
  const ratEan8 = Fit.fitLayout({
    size: [90, 15], format: 'ean8', code: '96385074',
    fields: { shopName: 'Mexigo' }, required: ['shopName']
  });
  assert.equal(ratEan8.ok, true, ratEan8.reason || '');
  assert.equal(ratEan8.moduleTier, 'floor');
  assert.equal(ratEan8.grade, 'Test first');
  assert.match(ratEan8.gradeReason, /hard floor/);
  assert.equal(ratEan8.code.moduleDots, 2);
  assert.equal(Fit.preflight(ratEan8.label).ok, true);
  const A = Fit.getPrintArea(ratEan8.label);
  for (const e of ratEan8.els) {
    const b = Fit.bbox(e);
    assert.ok(b.x + b.w <= A.fold - 0.8 + 1e-4, 'stays before fold');
    assert.ok(b.x + b.w <= A.tailStart - 0.8 + 1e-4, 'never enters tail');
  }

  // Physically too wide for the rat-tail front flap: explicit reason, May not scan.
  const tooWide = Fit.fitLayout({
    size: [90, 15], format: 'ean13', code: '4006381333931',
    fields: { shopName: 'Mexigo' }, required: ['shopName']
  });
  assert.equal(tooWide.ok, false);
  assert.equal(tooWide.format, 'ean13');
  assert.equal(tooWide.grade, 'May not scan');
  assert.equal(tooWide.gradeReason, tooWide.reason);
  assert.ok(tooWide.blockers.some(b => b.type === 'code-too-wide' && b.required === true));
  assert.match(tooWide.reason, /EAN-13 needs/);
  assert.match(tooWide.reason, /25\.9 mm wide/);

  const bad = [
    ['code128', 'x'.repeat(81), 'invalid-barcode'],
    ['gs1-128', '(01)89012345678903', 'invalid-barcode'],
    ['code39', 'A*B', 'invalid-barcode'],
    ['code93', 'abc', 'invalid-barcode'],
    ['ean13', '4006381333932', 'invalid-barcode'],
    ['ean13', ' 4006381333931', 'invalid-barcode'],
    ['ean13', '4006381333931 ', 'invalid-barcode'],
    ['ean8', '9638507A', 'invalid-barcode'],
    ['upca', '042100005265', 'invalid-barcode'],
    ['upce', '24252614', 'invalid-barcode'],
    ['itf', '12345', 'invalid-barcode'],
    ['itf14', '18901234567898', 'invalid-barcode'],
    ['codabar', 'A1A56B', 'invalid-barcode'],
    ['msi', '1234567A', 'invalid-barcode'],
    ['datamatrix', 'a'.repeat(50), 'invalid-barcode'],
    ['qr', 'a'.repeat(2332), 'invalid-qr']
  ];
  for (const [format, code, type] of bad) {
    const r = Fit.fitLayout({
      size: [50, 50], format, code,
      fields: { shopName: 'Mexigo' }, required: ['shopName']
    });
    assert.equal(r.ok, false, format + ' should reject ' + JSON.stringify(code));
    assert.equal(r.format, format);
    assert.equal(r.grade, 'May not scan');
    assert.ok(r.gradeReason.length > 0);
    assert.ok(r.blockers.some(b => b.type === type), format + ' blocker ' + type + ': ' + JSON.stringify(r.blockers));
  }

  const skipped = [
    ['pdf417', 'pdf417', 'PDF417'],
    ['aztec', 'aztec', 'Aztec'],
    ['micro-qr', 'microqr', 'Micro QR']
  ];
  for (const [input, id, name] of skipped) {
    const r = Fit.fitLayout({
      size: [50, 25], format: input, code: 'MX',
      fields: { shopName: 'Mexigo' }, required: ['shopName']
    });
    assert.equal(r.ok, false, input + ' must be skipped');
    assert.equal(r.grade, 'May not scan');
    assert.ok(r.blockers.some(b => b.type === 'unsupported-symbology' &&
      b.skipped && b.skipped.id === id && new RegExp(name + '.*Skipped').test(b.message)),
    input + ' blocker: ' + JSON.stringify(r.blockers));
  }
  const unknown = Fit.fitLayout({
    size: [50, 25], format: 'made-up', code: 'MX',
    fields: { shopName: 'Mexigo' }, required: ['shopName']
  });
  assert.equal(unknown.ok, false);
  assert.equal(unknown.grade, 'May not scan');
  assert.ok(unknown.blockers.some(b => b.type === 'unsupported-symbology' && !b.skipped));

  // Alias + codeType resolution to canonical format names.
  const alias = Fit.fitLayout({
    size: [50, 25], format: 'EAN-8', code: '9638507',
    fields: { shopName: 'Mexigo' }, required: ['shopName']
  });
  assert.equal(alias.ok, true, alias.reason || '');
  assert.equal(alias.format, 'ean8');
  assert.equal(alias.code.text, '96385074');
  assert.equal(alias.grade, 'Scan OK');
  const byCodeType = Fit.fitLayout({
    size: [50, 25], codeType: 'upce', code: '04252614',
    fields: { shopName: 'Mexigo' }, required: ['shopName']
  });
  assert.equal(byCodeType.ok, true, byCodeType.reason || '');
  assert.equal(byCodeType.format, 'upce');
  assert.equal(byCodeType.code.text, '04252614');
});

test('Data Matrix fits 12x12/14x14 at preferred dots, falls back to 2-dot floor, validates, and renders locally', async () => {
  const eight = Fit.fitLayout({
    size: [50, 25], format: 'datamatrix', code: '00123456',
    fields: { shopName: 'Mexigo' }, required: ['shopName']
  });
  assert.equal(eight.ok, true, eight.reason || '');
  assert.equal(eight.format, 'datamatrix');
  assert.equal(eight.symbology, 'barcode');
  assert.equal(eight.grade, 'Scan OK');
  assert.match(eight.gradeReason, /real scan confirmed/);
  assert.equal(eight.moduleTier, 'preferred');
  const code8 = eight.els.find(e => e.type === 'barcode');
  assert.equal(code8.sym, 'datamatrix');
  assert.equal(code8.modulesPerSide, 12);
  assert.equal(code8.totalModulesPerSide, 14);
  assert.equal(code8.quietModulesEach, 1);
  assert.equal(code8.moduleDots, 3);
  assert.ok(close(code8.w, 14 * 3 * 25.4 / 203));
  assert.ok(close(code8.w, code8.h));
  assert.equal(Fit.preflight(eight.label).ok, true);

  const twelve = Fit.fitLayout({
    size: [50, 25], format: 'datamatrix', code: '001234567897',
    fields: { shopName: 'Mexigo' }, required: ['shopName']
  });
  assert.equal(twelve.ok, true, twelve.reason || '');
  assert.equal(twelve.code.modulesPerSide, 14);
  assert.equal(twelve.code.totalModulesPerSide, 16);
  assert.ok(close(twelve.code.w, 16 * 3 * 25.4 / 203));
  assert.ok(close(twelve.code.w, twelve.code.h));
  assert.equal(twelve.grade, 'Scan OK');
  assert.match(twelve.gradeReason, /real scan confirmed/);

  const floor = Fit.fitLayout({
    size: [6, 6], format: 'datamatrix', code: '00123456',
    fields: {}, required: []
  });
  assert.equal(floor.ok, true, floor.reason || '');
  assert.equal(floor.moduleTier, 'floor');
  const fc = floor.els.find(e => e.type === 'barcode');
  assert.equal(fc.moduleTier, 'floor');
  assert.equal(fc.moduleDots, 2);
  assert.ok(close(fc.moduleMm, 2 * 25.4 / 203));
  assert.ok(close(fc.w, 14 * 2 * 25.4 / 203));
  assert.equal(floor.grade, 'Test first');
  assert.match(floor.gradeReason, /hard floor/);
  assert.match(floor.gradeReason, /Test first/);
  assert.equal(Fit.preflight(floor.label).ok, true);

  // Data Matrix preflight rejects quiet zone, square, module size, dots, and data errors.
  const base = twelve.label;
  let l = cloneLabel(base);
  let el = l.els.find(e => e.type === 'barcode');
  el.qz = 0;
  let pf = Fit.preflight(l);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('datamatrix-quiet-zone'));

  l = cloneLabel(base);
  el = l.els.find(e => e.type === 'barcode');
  el.qz = 1.5;
  pf = Fit.preflight(l);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('datamatrix-quiet-zone'));

  l = cloneLabel(base);
  el = l.els.find(e => e.type === 'barcode');
  el.w = 5;
  pf = Fit.preflight(l);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('datamatrix-square'));

  l = cloneLabel(base);
  el = l.els.find(e => e.type === 'barcode');
  el.w = el.h = 3.5;
  pf = Fit.preflight(l);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('datamatrix-module-size'));
  assert.ok(types(pf.issues).includes('datamatrix-dots'));

  l = cloneLabel(base);
  el = l.els.find(e => e.type === 'barcode');
  el.text = 'a'.repeat(50);
  pf = Fit.preflight(l);
  assert.equal(pf.ok, false);
  assert.ok(types(pf.issues).includes('invalid-barcode'));

  // The real local renderer preloads and draws the Data Matrix grid with a quiet zone.
  RENDER.LD.DMC = {};
  const cv = await RENDER.LD.bitmap(base, {}, 203);
  assert.ok(RENDER.LD.DMC['datamatrix|001234567897']);
  assert.equal(RENDER.LD.DMC['datamatrix|001234567897'].modulesPerSide, 14);
  const dmScale = 203 / 25.4;
  const box = Fit.bbox(twelve.els.find(e => e.type === 'barcode'));
  const x0 = Math.floor(box.x * dmScale), y0 = Math.floor(box.y * dmScale);
  const x1 = Math.ceil((box.x + box.w) * dmScale), y1 = Math.ceil((box.y + box.h) * dmScale);
  const px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  let darkPx = 0, minX = cv.width, minY = cv.height, maxX = -1, maxY = -1;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * cv.width + x) * 4;
      if (px[i] < 128 && px[i + 1] < 128 && px[i + 2] < 128) {
        darkPx++;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  assert.ok(darkPx > 200, 'Data Matrix must render real dark modules');
  assert.ok(minX > x0, 'left quiet zone must stay white');
  assert.ok(minY > y0, 'top quiet zone must stay white');
  assert.ok(maxX < x1 - 1, 'right quiet zone must stay white');
  assert.ok(maxY < y1 - 1, 'bottom quiet zone must stay white');
});

test('printedWidths exposes all verified formats and skips unsupported ones', () => {
  const C = require('../js/label-codecs.js');
  const w = Fit.printedWidths({ dpi: 203 });
  assert.deepEqual(Object.keys(w.formats).sort(), C.FORMAT_IDS.slice().sort());
  for (const id of C.FORMAT_IDS) {
    assert.equal(w.formats[id].ok, true, id + ': ' + w.formats[id].error);
    assert.equal(w.formats[id].format, id);
  }
  assert.equal(w.formats.code128.totalModules, 121);
  assert.equal(w.formats.ean8.quietModulesEach, 9);
  assert.equal(w.formats.upce.quietModulesEach, 9);
  assert.equal(w.formats.ean13.quietModulesEach, 11);
  assert.equal(w.formats['gs1-128'].totalModules, 143);
  assert.equal(w.formats.qr.totalModulesPerSide, 29);
  assert.equal(w.formats.itf.totalModules, 71);
  assert.equal(w.formats.itf14.totalModules, 127);
  assert.equal(w.formats.msi.text, '12345674');
  assert.equal(w.formats.datamatrix.ok, true);
  assert.equal(w.formats.datamatrix.modulesPerSide, 14);
  assert.equal(w.formats.datamatrix.quietModulesEach, 1);
  assert.equal(w.formats.datamatrix.totalModulesPerSide, 16);
  assert.equal(w.formats.datamatrix.sideDots, 48);
  assert.equal(w.datamatrix.format, 'datamatrix');
  const override = Fit.printedWidths({ dpi: 203, payloads: { ean8: '9638507' } });
  assert.equal(override.formats.ean8.text, '96385074');
  assert.equal(override.formats.ean8.symbolModules, 67);
});

test('Barcode 1D/QR suite delegates to local verified codecs and keeps legacy paths', async () => {
  const C = require('../js/label-codecs.js');
  const B = RENDER.Barcode;
  const w = Fit.printedWidths({ dpi: 203 });
  for (const id of C.FORMAT_IDS) {
    if (id === 'qr' || id === 'datamatrix') continue;
    const sample = C.sample(id);
    const info = w.formats[id];
    const v = B.validate(id, sample);
    assert.equal(v.ok, true, id + ': ' + v.msg);
    assert.equal(v.value, info.text, id + ' canonical value');
    if (['ean13', 'ean8', 'upca', 'upce', 'itf', 'itf14', 'msi'].includes(id)) {
      assert.equal(B.validate(id, sample + ' ').ok, false, id + ' must reject trailing space');
    }
    const b = B.bars(id, sample);
    assert.equal(b.text, info.text, id + ' bars text');
    assert.equal(b.quiet, info.quietModulesEach, id + ' quiet');
    assert.equal(b.mods.reduce((sum, m) => sum + m[1], 0), info.symbolModules, id + ' modules');
    assert.equal(b.mods.map(m => (m[0] ? '1' : '0').repeat(m[1])).join(''), info.bits, id + ' bits');
    assert.ok(B.syms.some(([s]) => s === id), id + ' listed in Barcode.syms');
  }
  assert.equal(B.validate('ean13', '4006381333932').ok, false);
  assert.equal(B.validate('ean13', ' 4006381333931').ok, false);
  assert.equal(B.validate('code128', ' AB ').value, ' AB ');
  assert.equal(B.validate('ean8', '9638507').value, '96385074');
  assert.equal(B.validate('datamatrix', 'MX').ok, true);
  assert.equal(B.validate('datamatrix', 'MX').value, 'MX');
  assert.equal(B.validate('datamatrix', 'https://x.co/1').ok, true);
  assert.equal(B.validate('datamatrix', 'a'.repeat(50)).ok, false);
  assert.match(B.validate('datamatrix', 'a'.repeat(50)).msg, /Data Matrix.*too long/);
  assert.equal(B.validate('datamatrix', '00123456').ok, true);
  assert.throws(() => B.bars('datamatrix', '00123456'), /Data Matrix/);
  assert.equal(B.is2D('datamatrix'), true);
  assert.equal(B.isDatamatrix('datamatrix'), true);
  assert.equal(B.isDatamatrix('data-matrix'), true);
  assert.equal(B.is2D('qr'), true);
  assert.equal(B.is2D('ean13'), false);
  assert.equal(B.sample('datamatrix'), '001234567897');
  assert.equal(B.sample('pdf417'), 'MX-PDF417');
  assert.equal(B.ean13('400638133393').text, '4006381333931');
  assert.equal(B.ean8('9638507').text, '96385074');
  assert.equal(B.sample('gs1-128'), '(10)AB123');
  assert.equal(B.validate('gs1-128', B.sample('gs1-128')).ok, true, 'sample GS1 must be valid');
  assert.equal(B.check('mod10', '1234567'), '8');
  assert.equal(B.check('mod43', 'CODE39').length, 1);

  // Legacy Code 39 Extended still encodes locally.
  const ext = B.bars('code39ext', 'Item #42');
  assert.ok(ext.mods.length > 0);
  assert.equal(B.validate('code39ext', 'Item #42').ok, true);

  // QR is generated locally (no network/CDN), and svg/png output is real.
  const m = await B.qr(CODE, { ec: 'M' });
  assert.equal(m.n, 21);
  assert.equal(m.version, 1);
  assert.equal(m.dark(0, 0), true);
  const svg = await B.qrSvg(CODE);
  assert.match(svg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.ok(svg.includes('viewBox="0 0 29 29"'));
  assert.ok(svg.includes('<path d="M'));
  const png = await B.imageDataUrl('qr', CODE);
  assert.ok(png && png.startsWith('data:image/png'));
  await assert.rejects(() => B.qr(''), /QR/);

  // Data Matrix is generated locally (no network/CDN), and svg/png output is real.
  const dm = B.datamatrix('00123456');
  assert.equal(dm.ok, true);
  assert.equal(dm.modulesPerSide, 12);
  assert.equal(dm.dark(0, 0), true);
  assert.equal(dm.decode().value, '00123456');
  assert.equal(dm.decode().ecValid, true);
  const dmSvg = B.datamatrixSvg('00123456');
  assert.match(dmSvg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.ok(dmSvg.includes('viewBox="0 0 14 14"'));
  assert.ok(dmSvg.includes('<path d="M1 1h'));
  const dmPng = await B.imageDataUrl('datamatrix', '00123456');
  assert.ok(dmPng && dmPng.startsWith('data:image/png'));
  const dmSvg2d = await B.svg2d('datamatrix', '00123456');
  assert.ok(dmSvg2d.includes('viewBox="0 0 14 14"'));
  const dmText = B.datamatrix('MX');
  assert.equal(dmText.ok, true);
  assert.equal(dmText.decode().value, 'MX');
  assert.throws(() => B.datamatrix('a'.repeat(50)), /Data Matrix/);
});

/* ---------- Auto-Generate Designs: 25 rat-tail templates ---------- */

const AUTO_SIZES = [[100, 15], [100, 12], [92, 15], [92, 12], [90, 15], [90, 12], [63, 11]];
const AUTO_CODE = '8901234567890';

function autoValues(extra) {
  return Object.assign({
    shop: 'My Shop',
    item: 'Text here',
    purity: '22K 916',
    gross: '8.420 g',
    net: '7.950 g',
    price: '₹2,450',
    making: '₹850',
    huid: 'AB1234',
    code: AUTO_CODE
  }, extra || {});
}

function autoDarkPixels(cv) {
  const px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  let dark = 0;
  for (let k = 0; k < px.length; k += 4) {
    if (px[k] < 128 && px[k + 1] < 128 && px[k + 2] < 128) dark++;
  }
  return dark;
}

function autoFill(app, values) {
  for (const [id, val] of Object.entries(values)) {
    const input = app.input(id);
    assert.ok(input, id + ' input must exist after Auto-Generate sheet opens');
    input.value = val;
  }
}

async function waitFor(fn, ms) {
  const end = Date.now() + (ms || 3000);
  while (Date.now() < end) {
    if (fn()) return;
    await new Promise(r => setTimeout(r, 20));
  }
  assert.fail('Timed out waiting for condition');
}

test('Auto-Generate sheet has 25-template form with optional Making/HUID, Code type, Code text and logo controls', () => {
  const app = loadInteractionRenderer();
  app.LD.autoSheet();
  for (const id of ['ag_size', 'ag_shop', 'ag_item', 'ag_purity', 'ag_gross', 'ag_net', 'ag_price', 'ag_making', 'ag_huid', 'ag_code', 'ag_codetype', 'ag_showcodetext', 'ag_logo']) {
    assert.ok(app.input(id), id + ' input must exist after Auto-Generate sheet opens');
  }
  assert.equal(app.input('ag_codetype').value, 'auto');
  assert.equal(app.input('ag_showcodetext').checked, false, 'Show code text must be off by default');
  assert.equal(app.input('ag_showcodetext').value, '');
  assert.match(app.sheetHtml, /value="auto">Auto/);
  assert.match(app.sheetHtml, /value="barcode">Barcode \(Code 128\)/);
  assert.match(app.sheetHtml, /value="qr">QR/);
  assert.match(app.sheetHtml, /value="datamatrix">Data Matrix/);
  assert.match(app.sheetHtml, /Code data/);
  assert.match(app.sheetHtml, /Show code text/);
  assert.match(app.sheetHtml, /<input type="checkbox" id="ag_showcodetext">/);
  assert.match(app.sheetHtml, /id="ag_logo" type="file" accept="image\/\*"/);
  assert.match(app.sheetHtml, /Logo saved on this device|No logo — shop name will be shown/);
  assert.match(app.sheetHtml, /Making charges/);
  assert.match(app.sheetHtml, /HUID/);
  assert.match(app.sheetHtml, /Generate 25 designs/);
  assert.match(app.sheetHtml, /25 rat-tail templates/);
});

test('Auto-Generate compiles all 25 templates with entered values and skips empty optional fields', () => {
  const app = loadInteractionRenderer();
  app.LD.autoSheet();
  autoFill(app, {
    ag_size: '92x12',
    ag_shop: 'Mexigo',
    ag_item: 'Ring',
    ag_purity: '22K 916',
    ag_gross: '8.420 g',
    ag_net: '7.950 g',
    ag_price: '₹2,450',
    ag_making: '₹850',
    ag_huid: 'AB1234',
    ag_code: '123456',
    ag_codetype: 'auto'
  });
  app.clickGenerate();

  assert.equal(app.grid.querySelectorAll('.acard').length, 25);
  assert.deepEqual(app.grid._canvases, Samples.DESIGNS.map((_, i) => 'agc_' + i));
  assert.equal(app.LD._auto.list.length, 25);
  assert.deepEqual(plain(app.LD._auto.list.map(d => d.name)), plain(Samples.DESIGNS.map(d => d.name)));
  assert.deepEqual(plain(app.LD._auto.list.map(d => d.id)), plain(Samples.DESIGNS.map(d => d.id)));
  assert.equal(app.LD._auto.w, 92);
  assert.equal(app.LD._auto.h, 12);
  assert.equal(app.LD._auto.v.shop, 'Mexigo');
  assert.equal(app.LD._auto.v.item, 'Ring');
  assert.equal(app.LD._auto.v.price, '₹2,450');
  assert.equal(app.LD._auto.v.code, '123456');
  assert.equal(app.LD._auto.showCodeText, false);
  assert.equal(app.LD._auto.fields.shopName, 'Mexigo');
  assert.equal(app.LD._auto.fields.weight, '8.420 g');
  assert.equal(app.LD._auto.fields.grossWeight, '8.420 g');
  assert.equal(app.LD._auto.fields.netWeight, '7.950 g');
  assert.equal(app.LD._auto.fields.making, '₹850');
  assert.equal(app.LD._auto.fields.huid, 'AB1234');

  const list = app.LD._auto.list;
  for (const d of list) {
    assert.equal(d.ok, true, d.name + ': ' + d.reason);
    assert.equal(d.printable.total, 50, d.name + ' printable area');
    assert.equal(d.label.rattail.printW, 50, d.name + ' rattail printW');
    assert.equal(d.codeText, undefined, d.name + ' no codeText property');
    assert.equal(d.els.some(e => e.humanCode), false, d.name + ' code text off by default');
    assert.equal(d.includedFields.includes('codeText'), false, d.name + ' codeText not included');
  }
  const table = list.find(d => d.id === 't13-gross-net-table-left');
  const tableText = table.els.filter(e => e.type === 'text').map(e => e.text).join(' | ');
  assert.ok(tableText.includes('Gross') && tableText.includes('Net') && tableText.includes('Less'), 'gross/net/less table labels');
  assert.ok(tableText.includes('0.470 g'), 'derived less weight');
  assert.ok(list.find(d => d.id === 't15-making-left').els.some(e => e.type === 'text' && e.text.includes('₹850')));
  assert.ok(list.find(d => d.id === 't20-huid-left').els.some(e => e.type === 'text' && e.text.includes('AB1234')));
  assert.ok(list.find(d => d.id === 't18-purity-badge-left').els.some(e => e.type === 'text' && e.inv === 1 && e.text === '22K 916'));

  app.input('ag_making').value = '';
  app.input('ag_huid').value = '';
  app.input('ag_shop').value = '';
  app.clickGenerate();
  const list2 = app.LD._auto.list;
  assert.equal(list2.length, 25);
  for (const d of list2) {
    assert.equal(d.ok, true, d.name + ' with empty optional fields: ' + d.reason);
    assert.equal(d.els.some(e => e.type === 'text' && e.text.includes('₹850')), false, d.name + ' skips empty making');
    assert.equal(d.els.some(e => e.type === 'text' && e.text.includes('AB1234')), false, d.name + ' skips empty HUID');
    assert.equal(d.els.some(e => e.type === 'text' && e.text.includes('Mexigo')), false, d.name + ' skips empty shop');
  }
  const making = list2.find(x => x.id === 't15-making-left');
  assert.equal(making.includedFields.includes('making'), false);
  const huid = list2.find(x => x.id === 't20-huid-left');
  assert.equal(huid.includedFields.includes('huid'), false);
  const shop = list2.find(x => x.id === 't07-shop-header-left');
  assert.equal(shop.includedFields.includes('shopName'), false);
});

test('Auto-Generate Code type selector drives Auto, Barcode, QR and Data Matrix results', () => {
  const app = loadInteractionRenderer();
  app.LD.autoSheet();
  autoFill(app, {
    ag_size: '92x12',
    ag_shop: 'Mexigo',
    ag_item: 'Ring',
    ag_purity: '22K 916',
    ag_gross: '8.420 g',
    ag_net: '7.950 g',
    ag_price: '₹2,450',
    ag_making: '',
    ag_huid: '',
    ag_code: '123456789012',
    ag_codetype: 'datamatrix'
  });
  app.clickGenerate();
  assert.ok(app.LD._auto.list.every(d => d.ok && d.codeUsed === 'datamatrix' && !d.codeFallback && !d.warning));

  app.input('ag_codetype').value = 'barcode';
  app.clickGenerate();
  let list = app.LD._auto.list;
  assert.ok(list.every(d => d.ok && d.codeUsed === 'datamatrix' && d.codeFallback));
  assert.ok(list.every(d => d.warning === Samples.BARCODE_FALLBACK_NOTE));
  assert.match(app.grid.innerHTML, /Barcode does not fit this size - using Data Matrix/);

  app.input('ag_codetype').value = 'qr';
  app.clickGenerate();
  list = app.LD._auto.list;
  assert.ok(list.every(d => d.ok && d.codeUsed === 'datamatrix' && d.qrFallback));
  assert.ok(list.every(d => d.warning === Samples.QR_FALLBACK_NOTE));
  assert.match(app.grid.innerHTML, /QR code does not fit this label - using Data Matrix/);

  app.input('ag_codetype').value = 'auto';
  app.clickGenerate();
  list = app.LD._auto.list;
  assert.ok(list.every(d => d.ok && d.codeUsed === 'datamatrix' && d.codeFallback));
  assert.ok(list.every(d => d.warning.indexOf(Samples.BARCODE_FALLBACK_NOTE) === -1));

  app.input('ag_size').value = '100x15';
  app.input('ag_code').value = '123456';
  app.input('ag_codetype').value = 'barcode';
  app.clickGenerate();
  list = app.LD._auto.list;
  assert.ok(list.every(d => d.ok));
  const barcodeList = list.filter(d => d.codeUsed === 'barcode');
  const barcodeFallback = list.filter(d => d.codeUsed === 'datamatrix');
  assert.equal(barcodeList.length, 24, '24 templates fit a 6-digit barcode on 100x15');
  assert.equal(barcodeFallback.length, 1, 'the narrow code column falls back to Data Matrix');
  assert.equal(barcodeFallback[0].id, 't25-two-col-both-sides');
  assert.equal(barcodeFallback[0].codeFallback, true);
  assert.equal(barcodeFallback[0].warning, Samples.BARCODE_FALLBACK_NOTE);
  assert.ok(barcodeList.every(d => !d.codeFallback && !d.warning));
  assert.ok(barcodeList.every(d => d.els.some(e => e.type === 'barcode' && e.sym === 'code128' && e.text === '123456')));

  app.input('ag_code').value = 'https://x.co/1';
  app.input('ag_codetype').value = 'qr';
  app.clickGenerate();
  list = app.LD._auto.list;
  assert.ok(list.every(d => d.ok));
  const qrList = list.filter(d => d.codeUsed === 'qr');
  const qrFallback = list.filter(d => d.codeUsed === 'datamatrix');
  assert.equal(qrList.length, 23, '23 templates fit a QR code on 100x15');
  assert.equal(qrFallback.length, 2, 'the two narrow code columns fall back to Data Matrix');
  assert.deepEqual(plain(qrFallback.map(d => d.id).sort()), ['t22-logo-code-left', 't23-text-left-code-right-text']);
  assert.ok(qrFallback.every(d => d.qrFallback && d.warning === Samples.QR_FALLBACK_NOTE));
  assert.ok(qrList.every(d => !d.qrFallback && !d.warning));
  assert.ok(qrList.every(d => d.els.some(e => e.type === 'qr' && e.text === 'https://x.co/1')));
  assert.ok(qrFallback.every(d => d.els.some(e => e.type === 'barcode' && e.sym === 'datamatrix' && e.text === 'https://x.co/1')));
});

test('Auto-Generate Show code text switch is off by default and adds a separate code text element when on', () => {
  const app = loadInteractionRenderer();
  app.LD.autoSheet();
  autoFill(app, {
    ag_size: '100x15',
    ag_shop: 'Mexigo',
    ag_item: 'Ring',
    ag_purity: '22K 916',
    ag_gross: '8.420 g',
    ag_net: '7.950 g',
    ag_price: '₹2,450',
    ag_making: '',
    ag_huid: '',
    ag_code: '123456',
    ag_codetype: 'datamatrix'
  });
  app.clickGenerate();
  assert.equal(app.LD._auto.showCodeText, false);
  assert.ok(app.LD._auto.list.every(d => d.ok && d.els.some(e => e.role === 'code')));
  assert.ok(app.LD._auto.list.every(d => !d.els.some(e => e.humanCode)));
  assert.ok(app.LD._auto.list.every(d => d.includedFields.includes('codeText') === false));

  app.input('ag_showcodetext').checked = true;
  app.clickGenerate();
  assert.equal(app.LD._auto.showCodeText, true);
  const list = app.LD._auto.list;
  assert.equal(list.length, 25);
  for (const d of list) {
    assert.equal(d.ok, true, d.name + ': ' + d.reason);
    const codeText = d.els.find(e => e.humanCode);
    assert.ok(codeText, d.name + ' has code text element');
    assert.equal(codeText.type, 'text', d.name + ' code text is text');
    assert.equal(codeText.field, 'codeText', d.name + ' code text field');
    assert.equal(codeText.text, '123456', d.name + ' code text value');
    assert.equal(d.includedFields.includes('codeText'), true, d.name + ' includedFields reports codeText');
    assert.equal(d.droppedFields.includes('codeText'), false, d.name + ' codeText not dropped');
  }

  app.input('ag_showcodetext').checked = false;
  app.clickGenerate();
  assert.equal(app.LD._auto.showCodeText, false);
  assert.ok(app.LD._auto.list.every(d => !d.els.some(e => e.humanCode)));
});

test('Auto-Generate keeps Code data exactly and reports a short note when it cannot fit', () => {
  const app = loadInteractionRenderer();
  app.LD.autoSheet();
  autoFill(app, {
    ag_size: '100x15',
    ag_shop: 'Mexigo',
    ag_item: 'Ring',
    ag_purity: '22K 916',
    ag_gross: '8.420 g',
    ag_net: '7.950 g',
    ag_price: '₹2,450',
    ag_making: '',
    ag_huid: '',
    ag_code: '  Hello World  ',
    ag_codetype: 'datamatrix'
  });
  app.input('ag_showcodetext').checked = true;
  app.clickGenerate();
  assert.equal(app.LD._auto.v.code, '  Hello World  ', 'raw code data keeps leading and trailing spaces');
  assert.equal(app.LD._auto.fields.code, '  Hello World  ', 'fields.code keeps exact data');
  assert.equal(app.LD._auto.fields.codeText, '  Hello World  ', 'fields.codeText keeps exact data');
  let keptCodeText = 0;
  for (const d of app.LD._auto.list) {
    assert.equal(d.ok, true, d.name + ': ' + d.reason);
    const code = d.els.find(e => e.role === 'code');
    assert.equal(code.text, '  Hello World  ', d.name + ' encoded data exact');
    const codeText = d.els.find(e => e.humanCode);
    if (codeText) {
      keptCodeText++;
      assert.equal(codeText.text, '  Hello World  ', d.name + ' code text exact');
    } else {
      assert.ok(d.droppedFields.includes('codeText'), d.name + ' dropped code text is reported');
      assert.ok(d.warning.indexOf('Omitted to fit: Code') >= 0, d.name + ' dropped code text note');
    }
  }
  assert.ok(keptCodeText >= 20, 'most templates keep the code text');

  app.input('ag_code').value = 'https://mexigo.app/label/' + 'x'.repeat(200);
  app.input('ag_codetype').value = 'datamatrix';
  app.clickGenerate();
  assert.ok(app.LD._auto.list.every(d => !d.ok));
  assert.ok(app.LD._auto.list.every(d => d.warning === Samples.CODE_DATA_FIT_NOTE));
  assert.match(app.grid.innerHTML, /Code data does not fit this label/);
  assert.equal(app.LD._auto.fields.code, 'https://mexigo.app/label/' + 'x'.repeat(200), 'overlong data is not clipped');

  app.input('ag_size').value = '100x15';
  app.input('ag_code').value = 'https://x.co/1';
  app.input('ag_codetype').value = 'qr';
  app.clickGenerate();
  const qrList = app.LD._auto.list;
  assert.ok(qrList.every(d => d.ok && (d.codeUsed === 'qr' || d.qrFallback)));
  assert.ok(qrList.every(d => d.els.find(e => e.role === 'code').text === 'https://x.co/1'));
  assert.ok(qrList.every(d => d.droppedFields.includes('codeText') && d.warning.indexOf('Omitted to fit: Code') >= 0));
  assert.ok(qrList.every(d => !d.els.some(e => e.humanCode)));
});

test('Auto-Generate stores the logo on the device, reuses it across sessions and falls back to the shop name', () => {
  const shared = new Map();
  const app = loadInteractionRenderer(shared);
  assert.equal(app.LD.autoLogoGet(), null);
  const logo = { src: 'data:image/png;base64,AAAA', aspect: 2, naturalWmm: 20, naturalHmm: 10 };
  const saved = app.LD.autoLogoSet(logo);
  assert.deepEqual(plain(saved), logo);
  assert.deepEqual(JSON.parse(shared.get('mx_auto_logo_v1')), logo);
  assert.deepEqual(plain(app.LD.autoLogoGet()), logo);
  app.LD.autoSheet();
  assert.match(app.sheetHtml, /aglogo-prev/);
  assert.match(app.sheetHtml, /data:image\/png;base64,AAAA/);
  assert.match(app.sheetHtml, /Logo saved on this device/);

  autoFill(app, {
    ag_size: '100x15',
    ag_shop: 'Mexigo',
    ag_item: 'Ring',
    ag_purity: '22K 916',
    ag_gross: '8.420 g',
    ag_net: '7.950 g',
    ag_price: '₹2,450',
    ag_making: '',
    ag_huid: '',
    ag_code: '123456',
    ag_codetype: 'datamatrix'
  });
  app.clickGenerate();
  for (const id of ['t05-logo-top-left', 't06-logo-top-right', 't22-logo-code-left']) {
    const d = app.LD._auto.list.find(x => x.id === id);
    assert.equal(d.ok, true, id + ': ' + d.reason);
    const img = d.els.find(e => e.role === 'logo');
    assert.ok(img, id + ' has logo image');
    assert.equal(img.type, 'image');
    assert.equal(img.src, logo.src);
    assert.equal(d.els.some(e => e.type === 'text' && e.text === 'Mexigo'), false, id + ' logo replaces shop name');
  }

  const app2 = loadInteractionRenderer(shared);
  assert.deepEqual(plain(app2.LD.autoLogoGet()), logo, 'logo persists on the device across sessions');
  app2.LD.autoSheet();
  assert.match(app2.sheetHtml, /data:image\/png;base64,AAAA/);
  app2.LD.autoLogoClear();
  assert.equal(app2.LD.autoLogoGet(), null);
  assert.equal(shared.has('mx_auto_logo_v1'), false);
  app2.LD.autoSheet();
  assert.match(app2.sheetHtml, /No logo — shop name will be shown/);
  autoFill(app2, {
    ag_size: '100x15',
    ag_shop: 'Mexigo',
    ag_item: 'Ring',
    ag_purity: '22K 916',
    ag_gross: '8.420 g',
    ag_net: '7.950 g',
    ag_price: '₹2,450',
    ag_making: '',
    ag_huid: '',
    ag_code: '123456',
    ag_codetype: 'datamatrix'
  });
  app2.clickGenerate();
  for (const id of ['t05-logo-top-left', 't06-logo-top-right', 't22-logo-code-left']) {
    const d = app2.LD._auto.list.find(x => x.id === id);
    assert.equal(d.ok, true, id + ': ' + d.reason);
    assert.equal(d.els.some(e => e.role === 'logo'), false, id + ' no logo image');
    assert.ok(d.els.some(e => e.type === 'text' && e.text === 'Mexigo'), id + ' falls back to shop name');
  }
});

test('Auto-Generate uses label-samples printable areas for every stock size', () => {
  const LD = RENDER.LD;
  for (const [w, h] of AUTO_SIZES) {
    const expected = Samples.printWidthFor(w, h).total;
    const v = autoValues();
    const list = LD.autoDesigns(w, h, v, { codeType: 'datamatrix' });
    assert.equal(list.length, 25);
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      assert.equal(d.ok, true, w + 'x' + h + ' ' + d.name + ': ' + d.reason);
      assert.equal(d.printable.total, expected, w + 'x' + h + ' ' + d.name + ' printable total');
      assert.equal(d.label.rattail.printW, expected, w + 'x' + h + ' ' + d.name + ' rattail printW');
      const T = LD.autoT({ w, h, v, fields: LD.autoFields(v), list }, i);
      assert.equal(T.rattail.printW, expected, w + 'x' + h + ' ' + d.name + ' autoT printW');
      assert.equal(LD.getPrintArea(T).tailStart, expected, w + 'x' + h + ' ' + d.name + ' getPrintArea');
    }
  }
});

test('Auto-Generate Preview, Use and Print share the same compiled label and geometry', async () => {
  const LD = RENDER.LD;
  const w = 92, h = 12, v = autoValues({ code: '123456' });
  const list = LD.autoDesigns(w, h, v, { codeType: 'auto' });
  const a = { w, h, v, fields: LD.autoFields(v), list };
  const oldOpen = LD.open, oldPrint = LD.printSheet, oldAuto = LD._auto;
  let printed = null;
  try {
    LD._auto = a;
    LD.open = () => {};
    LD.printSheet = function () { printed = this.T; };
    for (const idx of [0, 1, 3, 4, 24]) {
      const d = list[idx];
      const preview = LD.autoT(a, idx);
      assert.deepEqual(plain(preview.els), plain(d.els), d.name + ' preview elements');
      assert.deepEqual(plain(preview.rattail), plain(d.label.rattail), d.name + ' preview rattail');
      assert.deepEqual(plain(preview.printArea || null), plain(d.label.printArea || null), d.name + ' preview printArea');
      const bmp = await LD.bitmap(preview, a.fields, 200);
      assert.ok(autoDarkPixels(bmp) > 50, d.name + ' preview must never be blank');
      LD.autoPick(idx, 0);
      const used = LD.T;
      assert.deepEqual(plain(used.els), plain(preview.els), d.name + ' Use must match preview');
      assert.deepEqual(plain(used.rattail), plain(preview.rattail), d.name + ' Use rattail');
      assert.deepEqual(plain(used.printArea || null), plain(preview.printArea || null), d.name + ' Use printArea');
      assert.equal(used.warning, preview.warning);
    }
    const preview = LD.autoT(a, 24);
    LD.autoPick(24, 1);
    await new Promise(r => setTimeout(r, 220));
    assert.ok(printed, 'Print action must open the print sheet');
    assert.deepEqual(plain(printed.els), plain(preview.els), 'Print must match preview elements');
    assert.deepEqual(plain(printed.rattail), plain(preview.rattail), 'Print rattail');
    assert.deepEqual(plain(printed.printArea || null), plain(preview.printArea || null), 'Print printArea');
  } finally {
    LD.open = oldOpen;
    LD.printSheet = oldPrint;
    LD._auto = oldAuto;
  }
});

test('Auto-Generate button clicks render 25 cards and previews, and Use/Print match preview', async () => {
  const app = loadInteractionRenderer();
  app.LD.autoSheet();
  autoFill(app, {
    ag_size: '92x12',
    ag_shop: 'Mexigo',
    ag_item: 'Ring',
    ag_purity: '22K 916',
    ag_gross: '8.420 g',
    ag_net: '7.950 g',
    ag_price: '₹2,450',
    ag_making: '₹850',
    ag_huid: 'AB1234',
    ag_code: '123456',
    ag_codetype: 'auto'
  });
  app.clickGenerate();
  assert.equal(app.grid.querySelectorAll('.acard').length, 25);
  assert.equal(app.grid._cardButtons.length, 50);

  await waitFor(() => {
    for (let i = 0; i < 25; i++) {
      const cv = app.input('agc_' + i);
      if (!cv || !(cv.width > 0)) return false;
    }
    return true;
  }, 4000);
  const expectedW = Math.round(92 * 200 / 25.4);
  const expectedH = Math.round(12 * 200 / 25.4);
  for (let i = 0; i < 25; i++) {
    const cv = app.input('agc_' + i);
    assert.equal(cv.width, expectedW, 'preview ' + i + ' must show the full compiled label width');
    assert.equal(cv.height, expectedH, 'preview ' + i + ' must show the full compiled label height');
    assert.ok(autoDarkPixels(cv) > 20, 'preview ' + i + ' must not be blank');
  }

  const oldOpen = app.LD.open, oldPrint = app.LD.printSheet;
  let printed = null;
  app.LD.open = () => {};
  app.LD.printSheet = function () { printed = this.T; };
  try {
    const preview0 = app.LD.autoT(app.LD._auto, 0);
    app.cardButton(0, 'use').click();
    assert.deepEqual(plain(app.LD.T.els), plain(preview0.els), 'Use button must match preview');
    assert.deepEqual(plain(app.LD.T.rattail), plain(preview0.rattail), 'Use button rattail');
    assert.deepEqual(plain(app.LD.T.printArea || null), plain(preview0.printArea || null), 'Use button printArea');
    assert.equal(app.DB.d.labels[0].id, 'saved-old', 'existing saved label must stay unchanged');
    assert.equal(app.DB.d.labels[0].name, 'Old saved label');
    assert.equal(app.DB.d.labels.length, 2);

    const preview1 = app.LD.autoT(app.LD._auto, 1);
    app.cardButton(1, 'print').click();
    await new Promise(r => setTimeout(r, 220));
    assert.ok(printed, 'Print button must open the print sheet');
    assert.deepEqual(plain(printed.els), plain(preview1.els), 'Print button must match preview');
    assert.deepEqual(plain(printed.rattail), plain(preview1.rattail), 'Print button rattail');
    assert.deepEqual(plain(printed.printArea || null), plain(preview1.printArea || null), 'Print button printArea');
    assert.equal(app.DB.d.labels[0].id, 'saved-old');
    assert.equal(app.DB.d.labels.length, 3);
  } finally {
    app.LD.open = oldOpen;
    app.LD.printSheet = oldPrint;
  }
});

test('Auto-Generate shows per-template errors when the required code is missing', () => {
  const app = loadInteractionRenderer();
  app.LD.autoSheet();
  autoFill(app, {
    ag_size: '92x12',
    ag_shop: 'Mexigo',
    ag_item: 'Ring',
    ag_purity: '22K 916',
    ag_gross: '8.420 g',
    ag_net: '7.950 g',
    ag_price: '₹2,450',
    ag_making: '',
    ag_huid: '',
    ag_code: '',
    ag_codetype: 'auto'
  });
  app.clickGenerate();
  assert.equal(app.grid.querySelectorAll('.acard').length, 25);
  assert.equal(app.LD._auto.list.length, 25);
  assert.ok(app.LD._auto.list.every(d => !d.ok));
  assert.match(app.grid.innerHTML, /Code is required/);
});

test('Auto-Generate preview failure fallback draws a visible message instead of a blank canvas', () => {
  const LD = RENDER.LD;
  const cv = createMockCanvas();
  LD.autoThumbFail(cv, 'Preview unavailable — tap Generate to retry');
  assert.equal(cv.width, 320);
  assert.equal(cv.height, 90);
  const px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  let dark = 0;
  for (let k = 0; k < px.length; k += 4) if (px[k] < 100) dark++;
  assert.ok(dark > 20, 'fallback message must render visible text');
});

test('Auto-Generate cards stay one per row and previews render in batches', () => {
  const css = fs.readFileSync(path.join(ROOT, 'pos.css'), 'utf8');
  assert.match(css, /\.agrid\{display:grid;grid-template-columns:1fr;/);
  const src = fs.readFileSync(path.join(ROOT, 'labeldesign.js'), 'utf8');
  assert.match(src, /async autoThumbs\(token\)/);
  assert.match(src, /batch=3/);
  assert.match(src, /setTimeout\(r,0\)/);
});

test('Auto-Generate shows a visible English error when generation fails', () => {
  const app = loadInteractionRenderer();
  app.LD.autoSheet();
  const original = app.LD.autoDesigns;
  app.LD.autoDesigns = () => { throw new Error('forced failure'); };
  const oldError = console.error;
  console.error = () => {};
  try {
    app.clickGenerate();
  } finally {
    console.error = oldError;
    app.LD.autoDesigns = original;
  }
  assert.equal(app.grid.querySelectorAll('.acard').length, 0);
  assert.match(app.grid.innerHTML, /role="alert"/);
  assert.match(app.grid.innerHTML, /Could not generate designs\. Please try again\./);
});

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Fit = require('../js/label-fit.js');
const Samples = require('../js/label-samples.js');
const Codecs = require('../js/label-codecs.js');

const ROOT = path.join(__dirname, '..');
const DPI = 203;
const EPS = 1e-4;
const SIZE_LABEL = size => size[0] + 'x' + size[1];
const CORE_FIELDS = ['shopName', 'item', 'purity', 'price'];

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
    fs.readFileSync(path.join(ROOT, 'barcode.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(ROOT, 'labeldesign.js'), 'utf8') +
    '\n__LD=LD;';
  vm.runInContext(src, sb, { filename: 'renderer-bundle.js' });
  return { LD: sb.__LD };
}

const RENDER = loadRenderer();

function allCases() {
  const cases = [];
  for (const size of Samples.JEWEL_SIZES) {
    for (const design of Samples.DESIGNS) {
      cases.push({
        design: design,
        size: size,
        res: Samples.compileSample(design.id, size, Samples.SAMPLE_FIELDS)
      });
    }
  }
  return cases;
}

const CASES = allCases();

const CONTENT_FIELDS = Object.freeze({
  A: Object.freeze(['item', 'purity', 'weight', 'price']),
  B: Object.freeze(['item', 'purity', 'grossWeight', 'netWeight']),
  C: Object.freeze(['shopName', 'item', 'purity', 'price']),
  D: Object.freeze(['item', 'purity', 'weight', 'making']),
  E: Object.freeze(['item', 'purity', 'weight', 'huid'])
});

const FIELD_LABELS = Object.freeze({
  shopName: 'Shop', item: 'Item', purity: 'Purity', weight: 'Weight',
  grossWeight: 'Gross', netWeight: 'Net', price: 'Price', making: 'Making',
  huid: 'HUID', codeText: 'Code'
});

const EXPECTED_PRINT_WIDTHS = Object.freeze({
  '100x15': 58,
  '92x12': 50,
  '100x12': 55,
  '92x15': 55,
  '90x15': 55,
  '90x12': 55,
  '63x11': 38
});

function resFor(design, size, fields, options) {
  const res = Samples.compileSample(design.id, size, fields || Samples.SAMPLE_FIELDS, options);
  assert.equal(res.ok, true, design.id + ' ' + SIZE_LABEL(size) + ': ' + res.reason);
  return res;
}

function frontEls(res) {
  const fold = res.label.rattail.fold;
  return res.els.filter(e => e.x < fold);
}

function backEls(res) {
  const fold = res.label.rattail.fold;
  return res.els.filter(e => e.x >= fold);
}

function frontTexts(res) {
  return frontEls(res).filter(e => e.type === 'text');
}

function rowsByY(els) {
  const map = new Map();
  for (const e of els) {
    const key = Math.round(e.y * 1000) / 1000;
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(e);
  }
  return [...map.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([y, items]) => ({ y, items }));
}

function bounds(els) {
  return {
    xMin: Math.min.apply(null, els.map(e => e.x)),
    xMax: Math.max.apply(null, els.map(e => e.x + e.w)),
    yMin: Math.min.apply(null, els.map(e => e.y)),
    yMax: Math.max.apply(null, els.map(e => e.y + e.h))
  };
}

function contentFields(design) {
  return CONTENT_FIELDS[design.contentId];
}

function expectedIncluded(design) {
  return contentFields(design).concat(['codeText']);
}

function dropOrder(design) {
  const content = Samples.CONTENT_SETS.find(c => c.id === design.contentId);
  return contentFields(design).slice().sort((a, b) => content.priority[a] - content.priority[b]);
}

function assertGeometry(res, size, tag) {
  const fold = res.label.rattail.fold;
  const tailStart = res.label.rattail.printW;
  const boxes = res.els.map(e => ({ id: e.id, b: Fit.bbox(e) }));
  for (const item of boxes) {
    const id = tag + ' ' + item.id;
    const b = item.b;
    assert.ok(b.w > 0 && b.h > 0, id + ' has positive size');
    const onFront = b.x + b.w <= fold - 1 + EPS;
    const onBack = b.x >= fold + 1 - EPS;
    assert.ok(onFront || onBack, id + ' crosses fold or 1 mm fold margin: ' + JSON.stringify(b));
    if (onFront) {
      assert.ok(b.x >= 1 - EPS, id + ' front left margin');
    } else {
      assert.ok(b.x >= fold + 1 - EPS, id + ' back left margin');
    }
    assert.ok(b.x + b.w <= tailStart - 1 + EPS, id + ' right/tail margin');
    assert.ok(b.y >= 1 - EPS, id + ' top margin');
    assert.ok(b.y + b.h <= size[1] - 1 + EPS, id + ' bottom margin');
  }
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i].b, b = boxes[j].b;
      const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ix > EPS && iy > EPS) {
        assert.fail(tag + ': ' + boxes[i].id + ' overlaps ' + boxes[j].id + ' by ' +
          ix.toFixed(3) + 'x' + iy.toFixed(3) + ' mm');
      }
    }
  }
}

test('25 templates are 5 layouts x 5 content sets, numbered 1-25', () => {
  assert.equal(Samples.LAYOUTS.length, 5);
  assert.equal(Samples.CONTENT_SETS.length, 5);
  assert.equal(Samples.DESIGNS.length, 25);
  assert.deepEqual(Samples.DESIGNS.map(d => d.number), Array.from({ length: 25 }, (_, i) => i + 1));
  assert.equal(new Set(Samples.DESIGNS.map(d => d.id)).size, 25);
  assert.equal(new Set(Samples.DESIGNS.map(d => d.layoutId + ':' + d.contentId)).size, 25);
  assert.equal(Samples.compileAll([100, 15], Samples.SAMPLE_FIELDS).length, 25);
  for (let i = 0; i < Samples.DESIGNS.length; i++) {
    const d = Samples.DESIGNS[i];
    assert.equal(d.layoutId, Math.floor(i / 5) + 1, d.id + ' layout order');
    assert.equal(d.contentId, 'ABCDE'[i % 5], d.id + ' content order');
    assert.ok(d.name.indexOf(String(d.number).padStart(2, '0')) === 0, d.id + ' numbered name');
    assert.ok(d.summary.length > 0, d.id + ' summary');
  }
});

test('printable areas default to 50 mm for 92x12 and 58 mm for 100x15; other stock sizes keep current values', () => {
  assert.deepEqual(Samples.SAMPLE_SIZES, [[92, 12], [100, 15]]);
  for (const size of Samples.JEWEL_SIZES) {
    const key = SIZE_LABEL(size);
    const expected = EXPECTED_PRINT_WIDTHS[key];
    const pw = Samples.printWidthFor(size[0], size[1]);
    assert.equal(pw.total, expected, key + ' total');
    assert.equal(pw.front, expected / 2, key + ' front');
    assert.equal(pw.back, expected / 2, key + ' back');
  }
  for (const c of CASES) {
    const tag = c.design.id + ' ' + SIZE_LABEL(c.size);
    const expected = EXPECTED_PRINT_WIDTHS[SIZE_LABEL(c.size)];
    assert.equal(c.res.printable.total, expected, tag + ' printable total');
    assert.equal(c.res.printable.front, expected / 2, tag + ' printable front');
    assert.equal(c.res.printable.back, expected / 2, tag + ' printable back');
    assert.equal(c.res.label.rattail.printW, expected, tag + ' rattail printW');
    assert.equal(c.res.label.rattail.fold, expected / 2, tag + ' rattail fold');
  }
});

test('all 25 templates compile and pass strict preflight on all 7 jewellery sizes', () => {
  assert.equal(CASES.length, 175);
  for (const c of CASES) {
    const tag = c.design.id + ' ' + SIZE_LABEL(c.size);
    assert.equal(c.res.ok, true, tag + ': ' + c.res.reason);
    assert.equal(c.res.preflight.ok, true, tag + ' preflight issues: ' + JSON.stringify(c.res.preflight.issues));
    assert.deepEqual(c.res.blockers, []);
    assert.equal(c.res.label.w, c.size[0], tag);
    assert.equal(c.res.label.h, c.size[1], tag);
    assert.ok(c.res.els.length > 0, tag);
    assert.equal(c.res.els.some(e => e.type === 'line'), false, tag + ' has no decorative lines');
    assert.equal(c.res.els.filter(e => e.role === 'code').length, 1, tag + ' has one Data Matrix');
    assert.equal(c.res.els.filter(e => e.humanCode).length, 1, tag + ' has one code number');
    for (const t of c.res.els.filter(e => e.type === 'text')) {
      assert.ok(+t.fs >= 1.8 - EPS, tag + ' ' + t.id + ' font ' + t.fs + ' mm below 1.8 mm');
      assert.ok(+t.fs >= Fit.EFFECTIVE_TEXT_FLOORS.secondary - EPS,
        tag + ' ' + t.id + ' font ' + t.fs + ' mm below the secondary floor');
      assert.equal(+t.fit || 0, 0, tag + ' ' + t.id + ' must not use shrink-to-fit');
      assert.equal(t.font, 'sans', tag + ' ' + t.id + ' uses the shared sans family');
      assert.notEqual(t.inv, 1, tag + ' ' + t.id + ' is solid black, not knockout');
    }
  }
});

test('elements stay inside the 1 mm margin, clear of fold and tail, and never overlap on all 175 cases', () => {
  for (const c of CASES) {
    assertGeometry(c.res, c.size, c.design.id + ' ' + SIZE_LABEL(c.size));
  }
});

test('side 1 uses at most 3 lines, is vertically centred, and follows each layout alignment rule', () => {
  for (const c of CASES) {
    const tag = c.design.id + ' ' + SIZE_LABEL(c.size);
    const res = c.res;
    const front = frontTexts(res);
    assert.ok(front.length > 0, tag + ' has side 1 text');
    const rows = rowsByY(front);
    assert.ok(rows.length <= 3, tag + ' has ' + rows.length + ' lines (max 3)');

    const fb = bounds(front);
    assert.ok(Math.abs((fb.yMin + fb.yMax) / 2 - c.size[1] / 2) < 0.01, tag + ' front block vertically centred');
    const bb = bounds(backEls(res));
    assert.ok(Math.abs((bb.yMin + bb.yMax) / 2 - c.size[1] / 2) < 0.01, tag + ' back block vertically centred');

    const layout = c.design.layoutId;
    if (layout === 1 || layout === 2 || layout === 4) {
      const expectedAl = layout === 2 ? 'c' : 'l';
      const first = front[0];
      for (const t of front) {
        assert.equal(t.al, expectedAl, tag + ' ' + t.id + ' alignment');
        assert.ok(Math.abs(t.x - first.x) < EPS, tag + ' ' + t.id + ' shares left edge');
        assert.ok(Math.abs(t.w - first.w) < EPS, tag + ' ' + t.id + ' shares line width');
        assert.ok(Math.abs(t.fs - first.fs) < EPS, tag + ' ' + t.id + ' equal line size');
        if (layout === 4) {
          assert.equal(t.b, rows[0].items.indexOf(t) >= 0 ? 1 : 0, tag + ' ' + t.id + ' bold-first rule');
        } else {
          assert.equal(t.b, 0, tag + ' ' + t.id + ' regular weight');
        }
      }
      for (let i = 2; i < rows.length; i++) {
        const p1 = rows[1].y - rows[0].y;
        const p2 = rows[i].y - rows[i - 1].y;
        assert.ok(Math.abs(p1 - p2) < 0.002, tag + ' equal line pitch');
      }
    } else if (layout === 3) {
      const bold = front.filter(t => t.b === 1);
      assert.equal(bold.length, 1, tag + ' has one highlight line');
      const hi = bold[0];
      for (const t of front) {
        if (t === hi) continue;
        assert.equal(t.b, 0, tag + ' ' + t.id + ' supporting line is regular');
        assert.ok(hi.fs > t.fs + EPS, tag + ' highlight is larger than supporting lines');
      }
      const content = Samples.CONTENT_SETS.find(x => x.id === c.design.contentId);
      const highlightValue = Samples.SAMPLE_FIELDS[content.highlight];
      assert.ok(hi.text.indexOf(highlightValue) >= 0, tag + ' highlight shows ' + content.highlight);
    } else if (layout === 5) {
      const labels = front.filter(t => t.field === undefined);
      const values = front.filter(t => t.field !== undefined);
      assert.equal(labels.length, values.length, tag + ' label/value pairs');
      assert.ok(labels.length > 0 && labels.length <= 3, tag + ' has 1-3 rows');
      const labelX = labels[0].x;
      const valueRight = values[0].x + values[0].w;
      const fs0 = labels[0].fs;
      for (const l of labels) {
        assert.equal(l.al, 'l', tag + ' label left aligned');
        assert.ok(Math.abs(l.x - labelX) < EPS, tag + ' labels share left edge');
        assert.ok(Math.abs(l.fs - fs0) < EPS, tag + ' labels share size');
      }
      for (const v of values) {
        assert.equal(v.al, 'r', tag + ' value right aligned');
        assert.ok(Math.abs((v.x + v.w) - valueRight) < EPS, tag + ' values share right edge');
        assert.ok(Math.abs(v.fs - fs0) < EPS, tag + ' values share size');
      }
      assert.ok(Math.abs(labelX - 1) < EPS, tag + ' labels start at 1 mm left margin');
      assert.ok(Math.abs(valueRight - (res.label.rattail.fold - 1)) < EPS, tag + ' values end at 1 mm right margin');
      for (const row of rows) {
        assert.equal(row.items.length, 2, tag + ' each row has label and value');
        const l = row.items.find(t => t.field === undefined);
        const v = row.items.find(t => t.field !== undefined);
        assert.ok(l && v, tag + ' row has label and value');
        assert.ok(Math.abs(l.y - v.y) < EPS, tag + ' label/value row aligned');
        assert.ok(v.x > l.x + l.w - EPS, tag + ' value column clears label column');
      }
    }
  }
});

test('side 2 has one Data Matrix and a centred code number on every size', () => {
  for (const c of CASES) {
    const tag = c.design.id + ' ' + SIZE_LABEL(c.size);
    const res = c.res;
    const back = backEls(res);
    const dms = back.filter(e => e.role === 'code');
    const codes = back.filter(e => e.humanCode);
    assert.equal(dms.length, 1, tag + ' has one Data Matrix');
    assert.equal(codes.length, 1, tag + ' has one code number');
    assert.equal(back.filter(e => e.type === 'text').length, 1, tag + ' has only the code text on side 2');
    const dm = dms[0];
    const code = codes[0];

    assert.equal(dm.type, 'barcode');
    assert.equal(dm.sym, 'datamatrix');
    assert.equal(dm.text, Samples.SAMPLE_FIELDS.code);
    assert.ok(Math.abs(dm.w - dm.h) < EPS, tag + ' Data Matrix must be square');
    assert.ok(dm.qz >= 1, tag + ' quiet zone >= 1 module');
    const metrics = Fit.datamatrixMetrics(Samples.SAMPLE_FIELDS.code, { dpi: DPI, qz: dm.qz });
    assert.equal(metrics.ok, true, tag + ' Data Matrix metrics valid');
    assert.equal(dm.moduleTier, 'preferred', tag + ' uses preferred 3-dot module');
    assert.ok(dm.moduleDots >= metrics.preferredDotsPerModule, tag + ' module dots below preferred tier');
    assert.ok(dm.moduleMm >= metrics.preferredModuleMm - EPS, tag + ' module size below preferred tier');
    assert.ok(dm.w >= metrics.preferredSideMm - EPS, tag + ' symbol side below preferred tier');
    assert.equal(dm.quietModulesEach, 1, tag + ' one-module quiet zone on each side');
    assert.equal(dm.totalModulesPerSide, metrics.totalModulesPerSide, tag);
    assert.equal(dm.modulesPerSide, metrics.modulesPerSide, tag);

    const matrix = Codecs.datamatrixMatrix(Samples.SAMPLE_FIELDS.code, { qz: dm.qz });
    assert.equal(matrix.ok, true, tag + ' ECC200 encode');
    const decoded = matrix.decode();
    assert.equal(decoded.ok, true, tag + ' ECC200 self-check');
    assert.equal(decoded.ecValid, true, tag + ' ECC200 error correction valid');
    assert.equal(decoded.value, Samples.SAMPLE_FIELDS.code, tag + ' decoded code matches');

    assert.equal(code.type, 'text');
    assert.equal(code.field, 'codeText');
    assert.equal(code.text, Samples.SAMPLE_FIELDS.codeText);
    assert.equal(code.al, 'c', tag + ' code line centred');
    assert.equal(code.font, 'sans', tag + ' code uses the shared sans family');
    assert.notEqual(code.inv, 1, tag + ' code line is solid black');
    for (const t of res.els.filter(e => e.type === 'text')) {
      assert.equal(t.font, code.font, tag + ' ' + t.id + ' shares the code font family');
      assert.notEqual(t.inv, 1, tag + ' ' + t.id + ' is solid black, not knockout');
    }

    const fold = res.label.rattail.fold;
    const tailStart = res.label.rattail.printW;
    assert.ok(Math.abs(code.x - (fold + 1)) < EPS, tag + ' code box starts at the back 1 mm margin');
    assert.ok(Math.abs((code.x + code.w) - (tailStart - 1)) < EPS, tag + ' code box ends at the back 1 mm margin');
    assert.ok(Math.abs((code.x + code.w / 2) - ((fold + tailStart) / 2)) < EPS,
      tag + ' code centred across the whole flap 2 block');
    assert.ok(code.y >= dm.y + dm.h - EPS, tag + ' code clears the Data Matrix');
    assert.ok(Fit.modelMeasureText(code.text, code.fs, { b: code.b }) <= code.w + EPS,
      tag + ' code fits its box without shrinking');
    assert.ok(code.fs >= Fit.EFFECTIVE_TEXT_FLOORS.secondary - EPS, tag + ' code above text floor');
  }
});

test('an overlong code number is dropped cleanly with a short note, never squeezed', () => {
  const long = Object.assign({}, Samples.SAMPLE_FIELDS, {
    codeText: '1234567890123456789012345678901234567890'
  });
  for (const size of [[63, 11], [92, 12], [100, 15]]) {
    for (const design of Samples.DESIGNS) {
      const tag = design.id + ' ' + SIZE_LABEL(size);
      const res = resFor(design, size, long);
      assert.equal(res.preflight.ok, true, tag + ' preflight');
      assert.equal(res.els.some(e => e.humanCode), false, tag + ' code line dropped');
      assert.ok(res.droppedFields.indexOf('codeText') >= 0, tag + ' droppedFields reports codeText');
      assert.ok(res.note.indexOf('Code') >= 0, tag + ' note mentions Code');
      assert.equal(res.els.filter(e => e.role === 'code').length, 1, tag + ' Data Matrix kept');
    }
  }
});

test('content sets show their own fields and drop lowest-priority items with a short note', () => {
  for (const design of Samples.DESIGNS) {
    const res = resFor(design, [100, 15]);
    const expected = expectedIncluded(design);
    assert.deepEqual(res.includedFields.slice().sort(), expected.slice().sort(), design.id + ' included fields');
    assert.deepEqual(res.droppedFields, [], design.id + ' no drops on 100x15');
    assert.equal(res.note, '', design.id + ' no note when nothing dropped');
    const text = res.els.filter(e => e.type === 'text').map(e => e.text).join(' | ');
    for (const key of contentFields(design)) {
      assert.ok(text.indexOf(Samples.SAMPLE_FIELDS[key]) >= 0, design.id + ' shows ' + key);
    }
    const includedValues = new Set(contentFields(design).map(k => Samples.SAMPLE_FIELDS[k]));
    for (const key of ['shopName', 'item', 'purity', 'weight', 'grossWeight', 'netWeight', 'price', 'making', 'huid']) {
      if (contentFields(design).indexOf(key) >= 0) continue;
      if (includedValues.has(Samples.SAMPLE_FIELDS[key])) continue;
      assert.equal(text.indexOf(Samples.SAMPLE_FIELDS[key]) < 0, true, design.id + ' should not show ' + key);
    }
  }

  let droppedAny = false;
  for (const design of Samples.DESIGNS) {
    const res = resFor(design, [63, 11]);
    const expected = expectedIncluded(design);
    const dropped = res.droppedFields.slice();
    const included = res.includedFields.slice();
    assert.deepEqual(included.concat(dropped).sort(), expected.slice().sort(), design.id + ' fields partition');
    assert.equal(new Set(included.concat(dropped)).size, expected.length, design.id + ' no duplicate fields');
    const contentDropped = dropped.filter(k => k !== 'codeText');
    const order = dropOrder(design);
    assert.deepEqual(contentDropped, order.slice(0, contentDropped.length), design.id + ' drops lowest priority first');
    if (dropped.length) {
      droppedAny = true;
      const labels = dropped.map(k => FIELD_LABELS[k]);
      assert.equal(res.note, 'Omitted to fit: ' + labels.join(', '), design.id + ' note');
      assert.ok(res.note.length < 80, design.id + ' short note');
      const text = res.els.filter(e => e.type === 'text').map(e => e.text).join(' | ');
      for (const key of contentDropped) {
        assert.equal(text.indexOf(Samples.SAMPLE_FIELDS[key]) < 0, true, design.id + ' dropped ' + key + ' still shown');
      }
    } else {
      assert.equal(res.note, '', design.id + ' no note when nothing dropped');
    }
  }
  assert.ok(droppedAny, 'at least one template drops a field on 63x11');
});

test('content set B prefixes gross and net weights with G: and N:', () => {
  for (const design of Samples.DESIGNS.filter(d => d.contentId === 'B')) {
    const res = resFor(design, [100, 15]);
    const text = res.els.filter(e => e.type === 'text').map(e => e.text).join(' | ');
    assert.ok(text.indexOf('G: ' + Samples.SAMPLE_FIELDS.grossWeight) >= 0, design.id + ' gross prefix');
    assert.ok(text.indexOf('N: ' + Samples.SAMPLE_FIELDS.netWeight) >= 0, design.id + ' net prefix');
  }
});

test('custom sizes and custom printable areas auto-fit all 25 templates', () => {
  assert.deepEqual(Samples.printWidthFor(92, 12, { printArea: 44 }), { total: 44, front: 22, back: 22 });
  const cases = [
    { size: [80, 12], options: {}, expected: null },
    { size: [70, 10], options: {}, expected: null },
    { size: [60, 10], options: {}, expected: null },
    { size: [92, 12], options: { printArea: 44 }, expected: 44 },
    { size: [100, 15], options: { printArea: 50 }, expected: 50 },
    { size: [80, 12], options: { printArea: { total: 40 } }, expected: 40 },
    { size: [100, 15], options: { printArea: { total: 58, top: 1, bottom: 1 } }, expected: 58 }
  ];
  for (const c of cases) {
    for (const design of Samples.DESIGNS) {
      const tag = design.id + ' ' + SIZE_LABEL(c.size) + ' ' + JSON.stringify(c.options);
      const res = resFor(design, c.size, Samples.SAMPLE_FIELDS, c.options);
      assert.equal(res.preflight.ok, true, tag + ' preflight');
      assert.ok(res.els.length > 0, tag + ' has elements');
      assert.ok(res.printable.front > 0 && res.printable.back > 0, tag + ' has two printable sides');
      assert.ok(Math.abs(res.printable.front - res.printable.back) < EPS, tag + ' equal sides');
      if (c.expected !== null) assert.equal(res.printable.total, c.expected, tag + ' requested printable area');
      assertGeometry(res, c.size, tag);
      if (res.droppedFields.length) {
        assert.ok(res.note.indexOf('Omitted to fit:') === 0, tag + ' drop note');
      }
    }
  }
});

test('the 25 templates produce distinct layouts on 100x15 and 92x12', () => {
  for (const size of [[100, 15], [92, 12]]) {
    const prints = Samples.DESIGNS.map(design => {
      const res = resFor(design, size);
      return res.els.map(e => [
        e.id, e.type, (+e.x).toFixed(2), (+e.y).toFixed(2), (+e.w).toFixed(2), (+e.h).toFixed(2),
        e.al || '', e.b || 0, e.inv ? 1 : 0, e.sym || '', e.text || ''
      ].join('|')).join('\n');
    });
    assert.equal(new Set(prints).size, 25, 'expected 25 unique geometries at ' + SIZE_LABEL(size));
  }
});

test('real label renderer draws all 25 templates and leaves the tail blank', async () => {
  const sampleSizes = [[100, 15], [63, 11]];
  for (const design of Samples.DESIGNS) {
    for (const size of sampleSizes) {
      const res = resFor(design, size);
      const cv = await RENDER.LD.bitmap(res.label, Samples.SAMPLE_FIELDS, DPI);
      const dm = DPI / 25.4;
      assert.equal(cv.width, Math.round(size[0] * dm));
      assert.equal(cv.height, Math.round(size[1] * dm));
      const px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
      let ink = 0;
      let tailInk = 0;
      const tailX = Math.ceil(res.label.rattail.printW * dm);
      for (let y = 0; y < cv.height; y++) {
        for (let x = 0; x < cv.width; x++) {
          const i = (y * cv.width + x) * 4;
          if (px[i] < 245 || px[i + 1] < 245 || px[i + 2] < 245) {
            ink++;
            if (x >= tailX) tailInk++;
          }
        }
      }
      assert.ok(ink > 0, design.id + ' ' + SIZE_LABEL(size) + ' rendered blank');
      assert.equal(tailInk, 0, design.id + ' ' + SIZE_LABEL(size) + ' printed ink in tail');
    }
  }
});

test('label-samples.html shows all 25 numbered templates with size selector and print buttons', () => {
  const html = fs.readFileSync(path.join(ROOT, 'label-samples.html'), 'utf8');
  assert.ok(html.indexOf('S.DESIGNS.length') >= 0, 'loops over all 25 designs');
  assert.ok(html.indexOf('id="size-select"') >= 0, 'has size selector');
  assert.ok(html.indexOf('value="92x12"') >= 0, 'has 92x12 option');
  assert.ok(html.indexOf('value="100x15"') >= 0, 'has 100x15 option');
  assert.ok(html.indexOf('value="custom"') >= 0, 'has custom option');
  assert.ok(html.indexOf('id="custom-w"') >= 0 && html.indexOf('id="custom-h"') >= 0, 'has custom size inputs');
  assert.ok(html.indexOf('id="custom-area"') >= 0, 'has custom printable area input');
  assert.ok(html.indexOf('design.number') >= 0, 'numbers templates 1-25');
  assert.ok(html.indexOf('Print ') >= 0, 'has Print buttons');
  assert.ok(html.indexOf('S.compileSample') >= 0, 'compiles samples');
  assert.ok(html.indexOf('S.printWidthFor') >= 0, 'shows printable areas');
});

function expectedBarcodeFit(size, value) {
  const info = Fit.barcodeMetrics(value, { dpi: DPI, set: 'auto' });
  if (!info.ok) return false;
  const pw = Samples.printWidthFor(size[0], size[1]);
  const backBoxW = pw.back - 2 * Samples.MARGIN;
  const backBoxH = size[1] - 2 * Samples.MARGIN;
  const minCodeH = Samples.MIN_FS * 1.1 + 0.01;
  const heightFits = backBoxH + EPS >= Fit.FLOORS.barcode.minBarHeightMm + 0.4 + minCodeH;
  return info.minWidthMm <= backBoxW + EPS && heightFits;
}

function codeFields(value) {
  return Object.assign({}, Samples.SAMPLE_FIELDS, { code: value, codeText: value });
}

function assertBarcodeResult(res, size, value, tag) {
  const info = Fit.barcodeMetrics(value, { dpi: DPI, set: 'auto' });
  assert.equal(info.ok, true, tag + ' barcode metrics');
  const pw = Samples.printWidthFor(size[0], size[1]);
  const backBoxW = pw.back - 2 * Samples.MARGIN;
  const fold = res.label.rattail.fold;
  const code = res.code;
  assert.ok(code, tag + ' has code element');
  assert.equal(code.type, 'barcode', tag + ' code type');
  assert.equal(code.sym, 'code128', tag + ' Code 128');
  assert.equal(code.text, value, tag + ' encoded value unchanged');
  assert.equal(code.show, 0, tag + ' number is a separate line below');
  assert.equal(code.pos, 'below', tag + ' number below');
  assert.equal(code.role, 'code', tag + ' code role');
  assert.equal(res.els.filter(e => e.role === 'code').length, 1, tag + ' one code element');
  assert.equal(res.els.filter(e => e.humanCode).length, 1, tag + ' one human code line');
  assert.ok(code.x >= fold + 1 - EPS, tag + ' barcode on side 2');
  assert.ok(code.w >= info.minWidthMm - EPS, tag + ' barcode width >= minimum');
  assert.ok(code.w <= backBoxW + EPS, tag + ' barcode width fits back flap');
  assert.ok(code.h + EPS >= Fit.FLOORS.barcode.minBarHeightMm, tag + ' bar height >= 6 mm');
  assert.ok(code.moduleMm + EPS >= info.minModuleMm, tag + ' module >= minimum');
  assert.ok(code.moduleDots + EPS >= info.minDotsPerModule, tag + ' module >= 2 dots');
  assert.equal(code.quietModulesEach, info.quietModulesEach, tag + ' full quiet zone metadata');
  assert.equal(code.quietModulesEach, 10, tag + ' 10-module quiet zone each side');
  assert.equal(code.totalModules, info.totalModules, tag + ' total modules include quiet zone');
  assert.ok(Math.abs(code.w / info.totalModules - code.moduleMm) < 1e-6, tag + ' module width includes quiet zone');
  assert.ok(code.w >= info.quietModulesEach * 2 * code.moduleMm - EPS, tag + ' width holds both quiet zones');

  const human = res.codeText;
  assert.ok(human, tag + ' has number below');
  assert.equal(human.type, 'text', tag + ' human code is text');
  assert.equal(human.field, 'codeText', tag + ' human code field');
  assert.equal(human.humanCode, true, tag + ' human code flag');
  assert.equal(human.text, value, tag + ' human code value unchanged');
  assert.equal(human.al, 'c', tag + ' human code centred');
  assert.ok(human.y >= code.y + code.h - EPS, tag + ' number below barcode');
  assert.ok(human.fs + EPS >= Fit.EFFECTIVE_TEXT_FLOORS.secondary, tag + ' human code above text floor');
  assert.ok(Fit.modelMeasureText(human.text, human.fs, { b: human.b }) <= human.w + EPS,
    tag + ' human code fits its box');
}

function assertDataMatrixResult(res, size, value, tag) {
  const code = res.code;
  assert.ok(code, tag + ' has code element');
  assert.equal(code.type, 'barcode', tag + ' code type');
  assert.equal(code.sym, 'datamatrix', tag + ' Data Matrix');
  assert.equal(code.text, value, tag + ' encoded value unchanged');
  assert.equal(code.role, 'code', tag + ' code role');
  assert.equal(res.els.filter(e => e.role === 'code').length, 1, tag + ' one code element');
  assert.equal(res.els.filter(e => e.humanCode).length, 1, tag + ' one human code line');
  assert.ok(res.dm, tag + ' dm metadata');
  assert.equal(res.barcode, null, tag + ' no barcode metadata');
  const human = res.codeText;
  assert.ok(human, tag + ' has code number');
  assert.equal(human.text, value, tag + ' human code value unchanged');
  assert.equal(human.field, 'codeText', tag + ' human code field');
  assert.equal(human.humanCode, true, tag + ' human code flag');
}

test('label-samples.html has Code type selector, editable code value, and shared preview/print result', () => {
  const html = fs.readFileSync(path.join(ROOT, 'label-samples.html'), 'utf8');
  assert.ok(html.indexOf('id="code-type"') >= 0, 'has code type selector');
  assert.ok(html.indexOf('value="auto"') >= 0, 'has Auto option');
  assert.ok(html.indexOf('value="barcode"') >= 0, 'has Barcode option');
  assert.ok(html.indexOf('value="datamatrix"') >= 0, 'has Data Matrix option');
  assert.ok(html.indexOf('Barcode (Code 128)') >= 0, 'labels Barcode (Code 128)');
  assert.ok(html.indexOf('Data Matrix') >= 0, 'labels Data Matrix');
  assert.ok(html.indexOf('id="code-value"') >= 0, 'has editable code value field');
  assert.ok(html.indexOf('codeType') >= 0, 'passes code type to compiler');
  assert.ok(html.indexOf('codeValue') >= 0, 'uses editable code value');
  assert.ok(html.indexOf('S.compileSample(design.id, sel.size, fields, compileOptions)') >= 0,
    'compiles with the selected code type and value');
  assert.ok(html.indexOf('renderer.bitmap(res.label, fields, res.dpi || 203)') >= 0,
    'renders the same compiled result with the same fields');
  assert.ok(html.indexOf('printLabel(r, u)') >= 0, 'Print uses the preview data URL');
});

test('Auto picks Barcode when it fits and Data Matrix otherwise for all 25 templates on all 7 sizes with 6, 8 and 12 digits', () => {
  const values = ['123456', '12345678', '123456789012'];
  let barcodeCases = 0;
  let fallbackCases = 0;
  for (const value of values) {
    for (const size of Samples.JEWEL_SIZES) {
      for (const design of Samples.DESIGNS) {
        const tag = design.id + ' ' + SIZE_LABEL(size) + ' ' + value;
        const res = resFor(design, size, codeFields(value), { codeType: 'auto' });
        assert.equal(res.preflight.ok, true, tag + ' preflight');
        assertGeometry(res, size, tag);
        assert.equal(res.codeType, 'auto', tag + ' requested code type');
        const fits = expectedBarcodeFit(size, value);
        if (fits) {
          barcodeCases++;
          assert.equal(res.codeUsed, 'barcode', tag + ' Auto uses barcode');
          assert.equal(res.barcodeFallback, false, tag + ' no fallback');
          assert.equal(res.dm, null, tag + ' no Data Matrix metadata');
          assert.ok(res.barcode, tag + ' barcode metadata');
          assert.equal(res.note.indexOf(Samples.BARCODE_FALLBACK_NOTE), -1, tag + ' no fallback note');
          assertBarcodeResult(res, size, value, tag);
        } else {
          fallbackCases++;
          assert.equal(res.codeUsed, 'datamatrix', tag + ' Auto uses Data Matrix');
          assert.equal(res.barcodeFallback, true, tag + ' fallback flag');
          assert.equal(res.codeNote, '', tag + ' Auto has no explicit fallback note');
          assert.equal(res.note.indexOf(Samples.BARCODE_FALLBACK_NOTE), -1, tag + ' Auto note has no fallback text');
          assertDataMatrixResult(res, size, value, tag);
        }
      }
    }
  }
  assert.ok(barcodeCases > 0, 'some Auto cases use barcode');
  assert.ok(fallbackCases > 0, 'some Auto cases fall back to Data Matrix');
});

test('Barcode selection uses Barcode when it fits and falls back to Data Matrix with the exact note when it does not', () => {
  const values = ['123456', '12345678', '123456789012'];
  const note = 'Barcode does not fit this size - using Data Matrix';
  assert.equal(Samples.BARCODE_FALLBACK_NOTE, note);
  let barcodeCases = 0;
  let fallbackCases = 0;
  for (const value of values) {
    for (const size of Samples.JEWEL_SIZES) {
      for (const design of Samples.DESIGNS) {
        const tag = design.id + ' ' + SIZE_LABEL(size) + ' ' + value;
        const res = resFor(design, size, codeFields(value), { codeType: 'barcode' });
        assert.equal(res.preflight.ok, true, tag + ' preflight');
        assertGeometry(res, size, tag);
        assert.equal(res.codeType, 'barcode', tag + ' requested code type');
        const fits = expectedBarcodeFit(size, value);
        if (fits) {
          barcodeCases++;
          assert.equal(res.codeUsed, 'barcode', tag + ' Barcode used');
          assert.equal(res.barcodeFallback, false, tag + ' no fallback');
          assert.equal(res.codeNote, '', tag + ' no fallback note');
          assert.equal(res.note.indexOf(note), -1, tag + ' note has no fallback text');
          assertBarcodeResult(res, size, value, tag);
        } else {
          fallbackCases++;
          assert.equal(res.codeUsed, 'datamatrix', tag + ' falls back to Data Matrix');
          assert.equal(res.barcodeFallback, true, tag + ' fallback flag');
          assert.equal(res.codeNote, note, tag + ' exact fallback note');
          assert.ok(res.note.indexOf(note) === 0, tag + ' note starts with exact fallback text');
          assertDataMatrixResult(res, size, value, tag);
        }
      }
    }
  }
  assert.ok(barcodeCases > 0, 'some Barcode cases fit');
  assert.ok(fallbackCases > 0, 'some Barcode cases fall back');
});

test('Data Matrix selection always uses Data Matrix for all 25 templates on all 7 sizes with 6, 8 and 12 digits', () => {
  const values = ['123456', '12345678', '123456789012'];
  for (const value of values) {
    for (const size of Samples.JEWEL_SIZES) {
      for (const design of Samples.DESIGNS) {
        const tag = design.id + ' ' + SIZE_LABEL(size) + ' ' + value;
        const res = resFor(design, size, codeFields(value), { codeType: 'datamatrix' });
        assert.equal(res.preflight.ok, true, tag + ' preflight');
        assertGeometry(res, size, tag);
        assert.equal(res.codeType, 'datamatrix', tag + ' requested code type');
        assert.equal(res.codeUsed, 'datamatrix', tag + ' Data Matrix used');
        assert.equal(res.barcodeFallback, false, tag + ' no fallback');
        assert.equal(res.codeNote, '', tag + ' no fallback note');
        assert.equal(res.note.indexOf(Samples.BARCODE_FALLBACK_NOTE), -1, tag + ' no fallback text');
        assertDataMatrixResult(res, size, value, tag);
      }
    }
  }
});

test('editable code value is encoded unchanged and invalid code type or empty code is rejected', () => {
  for (const value of ['000123', '12345678', '000000000001']) {
    const fields = codeFields(value);
    const auto = resFor(Samples.DESIGNS[0], [100, 15], fields, { codeType: 'auto' });
    assert.equal(auto.code.text, value, value + ' auto encoded value');
    assert.equal(auto.codeText.text, value, value + ' auto human value');
    const dm = resFor(Samples.DESIGNS[0], [100, 15], fields, { codeType: 'datamatrix' });
    assert.equal(dm.code.text, value, value + ' Data Matrix encoded value');
    assert.equal(dm.codeText.text, value, value + ' Data Matrix human value');
  }
  const codeOnly = resFor(Samples.DESIGNS[0], [100, 15], { code: '123456' }, { codeType: 'barcode' });
  assert.equal(codeOnly.code.text, '123456', 'code-only field encodes value');
  assert.equal(codeOnly.codeText.text, '123456', 'code-only field updates number below');
  const override = resFor(Samples.DESIGNS[0], [100, 15], Samples.SAMPLE_FIELDS, { codeType: 'barcode', code: '12345678' });
  assert.equal(override.code.text, '12345678', 'options.code encodes value');
  assert.equal(override.codeText.text, '12345678', 'options.code updates number below');
  const badType = Samples.compileSample(Samples.DESIGNS[0].id, [100, 15], Samples.SAMPLE_FIELDS, { codeType: 'qr' });
  assert.equal(badType.ok, false, 'unknown code type rejected');
  assert.ok(badType.reason.indexOf('Unknown code type') >= 0, 'unknown code type reason');
  const empty = Samples.compileSample(Samples.DESIGNS[0].id, [100, 15], codeFields(''), { codeType: 'auto' });
  assert.equal(empty.ok, false, 'empty code rejected');
  assert.ok(empty.reason.indexOf('Code is required') >= 0, 'empty code reason');
});

test('real renderer draws a side-2 barcode with quiet zones and leaves the tail blank', async () => {
  const value = '123456';
  const size = [100, 15];
  const res = resFor(Samples.DESIGNS[0], size, codeFields(value), { codeType: 'barcode' });
  assert.equal(res.codeUsed, 'barcode', 'barcode selected');
  const cv = await RENDER.LD.bitmap(res.label, codeFields(value), DPI);
  const dm = DPI / 25.4;
  assert.equal(cv.width, Math.round(size[0] * dm));
  assert.equal(cv.height, Math.round(size[1] * dm));
  const px = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  let ink = 0;
  let tailInk = 0;
  const tailX = Math.ceil(res.label.rattail.printW * dm);
  for (let y = 0; y < cv.height; y++) {
    for (let x = 0; x < cv.width; x++) {
      const i = (y * cv.width + x) * 4;
      if (px[i] < 245 || px[i + 1] < 245 || px[i + 2] < 245) {
        ink++;
        if (x >= tailX) tailInk++;
      }
    }
  }
  assert.ok(ink > 0, 'barcode rendered ink');
  assert.equal(tailInk, 0, 'barcode leaves tail blank');

  const code = res.code;
  const quiet = code.quietModulesEach * code.moduleMm;
  const y0 = Math.ceil((code.y + 0.1) * dm);
  const y1 = Math.floor((code.y + code.h - 0.1) * dm);
  const leftX0 = Math.ceil((code.x + 0.1) * dm);
  const leftX1 = Math.floor((code.x + quiet - 0.1) * dm);
  const rightX0 = Math.ceil((code.x + code.w - quiet + 0.1) * dm);
  const rightX1 = Math.floor((code.x + code.w - 0.1) * dm);
  let quietInk = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = leftX0; x < leftX1; x++) {
      const i = (y * cv.width + x) * 4;
      if (px[i] < 245 || px[i + 1] < 245 || px[i + 2] < 245) quietInk++;
    }
    for (let x = rightX0; x < rightX1; x++) {
      const i = (y * cv.width + x) * 4;
      if (px[i] < 245 || px[i + 1] < 245 || px[i + 2] < 245) quietInk++;
    }
  }
  assert.equal(quietInk, 0, 'full quiet zones stay white');
});

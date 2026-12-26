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
    fs.readFileSync(path.join(ROOT, 'js/label-samples.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(ROOT, 'barcode.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(ROOT, 'labeldesign.js'), 'utf8') +
    '\n;globalThis.__LD=LD;globalThis.__S=MX_LABEL_SAMPLES;';
  vm.runInContext(src, sb, { filename: 'renderer-bundle.js' });
  return { LD: sb.__LD, Samples: sb.__S };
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

function bounds(els) {
  return {
    xMin: Math.min.apply(null, els.map(e => e.x)),
    xMax: Math.max.apply(null, els.map(e => e.x + e.w)),
    yMin: Math.min.apply(null, els.map(e => e.y)),
    yMax: Math.max.apply(null, els.map(e => e.y + e.h))
  };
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
    if (onFront) assert.ok(b.x >= 1 - EPS, id + ' front left margin');
    else assert.ok(b.x >= fold + 1 - EPS, id + ' back left margin');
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

function structuralSignature(res) {
  const W = res.w, H = res.h;
  return res.els.map(e => {
    const type = e.type === 'barcode' ? 'code:' + (e.sym || '') : e.type;
    const role = e.role || '';
    const al = e.al || '';
    const b = e.b ? 1 : 0;
    const inv = e.inv ? 1 : 0;
    const fld = Array.isArray(e.fields) ? e.fields.join('+') : (e.field || '');
    const geo = [e.x / W, e.y / H, e.w / W, e.h / H].map(v => Math.round(v * 100) / 100).join(',');
    return [type, role, al, b, inv, fld, geo].join('|');
  }).sort().join(';');
}

function codeFields(value) {
  return Object.assign({}, Samples.SAMPLE_FIELDS, { code: value, codeText: value });
}

test('25 templates have distinct ids, layout keys, names and summaries', () => {
  assert.equal(Samples.LAYOUTS.length, 25);
  assert.equal(Samples.CONTENT_SETS.length, 25);
  assert.equal(Samples.DESIGNS.length, 25);
  assert.deepEqual(Samples.DESIGNS.map(d => d.number), Array.from({ length: 25 }, (_, i) => i + 1));
  assert.equal(new Set(Samples.DESIGNS.map(d => d.id)).size, 25);
  assert.equal(new Set(Samples.DESIGNS.map(d => d.layoutKey)).size, 25);
  assert.equal(new Set(Samples.DESIGNS.map(d => d.layoutId)).size, 25);
  assert.equal(Samples.compileAll([100, 15], Samples.SAMPLE_FIELDS).length, 25);
  for (const d of Samples.DESIGNS) {
    assert.ok(d.name.indexOf(String(d.number).padStart(2, '0')) === 0, d.id + ' numbered name');
    assert.ok(d.summary.length > 0, d.id + ' summary');
    assert.ok(d.layoutKey.length > 0, d.id + ' layout key');
    const content = Samples.CONTENT_SETS.find(c => c.id === d.id);
    assert.ok(content && content.fields.length > 0, d.id + ' content fields');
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
    const res = c.res;
    assert.equal(res.ok, true, tag + ': ' + res.reason);
    assert.equal(res.preflight.ok, true, tag + ' preflight issues: ' + JSON.stringify(res.preflight.issues));
    assert.deepEqual(res.blockers, []);
    assert.equal(res.label.w, c.size[0], tag);
    assert.equal(res.label.h, c.size[1], tag);
    assert.ok(res.els.length > 0, tag);
    assert.equal(res.els.some(e => e.type === 'line'), false, tag + ' has no decorative lines');
    assert.equal(res.els.filter(e => e.role === 'code').length, 1, tag + ' has one code element');
    assert.equal(res.els.filter(e => e.humanCode).length, 0, tag + ' code text is off by default');
    assert.equal(res.codeText, null, tag + ' no code text element by default');
    assert.equal(res.includedFields.includes('codeText'), false, tag + ' codeText not included by default');
    assert.equal(res.droppedFields.includes('codeText'), false, tag + ' codeText not reported dropped when off');
    assert.equal(res.code.text, Samples.SAMPLE_FIELDS.code, tag + ' code data unchanged');
    for (const t of res.els.filter(e => e.type === 'text')) {
      assert.ok(+t.fs >= 1.8 - EPS, tag + ' ' + t.id + ' font ' + t.fs + ' mm below 1.8 mm');
      assert.ok(+t.fs >= Fit.EFFECTIVE_TEXT_FLOORS.secondary - EPS,
        tag + ' ' + t.id + ' font ' + t.fs + ' mm below the secondary floor');
      assert.equal(+t.fit || 0, 0, tag + ' ' + t.id + ' must not use shrink-to-fit');
      assert.equal(t.font, 'sans', tag + ' ' + t.id + ' uses the shared sans family');
      if (t.inv === 1) {
        assert.ok(c.design.id === 't18-purity-badge-left' || c.design.id === 't19-purity-badge-right',
          tag + ' ' + t.id + ' inverted text only on purity badge templates');
      }
    }
  }
});

test('elements stay inside the 1 mm margin, clear of fold and tail, and never overlap on all 175 cases', () => {
  for (const c of CASES) assertGeometry(c.res, c.size, c.design.id + ' ' + SIZE_LABEL(c.size));
});

test('Show code text is off by default for every code type and adds a separate text element when enabled', () => {
  for (const codeType of ['auto', 'barcode', 'qr', 'datamatrix']) {
    for (const design of Samples.DESIGNS) {
      const res = resFor(design, [92, 12], Samples.SAMPLE_FIELDS, { codeType, showCodeText: false });
      assert.equal(res.els.some(e => e.humanCode), false, design.id + ' ' + codeType + ' default off');
      assert.equal(res.codeText, null, design.id + ' ' + codeType + ' no code text');
    }
  }
  for (const design of Samples.DESIGNS) {
    const res = resFor(design, [100, 15], Samples.SAMPLE_FIELDS, { codeType: 'datamatrix', showCodeText: true });
    assert.ok(res.codeText, design.id + ' code text element present');
    assert.equal(res.codeText.type, 'text', design.id + ' code text is text');
    assert.equal(res.codeText.field, 'codeText', design.id + ' code text field');
    assert.equal(res.codeText.humanCode, true, design.id + ' code text flag');
    assert.equal(res.codeText.text, Samples.SAMPLE_FIELDS.code, design.id + ' code text value');
    assert.ok(res.codeText.fs >= Fit.EFFECTIVE_TEXT_FLOORS.secondary - EPS, design.id + ' code text floor');
    assert.equal(res.includedFields.includes('codeText'), true, design.id + ' includedFields reports codeText');
    assert.equal(res.droppedFields.includes('codeText'), false, design.id + ' codeText not dropped on 100x15');
    assertGeometry(res, [100, 15], design.id + ' show code text');
  }
  let droppedSome = false;
  for (const design of Samples.DESIGNS) {
    const res = resFor(design, [63, 11], Samples.SAMPLE_FIELDS, { codeType: 'datamatrix', showCodeText: true });
    if (res.droppedFields.includes('codeText')) {
      droppedSome = true;
      assert.equal(res.els.some(e => e.humanCode), false, design.id + ' dropped code text absent');
      assert.ok(res.note.indexOf('Omitted to fit: Code') >= 0, design.id + ' dropped code note');
    } else {
      assert.ok(res.codeText, design.id + ' kept code text');
    }
  }
  assert.ok(droppedSome, 'at least one template drops code text on 63x11');
});

test('Code data is preserved exactly for QR and Data Matrix and never clipped or altered', () => {
  const values = ['https://x.co/1', '  Hello World  ', 'Item #42 / 22K'];
  for (const value of values) {
    const dm = resFor(Samples.DESIGNS[0], [100, 15], codeFields(value), { codeType: 'datamatrix', showCodeText: true });
    assert.equal(dm.code.text, value, 'Data Matrix keeps exact data');
    assert.equal(dm.codeText.text, value, 'Data Matrix code text keeps exact data');
    assert.equal(dm.preflight.ok, true, 'Data Matrix preflight');
  }
  const qr = resFor(Samples.DESIGNS[0], [100, 15], codeFields('https://x.co/1'), { codeType: 'qr' });
  assert.equal(qr.codeUsed, 'qr', 'QR used when it fits');
  assert.equal(qr.code.text, 'https://x.co/1', 'QR keeps exact URL');
  assert.equal(qr.codeText, null, 'QR code text off by default');
  const qrNoRoom = resFor(Samples.DESIGNS[0], [100, 15], codeFields('https://x.co/1'), { codeType: 'qr', showCodeText: true });
  assert.equal(qrNoRoom.codeUsed, 'qr', 'QR still used when code text cannot fit');
  assert.equal(qrNoRoom.code.text, 'https://x.co/1', 'QR keeps exact URL with code text requested');
  assert.equal(qrNoRoom.codeText, null, 'QR code text dropped when it cannot fit');
  assert.ok(qrNoRoom.droppedFields.includes('codeText'), 'QR droppedFields reports codeText');
  assert.ok(qrNoRoom.note.indexOf('Omitted to fit: Code') >= 0, 'QR drop note');
  const qrRoom = resFor(Samples.DESIGNS[0], [100, 18], codeFields('https://x.co/1'), { codeType: 'qr', showCodeText: true });
  assert.equal(qrRoom.codeUsed, 'qr', 'QR used on taller custom label');
  assert.equal(qrRoom.code.text, 'https://x.co/1', 'QR keeps exact URL on taller label');
  assert.equal(qrRoom.codeText.text, 'https://x.co/1', 'QR code text keeps exact URL on taller label');
  const long = 'https://mexigo.app/label/' + 'x'.repeat(200);
  const dmFail = Samples.compileSample(Samples.DESIGNS[0].id, [100, 15], codeFields(long), { codeType: 'datamatrix' });
  assert.equal(dmFail.ok, false, 'overlong Data Matrix data fails');
  assert.equal(dmFail.reason, Samples.CODE_DATA_FIT_NOTE, 'short English Data Matrix note');
  const qrFail = Samples.compileSample(Samples.DESIGNS[0].id, [100, 15], codeFields(long), { codeType: 'qr' });
  assert.equal(qrFail.ok, false, 'overlong QR data fails after fallback');
  assert.equal(qrFail.reason, Samples.CODE_DATA_FIT_NOTE, 'short English QR note');
  const autoFail = Samples.compileSample(Samples.DESIGNS[0].id, [100, 15], codeFields(long), { codeType: 'auto' });
  assert.equal(autoFail.ok, false, 'overlong Auto data fails');
  assert.equal(autoFail.reason, Samples.CODE_DATA_FIT_NOTE, 'short English Auto note');
});

test('Code type Auto, Barcode, QR and Data Matrix follow the fitting and fallback rules', () => {
  const design = Samples.DESIGNS[0];
  const six = codeFields('123456');
  const twelve = codeFields('123456789012');

  const autoBarcode = resFor(design, [100, 15], six, { codeType: 'auto' });
  assert.equal(autoBarcode.codeUsed, 'barcode', 'Auto uses barcode when it fits');
  assert.equal(autoBarcode.barcodeFallback, false);
  assert.equal(autoBarcode.codeNote, '');

  const autoQr = resFor(design, [100, 15], twelve, { codeType: 'auto' });
  assert.equal(autoQr.codeUsed, 'qr', 'Auto uses QR when barcode does not fit but QR does');
  assert.equal(autoQr.barcodeFallback, false);
  assert.equal(autoQr.qrFallback, false);
  assert.equal(autoQr.codeNote, '');

  const autoDm = resFor(design, [92, 12], twelve, { codeType: 'auto' });
  assert.equal(autoDm.codeUsed, 'datamatrix', 'Auto uses Data Matrix when barcode and QR do not fit');
  assert.equal(autoDm.barcodeFallback, true);
  assert.equal(autoDm.codeNote, '');

  const barcodeFallback = resFor(design, [92, 12], twelve, { codeType: 'barcode' });
  assert.equal(barcodeFallback.codeUsed, 'datamatrix');
  assert.equal(barcodeFallback.barcodeFallback, true);
  assert.equal(barcodeFallback.codeNote, Samples.BARCODE_FALLBACK_NOTE);
  assert.equal(Samples.BARCODE_FALLBACK_NOTE, 'Barcode does not fit this size - using Data Matrix');
  assert.ok(barcodeFallback.note.indexOf(Samples.BARCODE_FALLBACK_NOTE) === 0);

  const qrFit = resFor(design, [100, 15], twelve, { codeType: 'qr' });
  assert.equal(qrFit.codeUsed, 'qr');
  assert.equal(qrFit.qrFallback, false);
  assert.equal(qrFit.codeNote, '');

  const qrFallback = resFor(design, [92, 12], twelve, { codeType: 'qr' });
  assert.equal(qrFallback.codeUsed, 'datamatrix');
  assert.equal(qrFallback.qrFallback, true);
  assert.equal(qrFallback.codeNote, Samples.QR_FALLBACK_NOTE);
  assert.equal(Samples.QR_FALLBACK_NOTE, 'QR code does not fit this label - using Data Matrix');
  assert.ok(qrFallback.note.indexOf(Samples.QR_FALLBACK_NOTE) === 0);

  const dm = resFor(design, [92, 12], twelve, { codeType: 'datamatrix' });
  assert.equal(dm.codeUsed, 'datamatrix');
  assert.equal(dm.barcodeFallback, false);
  assert.equal(dm.qrFallback, false);
  assert.equal(dm.codeNote, '');

  const badType = Samples.compileSample(design.id, [100, 15], Samples.SAMPLE_FIELDS, { codeType: 'pdf417' });
  assert.equal(badType.ok, false);
  assert.ok(badType.reason.indexOf('Unknown code type') >= 0);
  const empty = Samples.compileSample(design.id, [100, 15], codeFields(''), { codeType: 'auto' });
  assert.equal(empty.ok, false);
  assert.ok(empty.reason.indexOf('Code is required') >= 0);
});

test('Logo metadata replaces the shop name and falls back to the shop name without a logo', () => {
  const logo = { src: 'data:image/png;base64,AAAA', aspect: 2, naturalWmm: 20, naturalHmm: 10 };
  const logoDesigns = ['t05-logo-top-left', 't06-logo-top-right', 't22-logo-code-left'];
  for (const id of logoDesigns) {
    const design = Samples.DESIGNS.find(d => d.id === id);
    const withLogo = resFor(design, [100, 15], Samples.SAMPLE_FIELDS, { codeType: 'datamatrix', logo });
    const img = withLogo.els.find(e => e.role === 'logo');
    assert.ok(img, id + ' has logo image');
    assert.equal(img.type, 'image');
    assert.equal(img.src, logo.src);
    assert.equal(img.isLogo, true);
    assert.equal(img.naturalWmm, undefined, id + ' logo omits naturalWmm');
    assert.equal(img.naturalHmm, undefined, id + ' logo omits naturalHmm');
    assert.equal(withLogo.els.some(e => e.type === 'text' && e.text === Samples.SAMPLE_FIELDS.shopName), false,
      id + ' logo replaces shop name');
    assert.equal(withLogo.preflight.ok, true, id + ' logo preflight');

    const noLogo = resFor(design, [100, 15], Samples.SAMPLE_FIELDS, { codeType: 'datamatrix' });
    assert.equal(noLogo.els.some(e => e.role === 'logo'), false, id + ' no logo image');
    assert.ok(noLogo.els.some(e => e.type === 'text' && e.text === Samples.SAMPLE_FIELDS.shopName),
      id + ' falls back to shop name');
  }
});

test('Gross/net/less table, purity badge, HUID and making templates show their special structures', () => {
  for (const id of ['t13-gross-net-table-left', 't14-gross-net-table-right']) {
    const design = Samples.DESIGNS.find(d => d.id === id);
    const res = resFor(design, [100, 15], Samples.SAMPLE_FIELDS, { codeType: 'datamatrix' });
    const text = res.els.filter(e => e.type === 'text').map(e => e.text).join(' | ');
    assert.ok(text.indexOf('Gross') >= 0 && text.indexOf('Net') >= 0 && text.indexOf('Less') >= 0, id + ' table labels');
    assert.ok(text.indexOf('8.420 g') >= 0 && text.indexOf('7.950 g') >= 0, id + ' table weights');
    assert.ok(text.indexOf('0.470 g') >= 0, id + ' derived less weight');
  }
  for (const id of ['t18-purity-badge-left', 't19-purity-badge-right']) {
    const design = Samples.DESIGNS.find(d => d.id === id);
    const res = resFor(design, [100, 15], Samples.SAMPLE_FIELDS, { codeType: 'datamatrix' });
    const badge = res.els.find(e => e.type === 'text' && e.inv === 1);
    assert.ok(badge, id + ' has inverted purity badge');
    assert.equal(badge.text, Samples.SAMPLE_FIELDS.purity);
  }
  for (const id of ['t20-huid-left', 't21-huid-right']) {
    const design = Samples.DESIGNS.find(d => d.id === id);
    const withHuid = resFor(design, [100, 15], Samples.SAMPLE_FIELDS, { codeType: 'datamatrix' });
    assert.ok(withHuid.els.some(e => e.type === 'text' && e.text === Samples.SAMPLE_FIELDS.huid), id + ' shows HUID');
    const noHuid = resFor(design, [100, 15], Object.assign({}, Samples.SAMPLE_FIELDS, { huid: '' }), { codeType: 'datamatrix' });
    assert.equal(noHuid.els.some(e => e.type === 'text' && e.text === Samples.SAMPLE_FIELDS.huid), false, id + ' skips empty HUID');
  }
  for (const id of ['t15-making-left', 't16-making-right', 't17-weight-making-price-left', 't24-two-col-left-code-right', 't25-two-col-both-sides']) {
    const design = Samples.DESIGNS.find(d => d.id === id);
    const withMaking = resFor(design, [100, 15], Samples.SAMPLE_FIELDS, { codeType: 'datamatrix' });
    assert.ok(withMaking.els.some(e => e.type === 'text' && e.text === Samples.SAMPLE_FIELDS.making), id + ' shows making');
    const noMaking = resFor(design, [100, 15], Object.assign({}, Samples.SAMPLE_FIELDS, { making: '' }), { codeType: 'datamatrix' });
    assert.equal(noMaking.els.some(e => e.type === 'text' && e.text === Samples.SAMPLE_FIELDS.making), false, id + ' skips empty making');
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
      const res = resFor(design, c.size, Samples.SAMPLE_FIELDS, Object.assign({ codeType: 'datamatrix' }, c.options));
      assert.equal(res.preflight.ok, true, tag + ' preflight');
      assert.ok(res.els.length > 0, tag + ' has elements');
      assert.ok(res.printable.front > 0 && res.printable.back > 0, tag + ' has two printable sides');
      assert.ok(Math.abs(res.printable.front - res.printable.back) < EPS, tag + ' equal sides');
      if (c.expected !== null) assert.equal(res.printable.total, c.expected, tag + ' requested printable area');
      assertGeometry(res, c.size, tag);
      if (res.droppedFields.length) assert.ok(res.note.indexOf('Omitted to fit:') === 0, tag + ' drop note');
    }
  }
});

test('the 25 templates have 25 unique layouts even when optional fields are empty', () => {
  for (const shopName of [Samples.SAMPLE_FIELDS.shopName, '']) {
    const fields = Object.assign({}, Samples.SAMPLE_FIELDS, { making: '', huid: '', shopName });
    for (const size of [[100, 15], [92, 12]]) {
      const signatures = Samples.DESIGNS.map(design => {
        const res = resFor(design, size, fields, { codeType: 'datamatrix', showCodeText: false });
        return structuralSignature(res);
      });
      assert.equal(new Set(signatures).size, 25,
        'expected 25 unique layouts at ' + SIZE_LABEL(size) + ' shop=' + JSON.stringify(shopName));
    }
  }
});

test('real label renderer draws all 25 templates and leaves the tail blank', async () => {
  const sampleSizes = [[100, 15], [63, 11]];
  for (const design of Samples.DESIGNS) {
    for (const size of sampleSizes) {
      const res = resFor(design, size, Samples.SAMPLE_FIELDS, { codeType: 'datamatrix' });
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

test('real renderer draws a barcode with quiet zones and leaves the tail blank', async () => {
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

test('label-samples.html shows all 25 templates with code type, code data, code text and logo controls', () => {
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
  assert.ok(html.indexOf('id="code-type"') >= 0, 'has code type selector');
  assert.ok(html.indexOf('value="qr"') >= 0, 'has QR option');
  assert.ok(html.indexOf('value="datamatrix"') >= 0, 'has Data Matrix option');
  assert.ok(html.indexOf('Code data') >= 0, 'labels the code data field');
  assert.ok(html.indexOf('id="show-code-text"') >= 0, 'has show code text switch');
  assert.match(html, /<input id="show-code-text" type="checkbox">/, 'show code text is off by default');
  assert.ok(html.indexOf('id="logo-file"') >= 0, 'has logo upload');
  assert.ok(html.indexOf('id="logo-remove"') >= 0, 'has logo remove');
  assert.ok(html.indexOf('showCodeText') >= 0, 'passes show code text to compiler');
  assert.ok(html.indexOf('autoLogoGet') >= 0, 'passes stored logo to compiler');
  assert.ok(html.indexOf('renderer.bitmap(res.label, fields, res.dpi || 203)') >= 0,
    'renders the same compiled result with the same fields');
  assert.ok(html.indexOf('printLabel(r, u)') >= 0, 'Print uses the preview data URL');
});

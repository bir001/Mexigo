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

test('all 5 sample designs compile and pass strict preflight on all 7 jewellery sizes', () => {
  assert.equal(Samples.DESIGNS.length, 5);
  assert.equal(Samples.JEWEL_SIZES.length, 7);
  assert.equal(CASES.length, 35);
  for (const c of CASES) {
    const tag = c.design.id + ' ' + SIZE_LABEL(c.size);
    assert.equal(c.res.ok, true, tag + ': ' + c.res.reason);
    assert.equal(c.res.preflight.ok, true, tag + ' preflight issues: ' + JSON.stringify(c.res.preflight.issues));
    assert.deepEqual(c.res.blockers, []);
    assert.equal(c.res.label.w, c.size[0], tag);
    assert.equal(c.res.label.h, c.size[1], tag);
    assert.ok(c.res.els.length > 0, tag);
  }
});

test('elements stay inside safe front/back flaps, clear of fold and tail, on all 7 sizes', () => {
  for (const c of CASES) {
    const tag = c.design.id + ' ' + SIZE_LABEL(c.size);
    const label = c.res.label;
    const geo = Fit.safeRegions(label);
    const regions = geo.regions;
    assert.ok(regions.length >= 2, tag + ' has front and back regions');
    const fold = geo.area.fold;
    const tailStart = geo.area.tailStart;
    assert.ok(tailStart > fold, tag + ' tail starts after fold');
    for (const e of c.res.els) {
      const b = Fit.bbox(e);
      const id = tag + ' element ' + e.id;
      assert.ok(b.w > 0 && b.h > 0, id + ' has positive size');
      const inside = regions.some(r =>
        b.x >= r.x - EPS && b.y >= r.y - EPS &&
        b.x + b.w <= r.x + r.w + EPS && b.y + b.h <= r.y + r.h + EPS);
      assert.ok(inside, id + ' outside safe flaps: ' + JSON.stringify(b));
      // Explicitly never crosses the fold or touches the non-printable tail.
      assert.ok(b.x + b.w <= fold - 0.8 + EPS || b.x >= fold + 0.8 - EPS, id + ' crosses fold');
      assert.ok(b.x + b.w <= tailStart - 0.8 + EPS, id + ' enters tail');
      assert.ok(b.y >= 0.8 - EPS && b.y + b.h <= c.size[1] - 0.8 + EPS, id + ' violates safe edge');
    }
  }
});

test('no two elements overlap on any sample size', () => {
  for (const c of CASES) {
    const tag = c.design.id + ' ' + SIZE_LABEL(c.size);
    const boxes = c.res.els.map(e => ({ id: e.id, b: Fit.bbox(e) }));
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        const a = boxes[i].b, b = boxes[j].b;
        const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        if (ix > EPS && iy > EPS) {
          assert.fail(tag + ': ' + boxes[i].id + ' overlaps ' + boxes[j].id + ' by ' + ix.toFixed(3) + 'x' + iy.toFixed(3) + ' mm');
        }
      }
    }
  }
});

test('text meets minimum readable size, never shrinks, and core fields stay on small tags', () => {
  for (const c of CASES) {
    const tag = c.design.id + ' ' + SIZE_LABEL(c.size);
    const texts = c.res.els.filter(e => e.type === 'text');
    assert.ok(texts.length > 0, tag);
    for (const t of texts) {
      assert.ok(+t.fs >= 1.8, tag + ' ' + t.id + ' font ' + t.fs + ' mm below 1.8 mm');
      assert.equal(+t.fit || 0, 0, tag + ' ' + t.id + ' must not use shrink-to-fit');
      assert.ok(t.text && t.text.length > 0, tag + ' ' + t.id + ' has text');
    }
    for (const key of CORE_FIELDS) {
      assert.ok(c.res.includedFields.indexOf(key) >= 0, tag + ' should keep core field ' + key);
    }
  }
  for (const design of Samples.DESIGNS) {
    const large = CASES.find(c => c.design.id === design.id && c.size[0] === 100 && c.size[1] === 15).res;
    const small = CASES.find(c => c.design.id === design.id && c.size[0] === 63 && c.size[1] === 11).res;
    const minFs = res => Math.min.apply(null, res.els.filter(e => e.type === 'text').map(e => +e.fs));
    if (design.id === 'ledger') {
      // Ledger Classic fits all seven fields on 63x11; an oversized code line is dropped whole.
      assert.deepEqual(small.droppedFields, [], 'ledger keeps all fields on 63x11');
    } else {
      assert.ok(small.droppedFields.length > 0, design.id + ' drops lower-priority fields on 63x11');
    }
    assert.ok(minFs(small) >= minFs(large) - EPS, design.id + ' must drop fields instead of shrinking text on 63x11');
  }
});

test('Data Matrix fits the preferred module tier with quiet zone on every size', () => {
  for (const c of CASES) {
    const tag = c.design.id + ' ' + SIZE_LABEL(c.size);
    const codes = c.res.els.filter(e => e.role === 'code');
    assert.equal(codes.length, 1, tag + ' has exactly one code symbol');
    const code = codes[0];
    assert.equal(code.type, 'barcode');
    assert.equal(code.sym, 'datamatrix');
    assert.equal(code.text, Samples.SAMPLE_FIELDS.code);
    assert.ok(Math.abs(code.w - code.h) < EPS, tag + ' Data Matrix must be square');
    assert.ok(code.qz >= 1, tag + ' quiet zone >= 1 module');

    const metrics = Fit.datamatrixMetrics(Samples.SAMPLE_FIELDS.code, { dpi: DPI, qz: code.qz });
    assert.equal(metrics.ok, true, tag + ' Data Matrix metrics valid');
    assert.equal(code.moduleTier, 'preferred', tag + ' uses preferred 3-dot module');
    assert.ok(code.moduleDots >= metrics.preferredDotsPerModule, tag + ' module dots below preferred tier');
    assert.ok(code.moduleMm >= metrics.preferredModuleMm - EPS, tag + ' module size below preferred tier');
    assert.ok(code.w >= metrics.preferredSideMm - EPS, tag + ' symbol side below preferred tier');
    assert.ok(Math.abs(code.w - metrics.totalModulesPerSide * (code.w / metrics.totalModulesPerSide)) < 1e-6);
    assert.equal(code.quietModulesEach, 1, tag + ' one-module quiet zone on each side');
    assert.equal(code.totalModulesPerSide, metrics.totalModulesPerSide, tag);
    assert.equal(code.modulesPerSide, metrics.modulesPerSide, tag);

    const matrix = Codecs.datamatrixMatrix(Samples.SAMPLE_FIELDS.code, { qz: code.qz });
    assert.equal(matrix.ok, true, tag + ' ECC200 encode');
    const decoded = matrix.decode();
    assert.equal(decoded.ok, true, tag + ' ECC200 self-check');
    assert.equal(decoded.ecValid, true, tag + ' ECC200 error correction valid');
    assert.equal(decoded.value, Samples.SAMPLE_FIELDS.code, tag + ' decoded code matches');

    const b = Fit.bbox(code);
    const geo = Fit.safeRegions(c.res.label);
    const back = geo.regions.find(r => r.id === 'back');
    assert.ok(back, tag + ' back flap region');
    assert.ok(b.x >= back.x - EPS && b.y >= back.y - EPS &&
      b.x + b.w <= back.x + back.w + EPS && b.y + b.h <= back.y + back.h + EPS,
    tag + ' Data Matrix inside back safe flap');
  }
});

const DOT_MM = 25.4 / DPI;
const LM = Object.freeze({
  margin: 7, blockH: 72, display: 20, small: 17, linePitch: 26,
  ruleY: 22, ruleH: 2, rowPitch: 18, rowH: 17, colGap: 2, labelGap: 2, codeGap: 2
});

function mmToDots(v) { return v / DOT_MM; }
function isWholeDot(v) { const d = mmToDots(v); return Math.abs(d - Math.round(d)) < 1e-6; }
function dotsOf(v) { return Math.round(mmToDots(v)); }
function ledgerRes(size, fields) {
  const res = Samples.compileSample('ledger', size, fields || Samples.SAMPLE_FIELDS);
  assert.equal(res.ok, true, 'ledger ' + SIZE_LABEL(size) + ': ' + res.reason);
  return res;
}
function ledgerEl(res, id) {
  const e = res.els.find(el => el.id === id);
  assert.ok(e, 'ledger ' + SIZE_LABEL(res.size) + ' missing ' + id);
  return e;
}
function ledgerFlapDots(size) {
  const g = Fit.geomFor(size[0], size[1]);
  return Math.round((g.printW / 2) / DOT_MM);
}
function ledgerFront(res) {
  return res.els.filter(e => ['shop', 'rule-shop', 'item', 'purity'].indexOf(e.id) >= 0);
}
function ledgerBack(res) {
  return res.els.filter(e => ['shop', 'rule-shop', 'item', 'purity'].indexOf(e.id) < 0);
}
function ledgerBounds(els) {
  return {
    xMin: Math.min.apply(null, els.map(e => mmToDots(e.x))),
    xMax: Math.max.apply(null, els.map(e => mmToDots(e.x + e.w))),
    yMin: Math.min.apply(null, els.map(e => mmToDots(e.y))),
    yMax: Math.max.apply(null, els.map(e => mmToDots(e.y + e.h)))
  };
}

test('Ledger Classic snaps every element to the 203 dpi dot grid and centres one shared block on both flaps', () => {
  for (const size of Samples.JEWEL_SIZES) {
    const tag = 'ledger ' + SIZE_LABEL(size);
    const res = ledgerRes(size);
    const flapDots = ledgerFlapDots(size);
    const heightDots = Math.round(size[1] / DOT_MM);

    for (const e of res.els) {
      for (const key of ['x', 'y', 'w', 'h']) {
        assert.ok(isWholeDot(e[key]), tag + ' ' + e.id + '.' + key + ' is not a whole dot: ' + e[key]);
      }
      if (e.type === 'text') {
        assert.ok(isWholeDot(e.fs), tag + ' ' + e.id + '.fs is not a whole dot: ' + e.fs);
        assert.ok(Math.abs(e.lsp - e.h / e.fs) < 1e-9, tag + ' ' + e.id + ' line box does not match its grid height');
      }
    }
    const sizes = [...new Set(res.els.filter(e => e.type === 'text').map(e => dotsOf(e.fs)))];
    assert.ok(sizes.length <= 3, tag + ' uses ' + sizes.length + ' text sizes');
    assert.deepEqual(sizes.sort((a, b) => a - b), [LM.small, LM.display], tag + ' text sizes');

    const front = ledgerBounds(ledgerFront(res));
    const back = ledgerBounds(ledgerBack(res));
    assert.equal(front.xMin, LM.margin, tag + ' front left margin');
    assert.equal(flapDots - front.xMax, LM.margin, tag + ' front right margin');
    assert.equal(back.xMin, flapDots + LM.margin, tag + ' back left margin');
    assert.equal(2 * flapDots - back.xMax, LM.margin, tag + ' back right margin');

    assert.equal(front.yMin, back.yMin, tag + ' flaps share the top content line');
    assert.equal(front.yMax, back.yMax, tag + ' flaps share the bottom content line');
    assert.equal(front.yMax - front.yMin, LM.blockH, tag + ' front block height');
    assert.equal(back.yMax - back.yMin, LM.blockH, tag + ' back block height');
    assert.equal(front.yMin, heightDots - front.yMax, tag + ' content vertically centred');
    assert.equal(back.yMin, heightDots - back.yMax, tag + ' flap 2 content vertically centred');
    assert.equal(front.yMin - LM.margin, (heightDots - LM.margin) - front.yMax, tag + ' centred inside the frame');
    assert.equal(back.yMin - LM.margin, (heightDots - LM.margin) - back.yMax, tag + ' flap 2 centred inside the frame');
  }
});

test('Ledger Classic flap 1 has one left edge, equal line pitch and >= 2 dot rule gaps on all 7 sizes', () => {
  for (const size of Samples.JEWEL_SIZES) {
    const tag = 'ledger ' + SIZE_LABEL(size);
    const res = ledgerRes(size);
    const shop = ledgerEl(res, 'shop');
    const item = ledgerEl(res, 'item');
    const purity = ledgerEl(res, 'purity');
    const rule = ledgerEl(res, 'rule-shop');
    const frontTexts = [shop, item, purity];
    const flapDots = ledgerFlapDots(size);
    const contentWDots = flapDots - 2 * LM.margin;

    for (const t of frontTexts) {
      assert.equal(t.al, 'l', tag + ' ' + t.id + ' left aligned');
      assert.equal(dotsOf(t.x), LM.margin, tag + ' ' + t.id + ' shares the left edge');
      assert.equal(dotsOf(t.w), contentWDots, tag + ' ' + t.id + ' spans the content width');
      assert.equal(dotsOf(t.fs), LM.display, tag + ' ' + t.id + ' display size');
      assert.equal(dotsOf(t.h), LM.display, tag + ' ' + t.id + ' line box');
    }
    assert.equal(dotsOf(rule.x), LM.margin, tag + ' rule shares the left edge');
    assert.equal(dotsOf(rule.w), contentWDots, tag + ' rule spans the content width');
    assert.equal(dotsOf(rule.h), LM.ruleH, tag + ' rule height');
    assert.equal(rule.fill, 'black', tag + ' rule is solid black');

    const yShop = dotsOf(shop.y), yItem = dotsOf(item.y), yPurity = dotsOf(purity.y);
    assert.equal(yItem - yShop, LM.linePitch, tag + ' shop-to-item pitch');
    assert.equal(yPurity - yItem, LM.linePitch, tag + ' item-to-purity pitch');
    assert.equal(dotsOf(rule.y), yShop + LM.ruleY, tag + ' rule sits in the shop/item gap');

    for (const t of frontTexts) {
      const tTop = dotsOf(t.y), tBottom = tTop + dotsOf(t.h);
      const rTop = dotsOf(rule.y), rBottom = rTop + dotsOf(rule.h);
      const gap = rTop >= tBottom ? rTop - tBottom : tTop >= rBottom ? tTop - rBottom : -1;
      assert.ok(gap >= 2, tag + ' rule gap to ' + t.id + ' is ' + gap + ' dots (need >= 2)');
    }
  }
});

test('Ledger Classic flap 2 puts Data Matrix on the left with price top and weight baseline aligned on all 7 sizes', () => {
  for (const size of Samples.JEWEL_SIZES) {
    const tag = 'ledger ' + SIZE_LABEL(size);
    const res = ledgerRes(size);
    const flapDots = ledgerFlapDots(size);
    const dm = ledgerEl(res, 'code-datamatrix');
    const price = ledgerEl(res, 'back-price');
    const lblGross = ledgerEl(res, 'lbl-grossWeight');
    const valGross = ledgerEl(res, 'val-grossWeight');
    const lblNet = ledgerEl(res, 'lbl-netWeight');
    const valNet = ledgerEl(res, 'val-netWeight');

    assert.equal(dotsOf(dm.x), flapDots + LM.margin, tag + ' Data Matrix at the left of the back frame');
    assert.equal(dotsOf(dm.w), 48, tag + ' Data Matrix 48 dots wide');
    assert.equal(dotsOf(dm.h), 48, tag + ' Data Matrix 48 dots high');
    assert.equal(price.y, dm.y, tag + ' price top aligns with matrix top');

    const colX = dotsOf(dm.x + dm.w) + LM.colGap;
    const backRight = 2 * flapDots - LM.margin;
    for (const e of [price, lblGross, valGross, lblNet, valNet]) {
      assert.ok(dotsOf(e.x) >= colX, tag + ' ' + e.id + ' in the text column beside the matrix');
      assert.ok(dotsOf(e.x + e.w) <= backRight, tag + ' ' + e.id + ' stays inside the back frame');
    }
    assert.equal(dotsOf(price.x), colX, tag + ' price column starts beside the matrix');
    assert.equal(price.al, 'r', tag + ' price right aligned');
    assert.equal(price.x + price.w, colX * DOT_MM + (backRight - colX) * DOT_MM, tag + ' price box spans the text column');
    assert.ok(Math.abs(dotsOf(price.x + price.w) - backRight) < 1e-6, tag + ' price shares the right edge');

    // Two-column weight table: labels share the left edge, values share one right edge.
    assert.equal(dotsOf(lblGross.x), colX, tag + ' gross label left aligned');
    assert.equal(dotsOf(lblNet.x), colX, tag + ' net label left aligned');
    assert.equal(lblGross.al, 'l', tag + ' gross label left aligned');
    assert.equal(lblNet.al, 'l', tag + ' net label left aligned');
    assert.equal(valGross.al, 'r', tag + ' gross value right aligned');
    assert.equal(valNet.al, 'r', tag + ' net value right aligned');
    assert.ok(Math.abs(valGross.x + valGross.w - valNet.x - valNet.w) < EPS, tag + ' values share one right edge');
    assert.ok(Math.abs(valGross.x + valGross.w - (price.x + price.w)) < EPS, tag + ' values share the price right edge');
    assert.ok(valGross.x > lblGross.x + lblGross.w - EPS, tag + ' value column clears the label column');
    assert.equal(valGross.y, lblGross.y, tag + ' gross label/value row aligned');
    assert.equal(valNet.y, lblNet.y, tag + ' net label/value row aligned');
    assert.equal(dotsOf(valNet.y) - dotsOf(valGross.y), LM.rowPitch, tag + ' weight row pitch');

    // Decimal points line up on the shared right edge.
    function decimalX(v) {
      const idx = v.text.indexOf('.');
      assert.ok(idx >= 0, tag + ' ' + v.id + ' has a decimal point');
      const suffix = v.text.slice(idx);
      return (v.x + v.w) - Fit.modelMeasureText(suffix, v.fs, { b: v.b });
    }
    assert.ok(Math.abs(decimalX(valGross) - decimalX(valNet)) < EPS, tag + ' weight decimals line up');

    // Last baseline (net row) lines up with the bottom of the matrix within half a dot.
    const lastBaseline = valNet.y + valNet.fs * 0.72;
    const matrixBottom = dm.y + dm.h;
    assert.ok(Math.abs(mmToDots(lastBaseline - matrixBottom)) <= 0.5,
      tag + ' last baseline is ' + mmToDots(lastBaseline - matrixBottom).toFixed(3) + ' dots from matrix bottom');
  }
});

test('Ledger Classic code line uses the shared sans family, solid black, centred under flap 2, and drops cleanly if it cannot fit', () => {
  for (const size of Samples.JEWEL_SIZES) {
    const tag = 'ledger ' + SIZE_LABEL(size);
    const res = ledgerRes(size);
    const flapDots = ledgerFlapDots(size);
    const backLeft = flapDots + LM.margin;
    const backRight = 2 * flapDots - LM.margin;
    const code = ledgerEl(res, 'code-human');
    const shop = ledgerEl(res, 'shop');
    const dm = ledgerEl(res, 'code-datamatrix');
    const valNet = ledgerEl(res, 'val-netWeight');

    assert.equal(code.type, 'text', tag + ' code line is text');
    assert.equal(code.font, shop.font, tag + ' code font matches other text');
    assert.equal(code.font, 'sans', tag + ' code uses the shared sans family');
    for (const e of res.els.filter(el => el.type === 'text')) {
      assert.equal(e.font, code.font, tag + ' ' + e.id + ' shares the code font family');
      assert.notEqual(e.inv, 1, tag + ' ' + e.id + ' is solid black, not knockout');
    }
    assert.equal(code.al, 'c', tag + ' code line centred');
    assert.equal(dotsOf(code.x), backLeft, tag + ' code box starts at the back frame');
    assert.equal(dotsOf(code.x + code.w), backRight, tag + ' code box ends at the back frame');
    assert.ok(Math.abs(mmToDots(code.x + code.w / 2) - (backLeft + backRight) / 2) < EPS, tag + ' code centred across the whole flap 2 block');
    assert.ok(dotsOf(code.y) >= dotsOf(dm.y + dm.h) + LM.codeGap, tag + ' code clears the matrix');
    assert.ok(dotsOf(code.y) >= dotsOf(valNet.y + valNet.h) + LM.codeGap, tag + ' code clears the weight table');
    assert.ok(dotsOf(code.y + code.h) <= Math.round(size[1] / DOT_MM) - LM.margin, tag + ' code stays inside the bottom frame');
    assert.ok(Fit.modelMeasureText(code.text, code.fs, { b: code.b }) <= code.w + EPS, tag + ' code fits its box without shrinking');
  }

  // An overlong human-readable code is dropped whole rather than squeezed or misaligned.
  const long = Object.assign({}, Samples.SAMPLE_FIELDS, { codeText: '1234567890123456789012345678901234567890' });
  const dropped = ledgerRes([63, 11], long);
  assert.equal(dropped.els.some(e => e.humanCode), false, 'overlong code line dropped');
  assert.ok(dropped.droppedFields.indexOf('codeText') >= 0, 'droppedFields reports codeText');
  assert.equal(dropped.preflight.ok, true, 'layout still valid with code dropped');
});

test('the five designs produce distinct layouts', () => {
  for (const size of [[100, 15], [63, 11]]) {
    const prints = Samples.DESIGNS.map(design => {
      const res = Samples.compileSample(design.id, size, Samples.SAMPLE_FIELDS);
      assert.equal(res.ok, true, design.id + ' ' + SIZE_LABEL(size));
      return res.els.map(e => [
        e.id, e.type, (+e.x).toFixed(2), (+e.y).toFixed(2), (+e.w).toFixed(2), (+e.h).toFixed(2),
        e.al || '', e.inv ? 1 : 0, e.sym || '', e.text || ''
      ].join('|')).join('\n');
    });
    assert.equal(new Set(prints).size, 5, 'expected 5 unique geometries at ' + SIZE_LABEL(size));
  }
});

test('real label renderer draws each sample and leaves the tail blank', async () => {
  const sampleSizes = [[100, 15], [63, 11]];
  for (const design of Samples.DESIGNS) {
    for (const size of sampleSizes) {
      const res = Samples.compileSample(design.id, size, Samples.SAMPLE_FIELDS);
      assert.equal(res.ok, true);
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

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const noop = () => {};

function createTraceCanvas() {
  let transform = [1, 0, 0, 1, 0, 0];
  let dash = [];
  const stack = [];
  let path = [];
  const ops = [];

  const point = (x, y) => [
    transform[0] * x + transform[2] * y + transform[4],
    transform[1] * x + transform[3] * y + transform[5]
  ];
  const rectPath = (x, y, w, h) => ['rect', point(x, y), point(x + w, y), point(x + w, y + h), point(x, y + h)];
  const clone = value => JSON.parse(JSON.stringify(value));

  const ctx = {
    fillStyle: '#000',
    strokeStyle: '#000',
    font: '10px sans-serif',
    textAlign: 'left',
    textBaseline: 'top',
    globalAlpha: 1,
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    imageSmoothingEnabled: false,
    save() {
      stack.push({
        transform: transform.slice(),
        dash: dash.slice(),
        fillStyle: ctx.fillStyle,
        strokeStyle: ctx.strokeStyle,
        font: ctx.font,
        textAlign: ctx.textAlign,
        textBaseline: ctx.textBaseline,
        globalAlpha: ctx.globalAlpha,
        lineWidth: ctx.lineWidth,
        lineCap: ctx.lineCap,
        lineJoin: ctx.lineJoin,
        imageSmoothingEnabled: ctx.imageSmoothingEnabled
      });
    },
    restore() {
      const s = stack.pop();
      if (!s) return;
      transform = s.transform;
      dash = s.dash;
      ctx.fillStyle = s.fillStyle;
      ctx.strokeStyle = s.strokeStyle;
      ctx.font = s.font;
      ctx.textAlign = s.textAlign;
      ctx.textBaseline = s.textBaseline;
      ctx.globalAlpha = s.globalAlpha;
      ctx.lineWidth = s.lineWidth;
      ctx.lineCap = s.lineCap;
      ctx.lineJoin = s.lineJoin;
      ctx.imageSmoothingEnabled = s.imageSmoothingEnabled;
    },
    translate(x, y) {
      transform[4] += transform[0] * x + transform[2] * y;
      transform[5] += transform[1] * x + transform[3] * y;
    },
    rotate(a) {
      const co = Math.cos(a), si = Math.sin(a);
      const [a0, b0, c0, d0] = transform;
      transform[0] = a0 * co + c0 * si;
      transform[1] = b0 * co + d0 * si;
      transform[2] = -a0 * si + c0 * co;
      transform[3] = -b0 * si + d0 * co;
    },
    scale(x, y) {
      transform[0] *= x;
      transform[1] *= x;
      transform[2] *= y;
      transform[3] *= y;
    },
    setTransform(a, b, c, d, e, f) {
      transform = [a, b, c, d, e, f];
    },
    beginPath() { path = []; },
    rect(x, y, w, h) { path.push(rectPath(x, y, w, h)); },
    moveTo(x, y) { path.push(['moveTo', point(x, y)]); },
    lineTo(x, y) { path.push(['lineTo', point(x, y)]); },
    arcTo(x1, y1, x2, y2, r) { path.push(['arcTo', point(x1, y1), point(x2, y2), r]); },
    ellipse(x, y, rx, ry, rot, a0, a1) { path.push(['ellipse', transform.slice(), x, y, rx, ry, rot, a0, a1]); },
    closePath() { path.push(['closePath']); },
    clip() {},
    setLineDash(values) { dash = Array.from(values || []); },
    getLineDash() { return dash.slice(); },
    fill() {
      ops.push({
        op: 'fill',
        style: ctx.fillStyle,
        alpha: ctx.globalAlpha,
        path: clone(path)
      });
    },
    stroke() {
      ops.push({
        op: 'stroke',
        style: ctx.strokeStyle,
        alpha: ctx.globalAlpha,
        lineWidth: ctx.lineWidth,
        lineCap: ctx.lineCap,
        lineJoin: ctx.lineJoin,
        dash: dash.slice(),
        path: clone(path)
      });
    },
    strokeRect(x, y, w, h) {
      ops.push({
        op: 'strokeRect',
        style: ctx.strokeStyle,
        alpha: ctx.globalAlpha,
        lineWidth: ctx.lineWidth,
        lineCap: ctx.lineCap,
        lineJoin: ctx.lineJoin,
        dash: dash.slice(),
        path: [rectPath(x, y, w, h)]
      });
    },
    fillRect(x, y, w, h) {
      ops.push({
        op: 'fillRect',
        style: ctx.fillStyle,
        alpha: ctx.globalAlpha,
        path: [rectPath(x, y, w, h)]
      });
    },
    fillText(text, x, y) {
      ops.push({
        op: 'fillText',
        text: String(text),
        at: point(x, y),
        style: ctx.fillStyle,
        alpha: ctx.globalAlpha,
        font: ctx.font,
        textAlign: ctx.textAlign,
        textBaseline: ctx.textBaseline
      });
    },
    clearRect() {},
    drawImage() {},
    measureText(text) { return { width: String(text).length * 5 }; },
    getImageData() { return { data: [] }; },
    putImageData() {},
    createPattern() { return {}; }
  };

  return { ctx, ops };
}

function loadRenderer() {
  const el = {
    addEventListener: noop, removeEventListener: noop, style: {},
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    querySelector: () => null, querySelectorAll: () => [], appendChild: noop,
    getContext: () => null, dataset: {}, setAttribute: noop, getAttribute: () => null
  };
  const doc = {
    addEventListener: noop, removeEventListener: noop, querySelector: () => null,
    querySelectorAll: () => [], createElement: tag => tag === 'canvas' ? createTraceCanvas() : Object.assign({}, el),
    getElementById: () => null, body: el, head: el, documentElement: el, readyState: 'complete'
  };
  const sb = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    Date, Math, JSON, Promise, Map, Set, WeakMap,
    Uint8Array, Uint8ClampedArray, Float32Array, Float64Array, Uint32Array, TextEncoder, URL, Blob,
    location: { hash: '' }, navigator: { onLine: false, userAgent: '' },
    localStorage: { getItem: () => null, setItem: noop, removeItem: noop },
    sessionStorage: { getItem: () => null, setItem: noop },
    document: doc,
    window: {
      addEventListener: noop, removeEventListener: noop,
      matchMedia: () => ({ matches: false, addEventListener: noop }), devicePixelRatio: 1
    },
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    AFTER: {}, DB: { d: { set: {}, labels: [], prods: [] }, save: noop },
    toast: noop, render: noop, closeAll: noop, openSheet: noop,
    uid: () => 'uid', esc: s => String(s), I: () => '', icon: () => '', $: () => null, confirm: () => true, V: {}
  };
  sb.window.document = doc;
  sb.window.localStorage = sb.localStorage;
  sb.globalThis = sb;
  const ctx = vm.createContext(sb);
  const src = ['js/label-codecs.js', 'js/label-fit.js', 'js/label-samples.js', 'barcode.js', 'labeldesign.js']
    .map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n') + '\n;globalThis.__LD=LD;';
  vm.runInContext(src, ctx, { filename: 'designer-box-test.js' });
  return { LD: sb.__LD, sb };
}

const DESIGNER_OPTS = { label: true, grid: false, sel: true, shape: true, unit: 1 };
const isLabelOutline = op => op.op === 'stroke' && op.style === '#DCE5FA' && op.alpha === 0.9;

test('unselected designer elements match print output and only the label outline is added', () => {
  const { LD } = loadRenderer();
  const base = { id: 'e1', x: 5, y: 5, w: 20, h: 8 };
  const cases = [
    ['text', { ...base, type: 'text', text: 'Hello', fs: 3, fit: 1 }, 0],
    ['time', { ...base, type: 'time', fs: 3 }, 0],
    ['barcode', { ...base, type: 'barcode', sym: 'code128', text: 'ABC123', show: 1, fs: 2 }, 0],
    ['QR fallback', { ...base, type: 'qr', text: 'QR' }, 1],
    ['shape', { ...base, type: 'shape', kind: 'rect', sw: 0.4, fill: 'none' }, 1],
    ['line', { ...base, type: 'line', sw: 0.4 }, 1],
    ['border', { ...base, type: 'border', sw: 0.4 }, 1],
    ['table', { ...base, type: 'table', rows: [['A', 'B'], ['C', 'D']], fs: 2, grid: 1 }, 2],
    ['picture', { ...base, type: 'picture' }, 1],
    ['image', { ...base, type: 'image', src: 'missing' }, 2]
  ];

  for (const [name, element, minPrintStrokes] of cases) {
    const T = { w: 50, h: 25, shape: 'rect', els: [element] };
    LD.T = T;
    LD.sel = [];
    LD.QRC = {};
    LD.DMC = {};
    LD.IMG = {};
    LD.BIMG = {};
    const data = LD.freshCtx();

    const designer = createTraceCanvas();
    LD.render(designer.ctx, T, 4, data, DESIGNER_OPTS);
    const print = createTraceCanvas();
    LD.paint(print.ctx, T, 4, data, false);

    const outlines = designer.ops.filter(isLabelOutline);
    assert.equal(outlines.length, 1, name + ': designer must add exactly one label boundary outline');
    assert.deepEqual(
      outlines[0].path,
      [['rect', [0.5, 0.5], [199.5, 0.5], [199.5, 99.5], [0.5, 99.5]]],
      name + ': label outline must contain only the label boundary, not the element path'
    );

    const elementOps = designer.ops.filter(op => !isLabelOutline(op));
    assert.deepEqual(elementOps, print.ops, name + ': unselected designer output must match print output');

    const printStrokes = print.ops.filter(op => op.op === 'stroke' || op.op === 'strokeRect').length;
    assert.ok(printStrokes >= minPrintStrokes, name + ': intentional print strokes must be preserved');
  }
});

test('selection border and handles are drawn only for the selected element', () => {
  const { LD } = loadRenderer();
  const T = {
    w: 50, h: 25, shape: 'rect', els: [
      { id: 'a', type: 'text', x: 4, y: 4, w: 18, h: 5, text: 'One', fs: 3 },
      { id: 'b', type: 'text', x: 28, y: 14, w: 18, h: 5, text: 'Two', fs: 3 }
    ]
  };
  LD.T = T;
  const data = LD.freshCtx();
  const accent = '#0ea5a4';

  LD.sel = [];
  const none = createTraceCanvas();
  LD.render(none.ctx, T, 4, data, DESIGNER_OPTS);
  assert.equal(none.ops.filter(op => op.style === accent).length, 0, 'no selection artwork without selection');

  LD.sel = ['a'];
  const selected = createTraceCanvas();
  LD.render(selected.ctx, T, 4, data, DESIGNER_OPTS);
  const accentRects = selected.ops.filter(op => op.op === 'strokeRect' && op.style === accent);
  assert.equal(accentRects.length, 9, 'one selection border plus eight handles');
  const border = accentRects.find(op => JSON.stringify(op.dash) === '[5,3]');
  assert.ok(border, 'selected element has a dashed selection border');
  assert.deepEqual(
    border.path,
    [['rect', [16, 16], [88, 16], [88, 36], [16, 36]]],
    'selection border matches the selected element box'
  );
  const handRects = accentRects.filter(op => op.dash.length === 0);
  assert.equal(handRects.length, 8, 'selected element has eight handles');
  const expectedHandles = LD.handles(T.els[0]).map(p => ({
    x: p.x * 4 - 4, y: p.y * 4 - 4, w: 8, h: 8
  }));
  for (const h of expectedHandles) {
    assert.ok(handRects.some(op => {
      const r = op.path[0];
      return r[0] === 'rect' && r[1][0] === h.x && r[1][1] === h.y && r[3][0] === h.x + h.w && r[3][1] === h.y + h.h;
    }), 'handle at ' + h.x + ',' + h.y + ' is drawn');
  }
  assert.ok(!accentRects.some(op => {
    const r = op.path[0];
    return r[0] === 'rect' && r[1][0] === 112 && r[1][1] === 56 && r[3][0] === 184 && r[3][1] === 76;
  }), 'unselected element has no selection border');

  const print = createTraceCanvas();
  LD.paint(print.ctx, T, 4, data, false);
  assert.equal(print.ops.filter(op => op.style === accent).length, 0, 'print output has no selection artwork');
});

test('tapping empty canvas clears selection while tapping an element selects and drags it', () => {
  const { LD, sb } = loadRenderer();
  const cv = { getBoundingClientRect: () => ({ left: 0, top: 0 }) };
  const scroll = { scrollLeft: 0, scrollTop: 0 };
  sb.$ = sel => sel === '#ldcv' ? cv : sel === '#ldc' ? scroll : null;

  LD.T = {
    w: 50, h: 25, shape: 'rect', els: [
      { id: 'a', type: 'text', x: 4, y: 4, w: 18, h: 5, text: 'One', fs: 3 }
    ]
  };
  LD.sel = ['a'];
  LD.ptrs = {};
  LD.k = 1;
  LD.vrot = 0;
  LD._guides = [];
  LD.drag = null;
  let toolsCalls = 0, drawCalls = 0;
  LD.tools = () => { toolsCalls++; };
  LD.draw = () => { drawCalls++; };

  LD.down({ pointerId: 1, clientX: 45, clientY: 22, target: {} });
  assert.deepEqual(Array.from(LD.sel), [], 'empty canvas tap clears selection');
  assert.equal(LD.drag.m, 'pan');
  assert.ok(toolsCalls > 0 && drawCalls > 0, 'tools and canvas refresh after clearing selection');

  LD.ptrs = {};
  LD.drag = null;
  toolsCalls = 0;
  drawCalls = 0;
  LD.down({ pointerId: 2, clientX: 10, clientY: 6, target: {} });
  assert.deepEqual(Array.from(LD.sel), ['a'], 'tapping an element selects it');
  assert.equal(LD.drag.m, 'mv', 'selected element can still be dragged');
  assert.equal(LD.drag.o.length, 1);
  assert.ok(toolsCalls > 0 && drawCalls > 0, 'tools and canvas refresh after selecting');
});

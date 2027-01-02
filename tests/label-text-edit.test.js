'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

function makeEventTarget() {
  const map = {};
  return {
    _listeners: map,
    addEventListener(ev, fn) { (map[ev] || (map[ev] = [])).push(fn); },
    removeEventListener(ev, fn) {
      const a = map[ev];
      if (!a) return;
      const i = a.indexOf(fn);
      if (i >= 0) a.splice(i, 1);
    },
    listenerCount(ev) { return ev ? (map[ev] || []).length : Object.values(map).reduce((n, a) => n + a.length, 0); }
  };
}

function loadDesigner() {
  const doc = { activeElement: null, _listeners: {}, addEventListener() {}, removeEventListener() {} };
  const body = makeEl('body', doc);
  const documentElement = makeEl('html', doc);
  const windowTarget = makeEventTarget();
  const vvTarget = makeEventTarget();
  const visualViewport = Object.assign({
    width: 360, height: 640, offsetLeft: 0, offsetTop: 0
  }, vvTarget);

  function makeEl(tag, ownerDoc) {
    const el = {
      tagName: String(tag || 'div').toUpperCase(),
      id: '',
      _classes: new Set(),
      children: [],
      parentNode: null,
      style: {},
      dataset: {},
      attrs: {},
      _listeners: {},
      innerHTML: '',
      textContent: '',
      value: '',
      offsetHeight: undefined,
      _doc: ownerDoc,
      get className() { return [...el._classes].join(' '); },
      set className(v) { el._classes = new Set(String(v || '').split(/\s+/).filter(Boolean)); },
      get classList() {
        return {
          add(...c) { c.forEach(x => el._classes.add(x)); },
          remove(...c) { c.forEach(x => el._classes.delete(x)); },
          toggle(c, f) { const on = f === undefined ? !el._classes.has(c) : !!f; if (on) el._classes.add(c); else el._classes.delete(c); return on; },
          contains(c) { return el._classes.has(c); }
        };
      },
      setAttribute(k, v) {
        el.attrs[k] = String(v);
        if (k === 'id') el.id = String(v);
        if (k === 'class') el.className = String(v);
      },
      getAttribute(k) { return k === 'id' ? el.id : (k in el.attrs ? el.attrs[k] : null); },
      removeAttribute(k) { delete el.attrs[k]; },
      hasAttribute(k) { return k in el.attrs; },
      appendChild(c) {
        if (!c) return c;
        if (c.parentNode) c.parentNode.removeChild(c);
        c.parentNode = el;
        el.children.push(c);
        return c;
      },
      removeChild(c) {
        const i = el.children.indexOf(c);
        if (i >= 0) el.children.splice(i, 1);
        if (c) c.parentNode = null;
        return c;
      },
      remove() { if (el.parentNode) el.parentNode.removeChild(el); },
      addEventListener(ev, fn) { (el._listeners[ev] || (el._listeners[ev] = [])).push(fn); },
      removeEventListener(ev, fn) {
        const a = el._listeners[ev];
        if (!a) return;
        const i = a.indexOf(fn);
        if (i >= 0) a.splice(i, 1);
      },
      dispatchEvent(ev) {
        ev = ev || {};
        if (!ev.type) ev.type = 'click';
        if (!ev.target) ev.target = el;
        if (!ev.preventDefault) ev.preventDefault = () => { ev.defaultPrevented = true; };
        for (const fn of (el._listeners[ev.type] || []).slice()) fn(ev);
      },
      click() { el.dispatchEvent({ type: 'click', target: el }); },
      focus() {
        if (ownerDoc) ownerDoc.activeElement = el;
        for (const fn of (el._listeners.focus || []).slice()) fn({ type: 'focus', target: el });
      },
      blur() { if (ownerDoc && ownerDoc.activeElement === el) ownerDoc.activeElement = null; },
      getBoundingClientRect() { return el._rect || { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; },
      querySelector() { return null; },
      querySelectorAll() { return []; }
    };
    return el;
  }

  function findById(root, id) {
    if (!root) return null;
    if (root.id === id) return root;
    for (const c of root.children || []) {
      const r = findById(c, id);
      if (r) return r;
    }
    return null;
  }

  doc.body = body;
  doc.documentElement = documentElement;
  doc.createElement = tag => makeEl(tag, doc);
  doc.getElementById = id => findById(body, id) || findById(documentElement, id);
  doc.querySelector = sel => sel && sel.startsWith('#') ? doc.getElementById(sel.slice(1)) : null;
  doc.querySelectorAll = () => [];

  let nextTimer = 1;
  const activeTimers = new Map();
  const setTimeoutFn = (fn, ms) => {
    const id = nextTimer++;
    const t = global.setTimeout(() => {
      activeTimers.delete(id);
      try { fn(); } catch (e) { /* test timers are best-effort */ }
    }, ms);
    activeTimers.set(id, t);
    return id;
  };
  const clearTimeoutFn = id => {
    const t = activeTimers.get(id);
    if (t) global.clearTimeout(t);
    activeTimers.delete(id);
  };

  const local = new Map();
  const localStorage = {
    getItem: k => local.has(k) ? local.get(k) : null,
    setItem: (k, v) => local.set(k, String(v)),
    removeItem: k => local.delete(k)
  };
  const docListeners = makeEventTarget();
  doc.addEventListener = docListeners.addEventListener;
  doc.removeEventListener = docListeners.removeEventListener;
  const window = Object.assign({
    document: doc,
    localStorage,
    innerWidth: 360,
    innerHeight: 640,
    visualViewport,
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    devicePixelRatio: 1,
    location: { hash: '#labels' },
    history: { length: 1, back() {}, pushState() {}, replaceState() {} }
  }, windowTarget);
  // Event methods from windowTarget are copied above; keep shared listener storage.
  const toasts = [];
  const DB = { d: { set: {}, labels: [], prods: [] }, save() { DB.saved++; }, saved: 0 };
  let uidN = 0;

  const sb = {
    console, setTimeout: setTimeoutFn, clearTimeout: clearTimeoutFn,
    setInterval, clearInterval, Date, Math, JSON, Promise, Map, Set, WeakMap, RegExp,
    Uint8Array, Uint8ClampedArray, Float32Array, Float64Array, Uint32Array, TextEncoder, URL, Blob,
    document: doc, window, location: window.location, history: window.history, localStorage,
    navigator: { onLine: false, userAgent: '', language: 'en' },
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    requestAnimationFrame: fn => setTimeoutFn(fn, 0),
    AFTER: {}, DB, V: {},
    toast: m => toasts.push(String(m)), render() {}, closeAll() {}, openSheet() {},
    uid: () => 'uid' + (++uidN), esc: s => String(s == null ? '' : s), I: () => '', icon: () => '',
    $: sel => doc.querySelector(sel), confirm: () => true,
    Image: function Image() {}
  };
  sb.globalThis = sb;

  // Minimal unified overlay stack matching core.js pop/close semantics.
  let MX_OV = [];
  function mxOvPush(id, onClose) {
    const entry = { id: String(id || ''), onClose: typeof onClose === 'function' ? onClose : null };
    MX_OV.push(entry);
    return entry;
  }
  function mxOvCloseEntry(entry, reason) {
    const i = MX_OV.indexOf(entry);
    if (i < 0) return false;
    MX_OV.splice(i, 1);
    if (entry.onClose) entry.onClose(reason || 'user');
    return true;
  }
  function mxOvBack() {
    if (!MX_OV.length) return null;
    const top = MX_OV.pop();
    if (top.onClose) top.onClose('back');
    return top;
  }
  Object.assign(sb, { MX_OV, mxOvPush, mxOvCloseEntry, mxOvBack });

  const src = ['js/label-codecs.js', 'js/label-fit.js', 'js/label-samples.js', 'barcode.js', 'labeldesign.js']
    .map(f => read(f)).join('\n') + '\n;globalThis.__LD=LD;';
  const ctx = vm.createContext(sb);
  vm.runInContext(src, ctx, { filename: 'label-text-edit-test.js' });
  const LD = sb.__LD;

  const canvas = makeEl('canvas', doc);
  canvas._rect = { left: 10, top: 20, right: 410, bottom: 320, width: 400, height: 300 };
  const scroll = makeEl('div', doc);
  scroll.scrollLeft = 0;
  scroll.scrollTop = 0;
  sb.$ = sel => {
    if (sel === '#ldcv') return canvas;
    if (sel === '#ldc') return scroll;
    if (typeof sel === 'string' && sel.startsWith('#')) return doc.getElementById(sel.slice(1));
    return null;
  };

  return {
    LD, sb, doc, window, visualViewport, body, canvas,
    MX_OV: () => MX_OV,
    activeTimers,
    toasts,
    setViewport(w, h, left, top) {
      visualViewport.width = w; visualViewport.height = h;
      visualViewport.offsetLeft = left || 0; visualViewport.offsetTop = top || 0;
      window.innerWidth = w; window.innerHeight = h;
    }
  };
}

function textEl(id, text, x, y, w, h) {
  return { id, type: 'text', x: x === undefined ? 4 : x, y: y === undefined ? 4 : y, w: w === undefined ? 18 : w, h: h === undefined ? 6 : h, text, fs: 3 };
}

function setupT(env, els, w, h) {
  const { LD } = env;
  LD.T = { id: 'label1', w: w || 50, h: h || 25, shape: 'rect', els };
  LD.sel = [];
  LD.hist = [LD.snapshot()];
  LD.redo = [];
  LD.k = 2;
  LD.vrot = 0;
  LD.lt = null;
  LD.drag = null;
  LD.ptrs = {};
  LD._guides = [];
  LD._te = null;
  const calls = { tools: 0, draw: 0, prep: 0, autoFit: 0, ask: 0, clamp: 0, undo: [] };
  LD.tools = () => { calls.tools++; };
  LD.draw = () => { calls.draw++; };
  LD.prep = () => { calls.prep++; return Promise.resolve(); };
  LD.askCommit = () => { calls.ask++; };
  LD.autoFit = e => { calls.autoFit++; e.fs = 2; };
  LD.clampEl = () => { calls.clamp++; return false; };
  LD.undoBar = (msg, fn) => { calls.undo.push({ msg, fn }); };
  return calls;
}

function closeIfOpen(env) {
  if (env.LD._te) env.LD.textEditClose(false, 'test-cleanup');
}

test('inline text editor source uses English labels, overlay manager and theme CSS', () => {
  const src = read('labeldesign.js');
  const css = read('pos.css');
  assert.match(src, /textEditOpen\(id\)/);
  assert.match(src, /textEditClose\(save,reason\)/);
  assert.match(src, /mxOvPush\('ldte'/);
  assert.match(src, /rm\.textContent='Remove'/);
  assert.match(src, /ok\.textContent='Done'/);
  assert.match(src, /hit\.type==='text'\).*textEditOpen/);
  assert.match(css, /\.ldte-scrim\{/);
  assert.match(css, /\.ldte\{[^}]*max-width:calc\(100vw - 16px\)/);
  assert.match(css, /\.ldte-btn\{[^}]*height:34px/);
  assert.doesNotMatch(src.match(/\/\* ---------- inline text editor ---------- \*\/[\s\S]*?\/\* ---------- editor shell ---------- \*\//)[0], /[^\x00-\x7F]/);
  assert.doesNotMatch(css.match(/\/\* ===== Inline text editor ===== \*\/[\s\S]*?\/\* ===== BETA STEP 5/)[0], /\.chk\b/);
});

test('double-tapping text opens inline editing, while single tap, drag and resize stay unchanged', async () => {
  const env = loadDesigner();
  const { LD, sb } = env;
  const calls = setupT(env, [textEl('a', 'One', 4, 4, 40, 18)]);
  env.setViewport(360, 640);
  let editCalls = 0, openCalls = 0;
  LD.edit = () => { editCalls++; };
  const realOpen = LD.textEditOpen;
  LD.textEditOpen = function (id) { openCalls++; return realOpen.call(this, id); };
  const cx = 10 + (4 + 20) * LD.k, cy = 20 + (4 + 9) * LD.k;

  // Single tap selects and prepares drag, without editing.
  LD.down({ pointerId: 1, clientX: cx, clientY: cy, target: { setPointerCapture() {} } });
  assert.equal(LD.drag.m, 'mv');
  assert.deepEqual(Array.from(LD.sel), ['a']);
  assert.equal(editCalls, 0);
  assert.equal(openCalls, 0);
  await LD.up({ pointerId: 1 });
  assert.equal(openCalls, 0);

  // Moving a drag never opens the inline editor.
  LD.lt = null;
  LD.down({ pointerId: 2, clientX: cx, clientY: cy, target: { setPointerCapture() {} } });
  LD.move({ pointerId: 2, clientX: cx + 30, clientY: cy + 20 });
  await LD.up({ pointerId: 2 });
  assert.equal(openCalls, 0);
  assert.equal(editCalls, 0);

  // A resize gesture on a selected text element stays a resize.
  LD.lt = null;
  LD.sel = ['a'];
  const hnd = LD.handles(LD.T.els[0])[0];
  LD.down({ pointerId: 3, clientX: 10 + hnd.x * LD.k, clientY: 20 + hnd.y * LD.k, target: { setPointerCapture() {} } });
  assert.equal(LD.drag.m, 'rs');
  assert.equal(openCalls, 0);
  await LD.up({ pointerId: 3 });

  // Two taps inside the double-tap window open the inline editor, not the sheet.
  LD.T.els[0].x = 4; LD.T.els[0].y = 4;
  LD.T.els[0].w = 40; LD.T.els[0].h = 18;
  LD.lt = null;
  LD.down({ pointerId: 4, clientX: cx, clientY: cy, target: { setPointerCapture() {} } });
  await LD.up({ pointerId: 4 });
  LD.down({ pointerId: 5, clientX: cx, clientY: cy, target: { setPointerCapture() {} } });
  await LD.up({ pointerId: 5 });
  assert.equal(openCalls, 1);
  assert.equal(editCalls, 0);
  assert.ok(LD._te && LD._te.id === 'a');
  assert.ok(env.doc.getElementById('ldte'));
  assert.ok(env.doc.getElementById('ldte_input'));
  assert.ok(env.doc.getElementById('ldte-scrim'));
  closeIfOpen(env);
});

test('Done saves changed text, redraws/prepares once, and unchanged text adds no history', async () => {
  const env = loadDesigner();
  const { LD, doc } = env;
  const calls = setupT(env, [textEl('a', 'One', 4, 4, 18, 6)]);
  LD.T.els[0].fit = 1;
  LD.sel = ['a'];
  env.setViewport(360, 640);

  assert.equal(LD.textEditOpen('a'), true);
  const panel = doc.getElementById('ldte'), scrim = doc.getElementById('ldte-scrim'), input = doc.getElementById('ldte_input');
  const rm = doc.getElementById('ldte_remove'), ok = doc.getElementById('ldte_done');
  assert.ok(panel && scrim && input && rm && ok);
  assert.equal(input.tagName, 'TEXTAREA');
  assert.equal(input.value, 'One');
  assert.equal(rm.textContent, 'Remove');
  assert.equal(ok.textContent, 'Done');
  assert.equal(env.MX_OV().length, 1);
  assert.equal(env.MX_OV()[0].id, 'ldte');
  assert.equal(doc.activeElement, input);
  assert.equal(env.activeTimers.size, 2, 'keyboard reposition timers are tracked');

  input.value = 'Updated';
  ok.click();
  assert.equal(LD._te, null);
  assert.equal(doc.getElementById('ldte'), null);
  assert.equal(doc.getElementById('ldte-scrim'), null);
  assert.equal(env.MX_OV().length, 0, 'overlay entry closes with the editor');
  assert.equal(env.activeTimers.size, 0, 'position timers are cleared');
  assert.equal(LD.T.els[0].text, 'Updated');
  assert.equal(calls.ask, 1, 'askCommit runs before history snapshot');
  assert.equal(calls.autoFit, 1, 'fit text is auto-fitted');
  assert.equal(calls.clamp, 1);
  assert.equal(LD.hist.length, 2);
  assert.equal(calls.tools, 1);
  assert.equal(calls.prep, 1);
  assert.ok(calls.draw >= 1);
  await Promise.resolve();
  assert.ok(calls.draw >= 2, 'prep redraws after async resources are ready');

  // Reopening and closing without changing text does not push history or call prep.
  calls.tools = calls.draw = calls.prep = calls.ask = calls.autoFit = calls.clamp = 0;
  LD.textEditOpen('a');
  env.doc.getElementById('ldte_input').value = 'Updated';
  env.doc.getElementById('ldte_done').click();
  assert.equal(LD.hist.length, 2);
  assert.equal(calls.prep, 0);
  assert.equal(calls.tools, 0);
  assert.equal(calls.draw, 0);
  assert.equal(calls.ask, 0);
  assert.equal(LD._te, null);
});

test('tapping outside the inline editor saves and closes it', () => {
  const env = loadDesigner();
  const { LD, doc } = env;
  const calls = setupT(env, [textEl('a', 'One')]);
  env.setViewport(360, 640);
  LD.textEditOpen('a');
  doc.getElementById('ldte_input').value = 'Outside saved';
  doc.getElementById('ldte-scrim').click();
  assert.equal(LD._te, null);
  assert.equal(LD.T.els[0].text, 'Outside saved');
  assert.equal(LD.hist.length, 2);
  assert.equal(calls.tools, 1);
  assert.equal(doc.getElementById('ldte'), null);
  assert.equal(env.MX_OV().length, 0);
  assert.equal(env.activeTimers.size, 0);
});

test('Remove deletes only that text element, discards edits, and Undo restores it', () => {
  const env = loadDesigner();
  const { LD, doc } = env;
  const calls = setupT(env, [textEl('a', 'First'), textEl('b', 'Second', 25, 4, 18, 6)]);
  LD.sel = ['a'];
  env.setViewport(360, 640);
  assert.equal(LD.T.els.length, 2);
  LD.textEditOpen('a');
  doc.getElementById('ldte_input').value = 'Do not save';
  doc.getElementById('ldte_remove').click();
  assert.equal(LD._te, null);
  assert.equal(doc.getElementById('ldte'), null);
  assert.deepEqual(LD.T.els.map(e => e.id), ['b'], 'only the edited element is removed');
  assert.deepEqual(Array.from(LD.sel), []);
  assert.equal(LD.T.els[0].text, 'Second');
  assert.equal(calls.undo.length, 1);
  assert.equal(calls.undo[0].msg, 'Deleted');
  assert.equal(typeof calls.undo[0].fn, 'function');
  assert.equal(env.MX_OV().length, 0);

  calls.undo[0].fn();
  assert.deepEqual(LD.T.els.map(e => e.id).sort(), ['a', 'b'], 'Undo restores the removed element');
  assert.equal(LD.T.els.find(e => e.id === 'a').text, 'First', 'unsaved textarea edits were discarded');
  assert.equal(LD.hist.length, 1, 'Undo restores the previous history snapshot');
});

test('Phone Back closes and saves inline editing first without closing the designer or lower overlays', () => {
  const env = loadDesigner();
  const { LD, doc, sb } = env;
  setupT(env, [textEl('a', 'One')]);
  env.setViewport(360, 640);
  const ld = doc.createElement('div'); ld.id = 'ld'; doc.body.appendChild(ld);
  let lowerClosed = 0;
  sb.mxOvPush('sheet', () => { lowerClosed++; });
  LD.textEditOpen('a');
  assert.equal(env.MX_OV().length, 2);
  assert.equal(env.MX_OV()[1].id, 'ldte');
  doc.getElementById('ldte_input').value = 'Back saved';
  const top = sb.mxOvBack();
  assert.equal(top.id, 'ldte');
  assert.equal(LD._te, null);
  assert.equal(env.MX_OV().length, 1);
  assert.equal(env.MX_OV()[0].id, 'sheet');
  assert.equal(lowerClosed, 0, 'Back only consumed the inline editor');
  assert.ok(doc.getElementById('ld'));
  assert.equal(LD.T.els[0].text, 'Back saved');
  assert.equal(doc.getElementById('ldte'), null);
  assert.equal(env.activeTimers.size, 0);
});

test('360px keyboard-shrunk visual viewport keeps the field and buttons clamped inside', () => {
  const env = loadDesigner();
  const { LD, doc } = env;
  const calls = setupT(env, [textEl('a', 'Edge', 335, 280, 10, 5)], 400, 300);
  env.setViewport(360, 260, 0, 0);
  env.canvas._rect = { left: 0, top: 0, right: 360, bottom: 260, width: 360, height: 260 };
  LD.k = 1;
  LD.textEditOpen('a');
  const panel = doc.getElementById('ldte');
  const left = parseFloat(panel.style.left), top = parseFloat(panel.style.top), width = parseFloat(panel.style.width);
  const maxH = parseFloat(panel.style.maxHeight);
  assert.ok(width <= 360 - 16, 'panel never exceeds viewport minus margins');
  assert.ok(width >= 220 || width === 360 - 16);
  assert.ok(left >= 8 && left + width <= 360 - 8, 'panel horizontally clamped');
  assert.equal(top, 260 - 8 - 104, 'panel sits above the bottom viewport edge');
  assert.ok(top >= 8 && top + 104 <= 260 - 8, 'panel vertically clamped');
  assert.equal(maxH, 260 - 16);
  assert.equal(panel.style.overflow, 'auto');
  assert.ok(panel.children.includes(doc.getElementById('ldte_input')));
  const acts = doc.getElementById('ldte_input').parentNode && panel.children.find(c => c.classList.contains('ldte-acts'));
  assert.ok(acts, 'actions row is inside the panel');
  assert.ok(acts.children.includes(doc.getElementById('ldte_remove')));
  assert.ok(acts.children.includes(doc.getElementById('ldte_done')));
  assert.ok(doc.getElementById('ldte_remove').textContent === 'Remove');
  assert.ok(doc.getElementById('ldte_done').textContent === 'Done');

  // Keyboard opening shrinks the viewport again: reposition listeners clamp to the new box.
  env.setViewport(360, 210, 0, 0);
  env.visualViewport.listenerCount('resize');
  for (const fn of (env.visualViewport._listeners.resize || []).slice()) fn({ type: 'resize' });
  const top2 = parseFloat(panel.style.top), maxH2 = parseFloat(panel.style.maxHeight);
  assert.equal(maxH2, 210 - 16);
  assert.ok(top2 >= 8 && top2 + 104 <= 210 - 8, 'repositioned panel fits the smaller keyboard viewport');
  closeIfOpen(env);
  assert.equal(env.activeTimers.size, 0);
});

test('inline editor position follows canvas mapping in normal and rotated views', () => {
  const env = loadDesigner();
  const { LD } = env;
  setupT(env, [textEl('a', 'Pos', 4, 5, 10, 6)]);
  env.setViewport(1000, 800);
  env.canvas._rect = { left: 10, top: 20, right: 410, bottom: 320, width: 400, height: 300 };
  LD.k = 2;
  LD.vrot = 0;
  LD.textEditOpen('a');
  let p = LD.textEditPos();
  assert.equal(p.x, 10 + 4 * 2);
  assert.equal(p.y, 20 + 5 * 2);
  assert.equal(p.w, 10 * 2);
  assert.equal(p.h, 6 * 2);
  assert.equal(LD._te.el.style.left, Math.round(p.x) + 'px');
  assert.equal(LD._te.el.style.top, Math.round(p.y) + 'px');
  closeIfOpen(env);

  LD.vrot = 90;
  LD.textEditOpen('a');
  p = LD.textEditPos();
  const expectedX = 10 + (25 - (5 + 6)) * 2;
  const expectedY = 20 + 4 * 2;
  assert.equal(p.x, expectedX);
  assert.equal(p.y, expectedY);
  assert.equal(p.w, 6 * 2);
  assert.equal(p.h, 10 * 2);
  assert.equal(LD._te.el.style.left, expectedX + 'px');
  assert.equal(LD._te.el.style.top, expectedY + 'px');
  closeIfOpen(env);
});

test('closing listeners and timers are cleaned up, and done/close wire off active editing', async () => {
  const env = loadDesigner();
  const { LD, doc, sb } = env;
  setupT(env, [textEl('a', 'One')]);
  env.setViewport(360, 640);
  const baseWin = env.window.listenerCount();
  const baseVv = env.visualViewport.listenerCount();
  LD.textEditOpen('a');
  assert.ok(env.window.listenerCount() >= baseWin + 2);
  assert.ok(env.visualViewport.listenerCount() >= baseVv + 2);
  assert.equal(env.activeTimers.size, 2);
  doc.getElementById('ldte_input').value = 'Done saved';
  LD.done();
  assert.equal(LD._te, null);
  assert.equal(LD.T.els[0].text, 'Done saved');
  assert.equal(env.window.listenerCount(), baseWin, 'window listeners removed');
  assert.equal(env.visualViewport.listenerCount(), baseVv, 'visualViewport listeners removed');
  assert.equal(env.activeTimers.size, 0);
  assert.ok(env.toasts.includes('Changes applied'));

  // LD.close saves and removes any inline editor before removing the designer shell.
  const ld = doc.createElement('div'); ld.id = 'ld'; doc.body.appendChild(ld);
  let after = 0;
  LD.afterClose = () => { after++; };
  LD.textEditOpen('a');
  doc.getElementById('ldte_input').value = 'Close saved';
  LD.close();
  assert.equal(LD._te, null);
  assert.equal(LD.T.els[0].text, 'Close saved');
  assert.equal(doc.getElementById('ld'), null);
  assert.equal(doc.getElementById('ldte'), null);
  assert.equal(after, 1);
  assert.equal(env.activeTimers.size, 0);

  // Opening another label saves and closes the previous inline session first.
  setupT(env, [textEl('a', 'One')]);
  sb.DB.d.labels.push({ id: 'label2', name: 'Second', w: 50, h: 25, els: [] });
  LD.textEditOpen('a');
  doc.getElementById('ldte_input').value = 'Pre-open saved';
  const oldT = LD.T;
  LD.head = () => {}; LD.fit = () => {}; LD.draw = () => {}; LD.tools = () => {}; LD.bind = () => {}; LD.profileOnOpen = () => {};
  LD.prep = async () => {};
  LD.afterClose = null;
  await LD.open('label2');
  assert.equal(oldT.els[0].text, 'Pre-open saved');
  assert.equal(doc.getElementById('ldte'), null);
  assert.equal(LD._te, null);
  assert.notEqual(LD.T, oldT, 'opened label becomes active after saving the old inline edit');
  assert.equal(LD.T.id, 'label2');
});

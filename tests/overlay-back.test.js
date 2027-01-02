'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const tick = async (ms = 25) => { await new Promise(r => setTimeout(r, ms)); await new Promise(r => setTimeout(r, 0)); };

function makeDom() {
  const listeners = { window: {}, document: {} };
  function on(map, ev, fn) { (map[ev] || (map[ev] = [])).push(fn); }
  function off(map, ev, fn) { const a = map[ev]; if (!a) return; const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1); }
  function emit(map, ev, e) { for (const fn of (map[ev] || []).slice()) fn(e || { type: ev }); }

  class FakeEl {
    constructor(tag, id) {
      this.tagName = String(tag || 'div').toUpperCase();
      this.id = id || '';
      this._classes = new Set();
      this.children = [];
      this.parentNode = null;
      this.style = {};
      this.dataset = {};
      this.attrs = {};
      this._listeners = {};
      this._innerHTML = '';
      this._q = new Map();
      this.textContent = '';
      this.value = '';
      this.scrollTop = 0;
      this.innerHTML = '';
    }
    get className() { return [...this._classes].join(' '); }
    set className(v) { this._classes = new Set(String(v || '').split(/\s+/).filter(Boolean)); }
    get classList() {
      const el = this;
      return {
        add(...c) { c.forEach(x => el._classes.add(x)); },
        remove(...c) { c.forEach(x => el._classes.delete(x)); },
        toggle(c, force) {
          const on = force === undefined ? !el._classes.has(c) : !!force;
          if (on) el._classes.add(c); else el._classes.delete(c);
          return on;
        },
        contains(c) { return el._classes.has(c); }
      };
    }
    set innerHTML(v) {
      this._innerHTML = String(v == null ? '' : v);
      if (v !== undefined) this.children = [];
      this._q.clear();
    }
    get innerHTML() { return this._innerHTML; }
    setAttribute(k, v) {
      v = String(v);
      this.attrs[k] = v;
      if (k === 'id') this.id = v;
      if (k === 'class') this.className = v;
    }
    getAttribute(k) { return k === 'id' ? this.id : (k in this.attrs ? this.attrs[k] : null); }
    removeAttribute(k) { delete this.attrs[k]; }
    hasAttribute(k) { return k in this.attrs; }
    appendChild(c) {
      if (!c) return c;
      if (c.parentNode) c.parentNode.removeChild(c);
      c.parentNode = this;
      this.children.push(c);
      return c;
    }
    removeChild(c) {
      const i = this.children.indexOf(c);
      if (i >= 0) this.children.splice(i, 1);
      if (c) c.parentNode = null;
      return c;
    }
    remove() { if (this.parentNode) this.parentNode.removeChild(this); }
    addEventListener(ev, fn) { on(this._listeners, ev, fn); }
    removeEventListener(ev, fn) { off(this._listeners, ev, fn); }
    dispatchEvent(ev) {
      ev = ev || {};
      if (!ev.type) ev.type = 'click';
      if (!ev.target) ev.target = this;
      if (!ev.preventDefault) ev.preventDefault = () => {};
      emit(this._listeners, ev.type, ev);
    }
    click() { this.dispatchEvent({ type: 'click', target: this }); }
    focus() {}
    select() {}
    blur() {}
    scrollIntoView() {}
    closest(sel) { return matches(this, sel) ? this : null; }
    querySelector(sel) {
      if (this._q.has(sel)) return this._q.get(sel);
      if (sel.startsWith('#')) {
        const id = sel.slice(1);
        const hit = findById(this, id);
        if (hit) return hit;
        if (this._innerHTML.includes('id="' + id + '"')) {
          const d = new FakeEl('div', id);
          this._q.set(sel, d);
          return d;
        }
        return null;
      }
      if (sel.startsWith('.')) {
        const cls = sel.slice(1).split(/[.:\[]/)[0];
        const hit = findByClass(this, cls);
        if (hit) return hit;
        if (cls && this._innerHTML.includes(cls)) {
          const d = new FakeEl('div');
          d.className = cls;
          this._q.set(sel, d);
          return d;
        }
        return null;
      }
      return null;
    }
    querySelectorAll(sel) {
      if (sel === 'video' || sel === 'select' || sel === 'input[type="date"]') return [];
      if (sel === '[data-mx-act]' || sel === '[data-a]') {
        const attr = sel === '[data-mx-act]' ? 'data-mx-act' : 'data-a';
        const re = new RegExp(attr + '="(\\d+)"', 'g');
        const out = [];
        let m;
        while ((m = re.exec(this._innerHTML))) {
          const b = new FakeEl('button');
          b.setAttribute(attr, m[1]);
          out.push(b);
        }
        return out;
      }
      return [];
    }
    getBoundingClientRect() { return { left: 10, top: 10, right: 210, bottom: 210, width: 200, height: 200 }; }
  }
  function findById(root, id) {
    if (root.id === id) return root;
    for (const c of root.children || []) { const r = findById(c, id); if (r) return r; }
    return null;
  }
  function findByClass(root, cls) {
    if (root._classes && root._classes.has(cls)) return root;
    for (const c of root.children || []) { const r = findByClass(c, cls); if (r) return r; }
    return null;
  }
  function matches(el, sel) {
    if (!sel) return false;
    if (sel.startsWith('#')) return el.id === sel.slice(1);
    if (sel.startsWith('.')) return el._classes && el._classes.has(sel.slice(1).split(/[.:\[]/)[0]);
    return false;
  }

  const body = new FakeEl('body');
  const documentElement = new FakeEl('html');
  documentElement.dataset = { theme: 'dark' };
  const doc = {
    documentElement, body,
    activeElement: null,
    _listeners: listeners.document,
    addEventListener: (ev, fn) => on(listeners.document, ev, fn),
    removeEventListener: (ev, fn) => off(listeners.document, ev, fn),
    createElement: tag => new FakeEl(tag),
    querySelector(sel) {
      if (sel.startsWith('#')) {
        const id = sel.slice(1);
        return findById(body, id) || findById(documentElement, id) || (doc._ids && doc._ids[id]) || null;
      }
      if (sel.startsWith('.')) return findByClass(body, sel.slice(1).split(/[.:\[]/)[0]);
      return null;
    },
    querySelectorAll(sel) { return doc.querySelector(sel) ? [doc.querySelector(sel)] : []; }
  };
  const ids = {
    '#sheet': new FakeEl('div', 'sheet'),
    '#sheet-body': new FakeEl('div', 'sheet-body'),
    '#ov': new FakeEl('div', 'ov'),
    '#drawer': new FakeEl('aside', 'drawer'),
    '#toast': new FakeEl('div', 'toast'),
    '#app': new FakeEl('main', 'app'),
    '#nav': new FakeEl('nav', 'nav'),
    '#hset': new FakeEl('button', 'hset')
  };
  doc._ids = {};
  for (const k of Object.keys(ids)) {
    ids[k].id = k.slice(1);
    doc._ids[ids[k].id] = ids[k];
  }
  body.appendChild(ids['#sheet']);
  body.appendChild(ids['#sheet-body']);
  body.appendChild(ids['#ov']);
  body.appendChild(ids['#drawer']);

  const local = new Map();
  const localStorage = {
    getItem: k => local.has(k) ? local.get(k) : null,
    setItem: (k, v) => local.set(k, String(v)),
    removeItem: k => local.delete(k),
    clear: () => local.clear()
  };

  const location = {
    _hash: '#labels', _internal: false,
    get hash() { return this._hash; },
    set hash(v) {
      v = String(v || '');
      if (!v.startsWith('#')) v = '#' + v;
      if (v === this._hash) return;
      this._hash = v;
      if (!this._internal) history.navigate(v);
    }
  };
  function toHash(u) {
    if (!u) return location.hash;
    u = String(u);
    return u.startsWith('#') ? u : '#' + u;
  }
  const history = {
    stack: [{ state: null, hash: '#labels' }],
    idx: 0,
    backCalls: 0,
    get state() { return this.stack[this.idx] ? this.stack[this.idx].state : null; },
    get length() { return this.stack.length; },
    pushState(state, title, url) {
      const h = url ? toHash(url) : location.hash;
      location._internal = true; location._hash = h; location._internal = false;
      this.stack = this.stack.slice(0, this.idx + 1);
      this.stack.push({ state, hash: h });
      this.idx = this.stack.length - 1;
    },
    replaceState(state, title, url) {
      const h = url ? toHash(url) : location.hash;
      location._internal = true; location._hash = h; location._internal = false;
      this.stack[this.idx] = { state, hash: h };
    },
    navigate(h) {
      this.stack = this.stack.slice(0, this.idx + 1);
      this.stack.push({ state: null, hash: h });
      this.idx = this.stack.length - 1;
    },
    back() {
      this.backCalls++;
      setTimeout(() => {
        if (this.idx <= 0) return;
        this.idx--;
        const e = this.stack[this.idx];
        location._internal = true; location._hash = e.hash; location._internal = false;
        emit(listeners.window, 'popstate', { type: 'popstate', state: e.state });
      }, 0);
    },
    userBack() {
      if (this.idx <= 0) return false;
      this.idx--;
      const e = this.stack[this.idx];
      location._internal = true; location._hash = e.hash; location._internal = false;
      emit(listeners.window, 'popstate', { type: 'popstate', state: e.state });
      return true;
    }
  };

  const window = {
    innerWidth: 1024, innerHeight: 768,
    localStorage, history, location,
    _listeners: listeners.window,
    addEventListener: (ev, fn) => on(listeners.window, ev, fn),
    removeEventListener: (ev, fn) => off(listeners.window, ev, fn),
    dispatch: (ev, e) => emit(listeners.window, ev, e),
    scrollTo() {},
    matchMedia: () => ({ matches: false })
  };
  doc.dispatchKey = e => emit(listeners.document, 'keydown', e || {});
  doc.dispatch = (ev, e) => emit(listeners.document, ev, e);
  return { doc, window, history, location, localStorage, FakeEl };
}

function makeCoreEnv() {
  const d = makeDom();
  const context = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    Date, Math, JSON, Promise, Map, Set, WeakMap, RegExp,
    document: d.doc, window: d.window, history: d.history, location: d.location,
    localStorage: d.localStorage, navigator: { onLine: true, userAgent: '' },
    I: () => '', structuredClone: v => JSON.parse(JSON.stringify(v)),
    Event: class Event { constructor(type) { this.type = type; } },
    requestAnimationFrame: fn => setTimeout(fn, 0)
  };
  d.window.document = d.doc;
  d.window.localStorage = d.localStorage;
  const ctx = vm.createContext(context);
  vm.runInContext(read('core.js'), ctx, { filename: 'core.js' });
  const ev = code => vm.runInContext(code, ctx);
  ev("globalThis.__renders=0; globalThis.__lastHash=null; render=function(){__renders++;__lastHash=location.hash;};");
  return { d, ctx, ev };
}

function makeAdminEnv() {
  const d = makeDom();
  let src = read('admin.js');
  const a = src.indexOf('/* Compact unified overlay stack');
  const b = src.indexOf("$('#lo').innerHTML");
  assert.ok(a >= 0 && b > a, 'admin overlay manager block exists');
  const code = `
    const $=(s,r=document)=>r.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    function I(){return ''}
    const A={liveUn:null};
  ` + src.slice(a, b);
  const context = {
    console, setTimeout, clearTimeout, Date, Math, JSON, Promise, Map, Set,
    document: d.doc, window: d.window, history: d.history, location: d.location,
    localStorage: d.localStorage, navigator: {}, I: () => '', esc: s => String(s)
  };
  const ctx = vm.createContext(context);
  vm.runInContext(code, ctx, { filename: 'admin-manager.js' });
  const ev = code => vm.runInContext(code, ctx);
  return { d, ctx, ev };
}

test('Back closes the top sheet, stays on the same screen and reports the reason', async () => {
  const { d, ev } = makeCoreEnv();
  ev("globalThis.__reason=null; openSheet('<h3>Template details</h3>', undefined, r=>{__reason=r});");
  assert.equal(d.location.hash, '#labels');
  assert.equal(ev('MX_OV.length'), 1);
  assert.equal(ev('mxOvTop().id'), 'sheet');
  assert.equal(d.history.idx, 1, 'one guard entry is pushed');
  assert.equal(d.doc.querySelector('#sheet').classList.contains('open'), true);
  assert.equal(d.doc.querySelector('#ov').classList.contains('on'), true);

  assert.equal(d.history.userBack(), true);
  assert.equal(ev('MX_OV.length'), 0);
  assert.equal(ev('mxOvHas()'), false);
  assert.equal(ev('__reason'), 'back');
  assert.equal(d.location.hash, '#labels', 'route did not change');
  assert.equal(d.history.idx, 0, 'Back consumed the guard, not a screen');
  assert.equal(d.doc.querySelector('#sheet').classList.contains('open'), false);
  assert.equal(d.doc.querySelector('#ov').classList.contains('on'), false);
  assert.equal(ev('__renders'), 0);
});

test('X/backdrop close removes the guard entry without leaving extra history', async () => {
  const { d, ev } = makeCoreEnv();
  ev("openSheet('<h3>One</h3>');");
  assert.equal(d.history.stack.length, 2);
  assert.equal(d.history.idx, 1);
  ev('mxOvCloseTop();');
  assert.equal(ev('MX_OV.length'), 0);
  assert.equal(d.doc.querySelector('#sheet').classList.contains('open'), false);
  await tick();
  assert.equal(d.history.idx, 0);
  assert.equal(d.history.state, null, 'guard state was removed');
  assert.equal(d.history.backCalls, 1);

  // Reopening reuses the current entry; stale forward history must not stack up.
  ev("openSheet('<h3>Two</h3>');");
  assert.equal(d.history.idx, 1);
  assert.equal(d.history.stack.length, 2);
  ev('mxOvCloseTop();');
  await tick();
  assert.equal(d.history.idx, 0);
  assert.equal(d.history.backCalls, 2);
});

test('Stacked overlays close one at a time; Back on confirm is Cancel', async () => {
  const { d, ev } = makeCoreEnv();
  ev("openSheet('<h3>Edit form</h3>');");
  const confirm = ev("mxConfirm('Delete this form?',{okText:'Delete',danger:true})");
  assert.equal(ev('MX_OV.length'), 2);
  assert.equal(d.history.idx, 1, 'one shared guard entry for both layers');

  // Back closes only the dialog; the underlying sheet and route stay.
  d.history.userBack();
  assert.equal(await confirm, false, 'Back resolves confirm as Cancel');
  assert.equal(ev('MX_OV.length'), 1);
  assert.equal(ev('mxOvTop().id'), 'sheet');
  assert.equal(d.location.hash, '#labels');
  assert.equal(d.doc.querySelector('#sheet').classList.contains('open'), true);
  assert.equal(d.doc.querySelector('#mx-dlg-ov'), null);
  assert.equal(d.history.idx, 1, 'a fresh guard protects the remaining sheet');

  // Back again closes the sheet and leaves the base history entry.
  d.history.userBack();
  assert.equal(ev('MX_OV.length'), 0);
  assert.equal(d.location.hash, '#labels');
  assert.equal(d.history.idx, 0);
  assert.equal(d.doc.querySelector('#sheet').classList.contains('open'), false);
});

test('X/backdrop on a stacked dialog leaves the sheet open; closeAll drops one guard', async () => {
  const { d, ev } = makeCoreEnv();
  ev("openSheet('<h3>Under</h3>');");
  const confirm = ev("mxConfirm('Delete?')");
  ev('mxOvCloseTop();');
  assert.equal(await confirm, false);
  assert.equal(ev('MX_OV.length'), 1);
  assert.equal(ev('mxOvTop().id'), 'sheet');
  assert.equal(d.doc.querySelector('#sheet').classList.contains('open'), true);
  await tick();
  assert.equal(d.history.idx, 1, 'guard kept while a lower overlay remains');

  ev("openSheet('<h3>Under</h3>'); mxConfirm('Again?');");
  ev('closeAll();');
  assert.equal(ev('MX_OV.length'), 0);
  assert.equal(d.doc.querySelector('#sheet').classList.contains('open'), false);
  assert.equal(d.doc.querySelector('#ov').classList.contains('on'), false);
  await tick();
  assert.equal(d.history.idx, 0);
});

test('Legacy Dlg.confirm/prompt use the dialog stack and Back counts as Cancel', async () => {
  const { d, ev } = makeCoreEnv();
  ev("globalThis.__clicks=0; Dlg.confirm('Discard bill?',()=>{__clicks++});");
  assert.equal(ev('MX_OV.length'), 1);
  assert.equal(ev('mxOvTop().id'), 'dlg');
  d.history.userBack();
  await tick(0);
  assert.equal(ev('__clicks'), 0);
  assert.equal(ev('MX_OV.length'), 0);
  assert.equal(d.location.hash, '#labels');

  // Replacing an open legacy confirm must not lose the new callback.
  ev("globalThis.__a=0; globalThis.__b=0; Dlg.confirm('First',()=>{__a++}); Dlg.confirm('Second',()=>{__b++});");
  ev("mxDlgClose(true,'user');");
  await tick(0);
  assert.equal(ev('__a'), 0);
  assert.equal(ev('__b'), 1);

  // Prompt Back does not mutate anything; confirming with OK passes the value.
  ev("globalThis.__val='unset'; Dlg.prompt('Branch name','Name','',v=>{__val=v},'Add');");
  d.history.userBack();
  await tick(0);
  assert.equal(ev('__val'), 'unset');
  ev("globalThis.__val='unset'; Dlg.prompt('Branch name','Name','',v=>{__val=v},'Add');");
  ev("mxDlgClose('Main branch','user');");
  await tick(0);
  assert.equal(ev('__val'), 'Main branch');
});

test('Sheet replacement keeps one guard and does not clobber the new hook', async () => {
  const { d, ev } = makeCoreEnv();
  ev("globalThis.__r=[]; openSheet('<h3>One</h3>',undefined,r=>__r.push('one:'+r));");
  ev("openSheet('<h3>Two</h3>',undefined,r=>__r.push('two:'+r));");
  assert.equal(ev('MX_OV.length'), 1);
  assert.equal(d.history.idx, 1);
  assert.deepEqual([...ev('__r')], ['one:replace']);
  d.history.userBack();
  assert.deepEqual([...ev('__r')], ['one:replace', 'two:back']);
  assert.equal(ev('MX_OV.length'), 0);
});

test('Menu, date picker and drawer stack over a sheet and close one layer per Back', async () => {
  const { d, ev } = makeCoreEnv();
  ev("openSheet('<h3>Sheet</h3>');");
  ev("mxMenu(null,[{value:'a',label:'A'},{value:'b',label:'B'}],'a',()=>{});");
  assert.equal(ev('mxOvTop().id'), 'menu');
  d.history.userBack();
  assert.equal(ev('MX_OV.length'), 1);
  assert.equal(ev('mxOvTop().id'), 'sheet');
  assert.equal(d.doc.querySelector('#sheet').classList.contains('open'), true);

  ev("globalThis.__dateInput={tagName:'INPUT',type:'date',value:'2026-01-15',labels:[],parentNode:null,getAttribute:()=>null,setAttribute:()=>{},dispatchEvent:()=>{},closest:()=>null}; mxDateOpen(__dateInput);");
  assert.equal(ev('mxOvTop().id'), 'cal');
  d.history.userBack();
  assert.equal(ev('mxOvTop().id'), 'sheet');
  assert.equal(d.history.idx, 1);

  d.history.userBack();
  assert.equal(ev('MX_OV.length'), 0);
  assert.equal(d.history.idx, 0);

  // Drawer -> theme sheet -> Back closes sheet only, stay on drawer route.
  ev("closeAll(); location.hash='#home';");
  await tick();
  const baseIdx = d.history.idx;
  ev('openDrawer();');
  assert.equal(ev('mxOvTop().id'), 'drawer');
  assert.equal(d.doc.querySelector('#drawer').classList.contains('open'), true);
  ev("themeSheet();");
  assert.equal(ev('mxOvTop().id'), 'sheet');
  assert.equal(ev('MX_OV.length'), 2);
  d.history.userBack();
  assert.equal(ev('MX_OV.length'), 1);
  assert.equal(ev('mxOvTop().id'), 'drawer');
  assert.equal(d.doc.querySelector('#drawer').classList.contains('open'), true);
  assert.equal(d.location.hash, '#home');
  d.history.userBack();
  assert.equal(ev('MX_OV.length'), 0);
  assert.equal(d.doc.querySelector('#drawer').classList.contains('open'), false);
  assert.equal(d.history.idx, baseIdx);
});

test('Navigation with an overlay open replaces the guard instead of adding an entry', async () => {
  const { d, ev } = makeCoreEnv();
  ev("globalThis.__reason=null; openSheet('<h3>Sheet</h3>',undefined,r=>__reason=r);");
  assert.equal(d.history.stack.length, 2);
  ev("go('billing');");
  assert.equal(d.location.hash, '#billing');
  assert.equal(ev('__reason'), 'nav');
  assert.equal(ev('MX_OV.length'), 0);
  assert.equal(d.history.stack.length, 2, 'guard entry was rewritten to the target route');
  assert.equal(d.history.idx, 1);
  assert.equal(d.history.state, null);
  assert.equal(ev('__renders'), 1);
  assert.equal(ev('__lastHash'), '#billing');
  // Going back from the target reaches the original screen in one step.
  d.history.userBack();
  assert.equal(d.location.hash, '#labels');
  assert.equal(d.history.idx, 0);
  assert.equal(ev('MX_OV.length'), 0, 'no ghost overlay intercepts the next Back');
});

test('Same-route go closes overlays and renders without adding history', async () => {
  const { d, ev } = makeCoreEnv();
  ev("openSheet('<h3>Sheet</h3>');");
  ev("go('labels');");
  assert.equal(ev('MX_OV.length'), 0);
  assert.equal(d.location.hash, '#labels');
  assert.equal(ev('__renders'), 1);
  await tick();
  assert.equal(d.history.idx, 0);
  assert.equal(d.history.stack.length, 2);
});

test('Escape closes only the top overlay and leaves the route alone', async () => {
  const { d, ev } = makeCoreEnv();
  ev("openSheet('<h3>Sheet</h3>'); mxConfirm('Delete?');");
  const evt = { key: 'Escape', defaultPrevented: false, preventDefault() { this.defaultPrevented = true; } };
  d.doc.dispatchKey(evt);
  assert.equal(evt.defaultPrevented, true);
  assert.equal(ev('MX_OV.length'), 1);
  assert.equal(ev('mxOvTop().id'), 'sheet');
  assert.equal(d.location.hash, '#labels');
});

test('Admin overlay manager closes only the top layer and Back cancels confirm', async () => {
  const { d, ev } = makeAdminEnv();
  ev("openSheet('<h3>Edit plan</h3>');");
  const p = ev("mxAdminConfirm('Delete plan?','Delete')");
  assert.equal(ev('MX_OV.length'), 2);
  assert.equal(d.history.idx, 1);
  d.history.userBack();
  assert.equal(await p, false);
  assert.equal(ev('MX_OV.length'), 1);
  assert.equal(ev('mxOvTop().id'), 'sheet');
  assert.equal(d.doc.querySelector('#sheet').classList.contains('open'), true);
  assert.equal(d.location.hash, '#labels');

  d.history.userBack();
  assert.equal(ev('MX_OV.length'), 0);
  assert.equal(d.doc.querySelector('#sheet').classList.contains('open'), false);
  assert.equal(d.history.idx, 0);

  ev("openSheet('<h3>Layer</h3>');");
  ev('mxOvCloseTop();');
  await tick();
  assert.equal(d.history.idx, 0);
  assert.equal(ev('MX_OV.length'), 0);
});

test('Settings sub-page Back still navigates back and never saves unsaved drafts', () => {
  const src = read('settings.js');
  assert.match(src, /function settingsBack\(\)\{if\(typeof history!=='undefined'&&history\.length>1\)\{history\.back\(\);return\}go\('settings'\)\}/);
  assert.doesNotMatch(src, /addEventListener\(['"]popstate['"]/);
  assert.doesNotMatch(src, /addEventListener\(['"]hashchange['"]/);
  assert.doesNotMatch(src, /beforeunload/);

  // Run the actual draft/back helpers with minimal globals.
  const calls = { back: 0, go: [], render: 0 };
  const storage = { d: { set: { name: 'Old Shop' } }, save() { this.saved = (this.saved || 0) + 1; } };
  const c = {
    history: { length: 3, back() { calls.back++; } },
    go: n => calls.go.push(n),
    DB: storage,
    toast: () => {},
    render: () => { calls.render++; },
    document: { activeElement: null },
    $: () => null,
    I: () => ''
  };
  const ctx = vm.createContext(c);
  const lines = src.split('\n');
  const helperSrc = lines.slice(0, 4).join('\n') + '\n' + lines.find(l => l.startsWith('function settingsBack()'));
  vm.runInContext(helperSrc, ctx, { filename: 'settings-helpers.js' });
  vm.runInContext("draft('name','Draft Shop');", ctx);
  assert.equal(storage.d.set.name, 'Old Shop', 'draft stays in SD only');
  assert.equal(vm.runInContext('SD.name', ctx), 'Draft Shop');
  vm.runInContext('settingsBack();', ctx);
  assert.equal(calls.back, 1);
  assert.equal(calls.go.length, 0);
  assert.equal(calls.render, 0, 'Back does not re-render/save');
  assert.equal(storage.d.set.name, 'Old Shop', 'Back never saves unsaved form data');
  assert.equal(storage.saved, undefined, 'DB.save was not called by Back');
  vm.runInContext('saveDraft();', ctx);
  assert.equal(storage.d.set.name, 'Draft Shop');
  assert.equal(storage.saved, 1);
  c.history.length = 1;
  vm.runInContext('settingsBack();', ctx);
  assert.deepEqual(calls.go, ['settings'], 'fallback goes to settings when no history');
});

test('Overlay source contracts: all overlay surfaces use the unified manager and cache is v236', () => {
  const index = read('index.html'), adminHtml = read('admin.html');
  assert.match(index, /id="ov" onclick="mxOvCloseTop\(\)"/);
  assert.match(adminHtml, /id="ov" onclick="mxOvCloseTop\(\)"/);
  assert.doesNotMatch(index, /id="ov" onclick="closeAll\(\)"/);
  assert.doesNotMatch(adminHtml, /id="ov" onclick="closeAll\(\)"/);

  const core = read('core.js');
  assert.match(core, /function mxOvPush\(/);
  assert.match(core, /function mxOvCloseTop\(/);
  assert.match(core, /onclick="mxOvCloseTop\(\)"/, 'sheet X button uses top close');
  assert.match(core, /window\.addEventListener\('popstate',mxOvPopState\)/);
  assert.doesNotMatch(core, /history\.pushState\(\{mxSeq/, 'old per-overlay guards removed');

  const ld = read('labeldesign.js');
  assert.match(ld, /mxOvPush\('ldcpop'/);
  assert.match(ld, /mxOvPush\('ldmove'/);
  assert.match(ld, /mxOvPush\('piccrop'/);
  assert.doesNotMatch(ld, /mxSeq|ldCard|_popPop|ldMove|_movePop|_moveKey|_popKey/);

  const billing = read('billing.js');
  assert.match(billing, /mxOvPush\('upi'/);
  assert.doesNotMatch(billing, /upiQrPop|upiQrKey|UPIQ_GUARD/);

  const barcode = read('barcode.js');
  assert.match(barcode, /openScanner\(onCode,\{[^}]*onClose:reason=>\{mxScanActive=false;/s);
  assert.match(barcode, /if\(back&&typeof mxOvCloseTop==='function'\)mxOvCloseTop\('user'\)/);
  assert.doesNotMatch(barcode, /mxScanPop|mxScanHist/);

  const legal = read('legal.js');
  assert.match(legal, /mxOvPush\('legal'/);
  assert.match(legal, /mxOvCloseEntry\(e/);

  const stock = read('stock.js');
  assert.match(stock, /onClose:reason=>\{[\s\S]*?reason!=='all'[\s\S]*?stockTakeRender\(\)/);
  assert.doesNotMatch(stock, /ov\.onclick=\(\)=>closeAll\(\)/);

  const admin = read('admin.js');
  assert.match(admin, /function mxAdmDlgClose\(v,reason\)/);
  assert.match(admin, /mxOvPush\('mxadmdlg'/);
  assert.match(admin, /function mxAdminConfirm\(msg,okText\)/);
  assert.match(admin, /onclick="mxOvCloseTop\(\)"/);

  // Cache v236 across SW and every HTML asset query.
  const sw = read('sw.js');
  const m = /const V='(\d+)'/.exec(sw);
  assert.ok(m, 'sw.js exposes V');
  assert.equal(m[1], '236');
  for (const f of ['index.html', 'admin.html', 'datamatrix-scan-test.html', 'label-samples.html']) {
    const html = read(f);
    const vs = [...html.matchAll(/\?v=(\d+)/g)].map(x => x[1]);
    assert.ok(vs.length > 0, f + ' has versioned assets');
    assert.ok(vs.every(v => v === '236'), f + ' uses only v=236');
  }
});

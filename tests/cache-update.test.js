'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const SW_SRC = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const BASE = 'https://mexigo.test/app/';
const abs = u => new URL(String(u), BASE + 'sw.js').href;

function mkRes(body, extra) {
  return Object.assign({
    ok: true, status: 200, statusText: 'OK', type: 'basic', body: body || '',
    clone() { return mkRes(this.body, { ok: this.ok, status: this.status, type: this.type }); }
  }, extra || {});
}

class FakeCache {
  constructor() { this.map = new Map(); }
  _key(req, ignoreSearch) {
    const u = new URL(typeof req === 'string' ? req : req.url, BASE + 'sw.js');
    if (ignoreSearch) u.search = '';
    return u.href;
  }
  async put(req, res) { this.map.set(this._key(req, false), res); }
  async match(req, opts) {
    const ignore = !!(opts && opts.ignoreSearch);
    const direct = this._key(req, ignore);
    if (this.map.has(direct)) return this.map.get(direct);
    if (ignore) {
      for (const [key, res] of this.map) {
        const u = new URL(key);
        u.search = '';
        if (u.href === direct) return res;
      }
    }
    return undefined;
  }
  async keys() { return [...this.map.keys()].map(url => ({ url })); }
  async delete(req) {
    const direct = this._key(req, false);
    if (this.map.delete(direct)) return true;
    const target = this._key(req, true);
    for (const key of [...this.map.keys()]) {
      const u = new URL(key);
      u.search = '';
      if (u.href === target) { this.map.delete(key); return true; }
    }
    return false;
  }
}

class FakeCaches {
  constructor() { this.store = new Map(); }
  async open(name) {
    if (!this.store.has(name)) this.store.set(name, new FakeCache());
    return this.store.get(name);
  }
  async keys() { return [...this.store.keys()]; }
  async delete(name) { return this.store.delete(name); }
  async match(req, opts) {
    for (const c of this.store.values()) {
      const hit = await c.match(req, opts);
      if (hit) return hit;
    }
    return undefined;
  }
}

function loadSW(caches, fetchImpl) {
  const listeners = {};
  const fetchCalls = [];
  let claimed = 0, skipped = 0;
  class FakeResponse {
    constructor(body, init) {
      this.body = body;
      this.status = (init && init.status) || 200;
      this.statusText = (init && init.statusText) || '';
      this.ok = this.status >= 200 && this.status < 300;
      this.type = 'basic';
    }
    clone() { return new FakeResponse(this.body, { status: this.status, statusText: this.statusText }); }
  }
  const self = {
    location: { href: BASE + 'sw.js', origin: new URL(BASE).origin },
    addEventListener(type, fn) { listeners[type] = fn; },
    clients: { claim: async () => { claimed++; } },
    skipWaiting: () => { skipped++; }
  };
  const ctx = vm.createContext({
    self, caches, URL, Promise, console, setTimeout, clearTimeout, Response: FakeResponse,
    fetch: async (input, init) => {
      const raw = typeof input === 'string' ? input : input.url;
      const url = abs(raw);
      fetchCalls.push({ url, raw, cache: init && init.cache });
      if (fetchImpl) return fetchImpl(url, input, init || {}, fetchCalls);
      return mkRes('net:' + url);
    }
  });
  vm.runInContext(SW_SRC, ctx, { filename: 'sw.js' });
  const info = vm.runInContext('({V,C,F0,F,FB})', ctx);
  async function fire(type, event) {
    let pending = null;
    listeners[type](Object.assign({}, event, { waitUntil(p) { pending = p; } }));
    if (pending) await pending;
  }
  async function fetchRequest(req) {
    let responded = null;
    listeners.fetch({ request: req, respondWith(p) { responded = p; } });
    return responded ? await responded : null;
  }
  return {
    info, listeners, fetchCalls, fire, fetchRequest,
    get claimed() { return claimed; },
    get skipped() { return skipped; }
  };
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

test('service worker bumps the cache and installs versioned shell files with cache reload', async () => {
  const caches = new FakeCaches();
  const sw = loadSW(caches);
  const V = sw.info.V;
  assert.ok(Number(V) >= 211, 'cache version must be bumped past v210');
  assert.equal(sw.info.C, 'mexigo-v' + V);
  assert.ok(sw.info.F.includes('barcode.js?v=' + V));
  assert.ok(sw.info.F.includes('js/label-codecs.js?v=' + V));
  assert.ok(sw.info.F.includes('js/label-fit.js?v=' + V));
  assert.ok(sw.info.F.includes('js/label-samples.js?v=' + V));
  assert.ok(sw.info.F.includes('js/label-forms.js?v=' + V));
  assert.ok(sw.info.F.includes('labeldesign.js?v=' + V));

  await sw.fire('install');
  const cache = await caches.open(sw.info.C);
  const cached = (await cache.keys()).map(k => k.url);
  for (const asset of sw.info.F) {
    assert.ok(cached.includes(abs(asset)), asset + ' must be precached');
  }
  for (const asset of sw.info.F0.filter(p => /\.(?:js|css)$/.test(p))) {
    assert.ok(cached.includes(abs(asset + '?v=' + V)), asset + ' must be precached with its version query');
  }
  assert.ok(sw.fetchCalls.length >= sw.info.F.length);
  for (const call of sw.fetchCalls) {
    assert.equal(call.cache, 'reload', call.raw + ' must bypass the HTTP cache on install');
  }
});

test('service worker activate drops old caches, scrubs API/version entries, and claims clients without clearing app data', async () => {
  const caches = new FakeCaches();
  const oldCache = await caches.open('mexigo-v208');
  await oldCache.put('barcode.js', mkRes('stale'));
  const sw = loadSW(caches);
  const current = await caches.open(sw.info.C);
  await current.put('https://api.firebaseio.com/x', mkRes('api'));
  await current.put('version.json', mkRes('{"min":1,"kill":false}'));
  await current.put('index.html', mkRes('ok'));

  await sw.fire('activate');
  assert.equal(caches.store.has('mexigo-v208'), false, 'old app cache must be deleted');
  assert.equal(caches.store.has(sw.info.C), true, 'current app cache must remain');
  const keys = (await current.keys()).map(k => k.url);
  assert.ok(keys.includes(abs('index.html')));
  assert.equal(keys.some(u => /firebaseio\.com/.test(u)), false);
  assert.equal(keys.some(u => /\/version\.json$/.test(u)), false);
  assert.equal(sw.claimed, 1, 'active worker must claim clients');
  const swCode = SW_SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
  assert.doesNotMatch(swCode, /localStorage|indexedDB/i, 'service worker must not touch saved labels');
});

test('service worker revalidates network-first and matches versioned shell files offline', async () => {
  const caches = new FakeCaches();
  let offline = false;
  const sw = loadSW(caches, async url => {
    if (offline) throw new Error('offline');
    return mkRes('fresh:' + url);
  });
  await sw.fire('install');
  sw.fetchCalls.length = 0;
  const versioned = abs('barcode.js?v=' + sw.info.V);
  const response = await sw.fetchRequest({ url: versioned, method: 'GET', mode: 'cors' });
  assert.equal(response.body, 'fresh:' + versioned);
  assert.equal(sw.fetchCalls.at(-1).cache, 'no-cache', 'same-origin fetches must revalidate HTTP cache');
  await flush();
  const cache = await caches.open(sw.info.C);
  assert.equal((await cache.match(versioned)).body, 'fresh:' + versioned, 'network response must refresh the cache');

  offline = true;
  const offlineRes = await sw.fetchRequest({ url: abs('barcode.js'), method: 'GET', mode: 'cors' });
  assert.equal(offlineRes.body, 'fresh:' + versioned, 'offline unversioned request must match the versioned cache entry');
});

test('HTML entry points load every local script and stylesheet with the same version as the precache', () => {
  const sw = loadSW(new FakeCaches());
  const V = sw.info.V;
  const expected = new RegExp('\\?v=' + V + '$');
  for (const file of ['index.html', 'admin.html', 'datamatrix-scan-test.html']) {
    const html = fs.readFileSync(path.join(ROOT, file), 'utf8');
    const refs = [
      ...[...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m => m[1]),
      ...[...html.matchAll(/<link\b[^>]*\bhref="([^"]+\.css(?:\?[^"]*)?)"/g)].map(m => m[1])
    ];
    assert.ok(refs.length > 0, file + ' must reference local assets');
    for (const ref of refs) {
      if (/^(?:https?:)?\/\//.test(ref)) continue;
      assert.match(ref, expected, file + ': ' + ref + ' must be versioned');
      assert.ok(sw.info.F.includes(ref), file + ': ' + ref + ' must be precached by sw.js');
    }
  }
});

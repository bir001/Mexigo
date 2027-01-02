'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const SOURCE = fs.readFileSync(path.join(ROOT, 'settings.js'), 'utf8');

function escapeHtml(v) {
  return String(v == null ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function loadSettings(extra) {
  const drawn = [];
  const calls = { render: 0, toast: [], save: 0 };
  let canvas = null;
  function FakeFileReader() { this.result = ''; }
  FakeFileReader.prototype.readAsDataURL = function () {
    this.result = 'data:image/png;base64,ORIGINAL';
    if (this.onload) this.onload();
  };
  function FakeImage() {
    this.naturalWidth = 1000;
    this.naturalHeight = 500;
    this.width = 1000;
    this.height = 500;
  }
  Object.defineProperty(FakeImage.prototype, 'src', {
    set(v) { this._src = v; if (this.onload) this.onload(); },
    get() { return this._src; }
  });
  const document = {
    activeElement: null,
    createElement(tag) {
      if (tag !== 'canvas') return {};
      canvas = {
        width: 0, height: 0,
        getContext() {
          return {
            clearRect() {},
            drawImage(img, x, y, w, h) { drawn.push({ img, x, y, w, h }); }
          };
        },
        toDataURL(type) { return 'data:image/png;base64,CANVAS-' + this.width + 'x' + this.height; }
      };
      return canvas;
    }
  };
  const ctx = Object.assign({
    console, document,
    window: { addEventListener() {} },
    FileReader: FakeFileReader,
    Image: FakeImage,
    V: {}, AFTER: {},
    $() { return null; },
    I() { return '<svg></svg>'; },
    esc: escapeHtml,
    toast(m) { calls.toast.push(String(m)); },
    render() { calls.render++; },
    DB: { d: { set: {} }, save() { calls.save++; } },
    localStorage: { getItem() { return null; }, setItem() {} },
    history: { length: 1 },
    navigator: {}
  }, extra || {});
  vm.createContext(ctx);
  vm.runInContext(SOURCE, ctx);
  return { ctx, calls, drawn, getCanvas: () => canvas };
}

test('Business and Header settings expose shop logo upload and remove controls', () => {
  const { ctx } = loadSettings();
  ctx.DB.d.set = { name: 'Gupta Traders', logo: '' };
  const business = vm.runInContext("settingsBody('business',k=>DB.d.set[k],DB.d.set)", ctx);
  assert.match(business, /Shop logo/);
  assert.match(business, /type="file" accept="image\/\*"/);
  assert.match(business, /onchange="logoUpload\(this\)"/);
  assert.match(business, /No logo/);
  assert.doesNotMatch(business, /<img src=/);

  const header = vm.runInContext("settingsBody('header',k=>DB.d.set[k],DB.d.set)", ctx);
  assert.match(header, /onchange="logoUpload\(this\)"/);
  assert.doesNotMatch(header, /setField\('logo'/);

  ctx.DB.d.set.logo = 'data:image/png;base64,SAVED';
  const withLogo = vm.runInContext("settingsBody('business',k=>DB.d.set[k],DB.d.set)", ctx);
  assert.match(withLogo, /<img src="data:image\/png;base64,SAVED" alt="Shop logo">/);
  assert.match(withLogo, /onclick="logoClear\(\)"/);
  assert.match(withLogo, /Remove logo/);
});

test('logoUpload preserves aspect ratio, caps size, uses PNG data URL and saves through draft', () => {
  const { ctx, calls, drawn } = loadSettings();
  ctx.DB.d.set = { name: 'Gupta Traders', logo: '' };
  vm.runInContext("logoUpload({files:[{type:'image/png'}]})", ctx);
  assert.equal(drawn.length, 1);
  assert.equal(drawn[0].w, 512);
  assert.equal(drawn[0].h, 256);
  assert.equal(drawn[0].w / drawn[0].h, 2);
  assert.equal(vm.runInContext('SD.logo', ctx), 'data:image/png;base64,CANVAS-512x256');
  assert.equal(calls.render, 1);
  assert.equal(ctx.DB.d.set.logo, '', 'upload stays in draft until saved');

  vm.runInContext('saveDraft()', ctx);
  assert.equal(ctx.DB.d.set.logo, 'data:image/png;base64,CANVAS-512x256');
  assert.equal(calls.save, 1);

  vm.runInContext('logoClear()', ctx);
  assert.equal(vm.runInContext('SD.logo', ctx), '');
  assert.equal(calls.render, 3);
});

test('logoUpload rejects non-image files and handles read failures cleanly', () => {
  const { ctx, calls } = loadSettings();
  vm.runInContext("logoUpload({files:[{type:'text/plain'}]})", ctx);
  assert.match(calls.toast.join(' '), /image/i);
  assert.equal(vm.runInContext('SD.logo', ctx), undefined);

  const broken = loadSettings({
    Image: function BrokenImage() {}
  });
  Object.defineProperty(broken.ctx.Image.prototype, 'src', {
    set() { if (this.onerror) this.onerror(); }
  });
  vm.runInContext("logoUpload({files:[{type:'image/png'}]})", broken.ctx);
  assert.match(broken.calls.toast.join(' '), /Could not read this image/i);
  assert.equal(vm.runInContext('SD.logo', broken.ctx), undefined);
});

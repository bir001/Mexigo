'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Samples = require('../js/label-samples.js');
const F = require('../js/label-forms.js');

const ROOT = path.join(__dirname, '..');
const plain = v => JSON.parse(JSON.stringify(v));

function fakeLocalStorage() {
  const map = new Map();
  return {
    map,
    getItem: k => map.has(k) ? map.get(k) : null,
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: k => { map.delete(k); },
    clear: () => { map.clear(); }
  };
}

function withLocalStorage(fn) {
  const ls = fakeLocalStorage();
  const prev = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { value: ls, configurable: true, writable: true });
  try {
    return fn(ls);
  } finally {
    if (prev) Object.defineProperty(globalThis, 'localStorage', prev);
    else delete globalThis.localStorage;
  }
}

function formDraft(extra) {
  return Object.assign({
    name: 'Counter Form',
    category: 'jewellery',
    size: { wMm: 100, hMm: 15, shape: 'rattail' },
    defaultDesignId: 't01-classic-left',
    codeType: 'auto',
    fields: {
      item: { used: true, required: true, order: 0 },
      shopName: { used: true, required: false, order: 1 },
      price: { used: true, required: false, order: 2 }
    },
    defaults: { copies: 2, shopNameSource: 'settings' },
    logo: null
  }, extra || {});
}

function drawnTag(els, extra) {
  return Object.assign({
    id: 'drawn-1',
    name: 'Legacy Tag',
    w: 92,
    h: 12,
    cat: 'jewellery',
    els: els || [{ id: 'e1', type: 'text', text: '{item} {code}', x: 1, y: 1, w: 40, h: 4, fs: 2 }]
  }, extra || {});
}

/* -------------------------------------------------------------------------- */
/* Module API and immutable built-ins                                         */
/* -------------------------------------------------------------------------- */

test('built-in form templates expose 25 immutable rat-tail definitions', () => {
  assert.equal(F.STORAGE_KEY, 'mx_label_forms_v1');
  assert.equal(F.BUILT_INS.length, 25);
  assert.equal(F.FIELD_KEYS.length, F.FIELD_DEFS.length);
  assert.equal(F.NOTICE, 'Form conversion may change the layout.');
  assert.match(F.SERIAL_WARNING, /#serial/);
  assert.match(F.SERIAL_WARNING, /unique code/);
  assert.deepEqual(F.CODE_TYPES, ['auto', 'barcode', 'qr', 'datamatrix']);
  assert.deepEqual(F.SHAPES, ['rattail', 'rect']);
  assert.equal(F.DESIGNS.length, 25);

  const ids = new Set();
  F.BUILT_INS.forEach((t, i) => {
    assert.equal(t.id, 'builtin-' + Samples.DESIGNS[i].id);
    assert.equal(t.name, Samples.DESIGNS[i].name);
    assert.equal(t.builtIn, true);
    assert.equal(t.defaultDesignId, Samples.DESIGNS[i].id);
    assert.equal(t.category, 'jewellery');
    assert.equal(t.codeType, 'auto');
    assert.deepEqual(plain(t.size), { wMm: 100, hMm: 15, shape: 'rattail' });
    assert.equal(t.source.type, 'builtin');
    assert.equal(F.isBuiltIn(t.id), true);
    assert.ok(!ids.has(t.id), 'unique built-in id');
    ids.add(t.id);

    assert.equal(Object.isFrozen(t), true, t.id + ' template is frozen');
    assert.equal(Object.isFrozen(t.size), true, t.id + ' size is frozen');
    assert.equal(Object.isFrozen(t.fields), true, t.id + ' fields are frozen');
    assert.equal(Object.isFrozen(t.fields.item), true, t.id + ' field rule is frozen');
    assert.equal(Object.isFrozen(t.source), true, t.id + ' source is frozen');
    assert.throws(() => { t.name = 'Changed'; }, TypeError);
    assert.throws(() => { t.size.wMm = 50; }, TypeError);
    assert.throws(() => { t.fields.item.used = false; }, TypeError);
  });
  assert.equal(F.designFor('t01-classic-left').id, 't01-classic-left');
  assert.equal(F.designFor('1').id, 't01-classic-left');
  assert.equal(F.designFor('missing-design'), null);
  assert.equal(Object.isFrozen(F.DESIGNS[0]), true);
});

test('saved form templates use only the additive mx_label_forms_v1 store', () => {
  withLocalStorage(ls => {
    ls.setItem('mx_pos_v2', JSON.stringify({ labels: [{ id: 'keep-me' }], set: { name: 'Mexigo' } }));
    ls.setItem('mx_label_forms_v1', JSON.stringify({ version: 1, templates: [{ id: 'builtin-bad', builtIn: true, name: 'Injected' }] }));
    const otherBefore = new Map(ls.map);

    assert.equal(F.saved().length, 0, 'stored built-ins are ignored');
    assert.equal(F.list().length, 25);

    const saved = F.save(formDraft({
      size: { wMm: 92, hMm: 12, shape: 'rattail', printAreas: { fold: 20, tailStart: 40, top: 1, bottom: 0.5 } },
      defaults: { copies: 999, shopNameSource: 'fixed', fixedShopName: '  Fixed Shop  ' }
    }));
    assert.match(saved.id, /^form-/);
    assert.equal(saved.builtIn, false);
    assert.equal(saved.name, 'Counter Form');
    assert.deepEqual(plain(saved.size), {
      wMm: 92, hMm: 12, shape: 'rattail',
      printAreas: { fold: 20, tailStart: 40, top: 1, bottom: 0.5 }
    });
    assert.deepEqual(plain(saved.defaults), { copies: 99, shopNameSource: 'fixed', fixedShopName: 'Fixed Shop' });
    assert.deepEqual(plain(saved.fields.shopName), { used: true, required: false, order: 1 });
    assert.ok(saved.createdAt > 0 && saved.updatedAt > 0);
    assert.equal(F.saved().length, 1);
    assert.equal(F.list().length, 26);
    assert.equal(F.get(saved.id).name, 'Counter Form');
    assert.equal(F.isBuiltIn(saved.id), false);

    // Only the additive key changes.
    assert.equal(ls.map.get('mx_pos_v2'), otherBefore.get('mx_pos_v2'));
    assert.equal(ls.map.size, otherBefore.size);
    const parsed = JSON.parse(ls.getItem('mx_label_forms_v1'));
    assert.equal(parsed.version, 1);
    assert.ok(Array.isArray(parsed.templates));
    assert.equal(parsed.templates.length, 1);
    assert.equal(parsed.templates[0].id, saved.id);

    // A returned saved template is a copy, not live store state.
    const getCopy = F.get(saved.id);
    getCopy.name = 'Mutated Copy';
    assert.equal(F.get(saved.id).name, 'Counter Form');
    const savedCopy = F.saved()[0];
    savedCopy.fields.item.used = false;
    assert.equal(F.get(saved.id).fields.item.used, true);

    // Update preserves id and createdAt, and normalizes input.
    const updated = F.update(saved.id, {
      name: 'Updated Counter Form',
      fields: { item: { used: false, required: true, order: 5 }, shopName: { used: true, required: false, order: 2 } },
      builtIn: true
    });
    assert.equal(updated.id, saved.id);
    assert.equal(updated.builtIn, false);
    assert.equal(updated.name, 'Updated Counter Form');
    assert.equal(updated.createdAt, saved.createdAt);
    assert.equal(updated.fields.item.used, false, 'unused fields cannot be required');
    assert.equal(updated.fields.item.required, false);
    assert.equal(updated.fields.item.order, 5);
    assert.equal(F.saved().length, 1);
    assert.equal(ls.map.size, otherBefore.size);

    // Save with an existing saved id updates rather than duplicating.
    const savedAgain = F.save(Object.assign({}, updated, { name: 'Saved Again' }));
    assert.equal(savedAgain.id, saved.id);
    assert.equal(F.saved().length, 1);
    assert.equal(F.get(saved.id).name, 'Saved Again');

    // Clone creates a new independent saved template.
    const copy = F.clone(saved.id, { name: 'Cloned Counter Form' });
    assert.notEqual(copy.id, saved.id);
    assert.equal(copy.name, 'Cloned Counter Form');
    assert.equal(copy.source.type, 'duplicate');
    assert.equal(F.saved().length, 2);
    const copy2 = F.clone(F.BUILT_INS[0].id);
    assert.equal(copy2.builtIn, false);
    assert.equal(copy2.name, F.BUILT_INS[0].name + ' copy');
    assert.equal(copy2.source.type, 'builtin');
    assert.equal(F.BUILT_INS[0].name, Samples.DESIGNS[0].name, 'built-in unchanged by duplicate');
    assert.equal(F.saved().length, 3);

    assert.equal(F.remove(copy.id), true);
    assert.equal(F.get(copy.id), null);
    assert.equal(F.saved().length, 2);

    // Corrupt storage is ignored without touching other keys.
    ls.setItem('mx_label_forms_v1', '{not json');
    assert.equal(F.saved().length, 0);
    assert.equal(ls.map.get('mx_pos_v2'), otherBefore.get('mx_pos_v2'));
  });
});

test('built-in form templates reject save, update, clone mutation targets and removal', () => {
  withLocalStorage(ls => {
    const builtin = F.BUILT_INS[0];
    const before = plain(builtin);
    assert.throws(() => F.save(Object.assign({}, before, { name: 'Changed' })), /immutable/);
    assert.throws(() => F.save({ name: 'Fixed id', id: builtin.id }), /immutable/);
    assert.throws(() => F.update(builtin.id, { name: 'Changed' }), /immutable/);
    assert.equal(F.remove(builtin.id), false);
    assert.equal(F.get(builtin.id).name, before.name);
    assert.equal(F.saved().length, 0);
    assert.equal(ls.getItem('mx_label_forms_v1'), null);
  });
});

/* -------------------------------------------------------------------------- */
/* Preview compiler                                                           */
/* -------------------------------------------------------------------------- */

test('all 25 built-in forms preview with sample values and real required-field blockers', () => {
  const all = F.previewAll(F.BUILT_INS);
  assert.equal(all.length, 25);
  for (const item of all) {
    assert.equal(item.ok, true, item.id + ': ' + item.reason);
    const p = item.preview;
    assert.equal(p.ok, true);
    assert.equal(p.templateId, 'builtin-' + p.designId);
    assert.equal(p.designId, F.designFor(p.designId).id);
    assert.deepEqual(p.size, [100, 15]);
    assert.equal(p.codeType, 'auto');
    assert.equal(p.code, Samples.SAMPLE_FIELDS.code);
    assert.ok(p.label && Array.isArray(p.label.els) && p.label.els.length > 0);
    assert.ok(Array.isArray(p.includedFields));
    for (const [k, f] of Object.entries(item.template.fields)) if (f.required && k !== "logo") assert.ok(p.fields[k], item.id + ": " + k);
    assert.equal(p.notes.length >= 0, true);
  }

  const p0 = F.preview(F.BUILT_INS[0]);
  assert.equal(p0.ok, true);
  assert.ok(p0.includedFields.includes('item'));
  assert.ok(p0.label.rattail && p0.label.rattail.printW > 0, 'preview compiles a rat-tail label');

  // A required field with a blank value blocks the preview with a clear reason.
  const tpl = formDraft({
    fields: {
      item: { used: true, required: true, order: 0 },
      shopName: { used: true, required: false, order: 1 }
    }
  });
  const missing = F.preview(tpl, { fields: { item: '' } });
  assert.equal(missing.ok, false);
  assert.match(missing.reason, /Required field "Item" is empty/);
  assert.equal(missing.label, undefined);

  const missingShop = F.preview(formDraft({
    fields: {
      item: { used: true, required: true, order: 0 },
      shopName: { used: true, required: true, order: 1 }
    }
  }), { fields: { shopName: '   ' } });
  assert.equal(missingShop.ok, false);
  assert.match(missingShop.reason, /Required field "Shop name" is empty/);
});

test('form preview recompiles from override fields, fixed shop defaults, and optional notes', () => {
  const tpl = formDraft({
    defaults: { copies: 1, shopNameSource: 'fixed', fixedShopName: 'Fixed Shop' },
    fields: {
      item: { used: true, required: true, order: 0 },
      shopName: { used: true, required: false, order: 1 },
      price: { used: true, required: false, order: 2 },
      logo: { used: true, required: false, order: 3 },
      material: { used: true, required: false, order: 4 }
    }
  });
  const p = F.preview(tpl, {
    fields: { item: 'Custom Ring', shopName: 'Ignored Shop', price: 'Rs 999', code: '123456789012' },
    codeType: 'qr'
  });
  assert.equal(p.ok, true, p.reason);
  assert.equal(p.fields.shopName, 'Fixed Shop');
  assert.equal(p.fields.item, 'Custom Ring');
  assert.equal(p.fields.price, 'Rs 999');
  assert.equal(p.code, '123456789012');
  assert.equal(p.codeType, 'qr');
  assert.match(p.label.codeType || p.codeType, /qr/);
  assert.ok(p.notes.some(n => /Material/.test(n) && /omitted/.test(n)));
  assert.ok(p.notes.some(n => /Logo/.test(n) && /not shown/.test(n)));
  assert.equal(tpl.defaults.fixedShopName, 'Fixed Shop');

  const before = plain(tpl);
  F.preview(tpl);
  assert.deepEqual(plain(tpl), before, 'preview must not mutate the template');
});

test('form preview rejects unsupported shapes, sizes, designs and required unsupported fields', () => {
  const builtinFields = F.BUILT_INS[0].fields;
  const base = {
    name: 'Preview Rules',
    size: { wMm: 100, hMm: 15, shape: 'rattail' },
    defaultDesignId: 't01-classic-left',
    fields: builtinFields,
    defaults: { copies: 1, shopNameSource: 'settings' }
  };

  const rect = F.preview(Object.assign({}, base, { size: { wMm: 100, hMm: 15, shape: 'rect' } }));
  assert.equal(rect.ok, false);
  assert.match(rect.reason, /rat-tail/);

  const badSize = F.preview(Object.assign({}, base, { size: { wMm: 33, hMm: 13, shape: 'rattail' } }));
  assert.equal(badSize.ok, false);
  assert.match(badSize.reason, /not a recognised rat-tail stock size/);

  const customSize = F.preview(Object.assign({}, base, {
    size: { wMm: 95, hMm: 15, shape: 'rattail', printAreas: { fold: 29, tailStart: 58, top: 0, bottom: 0 } }
  }));
  assert.equal(customSize.ok, true, customSize.reason);
  assert.deepEqual(customSize.size, [95, 15]);

  const noDesign = F.preview(Object.assign({}, base, { defaultDesignId: 'missing-design' }));
  assert.equal(noDesign.ok, false);
  assert.match(noDesign.reason, /Choose a form design/);

  const requiredUnsupported = F.preview(Object.assign({}, base, {
    fields: Object.assign({}, builtinFields, { material: { used: true, required: true, order: 10 } })
  }));
  assert.equal(requiredUnsupported.ok, false);
  assert.match(requiredUnsupported.reason, /does not support required field "Material"/);

  const optionalUnsupported = F.preview(Object.assign({}, base, {
    fields: Object.assign({}, builtinFields, { material: { used: true, required: false, order: 10 } })
  }));
  assert.equal(optionalUnsupported.ok, true, optionalUnsupported.reason);
  assert.ok(optionalUnsupported.notes.some(n => /Material/.test(n)));

  const logoRequired = F.preview(Object.assign({}, base, {
    fields: Object.assign({}, builtinFields, { logo: { used: true, required: true, order: 10 } })
  }));
  assert.equal(logoRequired.ok, false);
  assert.match(logoRequired.reason, /Logo field is used but no logo is set/);

  const logoOptional = F.preview(Object.assign({}, base, {
    fields: Object.assign({}, builtinFields, { logo: { used: true, required: false, order: 10 } })
  }));
  assert.equal(logoOptional.ok, true, logoOptional.reason);
  assert.ok(logoOptional.notes.some(n => /Logo/.test(n)));
});

/* -------------------------------------------------------------------------- */
/* Drawn-to-form conversion (§4.3)                                            */
/* -------------------------------------------------------------------------- */

test('conversion maps tokens by role, warns for unsupported fields, and omits unmapped content', () => {
  const drawn = drawnTag([
    { id: 't1', type: 'text', text: '{shop} {name} {purity}', x: 1, y: 1, w: 40, h: 3, fs: 2 },
    { id: 't2', type: 'text', text: '{gross} {net} {weight}', x: 1, y: 4, w: 40, h: 3, fs: 2 },
    { id: 't3', type: 'text', text: '{stone} {huid} {price} {mrp} {making} {material} {sku} {gst}', x: 1, y: 7, w: 40, h: 3, fs: 2 },
    { id: 't4', type: 'text', text: '{date} {batch}', x: 1, y: 10, w: 40, h: 2, fs: 1.8 },
    { id: 't5', type: 'text', text: 'Handmade', x: 1, y: 9, w: 30, h: 2, fs: 1.8 },
    { id: 't6', type: 'barcode', text: '{code}', x: 46, y: 1, w: 40, h: 8, sym: 'code128' },
    { id: 'l1', type: 'line', x: 1, y: 3, w: 42, h: 0.2, sw: 0.2 },
    { id: 'l2', type: 'border', x: 0.5, y: 0.5, w: 90, h: 11, sw: 0.2 },
    { id: 'l3', type: 'icon', x: 86, y: 1, w: 4, h: 4, icon: 'star' }
  ], { w: 100, h: 15, cat: 'garments' });
  const before = plain(drawn);
  const r = F.convertDrawn(drawn);
  assert.equal(r.ok, true, r.reason);
  assert.equal(r.legacyOnly, false);
  assert.equal(r.notice, F.NOTICE);
  assert.equal(r.serialWarning, null);

  for (const [from, field] of [
    ['{shop}', 'shopName'], ['{name}', 'item'], ['{purity}', 'purity'],
    ['{gross}', 'grossWeight'], ['{net}', 'netWeight'], ['{weight}', 'grossWeight'],
    ['{stone}', 'stoneMg'], ['{huid}', 'huid'], ['{price}', 'price'], ['{mrp}', 'price'],
    ['{making}', 'making'], ['{material}', 'material'], ['{sku}', 'skuRef'], ['{gst}', 'gst'],
    ['{code}', 'code']
  ]) {
    assert.ok(r.mapped.some(m => m.field === field && m.from === from), from + ' maps to ' + field);
  }

  const t = r.template;
  assert.equal(t.id, null);
  assert.equal(t.builtIn, false);
  assert.equal(t.name, 'Legacy Tag form');
  assert.equal(t.category, 'garment');
  assert.equal(t.size.shape, 'rattail');
  assert.equal(t.size.wMm, 100);
  assert.equal(t.size.hMm, 15);
  assert.deepEqual(plain(t.source), { type: 'drawn', labelId: 'drawn-1', name: 'Legacy Tag' });

  for (const k of ['shopName', 'item', 'purity', 'grossWeight', 'netWeight', 'price', 'making', 'huid', 'stoneMg', 'material', 'skuRef', 'gst']) {
    assert.equal(t.fields[k].used, true, k + ' mapped field is used');
    assert.equal(t.fields[k].required, false, k + ' token-only field is not forced required');
  }
  assert.equal(t.fields.weight.used, false, 'weight maps to grossWeight when net exists');
  assert.equal(t.fields.code, undefined, 'code is identity, not a form field');

  assert.ok(r.unmapped.some(u => u.text === '{batch}'));
  assert.ok(r.diff.omittedFields.includes('{batch}'));
  assert.ok(r.ignored.some(i => i.kind === 'token' && i.text === '{date}'));
  assert.ok(r.ignored.some(i => i.kind === 'fixed-text' && i.text === 'Handmade'));
  assert.ok(r.ignored.some(i => i.kind === 'style' && i.type === 'line'));
  assert.ok(r.ignored.some(i => i.kind === 'style' && i.type === 'border'));
  assert.ok(r.ignored.some(i => i.kind === 'style' && i.type === 'icon'));

  assert.ok(r.warnings.some(w => /Material/.test(w) && /not supported/.test(w)));
  assert.ok(r.warnings.some(w => /Stone weight/.test(w) && /not supported/.test(w)));
  assert.ok(r.preview.ok, r.preview.reason);
  assert.ok(r.preview.notes.some(n => /Material/.test(n)));
  assert.ok(r.compatibleDesigns.length > 0);
  assert.ok(r.compatibleDesigns.includes(t.defaultDesignId));
  assert.ok(r.diff.lines.some(l => /Decoration ignored/.test(l)));
  assert.ok(r.diff.lines.some(l => /Omitted \/ unmapped/.test(l)));
  assert.deepEqual(plain(drawn), before, 'convertDrawn must not mutate the drawn label');
});

test('conversion maps ask labels, shop literals, and canonical optional fields', () => {
  const drawn = drawnTag([
    { id: 'a1', type: 'text', text: '', ask: { name: 'Product' }, x: 1, y: 1, w: 30, h: 3, fs: 2 },
    { id: 'a2', type: 'text', text: '', ask: { name: 'Purity' }, x: 1, y: 4, w: 30, h: 3, fs: 2 },
    { id: 'a3', type: 'text', text: '', ask: { name: 'Weight' }, x: 1, y: 7, w: 30, h: 3, fs: 2 },
    { id: 'a4', type: 'text', text: '', ask: { name: 'Price' }, x: 1, y: 10, w: 30, h: 2, fs: 1.8 },
    { id: 'a5', type: 'text', text: '', ask: { name: 'Material' }, x: 35, y: 1, w: 20, h: 3, fs: 2 },
    { id: 'a6', type: 'text', text: '', ask: { name: 'HUID' }, x: 35, y: 4, w: 20, h: 3, fs: 2 },
    { id: 'a7', type: 'text', text: 'Mexigo', x: 35, y: 7, w: 20, h: 3, fs: 2 },
    { id: 'a8', type: 'text', text: 'Fixed note', x: 35, y: 10, w: 20, h: 2, fs: 1.8 },
    { id: 'b1', type: 'barcode', text: 'MEX-FIXED-1', x: 60, y: 1, w: 30, h: 8, sym: 'code128' }
  ], { w: 100, h: 15 });

  const r = F.convertDrawn(drawn, { shopName: 'Mexigo' });
  assert.equal(r.ok, true, r.reason);
  const byAsk = name => r.mapped.find(m => m.from === name);
  assert.equal(byAsk('Product').field, 'item');
  assert.equal(byAsk('Purity').field, 'purity');
  assert.equal(byAsk('Weight').field, 'weight');
  assert.equal(byAsk('Price').field, 'price');
  assert.equal(byAsk('Material').field, 'material');
  assert.equal(byAsk('HUID').field, 'huid');
  assert.ok(r.mapped.some(m => m.kind === 'literal' && m.from === 'Mexigo' && m.field === 'shopName'));
  assert.ok(r.ignored.some(i => i.kind === 'fixed-text' && i.text === 'Fixed note'));

  const f = r.template.fields;
  assert.equal(f.item.used, true);
  assert.equal(f.item.required, true, 'ask-derived core field starts required');
  assert.equal(f.purity.used, true);
  assert.equal(f.purity.required, true);
  assert.equal(f.weight.used, true);
  assert.equal(f.weight.required, true);
  assert.equal(f.price.used, true);
  assert.equal(f.price.required, false, 'price is canonical optional');
  assert.equal(f.material.used, true);
  assert.equal(f.material.required, false, 'unsupported optional form field is not forced required');
  assert.equal(f.huid.used, true);
  assert.equal(f.huid.required, false);
  assert.equal(f.shopName.used, true);
  assert.equal(f.shopName.required, false);

  // A fixed barcode payload maps to the new piece code identity.
  assert.ok(r.mapped.some(m => m.kind === 'barcode' && m.from === 'MEX-FIXED-1' && m.field === 'code'));
  assert.equal(r.serialWarning, null);
  assert.ok(r.preview.ok, r.preview.reason);
  assert.ok(r.warnings.some(w => /Material/.test(w)));

  // Without a shop literal match, identical literal is decoration only.
  const noShop = F.convertDrawn(drawn, { shopName: 'Other Shop' });
  assert.ok(noShop.ignored.some(i => i.kind === 'fixed-text' && i.text === 'Mexigo'));
  assert.equal(noShop.template.fields.shopName.used, false);
});

test('conversion maps weight to gross only when net exists', () => {
  const noNet = F.convertDrawn(drawnTag([
    { id: 't1', type: 'text', text: '{item} {weight}', x: 1, y: 1, w: 40, h: 4, fs: 2 }
  ]));
  assert.equal(noNet.ok, true, noNet.reason);
  assert.ok(noNet.mapped.some(m => m.kind === 'token' && m.from === '{weight}' && m.field === 'weight'));
  assert.equal(noNet.template.fields.weight.used, true);
  assert.equal(noNet.template.fields.grossWeight.used, false);

  const withNetLater = F.convertDrawn(drawnTag([
    { id: 't1', type: 'text', text: '{item} {weight}', x: 1, y: 1, w: 40, h: 3, fs: 2 },
    { id: 't2', type: 'text', text: '{net}', x: 1, y: 4, w: 40, h: 3, fs: 2 }
  ]));
  assert.equal(withNetLater.ok, true, withNetLater.reason);
  assert.ok(withNetLater.mapped.some(m => m.kind === 'token' && m.from === '{weight}' && m.field === 'grossWeight'));
  assert.equal(withNetLater.template.fields.grossWeight.used, true);
  assert.equal(withNetLater.template.fields.netWeight.used, true);
  assert.equal(withNetLater.template.fields.weight.used, false);
});

test('conversion shows the #serial warning and never imports old serial numbering as identity', () => {
  const drawn = drawnTag([
    { id: 't1', type: 'text', text: '{name} {{#serial}}', x: 1, y: 1, w: 40, h: 3, fs: 2 },
    { id: 'b1', type: 'barcode', text: '{{#serial}}', x: 46, y: 1, w: 40, h: 8, sym: 'code128' },
    { id: 't2', type: 'text', text: '', ask: { name: 'Serial' }, x: 1, y: 5, w: 40, h: 3, fs: 2 }
  ], { w: 100, h: 15 });
  const before = plain(drawn);
  const r = F.convertDrawn(drawn);
  assert.equal(r.ok, true, r.reason);
  assert.equal(r.serialWarning, F.SERIAL_WARNING);
  assert.ok(r.warnings.includes(F.SERIAL_WARNING));
  assert.equal(r.diff.serialWarning, F.SERIAL_WARNING);
  assert.ok(r.diff.lines.includes(F.SERIAL_WARNING));

  assert.ok(r.mapped.some(m => m.kind === 'serial' && m.from === '{{#serial}}' && m.field === 'code'));
  assert.ok(r.mapped.some(m => m.kind === 'serial' && m.from === '{{#serial}}' && m.field === 'codeText'));
  assert.ok(r.mapped.some(m => m.kind === 'serial-ask' && m.from === 'Serial' && m.field === 'codeText'));
  assert.equal(r.template.fields.codeText.used, true);
  assert.equal(r.template.fields.codeText.required, false, '#serial is not imported as identity');
  assert.equal(r.template.fields.code, undefined);
  assert.ok(r.preview.ok, r.preview.reason);
  assert.equal(r.preview.code, Samples.SAMPLE_FIELDS.code);
  assert.ok(!String(r.preview.code).includes('serial'));
  assert.deepEqual(plain(drawn), before);

  const codeFixed = F.convertDrawn(drawnTag([
    { id: 't1', type: 'text', text: '{item}', x: 1, y: 1, w: 30, h: 3, fs: 2 },
    { id: 'b1', type: 'barcode', text: 'MEX-000123', x: 40, y: 1, w: 30, h: 8, sym: 'code128' },
    { id: 'q1', type: 'qr', text: '{{code}}', x: 72, y: 1, w: 10, h: 10 }
  ]));
  assert.equal(codeFixed.ok, true, codeFixed.reason);
  assert.equal(codeFixed.serialWarning, null);
  assert.ok(codeFixed.mapped.some(m => m.kind === 'barcode' && m.from === 'MEX-000123' && m.field === 'code'));
  assert.ok(codeFixed.mapped.some(m => m.kind === 'token' && m.from === '{{code}}' && m.field === 'code'));
  assert.equal(codeFixed.template.fields.codeText.used, false);
});

test('conversion keeps structural legacy-only content legacy with explicit reasons', () => {
  const cases = [
    ['dataset', drawnTag(null, { dsId: 'ds-1' }), /data dataset/],
    ['top-level rules', drawnTag(null, { rules: [{ when: 'qty > 1' }] }), /conditional rules/],
    ['element rules', drawnTag([{ type: 'text', text: '{item}', rules: [{ when: 'x' }] }]), /conditional rules/],
    ['background image', drawnTag(null, { bg: { src: 'data:image/png;base64,AAA' } }), /background image/],
    ['table', drawnTag([{ type: 'table', rows: [['Item', 'Price']] }, { type: 'text', text: '{item}' }]), /table/],
    ['picture slot', drawnTag([{ type: 'picture', src: 'data:image/png;base64,AAA' }, { type: 'text', text: '{item}' }]), /custom picture slot/],
    ['non-logo image', drawnTag([{ type: 'image', src: 'data:image/png;base64,AAA' }, { type: 'text', text: '{item}' }]), /custom image slot/],
    ['advanced source', drawnTag([{ type: 'text', text: '{item}', src: { type: 'counter' } }]), /advanced variable source/],
    ['missing size', drawnTag(null, { w: 0, h: 0 }), /size is missing/],
    ['rectangular layout', drawnTag(null, { w: 50, h: 25 }), /Rectangular or custom/],
    ['no core fields', drawnTag([{ type: 'text', text: 'FIXED' }, { type: 'barcode', text: 'ONLY-CODE' }]), /No known core form fields/],
    ['no fitting design', drawnTag([
      { type: 'text', text: '', ask: { name: 'Item' } },
      { type: 'text', text: '', ask: { name: 'Purity' } },
      { type: 'text', text: '', ask: { name: 'Gross Weight' } },
      { type: 'text', text: '', ask: { name: 'Net Weight' } },
      { type: 'text', text: '', ask: { name: 'Price' } },
      { type: 'text', text: '', ask: { name: 'Making' } },
      { type: 'text', text: '', ask: { name: 'HUID' } },
      { type: 'text', text: '', ask: { name: 'Shop Name' } }
    ], { w: 63, h: 11 }), /No form design fits/]
  ];
  for (const [name, drawn, re] of cases) {
    const before = plain(drawn);
    const r = F.convertDrawn(drawn);
    assert.equal(r.ok, false, name);
    assert.equal(r.legacyOnly, true, name);
    assert.match(r.reason, re, name);
    assert.equal(r.template, null, name);
    assert.equal(r.preview, null, name);
    assert.equal(r.notice, F.NOTICE, name);
    assert.ok(r.diff && Array.isArray(r.diff.lines) && r.diff.lines.length > 0, name + ' diff');
    assert.ok(r.diff.lines.some(l => l.includes(r.reason)), name + ' diff includes reason');
    assert.deepEqual(plain(drawn), before, name + ' source unchanged');
  }

  const withSerial = F.convertDrawn(drawnTag([
    { type: 'table', rows: [['a']] },
    { type: 'barcode', text: '{{#serial}}' }
  ]));
  assert.equal(withSerial.legacyOnly, true);
  assert.equal(withSerial.serialWarning, F.SERIAL_WARNING);
  assert.ok(withSerial.warnings.includes(F.SERIAL_WARNING));
  assert.ok(withSerial.diff.lines.includes(F.SERIAL_WARNING));
});

test('conversion preserves size and print areas, selects compatible designs only, and extracts logos', () => {
  const drawn = drawnTag([
    { id: 't1', type: 'text', text: '{item}', x: 1, y: 1, w: 30, h: 3, fs: 2 }
  ], {
    w: 92, h: 12,
    cat: 'garments',
    printArea: { fold: 20, tailStart: 40, top: 1, bottom: 1 }
  });
  const r = F.convertDrawn(drawn, { name: 'Custom Converted Form' });
  assert.equal(r.ok, true, r.reason);
  assert.equal(r.template.name, 'Custom Converted Form');
  assert.equal(r.template.size.wMm, 92);
  assert.equal(r.template.size.hMm, 12);
  assert.equal(r.template.size.shape, 'rattail');
  assert.deepEqual(plain(r.template.size.printAreas), { fold: 20, tailStart: 40, top: 1, bottom: 1 });
  assert.equal(r.template.category, 'garment');
  assert.ok(r.compatibleDesigns.length > 0);
  assert.ok(r.compatibleDesigns.includes(r.template.defaultDesignId));
  assert.ok(r.preview.ok, r.preview.reason);
  assert.equal(r.preview.templateId, null);
  assert.deepEqual(r.preview.size, [92, 12]);

  for (const id of r.compatibleDesigns) {
    const p = F.preview(Object.assign({}, r.template, { defaultDesignId: id }));
    assert.equal(p.ok, true, id + ' works: ' + p.reason);
  }
  const wanted = r.compatibleDesigns[r.compatibleDesigns.length - 1];
  const chosen = F.convertDrawn(drawn, { designId: wanted });
  assert.equal(chosen.ok, true);
  assert.equal(chosen.template.defaultDesignId, wanted);
  assert.equal(chosen.preview.ok, true);

  const incompatible = Samples.DESIGNS.find(d => !r.compatibleDesigns.includes(d.id));
  assert.ok(incompatible, 'at least one design should be incompatible for this converted field set');
  const fallback = F.convertDrawn(drawn, { designId: incompatible.id });
  assert.equal(fallback.ok, true);
  assert.ok(fallback.compatibleDesigns.includes(fallback.template.defaultDesignId));
  assert.notEqual(fallback.template.defaultDesignId, incompatible.id);

  const withLogo = F.convertDrawn(drawnTag([
    { id: 't1', type: 'text', text: '{item}', x: 1, y: 1, w: 30, h: 3, fs: 2 },
    { id: 'brand', type: 'image', isLogo: true, src: 'data:image/png;base64,AAA', x: 1, y: 5, w: 8, h: 4 }
  ], { w: 100, h: 15 }));
  assert.equal(withLogo.ok, true, withLogo.reason);
  assert.equal(withLogo.template.logo.src, 'data:image/png;base64,AAA');
  assert.equal(withLogo.template.logo.aspect, 2);
  assert.equal(withLogo.template.logo.wMm, 8);
  assert.equal(withLogo.template.logo.hMm, 4);
  assert.ok(withLogo.template.logo.hash);
  assert.ok(withLogo.mapped.some(m => m.kind === 'logo' && m.field === 'logo'));
  assert.equal(withLogo.template.fields.logo.used, true);
  assert.equal(withLogo.template.fields.logo.required, false);
  assert.ok(withLogo.preview.ok, withLogo.preview.reason);

  const badLogo = F.convertDrawn(drawnTag([
    { type: 'text', text: '{item}' },
    { type: 'image', isLogo: true, src: '' }
  ]));
  assert.equal(badLogo.legacyOnly, true);
  assert.match(badLogo.reason, /Logo image has no usable source/);
});

/* -------------------------------------------------------------------------- */
/* Browser UI harness (VM)                                                    */
/* -------------------------------------------------------------------------- */

const cloneCanvas = () => {
  const cv = { width: 0, height: 0, style: {}, isConnected: true, dataset: {}, id: '', _drawn: 0 };
  cv.getContext = () => ({ drawImage() { cv._drawn++; } });
  cv.toDataURL = () => 'data:image/png;base64,MOCK';
  return cv;
};

function loadFormsUI(sharedStorage, options) {
  const noop = () => {};
  const opts = options || {};
  let uidSeq = 0;
  const storageMap = sharedStorage || new Map();
  const localStorage = {
    getItem: k => storageMap.has(k) ? storageMap.get(k) : null,
    setItem: (k, v) => { storageMap.set(k, String(v)); },
    removeItem: k => { storageMap.delete(k); },
    clear: () => { storageMap.clear(); }
  };
  const decode = s => String(s || '').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  const elements = new Map();
  const buttons = [];
  const queryOverrides = new Map();
  const toastMsgs = [];
  const bitmapCalls = [];
  const saveCalls = [];
  let sheetHtml = '';
  let renderCount = 0;
  let context = null;

  function mkNode(tag, id) {
    const node = {
      id: id || '', tagName: String(tag || '').toUpperCase(),
      value: '', checked: false, innerHTML: '', textContent: '',
      style: {}, dataset: {}, children: [],
      classList: {
        _set: new Set(),
        add(...a) { a.forEach(x => this._set.add(x)); },
        remove(...a) { a.forEach(x => this._set.delete(x)); },
        toggle(x, on) {
          if (on === undefined) on = !this._set.has(x);
          if (on) this._set.add(x); else this._set.delete(x);
          return on;
        },
        contains(x) { return this._set.has(x); }
      },
      addEventListener: noop, removeEventListener: noop, appendChild: noop, remove: noop,
      getContext: () => null, setAttribute: noop, getAttribute: () => null,
      querySelector: () => null, querySelectorAll: () => [], focus: noop
    };
    return node;
  }

  function parseSheet(html) {
    elements.clear();
    buttons.length = 0;
    sheetHtml = String(html);
    const tagRe = /<([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g;
    let m;
    while ((m = tagRe.exec(sheetHtml))) {
      const tag = m[1].toLowerCase();
      const attrs = m[2];
      const id = (/\bid="([^"]+)"/.exec(attrs) || [])[1];
      if (!id) continue;
      if (tag === 'canvas') {
        const cv = cloneCanvas();
        cv.id = id;
        elements.set(id, cv);
        continue;
      }
      const node = mkNode(tag, id);
      if (id === "formstatus") node.innerHTML = sheetHtml.slice(m.index + m[0].length).split(/<label|<div class="tplfacts"/)[0];
      if (tag === 'input') {
        node.value = decode((/\bvalue="([^"]*)"/.exec(attrs) || [])[1] || '');
        node.checked = /\bchecked\b/.test(attrs);
      } else if (tag === 'select') {
        const start = m.index + m[0].length;
        const end = sheetHtml.indexOf('</select>', start);
        const body = sheetHtml.slice(start, end < 0 ? undefined : end);
        const choices = [...body.matchAll(/<option\b([^>]*)>/g)];
        const pick = choices.find(o => /\bselected\b/.test(o[1])) || choices[0];
        node.value = pick ? decode((/\bvalue="([^"]*)"/.exec(pick[1]) || [])[1] || '') : '';
      } else if (tag === 'textarea') {
        const start = m.index + m[0].length;
        const end = sheetHtml.indexOf('</textarea>', start);
        node.value = decode(sheetHtml.slice(start, end < 0 ? undefined : end));
      }
      elements.set(id, node);
    }
    for (const m2 of sheetHtml.matchAll(/<button\b([^>]*)>([\s\S]*?)<\/button>/g)) {
      const b = mkNode('button', '');
      b._onclick = decode((/\bonclick="([^"]*)"/.exec(m2[1]) || [])[1] || '');
      b.textContent = decode(m2[2].replace(/<[^>]*>/g, '')).trim();
      buttons.push(b);
    }
  }

  function openSheet(html) {
    parseSheet(html);
  }
  function closeAll() {
    sheetHtml = '';
    elements.clear();
    buttons.length = 0;
  }

  const body = mkNode('body', '');
  body.appendChild = n => n;
  const head = mkNode('head', '');
  const doc = {
    addEventListener: noop, removeEventListener: noop,
    createElement: tag => tag === 'canvas' ? cloneCanvas() : mkNode(tag, ''),
    querySelector: sel => {
      if (queryOverrides.has(sel)) return queryOverrides.get(sel);
      if (String(sel).startsWith('#')) return elements.get(sel.slice(1)) || null;
      return null;
    },
    querySelectorAll: sel => {
      if (queryOverrides.has(sel)) return queryOverrides.get(sel);
      return [];
    },
    getElementById: id => elements.get(id) || null,
    body, head, documentElement: body, readyState: 'complete'
  };
  const win = {
    document: doc, localStorage,
    addEventListener: noop, removeEventListener: noop,
    matchMedia: () => ({ matches: false, addEventListener: noop }),
    devicePixelRatio: 1
  };

  const initialLabels = opts.labels ? plain(opts.labels) : [{
    id: 'saved-old',
    name: 'Old saved label',
    w: 90,
    h: 12,
    cat: 'garments',
    els: [{ id: 'old-el', type: 'text', text: 'OLD', x: 1, y: 1, w: 20, h: 4, fs: 2, b: 0, i: 0, u: 0, al: 'l', font: 'sans', inv: 0, fit: 1 }],
    created: 1000,
    updated: 2000
  }];
  const DB = {
    d: {
      set: { name: 'Mexigo', studioSnap: 0 },
      labels: plain(initialLabels),
      prods: [],
      custs: [],
      sups: []
    },
    save() { saveCalls.push(plain(DB.d)); }
  };

  const sb = {
    console, setTimeout, clearTimeout, setInterval, clearInterval,
    Date, Math, JSON, Promise, Map, Set, WeakMap,
    Uint8Array, Uint8ClampedArray, Float32Array, Float64Array, Uint32Array,
    TextEncoder, URL, Blob,
    location: { hash: '#labels' }, navigator: { onLine: false, userAgent: '' },
    localStorage,
    sessionStorage: { getItem: () => null, setItem: noop },
    document: doc,
    window: win,
    AFTER: {},
    DB,
    toast: msg => { toastMsgs.push(String(msg)); },
    render: () => { renderCount++; },
    closeAll,
    openSheet,
    uid: () => 'uid' + (++uidSeq),
    esc: s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'),
    I: () => '', icon: () => '', $: sel => doc.querySelector(sel), $$: (sel, r) => [...(r || doc).querySelectorAll(sel)],
    confirm: () => true, V: {}
  };
  sb.window.document = doc;
  sb.window.localStorage = localStorage;
  sb.globalThis = sb;
  context = vm.createContext(sb);
  const bundle = [
    'js/label-codecs.js', 'js/label-fit.js', 'js/label-samples.js', 'js/label-forms.js',
    'barcode.js', 'labeldesign.js', 'js/templates.js'
  ].map(file => fs.readFileSync(path.join(ROOT, file), 'utf8')).join('\n') +
    '\n;globalThis.__LD=LD;globalThis.__Barcode=Barcode;globalThis.__FORMS=MX_LABEL_FORMS;';
  vm.runInContext(bundle, sb, { filename: 'label-forms-ui-bundle.js' });

  const LD = sb.__LD;
  const FORMS = sb.MX_LABEL_FORMS;
  LD.bitmap = async function (label, fields, dpi) {
    bitmapCalls.push({ label: plain(label), fields: plain(fields || {}), dpi });
    const cv = cloneCanvas();
    cv.width = Math.max(1, Math.round((+label.w || 10) * 10));
    cv.height = Math.max(1, Math.round((+label.h || 10) * 10));
    return cv;
  };

  return {
    LD, DB, FORMS, doc, elements, buttons, toastMsgs, bitmapCalls, saveCalls,
    localStorage, storageMap, win,
    get sheetHtml() { return sheetHtml; },
    get renderCount() { return renderCount; },
    input: id => elements.get(id),
    setElement(id, node) { elements.set(id, node); return node; },
    setQuery(sel, val) { queryOverrides.set(sel, val); return this; },
    run(code) { return vm.runInContext(code, context, { filename: 'label-forms-test-click.js' }); },
    toastHas(re) { return toastMsgs.some(m => re.test(m)); }
  };
}

function seedStorage(overrides) {
  const map = new Map();
  map.set('mx_pos_v2', JSON.stringify({ set: { name: 'Mexigo' }, labels: [{ id: 'existing-piece-label', name: 'Existing' }], prods: [] }));
  map.set('mx_studio_v1', JSON.stringify({ cats: {}, counters: {}, datasets: {}, labelSizes: [] }));
  Object.entries(overrides || {}).forEach(([k, v]) => map.set(k, typeof v === 'string' ? v : JSON.stringify(v)));
  return map;
}

function assertUnchangedStorage(app, beforeMap, allowedKeys) {
  const allowed = new Set(allowedKeys || []);
  for (const [key, value] of beforeMap) {
    if (allowed.has(key)) continue;
    assert.equal(app.storageMap.get(key), value, key + ' must not change');
  }
  for (const key of app.storageMap.keys()) {
    if (beforeMap.has(key) || allowed.has(key)) continue;
    assert.fail('unexpected new storage key: ' + key);
  }
}

async function waitFor(fn, ms) {
  const end = Date.now() + (ms || 3000);
  while (Date.now() < end) {
    if (fn()) return;
    await new Promise(r => setTimeout(r, 10));
  }
  assert.fail('Timed out waiting for condition');
}

/* -------------------------------------------------------------------------- */
/* Gallery UI                                                                 */
/* -------------------------------------------------------------------------- */

test('gallery separates Form templates from Drawn templates with source badges, previews and filtering', async () => {
  const storage = seedStorage();
  const app = loadFormsUI(storage);
  const Fui = app.FORMS;
  const savedForm = Fui.save({
    name: 'Saved Shop Form',
    size: { wMm: 100, hMm: 15, shape: 'rattail' },
    defaultDesignId: Fui.BUILT_INS[0].defaultDesignId,
    fields: Fui.BUILT_INS[0].fields
  });
  app.LD.land = 'tpl';
  app.LD.tplCat = 'all';
  app.LD.tplq = '';
  const html = app.LD.tplPage();
  const templateCount = app.LD.tplList().length;
  assert.ok(templateCount > 0, 'legacy built-in drawn templates are loaded');

  const formStart = html.indexOf('data-section="forms"');
  const drawnStart = html.indexOf('data-section="drawn"');
  assert.ok(formStart >= 0, 'Form templates section exists');
  assert.ok(drawnStart > formStart, 'Drawn templates section comes after Form templates');
  const formSec = html.slice(formStart, drawnStart);
  const drawnSec = html.slice(drawnStart);
  assert.match(formSec, /<h2>Form templates<\/h2>/);
  assert.match(formSec, /id="formgrid"/);
  assert.doesNotMatch(formSec, /<h2>Drawn templates<\/h2>/);
  assert.match(drawnSec, /<h2>Drawn templates<\/h2>/);
  assert.match(drawnSec, /id="tplgrid"/);
  assert.doesNotMatch(drawnSec, /<h2>Form templates<\/h2>/);

  assert.equal((formSec.match(/class="card tplcard formcard"/g) || []).length, 26, '25 built-in + 1 saved form');
  assert.equal((drawnSec.match(/class="card tplcard drawncard"/g) || []).length, 1 + templateCount, 'saved drawn + built-in drawn');
  assert.match(formSec, /Saved Shop Form/);
  assert.match(formSec, /data-source="built-in"/);
  assert.match(formSec, /data-source="saved"/);
  assert.match(formSec, /<span class="tplcat tplsrc">Built-in<\/span>/);
  assert.match(formSec, /<span class="tplcat tplsrc">Saved<\/span>/);
  assert.match(formSec, new RegExp('data-form="' + savedForm.id + '"'));
  assert.match(formSec, new RegExp('data-form="' + Fui.BUILT_INS[0].id + '"'));
  assert.match(drawnSec, /Old saved label/);
  assert.match(drawnSec, /data-source="saved"/);
  assert.match(drawnSec, /data-lid="saved-old"/);
  assert.match(drawnSec, /data-source="legacy"/);
  assert.match(drawnSec, /<span class="tplcat tplsrc">Legacy<\/span>/);
  assert.match(drawnSec, /data-tpl="tpl-j-price"/);
  assert.match(drawnSec, /LD\.formConvertDrawn\('label','saved-old'\)/);
  assert.match(drawnSec, /LD\.formConvertDrawn\('builtin','tpl-j-price'\)/);
  assert.match(html, new RegExp('id="tplcount">' + (26 + 1 + templateCount) + ' template'));

  // Gallery previews use the compiled form preview and a cached PNG thumbnail.
  const img = { dataset: { form: Fui.BUILT_INS[0].id }, getAttribute: () => null, src: '' };
  app.LD.formThumb(img);
  await waitFor(() => img.src.startsWith('data:image/png'));
  const expected = Fui.preview(Fui.BUILT_INS[0]);
  const call = app.bitmapCalls[app.bitmapCalls.length - 1];
  assert.equal(call.dpi, 100);
  assert.deepEqual(call.label, plain(expected.label));
  assert.deepEqual(call.fields, plain(expected.fields));

  // Search / source filtering works across both sections.
  const mkCard = (name, cat, source) => {
    let hidden = false;
    return {
      dataset: { name, cat, source },
      classList: { toggle(cls, on) { if (cls === 'hide') hidden = !!on; } },
      get hidden() { return hidden; }
    };
  };
  const mockNode = (id, text) => {
    const n = { id: id, style: {}, set textContent(v) { this._t = String(v); }, get textContent() { return this._t; } };
    n.textContent = text || '';
    n.classList = {
      _set: new Set(),
      toggle(x, on) { if (on) this._set.add(x); else this._set.delete(x); },
      contains(x) { return this._set.has(x); }
    };
    return n;
  };
  const formCards = [mkCard('saved shop form', 'jewellery', 'saved'), mkCard('classic', 'jewellery', 'built-in')];
  const drawnCards = [mkCard('old saved label', 'garments', 'saved'), mkCard('price tag', 'jewellery', 'legacy')];
  const tplcount = mockNode('tplcount'), formcount = mockNode('formcount'), drawncount = mockNode('drawncount');
  const tplnone = mockNode('tplnone'), formnone = mockNode('formnone'), drawnnone = mockNode('drawnnone');
  app.setQuery('#formgrid .tplcard', formCards);
  app.setQuery('#tplgrid .tplcard', drawnCards);
  for (const n of [tplcount, formcount, drawncount, tplnone, formnone, drawnnone]) app.setElement(n.id, n);

  app.LD.tplq = 'saved';
  app.LD.tplFilter();
  assert.equal(tplcount.textContent, '2 templates');
  assert.equal(formcount.textContent, '1');
  assert.equal(drawncount.textContent, '1');
  assert.equal(formCards[0].hidden, false);
  assert.equal(formCards[1].hidden, true);
  assert.equal(drawnCards[0].hidden, false);
  assert.equal(drawnCards[1].hidden, true);
  assert.equal(tplnone.classList.contains('hide'), true);

  app.LD.tplq = 'nothing-matches';
  app.LD.tplFilter();
  assert.equal(tplcount.textContent, '0 templates');
  assert.equal(tplnone.classList.contains('hide'), false);
  assert.equal(formCards[0].hidden, true);
  assert.equal(drawnCards[0].hidden, true);

  app.LD.tplq = '';
  app.LD.tplFilter();
  assert.equal(tplcount.textContent, '4 templates');
  assert.equal(formCards.every(c => !c.hidden), true);
  assert.equal(drawnCards.every(c => !c.hidden), true);
  assertUnchangedStorage(app, storage, ['mx_label_forms_v1']);
});

/* -------------------------------------------------------------------------- */
/* Form details, clone/edit, live preview and reload                          */
/* -------------------------------------------------------------------------- */

test('built-in form details allow duplicate but not edit, and form editor live-updates preview', async () => {
  const storage = seedStorage();
  const app = loadFormsUI(storage);
  const { LD, FORMS } = app;
  const builtinId = FORMS.BUILT_INS[0].id;
  const beforeDB = plain(app.DB.d);
  const beforeLabels = plain(app.DB.d.labels);
  const beforeStorage = new Map(storage);

  const builtinBefore = JSON.stringify(FORMS.get(builtinId));
  LD.formEdit(builtinId);
  assert.equal(app.toastHas(/cannot be edited/i), true);
  assert.ok(!LD._formEdit, 'built-in edit must not create an editor draft');
  assert.match(app.sheetHtml, /Duplicate &amp; edit/);
  assert.match(app.sheetHtml, /Built-in/);
  assert.doesNotMatch(app.sheetHtml, /onclick="LD\.formEdit\(/);
  assert.equal(JSON.stringify(FORMS.get(builtinId)), builtinBefore);
  assert.equal(FORMS.saved().length, 0);

  LD.formClone(builtinId);
  assert.equal(FORMS.saved().length, 1, 'duplicate creates a saved form');
  const copy = FORMS.saved()[0];
  assert.equal(copy.builtIn, false);
  assert.equal(copy.source.type, 'builtin');
  assert.equal(copy.name, FORMS.BUILT_INS[0].name + ' copy');
  assert.equal(LD._formEdit.id, copy.id);
  assert.match(app.sheetHtml, /Edit form template/);
  assert.match(app.sheetHtml, /<canvas id="formpv">/);
  assert.match(app.sheetHtml, /<input id="form_name"/);
  assert.match(app.sheetHtml, /<input id="form_w"/);
  assert.match(app.sheetHtml, /<input id="form_h"/);
  assert.match(app.sheetHtml, /<select id="form_design"/);
  const designOptions = app.sheetHtml.match(/<select id="form_design"[\s\S]*?<\/select>/)[0].match(/<option\b/g) || [];
  assert.equal(designOptions.length, 25, 'editor lists all 25 designs');
  assert.match(app.sheetHtml, /Field rules \(use, require, order\)/);
  assert.equal(app.input('form_name').value, copy.name);
  assert.equal(LD._formEdit.preview.ok, true, LD._formEdit.preview.reason);

  await waitFor(() => app.input('formpv') && app.input('formpv')._drawn > 0);
  assert.ok(app.input('formpv').width > 0 && app.input('formpv').height > 0);
  assert.match(app.sheetHtml, /Preview ready/);

  // Changing scalar settings keeps the live preview and updates the draft.
  LD.formEditSet('name', 'Edited Shop Form');
  LD.formEditSet('category', 'retail');
  LD.formEditSet('copies', '250');
  assert.equal(LD._formEdit.draft.name, 'Edited Shop Form');
  assert.equal(LD._formEdit.draft.category, 'retail');
  assert.equal(LD._formEdit.draft.defaults.copies, 99);
  LD.formEditSet('copies', '0');
  assert.equal(LD._formEdit.draft.defaults.copies, 1);
  LD.formEditSet('copies', '5');

  LD.formEditShopSource('fixed');
  assert.ok(app.input('form_fixedshop'), 'fixed shop name input appears');
  LD.formEditSet('fixedShopName', 'Fixed Jewelers');
  assert.equal(LD._formEdit.draft.defaults.shopNameSource, 'fixed');
  LD._formEdit.draft.fields.shopName.used = true;
  const fixedPreview = FORMS.preview(LD._formEdit.draft, { fields: { shopName: 'Ignored' } });
  assert.equal(fixedPreview.ok, true, fixedPreview.reason);
  assert.equal(fixedPreview.fields.shopName, 'Fixed Jewelers');

  // Shape, size, design and code type changes recompile and state blockers.
  LD.formEditShape('rect');
  assert.equal(LD._formEdit.draft.size.shape, 'rect');
  assert.equal(LD._formEdit.preview.ok, false);
  assert.match(app.input('formstatus').innerHTML, /rat-tail/);
  LD.formEditShape('rattail');
  assert.equal(LD._formEdit.preview.ok, true);

  LD.formEditSize('w', '33');
  LD.formEditSize('h', '13');
  assert.equal(LD._formEdit.draft.size.wMm, 33);
  assert.equal(LD._formEdit.draft.size.hMm, 13);
  assert.equal(LD._formEdit.preview.ok, false);
  assert.match(app.input('formstatus').innerHTML, /not a recognised rat-tail stock size/);
  LD.formEditPreset(100, 15);
  assert.equal(LD._formEdit.draft.size.wMm, 100);
  assert.equal(LD._formEdit.draft.size.hMm, 15);
  assert.equal(LD._formEdit.preview.ok, true);

  LD.formEditDesign('t02-classic-right');
  assert.equal(LD._formEdit.draft.defaultDesignId, 't02-classic-right');
  assert.equal(LD._formEdit.preview.ok, true);
  assert.equal(LD._formEdit.preview.designId, 't02-classic-right');
  LD.formEditCodeType('qr');
  assert.equal(LD._formEdit.draft.codeType, 'qr');
  assert.equal(LD._formEdit.preview.codeType, 'qr');
  LD.formEditCodeType('auto');
  assert.equal(LD._formEdit.draft.codeType, 'auto');

  // Field use/required/order rules and unsupported optional notes.
  LD.formEditField('material', 'used', true);
  assert.equal(LD._formEdit.draft.fields.material.used, true);
  assert.equal(LD._formEdit.preview.ok, true, LD._formEdit.preview.reason);
  assert.ok(LD._formEdit.preview.notes.some(n => /Material/.test(n)));
  assert.match(app.input('formstatus').innerHTML, /Material/);
  LD.formEditField('material', 'required', true);
  assert.equal(LD._formEdit.draft.fields.material.required, true);
  assert.equal(LD._formEdit.preview.ok, false);
  assert.match(app.input('formstatus').innerHTML, /does not support required field/);
  LD.formEditField('material', 'used', false);
  assert.equal(LD._formEdit.draft.fields.material.used, false);
  assert.equal(LD._formEdit.draft.fields.material.required, false);
  assert.equal(LD._formEdit.preview.ok, true);

  const orderBefore = LD.formEditSortedFields(LD._formEdit.draft).map(x => x.key);
  const priceIdx = orderBefore.indexOf('price');
  assert.ok(priceIdx > 0);
  LD.formEditMove('price', -1);
  const orderAfter = LD.formEditSortedFields(LD._formEdit.draft).map(x => x.key);
  assert.equal(orderAfter.indexOf('price'), priceIdx - 1);
  assert.equal(orderAfter[priceIdx - 1], 'price');
  LD.formEditField('price', 'used', false);
  assert.equal(LD._formEdit.draft.fields.price.used, false);
  assert.equal(LD._formEdit.draft.fields.price.required, false);
  assert.match(app.sheetHtml, /<input type="checkbox"\s+disabled onchange="LD\.formEditField\('price','required'/);
  LD.formEditField('price', 'used', true);
  LD.formEditField('price', 'required', true);
  assert.equal(LD._formEdit.draft.fields.price.used, true);
  assert.equal(LD._formEdit.draft.fields.price.required, true);

  // Branding logo controls (remove and invalid upload).
  LD._formEdit.draft.logo = { src: 'data:image/png;base64,MOCK', aspect: 1 };
  LD.formEditSheet();
  assert.match(app.sheetHtml, /Remove logo/);
  assert.match(app.sheetHtml, /<img src="data:image\/png;base64,MOCK"/);
  LD.formLogoRemove();
  assert.equal(LD._formEdit.draft.logo, null);
  LD.formLogoUpload({ files: [{ type: 'text/plain', size: 12 }] });
  assert.equal(app.toastHas(/Choose an image file/), true);
  LD.formLogoUpload({ files: [{ type: 'image/png', size: 2000000 }] });
  assert.equal(app.toastHas(/under 1 MB/), true);

  // Live preview draws the latest compiled preview and sends fields to the bitmap renderer.
  const finalPreview = FORMS.preview(LD._formEdit.draft);
  assert.equal(finalPreview.ok, true, finalPreview.reason);
  await waitFor(() => app.input('formpv') && app.input('formpv')._drawn > 0);
  LD.formEditPreview();
  await waitFor(() => {
    const last = app.bitmapCalls[app.bitmapCalls.length - 1];
    return last && JSON.stringify(last.label) === JSON.stringify(plain(finalPreview.label)) &&
      JSON.stringify(last.fields) === JSON.stringify(plain(finalPreview.fields));
  });

  // Save writes only the saved form store and opens the saved details sheet.
  const savedId = LD._formEdit.id;
  LD.formEditSave();
  assert.equal(LD._formEdit, null);
  assert.equal(FORMS.saved().length, 1, 'saving updates the clone, does not add another');
  const saved = FORMS.get(savedId);
  assert.equal(saved.name, 'Edited Shop Form');
  assert.equal(saved.category, 'retail');
  assert.equal(saved.defaultDesignId, 't02-classic-right');
  assert.equal(saved.defaults.copies, 5);
  assert.equal(saved.defaults.shopNameSource, 'fixed');
  assert.equal(saved.defaults.fixedShopName, 'Fixed Jewelers');
  assert.equal(saved.fields.material.used, false);
  assert.equal(saved.fields.price.used, true);
  assert.equal(saved.fields.price.required, true);
  assert.match(app.sheetHtml, /Edited Shop Form/);
  assert.match(app.sheetHtml, /onclick="LD\.formEdit\('/);
  assert.match(app.sheetHtml, /<canvas id="formpv">/);
  assert.equal(app.toastHas(/Form template saved/), true);
  assert.deepEqual(plain(app.DB.d.labels), beforeLabels, 'form edit must not touch saved drawn labels');
  assert.deepEqual(plain(app.DB.d), beforeDB, 'form edit must not touch DB.d');
  assert.equal(app.saveCalls.length, 0, 'form edit must not call DB.save');
  assertUnchangedStorage(app, beforeStorage, ['mx_label_forms_v1']);

  // Reloading the module with the same storage keeps the saved form previewable.
  const app2 = loadFormsUI(storage);
  const reloaded = app2.FORMS.get(savedId);
  assert.ok(reloaded, 'saved form survives reload');
  assert.equal(reloaded.name, 'Edited Shop Form');
  assert.equal(app2.FORMS.saved().length, 1);
  assert.equal(app2.FORMS.BUILT_INS.length, 25);
  const p2 = app2.FORMS.preview(reloaded);
  assert.equal(p2.ok, true, p2.reason);
  app2.LD.land = 'tpl';
  app2.LD.tplCat = 'all';
  app2.LD.tplq = '';
  assert.match(app2.LD.tplPage(), /Edited Shop Form/);
  app2.LD.formDetails(savedId);
  assert.match(app2.sheetHtml, /Preview ready/);
  assert.match(app2.sheetHtml, /Edited Shop Form/);
  await waitFor(() => app2.input('formpv') && app2.input('formpv')._drawn > 0);
  assert.deepEqual(plain(app2.bitmapCalls[app2.bitmapCalls.length - 1].label), plain(p2.label));
});

test('form clone cancel and delete only affect saved form templates', () => {
  const storage = seedStorage();
  const app = loadFormsUI(storage);
  const { LD, FORMS } = app;
  const beforeDB = plain(app.DB.d);
  const beforeLabels = plain(app.DB.d.labels);
  const beforeStorage = new Map(storage);

  const builtinId = FORMS.BUILT_INS[0].id;
  LD.formClone(builtinId);
  const temporaryId = LD._formEdit.id;
  LD.formEditSet('name', 'Should Not Save');
  LD.formEditCancel();
  assert.equal(LD._formEdit, null);
  assert.equal(app.sheetHtml, '');
  assert.equal(FORMS.saved().length, 1, 'cancel does not remove the cloned draft');
  assert.notEqual(FORMS.get(temporaryId).name, 'Should Not Save');

  // Delete a built-in through the UI is refused.
  LD.formDelete(builtinId);
  assert.equal(app.toastHas(/cannot be deleted/i), true);
  assert.ok(FORMS.get(builtinId));
  assert.equal(FORMS.BUILT_INS.length, 25);

  // Delete the saved form: other stores, labels and pieces remain untouched.
  LD.formDelete(temporaryId);
  assert.equal(FORMS.saved().length, 0);
  assert.equal(FORMS.get(temporaryId), null);
  assert.equal(app.toastHas(/Form template deleted/), true);
  assert.equal(FORMS.BUILT_INS.length, 25);
  assert.deepEqual(plain(app.DB.d.labels), beforeLabels);
  assert.deepEqual(plain(app.DB.d), beforeDB);
  assertUnchangedStorage(app, beforeStorage, ['mx_label_forms_v1']);
  const persisted = JSON.parse(storage.get('mx_label_forms_v1'));
  assert.equal(persisted.templates.length, 0);
});

/* -------------------------------------------------------------------------- */
/* Existing drawn labels open, edit and save exactly as before                */
/* -------------------------------------------------------------------------- */

test('existing drawn labels still open, edit and save with the original editor path', async () => {
  const storage = seedStorage();
  const extraLabel = {
    id: 'saved-other',
    name: 'Other saved label',
    w: 92,
    h: 12,
    cat: 'jewellery',
    els: [],
    created: 500,
    updated: 600
  };
  const app = loadFormsUI(storage, {
    labels: [{
      id: 'saved-old',
      name: 'Old saved label',
      w: 90,
      h: 12,
      cat: 'garments',
      snap: 5,
      els: [{ id: 'old-el', type: 'text', text: 'OLD', x: 1, y: 1, w: 20, h: 4, fs: 2, b: 0, i: 0, u: 0, al: 'l', font: 'sans', inv: 0, fit: 1 }],
      created: 1000,
      updated: 2000,
      profileId: ''
    }, extraLabel]
  });
  const { LD, DB } = app;
  // Only the heavy interactive canvas chrome is stubbed; open()/save() data paths are real.
  for (const k of ['head', 'fit', 'draw', 'tools', 'bind']) LD[k] = () => {};
  LD.prep = async () => {};

  const old = plain(DB.d.labels[0]);
  const otherBefore = plain(DB.d.labels[1]);
  const mxPosBefore = storage.get('mx_pos_v2');
  assert.equal(app.saveCalls.length, 0);

  await LD.open('saved-old');
  assert.equal(app.saveCalls.length, 1, 'open still records lastOpened via DB.save');
  assert.equal(DB.d.labels[0].lastOpened > 0, true);
  assert.equal(DB.d.labels[0].name, old.name);
  assert.equal(DB.d.labels[0].w, old.w);
  assert.equal(DB.d.labels[0].h, old.h);
  assert.equal(DB.d.labels[0].cat, old.cat);
  assert.deepEqual(plain(DB.d.labels[0].els), old.els);
  assert.deepEqual(plain(LD.T), plain(DB.d.labels[0]));
  assert.equal(LD.show, true);
  assert.equal(DB.d.labels.length, 2);

  LD.T.name = 'Old saved label edited';
  LD.T.els.push({ id: 'new-el', type: 'text', text: 'Added', x: 2, y: 2, w: 20, h: 4, fs: 2, b: 0, i: 0, u: 0, al: 'l', font: 'sans', inv: 0, fit: 1 });
  LD.save();
  assert.equal(app.saveCalls.length, 2, 'save still persists through DB.save');
  assert.equal(DB.d.labels.length, 2, 'saving edits the same label, does not duplicate');
  const rec = DB.d.labels.find(x => x.id === 'saved-old');
  assert.equal(rec.name, 'Old saved label edited');
  assert.equal(rec.w, old.w);
  assert.equal(rec.h, old.h);
  assert.equal(rec.cat, old.cat);
  assert.equal(rec.created, old.created);
  assert.equal(rec.snap, old.snap);
  assert.equal(rec.els.length, old.els.length + 1);
  assert.equal(rec.els[1].text, 'Added');
  assert.equal(rec.updated >= old.updated, true);
  assert.equal(rec.lastOpened, DB.d.labels[0].lastOpened);
  assert.deepEqual(plain(DB.d.labels.find(x => x.id === 'saved-other')), otherBefore, 'other labels stay untouched');
  assert.equal(storage.get('mx_pos_v2'), mxPosBefore, 'legacy save path does not change the seeded POS payload');
  assert.equal(app.toastHas(/Label saved/), true);
  assert.equal(app.FORMS.saved().length, 0, 'legacy editor never writes form templates');
});

/* -------------------------------------------------------------------------- */
/* Conversion UI                                                              */
/* -------------------------------------------------------------------------- */

test('conversion UI previews diff and notice, creates only a new saved form, and leaves drawn data untouched', async () => {
  const convertible = {
    id: 'saved-old',
    name: 'Old saved label',
    w: 92,
    h: 12,
    cat: 'jewellery',
    created: 1234,
    updated: 2345,
    snap: 5,
    els: [
      { id: 't1', type: 'text', text: '{shop} {name}', x: 1, y: 1, w: 40, h: 3, fs: 2 },
      { id: 't2', type: 'text', text: '{purity} {gross} {price}', x: 1, y: 4.5, w: 40, h: 3, fs: 2 },
      { id: 't3', type: 'text', text: '{batch}', x: 1, y: 8, w: 40, h: 3, fs: 1.8 },
      { id: 'b1', type: 'barcode', text: '{code}', x: 46, y: 1, w: 40, h: 8, sym: 'code128' },
      { id: 'l1', type: 'line', x: 1, y: 7.5, w: 40, h: 0.2, sw: 0.2 }
    ]
  };
  const storage = seedStorage();
  const app = loadFormsUI(storage, { labels: [convertible] });
  const { LD, FORMS } = app;
  const beforeDrawn = plain(app.DB.d.labels);
  const beforeDB = plain(app.DB.d);
  const beforeStorage = new Map(storage);

  LD.formConvertDrawn('label', 'saved-old');
  const state = LD._formConv;
  assert.ok(state, 'conversion state exists');
  assert.equal(state.result.ok, true, state.result.reason);
  assert.equal(state.result.notice, FORMS.NOTICE);
  assert.ok(state.result.diff.lines.length > 0);
  assert.ok(state.result.unmapped.some(u => u.text === '{batch}'));
  assert.equal(FORMS.saved().length, 0, 'preview does not save yet');
  assert.match(app.sheetHtml, /Form conversion may change the layout\./);
  assert.match(app.sheetHtml, /<canvas id="formconvpv">/);
  assert.match(app.sheetHtml, /id="form_conv_name"/);
  assert.match(app.sheetHtml, /id="form_conv_design"/);
  assert.match(app.sheetHtml, /id="form_conv_create"/);
  assert.match(app.sheetHtml, /Conversion preview/);
  assert.match(app.sheetHtml, /Mapped fields/);
  assert.match(app.sheetHtml, /Unmapped \/ omitted/);
  assert.match(app.sheetHtml, /\{batch\}/);
  assert.equal(app.input('form_conv_name').value, 'Old saved label form');
  assert.equal(app.input('form_conv_design').value, state.result.template.defaultDesignId);

  await waitFor(() => app.input('formconvpv') && app.input('formconvpv')._drawn > 0);
  const previewCall = app.bitmapCalls[app.bitmapCalls.length - 1];
  assert.deepEqual(previewCall.label, plain(state.result.preview.label));
  assert.deepEqual(previewCall.fields, plain(state.result.preview.fields));

  assert.deepEqual(plain(app.DB.d.labels), beforeDrawn, 'preview leaves drawn label untouched');
  assert.deepEqual(plain(app.DB.d), beforeDB);
  assert.equal(app.saveCalls.length, 0);

  const otherDesign = state.result.compatibleDesigns.find(id => id !== state.result.template.defaultDesignId);
  assert.ok(otherDesign, 'more than one compatible design is offered');
  LD.formConvDesign(otherDesign);
  assert.equal(LD._formConv.result.ok, true);
  assert.equal(LD._formConv.result.template.defaultDesignId, otherDesign);
  assert.equal(LD._formConv.name, 'Old saved label form', 'name survives design preview');
  assert.equal(app.input('form_conv_design').value, otherDesign);

  LD.formConvName('Converted Old Form');
  assert.equal(LD._formConv.name, 'Converted Old Form');
  assert.equal(LD._formConv.result.template.name, 'Converted Old Form');

  LD.formConvCreate();
  assert.equal(LD._formConv, null);
  assert.equal(FORMS.saved().length, 1);
  const saved = FORMS.saved()[0];
  assert.equal(saved.name, 'Converted Old Form');
  assert.equal(saved.builtIn, false);
  assert.match(saved.id, /^form-/);
  assert.equal(saved.defaultDesignId, otherDesign);
  assert.equal(saved.size.shape, 'rattail');
  assert.equal(saved.size.wMm, 92);
  assert.equal(saved.size.hMm, 12);
  assert.equal(saved.fields.shopName.used, true);
  assert.equal(saved.fields.item.used, true);
  assert.equal(saved.fields.purity.used, true);
  assert.equal(saved.fields.grossWeight.used, true);
  assert.equal(saved.fields.price.used, true);
  assert.equal(saved.fields.batch, undefined);
  assert.deepEqual(plain(saved.source), { type: 'drawn', labelId: 'saved-old', name: 'Old saved label' });
  assert.equal(FORMS.preview(saved).ok, true);
  assert.equal(app.toastHas(/original drawn template unchanged/), true);
  assert.match(app.sheetHtml, /Converted Old Form/);
  assert.match(app.sheetHtml, /onclick="LD\.formEdit\('/);

  assert.deepEqual(plain(app.DB.d.labels), beforeDrawn, 'conversion leaves the drawn label untouched');
  assert.deepEqual(plain(app.DB.d), beforeDB, 'conversion leaves DB.d untouched');
  assert.equal(app.saveCalls.length, 0, 'conversion never calls DB.save');
  assertUnchangedStorage(app, beforeStorage, ['mx_label_forms_v1']);
  const persisted = JSON.parse(storage.get('mx_label_forms_v1'));
  assert.equal(persisted.version, 1);
  assert.equal(persisted.templates.length, 1);
  assert.equal(persisted.templates[0].name, 'Converted Old Form');
});

test('conversion UI shows the #serial warning and imports only code text, not old identity', async () => {
  const serialLabel = {
    id: 'saved-serial',
    name: 'Serial Label',
    w: 100,
    h: 15,
    cat: 'jewellery',
    els: [
      { id: 't1', type: 'text', text: '{name} {{#serial}}', x: 1, y: 1, w: 40, h: 3, fs: 2 },
      { id: 'b1', type: 'barcode', text: '{{#serial}}', x: 46, y: 1, w: 40, h: 8, sym: 'code128' },
      { id: 't2', type: 'text', text: '', ask: { name: 'Serial' }, x: 1, y: 5, w: 40, h: 3, fs: 2 }
    ]
  };
  const storage = seedStorage();
  const app = loadFormsUI(storage, { labels: [serialLabel] });
  const { LD, FORMS } = app;
  const beforeDrawn = plain(app.DB.d.labels);
  const beforeDB = plain(app.DB.d);
  const beforeStorage = new Map(storage);

  LD.formConvertDrawn('label', 'saved-serial');
  const res = LD._formConv.result;
  assert.equal(res.ok, true, res.reason);
  assert.equal(res.serialWarning, FORMS.SERIAL_WARNING);
  assert.ok(res.warnings.includes(FORMS.SERIAL_WARNING));
  assert.ok(res.diff.lines.includes(FORMS.SERIAL_WARNING));
  assert.match(app.sheetHtml, /id="formconvserial"/);
  assert.ok(app.sheetHtml.includes(FORMS.SERIAL_WARNING), 'serial warning is shown in the sheet');
  assert.ok(res.mapped.some(m => m.kind === 'serial' && m.field === 'code'));
  assert.ok(res.mapped.some(m => m.kind === 'serial' && m.field === 'codeText'));
  assert.equal(res.template.fields.codeText.used, true);
  assert.equal(res.template.fields.codeText.required, false);
  assert.equal(res.preview.ok, true, res.preview.reason);
  assert.equal(res.preview.code, Samples.SAMPLE_FIELDS.code);
  assert.doesNotMatch(String(res.preview.code), /serial/i);
  assert.ok(!Object.prototype.hasOwnProperty.call(res.template.fields, 'code'));

  LD.formConvCreate();
  assert.equal(FORMS.saved().length, 1);
  const saved = FORMS.saved()[0];
  assert.equal(saved.fields.codeText.used, true);
  assert.equal(saved.fields.codeText.required, false);
  assert.deepEqual(plain(app.DB.d.labels), beforeDrawn);
  assert.deepEqual(plain(app.DB.d), beforeDB);
  assert.equal(app.saveCalls.length, 0);
  assertUnchangedStorage(app, beforeStorage, ['mx_label_forms_v1']);
});

test('legacy-only conversion UI stays additive and drawn gallery actions remain available', () => {
  const legacy = {
    id: 'saved-rect',
    name: 'Rect Table Label',
    w: 50,
    h: 25,
    cat: 'jewellery',
    els: [
      { id: 'tb', type: 'table', rows: [['Item', 'Price'], ['Ring', '100']], x: 2, y: 2, w: 46, h: 12, fs: 2 },
      { id: 'tx', type: 'text', text: '{item}', x: 2, y: 15, w: 46, h: 4, fs: 2 }
    ]
  };
  const storage = seedStorage();
  const app = loadFormsUI(storage, { labels: [legacy] });
  const { LD, FORMS } = app;
  const beforeDrawn = plain(app.DB.d.labels);
  const beforeDB = plain(app.DB.d);
  const beforeStorage = new Map(storage);
  const templatesBefore = plain(app.win.MX_TEMPLATES);

  const pop = LD.popHtml(app.DB.d.labels[0]);
  assert.match(pop, /Convert to form/);
  assert.match(pop, /LD\.popConvertAct\('saved-rect'\)/);
  assert.equal(typeof LD.popConvertAct, 'function');

  LD.formConvertDrawn('label', 'saved-rect');
  const res = LD._formConv.result;
  assert.equal(res.ok, false);
  assert.equal(res.legacyOnly, true);
  assert.match(res.reason, /table/i);
  assert.match(app.sheetHtml, /Form conversion may change the layout\./);
  assert.match(app.sheetHtml, /Legacy only/);
  assert.match(app.sheetHtml, /Why it stays legacy only/);
  assert.match(app.sheetHtml, /The original drawn template is untouched/);
  assert.doesNotMatch(app.sheetHtml, /id="form_conv_create"/);
  assert.equal(FORMS.saved().length, 0);
  assert.deepEqual(plain(app.DB.d.labels), beforeDrawn);
  assert.deepEqual(plain(app.DB.d), beforeDB);
  assert.equal(app.saveCalls.length, 0);
  assertUnchangedStorage(app, beforeStorage, ['mx_label_forms_v1']);
  LD.formConvertCancel();
  assert.equal(LD._formConv, null);

  // Built-in drawn template details expose the additive conversion action.
  LD.tplDetails('tpl-j-price');
  assert.match(app.sheetHtml, /Legacy drawn/);
  assert.match(app.sheetHtml, /LD\.formConvertDrawn\('builtin','tpl-j-price'\)/);
  assert.match(app.sheetHtml, /Convert to form/);
  LD.formConvertDrawn('builtin', 'tpl-j-price');
  assert.equal(LD._formConv.result.legacyOnly, true);
  assert.match(LD._formConv.result.reason, /Rectangular or custom/);
  assert.match(app.sheetHtml, /Legacy only/);
  assert.doesNotMatch(app.sheetHtml, /id="form_conv_create"/);
  assert.equal(FORMS.saved().length, 0);
  assert.deepEqual(plain(app.win.MX_TEMPLATES), templatesBefore, 'built-in drawn templates remain untouched');
  assert.deepEqual(plain(app.DB.d.labels), beforeDrawn);
  assert.deepEqual(plain(app.DB.d), beforeDB);
  assert.equal(app.saveCalls.length, 0);
  assertUnchangedStorage(app, beforeStorage, ['mx_label_forms_v1']);
});

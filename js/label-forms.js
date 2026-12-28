/* Form templates store, preview compiler and legacy drawn-template mapper (UI-free).
   Works in the browser as window.MX_LABEL_FORMS and in plain Node via require().
   Step 4 only: built-ins are immutable, saved templates use a new additive
   localStorage key and never touch DB.d, DB.d.labels or mx_pos_v2. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./label-fit.js'), require('./label-samples.js'));
  } else {
    root.MX_LABEL_FORMS = factory(root.MX_LABEL_FIT, root.MX_LABEL_SAMPLES);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Fit, Samples) {
  'use strict';
  if (!Fit) throw new Error('MX_LABEL_FIT must be loaded before label-forms.js');
  if (!Samples) throw new Error('MX_LABEL_SAMPLES must be loaded before label-forms.js');

  const STORAGE_KEY = 'mx_label_forms_v1';
  const VERSION = 1;
  const CONVERSION_NOTICE = 'Form conversion may change the layout.';
  const SERIAL_WARNING = 'This label uses #serial ({{#serial}}). Old serial numbering is not imported as identity: each new piece gets a new unique code.';

  const FIELD_DEFS = Object.freeze(
    Fit.FIELD_DEFS.map(function (d) {
      return Object.freeze({ key: d.key, label: d.label });
    }).concat([
      Object.freeze({ key: 'logo', label: 'Logo' }),
      Object.freeze({ key: 'stoneMg', label: 'Stone weight' }),
      Object.freeze({ key: 'gst', label: 'GST' })
    ])
  );
  const FIELD_KEYS = Object.freeze(FIELD_DEFS.map(function (d) { return d.key; }));
  const FIELD_LABELS = FIELD_DEFS.reduce(function (o, d) { o[d.key] = d.label; return o; }, {});
  const FIELD_KEY_SET = new Set(FIELD_KEYS);
  const DESIGN_BY_ID = Samples.DESIGNS.reduce(function (o, d) { o[d.id] = d; return o; }, {});
  const DESIGN_BY_NUMBER = Samples.DESIGNS.reduce(function (o, d) { o[String(d.number)] = d; return o; }, {});
  const SAMPLE_VALUES = Object.freeze(Object.assign({}, Samples.SAMPLE_FIELDS, {
    shopName: Samples.SAMPLE_FIELDS.shopName,
    item: Samples.SAMPLE_FIELDS.item,
    material: 'Gold',
    purity: Samples.SAMPLE_FIELDS.purity,
    huid: Samples.SAMPLE_FIELDS.huid,
    grossWeight: Samples.SAMPLE_FIELDS.grossWeight,
    netWeight: Samples.SAMPLE_FIELDS.netWeight,
    weight: Samples.SAMPLE_FIELDS.weight,
    making: Samples.SAMPLE_FIELDS.making,
    price: Samples.SAMPLE_FIELDS.price,
    skuRef: 'SKU-AB12',
    code: Samples.SAMPLE_FIELDS.code || '001234567897',
    codeText: Samples.SAMPLE_FIELDS.codeText || Samples.SAMPLE_FIELDS.code || '001234567897',
    stoneMg: '0.470 g',
    gst: '3%'
  }));
  const SUPPORTED_SAMPLE_FIELDS = new Set([
    'shopName', 'item', 'purity', 'weight', 'grossWeight', 'netWeight',
    'price', 'making', 'huid', 'codeText'
  ]);
  const UNSUPPORTED_FORM_FIELDS = new Set(['material', 'skuRef', 'stoneMg', 'gst']);
  const CODE_TYPES = ['auto', 'barcode', 'qr', 'datamatrix'];
  const SHAPES = ['rattail', 'rect'];

  function isObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }
  function clone(v) {
    if (v === undefined) return undefined;
    return JSON.parse(JSON.stringify(v));
  }
  function round3(v) {
    return Math.round((+v || 0) * 1000) / 1000;
  }
  function freezeDeep(v) {
    if (v && typeof v === 'object' && !Object.isFrozen(v)) {
      Object.freeze(v);
      Object.keys(v).forEach(function (k) { freezeDeep(v[k]); });
    }
    return v;
  }
  function storage() {
    try {
      if (typeof localStorage !== 'undefined' && localStorage && typeof localStorage.getItem === 'function') return localStorage;
    } catch (e) {}
    try {
      if (root && root.localStorage && typeof root.localStorage.getItem === 'function') return root.localStorage;
    } catch (e) {}
    return null;
  }
  function designFor(id) {
    if (id === undefined || id === null) return null;
    const key = String(id);
    return DESIGN_BY_ID[key] || DESIGN_BY_NUMBER[key] || null;
  }
  function normalizeCodeType(value) {
    const raw = String(value == null ? '' : value).trim().toLowerCase();
    if (raw === '' || raw === 'auto') return 'auto';
    if (raw === 'barcode' || raw === 'code128' || raw === 'code-128' || raw === '1d') return 'barcode';
    if (raw === 'qr' || raw === 'qrcode' || raw === 'qr-code') return 'qr';
    if (raw === 'datamatrix' || raw === 'data-matrix' || raw === 'dm') return 'datamatrix';
    return 'auto';
  }
  function normalizeShape(shape) {
    return shape === 'rect' ? 'rect' : 'rattail';
  }
  function normalizeFields(input) {
    const src = isObject(input) ? input : {};
    const out = {};
    FIELD_KEYS.forEach(function (key, idx) {
      const raw = src[key];
      let used = false, required = false, order = idx;
      if (isObject(raw)) {
        used = !!raw.used;
        required = !!raw.required && used;
        if (raw.order !== undefined && raw.order !== null && isFinite(+raw.order)) order = +raw.order;
      } else if (raw === true) {
        used = true;
      }
      if (required) used = true;
      out[key] = { used: used, required: required, order: order };
    });
    return out;
  }
  function normalizeSize(input) {
    const src = isObject(input) ? input : {};
    let wMm = src.wMm !== undefined ? +src.wMm : (src.w !== undefined ? +src.w : 100);
    let hMm = src.hMm !== undefined ? +src.hMm : (src.h !== undefined ? +src.h : 15);
    if (!(wMm > 0) || !isFinite(wMm)) wMm = 100;
    if (!(hMm > 0) || !isFinite(hMm)) hMm = 15;
    const rawAreas = isObject(src.printAreas) ? src.printAreas : (isObject(src.printArea) ? src.printArea : null);
    const out = { wMm: round3(wMm), hMm: round3(hMm), shape: normalizeShape(src.shape) };
    if (rawAreas) {
      const pa = {};
      ['fold', 'tailStart', 'top', 'bottom', 'front', 'back', 'tail', 'total', 'printW'].forEach(function (k) {
        if (rawAreas[k] !== undefined && rawAreas[k] !== null && rawAreas[k] !== '' && isFinite(+rawAreas[k])) pa[k] = +rawAreas[k];
      });
      if (Object.keys(pa).length) out.printAreas = pa;
    }
    return out;
  }
  function normalizeLogo(input) {
    if (!isObject(input)) return null;
    let src = input.src !== undefined ? input.src : input.dataUrl;
    if (src && typeof src === 'object') src = src.dataUrl || src.url || src.src || null;
    if (typeof src !== 'string' || src.trim() === '') return null;
    const out = { src: src };
    const aspect = +input.aspect;
    if (aspect > 0 && isFinite(aspect)) out.aspect = aspect;
    if (+input.wMm > 0 && isFinite(+input.wMm)) out.wMm = round3(+input.wMm);
    if (+input.hMm > 0 && isFinite(+input.hMm)) out.hMm = round3(+input.hMm);
    if (input.hash) out.hash = String(input.hash);
    return out;
  }
  function normalizeDefaults(input) {
    const src = isObject(input) ? input : {};
    const copies = Math.max(1, Math.min(99, Math.trunc(+src.copies || 1)));
    return {
      copies: copies,
      shopNameSource: src.shopNameSource === 'fixed' ? 'fixed' : 'settings',
      fixedShopName: src.shopNameSource === 'fixed' ? String(src.fixedShopName == null ? '' : src.fixedShopName).trim().slice(0, 80) : ''
    };
  }
  function normalizeSource(input) {
    if (!isObject(input)) return null;
    const out = clone(input);
    return out;
  }
  function normalizeTemplate(input, options) {
    const src = isObject(input) ? input : {};
    const opts = options || {};
    const providedDesign = src.defaultDesignId;
    let designId = null;
    if (providedDesign === undefined || providedDesign === null || providedDesign === '') {
      designId = Samples.DESIGNS[0] ? Samples.DESIGNS[0].id : null;
    } else if (designFor(providedDesign)) {
      designId = designFor(providedDesign).id;
    }
    const nameRaw = String(src.name == null ? '' : src.name).trim();
    const out = {
      id: opts.newId ? null : (src.id !== undefined && src.id !== null && String(src.id).trim() !== '' ? String(src.id) : null),
      name: (nameRaw || 'Form template').slice(0, 80),
      builtIn: !!src.builtIn,
      category: String(src.category == null ? '' : src.category).trim().slice(0, 32) || 'jewellery',
      version: Math.max(1, Math.trunc(+src.version || VERSION)),
      size: normalizeSize(src.size || { wMm: src.wMm, hMm: src.hMm, shape: src.shape, printAreas: src.printAreas || src.printArea }),
      defaultDesignId: designId,
      codeType: normalizeCodeType(src.codeType),
      fields: normalizeFields(src.fields),
      defaults: normalizeDefaults(src.defaults),
      logo: normalizeLogo(src.logo),
      source: normalizeSource(src.source),
      createdAt: +src.createdAt > 0 ? +src.createdAt : 0,
      updatedAt: +src.updatedAt > 0 ? +src.updatedAt : 0
    };
    return out;
  }

  /* ---------- Built-in form templates (the existing 25 designs) ---------- */

  function includedAtDefault(design) {
    const compiled = Samples.compileSample(design.id, [100, 15], SAMPLE_VALUES, { codeType: 'auto', showCodeText: false });
    return compiled && compiled.ok ? (compiled.includedFields || []) : [];
  }
  function makeBuiltIn(design, index) {
    const content = Samples.CONTENT_SETS.find(function (c) { return c.id === design.id; });
    const contentFields = content ? content.fields : [];
    const included = includedAtDefault(design);
    const order = [];
    contentFields.forEach(function (k) { if ((!included.length || included.indexOf(k) >= 0) && order.indexOf(k) < 0) order.push(k); });
    included.forEach(function (k) { if (k !== 'codeText' && FIELD_KEY_SET.has(k) && order.indexOf(k) < 0) order.push(k); });
    if (!order.length) contentFields.forEach(function (k) { if (FIELD_KEY_SET.has(k) && order.indexOf(k) < 0) order.push(k); });
    const fields = {};
    FIELD_KEYS.forEach(function (k, i) {
      fields[k] = { used: false, required: false, order: 100 + i };
    });
    order.forEach(function (k, i) {
      fields[k] = { used: true, required: true, order: i };
    });
    const raw = {
      id: 'builtin-' + design.id,
      name: design.name,
      builtIn: true,
      category: 'jewellery',
      version: 1,
      size: { wMm: 100, hMm: 15, shape: 'rattail' },
      defaultDesignId: design.id,
      codeType: 'auto',
      fields: fields,
      defaults: { copies: 1, shopNameSource: 'settings' },
      logo: null,
      source: { type: 'builtin', designId: design.id, index: index + 1 },
      createdAt: 0,
      updatedAt: 0
    };
    const normalized = normalizeTemplate(raw);
    normalized.id = raw.id;
    normalized.builtIn = true;
    normalized.name = raw.name;
    normalized.defaultDesignId = design.id;
    normalized.size = normalizeSize(raw.size);
    normalized.fields = normalizeFields(fields);
    normalized.source = raw.source;
    return freezeDeep(normalized);
  }
  const BUILT_INS = Object.freeze(Samples.DESIGNS.map(makeBuiltIn));
  const BUILTIN_BY_ID = BUILT_INS.reduce(function (o, t) { o[t.id] = t; return o; }, {});

  function isBuiltIn(id) {
    return !!(id && BUILTIN_BY_ID[String(id)]);
  }

  /* ---------- Additive saved template store (localStorage mx_label_forms_v1) ---------- */

  function readSavedRaw() {
    const s = storage();
    if (!s) return [];
    let parsed = null;
    try { parsed = JSON.parse(s.getItem(STORAGE_KEY) || 'null'); } catch (e) { parsed = null; }
    const arr = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.templates) ? parsed.templates : []);
    const out = [];
    arr.forEach(function (item) {
      if (!isObject(item) || item.builtIn) return;
      const id = item.id !== undefined && item.id !== null ? String(item.id) : '';
      if (!id || isBuiltIn(id)) return;
      const t = normalizeTemplate(item);
      t.id = id;
      t.builtIn = false;
      out.push(t);
    });
    return out;
  }
  function writeSaved(arr) {
    const s = storage();
    if (!s) return false;
    try {
      s.setItem(STORAGE_KEY, JSON.stringify({ version: VERSION, templates: arr }));
      return true;
    } catch (e) {
      return false;
    }
  }
  function newId() {
    return 'form-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }
  function uniqueId(saved) {
    let id = newId();
    let guard = 0;
    while ((isBuiltIn(id) || saved.some(function (t) { return t.id === id; })) && guard++ < 20) id = newId();
    return id;
  }
  function listSaved() {
    return readSavedRaw().map(clone);
  }
  function list() {
    return BUILT_INS.concat(listSaved());
  }
  function getRaw(id) {
    const key = String(id == null ? '' : id);
    if (BUILTIN_BY_ID[key]) return BUILTIN_BY_ID[key];
    const saved = readSavedRaw();
    const found = saved.find(function (t) { return t.id === key; });
    return found || null;
  }
  function get(id) {
    const raw = getRaw(id);
    if (!raw) return null;
    return raw.builtIn ? raw : clone(raw);
  }
  function save(input) {
    if (!isObject(input)) throw new Error('Form template is required');
    if (input.builtIn || isBuiltIn(input.id)) throw new Error('Built-in form templates are immutable. Duplicate it to save changes.');
    const saved = readSavedRaw();
    const now = Date.now();
    let next;
    if (input.id && saved.some(function (t) { return t.id === String(input.id); })) {
      const id = String(input.id);
      const prev = saved.find(function (t) { return t.id === id; });
      next = normalizeTemplate(Object.assign({}, prev, input, { id: id, builtIn: false, createdAt: prev.createdAt || now, updatedAt: now }));
      next.id = id;
      next.builtIn = false;
      saved[saved.indexOf(prev)] = next;
    } else {
      const id = input.id && !isBuiltIn(String(input.id)) && !saved.some(function (t) { return t.id === String(input.id); }) ? String(input.id) : uniqueId(saved);
      next = normalizeTemplate(Object.assign({}, input, { id: id, builtIn: false, createdAt: input.createdAt || now, updatedAt: now }));
      next.id = id;
      next.builtIn = false;
      saved.push(next);
    }
    writeSaved(saved);
    return clone(next);
  }
  function update(id, patch) {
    const key = String(id == null ? '' : id);
    if (isBuiltIn(key)) throw new Error('Built-in form templates are immutable. Duplicate it to edit.');
    const saved = readSavedRaw();
    const i = saved.findIndex(function (t) { return t.id === key; });
    if (i < 0) throw new Error('Form template not found');
    const merged = Object.assign({}, saved[i], isObject(patch) ? patch : {}, { id: key, builtIn: false, createdAt: saved[i].createdAt });
    const next = normalizeTemplate(merged);
    next.id = key;
    next.builtIn = false;
    next.updatedAt = Date.now();
    saved[i] = next;
    writeSaved(saved);
    return clone(next);
  }
  function cloneTemplate(id, overrides) {
    const src = getRaw(id);
    if (!src) return null;
    const now = Date.now();
    const copy = clone(src);
    copy.id = uniqueId(readSavedRaw());
    copy.builtIn = false;
    copy.name = String((overrides && overrides.name) || (String(src.name || 'Form template') + ' copy')).slice(0, 80);
    copy.version = 1;
    copy.createdAt = now;
    copy.updatedAt = now;
    copy.source = { type: src.builtIn ? 'builtin' : 'duplicate', id: src.id };
    if (isObject(overrides)) {
      const allowed = ['name', 'category', 'size', 'defaultDesignId', 'codeType', 'fields', 'defaults', 'logo', 'source'];
      allowed.forEach(function (k) { if (overrides[k] !== undefined) copy[k] = clone(overrides[k]); });
      copy.id = copy.id;
      copy.builtIn = false;
    }
    const fresh = normalizeTemplate(copy);
    fresh.id = copy.id;
    fresh.builtIn = false;
    fresh.createdAt = now;
    fresh.updatedAt = now;
    const saved = readSavedRaw();
    saved.push(fresh);
    writeSaved(saved);
    return clone(fresh);
  }
  function remove(id) {
    const key = String(id == null ? '' : id);
    if (!key || isBuiltIn(key)) return false;
    const saved = readSavedRaw();
    const next = saved.filter(function (t) { return t.id !== key; });
    if (next.length === saved.length) return false;
    writeSaved(next);
    return true;
  }

  /* ---------- Preview compiler (same compiler/rasterizer inputs as printing) ---------- */

  function failPreview(reason, blockers, extra) {
    return Object.assign({
      ok: false, available: false, reason: reason, blockers: blockers || []
    }, extra || {});
  }
  function fieldList(t, usedOnly) {
    const mapped = FIELD_KEYS.map(function (key, idx) {
      const f = t.fields[key] || { used: false, required: false, order: idx };
      return { key: key, label: FIELD_LABELS[key] || key, used: !!f.used, required: !!f.required && !!f.used, order: +f.order };
    });
    mapped.sort(function (a, b) { return (a.order - b.order) || (FIELD_KEYS.indexOf(a.key) - FIELD_KEYS.indexOf(b.key)); });
    return usedOnly ? mapped.filter(function (x) { return x.used; }) : mapped;
  }
  function preview(template, options) {
    const opts = isObject(options) ? options : {};
    let t;
    try { t = normalizeTemplate(template); } catch (e) { return failPreview('Form template could not be read'); }
    const design = designFor(t.defaultDesignId);
    if (!design) {
      return failPreview('Choose a form design before previewing.', [], { templateId: t.id, designId: null });
    }
    if (t.size.shape !== 'rattail') {
      return failPreview('Only rat-tail stock shapes have compatible form designs; switch the stock shape to rat-tail.', [], { templateId: t.id, designId: design.id, designName: design.name });
    }
    const w = +t.size.wMm, h = +t.size.hMm;
    if (!(w > 0) || !(h > 0) || !isFinite(w) || !isFinite(h)) {
      return failPreview('Label width and height must be positive.', [], { templateId: t.id, designId: design.id, designName: design.name });
    }
    const geom = Fit.geomFor(w, h);
    if (!geom && !t.size.printAreas) {
      return failPreview('This size is not a recognised rat-tail stock size. Pick a rat-tail stock size or set a print area.', [], { templateId: t.id, designId: design.id, designName: design.name, size: [w, h] });
    }
    const values = Object.assign({}, SAMPLE_VALUES, isObject(opts.fields) ? opts.fields : {});
    if (t.defaults.shopNameSource === 'fixed' && t.defaults.fixedShopName) values.shopName = t.defaults.fixedShopName;
    const usedList = fieldList(t, true);
    const usedKeys = usedList.map(function (x) { return x.key; });
    const requiredKeys = usedList.filter(function (x) { return x.required; }).map(function (x) { return x.key; });
    const notes = [];
    for (const key of requiredKeys) {
      if (key === 'logo') continue;
      if (String(values[key] == null ? '' : values[key]).trim() === '') {
        return failPreview('Required field "' + (FIELD_LABELS[key] || key) + '" is empty.', [], { templateId: t.id, designId: design.id, designName: design.name, size: [w, h] });
      }
    }
    for (const key of usedKeys) {
      if (SUPPORTED_SAMPLE_FIELDS.has(key) || key === 'logo') continue;
      if (UNSUPPORTED_FORM_FIELDS.has(key)) {
        const label = FIELD_LABELS[key] || key;
        if (requiredKeys.indexOf(key) >= 0) {
          return failPreview('Design "' + design.name + '" does not support required field "' + label + '" in this release.', [], {
            templateId: t.id, designId: design.id, designName: design.name, size: [w, h], field: key
          });
        }
        notes.push('Field "' + label + '" is not supported by this design in this release and will be omitted.');
      }
    }
    const logoSrc = opts.logo || t.logo;
    if (requiredKeys.indexOf('logo') >= 0 && (!logoSrc || !logoSrc.src)) {
      return failPreview('Logo field is used but no logo is set.', [], { templateId: t.id, designId: design.id, designName: design.name, size: [w, h], field: 'logo' });
    }
    const has = function (k) { return usedKeys.indexOf(k) >= 0; };
    const codeValue = String(values.code == null ? '' : values.code);
    const sf = {
      shopName: has('shopName') ? String(values.shopName == null ? '' : values.shopName) : '',
      item: has('item') ? String(values.item == null ? '' : values.item) : '',
      purity: has('purity') ? String(values.purity == null ? '' : values.purity) : '',
      weight: has('weight') ? String(values.weight == null ? '' : values.weight) : '',
      grossWeight: has('grossWeight') ? String(values.grossWeight == null ? '' : values.grossWeight) : '',
      netWeight: has('netWeight') ? String(values.netWeight == null ? '' : values.netWeight) : '',
      price: has('price') ? String(values.price == null ? '' : values.price) : '',
      making: has('making') ? String(values.making == null ? '' : values.making) : '',
      huid: has('huid') ? String(values.huid == null ? '' : values.huid) : '',
      code: codeValue,
      codeText: has('codeText') ? String(values.codeText == null || values.codeText === '' ? codeValue : values.codeText) : ''
    };
    const logoOpt = (usedKeys.indexOf('logo') >= 0 && logoSrc && logoSrc.src) ? {
      src: logoSrc.src,
      aspect: +logoSrc.aspect > 0 ? +logoSrc.aspect : (+logoSrc.wMm > 0 && +logoSrc.hMm > 0 ? +logoSrc.wMm / +logoSrc.hMm : 1)
    } : null;
    const codeType = normalizeCodeType(opts.codeType !== undefined ? opts.codeType : t.codeType);
    let compiled;
    try {
      compiled = Samples.compileSample(design.id, [w, h], sf, {
        codeType: codeType,
        showCodeText: has('codeText'),
        logo: logoOpt,
        printArea: t.size.printAreas || undefined,
        dpi: +opts.dpi || 203
      });
    } catch (e) {
      return failPreview('Preview compiler failed: ' + (e && e.message ? e.message : e), [], { templateId: t.id, designId: design.id, designName: design.name, size: [w, h] });
    }
    if (!compiled || !compiled.ok) {
      return failPreview((compiled && compiled.reason) || 'No layout fits this form at the selected size.', (compiled && compiled.blockers) || [], {
        templateId: t.id, designId: design.id, designName: design.name, size: [w, h], codeType: codeType
      });
    }
    const included = compiled.includedFields || [];
    const dropped = compiled.droppedFields || [];
    const hasLogoEl = (compiled.els || []).some(function (e) { return e && e.type === 'image'; });
    for (const key of usedKeys) {
      const label = FIELD_LABELS[key] || key;
      const required = requiredKeys.indexOf(key) >= 0;
      if (key === 'logo') {
        if (!hasLogoEl) {
          if (required) return failPreview('Design "' + design.name + '" does not show required field "' + label + '".', [], { templateId: t.id, designId: design.id, designName: design.name, size: [w, h], field: key });
          notes.push('Field "' + label + '" is not shown by this design.');
        }
        continue;
      }
      if (key === 'codeText') {
        if (dropped.indexOf('codeText') >= 0 || included.indexOf('codeText') < 0) {
          if (required) return failPreview('Required field "' + label + '" does not fit or is not shown at this size.', [], { templateId: t.id, designId: design.id, designName: design.name, size: [w, h], field: key });
          notes.push('Field "' + label + '" was omitted to fit.');
        }
        continue;
      }
      if (!SUPPORTED_SAMPLE_FIELDS.has(key)) continue;
      if (dropped.indexOf(key) >= 0) {
        if (required) return failPreview('Required field "' + label + '" does not fit at this size.', [], { templateId: t.id, designId: design.id, designName: design.name, size: [w, h], field: key });
        notes.push('Field "' + label + '" was omitted to fit.');
        continue;
      }
      if (included.indexOf(key) < 0) {
        if (required) return failPreview('Design "' + design.name + '" does not show required field "' + label + '".', [], { templateId: t.id, designId: design.id, designName: design.name, size: [w, h], field: key });
        notes.push('Field "' + label + '" is not shown by this design.');
      }
    }
    if (compiled.note) notes.push(compiled.note);
    return {
      ok: true, available: true,
      templateId: t.id, designId: design.id, designName: design.name,
      size: [w, h], dpi: +opts.dpi || compiled.dpi || 203,
      codeType: codeType, code: sf.code, codeUsed: compiled.codeUsed,
      label: compiled.label, els: compiled.els,
      fields: sf, values: values,
      includedFields: included.slice(), droppedFields: dropped.slice(),
      notes: notes, reason: null, blockers: [],
      compiled: compiled
    };
  }
  function previewAll(templates, options) {
    let listArg, opts;
    if (Array.isArray(templates)) {
      listArg = templates;
      opts = options || {};
    } else {
      listArg = list();
      opts = isObject(templates) ? templates : {};
    }
    return listArg.map(function (t) {
      const p = preview(t, opts);
      return { id: t && t.id, template: t, ok: !!p.ok, available: !!p.ok, reason: p.reason || null, preview: p };
    });
  }

  /* ---------- Legacy drawn-template reader/mapper (§4.3) ---------- */

  const TOKEN_RE = /\{\{\s*([^{}]+?)\s*\}\}|\{([^{}]+?)\}/g;
  function extractTokens(text) {
    const s = String(text == null ? '' : text);
    const out = [];
    const re = new RegExp(TOKEN_RE.source, 'g');
    let m;
    while ((m = re.exec(s))) {
      const raw = m[0];
      const inner = (m[1] !== undefined ? m[1] : m[2]).trim();
      if (!inner) continue;
      if (!out.some(function (x) { return x.raw === raw; })) out.push({ raw: raw, inner: inner });
    }
    return out;
  }
  function normKey(s) {
    return String(s == null ? '' : s).trim().replace(/^#+/, '').replace(/[_\-.:]+/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
  }
  const IGNORED_TOKEN_KEYS = new Set(['date', 'time', 'gstin', 'address']);
  function classifyToken(inner, context) {
    const raw = String(inner == null ? '' : inner).trim();
    const serialHash = raw.charAt(0) === '#';
    const key = normKey(raw);
    if (key === 'serial') {
      return { kind: serialHash ? 'serial' : 'serial', field: context.carrier === 'text' ? 'codeText' : 'code' };
    }
    if (key === 'shop' || key === 'shopname' || key === 'shop name') return { field: 'shopName' };
    if (key === 'name' || key === 'item' || key === 'product' || key === 'product name' || key === 'item name') return { field: 'item' };
    if (key === 'purity' || key === 'karat') return { field: 'purity' };
    if (key === 'material') return { field: 'material' };
    if (key === 'gross' || key === 'grossweight' || key === 'gross wt' || key === 'gross weight') return { field: 'grossWeight' };
    if (key === 'net' || key === 'netweight' || key === 'net wt' || key === 'net weight') return { field: 'netWeight' };
    if (key === 'weight' || key === 'wt') return { field: context.hasNet ? 'grossWeight' : 'weight' };
    if (key === 'stone' || key === 'stoneweight' || key === 'stone wt' || key === 'stone weight') return { field: 'stoneMg' };
    if (key === 'huid') return { field: 'huid' };
    if (key === 'price' || key === 'selling price' || key === 'mrp') return { field: 'price' };
    if (key === 'making' || key === 'making charge' || key === 'making charges') return { field: 'making' };
    if (key === 'code' || key === 'barcode' || key === 'qr' || key === 'serial number') return { field: context.carrier === 'text' ? 'codeText' : 'code' };
    if (key === 'sku' || key === 'skuref' || key === 'sku ref' || key === 'sku reference') return { field: 'skuRef' };
    if (key === 'gst') return { field: 'gst' };
    if (IGNORED_TOKEN_KEYS.has(key)) return { ignored: true, reason: 'Not a core form field; kept as decoration only' };
    return { unmapped: true };
  }
  function classifyAsk(name, context) {
    const raw = String(name == null ? '' : name).trim();
    const key = normKey(raw);
    if (key === 'serial' || key === 'serial number' || key === 'serial no') return { kind: 'serial', field: context.carrier === 'text' ? 'codeText' : 'code' };
    if (key === 'item' || key === 'product' || key === 'name' || key === 'item name' || key === 'product name') return { field: 'item' };
    if (key === 'purity' || key === 'karat') return { field: 'purity' };
    if (key === 'material') return { field: 'material' };
    if (key === 'shop' || key === 'shop name' || key === 'shopname') return { field: 'shopName' };
    if (key === 'gross' || key === 'gross weight' || key === 'gross wt') return { field: 'grossWeight' };
    if (key === 'net' || key === 'net weight' || key === 'net wt') return { field: 'netWeight' };
    if (key === 'weight' || key === 'wt') return { field: context.hasNet ? 'grossWeight' : 'weight' };
    if (key === 'stone' || key === 'stone weight' || key === 'stone wt') return { field: 'stoneMg' };
    if (key === 'huid') return { field: 'huid' };
    if (key === 'price' || key === 'selling price' || key === 'mrp') return { field: 'price' };
    if (key === 'making' || key === 'making charge' || key === 'making charges') return { field: 'making' };
    if (key === 'code' || key === 'barcode' || key === 'qr') return { field: context.carrier === 'text' ? 'codeText' : 'code' };
    if (key === 'sku' || key === 'sku ref' || key === 'sku reference' || key === 'skuref') return { field: 'skuRef' };
    if (key === 'gst') return { field: 'gst' };
    if (IGNORED_TOKEN_KEYS.has(key)) return { ignored: true, reason: 'Not a core form field; kept as decoration only' };
    return { unmapped: true };
  }
  function askForElement(e) {
    if (!e) return null;
    if (isObject(e.ask) && e.ask.name) return { name: String(e.ask.name), source: 'ask' };
    if (isObject(e.src) && e.src.type === 'input') {
      const nm = e.src.name || e.src.label || e.askName || '';
      if (nm) return { name: String(nm), source: 'input' };
    }
    return null;
  }
  function logoSrcFromElement(e) {
    let s = e && e.src;
    if (isObject(s)) s = s.dataUrl || s.url || s.src || null;
    return typeof s === 'string' && s.trim() !== '' ? s : null;
  }
  function simpleHash(str) {
    let h = 2166136261;
    const s = String(str || '');
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul ? Math.imul(h, 16777619) : ((h << 5) - h + s.charCodeAt(i)) | 0;
    }
    return 'h' + (h >>> 0).toString(36);
  }
  function drawnElements(drawn) {
    if (!drawn || typeof drawn !== 'object') return [];
    if (Array.isArray(drawn.els)) return drawn.els;
    if (Array.isArray(drawn.elements)) return drawn.elements;
    return [];
  }
  function drawnPrintAreas(drawn) {
    if (!drawn || typeof drawn !== 'object') return null;
    const pa = isObject(drawn.printArea) ? drawn.printArea : null;
    if (pa) {
      const out = {};
      ['fold', 'tailStart', 'top', 'bottom', 'front', 'back', 'tail', 'total', 'printW'].forEach(function (k) {
        if (pa[k] !== undefined && pa[k] !== null && pa[k] !== '' && isFinite(+pa[k])) out[k] = +pa[k];
      });
      if (Object.keys(out).length) return out;
    }
    if (isObject(drawn.rattail)) {
      try {
        const A = Fit.getPrintArea(drawn);
        if (A && +A.tailStart > 0) {
          return { fold: round3(A.fold || 0), tailStart: round3(A.tailStart), top: round3(A.top || 0), bottom: round3(A.bottom || 0) };
        }
      } catch (e) {}
    }
    return null;
  }
  function normalizeDrawnCategory(cat) {
    const k = String(cat == null ? '' : cat).trim().toLowerCase();
    if (k === 'garments' || k === 'garment') return 'garment';
    if (k === 'jewellery' || k === 'retail' || k === 'food' || k === 'shipping' || k === 'office') return k;
    if (k === 'other' || k === 'custom' || k === '') return 'jewellery';
    return k.slice(0, 32);
  }
  function uniqueMappedFields(mapped) {
    const out = [];
    (mapped || []).forEach(function (m) {
      if (m && m.field && out.indexOf(m.field) < 0) out.push(m.field);
    });
    return out;
  }
  function buildDiff(drawn, template, mapped, unmapped, ignored, serialWarning, designId, previewResult, reason) {
    const source = drawn && typeof drawn === 'object' ? drawn : {};
    const mappedFields = uniqueMappedFields(mapped);
    const omitted = [];
    function addOmitted(name) {
      const n = String(name == null ? '' : name).trim();
      if (n && omitted.indexOf(n) < 0) omitted.push(n);
    }
    (unmapped || []).forEach(function (u) { addOmitted(u && (u.name || u.text || u.label)); });
    const design = designId ? designFor(designId) : null;
    const lines = [];
    const w = +source.w > 0 ? +source.w : null, h = +source.h > 0 ? +source.h : null;
    lines.push('Source: ' + (source.name || 'Drawn template') + (w && h ? ' (' + w + ' × ' + h + ' mm)' : ''));
    if (template) lines.push('New form template: ' + template.name + ' (' + template.size.wMm + ' × ' + template.size.hMm + ' mm, ' + template.size.shape + ')');
    if (design) lines.push('Design: ' + design.name);
    lines.push('Mapped fields: ' + (mappedFields.length ? mappedFields.join(', ') : 'none'));
    if (omitted.length) lines.push('Omitted / unmapped: ' + omitted.join(', '));
    if (ignored && ignored.length) lines.push('Decoration ignored: ' + ignored.length + ' item(s)');
    if (serialWarning) lines.push(serialWarning);
    if (reason) lines.push(reason);
    if (previewResult && !previewResult.ok && previewResult.reason) lines.push('Preview: ' + previewResult.reason);
    return {
      notice: CONVERSION_NOTICE,
      source: { id: source.id || null, name: source.name || '', w: w, h: h, cat: source.cat || null },
      target: template ? { name: template.name, size: clone(template.size), designId: designId || null } : null,
      designId: designId || null,
      design: design ? { id: design.id, name: design.name, number: design.number, layoutKey: design.layoutKey } : null,
      mappedFields: mappedFields,
      mapped: (mapped || []).map(clone),
      unmapped: (unmapped || []).map(clone),
      omittedFields: omitted,
      ignored: (ignored || []).map(clone),
      serialWarning: serialWarning || null,
      preview: previewResult ? { ok: !!previewResult.ok, reason: previewResult.reason || null, designId: previewResult.designId || null } : null,
      lines: lines,
      reason: reason || null
    };
  }
  function convertDrawn(drawn, options) {
    const opts = isObject(options) ? options : {};
    const baseResult = {
      ok: false, legacyOnly: false, reason: null, legacyReasons: [],
      notice: CONVERSION_NOTICE, serialWarning: null, warnings: [],
      mapped: [], mappedFields: [], unmapped: [], ignored: [],
      template: null, preview: null, compatibleDesigns: [],
      diff: null
    };
    if (!drawn || typeof drawn !== 'object') {
      return Object.assign(baseResult, {
        legacyOnly: true,
        reason: 'Drawn template not found',
        legacyReasons: ['Drawn template not found'],
        diff: buildDiff(null, null, [], [], [], null, null, null, 'Drawn template not found')
      });
    }
    const els = drawnElements(drawn);
    const legacyReasons = [];
    const mapped = [];
    const unmapped = [];
    const ignored = [];
    const warnings = [];
    let serialWarning = null;
    let logoData = null;
    const shopLiteral = String(opts.shopName || drawn.shopName || drawn.shop || (isObject(drawn.set) ? drawn.set.name : '') || '').trim();
    function addMapped(entry) {
      if (!entry || !entry.field) return;
      if (mapped.some(function (m) { return m.field === entry.field && m.from === entry.from && (m.elementId || null) === (entry.elementId || null) && m.kind === entry.kind; })) return;
      mapped.push(entry);
    }
    function addUnmapped(entry) {
      if (!entry) return;
      if (unmapped.some(function (u) { return (u.kind === entry.kind) && (u.name === entry.name) && (u.text === entry.text) && (u.elementId || null) === (entry.elementId || null); })) return;
      unmapped.push(entry);
    }
    function addIgnored(entry) {
      if (!entry) return;
      ignored.push(entry);
    }
    // Structural legacy-only checks.
    if (drawn.dsId) legacyReasons.push('Uses a data dataset, which is legacy-only');
    if (Array.isArray(drawn.rules) && drawn.rules.length) legacyReasons.push('Uses conditional rules, which are legacy-only');
    if (drawn.bg && drawn.bg.src) legacyReasons.push('Uses a background image, which is legacy-only');
    const w = +drawn.w, h = +drawn.h;
    const geom = (w > 0 && h > 0) ? Fit.geomFor(w, h) : null;
    const isRatTail = !!geom || !!(isObject(drawn.rattail) && +drawn.rattail.printW > 0);
    if (!(w > 0) || !(h > 0)) legacyReasons.push('Label size is missing');
    else if (!isRatTail) legacyReasons.push('Rectangular or custom drawn layouts are legacy-only in this release');
    let hasNet = false;
    els.forEach(function (e) {
      if (!e || typeof e !== 'object') return;
      if (e.type === 'text' || e.type === 'barcode' || e.type === 'qr') {
        extractTokens(e.text).forEach(function (t) {
          const k = normKey(t.inner);
          if (k === 'net' || k === 'netweight' || k === 'net wt' || k === 'net weight') hasNet = true;
        });
        const ask = askForElement(e);
        if (ask) {
          const k = normKey(ask.name);
          if (k === 'net' || k === 'net weight' || k === 'net wt') hasNet = true;
        }
      }
    });
    els.forEach(function (e) {
      if (!e || typeof e !== 'object') return;
      const id = e.id || null;
      if (e.type === 'table' || e.type === 'tableX') {
        legacyReasons.push('Uses a table, which is legacy-only');
        return;
      }
      if (Array.isArray(e.rules) && e.rules.length) legacyReasons.push('Uses conditional rules, which are legacy-only');
      if (isObject(e.src) && e.src.type && e.src.type !== 'direct' && e.src.type !== 'input') {
        legacyReasons.push('Uses advanced variable source "' + e.src.type + '", which is legacy-only');
      }
      if (e.type === 'picture') {
        legacyReasons.push('Uses a custom picture slot, which is legacy-only');
        return;
      }
      if (e.type === 'image') {
        const isLogo = !!(e.isLogo || e.role === 'logo' || e.field === 'logo' || /logo/i.test(String(e.id || '')));
        if (!isLogo) {
          legacyReasons.push('Uses a custom image slot, which is legacy-only');
          return;
        }
        const src = logoSrcFromElement(e);
        if (!src) {
          legacyReasons.push('Logo image has no usable source');
          return;
        }
        const wMm = +e.w > 0 ? round3(+e.w) : 0;
        const hMm = +e.h > 0 ? round3(+e.h) : 0;
        logoData = {
          src: src,
          aspect: wMm > 0 && hMm > 0 ? wMm / hMm : 1,
          wMm: wMm || undefined,
          hMm: hMm || undefined,
          hash: simpleHash(src)
        };
        addMapped({ kind: 'logo', from: e.id || 'logo image', field: 'logo', elementId: id, required: false, note: 'Logo image becomes the B/W logo asset' });
        return;
      }
      if (e.type === 'line' || e.type === 'border' || e.type === 'shape' || e.type === 'icon') {
        addIgnored({ kind: 'style', type: e.type, elementId: id, reason: 'Style hint; the selected form design controls layout' });
        return;
      }
      if (e.type === 'text') {
        const tokens = extractTokens(e.text);
        let tokenMapped = false;
        tokens.forEach(function (tok) {
          const cls = classifyToken(tok.inner, { carrier: 'text', hasNet: hasNet, askWeight: false });
          if (cls.kind === 'serial' || cls.field === 'codeText') {
            if (cls.kind === 'serial') {
              serialWarning = SERIAL_WARNING;
              addMapped({ kind: 'serial', from: tok.raw, field: 'codeText', elementId: id, required: true, note: '#serial text maps to the human-readable piece code, not identity' });
            } else {
              addMapped({ kind: 'token', from: tok.raw, field: cls.field, elementId: id, required: true });
            }
            tokenMapped = true;
          } else if (cls.field) {
            addMapped({ kind: 'token', from: tok.raw, field: cls.field, elementId: id, required: true });
            tokenMapped = true;
          } else if (cls.ignored) {
            addIgnored({ kind: 'token', text: tok.raw, elementId: id, reason: cls.reason });
          } else {
            addUnmapped({ kind: 'token', name: tok.raw, text: tok.raw, elementId: id, reason: 'No matching core form field' });
          }
        });
        const ask = askForElement(e);
        if (ask) {
          const cls = classifyAsk(ask.name, { carrier: 'text', hasNet: hasNet });
          if (cls.kind === 'serial' || cls.field === 'codeText') {
            if (cls.kind === 'serial') {
              serialWarning = SERIAL_WARNING;
              addMapped({ kind: 'serial-ask', from: ask.name, field: 'codeText', elementId: id, required: true, note: '#serial text maps to the human-readable piece code, not identity' });
            } else {
              addMapped({ kind: 'ask', from: ask.name, field: cls.field, elementId: id, required: true });
            }
          } else if (cls.field) {
            addMapped({ kind: 'ask', from: ask.name, field: cls.field, elementId: id, required: true });
          } else if (cls.ignored) {
            addIgnored({ kind: 'ask', text: ask.name, elementId: id, reason: cls.reason });
          } else {
            addUnmapped({ kind: 'ask', name: ask.name, text: ask.name, elementId: id, reason: 'Unmapped ask field; omit it or leave the drawn template legacy' });
          }
        }
        if (!tokens.length && !ask && String(e.text == null ? '' : e.text).trim() !== '') {
          const literal = String(e.text).trim();
          if (shopLiteral && literal.toLowerCase() === shopLiteral.toLowerCase()) {
            addMapped({ kind: 'literal', from: literal, field: 'shopName', elementId: id, required: false, note: 'Shop-name literal maps to shopName' });
          } else {
            addIgnored({ kind: 'fixed-text', text: literal.slice(0, 80), elementId: id, reason: 'Fixed decoration is not carried into the form design' });
          }
        }
        return;
      }
      if (e.type === 'barcode' || e.type === 'qr' || e.type === 'code') {
        const carrier = e.type === 'qr' ? 'qr' : 'barcode';
        if (carrier === "barcode" && e.show) addMapped({ kind: "token", from: e.text, field: "codeText", elementId: id, required: false });
        const tokens = extractTokens(e.text);
        let codeMapped = false;
        tokens.forEach(function (tok) {
          if (tok.inner.charAt(0) === '#' && normKey(tok.inner) === 'serial') {
            serialWarning = SERIAL_WARNING;
            addMapped({ kind: 'serial', from: tok.raw, field: 'code', elementId: id, required: true, note: 'Old serial numbering is not imported as identity; each new piece gets a new unique code' });
            codeMapped = true;
            return;
          }
          const cls = classifyToken(tok.inner, { carrier: carrier, hasNet: hasNet, askWeight: false });
          if (cls.kind === 'serial') {
            serialWarning = SERIAL_WARNING;
            addMapped({ kind: 'serial', from: tok.raw, field: 'code', elementId: id, required: true, note: 'Old serial numbering is not imported as identity; each new piece gets a new unique code' });
            codeMapped = true;
          } else if (cls.field === 'code' || cls.field === 'codeText') {
            addMapped({ kind: 'token', from: tok.raw, field: 'code', elementId: id, required: true });
            codeMapped = true;
          } else if (cls.field) {
            addUnmapped({ kind: 'token', name: tok.raw, text: tok.raw, elementId: id, reason: 'Barcode/QR payload can only map to the piece code' });
          } else if (cls.ignored) {
            addIgnored({ kind: 'token', text: tok.raw, elementId: id, reason: cls.reason });
          } else {
            addUnmapped({ kind: 'token', name: tok.raw, text: tok.raw, elementId: id, reason: 'No matching piece-code field for barcode/QR payload' });
          }
        });
        const ask = askForElement(e);
        if (ask) {
          const cls = classifyAsk(ask.name, { carrier: carrier, hasNet: hasNet });
          if (cls.kind === 'serial') {
            serialWarning = SERIAL_WARNING;
            addMapped({ kind: 'serial-ask', from: ask.name, field: 'code', elementId: id, required: true, note: 'Old serial numbering is not imported as identity; each new piece gets a new unique code' });
            codeMapped = true;
          } else if (cls.field === 'code' || cls.field === 'codeText') {
            addMapped({ kind: 'ask', from: ask.name, field: 'code', elementId: id, required: true });
            codeMapped = true;
          } else if (cls.field) {
            addUnmapped({ kind: 'ask', name: ask.name, text: ask.name, elementId: id, reason: 'Barcode/QR ask can only map to the piece code' });
          } else if (cls.ignored) {
            addIgnored({ kind: 'ask', text: ask.name, elementId: id, reason: cls.reason });
          } else {
            addUnmapped({ kind: 'ask', name: ask.name, text: ask.name, elementId: id, reason: 'Unmapped ask field; omit it or leave the drawn template legacy' });
          }
        }
        if (!codeMapped) {
          addMapped({ kind: carrier, from: String(e.text == null ? '' : e.text), field: 'code', elementId: id, required: true, note: 'Barcode/QR payload maps to the new piece code' });
        }
        return;
      }
      addIgnored({ kind: 'element', type: e.type || 'unknown', elementId: id, reason: 'Unsupported decoration ignored' });
    });
    const mappedFields = uniqueMappedFields(mapped);
    const uniqueLegacy = [];
    legacyReasons.forEach(function (r) { if (r && uniqueLegacy.indexOf(r) < 0) uniqueLegacy.push(r); });

    // Build the new saved form template draft from mapped fields.
    const OPTIONAL_CANONICAL = new Set(['logo', 'huid', 'stoneMg', 'material', 'making', 'price', 'skuRef', 'gst', 'codeText']);
    function requiredForField(key) {
      if (key === 'logo' || OPTIONAL_CANONICAL.has(key)) return false;
      const entries = mapped.filter(function (m) { return m.field === key; });
      if (!entries.length) return false;
      return entries.some(function (m) { return /^ask/.test(m.kind || '') || m.kind === 'serial'; });
    }
    const rawFields = {};
    FIELD_KEYS.forEach(function (k, idx) { rawFields[k] = { used: false, required: false, order: 100 + idx }; });
    let order = 0;
    mappedFields.forEach(function (k) {
      if (k === 'code' || !FIELD_KEY_SET.has(k)) return;
      rawFields[k] = { used: true, required: requiredForField(k), order: order++ };
    });
    mappedFields.forEach(function (k) {
      if (!UNSUPPORTED_FORM_FIELDS.has(k)) return;
      const msg = 'Field "' + (FIELD_LABELS[k] || k) + '" is mapped but not supported by form designs in this release; it will be omitted from the form preview.';
      if (warnings.indexOf(msg) < 0) warnings.push(msg);
    });
    if (serialWarning && warnings.indexOf(serialWarning) < 0) warnings.push(serialWarning);
    const printAreas = isRatTail ? drawnPrintAreas(drawn) : null;
    const size = {
      wMm: w > 0 ? round3(w) : 100,
      hMm: h > 0 ? round3(h) : 15,
      shape: isRatTail ? 'rattail' : 'rect'
    };
    if (printAreas) size.printAreas = printAreas;
    const rawTemplate = {
      id: null,
      name: String(opts.name || ((drawn.name || 'Drawn label') + ' form')).slice(0, 80),
      builtIn: false,
      category: normalizeDrawnCategory(drawn.cat),
      version: 1,
      size: size,
      defaultDesignId: opts.designId || (Samples.DESIGNS[0] ? Samples.DESIGNS[0].id : null),
      codeType: opts.codeType || 'auto',
      fields: rawFields,
      defaults: { copies: 1, shopNameSource: 'settings' },
      logo: logoData || null,
      source: { type: 'drawn', labelId: drawn.id || null, name: drawn.name || '' },
      createdAt: 0,
      updatedAt: 0
    };
    const draftTemplate = normalizeTemplate(rawTemplate);
    draftTemplate.id = null;
    draftTemplate.builtIn = false;
    draftTemplate.defaultDesignId = opts.designId && designFor(opts.designId) ? designFor(opts.designId).id : (Samples.DESIGNS[0] ? Samples.DESIGNS[0].id : null);
    draftTemplate.logo = normalizeLogo(logoData);

    if (uniqueLegacy.length) {
      const reason = uniqueLegacy.find(r => !r.startsWith("Rectangular")) || uniqueLegacy[0];
      return Object.assign(baseResult, {
        ok: false, legacyOnly: true, reason: reason, legacyReasons: uniqueLegacy,
        serialWarning: serialWarning, warnings: warnings.slice(),
        mapped: mapped, mappedFields: mappedFields, unmapped: unmapped, ignored: ignored,
        template: null, preview: null, compatibleDesigns: [],
        diff: buildDiff(drawn, draftTemplate, mapped, unmapped, ignored, serialWarning, null, null, reason)
      });
    }
    const contentMapped = mappedFields.filter(function (k) { return k !== 'code' && k !== 'logo'; });
    if (!contentMapped.length) {
      const reason = 'No known core form fields were found in this drawn template.';
      return Object.assign(baseResult, {
        ok: false, legacyOnly: true, reason: reason, legacyReasons: [reason],
        serialWarning: serialWarning, warnings: warnings.slice(),
        mapped: mapped, mappedFields: mappedFields, unmapped: unmapped, ignored: ignored,
        template: null, preview: null, compatibleDesigns: [],
        diff: buildDiff(drawn, draftTemplate, mapped, unmapped, ignored, serialWarning, null, null, reason)
      });
    }
    // Find compatible designs using the same strict preview compiler.
    const compatible = [];
    Samples.DESIGNS.forEach(function (d) {
      const cand = normalizeTemplate(Object.assign({}, draftTemplate, { defaultDesignId: d.id, fields: rawFields }));
      cand.id = null;
      const p = preview(cand);
      if (!p.ok) return;
      const content = Samples.CONTENT_SETS.find(function (c) { return c.id === d.id; });
      const fieldsForDesign = content ? content.fields : [];
      let score = 0;
      contentMapped.forEach(function (k) { if (fieldsForDesign.indexOf(k) >= 0) score += 2; });
      if (mappedFields.indexOf('codeText') >= 0 && p.includedFields.indexOf('codeText') >= 0) score += 1;
      compatible.push({ id: d.id, name: d.name, number: d.number, score: score, preview: p });
    });
    if (!compatible.length) {
      const reason = 'No form design fits the mapped required fields at this size. Choose another size/fields or leave this template legacy.';
      return Object.assign(baseResult, {
        ok: false, legacyOnly: true, reason: reason, legacyReasons: [reason],
        serialWarning: serialWarning, warnings: warnings.slice(),
        mapped: mapped, mappedFields: mappedFields, unmapped: unmapped, ignored: ignored,
        template: null, preview: null, compatibleDesigns: [],
        diff: buildDiff(drawn, draftTemplate, mapped, unmapped, ignored, serialWarning, null, null, reason)
      });
    }
    let chosen = null;
    if (opts.designId) {
      const wanted = designFor(opts.designId);
      if (wanted) chosen = compatible.find(function (c) { return c.id === wanted.id; }) || null;
    }
    if (!chosen) {
      chosen = compatible.slice().sort(function (a, b) {
        return (b.score - a.score) || (a.number - b.number);
      })[0];
    }
    const finalTemplate = normalizeTemplate(Object.assign({}, draftTemplate, {
      defaultDesignId: chosen.id,
      fields: rawFields,
      logo: normalizeLogo(logoData)
    }));
    finalTemplate.id = null;
    finalTemplate.builtIn = false;
    finalTemplate.defaultDesignId = chosen.id;
    const previewResult = preview(finalTemplate);
    const diff = buildDiff(drawn, finalTemplate, mapped, unmapped, ignored, serialWarning, chosen.id, previewResult, previewResult.ok ? null : previewResult.reason);
    return Object.assign(baseResult, {
      ok: true,
      legacyOnly: false,
      reason: null,
      legacyReasons: [],
      serialWarning: serialWarning,
      warnings: warnings.slice(),
      mapped: mapped,
      mappedFields: mappedFields,
      unmapped: unmapped,
      ignored: ignored,
      template: finalTemplate,
      preview: previewResult,
      compatibleDesigns: compatible.map(function (c) { return c.id; }),
      compatible: compatible.map(function (c) { return { id: c.id, name: c.name, number: c.number, score: c.score }; }),
      diff: diff
    });
  }

  return Object.freeze({
    STORAGE_KEY: STORAGE_KEY,
    VERSION: VERSION,
    NOTICE: CONVERSION_NOTICE,
    CONVERSION_NOTICE: CONVERSION_NOTICE,
    SERIAL_WARNING: SERIAL_WARNING,
    FIELD_DEFS: FIELD_DEFS,
    FIELD_KEYS: FIELD_KEYS,
    FIELD_LABELS: FIELD_LABELS,
    FIELDS: FIELD_DEFS,
    BUILT_INS: BUILT_INS,
    builtIns: BUILT_INS,
    CODE_TYPES: Object.freeze(CODE_TYPES.slice()),
    SHAPES: Object.freeze(SHAPES.slice()),
    DESIGNS: Object.freeze(Samples.DESIGNS.map(function (d) {
      return Object.freeze({ id: d.id, name: d.name, number: d.number });
    })),
    sampleDesigns: function () { return Samples.DESIGNS.slice(); },
    sampleValues: function () { return clone(SAMPLE_VALUES); },
    normalize: normalizeTemplate,
    normalizeTemplate: normalizeTemplate,
    designFor: designFor,
    isBuiltIn: isBuiltIn,
    list: list,
    all: list,
    saved: listSaved,
    get: get,
    find: get,
    save: save,
    update: update,
    clone: cloneTemplate,
    duplicate: cloneTemplate,
    remove: remove,
    'delete': remove,
    preview: preview,
    previewAll: previewAll,
    convertDrawn: convertDrawn
  });
});

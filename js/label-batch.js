/* Quick Labels batch entry and local Drafts (Step 5).
   UI-free UMD: window.MX_LABEL_BATCH in the browser, require() in Node.
   Local Drafts live only in the new additive IndexedDB database mexigo_labels_v1.
   This module never reads or writes DB.d, DB.d.labels, mx_pos_v2 or mx_label_forms_v1. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./label-forms.js'), require('./label-domain.js'));
  } else {
    root.MX_LABEL_BATCH = factory(root.MX_LABEL_FORMS, root.MX_LABEL_DOMAIN);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Forms, Domain) {
  'use strict';
  if (!Forms) throw new Error('MX_LABEL_FORMS must be loaded before label-batch.js');

  const DB_NAME = 'mexigo_labels_v1';
  const DB_VERSION = 1;
  const STORES = Object.freeze({
    pieces: 'pieces',
    events: 'events',
    outbox: 'outbox',
    conflicts: 'conflicts',
    templates: 'templates',
    meta: 'meta',
    pendingBills: 'pendingBills',
    branding: 'branding'
  });
  const FIELD_DEFS = Forms.FIELD_DEFS;
  const FIELD_KEYS = Forms.FIELD_KEYS;
  const FIELD_LABELS = Forms.FIELD_LABELS;
  const MATERIALS = Object.freeze(['Gold', 'Silver', 'Diamond', 'Beads', 'Stone', 'Other']);
  const STATUS_VALUES = Object.freeze(['Draft', 'Active', 'Sold', 'Returned', 'Void']);
  // label-domain.js is loaded before this module in the app; this fallback keeps old bundles working.
  const D = Domain && typeof Domain.canTransition === 'function' ? Domain : Object.freeze({
    STATUSES: STATUS_VALUES,
    TRANSITIONS: Object.freeze({
      Draft: Object.freeze(['Active', 'Void']),
      Active: Object.freeze(['Sold', 'Void']),
      Sold: Object.freeze(['Returned']),
      Returned: Object.freeze(['Active', 'Void']),
      Void: Object.freeze([])
    }),
    canTransition: function (fromOrPiece, toStatus) {
      let from;
      if (typeof fromOrPiece === 'string') from = fromOrPiece;
      else if (isObject(fromOrPiece) && !fromOrPiece.conflict) from = fromOrPiece.status;
      else return false;
      const map = {
        Draft: ['Active', 'Void'], Active: ['Sold', 'Void'], Sold: ['Returned'],
        Returned: ['Active', 'Void'], Void: []
      };
      return Array.isArray(map[from]) && map[from].indexOf(toStatus) >= 0;
    },
    isCountedActive: function (piece) {
      return isObject(piece) && piece.status === 'Active' && !piece.conflict;
    }
  });

  function isObject(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function clone(v) { return v === undefined ? undefined : JSON.parse(JSON.stringify(v)); }
  function trim(v) { return v === null || v === undefined ? '' : String(v).trim(); }
  function clampInt(v, min, max, fallback) {
    const n = Math.trunc(+v);
    if (!isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }
  function randomId(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  /* ------------------------------------------------------------------------ */
  /* Codes: 12 digits, Luhn check digit, leading zeros kept as text.          */
  /* ------------------------------------------------------------------------ */

  function luhnCheckDigit(payload) {
    const s = String(payload);
    let sum = 0;
    for (let i = 0; i < s.length; i++) {
      let d = s.charCodeAt(s.length - 1 - i) - 48;
      if (d < 0 || d > 9) return null;
      if (i % 2 === 0) {
        d *= 2;
        if (d > 9) d -= 9;
      }
      sum += d;
    }
    return String((10 - (sum % 10)) % 10);
  }
  function isValidCode(code) {
    const s = String(code == null ? '' : code);
    if (!/^\d{12}$/.test(s)) return false;
    return luhnCheckDigit(s.slice(0, 11)) === s.charAt(11);
  }
  function randomDigits(n) {
    const out = [];
    let c = null;
    try { c = typeof globalThis !== 'undefined' && globalThis.crypto ? globalThis.crypto : null; } catch (e) { c = null; }
    if (c && typeof c.getRandomValues === 'function') {
      const buf = new Uint32Array(n);
      c.getRandomValues(buf);
      for (let i = 0; i < n; i++) out.push(String(buf[i] % 10));
    } else {
      for (let i = 0; i < n; i++) out.push(String(Math.floor(Math.random() * 10)));
    }
    return out.join('');
  }
  function generateCode(avoid) {
    const used = avoid instanceof Set ? avoid : new Set(Array.isArray(avoid) ? avoid : []);
    for (let guard = 0; guard < 500; guard++) {
      const payload = randomDigits(11);
      const code = payload + luhnCheckDigit(payload);
      if (!used.has(code)) return code;
    }
    throw new Error('Could not generate a unique piece code');
  }

  /* ------------------------------------------------------------------------ */
  /* Weight, money and making-charge math (integer mg / integer paise).        */
  /* ------------------------------------------------------------------------ */

  function parseWeightMg(value) {
    if (value === null || value === undefined) return null;
    if (typeof value === 'number') {
      if (!isFinite(value) || value < 0) return NaN;
      return Math.round(value * 1000);
    }
    let s = String(value).trim();
    if (s === '') return null;
    s = s.replace(/,/g, '').replace(/\s*(g|gm|grams?)\s*$/i, '').trim();
    if (!/^\d+(?:\.\d+)?$/.test(s)) return NaN;
    return Math.round(parseFloat(s) * 1000);
  }
  function formatMg(mg) {
    if (mg === null || mg === undefined || !isFinite(+mg)) return '';
    return (Math.round(+mg) / 1000).toFixed(3) + ' g';
  }
  function parsePaise(value) {
    if (value === null || value === undefined) return null;
    if (typeof value === 'number') {
      if (!isFinite(value) || value < 0) return NaN;
      return Math.round(value * 100);
    }
    let s = String(value).trim();
    if (s === '') return null;
    s = s.replace(/,/g, '').replace(/^(?:₹|rs\.?|inr)\s*/i, '').replace(/\s*(?:₹|rs\.?|inr)$/i, '').trim();
    if (!/^\d+(?:\.\d+)?$/.test(s)) return NaN;
    return Math.round(parseFloat(s) * 100);
  }
  function groupIndian(intStr) {
    const s = String(intStr);
    if (s.length <= 3) return s;
    const last3 = s.slice(-3);
    const rest = s.slice(0, -3);
    return rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + last3;
  }
  function formatPaise(paise) {
    if (paise === null || paise === undefined || !isFinite(+paise)) return '';
    const n = Math.round(+paise);
    const neg = n < 0;
    const abs = Math.abs(n);
    const rupees = Math.floor(abs / 100);
    const p = abs % 100;
    const body = groupIndian(String(rupees)) + (p ? '.' + String(p).padStart(2, '0') : '');
    return (neg ? '-' : '') + '₹' + body;
  }
  function parsePercent(value) {
    if (value === null || value === undefined) return null;
    const s = String(value).trim().replace(/%$/, '').trim();
    if (s === '') return null;
    if (!/^\d+(?:\.\d+)?$/.test(s)) return NaN;
    return parseFloat(s);
  }
  function makingAmountPaise(rule, context) {
    if (!isObject(rule)) return null;
    const ctx = context || {};
    if (rule.mode === 'per_gram') {
      if (!(rule.ratePaisePerGram >= 0) || !(ctx.netMg >= 0)) return null;
      return Math.round(rule.ratePaisePerGram * ctx.netMg / 1000);
    }
    if (rule.mode === 'percent') {
      if (!(rule.percent >= 0) || !(rule.baseAmountPaise >= 0)) return null;
      return Math.round(rule.percent * rule.baseAmountPaise / 100);
    }
    if (rule.mode === 'fixed') {
      if (!(rule.amountPaise >= 0)) return null;
      return Math.round(rule.amountPaise);
    }
    return null;
  }
  function formatMakingRule(rule) {
    if (!isObject(rule)) return '';
    if (rule.mode === 'per_gram') return formatPaise(rule.ratePaisePerGram) + '/g';
    if (rule.mode === 'percent') return String(rule.percent) + '%';
    if (rule.mode === 'fixed') return formatPaise(rule.amountPaise);
    return '';
  }
  function rowMakingRule(row) {
    if (isObject(row && row.making)) {
      const r = row.making;
      if (r.mode === 'per_gram') {
        if (!(r.ratePaisePerGram >= 0)) return { present: true, error: 'Enter a per-gram making rate.' };
        const out = { mode: 'per_gram', ratePaisePerGram: Math.round(r.ratePaisePerGram) };
        if (r.note) out.note = String(r.note);
        return { present: true, rule: out, display: formatMakingRule(out) };
      }
      if (r.mode === 'percent') {
        if (!(r.percent >= 0)) return { present: true, error: 'Enter a making percentage.' };
        if (!(r.baseAmountPaise >= 0)) return { present: true, error: 'Percent making charge needs a base amount.' };
        const out = { mode: 'percent', percent: r.percent, baseAmountPaise: Math.round(r.baseAmountPaise) };
        if (r.note) out.note = String(r.note);
        return { present: true, rule: out, display: formatMakingRule(out) };
      }
      if (r.mode === 'fixed') {
        if (!(r.amountPaise >= 0)) return { present: true, error: 'Enter a fixed making amount.' };
        const out = { mode: 'fixed', amountPaise: Math.round(r.amountPaise) };
        if (r.note) out.note = String(r.note);
        return { present: true, rule: out, display: formatMakingRule(out) };
      }
      return { present: true, error: 'Choose a valid making-charge rule.' };
    }
    const mode = row && row.makingMode ? String(row.makingMode) : '';
    const rawVal = trim(row && row.makingValue);
    if (!mode && !rawVal) return { present: false };
    if (!mode) return { present: true, error: 'Choose a making-charge mode.' };
    if (!rawVal) return { present: false, mode: mode };
    if (mode === 'per_gram') {
      const rate = parsePaise(rawVal);
      if (rate === null || !isFinite(rate) || rate < 0) return { present: true, error: 'Enter a valid per-gram making rate.' };
      const out = { mode: 'per_gram', ratePaisePerGram: rate };
      return { present: true, rule: out, display: formatMakingRule(out) };
    }
    if (mode === 'percent') {
      const pct = parsePercent(rawVal);
      if (pct === null || !isFinite(pct) || pct < 0) return { present: true, error: 'Enter a valid making percentage.' };
      const base = parsePaise(row && row.makingBase);
      if (base === null || !isFinite(base) || base < 0) return { present: true, error: 'Percent making charge needs a base amount.' };
      const out = { mode: 'percent', percent: pct, baseAmountPaise: base };
      return { present: true, rule: out, display: formatMakingRule(out) };
    }
    if (mode === 'fixed') {
      const amount = parsePaise(rawVal);
      if (amount === null || !isFinite(amount) || amount < 0) return { present: true, error: 'Enter a valid fixed making amount.' };
      const out = { mode: 'fixed', amountPaise: amount };
      return { present: true, rule: out, display: formatMakingRule(out) };
    }
    return { present: true, error: 'Choose a valid making-charge rule.' };
  }

  function rawWeight(r, textKey, mgKey) {
    const raw = r[textKey];
    if (raw !== undefined && raw !== null && String(raw).trim() !== '') return parseWeightMg(raw);
    if (typeof r[mgKey] === 'number' && isFinite(r[mgKey])) return Math.round(r[mgKey]);
    return null;
  }
  function calcWeights(row) {
    const r = row || {};
    const grossMg = rawWeight(r, 'gross', 'grossMg');
    const stoneMg = rawWeight(r, 'stone', 'stoneMg');
    const errors = [];
    if (grossMg !== null && (!isFinite(grossMg) || grossMg < 0)) errors.push('Enter gross weight in grams (for example 8.420).');
    if (stoneMg !== null && (!isFinite(stoneMg) || stoneMg < 0)) errors.push('Enter stone weight in grams (for example 0.470).');
    const grossOk = grossMg !== null && isFinite(grossMg) && grossMg >= 0;
    const stoneOk = stoneMg !== null && isFinite(stoneMg) && stoneMg >= 0;
    if (!grossOk && !stoneOk) {
      if (errors.length) return { ok: false, grossMg: null, stoneMg: null, netMg: null, errors: errors };
      return { ok: true, grossMg: null, stoneMg: null, netMg: null, errors: [] };
    }
    if (!grossOk) {
      if (stoneMg !== null && isFinite(stoneMg) && stoneMg >= 0) errors.push('Enter gross weight before stone weight.');
      return { ok: false, grossMg: null, stoneMg: null, netMg: null, errors: errors };
    }
    if (stoneMg !== null && !stoneOk) {
      return { ok: false, grossMg: grossMg, stoneMg: null, netMg: null, errors: errors };
    }
    const usedStone = stoneMg === null ? 0 : stoneMg;
    const netMg = grossMg - usedStone;
    if (netMg < 0) {
      errors.push('Net weight cannot be negative: stone is heavier than gross.');
      return { ok: false, grossMg: grossMg, stoneMg: usedStone, netMg: null, errors: errors };
    }
    return { ok: true, grossMg: grossMg, stoneMg: usedStone, netMg: netMg, errors: [] };
  }

  /* ------------------------------------------------------------------------ */
  /* Batch state and row helpers.                                             */
  /* ------------------------------------------------------------------------ */

  function normalizeFieldRules(input) {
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
  function fieldOrder(rules) {
    return FIELD_KEYS.slice().sort(function (a, b) {
      const ao = rules && rules[a] ? +rules[a].order : 999;
      const bo = rules && rules[b] ? +rules[b].order : 999;
      return (ao - bo) || (FIELD_KEYS.indexOf(a) - FIELD_KEYS.indexOf(b));
    });
  }
  function makeRow(overrides, template, avoidCodes) {
    const o = isObject(overrides) ? overrides : {};
    const t = isObject(template) ? template : {};
    const copies = clampInt(o.copies !== undefined ? o.copies : (t.defaults && t.defaults.copies) || 1, 1, 99, 1);
    const designId = o.designId || t.defaultDesignId || (Forms.DESIGNS[0] && Forms.DESIGNS[0].id) || null;
    const row = {
      id: o.id || randomId('row'),
      code: o.code || generateCode(avoidCodes),
      item: trim(o.item),
      material: trim(o.material),
      purity: trim(o.purity),
      huid: trim(o.huid),
      makingMode: o.makingMode || (isObject(o.making) ? o.making.mode : 'per_gram'),
      makingValue: o.makingValue !== undefined ? String(o.makingValue) : '',
      makingBase: o.makingBase !== undefined ? String(o.makingBase) : '',
      price: o.price !== undefined ? String(o.price) : '',
      gst: o.gst !== undefined ? String(o.gst) : '',
      skuRef: o.skuRef !== undefined ? String(o.skuRef) : '',
      gross: o.gross !== undefined ? String(o.gross) : (o.grossMg !== undefined && o.grossMg !== null ? formatMg(o.grossMg).replace(/ g$/, '') : ''),
      stone: o.stone !== undefined ? String(o.stone) : (o.stoneMg !== undefined && o.stoneMg !== null ? formatMg(o.stoneMg).replace(/ g$/, '') : ''),
      copies: copies,
      designId: designId
    };
    if (isObject(o.making)) row.making = clone(o.making);
    return row;
  }
  function createBatchState(template, options) {
    if (!isObject(template)) throw new Error('Form template is required');
    const opts = isObject(options) ? options : {};
    const t = clone(template);
    const rules = normalizeFieldRules(t.fields);
    const def = t.defaults || {};
    const shopName = def.shopNameSource === 'fixed' ? String(def.fixedShopName || '') : String(opts.shopName || '');
    const state = {
      template: t,
      templateId: t.id || null,
      templateName: t.name || 'Form template',
      fields: rules,
      codeType: t.codeType || 'auto',
      shopName: shopName,
      logo: t.logo && t.logo.src ? clone(t.logo) : null,
      rows: [],
      branchId: opts.branchId || '',
      userId: opts.userId || ''
    };
    const row = makeRow({}, t);
    state.rows.push(row);
    return state;
  }
  function duplicateRow(state, rowId) {
    if (!state || !Array.isArray(state.rows)) return null;
    const idx = state.rows.findIndex(function (r) { return r.id === rowId; });
    if (idx < 0) return null;
    const src = state.rows[idx];
    const used = new Set(state.rows.map(function (r) { return r.code; }).filter(Boolean));
    const copy = clone(src);
    copy.id = randomId('row');
    copy.code = generateCode(used);
    state.rows.splice(idx + 1, 0, copy);
    return copy;
  }
  function removeRow(state, rowId) {
    if (!state || !Array.isArray(state.rows) || state.rows.length <= 1) return false;
    const before = state.rows.length;
    state.rows = state.rows.filter(function (r) { return r.id !== rowId; });
    return state.rows.length < before;
  }

  /* ------------------------------------------------------------------------ */
  /* Preview and fit filtering (reuses the Step 4 Forms.preview compiler).    */
  /* ------------------------------------------------------------------------ */

  function templateForRow(state, row, designId) {
    const base = state && isObject(state.template) ? state.template : {};
    const t = Object.assign({}, base, {
      fields: normalizeFieldRules(state && state.fields),
      defaultDesignId: designId || (row && row.designId) || base.defaultDesignId,
      codeType: (state && state.codeType) || base.codeType || 'auto',
      logo: state && state.logo ? state.logo : null,
      defaults: Object.assign({}, base.defaults || {}, {
        shopNameSource: 'fixed',
        fixedShopName: state && state.shopName !== undefined && state.shopName !== null ? String(state.shopName) : ''
      })
    });
    return t;
  }
  function rowValues(state, row, weights, make) {
    const w = weights || calcWeights(row);
    const m = make || rowMakingRule(row);
    const pricePaise = parsePaise(row && row.price);
    const priceText = pricePaise !== null && isFinite(pricePaise) && pricePaise >= 0 ? formatPaise(pricePaise) : trim(row && row.price);
    const code = trim(row && row.code) || '000000000000';
    const netText = w.netMg !== null && w.netMg !== undefined ? formatMg(w.netMg) : '';
    const grossText = w.grossMg !== null && w.grossMg !== undefined ? formatMg(w.grossMg) : '';
    return {
      shopName: state && state.shopName !== undefined && state.shopName !== null ? String(state.shopName) : '',
      item: trim(row && row.item),
      material: trim(row && row.material),
      purity: trim(row && row.purity),
      huid: trim(row && row.huid),
      grossWeight: grossText,
      netWeight: netText,
      weight: netText || grossText,
      price: priceText,
      making: m && m.display ? m.display : '',
      code: code,
      codeText: code,
      skuRef: trim(row && row.skuRef),
      gst: trim(row && row.gst)
    };
  }
  function previewRow(state, row, designId) {
    if (!state || !isObject(state.template) || !isObject(row)) return { ok: false, reason: 'Batch row is missing.' };
    const w = calcWeights(row);
    const m = rowMakingRule(row);
    const values = rowValues(state, row, w, m);
    const t = templateForRow(state, row, designId);
    return Forms.preview(t, {
      fields: {
        shopName: values.shopName,
        item: values.item,
        material: values.material,
        purity: values.purity,
        huid: values.huid,
        grossWeight: values.grossWeight,
        netWeight: values.netWeight,
        weight: values.weight,
        price: values.price,
        making: values.making,
        code: values.code,
        codeText: values.codeText,
        skuRef: values.skuRef,
        gst: values.gst
      },
      codeType: state.codeType,
      logo: state.logo || null
    });
  }
  function fitDesigns(state, row) {
    const designs = Forms.DESIGNS || [];
    const out = [];
    for (let i = 0; i < designs.length; i++) {
      const d = designs[i];
      const p = previewRow(state, row, d.id);
      if (p.ok) out.push({ id: d.id, name: d.name, number: d.number, preview: p });
    }
    return out;
  }
  function fieldValueFor(row, state, weights, make, key) {
    const w = weights || calcWeights(row);
    const m = make || rowMakingRule(row);
    switch (key) {
      case 'shopName': return trim(state && state.shopName);
      case 'item': return trim(row && row.item);
      case 'material': return trim(row && row.material);
      case 'purity': return trim(row && row.purity);
      case 'huid': return trim(row && row.huid);
      case 'grossWeight': return w.grossMg !== null && w.grossMg !== undefined ? formatMg(w.grossMg) : '';
      case 'netWeight': return w.netMg !== null && w.netMg !== undefined ? formatMg(w.netMg) : '';
      case 'weight': return w.netMg !== null && w.netMg !== undefined ? formatMg(w.netMg) : '';
      case 'stoneMg': return trim(row && row.stone);
      case 'making': return m && m.present && m.rule ? formatMakingRule(m.rule) : (m && m.present && m.error ? 'invalid' : '');
      case 'price': return trim(row && row.price);
      case 'gst': return trim(row && row.gst);
      case 'skuRef': return trim(row && row.skuRef);
      case 'codeText': return trim(row && row.code);
      case 'logo': return state && state.logo && state.logo.src ? 'logo' : '';
      default: return '';
    }
  }

  /* ------------------------------------------------------------------------ */
  /* Validation.                                                              */
  /* ------------------------------------------------------------------------ */

  function validateRow(state, row, options) {
    const opts = isObject(options) ? options : {};
    const rules = normalizeFieldRules(state && state.fields);
    const errors = [];
    const warnings = [];
    const w = calcWeights(row);
    if (!w.ok) Array.prototype.push.apply(errors, w.errors);
    const make = rowMakingRule(row);
    if (make && make.error) errors.push(make.error);
    const pricePaise = parsePaise(row && row.price);
    if (trim(row && row.price) !== '' && (pricePaise === null || !isFinite(pricePaise) || pricePaise < 0)) errors.push('Enter a valid price.');
    const copies = Math.trunc(+((row && row.copies) !== undefined ? row.copies : 1));
    if (!isFinite(copies) || copies < 1 || copies > 99) errors.push('Copies must be between 1 and 99.');
    for (let i = 0; i < FIELD_KEYS.length; i++) {
      const key = FIELD_KEYS[i];
      const rule = rules[key];
      if (!rule || !rule.required) continue;
      const val = fieldValueFor(row, state, w, make, key);
      if (val === '') errors.push('Required field "' + (FIELD_LABELS[key] || key) + '" is empty.');
    }
    const huid = trim(row && row.huid);
    if (huid && !/^[A-Za-z0-9]{6}$/.test(huid)) warnings.push('HUID should be 6 letters or digits.');
    const code = trim(row && row.code);
    if (code) {
      if (!isValidCode(code)) errors.push('Piece code must be a valid 12-digit Luhn code.');
      if (opts.usedCodes && opts.usedCodes.has(code)) errors.push('Piece code ' + code + ' is already in this batch.');
      if (opts.existingCodes && opts.existingCodes.has(code)) errors.push('Piece code ' + code + ' already exists.');
      if (opts.usedCodes) opts.usedCodes.add(code);
    }
    const p = previewRow(state, row);
    if (!errors.length) {
      const expectedDesign = (row && row.designId) || (state && state.template && state.template.defaultDesignId);
      if (!p.ok) {
        errors.push(p.reason || 'Selected design does not fit this row.');
      } else if (expectedDesign && p.designId !== expectedDesign) {
        errors.push('Selected design does not fit this row.');
      }
    }
    return {
      rowId: row && row.id,
      code: code,
      ok: errors.length === 0,
      errors: errors,
      warnings: warnings,
      weights: w,
      making: make,
      preview: p,
      pricePaise: pricePaise
    };
  }
  function validateBatch(state, options) {
    const opts = isObject(options) ? options : {};
    const errors = [];
    const warnings = [];
    if (!state || !isObject(state.template)) return { ok: false, errors: ['Form template is required.'], warnings: [], rows: [] };
    if (!Array.isArray(state.rows) || !state.rows.length) return { ok: false, errors: ['Add at least one piece row.'], warnings: [], rows: [] };
    if (Forms.CODE_TYPES.indexOf(state.codeType || 'auto') < 0) errors.push('Choose a valid code type.');
    const usedCodes = new Set();
    const existing = opts.existingCodes instanceof Set ? opts.existingCodes : null;
    const rows = state.rows.map(function (row) {
      const res = validateRow(state, row, { usedCodes: usedCodes, existingCodes: existing });
      res.errors.forEach(function (e) { errors.push(e); });
      res.warnings.forEach(function (msg) { warnings.push(msg); });
      return res;
    });
    return { ok: errors.length === 0, errors: errors, warnings: warnings, rows: rows };
  }

  /* ------------------------------------------------------------------------ */
  /* Piece/event construction.                                                */
  /* ------------------------------------------------------------------------ */

  function pieceFields(state, row, result, logoHash) {
    const f = {};
    const put = function (key, value) { if (value !== undefined && value !== null && value !== '') f[key] = value; };
    put('item', trim(row.item));
    put('material', trim(row.material));
    put('purity', trim(row.purity));
    put('huid', trim(row.huid));
    if (result.weights && result.weights.netMg !== null && result.weights.netMg !== undefined) {
      f.grossMg = result.weights.grossMg;
      f.stoneMg = result.weights.stoneMg;
      f.netMg = result.weights.netMg;
    }
    if (result.making && result.making.present && result.making.rule) {
      const rule = clone(result.making.rule);
      const amount = makingAmountPaise(rule, { netMg: result.weights ? result.weights.netMg : null });
      if (amount !== null) rule.calculatedPaise = amount;
      f.making = rule;
    }
    if (result.pricePaise !== null && isFinite(result.pricePaise) && result.pricePaise >= 0) f.pricePaise = result.pricePaise;
    put('gst', trim(row.gst));
    put('skuRef', trim(row.skuRef));
    put('shopName', trim(state.shopName));
    if (logoHash) f.logoHash = logoHash;
    return f;
  }
  function cloneStateForBuild(state) {
    return {
      template: clone(state.template),
      fields: normalizeFieldRules(state.fields),
      codeType: state.codeType || 'auto',
      shopName: state.shopName === undefined || state.shopName === null ? '' : String(state.shopName),
      logo: state.logo ? clone(state.logo) : null,
      rows: (state.rows || []).map(function (r) { return clone(r); }),
      branchId: state.branchId || '',
      userId: state.userId || ''
    };
  }
  function buildBatch(state, options) {
    const opts = isObject(options) ? options : {};
    if (!state || !isObject(state.template)) return { ok: false, errors: ['Form template is required.'], pieces: [], events: [] };
    const existingCodes = opts.existingCodes instanceof Set ? opts.existingCodes : new Set();
    const work = cloneStateForBuild(state);
    const validation = validateBatch(work, { existingCodes: existingCodes });
    if (!validation.ok) return { ok: false, errors: validation.errors, warnings: validation.warnings, rows: validation.rows, pieces: [], events: [] };
    const now = opts.now !== undefined ? +opts.now : Date.now();
    const batchId = opts.batchId || state.batchId || randomId('batch');
    const userId = opts.userId !== undefined ? String(opts.userId) : (work.userId || '');
    const deviceId = opts.deviceId || state.deviceId || 'local-device';
    const branchId = opts.branchId !== undefined ? String(opts.branchId) : (work.branchId || '');
    const logo = work.logo && work.logo.src ? work.logo : null;
    const logoHash = logo ? (logo.hash || hashString(logo.src)) : null;
    const used = new Set(existingCodes);
    work.rows.forEach(function (r) { if (r.code) used.add(r.code); });
    const pieces = [];
    const events = [];
    validation.rows.forEach(function (res, idx) {
      const row = work.rows[idx];
      let code = trim(row.code);
      if (!code) {
        code = generateCode(used);
        used.add(code);
        row.code = code;
      }
      const p = previewRow(work, row);
      const kind = p.ok && p.codeUsed === 'qr' ? 'qr' : 'barcode';
      const copies = clampInt(row.copies, 1, 99, 1);
      const piece = {
        code: code,
        branchId: branchId,
        batchId: batchId,
        status: 'Draft',
        version: 1,
        syncPending: false,
        fields: pieceFields(work, row, res, logoHash),
        template: {
          id: work.template.id || null,
          version: work.template.version || 1,
          designId: row.designId,
          wMm: work.template.size && work.template.size.wMm,
          hMm: work.template.size && work.template.size.hMm,
          codeKind: kind,
          codeType: work.codeType || 'auto'
        },
        copies: copies,
        print: { status: 'not_printed' },
        createdAt: now,
        createdBy: userId,
        updatedAt: now
      };
      if (work.template.size && work.template.size.printAreas) piece.template.printAreaVersion = 1;
      const seq = 1;
      const event = {
        id: code + ':' + seq,
        code: code,
        branchId: branchId,
        seq: seq,
        type: 'created',
        from: null,
        to: 'Draft',
        at: now,
        by: userId,
        deviceId: deviceId,
        requestId: batchId + ':' + code + ':created',
        syncPending: false,
        meta: { batchId: batchId, designId: row.designId, copies: copies, templateId: work.template.id || null }
      };
      pieces.push(piece);
      events.push(event);
    });
    const branding = logo ? {
      hash: logoHash,
      src: logo.src,
      aspect: logo.aspect || 1,
      w: logo.w || null,
      h: logo.h || null,
      createdAt: now
    } : null;
    const batchMeta = {
      batchId: batchId,
      templateId: work.template.id || null,
      templateName: work.template.name || '',
      templateVersion: work.template.version || 1,
      size: clone(work.template.size || {}),
      fields: clone(work.fields),
      codeType: work.codeType || 'auto',
      shopName: work.shopName || '',
      logoHash: logoHash,
      createdAt: now,
      createdBy: userId,
      codes: pieces.map(function (p) { return p.code; })
    };
    return {
      ok: true, batchId: batchId, pieces: pieces, events: events,
      branding: branding, meta: batchMeta, errors: [], warnings: validation.warnings
    };
  }

  /* ------------------------------------------------------------------------ */
  /* Hash and IndexedDB persistence (mexigo_labels_v1 only).                  */
  /* ------------------------------------------------------------------------ */

  function hashString(str) {
    const s = String(str == null ? '' : str);
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619) >>> 0;
    }
    return 'logo-' + h.toString(36);
  }

  function idbFactory(options) {
    const opts = isObject(options) ? options : {};
    if (opts.indexedDB) return opts.indexedDB;
    if (opts.idb) return opts.idb;
    try {
      if (typeof indexedDB !== 'undefined' && indexedDB) return indexedDB;
      if (typeof globalThis !== 'undefined' && globalThis.indexedDB) return globalThis.indexedDB;
    } catch (e) {}
    return null;
  }
  function openDB(options) {
    return new Promise(function (resolve, reject) {
      const factory = idbFactory(options);
      if (!factory || typeof factory.open !== 'function') {
        reject(new Error('IndexedDB is not available on this device.'));
        return;
      }
      let req;
      try { req = factory.open(DB_NAME, DB_VERSION); } catch (e) { reject(e); return; }
      req.onupgradeneeded = function () {
        const db = req.result;
        function store(name, keyPath, indexes) {
          if (db.objectStoreNames && typeof db.objectStoreNames.contains === 'function' && db.objectStoreNames.contains(name)) {
            return db.transaction ? null : null;
          }
          let st;
          try { st = db.createObjectStore(name, { keyPath: keyPath }); } catch (e) { return; }
          (indexes || []).forEach(function (idx) {
            try { st.createIndex(idx[0], idx[1], idx[2] || {}); } catch (e) {}
          });
          return st;
        }
        store(STORES.pieces, 'code', [
          ['status', 'status', { unique: false }],
          ['material', 'fields.material', { unique: false }],
          ['updatedAt', 'updatedAt', { unique: false }],
          ['batchId', 'batchId', { unique: false }],
          ['syncPending', 'syncPending', { unique: false }]
        ]);
        store(STORES.events, 'id', [
          ['byCode', 'code', { unique: false }],
          ['byTime', 'at', { unique: false }],
          ['byType', 'type', { unique: false }]
        ]);
        store(STORES.outbox, 'requestId', [['state', 'state', { unique: false }]]);
        store(STORES.conflicts, 'id', [['code', 'code', { unique: false }]]);
        store(STORES.templates, 'id', []);
        store(STORES.meta, 'key', []);
        store(STORES.pendingBills, 'billId', []);
        store(STORES.branding, 'hash', []);
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('Could not open local Drafts.')); };
      req.onblocked = function () { reject(new Error('Local Drafts database is blocked.')); };
    });
  }
  function reqPromise(req) {
    return new Promise(function (resolve, reject) {
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('IndexedDB request failed.')); };
    });
  }
  function txDone(tx) {
    return new Promise(function (resolve, reject) {
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error || new Error('IndexedDB transaction failed.')); };
      tx.onabort = function () { reject(tx.error || new Error('IndexedDB transaction aborted.')); };
    });
  }
  function getAll(name, options) {
    return openDB(options).then(function (db) {
      return new Promise(function (resolve, reject) {
        let tx, req;
        try {
          tx = db.transaction([name], 'readonly');
          req = tx.objectStore(name).getAll();
        } catch (e) { try { db.close(); } catch (x) {} reject(e); return; }
        req.onsuccess = function () {
          const result = req.result || [];
          try { db.close(); } catch (e) {}
          resolve(result);
        };
        req.onerror = function () {
          const err = req.error || new Error('IndexedDB read failed.');
          try { db.close(); } catch (e) {}
          reject(err);
        };
      });
    });
  }
  function getOne(name, key, options) {
    return openDB(options).then(function (db) {
      return new Promise(function (resolve, reject) {
        let tx, req;
        try {
          tx = db.transaction([name], 'readonly');
          req = tx.objectStore(name).get(key);
        } catch (e) { try { db.close(); } catch (x) {} reject(e); return; }
        req.onsuccess = function () {
          const result = req.result;
          try { db.close(); } catch (e) {}
          resolve(result || null);
        };
        req.onerror = function () {
          const err = req.error || new Error('IndexedDB read failed.');
          try { db.close(); } catch (e) {}
          reject(err);
        };
      });
    });
  }

  async function saveBatch(state, options) {
    const opts = isObject(options) ? options : {};
    if (!state || !isObject(state.template)) return { ok: false, errors: ['Form template is required.'], pieces: [], events: [] };
    let existing = [];
    try {
      existing = await getAll(STORES.pieces, opts);
    } catch (e) {
      return { ok: false, errors: [e && e.message ? e.message : String(e)], pieces: [], events: [] };
    }
    const existingCodes = new Set(existing.map(function (p) { return p.code; }));
    const built = buildBatch(state, Object.assign({}, opts, { existingCodes: existingCodes }));
    if (!built.ok) return built;
    let db;
    try {
      db = await openDB(opts);
      const names = [STORES.pieces, STORES.events, STORES.meta];
      if (built.branding) names.push(STORES.branding);
      const tx = db.transaction(names, 'readwrite');
      const done = txDone(tx);
      try {
        built.pieces.forEach(function (p) { tx.objectStore(STORES.pieces).add(p); });
        built.events.forEach(function (ev) { tx.objectStore(STORES.events).add(ev); });
        tx.objectStore(STORES.meta).put({ key: 'batch:' + built.batchId, value: built.meta });
        if (built.branding) tx.objectStore(STORES.branding).put(built.branding);
      } catch (e) {
        try { tx.abort(); } catch (x) {}
        try { db.close(); } catch (x) {}
        return { ok: false, errors: [e && e.message ? e.message : String(e)], pieces: [], events: [] };
      }
      await done;
      try { db.close(); } catch (e) {}
      return {
        ok: true, batchId: built.batchId, pieces: built.pieces, events: built.events,
        branding: built.branding, meta: built.meta, warnings: built.warnings || []
      };
    } catch (e) {
      try { if (db) db.close(); } catch (x) {}
      return { ok: false, errors: [e && e.message ? e.message : String(e)], pieces: [], events: [] };
    }
  }

  async function listPieces(options) {
    const opts = isObject(options) ? options : {};
    let list = await getAll(STORES.pieces, opts);
    if (opts.status) list = list.filter(function (p) { return p.status === opts.status; });
    if (opts.batchId) list = list.filter(function (p) { return p.batchId === opts.batchId; });
    if (opts.code) list = list.filter(function (p) { return p.code === opts.code; });
    return list.sort(function (a, b) {
      return ((b.createdAt || 0) - (a.createdAt || 0)) || String(a.code).localeCompare(String(b.code));
    });
  }
  function listDrafts(options) {
    return listPieces(Object.assign({}, options || {}, { status: 'Draft' }));
  }
  function getPiece(code, options) {
    return getOne(STORES.pieces, String(code), options);
  }
  async function listEvents(code, options) {
    let list = await getAll(STORES.events, options);
    if (code) list = list.filter(function (ev) { return ev.code === String(code); });
    return list.sort(function (a, b) { return ((a.at || 0) - (b.at || 0)) || ((a.seq || 0) - (b.seq || 0)); });
  }
  function getBranding(hash, options) {
    return hash ? getOne(STORES.branding, String(hash), options) : Promise.resolve(null);
  }
  async function listBatchMeta(options) {
    const list = await getAll(STORES.meta, options);
    return list.filter(function (m) { return m && typeof m.key === 'string' && m.key.indexOf('batch:') === 0; })
      .map(function (m) { return m.value; })
      .sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
  }
  function countStatuses(list) {
    const out = { Draft: 0, Active: 0, Sold: 0, Returned: 0, Void: 0, total: 0 };
    (list || []).forEach(function (p) {
      const st = p && p.status;
      if (out[st] !== undefined) out[st]++;
      out.total++;
    });
    return out;
  }
  function activeCounts(list) {
    const c = countStatuses(list);
    return {
      draft: c.Draft,
      active: c.Active,
      sold: c.Sold,
      returned: c.Returned,
      voided: c.Void,
      activeInventory: c.Active,
      total: c.total
    };
  }
  function groupBatches(pieces) {
    const map = new Map();
    (pieces || []).slice().sort(function (a, b) {
      return ((b.createdAt || 0) - (a.createdAt || 0)) || String(a.code).localeCompare(String(b.code));
    }).forEach(function (p) {
      const key = p.batchId || 'batch-unknown';
      if (!map.has(key)) map.set(key, { batchId: key, createdAt: p.createdAt || 0, pieces: [], codes: [] });
      const b = map.get(key);
      b.pieces.push(p);
      b.codes.push(p.code);
    });
    return Array.from(map.values()).sort(function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); });
  }
  function previewSavedPiece(piece, template, options) {
    if (!isObject(piece) || !isObject(template)) return { ok: false, reason: 'Preview is not available for this saved draft.' };
    const opts = isObject(options) ? options : {};
    const f = piece.fields || {};
    const fields = {
      shopName: f.shopName || '',
      item: f.item || '',
      material: f.material || '',
      purity: f.purity || '',
      huid: f.huid || '',
      grossWeight: f.grossMg !== undefined && f.grossMg !== null ? formatMg(f.grossMg) : '',
      netWeight: f.netMg !== undefined && f.netMg !== null ? formatMg(f.netMg) : '',
      weight: f.netMg !== undefined && f.netMg !== null ? formatMg(f.netMg) : (f.grossMg !== undefined && f.grossMg !== null ? formatMg(f.grossMg) : ''),
      price: f.pricePaise !== undefined && f.pricePaise !== null ? formatPaise(f.pricePaise) : '',
      making: f.making ? formatMakingRule(f.making) : '',
      code: piece.code,
      codeText: piece.code,
      gst: f.gst || '',
      skuRef: f.skuRef || ''
    };
    const t = clone(template);
    if (piece.template && piece.template.designId) t.defaultDesignId = piece.template.designId;
    if (piece.template && piece.template.codeType) t.codeType = piece.template.codeType;
    const p = Forms.preview(t, { fields: fields, codeType: t.codeType || 'auto', logo: opts.logo || null });
    if (p.ok) return p;
    // Saved pieces may use batch-only field rules; relax to the fields present in the snapshot.
    const relaxed = clone(t);
    relaxed.fields = normalizeFieldRules(relaxed.fields);
    Object.keys(relaxed.fields).forEach(function (k) {
      const has = Object.prototype.hasOwnProperty.call(f, k) || (k === 'grossWeight' && f.grossMg !== undefined) ||
        (k === 'netWeight' && f.netMg !== undefined) || (k === 'weight' && f.netMg !== undefined) ||
        (k === 'price' && f.pricePaise !== undefined) || (k === 'making' && f.making) ||
        (k === 'logo' && !!f.logoHash);
      relaxed.fields[k] = { used: !!has, required: false, order: relaxed.fields[k].order };
    });
    return Forms.preview(relaxed, { fields: fields, codeType: t.codeType || 'auto', logo: opts.logo || null });
  }

  /* ------------------------------------------------------------------------ */
  /* Step 6: print metadata, printable-area geometry and append-only events.  */
  /* ------------------------------------------------------------------------ */

  const PRINT_WIDTH_OVERRIDES = Object.freeze({ '100x15': 58, '92x12': 50 });

  function roundMm(v) {
    return Math.round((+v || 0) * 1000) / 1000;
  }

  function printGeometry(input) {
    const src = isObject(input) ? input : {};
    const t = isObject(src.template) ? src.template : src;
    const w = +(t.wMm !== undefined ? t.wMm : t.w);
    const h = +(t.hMm !== undefined ? t.hMm : t.h);
    if (!(w > 0) || !(h > 0) || !isFinite(w) || !isFinite(h)) {
      return { w: w > 0 ? w : 0, h: h > 0 ? h : 0, printW: 0, fold: 0, tail: 0, valid: false };
    }
    const key = w + 'x' + h;
    let total = PRINT_WIDTH_OVERRIDES[key];
    if (total === undefined) {
      const pw = w >= 90 ? 55 : w >= 62 ? 38 : Math.round(w * 0.6 * 10) / 10;
      total = Math.min(w, pw);
    }
    total = Math.max(Math.min(2, w), Math.min(w, total));
    return {
      w: roundMm(w), h: roundMm(h),
      printW: roundMm(total), fold: roundMm(total / 2),
      tail: roundMm(Math.max(0, w - total)), valid: true
    };
  }

  function printCopies(input) {
    const v = isObject(input) ? input.copies : input;
    return clampInt(v, 1, 99, 1);
  }

  function printStateOf(input) {
    if (isObject(input) && isObject(input.print)) return input.print;
    return isObject(input) ? input : {};
  }

  function isPiecePrinted(piece) {
    const p = printStateOf(piece);
    return p.status === 'printed' || (+p.count || 0) > 0 || !!p.lastPrintedAt;
  }

  function printStatusText(piece) {
    const p = printStateOf(piece);
    const status = p.status || 'not_printed';
    if (status === 'printed') {
      const count = Math.max(1, Math.trunc(+p.count || 0) || 1);
      const label = (p.lastAction === 'reprinted' || p.lastResult === 'reprinted' || p.reprinted) ? 'Reprinted' : 'Printed';
      return label + ' ' + count + ' cop' + (count === 1 ? 'y' : 'ies');
    }
    if (status === 'failed') return p.lastAttempt === 'cancelled' ? 'Print cancelled' : 'Print failed';
    return 'Not printed';
  }

  function printJobMeta(input, options) {
    const opts = isObject(options) ? options : {};
    const list = (Array.isArray(input) ? input : (isObject(input) ? [input] : [])).filter(isObject);
    const first = list[0] || {};
    const firstGeo = printGeometry(first);
    const codes = [];
    const batchIds = [];
    list.forEach(function (p) {
      const c = String(p.code || '');
      if (c && codes.indexOf(c) < 0) codes.push(c);
      const b = String(p.batchId || '');
      if (b && batchIds.indexOf(b) < 0) batchIds.push(b);
    });
    const pieces = list.map(function (p) {
      const g = printGeometry(p);
      return {
        code: String(p.code || ''),
        batchId: String(p.batchId || ''),
        copies: printCopies(p),
        w: g.w, h: g.h, printW: g.printW
      };
    });
    const firstCode = String(first.code || codes[0] || '');
    const meta = {
      kind: 'label-piece',
      code: firstCode,
      pieceCode: firstCode,
      batchId: String(first.batchId || batchIds[0] || ''),
      batchIds: batchIds,
      codes: codes,
      pieces: pieces,
      w: opts.w !== undefined ? +opts.w : firstGeo.w,
      h: opts.h !== undefined ? +opts.h : firstGeo.h,
      printW: opts.printW !== undefined ? +opts.printW : firstGeo.printW,
      copies: opts.copies !== undefined ? clampInt(opts.copies, 1, 99, 1)
        : (pieces.length === 1 ? pieces[0].copies : pieces.reduce(function (n, p) { return n + p.copies; }, 0)),
      lang: opts.lang ? String(opts.lang) : ''
    };
    if (opts.label) meta.label = String(opts.label);
    return meta;
  }

  async function recordPrintResult(code, result, options) {
    const opts = isObject(options) ? options : {};
    const res = isObject(result) ? result : {};
    let pieceCode = trim(code);
    if (!pieceCode && res.job && isObject(res.job.meta)) {
      pieceCode = trim(res.job.meta.code || res.job.meta.pieceCode);
    }
    if (!pieceCode) return { ok: false, errors: ['Piece code is required.'], piece: null, event: null };
    let db;
    try { db = await openDB(opts); }
    catch (e) { return { ok: false, errors: [e && e.message ? e.message : String(e)], piece: null, event: null }; }
    return new Promise(function (resolve) {
      let settled = false;
      let outcome = null;
      function finish(v) {
        if (settled) return;
        settled = true;
        try { db.close(); } catch (e) {}
        resolve(v);
      }
      function fail(err) {
        const msg = err && err.message ? err.message : String(err || 'Could not save print status.');
        finish({ ok: false, errors: [msg], piece: null, event: null });
      }
      let tx;
      try { tx = db.transaction([STORES.pieces, STORES.events], 'readwrite'); }
      catch (e) { fail(e); return; }
      tx.oncomplete = function () {
        finish(outcome || { ok: false, errors: ['Could not save print status.'], piece: null, event: null });
      };
      tx.onerror = function () { fail(tx.error || new Error('Could not save print status.')); };
      tx.onabort = function () { fail(tx.error || new Error('Could not save print status.')); };
      let pieces, events, pieceReq;
      try {
        pieces = tx.objectStore(STORES.pieces);
        events = tx.objectStore(STORES.events);
        pieceReq = pieces.get(pieceCode);
      } catch (e) { fail(e); return; }
      pieceReq.onerror = function () { fail(pieceReq.error || new Error('Could not read Draft.')); };
      pieceReq.onsuccess = function () {
        const piece = pieceReq.result;
        if (!piece) {
          outcome = { ok: false, errors: ['Draft not found.'], piece: null, event: null };
          return;
        }
        let evReq;
        try { evReq = events.getAll(); }
        catch (e) { fail(e); return; }
        evReq.onerror = function () { fail(evReq.error || new Error('Could not read print events.')); };
        evReq.onsuccess = function () {
          try {
            const all = evReq.result || [];
            const job = isObject(res.job) ? res.job : {};
            const jm = isObject(job.meta) ? job.meta : {};
            const at = opts.at !== undefined ? +opts.at : (res.at !== undefined ? +res.at : Date.now());
            const jobId = String(res.jobId || opts.jobId || job.id || '');
            const copies = clampInt(
              res.copies !== undefined ? res.copies : (job.copies !== undefined ? job.copies : piece.copies),
              1, 99, printCopies(piece)
            );
            const success = res.ok === true;
            const cancelled = !success && (res.cancelled === true || /cancel/i.test(String(res.error || opts.error || '')));
            const reprint = success && (isPiecePrinted(piece) || res.reprint === true || opts.reprint === true);
            const type = success ? (reprint ? 'reprinted' : 'printed') : 'print_failed';
            const prev = isObject(piece.print) ? Object.assign({}, piece.print) : { status: 'not_printed' };
            const prevCount = Math.max(0, Math.trunc(+prev.count || 0));
            let requestId = trim(res.requestId || opts.requestId || '');
            if (!requestId && jobId) requestId = pieceCode + ':' + jobId + ':' + (success ? 'ok' : (cancelled ? 'cancelled' : 'fail'));
            if (!requestId) requestId = pieceCode + ':' + type + ':' + at + ':' + (jobId || 'local');
            const existing = all.find(function (ev) { return ev && ev.requestId === requestId; });
            if (existing) {
              outcome = {
                ok: true, duplicate: true, piece: piece, event: existing,
                type: existing.type, print: piece.print || prev, copies: copies
              };
              return;
            }
            let maxSeq = 0;
            all.forEach(function (ev) {
              if (ev && ev.code === pieceCode && (+ev.seq || 0) > maxSeq) maxSeq = +ev.seq;
            });
            const seq = maxSeq + 1;
            let newPrint;
            if (success) {
              newPrint = Object.assign({}, prev, {
                status: 'printed',
                count: prevCount + copies,
                lastAt: at,
                lastPrintedAt: at,
                lastAction: type,
                lastResult: type,
                lastJobId: jobId,
                lastError: ''
              });
              delete newPrint.lastAttempt;
            } else {
              newPrint = Object.assign({}, prev, {
                status: 'failed',
                count: prevCount,
                lastAt: at,
                lastAttempt: cancelled ? 'cancelled' : 'failed',
                lastAction: 'failed',
                lastResult: 'failed',
                lastJobId: jobId,
                lastError: cancelled ? 'Cancelled' : String(res.error || opts.error || 'Print failed')
              });
              if (prev.lastPrintedAt) newPrint.lastPrintedAt = prev.lastPrintedAt;
            }
            const event = {
              id: pieceCode + ':' + seq,
              code: pieceCode,
              branchId: piece.branchId || '',
              seq: seq,
              type: type,
              from: piece.status,
              to: piece.status,
              at: at,
              by: String(opts.userId !== undefined ? opts.userId : (res.userId || piece.createdBy || '')),
              deviceId: String(opts.deviceId || res.deviceId || 'local-device'),
              requestId: requestId,
              syncPending: false,
              meta: {
                jobId: jobId,
                pieceCode: pieceCode,
                batchId: String(opts.batchId || jm.batchId || piece.batchId || ''),
                copies: copies,
                w: opts.w !== undefined ? +opts.w : (jm.w !== undefined ? +jm.w : printGeometry(piece).w),
                h: opts.h !== undefined ? +opts.h : (jm.h !== undefined ? +jm.h : printGeometry(piece).h),
                printW: opts.printW !== undefined ? +opts.printW : (jm.printW !== undefined ? +jm.printW : printGeometry(piece).printW),
                lang: String(opts.lang || jm.lang || ''),
                cancelled: cancelled,
                error: cancelled ? 'Cancelled' : (success ? '' : String(res.error || opts.error || 'Print failed')),
                previousPrintStatus: prev.status || 'not_printed',
                printStatus: newPrint.status,
                reprint: reprint,
                lifecycleStatus: piece.status
              }
            };
            const updatedPiece = Object.assign({}, piece, { print: newPrint });
            pieces.put(updatedPiece);
            events.add(event);
            outcome = {
              ok: true, duplicate: false, piece: updatedPiece, event: event,
              type: type, print: newPrint, copies: copies
            };
          } catch (e) {
            try { tx.abort(); } catch (x) {}
            fail(e);
          }
        };
      };
    });
  }

  /* ------------------------------------------------------------------------ */
  /* Step 7: Label Inventory queries, counts, analysis and local lifecycle.    */
  /* Only mexigo_labels_v1 is read or changed. Pieces/events are never deleted.*/
  /* ------------------------------------------------------------------------ */

  function toTime(v) {
    if (typeof v === 'number' && isFinite(v)) return v;
    if (v instanceof Date && isFinite(v.getTime())) return v.getTime();
    if (typeof v === 'string' && v) {
      const n = +v;
      if (isFinite(n)) return n;
      const t = Date.parse(v);
      if (isFinite(t)) return t;
    }
    return 0;
  }

  function dateBound(v, endOfDay) {
    if (v === undefined || v === null || v === '') return null;
    if (typeof v === 'number' && isFinite(v)) return v;
    const s = trim(v);
    if (!s) return null;
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (m) {
      const d = new Date(+m[1], +m[2] - 1, +m[3], endOfDay ? 23 : 0, endOfDay ? 59 : 0, endOfDay ? 59 : 0, endOfDay ? 999 : 0);
      return isFinite(d.getTime()) ? d.getTime() : null;
    }
    const t = toTime(s);
    return t || null;
  }

  function pieceSearchText(p) {
    const f = isObject(p) && isObject(p.fields) ? p.fields : {};
    return [p && p.code, f.item, f.huid, f.skuRef, f.material, f.purity, p && p.batchId]
      .filter(function (x) { return x !== undefined && x !== null && x !== ''; })
      .join(' ').toLowerCase();
  }

  function queryInventory(pieces, options) {
    const opts = isObject(options) ? options : {};
    const q = trim(opts.query !== undefined ? opts.query : opts.q).toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const status = trim(opts.status) || 'all';
    const material = trim(opts.material).toLowerCase();
    const purity = trim(opts.purity).toLowerCase();
    const batchId = trim(opts.batchId !== undefined ? opts.batchId : opts.batch);
    const from = dateBound(opts.from, false);
    const to = dateBound(opts.to, true);
    const availableOnly = !!opts.availableOnly;
    let out = (Array.isArray(pieces) ? pieces : []).filter(function (p) {
      if (!isObject(p)) return false;
      if (status && status !== 'all' && status !== 'All') {
        if (status === 'pending' || status === 'Sync pending') {
          if (!p.syncPending) return false;
        } else if (status === 'conflict' || status === 'Conflict') {
          if (!p.conflict) return false;
        } else if (p.status !== status) return false;
      }
      if (availableOnly && (p.conflict || p.status !== 'Active')) return false;
      const f = isObject(p.fields) ? p.fields : {};
      if (material && trim(f.material).toLowerCase() !== material) return false;
      if (purity && trim(f.purity).toLowerCase().indexOf(purity) < 0) return false;
      if (batchId && trim(p.batchId) !== batchId) return false;
      if (from !== null || to !== null) {
        const ts = toTime(p.createdAt);
        if (from !== null && ts < from) return false;
        if (to !== null && ts > to) return false;
      }
      if (tokens.length) {
        const hay = pieceSearchText(p);
        for (let i = 0; i < tokens.length; i++) if (hay.indexOf(tokens[i]) < 0) return false;
      }
      return true;
    });
    const sort = trim(opts.sort) || 'newest';
    const byCode = function (a, b) { return String(a.code || '').localeCompare(String(b.code || '')); };
    const byItem = function (a, b) {
      const ai = a.fields && a.fields.item ? String(a.fields.item) : '';
      const bi = b.fields && b.fields.item ? String(b.fields.item) : '';
      return ai.localeCompare(bi) || byCode(a, b);
    };
    const sorters = {
      newest: function (a, b) { return (toTime(b.createdAt) - toTime(a.createdAt)) || byCode(a, b); },
      oldest: function (a, b) { return (toTime(a.createdAt) - toTime(b.createdAt)) || byCode(a, b); },
      updated: function (a, b) { return (toTime(b.updatedAt) - toTime(a.updatedAt)) || byCode(a, b); },
      code: byCode,
      item: byItem
    };
    out.sort(sorters[sort] || sorters.newest);
    const total = out.length;
    const offset = Math.max(0, Math.trunc(+opts.offset || 0));
    const limit = opts.limit === undefined || opts.limit === null ? total : Math.max(0, Math.trunc(+opts.limit));
    const items = out.slice(offset, offset + limit);
    return { items: items, total: total, offset: offset, limit: limit, hasMore: offset + items.length < total };
  }

  function inventoryCounts(list) {
    const out = {
      Draft: 0, Active: 0, Sold: 0, Returned: 0, Void: 0, total: 0,
      draft: 0, active: 0, sold: 0, returned: 0, voided: 0,
      countedActive: 0, activeInventory: 0, pending: 0, pendingActive: 0,
      conflict: 0, conflicts: 0, conflictActive: 0
    };
    (Array.isArray(list) ? list : []).forEach(function (p) {
      if (!isObject(p)) return;
      out.total++;
      const st = p.status;
      if (out[st] !== undefined) out[st]++;
      if (p.syncPending) out.pending++;
      if (p.conflict) {
        out.conflict++;
        out.conflicts++;
        if (st === 'Active') out.conflictActive++;
      } else if (st === 'Active') {
        out.countedActive++;
        out.activeInventory++;
        if (p.syncPending) out.pendingActive++;
      }
    });
    out.draft = out.Draft;
    out.active = out.Active;
    out.sold = out.Sold;
    out.returned = out.Returned;
    out.voided = out.Void;
    return out;
  }

  function addBucket(map, key, count, grossMg, stoneMg, netMg) {
    const k = key || 'Unspecified';
    let b = map.get(k);
    if (!b) { b = { count: 0, grossMg: 0, stoneMg: 0, netMg: 0 }; map.set(k, b); }
    b.count += count;
    b.grossMg += grossMg;
    b.stoneMg += stoneMg;
    b.netMg += netMg;
  }

  function inventoryAnalysis(list) {
    const byStatusMap = new Map();
    STATUS_VALUES.forEach(function (s) { byStatusMap.set(s, { count: 0, grossMg: 0, stoneMg: 0, netMg: 0 }); });
    const totals = { count: 0, grossMg: 0, stoneMg: 0, netMg: 0 };
    const materialMap = new Map(), purityMap = new Map(), batchMap = new Map();
    const making = { per_gram: 0, percent: 0, fixed: 0, missing: 0 };
    const voidReasons = new Map(), returnedReasons = new Map();
    let printFailures = 0, pending = 0, conflicts = 0;
    (Array.isArray(list) ? list : []).forEach(function (p) {
      if (!isObject(p)) return;
      const f = isObject(p.fields) ? p.fields : {};
      const gross = Math.max(0, Math.trunc(+f.grossMg || 0));
      const stone = Math.max(0, Math.trunc(+f.stoneMg || 0));
      const net = Math.max(0, Math.trunc(+f.netMg || 0));
      const st = STATUS_VALUES.indexOf(p.status) >= 0 ? p.status : 'Other';
      if (!byStatusMap.has(st)) byStatusMap.set(st, { count: 0, grossMg: 0, stoneMg: 0, netMg: 0 });
      addBucket(byStatusMap, st, 1, gross, stone, net);
      // Active-only totals exclude unresolved conflicts but include Sync pending Active.
      if (D.isCountedActive(p)) {
        totals.count++; totals.grossMg += gross; totals.stoneMg += stone; totals.netMg += net;
        addBucket(materialMap, f.material || 'Unspecified', 1, gross, stone, net);
        addBucket(purityMap, f.purity || 'Unspecified', 1, gross, stone, net);
        addBucket(batchMap, p.batchId || 'Unbatched', 1, gross, stone, net);
        const mode = f.making && f.making.mode;
        if (mode === 'per_gram' || mode === 'percent' || mode === 'fixed') making[mode]++;
        else making.missing++;
      }
      if (p.print && p.print.status === 'failed') printFailures++;
      if (p.syncPending) pending++;
      if (p.conflict) conflicts++;
      if (p.status === 'Void' && p.voided && p.voided.reason) {
        const r = String(p.voided.reason);
        voidReasons.set(r, (voidReasons.get(r) || 0) + 1);
      }
      if (p.status === 'Returned' && p.returned && p.returned.reason) {
        const r = String(p.returned.reason);
        returnedReasons.set(r, (returnedReasons.get(r) || 0) + 1);
      }
    });
    return {
      totals: totals,
      byStatus: Object.fromEntries(byStatusMap),
      byMaterial: Object.fromEntries(materialMap),
      byPurity: Object.fromEntries(purityMap),
      byBatch: Object.fromEntries(batchMap),
      making: making,
      voidReasons: Object.fromEntries(voidReasons),
      returnedReasons: Object.fromEntries(returnedReasons),
      printFailures: printFailures,
      pending: pending,
      conflicts: conflicts
    };
  }

  function listOutbox(options) {
    return getAll(STORES.outbox, isObject(options) ? options : {}).then(function (list) {
      return list.sort(function (a, b) { return (toTime(b.createdAt) - toTime(a.createdAt)); });
    });
  }

  function listConflicts(options) {
    return getAll(STORES.conflicts, isObject(options) ? options : {}).then(function (list) {
      return list.sort(function (a, b) {
        return (toTime(b.at || b.createdAt) - toTime(a.at || a.createdAt));
      });
    });
  }

  function failResult(msg, extra) {
    return Object.assign({ ok: false, errors: [msg], piece: null, event: null, outbox: null }, extra || {});
  }

  function transitionLocalPiece(code, toStatus, options) {
    const opts = isObject(options) ? options : {};
    const pieceCode = trim(code);
    if (!pieceCode) return Promise.resolve(failResult('Piece code is required.'));
    if (!STATUS_VALUES.includes(toStatus)) return Promise.resolve(failResult('Unknown target status: ' + String(toStatus)));
    return openDB(opts).then(function (db) {
      return new Promise(function (resolve) {
        let settled = false;
        let outcome = null;
        function finish(v) {
          if (settled) return;
          settled = true;
          try { db.close(); } catch (e) {}
          resolve(v);
        }
        function fail(err) {
          finish(failResult(err && err.message ? err.message : String(err || 'Could not update piece.')));
        }
        let tx;
        try {
          tx = db.transaction([STORES.pieces, STORES.events, STORES.outbox], 'readwrite');
        } catch (e) { fail(e); return; }
        tx.oncomplete = function () {
          finish(outcome || failResult('Could not update piece.'));
        };
        tx.onerror = function () { fail(tx.error || new Error('Could not update piece.')); };
        tx.onabort = function () { fail(tx.error || new Error('Could not update piece.')); };
        let pieces, events, outbox, req;
        try {
          pieces = tx.objectStore(STORES.pieces);
          events = tx.objectStore(STORES.events);
          outbox = tx.objectStore(STORES.outbox);
          req = pieces.get(pieceCode);
        } catch (e) { fail(e); return; }
        req.onerror = function () { fail(req.error || new Error('Could not read piece.')); };
        req.onsuccess = function () {
          const piece = req.result;
          if (!piece) { outcome = failResult('Piece not found.'); return; }
          if (piece.conflict) {
            outcome = failResult('Piece has an unresolved sync conflict; actions are frozen until it is resolved.');
            return;
          }
          if (!D.canTransition(piece, toStatus)) {
            outcome = failResult('Status transition ' + String(piece.status) + ' -> ' + String(toStatus) + ' is not allowed.');
            return;
          }
          const at = opts.at !== undefined && opts.at !== null ? toTime(opts.at) : Date.now();
          const by = opts.by !== undefined && opts.by !== null ? String(opts.by)
            : (opts.userId !== undefined && opts.userId !== null ? String(opts.userId)
              : (piece.createdBy !== undefined && piece.createdBy !== null ? String(piece.createdBy) : ''));
          const deviceId = String(opts.deviceId || 'local-device');
          const reason = opts.reason !== undefined && opts.reason !== null ? String(opts.reason).trim() : '';
          if (toStatus === 'Void' && !reason) { outcome = failResult('Void requires a reason.'); return; }
          const fromStatus = piece.status;
          const next = Object.assign({}, piece, { status: toStatus, syncPending: true, updatedAt: at });
          let type = '', op = '', eventMeta = null, ref = null;
          const payload = { code: pieceCode, from: fromStatus, to: toStatus };
          if (fromStatus === 'Draft' && toStatus === 'Active') {
            const method = opts.activationMethod || 'list';
            if (method !== 'scan' && method !== 'list') {
              outcome = failResult('Activation method must be scan or list.'); return;
            }
            type = 'activated'; op = 'activate';
            next.activatedAt = at; next.activatedBy = by; next.activationMethod = method;
            eventMeta = { activationMethod: method };
            payload.activationMethod = method;
          } else if (fromStatus === 'Returned' && toStatus === 'Active') {
            type = 'restored'; op = 'restore';
            next.restoredAt = at; next.restoredBy = by;
          } else if (toStatus === 'Void') {
            type = 'voided'; op = 'void';
            next.voided = { at: at, by: by, reason: reason };
            eventMeta = { reason: reason };
            payload.reason = reason;
          } else if (fromStatus === 'Active' && toStatus === 'Sold') {
            const billId = trim(opts.billId), billNo = trim(opts.billNo);
            if (!billId) { outcome = failResult('Selling a piece requires billId.'); return; }
            if (!billNo) { outcome = failResult('Selling a piece requires billNo.'); return; }
            type = 'sold'; op = 'sale';
            next.sold = { billId: billId, billNo: billNo, at: at, by: by };
            eventMeta = { billId: billId, billNo: billNo };
            ref = { billId: billId, billNo: billNo };
            payload.billId = billId; payload.billNo = billNo;
          } else if (fromStatus === 'Sold' && toStatus === 'Returned') {
            const billId = opts.billId !== undefined && opts.billId !== null ? trim(opts.billId)
              : trim(piece.sold && piece.sold.billId);
            if (!billId) { outcome = failResult('Returning a Sold piece requires its billId.'); return; }
            type = 'returned'; op = 'return';
            const returned = { billId: billId, at: at, by: by };
            if (opts.returnId !== undefined && opts.returnId !== null && trim(opts.returnId)) returned.returnId = trim(opts.returnId);
            if (reason) returned.reason = reason;
            next.returned = returned;
            eventMeta = { billId: billId };
            if (returned.returnId) eventMeta.returnId = returned.returnId;
            if (reason) eventMeta.reason = reason;
            ref = { billId: billId };
            if (returned.returnId) ref.returnId = returned.returnId;
            payload.billId = billId;
            if (returned.returnId) payload.returnId = returned.returnId;
            if (reason) payload.reason = reason;
          } else {
            outcome = failResult('Status transition ' + fromStatus + ' -> ' + toStatus + ' is not allowed.');
            return;
          }
          const baseVersion = +piece.version >= 1 ? Math.trunc(+piece.version) : 1;
          let requestId = trim(opts.requestId);
          if (!requestId) requestId = randomId('local');
          next.pending = { requestId: requestId, op: op, baseVersion: baseVersion, baseStatus: fromStatus, at: at };
          let evReq;
          try { evReq = events.getAll(); } catch (e) { fail(e); return; }
          evReq.onerror = function () { fail(evReq.error || new Error('Could not read piece history.')); };
          evReq.onsuccess = function () {
            try {
              const all = evReq.result || [];
              let maxSeq = 0;
              all.forEach(function (ev) {
                if (ev && ev.code === pieceCode && (+ev.seq || 0) > maxSeq) maxSeq = +ev.seq;
              });
              const seq = maxSeq + 1;
              const event = {
                id: pieceCode + ':' + seq,
                code: pieceCode,
                branchId: String(next.branchId || ''),
                seq: seq,
                type: type,
                from: fromStatus,
                to: toStatus,
                at: at,
                by: by,
                deviceId: deviceId,
                requestId: requestId,
                syncPending: true
              };
              if (eventMeta) event.meta = eventMeta;
              if (toStatus === 'Void') event.reason = reason;
              if (ref) event.ref = ref;
              const outboxEntry = {
                requestId: requestId,
                code: pieceCode,
                branchId: String(next.branchId || ''),
                op: op,
                baseVersion: baseVersion,
                baseStatus: fromStatus,
                toStatus: toStatus,
                payload: payload,
                state: 'pending',
                attemptCount: 0,
                lastError: '',
                createdAt: at,
                syncPending: true
              };
              pieces.put(next);
              events.add(event);
              outbox.add(outboxEntry);
              outcome = {
                ok: true, errors: [], piece: next, event: event, outbox: outboxEntry,
                type: type, op: op
              };
            } catch (e) {
              try { tx.abort(); } catch (x) {}
              fail(e);
            }
          };
        };
      });
    }).catch(function (e) {
      return failResult(e && e.message ? e.message : String(e));
    });
  }

  function activatePiece(code, options) {
    const opts = Object.assign({}, isObject(options) ? options : {});
    if (!opts.activationMethod) opts.activationMethod = 'list';
    return transitionLocalPiece(code, 'Active', opts);
  }
  function voidPiece(code, options) {
    return transitionLocalPiece(code, 'Void', isObject(options) ? options : {});
  }
  function restorePiece(code, options) {
    return transitionLocalPiece(code, 'Active', isObject(options) ? options : {});
  }

  return Object.freeze({
    DB_NAME: DB_NAME,
    DB_VERSION: DB_VERSION,
    STORES: STORES,
    FIELD_DEFS: FIELD_DEFS,
    FIELD_KEYS: FIELD_KEYS,
    FIELD_LABELS: FIELD_LABELS,
    MATERIALS: MATERIALS,
    luhnCheckDigit: luhnCheckDigit,
    isValidCode: isValidCode,
    generateCode: generateCode,
    parseWeightMg: parseWeightMg,
    formatMg: formatMg,
    parsePaise: parsePaise,
    formatPaise: formatPaise,
    parsePercent: parsePercent,
    makingAmountPaise: makingAmountPaise,
    formatMakingRule: formatMakingRule,
    rowMakingRule: rowMakingRule,
    calcWeights: calcWeights,
    normalizeFieldRules: normalizeFieldRules,
    fieldOrder: fieldOrder,
    makeRow: makeRow,
    createBatchState: createBatchState,
    duplicateRow: duplicateRow,
    removeRow: removeRow,
    previewRow: previewRow,
    fitDesigns: fitDesigns,
    validateRow: validateRow,
    validateBatch: validateBatch,
    buildBatch: buildBatch,
    hashString: hashString,
    saveBatch: saveBatch,
    saveDrafts: saveBatch,
    listPieces: listPieces,
    listDrafts: listDrafts,
    getPiece: getPiece,
    listEvents: listEvents,
    getBranding: getBranding,
    listBatchMeta: listBatchMeta,
    counts: countStatuses,
    countStatuses: countStatuses,
    activeCounts: activeCounts,
    groupBatches: groupBatches,
    previewSavedPiece: previewSavedPiece,
    printGeometry: printGeometry,
    printCopies: printCopies,
    printStatusText: printStatusText,
    isPiecePrinted: isPiecePrinted,
    printJobMeta: printJobMeta,
    recordPrintResult: recordPrintResult,
    STATUSES: STATUS_VALUES,
    queryInventory: queryInventory,
    inventoryCounts: inventoryCounts,
    inventoryAnalysis: inventoryAnalysis,
    listOutbox: listOutbox,
    listConflicts: listConflicts,
    transitionPiece: transitionLocalPiece,
    activatePiece: activatePiece,
    voidPiece: voidPiece,
    restorePiece: restorePiece
  });
});

/* 25 sample jewellery rat-tail label templates = 5 layouts x 5 content sets.
   UI-free UMD: window.MX_LABEL_SAMPLES in the browser, require() in Node.
   Every template is compiled by one shared auto-fitting layout engine into the
   existing element schema and accepted by the fit engine's strict preflight.
   Printable area defaults (total over two equal sides):
     92x12 = 50 mm, 100x15 = 58 mm; other stock sizes keep the existing geomFor
     values. Custom sizes / custom print areas auto-fit through the same engine. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./label-fit.js'));
  else root.MX_LABEL_SAMPLES = factory(root.MX_LABEL_FIT);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Fit) {
  'use strict';
  if (!Fit) throw new Error('MX_LABEL_FIT must be loaded before label-samples.js');

  const DPI = 203;
  const DOT_MM = 25.4 / DPI;
  const MARGIN = 1.0;              // 1 mm minimum clear margin on every side
  const LSP = 1.15;                // single-line text box line spacing
  const CODE_LSP = 1.1;
  const MIN_FS = 17 * DOT_MM;      // 17 printer dots = 2.127 mm (> 1.8 mm floor)
  const SAFETY = 1.04;             // small width reserve for real canvas fonts
  const PAD_Y = 0.25;              // extra breathing room inside the 1 mm margin

  const PRINT_WIDTH_OVERRIDES = Object.freeze({
    '92x12': 50,
    '100x15': 58
  });

  const SAMPLE_FIELDS = Object.freeze({
    shopName: 'Asha Jewels',
    item: 'Gold Ring',
    purity: '22K',
    weight: '8.420 g',
    grossWeight: '8.420 g',
    netWeight: '7.950 g',
    price: '₹42,500',
    making: '₹850',
    huid: 'AB1234',
    code: '001234567897',
    codeText: '001234567897'
  });

  const FIELD_LABELS = Object.freeze({
    shopName: 'Shop',
    item: 'Item',
    purity: 'Purity',
    weight: 'Weight',
    grossWeight: 'Gross',
    netWeight: 'Net',
    price: 'Price',
    making: 'Making',
    huid: 'HUID',
    codeText: 'Code'
  });

  const CODE_TYPES = Object.freeze(['auto', 'barcode', 'datamatrix']);
  const BARCODE_FALLBACK_NOTE = 'Barcode does not fit this size - using Data Matrix';

  function normalizeCodeType(value) {
    const raw = String(value == null ? '' : value).trim().toLowerCase();
    if (raw === '' || raw === 'auto') return 'auto';
    if (raw === 'barcode' || raw === 'code128' || raw === 'code-128' || raw === '1d') return 'barcode';
    if (raw === 'datamatrix' || raw === 'data-matrix' || raw === 'dm') return 'datamatrix';
    return null;
  }

  function row(key, label, fields) {
    return Object.freeze({ key: key, label: label, fields: Object.freeze(fields) });
  }

  const CONTENT_SETS = Object.freeze([
    Object.freeze({
      id: 'A',
      name: 'Item + purity · weight · price',
      rows: Object.freeze([
        row('itemPurity', 'Item', ['item', 'purity']),
        row('weight', 'Weight', ['weight']),
        row('price', 'Price', ['price'])
      ]),
      priority: Object.freeze({ item: 100, purity: 45, weight: 70, price: 90 }),
      highlight: 'price'
    }),
    Object.freeze({
      id: 'B',
      name: 'Item + purity · gross weight · net weight',
      rows: Object.freeze([
        row('itemPurity', 'Item', ['item', 'purity']),
        Object.freeze({ key: 'grossWeight', label: 'Gross', fields: Object.freeze(['grossWeight']), prefix: 'G:' }),
        Object.freeze({ key: 'netWeight', label: 'Net', fields: Object.freeze(['netWeight']), prefix: 'N:' })
      ]),
      priority: Object.freeze({ item: 100, purity: 45, grossWeight: 70, netWeight: 80 }),
      highlight: 'netWeight'
    }),
    Object.freeze({
      id: 'C',
      name: 'Shop name · item + purity · price',
      rows: Object.freeze([
        row('shopName', 'Shop', ['shopName']),
        row('itemPurity', 'Item', ['item', 'purity']),
        row('price', 'Price', ['price'])
      ]),
      priority: Object.freeze({ shopName: 75, item: 100, purity: 45, price: 90 }),
      highlight: 'price'
    }),
    Object.freeze({
      id: 'D',
      name: 'Item + purity · weight · making charges',
      rows: Object.freeze([
        row('itemPurity', 'Item', ['item', 'purity']),
        row('weight', 'Weight', ['weight']),
        row('making', 'Making', ['making'])
      ]),
      priority: Object.freeze({ item: 100, purity: 45, weight: 70, making: 80 }),
      highlight: 'making'
    }),
    Object.freeze({
      id: 'E',
      name: 'Item + purity · weight · HUID',
      rows: Object.freeze([
        row('itemPurity', 'Item', ['item', 'purity']),
        row('weight', 'Weight', ['weight']),
        row('huid', 'HUID', ['huid'])
      ]),
      priority: Object.freeze({ item: 100, purity: 45, weight: 70, huid: 80 }),
      highlight: 'huid'
    })
  ]);

  const LAYOUTS = Object.freeze([
    Object.freeze({ id: 1, key: 'left-equal', name: 'Left-aligned equal lines', summary: 'Three equal lines sharing one left edge.' }),
    Object.freeze({ id: 2, key: 'centre-equal', name: 'Centred equal lines', summary: 'Three equal lines centred on the flap.' }),
    Object.freeze({ id: 3, key: 'highlight', name: 'Large highlight, two smaller', summary: 'One highlighted line with two smaller supporting lines.' }),
    Object.freeze({ id: 4, key: 'bold-first', name: 'Bold first line, two regular', summary: 'Bold first line followed by two regular lines.' }),
    Object.freeze({ id: 5, key: 'columns', name: 'Aligned label/value columns', summary: 'Labels left-aligned and values right-aligned in two columns.' })
  ]);

  const DESIGNS = [];
  LAYOUTS.forEach(function (layout) {
    CONTENT_SETS.forEach(function (content) {
      const number = DESIGNS.length + 1;
      DESIGNS.push(Object.freeze({
        id: 'l' + layout.id + '-' + content.id.toLowerCase(),
        number: number,
        layoutId: layout.id,
        layoutKey: layout.key,
        layoutName: layout.name,
        contentId: content.id,
        name: String(number).padStart(2, '0') + ' · ' + layout.name + ' — ' + content.id,
        summary: layout.summary + ' Content set ' + content.id + ': ' + content.name + '.'
      }));
    });
  });
  Object.freeze(DESIGNS);

  function round3(n) { return Math.round(n * 1000) / 1000; }
  function ceil3(n) { return Math.ceil(n * 1000 - 1e-9) / 1000; }
  function floor3(n) { return Math.floor(n * 1000 + 1e-9) / 1000; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lineBox(fs, lsp) { return round3(fs * lsp + 0.01); }
  function measure(textValue, fs, bold) {
    return Fit.modelMeasureText(String(textValue == null ? '' : textValue), fs, { b: bold ? 1 : 0 }) * SAFETY + 0.02;
  }
  function boxFitsText(textValue, fs, bold, width) {
    return measure(textValue, fs, bold) <= width + 1e-6;
  }

  function normalizeFields(input, codeOverride) {
    const src = Object.assign({}, SAMPLE_FIELDS, input || {});
    const code = String(codeOverride !== undefined ? codeOverride : (src.code || '')).trim();
    const out = {};
    ['shopName', 'item', 'purity', 'weight', 'grossWeight', 'netWeight', 'price', 'making', 'huid', 'codeText'].forEach(function (k) {
      const v = src[k];
      out[k] = v === undefined || v === null ? '' : String(v).trim();
    });
    out.code = code;
    // The editable code value drives the number below the code unless a
    // distinct human-readable codeText was explicitly supplied.
    const explicitCodeText = out.codeText !== '' && out.codeText !== SAMPLE_FIELDS.codeText;
    if (!explicitCodeText) out.codeText = code;
    return out;
  }

  function printAreaConfig(w, h, options) {
    const pa = options && options.printArea;
    if (pa !== undefined && pa !== null) {
      let fold, tailStart, top = 0, bottom = 0;
      if (typeof pa === 'number') {
        const total = +pa;
        if (!(total > 0) || !isFinite(total)) return null;
        tailStart = clamp(total, 0.5, w);
        fold = tailStart / 2;
      } else if (typeof pa === 'object') {
        let total = pa.total !== undefined ? +pa.total : (pa.printW !== undefined ? +pa.printW : (pa.width !== undefined ? +pa.width : NaN));
        if (isFinite(total) && total > 0) {
          tailStart = clamp(total, 0.5, w);
          fold = pa.fold !== undefined ? +pa.fold : (pa.front !== undefined ? +pa.front : tailStart / 2);
        } else {
          fold = pa.fold !== undefined ? +pa.fold : (pa.front !== undefined ? +pa.front : w / 2);
          tailStart = pa.tailStart !== undefined ? +pa.tailStart : (pa.back !== undefined ? fold + +pa.back : w);
        }
        if (!isFinite(fold) || !isFinite(tailStart) || fold <= 0 || tailStart <= 0) return null;
        fold = clamp(fold, 0.25, w);
        tailStart = clamp(tailStart, fold, w);
        top = pa.top !== undefined ? +pa.top : 0;
        bottom = pa.bottom !== undefined ? +pa.bottom : 0;
        if (!isFinite(top) || !isFinite(bottom) || top < 0 || bottom < 0 || top + bottom >= h - 0.1) return null;
      } else return null;
      return { fold: fold, tailStart: tailStart, top: top, bottom: bottom };
    }
    const key = w + 'x' + h;
    if (PRINT_WIDTH_OVERRIDES[key]) {
      const total = PRINT_WIDTH_OVERRIDES[key];
      return { fold: total / 2, tailStart: total, top: 0, bottom: 0 };
    }
    const g = Fit.geomFor(w, h);
    if (g) return { fold: g.fold, tailStart: g.printW, top: 0, bottom: 0 };
    // Custom physical label with no explicit area: keep the existing stock rule.
    const pw = w >= 90 ? 55 : w >= 62 ? 38 : Math.min(w, Math.round(w * 0.6 * 10) / 10);
    const total = clamp(pw, Math.min(2, w), w);
    return { fold: total / 2, tailStart: total, top: 0, bottom: 0 };
  }

  function makeLabel(w, h, cfg, name) {
    const L = {
      name: name || 'Sample label', w: w, h: h, dpi: DPI, unit: 'mm', paper: 'gap', gap: 3,
      mode: 'auto', dir: 0, tear: 'off', shape: 'rect', mirror: false, mirrorCopy: false,
      flip: false, across: 1, gapMm: 3, bg: null, els: []
    };
    L.rattail = {
      printW: round3(cfg.tailStart),
      fold: round3(cfg.fold),
      tail: round3(Math.max(0, w - cfg.tailStart))
    };
    if (cfg.top > 0 || cfg.bottom > 0) {
      L.printArea = {
        fold: round3(cfg.fold), front: round3(cfg.fold),
        back: round3(cfg.tailStart - cfg.fold),
        tailStart: round3(cfg.tailStart), top: round3(cfg.top), bottom: round3(cfg.bottom)
      };
    }
    return L;
  }

  function makeText(id, x, y, w, h, textValue, fs, lsp, b, al, opts) {
    const o = opts || {};
    const el = {
      id: id, type: 'text',
      x: round3(x), y: round3(y), w: round3(w), h: round3(h),
      text: String(textValue), fs: round3(fs), b: b ? 1 : 0, i: 0, u: 0,
      al: al || 'l', font: 'sans', inv: 0, lsp: lsp, ltr: 0, fit: 0,
      field: o.field || undefined,
      required: false, textTier: 'secondary'
    };
    if (o.fields) el.fields = o.fields.slice();
    if (o.humanCode) el.humanCode = true;
    return el;
  }

  function activeRows(content, fields, active) {
    const out = [];
    content.rows.forEach(function (def) {
      const keys = def.fields.filter(function (k) { return active[k] && fields[k] !== ''; });
      if (!keys.length) return;
      const textValue = keys.map(function (k) {
        return (def.prefix ? def.prefix + ' ' : '') + fields[k];
      }).join(' ');
      out.push({
        key: def.key, label: def.label, text: textValue,
        fields: keys, primaryField: keys[0]
      });
    });
    return out;
  }

  function equalBlock(rows, layout, box) {
    const n = rows.length;
    function styles() {
      return rows.map(function (r, i) {
        return { b: layout.id === 4 && i === 0 ? 1 : 0, al: layout.id === 2 ? 'c' : 'l' };
      });
    }
    const st = styles();
    const fitH = box.h - 2 * PAD_Y;
    if (!(fitH > 0)) return null;
    let chosen = null;
    for (let fs = 6.0; fs >= MIN_FS - 1e-6; fs -= 0.05) {
      fs = round3(fs);
      if (fs + 1e-6 < MIN_FS) break;
      const h = lineBox(fs, LSP);
      const gap = Math.max(0.28, fs * 0.16);
      const totalH = n * h + (n - 1) * gap;
      if (totalH > fitH - 0.01) continue;
      let widthsOk = true;
      for (let i = 0; i < n; i++) {
        if (!boxFitsText(rows[i].text, fs, st[i].b, box.w)) { widthsOk = false; break; }
      }
      if (!widthsOk) continue;
      chosen = { fs: fs, h: h, gap: gap, totalH: totalH, st: st };
      break;
    }
    if (!chosen) return null;
    const els = [];
    let y = box.y + (box.h - chosen.totalH) / 2;
    rows.forEach(function (r, i) {
      els.push(makeText('line-' + r.key, box.x, y, box.w, chosen.h, r.text, chosen.fs, LSP,
        chosen.st[i].b, chosen.st[i].al, { field: r.primaryField, fields: r.fields }));
      y += chosen.h + chosen.gap;
    });
    return els;
  }

  function highlightBlock(rows, content, box) {
    const n = rows.length;
    let hi = rows.findIndex(function (r) { return r.key === content.highlight; });
    if (hi < 0) hi = 0;
    const RATIO = 1.35;
    const fitH = box.h - 2 * PAD_Y;
    if (!(fitH > 0)) return null;
    let chosen = null;
    for (let sfs = 4.0; sfs >= MIN_FS - 1e-6; sfs -= 0.05) {
      sfs = round3(sfs);
      const hfs = round3(sfs * RATIO);
      if (sfs + 1e-6 < MIN_FS) break;
      const gap = Math.max(0.28, sfs * 0.16);
      let totalH = (n - 1) * gap;
      let widthsOk = true;
      for (let i = 0; i < n; i++) {
        const fs = i === hi ? hfs : sfs;
        const b = i === hi ? 1 : 0;
        totalH += lineBox(fs, LSP);
        if (!boxFitsText(rows[i].text, fs, b, box.w)) { widthsOk = false; break; }
      }
      if (!widthsOk || totalH > fitH - 0.01) continue;
      chosen = { sfs: sfs, hfs: hfs, gap: gap, totalH: totalH, hi: hi };
      break;
    }
    if (!chosen) return null;
    const els = [];
    let y = box.y + (box.h - chosen.totalH) / 2;
    rows.forEach(function (r, i) {
      const fs = i === chosen.hi ? chosen.hfs : chosen.sfs;
      const b = i === chosen.hi ? 1 : 0;
      const h = lineBox(fs, LSP);
      els.push(makeText('line-' + r.key, box.x, y, box.w, h, r.text, fs, LSP,
        b, 'l', { field: r.primaryField, fields: r.fields }));
      y += h + chosen.gap;
    });
    return els;
  }

  function columnsBlock(rows, box) {
    const n = rows.length;
    const fitH = box.h - 2 * PAD_Y;
    if (!(fitH > 0)) return null;
    let chosen = null;
    for (let fs = 6.0; fs >= MIN_FS - 1e-6; fs -= 0.05) {
      fs = round3(fs);
      if (fs + 1e-6 < MIN_FS) break;
      let labelW = 0;
      let valueW = 0;
      for (let i = 0; i < n; i++) {
        labelW = Math.max(labelW, measure(rows[i].label, fs, 0));
        valueW = Math.max(valueW, measure(rows[i].text, fs, 1));
      }
      const gap = Math.max(0.30, fs * 0.18);
      if (labelW + gap + valueW > box.w - 0.02) continue;
      const h = lineBox(fs, LSP);
      const rowGap = Math.max(0.28, fs * 0.16);
      const totalH = n * h + (n - 1) * rowGap;
      if (totalH > fitH - 0.01) continue;
      chosen = { fs: fs, h: h, gap: gap, rowGap: rowGap, totalH: totalH, labelW: labelW };
      break;
    }
    if (!chosen) return null;
    const els = [];
    const labelW = Math.ceil(chosen.labelW * 1000) / 1000;
    const valueX = box.x + labelW + chosen.gap;
    const valueW = box.w - labelW - chosen.gap;
    let y = box.y + (box.h - chosen.totalH) / 2;
    rows.forEach(function (r) {
      els.push(makeText('lbl-' + r.key, box.x, y, labelW, chosen.h, r.label, chosen.fs, LSP,
        0, 'l'));
      els.push(makeText('val-' + r.key, valueX, y, valueW, chosen.h, r.text, chosen.fs, LSP,
        1, 'r', { field: r.primaryField, fields: r.fields }));
      y += chosen.h + chosen.rowGap;
    });
    return els;
  }

  function buildSide1(rows, layout, content, box) {
    if (!rows.length) return null;
    if (layout.id === 3) return highlightBlock(rows, content, box);
    if (layout.id === 5) return columnsBlock(rows, box);
    return equalBlock(rows, layout, box);
  }

  function makeDataMatrixElement(code, side, tier, dots, info, x, y) {
    const sideR = round3(side);
    return {
      id: 'code-datamatrix', type: 'barcode', sym: 'datamatrix',
      x: round3(x), y: round3(y), w: sideR, h: sideR,
      text: code, qz: 1, show: 0, set: 'auto', fs: 0, rot: 0,
      role: 'code', required: true, fit: 0,
      moduleTier: tier, moduleDots: dots, moduleMm: side / info.totalModulesPerSide,
      modulesPerSide: info.modulesPerSide, symbolModules: info.modulesPerSide,
      quietModulesEach: info.quietModulesEach, quietModules: info.quietModules,
      totalModulesPerSide: info.totalModulesPerSide, totalModules: info.totalModulesPerSide
    };
  }

  function makeBarcodeElement(code, width, height, tier, dots, info, x, y) {
    return {
      id: 'code-barcode', type: 'barcode', sym: 'code128',
      x: round3(x), y: round3(y), w: width, h: height,
      text: code, show: 0, set: 'auto', fs: 0, pos: 'below', rot: 0,
      role: 'code', required: true, fit: 0,
      moduleTier: tier, moduleDots: dots, moduleMm: width / info.totalModules,
      totalModules: info.totalModules, quietModulesEach: info.quietModulesEach,
      quietModules: info.quietModulesEach, barHeight: height
    };
  }

  function buildBarcodeSide2(ctx, includeCode) {
    const box = ctx.backBox;
    // A barcode always carries its human-readable number below it.
    if (!includeCode) return null;
    const info = Fit.barcodeMetrics(ctx.code, { dpi: ctx.dpi, set: 'auto' });
    if (!info.ok) return { error: info.error || 'Invalid Code 128 value' };
    const gap = 0.4;
    const minBarH = Fit.FLOORS.barcode.minBarHeightMm;
    const maxCodeH = box.h - minBarH - gap;
    if (maxCodeH + 1e-6 < MIN_FS * CODE_LSP) return null;
    const codeRatio = measure(ctx.fields.codeText, 1, 0) - 0.02;
    const maxHFs = (maxCodeH - 0.01) / CODE_LSP;
    const maxWFs = (box.w - 0.02) / Math.max(1e-9, codeRatio);
    const codeFs = Math.floor(Math.min(2.8, maxHFs, maxWFs) * 100) / 100;
    if (codeFs + 1e-6 < MIN_FS) return null;
    const codeH = lineBox(codeFs, CODE_LSP);
    if (!boxFitsText(ctx.fields.codeText, codeFs, 0, box.w)) return null;
    if (codeH > maxCodeH + 1e-6) return null;
    let barH = Math.min(Fit.FLOORS.barcode.preferredBarHeightMm, box.h - gap - codeH);
    barH = floor3(barH);
    if (barH + 1e-6 < minBarH) return null;
    const totalH = barH + gap + codeH;
    if (totalH > box.h + 1e-6) return null;

    const tiers = [
      { tier: 'preferred', width: ceil3(info.preferredWidthMm), dots: info.preferredDotsPerModule },
      { tier: 'floor', width: ceil3(info.minWidthMm), dots: info.minDotsPerModule }
    ];
    for (let i = 0; i < tiers.length; i++) {
      const t = tiers[i];
      if (!(t.width > 0) || !isFinite(t.width)) continue;
      if (t.width > box.w + 1e-6) continue;
      const moduleMm = t.width / info.totalModules;
      if (moduleMm + 1e-6 < info.minModuleMm) continue;
      const startY = box.y + (box.h - totalH) / 2;
      const bcX = box.x + (box.w - t.width) / 2;
      const els = [makeBarcodeElement(ctx.code, t.width, barH, t.tier, t.dots, info, bcX, startY)];
      const codeY = startY + barH + gap;
      els.push(makeText('code-human', box.x, codeY, box.w, codeH, ctx.fields.codeText,
        codeFs, CODE_LSP, 0, 'c', { field: 'codeText', humanCode: true }));
      return {
        els: els, tier: t.tier, width: t.width, height: barH, barHeight: barH,
        dots: t.dots, moduleMm: moduleMm, metrics: info,
        codeIncluded: true, codeFs: codeFs
      };
    }
    return null;
  }

  function buildDataMatrixSide2(ctx, includeCode) {
    const box = ctx.backBox;
    const info = Fit.datamatrixMetrics(ctx.code, { dpi: ctx.dpi, qz: 1 });
    if (!info.ok) return { error: info.error || 'Invalid Data Matrix value' };
    const tiers = [
      { tier: 'preferred', side: info.preferredSideMm, dots: info.preferredDotsPerModule },
      { tier: 'floor', side: info.minSideMm, dots: info.minDotsPerModule }
    ];
    const attempts = [];
    if (includeCode) attempts.push([0, true], [1, true]);
    attempts.push([0, false], [1, false]);
    const codeRatio = measure(ctx.fields.codeText, 1, 0) - 0.02;
    for (let a = 0; a < attempts.length; a++) {
      const ti = attempts[a][0];
      const withCode = attempts[a][1];
      const t = tiers[ti];
      if (!(t.side > 0) || !isFinite(t.side)) continue;
      const side = round3(t.side);
      if (side > box.w + 1e-6 || side > box.h + 1e-6) continue;
      let gap = 0.4;
      let codeFs = 0;
      let codeH = 0;
      let codeY = 0;
      if (withCode) {
        const availH = box.h - side - gap;
        if (availH + 1e-6 < MIN_FS * CODE_LSP) continue;
        const maxHFs = (availH - 0.01) / CODE_LSP;
        const maxWFs = (box.w - 0.02) / Math.max(1e-9, codeRatio);
        codeFs = Math.floor(Math.min(2.8, maxHFs, maxWFs) * 100) / 100;
        if (codeFs + 1e-6 < MIN_FS) continue;
        codeH = lineBox(codeFs, CODE_LSP);
        if (boxFitsText(ctx.fields.codeText, codeFs, 0, box.w) === false) continue;
        if (codeH > availH + 1e-6) continue;
      }
      const totalH = side + (withCode ? gap + codeH : 0);
      if (totalH > box.h + 1e-6) continue;
      const dmY = box.y + (box.h - totalH) / 2;
      const dmX = box.x + (box.w - side) / 2;
      const els = [makeDataMatrixElement(ctx.code, side, t.tier, t.dots, info, dmX, dmY)];
      let codeIncluded = false;
      if (withCode) {
        codeY = dmY + side + gap;
        els.push(makeText('code-human', box.x, codeY, box.w, codeH, ctx.fields.codeText,
          codeFs, CODE_LSP, 0, 'c', { field: 'codeText', humanCode: true }));
        codeIncluded = true;
      }
      return {
        els: els, tier: t.tier, side: side, dots: t.dots, metrics: info,
        codeIncluded: codeIncluded, codeFs: codeFs
      };
    }
    return null;
  }

  function buildSide2(ctx, includeCode, codeType) {
    if (codeType === 'datamatrix') {
      const dm = buildDataMatrixSide2(ctx, includeCode);
      if (dm && !dm.error && dm.els) dm.kind = 'datamatrix';
      return dm;
    }
    const bc = buildBarcodeSide2(ctx, includeCode);
    if (bc && !bc.error && bc.els) {
      bc.kind = 'barcode';
      return bc;
    }
    const dm = buildDataMatrixSide2(ctx, includeCode);
    if (dm && !dm.error && dm.els) {
      dm.kind = 'datamatrix';
      dm.barcodeFallback = true;
      dm.barcodeError = bc && bc.error ? bc.error : null;
      return dm;
    }
    return dm || bc;
  }

  function buildTemplate(ctx, design, content, active, includeCode, codeType) {
    const layout = LAYOUTS.find(function (l) { return l.id === design.layoutId; });
    if (!layout) return null;
    const rows = activeRows(content, ctx.fields, active);
    const side1 = buildSide1(rows, layout, content, ctx.frontBox);
    if (!side1) return null;
    const side2 = buildSide2(Object.assign({}, ctx, { includeCode: includeCode }), includeCode, codeType);
    if (!side2 || side2.error || !side2.els) return null;
    const els = side1.concat(side2.els);
    const included = [];
    rows.forEach(function (r) {
      r.fields.forEach(function (k) { if (included.indexOf(k) < 0) included.push(k); });
    });
    if (side2.codeIncluded && included.indexOf('codeText') < 0) included.push('codeText');
    return {
      els: els, rows: rows, side1: side1, side2: side2, included: included,
      codeKind: side2.kind,
      barcodeFallback: !!side2.barcodeFallback,
      dm: side2.kind === 'datamatrix' ? { side: side2.side, tier: side2.tier, metrics: side2.metrics } : null,
      barcode: side2.kind === 'barcode' ? {
        width: side2.width, height: side2.height, barHeight: side2.barHeight,
        tier: side2.tier, dots: side2.dots, moduleMm: side2.moduleMm, metrics: side2.metrics
      } : null,
      code: side2.els.find(function (e) { return e.role === 'code'; }),
      codeText: side2.codeIncluded ? side2.els.find(function (e) { return e.humanCode; }) : null
    };
  }

  function compileSample(designId, size, fieldsInput, options) {
    const design = DESIGNS.find(function (d) { return d.id === designId || d.number === designId; });
    if (!design) return { ok: false, designId: designId, reason: 'Unknown sample template "' + designId + '"', blockers: [] };
    const w = Array.isArray(size) ? +size[0] : (size && size.w !== undefined ? +size.w : +size);
    const h = Array.isArray(size) ? +size[1] : (size && size.h !== undefined ? +size.h : +size);
    const opts = options || {};
    const dpi = +opts.dpi || DPI;
    if (!(w > 0) || !(h > 0) || !isFinite(w) || !isFinite(h)) {
      return { ok: false, designId: design.id, design: design, reason: 'Label width and height must be positive', blockers: [] };
    }
    const codeType = normalizeCodeType(opts.codeType);
    if (!codeType) {
      return { ok: false, designId: design.id, design: design, reason: 'Unknown code type "' + opts.codeType + '"', blockers: [] };
    }
    const fields = normalizeFields(fieldsInput, opts.code);
    if (!fields.code) return { ok: false, designId: design.id, design: design, reason: 'Code is required', blockers: [] };
    const cfg = printAreaConfig(w, h, opts);
    if (!cfg) return { ok: false, designId: design.id, design: design, size: [w, h], reason: 'Custom printable area is invalid', blockers: [] };

    const label = makeLabel(w, h, cfg, design.name + ' ' + w + '×' + h);
    label.dpi = dpi;
    const geo = Fit.safeRegions(label);
    const front = geo.regions.find(function (r) { return r.id === 'front'; });
    const back = geo.regions.find(function (r) { return r.id === 'back'; });
    if (!front || !back) {
      return { ok: false, designId: design.id, design: design, size: [w, h], reason: 'Printable flaps are missing', blockers: [] };
    }
    const A = geo.area;
    const sideY = +A.top || 0;
    const sideH = h - sideY - (+A.bottom || 0);
    const frontSide = { x: 0, y: sideY, w: A.fold, h: sideH };
    const backSide = { x: A.fold, y: sideY, w: A.tailStart - A.fold, h: sideH };
    const frontBox = { x: frontSide.x + MARGIN, y: frontSide.y + MARGIN, w: frontSide.w - 2 * MARGIN, h: frontSide.h - 2 * MARGIN };
    const backBox = { x: backSide.x + MARGIN, y: backSide.y + MARGIN, w: backSide.w - 2 * MARGIN, h: backSide.h - 2 * MARGIN };
    if (!(frontBox.w > 0) || !(frontBox.h > 0) || !(backBox.w > 0) || !(backBox.h > 0)) {
      return { ok: false, designId: design.id, design: design, size: [w, h], reason: 'Printable flaps are smaller than the 1 mm margins', blockers: [] };
    }

    const content = CONTENT_SETS.find(function (c) { return c.id === design.contentId; });
    const layout = LAYOUTS.find(function (l) { return l.id === design.layoutId; });
    const ctx = {
      w: w, h: h, dpi: dpi, fields: fields, code: fields.code,
      front: front, back: back, area: A, frontBox: frontBox, backBox: backBox
    };

    const contentFields = [];
    content.rows.forEach(function (r) {
      r.fields.forEach(function (k) {
        if (fields[k] !== '' && contentFields.indexOf(k) < 0) contentFields.push(k);
      });
    });
    const active = {};
    contentFields.forEach(function (k) { active[k] = true; });
    const dropOrder = contentFields.slice().sort(function (a, b) {
      return content.priority[a] - content.priority[b];
    });
    const initialCode = fields.codeText !== '';
    const droppedFields = [];
    let lastBlockers = [];

    function finish(activeMap, built, preflight) {
      const includedFields = [];
      contentFields.forEach(function (k) { if (activeMap[k]) includedFields.push(k); });
      if (built.side2.codeIncluded) includedFields.push('codeText');
      const dropped = droppedFields.slice();
      if (initialCode && !built.side2.codeIncluded) dropped.push('codeText');
      const labels = dropped.map(function (k) { return FIELD_LABELS[k] || k; });
      const dropNote = labels.length ? 'Omitted to fit: ' + labels.join(', ') : '';
      const codeNote = built.barcodeFallback && codeType === 'barcode' ? BARCODE_FALLBACK_NOTE : '';
      const note = [codeNote, dropNote].filter(Boolean).join(' ');
      const trialLabel = Object.assign({}, label, { els: built.els });
      return {
        ok: true,
        designId: design.id,
        number: design.number,
        designName: design.name,
        design: design,
        size: [w, h],
        w: w, h: h, dpi: dpi,
        label: trialLabel,
        els: built.els,
        code: built.code,
        codeText: built.codeText,
        codeType: codeType,
        codeUsed: built.codeKind,
        barcodeFallback: built.barcodeFallback,
        codeNote: codeNote,
        contentSet: design.contentId,
        layoutId: design.layoutId,
        includedFields: includedFields,
        droppedFields: dropped,
        note: note,
        dm: built.dm,
        barcode: built.barcode,
        preflight: preflight,
        printable: {
          total: A.tailStart, front: A.fold, back: A.tailStart - A.fold,
          tail: A.tail, top: sideY, bottom: +A.bottom || 0
        },
        reason: null,
        blockers: []
      };
    }

    for (let step = 0; step <= dropOrder.length; step++) {
      let includeCode = initialCode;
      let built = buildTemplate(ctx, design, content, active, includeCode, codeType);
      // If the code line cannot fit even at the minimum size, drop the code
      // line first (lowest priority side-2 item) while keeping side-1 content.
      if (!built && includeCode) {
        includeCode = false;
        built = buildTemplate(ctx, design, content, active, includeCode, codeType);
      }
      if (built) {
        const trial = Object.assign({}, label, { els: built.els });
        const pf = Fit.preflight(trial, { dpi: dpi, measureText: opts.measureText });
        if (pf.ok) return finish(active, built, pf);
        lastBlockers = pf.issues;
      }
      const next = dropOrder.find(function (k) { return active[k]; });
      if (!next) break;
      active[next] = false;
      droppedFields.push(next);
    }
    return {
      ok: false, designId: design.id, designName: design.name, design: design,
      size: [w, h], w: w, h: h, dpi: dpi,
      reason: 'No layout fits: ' + ((lastBlockers[0] && lastBlockers[0].message) || 'Required content exceeds the printable flaps'),
      blockers: lastBlockers
    };
  }

  function compileAll(size, fields, options) {
    return DESIGNS.map(function (d) { return compileSample(d.id, size, fields, options); });
  }

  function printWidthFor(w, h, options) {
    const cfg = printAreaConfig(+w, +h, options || null);
    return cfg ? { total: cfg.tailStart, front: cfg.fold, back: cfg.tailStart - cfg.fold } : null;
  }

  return Object.freeze({
    DESIGNS: DESIGNS,
    LAYOUTS: LAYOUTS,
    CONTENT_SETS: CONTENT_SETS,
    SAMPLE_FIELDS: SAMPLE_FIELDS,
    CODE_TYPES: CODE_TYPES,
    BARCODE_FALLBACK_NOTE: BARCODE_FALLBACK_NOTE,
    SAMPLE_SIZES: Object.freeze([[92, 12], [100, 15]]),
    JEWEL_SIZES: Fit.JEWEL_SIZES,
    DPI: DPI,
    MARGIN: MARGIN,
    MIN_FS: MIN_FS,
    PRINT_WIDTH_OVERRIDES: PRINT_WIDTH_OVERRIDES,
    printWidthFor: printWidthFor,
    compileSample: compileSample,
    compileAll: compileAll
  });
});

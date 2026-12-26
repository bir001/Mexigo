/* 25 distinct rat-tail jewellery label templates.
   UI-free UMD: window.MX_LABEL_SAMPLES in the browser, require() in Node.
   Every template has its own structure (not just alignment/fields) and is
   compiled into the existing element schema and checked by strict preflight.
   Printable area defaults (total over two equal sides):
     92x12 = 50 mm, 100x15 = 58 mm; other stock sizes keep geomFor values. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./label-fit.js'));
  else root.MX_LABEL_SAMPLES = factory(root.MX_LABEL_FIT);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Fit) {
  'use strict';
  if (!Fit) throw new Error('MX_LABEL_FIT must be loaded before label-samples.js');

  const DPI = 203;
  const DOT_MM = 25.4 / DPI;
  const MARGIN = 1.0;
  const LSP = 1.1;
  const CODE_LSP = 1.1;
  const MIN_FS = 17 * DOT_MM;      // 17 printer dots = 2.127 mm (> 1.8 mm floor)
  const SAFETY = 1.04;
  const PAD_Y = 0.05;
  const CODE_GAP = 0.4;

  const PRINT_WIDTH_OVERRIDES = Object.freeze({ '92x12': 50, '100x15': 58 });

  const SAMPLE_FIELDS = Object.freeze({
    shopName: 'Asha Jewels', item: 'Gold Ring', purity: '22K',
    weight: '8.420 g', grossWeight: '8.420 g', netWeight: '7.950 g',
    price: '₹42,500', making: '₹850', huid: 'AB1234',
    code: '001234567897', codeText: '001234567897'
  });

  const FIELD_LABELS = Object.freeze({
    shopName: 'Shop', item: 'Item', purity: 'Purity', weight: 'Weight',
    grossWeight: 'Gross', netWeight: 'Net', price: 'Price', making: 'Making',
    huid: 'HUID', codeText: 'Code'
  });

  const CODE_TYPES = Object.freeze(['auto', 'barcode', 'qr', 'datamatrix']);
  const BARCODE_FALLBACK_NOTE = 'Barcode does not fit this size - using Data Matrix';
  const QR_FALLBACK_NOTE = 'QR code does not fit this label - using Data Matrix';
  const CODE_DATA_FIT_NOTE = 'Code data does not fit this label';

  function normalizeCodeType(value) {
    const raw = String(value == null ? '' : value).trim().toLowerCase();
    if (raw === '' || raw === 'auto') return 'auto';
    if (raw === 'barcode' || raw === 'code128' || raw === 'code-128' || raw === '1d') return 'barcode';
    if (raw === 'qr' || raw === 'qrcode' || raw === 'qr-code') return 'qr';
    if (raw === 'datamatrix' || raw === 'data-matrix' || raw === 'dm') return 'datamatrix';
    return null;
  }

  function round3(n) { return Math.round(n * 1000) / 1000; }
  function ceil3(n) { return Math.ceil(n * 1000 - 1e-9) / 1000; }
  function floor3(n) { return Math.floor(n * 1000 + 1e-9) / 1000; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lineBox(fs, lsp) { return round3(fs * (lsp || LSP) + 0.01); }
  function measure(textValue, fs, bold) {
    return Fit.modelMeasureText(String(textValue == null ? '' : textValue), fs, { b: bold ? 1 : 0 }) * SAFETY + 0.02;
  }
  function boxFitsText(textValue, fs, bold, width) {
    return measure(textValue, fs, bold) <= width + 1e-6;
  }
  function wrapLines(textValue, fs, bold, width) {
    const style = { b: bold ? 1 : 0, i: 0, font: 'sans', ltr: 0 };
    const lines = Fit.wrapText(function (t, f, st) { return measure(t, f, st && st.b); }, String(textValue == null ? '' : textValue), fs, width, style);
    for (let i = 0; i < lines.length; i++) {
      if (!boxFitsText(lines[i], fs, bold, width)) return null;
    }
    return lines;
  }

  function normalizeFields(input, codeOverride) {
    const src = Object.assign({}, SAMPLE_FIELDS, input || {});
    const rawCode = codeOverride !== undefined ? codeOverride : (src.code !== undefined && src.code !== null ? src.code : '');
    const code = String(rawCode);
    const out = {};
    ['shopName', 'item', 'purity', 'weight', 'grossWeight', 'netWeight', 'price', 'making', 'huid'].forEach(function (k) {
      const v = src[k];
      out[k] = v === undefined || v === null ? '' : String(v).trim();
    });
    out.code = code;
    const rawText = src.codeText;
    const explicit = rawText !== undefined && rawText !== null && String(rawText) !== '' && String(rawText) !== SAMPLE_FIELDS.codeText;
    out.codeText = explicit ? String(rawText) : code;
    return out;
  }

  function lessWeightText(fields) {
    const g = String(fields.grossWeight || '').match(/-?\d+(?:\.\d+)?/);
    const n = String(fields.netWeight || '').match(/-?\d+(?:\.\d+)?/);
    if (!g || !n) return '';
    const gv = +g[0], nv = +n[0];
    if (!isFinite(gv) || !isFinite(nv) || gv < nv - 1e-9) return '';
    const diff = gv - nv;
    const dec = Math.max(3, (g[0].split('.')[1] || '').length, (n[0].split('.')[1] || '').length);
    const unit = String(fields.grossWeight || '').replace(g[0], '').trim();
    return diff.toFixed(dec) + (unit ? ' ' + unit : '');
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
      printW: round3(cfg.tailStart), fold: round3(cfg.fold),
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
      al: al || 'l', font: 'sans', inv: o.inv ? 1 : 0, lsp: lsp || LSP, ltr: 0, fit: 0,
      field: o.field || undefined,
      required: false, textTier: 'secondary'
    };
    if (o.fields) el.fields = o.fields.slice();
    if (o.humanCode) el.humanCode = true;
    return el;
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

  function makeQrElement(code, side, info, x, y) {
    const sideR = round3(side);
    return {
      id: 'code-qr', type: 'qr', x: round3(x), y: round3(y), w: sideR, h: sideR,
      text: code, ec: 'M', qz: 4, rot: 0, role: 'code', required: true, fit: 0,
      moduleDots: info.moduleDots, moduleMm: info.moduleMm,
      version: info.version, modulesPerSide: info.modulesPerSide,
      totalModulesPerSide: info.totalModulesPerSide
    };
  }

  /* ---------- Generic auto-fitting text blocks ---------- */

  function fitStack(rows, box, opts) {
    const o = opts || {};
    const list = (rows || []).filter(function (r) { return r && r.text !== '' && r.text !== undefined; });
    if (!list.length) return null;
    const align = o.align || 'l';
    const valign = o.valign || 'center';
    const maxFs = o.maxFs || 6.0;
    const minGap = o.minGap !== undefined ? o.minGap : 0.08;
    const gapFactor = o.gapFactor !== undefined ? o.gapFactor : 0.05;
    const maxGap = o.maxGap !== undefined ? o.maxGap : 0.3;
    const fitH = box.h - 2 * PAD_Y;
    if (!(fitH > 0)) return null;
    let chosen = null;
    for (let base = maxFs; base >= MIN_FS - 1e-6; base -= 0.05) {
      base = round3(base);
      if (base + 1e-6 < MIN_FS) break;
      const gap = Math.max(minGap, Math.min(maxGap, base * gapFactor));
      const items = [];
      let totalH = 0;
      let ok = true;
      for (let i = 0; i < list.length; i++) {
        const r = list[i];
        const fs = round3(base * (r.ratio || 1));
        if (fs + 1e-6 < MIN_FS) { ok = false; break; }
        const lines = wrapLines(r.text, fs, !!r.b, box.w);
        if (!lines) { ok = false; break; }
        const h = round3(lines.length * fs * LSP + 0.01);
        items.push({ r: r, fs: fs, h: h });
        totalH += h;
      }
      if (!ok) continue;
      totalH += (list.length - 1) * gap;
      if (totalH > fitH + 1e-6) continue;
      chosen = { base: base, gap: gap, items: items, totalH: totalH };
      break;
    }
    if (!chosen) return null;
    let y = box.y + PAD_Y + (valign === 'top' ? 0 : valign === 'bottom' ? fitH - chosen.totalH : (fitH - chosen.totalH) / 2);
    const els = [];
    chosen.items.forEach(function (it) {
      const r = it.r;
      els.push(makeText('line-' + (r.key || els.length), box.x, y, box.w, it.h, r.text, it.fs, LSP,
        r.b ? 1 : 0, r.al || align, {
          field: r.field || (r.fields && r.fields[0]),
          fields: r.fields || (r.field ? [r.field] : undefined),
          inv: r.inv
        }));
      y += it.h + chosen.gap;
    });
    return { els: els, fs: chosen.base, totalH: chosen.totalH };
  }

  function fitColumns(rows, box, opts) {
    const o = opts || {};
    const list = (rows || []).filter(function (r) { return r && r.text !== '' && r.text !== undefined; });
    if (!list.length) return null;
    const valign = o.valign || 'center';
    const maxFs = o.maxFs || 6.0;
    const labelBold = !!o.labelBold;
    const valueBold = o.valueBold !== false;
    const labelAlign = o.labelAlign || 'l';
    const valueAlign = o.valueAlign || 'r';
    const rowGapFactor = o.rowGapFactor !== undefined ? o.rowGapFactor : 0.05;
    const minRowGap = o.minRowGap !== undefined ? o.minRowGap : 0.08;
    const maxRowGap = o.maxRowGap !== undefined ? o.maxRowGap : 0.3;
    const fitH = box.h - 2 * PAD_Y;
    if (!(fitH > 0)) return null;
    let chosen = null;
    for (let fs = maxFs; fs >= MIN_FS - 1e-6; fs -= 0.05) {
      fs = round3(fs);
      if (fs + 1e-6 < MIN_FS) break;
      let labelW = 0;
      let ok = true;
      for (let i = 0; i < list.length; i++) {
        if (!boxFitsText(list[i].label, fs, labelBold, box.w)) { ok = false; break; }
        labelW = Math.max(labelW, measure(list[i].label, fs, labelBold));
      }
      if (!ok) continue;
      labelW = ceil3(labelW);
      const gap = Math.max(0.25, fs * 0.18);
      const valueW = box.w - labelW - gap;
      if (!(valueW > 0.5)) continue;
      const rowGap = Math.max(minRowGap, Math.min(maxRowGap, fs * rowGapFactor));
      const items = [];
      let totalH = 0;
      for (let i = 0; i < list.length; i++) {
        const r = list[i];
        const lines = wrapLines(r.text, fs, valueBold, valueW);
        if (!lines) { ok = false; break; }
        const labelH = round3(fs * LSP + 0.01);
        const valueH = round3(lines.length * fs * LSP + 0.01);
        const rowH = Math.max(labelH, valueH);
        items.push({ r: r, rowH: rowH });
        totalH += rowH;
      }
      if (!ok) continue;
      totalH += (list.length - 1) * rowGap;
      if (totalH > fitH + 1e-6) continue;
      chosen = { fs: fs, labelW: labelW, gap: gap, valueW: valueW, rowGap: rowGap, items: items, totalH: totalH };
      break;
    }
    if (!chosen) return null;
    let y = box.y + PAD_Y + (valign === 'top' ? 0 : valign === 'bottom' ? fitH - chosen.totalH : (fitH - chosen.totalH) / 2);
    const els = [];
    chosen.items.forEach(function (it) {
      const r = it.r;
      els.push(makeText('lbl-' + (r.key || els.length), box.x, y, chosen.labelW, it.rowH, r.label, chosen.fs, LSP,
        labelBold ? 1 : 0, labelAlign));
      els.push(makeText('val-' + (r.key || els.length), box.x + chosen.labelW + chosen.gap, y, chosen.valueW, it.rowH,
        r.text, chosen.fs, LSP, valueBold ? 1 : 0, valueAlign, {
          field: r.field || (r.fields && r.fields[0]),
          fields: r.fields || (r.field ? [r.field] : undefined)
        }));
      y += it.rowH + chosen.rowGap;
    });
    return { els: els, fs: chosen.fs, totalH: chosen.totalH };
  }

  function fitTable(rows, box, opts) {
    const o = opts || {};
    const list = (rows || []).filter(function (r) { return r && r.text !== '' && r.text !== undefined; });
    if (!list.length) return null;
    const header = o.header && o.header.text ? o.header : null;
    const valign = o.valign || 'center';
    const maxFs = o.maxFs || 6.0;
    const labelBold = o.labelBold !== false;
    const valueBold = !!o.valueBold;
    const labelAlign = o.labelAlign || 'l';
    const valueAlign = o.valueAlign || 'r';
    const headerAlign = o.headerAlign || 'c';
    const fitH = box.h - 2 * PAD_Y;
    if (!(fitH > 0)) return null;
    let chosen = null;
    for (let fs = maxFs; fs >= MIN_FS - 1e-6; fs -= 0.05) {
      fs = round3(fs);
      if (fs + 1e-6 < MIN_FS) break;
      let ok = true;
      let headerLines = null;
      let headerH = 0;
      if (header) {
        headerLines = wrapLines(header.text, fs, true, box.w);
        if (!headerLines) continue;
        headerH = round3(headerLines.length * fs * LSP + 0.01);
      }
      let labelW = 0;
      for (let i = 0; i < list.length; i++) {
        if (!boxFitsText(list[i].label, fs, labelBold, box.w)) { ok = false; break; }
        labelW = Math.max(labelW, measure(list[i].label, fs, labelBold));
      }
      if (!ok) continue;
      labelW = ceil3(labelW);
      const gap = Math.max(0.25, fs * 0.18);
      const valueW = box.w - labelW - gap;
      if (!(valueW > 0.5)) continue;
      const rowGap = Math.max(0.08, Math.min(0.3, fs * 0.05));
      const headerGap = header ? Math.max(0.1, Math.min(0.3, fs * 0.08)) : 0;
      const items = [];
      let totalH = header ? headerH + headerGap : 0;
      for (let i = 0; i < list.length; i++) {
        const r = list[i];
        const lines = wrapLines(r.text, fs, valueBold, valueW);
        if (!lines) { ok = false; break; }
        const rowH = Math.max(round3(fs * LSP + 0.01), round3(lines.length * fs * LSP + 0.01));
        items.push({ r: r, rowH: rowH });
        totalH += rowH;
      }
      if (!ok) continue;
      totalH += (list.length - 1) * rowGap;
      if (totalH > fitH + 1e-6) continue;
      chosen = { fs: fs, headerLines: headerLines, headerH: headerH, headerGap: headerGap, labelW: labelW, gap: gap, valueW: valueW, rowGap: rowGap, items: items, totalH: totalH };
      break;
    }
    if (!chosen) return null;
    let y = box.y + PAD_Y + (valign === 'top' ? 0 : valign === 'bottom' ? fitH - chosen.totalH : (fitH - chosen.totalH) / 2);
    const els = [];
    if (header) {
      els.push(makeText('table-header', box.x, y, box.w, chosen.headerH, header.text, chosen.fs, LSP, 1, headerAlign, {
        field: header.fields && header.fields[0], fields: header.fields
      }));
      y += chosen.headerH + chosen.headerGap;
    }
    chosen.items.forEach(function (it) {
      const r = it.r;
      els.push(makeText('tbl-lbl-' + (r.key || els.length), box.x, y, chosen.labelW, it.rowH, r.label, chosen.fs, LSP,
        labelBold ? 1 : 0, labelAlign));
      els.push(makeText('tbl-val-' + (r.key || els.length), box.x + chosen.labelW + chosen.gap, y, chosen.valueW, it.rowH,
        r.text, chosen.fs, LSP, valueBold ? 1 : 0, valueAlign, {
          field: r.field || (r.fields && r.fields[0]),
          fields: r.fields || (r.field ? [r.field] : undefined)
        }));
      y += it.rowH + chosen.rowGap;
    });
    return { els: els, fs: chosen.fs, totalH: chosen.totalH };
  }

  function fitTwoCol(box, leftRows, rightRows, opts) {
    const o = opts || {};
    const gap = o.gap !== undefined ? o.gap : 0.5;
    const ratio = o.colRatio !== undefined ? o.colRatio : 0.5;
    const hasLeft = leftRows && leftRows.length > 0;
    const hasRight = rightRows && rightRows.length > 0;
    if (!hasLeft && !hasRight) return null;
    if (!hasLeft) {
      const right = fitStack(rightRows, box, o.rightOpts || {});
      return right ? { els: right.els, left: null, right: right } : null;
    }
    if (!hasRight) {
      const left = fitStack(leftRows, box, o.leftOpts || {});
      return left ? { els: left.els, left: left, right: null } : null;
    }
    const leftW = round3((box.w - gap) * ratio);
    const rightW = round3(box.w - gap - leftW);
    if (!(leftW > 0) || !(rightW > 0)) return null;
    const leftBox = { x: box.x, y: box.y, w: leftW, h: box.h };
    const rightBox = { x: box.x + leftW + gap, y: box.y, w: rightW, h: box.h };
    const left = fitStack(leftRows, leftBox, o.leftOpts || {});
    const right = fitStack(rightRows, rightBox, o.rightOpts || {});
    if (!left || !right) return null;
    return { els: left.els.concat(right.els), left: left, right: right };
  }

  /* ---------- Logo and code fitting ---------- */

  function fitLogoElement(logo, box) {
    if (!logo || !logo.src) return null;
    const aspect = +logo.aspect > 0 ? +logo.aspect : 1;
    let w, h;
    if (aspect >= 1) { h = Math.min(box.h, box.w / aspect); w = h * aspect; }
    else { w = Math.min(box.w, box.h * aspect); h = w / aspect; }
    if (!(w >= Fit.FLOORS.logo.minWmm - 1e-6) || !(h >= Fit.FLOORS.logo.minHmm - 1e-6)) return null;
    w = floor3(w); h = floor3(h);
    if (w < Fit.FLOORS.logo.minWmm - 1e-6 || h < Fit.FLOORS.logo.minHmm - 1e-6) return null;
    if (Math.abs(w / h - aspect) > Math.max(1e-3, aspect * 0.01)) {
      if (aspect >= 1) h = round3(w / aspect); else w = round3(h * aspect);
    }
    if (w < Fit.FLOORS.logo.minWmm - 1e-6 || h < Fit.FLOORS.logo.minHmm - 1e-6) return null;
    return {
      id: 'logo', type: 'image', x: round3(box.x + (box.w - w) / 2), y: round3(box.y + (box.h - h) / 2),
      w: round3(w), h: round3(h), src: String(logo.src), rot: 0, role: 'logo', field: 'logo',
      isLogo: true, required: false, logoAspect: aspect, fit: 0
    };
  }

  function fitLogoOrShop(box, logo, shopName, opts) {
    const o = opts || {};
    const logoEl = fitLogoElement(logo, box);
    if (logoEl) return { els: [logoEl], usedLogo: true, height: logoEl.h, width: logoEl.w };
    if (!shopName) return null;
    const stack = fitStack([{ key: 'shop', text: shopName, fields: ['shopName'], b: true, al: 'c' }], box, {
      align: 'c', maxFs: o.maxFs || 3.2, valign: 'center', minGap: 0.08
    });
    if (!stack) return null;
    return { els: stack.els, usedLogo: false, height: stack.totalH, width: box.w };
  }

  function fitCodeText(text, boxW, maxH) {
    if (!text) return null;
    for (let fs = 3.0; fs >= MIN_FS - 1e-6; fs -= 0.05) {
      fs = round3(fs);
      if (fs + 1e-6 < MIN_FS) break;
      const h = lineBox(fs, CODE_LSP);
      if (h > maxH + 1e-6) continue;
      if (!boxFitsText(text, fs, false, boxW)) continue;
      return { fs: fs, h: h };
    }
    return null;
  }

  function placeCode(box, codeW, codeH, textH, hasText, opts) {
    const o = opts || {};
    const gap = CODE_GAP;
    const totalH = codeH + (hasText ? gap + textH : 0);
    const align = o.align || 'center';
    const valign = o.valign || 'center';
    const textPos = o.textPos || 'below';
    const codeX = align === 'left' ? box.x : align === 'right' ? box.x + box.w - codeW : box.x + (box.w - codeW) / 2;
    let startY;
    if (valign === 'top') startY = box.y;
    else if (valign === 'bottom') startY = box.y + box.h - totalH;
    else startY = box.y + (box.h - totalH) / 2;
    let codeY, textY;
    if (hasText && textPos === 'above') {
      textY = startY;
      codeY = startY + textH + gap;
    } else {
      codeY = startY;
      textY = startY + codeH + gap;
    }
    return { codeX: codeX, codeY: codeY, textY: textY, totalH: totalH };
  }

  function tryFormat(format, code, box, showCodeText, fields, opts) {
    const o = opts || {};
    const dpi = o.dpi || DPI;
    const wantText = !!showCodeText && fields.codeText !== '';
    const gap = CODE_GAP;
    if (format === 'barcode') {
      const info = Fit.barcodeMetrics(code, { dpi: dpi, set: 'auto' });
      if (!info.ok) return null;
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
        let ct = null;
        if (wantText) {
          const maxTextH = box.h - Fit.FLOORS.barcode.minBarHeightMm - gap;
          if (maxTextH > 0) ct = fitCodeText(fields.codeText, box.w, maxTextH);
        }
        const textIncluded = !!ct;
        const availableH = box.h - (textIncluded ? gap + ct.h : 0);
        if (availableH + 1e-6 < Fit.FLOORS.barcode.minBarHeightMm) continue;
        const barH = floor3(Math.min(Fit.FLOORS.barcode.preferredBarHeightMm, availableH));
        if (barH + 1e-6 < Fit.FLOORS.barcode.minBarHeightMm) continue;
        const totalH = barH + (textIncluded ? gap + ct.h : 0);
        if (totalH > box.h + 1e-6) continue;
        const pos = placeCode(box, t.width, barH, textIncluded ? ct.h : 0, textIncluded, o);
        const codeEl = makeBarcodeElement(code, t.width, barH, t.tier, t.dots, info, pos.codeX, pos.codeY);
        const els = [codeEl];
        let codeTextEl = null;
        if (textIncluded) {
          codeTextEl = makeText('code-human', box.x, pos.textY, box.w, ct.h, fields.codeText, ct.fs, CODE_LSP, 0, 'c', {
            field: 'codeText', fields: ['codeText'], humanCode: true
          });
          els.push(codeTextEl);
        }
        return {
          ok: true, kind: 'barcode', els: els, codeEl: codeEl, codeTextEl: codeTextEl,
          codeTextIncluded: textIncluded, metrics: info, tier: t.tier, dots: t.dots,
          moduleMm: moduleMm, width: t.width, height: barH, barHeight: barH
        };
      }
      return null;
    }
    if (format === 'qr') {
      const info = Fit.qrMetrics(code, { dpi: dpi, ec: 'M', qz: 4 });
      if (!info.ok) return null;
      const side = ceil3(info.sideMm);
      if (side > box.w + 1e-6 || side > box.h + 1e-6) return null;
      let ct = null;
      if (wantText) {
        const maxTextH = box.h - side - gap;
        if (maxTextH > 0) ct = fitCodeText(fields.codeText, box.w, maxTextH);
      }
      const textIncluded = !!ct;
      const totalH = side + (textIncluded ? gap + ct.h : 0);
      if (totalH > box.h + 1e-6) return null;
      const pos = placeCode(box, side, side, textIncluded ? ct.h : 0, textIncluded, o);
      const codeEl = makeQrElement(code, side, info, pos.codeX, pos.codeY);
      const els = [codeEl];
      let codeTextEl = null;
      if (textIncluded) {
        codeTextEl = makeText('code-human', box.x, pos.textY, box.w, ct.h, fields.codeText, ct.fs, CODE_LSP, 0, 'c', {
          field: 'codeText', fields: ['codeText'], humanCode: true
        });
        els.push(codeTextEl);
      }
      return {
        ok: true, kind: 'qr', els: els, codeEl: codeEl, codeTextEl: codeTextEl,
        codeTextIncluded: textIncluded, metrics: info, tier: 'minimum', dots: info.moduleDots,
        moduleMm: info.moduleMm, side: side
      };
    }
    if (format === 'datamatrix') {
      const info = Fit.datamatrixMetrics(code, { dpi: dpi, qz: 1 });
      if (!info.ok) return null;
      const tiers = [
        { tier: 'preferred', side: ceil3(info.preferredSideMm), dots: info.preferredDotsPerModule },
        { tier: 'floor', side: ceil3(info.minSideMm), dots: info.minDotsPerModule }
      ];
      for (let i = 0; i < tiers.length; i++) {
        const t = tiers[i];
        if (!(t.side > 0) || !isFinite(t.side)) continue;
        if (t.side > box.w + 1e-6 || t.side > box.h + 1e-6) continue;
        let ct = null;
        if (wantText) {
          const maxTextH = box.h - t.side - gap;
          if (maxTextH > 0) ct = fitCodeText(fields.codeText, box.w, maxTextH);
        }
        const textIncluded = !!ct;
        const totalH = t.side + (textIncluded ? gap + ct.h : 0);
        if (totalH > box.h + 1e-6) continue;
        const pos = placeCode(box, t.side, t.side, textIncluded ? ct.h : 0, textIncluded, o);
        const codeEl = makeDataMatrixElement(code, t.side, t.tier, t.dots, info, pos.codeX, pos.codeY);
        const els = [codeEl];
        let codeTextEl = null;
        if (textIncluded) {
          codeTextEl = makeText('code-human', box.x, pos.textY, box.w, ct.h, fields.codeText, ct.fs, CODE_LSP, 0, 'c', {
            field: 'codeText', fields: ['codeText'], humanCode: true
          });
          els.push(codeTextEl);
        }
        return {
          ok: true, kind: 'datamatrix', els: els, codeEl: codeEl, codeTextEl: codeTextEl,
          codeTextIncluded: textIncluded, metrics: info, tier: t.tier, dots: t.dots,
          moduleMm: t.side / info.totalModulesPerSide, side: t.side
        };
      }
      return null;
    }
    return null;
  }

  function fitCode(code, box, codeType, showCodeText, fields, opts) {
    const o = opts || {};
    function withMeta(res, meta) {
      if (!res) return null;
      return Object.assign({}, res, meta);
    }
    if (codeType === 'barcode') {
      let r = tryFormat('barcode', code, box, showCodeText, fields, o);
      if (r) return withMeta(r, { barcodeFallback: false, qrFallback: false, fallbackNote: '' });
      r = tryFormat('datamatrix', code, box, showCodeText, fields, o);
      if (r) return withMeta(r, { barcodeFallback: true, qrFallback: false, fallbackNote: BARCODE_FALLBACK_NOTE });
      return { ok: false, error: CODE_DATA_FIT_NOTE };
    }
    if (codeType === 'qr') {
      let r = tryFormat('qr', code, box, showCodeText, fields, o);
      if (r) return withMeta(r, { barcodeFallback: false, qrFallback: false, fallbackNote: '' });
      r = tryFormat('datamatrix', code, box, showCodeText, fields, o);
      if (r) return withMeta(r, { barcodeFallback: false, qrFallback: true, fallbackNote: QR_FALLBACK_NOTE });
      return { ok: false, error: CODE_DATA_FIT_NOTE };
    }
    if (codeType === 'datamatrix') {
      const r = tryFormat('datamatrix', code, box, showCodeText, fields, o);
      if (r) return withMeta(r, { barcodeFallback: false, qrFallback: false, fallbackNote: '' });
      return { ok: false, error: CODE_DATA_FIT_NOTE };
    }
    let r = tryFormat('barcode', code, box, showCodeText, fields, o);
    if (r) return withMeta(r, { barcodeFallback: false, qrFallback: false, fallbackNote: '' });
    r = tryFormat('qr', code, box, showCodeText, fields, o);
    if (r) return withMeta(r, { barcodeFallback: false, qrFallback: false, fallbackNote: '' });
    r = tryFormat('datamatrix', code, box, showCodeText, fields, o);
    if (r) return withMeta(r, { barcodeFallback: true, qrFallback: false, fallbackNote: '' });
    return { ok: false, error: CODE_DATA_FIT_NOTE };
  }

  /* ---------- Row helpers ---------- */

  function activeVal(fields, active, key) {
    return active[key] && fields[key] !== '' ? fields[key] : '';
  }
  function rowItemPurity(fields, active, opts) {
    const item = activeVal(fields, active, 'item');
    const purity = activeVal(fields, active, 'purity');
    if (!item && !purity) return null;
    const parts = [], flds = [];
    if (item) { parts.push(item); flds.push('item'); }
    if (purity) { parts.push(purity); flds.push('purity'); }
    return Object.assign({ key: 'itemPurity', text: parts.join(' '), fields: flds, field: flds[0] }, opts || {});
  }
  function rowSingle(key, fields, active, opts) {
    const v = activeVal(fields, active, key);
    if (!v) return null;
    return Object.assign({ key: key, text: v, fields: [key], field: key }, opts || {});
  }
  function colRow(key, label, fields, active, opts) {
    const v = activeVal(fields, active, key);
    if (!v) return null;
    return Object.assign({ key: key, label: label, text: v, fields: [key], field: key }, opts || {});
  }
  function compact(list) { return list.filter(Boolean); }

  function combineCode(built, codeRes) {
    if (!codeRes || !codeRes.ok) return { error: (codeRes && codeRes.error) || CODE_DATA_FIT_NOTE };
    return {
      els: built.els.concat(codeRes.els || []),
      codeEl: codeRes.codeEl,
      codeTextEl: codeRes.codeTextEl || null,
      codeTextIncluded: !!codeRes.codeTextIncluded,
      kind: codeRes.kind,
      barcodeFallback: !!codeRes.barcodeFallback,
      qrFallback: !!codeRes.qrFallback,
      fallbackNote: codeRes.fallbackNote || '',
      dm: codeRes.kind === 'datamatrix' ? { side: codeRes.side, tier: codeRes.tier, metrics: codeRes.metrics } : null,
      barcode: codeRes.kind === 'barcode' ? {
        width: codeRes.width, height: codeRes.height, barHeight: codeRes.barHeight,
        tier: codeRes.tier, dots: codeRes.dots, moduleMm: codeRes.moduleMm, metrics: codeRes.metrics
      } : null,
      qr: codeRes.kind === 'qr' ? {
        side: codeRes.side, tier: codeRes.tier, dots: codeRes.dots,
        moduleMm: codeRes.moduleMm, metrics: codeRes.metrics
      } : null
    };
  }

  function elsBottom(els, baseY) {
    let bottom = baseY;
    (els || []).forEach(function (e) { if (e && e.y + e.h > bottom) bottom = e.y + e.h; });
    return bottom;
  }

  function buildLogoTopStack(ctx, box, rows, opts) {
    const gap = 0.15;
    const topBox = { x: box.x, y: box.y, w: box.w, h: Math.min(4.0, box.h * 0.5) };
    const top = fitLogoOrShop(topBox, ctx.logo, ctx.fields.shopName, { maxFs: 3.0 });
    if (!top) {
      const fallbackOpts = Object.assign({}, opts || {}, { align: 'c' });
      const stack = fitStack(rows, box, fallbackOpts);
      return stack ? { els: stack.els } : null;
    }
    const topH = elsBottom(top.els, box.y) - box.y;
    const stackBox = { x: box.x, y: box.y + topH + gap, w: box.w, h: box.h - topH - gap };
    if (!(stackBox.h > 0)) return null;
    const stack = fitStack(rows, stackBox, opts);
    if (!stack) return null;
    return { els: top.els.concat(stack.els) };
  }

  function buildLogoAndCode(ctx, box, codeType, showCodeText) {
    const gap = 0.15;
    function attempt(useLogo) {
      const topBox = { x: box.x, y: box.y, w: box.w, h: Math.min(4.0, box.h * 0.5) };
      let top = null;
      if (useLogo) {
        const le = fitLogoElement(ctx.logo, topBox);
        if (le) top = { els: [le] };
      }
      if (!top && ctx.fields.shopName) {
        const st = fitStack([{ key: 'shop', text: ctx.fields.shopName, fields: ['shopName'], b: true, al: 'c' }], topBox, {
          align: 'c', maxFs: 3.0, valign: 'center'
        });
        if (st) top = { els: st.els };
      }
      const topH = top ? elsBottom(top.els, box.y) - box.y : 0;
      const codeBox = top
        ? { x: box.x, y: box.y + topH + gap, w: box.w, h: box.h - topH - gap }
        : { x: box.x, y: box.y, w: box.w, h: box.h };
      if (!(codeBox.h > 0)) return null;
      const codeRes = fitCode(ctx.code, codeBox, codeType, showCodeText, ctx.fields, { dpi: ctx.dpi });
      if (!codeRes || !codeRes.ok) return { error: (codeRes && codeRes.error) || CODE_DATA_FIT_NOTE };
      return combineCode({ els: top ? top.els : [] }, codeRes);
    }
    let res = attempt(true);
    if (res) return res;
    res = attempt(false);
    return res;
  }

  function buildTextAboveCode(ctx, box, textRow, codeType, showCodeText, opts) {
    const gap = 0.15;
    const o = opts || {};
    const topBox = { x: box.x, y: box.y, w: box.w, h: Math.min(3.0, box.h * 0.4) };
    const top = fitStack([textRow], topBox, { align: o.align || 'c', maxFs: o.maxFs || 3.0, valign: 'center' });
    if (!top) return null;
    const topH = elsBottom(top.els, box.y) - box.y;
    const codeBox = { x: box.x, y: box.y + topH + gap, w: box.w, h: box.h - topH - gap };
    if (!(codeBox.h > 0)) return null;
    const codeRes = fitCode(ctx.code, codeBox, codeType, showCodeText, ctx.fields, { dpi: ctx.dpi });
    if (!codeRes || !codeRes.ok) return { error: (codeRes && codeRes.error) || CODE_DATA_FIT_NOTE };
    return combineCode({ els: top.els }, codeRes);
  }

  function buildCodeTextColumns(ctx, box, rightRows, codeType, showCodeText, opts) {
    const o = opts || {};
    const gap = o.gap !== undefined ? o.gap : 0.5;
    const ratio = o.colRatio !== undefined ? o.colRatio : 0.45;
    const leftW = round3((box.w - gap) * ratio);
    const rightW = round3(box.w - gap - leftW);
    if (!(leftW > 0) || !(rightW > 0)) return null;
    const hasText = rightRows && rightRows.length > 0;
    const codeBox = hasText ? { x: box.x, y: box.y, w: leftW, h: box.h } : box;
    const textBox = { x: box.x + leftW + gap, y: box.y, w: rightW, h: box.h };
    const codeRes = fitCode(ctx.code, codeBox, codeType, showCodeText, ctx.fields, { dpi: ctx.dpi });
    if (!codeRes || !codeRes.ok) return { error: (codeRes && codeRes.error) || CODE_DATA_FIT_NOTE };
    if (!hasText) return combineCode({ els: [] }, codeRes);
    const text = fitStack(rightRows, textBox, o.textOpts || {});
    if (!text) return null;
    return combineCode({ els: text.els }, codeRes);
  }

  function codeOn(ctx, box, opts) {
    return fitCode(ctx.code, box, ctx.codeType, ctx.showCodeText, ctx.fields, Object.assign({ dpi: ctx.dpi }, opts || {}));
  }

  function stackOn(ctx, box, rows, opts) {
    return fitStack(compact(rows), box, opts || {});
  }

  function columnsOn(ctx, box, rows, opts) {
    return fitColumns(compact(rows), box, opts || {});
  }

  function tableOn(ctx, box, rows, opts) {
    return fitTable(compact(rows), box, opts || {});
  }

  function twoColOn(ctx, box, leftRows, rightRows, opts) {
    return fitTwoCol(box, compact(leftRows), compact(rightRows), opts || {});
  }

  function codeAndStack(ctx, box, rows, opts, codeBox, codeOpts) {
    const st = stackOn(ctx, box, rows, opts);
    if (!st) return null;
    const cr = codeOn(ctx, codeBox || ctx.backBox, codeOpts);
    if (!cr || !cr.ok) return { error: (cr && cr.error) || CODE_DATA_FIT_NOTE };
    return combineCode({ els: st.els }, cr);
  }

  function stackAndCode(ctx, box, rows, opts, codeBox, codeOpts) {
    const cr = codeOn(ctx, codeBox || ctx.frontBox, codeOpts);
    if (!cr || !cr.ok) return { error: (cr && cr.error) || CODE_DATA_FIT_NOTE };
    const st = stackOn(ctx, box, rows, opts);
    if (!st) return null;
    return combineCode({ els: st.els }, cr);
  }

  function codeOnly(ctx, box, opts) {
    const cr = codeOn(ctx, box, opts);
    if (!cr || !cr.ok) return { error: (cr && cr.error) || CODE_DATA_FIT_NOTE };
    return combineCode({ els: [] }, cr);
  }

  function stackOnly(ctx, box, rows, opts) {
    const st = stackOn(ctx, box, rows, opts);
    if (!st) return null;
    return { els: st.els };
  }

  function columnsOnly(ctx, box, rows, opts) {
    const st = columnsOn(ctx, box, rows, opts);
    if (!st) return null;
    return { els: st.els };
  }

  function tableOnly(ctx, box, rows, opts) {
    const st = tableOn(ctx, box, rows, opts);
    if (!st) return null;
    return { els: st.els };
  }

  function twoColOnly(ctx, box, leftRows, rightRows, opts) {
    const st = twoColOn(ctx, box, leftRows, rightRows, opts);
    if (!st) return null;
    return { els: st.els };
  }

  function logoTopStackOnly(ctx, box, rows, opts) {
    const st = buildLogoTopStack(ctx, box, compact(rows), opts || {});
    if (!st) return null;
    return { els: st.els };
  }

  function logoAndCodeOnly(ctx, box) {
    const r = buildLogoAndCode(ctx, box, ctx.codeType, ctx.showCodeText);
    if (!r) return null;
    return r;
  }

  function textAboveCodeOnly(ctx, box, textRow, opts) {
    if (!textRow) return null;
    const r = buildTextAboveCode(ctx, box, textRow, ctx.codeType, ctx.showCodeText, opts || {});
    if (!r) return null;
    return r;
  }

  function codeTextColumnsOnly(ctx, box, rightRows, opts) {
    const r = buildCodeTextColumns(ctx, box, compact(rightRows), ctx.codeType, ctx.showCodeText, opts || {});
    if (!r) return null;
    return r;
  }

  const DEFAULT_PRIORITY = Object.freeze({
    item: 100, price: 90, netWeight: 90, grossWeight: 80, making: 80, huid: 80,
    shopName: 75, weight: 70, purity: 45
  });

  function rowItemPurityOpts(fields, active, opts) { return rowItemPurity(fields, active, opts); }

  const TEMPLATES = [
    {
      id: 't01-classic-left', layoutKey: 'classic-left-stack', name: 'Classic left stack + right code',
      summary: 'Three left-aligned lines on the front flap and a centred code on the back flap.',
      fields: ['item', 'purity', 'weight', 'price'],
      build: function (ctx) {
        const rows = [rowItemPurity(ctx.fields, ctx.active), rowSingle('weight', ctx.fields, ctx.active), rowSingle('price', ctx.fields, ctx.active)];
        return codeAndStack(ctx, ctx.frontBox, rows, { align: 'l' }, ctx.backBox);
      }
    },
    {
      id: 't02-classic-right', layoutKey: 'classic-right-stack', name: 'Left code + classic right stack',
      summary: 'Centred code on the front flap and three left-aligned lines on the back flap.',
      fields: ['item', 'purity', 'weight', 'price'],
      build: function (ctx) {
        const rows = [rowItemPurity(ctx.fields, ctx.active), rowSingle('weight', ctx.fields, ctx.active), rowSingle('price', ctx.fields, ctx.active)];
        return stackAndCode(ctx, ctx.backBox, rows, { align: 'l' }, ctx.frontBox);
      }
    },
    {
      id: 't03-columns-left', layoutKey: 'left-label-value-columns', name: 'Left label/value columns + right code',
      summary: 'Label/value columns on the front flap with bold right-aligned values and a centred code on the back.',
      fields: ['item', 'purity', 'weight', 'price'],
      build: function (ctx) {
        const rows = [
          colRow('itemPurity', 'Item', ctx.fields, ctx.active),
          colRow('weight', 'Weight', ctx.fields, ctx.active),
          colRow('price', 'Price', ctx.fields, ctx.active)
        ];
        const st = columnsOn(ctx, ctx.frontBox, rows, { labelBold: false, valueBold: true });
        if (!st) return null;
        const cr = codeOn(ctx, ctx.backBox);
        if (!cr || !cr.ok) return { error: (cr && cr.error) || CODE_DATA_FIT_NOTE };
        return combineCode({ els: st.els }, cr);
      }
    },
    {
      id: 't04-columns-right', layoutKey: 'right-label-value-columns', name: 'Left code + right label/value columns',
      summary: 'Centred code on the front flap and label/value columns with bold values on the back flap.',
      fields: ['item', 'purity', 'weight', 'price'],
      build: function (ctx) {
        const rows = [
          colRow('itemPurity', 'Item', ctx.fields, ctx.active),
          colRow('weight', 'Weight', ctx.fields, ctx.active),
          colRow('price', 'Price', ctx.fields, ctx.active)
        ];
        const st = columnsOn(ctx, ctx.backBox, rows, { labelBold: false, valueBold: true });
        if (!st) return null;
        const cr = codeOn(ctx, ctx.frontBox);
        if (!cr || !cr.ok) return { error: (cr && cr.error) || CODE_DATA_FIT_NOTE };
        return combineCode({ els: st.els }, cr);
      }
    },
    {
      id: 't05-logo-top-left', layoutKey: 'logo-top-left-stack', name: 'Logo top + left stack + right code',
      summary: 'Logo (or shop name) above two left-aligned lines on the front flap and a centred code on the back.',
      fields: ['shopName', 'item', 'purity', 'price'],
      build: function (ctx) {
        const rows = [rowItemPurity(ctx.fields, ctx.active), rowSingle('price', ctx.fields, ctx.active)];
        const st = logoTopStackOnly(ctx, ctx.frontBox, rows, { align: 'l' });
        if (!st) return null;
        const cr = codeOn(ctx, ctx.backBox);
        if (!cr || !cr.ok) return { error: (cr && cr.error) || CODE_DATA_FIT_NOTE };
        return combineCode({ els: st.els }, cr);
      }
    },
    {
      id: 't06-logo-top-right', layoutKey: 'logo-top-right-stack', name: 'Left code + logo top + right stack',
      summary: 'Centred code on the front flap and logo (or shop name) above two lines on the back flap.',
      fields: ['shopName', 'item', 'purity', 'price'],
      build: function (ctx) {
        const rows = [rowItemPurity(ctx.fields, ctx.active), rowSingle('price', ctx.fields, ctx.active)];
        const st = logoTopStackOnly(ctx, ctx.backBox, rows, { align: 'l' });
        if (!st) return null;
        const cr = codeOn(ctx, ctx.frontBox);
        if (!cr || !cr.ok) return { error: (cr && cr.error) || CODE_DATA_FIT_NOTE };
        return combineCode({ els: st.els }, cr);
      }
    },
    {
      id: 't07-shop-header-left', layoutKey: 'shop-header-left-stack', name: 'Shop header + left stack + right code',
      summary: 'Bold shop-name header above two left-aligned lines on the front flap and a centred code on the back.',
      fields: ['shopName', 'item', 'purity', 'price'],
      build: function (ctx) {
        const rows = [
          rowSingle('shopName', ctx.fields, ctx.active, { b: true }),
          rowItemPurity(ctx.fields, ctx.active),
          rowSingle('price', ctx.fields, ctx.active)
        ];
        return codeAndStack(ctx, ctx.frontBox, rows, { align: 'l' }, ctx.backBox);
      }
    },
    {
      id: 't08-shop-header-right', layoutKey: 'shop-header-right-stack', name: 'Left code + shop header + right stack',
      summary: 'Centred code on the front flap and a bold shop-name header above two lines on the back flap.',
      fields: ['shopName', 'item', 'purity', 'price'],
      build: function (ctx) {
        const rows = [
          rowSingle('shopName', ctx.fields, ctx.active, { b: true }),
          rowItemPurity(ctx.fields, ctx.active),
          rowSingle('price', ctx.fields, ctx.active)
        ];
        return stackAndCode(ctx, ctx.backBox, rows, { align: 'l' }, ctx.frontBox);
      }
    },
    {
      id: 't09-big-price-left', layoutKey: 'big-price-top-left', name: 'Big price top + left stack + right code',
      summary: 'Large centred price above two supporting lines on the front flap and a centred code on the back.',
      fields: ['item', 'purity', 'weight', 'price'],
      priority: { item: 100, price: 95, weight: 70, purity: 45 },
      build: function (ctx) {
        const rows = [
          rowSingle('price', ctx.fields, ctx.active, { b: true, al: 'c', ratio: 1.5 }),
          rowItemPurity(ctx.fields, ctx.active),
          rowSingle('weight', ctx.fields, ctx.active)
        ];
        return codeAndStack(ctx, ctx.frontBox, rows, { align: 'l' }, ctx.backBox);
      }
    },
    {
      id: 't10-big-price-right', layoutKey: 'big-price-top-right', name: 'Left code + big price top + right stack',
      summary: 'Centred code on the front flap and a large centred price above two lines on the back flap.',
      fields: ['item', 'purity', 'weight', 'price'],
      priority: { item: 100, price: 95, weight: 70, purity: 45 },
      build: function (ctx) {
        const rows = [
          rowSingle('price', ctx.fields, ctx.active, { b: true, al: 'c', ratio: 1.5 }),
          rowItemPurity(ctx.fields, ctx.active),
          rowSingle('weight', ctx.fields, ctx.active)
        ];
        return stackAndCode(ctx, ctx.backBox, rows, { align: 'l' }, ctx.frontBox);
      }
    },
    {
      id: 't11-big-weight-left', layoutKey: 'big-weight-left-column', name: 'Big weight left column + right stack + code',
      summary: 'Large weight in the left column, two supporting lines in the right column, and a centred code on the back.',
      fields: ['item', 'purity', 'weight', 'price'],
      priority: { item: 100, weight: 95, price: 90, purity: 45 },
      build: function (ctx) {
        const left = [rowSingle('weight', ctx.fields, ctx.active, { b: true, al: 'c', ratio: 1.3 })];
        const right = [rowItemPurity(ctx.fields, ctx.active), rowSingle('price', ctx.fields, ctx.active)];
        const st = twoColOn(ctx, ctx.frontBox, left, right, {
          colRatio: 0.5,
          leftOpts: { align: 'c' },
          rightOpts: { align: 'l' }
        });
        if (!st) return null;
        const cr = codeOn(ctx, ctx.backBox);
        if (!cr || !cr.ok) return { error: (cr && cr.error) || CODE_DATA_FIT_NOTE };
        return combineCode({ els: st.els }, cr);
      }
    },
    {
      id: 't12-big-item-left', layoutKey: 'big-item-top-left', name: 'Big item top + purity/price + right code',
      summary: 'Large item name above purity and a bold right-aligned price on the front flap, code on the back.',
      fields: ['item', 'purity', 'price'],
      priority: { item: 100, price: 90, purity: 45 },
      build: function (ctx) {
        const rows = [
          rowSingle('item', ctx.fields, ctx.active, { b: true, al: 'l', ratio: 1.5 }),
          rowSingle('purity', ctx.fields, ctx.active, { al: 'l' }),
          rowSingle('price', ctx.fields, ctx.active, { b: true, al: 'r' })
        ];
        return codeAndStack(ctx, ctx.frontBox, rows, { align: 'l' }, ctx.backBox);
      }
    },
    {
      id: 't13-gross-net-table-left', layoutKey: 'gross-net-less-table-left', name: 'Gross/net/less table + right code',
      summary: 'Gross, net and less weight table on the front flap with an optional item header, code on the back.',
      fields: ['item', 'purity', 'grossWeight', 'netWeight'],
      priority: { item: 100, netWeight: 90, grossWeight: 80, purity: 45 },
      build: function (ctx) {
        const header = rowItemPurity(ctx.fields, ctx.active);
        const rows = [
          colRow('grossWeight', 'Gross', ctx.fields, ctx.active),
          colRow('netWeight', 'Net', ctx.fields, ctx.active)
        ];
        if (ctx.active.grossWeight && ctx.active.netWeight) {
          const less = lessWeightText(ctx.fields);
          if (less) rows.push({ key: 'lessWeight', label: 'Less', text: less, fields: [], field: undefined });
        }
        const st = tableOn(ctx, ctx.frontBox, rows, { header: header, labelBold: true, valueBold: false });
        if (!st) return null;
        const cr = codeOn(ctx, ctx.backBox);
        if (!cr || !cr.ok) return { error: (cr && cr.error) || CODE_DATA_FIT_NOTE };
        return combineCode({ els: st.els }, cr);
      }
    },
    {
      id: 't14-gross-net-table-right', layoutKey: 'gross-net-less-table-right', name: 'Left code + gross/net/less table',
      summary: 'Centred code on the front flap and a gross, net and less weight table on the back flap.',
      fields: ['item', 'purity', 'grossWeight', 'netWeight'],
      priority: { item: 100, netWeight: 90, grossWeight: 80, purity: 45 },
      build: function (ctx) {
        const header = rowItemPurity(ctx.fields, ctx.active);
        const rows = [
          colRow('grossWeight', 'Gross', ctx.fields, ctx.active),
          colRow('netWeight', 'Net', ctx.fields, ctx.active)
        ];
        if (ctx.active.grossWeight && ctx.active.netWeight) {
          const less = lessWeightText(ctx.fields);
          if (less) rows.push({ key: 'lessWeight', label: 'Less', text: less, fields: [], field: undefined });
        }
        const st = tableOn(ctx, ctx.backBox, rows, { header: header, labelBold: true, valueBold: false });
        if (!st) return null;
        const cr = codeOn(ctx, ctx.frontBox);
        if (!cr || !cr.ok) return { error: (cr && cr.error) || CODE_DATA_FIT_NOTE };
        return combineCode({ els: st.els }, cr);
      }
    },
    {
      id: 't15-making-left', layoutKey: 'making-right-aligned-left', name: 'Making charges right stack + right code',
      summary: 'Right-aligned item, weight and bold making charges on the front flap and a centred code on the back.',
      fields: ['item', 'purity', 'weight', 'making'],
      priority: { item: 100, making: 80, weight: 70, purity: 45 },
      build: function (ctx) {
        const rows = [
          rowItemPurity(ctx.fields, ctx.active, { al: 'r' }),
          rowSingle('weight', ctx.fields, ctx.active, { al: 'r' }),
          rowSingle('making', ctx.fields, ctx.active, { al: 'r', b: true })
        ];
        return codeAndStack(ctx, ctx.frontBox, rows, { align: 'r' }, ctx.backBox);
      }
    },
    {
      id: 't16-making-right', layoutKey: 'making-right-aligned-right', name: 'Left code + making charges right stack',
      summary: 'Centred code on the front flap and right-aligned item, weight and making charges on the back flap.',
      fields: ['item', 'purity', 'weight', 'making'],
      priority: { item: 100, making: 80, weight: 70, purity: 45 },
      build: function (ctx) {
        const rows = [
          rowItemPurity(ctx.fields, ctx.active, { al: 'r' }),
          rowSingle('weight', ctx.fields, ctx.active, { al: 'r' }),
          rowSingle('making', ctx.fields, ctx.active, { al: 'r', b: true })
        ];
        return stackAndCode(ctx, ctx.backBox, rows, { align: 'r' }, ctx.frontBox);
      }
    },
    {
      id: 't17-weight-making-price-left', layoutKey: 'weight-making-left-big-price-right', name: 'Weight/making left + big price right + code',
      summary: 'Weight and making charges in the left column, large price in the right column, and code on the back.',
      fields: ['weight', 'making', 'price'],
      priority: { price: 95, making: 80, weight: 70 },
      build: function (ctx) {
        const left = [rowSingle('weight', ctx.fields, ctx.active), rowSingle('making', ctx.fields, ctx.active)];
        const right = [rowSingle('price', ctx.fields, ctx.active, { b: true, al: 'c', ratio: 1.3 })];
        const st = twoColOn(ctx, ctx.frontBox, left, right, {
          colRatio: 0.4,
          leftOpts: { align: 'l' },
          rightOpts: { align: 'c' }
        });
        if (!st) return null;
        const cr = codeOn(ctx, ctx.backBox);
        if (!cr || !cr.ok) return { error: (cr && cr.error) || CODE_DATA_FIT_NOTE };
        return combineCode({ els: st.els }, cr);
      }
    },
    {
      id: 't18-purity-badge-left', layoutKey: 'purity-badge-left', name: 'Purity badge + item/price + right code',
      summary: 'Inverted black purity badge above item and price on the front flap, code on the back.',
      fields: ['purity', 'item', 'price'],
      priority: { item: 100, price: 90, purity: 45 },
      build: function (ctx) {
        const rows = [
          rowSingle('purity', ctx.fields, ctx.active, { b: true, al: 'c', ratio: 1.2, inv: true }),
          rowSingle('item', ctx.fields, ctx.active),
          rowSingle('price', ctx.fields, ctx.active)
        ];
        return codeAndStack(ctx, ctx.frontBox, rows, { align: 'l' }, ctx.backBox);
      }
    },
    {
      id: 't19-purity-badge-right', layoutKey: 'purity-badge-right', name: 'Left code + purity badge + item/price',
      summary: 'Centred code on the front flap and an inverted black purity badge above item and price on the back.',
      fields: ['purity', 'item', 'price'],
      priority: { item: 100, price: 90, purity: 45 },
      build: function (ctx) {
        const rows = [
          rowSingle('purity', ctx.fields, ctx.active, { b: true, al: 'c', ratio: 1.2, inv: true }),
          rowSingle('item', ctx.fields, ctx.active),
          rowSingle('price', ctx.fields, ctx.active)
        ];
        return stackAndCode(ctx, ctx.backBox, rows, { align: 'l' }, ctx.frontBox);
      }
    },
    {
      id: 't20-huid-left', layoutKey: 'huid-bottom-centred-left', name: 'Centred stack + big HUID + right code',
      summary: 'Centred item and weight above a large bold HUID on the front flap, code on the back.',
      fields: ['item', 'purity', 'weight', 'huid'],
      priority: { item: 100, huid: 85, weight: 70, purity: 45 },
      build: function (ctx) {
        const rows = [
          rowItemPurity(ctx.fields, ctx.active, { al: 'c' }),
          rowSingle('weight', ctx.fields, ctx.active, { al: 'c' }),
          rowSingle('huid', ctx.fields, ctx.active, { al: 'c', b: true, ratio: 1.3 })
        ];
        return codeAndStack(ctx, ctx.frontBox, rows, { align: 'c' }, ctx.backBox);
      }
    },
    {
      id: 't21-huid-right', layoutKey: 'huid-bottom-centred-right', name: 'Left code + centred stack + big HUID',
      summary: 'Centred code on the front flap and centred item and weight above a large bold HUID on the back.',
      fields: ['item', 'purity', 'weight', 'huid'],
      priority: { item: 100, huid: 85, weight: 70, purity: 45 },
      build: function (ctx) {
        const rows = [
          rowItemPurity(ctx.fields, ctx.active, { al: 'c' }),
          rowSingle('weight', ctx.fields, ctx.active, { al: 'c' }),
          rowSingle('huid', ctx.fields, ctx.active, { al: 'c', b: true, ratio: 1.3 })
        ];
        return stackAndCode(ctx, ctx.backBox, rows, { align: 'c' }, ctx.frontBox);
      }
    },
    {
      id: 't22-logo-code-left', layoutKey: 'logo-code-left-stack-right', name: 'Logo + code left + bold stack right',
      summary: 'Logo (or shop name) above the code on the front flap and a bold-first stack on the back flap.',
      fields: ['shopName', 'item', 'purity', 'weight', 'price'],
      priority: { item: 100, price: 90, shopName: 75, weight: 70, purity: 45 },
      build: function (ctx) {
        const left = logoAndCodeOnly(ctx, ctx.frontBox);
        if (!left) return null;
        if (left.error) return left;
        const rows = [
          rowItemPurity(ctx.fields, ctx.active, { b: true }),
          rowSingle('weight', ctx.fields, ctx.active),
          rowSingle('price', ctx.fields, ctx.active)
        ];
        const st = stackOn(ctx, ctx.backBox, rows, { align: 'l' });
        if (!st) return null;
        return combineCode({ els: left.els.concat(st.els) }, {
          ok: true, kind: left.kind, codeEl: left.codeEl, codeTextEl: left.codeTextEl,
          codeTextIncluded: left.codeTextIncluded, barcodeFallback: left.barcodeFallback,
          qrFallback: left.qrFallback, fallbackNote: left.fallbackNote,
          dm: left.dm, barcode: left.barcode, qr: left.qr
        });
      }
    },
    {
      id: 't23-text-left-code-right-text', layoutKey: 'text-left-purity-above-code-right', name: 'Left stack + purity above code right',
      summary: 'Item, weight and price on the front flap; purity above the code on the back flap.',
      fields: ['item', 'purity', 'weight', 'price'],
      priority: { item: 100, price: 90, weight: 70, purity: 45 },
      build: function (ctx) {
        const rows = [
          rowSingle('item', ctx.fields, ctx.active),
          rowSingle('weight', ctx.fields, ctx.active),
          rowSingle('price', ctx.fields, ctx.active)
        ];
        const st = stackOn(ctx, ctx.frontBox, rows, { align: 'l' });
        if (!st) return null;
        const purity = rowSingle('purity', ctx.fields, ctx.active, { b: true, al: 'c' });
        const right = textAboveCodeOnly(ctx, ctx.backBox, purity, { align: 'c' });
        if (!right) return null;
        if (right.error) return right;
        return combineCode({ els: st.els.concat(right.els) }, {
          ok: true, kind: right.kind, codeEl: right.codeEl, codeTextEl: right.codeTextEl,
          codeTextIncluded: right.codeTextIncluded, barcodeFallback: right.barcodeFallback,
          qrFallback: right.qrFallback, fallbackNote: right.fallbackNote,
          dm: right.dm, barcode: right.barcode, qr: right.qr
        });
      }
    },
    {
      id: 't24-two-col-left-code-right', layoutKey: 'two-col-left-code-right', name: 'Two-column split left + right code',
      summary: 'Two columns on the front flap (item/weight and price/making) and a centred code on the back.',
      fields: ['item', 'purity', 'weight', 'price', 'making'],
      priority: { item: 100, price: 90, making: 80, weight: 70, purity: 45 },
      build: function (ctx) {
        const left = [rowItemPurity(ctx.fields, ctx.active), rowSingle('weight', ctx.fields, ctx.active)];
        const right = [rowSingle('price', ctx.fields, ctx.active), rowSingle('making', ctx.fields, ctx.active)];
        const st = twoColOn(ctx, ctx.frontBox, left, right, {
          colRatio: 0.55,
          leftOpts: { align: 'l' },
          rightOpts: { align: 'l' }
        });
        if (!st) return null;
        const cr = codeOn(ctx, ctx.backBox);
        if (!cr || !cr.ok) return { error: (cr && cr.error) || CODE_DATA_FIT_NOTE };
        return combineCode({ els: st.els }, cr);
      }
    },
    {
      id: 't25-two-col-both-sides', layoutKey: 'two-col-both-sides', name: 'Two columns on both flaps',
      summary: 'Two columns on the front flap and two columns on the back flap with the code beside shop name and HUID.',
      fields: ['item', 'purity', 'weight', 'price', 'making', 'shopName', 'huid'],
      priority: { item: 100, price: 90, making: 80, huid: 80, shopName: 75, weight: 70, purity: 45 },
      build: function (ctx) {
        const left = [rowItemPurity(ctx.fields, ctx.active), rowSingle('weight', ctx.fields, ctx.active)];
        const right = [rowSingle('price', ctx.fields, ctx.active), rowSingle('making', ctx.fields, ctx.active)];
        const front = twoColOn(ctx, ctx.frontBox, left, right, {
          colRatio: 0.5,
          leftOpts: { align: 'l' },
          rightOpts: { align: 'l' }
        });
        if (!front) return null;
        const backRows = [rowSingle('shopName', ctx.fields, ctx.active), rowSingle('huid', ctx.fields, ctx.active)];
        const back = codeTextColumnsOnly(ctx, ctx.backBox, backRows, {
          colRatio: 0.64,
          textOpts: { align: 'l' }
        });
        if (!back) return null;
        if (back.error) return back;
        return combineCode({ els: front.els.concat(back.els) }, {
          ok: true, kind: back.kind, codeEl: back.codeEl, codeTextEl: back.codeTextEl,
          codeTextIncluded: back.codeTextIncluded, barcodeFallback: back.barcodeFallback,
          qrFallback: back.qrFallback, fallbackNote: back.fallbackNote,
          dm: back.dm, barcode: back.barcode, qr: back.qr
        });
      }
    }
  ];

  const DESIGNS = TEMPLATES.map(function (t, i) {
    const number = i + 1;
    return Object.freeze({
      id: t.id, number: number, layoutId: number, layoutKey: t.layoutKey,
      layoutName: t.name, contentId: t.id,
      name: String(number).padStart(2, '0') + ' · ' + t.name,
      summary: t.summary
    });
  });
  Object.freeze(DESIGNS);

  const LAYOUTS = Object.freeze(TEMPLATES.map(function (t, i) {
    return Object.freeze({ id: i + 1, key: t.layoutKey, name: t.name, summary: t.summary });
  }));
  const CONTENT_SETS = Object.freeze(TEMPLATES.map(function (t, i) {
    return Object.freeze({ id: t.id, name: t.name, fields: Object.freeze(t.fields.slice()) });
  }));

  function fieldsFromEls(els) {
    const out = [];
    (els || []).forEach(function (e) {
      if (e.type !== 'text') return;
      if (Array.isArray(e.fields)) {
        e.fields.forEach(function (k) { if (out.indexOf(k) < 0) out.push(k); });
      } else if (e.field && out.indexOf(e.field) < 0) out.push(e.field);
    });
    return out;
  }

  function compileSample(designId, size, fieldsInput, options) {
    const design = DESIGNS.find(function (d) { return d.id === designId || d.number === designId; });
    if (!design) return { ok: false, designId: designId, reason: 'Unknown sample template "' + designId + '"', blockers: [] };
    const template = TEMPLATES.find(function (t) { return t.id === design.id; });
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
    if (fields.code.trim() === '') return { ok: false, designId: design.id, design: design, reason: 'Code is required', blockers: [] };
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

    const showCodeText = !!opts.showCodeText;
    const logo = opts.logo && opts.logo.src ? opts.logo : null;
    const contentFields = template.fields.filter(function (k) { return fields[k] !== ''; });
    const active = {};
    contentFields.forEach(function (k) { active[k] = true; });
    const priority = Object.assign({}, DEFAULT_PRIORITY, template.priority || {});
    const dropOrder = contentFields.slice().sort(function (a, b) { return priority[a] - priority[b]; });
    const initialCodeText = showCodeText && fields.codeText !== '';
    const droppedFields = [];
    let lastBlockers = [];
    let lastCodeError = null;

    const ctx = {
      w: w, h: h, dpi: dpi, fields: fields, code: fields.code,
      codeType: codeType, showCodeText: showCodeText, logo: logo,
      active: active, frontBox: frontBox, backBox: backBox,
      front: front, back: back, area: A
    };

    function finish(built, preflight) {
      const included = fieldsFromEls(built.els);
      const orderedIncluded = [];
      template.fields.forEach(function (k) { if (included.indexOf(k) >= 0) orderedIncluded.push(k); });
      if (included.indexOf('codeText') >= 0) orderedIncluded.push('codeText');
      const dropped = droppedFields.slice();
      if (initialCodeText && !built.codeTextIncluded) dropped.push('codeText');
      const labels = dropped.map(function (k) { return FIELD_LABELS[k] || k; });
      const dropNote = labels.length ? 'Omitted to fit: ' + labels.join(', ') : '';
      const codeNote = built.fallbackNote || '';
      const note = [codeNote, dropNote].filter(Boolean).join(' ');
      const trialLabel = Object.assign({}, label, { els: built.els });
      return {
        ok: true, designId: design.id, number: design.number, designName: design.name,
        design: design, size: [w, h], w: w, h: h, dpi: dpi, label: trialLabel, els: built.els,
        code: built.codeEl, codeText: built.codeTextEl || null, codeType: codeType,
        codeUsed: built.kind, barcodeFallback: !!built.barcodeFallback,
        qrFallback: !!built.qrFallback, codeNote: codeNote, contentSet: design.contentId,
        layoutId: design.layoutId, layoutKey: design.layoutKey,
        includedFields: orderedIncluded, droppedFields: dropped, note: note,
        dm: built.dm || null, barcode: built.barcode || null, qr: built.qr || null,
        preflight: preflight,
        printable: {
          total: A.tailStart, front: A.fold, back: A.tailStart - A.fold,
          tail: A.tail, top: sideY, bottom: +A.bottom || 0
        },
        reason: null, blockers: []
      };
    }

    for (let step = 0; step <= dropOrder.length; step++) {
      const built = template.build(ctx);
      if (built && built.error) {
        lastCodeError = built.error;
      } else if (built && built.els) {
        const trial = Object.assign({}, label, { els: built.els });
        const pf = Fit.preflight(trial, { dpi: dpi, measureText: opts.measureText });
        if (pf.ok) return finish(built, pf);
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
      reason: lastCodeError || ('No layout fits: ' + ((lastBlockers[0] && lastBlockers[0].message) || 'Required content exceeds the printable flaps')),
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
    DESIGNS: DESIGNS, LAYOUTS: LAYOUTS, CONTENT_SETS: CONTENT_SETS,
    SAMPLE_FIELDS: SAMPLE_FIELDS, CODE_TYPES: CODE_TYPES,
    BARCODE_FALLBACK_NOTE: BARCODE_FALLBACK_NOTE, QR_FALLBACK_NOTE: QR_FALLBACK_NOTE,
    CODE_DATA_FIT_NOTE: CODE_DATA_FIT_NOTE,
    SAMPLE_SIZES: Object.freeze([[92, 12], [100, 15]]),
    JEWEL_SIZES: Fit.JEWEL_SIZES, DPI: DPI, MARGIN: MARGIN, MIN_FS: MIN_FS,
    PRINT_WIDTH_OVERRIDES: PRINT_WIDTH_OVERRIDES,
    printWidthFor: printWidthFor, compileSample: compileSample, compileAll: compileAll
  });
});

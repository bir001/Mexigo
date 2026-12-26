/* Quick Labels fit engine and compiler (UI-free).
   Works in the browser as window.MX_LABEL_FIT and in plain Node via require().
   Geometry mirrors labeldesign.js (LD.area / LD.getPrintArea / LD.bbox), and the
   compiled elements use the existing label element schema. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./label-codecs.js'));
  else root.MX_LABEL_FIT = factory(root.MX_LABEL_CODECS);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Codecs) {
  'use strict';
  if (!Codecs) throw new Error('MX_LABEL_CODECS must be loaded before label-fit.js');

  const FONTS = Object.freeze({
    sans: 'system-ui,"Noto Sans","Noto Sans Devanagari",sans-serif',
    serif: 'Georgia,"Noto Serif",serif',
    mono: '"Courier New",monospace'
  });

  // Keep the stock list and rat-tail sizes in sync with labeldesign.js.
  const TAG_SIZES = Object.freeze([
    [100, 15], [100, 12], [92, 15], [92, 12], [90, 15], [90, 12], [63, 11],
    [50, 50], [50, 25], [38, 25]
  ]);
  const JEWEL_SIZES = Object.freeze([
    [100, 15], [100, 12], [92, 15], [92, 12], [90, 15], [90, 12], [63, 11]
  ]);

  const SAFE_EDGE_MM = 0.8;
  const CAP_RATIO = 0.72;
  const GEO_EPS = 1e-4;
  const FLOOR_EPS = 1e-6;

  const FLOORS = Object.freeze({
    safeEdgeMm: SAFE_EDGE_MM,
    text: Object.freeze({
      secondaryFsMm: 1.8,
      secondaryCapMm: 1.5,
      requiredFsMm: 2.2,
      requiredCapMm: 1.8,
      humanCodeFsMm: 1.8
    }),
    barcode: Object.freeze({
      minModuleMm: 0.25,
      minDots: 2,
      preferredModuleMm: 0.33,
      preferredDots: 3,
      quietModulesEach: 10,
      minBarHeightMm: 6,
      preferredBarHeightMm: 8
    }),
    qr: Object.freeze({
      minModuleMm: 0.33,
      minDots: 3,
      quietModulesEach: 4,
      ec: 'M'
    }),
    datamatrix: Object.freeze({
      minModuleMm: 0.25,
      minDots: 2,
      preferredModuleMm: 0.33,
      preferredDots: 3,
      quietModulesEach: 1
    }),
    logo: Object.freeze({ minWmm: 4, minHmm: 4 })
  });

  // fs * CAP_RATIO must clear the rendered cap-height floor, so the effective
  // font-size floor is stricter than the nominal fs number in the table.
  const EFFECTIVE_TEXT_FLOORS = Object.freeze({
    primary: Math.max(FLOORS.text.requiredFsMm, FLOORS.text.requiredCapMm / CAP_RATIO),
    secondary: Math.max(FLOORS.text.secondaryFsMm, FLOORS.text.secondaryCapMm / CAP_RATIO)
  });

  const TEXT_SIZES = Object.freeze({
    primary: 2.6,
    secondary: 2.2,
    lsp: 1.2
  });

  const LAYOUT_SPACING = Object.freeze({
    fieldGap: 0.25,
    logoGap: 0.6,
    codeGap: 1.2
  });

  const PRIMARY_FIELDS = Object.freeze([
    'shopName', 'huid', 'grossWeight', 'netWeight', 'weight', 'price'
  ]);

  const FIELD_DEFS = Object.freeze([
    Object.freeze({ key: 'shopName', label: 'Shop name' }),
    Object.freeze({ key: 'item', label: 'Item' }),
    Object.freeze({ key: 'material', label: 'Material' }),
    Object.freeze({ key: 'purity', label: 'Purity' }),
    Object.freeze({ key: 'huid', label: 'HUID' }),
    Object.freeze({ key: 'grossWeight', label: 'Gross weight' }),
    Object.freeze({ key: 'netWeight', label: 'Net weight' }),
    Object.freeze({ key: 'weight', label: 'Weight' }),
    Object.freeze({ key: 'making', label: 'Making charge' }),
    Object.freeze({ key: 'price', label: 'Price' }),
    Object.freeze({ key: 'skuRef', label: 'SKU / reference' }),
    Object.freeze({ key: 'codeText', label: 'Human-readable code' })
  ]);
  const FIELD_ORDER = FIELD_DEFS.map(function (d) { return d.key; });
  const FIELD_BY_KEY = FIELD_DEFS.reduce(function (o, d) { o[d.key] = d; return o; }, {});
  const PRIMARY_FIELD_SET = new Set(PRIMARY_FIELDS);

  const DESIGN_TEMPLATES = Object.freeze([
    Object.freeze({
      id: 'stack',
      name: 'Stacked form label',
      family: 'stack',
      slots: Object.freeze(['shopName', 'logo', 'fields', 'code']),
      symbologies: Object.freeze(['barcode', 'qr', 'datamatrix']),
      arrangements: Object.freeze(['side', 'stack']),
      textSizes: TEXT_SIZES,
      spacing: LAYOUT_SPACING,
      floors: FLOORS
    })
  ]);
  const TEMPLATE_BY_ID = DESIGN_TEMPLATES.reduce(function (o, t) { o[t.id] = t; return o; }, {});

  function isObject(v) {
    return v !== null && typeof v === 'object' && !Array.isArray(v);
  }

  function finitePositive(v) {
    const n = +v;
    return isFinite(n) && n > 0 ? n : null;
  }

  function round3(v) {
    return Math.round(v * 1000) / 1000;
  }

  /* ---------- Existing print geometry (mirrors labeldesign.js) ---------- */

  function isJewel(w, h) {
    return JEWEL_SIZES.some(function (s) {
      return Math.abs(s[0] - (+w || 0)) < 0.51 && Math.abs(s[1] - (+h || 0)) < 0.51;
    });
  }

  function geomFor(w, h) {
    if (!isJewel(w, h)) return null;
    const pw = +w >= 90 ? 55 : +w >= 62 ? 38 : Math.min(+w, Math.round(+w * 0.6 * 10) / 10);
    const printW = Math.max(10, Math.min(+w, pw));
    return {
      printW: +printW.toFixed(1),
      fold: +(printW / 2).toFixed(1),
      tail: +(Math.max(0, +w - printW)).toFixed(1)
    };
  }

  function area(T) {
    const t = T || {};
    const g = t.rattail || geomFor(t.w, t.h);
    const w = g ? Math.min(+t.w || 0, +g.printW || 0) : (+t.w || 0);
    return {
      x: 0, y: 0, w: w, h: +t.h || 0,
      fold: g ? +g.fold || 0 : 0,
      tail: g ? +g.tail || 0 : 0,
      rat: !!g
    };
  }

  function getPrintArea(T) {
    const t = T || {};
    const w = Math.max(1, +t.w || 1);
    const h = Math.max(1, +t.h || 1);
    const base = area(t);
    const g = t.printArea || {};
    const has = function (k) {
      return g[k] !== undefined && g[k] !== null && g[k] !== '' && isFinite(+g[k]);
    };
    let fold = has('fold') ? +g.fold : has('front') ? +g.front : base.fold;
    let tailStart = has('tailStart') ? +g.tailStart : has('back') ? fold + +g.back : has('tail') ? w - +g.tail : base.w;
    if (!base.rat) {
      fold = w / 2;
      tailStart = w;
    }
    fold = Math.max(base.rat ? 1 : 0, Math.min(w, fold));
    tailStart = Math.max(fold, Math.min(w, tailStart));
    let top = has('top') ? +g.top : 0;
    let bottom = has('bottom') ? +g.bottom : 0;
    top = Math.max(0, Math.min(h, top));
    bottom = Math.max(0, Math.min(h - top, bottom));
    return {
      fold: fold, tailStart: tailStart, printW: tailStart,
      front: fold, back: Math.max(0, tailStart - fold), tail: Math.max(0, w - tailStart),
      top: top, bottom: bottom, w: w, h: h, rat: base.rat
    };
  }

  function elDim(e) {
    if (!e || e.type !== 'line') return { w: +e.w || 0, h: +e.h || 0 };
    const w = +e.w || 0;
    const h = +e.h || 0;
    const d = Math.max(0.2, +e.sw || 0.3) + 1;
    return +e.vert ? { w: Math.max(w, d), h: h } : { w: w, h: Math.max(h, d) };
  }

  function bbox(e) {
    const d = elDim(e);
    const a = (+e.rot || 0) * Math.PI / 180;
    const cx = e.x + e.w / 2;
    const cy = e.y + e.h / 2;
    const co = Math.abs(Math.cos(a));
    const si = Math.abs(Math.sin(a));
    const w = d.w * co + d.h * si;
    const h = d.w * si + d.h * co;
    return { x: cx - w / 2, y: cy - h / 2, w: w, h: h };
  }

  // Safe boxes already include the 0.8 mm edge inset. Rat-tail front and back
  // flaps are separate regions; the fold and the tail are never usable.
  function safeRegions(T) {
    const A = getPrintArea(T);
    const y0 = A.top + SAFE_EDGE_MM;
    const y1 = A.h - A.bottom - SAFE_EDGE_MM;
    const h = y1 - y0;
    const regions = [];
    if (h > 0) {
      if (A.rat) {
        const fw = A.fold - 2 * SAFE_EDGE_MM;
        const bw = A.tailStart - A.fold - 2 * SAFE_EDGE_MM;
        if (fw > 0) regions.push({ id: 'front', x: SAFE_EDGE_MM, y: y0, w: fw, h: h });
        if (bw > 0) regions.push({ id: 'back', x: A.fold + SAFE_EDGE_MM, y: y0, w: bw, h: h });
      } else {
        const fw = A.w - 2 * SAFE_EDGE_MM;
        if (fw > 0) regions.push({ id: 'full', x: SAFE_EDGE_MM, y: y0, w: fw, h: h });
      }
    }
    return { area: A, regions: regions };
  }

  function pickRegion(regions) {
    if (!regions || !regions.length) return null;
    let best = regions[0];
    for (let i = 1; i < regions.length; i++) {
      const r = regions[i];
      if (r.w * r.h > best.w * best.h + 1e-9) best = r;
    }
    return best;
  }

  /* ---------- Text measurement and wrapping ---------- */

  function charRatio(ch) {
    const cp = ch.codePointAt(0);
    if (cp > 126) return 0.72;
    if (ch === ' ') return 0.32;
    if ('.liI!:;|,\''.indexOf(ch) >= 0) return 0.3;
    if ('ftrj'.indexOf(ch) >= 0) return 0.4;
    if ('mwMW@%#'.indexOf(ch) >= 0) return 0.88;
    if (ch >= '0' && ch <= '9') return 0.62;
    if (ch >= 'A' && ch <= 'Z') return 0.68;
    if (ch >= 'a' && ch <= 'z') return 0.56;
    return 0.68;
  }

  // Conservative fallback so plain Node / missing canvas still solves fit.
  function modelMeasureText(text, fsMm, style) {
    const s = String(text == null ? '' : text);
    let ratio = 0;
    for (const ch of s) ratio += charRatio(ch);
    const weight = style && (style.b || style.bold) ? 1.04 : 1;
    return ratio * (+fsMm || 0) * weight;
  }

  function createMeasurer(injected) {
    if (typeof injected === 'function') return injected;
    let ctx = null;
    try {
      if (typeof document !== 'undefined' && document && typeof document.createElement === 'function') {
        const cv = document.createElement('canvas');
        const c = cv && typeof cv.getContext === 'function' ? cv.getContext('2d') : null;
        if (c && typeof c.measureText === 'function') ctx = c;
      }
    } catch (e) { ctx = null; }
    if (!ctx) return modelMeasureText;
    return function (text, fsMm, style) {
      try {
        style = style || {};
        ctx.font = (style.i ? 'italic ' : '') + (style.b ? 700 : 500) + ' ' +
          (+fsMm || 0) + 'px ' + (FONTS[style.font] || FONTS.sans);
        const m = ctx.measureText(String(text == null ? '' : text));
        if (m && isFinite(+m.width)) return +m.width;
      } catch (e) {}
      return modelMeasureText(text, fsMm, style);
    };
  }

  function textLineWidth(measure, text, fs, style) {
    const tr = +(style && style.ltr) || 0;
    let w = +measure(String(text == null ? '' : text), fs, style);
    if (!isFinite(w)) w = modelMeasureText(text, fs, style);
    if (tr) w += tr * Math.max(0, [...String(text)].length - 1);
    return w;
  }

  // Matches LD.wrap: split paragraphs, keep words intact, wrap on spaces.
  function wrapText(measure, text, fs, width, style) {
    const out = [];
    const st = style || {};
    String(text == null ? '' : text).split('\n').forEach(function (par) {
      let cur = '';
      par.split(' ').forEach(function (wd) {
        const x = cur ? cur + ' ' + wd : wd;
        if (textLineWidth(measure, x, fs, st) <= width || !cur) cur = x;
        else { out.push(cur); cur = wd; }
      });
      out.push(cur);
    });
    return out;
  }

  /* ---------- Verified format metrics ---------- */

  function normalizeFormatId(name) {
    let id = Codecs.normalizeFormat(name);
    if (id) return id;
    const raw = String(name == null ? '' : name).trim().toLowerCase();
    if (raw === 'barcode' || raw === '1d' || raw === '1d-barcode') return 'code128';
    return null;
  }

  function targetInfo(name) {
    const id = normalizeFormatId(name);
    if (id) return { ok: true, format: id, symbology: id === 'qr' ? 'qr' : 'barcode' };
    const raw = String(name == null ? '' : name);
    const sk = Codecs.skippedFormat(raw);
    if (sk) {
      return {
        ok: false, format: null, skipped: sk,
        error: sk.name + ' (' + raw + ') is skipped: ' + sk.reason
      };
    }
    return {
      ok: false, format: null,
      error: 'Unsupported symbology "' + raw + '"; verified formats are ' + Codecs.FORMAT_IDS.join(', ')
    };
  }

  function resolveTarget(input) {
    const has = function (k) { return input[k] !== undefined && input[k] !== null && input[k] !== ''; };
    const raw = has('format') ? input.format
      : (has('symbology') ? input.symbology : (has('codeType') ? input.codeType : 'barcode'));
    const t = targetInfo(raw);
    t.raw = raw;
    return t;
  }

  function dotThreshold(dpi, floorMm, floorDots) {
    const d = +dpi > 0 ? +dpi : 203;
    const dots = Math.max(floorDots, Math.ceil(floorMm * d / 25.4 - 1e-9));
    return { dots: dots, mm: dots * 25.4 / d };
  }

  // Legacy export: Code 128 metadata at the preferred/floor dot thresholds.
  function code128Info(value, opts) {
    return formatMetrics('code128', value, opts || {});
  }

  function barcodeMetrics(value, opts) {
    return formatMetrics('code128', value, opts || {});
  }

  function formatMetrics(format, value, opts) {
    const o = opts || {};
    const id = normalizeFormatId(format);
    if (!id) {
      const ti = targetInfo(format);
      return { ok: false, format: null, error: ti.error, skipped: ti.skipped || undefined };
    }
    const dpi = finitePositive(o.dpi) || 203;
    if (id === 'qr') return qrMetrics(value, Object.assign({}, o, { dpi: dpi }));
    if (id === 'datamatrix') return datamatrixMetrics(value, Object.assign({}, o, { dpi: dpi }));
    const info = Codecs.metrics(id, value, o);
    if (!info.ok) return info;
    const min = dotThreshold(dpi, FLOORS.barcode.minModuleMm, FLOORS.barcode.minDots);
    const pref = dotThreshold(dpi, FLOORS.barcode.preferredModuleMm, FLOORS.barcode.preferredDots);
    return Object.assign({}, info, {
      dpi: dpi,
      minDotsPerModule: min.dots,
      preferredDotsPerModule: pref.dots,
      minModuleMm: min.mm,
      preferredModuleMm: pref.mm,
      minWidthDots: info.totalModules * min.dots,
      preferredWidthDots: info.totalModules * pref.dots,
      minWidthMm: info.totalModules * min.mm,
      preferredWidthMm: info.totalModules * pref.mm,
      minQuietZoneEachMm: info.quietModulesEach * min.mm,
      preferredQuietZoneEachMm: info.quietModulesEach * pref.mm
    });
  }

  /* ---------- QR metadata (ECC M, byte mode) ---------- */

  function qrInfo(value, opts) {
    const o = opts || {};
    const ec = o.ec === undefined ? 'M' : String(o.ec).toUpperCase();
    if (ec !== 'M') return { ok: false, format: 'qr', error: 'QR error correction must be ECC M' };
    const info = Codecs.qrInfo(value, { ec: 'M', qz: o.qz });
    if (!info.ok) return { ok: false, format: 'qr', error: info.error };
    return info;
  }

  function qrMetrics(value, opts) {
    const o = opts || {};
    const dpi = finitePositive(o.dpi) || 203;
    const info = qrInfo(value, { ec: o.ec === undefined ? 'M' : o.ec, qz: o.qz === undefined ? 4 : o.qz });
    if (!info.ok) return info;
    const min = dotThreshold(dpi, FLOORS.qr.minModuleMm, FLOORS.qr.minDots);
    return Object.assign({}, info, {
      dpi: dpi,
      moduleDots: min.dots,
      moduleMm: min.mm,
      sideDots: info.totalModulesPerSide * min.dots,
      sideMm: info.totalModulesPerSide * min.mm,
      widthMm: info.totalModulesPerSide * min.mm,
      quietZoneEachMm: info.quietModulesEach * min.mm
    });
  }

  /* ---------- Data Matrix metadata (ECC200, digits only, 10x10 to 16x16) ---------- */

  function datamatrixInfo(value, opts) {
    const o = opts || {};
    const qz = o.qz === undefined ? FLOORS.datamatrix.quietModulesEach : o.qz;
    const info = Codecs.datamatrixInfo(value, { qz: qz });
    if (!info.ok) return info;
    return info;
  }

  function datamatrixMetrics(value, opts) {
    const o = opts || {};
    const dpi = finitePositive(o.dpi) || 203;
    const qz = o.qz === undefined ? FLOORS.datamatrix.quietModulesEach : o.qz;
    const info = datamatrixInfo(value, { qz: qz });
    if (!info.ok) return info;
    const min = dotThreshold(dpi, FLOORS.datamatrix.minModuleMm, FLOORS.datamatrix.minDots);
    const pref = dotThreshold(dpi, FLOORS.datamatrix.preferredModuleMm, FLOORS.datamatrix.preferredDots);
    const total = info.totalModulesPerSide;
    return Object.assign({}, info, {
      dpi: dpi,
      minDotsPerModule: min.dots,
      preferredDotsPerModule: pref.dots,
      minModuleMm: min.mm,
      preferredModuleMm: pref.mm,
      minSideDots: total * min.dots,
      preferredSideDots: total * pref.dots,
      minSideMm: total * min.mm,
      preferredSideMm: total * pref.mm,
      minWidthDots: total * min.dots,
      preferredWidthDots: total * pref.dots,
      minWidthMm: total * min.mm,
      preferredWidthMm: total * pref.mm,
      minHeightDots: total * min.dots,
      preferredHeightDots: total * pref.dots,
      minHeightMm: total * min.mm,
      preferredHeightMm: total * pref.mm,
      moduleDots: pref.dots,
      moduleMm: pref.mm,
      sideDots: total * pref.dots,
      sideMm: total * pref.mm,
      widthMm: total * pref.mm,
      heightMm: total * pref.mm,
      minQuietZoneEachMm: info.quietModulesEach * min.mm,
      preferredQuietZoneEachMm: info.quietModulesEach * pref.mm,
      quietZoneEachMm: info.quietModulesEach * pref.mm
    });
  }

  /* ---------- Public width report ---------- */

  function resolvePayloads(opts) {
    const o = opts || {};
    const legacy = o.code !== undefined ? String(o.code)
      : (o.payload !== undefined ? String(o.payload) : '001234567897');
    const qrLegacy = o.qrText !== undefined ? String(o.qrText) : legacy;
    const overrides = {};
    if (isObject(o.payloads)) {
      Object.keys(o.payloads).forEach(function (k) {
        const id = normalizeFormatId(k);
        if (id && o.payloads[k] !== undefined) overrides[id] = String(o.payloads[k]);
      });
    }
    const out = {};
    Codecs.FORMAT_IDS.forEach(function (id) {
      if (Object.prototype.hasOwnProperty.call(overrides, id)) out[id] = overrides[id];
      else if (id === 'code128') out[id] = legacy;
      else if (id === 'qr') out[id] = qrLegacy;
      else out[id] = Codecs.sample(id);
    });
    return out;
  }

  function printedWidths(opts) {
    const o = opts || {};
    const dpi = finitePositive(o.dpi) || 203;
    const payloads = resolvePayloads(o);
    const formats = {};
    Codecs.FORMAT_IDS.forEach(function (id) {
      if (id === 'qr') {
        formats[id] = qrMetrics(payloads[id], { dpi: dpi, ec: 'M', qz: 4 });
      } else if (id === 'datamatrix') {
        formats[id] = datamatrixMetrics(payloads[id], {
          dpi: dpi,
          qz: FLOORS.datamatrix.quietModulesEach
        });
      } else {
        formats[id] = formatMetrics(id, payloads[id], {
          dpi: dpi,
          set: id === 'code128' ? o.set : undefined
        });
      }
    });
    return {
      dpi: dpi,
      code128: formats.code128,
      qr: formats.qr,
      datamatrix: formats.datamatrix,
      formats: formats
    };
  }

  /* ---------- Logo geometry ---------- */

  function logoGeometry(logo) {
    if (!isObject(logo)) return { ok: false, error: 'Logo is missing or not an object', type: 'missing-logo' };
    let aspect = finitePositive(logo.aspect);
    if (!aspect && finitePositive(logo.width) && finitePositive(logo.height)) aspect = +logo.width / +logo.height;
    if (!aspect && finitePositive(logo.w) && finitePositive(logo.h)) aspect = +logo.w / +logo.h;
    if (!aspect) aspect = 1;
    let w, h;
    if (aspect >= 1) { h = FLOORS.logo.minHmm; w = h * aspect; }
    else { w = FLOORS.logo.minWmm; h = w / aspect; }
    let naturalW = finitePositive(logo.naturalWmm);
    let naturalH = finitePositive(logo.naturalHmm);
    const pxW = finitePositive(logo.pxW) || finitePositive(logo.pixelWidth);
    const pxH = finitePositive(logo.pxH) || finitePositive(logo.pixelHeight);
    const sourceDpi = finitePositive(logo.sourceDpi) || finitePositive(logo.dpi);
    if ((!naturalW || !naturalH) && pxW && pxH && sourceDpi) {
      naturalW = naturalW || pxW * 25.4 / sourceDpi;
      naturalH = naturalH || pxH * 25.4 / sourceDpi;
    }
    if (naturalW && w > naturalW + FLOOR_EPS) {
      return { ok: false, type: 'logo-source-too-small', error: 'Logo needs ' + round3(w) + ' mm width at 4 mm height but source quality only supports ' + round3(naturalW) + ' mm' };
    }
    if (naturalH && h > naturalH + FLOOR_EPS) {
      return { ok: false, type: 'logo-source-too-small', error: 'Logo needs ' + round3(h) + ' mm height at the minimum width but source quality only supports ' + round3(naturalH) + ' mm' };
    }
    const maxW = finitePositive(logo.maxWmm);
    const maxH = finitePositive(logo.maxHmm);
    if (maxW && w > maxW + FLOOR_EPS) {
      return { ok: false, type: 'logo-too-large', error: 'Logo needs ' + round3(w) + ' mm width but the maximum allowed is ' + round3(maxW) + ' mm' };
    }
    if (maxH && h > maxH + FLOOR_EPS) {
      return { ok: false, type: 'logo-too-large', error: 'Logo needs ' + round3(h) + ' mm height but the maximum allowed is ' + round3(maxH) + ' mm' };
    }
    return {
      ok: true, aspect: aspect, w: w, h: h,
      naturalWmm: naturalW || null, naturalHmm: naturalH || null,
      maxWmm: maxW || null, maxHmm: maxH || null,
      src: logo.src !== undefined ? String(logo.src) : (logo.dataUrl !== undefined ? String(logo.dataUrl) : (logo.url !== undefined ? String(logo.url) : '')),
      ones: logo.ones || logo.bitmap || null
    };
  }

  /* ---------- Input normalization ---------- */

  function readSize(input) {
    let w = +input.w;
    let h = +input.h;
    if ((!isFinite(w) || !isFinite(h)) && input.size !== undefined) {
      if (Array.isArray(input.size) && input.size.length >= 2) {
        w = +input.size[0];
        h = +input.size[1];
      } else if (typeof input.size === 'string') {
        const m = /^\s*(\d+(?:\.\d+)?)\s*[xX×]\s*(\d+(?:\.\d+)?)\s*$/.exec(input.size);
        if (m) { w = +m[1]; h = +m[2]; }
      }
    }
    if (!(w > 0) || !(h > 0) || !isFinite(w) || !isFinite(h)) return null;
    return { w: w, h: h };
  }


  function fieldValueText(fields, key) {
    if (!isObject(fields)) return '';
    const v = fields[key];
    if (v === undefined || v === null) return '';
    if (typeof v === 'number' && !isFinite(v)) return '';
    const s = String(v);
    return s.trim() === '' ? '' : s;
  }

  function normalizeRequired(input, suppliedKeys, logoPresent, payload) {
    const fields = isObject(input.fields) ? input.fields : {};
    let list;
    if (input.required === undefined || input.required === null) {
      list = suppliedKeys.filter(function (k) { return k !== 'codeText' || fieldValueText(fields, k); });
    } else if (Array.isArray(input.required)) {
      list = input.required.map(function (v) { return String(v); });
    } else {
      return { ok: false, type: 'invalid-required', error: 'required must be an array of field keys' };
    }
    const seen = new Set();
    const out = [];
    for (const raw of list) {
      const key = String(raw).trim();
      if (!key) continue;
      if (key !== 'logo' && !FIELD_BY_KEY[key]) {
        return { ok: false, type: 'unknown-required-field', error: 'Unknown required field "' + key + '"', field: key };
      }
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(key);
    }
    return { ok: true, keys: out, set: seen };
  }

  /* ---------- Strict preflight ---------- */

  function checkTextElement(e, measure, add) {
    if (e.fit) {
      add('shrink-to-fit', 'Text "' + String(e.text || '') + '" has shrink-to-fit enabled; form labels cannot shrink to fit', { elementId: e.id, field: e.field });
    }
    const fs = +e.fs;
    if (!(fs > 0) || !isFinite(fs)) {
      add('text-size', 'Text has an invalid font size', { elementId: e.id, field: e.field });
      return;
    }
    const primary = e.textTier === 'primary' || e.required === true || e.role === 'required' || e.primary === true;
    const minFs = primary ? Math.max(FLOORS.text.requiredFsMm, FLOORS.text.requiredCapMm / CAP_RATIO) : Math.max(FLOORS.text.secondaryFsMm, FLOORS.text.secondaryCapMm / CAP_RATIO);
    const cap = fs * CAP_RATIO;
    const minCap = primary ? FLOORS.text.requiredCapMm : FLOORS.text.secondaryCapMm;
    if (fs + FLOOR_EPS < minFs) {
      add('text-minimum', 'Text font size ' + round3(fs) + ' mm is below the ' + (primary ? 'required-field' : 'secondary') + ' floor of ' + round3(minFs) + ' mm', { elementId: e.id, field: e.field, actual: fs, minimum: minFs });
    }
    if (cap + FLOOR_EPS < minCap) {
      add('text-cap-height', 'Text cap height ' + round3(cap) + ' mm is below the floor of ' + minCap + ' mm', { elementId: e.id, field: e.field, actual: cap, minimum: minCap });
    }
    if (e.humanCode && fs + FLOOR_EPS < FLOORS.text.humanCodeFsMm) {
      add('text-minimum', 'Human-readable code text is below 1.8 mm', { elementId: e.id, field: e.field });
    }
    const w = +e.w;
    const h = +e.h;
    if (!(w > 0) || !(h > 0) || !isFinite(w) || !isFinite(h)) return;
    const lsp = +e.lsp > 0 ? +e.lsp : 1.2;
    const ltr = +e.ltr || 0;
    const style = { font: e.font || 'sans', b: !!e.b, i: !!e.i, ltr: ltr };
    const text = String(e.text == null ? '' : e.text);
    const lines = wrapText(measure, text, fs, w, style);
    for (let i = 0; i < lines.length; i++) {
      const lw = textLineWidth(measure, lines[i], fs, style);
      if (lw > w + GEO_EPS) {
        add('text-overflow-x', 'Text line "' + lines[i] + '" needs ' + round3(lw) + ' mm width but the box is ' + round3(w) + ' mm', { elementId: e.id, field: e.field, line: i, needed: lw, available: w });
        break;
      }
    }
    const neededH = lines.length * fs * lsp;
    if (neededH > h + GEO_EPS) {
      add('text-overflow-y', 'Text needs ' + round3(neededH) + ' mm height but the box is ' + round3(h) + ' mm', { elementId: e.id, field: e.field, needed: neededH, available: h });
    }
    if (cap > h + GEO_EPS) {
      add('text-cap-overflow', 'Text cap height ' + round3(cap) + ' mm exceeds the box height ' + round3(h) + ' mm', { elementId: e.id, field: e.field, needed: cap, available: h });
    }
  }

  function checkBarcodeElement(e, dpi, add) {
    const rawSym = String(e.sym || 'code128');
    const target = targetInfo(rawSym);
    if (!target.ok) {
      add('unsupported-symbology', target.error, {
        elementId: e.id, symbology: rawSym,
        skipped: target.skipped || undefined
      });
      return;
    }
    if (target.format === 'qr') {
      add('unsupported-symbology', 'QR Code must use a qr element, not a barcode element', {
        elementId: e.id, symbology: rawSym
      });
      return;
    }
    if (target.format === 'datamatrix') {
      checkDatamatrixBarcodeElement(e, dpi, add);
      return;
    }
    const format = target.format;
    const w = +e.w;
    const h = +e.h;
    if (!(w > 0) || !(h > 0) || !isFinite(w) || !isFinite(h)) {
      add('barcode-size', 'Barcode has invalid dimensions', { elementId: e.id, format: format });
      return;
    }
    const info = formatMetrics(format, e.text, { dpi: dpi, set: e.set });
    if (!info.ok) {
      add('invalid-barcode', info.error, { elementId: e.id, format: format });
      return;
    }
    const total = info.totalModules;
    const xDim = w / total;
    const minX = Math.max(FLOORS.barcode.minModuleMm, FLOORS.barcode.minDots * 25.4 / dpi);
    if (xDim + FLOOR_EPS < minX) {
      add('barcode-x-dimension',
        (info.name || format) + ' module is ' + round3(xDim) + ' mm (' + (xDim * dpi / 25.4).toFixed(2) +
        ' dots); minimum is ' + round3(minX) + ' mm and 2 dots',
        { elementId: e.id, format: format, actual: xDim, minimum: minX, dots: xDim * dpi / 25.4 });
    }
    let th = 0;
    if (e.show) {
      const fs = +e.fs || 2.2;
      th = Math.min(h * 0.3, fs);
      if (fs + FLOOR_EPS < FLOORS.text.humanCodeFsMm) {
        add('text-minimum', 'Human-readable barcode text is below 1.8 mm', { elementId: e.id, format: format });
      }
    }
    const barH = h - (th ? th + 0.4 : 0);
    if (barH + FLOOR_EPS < FLOORS.barcode.minBarHeightMm) {
      add('barcode-height',
        'Barcode bar height is ' + round3(barH) + ' mm; minimum is 6 mm',
        { elementId: e.id, format: format, actual: barH, minimum: FLOORS.barcode.minBarHeightMm });
    }
    const meta = Codecs.formatMeta(format);
    const requiredQuiet = meta ? meta.quietModulesEach : FLOORS.barcode.quietModulesEach;
    if (info.quietModulesEach + FLOOR_EPS < requiredQuiet) {
      add('barcode-quiet-zone',
        (info.name || format) + ' quiet zone is below ' + requiredQuiet + ' modules each side',
        { elementId: e.id, format: format, actual: info.quietModulesEach, minimum: requiredQuiet });
    }
  }

  function checkDatamatrixBarcodeElement(e, dpi, add) {
    const qzRaw = e.qz === undefined ? 1 : +e.qz;
    const qz = isFinite(qzRaw) ? qzRaw : 1;
    if (qz + FLOOR_EPS < FLOORS.datamatrix.quietModulesEach) {
      add('datamatrix-quiet-zone', 'Data Matrix quiet zone is ' + qz + ' modules; minimum is 1 module each side', { elementId: e.id });
    }
    if (qz > 8 + FLOOR_EPS || Math.abs(qz - Math.round(qz)) > 1e-6) {
      add('datamatrix-quiet-zone', 'Data Matrix quiet zone must be an integer from 1 to 8 modules', { elementId: e.id });
    }
    const info = datamatrixInfo(e.text, { qz: qz });
    if (!info.ok) {
      add('invalid-barcode', info.error, { elementId: e.id, format: 'datamatrix' });
      return;
    }
    const w = +e.w;
    const h = +e.h;
    if (!(w > 0) || !(h > 0) || !isFinite(w) || !isFinite(h)) {
      add('barcode-size', 'Data Matrix has invalid dimensions', { elementId: e.id, format: 'datamatrix' });
      return;
    }
    if (Math.abs(w - h) > 1e-3) {
      add('datamatrix-square', 'Data Matrix must be square (got ' + round3(w) + ' x ' + round3(h) + ' mm)', { elementId: e.id });
    }
    const side = Math.min(w, h);
    const module = side / info.totalModulesPerSide;
    const minModule = Math.max(FLOORS.datamatrix.minModuleMm, FLOORS.datamatrix.minDots * 25.4 / dpi);
    if (module + FLOOR_EPS < minModule) {
      add('datamatrix-module-size', 'Data Matrix module is ' + round3(module) + ' mm (' + (module * dpi / 25.4).toFixed(2) + ' dots); minimum is ' + round3(minModule) + ' mm and 2 dots', { elementId: e.id, actual: module, minimum: minModule });
    }
    if (module * dpi / 25.4 + FLOOR_EPS < FLOORS.datamatrix.minDots) {
      add('datamatrix-dots', 'Data Matrix module is below 2 printer dots at ' + dpi + ' dpi', { elementId: e.id });
    }
  }

  function checkQrElement(e, dpi, add) {
    const ec = e.ec === undefined ? 'M' : String(e.ec).toUpperCase();
    if (ec !== 'M') {
      add('qr-ecc', 'QR code must use ECC M', { elementId: e.id, actual: e.ec });
    }
    const qzRaw = e.qz === undefined ? 1 : +e.qz;
    const qz = isFinite(qzRaw) ? qzRaw : 1;
    if (qz + FLOOR_EPS < FLOORS.qr.quietModulesEach) {
      add('qr-quiet-zone', 'QR quiet zone is ' + qz + ' modules; minimum is 4 modules each side', { elementId: e.id });
    }
    if (qz > 8 + FLOOR_EPS || Math.abs(qz - Math.round(qz)) > 1e-6) {
      add('qr-quiet-zone', 'QR quiet zone must be an integer from 4 to 8 modules', { elementId: e.id });
    }
    const info = qrInfo(e.text, { ec: ec, qz: qz });
    if (!info.ok) {
      add('qr-invalid', info.error, { elementId: e.id });
      return;
    }
    const w = +e.w;
    const h = +e.h;
    if (!(w > 0) || !(h > 0) || !isFinite(w) || !isFinite(h)) {
      add('qr-size', 'QR code has invalid dimensions', { elementId: e.id });
      return;
    }
    if (Math.abs(w - h) > 1e-3) {
      add('qr-square', 'QR code must be square (got ' + round3(w) + ' x ' + round3(h) + ' mm)', { elementId: e.id });
    }
    const side = Math.min(w, h);
    const module = side / (info.modulesPerSide + qz * 2);
    const minModule = Math.max(FLOORS.qr.minModuleMm, FLOORS.qr.minDots * 25.4 / dpi);
    if (module + FLOOR_EPS < minModule) {
      add('qr-module-size', 'QR module is ' + round3(module) + ' mm (' + (module * dpi / 25.4).toFixed(2) + ' dots); minimum is ' + round3(minModule) + ' mm and 3 dots', { elementId: e.id, actual: module, minimum: minModule });
    }
    if (module * dpi / 25.4 + FLOOR_EPS < FLOORS.qr.minDots) {
      add('qr-dots', 'QR module is below 3 printer dots at ' + dpi + ' dpi', { elementId: e.id });
    }
  }

  function checkLogoElement(e, add) {
    const w = +e.w;
    const h = +e.h;
    if (!(w > 0) || !(h > 0) || !isFinite(w) || !isFinite(h)) {
      add('logo-size', 'Logo has invalid dimensions', { elementId: e.id });
      return;
    }
    if (w + FLOOR_EPS < FLOORS.logo.minWmm || h + FLOOR_EPS < FLOORS.logo.minHmm) {
      add('logo-minimum', 'Logo is ' + round3(w) + ' x ' + round3(h) + ' mm; minimum is 4 x 4 mm', { elementId: e.id, actualW: w, actualH: h });
    }
    const aspect = +e.logoAspect;
    if (aspect > 0 && Math.abs(w / h - aspect) > Math.max(1e-3, aspect * 0.01)) {
      add('logo-aspect', 'Logo aspect ratio was not preserved', { elementId: e.id, expected: aspect, actual: w / h });
    }
    const naturalW = +e.naturalWmm;
    const naturalH = +e.naturalHmm;
    if (naturalW > 0 && w > naturalW + FLOOR_EPS) {
      add('logo-upscale', 'Logo width ' + round3(w) + ' mm upscales its ' + round3(naturalW) + ' mm source', { elementId: e.id });
    }
    if (naturalH > 0 && h > naturalH + FLOOR_EPS) {
      add('logo-upscale', 'Logo height ' + round3(h) + ' mm upscales its ' + round3(naturalH) + ' mm source', { elementId: e.id });
    }
  }

  function preflight(label, options) {
    const opts = options || {};
    const T = label && label.label && !label.els ? label.label : label;
    const issues = [];
    const add = function (type, message, extra) {
      issues.push(Object.assign({ type: type, message: message }, extra || {}));
    };
    if (!T || !isObject(T)) {
      add('invalid-label', 'Label must be an object');
      return { ok: false, issues: issues, reason: 'Preflight rejected layout: ' + issues[0].message, blockers: issues };
    }
    const dpi = finitePositive(opts.dpi) || finitePositive(T.dpi) || 203;
    const tol = opts.tolerance !== undefined && isFinite(+opts.tolerance) ? +opts.tolerance : GEO_EPS;
    const measure = createMeasurer(opts.measureText);
    const els = Array.isArray(T.els) ? T.els : null;
    if (!els) {
      add('invalid-label', 'Label elements must be an array');
      return { ok: false, issues: issues, reason: 'Preflight rejected layout: ' + issues[0].message, blockers: issues };
    }
    const geo = safeRegions(T);
    const A = geo.area;
    const regions = geo.regions;
    const boxes = [];

    els.forEach(function (e, index) {
      if (!isObject(e)) {
        add('invalid-element', 'Element ' + index + ' is not an object', { elementId: 'element-' + index });
        boxes.push(null);
        return;
      }
      const id = e.id || ('element-' + index);
      if (!isFinite(+e.x) || !isFinite(+e.y) || !isFinite(+e.w) || !isFinite(+e.h)) {
        add('invalid-element', 'Element ' + id + ' has non-finite geometry', { elementId: id });
        boxes.push(null);
        return;
      }
      if (!(+e.w > 0) || !(+e.h > 0)) {
        add('invalid-element', 'Element ' + id + ' has non-positive size', { elementId: id });
      }
      const b = bbox(e);
      boxes.push({ e: e, b: b, id: id });

      // Print-area / flap / tail / safe-edge geometry.
      if (A.rat) {
        if (b.x >= A.tailStart - tol || b.x + b.w > A.tailStart + tol) {
          add('tail-print', 'Element ' + id + ' prints in the non-printable tail area', { elementId: id, bbox: b });
        } else if (b.x < A.fold - tol && b.x + b.w > A.fold + tol) {
          add('fold-crossing', 'Element ' + id + ' crosses the rat-tail fold', { elementId: id, bbox: b });
        }
      }
      if (b.x < -tol || b.y < -tol || b.x + b.w > A.w + tol || b.y + b.h > A.h + tol) {
        add('out-of-bounds', 'Element ' + id + ' escapes the label bounds', { elementId: id, bbox: b });
      }
      const inside = regions.some(function (r) {
        return b.x >= r.x - tol && b.y >= r.y - tol && b.x + b.w <= r.x + r.w + tol && b.y + b.h <= r.y + r.h + tol;
      });
      if (!inside) {
        const alreadySpecific = issues.some(function (it) {
          return it.elementId === id && (it.type === 'tail-print' || it.type === 'fold-crossing' || it.type === 'out-of-bounds');
        });
        if (!alreadySpecific) {
          add('safe-edge', 'Element ' + id + ' violates the 0.8 mm safe edge or printable flap bounds', { elementId: id, bbox: b });
        }
      }

      if (e.type === 'text' || e.type === 'time') checkTextElement(e, measure, add);
      else if (e.type === 'barcode') checkBarcodeElement(e, dpi, add);
      else if (e.type === 'qr') checkQrElement(e, dpi, add);
      if (e.role === 'logo' || e.isLogo || (e.type === 'image' && e.field === 'logo')) checkLogoElement(e, add);
    });

    // Pairwise overlap (touching edges are allowed).
    for (let i = 0; i < boxes.length; i++) {
      if (!boxes[i]) continue;
      for (let j = i + 1; j < boxes.length; j++) {
        if (!boxes[j]) continue;
        const a = boxes[i].b;
        const b = boxes[j].b;
        const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        if (ix > tol && iy > tol) {
          add('overlap', 'Elements ' + boxes[i].id + ' and ' + boxes[j].id + ' overlap', { elements: [boxes[i].id, boxes[j].id], overlapW: ix, overlapH: iy });
        }
      }
    }

    if (issues.length) {
      return {
        ok: false, issues: issues,
        reason: 'Preflight rejected layout: ' + issues[0].message,
        blockers: issues
      };
    }
    return { ok: true, issues: [], blockers: [] };
  }

  /* ---------- Layout attempt helpers ---------- */

  function makeBlockers(type, message, extra) {
    return [Object.assign({ type: type, message: message }, extra || {})];
  }

  function fieldLabel(key) {
    return FIELD_BY_KEY[key] ? FIELD_BY_KEY[key].label : key;
  }

  function fieldTier(key, requiredSet) {
    return requiredSet.has(key) || PRIMARY_FIELD_SET.has(key) ? 'primary' : 'secondary';
  }

  function buildContent(params) {
    const box = params.contentBox;
    const fields = params.fields;
    const measure = params.measure;
    const requiredSet = params.requiredSet;
    const activeKeys = params.activeKeys;
    const includeLogo = params.includeLogo;
    const logo = params.logo;
    const elements = [];
    let y = box.y;
    let used = 0;

    if (includeLogo && logo) {
      const logoReq = requiredSet.has('logo');
      if (logo.w > box.w + GEO_EPS) {
        return {
          ok: false,
          blockers: makeBlockers('logo-too-wide',
            (logoReq ? 'Required logo' : 'Logo') + ' needs ' + round3(logo.w) + ' mm width but only ' + round3(box.w) + ' mm is available',
            { field: 'logo', required: logoReq, needed: logo.w, available: box.w })
        };
      }
      if (used + logo.h > box.h + GEO_EPS) {
        return {
          ok: false,
          blockers: makeBlockers('logo-overflow',
            (logoReq ? 'Required logo' : 'Logo') + ' needs ' + round3(logo.h) + ' mm height but only ' + round3(box.h) + ' mm is available',
            { field: 'logo', required: logoReq, needed: logo.h, available: box.h })
        };
      }
      const logoEl = {
        id: 'logo', type: 'image', x: box.x, y: y, w: logo.w, h: logo.h,
        src: logo.src, rot: 0, role: 'logo', field: 'logo', isLogo: true,
        required: logoReq, logoAspect: logo.aspect, fit: 0
      };
      if (logo.naturalWmm) logoEl.naturalWmm = logo.naturalWmm;
      if (logo.naturalHmm) logoEl.naturalHmm = logo.naturalHmm;
      if (logo.maxWmm) logoEl.maxWmm = logo.maxWmm;
      if (logo.maxHmm) logoEl.maxHmm = logo.maxHmm;
      elements.push(logoEl);
      used += logo.h;
      if (activeKeys.length > 0) {
        y += logo.h + LAYOUT_SPACING.logoGap;
        used += LAYOUT_SPACING.logoGap;
      }
    }

    let first = true;
    for (const key of activeKeys) {
      const value = fieldValueText(fields, key);
      if (!value) continue;
      const tier = fieldTier(key, requiredSet);
      const fs = TEXT_SIZES[tier];
      const lsp = TEXT_SIZES.lsp;
      const style = { font: 'sans', b: false, i: false, ltr: 0 };
      const lines = wrapText(measure, value, fs, box.w, style);
      for (let i = 0; i < lines.length; i++) {
        const lw = textLineWidth(measure, lines[i], fs, style);
        if (lw > box.w + GEO_EPS) {
          return {
            ok: false,
            blockers: makeBlockers('text-too-wide',
              (requiredSet.has(key) ? 'Required field' : 'Field') + ' "' + fieldLabel(key) + '" is too wide to wrap: line "' + lines[i] + '" needs ' + round3(lw) + ' mm width but only ' + round3(box.w) + ' mm is available',
              { field: key, required: requiredSet.has(key), line: lines[i], needed: lw, available: box.w })
          };
        }
      }
      const h = lines.length * fs * lsp;
      if (!first) {
        y += LAYOUT_SPACING.fieldGap;
        used += LAYOUT_SPACING.fieldGap;
      }
      if (used + h > box.h + GEO_EPS) {
        const available = Math.max(0, box.h - used);
        return {
          ok: false,
          blockers: makeBlockers('text-overflow',
            (requiredSet.has(key) ? 'Required field' : 'Field') + ' "' + fieldLabel(key) + '" does not fit: needs ' + round3(h) + ' mm height, only ' + round3(available) + ' mm is available (total ' + round3(used + h) + ' mm of ' + round3(box.h) + ' mm)',
            { field: key, required: requiredSet.has(key), needed: h, available: available, totalNeeded: used + h, boxHeight: box.h })
        };
      }
      const textEl = {
        id: 'text-' + key, type: 'text', x: box.x, y: y, w: box.w, h: h,
        text: value, fs: fs, b: 0, i: 0, u: 0, al: 'l', font: 'sans', inv: 0,
        lsp: lsp, ltr: 0, fit: 0, role: requiredSet.has(key) ? 'required' : 'field',
        required: requiredSet.has(key), textTier: tier, field: key
      };
      if (key === 'codeText') textEl.humanCode = true;
      elements.push(textEl);
      y += h;
      used += h;
      first = false;
    }
    return { ok: true, elements: elements, usedHeight: used };
  }

  function make1dElement(format, payload, dpi, moduleTier, barHeight, opts) {
    const o = opts || {};
    const bm = formatMetrics(format, payload, { dpi: dpi, set: o.set });
    if (!bm.ok) {
      return { ok: false, blockers: makeBlockers('invalid-barcode', bm.error, { required: true, format: format }) };
    }
    const moduleMm = moduleTier === 'preferred' ? bm.preferredModuleMm : bm.minModuleMm;
    const moduleDots = moduleTier === 'preferred' ? bm.preferredDotsPerModule : bm.minDotsPerModule;
    const widthMm = bm.totalModules * moduleMm;
    const hMm = barHeight || FLOORS.barcode.preferredBarHeightMm;
    return {
      ok: true,
      format: format,
      widthMm: widthMm,
      heightMm: hMm,
      metrics: Object.assign({}, bm, {
        moduleTier: moduleTier,
        chosenModuleDots: moduleDots,
        chosenModuleMm: moduleMm,
        chosenWidthMm: widthMm,
        chosenBarHeightMm: hMm
      }),
      create: function (x, y) {
        const el = {
          id: 'code', type: 'barcode', x: x, y: y, w: widthMm, h: hMm,
          text: payload, sym: format, show: 0, set: o.set || 'auto', fs: 0, rot: 0,
          role: 'code', required: true, fit: 0,
          moduleTier: moduleTier, moduleDots: moduleDots, moduleMm: moduleMm,
          symbolModules: bm.symbolModules, quietModulesEach: bm.quietModulesEach,
          totalModules: bm.totalModules
        };
        if (format === 'itf14') el.bearer = bm.bearer !== false;
        return el;
      }
    };
  }

  function makeQrElement(payload, dpi) {
    const qm = qrMetrics(payload, { dpi: dpi, ec: 'M', qz: 4 });
    if (!qm.ok) return { ok: false, blockers: makeBlockers('invalid-qr', qm.error, { required: true }) };
    return {
      ok: true,
      widthMm: qm.sideMm,
      heightMm: qm.sideMm,
      metrics: Object.assign({}, qm, {
        moduleTier: 'minimum',
        chosenModuleDots: qm.moduleDots,
        chosenModuleMm: qm.moduleMm,
        chosenWidthMm: qm.sideMm,
        chosenBarHeightMm: null
      }),
      create: function (x, y) {
        return {
          id: 'code', type: 'qr', x: x, y: y, w: qm.sideMm, h: qm.sideMm,
          text: payload, ec: 'M', qz: 4, rot: 0,
          role: 'code', required: true, fit: 0,
          moduleDots: qm.moduleDots, moduleMm: qm.moduleMm,
          version: qm.version, modulesPerSide: qm.modulesPerSide,
          totalModulesPerSide: qm.totalModulesPerSide
        };
      }
    };
  }

  function makeDatamatrixElement(payload, dpi, moduleTier, opts) {
    const o = opts || {};
    const qz = o.qz === undefined ? FLOORS.datamatrix.quietModulesEach : +o.qz;
    const dm = datamatrixMetrics(payload, { dpi: dpi, qz: qz });
    if (!dm.ok) {
      return { ok: false, blockers: makeBlockers('invalid-barcode', dm.error, { required: true, format: 'datamatrix' }) };
    }
    const preferred = moduleTier === 'preferred';
    const moduleMm = preferred ? dm.preferredModuleMm : dm.minModuleMm;
    const moduleDots = preferred ? dm.preferredDotsPerModule : dm.minDotsPerModule;
    const sideMm = dm.totalModulesPerSide * moduleMm;
    return {
      ok: true,
      format: 'datamatrix',
      widthMm: sideMm,
      heightMm: sideMm,
      metrics: Object.assign({}, dm, {
        moduleTier: moduleTier,
        chosenModuleDots: moduleDots,
        chosenModuleMm: moduleMm,
        chosenWidthMm: sideMm,
        chosenBarHeightMm: null
      }),
      create: function (x, y) {
        return {
          id: 'code', type: 'barcode', sym: 'datamatrix', x: x, y: y, w: sideMm, h: sideMm,
          text: payload, qz: qz, show: 0, set: 'auto', fs: 0, rot: 0,
          role: 'code', required: true, fit: 0,
          moduleTier: moduleTier, moduleDots: moduleDots, moduleMm: moduleMm,
          modulesPerSide: dm.modulesPerSide,
          symbolModules: dm.modulesPerSide,
          quietModulesEach: dm.quietModulesEach,
          quietModules: dm.quietModules,
          totalModulesPerSide: dm.totalModulesPerSide,
          totalModules: dm.totalModulesPerSide
        };
      }
    };
  }

  function attemptLayout(params) {
    const region = params.region;
    const dpi = params.dpi;
    const format = params.format || (params.symbology === 'qr' ? 'qr' : 'code128');
    const payload = params.payload;
    const arrangement = params.arrangement;
    const activeKeys = params.activeKeys;
    const includeLogo = params.includeLogo;
    const logo = params.logo;
    const fields = params.fields;
    const requiredSet = params.requiredSet;

    let code;
    if (format === 'qr') code = makeQrElement(payload, dpi);
    else if (format === 'datamatrix') code = makeDatamatrixElement(payload, dpi, params.moduleTier, { qz: FLOORS.datamatrix.quietModulesEach });
    else code = make1dElement(format, payload, dpi, params.moduleTier, params.barHeight, { set: params.set });
    if (!code.ok) return code;

    const cw = code.widthMm;
    const ch = code.heightMm;
    if (cw > region.w + GEO_EPS) {
      let msg;
      if (format === 'qr') {
        const qm = code.metrics;
        msg = 'QR code (version ' + qm.version + ', ' + qm.totalModulesPerSide + ' modules including quiet zones) needs ' + round3(cw) + ' mm width, but the printable area is only ' + round3(region.w) + ' mm wide';
      } else if (format === 'datamatrix') {
        const dm = code.metrics;
        msg = 'Data Matrix (' + dm.modulesPerSide + 'x' + dm.modulesPerSide + ' symbol, ' + dm.totalModulesPerSide + ' modules including quiet zone) needs ' + round3(cw) + ' mm width, but the printable area is only ' + round3(region.w) + ' mm wide';
      } else {
        const bm = code.metrics;
        const name = format === 'code128' ? 'Code 128' : (bm.name || format);
        msg = name + ' needs ' + round3(bm.preferredWidthMm) + ' mm width at the preferred 3-dot module (minimum ' + round3(bm.minWidthMm) + ' mm at 2 dots), but the printable area is only ' + round3(region.w) + ' mm wide';
      }
      return { ok: false, blockers: makeBlockers('code-too-wide', msg, { required: true, format: format, needed: cw, available: region.w }) };
    }
    if (ch > region.h + GEO_EPS) {
      let msg;
      if (format === 'qr') {
        const qm = code.metrics;
        msg = 'QR code (version ' + qm.version + ', ' + qm.totalModulesPerSide + ' modules including quiet zones) needs a ' + round3(ch) + ' mm side, but the printable area is only ' + round3(region.h) + ' mm high';
      } else if (format === 'datamatrix') {
        const dm = code.metrics;
        msg = 'Data Matrix (' + dm.modulesPerSide + 'x' + dm.modulesPerSide + ' symbol, ' + dm.totalModulesPerSide + ' modules including quiet zone) needs a ' + round3(ch) + ' mm side, but the printable area is only ' + round3(region.h) + ' mm high';
      } else {
        const bm = code.metrics;
        const name = format === 'code128' ? 'Code 128' : (bm.name || format);
        msg = name + ' needs ' + round3(ch) + ' mm bar height, but the printable area is only ' + round3(region.h) + ' mm high';
      }
      return { ok: false, blockers: makeBlockers('code-too-tall', msg, { required: true, format: format, needed: ch, available: region.h }) };
    }

    const hasContent = includeLogo || activeKeys.length > 0;
    let elements = [];
    let usedArrangement = arrangement;
    let contentHeight = 0;

    if (!hasContent) {
      usedArrangement = 'code-only';
      elements.push(code.create(region.x + (region.w - cw) / 2, region.y + (region.h - ch) / 2));
    } else if (arrangement === 'side') {
      const contentW = region.w - cw - LAYOUT_SPACING.codeGap;
      if (contentW <= FLOOR_EPS) {
        return {
          ok: false,
          blockers: makeBlockers('code-too-wide',
            'Code needs ' + round3(cw) + ' mm width plus a ' + LAYOUT_SPACING.codeGap + ' mm gap, leaving no room for text in the ' + round3(region.w) + ' mm printable width',
            { required: true, codeWidth: cw, available: region.w })
        };
      }
      const content = buildContent({
        contentBox: { x: region.x, y: region.y, w: contentW, h: region.h },
        fields: fields, measure: params.measure, requiredSet: requiredSet,
        activeKeys: activeKeys, includeLogo: includeLogo, logo: logo
      });
      if (!content.ok) return content;
      elements = content.elements;
      contentHeight = content.usedHeight;
      elements.push(code.create(region.x + region.w - cw, region.y + (region.h - ch) / 2));
      usedArrangement = 'side';
    } else {
      const availableH = region.h - ch - LAYOUT_SPACING.codeGap;
      if (availableH <= FLOOR_EPS) {
        return {
          ok: false,
          blockers: makeBlockers('code-too-tall',
            'Code needs ' + round3(ch) + ' mm height plus a ' + LAYOUT_SPACING.codeGap + ' mm gap, leaving no room for text in the ' + round3(region.h) + ' mm printable height',
            { required: true, codeHeight: ch, available: region.h })
        };
      }
      const content = buildContent({
        contentBox: { x: region.x, y: region.y, w: region.w, h: availableH },
        fields: fields, measure: params.measure, requiredSet: requiredSet,
        activeKeys: activeKeys, includeLogo: includeLogo, logo: logo
      });
      if (!content.ok) return content;
      elements = content.elements;
      contentHeight = content.usedHeight;
      elements.push(code.create(region.x + (region.w - cw) / 2, region.y + region.h - ch));
      usedArrangement = 'stack';
    }

    const label = {
      name: params.name || 'Form label',
      w: params.geometryLabel.w, h: params.geometryLabel.h, dpi: dpi,
      unit: 'mm', paper: 'gap', gap: 3, mode: 'auto', dir: 0, tear: 'off',
      shape: 'rect', mirror: false, mirrorCopy: false, flip: false,
      across: 1, gapMm: 3, bg: null, els: elements
    };
    if (params.geometryLabel.rattail) label.rattail = params.geometryLabel.rattail;
    if (params.geometryLabel.printArea) label.printArea = params.geometryLabel.printArea;

    const pf = preflight(label, { dpi: dpi, measureText: params.measure });
    if (!pf.ok) {
      return {
        ok: false, preflightFailed: true, blockers: pf.issues, preflight: pf, label: label
      };
    }

    return {
      ok: true,
      els: elements,
      label: label,
      arrangement: usedArrangement,
      contentHeight: contentHeight,
      codeElement: elements.filter(function (e) { return e.type === 'barcode' || e.type === 'qr'; })[0],
      codeMetrics: code.metrics,
      usableRegion: { id: region.id, x: region.x, y: region.y, w: region.w, h: region.h },
      preflight: pf
    };
  }

  /* ---------- Fit engine orchestration ---------- */

  function dedupeBlockers(list) {
    const out = [];
    const seen = new Set();
    (list || []).forEach(function (b) {
      if (!b || !isObject(b)) return;
      const key = [b.type || '', b.field || '', b.elementId || '', b.message || ''].join('|');
      if (seen.has(key)) return;
      seen.add(key);
      out.push(b);
    });
    return out;
  }

  function failResult(base, blockers, prefix) {
    const list = dedupeBlockers(blockers);
    const first = list.length ? list[0] : { type: 'no-fit', message: 'Layout does not fit' };
    return Object.assign({}, base, {
      ok: false,
      reason: (prefix || 'Does not fit') + ': ' + first.message,
      blockers: list
    });
  }

  function fitBase(templateId, size, dpi, symbology, payload, required, geometry, format) {
    const base = {
      template: templateId,
      size: size ? [size.w, size.h] : null,
      w: size ? size.w : null,
      h: size ? size.h : null,
      dpi: dpi,
      symbology: symbology,
      format: format || (symbology === 'qr' ? 'qr' : (symbology === 'barcode' ? 'code128' : (symbology || null))),
      payload: payload || ''
    };
    if (required) base.required = required.slice();
    if (geometry) base.geometry = geometry;
    if (payload) {
      const pwOpts = { dpi: dpi, code: payload, qrText: payload };
      if (base.format && base.format !== 'code128' && base.format !== 'qr') {
        const overrides = {};
        overrides[base.format] = payload;
        pwOpts.payloads = overrides;
      }
      base.printedWidths = printedWidths(pwOpts);
    }
    return base;
  }

  function fitLayoutCore(input, options) {
    const opts = options || {};
    if (!isObject(input)) {
      return failResult(fitBase(null, null, 203, null, '', null, null, null),
        makeBlockers('invalid-input', 'fitLayout requires an input object'));
    }
    const dpi = finitePositive(input.dpi) || 203;
    const measure = createMeasurer(input.measureText || opts.measureText);
    const size = readSize(input);
    if (!size) {
      return failResult(fitBase(null, null, dpi, null, '', null, null, null),
        makeBlockers('invalid-size', 'Label size must be positive width and height in mm'));
    }
    const templateId = input.template === undefined || input.template === null
      ? 'stack' : String(input.template);
    const template = TEMPLATE_BY_ID[templateId];
    if (!template) {
      return failResult(fitBase(templateId, size, dpi, null, '', null, null, null),
        makeBlockers('unknown-template', 'Unknown design template "' + templateId + '"', { template: templateId }));
    }
    const target = resolveTarget(input);
    if (!target.ok) {
      return failResult(fitBase(templateId, size, dpi, null, '', null, null, null),
        makeBlockers('unsupported-symbology', target.error, {
          symbology: String(target.raw),
          skipped: target.skipped || undefined
        }));
    }
    const format = target.format;
    const symbology = target.symbology;

    // Payload comes from input.code / payload / fields.code. Keep leading zeros.
    const rawFields = isObject(input.fields) ? input.fields : {};
    const fields = {};
    Object.keys(rawFields).forEach(function (k) { fields[k] = rawFields[k]; });
    let rawPayload = '';
    for (const cand of [input.payload, input.code, fields.code, input.value]) {
      if (cand === undefined || cand === null) continue;
      const s = String(cand);
      if (s.trim() !== '') { rawPayload = s; break; }
    }
    if (!rawPayload) {
      return failResult(fitBase(templateId, size, dpi, symbology, '', null, null, format),
        makeBlockers('missing-code', 'Piece code / barcode payload is required', { required: true, format: format }));
    }

    // Validate and canonicalize with the verified codec before the human-readable
    // line is defaulted: EAN/UPC check digits, MSI check, Codabar endpoints,
    // Code 39 uppercase, and GS1 human-readable formatting all stay consistent.
    let payload = rawPayload;
    if (format === 'qr') {
      const qinfo = qrInfo(rawPayload, { ec: 'M', qz: FLOORS.qr.quietModulesEach });
      if (!qinfo.ok) {
        return failResult(fitBase(templateId, size, dpi, symbology, rawPayload, null, null, format),
          makeBlockers('invalid-qr', qinfo.error, { required: true, format: format }));
      }
    } else {
      const bm = formatMetrics(format, rawPayload, { dpi: dpi, set: input.set });
      if (!bm.ok) {
        return failResult(fitBase(templateId, size, dpi, symbology, rawPayload, null, null, format),
          makeBlockers('invalid-barcode', bm.error, { required: true, format: format }));
      }
      payload = bm.text;
    }

    // The human-readable code line defaults to the canonical encoded value.
    const hadCodeText = fieldValueText(fields, 'codeText') !== '';
    let autoCodeText = false;
    if (!hadCodeText) {
      fields.codeText = payload;
      autoCodeText = true;
    }

    const logoInput = isObject(input.logo) ? input.logo : null;
    const logoPresent = !!logoInput;
    let requiredInput = input.required;
    if (requiredInput === undefined || requiredInput === null) {
      const supplied = FIELD_ORDER.filter(function (k) {
        return fieldValueText(fields, k) !== '' && !(autoCodeText && k === 'codeText');
      });
      if (logoPresent || input.logoRequired) supplied.push('logo');
      requiredInput = supplied;
    }
    const req = normalizeRequired({ fields: fields, required: requiredInput }, [], logoPresent, payload);
    if (!req.ok) {
      return failResult(fitBase(templateId, size, dpi, symbology, payload, null, null, format),
        [{ type: req.type, message: req.error, field: req.field || null, required: true }]);
    }
    const requiredKeys = req.keys;
    const requiredSet = req.set;
    const logoRequired = requiredSet.has('logo');

    // Missing required values block explicitly instead of rendering blank boxes.
    const missing = [];
    for (const key of requiredKeys) {
      if (key === 'logo') {
        if (!logoPresent) {
          missing.push({ type: 'missing-required', field: 'logo', required: true, message: 'Required logo is missing' });
        }
      } else if (fieldValueText(fields, key) === '') {
        missing.push({
          type: 'missing-required', field: key, required: true,
          message: 'Required field "' + fieldLabel(key) + '" is missing'
        });
      }
    }
    if (missing.length) {
      return failResult(fitBase(templateId, size, dpi, symbology, payload, requiredKeys, null, format), missing);
    }

    // Logo geometry: required logos must pass source/floor checks; invalid optional
    // logos are simply omitted rather than blocking the label.
    let logo = null;
    let logoUsable = false;
    if (logoPresent) {
      const lg = logoGeometry(logoInput);
      if (lg.ok) { logo = lg; logoUsable = true; }
      else if (logoRequired) {
        return failResult(fitBase(templateId, size, dpi, symbology, payload, requiredKeys, null, format), [{
          type: lg.type || 'logo-invalid', field: 'logo', required: true, message: lg.error
        }]);
      }
    }

    // Printable geometry is identical to labeldesign.js LD.getPrintArea.
    const geometryLabel = { w: size.w, h: size.h };
    if (isJewel(size.w, size.h)) geometryLabel.rattail = geomFor(size.w, size.h);
    const safe = safeRegions(geometryLabel);
    if (!safe.regions.length) {
      return failResult(fitBase(templateId, size, dpi, symbology, payload, requiredKeys, {
        area: safe.area, regions: safe.regions
      }, format), makeBlockers('no-printable-area', 'Label has no printable area inside the safe edges and fold'));
    }
    const region = pickRegion(safe.regions);
    const geometryInfo = { area: safe.area, regions: safe.regions, selected: region };
    const base = fitBase(templateId, size, dpi, symbology, payload, requiredKeys, geometryInfo, format);

    // Arrangement order: explicit request first, then template default order.
    let arrangements = template.arrangements.slice();
    if (input.arrangement !== undefined && input.arrangement !== null && input.arrangement !== '') {
      const wanted = String(input.arrangement);
      if (arrangements.indexOf(wanted) < 0) {
        return failResult(base, makeBlockers('invalid-arrangement',
          'Unknown arrangement "' + wanted + '"; use ' + arrangements.join(' or '), { arrangement: wanted }));
      }
      arrangements = [wanted].concat(arrangements.filter(function (a) { return a !== wanted; }));
    }

    // Module/dot and bar-height preference before optional richness.
    let tiers;
    if (format === 'qr') {
      tiers = [{ moduleTier: 'minimum', barHeight: null }];
    } else if (format === 'datamatrix') {
      tiers = [
        { moduleTier: 'preferred', barHeight: null },
        { moduleTier: 'floor', barHeight: null }
      ];
    } else {
      tiers = [
        { moduleTier: 'preferred', barHeight: FLOORS.barcode.preferredBarHeightMm },
        { moduleTier: 'preferred', barHeight: FLOORS.barcode.minBarHeightMm },
        { moduleTier: 'floor', barHeight: FLOORS.barcode.preferredBarHeightMm },
        { moduleTier: 'floor', barHeight: FLOORS.barcode.minBarHeightMm }
      ];
    }

    const allKeys = FIELD_ORDER.filter(function (k) { return fieldValueText(fields, k) !== ''; });
    const requiredActive = allKeys.filter(function (k) { return requiredSet.has(k); });
    const optionalKeys = allKeys.filter(function (k) { return !requiredSet.has(k); });

    function orderedKeys(keptOptional) {
      const set = new Set(requiredActive.concat(keptOptional));
      return FIELD_ORDER.filter(function (k) { return set.has(k); });
    }

    function makeVariants(requiredOnly) {
      const out = [];
      if (requiredOnly) {
        out.push({
          includeLogo: logoRequired && logoUsable,
          activeKeys: requiredActive.slice(),
          requiredOnly: true
        });
        return out;
      }
      const keySets = [];
      // Drop optional fields from lowest priority (last in FIELD_ORDER) first.
      for (let keep = optionalKeys.length; keep >= 0; keep--) {
        keySets.push(orderedKeys(optionalKeys.slice(0, keep)));
      }
      if (logoUsable && !logoRequired) {
        out.push({ includeLogo: true, activeKeys: keySets[0].slice(), requiredOnly: false });
        keySets.forEach(function (keys) {
          out.push({ includeLogo: false, activeKeys: keys.slice(), requiredOnly: false });
        });
      } else {
        keySets.forEach(function (keys) {
          out.push({ includeLogo: logoRequired && logoUsable, activeKeys: keys.slice(), requiredOnly: false });
        });
      }
      return out;
    }

    const requiredOnlyKeys = new Set(requiredActive);
    const fullVariants = makeVariants(false).map(function (v) {
      const isReqOnly = v.activeKeys.length === requiredOnlyKeys.size &&
        v.activeKeys.every(function (k) { return requiredOnlyKeys.has(k); }) &&
        (v.includeLogo === (logoRequired && logoUsable));
      return { includeLogo: v.includeLogo, activeKeys: v.activeKeys, isRequiredOnly: isReqOnly };
    });

    const failuresByTier = [];
    for (let ti = 0; ti < tiers.length; ti++) {
      const tier = tiers[ti];
      const tierFailures = [];
      for (const arr of arrangements) {
        for (const variant of fullVariants) {
          const attempt = attemptLayout({
            geometryLabel: geometryLabel,
            region: region,
            dpi: dpi,
            symbology: symbology,
            format: format,
            set: input.set,
            payload: payload,
            arrangement: arr,
            activeKeys: variant.activeKeys,
            includeLogo: variant.includeLogo,
            logo: logo,
            fields: fields,
            measure: measure,
            requiredSet: requiredSet,
            moduleTier: tier.moduleTier,
            barHeight: tier.barHeight,
            name: input.name
          });
          if (attempt.ok) {
            const label = attempt.label;
            const includedFields = attempt.els.filter(function (e) { return e.type === 'text'; })
              .map(function (e) { return e.field; });
            const includedLogo = attempt.els.some(function (e) { return e.role === 'logo'; });
            const droppedOptionalFields = optionalKeys.filter(function (k) {
              return includedFields.indexOf(k) < 0;
            });
            return Object.assign({}, base, {
              ok: true,
              reason: null,
              blockers: [],
              templateName: template.name,
              family: template.family,
              arrangement: attempt.arrangement,
              label: label,
              els: label.els,
              elements: label.els,
              code: attempt.codeElement,
              codeMetrics: attempt.codeMetrics,
              moduleTier: tier.moduleTier,
              barHeight: tier.barHeight,
              usableRegion: attempt.usableRegion,
              preflight: attempt.preflight,
              includedFields: includedFields,
              includedLogo: includedLogo,
              droppedOptionalFields: droppedOptionalFields,
              droppedOptionalLogo: !!(logoUsable && !logoRequired && !includedLogo),
              widths: base.printedWidths
            });
          }
          tierFailures.push({
            tier: tier,
            arrangement: arr,
            variant: variant,
            blockers: attempt.blockers || makeBlockers('no-fit', 'Layout does not fit')
          });
        }
      }
      failuresByTier.push({ tier: tier, failures: tierFailures });
    }

    // Report required-only blockers from the lowest (hard-floor) tier so the reason
    // reflects what actually failed at the mandatory minimums, deduped.
    const lastTier = failuresByTier[failuresByTier.length - 1];
    let chosen = lastTier.failures.filter(function (f) { return f.variant.isRequiredOnly; });
    if (!chosen.length) {
      chosen = lastTier.failures.filter(function (f) {
        return f.variant.activeKeys.every(function (k) { return requiredOnlyKeys.has(k); });
      });
    }
    if (!chosen.length) chosen = lastTier.failures;
    const blockers = [];
    chosen.forEach(function (f) {
      (f.blockers || []).forEach(function (b) { blockers.push(b); });
    });
    return Object.assign({}, base, {
      ok: false,
      reason: 'Does not fit: ' + ((dedupeBlockers(blockers)[0] || {}).message || 'Required content exceeds the printable area'),
      blockers: dedupeBlockers(blockers),
      attempts: failuresByTier.reduce(function (n, t) { return n + t.failures.length; }, 0)
    });
  }

  /* ---------- Scanning grade wrapper ---------- */

  const GRADE_SCAN_OK = 'Scan OK';
  const GRADE_TEST_FIRST = 'Test first';
  const GRADE_MAY_NOT_SCAN = 'May not scan';

  function gradeLayoutResult(result) {
    if (!result.ok) {
      return {
        grade: GRADE_MAY_NOT_SCAN,
        gradeReason: result.reason || 'Layout does not fit the printable area'
      };
    }
    if (result.format === 'qr') {
      return {
        grade: GRADE_SCAN_OK,
        gradeReason: 'QR fits at the 3-dot/0.33 mm module floor with a 4-module quiet zone and ECC M'
      };
    }
    if (result.format === 'datamatrix') {
      if (result.moduleTier === 'preferred') {
        return {
          grade: GRADE_TEST_FIRST,
          gradeReason: 'Fits at the preferred 3-dot/0.33 mm module with a 1-module quiet zone; grade is capped at Test first until a real scan is confirmed'
        };
      }
      return {
        grade: GRADE_TEST_FIRST,
        gradeReason: 'Fits only with the hard floor (2-dot/0.25 mm module); grade is capped at Test first until a real scan is confirmed'
      };
    }
    const preferredModule = result.moduleTier === 'preferred';
    const preferredHeight = +result.barHeight >= FLOORS.barcode.preferredBarHeightMm - FLOOR_EPS;
    if (preferredModule && preferredHeight) {
      return {
        grade: GRADE_SCAN_OK,
        gradeReason: 'Fits at the preferred 3-dot/0.33 mm module and ' + FLOORS.barcode.preferredBarHeightMm + ' mm bar height'
      };
    }
    return {
      grade: GRADE_TEST_FIRST,
      gradeReason: 'Fits only with the hard floor (2-dot/0.25 mm module or ' + FLOORS.barcode.minBarHeightMm + ' mm bar height); test scan before production'
    };
  }

  function fitLayout(input, options) {
    const result = fitLayoutCore(input, options);
    return Object.assign({}, result, gradeLayoutResult(result));
  }

  const compileLayout = fitLayout;

  /* ---------- Tag capability table ---------- */

  function tagCapabilities(options) {
    const o = options || {};
    const dpi = finitePositive(o.dpi) || 203;
    const payloads = resolvePayloads(o);
    const widths = printedWidths(Object.assign({}, o, { dpi: dpi }));
    const bm = widths.code128;
    const qm = widths.qr;
    const dm = widths.datamatrix;
    const common = {};
    if (o.fields !== undefined) common.fields = o.fields;
    if (o.required !== undefined) common.required = o.required;
    if (o.logo !== undefined) common.logo = o.logo;
    if (o.logoRequired !== undefined) common.logoRequired = o.logoRequired;
    if (o.template !== undefined) common.template = o.template;
    if (o.measureText !== undefined) common.measureText = o.measureText;

    function summarize(run, format) {
      const isQr = format === 'qr';
      const is2d = isQr || format === 'datamatrix';
      if (!run.ok) {
        return {
          format: format,
          fits: false, level: null, preferred: false, hardFloor: false,
          grade: run.grade || GRADE_MAY_NOT_SCAN,
          gradeReason: run.gradeReason || run.reason || 'Layout does not fit the printable area',
          reason: run.reason,
          blockers: run.blockers || []
        };
      }
      const modTier = run.code && run.code.moduleTier;
      const preferred = isQr ? false : modTier === 'preferred';
      return {
        format: format,
        fits: true,
        level: isQr ? 'hard-floor' : (preferred ? 'preferred' : 'hard-floor'),
        preferred: preferred,
        hardFloor: true,
        moduleTier: modTier,
        moduleDots: run.code ? run.code.moduleDots : null,
        moduleMm: run.code ? run.code.moduleMm : null,
        widthMm: run.code ? run.code.w : null,
        heightMm: run.code ? run.code.h : null,
        barHeightMm: is2d ? (run.code ? run.code.h : null) : run.barHeight,
        arrangement: run.arrangement,
        grade: run.grade,
        gradeReason: run.gradeReason,
        reason: null,
        blockers: []
      };
    }

    const tags = TAG_SIZES.map(function (sz) {
      const w = sz[0];
      const h = sz[1];
      const geometryLabel = { w: w, h: h };
      if (isJewel(w, h)) geometryLabel.rattail = geomFor(w, h);
      const safe = safeRegions(geometryLabel);
      const region = pickRegion(safe.regions);
      const formats = {};
      Codecs.FORMAT_IDS.forEach(function (format) {
        const run = fitLayout(Object.assign({}, common, {
          w: w, h: h, dpi: dpi, format: format,
          code: payloads[format],
          set: format === 'code128' ? o.set : undefined
        }));
        formats[format] = summarize(run, format);
      });
      return {
        tag: w + 'x' + h,
        size: [w, h],
        w: w, h: h,
        ratTail: !!isJewel(w, h),
        printable: region ? { region: region.id, x: region.x, y: region.y, w: region.w, h: region.h } : null,
        formats: formats,
        code128: Object.assign({}, formats.code128),
        qr: Object.assign({}, formats.qr),
        datamatrix: Object.assign({}, formats.datamatrix)
      };
    });

    const formats = {};
    Codecs.FORMAT_IDS.forEach(function (id) {
      const meta = Codecs.formatMeta(id) || {};
      const info = widths.formats[id] || {};
      const fitsTags = tags.filter(function (t) { return t.formats[id].fits; }).map(function (t) { return t.tag; });
      const preferredTags = tags.filter(function (t) {
        return t.formats[id].fits && t.formats[id].preferred;
      }).map(function (t) { return t.tag; });
      const scanOkTags = tags.filter(function (t) {
        return t.formats[id].grade === GRADE_SCAN_OK;
      }).map(function (t) { return t.tag; });
      const testFirstTags = tags.filter(function (t) {
        return t.formats[id].grade === GRADE_TEST_FIRST;
      }).map(function (t) { return t.tag; });
      const mayNotScanTags = tags.filter(function (t) {
        return t.formats[id].grade === GRADE_MAY_NOT_SCAN;
      }).map(function (t) { return t.tag; });
      formats[id] = {
        id: id,
        name: meta.name || id,
        kind: meta.kind || (id === 'qr' ? '2d' : '1d'),
        sample: meta.sample || Codecs.sample(id),
        payload: payloads[id],
        ok: !!info.ok,
        error: info.error || null,
        metrics: info,
        fitsTags: fitsTags,
        preferredTags: preferredTags,
        scanOkTags: scanOkTags,
        testFirstTags: testFirstTags,
        mayNotScanTags: mayNotScanTags
      };
    });

    const codeFits = tags.filter(function (t) { return t.code128.fits; }).map(function (t) { return t.tag; });
    const codePreferred = tags.filter(function (t) { return t.code128.fits && t.code128.preferred; }).map(function (t) { return t.tag; });
    const qrFits = tags.filter(function (t) { return t.qr.fits; }).map(function (t) { return t.tag; });
    const dmFits = tags.filter(function (t) { return t.datamatrix.fits; }).map(function (t) { return t.tag; });
    const dmPreferred = tags.filter(function (t) { return t.datamatrix.fits && t.datamatrix.preferred; }).map(function (t) { return t.tag; });

    const gradeTable = tags.map(function (t) {
      const row = { tag: t.tag, size: t.size.slice(), grades: {}, reasons: {} };
      Codecs.FORMAT_IDS.forEach(function (id) {
        row.grades[id] = t.formats[id].grade;
        row.reasons[id] = t.formats[id].gradeReason;
      });
      return row;
    });

    return {
      ok: !!(bm.ok && qm.ok && dm.ok),
      dpi: dpi,
      code: payloads.code128,
      code128: Object.assign({}, bm, {
        fitsTags: codeFits,
        preferredTags: codePreferred
      }),
      qr: Object.assign({}, qm, {
        fitsTags: qrFits
      }),
      datamatrix: Object.assign({}, dm, {
        fitsTags: dmFits,
        preferredTags: dmPreferred
      }),
      widths: widths,
      formats: formats,
      skippedFormats: Codecs.SKIPPED_FORMATS.map(function (f) {
        return { id: f.id, name: f.name, reason: f.reason };
      }),
      gradeTable: gradeTable,
      tags: tags
    };
  }

  return Object.freeze({
    FONTS: FONTS,
    FLOORS: FLOORS,
    EFFECTIVE_TEXT_FLOORS: EFFECTIVE_TEXT_FLOORS,
    TEXT_SIZES: TEXT_SIZES,
    LAYOUT_SPACING: LAYOUT_SPACING,
    TAG_SIZES: TAG_SIZES,
    JEWEL_SIZES: JEWEL_SIZES,
    FIELD_DEFS: FIELD_DEFS,
    FIELD_ORDER: Object.freeze(FIELD_ORDER.slice()),
    DESIGN_TEMPLATES: DESIGN_TEMPLATES,
    isJewel: isJewel,
    geomFor: geomFor,
    area: area,
    getPrintArea: getPrintArea,
    bbox: bbox,
    safeRegions: safeRegions,
    pickRegion: pickRegion,
    modelMeasureText: modelMeasureText,
    wrapText: wrapText,
    code128Info: code128Info,
    barcodeMetrics: barcodeMetrics,
    qrInfo: qrInfo,
    qrMetrics: qrMetrics,
    datamatrixInfo: datamatrixInfo,
    datamatrixMetrics: datamatrixMetrics,
    printedWidths: printedWidths,
    logoGeometry: logoGeometry,
    preflight: preflight,
    fitLayout: fitLayout,
    compileLayout: compileLayout,
    tagCapabilities: tagCapabilities
  });
});

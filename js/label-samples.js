/* Five sample jewellery rat-tail label designs (step 3 of the label catalogue).
   UI-free UMD: window.MX_LABEL_SAMPLES in the browser, require() in Node.
   Every compiled label uses the existing element schema and is accepted by the
   fit engine's strict preflight (safe edges, fold/tail exclusion, text floors,
   Data Matrix quiet zone/module floor, no overlap). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./label-fit.js'));
  else root.MX_LABEL_SAMPLES = factory(root.MX_LABEL_FIT);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Fit) {
  'use strict';
  if (!Fit) throw new Error('MX_LABEL_FIT must be loaded before label-samples.js');

  const DPI = 203;
  const TYPE = Object.freeze({
    hero: Object.freeze({ fs: 3.0, lsp: 1.08, b: 1 }),
    strong: Object.freeze({ fs: 2.8, lsp: 1.06, b: 1 }),
    body: Object.freeze({ fs: 2.5, lsp: 1.05, b: 0 }),
    bodyBold: Object.freeze({ fs: 2.5, lsp: 1.05, b: 1 }),
    micro: Object.freeze({ fs: 2.1, lsp: 1.05, b: 0 }),
    microBold: Object.freeze({ fs: 2.1, lsp: 1.05, b: 1 })
  });
  const lineH = t => t.fs * t.lsp;
  const HERO_H = lineH(TYPE.hero);
  const STRONG_H = lineH(TYPE.strong);
  const BODY_H = lineH(TYPE.body);
  const MICRO_H = lineH(TYPE.micro);

  const SAMPLE_FIELDS = Object.freeze({
    shopName: 'Asha Jewels',
    item: 'Gold Ring',
    purity: '22K 916',
    grossWeight: '8.420 g',
    netWeight: '7.950 g',
    price: '₹42,500',
    code: '001234567897',
    codeText: '001234567897'
  });

  const FIELD_LABELS = Object.freeze({
    purity: 'Purity',
    price: 'Price',
    grossWeight: 'Gross',
    netWeight: 'Net',
    item: 'Item',
    shopName: 'Shop'
  });

  const DESIGNS = Object.freeze([
    Object.freeze({ id: 'ledger', name: 'Ledger Classic', summary: 'Serif-free editorial header and an aligned label/value weight table; Data Matrix on the back.' }),
    Object.freeze({ id: 'crest', name: 'Atelier Crest', summary: 'Centred boutique hierarchy with a double rule ornament and a scan panel beside the price.' }),
    Object.freeze({ id: 'spotlight', name: 'Price Spotlight', summary: 'Knockout black price band, quiet item/purity block and compact G/N weight column.' }),
    Object.freeze({ id: 'heritage', name: 'Heritage Banner', summary: 'Knockout shop banner, ruled fields and a bracketed Data Matrix beside the price and weights.' }),
    Object.freeze({ id: 'split', name: 'Modern Split', summary: 'Vertical accent bar, right-aligned price/item/purity and a clean scan column with G/N weights.' })
  ]);

  function round2(n) { return Math.round(n * 1000) / 1000; }

  function shell(w, h) {
    const L = {
      name: 'Sample label', w: w, h: h, dpi: DPI, unit: 'mm', paper: 'gap', gap: 3,
      mode: 'auto', dir: 0, tear: 'off', shape: 'rect', mirror: false, mirrorCopy: false,
      flip: false, across: 1, gapMm: 3, bg: null, els: []
    };
    const g = Fit.geomFor(w, h);
    if (g) L.rattail = g;
    return L;
  }

  function normalizeFields(input, codeOverride) {
    const src = Object.assign({}, SAMPLE_FIELDS, input || {});
    const code = String(codeOverride !== undefined ? codeOverride : (src.code || '')).trim();
    const out = {};
    ['shopName', 'item', 'purity', 'grossWeight', 'netWeight', 'price', 'codeText'].forEach(function (k) {
      const v = src[k];
      out[k] = v === undefined || v === null ? '' : String(v).trim();
    });
    out.code = code;
    if (!out.codeText && code) out.codeText = code;
    return out;
  }

  function bar(id, x, y, w, h) {
    return {
      id: id, type: 'shape', x: round2(x), y: round2(y), w: round2(w), h: round2(h),
      kind: 'rect', fill: 'black', outlineMm: 0, rot: 0
    };
  }

  function text(id, x, y, w, textValue, type, opts) {
    const o = opts || {};
    const h = lineH(type);
    return {
      id: id, type: 'text', x: round2(x), y: round2(y), w: round2(w), h: round2(h),
      text: String(textValue), fs: type.fs, b: type.b ? 1 : 0, i: 0, u: 0,
      al: o.al || 'l', font: o.font || 'sans', inv: o.inv ? 1 : 0,
      lsp: type.lsp, ltr: 0, fit: 0,
      field: o.field || undefined,
      required: !!o.required,
      textTier: o.required ? 'primary' : 'secondary',
      humanCode: o.humanCode ? true : undefined
    };
  }

  function dataMatrix(ctx) {
    const m = Fit.datamatrixMetrics(ctx.code, { dpi: DPI, qz: 1 });
    if (!m.ok) return { ok: false, error: m.error || 'Invalid Data Matrix value' };
    ctx.allPreferred = ctx.regions.every(function (r) {
      return r.w + 1e-6 >= m.preferredSideMm && r.h + 1e-6 >= m.preferredSideMm;
    });
    if (!ctx.allPreferred && !(m.minSideMm <= Math.min(ctx.front.w, ctx.front.h))) {
      return { ok: false, error: 'Code does not fit the printable flap' };
    }
    const tier = ctx.allPreferred ? 'preferred' : 'floor';
    const side = ctx.allPreferred ? m.preferredSideMm : m.minSideMm;
    const dots = ctx.allPreferred ? m.preferredDotsPerModule : m.minDotsPerModule;
    return {
      ok: true,
      tier: tier,
      side: side,
      metrics: m,
      element: function (x, y) {
        return {
          id: 'code-datamatrix', type: 'barcode', sym: 'datamatrix',
          x: round2(x), y: round2(y), w: side, h: side,
          text: ctx.code, qz: 1, show: 0, set: 'auto', fs: 0, rot: 0,
          role: 'code', required: true, fit: 0,
          moduleTier: tier, moduleDots: dots, moduleMm: side / m.totalModulesPerSide,
          modulesPerSide: m.modulesPerSide, symbolModules: m.modulesPerSide,
          quietModulesEach: m.quietModulesEach, quietModules: m.quietModules,
          totalModulesPerSide: m.totalModulesPerSide, totalModules: m.totalModulesPerSide
        };
      }
    };
  }

  function addCodeText(els, ctx, B, codeText, y, opts) {
    const o = opts || {};
    if (!codeText) return;
    const type = TYPE.micro;
    els.push(text('code-human', B.x, y, B.w, codeText, type, {
      al: o.al || 'c', font: 'mono', field: 'codeText', humanCode: true
    }));
  }

  function maxRows(h, rowH, gap) {
    if (h + 1e-6 < rowH) return 0;
    return Math.floor((h + gap + 1e-6) / (rowH + gap));
  }

  /* ---------- 1. Ledger Classic ---------- */
  function buildLedger(ctx, inc) {
    const F = ctx.front, B = ctx.back, S = ctx.dm.side, f = ctx.fields;
    const els = [];
    const used = {};
    let y = F.y;

    if (inc.shopName) {
      els.push(text('shop', F.x, y, F.w, f.shopName, TYPE.bodyBold, { field: 'shopName', required: true }));
      used.shopName = true;
      y += BODY_H + 0.12;
      els.push(bar('rule-shop', F.x, y, F.w, 0.16));
      y += 0.16 + 0.16;
    }
    if (inc.item) {
      els.push(text('item', F.x, y, F.w, f.item, TYPE.strong, { field: 'item', required: true }));
      used.item = true;
      y += STRONG_H + 0.15;
    }

    const rowGap = 0.15;
    const frontCap = maxRows((F.y + F.h) - y, BODY_H, rowGap);
    const frontOrder = [
      ['purity', 'purity'], ['price', 'price'], ['grossWeight', 'grossWeight'], ['netWeight', 'netWeight']
    ];
    const labelCol = 6.4;
    let placed = 0;
    for (const pair of frontOrder) {
      const key = pair[0];
      if (!inc[key] || placed >= frontCap) continue;
      const rowY = y;
      const labelH = lineH(TYPE.micro);
      els.push(text('lbl-' + key, F.x, rowY + (BODY_H - labelH) / 2, labelCol, FIELD_LABELS[key], TYPE.micro, { al: 'l' }));
      const vx = F.x + labelCol + 0.25;
      els.push(text('val-' + key, vx, rowY, F.w - labelCol - 0.25, f[key], TYPE.body, {
        al: 'r', field: key, required: true
      }));
      used[key] = true;
      y += BODY_H + rowGap;
      placed++;
    }

    let upperH = B.h;
    if (inc.codeText) {
      upperH -= MICRO_H + 0.18;
      addCodeText(els, ctx, B, f.codeText, B.y + B.h - MICRO_H);
      used.codeText = true;
    }
    if (upperH + 1e-6 < S) return null;
    const dy = B.y + (upperH - S) / 2;
    els.push(ctx.dm.element(B.x, dy));
    const colX = B.x + S + 0.30;
    const colW = B.w - S - 0.30;
    const pool = ['price', 'grossWeight', 'netWeight', 'purity'].filter(function (k) {
      return inc[k] && !used[k];
    });
    const cap = maxRows(Math.min(upperH, S), BODY_H, rowGap);
    const show = pool.slice(0, cap);
    libraryStack(els, ctx, colX, B.y + (upperH - S) / 2, colW, S, show, inc, used, 'back');
    return els;
  }

  function libraryStack(els, ctx, x, y0, w, h, keys, inc, used, prefix) {
    if (!keys.length) return;
    const f = ctx.fields;
    const gap = 0.15;
    const total = keys.length * BODY_H + (keys.length - 1) * gap;
    let y = y0 + Math.max(0, (h - total) / 2);
    keys.forEach(function (key) {
      const type = key === 'price' ? TYPE.bodyBold : TYPE.body;
      const val = key === 'price'
        ? f[key]
        : (w >= 16 ? FIELD_LABELS[key] + ' ' + f[key] : (key === 'grossWeight' ? 'G ' : key === 'netWeight' ? 'N ' : '') + f[key]);
      els.push(text(prefix + '-' + key, x, y, w, val, type, {
        al: 'r', field: key, required: true
      }));
      used[key] = true;
      y += BODY_H + gap;
    });
  }

  /* ---------- 2. Atelier Crest ---------- */
  function buildCrest(ctx, inc) {
    const F = ctx.front, B = ctx.back, S = ctx.dm.side, f = ctx.fields;
    const els = [];
    const used = {};
    let y = F.y;

    if (inc.shopName) {
      els.push(text('shop', F.x, y, F.w, f.shopName, TYPE.bodyBold, { al: 'c', field: 'shopName', required: true }));
      used.shopName = true;
      y += BODY_H + 0.12;
      els.push(bar('orn-1', F.x + F.w * 0.32, y, F.w * 0.36, 0.16));
      y += 0.16 + 0.10;
      els.push(bar('orn-2', F.x + F.w * 0.14, y, F.w * 0.72, 0.16));
      y += 0.16 + 0.14;
    }
    if (inc.item) {
      els.push(text('item', F.x, y, F.w, f.item, TYPE.strong, { al: 'c', field: 'item', required: true }));
      used.item = true;
      y += STRONG_H + 0.12;
    }
    if (inc.purity) {
      els.push(text('purity', F.x, y, F.w, f.purity, TYPE.body, { al: 'c', field: 'purity', required: true }));
      used.purity = true;
      y += BODY_H + 0.12;
    }
    if (inc.grossWeight && y + BODY_H <= F.y + F.h + 1e-6) {
      els.push(text('gross', F.x, y, F.w, 'Gross ' + f.grossWeight, TYPE.body, { al: 'c', field: 'grossWeight', required: true }));
      used.grossWeight = true;
      y += BODY_H + 0.12;
    }

    let upperH = B.h;
    if (inc.codeText) {
      upperH -= MICRO_H + 0.18;
      addCodeText(els, ctx, B, f.codeText, B.y + B.h - MICRO_H);
      used.codeText = true;
    }
    if (upperH + 1e-6 < S) return null;
    els.push(ctx.dm.element(B.x, B.y + (upperH - S) / 2));
    const colX = B.x + S + 0.30;
    const colW = B.w - S - 0.30;
    const pool = ['price', 'grossWeight', 'netWeight'].filter(function (k) {
      return inc[k] && !used[k];
    });
    const cap = maxRows(Math.min(upperH, S), BODY_H, 0.15);
    const show = pool.slice(0, cap);
    libraryStack(els, ctx, colX, B.y + (upperH - S) / 2, colW, S, show, inc, used, 'back');
    return els;
  }

  /* ---------- 3. Price Spotlight ---------- */
  function buildSpotlight(ctx, inc) {
    const F = ctx.front, B = ctx.back, S = ctx.dm.side, f = ctx.fields;
    const els = [];
    const used = {};
    let y = F.y;

    if (inc.price) {
      els.push(text('price-band', F.x, y, F.w, f.price, TYPE.hero, {
        al: 'c', inv: true, field: 'price', required: true
      }));
      used.price = true;
      y += HERO_H + 0.15;
    }
    if (inc.item) {
      els.push(text('item', F.x, y, F.w, f.item, TYPE.strong, { al: 'l', field: 'item', required: true }));
      used.item = true;
      y += STRONG_H + 0.12;
    }
    if (inc.purity) {
      els.push(text('purity', F.x, y, F.w, f.purity, TYPE.body, { al: 'l', field: 'purity', required: true }));
      used.purity = true;
      y += BODY_H + 0.12;
    }

    // Back: shop header, then code + weight column.
    let by = B.y;
    if (inc.shopName) {
      els.push(text('shop', B.x, by, B.w, f.shopName, TYPE.bodyBold, { al: 'l', field: 'shopName', required: true }));
      used.shopName = true;
      by += BODY_H + 0.10;
      els.push(bar('rule-shop', B.x, by, B.w, 0.14));
      by += 0.14 + 0.14;
    }
    let availH = (B.y + B.h) - by;
    let reserveCode = false;
    if (inc.codeText && availH + 1e-6 >= S + 0.18 + MICRO_H) reserveCode = true;
    const upperH = availH - (reserveCode ? MICRO_H + 0.18 : 0);
    if (upperH + 1e-6 < S) return null;
    const dmY = by + (upperH - S) / 2;
    els.push(ctx.dm.element(B.x, dmY));
    if (reserveCode) {
      addCodeText(els, ctx, B, f.codeText, by + upperH + 0.18);
      used.codeText = true;
    }
    const colX = B.x + S + 0.30;
    const colW = B.w - S - 0.30;
    const pool = ['grossWeight', 'netWeight'].filter(function (k) { return inc[k] && !used[k]; });
    const cap = maxRows(Math.min(upperH, S), BODY_H, 0.15);
    const show = pool.slice(0, cap);
    const gap = 0.15;
    const total = show.length * BODY_H + Math.max(0, show.length - 1) * gap;
    let wy = by + (upperH - total) / 2;
    show.forEach(function (key) {
      const longLabel = FIELD_LABELS[key];
      const full = colW >= 16 ? longLabel + ' ' + f[key] : (key === 'grossWeight' ? 'G ' : 'N ') + f[key];
      els.push(text('back-' + key, colX, wy, colW, full, TYPE.body, {
        al: 'l', field: key, required: true
      }));
      used[key] = true;
      wy += BODY_H + gap;
    });
    return els;
  }

  /* ---------- 4. Heritage Banner ---------- */
  function buildHeritage(ctx, inc) {
    const F = ctx.front, B = ctx.back, S = ctx.dm.side, f = ctx.fields;
    const els = [];
    const used = {};
    let y = F.y;

    if (inc.shopName) {
      els.push(text('shop-band', F.x, y, F.w, f.shopName, TYPE.bodyBold, {
        al: 'c', inv: true, field: 'shopName', required: true
      }));
      used.shopName = true;
      y += BODY_H + 0.14;
    }
    if (inc.item) {
      els.push(text('item', F.x, y, F.w, f.item, TYPE.strong, { al: 'l', field: 'item', required: true }));
      used.item = true;
      y += STRONG_H + 0.10;
    }
    if (inc.purity) {
      els.push(text('purity', F.x, y, F.w, f.purity, TYPE.body, { al: 'l', field: 'purity', required: true }));
      used.purity = true;
      y += BODY_H + 0.12;
    }
    // Optional aligned weight row on taller tags.
    const rowGap = 0.15;
    const cap = maxRows((F.y + F.h) - y, BODY_H, rowGap);
    const labelCol = 6.4;
    let placed = 0;
    for (const key of ['grossWeight', 'netWeight']) {
      if (!inc[key] || placed >= cap) continue;
      const lh = lineH(TYPE.micro);
      els.push(text('lbl-' + key, F.x, y + (BODY_H - lh) / 2, labelCol, FIELD_LABELS[key], TYPE.micro, { al: 'l' }));
      els.push(text('val-' + key, F.x + labelCol + 0.25, y, F.w - labelCol - 0.25, f[key], TYPE.body, {
        al: 'r', field: key, required: true
      }));
      used[key] = true;
      y += BODY_H + rowGap;
      placed++;
    }

    // Back: bracketed Data Matrix, human code below, price and weights at right.
    let upperH = B.h;
    if (inc.codeText) {
      upperH -= MICRO_H + 0.18;
      addCodeText(els, ctx, B, f.codeText, B.y + B.h - MICRO_H);
      used.codeText = true;
    }
    if (upperH + 1e-6 < S + 0.48) return null;
    const dmY = B.y + (upperH - S) / 2;
    els.push(ctx.dm.element(B.x, dmY));
    els.push(bar('brk-top', B.x, dmY - 0.12 - 0.12, S, 0.12));
    els.push(bar('brk-bot', B.x, dmY + S + 0.12, S, 0.12));
    const colX = B.x + S + 0.30;
    const colW = B.w - S - 0.30;
    const pool = ['price', 'grossWeight', 'netWeight'].filter(function (k) {
      return inc[k] && !used[k];
    });
    const rcap = maxRows(upperH, BODY_H, 0.15);
    const show = pool.slice(0, rcap);
    const gap = 0.15;
    const total = show.length * BODY_H + Math.max(0, show.length - 1) * gap;
    let ry = B.y + (upperH - total) / 2;
    show.forEach(function (key) {
      let val = f[key];
      if (key !== 'price' && colW >= 16) val = FIELD_LABELS[key] + ' ' + val;
      else if (key !== 'price' && colW < 16) val = (key === 'grossWeight' ? 'G ' : 'N ') + val;
      els.push(text('back-' + key, colX, ry, colW, val, key === 'price' ? TYPE.bodyBold : TYPE.body, {
        al: 'l', field: key, required: true
      }));
      used[key] = true;
      ry += BODY_H + gap;
    });
    return els;
  }

  /* ---------- 5. Modern Split ---------- */
  function buildSplit(ctx, inc) {
    const F = ctx.front, B = ctx.back, S = ctx.dm.side, f = ctx.fields;
    const els = [];
    const used = {};
    let y = F.y;

    // Full-height accent bar on the front flap.
    els.push(bar('accent', F.x, F.y, 0.34, F.h));
    const tx = F.x + 0.34 + 0.28;
    const tw = F.w - 0.34 - 0.28;

    if (inc.price) {
      els.push(text('price', tx, y, tw, f.price, TYPE.hero, { al: 'r', field: 'price', required: true }));
      used.price = true;
      y += HERO_H + 0.12;
    }
    if (inc.item) {
      els.push(text('item', tx, y, tw, f.item, TYPE.strong, { al: 'r', field: 'item', required: true }));
      used.item = true;
      y += STRONG_H + 0.10;
    }
    if (inc.purity) {
      els.push(text('purity', tx, y, tw, f.purity, TYPE.body, { al: 'r', field: 'purity', required: true }));
      used.purity = true;
      y += BODY_H + 0.12;
    }

    // Back: shop right-aligned over a rule, code + weights below.
    let by = B.y;
    if (inc.shopName) {
      els.push(text('shop', B.x, by, B.w, f.shopName, TYPE.bodyBold, { al: 'r', field: 'shopName', required: true }));
      used.shopName = true;
      by += BODY_H + 0.10;
      els.push(bar('rule-shop', B.x, by, B.w, 0.14));
      by += 0.14 + 0.14;
    }
    let availH = (B.y + B.h) - by;
    let reserveCode = false;
    if (inc.codeText && availH + 1e-6 >= S + 0.18 + MICRO_H) reserveCode = true;
    const upperH = availH - (reserveCode ? MICRO_H + 0.18 : 0);
    if (upperH + 1e-6 < S) return null;
    const dmY = by + (upperH - S) / 2;
    els.push(ctx.dm.element(B.x, dmY));
    if (reserveCode) {
      addCodeText(els, ctx, B, f.codeText, by + upperH + 0.18, { al: 'l' });
      used.codeText = true;
    }
    const colX = B.x + S + 0.30;
    const colW = B.w - S - 0.30;
    const pool = ['grossWeight', 'netWeight'].filter(function (k) { return inc[k] && !used[k]; });
    const cap = maxRows(Math.min(upperH, S), BODY_H, 0.15);
    const show = pool.slice(0, cap);
    const gap = 0.15;
    const total = show.length * BODY_H + Math.max(0, show.length - 1) * gap;
    let wy = by + (upperH - total) / 2;
    show.forEach(function (key) {
      const val = colW >= 16 ? FIELD_LABELS[key] + ' ' + f[key] : (key === 'grossWeight' ? 'G ' : 'N ') + f[key];
      els.push(text('back-' + key, colX, wy, colW, val, TYPE.body, { al: 'l', field: key, required: true }));
      used[key] = true;
      wy += BODY_H + gap;
    });
    return els;
  }

  const BUILDERS = Object.freeze({
    ledger: buildLedger,
    crest: buildCrest,
    spotlight: buildSpotlight,
    heritage: buildHeritage,
    split: buildSplit
  });

  // Lower-priority fields are dropped first when a tag is too small.
  const DROP_PRIORITY = Object.freeze([
    'codeText', 'netWeight', 'grossWeight', 'price', 'purity', 'item', 'shopName'
  ]);
  const PRIORITY_SCORE = Object.freeze({
    shopName: 100, item: 95, purity: 85, price: 90,
    grossWeight: 55, netWeight: 50, codeText: 40
  });

  function subsets() {
    const keys = DROP_PRIORITY.slice();
    const out = [];
    for (let mask = (1 << keys.length) - 1; mask >= 0; mask--) {
      const inc = {};
      let score = 0;
      keys.forEach(function (k, i) {
        if (mask & (1 << i)) { inc[k] = true; score += PRIORITY_SCORE[k]; }
      });
      out.push({ inc: inc, score: score, count: keys.filter(k => inc[k]).length });
    }
    out.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return b.count - a.count;
    });
    return out;
  }
  const SUBSETS = subsets();

  function compileSample(designId, size, fieldsInput, options) {
    const design = DESIGNS.find(function (d) { return d.id === designId; });
    if (!design) return { ok: false, designId: designId, reason: 'Unknown sample design "' + designId + '"', blockers: [] };
    const w = Array.isArray(size) ? +size[0] : +size.w;
    const h = Array.isArray(size) ? +size[1] : +size.h;
    const opts = options || {};
    const dpi = +opts.dpi || DPI;
    const fields = normalizeFields(fieldsInput, opts.code);
    if (!fields.code) return { ok: false, designId: designId, design: design, reason: 'Code is required', blockers: [] };
    if (!Fit.isJewel(w, h)) return { ok: false, designId: designId, design: design, size: [w, h], reason: 'Not a jewellery rat-tail size', blockers: [] };

    const label = shell(w, h);
    label.name = design.name + ' ' + w + '×' + h;
    label.dpi = dpi;
    const geo = Fit.safeRegions(label);
    const front = geo.regions.find(function (r) { return r.id === 'front'; });
    const back = geo.regions.find(function (r) { return r.id === 'back'; });
    if (!front || !back) return { ok: false, designId: designId, design: design, size: [w, h], reason: 'Rat-tail printable flaps are missing', blockers: [] };

    const ctx = { w: w, h: h, dpi: dpi, fields: fields, code: fields.code, front: front, back: back, regions: geo.regions, allPreferred: false };
    ctx.dm = dataMatrix(ctx);
    if (!ctx.dm.ok) {
      return {
        ok: false, designId: designId, design: design, size: [w, h], dpi: dpi, reason: ctx.dm.error,
        blockers: [{ type: 'code-fit', message: ctx.dm.error }]
      };
    }
    const builder = BUILDERS[design.id];
    let lastBlockers = [];
    for (const sub of SUBSETS) {
      // Required design-side anchors (item, shop, purity, price) are kept ahead
      // of the optional human-readable code line and weights by the sort above.
      const els = builder(ctx, sub.inc);
      if (!els) continue;
      const trial = Object.assign({}, label, { els: els });
      const pf = Fit.preflight(trial, { dpi: dpi });
      if (!pf.ok) { lastBlockers = pf.issues; continue; }
      const includedFields = [];
      trial.els.forEach(function (e) {
        if (e.type === 'text' && e.field && includedFields.indexOf(e.field) < 0) includedFields.push(e.field);
      });
      const allTextFields = ['shopName', 'item', 'purity', 'grossWeight', 'netWeight', 'price', 'codeText'];
      return {
        ok: true,
        designId: design.id,
        designName: design.name,
        design: design,
        size: [w, h],
        w: w, h: h, dpi: dpi,
        label: trial,
        els: trial.els,
        code: trial.els.find(function (e) { return e.role === 'code'; }),
        codeText: trial.els.find(function (e) { return e.humanCode; }) || null,
        includedFields: includedFields,
        droppedFields: allTextFields.filter(function (k) { return fields[k] !== '' && includedFields.indexOf(k) < 0; }),
        dm: { side: ctx.dm.side, tier: ctx.dm.tier, metrics: ctx.dm.metrics },
        preflight: pf,
        reason: null,
        blockers: []
      };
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

  return Object.freeze({
    DESIGNS: DESIGNS,
    SAMPLE_FIELDS: SAMPLE_FIELDS,
    SAMPLE_SIZES: Object.freeze([[100, 15], [90, 12], [63, 11]]),
    JEWEL_SIZES: Fit.JEWEL_SIZES,
    DPI: DPI,
    compileSample: compileSample,
    compileAll: compileAll
  });
});

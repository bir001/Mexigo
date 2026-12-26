/* Verified local barcode and QR codecs (no network, no external libraries).

   The codecs in this module are the only formats treated as verified by the
   form fit engine. Each encoder is covered by tests against known-valid
   reference output and validation rules. Data Matrix (ECC200, digits only,
   square 10x10 to 16x16) is implemented locally. PDF417, Aztec and Micro QR
   are intentionally not implemented here and remain listed as skipped.

   Works as window.MX_LABEL_CODECS in the browser and via require() in Node. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MX_LABEL_CODECS = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* ---------- Format inventory ---------- */

  var FORMATS = Object.freeze([
    Object.freeze({ id: 'code128', name: 'Code 128', kind: '1d', sample: '001234567897', quietModulesEach: 10 }),
    Object.freeze({ id: 'gs1-128', name: 'GS1-128', kind: '1d', sample: '(10)AB123', quietModulesEach: 10 }),
    Object.freeze({ id: 'code39', name: 'Code 39', kind: '1d', sample: 'CODE39', quietModulesEach: 10 }),
    Object.freeze({ id: 'code93', name: 'Code 93', kind: '1d', sample: 'TEST93', quietModulesEach: 10 }),
    Object.freeze({ id: 'ean13', name: 'EAN-13', kind: '1d', sample: '4006381333931', quietModulesEach: 11 }),
    Object.freeze({ id: 'ean8', name: 'EAN-8', kind: '1d', sample: '96385074', quietModulesEach: 9 }),
    Object.freeze({ id: 'upca', name: 'UPC-A', kind: '1d', sample: '042100005264', quietModulesEach: 11 }),
    Object.freeze({ id: 'upce', name: 'UPC-E', kind: '1d', sample: '04252614', quietModulesEach: 9 }),
    Object.freeze({ id: 'itf', name: 'ITF (Interleaved 2 of 5)', kind: '1d', sample: '123456', quietModulesEach: 10 }),
    Object.freeze({ id: 'itf14', name: 'ITF-14', kind: '1d', sample: '18901234567897', quietModulesEach: 10 }),
    Object.freeze({ id: 'codabar', name: 'Codabar', kind: '1d', sample: 'A123456B', quietModulesEach: 10 }),
    Object.freeze({ id: 'msi', name: 'MSI (Mod 10)', kind: '1d', sample: '1234567', quietModulesEach: 10 }),
    Object.freeze({ id: 'qr', name: 'QR Code', kind: '2d', sample: '001234567897', quietModulesEach: 4 }),
    Object.freeze({ id: 'datamatrix', name: 'Data Matrix', kind: '2d', sample: '001234567897', quietModulesEach: 1 })
  ]);

  var FORMAT_BY_ID = {};
  FORMATS.forEach(function (f) { FORMAT_BY_ID[f.id] = f; });
  var FORMAT_IDS = Object.freeze(FORMATS.map(function (f) { return f.id; }));

  var SKIPPED_FORMATS = Object.freeze([
    Object.freeze({
      id: 'pdf417', name: 'PDF417',
      reason: 'Skipped: no verified offline encoder/reference implementation in this build.'
    }),
    Object.freeze({
      id: 'aztec', name: 'Aztec',
      reason: 'Skipped: no verified offline encoder/reference implementation in this build.'
    }),
    Object.freeze({
      id: 'microqr', name: 'Micro QR',
      reason: 'Skipped: no verified offline encoder/reference implementation in this build.'
    })
  ]);
  var SKIPPED_BY_ID = {};
  SKIPPED_FORMATS.forEach(function (f) { SKIPPED_BY_ID[f.id] = f; });

  var ALIASES = {
    'code128': 'code128', 'code-128': 'code128', 'code128a': 'code128',
    'code128b': 'code128', 'code128c': 'code128',
    'gs1': 'gs1-128', 'gs1128': 'gs1-128', 'gs1-128': 'gs1-128',
    'code39': 'code39', 'code-39': 'code39',
    'code93': 'code93', 'code-93': 'code93',
    'ean13': 'ean13', 'ean-13': 'ean13',
    'ean8': 'ean8', 'ean-8': 'ean8',
    'upca': 'upca', 'upc-a': 'upca', 'upc_a': 'upca',
    'upce': 'upce', 'upc-e': 'upce', 'upc_e': 'upce',
    'itf': 'itf', '2of5': 'itf', 'interleaved2of5': 'itf',
    'itf14': 'itf14', 'itf-14': 'itf14',
    'codabar': 'codabar',
    'msi': 'msi', 'msi10': 'msi',
    'qr': 'qr', 'qrcode': 'qr', 'qr-code': 'qr',
    'datamatrix': 'datamatrix', 'data-matrix': 'datamatrix', 'data_matrix': 'datamatrix',
    'ecc200': 'datamatrix', 'dm': 'datamatrix'
  };
  var SKIPPED_ALIASES = {
    'pdf417': 'pdf417', 'pdf-417': 'pdf417',
    'aztec': 'aztec', 'aztec-code': 'aztec',
    'microqr': 'microqr', 'micro-qr': 'microqr', 'micro_qr': 'microqr'
  };

  var COMPACT_ALIASES = {};
  Object.keys(ALIASES).forEach(function (k) {
    var c = k.replace(/[^a-z0-9]/g, '');
    if (!COMPACT_ALIASES[c]) COMPACT_ALIASES[c] = ALIASES[k];
  });
  var COMPACT_SKIPPED = {};
  Object.keys(SKIPPED_ALIASES).forEach(function (k) {
    COMPACT_SKIPPED[k.replace(/[^a-z0-9]/g, '')] = SKIPPED_ALIASES[k];
  });

  function normalizeFormat(name) {
    var s = String(name == null ? '' : name).trim().toLowerCase();
    return ALIASES[s] || COMPACT_ALIASES[s.replace(/[^a-z0-9]/g, '')] || null;
  }

  function skippedFormat(name) {
    var s = String(name == null ? '' : name).trim().toLowerCase();
    var id = SKIPPED_ALIASES[s] || COMPACT_SKIPPED[s.replace(/[^a-z0-9]/g, '')];
    return id ? SKIPPED_BY_ID[id] : null;
  }

  function fail(format, message, extra) {
    return Object.assign({ ok: false, format: format || null, error: message, msg: message }, extra || {});
  }

  function bitsToMods(bits) {
    var out = [];
    if (!bits) return out;
    var cur = bits.charAt(0), n = 1;
    for (var i = 1; i < bits.length; i++) {
      var b = bits.charAt(i);
      if (b === cur) n++;
      else { out.push([cur === '1', n]); cur = b; n = 1; }
    }
    out.push([cur === '1', n]);
    return out;
  }

  function modsToBits(mods) {
    var s = '';
    for (var i = 0; i < mods.length; i++) {
      s += (mods[i][0] ? '1' : '0').repeat(mods[i][1]);
    }
    return s;
  }

  function modsWidth(mods) {
    var n = 0;
    for (var i = 0; i < mods.length; i++) n += mods[i][1];
    return n;
  }

  function result1d(format, text, value, mods, quietEach, extra) {
    var symbolModules = modsWidth(mods);
    var meta = FORMAT_BY_ID[format];
    return Object.assign({
      ok: true,
      format: format,
      kind: '1d',
      name: meta ? meta.name : format,
      text: text,
      value: value == null ? text : value,
      mods: mods,
      bits: modsToBits(mods),
      symbolModules: symbolModules,
      quietModulesEach: quietEach,
      quietModules: quietEach * 2,
      totalModules: symbolModules + quietEach * 2
    }, extra || {});
  }

  /* ---------- Shared 1D tables ---------- */

  var C128 = [
    '212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213',
    '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132',
    '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211',
    '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313',
    '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331',
    '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111',
    '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214',
    '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111',
    '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141',
    '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141',
    '114131', '311141', '411131', '211412', '211214', '211232', '2331112'
  ];

  var EAN_L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  var EAN_G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
  var EAN_R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
  var EAN_P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
  var UPCE_NS0 = [0x38, 0x34, 0x32, 0x31, 0x2C, 0x26, 0x23, 0x2A, 0x29, 0x25];

  var C39A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%';
  var C39E = [
    0x034, 0x121, 0x061, 0x160, 0x031, 0x130, 0x070, 0x025, 0x124, 0x064,
    0x109, 0x049, 0x148, 0x019, 0x118, 0x058, 0x00D, 0x10C, 0x04C, 0x01C,
    0x103, 0x043, 0x142, 0x013, 0x112, 0x052, 0x007, 0x106, 0x046, 0x016,
    0x181, 0x0C1, 0x1C0, 0x091, 0x190, 0x0D0, 0x085, 0x184, 0x0C4, 0x0A8,
    0x0A2, 0x08A, 0x02A
  ];
  var C39STAR = 0x094;

  var C93A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-. $/+%abcd*';
  var C93E = [
    0x114, 0x148, 0x144, 0x142, 0x128, 0x124, 0x122, 0x150, 0x112, 0x10A,
    0x1A8, 0x1A4, 0x1A2, 0x194, 0x192, 0x18A, 0x168, 0x164, 0x162, 0x134,
    0x11A, 0x158, 0x14C, 0x146, 0x12C, 0x116, 0x1B4, 0x1B2, 0x1AC, 0x1A6,
    0x196, 0x19A, 0x16C, 0x166, 0x136, 0x13A, 0x12E, 0x1D4, 0x1D2, 0x1CA,
    0x16E, 0x176, 0x1AE, 0x126, 0x1DA, 0x1D6, 0x132, 0x15E
  ];

  var COD_A = '0123456789-$:/.+ABCD';
  var COD_E = [
    0x003, 0x006, 0x009, 0x060, 0x012, 0x042, 0x021, 0x024, 0x030, 0x048,
    0x00C, 0x018, 0x045, 0x051, 0x054, 0x015, 0x01A, 0x029, 0x00B, 0x00E
  ];

  var ITF_P = ['00110', '10001', '01001', '11000', '00101', '10100', '01100', '00011', '10010', '01010'];

  var MSI_P = [
    '100100100100', '100100100110', '100100110100', '100100110110', '100110100100',
    '100110100110', '100110110100', '100110110110', '110100100100', '110100100110'
  ];

  /* ---------- Check digits ---------- */

  // GS1 / GTIN mod-10 check digit (rightmost data digit weight 3, then 1).
  function mod10Check(body) {
    var sum = 0, weight = 3;
    for (var i = body.length - 1; i >= 0; i--) {
      sum += (+body.charAt(i)) * weight;
      weight = weight === 3 ? 1 : 3;
    }
    return String((10 - sum % 10) % 10);
  }

  function gtinCheck(body) { return mod10Check(body); }

  function msiMod10(data) {
    var sum = 0, j = 0;
    for (var i = data.length - 1; i >= 0; i--, j++) {
      var n = +data.charAt(i);
      if (j % 2 === 0) {
        n *= 2;
        if (n > 9) n -= 9;
      }
      sum += n;
    }
    return String((10 - sum % 10) % 10);
  }

  function digitsOnly(s) { return /^\d+$/.test(s); }

  /* ---------- Code 128 / GS1-128 ---------- */

  function c128Encode(value, opts) {
    var o = opts || {};
    var data = String(value == null ? '' : value);
    if (!data) return fail('code128', 'Code 128 value is empty');
    if (data.length > 80) return fail('code128', 'Code 128 value is too long (max 80 characters)');
    var set = o.set === undefined || o.set === null || o.set === '' ? 'auto' : String(o.set).toUpperCase();
    if (set === 'AUTO') set = 'auto';
    if (set !== 'auto' && set !== 'A' && set !== 'B' && set !== 'C') {
      return fail('code128', 'Code 128 set must be auto, A, B or C');
    }
    if (set === 'auto') set = (/^\d+$/.test(data) && data.length >= 4 && data.length % 2 === 0) ? 'C' : 'B';

    for (var ci = 0; ci < data.length; ci++) {
      var cc = data.charCodeAt(ci);
      if (cc < 32 || cc > 126) return fail('code128', 'Code 128 accepts printable ASCII characters only');
      if (set === 'A' && cc > 95) return fail('code128', 'Code 128 set A accepts ASCII 32-95 only');
    }
    if (set === 'C') {
      if (!digitsOnly(data) || data.length < 2 || data.length % 2 !== 0) {
        return fail('code128', 'Code 128 set C requires an even number of digits');
      }
    }

    var codes = [];
    if (set === 'A') codes.push(103);
    else if (set === 'C') codes.push(105);
    else codes.push(104);
    if (o.gs1) codes.push(102);

    if (set === 'C') {
      for (var i = 0; i < data.length; i += 2) codes.push(parseInt(data.slice(i, i + 2), 10));
    } else if (set === 'A') {
      for (var a = 0; a < data.length; a++) {
        var ca = data.charCodeAt(a);
        codes.push(ca < 32 ? ca + 64 : ca - 32);
      }
    } else {
      for (var b = 0; b < data.length; b++) codes.push(data.charCodeAt(b) - 32);
    }
    var sum = codes[0];
    for (var k = 1; k < codes.length; k++) sum += codes[k] * k;
    codes.push(sum % 103, 106);

    var mods = [];
    for (var n = 0; n < codes.length; n++) {
      var p = C128[codes[n]];
      for (var j = 0; j < p.length; j++) mods.push([j % 2 === 0, +p.charAt(j)]);
    }
    return result1d('code128', data, data, mods, 10, {
      mode: set,
      set: set,
      gs1: !!o.gs1,
      dataCodes: set === 'C' ? data.length / 2 : data.length,
      codes: codes
    });
  }

  /* GS1 Application Identifier validation. Fixed entries have exact lengths;
     variable entries have a maximum length and must be the last field when
     using raw (unparenthesized) syntax. */
  var AI_FIXED = {
    '00': { len: 18, num: true, check: true },
    '01': { len: 14, num: true, gtin: true },
    '02': { len: 14, num: true, gtin: true },
    '11': { len: 6, num: true, date: true },
    '12': { len: 6, num: true, date: true },
    '13': { len: 6, num: true, date: true },
    '15': { len: 6, num: true, date: true },
    '16': { len: 6, num: true, date: true },
    '17': { len: 6, num: true, date: true },
    '20': { len: 2, num: true },
    '3100': { len: 6, num: true }, '3101': { len: 6, num: true },
    '3102': { len: 6, num: true }, '3103': { len: 6, num: true },
    '3104': { len: 6, num: true }, '3105': { len: 6, num: true },
    '3200': { len: 6, num: true }, '3201': { len: 6, num: true },
    '3202': { len: 6, num: true }, '3203': { len: 6, num: true },
    '3204': { len: 6, num: true }, '3205': { len: 6, num: true }
  };
  var AI_VAR = {
    '10': { max: 20 },
    '21': { max: 20 },
    '22': { max: 29 },
    '30': { max: 8, num: true },
    '37': { max: 8, num: true },
    '400': { max: 30 },
    '410': { max: 13, num: true },
    '412': { max: 13, num: true },
    '7003': { max: 10, num: true }
  };

  function isDate6(s) {
    if (!/^\d{6}$/.test(s)) return false;
    var yy = +s.slice(0, 2), m = +s.slice(2, 4), d = +s.slice(4, 6);
    if (m < 1 || m > 12 || d < 1) return false;
    var leap = yy % 4 === 0;
    var maxDay = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
    return d <= maxDay;
  }

  function gs1Parse(input) {
    var s = String(input == null ? '' : input);
    if (!s) return { ok: false, error: 'GS1-128 value is empty' };
    var parts = [];
    var hasParens = s.indexOf('(') >= 0 || s.indexOf(')') >= 0;
    if (hasParens) {
      var pos = 0;
      while (pos < s.length) {
        while (pos < s.length && /\s/.test(s.charAt(pos))) pos++;
        if (pos >= s.length) break;
        if (s.charAt(pos) !== '(') return { ok: false, error: 'GS1-128 must use (AI)value groups' };
        var close = s.indexOf(')', pos + 1);
        if (close < 0) return { ok: false, error: 'GS1-128 has an unclosed Application Identifier' };
        var ai = s.slice(pos + 1, close);
        if (!/^\d{2,4}$/.test(ai)) return { ok: false, error: 'GS1-128 Application Identifier must be 2 to 4 digits' };
        var next = s.indexOf('(', close + 1);
        var end = next < 0 ? s.length : next;
        var val = s.slice(close + 1, end).trim();
        if (!val) return { ok: false, error: 'GS1-128 ' + ai + ' needs a value' };
        if (val.indexOf(')') >= 0) return { ok: false, error: 'GS1-128 has an unexpected ")"' };
        parts.push({ ai: ai, val: val });
        pos = end;
      }
    } else {
      if (s.indexOf(')') >= 0) return { ok: false, error: 'GS1-128 has an unexpected ")"' };
      var p = 0;
      while (p < s.length) {
        var rest = s.slice(p), found = '', def = null;
        var lens = [4, 3, 2];
        for (var li = 0; li < lens.length; li++) {
          var l = lens[li];
          var cand = rest.slice(0, l);
          if (cand.length === l && (AI_FIXED[cand] || AI_VAR[cand])) {
            found = cand;
            def = AI_FIXED[cand] || AI_VAR[cand];
            break;
          }
        }
        if (!found) return { ok: false, error: 'GS1-128 has an unknown Application Identifier near "' + rest.slice(0, 4) + '"' };
        if (AI_FIXED[found]) {
          var valFixed = rest.slice(found.length, found.length + def.len);
          if (valFixed.length !== def.len) return { ok: false, error: 'GS1-128 (' + found + ') needs exactly ' + def.len + ' characters' };
          parts.push({ ai: found, val: valFixed });
          p += found.length + def.len;
        } else {
          var valVar = rest.slice(found.length);
          if (!valVar) return { ok: false, error: 'GS1-128 (' + found + ') needs a value' };
          parts.push({ ai: found, val: valVar });
          p = s.length;
        }
      }
    }
    if (!parts.length) return { ok: false, error: 'GS1-128 value is empty' };

    for (var i = 0; i < parts.length; i++) {
      var part = parts[i], id = part.ai, value = part.val;
      var fx = AI_FIXED[id], vr = AI_VAR[id];
      if (!fx && !vr) return { ok: false, error: 'GS1-128 Application Identifier (' + id + ') is not supported' };
      if (fx) {
        if (value.length !== fx.len) {
          return { ok: false, error: 'GS1-128 (' + id + ') needs exactly ' + fx.len + ' digits' };
        }
        if (fx.num && !digitsOnly(value)) return { ok: false, error: 'GS1-128 (' + id + ') must be numeric' };
        if (fx.date && !isDate6(value)) return { ok: false, error: 'GS1-128 (' + id + ') must be a valid YYMMDD date' };
        if (fx.gtin && gtinCheck(value.slice(0, -1)) !== value.charAt(value.length - 1)) {
          return { ok: false, error: 'GS1-128 (' + id + ') has an invalid GTIN check digit' };
        }
        if (fx.check && gtinCheck(value.slice(0, -1)) !== value.charAt(value.length - 1)) {
          return { ok: false, error: 'GS1-128 (' + id + ') has an invalid check digit' };
        }
      } else {
        if (!value.length || value.length > vr.max) {
          return { ok: false, error: 'GS1-128 (' + id + ') must be 1 to ' + vr.max + ' characters' };
        }
        if (vr.num && !digitsOnly(value)) return { ok: false, error: 'GS1-128 (' + id + ') must be numeric' };
      }
      if (!/^[\x21-\x7E]+$/.test(value)) {
        return { ok: false, error: 'GS1-128 (' + id + ') accepts printable non-space ASCII only' };
      }
    }
    return { ok: true, parts: parts };
  }

  function gs1Human(parts) {
    return parts.map(function (p) { return '(' + p.ai + ')' + p.val; }).join(' ');
  }

  function gs1Encode(value, opts) {
    var parsed = gs1Parse(value);
    if (!parsed.ok) return fail('gs1-128', parsed.error);
    var parts = parsed.parts;
    var codes = [104, 102];
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      var text = p.ai + p.val;
      for (var j = 0; j < text.length; j++) {
        var cc = text.charCodeAt(j);
        if (cc < 32 || cc > 126) return fail('gs1-128', 'GS1-128 accepts printable ASCII characters only');
        codes.push(cc - 32);
      }
      if (i < parts.length - 1 && AI_VAR[p.ai]) codes.push(102);
    }
    var sum = codes[0];
    for (var k = 1; k < codes.length; k++) sum += codes[k] * k;
    codes.push(sum % 103, 106);
    var mods = [];
    for (var n = 0; n < codes.length; n++) {
      var pattern = C128[codes[n]];
      for (var q = 0; q < pattern.length; q++) mods.push([q % 2 === 0, +pattern.charAt(q)]);
    }
    var human = gs1Human(parts);
    return result1d('gs1-128', human, human, mods, 10, {
      parts: parts,
      dataCodes: codes.length - 3, // minus start, check, stop
      codes: codes
    });
  }

  /* ---------- EAN / UPC ---------- */

  function ean13Encode(value) {
    var s = String(value == null ? '' : value);
    if (!digitsOnly(s) || (s.length !== 12 && s.length !== 13)) {
      return fail('ean13', 'EAN-13 needs exactly 12 or 13 digits');
    }
    if (s.length === 12) s += mod10Check(s);
    else if (mod10Check(s.slice(0, 12)) !== s.charAt(12)) {
      return fail('ean13', 'EAN-13 check digit is invalid');
    }
    var par = EAN_P[+s.charAt(0)];
    var bits = '101';
    for (var i = 1; i <= 6; i++) {
      bits += par.charAt(i - 1) === 'L' ? EAN_L[+s.charAt(i)] : EAN_G[+s.charAt(i)];
    }
    bits += '01010';
    for (var j = 7; j < 13; j++) bits += EAN_R[+s.charAt(j)];
    bits += '101';
    return result1d('ean13', s, s, bitsToMods(bits), 11, { bits: bits });
  }

  function ean8Encode(value) {
    var s = String(value == null ? '' : value);
    if (!digitsOnly(s) || (s.length !== 7 && s.length !== 8)) {
      return fail('ean8', 'EAN-8 needs exactly 7 or 8 digits');
    }
    if (s.length === 7) s += mod10Check(s);
    else if (mod10Check(s.slice(0, 7)) !== s.charAt(7)) {
      return fail('ean8', 'EAN-8 check digit is invalid');
    }
    var bits = '101';
    for (var i = 0; i < 4; i++) bits += EAN_L[+s.charAt(i)];
    bits += '01010';
    for (var j = 4; j < 8; j++) bits += EAN_R[+s.charAt(j)];
    bits += '101';
    return result1d('ean8', s, s, bitsToMods(bits), 9, { bits: bits });
  }

  function upcaEncode(value) {
    var s = String(value == null ? '' : value);
    if (!digitsOnly(s) || (s.length !== 11 && s.length !== 12)) {
      return fail('upca', 'UPC-A needs exactly 11 or 12 digits');
    }
    if (s.length === 11) s += mod10Check(s);
    else if (mod10Check(s.slice(0, 11)) !== s.charAt(11)) {
      return fail('upca', 'UPC-A check digit is invalid');
    }
    var ean = ean13Encode('0' + s);
    if (!ean.ok) return fail('upca', ean.error);
    return result1d('upca', s, s, ean.mods, 11, { bits: ean.bits, ean13: '0' + s });
  }

  function expandUpce7(u7) {
    // u7 = number system (0/1) + six UPC-E data digits.
    var ns = u7.charAt(0);
    var d1 = u7.charAt(1), d2 = u7.charAt(2), d3 = u7.charAt(3);
    var d4 = u7.charAt(4), d5 = u7.charAt(5), last = u7.charAt(6);
    var body = ns;
    if (last === '0' || last === '1' || last === '2') {
      body += d1 + d2 + last + '0000' + d3 + d4 + d5;
    } else if (last === '3') {
      body += d1 + d2 + d3 + '00000' + d4 + d5;
    } else if (last === '4') {
      body += d1 + d2 + d3 + d4 + '00000' + d5;
    } else {
      body += d1 + d2 + d3 + d4 + d5 + '0000' + last;
    }
    return body;
  }

  function upceEncode(value) {
    var s = String(value == null ? '' : value);
    if (!digitsOnly(s) || (s.length !== 7 && s.length !== 8)) {
      return fail('upce', 'UPC-E needs exactly 7 or 8 digits');
    }
    if (s.charAt(0) !== '0' && s.charAt(0) !== '1') {
      return fail('upce', 'UPC-E number system must be 0 or 1');
    }
    var u7 = s.slice(0, 7);
    var expandedBody = expandUpce7(u7);
    var check = mod10Check(expandedBody);
    if (s.length === 7) s = u7 + check;
    else if (s.charAt(7) !== check) return fail('upce', 'UPC-E check digit is invalid');
    var ns = +u7.charAt(0);
    var parityCheck = +check;
    var mask = ns === 0 ? UPCE_NS0[parityCheck] : (0x3F ^ UPCE_NS0[parityCheck]);
    var bits = '101';
    for (var i = 0; i < 6; i++) {
      var digit = +u7.charAt(1 + i);
      var odd = ((mask >> (5 - i)) & 1) === 1;
      bits += odd ? EAN_G[digit] : EAN_L[digit];
    }
    bits += '010101';
    return result1d('upce', s, s, bitsToMods(bits), 9, {
      bits: bits,
      numberSystem: ns,
      upca: expandedBody + check
    });
  }

  /* ---------- Code 39 / Code 93 ---------- */

  function code39Encode(value) {
    var raw = String(value == null ? '' : value);
    if (!raw) return fail('code39', 'Code 39 value is empty');
    var s = raw.toUpperCase();
    if (s.indexOf('*') >= 0) return fail('code39', 'Code 39 data cannot contain the "*" start/stop character');
    for (var i = 0; i < s.length; i++) {
      if (C39A.indexOf(s.charAt(i)) < 0) {
        return fail('code39', 'Code 39 contains unsupported character "' + raw.charAt(i) + '"');
      }
    }
    var chars = ['*'].concat(s.split(''), ['*']);
    var mods = [];
    for (var ci = 0; ci < chars.length; ci++) {
      var ch = chars[ci];
      var mask = ch === '*' ? C39STAR : C39E[C39A.indexOf(ch)];
      for (var b = 0; b < 9; b++) {
        var wide = ((mask >> (8 - b)) & 1) === 1;
        mods.push([b % 2 === 0, wide ? 2 : 1]);
      }
      if (ci < chars.length - 1) mods.push([false, 1]);
    }
    return result1d('code39', s, s, mods, 10);
  }

  function c93CheckChar(text, maxWeight) {
    var total = 0, weight = 1;
    for (var i = text.length - 1; i >= 0; i--) {
      total += C93A.indexOf(text.charAt(i)) * weight;
      weight++;
      if (weight > maxWeight) weight = 1;
    }
    return C93A.charAt(total % 47);
  }

  function code93Encode(value) {
    var s = String(value == null ? '' : value);
    if (!s) return fail('code93', 'Code 93 value is empty');
    if (/[a-z]/.test(s)) return fail('code93', 'Code 93 base charset does not allow lowercase letters');
    for (var i = 0; i < s.length; i++) {
      if (C93A.slice(0, 43).indexOf(s.charAt(i)) < 0) {
        return fail('code93', 'Code 93 contains unsupported character "' + s.charAt(i) + '"');
      }
    }
    var c = c93CheckChar(s, 20);
    var k = c93CheckChar(s + c, 15);
    var full = '*' + s + c + k + '*';
    var bits = '';
    for (var fi = 0; fi < full.length; fi++) {
      var mask = C93E[C93A.indexOf(full.charAt(fi))];
      for (var b = 8; b >= 0; b--) bits += ((mask >> b) & 1) ? '1' : '0';
    }
    bits += '1';
    return result1d('code93', s, s, bitsToMods(bits), 10, { bits: bits, checkC: c, checkK: k });
  }

  /* ---------- Codabar ---------- */

  function codabarEncode(value) {
    var s = String(value == null ? '' : value).toUpperCase();
    if (!s) return fail('codabar', 'Codabar value is empty');
    for (var i = 0; i < s.length; i++) {
      if (COD_A.indexOf(s.charAt(i)) < 0) {
        return fail('codabar', 'Codabar contains unsupported character "' + String(value).charAt(i) + '"');
      }
    }
    if (!/^[A-D]/.test(s)) s = 'A' + s;
    if (!/[A-D]$/.test(s)) s += 'B';
    if (s.length < 3) return fail('codabar', 'Codabar needs at least one data character between start and stop');
    for (var j = 1; j < s.length - 1; j++) {
      var ch = s.charAt(j);
      if (ch >= 'A' && ch <= 'D') {
        return fail('codabar', 'Codabar start/stop characters A-D are only allowed at the ends');
      }
      if (COD_A.slice(0, 16).indexOf(ch) < 0) {
        return fail('codabar', 'Codabar contains unsupported character "' + ch + '"');
      }
    }
    var mods = [];
    for (var ci = 0; ci < s.length; ci++) {
      var mask = COD_E[COD_A.indexOf(s.charAt(ci))];
      for (var b = 6; b >= 0; b--) {
        var idx = 6 - b;
        mods.push([idx % 2 === 0, ((mask >> b) & 1) ? 2 : 1]);
      }
      if (ci < s.length - 1) mods.push([false, 1]);
    }
    return result1d('codabar', s, s, mods, 10);
  }

  /* ---------- ITF / ITF-14 ---------- */

  function itfMods(digits) {
    var mods = [[true, 1], [false, 1], [true, 1], [false, 1]];
    for (var i = 0; i < digits.length; i += 2) {
      var a = ITF_P[+digits.charAt(i)], b = ITF_P[+digits.charAt(i + 1)];
      for (var k = 0; k < 5; k++) {
        mods.push([true, a.charAt(k) === '1' ? 2 : 1]);
        mods.push([false, b.charAt(k) === '1' ? 2 : 1]);
      }
    }
    mods.push([true, 3], [false, 1], [true, 1]);
    return mods;
  }

  function itfEncode(value) {
    var s = String(value == null ? '' : value);
    if (!digitsOnly(s)) return fail('itf', 'ITF accepts digits only');
    if (s.length < 2 || s.length % 2 !== 0) return fail('itf', 'ITF requires an even number of digits (minimum 2)');
    return result1d('itf', s, s, itfMods(s), 10);
  }

  function itf14Encode(value, opts) {
    var s = String(value == null ? '' : value);
    if (!digitsOnly(s) || (s.length !== 13 && s.length !== 14)) {
      return fail('itf14', 'ITF-14 needs exactly 13 or 14 digits');
    }
    if (s.length === 13) s += mod10Check(s);
    else if (mod10Check(s.slice(0, 13)) !== s.charAt(13)) {
      return fail('itf14', 'ITF-14 check digit is invalid');
    }
    var o = opts || {};
    return result1d('itf14', s, s, itfMods(s), 10, { bearer: o.bearer !== false });
  }

  /* ---------- MSI ---------- */

  function msiCanonical(raw) {
    var s = String(raw == null ? '' : raw);
    if (!s) return fail('msi', 'MSI value is empty');
    if (!digitsOnly(s)) return fail('msi', 'MSI accepts digits only');
    var keep = s.length >= 2 && s.charAt(s.length - 1) === msiMod10(s.slice(0, -1));
    return { ok: true, value: keep ? s : s + msiMod10(s) };
  }

  function msiEncode(value) {
    var c = msiCanonical(value);
    if (!c.ok) return c;
    var bits = '110';
    for (var i = 0; i < c.value.length; i++) bits += MSI_P[+c.value.charAt(i)];
    bits += '1001';
    return result1d('msi', c.value, c.value, bitsToMods(bits), 10, { bits: bits });
  }

  /* ---------- QR Code (byte mode, versions 1-40, ECC L/M/Q/H) ----------
     Ported from the MIT-licensed QR Code generator by Kazuhiko Arase
     (qrcode-generator / QRCode for JavaScript, http://www.d-project.com/).
     Local port: UTF-8 byte encoding is handled here so non-ASCII input has
     standard UTF-8 bytes and lone surrogates are rejected. */

  var QR_EC_FORMAT_BITS = { L: 1, M: 0, Q: 3, H: 2 };
  var QR_EC_INDEX = { L: 0, M: 1, Q: 2, H: 3 };
  var QR_RS_BLOCK_TABLE = [
    [1, 26, 19],
    [1, 26, 16],
    [1, 26, 13],
    [1, 26, 9],
    [1, 44, 34],
    [1, 44, 28],
    [1, 44, 22],
    [1, 44, 16],
    [1, 70, 55],
    [1, 70, 44],
    [2, 35, 17],
    [2, 35, 13],
    [1, 100, 80],
    [2, 50, 32],
    [2, 50, 24],
    [4, 25, 9],
    [1, 134, 108],
    [2, 67, 43],
    [2, 33, 15, 2, 34, 16],
    [2, 33, 11, 2, 34, 12],
    [2, 86, 68],
    [4, 43, 27],
    [4, 43, 19],
    [4, 43, 15],
    [2, 98, 78],
    [4, 49, 31],
    [2, 32, 14, 4, 33, 15],
    [4, 39, 13, 1, 40, 14],
    [2, 121, 97],
    [2, 60, 38, 2, 61, 39],
    [4, 40, 18, 2, 41, 19],
    [4, 40, 14, 2, 41, 15],
    [2, 146, 116],
    [3, 58, 36, 2, 59, 37],
    [4, 36, 16, 4, 37, 17],
    [4, 36, 12, 4, 37, 13],
    [2, 86, 68, 2, 87, 69],
    [4, 69, 43, 1, 70, 44],
    [6, 43, 19, 2, 44, 20],
    [6, 43, 15, 2, 44, 16],
    [4, 101, 81],
    [1, 80, 50, 4, 81, 51],
    [4, 50, 22, 4, 51, 23],
    [3, 36, 12, 8, 37, 13],
    [2, 116, 92, 2, 117, 93],
    [6, 58, 36, 2, 59, 37],
    [4, 46, 20, 6, 47, 21],
    [7, 42, 14, 4, 43, 15],
    [4, 133, 107],
    [8, 59, 37, 1, 60, 38],
    [8, 44, 20, 4, 45, 21],
    [12, 33, 11, 4, 34, 12],
    [3, 145, 115, 1, 146, 116],
    [4, 64, 40, 5, 65, 41],
    [11, 36, 16, 5, 37, 17],
    [11, 36, 12, 5, 37, 13],
    [5, 109, 87, 1, 110, 88],
    [5, 65, 41, 5, 66, 42],
    [5, 54, 24, 7, 55, 25],
    [11, 36, 12],
    [5, 122, 98, 1, 123, 99],
    [7, 73, 45, 3, 74, 46],
    [15, 43, 19, 2, 44, 20],
    [3, 45, 15, 13, 46, 16],
    [1, 135, 107, 5, 136, 108],
    [10, 74, 46, 1, 75, 47],
    [1, 50, 22, 15, 51, 23],
    [2, 42, 14, 17, 43, 15],
    [5, 150, 120, 1, 151, 121],
    [9, 69, 43, 4, 70, 44],
    [17, 50, 22, 1, 51, 23],
    [2, 42, 14, 19, 43, 15],
    [3, 141, 113, 4, 142, 114],
    [3, 70, 44, 11, 71, 45],
    [17, 47, 21, 4, 48, 22],
    [9, 39, 13, 16, 40, 14],
    [3, 135, 107, 5, 136, 108],
    [3, 67, 41, 13, 68, 42],
    [15, 54, 24, 5, 55, 25],
    [15, 43, 15, 10, 44, 16],
    [4, 144, 116, 4, 145, 117],
    [17, 68, 42],
    [17, 50, 22, 6, 51, 23],
    [19, 46, 16, 6, 47, 17],
    [2, 139, 111, 7, 140, 112],
    [17, 74, 46],
    [7, 54, 24, 16, 55, 25],
    [34, 37, 13],
    [4, 151, 121, 5, 152, 122],
    [4, 75, 47, 14, 76, 48],
    [11, 54, 24, 14, 55, 25],
    [16, 45, 15, 14, 46, 16],
    [6, 147, 117, 4, 148, 118],
    [6, 73, 45, 14, 74, 46],
    [11, 54, 24, 16, 55, 25],
    [30, 46, 16, 2, 47, 17],
    [8, 132, 106, 4, 133, 107],
    [8, 75, 47, 13, 76, 48],
    [7, 54, 24, 22, 55, 25],
    [22, 45, 15, 13, 46, 16],
    [10, 142, 114, 2, 143, 115],
    [19, 74, 46, 4, 75, 47],
    [28, 50, 22, 6, 51, 23],
    [33, 46, 16, 4, 47, 17],
    [8, 152, 122, 4, 153, 123],
    [22, 73, 45, 3, 74, 46],
    [8, 53, 23, 26, 54, 24],
    [12, 45, 15, 28, 46, 16],
    [3, 147, 117, 10, 148, 118],
    [3, 73, 45, 23, 74, 46],
    [4, 54, 24, 31, 55, 25],
    [11, 45, 15, 31, 46, 16],
    [7, 146, 116, 7, 147, 117],
    [21, 73, 45, 7, 74, 46],
    [1, 53, 23, 37, 54, 24],
    [19, 45, 15, 26, 46, 16],
    [5, 145, 115, 10, 146, 116],
    [19, 75, 47, 10, 76, 48],
    [15, 54, 24, 25, 55, 25],
    [23, 45, 15, 25, 46, 16],
    [13, 145, 115, 3, 146, 116],
    [2, 74, 46, 29, 75, 47],
    [42, 54, 24, 1, 55, 25],
    [23, 45, 15, 28, 46, 16],
    [17, 145, 115],
    [10, 74, 46, 23, 75, 47],
    [10, 54, 24, 35, 55, 25],
    [19, 45, 15, 35, 46, 16],
    [17, 145, 115, 1, 146, 116],
    [14, 74, 46, 21, 75, 47],
    [29, 54, 24, 19, 55, 25],
    [11, 45, 15, 46, 46, 16],
    [13, 145, 115, 6, 146, 116],
    [14, 74, 46, 23, 75, 47],
    [44, 54, 24, 7, 55, 25],
    [59, 46, 16, 1, 47, 17],
    [12, 151, 121, 7, 152, 122],
    [12, 75, 47, 26, 76, 48],
    [39, 54, 24, 14, 55, 25],
    [22, 45, 15, 41, 46, 16],
    [6, 151, 121, 14, 152, 122],
    [6, 75, 47, 34, 76, 48],
    [46, 54, 24, 10, 55, 25],
    [2, 45, 15, 64, 46, 16],
    [17, 152, 122, 4, 153, 123],
    [29, 74, 46, 14, 75, 47],
    [49, 54, 24, 10, 55, 25],
    [24, 45, 15, 46, 46, 16],
    [4, 152, 122, 18, 153, 123],
    [13, 74, 46, 32, 75, 47],
    [48, 54, 24, 14, 55, 25],
    [42, 45, 15, 32, 46, 16],
    [20, 147, 117, 4, 148, 118],
    [40, 75, 47, 7, 76, 48],
    [43, 54, 24, 22, 55, 25],
    [10, 45, 15, 67, 46, 16],
    [19, 148, 118, 6, 149, 119],
    [18, 75, 47, 31, 76, 48],
    [34, 54, 24, 34, 55, 25],
    [20, 45, 15, 61, 46, 16]
  ];
  var QR_PATTERN_POSITION_TABLE = [
    [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50],
    [6, 30, 54], [6, 32, 58], [6, 34, 62], [6, 26, 46, 66], [6, 26, 48, 70], [6, 26, 50, 74], [6, 30, 54, 78],
    [6, 30, 56, 82], [6, 30, 58, 86], [6, 34, 62, 90], [6, 28, 50, 72, 94], [6, 26, 50, 74, 98],
    [6, 30, 54, 78, 102], [6, 28, 54, 80, 106], [6, 32, 58, 84, 110], [6, 30, 58, 86, 114],
    [6, 34, 62, 90, 118], [6, 26, 50, 74, 98, 122], [6, 30, 54, 78, 102, 126], [6, 26, 52, 78, 104, 130],
    [6, 30, 56, 82, 108, 134], [6, 34, 60, 86, 112, 138], [6, 30, 58, 86, 114, 142], [6, 34, 62, 90, 118, 146],
    [6, 30, 54, 78, 102, 126, 150], [6, 24, 50, 76, 102, 128, 154], [6, 28, 54, 80, 106, 132, 158],
    [6, 32, 58, 84, 110, 136, 162], [6, 26, 54, 82, 110, 138, 166], [6, 30, 58, 86, 114, 142, 170]
  ];
  var QR_G15 = (1 << 10) | (1 << 8) | (1 << 5) | (1 << 4) | (1 << 2) | (1 << 1) | 1;
  var QR_G18 = (1 << 12) | (1 << 11) | (1 << 10) | (1 << 9) | (1 << 8) | (1 << 5) | (1 << 2) | 1;
  var QR_G15_MASK = (1 << 14) | (1 << 12) | (1 << 10) | (1 << 4) | (1 << 1);
  var QR_PAD0 = 0xEC, QR_PAD1 = 0x11;

  var QR_EXP = new Array(256), QR_LOG = new Array(256);
  (function () {
    var i;
    for (i = 0; i < 8; i++) QR_EXP[i] = 1 << i;
    for (i = 8; i < 256; i++) QR_EXP[i] = QR_EXP[i - 4] ^ QR_EXP[i - 5] ^ QR_EXP[i - 6] ^ QR_EXP[i - 8];
    for (i = 0; i < 255; i++) QR_LOG[QR_EXP[i]] = i;
  })();
  function qrGexp(n) {
    while (n < 0) n += 255;
    while (n >= 256) n -= 255;
    return QR_EXP[n];
  }
  function qrGlog(n) {
    if (n < 1) throw new Error('glog(' + n + ')');
    return QR_LOG[n];
  }

  function qrPoly(num, shift) {
    this.num = num;
    this.shift = shift || 0;
    var offset = 0;
    while (offset < num.length && num[offset] === 0) offset++;
    var len = num.length - offset + this.shift;
    this.arr = new Array(len);
    for (var i = 0; i < num.length - offset; i++) this.arr[i] = num[i + offset];
  }
  qrPoly.prototype.get = function (i) { return this.arr[i]; };
  qrPoly.prototype.len = function () { return this.arr.length; };

  function qrPolyMul(a, b) {
    var al = a.len(), bl = b.len();
    var num = new Array(al + bl - 1);
    for (var i = 0; i < al; i++) {
      for (var j = 0; j < bl; j++) {
        var v = num[i + j] || 0;
        num[i + j] = v ^ qrGexp(qrGlog(a.get(i)) + qrGlog(b.get(j)));
      }
    }
    return new qrPoly(num, 0);
  }

  function qrPolyMod(a, e) {
    if (a.len() - e.len() < 0) return a;
    var ratio = qrGlog(a.get(0)) - qrGlog(e.get(0));
    var num = new Array(a.len());
    for (var i = 0; i < a.len(); i++) num[i] = a.get(i);
    for (var x = 0; x < e.len(); x++) {
      num[x] = (num[x] || 0) ^ qrGexp(qrGlog(e.get(x)) + ratio);
    }
    return qrPolyMod(new qrPoly(num, 0), e);
  }

  function qrErrorCorrectPoly(length) {
    var a = new qrPoly([1], 0);
    for (var i = 0; i < length; i++) a = qrPolyMul(a, new qrPoly([1, qrGexp(i)], 0));
    return a;
  }

  function qrBchDigit(data) {
    var d = 0;
    while (data !== 0) { d++; data >>>= 1; }
    return d;
  }
  function qrBchTypeInfo(data) {
    var d = data << 10;
    while (qrBchDigit(d) - qrBchDigit(QR_G15) >= 0) {
      d ^= QR_G15 << (qrBchDigit(d) - qrBchDigit(QR_G15));
    }
    return ((data << 10) | d) ^ QR_G15_MASK;
  }
  function qrBchTypeNumber(data) {
    var d = data << 12;
    while (qrBchDigit(d) - qrBchDigit(QR_G18) >= 0) {
      d ^= QR_G18 << (qrBchDigit(d) - qrBchDigit(QR_G18));
    }
    return (data << 12) | d;
  }

  function qrBitBuffer() {
    this.buffer = [];
    this.length = 0;
  }
  qrBitBuffer.prototype.putBit = function (bit) {
    var bufIndex = Math.floor(this.length / 8);
    if (this.buffer.length <= bufIndex) this.buffer.push(0);
    if (bit) this.buffer[bufIndex] |= (0x80 >>> (this.length % 8));
    this.length++;
  };
  qrBitBuffer.prototype.put = function (num, len) {
    for (var i = 0; i < len; i++) this.putBit(((num >>> (len - i - 1)) & 1) === 1);
  };

  function qrRSBlocks(typeNumber, ec) {
    var row = QR_RS_BLOCK_TABLE[(typeNumber - 1) * 4 + QR_EC_INDEX[ec]];
    var list = [];
    for (var i = 0; i < row.length; i += 3) {
      var count = row[i], totalCount = row[i + 1], dataCount = row[i + 2];
      for (var j = 0; j < count; j++) list.push({ totalCount: totalCount, dataCount: dataCount });
    }
    return list;
  }

  function qrDataLengthBits(typeNumber, mode) {
    // Byte mode only in this codec.
    if (mode !== 4) throw new Error('Unsupported QR mode');
    return typeNumber < 10 ? 8 : 16;
  }

  function qrBytesModes(version, ec, bytes) {
    var rs = qrRSBlocks(version, ec);
    var total = 0;
    for (var i = 0; i < rs.length; i++) total += rs[i].dataCount;
    var lenBits = qrDataLengthBits(version, 4);
    return { needBits: 4 + lenBits + bytes.length * 8, capacityBits: total * 8 };
  }

  function qrCapacityBytes(version, ec) {
    if (!(version >= 1 && version <= 40) || !QR_EC_INDEX.hasOwnProperty(ec)) return null;
    var rs = qrRSBlocks(version, ec), total = 0;
    for (var i = 0; i < rs.length; i++) total += rs[i].dataCount;
    var lenBits = version < 10 ? 8 : 16;
    return Math.floor((total * 8 - 4 - lenBits) / 8);
  }

  function utf8BytesChecked(str) {
    var s = String(str == null ? '' : str);
    var out = [];
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c >= 0xD800 && c <= 0xDFFF) {
        if (c >= 0xD800 && c <= 0xDBFF && i + 1 < s.length) {
          var c2 = s.charCodeAt(i + 1);
          if (c2 >= 0xDC00 && c2 <= 0xDFFF) {
            var cp = ((c - 0xD800) << 10) + (c2 - 0xDC00) + 0x10000;
            out.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3F), 0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F));
            i++;
            continue;
          }
        }
        return { ok: false, error: 'QR text contains an unpaired UTF-16 surrogate' };
      }
      if (c <= 0x7F) out.push(c);
      else if (c <= 0x7FF) out.push(0xC0 | (c >> 6), 0x80 | (c & 0x3F));
      else out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F));
    }
    return { ok: true, bytes: out };
  }

  function qrInfo(value, opts) {
    var o = opts || {};
    var raw = String(value == null ? '' : value);
    if (!raw) return fail('qr', 'QR value is empty');
    var ec = o.ec === undefined || o.ec === null || o.ec === '' ? 'M' : String(o.ec).toUpperCase();
    if (!QR_EC_INDEX.hasOwnProperty(ec)) return fail('qr', 'QR error correction must be L, M, Q or H');
    var u = utf8BytesChecked(raw);
    if (!u.ok) return fail('qr', u.error);
    var bytes = u.bytes;
    var version = 0;
    for (var v = 1; v <= 40; v++) {
      var m = qrBytesModes(v, ec, bytes);
      if (m.needBits <= m.capacityBits) { version = v; break; }
    }
    if (!version) return fail('qr', 'QR payload is too long for version 40 at ECC ' + ec);
    var qzRaw = o.qz === undefined ? 4 : +o.qz;
    var qz = isFinite(qzRaw) ? Math.max(0, Math.min(8, qzRaw)) : 4;
    var modulesPerSide = 17 + 4 * version;
    return {
      ok: true,
      format: 'qr',
      kind: '2d',
      name: 'QR Code',
      value: raw,
      text: raw,
      ec: ec,
      bytes: bytes.length,
      byteArray: bytes,
      version: version,
      capacityBytes: qrCapacityBytes(version, ec),
      modulesPerSide: modulesPerSide,
      quietModulesEach: qz,
      quietModules: qz * 2,
      totalModulesPerSide: modulesPerSide + qz * 2,
      totalModules: modulesPerSide + qz * 2
    };
  }

  function qrBitBufferFromData(version, ec, byteArray) {
    var rs = qrRSBlocks(version, ec);
    var totalData = 0;
    for (var i = 0; i < rs.length; i++) totalData += rs[i].dataCount;
    var buffer = new qrBitBuffer();
    buffer.put(4, 4); // byte mode
    buffer.put(byteArray.length, qrDataLengthBits(version, 4));
    for (var b = 0; b < byteArray.length; b++) buffer.put(byteArray[b], 8);
    if (buffer.length > totalData * 8) throw new Error('QR data overflow');
    if (buffer.length + 4 <= totalData * 8) buffer.put(0, 4);
    while (buffer.length % 8 !== 0) buffer.putBit(false);
    while (true) {
      if (buffer.length >= totalData * 8) break;
      buffer.put(QR_PAD0, 8);
      if (buffer.length >= totalData * 8) break;
      buffer.put(QR_PAD1, 8);
    }
    return { buffer: buffer, rs: rs, totalData: totalData };
  }

  function qrCreateBytes(buffer, rsBlocks) {
    var offset = 0, maxDcCount = 0, maxEcCount = 0;
    var dcdata = new Array(rsBlocks.length), ecdata = new Array(rsBlocks.length);
    for (var r = 0; r < rsBlocks.length; r++) {
      var dcCount = rsBlocks[r].dataCount;
      var ecCount = rsBlocks[r].totalCount - dcCount;
      if (dcCount > maxDcCount) maxDcCount = dcCount;
      if (ecCount > maxEcCount) maxEcCount = ecCount;
      dcdata[r] = new Array(dcCount);
      for (var i = 0; i < dcCount; i++) dcdata[r][i] = 0xff & buffer.buffer[i + offset];
      offset += dcCount;
      var rsPoly = qrErrorCorrectPoly(ecCount);
      var rawPoly = new qrPoly(dcdata[r], rsPoly.len() - 1);
      var modPoly = qrPolyMod(rawPoly, rsPoly);
      ecdata[r] = new Array(ecCount);
      for (var x = 0; x < ecCount; x++) {
        var modIndex = x + modPoly.len() - ecCount;
        ecdata[r][x] = modIndex >= 0 ? (modPoly.get(modIndex) || 0) : 0;
      }
    }
    var totalCodeCount = 0;
    for (var y = 0; y < rsBlocks.length; y++) totalCodeCount += rsBlocks[y].totalCount;
    var data = new Array(totalCodeCount), index = 0;
    for (var z = 0; z < maxDcCount; z++) {
      for (var s = 0; s < rsBlocks.length; s++) {
        if (z < dcdata[s].length) data[index++] = dcdata[s][z];
      }
    }
    for (var xx = 0; xx < maxEcCount; xx++) {
      for (var t = 0; t < rsBlocks.length; t++) {
        if (xx < ecdata[t].length) data[index++] = ecdata[t][xx];
      }
    }
    return data;
  }

  function qrMaskBit(maskPattern, i, j) {
    switch (maskPattern) {
      case 0: return (i + j) % 2 === 0;
      case 1: return i % 2 === 0;
      case 2: return j % 3 === 0;
      case 3: return (i + j) % 3 === 0;
      case 4: return (Math.floor(i / 2) + Math.floor(j / 3)) % 2 === 0;
      case 5: return (((i * j) % 2) + ((i * j) % 3)) === 0;
      case 6: return ((((i * j) % 2) + ((i * j) % 3)) % 2) === 0;
      case 7: return ((((i * j) % 3) + ((i + j) % 2)) % 2) === 0;
      default: throw new Error('bad maskPattern:' + maskPattern);
    }
  }

  function qrLostPoint(modules, moduleCount) {
    var lostPoint = 0, row, col, r, c, count;
    for (row = 0; row < moduleCount; row++) {
      for (col = 0; col < moduleCount; col++) {
        var sameCount = 0;
        var dark = !!modules[row][col];
        for (r = -1; r <= 1; r++) {
          if (row + r < 0 || moduleCount <= row + r) continue;
          for (c = -1; c <= 1; c++) {
            if (col + c < 0 || moduleCount <= col + c) continue;
            if (r === 0 && c === 0) continue;
            if (dark === !!modules[row + r][col + c]) sameCount++;
          }
        }
        if (sameCount > 5) lostPoint += 3 + sameCount - 5;
      }
    }
    for (row = 0; row < moduleCount - 1; row++) {
      for (col = 0; col < moduleCount - 1; col++) {
        count = 0;
        if (modules[row][col]) count++;
        if (modules[row + 1][col]) count++;
        if (modules[row][col + 1]) count++;
        if (modules[row + 1][col + 1]) count++;
        if (count === 0 || count === 4) lostPoint += 3;
      }
    }
    for (row = 0; row < moduleCount; row++) {
      for (col = 0; col < moduleCount - 6; col++) {
        if (modules[row][col] && !modules[row][col + 1] && modules[row][col + 2] &&
            modules[row][col + 3] && modules[row][col + 4] && !modules[row][col + 5] &&
            modules[row][col + 6]) lostPoint += 40;
      }
    }
    for (col = 0; col < moduleCount; col++) {
      for (row = 0; row < moduleCount - 6; row++) {
        if (modules[row][col] && !modules[row + 1][col] && modules[row + 2][col] &&
            modules[row + 3][col] && modules[row + 4][col] && !modules[row + 5][col] &&
            modules[row + 6][col]) lostPoint += 40;
      }
    }
    var darkCount = 0;
    for (col = 0; col < moduleCount; col++) {
      for (row = 0; row < moduleCount; row++) if (modules[row][col]) darkCount++;
    }
    var ratio = Math.abs(100 * darkCount / moduleCount / moduleCount - 50) / 5;
    lostPoint += ratio * 10;
    return lostPoint;
  }

  function qrMatrix(value, opts) {
    var info = qrInfo(value, opts);
    if (!info.ok) return info;
    var typeNumber = info.version;
    var ec = info.ec;
    var ecFormatBits = QR_EC_FORMAT_BITS[ec];
    var dataInfo = qrBitBufferFromData(typeNumber, ec, info.byteArray);
    var dataCache = qrCreateBytes(dataInfo.buffer, dataInfo.rs);
    var moduleCount = typeNumber * 4 + 17;
    var modules;

    function setupPositionProbePattern(row, col) {
      for (var r = -1; r <= 7; r++) {
        if (row + r <= -1 || moduleCount <= row + r) continue;
        for (var c = -1; c <= 7; c++) {
          if (col + c <= -1 || moduleCount <= col + c) continue;
          if ((r >= 0 && r <= 6 && (c === 0 || c === 6)) ||
              (c >= 0 && c <= 6 && (r === 0 || r === 6)) ||
              (r >= 2 && r <= 4 && c >= 2 && c <= 4)) {
            modules[row + r][col + c] = true;
          } else {
            modules[row + r][col + c] = false;
          }
        }
      }
    }

    function setupTimingPattern() {
      for (var r = 8; r < moduleCount - 8; r++) {
        if (modules[r][6] !== null) continue;
        modules[r][6] = (r % 2 === 0);
      }
      for (var c = 8; c < moduleCount - 8; c++) {
        if (modules[6][c] !== null) continue;
        modules[6][c] = (c % 2 === 0);
      }
    }

    function setupPositionAdjustPattern() {
      var pos = QR_PATTERN_POSITION_TABLE[typeNumber - 1];
      for (var i = 0; i < pos.length; i++) {
        for (var j = 0; j < pos.length; j++) {
          var row = pos[i], col = pos[j];
          if (modules[row][col] !== null) continue;
          for (var r = -2; r <= 2; r++) {
            for (var c = -2; c <= 2; c++) {
              if (Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0)) {
                modules[row + r][col + c] = true;
              } else {
                modules[row + r][col + c] = false;
              }
            }
          }
        }
      }
    }

    function setupTypeNumber(test) {
      var bits = qrBchTypeNumber(typeNumber), mod;
      for (var i = 0; i < 18; i++) {
        mod = !test && ((bits >> i) & 1) === 1;
        modules[Math.floor(i / 3)][i % 3 + moduleCount - 8 - 3] = mod;
      }
      for (var x = 0; x < 18; x++) {
        mod = !test && ((bits >> x) & 1) === 1;
        modules[x % 3 + moduleCount - 8 - 3][Math.floor(x / 3)] = mod;
      }
    }

    function setupTypeInfo(test, maskPattern) {
      var data = (ecFormatBits << 3) | maskPattern;
      var bits = qrBchTypeInfo(data), mod;
      for (var v = 0; v < 15; v++) {
        mod = !test && ((bits >> v) & 1) === 1;
        if (v < 6) modules[v][8] = mod;
        else if (v < 8) modules[v + 1][8] = mod;
        else modules[moduleCount - 15 + v][8] = mod;
      }
      for (var h = 0; h < 15; h++) {
        mod = !test && ((bits >> h) & 1) === 1;
        if (h < 8) modules[8][moduleCount - h - 1] = mod;
        else if (h < 9) modules[8][15 - h - 1 + 1] = mod;
        else modules[8][15 - h - 1] = mod;
      }
      modules[moduleCount - 8][8] = !test;
    }

    function mapData(data, maskPattern) {
      var inc = -1, row = moduleCount - 1, bitIndex = 7, byteIndex = 0;
      for (var col = moduleCount - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        while (true) {
          for (var c = 0; c < 2; c++) {
            if (modules[row][col - c] === null) {
              var dark = false;
              if (byteIndex < data.length) dark = (((data[byteIndex] >>> bitIndex) & 1) === 1);
              if (qrMaskBit(maskPattern, row, col - c)) dark = !dark;
              modules[row][col - c] = dark;
              bitIndex--;
              if (bitIndex === -1) { byteIndex++; bitIndex = 7; }
            }
          }
          row += inc;
          if (row < 0 || moduleCount <= row) { row -= inc; inc = -inc; break; }
        }
      }
    }

    function makeImpl(test, maskPattern) {
      moduleCount = typeNumber * 4 + 17;
      modules = new Array(moduleCount);
      for (var r = 0; r < moduleCount; r++) {
        modules[r] = new Array(moduleCount);
        for (var c = 0; c < moduleCount; c++) modules[r][c] = null;
      }
      setupPositionProbePattern(0, 0);
      setupPositionProbePattern(moduleCount - 7, 0);
      setupPositionProbePattern(0, moduleCount - 7);
      setupPositionAdjustPattern();
      setupTimingPattern();
      setupTypeInfo(test, maskPattern);
      if (typeNumber >= 7) setupTypeNumber(test);
      mapData(dataCache, maskPattern);
    }

    var minLostPoint = 0, bestPattern = 0;
    for (var i = 0; i < 8; i++) {
      makeImpl(true, i);
      var lostPoint = qrLostPoint(modules, moduleCount);
      if (i === 0 || minLostPoint > lostPoint) {
        minLostPoint = lostPoint;
        bestPattern = i;
      }
    }
    makeImpl(false, bestPattern);

    var flat = new Uint8Array(moduleCount * moduleCount);
    for (var rr = 0; rr < moduleCount; rr++) {
      for (var cc = 0; cc < moduleCount; cc++) flat[rr * moduleCount + cc] = modules[rr][cc] ? 1 : 0;
    }
    return Object.assign({}, info, {
      n: moduleCount,
      moduleCount: moduleCount,
      maskPattern: bestPattern,
      modules: modules,
      flat: flat,
      dark: function (row, col) {
        if (row < 0 || row >= moduleCount || col < 0 || col >= moduleCount) return false;
        return !!modules[row][col];
      }
    });
  }

  /* ---------- Data Matrix ECC200 (digits only, square 10x10 to 16x16) ---------- */

  var DM_SIZES = Object.freeze([
    Object.freeze({ size: 10, data: 3, ec: 5 }),
    Object.freeze({ size: 12, data: 5, ec: 7 }),
    Object.freeze({ size: 14, data: 8, ec: 10 }),
    Object.freeze({ size: 16, data: 12, ec: 12 }),
    Object.freeze({ size: 18, data: 18, ec: 14 }),
    Object.freeze({ size: 20, data: 22, ec: 18 }),
    Object.freeze({ size: 22, data: 30, ec: 20 }),
    Object.freeze({ size: 24, data: 36, ec: 24 }),
    Object.freeze({ size: 26, data: 44, ec: 28 })
  ]);

  function dmSizeSpec(size) {
    for (var i = 0; i < DM_SIZES.length; i++) {
      if (DM_SIZES[i].size === size) return DM_SIZES[i];
    }
    return null;
  }

  // GF(256) with primitive polynomial 0x12D (301), as required by ECC200.
  var DM_EXP = new Array(512), DM_LOG = new Array(256);
  (function () {
    var x = 1, i;
    for (i = 0; i < 255; i++) {
      DM_EXP[i] = x;
      DM_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x12D;
    }
    for (i = 255; i < 512; i++) DM_EXP[i] = DM_EXP[i - 255];
  })();

  function dmGfMul(a, b) {
    if (!a || !b) return 0;
    return DM_EXP[DM_LOG[a] + DM_LOG[b]];
  }

  var DM_GEN_CACHE = {};
  function dmGenerator(ecCount) {
    if (DM_GEN_CACHE[ecCount]) return DM_GEN_CACHE[ecCount];
    var g = [1];
    for (var i = 1; i <= ecCount; i++) {
      var next = new Array(g.length + 1);
      for (var j = 0; j < next.length; j++) next[j] = 0;
      for (var k = 0; k < g.length; k++) {
        next[k] ^= g[k];
        next[k + 1] ^= dmGfMul(g[k], DM_EXP[i]);
      }
      g = next;
    }
    DM_GEN_CACHE[ecCount] = g;
    return g;
  }

  function dmReedSolomon(data, ecCount) {
    var gen = dmGenerator(ecCount);
    var res = data.slice();
    for (var z = 0; z < ecCount; z++) res.push(0);
    for (var i = 0; i < data.length; i++) {
      var coef = res[i];
      if (!coef) continue;
      for (var j = 0; j < gen.length; j++) {
        res[i + j] ^= dmGfMul(gen[j], coef);
      }
    }
    return res.slice(data.length);
  }

  // Standard ECC200 placement map for the inner data region (size - 2 square).
  // positions[pos * 8 + bit] is the row-major inner cell for codeword bit (MSB first).
  var DM_PLAN_CACHE = {};
  function dmPlacementPlan(size) {
    if (DM_PLAN_CACHE[size]) return DM_PLAN_CACHE[size];
    var spec = dmSizeSpec(size);
    if (!spec) throw new Error('Unsupported Data Matrix size ' + size);
    var inner = size - 2;
    var totalCodewords = spec.data + spec.ec;
    var positions = new Array(totalCodewords * 8);
    var used = new Uint8Array(inner * inner);

    function module(row, col, pos, bit) {
      if (row < 0) {
        row += inner;
        col += 4 - ((inner + 4) % 8);
      }
      if (col < 0) {
        col += inner;
        row += 4 - ((inner + 4) % 8);
      }
      if (row < 0 || row >= inner || col < 0 || col >= inner) {
        throw new Error('Data Matrix placement out of bounds');
      }
      var idx = row * inner + col;
      if (used[idx]) throw new Error('Data Matrix placement overlap');
      used[idx] = 1;
      positions[pos * 8 + (bit - 1)] = idx;
    }

    function utah(row, col, pos) {
      module(row - 2, col - 2, pos, 1);
      module(row - 2, col - 1, pos, 2);
      module(row - 1, col - 2, pos, 3);
      module(row - 1, col - 1, pos, 4);
      module(row - 1, col, pos, 5);
      module(row, col - 2, pos, 6);
      module(row, col - 1, pos, 7);
      module(row, col, pos, 8);
    }

    function corner1(pos) {
      module(inner - 1, 0, pos, 1);
      module(inner - 1, 1, pos, 2);
      module(inner - 1, 2, pos, 3);
      module(0, inner - 2, pos, 4);
      module(0, inner - 1, pos, 5);
      module(1, inner - 1, pos, 6);
      module(2, inner - 1, pos, 7);
      module(3, inner - 1, pos, 8);
    }

    function corner2(pos) {
      module(inner - 3, 0, pos, 1);
      module(inner - 2, 0, pos, 2);
      module(inner - 1, 0, pos, 3);
      module(0, inner - 4, pos, 4);
      module(0, inner - 3, pos, 5);
      module(0, inner - 2, pos, 6);
      module(0, inner - 1, pos, 7);
      module(1, inner - 1, pos, 8);
    }

    function corner3(pos) {
      module(inner - 3, 0, pos, 1);
      module(inner - 2, 0, pos, 2);
      module(inner - 1, 0, pos, 3);
      module(0, inner - 2, pos, 4);
      module(0, inner - 1, pos, 5);
      module(1, inner - 1, pos, 6);
      module(2, inner - 1, pos, 7);
      module(3, inner - 1, pos, 8);
    }

    function corner4(pos) {
      module(inner - 1, 0, pos, 1);
      module(inner - 1, inner - 1, pos, 2);
      module(0, inner - 3, pos, 3);
      module(0, inner - 2, pos, 4);
      module(0, inner - 1, pos, 5);
      module(1, inner - 3, pos, 6);
      module(1, inner - 2, pos, 7);
      module(1, inner - 1, pos, 8);
    }

    var pos = 0, row = 4, col = 0;
    do {
      if (row === inner && col === 0) corner1(pos++);
      if (row === inner - 2 && col === 0 && (inner % 4 !== 0)) corner2(pos++);
      if (row === inner - 2 && col === 0 && (inner % 8 === 4)) corner3(pos++);
      if (row === inner + 4 && col === 2 && (inner % 8 === 0)) corner4(pos++);
      do {
        if (row < inner && col >= 0 && !used[row * inner + col]) utah(row, col, pos++);
        row -= 2;
        col += 2;
      } while (row >= 0 && col < inner);
      row += 1;
      col += 3;
      do {
        if (row >= 0 && col < inner && !used[row * inner + col]) utah(row, col, pos++);
        row += 2;
        col -= 2;
      } while (row < inner && col >= 0);
      row += 3;
      col += 1;
    } while (row < inner || col < inner);

    for (var pi = 0; pi < positions.length; pi++) {
      if (positions[pi] === undefined) throw new Error('Data Matrix placement incomplete');
    }

    // For 12x12 and 16x16, the lower-right 2x2 of the data region is fixed:
    // the diagonal pair is dark, the other two modules stay light.
    var fixedDark = [];
    for (var r = 0; r < inner; r++) {
      for (var c = 0; c < inner; c++) {
        if (used[r * inner + c]) continue;
        if (r === inner - 2 && c === inner - 2) fixedDark.push(r * inner + c);
        else if (r === inner - 1 && c === inner - 1) fixedDark.push(r * inner + c);
        else if (!((r === inner - 2 && c === inner - 1) || (r === inner - 1 && c === inner - 2))) {
          throw new Error('Unexpected unassigned Data Matrix module');
        }
      }
    }

    var plan = { inner: inner, positions: positions, fixedDark: fixedDark };
    DM_PLAN_CACHE[size] = plan;
    return plan;
  }

  function dmEncodeCodewords(value) {
    var raw = String(value == null ? '' : value);
    if (!raw) return fail('datamatrix', 'Data Matrix value is empty');
    var payload = [];
    var i;
    if (/^\d+$/.test(raw)) {
      // Keep the compact double-digit encodation for numeric payloads.
      for (i = 0; i + 1 < raw.length; i += 2) {
        payload.push(130 + parseInt(raw.substr(i, 2), 10));
      }
      if (raw.length % 2) {
        // A single trailing digit uses ASCII encodation: codeword = ASCII + 1.
        payload.push(49 + (+raw.charAt(raw.length - 1)));
      }
    } else {
      // ASCII encodation for arbitrary text / URLs (UTF-8 bytes).
      var u = utf8BytesChecked(raw);
      if (!u.ok) return fail('datamatrix', u.error);
      for (i = 0; i < u.bytes.length; i++) {
        var b = u.bytes[i];
        if (b <= 127) payload.push(b + 1);
        else { payload.push(235); payload.push(b - 128 + 1); }
      }
    }
    var spec = null;
    for (i = 0; i < DM_SIZES.length; i++) {
      if (payload.length <= DM_SIZES[i].data) { spec = DM_SIZES[i]; break; }
    }
    if (!spec) return fail('datamatrix', 'Data Matrix data is too long for a 26x26 symbol');
    var data = payload.slice();
    if (data.length < spec.data) {
      data.push(129); // first pad codeword
      while (data.length < spec.data) {
        var position = data.length + 1; // 1-based position of this pad codeword
        var pad = 129 + ((position * 149) % 253) + 1;
        if (pad > 254) pad -= 254;
        data.push(pad);
      }
    }
    var ec = dmReedSolomon(data, spec.ec);
    return {
      ok: true,
      format: 'datamatrix',
      raw: raw,
      spec: spec,
      payloadCodewords: payload,
      dataCodewords: data,
      ecCodewords: ec,
      codewords: data.concat(ec)
    };
  }

  function dmComposeModules(size, encoded) {
    var inner = size - 2;
    var plan = dmPlacementPlan(size);
    var grid = new Uint8Array(inner * inner);
    for (var pos = 0; pos < encoded.codewords.length; pos++) {
      var cw = encoded.codewords[pos];
      for (var bit = 0; bit < 8; bit++) {
        var idx = plan.positions[pos * 8 + bit];
        grid[idx] = (cw & (1 << (7 - bit))) ? 1 : 0;
      }
    }
    for (var fi = 0; fi < plan.fixedDark.length; fi++) grid[plan.fixedDark[fi]] = 1;

    var modules = new Array(size);
    var flat = new Uint8Array(size * size);
    var rr, cc;
    for (rr = 0; rr < size; rr++) {
      modules[rr] = new Array(size);
      for (cc = 0; cc < size; cc++) modules[rr][cc] = false;
    }
    for (rr = 0; rr < size; rr++) {
      for (cc = 0; cc < size; cc++) {
        var dark;
        if (cc === 0) dark = true;                        // solid left finder
        else if (rr === size - 1) dark = true;            // solid bottom finder
        else if (rr === 0) dark = (cc % 2 === 0);         // top timing
        else if (cc === size - 1) dark = (rr % 2 === 1);  // right timing
        else dark = !!grid[(rr - 1) * inner + (cc - 1)];
        modules[rr][cc] = dark;
        flat[rr * size + cc] = dark ? 1 : 0;
      }
    }
    return { modules: modules, flat: flat };
  }

  function dmReadCell(v) {
    if (typeof v === 'string') return v === '1' || v === '#' || v === 'X' || v === 'x';
    return !!v;
  }

  function datamatrixInfo(value, opts) {
    var o = opts || {};
    var raw = String(value == null ? '' : value);
    var enc = dmEncodeCodewords(raw);
    if (!enc.ok) return enc;
    var qzRaw = o.qz === undefined ? 1 : +o.qz;
    var qz = isFinite(qzRaw) ? Math.max(0, Math.min(8, qzRaw)) : 1;
    var size = enc.spec.size;
    return {
      ok: true,
      format: 'datamatrix',
      kind: '2d',
      name: 'Data Matrix',
      value: raw,
      text: raw,
      digits: raw.length,
      size: size,
      n: size,
      modulesPerSide: size,
      symbolModules: size,
      dataCapacity: enc.spec.data,
      ecCapacity: enc.spec.ec,
      dataCodewords: enc.dataCodewords.slice(),
      ecCodewords: enc.ecCodewords.slice(),
      codewords: enc.codewords.slice(),
      payloadCodewords: enc.payloadCodewords.slice(),
      quietModulesEach: qz,
      quietModules: qz * 2,
      totalModulesPerSide: size + qz * 2,
      totalModules: size + qz * 2
    };
  }

  function datamatrixMatrix(value, opts) {
    var info = datamatrixInfo(value, opts);
    if (!info.ok) return info;
    var composed = dmComposeModules(info.modulesPerSide, info);
    var matrix = Object.assign({}, info, {
      modules: composed.modules,
      flat: composed.flat,
      moduleCount: info.modulesPerSide,
      dark: function (row, col) {
        if (row < 0 || row >= info.modulesPerSide || col < 0 || col >= info.modulesPerSide) return false;
        return !!composed.modules[row][col];
      }
    });
    matrix.decode = function () { return datamatrixDecode(matrix); };
    return matrix;
  }

  function datamatrixDecode(input, opts) {
    var o = opts || {};
    var rows = null, size = 0;
    if (input && typeof input === 'object' && !Array.isArray(input)) {
      if (input.ok === false) return fail('datamatrix', input.error || 'Invalid Data Matrix input');
      if (Array.isArray(input.modules)) {
        rows = input.modules;
        size = +(input.modulesPerSide || input.size || input.n || input.moduleCount || rows.length);
      } else if (input.flat && (input.modulesPerSide || input.size || input.n || input.moduleCount || o.size || o.n)) {
        size = +(input.modulesPerSide || input.size || input.n || input.moduleCount || o.size || o.n);
        if (!isFinite(size) || size <= 0) return fail('datamatrix', 'Data Matrix decode needs a valid symbol size');
        rows = [];
        for (var r0 = 0; r0 < size; r0++) {
          var row0 = new Array(size);
          for (var c0 = 0; c0 < size; c0++) row0[c0] = dmReadCell(input.flat[r0 * size + c0]);
          rows.push(row0);
        }
      }
    } else if (Array.isArray(input)) {
      if (input.length && (Array.isArray(input[0]) || typeof input[0] === 'string')) {
        rows = input.map(function (row) {
          if (typeof row === 'string') {
            return row.split('').map(function (ch) { return ch === '1' || ch === '#' || ch === 'X' || ch === 'x'; });
          }
          return row.map(dmReadCell);
        });
        size = rows.length;
      } else {
        size = +(o.size || o.n || o.modulesPerSide || Math.round(Math.sqrt(input.length)));
        if (!isFinite(size) || size <= 0 || size * size !== input.length) {
          return fail('datamatrix', 'Flat Data Matrix input needs an explicit symbol size');
        }
        rows = [];
        for (var r1 = 0; r1 < size; r1++) {
          var row1 = new Array(size);
          for (var c1 = 0; c1 < size; c1++) row1[c1] = dmReadCell(input[r1 * size + c1]);
          rows.push(row1);
        }
      }
    }
    if (!rows) return fail('datamatrix', 'Data Matrix decode needs modules or a flat module array');
    if (!size || rows.length !== size) return fail('datamatrix', 'Data Matrix module rows do not match the symbol size');
    for (var rv = 0; rv < size; rv++) {
      if (!Array.isArray(rows[rv]) || rows[rv].length !== size) return fail('datamatrix', 'Data Matrix modules must form a square grid');
    }
    var spec = dmSizeSpec(size);
    if (!spec) return fail('datamatrix', 'Data Matrix size must be a supported square ECC200 symbol');
    for (var rr = 0; rr < size; rr++) {
      for (var cc = 0; cc < size; cc++) {
        rows[rr][cc] = dmReadCell(rows[rr][cc]);
        if (cc === 0 && !rows[rr][cc]) return fail('datamatrix', 'Data Matrix left finder pattern is invalid');
        if (rr === size - 1 && !rows[rr][cc]) return fail('datamatrix', 'Data Matrix bottom finder pattern is invalid');
        if (rr === 0 && rows[rr][cc] !== (cc % 2 === 0)) return fail('datamatrix', 'Data Matrix top timing pattern is invalid');
        if (cc === size - 1 && rows[rr][cc] !== (rr % 2 === 1)) return fail('datamatrix', 'Data Matrix right timing pattern is invalid');
      }
    }
    var plan = dmPlacementPlan(size);
    var inner = size - 2;
    var codewords = new Array(spec.data + spec.ec);
    for (var pos = 0; pos < codewords.length; pos++) {
      var value = 0;
      for (var bit = 0; bit < 8; bit++) {
        var idx = plan.positions[pos * 8 + bit];
        var ir = Math.floor(idx / inner) + 1;
        var ic = (idx % inner) + 1;
        value = (value << 1) | (rows[ir][ic] ? 1 : 0);
      }
      codewords[pos] = value;
    }
    var data = codewords.slice(0, spec.data);
    var ec = codewords.slice(spec.data);
    var expectedEc = dmReedSolomon(data, spec.ec);
    var ecValid = true;
    for (var ei = 0; ei < ec.length; ei++) {
      if (ec[ei] !== expectedEc[ei]) { ecValid = false; break; }
    }
    var payload = [];
    for (var di = 0; di < data.length; di++) {
      if (data[di] === 129) break;
      payload.push(data[di]);
    }
    var bytes = [];
    for (var pi = 0; pi < payload.length; pi++) {
      var cw = payload[pi];
      if (cw >= 130 && cw <= 229) {
        var num = cw - 130;
        var pair = (num < 10 ? '0' : '') + String(num);
        bytes.push(pair.charCodeAt(0), pair.charCodeAt(1));
      } else if (cw >= 1 && cw <= 128) {
        bytes.push(cw - 1);
      } else if (cw === 235) {
        if (pi + 1 >= payload.length) return fail('datamatrix', 'Data Matrix upper shift is incomplete');
        var next = payload[++pi];
        if (next < 1 || next > 128) return fail('datamatrix', 'Data Matrix upper shift is invalid');
        bytes.push(next - 1 + 128);
      } else {
        return fail('datamatrix', 'Data Matrix contains an invalid data codeword');
      }
    }
    var out = '';
    try {
      if (typeof TextDecoder !== 'undefined') out = new TextDecoder('utf-8', { fatal: true }).decode(new Uint8Array(bytes));
      else out = String.fromCharCode.apply(null, bytes);
    } catch (e) {
      return fail('datamatrix', 'Data Matrix payload is not valid UTF-8');
    }
    return {
      ok: true,
      format: 'datamatrix',
      kind: '2d',
      name: 'Data Matrix',
      value: out,
      text: out,
      size: size,
      modulesPerSide: size,
      dataCodewords: data,
      ecCodewords: ec,
      payloadCodewords: payload,
      codewords: codewords,
      ecValid: ecValid
    };
  }

  /* ---------- Public validation / encoding / metrics ---------- */

  function encode1d(format, value, opts) {
    var id = normalizeFormat(format);
    if (!id) {
      var sk = skippedFormat(format);
      return fail(null, sk ? sk.name + ': ' + sk.reason : 'Unsupported barcode format "' + String(format) + '"', sk ? { skipped: sk } : null);
    }
    if (id === 'qr') return fail('qr', 'QR Code is a 2D format; use qrMatrix()');
    if (id === 'datamatrix') return fail('datamatrix', 'Data Matrix is a 2D format; use datamatrixMatrix()');
    var o = opts || {};
    if (id === 'code128') return c128Encode(value, o);
    if (id === 'gs1-128') return gs1Encode(value, o);
    if (id === 'code39') return code39Encode(value, o);
    if (id === 'code93') return code93Encode(value, o);
    if (id === 'ean13') return ean13Encode(value);
    if (id === 'ean8') return ean8Encode(value);
    if (id === 'upca') return upcaEncode(value);
    if (id === 'upce') return upceEncode(value);
    if (id === 'itf') return itfEncode(value);
    if (id === 'itf14') return itf14Encode(value, o);
    if (id === 'codabar') return codabarEncode(value);
    if (id === 'msi') return msiEncode(value);
    return fail(null, 'Unsupported barcode format "' + String(format) + '"');
  }

  function validate(format, value, opts) {
    var id = normalizeFormat(format);
    if (!id) {
      var sk = skippedFormat(format);
      if (sk) return { ok: false, value: null, error: sk.name + ': ' + sk.reason, msg: sk.name + ': ' + sk.reason, skipped: sk };
      var msg = 'Unsupported symbology "' + String(format) + '"';
      return { ok: false, value: null, error: msg, msg: msg };
    }
    if (id === 'qr') {
      var info = qrInfo(value, opts || {});
      if (!info.ok) return { ok: false, value: null, error: info.error, msg: info.error };
      return { ok: true, value: info.value, format: id };
    }
    if (id === 'datamatrix') {
      var dminfo = datamatrixInfo(value, opts || {});
      if (!dminfo.ok) return { ok: false, value: null, error: dminfo.error, msg: dminfo.error };
      return { ok: true, value: dminfo.value, format: id };
    }
    var enc = encode1d(id, value, opts || {});
    if (!enc.ok) return { ok: false, value: null, error: enc.error, msg: enc.error };
    return { ok: true, value: enc.text, format: id };
  }

  function metrics(format, value, opts) {
    var id = normalizeFormat(format);
    if (!id) {
      var sk = skippedFormat(format);
      return fail(null, sk ? sk.name + ': ' + sk.reason : 'Unsupported symbology "' + String(format) + '"', sk ? { skipped: sk } : null);
    }
    if (id === 'qr') return qrInfo(value, opts || {});
    if (id === 'datamatrix') return datamatrixInfo(value, opts || {});
    return encode1d(id, value, opts || {});
  }

  function sample(format) {
    var id = normalizeFormat(format);
    if (id && FORMAT_BY_ID[id]) return FORMAT_BY_ID[id].sample;
    var sk = skippedFormat(format);
    if (sk) return '';
    return FORMAT_BY_ID.code128.sample;
  }

  return Object.freeze({
    FORMATS: FORMATS,
    FORMAT_IDS: FORMAT_IDS,
    SKIPPED_FORMATS: SKIPPED_FORMATS,
    formatMeta: function (format) {
      var id = normalizeFormat(format);
      return id ? FORMAT_BY_ID[id] : (skippedFormat(format) || null);
    },
    normalizeFormat: normalizeFormat,
    skippedFormat: skippedFormat,
    encode: encode1d,
    metrics: metrics,
    validate: validate,
    sample: sample,
    c128Codes: function (txt, opt) {
      var r = c128Encode(txt, opt);
      if (!r.ok) throw new Error(r.error);
      return r.codes;
    },
    ean13: function (txt) {
      var r = ean13Encode(txt);
      if (!r.ok) throw new Error(r.error);
      return { bits: r.bits, text: r.text };
    },
    ean8: function (txt) {
      var r = ean8Encode(txt);
      if (!r.ok) throw new Error(r.error);
      return { bits: r.bits, text: r.text };
    },
    gs1Parse: function (txt) {
      var r = gs1Parse(txt);
      if (!r.ok) throw new Error(r.error);
      return r.parts;
    },
    gs1Human: function (txt) {
      var r = gs1Parse(txt);
      if (!r.ok) throw new Error(r.error);
      return gs1Human(r.parts);
    },
    mod10Check: mod10Check,
    msiMod10: msiMod10,
    qrInfo: qrInfo,
    qrMatrix: qrMatrix,
    qrCapacityBytes: qrCapacityBytes,
    datamatrixInfo: datamatrixInfo,
    datamatrixMatrix: datamatrixMatrix,
    datamatrixDecode: datamatrixDecode,
    dmInfo: datamatrixInfo,
    dmMatrix: datamatrixMatrix,
    dmDecode: datamatrixDecode,
    datamatrixCapacity: function (size) {
      var spec = dmSizeSpec(+size);
      return spec ? { size: spec.size, dataCodewords: spec.data, ecCodewords: spec.ec, maxDigits: spec.data * 2 } : null;
    },
    utf8Bytes: function (str) {
      var u = utf8BytesChecked(str);
      if (!u.ok) throw new Error(u.error);
      return u.bytes;
    }
  });
});

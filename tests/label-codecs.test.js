'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../js/label-codecs.js');

function bitsOfMods(mods) {
  let out = '';
  for (const [bar, width] of mods) out += (bar ? '1' : '0').repeat(width);
  return out;
}

const VECTORS = [
  {
    id: 'code128', sample: '001234567897', text: '001234567897',
    symbol: 101, quiet: 10, total: 121,
    bits: '11010011100110110011001011001110010001011000111000101101100001010011110101000111100100101100011101011'
  },
  {
    id: 'gs1-128', sample: '(10)AB123', text: '(10)AB123',
    symbol: 123, quiet: 10, total: 143,
    bits: '110100100001111010111010011100110100111011001010001100010001011000100111001101100111001011001011100101100011101100011101011'
  },
  {
    id: 'code39', sample: 'CODE39', text: 'CODE39',
    symbol: 103, quiet: 10, total: 123,
    bits: '1001011011010110110100101011010110100101010110010110110101100101011011001010101011001011010100101101101'
  },
  {
    id: 'code93', sample: 'TEST93', text: 'TEST93',
    symbol: 91, quiet: 10, total: 111,
    bits: '1010111101101001101100100101101011001101001101000010101010000101011101101001000101010111101'
  },
  {
    id: 'ean13', sample: '4006381333931', text: '4006381333931',
    symbol: 95, quiet: 11, total: 117,
    bits: '10100011010100111010111101111010001001011001101010100001010000101000010111010010000101100110101'
  },
  {
    id: 'ean8', sample: '96385074', text: '96385074',
    symbol: 67, quiet: 9, total: 85,
    bits: '1010001011010111101111010110111010101001110111001010001001011100101'
  },
  {
    id: 'upca', sample: '042100005264', text: '042100005264',
    symbol: 95, quiet: 11, total: 117,
    bits: '10100011010100011001001100110010001101000110101010111001011100101001110110110010100001011100101'
  },
  {
    id: 'upce', sample: '04252614', text: '04252614',
    symbol: 51, quiet: 9, total: 69,
    bits: '101001110100100110111001001101101011110011001010101'
  },
  {
    id: 'itf', sample: '123456', text: '123456',
    symbol: 51, quiet: 10, total: 71,
    bits: '101011010010101100110110100101001101001100101011101'
  },
  {
    id: 'itf14', sample: '18901234567897', text: '18901234567897',
    symbol: 107, quiet: 10, total: 127,
    bits: '10101100101010011010110100110010110100101011001101101001010011010011001010100101011001101011010110010011101'
  },
  {
    id: 'codabar', sample: 'A123456B', text: 'A123456B',
    symbol: 81, quiet: 10, total: 101,
    bits: '101100100101010110010101001011011001010101011010010110101001010010101101001001011'
  },
  {
    id: 'msi', sample: '1234567', text: '12345674',
    symbol: 103, quiet: 10, total: 123,
    bits: '1101001001001101001001101001001001101101001101001001001101001101001101101001001101101101001101001001001'
  }
];

const QR_ROWS_V1 = [
  '111111100010101111111',
  '100000101101001000001',
  '101110101100001011101',
  '101110101110001011101',
  '101110100001101011101',
  '100000100110101000001',
  '111111101010101111111',
  '000000001001100000000',
  '100000101010111001110',
  '111100000110111100110',
  '110001111011001100100',
  '110111000010000100100',
  '001011100010000010011',
  '000000001110110110111',
  '111111100010111101100',
  '100000100001001010101',
  '101110100111111001011',
  '101110100011001110100',
  '101110100001111111011',
  '100000100001100110100',
  '111111101110011101010'
];

const QR_ROWS_V6 = [
  '11111110110010010011000001101011001111111',
  '10000010011101101011000001101011001000001',
  '10111010001101011110010100111110001011101',
  '10111010101001010100010100111110001011101',
  '10111010110010110001000001101011001011101',
  '10000010111100001011000001101011001000001',
  '11111110101010101010101010101010101111111',
  '00000000100100111110010100111110000000000',
  '10001011100111001001101011000001111111001',
  '01001000111000010011000001101011000111100',
  '11101111111101101100111110010100111001001',
  '01001000110110001110010100111110001101001',
  '10101011100110001001101011000001110011100',
  '11001100110000101011000001101011000111100',
  '01101011111111110101011110010100111001001',
  '10001100110010011111110100111110001101001',
  '11101011000110001000101011000001110011100',
  '00111101100110110111000001101011000111100',
  '00001010000011100010111110010100111001001',
  '00000101001001010000010100111110001101001',
  '11001011101111001001100011000001110011100',
  '00101001110111110011000001101011000111100',
  '00001010010010000100111110010100111001001',
  '00110100010001110110010100111110001101011',
  '11111010010100000001101011000001110011110',
  '00100001001111111011000001101011000111100',
  '01100011101001100100111110010100111001001',
  '01000000011000110110010100111110001101001',
  '01010010010110000001001011000001110011100',
  '10101101001101100011100001101011000111100',
  '00101011101011100100111110010100111001001',
  '00000000011110110110010100111110001101001',
  '11011110010100011001101011000001111111100',
  '00000000101100101011010001101011100011100',
  '11111110110010101100100110010100101011001',
  '10000010001011101110001100111111100011001',
  '10111010101000101011101011000001111111100',
  '10111010001100101101000001101010110011101',
  '10111010011010001010111110010100011001001',
  '10000010010010101000010100111110011001011',
  '11111110110001001111101011000000110011110'
];

test('codec inventory lists 13 verified formats and 4 skipped formats', () => {
  assert.deepEqual(C.FORMAT_IDS.slice().sort(), [
    'codabar', 'code128', 'code39', 'code93', 'ean13', 'ean8', 'gs1-128',
    'itf', 'itf14', 'msi', 'qr', 'upca', 'upce'
  ]);
  assert.equal(C.FORMATS.length, 13);
  assert.deepEqual(C.SKIPPED_FORMATS.map(f => f.id), ['datamatrix', 'pdf417', 'aztec', 'microqr']);
  for (const f of C.SKIPPED_FORMATS) assert.match(f.reason, /Skipped:|verified offline/);
  assert.equal(C.normalizeFormat('EAN-13'), 'ean13');
  assert.equal(C.normalizeFormat('upc_a'), 'upca');
  assert.equal(C.normalizeFormat('qr-code'), 'qr');
  assert.equal(C.normalizeFormat('code-39'), 'code39');
  assert.equal(C.normalizeFormat('data-matrix'), null);
  assert.equal(C.skippedFormat('Data Matrix').id, 'datamatrix');
  assert.equal(C.skippedFormat('micro-qr').id, 'microqr');
  assert.equal(C.formatMeta('ean8').sample, '96385074');
  assert.equal(C.sample('itf'), '123456');
  assert.equal(C.sample('datamatrix'), '');
  for (const id of C.FORMAT_IDS) {
    const r = C.metrics(id, C.sample(id));
    assert.equal(r.ok, true, id + ': ' + r.error);
    assert.equal(r.format, id);
  }
});

test('all verified 1D formats match exact reference modules and bit strings', () => {
  for (const v of VECTORS) {
    const r = C.metrics(v.id, v.sample);
    assert.equal(r.ok, true, v.id + ': ' + r.error);
    assert.equal(r.format, v.id);
    assert.equal(r.kind, '1d');
    assert.equal(r.text, v.text, v.id + ' human/canonical text');
    assert.equal(r.value, v.text, v.id + ' canonical value');
    assert.equal(r.symbolModules, v.symbol, v.id + ' symbol modules');
    assert.equal(r.quietModulesEach, v.quiet, v.id + ' quiet each');
    assert.equal(r.totalModules, v.total, v.id + ' total modules');
    assert.equal(r.bits, v.bits, v.id + ' reference bits');
    assert.equal(bitsOfMods(r.mods), v.bits, v.id + ' mods to bits');
    let modWidth = 0;
    for (const m of r.mods) {
      assert.equal(typeof m[0], 'boolean');
      assert.ok(Number.isInteger(m[1]) && m[1] >= 1 && m[1] <= 4, v.id + ' module widths');
      modWidth += m[1];
    }
    assert.equal(modWidth, v.symbol);
    const enc = C.encode(v.id, v.sample);
    assert.equal(enc.ok, true);
    assert.equal(enc.bits, v.bits);
  }
});

test('QR matrix matches independent golden matrices and metadata', () => {
  const q1 = C.qrMatrix('001234567897', { ec: 'M' });
  assert.equal(q1.ok, true, q1.error);
  assert.equal(q1.version, 1);
  assert.equal(q1.n, 21);
  assert.equal(q1.moduleCount, 21);
  assert.equal(q1.ec, 'M');
  assert.equal(q1.bytes, 12);
  assert.equal(q1.quietModulesEach, 4);
  assert.equal(q1.totalModulesPerSide, 29);
  assert.equal(q1.maskPattern, 5);
  assert.equal(q1.flat.length, 21 * 21);
  for (let r = 0; r < 21; r++) {
    for (let c = 0; c < 21; c++) {
      const expected = QR_ROWS_V1[r][c] === '1';
      assert.equal(q1.dark(r, c), expected, 'v1 module ' + r + ',' + c);
      assert.equal(!!q1.modules[r][c], expected);
      assert.equal(!!q1.flat[r * 21 + c], expected);
    }
  }
  assert.equal(q1.dark(-1, 0), false);
  assert.equal(q1.dark(0, 21), false);

  const payload6 = 'A'.repeat(100);
  const q6 = C.qrMatrix(payload6, { ec: 'M' });
  assert.equal(q6.ok, true, q6.error);
  assert.equal(q6.version, 6);
  assert.equal(q6.n, 41);
  assert.equal(q6.bytes, 100);
  assert.equal(q6.maskPattern, 4);
  assert.equal(q6.capacityBytes, 106);
  for (let r = 0; r < 41; r++) {
    for (let c = 0; c < 41; c++) {
      assert.equal(q6.dark(r, c), QR_ROWS_V6[r][c] === '1', 'v6 module ' + r + ',' + c);
    }
  }
});

test('QR codec uses UTF-8 bytes, supports L/M/Q/H, and validates payload limits', () => {
  assert.deepEqual(C.utf8Bytes('é'), [0xc3, 0xa9]);
  assert.deepEqual(C.utf8Bytes('€'), [0xe2, 0x82, 0xac]);
  assert.deepEqual(C.utf8Bytes('😀'), [0xf0, 0x9f, 0x98, 0x80]);
  assert.equal(C.qrInfo('é', { ec: 'M' }).bytes, 2);
  assert.equal(C.qrInfo('😀', { ec: 'M' }).bytes, 4);
  assert.equal(C.qrInfo('a'.repeat(14), { ec: 'M' }).version, 1);
  assert.equal(C.qrInfo('a'.repeat(15), { ec: 'M' }).version, 2);
  assert.equal(C.qrInfo('a'.repeat(2331), { ec: 'M' }).version, 40);
  assert.equal(C.qrInfo('a'.repeat(2332), { ec: 'M' }).ok, false);
  assert.equal(C.qrInfo('a'.repeat(2953), { ec: 'L' }).version, 40);
  assert.equal(C.qrInfo('a'.repeat(1663), { ec: 'Q' }).version, 40);
  assert.equal(C.qrInfo('a'.repeat(1273), { ec: 'H' }).version, 40);
  assert.equal(C.qrCapacityBytes(40, 'M'), 2331);
  assert.equal(C.qrCapacityBytes(40, 'L'), 2953);
  assert.equal(C.qrCapacityBytes(40, 'Q'), 1663);
  assert.equal(C.qrCapacityBytes(40, 'H'), 1273);
  assert.equal(C.qrInfo('x', { ec: 'X' }).ok, false);
  assert.equal(C.qrInfo('', { ec: 'M' }).ok, false);
  assert.equal(C.qrMatrix('\ud800', { ec: 'M' }).ok, false);
  assert.equal(C.qrMatrix('x\udfff', { ec: 'M' }).ok, false);
  assert.equal(C.qrInfo('x', { ec: 'M', qz: 99 }).quietModulesEach, 8);
  assert.equal(C.qrInfo('x', { ec: 'M', qz: -2 }).quietModulesEach, 0);
  const m = C.qrMatrix('é', { ec: 'Q' });
  assert.equal(m.ok, true);
  assert.equal(m.bytes, 2);
  assert.equal(m.ec, 'Q');
});

test('Code 128 and GS1-128 enforce set, ASCII, length, and check rules', () => {
  assert.equal(C.metrics('code128', '1234').mode, 'C');
  assert.equal(C.metrics('code128', '123456').mode, 'C');
  assert.equal(C.metrics('code128', '12').mode, 'B');
  assert.equal(C.metrics('code128', '123').mode, 'B');
  assert.equal(C.metrics('code128', 'AB12').mode, 'B');
  assert.equal(C.metrics('code128', 'AB12', { set: 'A' }).mode, 'A');
  assert.equal(C.metrics('code128', 'abc', { set: 'A' }).ok, false);
  assert.equal(C.metrics('code128', 'abc', { set: 'B' }).ok, true);
  assert.equal(C.metrics('code128', '1234', { set: 'C' }).ok, true);
  assert.equal(C.metrics('code128', '123', { set: 'C' }).ok, false);
  assert.equal(C.metrics('code128', '12A4', { set: 'C' }).ok, false);
  assert.equal(C.metrics('code128', 'x'.repeat(80)).ok, true);
  assert.equal(C.metrics('code128', 'x'.repeat(81)).ok, false);
  assert.equal(C.metrics('code128', '\x1f').ok, false);
  assert.equal(C.metrics('code128', 'é').ok, false);
  assert.equal(C.metrics('code128', 'A', { set: 'Z' }).ok, false);
  assert.equal(C.metrics('code128', 'A', { set: 'C' }).ok, false);
  assert.deepEqual(C.c128Codes('001234567897'), [105, 0, 12, 34, 56, 78, 97, 88, 106]);
  const gs = C.metrics('code128', 'A', { gs1: true });
  assert.equal(gs.ok, true);
  assert.deepEqual(gs.codes.slice(0, 2), [104, 102]);
});

test('GS1-128 validates AIs, fixed/variable lengths, dates, check digits and separators', () => {
  assert.equal(C.metrics('gs1-128', '(01)08901234567890').ok, true);
  assert.equal(C.metrics('gs1-128', '(01)08901234567891').ok, false);
  assert.equal(C.metrics('gs1-128', '0108901234567890').ok, true);
  assert.equal(C.metrics('gs1-128', '010890123456789010AB123').text, '(01)08901234567890 (10)AB123');
  assert.equal(C.metrics('gs1-128', '(00)123456789012345675').ok, true);
  assert.equal(C.metrics('gs1-128', '(00)123456789012345674').ok, false);
  assert.equal(C.metrics('gs1-128', '(00)12345678901234567').ok, false);
  assert.equal(C.metrics('gs1-128', '(17)271231').ok, true);
  assert.equal(C.metrics('gs1-128', '(17)240229').ok, true);
  assert.equal(C.metrics('gs1-128', '(17)250229').ok, false);
  assert.equal(C.metrics('gs1-128', '(17)240431').ok, false);
  assert.equal(C.metrics('gs1-128', '(17)271332').ok, false);
  assert.equal(C.metrics('gs1-128', '(17)271300').ok, false);
  assert.equal(C.metrics('gs1-128', '(17)27123').ok, false);
  assert.equal(C.metrics('gs1-128', '(01)0890123456789A').ok, false);
  assert.equal(C.metrics('gs1-128', '(10)AB123').ok, true);
  assert.equal(C.metrics('gs1-128', '(10)' + 'A'.repeat(20)).ok, true);
  assert.equal(C.metrics('gs1-128', '(10)' + 'A'.repeat(21)).ok, false);
  assert.equal(C.metrics('gs1-128', '(99)AB').ok, false);
  assert.equal(C.metrics('gs1-128', '(10)AB 123').ok, false);
  assert.equal(C.metrics('gs1-128', '').ok, false);
  assert.equal(C.metrics('gs1-128', '(').ok, false);
  assert.equal(C.metrics('gs1-128', '(10)AB123(99)X').ok, false);
  const separated = C.metrics('gs1-128', '(10)AB123(01)08901234567890');
  assert.equal(separated.ok, true);
  assert.equal(separated.text, '(10)AB123 (01)08901234567890');
  assert.equal(separated.codes[9], 102, 'FNC1 separator follows non-final variable AI');
  assert.notEqual(separated.codes[separated.codes.length - 2], 102);
  assert.deepEqual(C.gs1Parse('(10)AB123(17)271231'), [
    { ai: '10', val: 'AB123' }, { ai: '17', val: '271231' }
  ]);
  assert.equal(C.gs1Human('010890123456789010AB123'), '(01)08901234567890 (10)AB123');
  assert.throws(() => C.gs1Parse('(99)AB'));
  assert.equal(C.metrics('gs1-128', '10' + 'A'.repeat(20)).ok, true);
  assert.equal(C.metrics('gs1-128', '10' + 'A'.repeat(21)).ok, false);
});

test('EAN, UPC, ITF and MSI enforce digit-only rules and check digits', () => {
  assert.equal(C.metrics('ean13', '400638133393').text, '4006381333931');
  assert.equal(C.metrics('ean13', '4006381333931').ok, true);
  assert.equal(C.metrics('ean13', '4006381333932').ok, false);
  assert.equal(C.metrics('ean13', '40063813339A1').ok, false);
  assert.equal(C.metrics('ean13', '4006381333931 ').ok, false);
  assert.equal(C.metrics('ean13', '400638133393').symbolModules, 95);

  assert.equal(C.metrics('ean8', '9638507').text, '96385074');
  assert.equal(C.metrics('ean8', '96385074').ok, true);
  assert.equal(C.metrics('ean8', '96385075').ok, false);
  assert.equal(C.metrics('ean8', '9638507x').ok, false);

  assert.equal(C.metrics('upca', '04210000526').text, '042100005264');
  assert.equal(C.metrics('upca', '042100005264').ok, true);
  assert.equal(C.metrics('upca', '042100005265').ok, false);
  assert.equal(C.metrics('upca', '04210000526x').ok, false);
  assert.equal(C.metrics('upca', '042100005264').bits, C.ean13('0042100005264').bits);

  assert.equal(C.metrics('upce', '0425261').text, '04252614');
  assert.equal(C.metrics('upce', '04252614').ok, true);
  assert.equal(C.metrics('upce', '04252614').upca, '042100005264');
  assert.equal(C.metrics('upce', '0123456').text, '01234565');
  assert.equal(C.metrics('upce', '01234565').upca, '012345000065');
  assert.equal(C.metrics('upce', '04252615').ok, false);
  assert.equal(C.metrics('upce', '24252614').ok, false);
  assert.equal(C.metrics('upce', '0425261x').ok, false);

  assert.equal(C.metrics('itf', '123456').ok, true);
  assert.equal(C.metrics('itf', '12345').ok, false);
  assert.equal(C.metrics('itf', '1').ok, false);
  assert.equal(C.metrics('itf', '12A4').ok, false);
  assert.equal(C.metrics('itf', '1234x6').ok, false);

  assert.equal(C.metrics('itf14', '1890123456789').text, '18901234567897');
  assert.equal(C.metrics('itf14', '18901234567897').ok, true);
  assert.equal(C.metrics('itf14', '18901234567898').ok, false);
  assert.equal(C.metrics('itf14', '1890123456789A').ok, false);
  assert.equal(C.metrics('itf14', '18901234567897', { bearer: false }).bearer, false);
  assert.equal(C.metrics('itf14', '18901234567897').bearer, true);

  assert.equal(C.metrics('msi', '1234567').text, '12345674');
  assert.equal(C.metrics('msi', '12345674').text, '12345674');
  assert.equal(C.metrics('msi', '12345674').ok, true);
  assert.equal(C.metrics('msi', '1234567A').ok, false);
  assert.equal(C.metrics('msi', '12345674 ').ok, false);
  assert.equal(C.metrics('msi', '').ok, false);
});

test('Code 39, Code 93 and Codabar enforce character sets and canonical forms', () => {
  assert.equal(C.metrics('code39', 'abc-12').text, 'ABC-12');
  assert.equal(C.metrics('code39', 'A B').ok, true);
  assert.equal(C.metrics('code39', 'A*B').ok, false);
  assert.equal(C.metrics('code39', 'A@B').ok, false);
  assert.equal(C.metrics('code39', '').ok, false);
  assert.equal(C.metrics('code39', 'CODE39').symbolModules, 103);
  assert.equal(C.metrics('code39', 'A').symbolModules, 38);

  assert.equal(C.metrics('code93', 'TEST93').checkC, '+');
  assert.equal(C.metrics('code93', 'TEST93').checkK, '6');
  assert.equal(C.metrics('code93', 'CODE93').checkC, 'P');
  assert.equal(C.metrics('code93', 'CODE93').checkK, 'V');
  assert.equal(C.metrics('code93', 'abc').ok, false);
  assert.equal(C.metrics('code93', 'A@B').ok, false);
  assert.equal(C.metrics('code93', '').ok, false);
  assert.equal(C.metrics('code93', 'TEST93').symbolModules, 91);

  assert.equal(C.metrics('codabar', '123456').text, 'A123456B');
  assert.equal(C.metrics('codabar', '123456B').text, 'A123456B');
  assert.equal(C.metrics('codabar', 'A123456').text, 'A123456B');
  assert.equal(C.metrics('codabar', 'a123b').text, 'A123B');
  assert.equal(C.metrics('codabar', 'A123456B').symbolModules, 81);
  assert.equal(C.metrics('codabar', 'A1A56B').ok, false);
  assert.equal(C.metrics('codabar', 'A1#56B').ok, false);
  assert.equal(C.metrics('codabar', 'A').ok, false);
  assert.equal(C.metrics('codabar', 'A*B').ok, false);
  assert.equal(C.metrics('codabar', '').ok, false);
});

test('validate and skipped/unknown format reporting stay explicit', () => {
  for (const v of VECTORS) {
    const r = C.validate(v.id, v.sample);
    assert.equal(r.ok, true, v.id);
    assert.equal(r.format, v.id);
    assert.equal(r.value, v.text);
  }
  assert.equal(C.validate('qr', 'hello').ok, true);
  assert.equal(C.validate('qr', '').ok, false);
  const dm = C.validate('datamatrix', 'MX');
  assert.equal(dm.ok, false);
  assert.equal(dm.skipped.id, 'datamatrix');
  assert.match(dm.msg, /Data Matrix.*Skipped/);
  const skipped = C.metrics('pdf417', 'MX');
  assert.equal(skipped.ok, false);
  assert.equal(skipped.skipped.id, 'pdf417');
  const unknown = C.metrics('madeup', 'MX');
  assert.equal(unknown.ok, false);
  assert.match(unknown.error, /Unsupported symbology/);
  assert.equal(C.encode('datamatrix', 'MX').skipped.id, 'datamatrix');
  assert.equal(C.encode('qr', 'MX').ok, false);
});

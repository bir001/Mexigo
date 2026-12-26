'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Domain = require('../js/label-domain.js');

const AT = '2026-01-02T03:04:05.000Z';

function fields(overrides) {
  return Object.assign({
    item: 'Gold Ring',
    material: 'Gold',
    purity: '22K 916',
    huid: 'AB12CD',
    grossMg: 8420,
    stoneMg: 470,
    making: { mode: 'per_gram', ratePaisePerGram: 45000 },
    shopName: 'Mexigo Jewellers'
  }, overrides || {});
}

function draftPiece(overrides) {
  return Domain.createPiece(Object.assign({
    branchId: 'branch-1',
    batchId: 'batch-1',
    fields: fields(),
    code: '001234567897',
    createdAt: AT,
    createdBy: 'tester'
  }, overrides || {}));
}

test('weights parse decimal grams to integer milligrams without binary drift', () => {
  assert.equal(Domain.gramsToMg('8.420'), 8420);
  assert.equal(Domain.gramsToMg('0.001'), 1);
  assert.equal(Domain.gramsToMg('.5'), 500);
  assert.equal(Domain.gramsToMg('0007.05'), 7050);
  assert.equal(Domain.gramsToMg('12'), 12000);
  assert.equal(Domain.gramsToMg(2.5), 2500);
  assert.equal(Domain.gramsToMg(0), 0);

  for (const bad of ['', ' ', '-1', '1.2345', '1e3', 'abc', '1.', '1,5', '0x10', NaN, Infinity, -2, 1e-7]) {
    assert.throws(() => Domain.gramsToMg(bad), /grams|decimal/i, 'rejects ' + String(bad));
  }
});

test('net weight is gross minus stone and is never accepted if negative or mismatched', () => {
  assert.equal(Domain.deriveNetMg(8420, 470), 7950);
  assert.equal(Domain.deriveNetMg(8420, 8420), 0);
  assert.throws(() => Domain.deriveNetMg(8420, 9000), /Net weight cannot be negative/);
  assert.throws(() => Domain.deriveNetMg(-1, 0), /non-negative integer/);
  assert.throws(() => Domain.deriveNetMg(1.5, 0), /non-negative integer/);

  const weights = Domain.validateWeights({ grossMg: 8420, stoneMg: 470 });
  assert.deepEqual(weights, { grossMg: 8420, stoneMg: 470, netMg: 7950 });
  assert.equal(Object.isFrozen(weights), true);
  assert.equal(Domain.validateWeights({ grossMg: 8420, stoneMg: 470, netMg: 7950 }).netMg, 7950);
  assert.throws(
    () => Domain.validateWeights({ grossMg: 8420, stoneMg: 470, netMg: 8000 }),
    /must equal grossMg minus stoneMg/
  );
  assert.throws(() => Domain.validateWeights({ grossMg: 10 }), /stoneMg/);
});

test('per-gram making charge applies to net weight in integer paise', () => {
  const rule = Domain.validateMakingRule({ mode: 'per_gram', ratePaisePerGram: 45000 });
  assert.equal(Object.isFrozen(rule), true);
  assert.equal(Domain.calculateMakingPaise(rule, { netMg: 7950 }), 357750);
  assert.equal(Domain.calculateMakingPaise(rule, { netMg: 0 }), 0);
  // Rounding to nearest paise, half up.
  assert.equal(Domain.calculateMakingPaise({ mode: 'per_gram', ratePaisePerGram: 100 }, { netMg: 5 }), 1);
  assert.equal(Domain.calculateMakingPaise({ mode: 'per_gram', ratePaisePerGram: 100 }, { netMg: 4 }), 0);
  assert.throws(() => Domain.calculateMakingPaise(rule), /requires netMg/);
  assert.throws(() => Domain.validateMakingRule({ mode: 'per_gram', ratePaisePerGram: -1 }), /non-negative integer/);
  assert.throws(() => Domain.validateMakingRule({ mode: 'per_gram', ratePaisePerGram: 1.5 }), /non-negative integer/);
});

test('percent making charge applies to the explicit base amount, not to weight', () => {
  const missingBase = { mode: 'percent', percent: 12 };
  assert.throws(() => Domain.validateMakingRule(missingBase), /baseAmountPaise/);
  assert.throws(() => Domain.validateMakingRule({ mode: 'percent', percent: 12, baseAmountPaise: null }), /baseAmountPaise/);
  assert.throws(
    () => Domain.validateMakingRule({ mode: 'percent', percent: 12, baseAmountPaise: 1000, note: 5 }),
    /note must be a string/
  );

  const rule = Domain.validateMakingRule({ mode: 'percent', percent: '12.5', baseAmountPaise: 100000 });
  assert.deepEqual(rule, { mode: 'percent', percent: 12.5, baseAmountPaise: 100000 });
  assert.equal(Object.isFrozen(rule), true);
  // 12.5% of the supplied baseAmountPaise (100000 paise = 12500 paise).
  assert.equal(Domain.calculateMakingPaise(rule), 12500);
  assert.equal(Domain.calculateMakingPaise(rule, { netMg: 7950 }), 12500);
  // 12.5% of 9999 = 1249.875 paise -> 1250 paise.
  assert.equal(
    Domain.calculateMakingPaise({ mode: 'percent', percent: 12.5, baseAmountPaise: 9999 }),
    1250
  );
  assert.throws(() => Domain.validateMakingRule({ mode: 'percent', percent: -1, baseAmountPaise: 100 }), /percent/);
  assert.throws(() => Domain.validateMakingRule({ mode: 'percent', percent: 12.34567, baseAmountPaise: 100 }), /4 decimal places/);
  assert.throws(() => Domain.validateMakingRule({ mode: 'percent', percent: 10, baseAmountPaise: -1 }), /baseAmountPaise/);
  assert.throws(() => Domain.validateMakingRule({ mode: 'percent', percent: 10, baseAmountPaise: 1.5 }), /baseAmountPaise/);
});

test('fixed making charge is independent of weight', () => {
  const rule = Domain.validateMakingRule({ mode: 'fixed', amountPaise: 120000, note: 'Flat charge' });
  assert.deepEqual(rule, { mode: 'fixed', amountPaise: 120000, note: 'Flat charge' });
  assert.equal(Domain.calculateMakingPaise(rule), 120000);
  assert.equal(Domain.calculateMakingPaise(rule, { netMg: 7950 }), 120000);
  assert.throws(() => Domain.validateMakingRule({ mode: 'fixed', amountPaise: -5 }), /non-negative integer/);
  assert.throws(() => Domain.validateMakingRule({ mode: 'fixed', amountPaise: '100' }), /non-negative integer/);
  assert.throws(() => Domain.validateMakingRule({ mode: 'unknown', amountPaise: 100 }), /mode/);
});

test('12-digit codes have a Luhn check digit and keep leading zeros as text', () => {
  assert.equal(Domain.codeFromPayload('00123456789'), '001234567897');
  assert.equal(Domain.codeFromPayload('00000000001'), '000000000018');
  assert.equal(Domain.isValidCode('001234567897'), true);
  assert.equal(Domain.isValidCode('000000000018'), true);
  assert.equal(Domain.isValidCode('000000000000'), true);
  assert.equal(Domain.isValidCode('001234567898'), false);
  assert.equal(Domain.isValidCode('00123456789'), false);
  assert.equal(Domain.isValidCode('00123456789A'), false);
  assert.equal(Domain.isValidCode(123456789012), false);
  assert.equal(Domain.assertValidCode('001234567897'), '001234567897');
  assert.throws(() => Domain.assertValidCode('001234567898'), /12-digit string with a valid Luhn/);
  assert.throws(() => Domain.codeFromPayload('123'), /11-digit string/);
  assert.throws(() => Domain.codeFromPayload(12345678901), /11-digit string/);
});

test('code generation uses secure random bytes and preserves leading-zero payloads', () => {
  const seen = new Set();
  for (let i = 0; i < 25; i++) {
    const code = Domain.generateCode();
    assert.match(code, /^[0-9]{12}$/);
    assert.equal(Domain.isValidCode(code), true);
    seen.add(code);
  }
  assert.equal(seen.size, 25);

  const zeros = Domain.generateCode({ randomBytes: () => new Uint8Array(32) });
  assert.equal(zeros, '000000000000');

  const bytes = new Uint8Array(32);
  bytes[10] = 1;
  assert.equal(Domain.generateCode({ randomBytes: () => bytes }), '000000000018');

  // 255 bytes are rejected from the sample, then zeros fill the payload.
  let calls = 0;
  const rejectedFirst = () => {
    calls++;
    if (calls === 1) return new Uint8Array(32).fill(255);
    return new Uint8Array(32);
  };
  assert.equal(Domain.generateCode({ randomBytes: rejectedFirst }), '000000000000');
  assert.equal(calls, 2);

  assert.throws(() => Domain.generateCode({ randomBytes: () => new Uint8Array(0) }), /non-empty byte array/);
  assert.throws(() => Domain.generateCode({ randomBytes: () => [256] }), /outside 0\.\.255/);
});

test('piece fields validate material, weights, making and optional values', () => {
  const validated = Domain.validatePieceFields(fields());
  assert.deepEqual(validated, {
    item: 'Gold Ring',
    material: 'Gold',
    purity: '22K 916',
    grossMg: 8420,
    stoneMg: 470,
    netMg: 7950,
    making: { mode: 'per_gram', ratePaisePerGram: 45000 },
    shopName: 'Mexigo Jewellers',
    huid: 'AB12CD'
  });
  assert.equal(Object.isFrozen(validated), true);
  assert.equal(Object.isFrozen(validated.making), true);

  assert.equal(Domain.validatePieceFields(fields({ material: 'Silver', purity: undefined })).purity, '');
  assert.throws(() => Domain.validatePieceFields(fields({ material: 'Plastic' })), /material must be one of/);
  assert.throws(() => Domain.validatePieceFields(fields({ item: '  ' })), /item/);
  assert.throws(() => Domain.validatePieceFields(fields({ grossMg: 100, stoneMg: 200 })), /Net weight cannot be negative/);
  assert.throws(() => Domain.validatePieceFields(fields({ making: { mode: 'percent', percent: 10 } })), /baseAmountPaise/);
  assert.throws(() => Domain.validatePieceFields(fields({ pricePaise: 1.5 })), /pricePaise/);
  assert.throws(() => Domain.validatePieceFields(fields({ gst: 101 })), /gst/);
  assert.equal(Domain.huidWarning('AB12CD'), null);
  assert.equal(Domain.huidWarning(undefined), null);
  assert.match(Domain.huidWarning('SHORT'), /HUID/);
});

test('createPiece starts as a frozen Draft with version 1 and a syncPending flag', () => {
  const piece = draftPiece();
  assert.equal(piece.status, 'Draft');
  assert.equal(piece.version, 1);
  assert.equal(piece.syncPending, false);
  assert.equal(piece.code, '001234567897');
  assert.equal(piece.copies, 1);
  assert.deepEqual(piece.print, { status: 'not_printed' });
  assert.equal(Object.isFrozen(piece), true);
  assert.equal(Object.isFrozen(piece.fields), true);

  const generated = draftPiece({ code: undefined, syncPending: true, copies: 4 });
  assert.match(generated.code, /^[0-9]{12}$/);
  assert.equal(Domain.isValidCode(generated.code), true);
  assert.equal(generated.syncPending, true);
  assert.equal(generated.copies, 4);

  assert.throws(() => draftPiece({ status: 'Active' }), /must start as Draft/);
  assert.throws(() => draftPiece({ version: 2 }), /version 1/);
  assert.throws(() => draftPiece({ code: '001234567898' }), /valid Luhn/);
  assert.throws(() => draftPiece({ copies: 0 }), /positive integer/);
  assert.throws(() => draftPiece({ copies: 100 }), /cannot exceed 99/);
  assert.throws(() => draftPiece({ batchId: '' }), /batchId/);
  assert.throws(() => draftPiece({ fields: fields({ making: { mode: 'percent', percent: 5 } }) }), /baseAmountPaise/);
});

test('all allowed and forbidden status transitions match the lifecycle table', () => {
  const allowed = new Set([
    'Draft>Active', 'Draft>Void',
    'Active>Sold', 'Active>Void',
    'Sold>Returned',
    'Returned>Active', 'Returned>Void'
  ]);
  for (const from of Domain.STATUSES) {
    for (const to of Domain.STATUSES) {
      assert.equal(
        Domain.canTransition(from, to),
        allowed.has(from + '>' + to),
        from + ' -> ' + to
      );
      if (!allowed.has(from + '>' + to)) {
        const piece = Object.assign({}, draftPiece(), { status: from });
        assert.throws(
          () => Domain.transitionPiece(piece, to, {
            at: AT,
            by: 'tester',
            activationMethod: 'scan',
            billId: 'bill-1',
            billNo: 'INV-1',
            reason: 'test'
          }),
          /is not allowed/,
          from + ' -> ' + to + ' must be rejected'
        );
      }
    }
  }
  assert.equal(Domain.canTransition('Bogus', 'Active'), false);
  assert.equal(Domain.canTransition('Draft', 'Bogus'), false);
  assert.throws(() => Domain.transitionPiece(draftPiece(), 'Bogus'), /Unknown target status/);
});

test('allowed transitions record destination data and set syncPending', () => {
  const draft = draftPiece();
  const active = Domain.transitionPiece(draft, 'Active', {
    activationMethod: 'scan',
    at: AT,
    by: 'alice'
  });
  assert.equal(active.status, 'Active');
  assert.equal(active.syncPending, true);
  assert.equal(active.version, 1);
  assert.equal(active.activatedAt, AT);
  assert.equal(active.activatedBy, 'alice');
  assert.equal(active.activationMethod, 'scan');
  assert.equal(active.updatedAt, AT);
  assert.equal(Object.isFrozen(active), true);
  // Original piece is untouched.
  assert.equal(draft.status, 'Draft');
  assert.equal(draft.syncPending, false);
  assert.equal(Domain.isBillable(active), true);
  assert.equal(Domain.isCountedActive(active), true);
  assert.equal(Domain.isBillable(draft), false);

  const sold = Domain.transitionPiece(active, 'Sold', {
    billId: 'bill-1',
    billNo: 'INV-1',
    at: AT,
    by: 'bob'
  });
  assert.equal(sold.status, 'Sold');
  assert.equal(sold.syncPending, true);
  assert.deepEqual(sold.sold, { billId: 'bill-1', billNo: 'INV-1', at: AT, by: 'bob' });
  assert.equal(Object.isFrozen(sold.sold), true);
  assert.equal(Domain.isBillable(sold), false);
  assert.equal(Domain.isCountedActive(sold), false);

  const returned = Domain.transitionPiece(sold, 'Returned', {
    at: AT,
    by: 'alice',
    reason: 'size exchange'
  });
  assert.equal(returned.status, 'Returned');
  assert.equal(returned.syncPending, true);
  assert.equal(returned.returned.billId, 'bill-1');
  assert.equal(returned.returned.reason, 'size exchange');
  assert.equal(returned.returned.at, AT);
  assert.equal(returned.returned.by, 'alice');
  assert.equal(Domain.isBillable(returned), false);

  const restored = Domain.transitionPiece(returned, 'Active', { at: AT, by: 'alice' });
  assert.equal(restored.status, 'Active');
  assert.equal(restored.syncPending, true);
  assert.equal(restored.activationMethod, 'scan');
  assert.equal(restored.activatedBy, 'alice');

  const voidedDraft = Domain.transitionPiece(draft, 'Void', { reason: 'damaged', at: AT, by: 'alice' });
  assert.equal(voidedDraft.status, 'Void');
  assert.equal(voidedDraft.syncPending, true);
  assert.deepEqual(voidedDraft.voided, { at: AT, by: 'alice', reason: 'damaged' });

  assert.equal(Domain.transitionPiece(active, 'Void', { reason: 'lost' }).status, 'Void');
  assert.equal(Domain.transitionPiece(returned, 'Void', { reason: 'scrapped' }).status, 'Void');
  assert.equal(Domain.canTransition(Domain.transitionPiece(draft, 'Void', { reason: 'x' }), 'Active'), false);
});

test('transitions require activation method, bill reference and void reason', () => {
  const draft = draftPiece();
  assert.throws(() => Domain.transitionPiece(draft, 'Active'), /activationMethod/);
  assert.throws(
    () => Domain.transitionPiece(draft, 'Active', { activationMethod: 'auto' }),
    /activationMethod/
  );
  assert.equal(Domain.transitionPiece(draft, 'Active', { activationMethod: 'list' }).status, 'Active');

  const active = Domain.transitionPiece(draft, 'Active', { activationMethod: 'scan' });
  assert.throws(() => Domain.transitionPiece(active, 'Sold'), /billId/);
  assert.throws(() => Domain.transitionPiece(active, 'Sold', { billId: 'b1' }), /billNo/);
  assert.throws(() => Domain.transitionPiece(active, 'Void', {}), /reason/);
  assert.throws(() => Domain.transitionPiece(active, 'Void', { reason: '  ' }), /reason/);

  const sold = Domain.transitionPiece(active, 'Sold', { billId: 'b1', billNo: 'N1' });
  const orphanSold = Object.assign({}, sold);
  delete orphanSold.sold;
  assert.throws(() => Domain.transitionPiece(orphanSold, 'Returned'), /requires its billId/);
  assert.equal(
    Domain.transitionPiece(orphanSold, 'Returned', { billId: 'b1', returnId: 'R1' }).returned.returnId,
    'R1'
  );
});

test('syncPending clears only on markSynced and conflicts freeze the piece', () => {
  const draft = draftPiece();
  const pending = Domain.transitionPiece(draft, 'Active', { activationMethod: 'list' });
  assert.equal(pending.syncPending, true);
  assert.equal(Domain.isBillable(pending), true);
  assert.equal(Domain.isCountedActive(pending), true);

  const synced = Domain.markSynced(pending, { version: 2 });
  assert.equal(synced.syncPending, false);
  assert.equal(synced.version, 2);
  assert.equal(synced.status, 'Active');
  assert.equal(Object.isFrozen(synced), true);
  assert.equal(pending.syncPending, true);
  assert.equal(pending.version, 1);
  assert.equal(Domain.isBillable(synced), true);

  const nextPending = Domain.transitionPiece(synced, 'Sold', { billId: 'b1', billNo: 'N1' });
  assert.equal(nextPending.syncPending, true);
  assert.equal(nextPending.version, 2);

  const immediate = Domain.transitionPiece(synced, 'Void', { reason: 'test', syncPending: false });
  assert.equal(immediate.syncPending, false);

  assert.throws(() => Domain.markSynced(pending, { version: 0 }), /positive integer/);

  const conflicted = Object.assign({}, pending, { conflict: { reason: 'sold on another device' } });
  assert.equal(Domain.canTransition(conflicted, 'Sold'), false);
  assert.equal(Domain.isBillable(conflicted), false);
  assert.equal(Domain.isCountedActive(conflicted), false);
  assert.throws(
    () => Domain.transitionPiece(conflicted, 'Sold', { billId: 'b1', billNo: 'N1' }),
    /unresolved sync conflict/
  );
  assert.throws(() => Domain.markSynced(conflicted), /unresolved sync conflict/);
});

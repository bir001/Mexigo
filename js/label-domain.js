/* Quick Labels domain rules (UI-free).
   Works in the browser as window.MX_LABEL_DOMAIN and in plain Node via require().
   All weights are integer milligrams and all money values are integer paise. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.MX_LABEL_DOMAIN = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STATUSES = Object.freeze(['Draft', 'Active', 'Sold', 'Returned', 'Void']);
  const TRANSITIONS = Object.freeze({
    Draft: Object.freeze(['Active', 'Void']),
    Active: Object.freeze(['Sold', 'Void']),
    Sold: Object.freeze(['Returned']),
    Returned: Object.freeze(['Active', 'Void']),
    Void: Object.freeze([])
  });
  const MATERIALS = Object.freeze(['Gold', 'Silver', 'Diamond', 'Beads', 'Stone', 'Other']);
  const PURITY_SUGGESTIONS = Object.freeze({
    Gold: Object.freeze(['24K', '22K 916', '18K 750', '14K 585']),
    Silver: Object.freeze(['925', '999']),
    Diamond: Object.freeze([]),
    Beads: Object.freeze([]),
    Stone: Object.freeze([]),
    Other: Object.freeze([])
  });
  const ACTIVATION_METHODS = Object.freeze(['scan', 'list']);
  const PRINT_STATUSES = Object.freeze(['not_printed', 'printed', 'failed']);
  const PERCENT_SCALE = 10000; // percent is stored/read to 4 decimal places
  const MAX_SAFE_BIGINT = BigInt(Number.MAX_SAFE_INTEGER);

  function fail(message) {
    const error = new Error(message);
    error.name = 'LabelDomainError';
    return error;
  }

  function isPlainObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function requireNonEmptyString(value, name) {
    if (typeof value !== 'string' || !value.trim()) {
      throw fail(name + ' must be a non-empty string');
    }
    return value.trim();
  }

  function optionalNonEmptyString(value, name) {
    if (value === undefined || value === null) return undefined;
    return requireNonEmptyString(value, name);
  }

  function requireNonNegativeInteger(value, name) {
    if (typeof value !== 'number' || !Number.isInteger(value) || !Number.isSafeInteger(value) || value < 0) {
      throw fail(name + ' must be a non-negative integer');
    }
    return value;
  }

  function requirePositiveInteger(value, name) {
    if (typeof value !== 'number' || !Number.isInteger(value) || !Number.isSafeInteger(value) || value < 1) {
      throw fail(name + ' must be a positive integer');
    }
    return value;
  }

  function toSafeNumber(big, name) {
    if (big > MAX_SAFE_BIGINT) throw fail(name + ' exceeds the safe integer range');
    return Number(big);
  }

  function nowIso() {
    return new Date().toISOString();
  }

  /* ---------- Weights (integer milligrams) ---------- */

  // Parses a non-negative decimal gram value (string or number) into integer mg.
  // More than 3 decimal places is rejected rather than silently rounded.
  function gramsToMg(value) {
    let text;
    if (typeof value === 'number') {
      if (!Number.isFinite(value) || value < 0) throw fail('Weight in grams must be a non-negative finite number');
      text = String(value);
    } else if (typeof value === 'string') {
      text = value.trim();
    } else {
      throw fail('Weight in grams must be a decimal string or number');
    }
    if (!/^(?:[0-9]+(?:\.[0-9]{1,3})?|\.[0-9]{1,3})$/.test(text)) {
      throw fail('Weight in grams must be a non-negative decimal with at most 3 decimal places');
    }
    const parts = text.split('.');
    const whole = parts[0] || '0';
    const fraction = (parts[1] || '').padEnd(3, '0');
    const mg = BigInt(whole) * 1000n + BigInt(fraction);
    return toSafeNumber(mg, 'Weight in milligrams');
  }

  function deriveNetMg(grossMg, stoneMg) {
    requireNonNegativeInteger(grossMg, 'grossMg');
    requireNonNegativeInteger(stoneMg, 'stoneMg');
    if (stoneMg > grossMg) {
      throw fail('Net weight cannot be negative: stoneMg must not exceed grossMg');
    }
    return grossMg - stoneMg;
  }

  // netMg is always derived from grossMg - stoneMg. If netMg is supplied it must match.
  function validateWeights(input) {
    if (!isPlainObject(input)) throw fail('Weights must be an object');
    const grossMg = requireNonNegativeInteger(input.grossMg, 'grossMg');
    const stoneMg = requireNonNegativeInteger(input.stoneMg, 'stoneMg');
    const netMg = deriveNetMg(grossMg, stoneMg);
    if (input.netMg !== undefined) {
      if (typeof input.netMg !== 'number' || !Number.isInteger(input.netMg) || input.netMg !== netMg) {
        throw fail('netMg must equal grossMg minus stoneMg (net is derived, never independent)');
      }
    }
    return Object.freeze({ grossMg, stoneMg, netMg });
  }

  /* ---------- Making charges (integer paise) ---------- */

  // Percent inputs may be numbers or decimal strings with up to 4 decimal places.
  function parsePercent(value) {
    let text;
    if (typeof value === 'number') {
      if (!Number.isFinite(value) || value < 0) {
        throw fail('percent must be a non-negative finite number');
      }
      text = String(value);
    } else if (typeof value === 'string') {
      text = value.trim();
    } else {
      throw fail('percent must be a number or decimal string');
    }
    if (!/^(?:[0-9]+(?:\.[0-9]{1,4})?|\.[0-9]{1,4})$/.test(text)) {
      throw fail('percent must be a non-negative decimal with at most 4 decimal places');
    }
    const parts = text.split('.');
    const whole = parts[0] || '0';
    const fraction = (parts[1] || '').padEnd(4, '0');
    const scaledBig = BigInt(whole) * BigInt(PERCENT_SCALE) + BigInt(fraction);
    if (scaledBig > MAX_SAFE_BIGINT) throw fail('percent exceeds the safe integer range');
    const percent = Number(text);
    if (!Number.isFinite(percent)) throw fail('percent must be finite');
    return { percent, scaled: Number(scaledBig) };
  }

  // Rules:
  //   per_gram: { mode:'per_gram', ratePaisePerGram, note? } applies to NET weight only.
  //   percent:  { mode:'percent', percent, baseAmountPaise, note? } applies to the explicit
  //             user-supplied baseAmountPaise (for example metal value or taxable base), never
  //             to weight. A missing baseAmountPaise is a validation error.
  //   fixed:    { mode:'fixed', amountPaise, note? } is independent of weight.
  function validateMakingRule(rule) {
    if (!isPlainObject(rule)) throw fail('Making charge rule must be an object');
    if (rule.note !== undefined && typeof rule.note !== 'string') {
      throw fail('Making charge note must be a string');
    }
    const note = rule.note;
    let normalized;
    if (rule.mode === 'per_gram') {
      normalized = {
        mode: 'per_gram',
        ratePaisePerGram: requireNonNegativeInteger(rule.ratePaisePerGram, 'ratePaisePerGram')
      };
    } else if (rule.mode === 'percent') {
      const percent = parsePercent(rule.percent);
      if (rule.baseAmountPaise === undefined || rule.baseAmountPaise === null) {
        throw fail('Percent making charge requires baseAmountPaise: the explicit amount in paise that the percentage applies to');
      }
      normalized = {
        mode: 'percent',
        percent: percent.percent,
        baseAmountPaise: requireNonNegativeInteger(rule.baseAmountPaise, 'baseAmountPaise')
      };
    } else if (rule.mode === 'fixed') {
      normalized = {
        mode: 'fixed',
        amountPaise: requireNonNegativeInteger(rule.amountPaise, 'amountPaise')
      };
    } else {
      throw fail('Making charge mode must be per_gram, percent or fixed');
    }
    if (note !== undefined) normalized.note = note;
    return Object.freeze(normalized);
  }

  function roundDivide(numerator, denominator) {
    return (numerator * 2n + denominator) / (denominator * 2n);
  }

  // Returns making charge in integer paise.
  // options.netMg is required for per_gram and is the net weight after stone deduction.
  function calculateMakingPaise(rule, options) {
    const normalized = validateMakingRule(rule);
    const opts = options === undefined ? {} : options;
    if (!isPlainObject(opts)) throw fail('Making charge options must be an object');
    if (normalized.mode === 'per_gram') {
      if (opts.netMg === undefined) throw fail('Per-gram making charge requires netMg');
      const netMg = requireNonNegativeInteger(opts.netMg, 'netMg');
      const amount = roundDivide(BigInt(normalized.ratePaisePerGram) * BigInt(netMg), 1000n);
      return toSafeNumber(amount, 'Making charge');
    }
    if (normalized.mode === 'percent') {
      const parsed = parsePercent(normalized.percent);
      const amount = roundDivide(BigInt(normalized.baseAmountPaise) * BigInt(parsed.scaled), 1000000n);
      return toSafeNumber(amount, 'Making charge');
    }
    return normalized.amountPaise;
  }

  /* ---------- 12-digit Luhn code ---------- */

  function luhnCheckDigit(payload) {
    let sum = 0;
    let doubleDigit = true;
    for (let i = payload.length - 1; i >= 0; i--) {
      let digit = payload.charCodeAt(i) - 48;
      if (doubleDigit) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      doubleDigit = !doubleDigit;
    }
    return String((10 - (sum % 10)) % 10);
  }

  function codeFromPayload(payloadDigits) {
    if (typeof payloadDigits !== 'string' || !/^[0-9]{11}$/.test(payloadDigits)) {
      throw fail('Code payload must be an 11-digit string (leading zeros are kept)');
    }
    return payloadDigits + luhnCheckDigit(payloadDigits);
  }

  function isValidCode(code) {
    if (typeof code !== 'string' || !/^[0-9]{12}$/.test(code)) return false;
    let sum = 0;
    let doubleDigit = false;
    for (let i = code.length - 1; i >= 0; i--) {
      let digit = code.charCodeAt(i) - 48;
      if (doubleDigit) {
        digit *= 2;
        if (digit > 9) digit -= 9;
      }
      sum += digit;
      doubleDigit = !doubleDigit;
    }
    return sum % 10 === 0;
  }

  function assertValidCode(code) {
    if (!isValidCode(code)) throw fail('Piece code must be a 12-digit string with a valid Luhn check digit');
    return code;
  }

  function defaultRandomBytes(length) {
    const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : null;
    if (!cryptoObj || typeof cryptoObj.getRandomValues !== 'function') {
      throw fail('Secure random source is unavailable; cannot generate a piece code');
    }
    const bytes = new Uint8Array(length);
    cryptoObj.getRandomValues(bytes);
    return bytes;
  }

  // Options: { randomBytes?: (length) => Uint8Array }. Uses crypto.getRandomValues by default.
  function generateCode(options) {
    const opts = options === undefined ? {} : options;
    if (!isPlainObject(opts)) throw fail('Code generation options must be an object');
    const randomBytes = opts.randomBytes === undefined ? defaultRandomBytes : opts.randomBytes;
    if (typeof randomBytes !== 'function') throw fail('randomBytes must be a function');
    let payload = '';
    while (payload.length < 11) {
      const bytes = randomBytes(32);
      if (!bytes || typeof bytes.length !== 'number' || bytes.length === 0) {
        throw fail('randomBytes must return a non-empty byte array');
      }
      for (let i = 0; i < bytes.length && payload.length < 11; i++) {
        const value = bytes[i];
        if (!Number.isInteger(value) || value < 0 || value > 255) {
          throw fail('randomBytes returned a value outside 0..255');
        }
        // 250 is a multiple of 10, so rejection sampling avoids modulo bias.
        if (value < 250) payload += String(value % 10);
      }
    }
    return codeFromPayload(payload);
  }

  /* ---------- Piece fields ---------- */

  const HUID_PATTERN = /^[A-Za-z0-9]{6}$/;

  function huidWarning(huid) {
    if (huid === undefined || huid === null || huid === '') return null;
    return HUID_PATTERN.test(String(huid)) ? null : 'HUID should be 6 letters or digits';
  }

  function validatePieceFields(input) {
    if (!isPlainObject(input)) throw fail('Piece fields must be an object');
    const item = requireNonEmptyString(input.item, 'item');
    const material = requireNonEmptyString(input.material, 'material');
    if (!MATERIALS.includes(material)) {
      throw fail('material must be one of: ' + MATERIALS.join(', '));
    }
    const purity = input.purity === undefined || input.purity === null ? '' : input.purity;
    if (typeof purity !== 'string') throw fail('purity must be a string');
    const shopName = requireNonEmptyString(input.shopName, 'shopName');
    const weights = validateWeights(input);
    if (input.making === undefined || input.making === null) {
      throw fail('making charge rule is required');
    }
    const making = validateMakingRule(input.making);
    const fields = {
      item,
      material,
      purity: purity.trim(),
      ...weights,
      making,
      shopName
    };
    const huid = optionalNonEmptyString(input.huid, 'huid');
    if (huid !== undefined) fields.huid = huid;
    if (input.pricePaise !== undefined && input.pricePaise !== null) {
      fields.pricePaise = requireNonNegativeInteger(input.pricePaise, 'pricePaise');
    }
    if (input.gst !== undefined && input.gst !== null) {
      if (typeof input.gst !== 'number' || !Number.isFinite(input.gst) || input.gst < 0 || input.gst > 100) {
        throw fail('gst must be a number from 0 to 100');
      }
      fields.gst = input.gst;
    }
    const skuRef = optionalNonEmptyString(input.skuRef, 'skuRef');
    if (skuRef !== undefined) fields.skuRef = skuRef;
    const logoHash = optionalNonEmptyString(input.logoHash, 'logoHash');
    if (logoHash !== undefined) fields.logoHash = logoHash;
    return Object.freeze(fields);
  }

  /* ---------- Piece creation and lifecycle ---------- */

  function createPiece(input) {
    if (!isPlainObject(input)) throw fail('Piece input must be an object');
    if (input.status !== undefined && input.status !== 'Draft') {
      throw fail('A new piece must start as Draft');
    }
    if (input.version !== undefined && input.version !== 1) {
      throw fail('A new piece must start at version 1');
    }
    const branchId = requireNonEmptyString(input.branchId, 'branchId');
    const batchId = requireNonEmptyString(input.batchId, 'batchId');
    const fields = validatePieceFields(input.fields);
    const code = input.code === undefined ? generateCode(input.codeOptions) : assertValidCode(input.code);
    const copies = input.copies === undefined ? 1 : requirePositiveInteger(input.copies, 'copies');
    if (copies > 99) throw fail('copies cannot exceed 99');
    let print = Object.freeze({ status: 'not_printed' });
    if (input.print !== undefined) {
      if (!isPlainObject(input.print) || !PRINT_STATUSES.includes(input.print.status)) {
        throw fail('print.status must be not_printed, printed or failed');
      }
      print = Object.freeze(Object.assign({}, input.print));
    }
    const createdAt = input.createdAt === undefined ? nowIso() : requireNonEmptyString(input.createdAt, 'createdAt');
    const updatedAt = input.updatedAt === undefined ? createdAt : requireNonEmptyString(input.updatedAt, 'updatedAt');
    const createdBy = input.createdBy === undefined ? '' : input.createdBy;
    if (typeof createdBy !== 'string') throw fail('createdBy must be a string');
    const syncPending = input.syncPending === undefined ? false : input.syncPending;
    if (typeof syncPending !== 'boolean') throw fail('syncPending must be a boolean');
    return Object.freeze({
      code,
      branchId,
      batchId,
      status: 'Draft',
      version: 1,
      syncPending,
      fields,
      copies,
      print,
      createdAt,
      createdBy,
      updatedAt
    });
  }

  function canTransition(fromOrPiece, toStatus) {
    let fromStatus;
    if (typeof fromOrPiece === 'string') {
      fromStatus = fromOrPiece;
    } else if (isPlainObject(fromOrPiece)) {
      if (fromOrPiece.conflict) return false;
      fromStatus = fromOrPiece.status;
    } else {
      return false;
    }
    if (!STATUSES.includes(fromStatus) || !STATUSES.includes(toStatus)) return false;
    return TRANSITIONS[fromStatus].includes(toStatus);
  }

  // Applies a local lifecycle action. The new state is marked syncPending unless the caller
  // explicitly passes syncPending:false for an already server-accepted transition.
  function transitionPiece(piece, toStatus, options) {
    if (!isPlainObject(piece)) throw fail('Piece must be an object');
    if (!STATUSES.includes(piece.status)) throw fail('Piece has an unknown status');
    if (piece.conflict) throw fail('Piece has an unresolved sync conflict; transitions are blocked');
    if (!STATUSES.includes(toStatus)) throw fail('Unknown target status: ' + String(toStatus));
    if (!TRANSITIONS[piece.status].includes(toStatus)) {
      throw fail('Status transition ' + piece.status + ' -> ' + toStatus + ' is not allowed');
    }
    const opts = options === undefined ? {} : options;
    if (!isPlainObject(opts)) throw fail('Transition options must be an object');
    const at = opts.at === undefined ? nowIso() : requireNonEmptyString(opts.at, 'at');
    const by = opts.by === undefined ? (typeof piece.createdBy === 'string' ? piece.createdBy : '') : opts.by;
    if (typeof by !== 'string') throw fail('by must be a string');
    const syncPending = opts.syncPending === undefined ? true : opts.syncPending;
    if (typeof syncPending !== 'boolean') throw fail('syncPending must be a boolean');

    const next = Object.assign({}, piece, {
      status: toStatus,
      syncPending,
      updatedAt: at
    });

    if (piece.status === 'Draft' && toStatus === 'Active') {
      if (!ACTIVATION_METHODS.includes(opts.activationMethod)) {
        throw fail('Activating a Draft requires activationMethod: scan or list');
      }
      next.activatedAt = at;
      next.activatedBy = by;
      next.activationMethod = opts.activationMethod;
    } else if (piece.status === 'Active' && toStatus === 'Sold') {
      const billId = requireNonEmptyString(opts.billId, 'billId');
      const billNo = requireNonEmptyString(opts.billNo, 'billNo');
      next.sold = Object.freeze({ billId, billNo, at, by });
    } else if (piece.status === 'Sold' && toStatus === 'Returned') {
      const billId = opts.billId === undefined
        ? (piece.sold && piece.sold.billId)
        : requireNonEmptyString(opts.billId, 'billId');
      if (!billId) throw fail('Returning a Sold piece requires its billId');
      const returned = { billId, at, by };
      if (opts.returnId !== undefined) returned.returnId = requireNonEmptyString(opts.returnId, 'returnId');
      if (opts.reason !== undefined) {
        if (typeof opts.reason !== 'string') throw fail('reason must be a string');
        returned.reason = opts.reason;
      }
      next.returned = Object.freeze(returned);
    } else if (toStatus === 'Void') {
      const reason = requireNonEmptyString(opts.reason, 'reason');
      next.voided = Object.freeze({ at, by, reason });
    }
    return Object.freeze(next);
  }

  // Clears the pending flag after server acceptance. Conflicts must be resolved explicitly.
  function markSynced(piece, options) {
    if (!isPlainObject(piece)) throw fail('Piece must be an object');
    if (!STATUSES.includes(piece.status)) throw fail('Piece has an unknown status');
    if (piece.conflict) throw fail('Piece has an unresolved sync conflict; resolve it before marking synced');
    const opts = options === undefined ? {} : options;
    if (!isPlainObject(opts)) throw fail('Sync options must be an object');
    const next = Object.assign({}, piece, { syncPending: false });
    if (opts.version !== undefined) {
      next.version = requirePositiveInteger(opts.version, 'version');
    }
    return Object.freeze(next);
  }

  // Pending Active pieces are usable and countable until a conflict is flagged.
  function isBillable(piece) {
    return isPlainObject(piece) && piece.status === 'Active' && !piece.conflict;
  }

  function isCountedActive(piece) {
    return isBillable(piece);
  }

  return Object.freeze({
    STATUSES,
    TRANSITIONS,
    MATERIALS,
    PURITY_SUGGESTIONS,
    ACTIVATION_METHODS,
    PRINT_STATUSES,
    gramsToMg,
    deriveNetMg,
    validateWeights,
    validateMakingRule,
    calculateMakingPaise,
    codeFromPayload,
    isValidCode,
    assertValidCode,
    generateCode,
    huidWarning,
    validatePieceFields,
    createPiece,
    canTransition,
    transitionPiece,
    markSynced,
    isBillable,
    isCountedActive
  });
});

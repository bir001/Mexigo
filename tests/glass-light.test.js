'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');

const css = read('pos.css');
const step = css.slice(css.indexOf('BETA STEP 5: layered glass + ambient light'));

test('layered glass is limited to header, bottom nav, bottom sheet and popups', () => {
  ['.mx-dlg-card', '.mx-menu-card', '.mx-cal-card', '.ldcpop-card', '.ldmove-card'].forEach(sel => {
    assert.ok(step.includes(sel), sel + ' is covered by the Step 5 glass rules');
  });
  assert.match(step, /header,nav,#sheet,\.mx-dlg-card/);
  assert.match(step, /header,nav\{background-color:var\(--mx-glass-bg\)/);
  assert.match(step, /#sheet\{background-color:color-mix\(in srgb,var\(--bg\) 88%,transparent\)/);
  assert.match(step, /\.stkb,\.rchip,\.hb,\.gb,\.buy,\.calcbar,\.scanbar,#cbar\{background:var\(--sf\);-webkit-backdrop-filter:none;backdrop-filter:none\}/);
  assert.doesNotMatch(step, /\.card\b|\.hd-card\b|\.set-card\b|\.panel\b/);
});

test('glass has a solid fallback when backdrop-filter is unsupported and stays theme based', () => {
  assert.match(step, /@supports not \(\(backdrop-filter:blur\(1px\)\) or \(-webkit-backdrop-filter:blur\(1px\)\)\)/);
  assert.match(step, /header,nav,\.mx-dlg-card,\.mx-menu-card,\.mx-cal-card,\.ldcpop-card,\.ldmove-card\{background-color:var\(--sf\)\}/);
  assert.match(step, /#sheet\{background-color:var\(--bg\)\}/);
  assert.match(step, /--mx-glass-bg:color-mix\(in srgb,var\(--bg\) 78%,transparent\)/);
  assert.match(step, /--mx-glass-card:color-mix\(in srgb,var\(--sf\) 88%,transparent\)/);
  const declared = step.match(/#[0-9a-f]{3,8}\b/gi) || [];
  assert.deepEqual(declared, [], 'Step 5 uses theme variables, not hard-coded colors');
  assert.doesNotMatch(step, /\.chk\b/, 'Step 5 does not reuse the .chk class');
  assert.doesNotMatch(step, /@media print/);
});

test('ambient light is one soft green glow behind only the Home overview card and New Bill button', () => {
  assert.match(step, /--mx-ambient:color-mix\(in srgb,var\(--ok\) 24%,transparent\)/);
  assert.match(step, /\.hd-home \.hero2\.hd-hero\{box-shadow:0 0 40px 2px var\(--mx-ambient\),var\(--sh2\)\}/);
  assert.match(step, /nav a\.fab\{box-shadow:0 12px 28px color-mix\(in srgb,var\(--b\) 55%,transparent\),0 0 28px 3px var\(--mx-ambient\)\}/);
  assert.equal((step.match(/var\(--mx-ambient\)/g) || []).length, 2, 'ambient glow is used on exactly two elements');
});

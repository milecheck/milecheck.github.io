// node --test scripts/roy-box-wording.test.mjs — the short note at the top of every Ask Roy box.
// Leah 12/30/2026: "Remove second sentence check signs before you drive". The box says answers can be wrong and stops there.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
test('shared Ask Roy box keeps one sentence', () => {
  const note = read('assets/support-card.js').match(/<div class="mcs-ask">.*?<p class="mcs-d">(.*?)<\/p>/)[1];
  assert.equal(note, 'Answers come from live DOT feeds and can be wrong or out of date.');
});

// The 14 road conditions pages are written by this script every few hours (pass-status.yml), so the script is what to check.
test('Ask Roy box on the road conditions pages does not say to check signs', () => {
  const note = read('scripts/gen-road-today-pages.mjs').match(/id="rt-roy">[\s\S]*?<small>(.*?)<\/small>/)[1];
  assert.equal(note, 'Roy reads the same live DOT feeds as this page. Answers can be wrong or out of date. 5 questions a day.');
});

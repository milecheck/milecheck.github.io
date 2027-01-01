// The store board page: price next to the button, no old terms, and no checkout buttons until real links exist.
// Run: node --test scripts/tests/corridor-page.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync('partners/corridor-boards.html', 'utf8');
const main = html.match(/<main[\s\S]*<\/main>/)[0];
const text = main.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ');
const offer = JSON.parse(fs.readFileSync('data/board-offer.json', 'utf8'));
test('no old terms in the offer or on the page', () => {
  for (const t of [text, ...Object.entries(offer).filter(([k]) => k !== '_readme').map(([, v]) => JSON.stringify(v))]) assert.doesNotMatch(t, /\bfree\b|12[- ]month|commitment|revenue share|sponsor|trial|\$0\b/i);
});
test('what is due today sits right above the buy button, and adds up', () => {
  assert.match(main, /offer:due_monthly[\s\S]{0,260}<a class="cb-go"/);
  assert.match(offer.due_monthly, /\$59\.98/); assert.equal((49.99 + 9.99).toFixed(2), '59.98');
  assert.match(offer.due_yearly, /\$148\.99/); assert.equal((49.99 + 99).toFixed(2), '148.99');
});
test('checkout links are both empty or both Stripe', () => {
  const l = ['monthly', 'yearly'].map((k) => main.match(new RegExp(`data-${k}="([^"]*)"`))[1]);
  assert.ok(l.every((u) => !u) || (l.every((u) => /^https:\/\/buy\.stripe\.com\/\w+$/.test(u)) && l[0] !== l[1]), l.join());
});
test('every demo in the list exists', () => { for (const m of html.matchAll(/\['([a-z0-9-]+)', '[^']+'\]/g)) assert.ok(fs.existsSync(`boards/${m[1]}.html`), m[1]); });

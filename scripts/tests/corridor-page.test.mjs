// The store board page: a request form, plain price, no old terms.
// Run: node --test scripts/tests/corridor-page.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const html = fs.readFileSync('partners/corridor-boards.html', 'utf8');
const main = html.match(/<main[\s\S]*<\/main>/)[0];
const text = main.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]+>/g, ' ');
test('one sample board, no calls, never "mockup"', () => { assert.match(main, /Get a sample board for your store/); assert.equal(main.split('No calls. We email you your sample. If you like it, sign up.').length, 3); assert.doesNotMatch(main, /mockup|three|designs|favorite/i); });
const offer = JSON.parse(fs.readFileSync('data/board-offer.json', 'utf8'));
test('no old terms in the offer or on the page', () => {
  for (const t of [text, ...Object.entries(offer).filter(([k]) => k !== '_readme').map(([, v]) => JSON.stringify(v))]) assert.doesNotMatch(t, /\bfree\b|12[- ]month|commitment|revenue share|sponsor|trial|\$0\b/i);
});
test('nothing is charged at sign-up, and no deadline to pay', () => {
  assert.doesNotMatch(main, /stripe/i); assert.doesNotMatch(text, /within 3 days|turn(ed)? off|deadline/i);
  assert.match(main, /offer:bill -->[^<]*<!-- \/offer --><\/p>\s*<button type="submit"/);
  assert.match(offer.price, /\$9\.99 a month[\s\S]*\$99 for the year[\s\S]*\$30[\s\S]*waived for sign-ups in January 2027/);
  assert.match(offer.invoice, /within 24 hours of payment/);
});
test('the form posts to the venue list', () => { assert.match(html, /api\.milecheckapp\.com\/preorder/); assert.match(html, /list: 'venue'/); });
test('every demo in the list exists', () => { for (const m of html.matchAll(/\['([a-z0-9]+-[a-z0-9-]+)', '[^']+'\]/g)) assert.ok(fs.existsSync(`boards/${m[1]}.html`), m[1]); });
test('store count first, then the primary store; phone and the other stores stay optional', () => {
  assert.match(main, /<form id="cb-form">\s*<div class="w"><label for="cb-count">How many stores\?/);
  assert.match(main, /<select id="cb-state" required>/); assert.match(main, /<select id="cb-tv" required>/); assert.match(main, /id="cb-add"/);
  assert.match(main, /<input id="cb-email"[^>]* required/); assert.match(main, /Phone \(optional\)/); assert.doesNotMatch(main, /id="cb-phone"[^>]* required/);
  assert.match(main, /Email us directly at <a href="mailto:stores@milecheckapp\.com">/);
  assert.equal((main.match(/<select id="cb-state"[\s\S]*?<\/select>/)[0].match(/<option value="[A-Z]{2}"/g) || []).length, 60);
  assert.match(html, /address: v\('cb-address'\), city: v\('cb-city'\),\s*state: v\('cb-state'\), zip: v\('cb-zip'\), tv: v\('cb-tv'\), extra_stores: more/); assert.doesNotMatch(main, /Highway<|Exit or mile/); assert.match(html, /el\.required = false/);
});
test('the demo shows v7 boards that exist, and every linked board still opens', () => {
  const ids = [...html.matchAll(/\['([a-z0-9-]+)', '[^']+(?:Washington|Oregon|Arizona)'\]/g)].map((m) => m[1]);
  assert.equal(ids.length, 8);
  for (const id of ids) assert.ok(fs.existsSync(`boards/${id}.html`), id);
  assert.match(ids[0], /-v7$/);
});
test('the recording shows the cameras first, with the ODOT credit, and can be paused', () => {
  assert.match(main, /<video id="cb-loop" poster="\/video\/store-board-screens\.webp"[^>]* muted loop playsinline/); assert.match(main, /Cameras courtesy of ODOT/); assert.match(main, /id="cb-play"/);
  for (const f of ['store-board-screens.mp4', 'store-board-screens.webp']) assert.ok(fs.statSync(`video/${f}`).size < 900000, f);
  assert.match(html, /prefers-reduced-motion/);
});

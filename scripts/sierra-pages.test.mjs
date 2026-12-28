// The pages around the Sierra answer box, the saved copy and the check against Caltrans' road page.
//   node --test scripts/sierra-pages.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { PAGES, bake, fromFixture } from './bake-sierra.mjs';
import { compare, copies, level, COPY_MAX } from './check-sierra.mjs';
const S = createRequire(import.meta.url)('../assets/sierra-live.js');
const FX = JSON.parse(fs.readFileSync(new URL('./sierra/fixture-2026-12-28.json', import.meta.url)));
const page = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), copy = (x) => JSON.parse(JSON.stringify(x));
const made = (change) => { const fx = copy(FX); if (change) change(fx); const { raw, now, rr } = fromFixture(fx); return { M: S.build(raw, now, rr), now, rr }; };
const i80 = (fx, status) => fx.cc.data.filter((r) => r.cc.location.route === 'I-80' && /Donner|Kingvale|Castle/i.test(r.cc.location.locationName)).forEach((r) => { r.cc.statusData.status = status; });

test('each page takes its saved copy, and a second bake with the same readings changes nothing', () => {
  const { M, rr } = made();
  for (const p of PAGES) {
    const one = bake(page(p.file), p.boxes, M, rr), n = (re) => (one.match(re) || []).length;
    assert.equal(bake(one, p.boxes, M, rr), one, p.file);
    assert.equal(n(/<section class="mc-si"/g), p.boxes.length); assert.equal(n(/sierra-live\.js/g), 1); assert.equal(n(/<noscript><p class="fin">This is a saved copy/g), p.boxes.length);
    assert.equal(n(/<title>/g), 1); assert.equal(n(/<\/html>/g), 1); assert.ok(!one.includes('passnow:start'), p.file);
  }
});
test('nothing in the head, the headings or the FAQ states a live answer that could go stale', () => {
  for (const p of PAGES) {
    const h = page(p.file), rest = h.replace(/<!-- sierra:start -->[\s\S]*?<!-- sierra:end -->/g, '');
    const ld = (h.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g) || []).map((x) => JSON.parse(x.replace(/<[^>]+>/g, ''))); assert.ok(ld.length, p.file);
    assert.doesNotMatch(rest, /Winter Storm Watch|Dec(ember)? (28|29|30|31)|safe to (go|drive|travel)|is open (right now|today)\./i, p.file);
  }
});
test('the storm page is linked from the pass, I-80, chain and ski pages', () => {
  for (const f of ['passes/donner', 'passes/echo-summit', 'passes/mt-rose', 'corridors/i-80', 'chain-laws/california', 'chains-required-explained', 'what-do-r1-r2-r3-chain-controls-mean-on-i-80', 'driving-conditions-i-80-christmas-2026', 'ski/boreal', 'ski/sugar-bowl', 'ski/palisades-tahoe', 'ski/northstar', 'ski/heavenly', 'ski/kirkwood', 'ski/sierra-at-tahoe']) assert.ok(page(`${f}/index.html`).includes('href="/is-i-80-open-donner-pass/"'), f);
  assert.ok(page('sitemap.xml').includes('https://milecheckapp.com/is-i-80-open-donner-pass/'));
});
test('Caltrans words to a level', () => {
  assert.equal(level('Chains are required on all vehicles except 4-wheel-drive vehicles with snow tires on all 4 wheels'), 'R-2');
  assert.equal(level('Chains are required on all vehicles except passenger vehicles and light trucks with snow tires'), 'R-1');
  assert.equal(level('Chains are required on all vehicles, no exceptions'), 'R-3'); assert.equal(level('1-way controlled traffic'), '');
});
test('agrees with Caltrans on Dec 28', () => { const { M, now } = made(); assert.deepEqual(compare(M, now), { wrong: [], warn: [] }); });
test('goes red when we show chains and Caltrans lists none, or the other way round', () => {
  let x = made((fx) => i80(fx, 'R-2')); assert.match(compare(x.M, x.now).wrong.join(), /I-80: we say R-2/);
  x = made(); x.M.donner.rr = { ...x.M.donner.rr, chains: ['Chains are required on all vehicles except 4-wheel-drive vehicles with snow tires'] }; assert.match(compare(x.M, x.now).wrong.join(), /we say no chains/);
  x = made((fx) => i80(fx, 'R-1')); x.M.donner.rr = { ...x.M.donner.rr, chains: ['Chains are required on all vehicles except 4-wheel-drive vehicles with snow tires'] }; assert.match(compare(x.M, x.now).wrong.join(), /we say R-1 at most/);
});
test('a level that changed minutes ago is given time to reach the road page', () => {
  const x = made((fx) => i80(fx, 'R-2')); x.M.donner.chain.pts.filter((p) => p.code === 'R-2').forEach((p) => { p.since = x.now - 10 * 60e3; }); assert.deepEqual(compare(x.M, x.now).wrong, []);
});
test('a source that fails is a warning, not a false alarm', () => { const x = made((fx) => { fx.cc = null; }); const r = compare(x.M, x.now); assert.deepEqual(r.wrong, []); assert.equal(r.warn.length, 2); });
test('an old saved copy goes red', () => {
  const now = Date.parse(FX.now), html = (age) => () => `<section class="mc-si" data-read="${new Date(now - age).toISOString()}">`;
  assert.equal(copies(now, html(COPY_MAX - 1)).length, 0); assert.equal(copies(now, html(COPY_MAX + 1)).length, PAGES.length); assert.equal(copies(now, () => '<section class="mc-si" data-read="">').length, PAGES.length);
});

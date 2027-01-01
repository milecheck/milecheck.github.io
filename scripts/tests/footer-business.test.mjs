import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { LINKS, BLOCK, patch } from '../add-footer-business.mjs';
const PAGES = ['index.html', 'blog/index.html', 'partners/index.html', 'road-conditions/washington/index.html', 'blog/ship-your-car-or-rent-turo-or-drive.html'];
test('every footer has one business list and a second run changes nothing', () => {
  for (const p of PAGES) {
    const s = readFileSync(p, 'utf8'), foot = s.slice(s.indexOf('<footer class="site-footer">'));
    assert.equal(foot.split(BLOCK).length, 2, p);
    assert.doesNotMatch(foot, />(For partners|B2B Opportunities|Developer API)</, p);
    assert.equal(patch(s), s, p);
  }
});
test('each link goes to a different page that exists', () => {
  assert.equal(new Set(LINKS.map((l) => l[0])).size, LINKS.length);
  for (const [h] of LINKS) if (h.startsWith('/')) assert.ok(existsSync('.' + h + (h.endsWith('/') ? 'index.html' : '')), h);
});

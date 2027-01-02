import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { DRIVERS, BUSINESS, HELP, patch } from '../add-footer.mjs';
const foot = (p) => { const s = readFileSync(p, 'utf8'); return s.slice(s.indexOf('<footer class="site-footer">'), s.indexOf('</footer>', s.indexOf('<footer class="site-footer">'))); };
const PAGES = ['index.html', 'partners/index.html', 'sponsor/index.html', 'blog/index.html', 'road-conditions/washington/index.html', 'mountains/rainier/index.html'];
test('the footer has three groups, the safety line, and a second run changes nothing', () => {
  for (const p of PAGES) {
    const f = foot(p), s = readFileSync(p, 'utf8');
    assert.deepEqual([...f.matchAll(/<summary class="footer-label">([^<]+)/g)].map((m) => m[1]), ['Drivers', 'Businesses', 'Help and legal'], p);
    assert.match(f, /footer-safety/, p); assert.match(f, /Do Not Sell or Share My Information/, p);
    assert.doesNotMatch(f, /API|\bfree\b/i, p);
    assert.equal(patch(s, p), s, p);
  }
  assert.match(foot('partners/index.html'), /Mile marker positions are approximate/);
  assert.match(foot('index.html'), /As an Amazon Associate I earn/);
});
test('no script puts the old API link back in the footer', () => assert.doesNotMatch(readFileSync('assets/site-nav.js', 'utf8'), /API and data/));
test('every footer link goes to a page that exists', () => {
  for (const [h] of [...DRIVERS, ...BUSINESS, ...HELP]) if (h.startsWith('/')) assert.ok(existsSync('.' + h + (h.endsWith('/') ? 'index.html' : '')), h);
});

// The app row sits right under the title on two busy pages, and the support note never opens by itself.
// Run: node --test scripts/tests/app-row-top.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
for (const f of ['passes/grapevine/index.html', 'cameras/virginia/index.html']) test(`${f}: one app row, right under the title`, () => {
  const s = fs.readFileSync(f, 'utf8');
  assert.equal(s.split('class="mc-app-block"').length, 2); assert.doesNotMatch(s, /class="co-app"/);
  assert.match(s, /<\/h1><!-- app-block:start -->/); assert.doesNotMatch(s.match(/app-block:start[\s\S]*?app-block:end/)[0], /free/i);
});
test('a closure goes above the app row', () => assert.match(fs.readFileSync('passes/grapevine/index.html', 'utf8'), /:has\(>\.mc-gv\.closed\)>\.mc-gv\{order:1/));
test('the support note opens only on a tap', () => {
  const s = fs.readFileSync('assets/support-card.js', 'utf8'), found = s.slice(s.indexOf("'mc:found'"), s.indexOf('addCorners();\n  }\n  if (showThanks)'));
  assert.ok(found.length > 100); assert.doesNotMatch(found, /openSupport/);
});

// The search box map-kit.js adds to every map used to be laid over whatever the page had already
// put along the top of its map: "Cameras near me" on phones (Leah's report, Dec 28 2026) and the
// status line on the road conditions pages at every size. These tests pin the rule that fixes it.
//   node --test scripts/tests/map-top-stack.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const SITE = path.resolve(__dirname, '../..');
const kit = fs.readFileSync(path.join(SITE, 'assets/map-kit.js'), 'utf8');

const m = kit.match(/\/\/ stack:start([\s\S]*?)\/\/ stack:end/);
assert.ok(m, 'map-kit.js has the stack block');
const { TOP_ITEMS, stackBelow } = new Function(m[1] + '\nreturn { TOP_ITEMS: TOP_ITEMS, stackBelow: stackBelow };')();
const box = (left, top, right, bottom) => ({ left, top, right, bottom });
const hits = (a, b) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

// Sizes measured on the live layout: search box 58 to (width - 10), at most 360 wide, 10 to 50.
for (const width of [278, 333, 351, 398]) {
  test(`phone map ${width} wide: the near-me button clears the search box`, () => {
    const search = box(58, 10, Math.min(418, width - 10), 50);
    const btn = box(width - 154, 12, width - 12, 56);
    assert.ok(hits(search, btn), 'they collide before the rule runs');
    const top = stackBelow(btn, [search]);
    assert.ok(!hits(search, { ...btn, top, bottom: top + 44 }));
  });
}
test('a wide map keeps the button where the page put it', () => {
  assert.equal(stackBelow(box(639, 12, 786, 56), [box(58, 10, 418, 50)]), 12);
});
test('two things that both move do not land on each other', () => {
  const search = box(58, 10, 341, 50), status = box(12, 12, 244, 68), btn = box(200, 12, 339, 56);
  const s = stackBelow(status, [search]);
  const placed = { ...status, top: s, bottom: s + 56 };
  const b = stackBelow(btn, [search, placed]);
  const pb = { ...btn, top: b, bottom: b + 44 };
  assert.ok(!hits(search, placed) && !hits(search, pb) && !hits(placed, pb));
});
test('every status line or button a page pins to the top of its map is on the list', () => {
  const missed = new Set();
  const skip = /card|\bcx\b|close|sw::|li::|#t|loading|primary-nav|^\.x$/i; // cards open over the map; the rest are not on a map
  const walk = (d) => {
    for (const n of fs.readdirSync(d)) {
      if (n.startsWith('.') || ['node_modules', 'scripts', 'maptest', 'design-options'].includes(n)) continue;
      const f = path.join(d, n);
      if (fs.statSync(f).isDirectory()) { walk(f); continue; }
      if (!n.endsWith('.html')) continue;
      const s = fs.readFileSync(f, 'utf8');
      if (!s.includes('/assets/map-kit.js')) continue;
      for (const r of s.matchAll(/([.#][\w-]+)[^{}\n]{0,60}\{([^}]*position:absolute[^}]*)\}/g)) {
        const top = r[2].match(/(?:^|;)top:(\d+)px/);
        if (!top || +top[1] > 58 || !/z-index:800/.test(r[2]) || skip.test(r[0].split('{')[0])) continue;
        if (!TOP_ITEMS.split(',').some((x) => x.split(':')[0] === r[1])) missed.add(r[1] + ' in ' + path.relative(SITE, f));
      }
    }
  };
  walk(SITE);
  assert.deepEqual([...missed], []);
});

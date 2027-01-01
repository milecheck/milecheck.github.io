// Temperature, Wind and Warnings on the site maps (assets/map-weather.js), same rules as the app.
//   node --test scripts/tests/map-weather.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const W = require('../../assets/map-weather.js');
const H = 3600e3, now = 1000 * H + 5000, hours = [999 * H, 1000 * H, 1001 * H];
const D = (places, made = now) => ({ hours, made, places });
const seattle = { n: 'Seattle', lat: 47.6, lon: -122.3, t: [40, 41, 42] };
test('the label is for this hour', () => assert.equal(W.layout(D([seattle]), 't', 7, now, 36)[0].v, 41));
test('numbers over 6 hours old are never shown', () => assert.equal(W.layout(D([seattle], now - 7 * H), 't', 7, now, 36).length, 0));
test('no hour that matches means no label', () => assert.equal(W.layout(D([seattle]), 't', 7, now + 9 * H, 36).length, 0));
test('a missing number is skipped, never drawn as 0', () => assert.equal(W.layout(D([{ ...seattle, t: [40, null, 42] }]), 't', 7, now, 36).length, 0));
test('two places on top of each other: the first in the list wins', () => {
  const r = W.layout(D([seattle, { ...seattle, n: 'Bellevue', lon: -122.2 }]), 't', 6, now, 36);
  assert.deepEqual(r.map((x) => x.full), ['Seattle']);
});
test('32 is freezing blue, 33 is not', () => { assert.equal(W.tempColors(32)[0], '#1D5FA8'); assert.notEqual(W.tempColors(33)[0], '#1D5FA8'); });
const ring = [[-120, 39], [-119, 39], [-119, 40], [-120, 39]];
const F = (prod_type, sig, ends, rings = [ring]) => ({ attributes: { prod_type, sig, ends }, geometry: { rings } });
const later = new Date(now + H).toISOString(), past = new Date(now - H).toISOString();
test('two notices over one area are one shape, the warning first', () => {
  const s = W.shapes([F('Wind Advisory', 'Y', later), F('Blizzard Warning', 'W', later)], now);
  assert.equal(s.length, 1);
  assert.deepEqual(s[0].all.map((r) => r.prod_type), ['Blizzard Warning', 'Wind Advisory']);
});
test('ended, marine and beach notices are left out', () =>
  assert.equal(W.shapes([F('Wind Advisory', 'Y', past), F('High Surf Warning', 'W', later), F('Gale Warning', 'W', later)], now).length, 0));
test('coordinates are flipped to lat, lon', () => assert.deepEqual(W.shapes([F('Ice Storm Warning', 'W', later)], now)[0].rings[0][0], [39, -120]));
test('a tap in a hole is outside the area', () => {
  const sq = (a, b) => [[a, a], [a, b], [b, b], [b, a], [a, a]], area = [sq(0, 10), sq(4, 6)];
  assert.equal(W.inside(area, 2, 2), true); assert.equal(W.inside(area, 5, 5), false); assert.equal(W.inside(area, 12, 2), false);
});

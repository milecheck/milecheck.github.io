// Every state in the camera page's "Choose a state" menu must be one the map can fly to and load.
// Idaho and Illinois were in the menu with no map box, so picking them did nothing (found Dec 29 2026).
//   node --test scripts/tests/camera-state-menu.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const page = readFileSync(new URL('../../cameras/index.html', import.meta.url), 'utf8');
const menu = [...page.match(/<select id="stateSel">[\s\S]*?<\/select>/)[0].matchAll(/<option value="([A-Z]{2})">/g)].map((m) => m[1]);
const SB = JSON.parse(page.match(/^const SB=(\{.*\});$/m)[1]);

test('every state in the menu has a map box', () => {
  assert.ok(menu.length > 20);
  assert.deepEqual(menu.filter((c) => !SB[c]), []);
});
test('every map box is south, west, north, east', () => {
  for (const [c, [s, w, n, e]] of Object.entries(SB)) assert.ok(s < n && w < e && s > 18 && n < 72 && w > -171 && e < -52, c);
});

// A wide state (California, Oregon, New York) only fits a phone map below zoom 6. Cameras loaded at 6 and up,
// so picking one left "Pick a state" on screen with no cameras (found Dec 29 2026).
const src = page.match(/function picked\(\)[\s\S]*?\nfunction statesInView\(\)\{[\s\S]*?return out;\n?\}/)[0];
const view = (zoom, [s, w, n, e], pick) => new Function('map', 'SB', 'PICK', src + ';return {picked:picked(),load:statesInView()};')(
  { getZoom: () => zoom, getBounds: () => ({ getSouth: () => s, getWest: () => w, getNorth: () => n, getEast: () => e }) }, SB, pick);
const US = [20, -130, 52, -65], EAST = [25, -90, 45, -70];
test('a picked state loads even when it only fits when zoomed out', () => {
  assert.deepEqual(view(5, US, 'CA'), { picked: 'CA', load: ['CA'] });
});
test('zoomed out with nothing picked loads nothing', () => assert.deepEqual(view(5, US, ''), { picked: '', load: [] }));
test('a picked state that is off the map no longer counts', () => assert.deepEqual(view(5, EAST, 'CA'), { picked: '', load: [] }));

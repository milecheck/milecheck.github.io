// node --test scripts/pass-answer.test.mjs — checks for assets/pass-answer.js, assets/passnow-live.js and scripts/bake-pass-status.mjs.
// The road report wording is WSDOT's own, copied from the feed on 2026-12-23.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const PA = require('../assets/pass-answer.js');
const RT = require('../assets/road-today.js');
const live = fs.readFileSync(new URL('../assets/passnow-live.js', import.meta.url), 'utf8');

const STEVENS = 'Compact snow and ice. \nAdvance Notice: Avalanche control is planned for US 2 Stevens Pass on Thursday, December 24 at 4:00 AM. Eastbound traffic will be stopped at milepost 59 at Scenic and westbound traffic will be stopped at milepost 64 at the Summit of Stevens Pass. Avalanche control work generally takes from 30 minutes to 2 hours to complete. WSDOT will provide an update should an extended closure become necessary. ';
const CHINOOK = 'SR 410 Chinook Pass is closed for the season due to adverse conditions and avalanche risk. Eastbound closure is at milepost 57, Crystal Mountain Boulevard, 12 miles west of the summit. Westbound closure is at milepost 74.5, Morse Creek, 5 miles east of the summit.';

test('closed now', () => {
  for (const t of [CHINOOK, 'SR 123 Cayuse Pass is closed for the season.', 'Closed for the season', 'Pass Closed', 'Road closed', 'I-90 closed due to possible slide', 'US 2 closed both directions for avalanche control. Expected to reopen at 7 AM.',
    'SR 20 will remain closed until spring', 'Closed for avalanche control, will reopen at noon', 'US 2 is currently closed between Scenic and the summit.', 'Snow and ice.\nEastbound closure at milepost 47', 'Pass is temporarily closed. WSDOT will provide an update when it has reopened.',
    'SR 20 North Cascades Highway is closed for the winter from the Ross Dam trailhead at milepost 134 to Silver Star Gate at milepost 171']) assert.equal(PA.closedNow(t), true, t);
});
test('not closed now', () => {
  for (const t of [STEVENS, 'Bare and dry', '', null, 'No closures', 'No road closures reported', 'The pass has reopened after an earlier closure.', 'US 2 will be closed Thursday from 4 AM to 6 AM.', 'Be prepared for possible closure.', 'A closure is planned for Friday.',
    'If the pass is closed, use US 12.', 'Travelers should expect a closure overnight.', 'The road is not closed.']) assert.equal(PA.closedNow(t), false, String(t));
});
test('the planned stop is shown whole, with its day and time', () => {
  assert.equal(PA.notice(STEVENS), 'Avalanche control is planned for US 2 Stevens Pass on Thursday, December 24 at 4:00 AM. Eastbound traffic will be stopped at milepost 59 at Scenic and westbound traffic will be stopped at milepost 64 at the Summit of Stevens Pass.');
  assert.equal(PA.notice('Bare and dry'), '');
  assert.equal(PA.notice(CHINOOK), '');
});
test('road-today uses the same rule', () => {
  assert.equal(RT.classify(STEVENS).k, 'ice');
  assert.equal(RT.classify(CHINOOK).k, 'closed');
  assert.equal(RT.classify('Snow', 'Closed for the season').k, 'closed');
});
test('own road', () => {
  const at = (r, text = '', loc = {}) => ({ headline: text, description: text, location: { 'route-id': r, ...loc } });
  const I90 = { route: 'I-90' };
  assert.equal(PA.onRoad(I90, 'Lookout Pass', at('Thompson Pass Rd', 'Road closed near Bear Creek Rd')), false);
  assert.equal(PA.onRoad(I90, 'Lookout Pass', at('Thompson Pass Rd', 'I-90 closed at Thompson Falls')), true);
  assert.equal(PA.onRoad(I90, 'Lookout Pass', at('Lookout Pass Rd')), true);
  assert.equal(PA.onRoad(I90, 'Lookout Pass', at('')), true);
  assert.equal(PA.onRoad(I90, 'Snoqualmie Pass', at('090')), true);
  assert.equal(PA.onRoad(I90, 'Snoqualmie Pass', at('SR 906')), false);
  assert.equal(PA.onRoad({ route: 'I-84' }, 'Cabbage Hill on I-84', at('BLUE MOUNTAIN HWY')), true); // ODOT's name for I-84
  assert.equal(PA.onRoad({ route: 'BC-5', only: ['BC-5'] }, 'x', at('BC-3')), false);
  const crystal = { route: 'SR 410', maxMile: 57 }, sm = (a, b) => ({ 'start-location': { 'start-mile-marker': a }, 'end-location': { 'end-mile-marker': b } });
  assert.equal(PA.onRoad(crystal, 'Crystal Mountain', at('SR 410', '', sm('74.5', '57'))), false);
  assert.equal(PA.onRoad(crystal, 'Crystal Mountain', at('SR 410', '', sm('57', '74.5'))), false);
  assert.equal(PA.onRoad(crystal, 'Crystal Mountain', at('SR 410', '', sm('49', '57'))), true);
  assert.equal(PA.onRoad(crystal, 'Crystal Mountain', at('SR 410', '', sm('', '')) ), true);
  assert.equal(PA.onRoad(crystal, 'Crystal Mountain', at('SR 123')), false);
});
test('feed states', () => {
  const rows = [{}];
  assert.ok(PA.usable('incidents', { source_status: 'live', 'incident-reports': [] }));
  assert.ok(PA.usable('incidents', { source_status: 'partial', 'incident-reports': rows }));
  assert.equal(PA.usable('incidents', { source_status: 'partial', 'incident-reports': [] }), null);
  assert.equal(PA.usable('incidents', { source_status: 'failed', 'incident-reports': rows }), null);
  assert.equal(PA.usable('incidents', { source_status: 'unsupported', 'incident-reports': [] }), null);
  assert.equal(PA.usable('conditions', { source_status: 'unsupported', supported: false }).none, true);
  assert.equal(PA.usable('conditions', null), null);
});

// Runs the real browser file against a page block and made-up feeds, and returns the answer it writes.
async function answer(P, q, dot, feeds) {
  const box = { innerHTML: '', querySelector: () => null, querySelectorAll: () => [] };
  const attrs = { 'data-pass': JSON.stringify(P), 'data-q': q, 'data-dot': dot, 'data-url': '#', 'data-read': new Date(Date.now() - 4 * 3600e3).toISOString() };
  const sec = { getAttribute: (k) => attrs[k] ?? null, setAttribute: (k, v) => { attrs[k] = v; }, querySelector: (s) => (s === '.mc-pa' ? box : null), querySelectorAll: () => [], _mcTick: 1 };
  const win = { MCPassAnswer: PA };
  const ctx = vm.createContext({ window: win, document: { readyState: 'complete', querySelectorAll: () => [sec] }, setTimeout: () => 0, clearTimeout: () => {}, console, URL,
    fetch: async (u) => { const x = new URL(u), k = x.pathname.slice(1) + ':' + x.searchParams.get('state'); return { ok: !!feeds[k], json: async () => feeds[k] }; } });
  vm.runInContext(live, ctx);
  await new Promise((r) => setImmediate(() => setImmediate(r)));
  return { text: box.innerHTML.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), state: (box.innerHTML.match(/data-state="(\w+)"/) || [])[1], live: attrs['data-live'] };
}
const now = () => new Date().toISOString();
const report = (name, lat, lon, surface, r1, when = now()) => ({ 'location-name': name, latitude: lat, longitude: lon, 'road-surface-condition': surface, 'weather-condition': '', 'restriction-one': r1, 'restriction-two': r1, 'date-updated': when });
const closure = (route, lat, lon, a, b, text) => ({ 'event-type-id': 'CL', headline: text, description: text, 'last-updated': now(), location: { 'route-id': route, 'start-location': { 'start-lat': lat, 'start-long': lon, 'start-mile-marker': a }, 'end-location': { 'end-mile-marker': b } } });
const cond = (...r) => ({ source_status: 'live', 'road-weather-reports': r }), inc = (...r) => ({ source_status: 'live', 'incident-reports': r });
const ST = { states: ['WA'], lat: 47.7462, lon: -121.089, radiusKm: 30, route: 'US-2', only: null };

test('Stevens Pass: planned avalanche stop is not a closure, and still shows', async () => {
  const a = await answer(ST, 'Stevens Pass', 'WSDOT', { 'conditions:WA': cond(report('Stevens Pass US 2', 47.7462, -121.089, STEVENS, 'Traction Tires Advised')), 'incidents:WA': inc() });
  assert.equal(a.state, 'open'); assert.match(a.text, /No closures listed\./); assert.match(a.text, /Planned: Avalanche control is planned for US 2 Stevens Pass on Thursday, December 24 at 4:00 AM\./);
  assert.match(a.text, /compact snow and ice/); assert.doesNotMatch(a.text, /advance notice/i);
});
test('Stevens Pass: a real closure still shows, from the road report or from an alert', async () => {
  const a = await answer(ST, 'Stevens Pass', 'WSDOT', { 'conditions:WA': cond(report('Stevens Pass US 2', 47.7462, -121.089, 'US 2 Stevens Pass is closed in both directions for avalanche control.', 'Pass Closed')), 'incidents:WA': inc() });
  assert.equal(a.state, 'closed');
  const b = await answer(ST, 'Stevens Pass', 'WSDOT', { 'conditions:WA': cond(report('Stevens Pass US 2', 47.7462, -121.089, STEVENS, 'x')), 'incidents:WA': inc(closure('US 2', 47.71, -121.15, '59', '64', 'US 2 closed at Scenic')) });
  assert.equal(b.state, 'closed'); assert.match(b.text, /on US 2 near mile 59/);
});
test('Crystal Mountain: the Chinook Pass winter closure past the turnoff does not count, a closure before it does', async () => {
  // Read the rule from the job that writes the page. The page's own copy is refreshed by that job, which runs after this test.
  const src = fs.readFileSync(new URL('./bake-pass-status.mjs', import.meta.url), 'utf8');
  const P = new Function(`return (${src.match(/const MANUAL = (\{.*\});/)[1]})`)()['crystal-mountain'];
  const c = cond(report('Chinook Pass SR 410', 46.87, -121.52, CHINOOK, 'Closed for the season', '2026-12-05T18:00:00Z'), report('Cayuse Pass SR 123', 46.87, -121.54, 'SR 123 Cayuse Pass is closed for the season.', 'Closed for the season'));
  const season = closure('SR 410', 46.87, -121.45, '74.5', '57', 'SR 410 Chinook Pass closed for the season');
  assert.equal((await answer(P, 'the road to Crystal Mountain (SR 410)', 'WSDOT', { 'conditions:WA': c, 'incidents:WA': inc(season) })).state, 'open');
  assert.equal((await answer(P, 'the road to Crystal Mountain (SR 410)', 'WSDOT', { 'conditions:WA': c, 'incidents:WA': inc(season, closure('SR 410', 47.0, -121.55, '51', '52', 'SR 410 closed by a slide')) })).state, 'closed');
});
test('Donner Pass: no California road report feed, and a partial alert read, still gives an answer', async () => {
  const P = { states: ['CA'], lat: 39.3126, lon: -120.3269, radiusKm: 30, route: 'I-80', only: null };
  const none = { source_status: 'unsupported', supported: false, 'road-weather-reports': [] };
  const a = await answer(P, 'Donner Pass', 'Caltrans', { 'conditions:CA': none, 'incidents:CA': { source_status: 'partial', 'incident-reports': [closure('SR-89', 39.33, -120.2, '1', '2', 'closed')] } });
  assert.equal(a.live, '1'); assert.equal(a.state, 'open');
  const b = await answer(P, 'Donner Pass', 'Caltrans', { 'conditions:CA': none, 'incidents:CA': { source_status: 'failed', 'incident-reports': [] } });
  assert.equal(b.live, undefined);
});

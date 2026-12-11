// node --test scripts/road-today.test.mjs — checks for assets/road-today.js (the "Road conditions today" pages).
// Sample payloads are shaped like the MileCheck Worker's /conditions, /incidents and /cameras answers.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const RT = require('../assets/road-today.js');
const CFG = JSON.parse(fs.readFileSync(new URL('../data/road-today.json', import.meta.url), 'utf8'));
const hwy = (st, slug) => CFG.highways.find((h) => h.state === st && h.slug === slug);
const NOW = Date.parse('2026-12-10T18:30:00Z');
const ago = (h) => new Date(NOW - h * 3600e3).toISOString();
const rep = (name, lat, lon, surface, extra = {}) => ({ 'location-name': name, latitude: lat, longitude: lon, 'road-surface-condition': surface, 'weather-condition': 'Cloudy', 'air-temperature': 34, 'date-updated': ago(1), ...extra });
const inc = (type, route, lat, lon, text, extra = {}) => ({ 'event-type-id': type, headline: text, description: text, 'start-time': ago(3), location: { 'route-id': route, direction: 'EB', 'start-location': { 'start-lat': lat, 'start-long': lon, 'start-mile-marker': extra.mp ?? '0' } }, ...extra });

const OR = {
  conditions: { 'road-weather-reports': [
    rep('MEACHAM EB', 45.51, -118.42, 'Spots of ice'),
    rep('CABBAGE HILL WB', 45.615, -118.6, 'Bare/Dry'),
    rep('PENDLETON - MILTON FREEWATER', 45.8, -118.39, 'Black ice'),        // OR 11, off I-84: must not land on I-84
    rep('LADD CANYON', 45.2, -117.99, 'Snow', { 'date-updated': ago(60) }), // too old: dropped
    rep('SANTIAM PASS SMT', 44.42, -121.86, 'Bare/Dry', { 'restriction-one': 'Carry chains or traction tires' }),
  ] },
  incidents: { 'incident-reports': [
    inc('CL', 'I-84', 45.43, -118.39, 'I-84 EB closed at Deadman Pass due to crash', { mp: '0' }),
    inc('RW', 'I-84', 45.03, -117.92, 'Shoulder work'),
    inc('CL', 'I-84', 45.03, -117.92, 'Old closure', { 'end-time': ago(30) }),        // ended
    inc('CL', 'I-84', 45.03, -117.92, 'Planned closure', { 'start-time': new Date(NOW + 86400e3).toISOString() }), // future
    inc('AC', 'BLUE MOUNTAIN HWY', 45.6, -118.53, 'Crash on I-84 near Emigrant Hill'), // route-id is a name
  ] },
  cameras: { cameras: [
    { route: 'I-84', title: 'I-84 at Meacham', lat: 45.51, lon: -118.42, imageUrl: 'https://tripcheck.com/a.jpg' },
    { route: 'OR-11', title: 'OR 11 at Athena', lat: 45.81, lon: -118.49, imageUrl: 'https://tripcheck.com/b.jpg' },
    { route: 'I-84', title: 'No https', lat: 45.51, lon: -118.42, imageUrl: 'http://x/c.jpg' },
  ] },
  posts: [{ lat: 45.51, lon: -118.42, mile: 234, route: 'I-84' }, { lat: 45.8, lon: -118.39, mile: 12, route: 'OR-11' }],
};
const WA = { conditions: { 'road-weather-reports': [
  rep('Snoqualmie Pass I-90', 47.425, -121.413, 'Bare and dry', { 'restriction-one': 'No restrictions' }),
  rep('Chinook Pass SR 410', 46.87, -121.52, 'Closed for the season'),
] }, incidents: { 'incident-reports': [] }, cameras: null, posts: null };
const feeds = { OR, WA };

test('route keys', () => {
  assert.ok(RT.sameRoute('I-84', 'IS84'));
  assert.ok(RT.sameRoute('I-90', '090'));
  assert.ok(!RT.sameRoute('I-84', 'US-84'));
  assert.ok(!RT.sameRoute('US-20', 'US-26'));
});

test('surface words', () => {
  assert.equal(RT.classify('Spots of ice').k, 'ice');
  assert.equal(RT.classify('Black ice').label, 'Black ice');
  assert.equal(RT.classify('Snow and slush').k, 'snow');
  assert.equal(RT.classify('Bare and wet').k, 'wet');
  assert.equal(RT.classify('Bare/Dry').k, 'dry');
  assert.equal(RT.classify('').k, 'none');
  assert.equal(RT.classify('Closed for the season').k, 'closed');
});

test('I-84 Oregon: spots, alerts, cameras land on the right stretch', () => {
  const m = RT.build(hwy('OR', 'i-84'), feeds, NOW);
  const pl = m.segs.find((s) => /Pendleton to La Grande/.test(s.name));
  const names = m.segs.flatMap((s) => s.spots.map((x) => x.name));
  assert.deepEqual(pl.spots.map((x) => x.name), ['Cabbage Hill WB', 'Meacham EB']);
  assert.equal(pl.worst, 'ice');
  assert.equal(pl.spots[1].mp, 234);
  assert.ok(!names.some((n) => /Milton/.test(n)), 'OR 11 station kept off I-84');
  assert.ok(!names.some((n) => /Ladd/.test(n)), 'old report dropped');
  assert.equal(pl.closures.length, 1);
  assert.equal(pl.closures[0].mile, null, 'milepost "0" means no milepost');
  assert.equal(pl.crashes, 1, 'alert with a highway name as route-id still counts when the text names I-84');
  const lb = m.segs.find((s) => /La Grande to Baker/.test(s.name));
  assert.equal(lb.closures.length, 0, 'ended and future closures left out');
  assert.equal(lb.work, 1);
  assert.deepEqual(pl.cams.map((c) => c.title), ['I-84 at Meacham']);
});

test('answer words never call a road open or safe', () => {
  const st = CFG.states.OR;
  const m = RT.build(hwy('OR', 'i-84'), feeds, NOW);
  const a = RT.answer(m, st);
  assert.match(a, /ice/i);
  assert.match(a, /clos/i);
  const all = a + RT.qaHtml(RT.qa(m, st)) + RT.highwayHtml(m, st);
  assert.ok(!/\bis open\b|\bsafe\b|\bclear\b/i.test(all.replace(/not a promise the road is open/gi, '')), all);
});

test('US 20 chains restriction shows', () => {
  const m = RT.build(hwy('OR', 'us-20'), feeds, NOW);
  const sp = m.segs.find((s) => /Santiam Pass/.test(s.name)).spots[0];
  assert.equal(sp.name, 'Santiam Pass Summit');
  assert.ok(sp.restr.some((r) => /chains/i.test(r)));
  assert.match(RT.qaHtml(RT.qa(m, CFG.states.OR)), /chain/i);
});

test('WA: pass report on I-90; season closure on SR 410 not pulled onto I-90', () => {
  const m = RT.build(hwy('WA', 'i-90'), feeds, NOW);
  const sp = m.segs.flatMap((s) => s.spots);
  assert.deepEqual(sp.map((x) => x.name), ['Snoqualmie Pass I-90']);
  assert.equal(sp[0].restr.length, 0, '"No restrictions" is not a restriction');
  assert.equal(m.got.cameras, false);
});

test('failed feeds: nothing got, page answer says so', () => {
  const m = RT.build(hwy('WA', 'us-195'), { WA: {} }, NOW);
  assert.deepEqual(m.got, { conditions: false, incidents: false, cameras: false });
});

test('state list renders every highway with a link', () => {
  const st = CFG.states.OR, hs = CFG.highways.filter((h) => h.state === 'OR');
  const html = RT.stateHtml(hs.map((h) => RT.build(h, feeds, NOW)), st, '/road-conditions/oregon/');
  for (const h of hs) assert.ok(html.includes(`/road-conditions/oregon/${h.slug}/`), h.slug);
  assert.ok(!/<script/i.test(html));
});

test('feed text is escaped', () => {
  const evil = { OR: { conditions: { 'road-weather-reports': [rep('MEACHAM <img src=x onerror=alert(1)>', 45.51, -118.42, 'Ice <b>x</b>')] } } };
  const html = RT.highwayHtml(RT.build(hwy('OR', 'i-84'), evil, NOW), CFG.states.OR);
  assert.ok(!/<img src=x/i.test(html));
});

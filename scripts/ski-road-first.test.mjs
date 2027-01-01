// A ski page lists the road to the ski area first, and drops nothing. Runs the code that is in the pages themselves.
// The June Mountain and Mammoth rows are ones the live pages showed on Dec 31, 2026, about 5:05 PM PT. Their details text is
// partly a stand-in, and the coordinates are only good enough to put each row in range. The other records are made up.
// Run: node --test scripts/ski-road-first.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { wayOf } = createRequire(import.meta.url)('./lib/ski-road-first.cjs');
const SLUGS = fs.readdirSync(path.join(ROOT, 'ski')).filter((s) => fs.existsSync(path.join(ROOT, 'ski', s, 'index.html')));
const read = (slug) => fs.readFileSync(path.join(ROOT, 'ski', slug, 'index.html'), 'utf8');

// Runs the page's own loadAlerts() on a feed answer and returns the list's HTML. Map drawing is left out.
export async function listHtml(html, records) {
  const a = html.indexOf('\nvar RES={'), b = html.indexOf('\nfunction loadPlows()');
  const src = html.slice(a, b), fn = (from, to) => src.slice(src.indexOf(from), src.indexOf(to, src.indexOf(from)));
  const ul = { innerHTML: '', style: {}, querySelectorAll: () => [], parentNode: { insertBefore() {} } };
  const el = { alertList: ul, alertCap: { style: {} } };
  const code = [fn('\nvar RES=', '\nvar KEYS='), '\nvar KEYS=keysOf(RES),ALERTS=[],alertErr=null,MKR=KM?"km":"MP";',
    src.match(/\nfunction esc\(x\).*/)[0], fn('\nfunction clean(', '\nvar COLOR='), src.match(/\nvar LABEL=.*/)?.[0] || '',
    src.match(/\nvar LISTED=.*/)[0], src.slice(src.indexOf('\nfunction loadAlerts()'))].join('\n');
  await new Promise((done, fail) => {
    new Function('fetchJSON', 'draw', 'feedUnavailable', 'document', code + '\nloadAlerts();')(
      () => Promise.resolve({ 'incident-reports': records }), done, () => fail(new Error('the page threw')),
      { getElementById: (id) => el[id] || null, createElement: () => ({ style: {} }) });
  });
  return ul.innerHTML;
}
const rows = (html) => [...html.matchAll(/<li class="sk-row.*?<b>(.*?)<\/b><span class="kd (\w+)/gs)].map((m) => `${m[1]} ${m[2]}`);
const ago = (min) => new Date(Date.now() - min * 60000).toISOString();
export const rec = (route, mp, direction, type, text, min, at, extra = {}) => ({ 'event-type-id': type, headline: text, 'update-time': ago(min),
  location: { 'route-id': route, direction, 'start-location': { 'start-mile-marker': mp, 'start-lat': at[0], 'start-long': at[1] } }, ...extra });
const ICE = 'Snow or ice on the road';
export const JUNE = [
  rec('SR-120', '11.94', 'West', 'CL', 'TIOGA PASS CLOSED', 0, [37.94, -119.2]),
  rec('SR-120', '0.001', 'East', 'CL', 'Roadway is closed.', 3, [37.91, -119.25]),
  rec('SR-120', '18.486', 'East', 'CL', 'Roadway is closed.', 3, [37.89, -118.97]),
  rec('SR-203', '', 'East', 'CL', 'Roadway is closed.', 3, [37.655, -119.06]),
  rec('US-395', '76', 'North', 'CL', 'Inclement Weather Conventional Hwy Roadway is closed.', 3, [38.25, -119.23]),
  rec('US-395', '', '', 'CL', 'Road Closed', 120, [38.2, -119.2]),
  rec('US-395', '13.54', 'North', 'WE', ICE, 0, [37.6, -118.85]), rec('SR-203', '7.05', 'East', 'WE', ICE, 0, [37.645, -119.0]),
  rec('SR-120', '13.4', 'East', 'WE', ICE, 2, [37.95, -119.12]), rec('SR-158', '2.4', 'East', 'WE', ICE, 2, [37.77, -119.1]),
];
export const MAMMOTH = [
  rec('SR-158', '5.97', 'North', 'CL', 'Roadway is closed.', 7, [37.79, -119.12]),
  rec('US-395', '76', 'North', 'CL', 'Inclement Weather Conventional Hwy Roadway is closed.', 7, [38.25, -119.23]),
  ...JUNE.slice(5, 8),
];

test('June Mountain: US-395 comes before Tioga Pass, and every closure stays', async () => {
  const got = rows(await listHtml(read('june-mountain'), JUNE));
  assert.deepEqual(got.slice(0, 2), ['US-395 · MP 76 NB closure', 'US-395 closure']);
  assert.ok(got.indexOf('SR-120 · MP 11.94 WB closure') > got.indexOf('SR-158 · MP 2.4 EB weather'));
  assert.equal(got.length, JUNE.length);
});
test('Mammoth: the June Lake Loop closure goes below the road to Mammoth', async () => {
  const got = rows(await listHtml(read('mammoth-mountain'), MAMMOTH));
  assert.equal(got[0], 'US-395 · MP 76 NB closure');
  assert.equal(got.at(-1), 'SR-158 · MP 5.97 NB closure');
  assert.equal(got.length, MAMMOTH.length);
});
test('a closure on another road stays when more than 30 reports come before it', async () => {
  const many = Array.from({ length: 40 }, (_, i) => rec('US-395', String(20 + i), 'North', 'WE', ICE, i, [37.75, -119.0]));
  const got = rows(await listHtml(read('june-mountain'), [...many, JUNE[0]]));
  assert.equal(got.length, 31);
  assert.equal(got.at(-1), 'SR-120 · MP 11.94 WB closure');
});
test('a scheduled closure still comes after what is happening now', async () => {
  const soon = rec('US-395', '40', 'North', 'CL', 'Roadway is closed.', 1, [37.8, -119.1], { 'start-time': new Date(Date.now() + 864e5).toISOString() });
  const got = rows(await listHtml(read('june-mountain'), [soon, JUNE[0]]));
  assert.deepEqual(got, ['SR-120 · MP 11.94 WB closure', 'US-395 · MP 40 NB closure']);
});
test('a road the page only names in its directions counts as the way there', async () => {
  const at = JSON.parse(read('waterville-valley').match(/^var RES=(\{.*\});$/m)[1]);
  const got = rows(await listHtml(read('waterville-valley'), [rec('NH-175', '5', '', 'CL', 'Closed', 0, [at.lat, at.lon]), rec('NH-49', '5', '', 'CL', 'Closed', 9, [at.lat, at.lon])]));
  assert.deepEqual(got, ['NH-49 · MP 5 closure', 'NH-175 · MP 5 closure']);
});
test('in doubt, a report keeps its place', async () => {
  const noName = rec('', '', '', 'CL', 'Road closed by the lifts', 0, [37.755, -119.075]);
  assert.match(rows(await listHtml(read('june-mountain'), [...JUNE, noName]))[0], /^Closed closure$/);
  assert.deepEqual(wayOf(['Seward Highway'], ''), []);
});
test('every ski page has the order, with its own access roads in it', () => {
  let n = 0;
  for (const slug of SLUGS) {
    const html = read(slug), res = html.match(/^var RES=(\{.*\});$/m);
    if (!res) continue;
    n++;
    const line = html.match(/<p class="sub">(.*?)<\/p>/s)[1];
    assert.deepEqual(JSON.parse(html.match(/^var WAY=(.*);$/m)[1]), wayOf(JSON.parse(res[1]).routes, line), slug);
    assert.ok(html.includes('offWay(a.route)-offWay(b.route)'), slug);
  }
  assert.ok(n >= 283);
});

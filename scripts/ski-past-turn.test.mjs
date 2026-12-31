// The winter closure past the turn to a ski area is not a closure of the road to it, and a real closure on the way up
// still shows. Runs the code that is in the pages themselves. Records are from the DOT feeds on Dec 31, 2026, unless a
// test says it made one up.  Run: node --test scripts/ski-past-turn.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { PAST, PAST_JS, pastHint } = createRequire(import.meta.url)('./lib/ski-past-turn.cjs');
const page = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

// What the ski page would list, using that page's own resort record, matcher and classifier.
function listed(slug, records) {
  const html = page(`ski/${slug}/index.html`);
  const from = html.indexOf('function normKey('), res = html.match(/^var RES=(\{.*\});$/m)[1];
  const match = html.slice(from, html.indexOf('\n', html.indexOf('return inside(A)&&inside(B);});}', from)));
  const cls = html.slice(html.indexOf('function clean(t,n)'), html.indexOf('function icon(k)') > 0 ? html.indexOf('function icon(k)') : undefined);
  const end = cls.search(/\nvar |\nfunction (?:bullets|what|aIcon|draw)\b/);
  const run = new Function('recs', `${match}\n${end > 0 ? cls.slice(0, end) : cls}\nvar RES=${res},KEYS=keysOf(RES);
    return recs.filter(function(r){return !pastTurn(RES.past,r);}).filter(function(r){var L=r.location,s=L['start-location'];return kind(r)==='closure'&&onRoad(RES,KEYS,+s['start-lat'],+s['start-long'],(L['route-id']||'').trim());});`);
  return run(records);
}
const rec = (route, a, b, text, extra = {}) => ({ 'event-type-id': 'CL', headline: text, location: { 'route-id': route,
  'start-location': { 'start-mile-marker': a[0], 'start-lat': a[1], 'start-long': a[2] }, 'end-location': { 'end-mile-marker': b[0], 'end-lat': b[1], 'end-long': b[2] } }, ...extra });

const CHINOOK = rec('SR 410', [74.5, 46.906034238, -121.426880926], [57, 46.986892186, -121.534643131], '', { 'impact-desc': 'SR 410 Chinook Pass is closed for the season due to adverse conditions and avalanche risk. Eastbound closure is at milepost 57 Crystal Mountain Boulevard.' });
const CAYUSE = rec('SR 123', ['', 46.866219822, -121.540326433], [2.5, 46.717421199, -121.577591043], '', { 'event-type-id': 'WE', 'impact-desc': 'Beginning 10 a.m. Wednesday, Nov. 17, State Route 123/Cayuse Pass is closed from State Route 410 to south of Stevens Canyon Road.' });
const wa410 = (a, b, text = 'SR 410 is closed in both directions.') => rec('SR 410', [a, 47.05, -121.59], [b, 47.03, -121.57], text);

test('Crystal from Enumclaw: Chinook and Cayuse winter closures are not on the page', () => {
  assert.equal(listed('crystal-mountain', [CHINOOK, CAYUSE]).length, 0);
});
test('Crystal from Enumclaw: a real closure below the turn still shows', () => {
  assert.equal(listed('crystal-mountain', [CHINOOK, CAYUSE, wa410(51, 52)]).length, 1, 'MP 51 to 52');
  assert.equal(listed('crystal-mountain', [wa410(46, 57)]).length, 1, 'up to the turn');
  assert.equal(listed('crystal-mountain', [wa410(55, 55, 'Both directions of SR 410 are closed near Crystal Mountain.')]).length, 1, 'MP 55');
});
test('Crystal: in doubt, the closure stays', () => {
  assert.equal(listed('crystal-mountain', [wa410(49, 60)]).length, 1, 'covers the turn');
  assert.equal(listed('crystal-mountain', [wa410(60, 49)]).length, 1, 'covers the turn, ends swapped');
  assert.equal(listed('crystal-mountain', [wa410(57, 57)]).length, 1, 'one point at the turn');
  assert.equal(listed('crystal-mountain', [wa410('', '')]).length, 1, 'no mile markers');
  assert.equal(listed('crystal-mountain', [wa410(60, '')]).length, 1, 'only one mile marker');
});

const CA = (route, a, b, why = 'Winter Closure') => rec(route, a, b, 'Caltrans full closure', { description: why + ' Conventional Hwy Roadway is closed.' });
const seasonal = (id, route, name, a, b) => rec(route, ['', ...a], ['', ...b], 'Usually closed in winter: ' + name, { id, description: 'Typical seasonal closure, not a live report.' });
const NOTCH = seasonal('seasonal-vt-smugglers-notch-108', 'VT-108', "Smugglers' Notch (VT-108)", [44.53, -72.785], [44.574, -72.79]);
// slug: [winter closures past the turn], [closures on the way up that must stay (made up, except SR-88)]
const CASES = {
  'mt-baker': [[rec('SR 542', [54.5, 48.863550014, -121.679008516], [57.3, 48.847014898, -121.692720862], 'State Route 542/Road to Artist Point has closed for the season.')], [rec('SR 542', [45, 48.9, -121.8], [48, 48.9, -121.75], 'SR 542 is closed in both directions.')]],
  stowe: [[NOTCH], [rec('VT-108', ['', 44.48, -72.71], ['', 44.52, -72.78], 'VT-108 Stowe: road closed'), rec('VT-108', ['', 44.532, -72.786], ['', 44.532, -72.786], 'VT-108: road closed, crash')]],
  'smugglers-notch': [[NOTCH], [rec('VT-108', ['', 44.64, -72.82], ['', 44.6, -72.79], 'VT-108 Cambridge: road closed')]],
  'red-lodge': [[seasonal('seasonal-mt-beartooth-us212', 'US-212', 'Beartooth Highway (US-212), Red Lodge to Long Lake', [45.0997, -109.372], [44.93, -109.6])], [rec('US-212', [70, 45.2, -109.25], [80, 45.3, -109.2], 'US-212 is closed. All lanes blocked.')]],
  'snowy-range': [[seasonal('seasonal-wy-snowy-range-130', 'WY-130', 'Snowy Range Road (WY-130), Centennial to Ryan Park', [41.311, -106.134], [41.356, -106.506])], [rec('WY-130', [20, 41.31, -106], [33, 41.33, -106.15], 'WY-130 closed due to winter conditions')]],
  'mammoth-mountain': [[CA('SR-203', [0, 37.653956, -119.057845], [0.424, 37.650296, -119.039745])], [CA('SR-203', [1, 37.648, -119.03], [4, 37.648, -118.98], 'Heavy Snow'), CA('SR-203', [0, 37.653956, -119.057845], [4, 37.648, -118.98], 'Heavy Snow')]],
  'june-mountain': [[CA('SR-158', [5.97, 37.767557, -119.122959], [15.51, 37.89008, -119.09637])], [CA('SR-158', [0.5, 37.8, -119.05], [4, 37.77, -119.09], 'Avalanche Control')]],
  'bear-valley': [[CA('SR-4', [3.2, 38.480432, -120.014984], [31.676, 38.660503, -119.726421])], [CA('SR-4', [60, 38.4, -120.15], [3.2, 38.480432, -120.014984], 'Heavy Snow'), CA('SR-88', [51.6, 38.559328, -120.278713], [52.8, 38.566792, -120.265523], 'Heavy Snow')]],
  'dodge-ridge': [[CA('SR-108', [0, 38.327978, -119.637214], [9.803, 38.351047, -119.530231]), CA('SR-108', [37.4, 38.250716, -119.997818], [66.972, 38.327978, -119.637214])], [CA('SR-108', [20, 38.1, -120.15], [30, 38.19, -120.01], 'Heavy Snow'), CA('SR-108', [28, 38.18, -120.02], [40, 38.27, -119.97], 'Heavy Snow')]],
  'sunrise-park': [[rec('SR-273', ['', 34.0002113255007, -109.527267788051], ['', 33.8813480116112, -109.398508784873], 'Road closed on SR-273 Southbound from MP 383 to MP 396. All lanes closed.'), rec('SR-261', ['', 34.039910694738, -109.348059418421], ['', 33.9118050345981, -109.414476508441], 'Road closed on SR-261 Southbound from MP 405 to MP 394. All lanes closed.')], [rec('SR-273', ['', 34.04, -109.6], ['', 34.01, -109.55], 'Road closed on SR-273 Southbound from MP 378 to MP 381. All lanes closed.')]],
  nakiska: [[rec('AB-40', ['', 50.7162896005027, -115.108829782092], ['', 50.7162896005027, -115.108829782092], 'Seasonal Road Closure on HWY-40 Both Directions Near HWY-742. All lanes closed.'), rec('AB-40', ['', 50.38317, -114.65127], ['', 50.38317, -114.65127], 'Seasonal Road Closure on HWY-40 Near HWY-940. All lanes closed.')], [rec('AB-40', ['', 51.0, -115.05], ['', 51.0, -115.05], 'Road Closure on HWY-40. All lanes closed.'), rec('AB-40', ['', 50.7162896005027, -115.108829782092], ['', 50.7162896005027, -115.108829782092], 'Road Closure on HWY-40. All lanes closed.')]],
  'anthony-lakes': [[seasonal('seasonal-or-elkhorn-fr73', 'FR-73', 'Elkhorn Drive (FR 73), Anthony Lakes to Granite', [44.9586, -118.2327], [44.8094, -118.4175])], [rec('OR-237', [2, 45.0, -117.95], [4, 45.03, -117.92], 'OR-237 is closed. All lanes blocked.')]],
};
for (const [slug, [past, onTheWay]] of Object.entries(CASES)) test(`${slug}: past the turn is left out, on the way up stays`, () => {
  assert.deepEqual(listed(slug, past).map((r) => r.headline), []);
  assert.equal(listed(slug, [...past, ...onTheWay]).length, onTheWay.length);
});

test('every page with a rule carries the current rule, code and wording, and no other page has one', () => {
  assert.deepEqual(Object.keys(PAST).sort(), ['crystal-mountain', ...Object.keys(CASES)].sort());
  for (const slug of fs.readdirSync(path.join(ROOT, 'ski'))) {
    const f = `ski/${slug}/index.html`;
    if (!fs.existsSync(path.join(ROOT, f))) continue;
    const html = page(f);
    if (!PAST[slug]) { assert.ok(!html.includes('pastTurn('), f); continue; }
    assert.ok(html.includes(PAST_JS) && html.includes(pastHint(slug)), f);
    assert.ok(html.includes("filter(function(r){return !pastTurn(RES.past,r);});"), f + ' uses the rule on the feed');
    assert.deepEqual(JSON.parse(html.match(/^var RES=(\{.*\});$/m)[1]).past, PAST[slug].rules, f);
  }
});

test('Crystal pass page: the map and count leave out the closure past the turn, and keep everything else', () => {
  const html = page('passes/crystal-mountain/index.html');
  assert.ok(html.includes('ALERTS=a.filter(x=>!pastTurnoff(x));'));
  const fn = (name) => html.match(new RegExp(`function ${name}\\(.*`))[0];
  const past = new Function('liveNow', `${fn('closureKind')}\n${fn('isFullClosure')}\nreturn ${html.match(/const pastTurnoff=(x=>.*?);CAMS=/)[1]}`)(() => true);
  const at = (mp, mpEnd, title = 'SR 410 Chinook Pass is closed for the season due to adverse conditions and avalanche risk.', type = 'CL') => past({ route: 'SR 410', type, title, mp, mpEnd });
  assert.equal(at(74.5, 57), true, 'the Chinook closure');
  assert.equal(at(51, 52), false, 'below the turn');
  assert.equal(at(60, 49), false, 'covers the turn');
  assert.equal(at('', ''), false, 'no mile markers');
  assert.equal(at(57, ''), false, 'one point at the turn');
  assert.equal(at(58, 58, 'Crash on SR 410', 'AC'), false, 'a crash');
});

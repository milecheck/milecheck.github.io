// A message sign that says another road is closed must not mark its own spot "Closed"; a real closure still must.
// These run the functions that are inside the published pages, not copies of them.
// Records are Caltrans's own, from the California feed on Dec 25, 2026, 1:21 PM Pacific.
// Run: node --test scripts/message-signs.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const read = (f) => fs.readFileSync(f, 'utf8');
const rec = (id, type, route, headline, description = headline, impact = '', extra = {}) => ({
  id, 'event-type-id': type, headline, description, 'impact-desc': impact, location: { 'route-id': route, 'start-location': { 'start-lat': 33.8, 'start-long': -118.2 } }, ...extra });

const VTB = 'VINCENT THOMAS BRIDGE CLOSED USE ALT ROUTES';
const SIGNS = [
  rec('CA-CMS-726717', 'OT', 'I-405', VTB), rec('CA-CMS-726718', 'OT', 'I-405', VTB), rec('CA-CMS-726728', 'OT', 'I-405', VTB),
  rec('CA-CMS-771622', 'OT', 'I-110', VTB), rec('CA-CMS-775789', 'OT', 'I-110', VTB), rec('CA-CMS-775790', 'OT', 'I-110', VTB),
  rec('CA-CMS-759127', 'OT', 'I-110', 'VINCENT THOMAS BRIDGE CLOSED USE ALT ROUTE'),
];
// The bridge itself: Caltrans's own closure record for SR-47, San Pedro.
const BRIDGE = rec('CA-LCS-C47IA-0001-2026-11-07-00:01:00', 'CL', 'SR-47', 'Caltrans full closure C47IA', 'Bridge Work Mainline Roadway is closed.', 'All');
const TIOGA_SIGN = rec('CA-CMS-V95', 'OT', 'SR-120', 'TIOGA PASS CLOSED');
const ROAD_SIGN = rec('CA-CMS-1', 'OT', 'SR-1', 'ROAD CLOSED AHEAD 12 MILES'); // made up: seasonal pages never matched the word bridge
// Not a sign and not typed as a closure, but the agency's words say the road is closed. Unchanged by this fix.
const WORDS_ONLY = rec('WA-1', 'OT', 'SR 20', 'SR 20 roadway closed in both directions');

function lift(f, from, to, ret, before = '') {
  const s = read(f), a = s.indexOf(from), b = s.indexOf(to, a);
  assert.ok(a > 0 && b > a, `${f}: could not find the function`);
  return new Function(before + s.slice(a, b + to.length) + `;return ${ret};`)();
}
const pageKind = (f) => lift(f, 'function clean(', "return 'other';}", 'kind');
const pagesWith = (dir) => execSync(`git ls-files '${dir}/*/index.html'`, { encoding: 'utf8' }).trim().split('\n').filter((f) => read(f).includes("if(closedText&&fullWords(txt))"));

for (const [dir, least] of [['road-conditions', 53], ['ski', 283]]) {
  test(`/${dir}/: every page reads the signs as road signs and the bridge as closed`, () => {
    const pages = pagesWith(dir);
    assert.ok(pages.length >= least, `only ${pages.length} pages found`);
    for (const f of pages) {
      const kind = pageKind(f);
      for (const r of SIGNS) assert.equal(kind(r), 'sign', `${f} ${r.id}`);
      assert.equal(kind(TIOGA_SIGN), 'sign', f);
      assert.equal(kind(BRIDGE), 'closure', f);
      assert.equal(kind(WORDS_ONLY), 'closure', f);
    }
  });
}

test('the label a visitor sees: "Road sign" for the signs, "Closed" for the bridge', () => {
  for (const f of ['road-conditions/california/index.html', 'ski/mammoth-mountain/index.html'].filter(fs.existsSync)) {
    const LABEL = lift(f, 'var LABEL=', '};', 'LABEL'), kind = pageKind(f);
    assert.equal(LABEL[kind(SIGNS[0])], 'Road sign');
    assert.equal(LABEL[kind(BRIDGE)], 'Closed');
  }
});

test('every kind has a label, a color and a place in the order', () => {
  const s = read('road-conditions/california/index.html');
  const COLOR = lift('road-conditions/california/index.html', 'var COLOR=', '};', 'COLOR');
  const LABEL = lift('road-conditions/california/index.html', 'var LABEL=', '};', 'LABEL');
  const order = new Function(`return ${s.match(/var order=(\{[^}]*\})/)[1]}`)();
  assert.deepEqual(Object.keys(COLOR).sort(), Object.keys(LABEL).sort());
  assert.deepEqual(Object.keys(order).sort(), Object.keys(LABEL).sort());
});

test('/seasonal/: a sign about another road is not this road\'s closure, a sign naming this road is', () => {
  const pages = pagesWith('seasonal');
  assert.ok(pages.length >= 33, `only ${pages.length} pages found`);
  let tioga = 0;
  for (const f of pages) {
    const WORDS = read(f).match(/WORDS=(\[[^\]]*\])/)[1];
    const kind = lift(f, 'function clean(', "return 'other';}", 'kind', `var WORDS=${WORDS};`);
    const as = (r) => kind(r, `${r.headline} ${r.description} ${r['impact-desc']}`.toLowerCase());
    assert.notEqual(as(SIGNS[0]), 'closure', f);
    assert.equal(as(ROAD_SIGN), 'sign', f);
    assert.equal(as(BRIDGE), 'closure', f);
    if (JSON.parse(WORDS).includes('tioga')) { tioga++; assert.equal(as(TIOGA_SIGN), 'closure', f); } else assert.equal(as(TIOGA_SIGN), 'sign', f);
  }
  assert.equal(tioga, 1);
});

test('shared map: signs go to the other-reports layer as "Road sign", the bridge stays in Closures', () => {
  const s = read('assets/map-kit.js'), a = s.indexOf('function incidents(d, wantClos, st)'), b = s.indexOf('return out;\n    }', a);
  const incidents = new Function('clean', 'ok', 'e', 'src', 'mpLabel', s.slice(a, b) + 'return out;\n}return incidents;')(String, (x, y) => isFinite(x) && isFinite(y), String, () => '', String);
  const d = { 'incident-reports': [...SIGNS, BRIDGE] };
  const closures = incidents(d, true, 'CA'), others = incidents(d, false, 'CA');
  assert.deepEqual(closures.map((x) => x.rt), ['SR-47']);
  assert.match(closures[0].html, /Closure/);
  assert.equal(others.length, SIGNS.length);
  for (const x of others) assert.match(x.html, /Road sign/);
});

test('/closures/, /weather/ and /fire/ maps: no closure marker for a sign, one for the bridge', () => {
  const closures = lift('closures/index.html', 'function isClosed(r){', '\n}', 'isClosed');
  const arrow = (f) => lift(f, 'const isClosed=r=>{', '\n    };', 'isClosed');
  for (const isClosed of [closures, arrow('weather/index.html'), arrow('fire/index.html')]) {
    for (const r of [...SIGNS, TIOGA_SIGN]) assert.equal(isClosed(r), false, r.id);
    assert.equal(isClosed(BRIDGE), true);
    assert.equal(isClosed(WORDS_ONLY), true);
  }
});

test('/road-closures-today/: a sign is not a full closure, the bridge is', () => {
  const kind = lift('road-closures-today/index.html', 'function clean(', 'return null;}', 'kind');
  for (const r of SIGNS) assert.notEqual(kind(r), 'closure', r.id);
  assert.equal(kind(BRIDGE), 'closure');
  assert.equal(kind(WORDS_ONLY), 'closure');
});

test('Geotab add-in: a sign is an advisory, the bridge is a closure', () => {
  const classify = lift('geotab/milecheck-addin.html', 'function classify(', '\n  }', 'classify');
  const words = (r) => `${r.headline} ${r['impact-desc']} ${r.description}`;
  assert.equal(classify(words(SIGNS[0]), 'OT', SIGNS[0].id).label, 'Advisory');
  assert.equal(classify(words(BRIDGE), 'CL', BRIDGE.id).label, 'Closure');
});

test('the generators and every page carry the fix, so a rebuild cannot bring it back', () => {
  execSync('node scripts/patch-message-signs.mjs --check', { stdio: 'pipe' });
});

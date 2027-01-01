// A report that says the road is closed turns the board red even when the state has not flagged it as a full closure,
// and a closed lane, ramp, rest area or side road, or a closure for trucks only, does not.
// Runs each page's own script on made-up records. Most of the wording is from real WSDOT, ODOT and AZ511 reports, with the
// road and mile swapped for the board's own.
// Run: node --test scripts/tests/board-closed-wording.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const read = (f) => fs.readFileSync(new URL('../../' + f, import.meta.url), 'utf8');
const scripts = (html) => [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
// board: [road, a mile on it, two miles near it]
const BOARDS = { 'i17-black-canyon': ['I-17', 244, 250, 252], 'i5-sw-washington': ['I-5', 30, 32, 34], 'i84-baker-city': ['I-84', 304, 306, 308], 'i84-gorge': ['I-84', 44, 46, 48],
  'i84-pendleton': ['I-84', 209, 215, 217], 'i90-snoqualmie': ['I-90', 34, 47, 52], 'i90-spokane': ['I-90', 280, 282, 284], 'sr410-enumclaw': ['SR 410', 25, 35, 40], 'us2-stevens-pass': ['US 2', 50, 60, 64] };

async function run(code, incidents, search) {
  const els = {};
  const el = (id) => els[id] || (els[id] = { id, textContent: '', innerHTML: '', className: '', style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, appendChild() {}, removeChild() {}, dataset: {},
    children: new Proxy([], { get: (t, k) => (/^\d+$/.test(String(k)) ? { firstChild: { appendChild() {} } } : t[k]) }), querySelector: (q) => (q === '.hc' ? {} : null), querySelectorAll: (q) => (/camslot$/.test(q) ? [el('slotA'), el('slotB')] : []) });
  const ctx = { console, URLSearchParams, Date, Math, JSON, Promise, encodeURIComponent, isFinite, parseFloat, AbortController, Image: class {}, innerWidth: 1920, innerHeight: 1080, matchMedia: () => ({ matches: false, addEventListener() {} }),
    location: { search }, setInterval() {}, setTimeout: () => 0, clearTimeout() {}, addEventListener() {},
    document: { getElementById: el, createElement: () => el('new' + Math.random()), body: el('body'), documentElement: el('html'), querySelector: () => null, querySelectorAll: () => [], addEventListener() {} },
    fetch: async (u) => ({ ok: true, json: async () => String(u).includes('/incidents') ? { source_status: 'live', 'incident-reports': incidents } : { source_status: 'live', 'road-weather-reports': [] } }) };
  ctx.window = ctx.globalThis = ctx;
  vm.runInNewContext(code, ctx);
  for (let i = 0; i < 30; i++) await new Promise((r) => setImmediate(r));
  return els;
}
const rec = (n, text, extra = {}) => { const [road, , a, b] = BOARDS[n]; return { 'event-type-id': 'CL', headline: '', 'impact-desc': text, 'last-updated': Date.now() / 1000 - 3600,
  location: { 'route-id': road, 'start-location': { 'start-mile-marker': a }, 'end-location': { 'end-mile-marker': b } }, ...extra }; };
const old = {}, glassUi = read('assets/board-glass.js');
async function board(n, text, extra) {
  old[n] ||= scripts(read(`boards/${n}.html`)).filter((s) => /function resolveLocation|async function poll/.test(s)).join('\n');
  const e = await run(old[n], [rec(n, text, extra)], '?mp=' + BOARDS[n][1]);
  return { red: e.statusVal.textContent === 'CLOSURE REPORTED' && e.statusVal.className === 'sv stop', status: e.statusVal.textContent, rows: e.eastRows.innerHTML + e.westRows.innerHTML };
}
const on = (n, t) => t.replaceAll('{R}', BOARDS[n][0]);

const CLOSED = [
  '{R} is closed in both directions.',
  '{R} is closed in both directions. The road is closed.',
  '{R} is closed at the Fairfax Bridge to all vehicles, bicyclists and pedestrians until further notice.', // WSDOT, SR 165
  '{R} is closed to all travelers between Shotwell Place and Chimacum Creek Drive.', // WSDOT, SR 116
  '{R} is closed between Blackberry Hill Lane SE and Long Lake Road SE through the end of October.', // WSDOT, SR 160
  'Until further notice: Both directions of {R} at milepost 45.0 remain CLOSED at the gate for construction.', // WSDOT, SR 504
  'A crash has closed the road. Use an alternate route.', // ODOT, US 101
  'Road closed due to flooding on {R} Northbound Near Pine Flat Campground Rd (MP 387).', // AZ511, SR-89A
  'Freeway closed on {R} Southbound from Jefferson St (MP 200) to Grant St (MP 199) . All lanes closed.', // AZ511, I-17
  '{R} closed at mile marker 47.6 for a slide repair.', // CDOT, US 50
  '{R} is closed due to an overturned truck.',
];
const OPEN = [
  'The right lane of {R} is closed in both directions near milepost 40.',
  'The climbing lane on northbound {R} approaching Cosi Hill is closed.', // WSDOT, US 101
  'Up to two lanes closed nightly in either direction on {R}.', // ODOT, I-5
  'Road work on {R} Northbound from E Golden Valley Rd to Stead Blvd. 1 Right lane closed.', // NDOT, US-395
  'Both shoulders of {R} are closed.',
  'The Harvard Avenue on-ramp to southbound {R} is closed.', // WSDOT, I-5
  'Roadwork has the EB on ramp closed at MP 37.', // ODOT
  'The Blue Lake Rest Area on {R} at milepost 89.5, seven miles south of Coulee City, is closed for the winter season.', // WSDOT, SR 17
  'The 161st Avenue overpass above {R} is closed.',
  'Crews will close Fern Bluff Road at {R} from 8 p.m. to 5 a.m.', // WSDOT, US 2
  '{R} is closed to trucks.',
  '{R} is closed to semis in both directions.',
  '{R} is closed for trucks over 10 tons.',
  '{R} will close to all traffic on Monday night.',
  '{R} was closed by a crash earlier. The road has reopened.',
];
for (const n of Object.keys(BOARDS)) {
  test(`${n}: closed to everyone is red`, async () => { for (const t of CLOSED) { const b = await board(n, on(n, t)); assert.ok(b.red, `${b.status}: ${on(n, t)}`); } });
  test(`${n}: a lane, a ramp, a rest area, a side road or trucks only is not red`, async () => { for (const t of OPEN) { const b = await board(n, on(n, t)); assert.equal(b.status, 'NO CLOSURES REPORTED', on(n, t)); assert.doesNotMatch(b.rows, /class="st stop"/, on(n, t)); } });
  test(`${n}: the state's own flag, a planned closure and one that is over`, async () => {
    const t = on(n, '{R} is closed in both directions.'), now = Date.now() / 1000;
    assert.ok((await board(n, 'See the details.', { 'is-full-closure': true })).red, 'flagged');
    assert.ok(!(await board(n, 'Exit ramp closed on ramp from I-10 Eastbound to S Palo Verde Blvd . All lanes closed.', { 'is-full-closure': true })).red, 'Arizona flags ramps too');
    assert.ok(!(await board(n, t, { 'start-time': now + 2 * 86400, 'end-time': now + 3 * 86400 })).red, 'planned');
    assert.ok(!(await board(n, t, { 'start-time': now - 3 * 86400, 'end-time': now - 86400 })).red, 'over');
  });
}
test('a closure for trucks only is not called a lane closure', async () => { const b = await board('sr410-enumclaw', 'SR 410 is closed to trucks.'); assert.match(b.rows, /Partial closure/); assert.doesNotMatch(b.rows, /Lane closure/); });
test('a closure of another road is not this one', async () => { assert.ok(!(await board('sr410-enumclaw', 'SR 165 is closed at the Carbon River. SR 410 is open.')).red); });

test('the glass boards follow the same rule', async () => {
  for (const n of Object.keys(BOARDS).filter((x) => fs.existsSync(new URL(`../../boards/${x}-glass.html`, import.meta.url)))) {
    const code = scripts(read(`boards/${n}-glass.html`)).pop() + '\n' + glassUi;
    const head = async (t, x) => { const e = await run(code, [rec(n, on(n, t), x)], ''); return e.b1.innerHTML; };
    const at = { location: { 'route-id': BOARDS[n][0], 'start-location': { 'start-mile-marker': BOARDS[n][2] }, 'end-location': { 'end-mile-marker': BOARDS[n][3] } } };
    for (const t of CLOSED) assert.match(await head(t, at), /<b>CLOSED<\/b>/, n + ': ' + t);
    for (const t of OPEN) assert.doesNotMatch(await head(t, at), /<b>CLOSED<\/b>/, n + ': ' + t);
  }
});

test('Issaquah: a closed I-90 is the headline, a closed lane or a closure past Cle Elum is not', async () => {
  const code = scripts(read('boards/issaquah.html')).filter((s) => /async function load/.test(s)).join('\n');
  const at = async (text, a = 47, b = 52, x = {}) => (await run(code, [{ ...rec('i90-snoqualmie', text), ...x, location: { 'route-id': '090', 'start-location': { 'start-mile-marker': a }, 'end-location': { 'end-mile-marker': b } } }], '')).status;
  for (const t of CLOSED) { const s = await at(t.replaceAll('{R}', 'I-90')); assert.equal(s.textContent, 'CLOSURE\nREPORTED', t); assert.match(s.className, /st-bad/); }
  for (const t of OPEN) assert.equal((await at(t.replaceAll('{R}', 'I-90'))).textContent, 'NO CLOSURE\nREPORTED', t);
  assert.equal((await at('I-90 is closed in both directions.', 278, 280)).textContent, 'NO CLOSURE\nREPORTED', 'Spokane');
  assert.equal((await at('I-90 is closed in both directions.', 47, 52, { 'start-time': Date.now() / 1000 + 86400 })).textContent, 'NO CLOSURE\nREPORTED', 'planned');
});

test('every board carries the same rule', () => {
  const rule = (f) => { const s = read(f), a = s.indexOf('// Is this road closed to everyone?'), z = s.indexOf('return CLOSE_RE.test(left)'); assert.ok(a > 0 && z > a, f); return s.slice(a, z); };
  const want = rule('boards/sr410-enumclaw.html');
  for (const n of Object.keys(BOARDS)) assert.equal(rule(`boards/${n}.html`), want, n);
  assert.equal(rule('boards/issaquah.html'), want, 'issaquah');
});

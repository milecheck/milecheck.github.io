// node --test assets/caltrans-lanes.test.cjs
// The Grapevine case: a visitor wrote on 2026-12-23 that CHP had I-5 open while our page said closed. The record below is
// the one the page was reading: Caltrans lane 4 plus the shoulder, roadwork, read by the feed as "4 of 4 lanes closed".
const test = require('node:test'); const assert = require('node:assert/strict');
const fs = require('node:fs'); const path = require('node:path'); const vm = require('node:vm');
const L = require('./caltrans-lanes.js'); const SN = require('./state-now.js');
const ROOT = path.join(__dirname, '..'); const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const NOW = Date.now(), iso = (h) => new Date(NOW + h * 3600e3).toISOString();
const rec = (o = {}) => ({
  id: 'CA-LCS-C5HA-0022-2026-11-13-06:59:00', source: 'CA', 'event-type-id': 'CL', severity: 'major',
  headline: 'Caltrans full closure C5HA', description: 'Roadway Excavation Mainline Roadway is closed.', 'impact-desc': '4, RShoulder',
  'start-time': iso(-900), 'end-time': iso(1500), 'last-updated': iso(-0.1),
  location: { 'route-id': 'I-5', 'location-name': 'Lebec Rd Over-Crossing', direction: 'NB',
    'start-location': { 'start-lat': 34.866872, 'start-long': -118.884033, 'start-mile-marker': 4.2, 'start-county': 'Kern' } }, ...o });
// Ordinary lane work, worded the way only the feed with the bug words it. fix() corrects nothing without it.
const work = () => rec({ id: 'CA-LCS-W1AA-0001', 'event-type-id': 'RW', headline: 'Caltrans lane closure W1AA', 'impact-desc': '1', description: 'Paving Mainline 1 of 4 lanes closed.' });
const feed = (rows) => ({ 'incident-reports': [...rows, work()], source_status: 'live', fetched_at: iso(-0.05), errors: [], source_counts: { 'lcs D06': 5, 'lcs D07': 5 } });
const real = () => rec({ id: 'CA-LCS-X5AA-0001', 'impact-desc': 'All', description: 'Snow Mainline Roadway is closed.' });

test('the Grapevine record is a lane closure, and says which lanes', () => {
  const src = rec(); const [a] = L.fix(feed([src]))['incident-reports'];
  assert.equal(a['event-type-id'], 'RW'); assert.equal(a.headline, 'Caltrans lane closure C5HA');
  assert.equal(a.description, 'Roadway Excavation Mainline Lanes closed: 4, RShoulder.');
  assert.equal(src['event-type-id'], 'CL', 'the source record is not edited in place');
});
test('a real full closure stays closed', () => {
  for (const list of ['All', 'all', 'All, RShoulder']) assert.equal(L.isLaneOnly(rec({ 'impact-desc': list })), false, list);
});
test('when the lane list cannot prove a lane is open, it stays closed', () => {
  for (const list of ['', '  ', null, undefined, '1', '1, 2', '1, 2, RShoulder', 'Unknown', '4 of 4', '4; 5', '4, something new']) assert.equal(L.isLaneOnly(rec({ 'impact-desc': list })), false, String(list));
});
test('other lane lists seen in the feed on 2026-12-25', () => {
  for (const list of ['2', '3', '5', '2, RShoulder', '4, Auxiliary, RShoulder', '4, 3']) assert.equal(L.isLaneOnly(rec({ 'impact-desc': list })), true, list);
});
// From here to the next test: a closed road must never come out open (2026-12-25, second look).
const lane = (list, description) => rec({ headline: 'Caltrans lane closure C1AA', 'impact-desc': list, description });
test('a Full closure listed by lane or shoulder instead of All stays closed', () => {
  // The old feed says "full closure" for "2, 3" only when Caltrans typed it Full: lane 3 proves the road has more than 2 lanes.
  for (const list of ['RShoulder', 'LShoulder', 'RShoulder, 2', 'LShoulder, 2, 3', '2, 3', '2, 3, 4', '2, 3, RShoulder', 'HOV, 2']) assert.equal(L.isLaneOnly(rec({ 'impact-desc': list })), false, list);
});
test('an open-ended lane closure that names every lane stays closed', () => {
  assert.equal(L.isLaneOnly(lane('1, 2', 'Slide Removal Conventional Hwy 1 of 2 lanes closed.')), false);
  assert.equal(L.isLaneOnly(lane('1, 2, RShoulder', 'x 1 of 2 lanes closed.')), false);
  assert.equal(L.isLaneOnly(lane('LShoulder, 1, 2', 'x Lanes closed: LShoulder, 1, 2.')), false, 'the text gives no lane count');
  assert.equal(L.isLaneOnly(lane('1', 'Slide Removal Conventional Hwy 1 of 2 lanes closed.')), true, 'one of two lanes, as listed on 2026-12-25');
  assert.equal(L.isLaneOnly(lane('RShoulder', 'x Lanes closed: RShoulder.')), true);
});
test('once the corrected feed is live nothing is changed, so every closure it sends stays closed', () => {
  // The corrected feed: "Lanes closed: 1." for lane work, a count only from 3 lanes up, and CL only when the road is closed.
  const sent = ['4, RShoulder', '2', '4, 3', 'RShoulder', '2, 3', 'All', ''].map((l) => rec({ 'impact-desc': l }));
  const now = { 'incident-reports': [...sent, rec({ ...work(), description: 'Paving Mainline Lanes closed: 1.' }), rec({ ...work(), description: 'Paving Mainline 3 of 4 lanes closed.' })] };
  assert.equal(L.countsWrong(now['incident-reports']), false); assert.equal(L.fix(now)['incident-reports'].filter((a) => a['event-type-id'] === 'CL').length, sent.length);
  assert.equal(L.countsWrong(feed([])['incident-reports']), true);
});
test('CHP reports, other states and other types are not touched', () => {
  assert.equal(L.isLaneOnly(rec({ id: 'CHP-1' })), false); assert.equal(L.isLaneOnly(rec({ id: 'WA-9', source: 'WA' })), false);
  assert.equal(L.isLaneOnly(rec({ 'event-type-id': 'AC' })), false);
  for (const odd of [null, undefined, {}, { 'incident-reports': null }, { 'incident-reports': [null, 3] }]) assert.deepEqual(L.fix(odd), odd);
});
test('the state summary counts only the real closure', () => {
  const s = SN.summarize(L.fix(feed([rec(), real()])), NOW);
  assert.equal(s.closures.length, 1); assert.equal(s.work, 2);
});
test('in the browser only a California incidents answer is corrected', async () => {
  const w = { fetch: async () => ({ ok: true, json: async () => feed([rec()]) }) }; L.install(w); L.install(w);
  const type = async (u) => (await (await w.fetch(u)).json())['incident-reports'][0]['event-type-id'];
  for (const u of ['https://api.milecheckapp.com/incidents?state=CA', '/incidents?x=1&state=CA&y=2', { url: 'https://x/incidents?state=CA' }]) assert.equal(await type(u), 'RW');
  for (const u of ['https://api.milecheckapp.com/incidents?state=WA', 'https://x/cameras?state=CA', '/incidents?state=CAN']) assert.equal(await type(u), 'CL');
});
test('the scheduled jobs that write closures into the pages use the same rule', async () => {
  assert.match(read('scripts/bake-pass-status.mjs'), /caltrans-lanes\.js'\)\.install\(globalThis\)/);
  assert.match(read('scripts/bake-state-status.mjs'), /CL\.fix\(await r\.json\(\)\)/);
  const w = { fetch: async () => new Response(JSON.stringify(feed([rec()]))) }; L.install(w); // Node's real Response, as in those jobs
  assert.equal((await (await w.fetch('https://x/incidents?state=CA')).json())['incident-reports'][0]['event-type-id'], 'RW');
});

// Runs the Grapevine page's own answer box against a stub feed.
async function grapevine(rows, withFix) {
  const mk = () => ({ textContent: '', className: '', style: {}, setAttribute() {}, kids: [], appendChild(n) { this.kids.push(n); if (n.t) this.textContent += n.t; } });
  const parts = { '.mc-gv-a': mk(), '.mc-gv-d': mk(), '.mc-gv-c': mk(), '.mc-gv-s': mk() };
  const data = read('passes/grapevine/index.html').match(/data-gv='([^']+)'|data-gv="([^"]+)"/);
  const box = { className: '', getAttribute: () => (data[1] || data[2]).replace(/&quot;/g, '"'), querySelector: (s) => parts[s] };
  const document = { readyState: 'complete', querySelectorAll: () => [box], createElement: mk, createTextNode: (t) => ({ t }), addEventListener() {} };
  const w = { fetch: async () => ({ ok: true, json: async () => feed(rows) }), document, AbortController, setTimeout, clearTimeout, Date, Intl };
  w.window = w; vm.createContext(w);
  if (withFix) vm.runInContext(read('assets/caltrans-lanes.js'), w);
  vm.runInContext(read('assets/grapevine-now.js'), w);
  await new Promise((r) => setTimeout(r, 30));
  return { cls: box.className, answer: parts['.mc-gv-a'].textContent, detail: parts['.mc-gv-d'].textContent };
}
test('the Grapevine page: says closed without the fix, not closed with it, and still closed for a real closure', async () => {
  const before = await grapevine([rec()], false); assert.match(before.answer, /reports a closure on I-5/, 'this is the bug');
  const after = await grapevine([rec()], true); assert.match(after.answer, /^No current closure listed by Caltrans on I-5/); assert.match(after.detail, /2 lane, ramp or incident reports/);
  const closed = await grapevine([rec(), real()], true); assert.match(closed.answer, /reports a closure on I-5/); assert.match(closed.cls, /closed/);
});
test('the red banner on pass and corridor pages follows the same record', () => {
  for (const f of ['passes/grapevine/index.html', 'passes/donner/index.html', 'corridors/i-5/index.html']) {
    const src = read(f), fn = (n) => src.split('\n').find((l) => l.includes(`function ${n}(`)); assert.ok(fn('closureKind'), f);
    const kind = vm.runInNewContext(`(function(){${fn('closureKind')}\nreturn closureKind;})()`);
    const full = (a) => a['event-type-id'] === 'CL' && kind(a.headline + ' ' + a.description) === 'full';
    assert.equal(full(rec()), true, `${f}: the bug`); assert.equal(full(L.fix(feed([rec()]))['incident-reports'][0]), false, f);
    assert.equal(full(L.fix(feed([real()]))['incident-reports'][0]), true, `${f}: real closure`);
  }
});
test('the Geotab add-in carries the same rule', () => {
  const g = read('geotab/milecheck-addin.html'), i = g.indexOf('function caLaneFix('), j = g.indexOf('function minsAgo(');
  const f = vm.runInNewContext(`(function(){${g.slice(i, j)}\nreturn caLaneFix;})()`);
  for (const list of ['4, RShoulder', '2', '4, 3', '2, 3', 'RShoulder, 2', 'HOV, 1', 'RShoulder', 'All', '', '1', '1, 2', 'Unknown']) for (const a of [rec({ 'impact-desc': list }), lane(list, 'x 1 of 2 lanes closed.'), lane(list, 'x')])
    assert.equal(f(a)['event-type-id'], L.fix(feed([a]))['incident-reports'][0]['event-type-id'], `${a.headline} ${list}`);
  assert.match(g, /\(caCountsWrong\(list\)\?list\.map\(caLaneFix\):list\)\.forEach/);
});
test('every page that reads California closures loads the fix before its other scripts', () => {
  const pages = ['closures', 'weather', 'fire', 'road-closures-today', 'grades', 'road-conditions/california',
    ...['grapevine', 'donner', 'cajon', 'echo-summit'].map((s) => `passes/${s}`), ...['i-5', 'i-10', 'i-15', 'i-40', 'i-80'].map((s) => `corridors/${s}`),
    ...['ebbetts-pass', 'lassen-park-highway', 'monitor-pass', 'sonora-pass', 'tioga-pass'].map((s) => `seasonal/${s}`)];
  for (const p of pages) { const h = read(`${p}/index.html`), i = h.indexOf('<script src="/assets/caltrans-lanes.js'); assert.ok(i > 0, p); assert.ok(i < h.indexOf('</head>'), p);
    assert.equal(h.split('/assets/caltrans-lanes.js').length, 2, `${p}: loaded once`); }
});

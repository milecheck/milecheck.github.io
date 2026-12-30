// Live layers on the own map: failed feeds, crash closures, Seattle bridges. Run: node --test maptest/compare/layers.test.cjs
const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const MCFeed = require('./feed-retry.js');
const ctx = { window: { MCFeed }, MCFeed, location: { search: '' }, URLSearchParams, console, isFinite, document: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'own-layers.js'), 'utf8'), ctx);
const { incidents, saysRoadClosed, seattleBridges } = ctx.window.MCOwnLayers._test;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const rep = (type, headline, description) => ({ 'event-type-id': type, headline, description: description || headline, location: { 'route-id': 'I-80', 'start-location': { 'start-lat': 41, 'start-long': -106, 'start-mile-marker': 310 } } });
const cats = (r) => Array.from(incidents({ 'incident-reports': [r] }), (f) => f.properties.cat);

test('a crash that closes the road is a closure and a crash', () => {
  for (const t of ['Crash on US 9 Both Directions At CR 628/Prospect St, All lanes closed northbound; All lanes closed southbound', 'Crash, road closed', 'I-80 closed between Exit 310 and Exit 323 due to a crash', 'Crash at Exit 34. Highway is closed. Use detour.', 'Overturned truck blocking all lanes', 'Crash, all eastbound lanes blocked', 'Closed between Exit 5 and Exit 9, crash'])
    assert.deepEqual([t, cats(rep('AC', t))], [t, ['closed', 'crash']]);
  assert.deepEqual(cats(rep('AC', 'Crash on I-80 Westbound', 'Crash on I-80 Westbound, roadway closed')), ['closed', 'crash']);
  assert.deepEqual(cats(rep('CL', 'Crash investigation')), ['closed', 'crash']);
  assert.match(incidents({ 'incident-reports': [rep('AC', 'Crash, road closed')] })[0].properties.t, /^Closed by a crash · I-80$/);
});
test('a crash that closes only a lane, shoulder or ramp stays a crash', () => { // the first four are real records from CO and NJ
  for (const t of ['Between Exit 139: US 24 and Exit 138: CO 29; Lake Avenue at Mile Point 138. Three right lanes are closed due to a crash. Comment: Use Caution', 'Two left lanes are closed due to a crash.', 'Crash on Garden State Parkway southbound South of Exit 143 1 Right lane and shoulder of 4 lanes blocked', 'Crash on I-80 Westbound West of Exit 34, 3 right lanes of 4 lanes, right shoulder closed', 'Crash, both left lanes closed', 'Crash, off-ramp closed', 'Crash. Road reopened.', 'Crash, right lane closure', 'Crash on shoulder'])
    assert.deepEqual([t, cats(rep('AC', t))], [t, ['crash']]);
});
test('other records keep their layer', () => {
  assert.deepEqual(cats(rep('RW', 'Paving, right lane closed')), ['work']);
  assert.deepEqual(cats(rep('RW', 'Road closed for paving')), ['closed']);
  assert.deepEqual(cats(rep('WE', 'Blowing snow')), ['hazard']);
  assert.equal(saysRoadClosed('Rest area closed'), false);
});
test('Seattle bridges are "down" only when a live feed says so', () => {
  const d = (x) => Array.from(seattleBridges(x), (f) => f.properties.d);
  for (const x of [null, {}, { error: 'x' }, { raised: [], feedFrozen: true }]) { assert.ok(d(x).every((t) => /^Status unavailable/.test(t))); assert.ok(seattleBridges(x).every((f) => f.properties.up === -1)); }
  const up = seattleBridges({ raised: ['WA-bridge-ballard'], feedFrozen: false });
  assert.deepEqual(Array.from(up, (f) => f.properties.up), [0, 1, 0, 0, 0]); assert.equal(up[0].properties.d, 'Down, open to traffic');
});
test('a failed feed retries by itself, then waits for a tap', async () => {
  let n = 0, got = null, fails = 0;
  const f = MCFeed.feed({ label: 'closures', waits: [5, 5], get: async () => { if (++n < 5) throw new Error('503'); return 'ok'; }, onData: (d) => { got = d; }, onFail: () => fails++ });
  f.start(); await wait(80);
  assert.deepEqual([n, f.state, f.failed, got, fails], [3, 'failed', true, null, 3]);
  assert.equal(MCFeed.message([f]), 'Could not load closures.');
  f.retry(); await wait(40); assert.deepEqual([n, f.state, f.failed, got], [5, 'ok', false, 'ok']);
});
test('a failed refresh keeps the old data and says when it was read', async () => {
  let n = 0; const seen = [];
  const f = MCFeed.feed({ label: 'road weather', waits: [], refreshMs: 10, get: async () => { if (++n > 1) throw new Error('x'); return 1; }, onData: (d) => seen.push(d) });
  f.start(); await wait(25); f.stop();
  assert.deepEqual(seen, [1]); assert.match(MCFeed.message([f]), /^Could not refresh road weather\. Last loaded .+\.$/);
});
test('a feed for a layer nobody has on stops refreshing', async () => {
  let n = 0, on = true; const f = MCFeed.feed({ label: 'x', refreshMs: 5, active: () => on, get: async () => { n++; }, onData() {} });
  f.start(); await wait(4); on = false; await wait(30); const k = n; await wait(20); assert.equal(n, k); assert.equal(f.state, 'idle');
});

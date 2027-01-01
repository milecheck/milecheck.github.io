// The glass TV boards: same alert rules as the boards they come from, and never a calm screen when a feed is down or old.
// Run: node --test scripts/tests/board-glass.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { build, BOARDS, V7 } from '../glass-boards.mjs';
const ui = fs.readFileSync('assets/board-glass.js', 'utf8');
const ago = (h) => new Date(Date.now() - h * 36e5).toISOString();
const rep = (x = {}) => ({ 'location-name': 'Crystal to Greenwater SR 410', 'road-surface-condition': 'Bare and wet', 'restriction-one': 'No restrictions', 'restriction-two': 'No restrictions', 'air-temperature': 33, 'date-updated': ago(1), ...x });
const close = (a, b, t) => ({ 'event-type-id': 'CL', 'impact-desc': t, 'last-updated': ago(2), location: { 'route-id': 'SR 410', direction: 'EB', 'start-location': { 'start-mile-marker': a }, 'end-location': { 'end-mile-marker': b } } });
async function board(cond, inc, extra = {}, name = 'sr410-enumclaw') {
  const els = {}, mk = (id) => els[id] ||= { id, innerHTML: '', textContent: '', className: '', style: {}, children: new Proxy({}, { get: () => ({ firstChild: { appendChild() {} } }) }) };
  const ctx = { console, URLSearchParams, Date, Math, JSON, Promise, encodeURIComponent, isFinite, parseFloat, AbortController, Image: class {}, innerWidth: 1920, innerHeight: 1080, location: { search: '' }, setInterval() {}, setTimeout: () => 0, clearTimeout() {}, addEventListener() {}, document: { getElementById: mk },
    fetch: async (u) => { if (/weather\.gov/.test(u)) throw new Error('off'); const i = /incidents/.test(u); return { ok: !extra.fail, json: async () => ({ source_status: 'live', ...extra, [i ? 'incident-reports' : 'road-weather-reports']: i ? inc : cond }) }; } };
  vm.runInNewContext([...build(name).matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1] + '\n' + ui, ctx);
  for (let i = 0; i < 30; i++) await new Promise((r) => setImmediate(r));
  return els;
}
test('the built pages match their boards', () => { for (const n of Object.keys(BOARDS)) assert.equal(fs.readFileSync(`boards/${n}-glass.html`, 'utf8'), build(n));  for (const n of V7) assert.equal(fs.readFileSync(`boards/${n}-v7.html`, 'utf8'), build(n, true)); });
test('quiet feed', async () => { const b = await board([rep()], []); assert.match(b.b1.innerHTML, /NO CLOSURES REPORTED/); assert.match(b.b2.innerHTML, /CHAINS: NONE POSTED/); assert.match(b.stT.innerHTML, /33/); });
test('a closure on the road is red, a winter closure past the turn is grey', async () => {
  const w = close(74.5, 57, 'SR 410 Chinook Pass is closed for the season. Eastbound closure is at milepost 57.');
  let b = await board([rep()], [w]); assert.match(b.b1.innerHTML, /CLOSED FOR WINTER/); assert.doesNotMatch(b.b1.className, /\br\b/); assert.doesNotMatch(b.rows.innerHTML, />EB</);
  b = await board([rep()], [w, close(46, 57, 'The road is closed in both directions.')]); assert.match(b.b1.innerHTML, /<b>CLOSED<\/b>/); assert.match(b.b1.className, /\br\b/);
});
test('chain rules', async () => {
  let b = await board([rep({ 'restriction-one': 'Chains required on all vehicles except all-wheel drive.' })], []); assert.match(b.b2.innerHTML, /CHAINS REQUIRED/); assert.match(b.b2.className, /\ba\b/);
  b = await board([rep({ 'restriction-one': 'Traction Tires Advised, Oversize Vehicles Prohibited.' })], []); assert.match(b.b2.innerHTML, /TRACTION TIRES ADVISED/);
});
test('an old pass report is not shown as now', async () => { const b = await board([rep({ 'date-updated': ago(13) })], []); assert.match(b.b2.innerHTML, /CHAINS: NOT POSTED BY WSDOT<\/b><span>[^<]*last posted/); assert.doesNotMatch(b.rows.innerHTML + b.chain.innerHTML + b.wx.innerHTML + b.b2.innerHTML, /bare and wet|none posted|no recent/i); assert.doesNotMatch(b.stT.innerHTML, /33/); assert.match(b.rows.innerHTML, /Last report/); const c = await board([rep({ 'date-updated': ago(13), 'restriction-one': 'Chains required on all vehicles.' })], []); assert.match(c.b2.className, /\ba\b/); assert.match(c.b2.innerHTML, /Chains required then/); });
test('a feed that is down never reads as calm', async () => { for (const x of [{ fail: true }, { source_status: 'unavailable' }, { source_status: 'partial' }]) { const b = await board([rep()], [], x); assert.match(b.b1.innerHTML, /REPORTS UNAVAILABLE/, JSON.stringify(x)); assert.doesNotMatch(b.inc.innerHTML + b.b2.innerHTML, /Nothing posted|NONE POSTED|NO DELAYS/); } });

const ore = (x) => ({ 'location-name': 'CABBAGE HILL EB', 'road-surface-condition': 'Spots of ice', 'driving-restriction': 'A', comments: 'Carry chains or traction tires.', 'air-temperature': 32, 'entry-time': ago(1), ...x });
test('Oregon chain letters', async () => {
  const B = (x) => board(x, [], {}, 'i84-pendleton');
  let b = await B([ore()]); assert.match(b.b2.innerHTML, /CARRY CHAINS OR TRACTION TIRES/); assert.match(b.b2.className, /\ba\b/);
  b = await B([ore(), ore({ 'location-name': 'CABBAGE HILL WB', 'driving-restriction': 'C', comments: '' })]); assert.match(b.b2.innerHTML, /CHAINS REQUIRED/);
  b = await B([ore({ 'driving-restriction': '0', comments: '' })]); assert.match(b.b2.innerHTML, /CHAINS: NONE POSTED/);
  b = await B([ore({ 'driving-restriction': 'X', comments: '' })]); assert.match(b.b2.innerHTML, /NOT POSTED BY ODOT/);
});
test('the last good copy counts for 30 minutes', async () => {
  let b = await board([rep()], [], { source_status: 'stale', fetched_at: ago(0.2) }); assert.match(b.b1.innerHTML, /NO CLOSURES REPORTED/);
  for (const fetched_at of [ago(2), undefined]) { b = await board([rep()], [], { source_status: 'stale', fetched_at }); assert.match(b.b1.innerHTML, /REPORTS UNAVAILABLE/); }
});
test('Arizona shows crashes, not chain rules', async () => { const b = await board([], [], {}, 'i17-black-canyon'); assert.match(b.b2.innerHTML, /NO CRASHES REPORTED/); });

const work = (t, x = {}) => ({ 'event-type-id': 'RW', 'impact-desc': t, 'last-updated': ago(2), location: { 'route-id': 'SR 410', direction: '', 'start-location': { 'start-mile-marker': 31 }, 'end-location': { 'end-mile-marker': 38 } }, ...x });
test('the delay comes from the report, or the board says none was posted', async () => {
  for (const [t, big, c] of [['Travelers can expect stops of up to 15 minutes while crews work.', /DELAY UP TO 15 MIN/, /\ba\b/], ['Estimated delay under 20 minutes', /DELAY UNDER 20 MIN/, /\ba\b/], ['Estimated delay of 20 minutes - 2 hours', /DELAY 20 MIN TO 2 HR/, /\ba\b/], ['There may be up to 10-minute traffic holds.', /DELAY UP TO 10 MIN/, /\ba\b/], ['No to Minimum Delay', /LITTLE OR NO DELAY/, /^bl (?!a)/], ['Traffic will alternate with flaggers.', /DELAY TIME NOT POSTED/, /\ba\b/], ['Crews stop at milepost 30 to 45 minutes from town.', /DELAY/, /\ba\b/]]) { const b = await board([rep()], [work(t)]); assert.match(b.b3.innerHTML, big, t); assert.match(b.b3.className, c, t); }
  const q = await board([rep()], []); assert.match(q.b3.innerHTML, /NO DELAYS REPORTED/);
});
test('roadwork outside its posted hours', async () => {
  const all = 'Sunday, Monday, Tuesday, Wednesday, Thursday, Friday, Saturday';
  let b = await board([rep()], [work(`Daily (except ${all}) from 8 a.m. to 4 p.m. traffic will alternate with flaggers.`)]); assert.match(b.b3.innerHTML, /NO DELAYS REPORTED/); assert.match(b.rows.innerHTML, /Off hours now/);
  b = await board([rep()], [work('Daily from 12 a.m. to 11:59 p.m. traffic will alternate with flaggers.')]); assert.match(b.rows.innerHTML, /Roadwork/);
});
test('a road closed for winter says so for road, chains and weather, and the open stretch does not', async () => {
  const b = await board([rep({ 'date-updated': ago(60) }), rep({ 'location-name': 'Chinook Pass SR 410', 'restriction-one': 'Closed for the season', 'road-surface-condition': 'SR 410 Chinook Pass is closed for the season.', 'date-updated': ago(500) })], []);
  assert.match(b.chain.innerHTML, /Chinook Pass<\/b><i>Road, chains and weather[^]*Closed for winter/); assert.match(b.chain.innerHTML, /Greenwater to Crystal<\/b><i>Not posted by WSDOT since then/);
});
test('no town shows a bare "No report"', async () => { const b = await board([rep()], []); assert.doesNotMatch(b.rows.innerHTML, />No report</); assert.match(b.rows.innerHTML, /No WSDOT surface report here/); });
test('work that starts later is scheduled, not a delay now', async () => {
  const d = new Date(Date.now() + 7 * 864e5).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).replace(' ', '. '), was = new Date(Date.now() - 9 * 864e5).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).replace(' ', '. ');
  let b = await board([rep()], [work(`From 10 p.m. Friday, ${d} all lanes will close.`)]); assert.match(b.b3.innerHTML, /NO DELAYS REPORTED/); assert.match(b.inc.innerHTML, /Scheduled/);
  b = await board([rep()], [work(`Lanes close beginning Sunday, ${was}, and again ${d}.`)]); assert.match(b.b3.innerHTML, /DELAY TIME NOT POSTED/);
});
test('an Oregon town shows its own road report', async () => { const b = await board([ore(), ore({ 'location-name': 'PENDLETON', 'road-surface-condition': 'Bare/Dry', 'driving-restriction': '0', comments: '' })], [], {}, 'i84-pendleton'); assert.match(b.rows.innerHTML, /Pendleton[^]*?Bare and dry/); });
test('a closure on the pass drops its surface reading, and only then', async () => {
  let b = await board([rep()], [close(46, 57, 'The road is closed in both directions.')]); assert.doesNotMatch(b.rows.innerHTML + b.chain.innerHTML, /Bare and wet/); assert.match(b.rows.innerHTML, /Closure posted/);
  b = await board([rep()], []); assert.match(b.rows.innerHTML, /Bare and wet/);
  b = await board([rep({ 'restriction-one': 'Pass is closed.' })], []); assert.doesNotMatch(b.rows.innerHTML + b.chain.innerHTML, /Bare and wet/);
});
test('the day work ends comes first', async () => {
  const b = await board([rep()], [work('Lanes will close nightly beginning Sunday, Dec. 13. These closures will continue nightly Sunday through Thursday through early Jan. 2027. Follow signs.')]);
  assert.match(b.inc.innerHTML, /Through early Jan\. 2027\. Lanes will close/);
});

// The glass TV boards: same alert rules as the boards they come from, and never a calm screen when a feed is down or old.
// Run: node --test scripts/tests/board-glass.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { build } from '../glass-boards.mjs';
const ui = fs.readFileSync('assets/board-glass.js', 'utf8');
const ago = (h) => new Date(Date.now() - h * 36e5).toISOString();
const rep = (x = {}) => ({ 'location-name': 'Crystal to Greenwater SR 410', 'road-surface-condition': 'Bare and wet', 'restriction-one': 'No restrictions', 'restriction-two': 'No restrictions', 'air-temperature': 33, 'date-updated': ago(1), ...x });
const close = (a, b, t) => ({ 'event-type-id': 'CL', 'impact-desc': t, 'last-updated': ago(2), location: { 'route-id': 'SR 410', direction: 'EB', 'start-location': { 'start-mile-marker': a }, 'end-location': { 'end-mile-marker': b } } });
async function board(cond, inc, extra = {}) {
  const els = {}, mk = (id) => els[id] ||= { id, innerHTML: '', textContent: '', className: '', style: {}, children: new Proxy({}, { get: () => ({ firstChild: { appendChild() {} } }) }) };
  const ctx = { console, URLSearchParams, Date, Math, JSON, Promise, encodeURIComponent, isFinite, parseFloat, AbortController, Image: class {}, innerWidth: 1920, innerHeight: 1080, location: { search: '' }, setInterval() {}, setTimeout: () => 0, clearTimeout() {}, addEventListener() {}, document: { getElementById: mk },
    fetch: async (u) => { if (/weather\.gov/.test(u)) throw new Error('off'); const i = /incidents/.test(u); return { ok: !extra.fail, json: async () => ({ source_status: 'live', ...extra, [i ? 'incident-reports' : 'road-weather-reports']: i ? inc : cond }) }; } };
  vm.runInNewContext([...build('sr410-enumclaw').matchAll(/<script>([\s\S]*?)<\/script>/g)].pop()[1] + '\n' + ui, ctx);
  for (let i = 0; i < 30; i++) await new Promise((r) => setImmediate(r));
  return els;
}
test('the built pages match their boards', () => { for (const n of ['sr410-enumclaw', 'i90-snoqualmie']) assert.equal(fs.readFileSync(`boards/${n}-glass.html`, 'utf8'), build(n)); });
test('quiet feed', async () => { const b = await board([rep()], []); assert.match(b.b1.innerHTML, /NO CLOSURES REPORTED/); assert.match(b.b2.innerHTML, /NO CHAIN RULES POSTED/); assert.match(b.stT.innerHTML, /33/); });
test('a closure on the road is red, a winter closure past the turn is grey', async () => {
  const w = close(74.5, 57, 'SR 410 Chinook Pass is closed for the season. Eastbound closure is at milepost 57.');
  let b = await board([rep()], [w]); assert.match(b.b1.innerHTML, /CLOSED FOR WINTER/); assert.doesNotMatch(b.b1.className, /\br\b/); assert.doesNotMatch(b.rows.innerHTML, />EB</);
  b = await board([rep()], [w, close(46, 57, 'The road is closed in both directions.')]); assert.match(b.b1.innerHTML, /<b>CLOSED<\/b>/); assert.match(b.b1.className, /\br\b/);
});
test('chain rules', async () => {
  let b = await board([rep({ 'restriction-one': 'Chains required on all vehicles except all-wheel drive.' })], []); assert.match(b.b2.innerHTML, /CHAINS REQUIRED/); assert.match(b.b2.className, /\ba\b/);
  b = await board([rep({ 'restriction-one': 'Traction Tires Advised, Oversize Vehicles Prohibited.' })], []); assert.match(b.b2.innerHTML, /TRACTION TIRES ADVISED/);
});
test('an old pass report is not shown as now', async () => { const b = await board([rep({ 'date-updated': ago(60) })], []); assert.match(b.b2.innerHTML, /NO RECENT CHAIN REPORT/); assert.doesNotMatch(b.stT.innerHTML, /33/); assert.match(b.rows.innerHTML, /No recent report/); });
test('a feed that is down never reads as calm', async () => { for (const x of [{ fail: true }, { source_status: 'unavailable' }, { source_status: 'partial' }]) { const b = await board([rep()], [], x); assert.match(b.b1.innerHTML, /REPORTS UNAVAILABLE/, JSON.stringify(x)); assert.doesNotMatch(b.inc.innerHTML + b.b2.innerHTML, /No reports|NO CHAIN RULES/); } });

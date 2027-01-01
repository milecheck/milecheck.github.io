// The winter closure of SR 410 past the Crystal Mountain turn is not a red "CLOSURE REPORTED" on the Enumclaw board,
// and a real closure on the way up still is. Runs the page's own script on made-up copies of WSDOT's records; the
// Chinook and Cayuse ones are from the feed on Dec 31, 2026.
// Run: node --test scripts/tests/board-past-turn.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync(new URL('../../boards/sr410-enumclaw.html', import.meta.url), 'utf8');
const code = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]).filter((s) => /function resolveLocation|async function poll/.test(s)).join('\n');

const rec = (route, a, b, text, extra = {}) => ({ 'event-type-id': 'CL', headline: '', 'impact-desc': text, 'last-updated': Date.now() / 1000 - 86400,
  location: { 'route-id': route, 'start-location': { 'start-mile-marker': a }, 'end-location': { 'end-mile-marker': b } }, ...extra });
const CHINOOK_TEXT = 'SR 410 Chinook Pass is closed for the season due to adverse conditions and avalanche risk. Eastbound closure is at milepost 57 Crystal Mountain Boulevard.';
const CHINOOK = rec('SR 410', 74.5, 57, CHINOOK_TEXT);
const CAYUSE = rec('SR 123', '', 2.5, 'State Route 123/Cayuse Pass is closed from State Route 410 for the season.', { 'event-type-id': 'WE' });
const closed = (a, b, text = 'SR 410 is closed in both directions. The road is closed.') => rec('SR 410', a, b, text);

async function board(incidents, { mp = 25, surface = '' } = {}) {
  const els = {};
  const el = (id) => els[id] || (els[id] = { id, textContent: '', innerHTML: '', className: '', style: {}, classList: { add() {}, remove() {}, toggle() {} }, addEventListener() {}, appendChild() {}, removeChild() {}, dataset: {}, children: [], querySelector: (q) => (q === '.hc' ? {} : null), querySelectorAll: (q) => (/camslot$/.test(q) ? [el('slotA'), el('slotB')] : []) });
  const ctx = { console, URLSearchParams, Date, Math, JSON, Promise, encodeURIComponent, isFinite, parseFloat, AbortController, Image: class {}, matchMedia: () => ({ matches: false, addEventListener() {} }),
    location: { search: '?mp=' + mp }, setInterval() {}, setTimeout: () => 0, clearTimeout() {},
    document: { getElementById: el, createElement: () => el('new' + Math.random()), body: el('body'), querySelectorAll: () => [], addEventListener() {} },
    fetch: async (u) => ({ ok: true, json: async () => String(u).includes('/incidents') ? { 'incident-reports': incidents } : { 'road-weather-reports': surface ? [{ 'location-name': 'SR 410', 'road-surface-condition': surface }] : [] } }) };
  ctx.window = ctx.globalThis = ctx;
  vm.runInNewContext(code, ctx);
  for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r));
  return { status: els.statusVal.textContent, cls: els.statusVal.className, desc: els.statusDesc.textContent, east: els.eastRows.innerHTML, west: els.westRows.innerHTML };
}
const red = (b) => b.status === 'CLOSURE REPORTED' && b.cls === 'sv stop';

test('the winter closure past the turn is not red, and the board still says it is there', async () => {
  const b = await board([CHINOOK, CAYUSE]);
  assert.equal(b.status, 'NO CLOSURES REPORTED');
  assert.equal(b.desc, 'WSDOT reports no current closures on SR 410 as far as Crystal Mountain. Past it, the road is closed for the winter.');
  assert.match(b.east, /Winter closure past Crystal Mountain/);
  assert.match(b.east, /Chinook Pass is closed for the season/);
  assert.doesNotMatch(b.east, /class="st stop"|>CLOSED</);
});
test('a real closure between Enumclaw and the ski area is red, with the winter closure also posted', async () => {
  for (const [a, z] of [[51, 52], [46, 57], [55, 55], [30, 30]]) {
    const b = await board([CHINOOK, closed(a, z)]);
    assert.ok(red(b), `MP ${a} to ${z}`);
    assert.match(b.east, /class="st stop">CLOSED</, `MP ${a} to ${z} row`);
  }
  assert.ok(red(await board([closed(20, 22)])), 'west of Enumclaw');
});
test('in doubt, it stays red', async () => {
  assert.ok(red(await board([closed(49, 60, CHINOOK_TEXT)])), 'covers the turn');
  assert.ok(red(await board([closed(60, 49, CHINOOK_TEXT)])), 'covers the turn, ends swapped');
  assert.ok(red(await board([closed(57, 57, CHINOOK_TEXT)])), 'one point at the turn');
  assert.ok(red(await board([closed(60, '', CHINOOK_TEXT)])), 'one mile marker');
  assert.ok(red(await board([closed(60, 65)])), 'past the turn, but the report does not call it a winter closure');
  assert.ok(red(await board([CHINOOK], { mp: 60 })), 'a board that is itself past the turn');
});
test('chains and snow still lead when they are reported', async () => {
  assert.equal((await board([CHINOOK], { surface: 'Compact snow and ice' })).status, 'WINTER REPORT');
  assert.equal((await board([CHINOOK], { surface: 'Chains required' })).status, 'CHAINS REPORTED');
});
test('with nothing posted the wording is as before', async () => {
  const b = await board([]);
  assert.equal(b.status, 'NO CLOSURES REPORTED');
  assert.equal(b.desc, 'WSDOT reports no current closures on SR 410 within 60 mi');
});

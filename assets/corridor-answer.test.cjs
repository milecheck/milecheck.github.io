const test = require('node:test'), assert = require('node:assert/strict'), A = require('./corridor-answer.js');
const NOW = Date.parse('2027-01-01T05:20:00Z');
const row = (route, type, text, x = {}) => ({ headline: text, description: text, 'event-type-id': type, 'start-time': x.t0 || '', 'end-time': x.t1 || '', location: { 'route-id': route, direction: x.dir || '', 'start-location': { 'start-mile-marker': x.mile || '' } } });
const live = (...r) => ({ source_status: 'live', 'incident-reports': r });
const S = ['CA', 'OR', 'WA'];
test('Washington files I-5 as SR 5, other states do not', () => {
  assert.ok(A.onRoute('I-5', 'WA', 'SR 5')); assert.ok(A.onRoute('I-5', 'WA', '005')); assert.ok(A.onRoute('I-5', 'CA', 'I-5'));
  assert.ok(!A.onRoute('I-5', 'WA', 'SR 525')); assert.ok(!A.onRoute('I-5', 'CA', 'SR 5')); assert.ok(!A.onRoute('I-5', 'CA', 'I-505'));
});
test('a future closure, a rest area, a ramp and a "will close" notice are not a closure now', () => {
  const m = A.model('I-5', S, { CA: live(row('I-5', 'CL', 'Mainline Roadway is closed.', { t0: '2027-01-05T15:00:00Z' }), row('I-5', 'CL', 'Rest area closed')), OR: live(row('I-5', 'CL', 'Permanent ramp closure')), WA: live(row('SR 5', 'CL', 'I-5 will close overnight')) }, NOW);
  assert.equal(m.state, 'none'); assert.equal(m.other, 2);
  assert.equal(A.words(m).sub, 'Caltrans, ODOT and WSDOT list 2 other alerts on I-5, such as crashes, roadwork and lane or ramp closures.');
});
test('a mainline closure now', () => {
  const m = A.model('I-5', S, { CA: live(row('I-5', 'CL', 'Mainline Roadway is closed.', { dir: 'SB', mile: '8.457', t0: '2027-01-01T03:00:00Z' })), OR: live(), WA: live() }, NOW);
  assert.deepEqual(A.words(m), { head: 'A closure is reported on I-5 in California.', sub: 'Southbound near mile 8. Mainline Roadway is closed.' });
});
test('a notice from years ago does not lead, and is not hidden', () => {
  const m = A.model('I-70', ['MO'], { MO: live(row('I-70', 'CL', 'I-70 Closed', { t0: '2005-11-14T00:00:00Z', t1: '2099-01-01T00:00:00Z' })) }, NOW), w = A.words(m);
  assert.equal(m.state, 'none'); assert.equal(w.head, 'No new road closure is listed on I-70.'); assert.match(w.sub, /1 closure notice on I-70 is more than two weeks old/);
});
test('New York ramp work filed as "all lanes closed" is a ramp', () => {
  const m = A.model('I-81', ['NY'], { NY: live(row('I-81', 'CL', 'ramp to I-690 East, Permanent Ramp Closure, All lanes closed.', { t0: '2026-12-30T10:00:00Z' })) }, NOW);
  assert.equal(m.state, 'none'); assert.equal(m.other, 1);
});
test('a half-loaded feed is never counted as no closures', () => {
  const part = { source_status: 'partial', 'incident-reports': [row('I-70', 'AC', 'Crash')] };
  const m = A.model('I-70', ['CO', 'MO'], { CO: live(), MO: part }, NOW), w = A.words(m);
  assert.equal(m.state, 'partial'); assert.equal(w.head, 'No road closure is listed on I-70 in Colorado.'); assert.match(w.sub, /Missouri loaded only in part, so closures there may be missing/);
  assert.equal(A.model('I-70', ['MO'], { MO: part }, NOW).state, 'unknown');
});
test('a feed that fails is unknown, never an all-clear', () => {
  const one = A.model('I-5', S, { CA: live(), OR: live(), WA: null }, NOW), w = A.words(one);
  assert.equal(one.state, 'partial'); assert.match(w.head, /in California and Oregon\.$/); assert.match(w.sub, /Washington, so closures there are unknown/);
  assert.equal(A.model('I-5', S, {}, NOW).state, 'unknown');
  assert.equal(A.model('I-5', ['CA'], { CA: { source_status: 'partial', 'incident-reports': [] } }, NOW).state, 'unknown');
});
test('the answer carries its time and source and never says the road is open', () => {
  const h = A.html(A.model('I-5', S, { CA: live(), OR: live(), WA: live() }, NOW)).replace(/<[^>]+>/g, ' ');
  assert.match(h, /Updated Dec 31, 9:20\sPM PT/); assert.match(h, /Source Caltrans, ODOT and WSDOT/);
  assert.ok(!/\bis open\b|all clear|\bsafe\b/i.test(h.replace('does not mean the road is open or clear', '')));
});

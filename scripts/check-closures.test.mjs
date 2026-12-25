// node --test scripts/check-closures.test.mjs
// The records are real Caltrans ones from December 25, 2026, cut down to the fields the check reads.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closedBy, over, compare, lanesOnly } from './check-closures.mjs';

const NOW = Date.parse('2026-12-25T20:45:00Z'), epoch = (s) => String(Date.parse(s) / 1e3);
const rec = (index, route, type, lanes, total, o = {}) => ({ lcs: { index,
  location: { travelFlowDirection: o.dir || 'North', begin: { beginRoute: route, beginNearbyPlace: o.place || '' } },
  closure: { closureID: index.split('-')[0], facility: o.facility || 'Mainline', typeOfClosure: type, lanesClosed: lanes, totalExistingLanes: String(total),
    closureTimestamp: { closureStartEpoch: epoch(o.start || '2026-12-20T00:00:00Z'), closureEndEpoch: epoch(o.end || '2027-02-26T14:59:00Z'), isClosureEndIndefinite: String(!!o.open) },
    code1098: { isCode1098: String(!!o.reopened), code1098Timestamp: { code1098Epoch: o.reopened ? epoch(o.reopened) : '' } },
    code1022: { isCode1022: String(!!o.cancelled) } } } });
const ours = (r, type) => ({ id: 'CA-LCS-' + r.lcs.index, 'event-type-id': type });

const grapevine = rec('C5HA-0022-2026-11-13-06:59:00', 'I-5', 'Lane', '4, RShoulder', 4, { place: 'Lebec', start: '2026-11-13T14:59:00Z' });
const hornbrook = rec('T5YA-0001-2026-12-24-21:01:00', 'I-5', 'Full', 'All', 2, { open: true, dir: 'South', facility: 'Conventional Hwy', reopened: '2026-12-25T09:05:05Z' });
const ebbetts = rec('T4PA-0001-2026-12-15-10:30:00', 'SR-4', 'Full', 'All', 2, { open: true, facility: 'Conventional Hwy' });

test('the Grapevine case: lane number 4 closed on a 4-lane road is not a closed road', () => {
  assert.equal(closedBy(grapevine.lcs.closure), '');
  const r = compare([ours(grapevine, 'CL')], [grapevine], NOW);
  assert.equal(r.wrong.length, 1);
  assert.match(r.wrong[0].where, /I-5 .*Lebec/);
  assert.equal(compare([ours(grapevine, 'RW')], [grapevine], NOW).wrong.length, 0);
});

test('the order of the list does not matter', () => {
  for (const lanes of ['2, RShoulder', 'RShoulder, 2']) assert.equal(closedBy({ typeOfClosure: 'Lane', lanesClosed: lanes, totalExistingLanes: '2' }), '');
});

test('a real closure passes, and is reported when our pages miss it', () => {
  assert.equal(closedBy(ebbetts.lcs.closure), 'full');
  const ok = compare([ours(ebbetts, 'CL')], [ebbetts], NOW);
  assert.deepEqual([ok.wrong.length, ok.missed.length, ok.ended.length, ok.checked], [0, 0, 0, 1]);
  assert.equal(compare([ours(ebbetts, 'RW')], [ebbetts], NOW).missed.length, 1);
  assert.equal(compare([], [ebbetts], NOW).missed.length, 1);
});

test('a closure that Caltrans has reopened or cancelled is reported while we still show it', () => {
  assert.equal(over(hornbrook.lcs.closure), 'reopened');
  assert.equal(compare([ours(hornbrook, 'CL')], [hornbrook], NOW).ended.length, 1);
  assert.equal(compare([], [hornbrook], NOW).missed.length, 0);
  const cancelled = rec('T215MB-0003', 'I-215', 'Lane', 'Left HOV, 1, 2, 3, 4', 5, { open: true, cancelled: true });
  assert.equal(closedBy(cancelled.lcs.closure), 'lanes');
  assert.equal(compare([ours(cancelled, 'CL')], [cancelled], NOW).ended.length, 1);
});

test('just reopened: our feed gets half an hour to catch up', () => {
  const fresh = rec('T1', 'SR-88', 'Full', 'All', 2, { open: true, reopened: '2026-12-25T20:30:00Z' });
  assert.equal(compare([ours(fresh, 'CL')], [fresh], NOW).ended.length, 0);
});

test('traffic taking turns through one lane is not a closed road', () => {
  const turns = rec('T395KA-0001', 'US-395', 'One-Way Traffic', '1, RShoulder', 1, { open: true, facility: 'Conventional Hwy' });
  assert.equal(compare([ours(turns, 'CL')], [turns], NOW).wrong.length, 1);
});

test('ramps and work that has not started are not reported as missing', () => {
  const ramp = rec('R1', 'I-5', 'Full', 'All', 1, { facility: 'On Ramp' }), later = rec('L1', 'I-5', 'Full', 'All', 2, { start: '2026-12-28T05:00:00Z' });
  assert.equal(compare([], [ramp, later], NOW).missed.length, 0);
});

test('other states: a closed road whose own words only mention a lane is reported', () => {
  const a = (headline, description) => ({ 'event-type-id': 'CL', headline, description, 'impact-desc': '' });
  assert.equal(lanesOnly([a('US-20 right lane closed', 'Construction work'), a('I-80 left shoulder closed', '')]).length, 2);
  assert.equal(lanesOnly([a('SR-20 North Cascades Highway closed for the winter', ''), a('I-90 all lanes closed', 'Use detour'), a('Road closed', 'Right lane closed earlier'), a('Avalanche control', 'Expect a stop')]).length, 0);
});

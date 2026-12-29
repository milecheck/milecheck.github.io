// Caltrans' road report on the storm pages: how old it is, when it's missing, and lane work that Caltrans hasn't confirmed.
//   node --test scripts/sierra-report.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { report, stormy, fromFixture } from './bake-sierra.mjs';
const S = createRequire(import.meta.url)('../assets/sierra-live.js'), FX = JSON.parse(fs.readFileSync(new URL('./sierra/fixture-2026-12-28.json', import.meta.url)));
const NOW = Date.parse(FX.now), H = 3600e3, copy = (x) => JSON.parse(JSON.stringify(x)), text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const rep = (age, t = '1-way controlled traffic') => ({ at: NOW - age, items: [t], closed: /closed/i.test(t) ? [t] : [], chains: [] });
function run(rr, change) { const fx = copy(FX); if (change) change(fx); const { raw } = fromFixture(fx), M = S.build(raw, NOW, rr); return { M, row: S.roadRow(M.donner, NOW), donner: text(S.box(M, 'donner')), echo: text(S.box(M, 'echo')) }; }
const lane = (fx, o = {}) => { const r = copy(fx.lcs.data[0]), c = r.lcs.closure; Object.assign(r.lcs.location.begin, { beginRoute: 'US-50', beginMilepost: '51.379', beginLocationName: 'Five Mile Rd / Paul Bunyon Rd' }); Object.assign(r.lcs.location.end, { endRoute: 'US-50', endMilepost: '47.299' }); r.lcs.location.travelFlowDirection = 'West';
  Object.assign(c, { facility: 'Mainline', typeOfClosure: 'Lane', typeOfWork: 'Drainage Work', lanesClosed: '1, 2, RShoulder', totalExistingLanes: '2', code1097: { isCode1097: 'false' } }, o); c.closureTimestamp.closureStartEpoch = String((NOW - 7 * H) / 1e3); c.closureTimestamp.closureEndEpoch = String((NOW + 1.5 * H) / 1e3); fx.lcs.data.push(r); };

test('a report under an hour old needs no remark', () => { const r = run({ donner: rep(0.8 * H), echo: rep(0.8 * H) }); assert.equal(r.row.old, undefined); assert.doesNotMatch(r.donner, /missing|hours? old/); });
test('an older report says its age, also when the answer comes from it', () => {
  assert.equal(run({ donner: rep(2 * H), echo: null }).row.old, 'Our copy of Caltrans’ road report is 2 hours old.');
  const r = run({ donner: rep(2.4 * H, 'Is closed from Colfax to the Nevada state line'), echo: rep(0) });
  assert.equal(r.row.v, 'Closed in Caltrans’ road report'); assert.equal(r.row.old, 'This report is 2 hours old, so it may have changed.'); assert.match(r.echo, /I-80 instead\?.*That report is 2 hours old\./);
  assert.match(run({ donner: rep(1.2 * H), echo: null }).row.old, /is over an hour old\.$/);
});
test('a report over three hours old is not used, and the page says so with its time', () => {
  const r = run({ donner: rep(6.5 * H, 'Is closed from Colfax to the Nevada state line'), echo: rep(6.5 * H) });
  assert.equal(r.row.v, 'Road report missing'); assert.equal(r.row.s, 'warn'); assert.equal(r.row.old, 'We’re missing Caltrans’ road report. Our last copy is from Dec 27, 10:43 PM PT, too old to use.'.replace('Dec 27, 10:43 PM PT', S.at(NOW - 6.5 * H)));
  assert.match(r.donner, /Road Road report missing Caltrans’ other lists show no closure between Applegate and the Nevada line, but they can miss one\. Caltrans’ other lists, last checked .*We’re missing Caltrans’ road report.*Read Caltrans’ own report for I-80/);
  assert.match(r.echo, /We’re missing Caltrans’ road report/); assert.match(S.box(r.M, 'echo'), /href="https:\/\/roads\.dot\.ca\.gov\/\?roadnumber=50"/);
});
test('no report at all says so', () => assert.equal(run(null).row.old, 'We’re missing Caltrans’ road report. It didn’t answer us.'));
test('with the report missing, no line in either box says "No closure listed" as an answer', () => {
  const r = run(null); for (const t of [r.donner, r.echo]) assert.equal(t.replace(/No closure listed doesn’t mean the road is clear\./g, '').includes('No closure listed'), false);
  assert.match(r.donner, /US-50 instead\? .*Road report missing\. Caltrans’ other lists show no closure between Placerville and Meyers/); assert.match(r.echo, /I-80 instead\? .*Road report missing\./);
  assert.match(run({ donner: rep(0), echo: null }).donner, /No closure listed Between Applegate/); assert.match(run({ donner: rep(0), echo: null }).echo, /Road Road report missing/);
});
test('with the report missing, a closure or a failure from another source still leads', () => {
  const full = (fx) => lane(fx, { typeOfClosure: 'Full', lanesClosed: 'All', code1097: { isCode1097: 'true' } }), a = run(null, full);
  assert.equal(a.M.echo.road.v, 'Closed westbound'); assert.match(a.echo, /Closed westbound .*We’re missing Caltrans’ road report/); assert.match(a.donner, /Closed westbound\. At Five Mile Rd/);
  assert.equal(run(null, (fx) => lane(fx, { typeOfClosure: 'Full', lanesClosed: 'All' })).M.echo.road.v, 'A closure is scheduled now');
  assert.equal(run(null, (fx) => { fx.lcs = null; }).M.donner.road.v, 'Unknown right now');
  assert.match(run(null, (fx) => { fx.cc = null; }).donner, /Road report missing Caltrans’ closure list shows none between .*, but the chain list, which also shows closures, isn’t answering\./);
  assert.match(run(null, (fx) => lane(fx)).echo, /Road report missing .*Lane work is scheduled westbound/);
});
test('while the report is still loading the page says "Checking now", but a closure does not wait for it', () => {
  const M = run(null).M, w = { wait: { rr: true } }; assert.match(text(S.box(M, 'donner', w)), /Road Checking now/); assert.match(text(S.box(M, 'donner', w)), /US-50 instead\? Checking now/);
  assert.match(text(S.box(run({ donner: rep(0), echo: rep(0) }).M, 'donner', w)), /No closure listed/);
  assert.match(text(S.box(run(null, (fx) => lane(fx, { typeOfClosure: 'Full', lanesClosed: 'All', code1097: { isCode1097: 'true' } })).M, 'echo', w)), /Road Closed westbound/);
});
test('Dec 29, US-50: unconfirmed lane work is lane work, not a scheduled closure', () => {
  const r = run({ donner: rep(0), echo: rep(0) }, (fx) => lane(fx)); assert.equal(r.M.echo.road.v, 'No closure listed'); assert.equal(r.M.echo.lcs.unsure.length, 0);
  assert.match(r.echo, /No closure listed Between Placerville and Meyers\. Lane work is scheduled westbound at Five Mile Rd \/ Paul Bunyon Rd until Dec 28, .* PT\. Caltrans hasn’t confirmed that it’s started\./);
});
test('once Caltrans confirms every lane closed, or files a full closure, it still leads', () => {
  assert.equal(run(null, (fx) => lane(fx, { code1097: { isCode1097: 'true' } })).M.echo.road.v, 'Closed westbound');
  assert.equal(run(null, (fx) => lane(fx, { typeOfClosure: 'Full', lanesClosed: 'All' })).M.echo.road.v, 'A closure is scheduled now');
});
test('a road that could not be read keeps its last copy, with its old time', () => {
  const a = rep(5 * H), b = rep(0); assert.deepEqual(JSON.parse(report({ donner: null, echo: b }, { donner: a, echo: a })), { donner: a, echo: b }); assert.deepEqual(JSON.parse(report({ donner: null, echo: null }, null)), { donner: null, echo: null });
});
test('the job stays on for a storm and goes home on a quiet day', () => {
  const quiet = (fx) => { fx.al_donner.features = []; fx.al_echo.features = []; for (const k of ['gr_donner', 'gr_echo']) fx[k].properties.snowfallAmount.values.forEach((v) => { v.value = 0; }); fx.cc.data.forEach((r) => { r.cc.statusData.status = 'R-0'; }); };
  const none = { donner: rep(0), echo: rep(0) }; assert.match(stormy(run(none).M), /I-80: snow alert/); assert.equal(stormy(run(none, quiet).M), ''); assert.equal(stormy(run(null, quiet).M), '');
  assert.match(stormy(run({ ...none, echo: rep(0, 'Is closed at Meyers') }, quiet).M), /^US-50: Closed in Caltrans/);
});

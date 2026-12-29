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
  assert.equal(r.row.v, 'No closure listed'); assert.equal(r.row.old, 'We’re missing Caltrans’ road report. Our last copy is from Dec 27, 10:43 PM PT, too old to use.'.replace('Dec 27, 10:43 PM PT', S.at(NOW - 6.5 * H)));
  assert.match(r.donner, /We’re missing Caltrans’ road report/); assert.match(r.echo, /We’re missing Caltrans’ road report/);
});
test('no report at all says so', () => assert.equal(run(null).row.old, 'We’re missing Caltrans’ road report. It didn’t answer us.'));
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
  const none = { donner: rep(0), echo: rep(0) }; assert.match(stormy(run(none).M), /I-80: snow alert/); assert.equal(stormy(run(none, quiet).M), '');
  assert.match(stormy(run({ ...none, echo: rep(0, 'Is closed at Meyers') }, quiet).M), /^US-50: Closed in Caltrans/);
});

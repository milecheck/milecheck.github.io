// The Donner / Echo answer box. Real readings from Dec 28, 2026, then the same readings changed into the cases a storm brings.
//   node --test scripts/sierra-live.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { closedBy } from './check-closures.mjs';
const S = createRequire(import.meta.url)('../assets/sierra-live.js');
const FX = JSON.parse(fs.readFileSync(new URL('./sierra/fixture-2026-12-28.json', import.meta.url)));
const NOW = Date.parse(FX.now), H = 3600e3;
const copy = (x) => JSON.parse(JSON.stringify(x));
const text = (h) => h.replace(/<[^>]+>/g, ' ').replace(/&middot;/g, '·').replace(/&quot;/g, '"').replace(/\s+/g, ' ');
// change(fx) edits a copy of the readings. Set a key to null for a source that failed.
function run(change, { now = NOW, rr } = {}) {
  const fx = copy(FX); if (change) change(fx);
  const raw = {}; for (const k of ['cc', 'lcs', 'cms', 'inc', 'al_donner', 'al_echo', 'gr_donner', 'gr_echo']) raw[k] = fx[k] ? { j: fx[k], t: NOW } : { j: null, t: NaN };
  if (rr === undefined) rr = { donner: S.roadReport(fx.roads80, S.ROADS.donner), echo: S.roadReport(fx.roads50, S.ROADS.echo) };
  const M = S.build(raw, now, rr); return { M, donner: text(S.box(M, 'donner')), echo: text(S.box(M, 'echo')) };
}
const points = (fx, route, lo, hi, dir) => fx.cc.data.filter((r) => r.cc.location.route === route && +r.cc.location.milepost >= lo && +r.cc.location.milepost <= hi && (!dir || r.cc.location.direction === dir));
const set = (rows, status, statusDescription) => { assert.ok(rows.length, 'no checkpoint matched'); rows.forEach((r) => { r.cc.statusData.status = status; r.cc.statusData.statusDescription = statusDescription || ''; }); };
const closure = (fx, o) => { const r = copy(fx.lcs.data[0]), c = r.lcs.closure; c.closureTimestamp.closureStartEpoch = String((NOW - 2 * H) / 1e3); c.closureTimestamp.closureEndEpoch = String((NOW + 5 * H) / 1e3); c.code1097.isCode1097 = 'true'; Object.assign(c, o); fx.lcs.data.push(r); return r; };

test('Dec 28, 5:14 AM: nothing closed, no chains, watch and advisory, worst window from the forecast', () => {
  const r = run();
  assert.equal(r.M.donner.road.v, 'No closure listed'); assert.equal(S.chainRow(r.M.donner).v, 'None posted');
  assert.equal(S.alertRow(r.M.donner).v, 'Winter Storm Watch');
  assert.equal(S.whenRow(r.M.donner).v, 'Worst: Tue Dec 29, 4 PM to Wed Dec 30, 4 PM'); assert.equal(S.whenRow(r.M.echo).v, 'Worst: Tue Dec 29, 10 PM to Wed Dec 30, 10 PM');
  assert.match(r.donner, /US-50 instead\? Same storm, not a way around it/); assert.match(r.echo, /I-80 instead\? Same storm, not a way around it/);
  assert.match(r.donner, /Caltrans, last checked Dec 28, 5:13 AM PT/);
});
// Seen live on Dec 28, 1:39 PM: two inches that night led the Echo page while feet of snow were due the next evening.
test('a small round tonight never hides the big one after it', () => {
  const iso = (h) => new Date(Math.floor(NOW / H) * H + h * H).toISOString(), r = run((fx) => {
    fx.gr_echo.properties.snowfallAmount.values = [{ validTime: iso(2) + '/PT12H', value: 51 }, { validTime: iso(14) + '/PT12H', value: 0 }, { validTime: iso(26) + '/PT48H', value: 1600 }, { validTime: iso(74) + '/PT24H', value: 0 }, { validTime: iso(98) + '/PT12H', value: 60 }];
  }), w = S.whenRow(r.M.echo);
  assert.equal(r.M.echo.fc.spells.length, 3); assert.equal(w.v, 'Worst: Tue Dec 29, 7 AM to Wed Dec 30, 7 AM');
  assert.match(w.sub, /^About 31 inches .*Before that, about 2 inches from Mon Dec 28, 7 AM to Mon Dec 28, 7 PM\. The next round starts about Fri Jan 1, 7 AM\.$/);
  assert.match(r.donner, /US-50 instead\?.*About 63 inches/);
});
test('it never says open or safe', () => {
  for (const t of [run().donner, run().echo]) assert.doesNotMatch(t.replace(/What the weather service says.*/, ''), /\bis open\b|\bsafe\b|good to go/i);
});
test('R2 eastbound: the level, where, and what it means for each drive', () => {
  const r = run((fx) => set(points(fx, 'I-80', 160, 180, 'East'), 'R-2', 'x')), c = S.chainRow(r.M.donner);
  assert.equal(c.v, 'R2 is up'); assert.match(c.sub, /^Eastbound: R2 at \d+ checkpoints, .+ to .+\.$/);
  assert.match(r.donner, /Two-wheel drive: chains on\./); assert.match(r.donner, /AWD and 4WD: no chains on if all four tires are snow-tread\. You must still carry them\./);
  assert.match(r.echo, /I-80 instead\?.*Chains: R2 is up\./);
});
test('R1 and R2 at once: the higher one leads, both are named', () => {
  const r = run((fx) => { set(points(fx, 'I-80', 160, 175, 'East'), 'R-1', 'x'); set(points(fx, 'I-80', 176, 181, 'East'), 'R-2', 'x'); }), c = S.chainRow(r.M.donner);
  assert.equal(c.v, 'R2 is up'); assert.match(c.sub, /R2 .*R1 /);
});
test('R1 modified and R3', () => {
  assert.equal(S.chainRow(run((fx) => set(points(fx, 'US-50', 60, 110), 'R-1 Modified', 'x')).M.echo).v, 'R1 (modified) is up');
  const r = run((fx) => set(points(fx, 'I-80', 160, 180), 'R-3', 'x')); assert.match(r.donner, /R3 is up.*Every vehicle: chains on, no exceptions/);
});
test('closed at a checkpoint (RC) closes the road, and the chain level elsewhere still shows', () => {
  const r = run((fx) => { set(points(fx, 'I-80', 176, 181, 'East'), 'RC', 'Closed to traffic.'); set(points(fx, 'I-80', 160, 170, 'East'), 'R-2', 'x'); });
  assert.equal(r.M.donner.road.v, 'Closed'); assert.equal(r.M.donner.road.s, 'bad'); assert.equal(S.chainRow(r.M.donner).v, 'R2 is up');
  assert.match(r.donner, /"Closed to traffic\."/); assert.match(r.echo, /I-80 instead\?.*Closed\./);
});
test('traffic held (HT) is a hold, not a closure', () => {
  const r = run((fx) => set(points(fx, 'I-80', 176, 181, 'East'), 'HT', 'All traffic held.')); assert.equal(r.M.donner.road.v, 'Traffic is being held');
});
test('truck rules are for trucks and never raise the level for cars', () => {
  const r = run((fx) => set(points(fx, 'I-80', 176, 181, 'East'), 'TS', 'Trucks are being screened.')), c = S.chainRow(r.M.donner);
  assert.equal(c.v, 'None posted'); assert.match(c.sub, /Trucks have their own rules/); assert.equal(r.M.donner.road.v, 'No closure listed');
});
test('a code we don’t know shows in Caltrans’ words, never as none', () => {
  const c = S.chainRow(run((fx) => set(points(fx, 'I-80', 176, 181, 'East'), 'R-9X', 'Something new.')).M.donner);
  assert.equal(c.v, 'Restriction posted'); assert.deepEqual(c.means, ['Caltrans says: "Something new."']);
});
test('checkpoints that don’t report are counted, and if none report the level is unknown', () => {
  assert.match(S.chainRow(run((fx) => set(points(fx, 'I-80', 176, 181, 'East'), 'Not Reported')).M.donner).sub, /\d+ more didn’t report/);
  assert.equal(S.chainRow(run((fx) => set(points(fx, 'I-80', 0, 999), 'Not Reported')).M.donner).v, 'Unknown right now');
});
test('one lane closed is not a closed road: "lane 4" is a lane number, not a count', () => {
  const r = run((fx) => closure(fx, { typeOfClosure: 'Lane', lanesClosed: '4', totalExistingLanes: '4' })); assert.equal(r.M.donner.road.v, 'No closure listed');
});
test('a full closure in place, with its end time', () => {
  const r = run((fx) => closure(fx, { typeOfClosure: 'Full', lanesClosed: 'All', typeOfWork: 'Avalanche Control' }));
  assert.equal(r.M.donner.road.v, 'Closed eastbound'); assert.match(r.donner, /avalanche control\. Caltrans has it ending/);
});
test('every numbered lane closed is closed; picked up, cancelled, ended or rest-area closures are not', () => {
  assert.equal(run((fx) => closure(fx, { lanesClosed: '1, 2', totalExistingLanes: '2' })).M.donner.road.s, 'bad');
  const full = { typeOfClosure: 'Full', lanesClosed: 'All' };
  for (const more of [{ code1098: { isCode1098: 'true' } }, { code1022: { isCode1022: 'true' } }, { facility: 'Rest Area' }, { facility: 'Off Ramp' }]) assert.equal(run((fx) => closure(fx, { ...full, ...more })).M.donner.road.v, 'No closure listed', JSON.stringify(more));
});
test('a closure on the calendar that Caltrans hasn’t confirmed is not called closed', () => {
  assert.equal(run((fx) => closure(fx, { typeOfClosure: 'Full', lanesClosed: 'All', code1097: { isCode1097: 'false' } })).M.donner.road.v, 'A closure is scheduled now');
});
test('a sign that says I-80 is closed is passed on as a sign; a sign about another road is not', () => {
  const put = (words) => (fx) => { const m = fx.cms.data.find((r) => r.cms.location.route === 'I-80' && +r.cms.location.milepost > 125 && +r.cms.location.milepost < 212).cms.message; m.phase1.phase1Line1 = words; m.phase1.phase1Line2 = m.phase1.phase1Line3 = ''; };
  assert.equal(run(put('I-80 CLOSED AT COLFAX')).M.donner.road.v, 'A road sign says closed');
  assert.equal(run(put('HWY 89 CLOSED')).M.donner.road.v, 'No closure listed');
});
test('Caltrans’ own road report: a closure counts, a ramp doesn’t', () => {
  const at = NOW - 60e3, rr = (t) => ({ donner: { at, items: [t], closed: [t], chains: [] }, echo: null });
  assert.equal(run(null, { rr: rr('Is closed from Colfax to the Nevada state line') }).M.donner.road.v, 'Closed in Caltrans’ road report');
  const html = (t) => '<em>as of Monday, December 28, 2026 at 5:14 AM.</em><h3>I 80</h3><p><strong>[IN THE SIERRA NEVADA]</strong><br>' + t + '</p>';
  assert.equal(S.roadReport(html('Is closed from Colfax to the Nevada State Line - Due to snow'), S.ROADS.donner).closed.length, 1);
  assert.equal(S.roadReport(html('The eastbound off-ramp to Kingvale is closed'), S.ROADS.donner).closed.length, 0);
  assert.equal(S.roadReport(html('Chains are required on all vehicles except 4-wheel-drive'), S.ROADS.donner).chains.length, 1);
});
// Caltrans' road page on Dec 28 at 10:10 PM. The live page called this "Closed", in red, for everyone.
const DEC28 = { i80: ['**For Eastbound Traffic: Eastbound traffic is being held 3.4 mi east of Gold Run (Placer Co) - Due to spinouts',
  'Is closed to eastbound single drive axle tractor-semitrailers towing double trailers at Applegate (Placer Co) - Due to snow - Single drive axle tractor-semitrailers towing double trailers are advised to use an alternate route',
  'Is closed to westbound single drive axle tractor-semitrailers towing double trailers at Mogul (Washoe Co) - Due to snow - Single drive axle tractor-semitrailers towing double trailers are advised to use an alternate route'],
us50: ['Is closed to all tractor-semitrailer combinations from 1.5 mi west of Kyburz to Meyers (Eldorado Co) - Due to a disabled big rig - All tractor-semitrailer combinations are advised to use an alternate route'] };
test('a closure for some trucks is not a closed road, and a hold in the road report is shown', () => {
  const at = NOW - 60e3, go = (d, e, t = at) => run(null, { rr: { donner: { at: t, items: d, closed: d }, echo: { at: t, items: e, closed: e } } }); // closed: as saved by the first version
  let r = go(DEC28.i80, DEC28.us50);
  assert.equal(r.M.donner.road.v, 'Traffic is being held'); assert.match(r.donner, /"Eastbound traffic is being held 3\.4 mi east of Gold Run \(Placer Co\) - Due to spinouts"/);
  assert.equal(r.M.echo.road.v, 'Closed to some trucks'); assert.equal(r.M.echo.road.s, 'warn'); assert.match(r.echo, /No closure is listed for cars\. Caltrans’ road report says: "Is closed to all tractor-semitrailer combinations from 1\.5 mi west of Kyburz to Meyers \(Eldorado Co\) - Due to a disabled big rig"\./);
  assert.match(r.donner, /US-50 instead\? .*Closed to some trucks\. No closure is listed for cars/); assert.doesNotMatch(r.donner + r.echo, /Closed in Caltrans/);
  r = go(DEC28.i80.slice(1), []); assert.equal(r.M.donner.road.v, 'Closed to some trucks'); assert.match(r.donner, /at Applegate .* and "Is closed to westbound .* at Mogul/);
  assert.equal(go(DEC28.i80, [], NOW - 100 * 60e3).M.donner.road.v, 'Closed to some trucks'); // a hold that old may be over
});
test('a real closure is never softened to a truck one', () => {
  const at = NOW - 60e3;
  for (const t of ['Is closed from Colfax to the Nevada State Line - Due to a jackknifed big rig', 'Is closed at Applegate - Due to multiple spun out tractor-semitrailers', 'Is closed to all traffic from Colfax to Truckee - Due to snow - Trucks are advised to use an alternate route',
    'Is closed to all vehicles except trucks with chains at Colfax', 'Is closed to through traffic at Colfax - Trucks must turn around', 'Is closed to all cars and trucks at Colfax', 'Is closed to tractor-semitrailers at Applegate - Is closed to all traffic at Colfax', 'Eastbound is closed at Colfax - Trucks are being turned around'])
    assert.equal(run(null, { rr: { donner: { at, items: [t, DEC28.i80[0], DEC28.i80[1]] }, echo: null } }).M.donner.road.v, 'Closed in Caltrans’ road report', t);
});
test('each source that fails says so on its own row, and nothing old is shown', () => {
  const cc = run((fx) => { fx.cc = null; }); assert.match(cc.donner, /Chains Unknown right now/); assert.equal(cc.M.donner.road.s, 'unknown'); assert.match(cc.donner, /chain list, which also shows closures, isn’t answering/);
  assert.match(run((fx) => { fx.lcs = null; }).donner, /Road Unknown right now/);
  assert.match(run((fx) => { fx.al_donner = null; }).donner, /Warning Unknown right now/);
  assert.match(run((fx) => { fx.gr_donner = null; }).donner, /When to go Unknown right now/);
});
test('a feed that answers with an old file is unknown too, with the time of its last answer', () => {
  const r = run(null, { now: NOW + 2 * H }); assert.match(r.donner, /Road Unknown right now/); assert.match(r.donner, /Chains Unknown right now/); assert.match(r.donner, /Last answer Dec 28, 5:13 AM PT/); assert.match(r.donner, /Warning Unknown right now/);
});
test('the storm wording goes away by itself', () => {
  const later = NOW + 8 * 24 * H, r = run((fx) => {
    const shift = (rows, key) => rows.forEach((x) => { x[key].recordTimestamp = { recordDate: '2027-01-05', recordTime: '05:14:00' }; }); shift(fx.cc.data, 'cc'); shift(fx.lcs.data, 'lcs'); shift(fx.cms.data, 'cms');
    for (const k of ['donner', 'echo']) { fx['al_' + k].features = []; const p = fx['gr_' + k].properties; p.updateTime = new Date(later - H).toISOString(); p.snowfallAmount.values = [{ validTime: new Date(later - H).toISOString() + '/P5D', value: 0 }]; }
  }, { now: later });
  // The alerts were "fetched" 8 days ago in this run, so read them as fresh.
  const M = r.M; assert.equal(M.donner.storm, false); assert.equal(S.whenRow(M.donner).v, 'No real snow in the forecast');
  assert.doesNotMatch(r.donner, /Same storm|If your trip can move/);
});
test('an alert that has ended is dropped, even if the feed still lists it', () => { assert.equal(S.alerts(FX.al_donner, Date.parse('2027-01-03T00:00:00Z'), Date.parse('2027-01-03T00:00:00Z')).all.length, 0); });
test('Caltrans clock times are Pacific, winter and summer', () => { assert.equal(S.pt('2026-12-28', '05:14:00'), Date.parse('2026-12-28T13:14:00Z')); assert.equal(S.pt('2026-07-01', '05:14:00'), Date.parse('2026-07-01T12:14:00Z')); });
test('closures are read the same way as in the daily Caltrans check', () => {
  for (const c of [{ typeOfClosure: 'Full' }, { typeOfClosure: 'Lane', lanesClosed: '4', totalExistingLanes: '4' }, { typeOfClosure: 'Lane', lanesClosed: '1, 2', totalExistingLanes: '2' }, { typeOfClosure: 'One-Way Traffic', lanesClosed: 'All' }, { typeOfClosure: 'Lane', lanesClosed: 'All' }, { lanesClosed: 'HOV, 1', totalExistingLanes: '2' }, {}]) assert.equal(S.closedBy(c), closedBy(c), JSON.stringify(c));
});
test('text from the feeds can’t add markup to the page', () => {
  const r = run((fx) => { fx.al_donner.features[0].properties.event = '<img src=x onerror=1>'; }); assert.doesNotMatch(S.box(r.M, 'donner'), /<img src=x/);
});
test('Caltrans\' white "Temporarily Unavailable" card is not a picture; a whiteout and a dark road are', () => {
  const px = (white, navy, rest) => [...Array(white).fill([254, 254, 254, 255]), ...Array(navy).fill([10, 10, 130, 255]), ...Array(rest).fill([60, 62, 66, 255])].flat();
  assert.equal(S.isCard(px(90, 6, 4)), true); assert.equal(S.isCard(px(100, 0, 0)), false); assert.equal(S.isCard(px(80, 0, 20)), false); assert.equal(S.isCard(px(2, 0, 98)), false); assert.equal(S.isCard([]), false);
});

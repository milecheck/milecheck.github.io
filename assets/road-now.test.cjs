// Run: node --test assets/road-now.test.cjs   (real feed text, read 2026-12-30)
const test = require('node:test'), A = require('node:assert/strict'), R = require('./road-now.js');
const NOW = Date.parse('2026-12-30T21:10:00Z'), T = '2026-12-30T18:00:00Z';
const rec = (id, o, type = 'CL', dir = '') => ({ 'event-type-id': type, headline: '', description: '', 'start-time': T, 'end-time': '', location: { 'route-id': id, direction: dir, 'start-location': {} }, ...o });
const one = (st, r) => R.read(r, st, NOW), kind = (st, r) => (one(st, r) || {}).kind || null;
test('emergency closures make the top list', () => {
  A.equal(kind('VT', rec('I-91', { description: 'TRAFFIC ALERT: I-91 Southbound mile marker 95 in Fairlee, between exits 16 and 15, is CLOSED to all traffic due to a jackknifed TT Unit.' }, 'OT')), 'closed');
  A.equal(kind('PA', rec('I-78', { headline: 'CRASH (Multi-Vehicle) on I-78 Westbound At MM 74. All Lanes Blocked, Left Shoulder Blocked, Right Shoulder Open.' }, 'OT')), 'closed');
  A.equal(kind('OR', rec('OR273', { headline: 'Winter conditions have closed the road. Use an alternate route.' }, 'WT')), 'closed');
});
test('partial, planned, unexplained, ended and future closures stay out of it', () => {
  for (const [st, r] of [
    ['IL', rec('I-90', { headline: 'Closed between I-90/I-94 Western Split and Ohio St/Exit 50B - Closed.' })],
    ['CA', rec('I-580', { headline: 'Road Closed \u2014 I-580 WB', description: 'CLOSURE of a Road', id: 'CA-chp-1' })],
    ['IN', rec('I-465', { headline: 'I-465 \u2014 cleared', description: 'Cleared' })],
    ['NC', rec('US-64', { headline: 'Crash on ramp from US 64 to NC 109. All lanes closed.' })],
    ['MD', rec('I-270', { headline: 'Crash. Right lane closed' }, 'AC')],
    ['FL', rec('US-1', { headline: 'Bridge Up on US-1. All lanes blocked' })],
    ['TX', rec('I-10', { headline: 'The roadway is closed due to construction.' })],
    ['WA', rec('SR 90', { headline: 'The RV dump station is now closed for the winter season.' })],
    ['OR', rec('US20', { headline: 'Rest area closed for the season.' })],
    ['PA', rec('I-78', { headline: 'Crash. All lanes blocked', 'end-time': '2026-12-30T20:00:00Z' })],
    ['PA', rec('I-78', { headline: 'Crash. All lanes blocked', 'start-time': '2026-12-31T20:00:00Z' })],
    ['CA', rec('I-80', { headline: 'UNSTABLE SNOW US-50 CLOSED AT SLY PARK' }, 'OT')],
  ]) A.equal(kind(st, r), null, st + ' ' + r.headline);
});
test('a truck ban is "closed to trucks", never a full closure', () => {
  const e = one('NV', rec('I-80', { description: 'Minor Traffic alert on I-80 Westbound Near Gold Ranch Rd. All lanes blocked - use other routes. Start time: 12/30/2026 12:13 PM. Public Details: ALL TRUCK TRAFFIC IS BEING TURNED AROUND AT STATELINE PER CALTRANS// NO ESTIMATED TIME OF REOPENING.' }));
  A.equal(e.kind, 'trucks'); A.equal(e.who, 'trucks'); A.match(e.text, /turned around at stateline per Caltrans/); A.doesNotMatch(e.text, /12:13/);
  A.equal(one('NV', rec('NV-431', { description: 'Commercial vehicles prohibited over Mt Rose Summit due to weather conditions.' }, 'HZ')).who, 'commercial vehicles');
  A.equal(kind('NM', rec('NM-152', { description: 'Trucks longer that 40 feet in length are PROHIBITED on this section. THIS IS A PERMANENT ALERT.' }, 'HZ')), null);
});
test('chain rules name who they apply to', () => {
  A.deepEqual(R.chainRules('Traction Tires Required, Chains required on Vehicles over 10,000 gross vehicle weight.  Oversize Vehicles Prohibited.'), [['Trucks over 10,000 lb', 'Chains required'], ['Passenger vehicles', 'Traction tires required']]);
  A.deepEqual(R.chainRules('Chains required. Traction tires allowed in place of chains on vehicles under 10,000 GVW and not towing. Vehicles towing must use chains.')[1], ['Passenger vehicles, not towing', 'Chains or traction tires required']);
  A.deepEqual(R.chainRules('Chains Required on vehicles towing or over 10,000 GVW.'), [['Trucks over 10,000 lb, and anyone towing', 'Chains required']]);
  A.deepEqual(R.chainRules('Traction Tires Required'), [['All vehicles', 'Traction tires required']]);
  A.equal(R.chainRules('Chains required on all vehicles except all wheel drive')[0][0], 'All vehicles');
  A.equal(R.chainRules('Passenger vehicle traction law in effect')[0][1], 'Traction law in effect');
  A.equal(R.chainRules('x', 3)[0][0], 'All vehicles');
});
test('advice is not a requirement', () => {
  for (const t of ['Traction Tires Advised, Oversize Vehicles Prohibited.', 'Carry chains or traction tires.', 'Snow Chains Recommended', 'HWY 89 CHAIN INFO TUNE TO 1610 AM', 'Chains not required', 'No restrictions', 'Chains may be required']) A.equal(R.chainRules(t), null, t);
});
test('winter and long closures go below the map', () => {
  A.equal(kind('WA', rec('SR 20', { headline: 'SR 20 North Cascades Highway is closed for the winter from milepost 134.' })), 'winter');
  A.equal(kind('GA', rec('GA-4', { headline: 'Road construction on SR 4. All lanes closed.', 'start-time': '2026-11-01T00:00:00Z' })), 'long');
});
test('a season closure written the long way is winter, and a partial feed says so', () => {
  A.equal(kind('WA', rec('SR 123', { headline: 'Beginning 10 a.m. Wednesday, Nov. 17, State Route 123/Cayuse Pass is closed from State Route 410 (milepost 16) to south of Stevens Canyon Road (milepost 2) for the season.', 'start-time': '2026-11-17T00:00:00Z' })), 'winter');
  A.match(R.stateHtml({ now: [] }, { dot: 'Caltrans', chains: true, partial: true }), /in the part of the Caltrans feed that loaded/);
  A.match(R.failed('WYDOT', 'https://x'), /not an all-clear/);
});
test('one card per road and rule, interstates first', () => {
  const c = (id, dir, county) => rec(id, { 'chain-level': 2, headline: 'Chain control R-2', location: { 'route-id': id, direction: dir, 'start-location': { 'start-county': county } } }, 'WE');
  const m = R.state('CA', { 'incident-reports': [c('SR-89', 'NB', 'Sierra'), c('I-80', 'EB', 'Placer'), c('I-80', 'WB', 'Nevada')] }, null, NOW);
  A.deepEqual(m.now.map((e) => e.route), ['I-80', 'SR 89']); A.equal(m.now[0].dir, ''); A.deepEqual(m.now[0].counties, ['Placer', 'Nevada']);
});
test('Washington route numbers become the signs on the road', () => { A.equal(R.route('SR 405', 'WA'), 'I-405'); A.equal(R.route('SR 12', 'WA'), 'US 12'); A.equal(R.route('SR 12', 'CA'), 'SR 12'); });
test('a bad payload throws, a quiet feed never says open, feed text is escaped', () => {
  A.throws(() => R.state('WA', { error: 1 }, null, NOW));
  const h = R.stateHtml({ now: [] }, { dot: 'WSDOT', chains: true }); A.match(h, /No emergency closures or chain requirements are listed in the WSDOT feed/); A.doesNotMatch(h, /\bopen\b|clear\b/i);
  const m = R.state('PA', { 'incident-reports': [rec('I-78', { headline: 'Crash <img src=x onerror=1> "a" & b. All lanes blocked' })] }, null, NOW); A.doesNotMatch(R.stateHtml(m, { dot: 'PennDOT', now: NOW }), /<img/);
});

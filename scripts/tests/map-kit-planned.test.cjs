// A closure that has not started must not be drawn as closed, and DOT text must not show web codes.
const { test } = require('node:test'); const assert = require('node:assert/strict'); const fs = require('node:fs'), path = require('node:path');
const kit = fs.readFileSync(path.join(__dirname, '../../assets/map-kit.js'), 'utf8');
const src = kit.slice(kit.indexOf('    function when(v)'), kit.indexOf('    // A closure or work zone with a start and end draws'));
const make = new Function('clean', 'ok', 'e', 'src', 'mpLabel', "var ICON_OF={RW:'work'};" + src + '\nreturn incidents;');
const incidents = make(String, () => true, String, () => '', String);
const rep = (o) => ({ 'incident-reports': [{ 'event-type-id': 'CL', headline: 'I-5 closed', location: { 'start-location': { 'start-lat': 47, 'start-long': -122 } }, ...o }] });
const iso = (ms) => new Date(Date.now() + ms).toISOString();
test('a closure in force is a closure', () => { assert.equal(incidents(rep({ 'start-time': iso(-36e5) }), true, 'WA')[0].mi, 'closure'); assert.equal(incidents(rep({}), true, 'WA').length, 1); });
test('a closure that starts later is an alert with its start time', () => {
  const d = rep({ 'start-time': iso(864e5) }); assert.equal(incidents(d, true, 'WA').length, 0);
  const a = incidents(d, false, 'WA'); assert.equal(a[0].mi, 'work'); assert.match(a[0].html, /Planned closure.*Starts/);
});
test('a start time in seconds is read too', () => assert.equal(incidents(rep({ 'start-time': Math.floor(Date.now() / 1000) + 9000 }), true, 'WA').length, 0));
test('a report that ended over a day ago is not drawn', () => assert.equal(incidents(rep({ 'end-time': iso(-2 * 864e5) }), true, 'WA').length, 0));

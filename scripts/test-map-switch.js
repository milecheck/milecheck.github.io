// Decision-logic tests for assets/map-switch.js. Run: node scripts/test-map-switch.js
const assert = require('assert');
const { decide } = require('../assets/map-switch.js');
const shipped = require('../assets/map-switch.json');
const clone = (o) => JSON.parse(JSON.stringify(o));
const ctx = (path, extra) => Object.assign({ path, override: null, bucket: 0 }, extra || {});
let n = 0;
const t = (name, got, engine, reason) => { assert.strictEqual(got.engine, engine, name + ' engine ' + JSON.stringify(got)); if (reason) assert.strictEqual(got.reason, reason, name + ' reason'); n++; };

// shipped config: every group old map, whatever the bucket
['/road-conditions/washington/', '/cameras/washington/', '/passes/blewett/', '/corridors/i-90/', '/ski/crystal-mountain/', '/bridges/alabama/', '/ferries/x/', '/', '/report/'].forEach((p) => t('default ' + p, decide(shipped, ctx(p)), 'esri'));
t('shipped kill off', decide(shipped, ctx('/passes/blewett/', { override: 'own' })), 'own', 'override-own'); // test override works
const on = clone(shipped); on.groups.passes.engine = 'own';
t('group on', decide(on, ctx('/passes/blewett/')), 'own', 'group-own');
t('other group stays', decide(on, ctx('/cameras/washington/')), 'esri', 'group-esri');
t('ungrouped page', decide(on, ctx('/report/')), 'esri', 'no-group');
const kill = clone(on); kill.killSwitch = true;
t('kill beats group', decide(kill, ctx('/passes/blewett/')), 'esri', 'kill-switch');
t('kill beats ?map=own', decide(kill, ctx('/passes/blewett/', { override: 'own' })), 'esri', 'kill-switch');
t('?map=esri wins', decide(on, ctx('/passes/blewett/', { override: 'esri' })), 'esri', 'override-esri');
const off = clone(on); off.groups.passes.pageOff = ['/passes/blewett/'];
t('page off', decide(off, ctx('/passes/blewett/')), 'esri', 'page-off');
t('page off only that page', decide(off, ctx('/passes/snoqualmie/')), 'own');
const st = clone(on); st.groups['road-conditions'].engine = 'own'; st.groups['road-conditions'].states = ['washington'];
t('state on', decide(st, ctx('/road-conditions/washington/')), 'own');
t('state off', decide(st, ctx('/road-conditions/oregon/')), 'esri', 'state-off');
const pct = clone(on); pct.groups.passes.percent = 10;
t('bucket in', decide(pct, ctx('/passes/blewett/', { bucket: 9 })), 'own');
t('bucket out', decide(pct, ctx('/passes/blewett/', { bucket: 10 })), 'esri', 'bucket-out');
t('percent 0', decide(Object.assign(clone(on), {}), ctx('/passes/x/', { bucket: 0 })), 'own');
const zero = clone(on); zero.groups.passes.percent = 0;
t('percent 0 off', decide(zero, ctx('/passes/blewett/', { bucket: 0 })), 'esri', 'bucket-out');
t('null config', decide(null, ctx('/passes/blewett/')), 'esri', 'no-config');
t('garbage config', decide({}, ctx('/passes/blewett/')), 'esri', 'no-config');
t('page can not beat state off', decide(st, ctx('/road-conditions/oregon/', { override: null })), 'esri');
assert.strictEqual(decide(on, ctx('/passes/blewett/')).neverEsri, true); n++;
const nev = clone(on); nev.groups.passes.neverEsri = false;
assert.strictEqual(decide(nev, ctx('/passes/blewett/')).neverEsri, false); n++;
// the shipped file must keep the safe defaults
assert.strictEqual(shipped.killSwitch, false);
Object.keys(shipped.groups).forEach((g) => { assert.strictEqual(shipped.groups[g].engine, 'esri', g); assert.strictEqual(shipped.groups[g].neverEsri, true, g); n++; });
console.log('map-switch decision tests: ' + n + ' passed');

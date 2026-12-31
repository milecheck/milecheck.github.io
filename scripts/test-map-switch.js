// Decision-logic tests for assets/map-switch.js. Run: node scripts/test-map-switch.js
const assert = require('assert');
const { decide } = require('../assets/map-switch.js');
const shipped = require('../assets/map-switch.json');
const clone = (o) => JSON.parse(JSON.stringify(o));
const ctx = (path, extra) => Object.assign({ path, override: null, bucket: 0 }, extra || {});
let n = 0;
const t = (name, got, engine, reason) => { assert.strictEqual(got.engine, engine, name + ' engine ' + JSON.stringify(got)); if (reason) assert.strictEqual(got.reason, reason, name + ' reason'); n++; };

// shipped config: state road pages and closures on our map (12/30), Canada and every other group on the old one
['/road-conditions/washington/', '/road-conditions/hawaii/', '/closures/', '/closures/us-101-hoh-river-bridge/'].forEach((p) => t('ours ' + p, decide(shipped, ctx(p)), 'own', 'group-own'));
['/road-conditions/', '/road-conditions/canada/', '/road-conditions/alberta/', '/road-conditions/british-columbia/', '/road-conditions/manitoba/'].forEach((p) => t('Canada stays ' + p, decide(shipped, ctx(p)), 'esri', 'page-off'));
['/cameras/washington/', '/passes/blewett/', '/corridors/i-90/', '/ski/crystal-mountain/', '/bridges/alabama/', '/ferries/x/', '/', '/report/'].forEach((p) => t('default ' + p, decide(shipped, ctx(p)), 'esri'));
t('override own works', decide(shipped, ctx('/passes/blewett/', { override: 'own' })), 'own', 'override-own');
t('override own cannot beat pageOff', decide((() => { const c = clone(shipped); c.groups.passes.pageOff = ['/passes/blewett/']; return c; })(), ctx('/passes/blewett/', { override: 'own' })), 'esri', 'page-off');
t('override own cannot beat state list', decide((() => { const c = clone(shipped); c.groups['road-conditions'].states = ['oregon']; return c; })(), ctx('/road-conditions/washington/', { override: 'own' })), 'esri', 'state-off');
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
const OURS = ['group1', 'road-conditions', 'closures']; // pages on our map get the old one back if ours fails
Object.keys(shipped.groups).forEach((g) => { assert.strictEqual(shipped.groups[g].engine, OURS.includes(g) ? 'own' : 'esri', g); assert.strictEqual(shipped.groups[g].neverEsri, !OURS.includes(g), g); n++; });
// group 1: exactly these 10 pages are on our map; their neighbours and parents are not
const g1 = shipped.groups.group1.paths;
assert.strictEqual(g1.length, 10); n++;
g1.forEach((p) => t('group1 on ' + p, decide(shipped, ctx(p)), 'own', 'group-own'));
['/bridges/washington/', '/cameras/washington/', '/cameras/', '/passes/snoqualmie/', '/ski/crystal-mountain/'].forEach((p) => t('group1 neighbour off ' + p, decide(shipped, ctx(p)), 'esri'));
const gk = clone(shipped); gk.killSwitch = true;
g1.forEach((p) => t('group1 kill ' + p, decide(gk, ctx(p)), 'esri', 'kill-switch'));
const gp = clone(shipped); gp.groups.group1.pageOff = [g1[0]];
t('group1 pageOff', decide(gp, ctx(g1[0])), 'esri', 'page-off');
// start-up watcher: only time on screen counts, each step gets its own clock, and the stalled step is named
const { watcher, STEPS } = require('../assets/map-switch.js');
const run = (steps) => { const out = []; const w = watcher(8000, (s) => out.push(s)); steps(w); return { w, out }; };
let r = run((w) => { w.next('start-map'); for (let i = 0; i < 400; i++) w.tick(250, true); }); // 100 s in a background tab
assert.deepStrictEqual(r.out, []); assert.strictEqual(r.w.hiddenMs, 100000); n++;
r = run((w) => { w.next('start-map'); for (let i = 0; i < 400; i++) w.tick(250, true); for (let i = 0; i < 40; i++) w.tick(250, false); });
assert.deepStrictEqual(r.out, ['start-map']); n++;
r = run((w) => { STEPS.slice(0, 4).forEach((s) => { w.next(s); for (let i = 0; i < 28; i++) w.tick(250, false); }); w.stop(); }); // 4 slow steps of 7 s each
assert.deepStrictEqual(r.out, []); n++;
r = run((w) => { STEPS.forEach((s) => { w.next(s); for (let i = 0; i < 28; i++) w.tick(250, false); }); }); // never longer than 4 times the limit in all
assert.strictEqual(r.out.length, 1); assert.strictEqual(r.w.total, 32000); n++;
r = run((w) => { w.next('first-tile'); w.next('load-pmtiles'); }); assert.strictEqual(r.w.step, 'first-tile'); n++;
console.log('map-switch decision tests: ' + n + ' passed');

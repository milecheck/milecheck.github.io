// patch-message-signs.mjs: a roadside message sign that says some road is closed is not itself a closure.
//
// Caltrans signs reach the feed as records named CA-CMS-<n>, type "OT", at the spot where the sign stands.
// On Dec 25, 2026 nineteen of them, on I-405, I-110, I-710, I-605, I-105 and SR-91, read "VINCENT THOMAS BRIDGE
// CLOSED USE ALT ROUTES". The pages saw "bridge closed" and marked each sign's own spot on the freeway "Closed".
//
// After this, such a sign is listed as "Road sign" with its words, never as a closure. A closure the agency
// reports (type CL) reads "Closed" exactly as before, and so do the words of any record that is not a sign.
// On a seasonal page the subject is a named road, so a sign that names that road ("TIOGA PASS CLOSED") still counts.
//
// Every edit is an exact match that must be found once per file; anything else stops the run with no file written.
// Run from the repo root: node scripts/patch-message-signs.mjs          (writes)
//                         node scripts/patch-message-signs.mjs --check  (fails if any page is unpatched)
// Test: node --test scripts/message-signs.test.mjs
import fs from 'node:fs';
import { execSync } from 'node:child_process';

const CHECK = process.argv.includes('--check');
const OLD = "  if(closedText&&fullWords(txt))return 'closure';";
const DONE = "function isSign(r){";
const SELF = ['scripts/patch-message-signs.mjs', 'scripts/message-signs.test.mjs'];

const IS_SIGN = `// A roadside message sign (Caltrans ids are CA-CMS-<n>) reports what some other road is doing, not its own spot.
function isSign(r){return /-(cms|dms|vms)-/i.test(String(r.id||''));}
`;
const NAMES_ROAD = `// This page is about one named road, so a sign that names it does count: "TIOGA PASS CLOSED" is news here.
function signNamesRoad(r){var s=(clean(r.headline,2000)+' '+clean(r.description,2000)).toLowerCase();return WORDS.some(function(w){return s.indexOf(w)>=0;});}
`;

const COLOR = ["work:'#F59E0B',other:'#6B7280'};", "work:'#F59E0B',sign:'#475569',other:'#6B7280'};"];
const LABEL = ["work:'Work zone',other:'Alert'};", "work:'Work zone',sign:'Road sign',other:'Alert'};"];
// The word beside the row takes the same grey as the dot.
const HAZ = '.kd.hazard{color:#7C3AED;}', HAZ_SC = '.sc-row .kd.hazard{color:#5b6670;}';
const ROW_STATE = ['.rc-row ' + HAZ, '.rc-row ' + HAZ + ' .rc-row .kd.sign{color:#475569;}'];
const ROW_SKI = [HAZ, HAZ + ' .kd.sign{color:#475569;}'];
const ROW_SEASONAL = [HAZ_SC, HAZ_SC + ' .sc-row .kd.sign{color:#475569;}'];
const LIVE = [
  [OLD, "  if(closedText&&fullWords(txt))return isSign(r)?'sign':'closure';"],
  ['function kind(r){', IS_SIGN + 'function kind(r){'],
];
const SETS = {
  // /road-conditions/<state>/ and its generators
  state: [...LIVE, COLOR, LABEL, ROW_STATE,
    ['{closure:0,crash:1,weather:2,hazard:3,partial:4,other:5,work:6}', '{closure:0,crash:1,weather:2,hazard:3,sign:4,partial:5,other:6,work:7}']],
  // /ski/<resort>/
  ski: [...LIVE, COLOR, LABEL, ROW_SKI,
    ['var LISTED={closure:1,crash:1,weather:1,hazard:1,partial:1};', 'var LISTED={closure:1,crash:1,weather:1,hazard:1,partial:1,sign:1};'],
    ['{closure:0,crash:1,weather:2,hazard:3,partial:4}', '{closure:0,crash:1,weather:2,hazard:3,sign:4,partial:5}'],
    ["  if(a.k==='crash')return 'Crash';", "  if(a.k==='crash')return 'Crash';\n  if(a.k==='sign')return 'Sign mentions a closure';"]],
  // /seasonal/<road>/
  seasonal: [ROW_SEASONAL,
    [OLD, "  if(closedText&&fullWords(txt))return isSign(r)&&!signNamesRoad(r)?'sign':'closure';"],
    ['function kind(r,txt){', IS_SIGN + NAMES_ROAD + 'function kind(r,txt){'],
    ["hazard:'Hazard',other:'Report'};", "hazard:'Hazard',sign:'Road sign',other:'Report'};"],
    ['{closure:0,weather:1,partial:2,work:3,hazard:4,crash:5,other:6}', '{closure:0,weather:1,sign:2,partial:3,work:4,hazard:5,crash:6,other:7}']],
};
// gen-ski-resort-pages.js lifts kind() from gen-road-conditions-pages.js, so it only needs the rest of the ski set.
SETS.skiGen = SETS.ski.filter(([a]) => !LIVE.some(([b]) => a === b));

// Only California's feed carries message signs, so only its map key names the grey dot.
const KEY = '<span><i style="background:#F59E0B"></i>Work zone</span>', KEY_SIGN = '<span><i style="background:#475569"></i>Road sign</span>';
const EXTRA = {
  'road-conditions/california/index.html': [[KEY + '<span style="color:#8A939B">', KEY + KEY_SIGN + '<span style="color:#8A939B">']],
  'scripts/gen-road-conditions-pages.js': [[KEY + '<span style="color:#8A939B">', KEY + "${s.code === 'CA' ? '" + KEY_SIGN + "' : ''}" + '<span style="color:#8A939B">']],
};

const MAP_WORDS = 't=((r.headline||"")+" "+(r["impact-desc"]||"")).toLowerCase();';
const SINGLE = {
  // The Closures layer on every map that loads the shared kit
  'assets/map-kit.js': [
    ["        var isClos = (t === 'CL' || t === 'AC' || /\\b(closed|closure|crash)\\b/i.test(txt)) && !",
      "        // A message sign (Caltrans ids are CA-CMS-<n>) reports another road, so its words never make its own spot a closure.\n" +
      "        var says = /\\b(closed|closure|crash)\\b/i.test(txt), sign = says && /-(cms|dms|vms)-/i.test(String(r.id || ''));\n" +
      "        var isClos = (t === 'CL' || t === 'AC' || (says && !sign)) && !"],
    ["vfire ? 'Vehicle fire' : (t === 'RW'", "vfire ? 'Vehicle fire' : sign ? 'Road sign' : (t === 'RW'"]],
  'road-closures-today/index.html': [
    ["  if((t==='CL'&&!neg)||(closed&&/", "  // A message sign (Caltrans ids are CA-CMS-<n>) reports another road, not a closure where it stands.\n" +
      "  if((t==='CL'&&!neg)||(closed&&!/-(cms|dms|vms)-/i.test(String(r.id||''))&&/"]],
  'geotab/milecheck-addin.html': [
    ['  function classify(text, eventType){', '  // id: a message sign (Caltrans ids are CA-CMS-<n>) reports another road, not a closure where it stands.\n  function classify(text, eventType, id){'],
    ['    if((/\\bclosed\\b|closure|road closed/.test(s))&&!/lane', '    if((/\\bclosed\\b|closure|road closed/.test(s))&&!/-(cms|dms|vms)-/i.test(id||"")&&!/lane'],
    ['classify(txt, inc["event-type-id"]);', 'classify(txt, inc["event-type-id"], inc.id);']],
  'maptest/compare/own-layers.js': [
    ["(/\\b(closed|closure)\\b/i.test(txt) && !", "(/\\b(closed|closure)\\b/i.test(txt) && !/-(cms|dms|vms)-/i.test(String(r.id || '')) && !"]],
};
for (const [f, pad] of [['closures/index.html', '  '], ['weather/index.html', '      '], ['fire/index.html', '      ']])
  SINGLE[f] = [[`${pad}const ${MAP_WORDS}\n`,
    `${pad}if(/-(cms|dms|vms)-/i.test(r.id||""))return false;   // a message sign (Caltrans ids are CA-CMS-<n>) reports another road\n${pad}const ${MAP_WORDS}\n`]];

const todo = execSync(`git grep -lF "function kind(r"`, { encoding: 'utf8' }).trim().split('\n').filter((f) => !SELF.includes(f));
const jobs = Object.entries(SINGLE);
for (const f of todo) {
  const src = fs.readFileSync(f, 'utf8');
  if (!src.includes(OLD) && !src.includes(DONE)) continue; // road-closures-today has its own kind(), handled above
  jobs.push([f, src.includes('function kind(r,txt){') ? SETS.seasonal : src.includes('var LISTED={closure:1') ? SETS.ski : [...SETS.state, ...(EXTRA[f] || [])]]);
}
jobs.push(['scripts/gen-ski-resort-pages.js', SETS.skiGen]);

const out = [], bad = []; let already = 0;
for (const [f, edits] of jobs) {
  let s = fs.readFileSync(f, 'utf8');
  if (edits.every(([, b]) => s.split(b).length === 2)) { already++; continue; }
  for (const [a, b] of edits) {
    const n = s.split(a).length - 1;
    if (n !== 1) { bad.push(`${f}: found ${n} of ${JSON.stringify(a.slice(0, 80))}`); break; }
    s = s.replace(a, () => b);
  }
  out.push([f, s]);
}
if (bad.length) { console.error(bad.join('\n') + `\n${bad.length} file(s) did not match; nothing written`); process.exit(1); }
if (CHECK) {
  if (out.length) { console.error(out.map(([f]) => f).join('\n') + `\n${out.length} file(s) still treat a sign's words as a closure`); process.exit(1); }
  console.log(`${already} files ok`); process.exit(0);
}
for (const [f, s] of out) fs.writeFileSync(f, s);
console.log(`${out.length} files changed, ${already} already done`);

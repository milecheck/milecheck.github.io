// apply-ski-past-turn.mjs: puts the past-the-turn rule (scripts/lib/ski-past-turn.cjs) into the ski pages that are
// already on the site, and the same rule into the map on /passes/crystal-mountain/ (2026-12-31).
//
// A full rebuild with gen-ski-resort-pages.js is not used for this: it also undoes later page edits. The generator has
// the same change, so a later rebuild keeps it. Every edit must match its expected text exactly, or nothing is written.
// Safe to run again: a page that already has the change is left alone.
//
// Run: node scripts/apply-ski-past-turn.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { PAST, PAST_JS, pastHint, pastFaq } = createRequire(import.meta.url)('./lib/ski-past-turn.cjs');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function edit(file, done, pairs) {
  const p = path.join(ROOT, file);
  let s = fs.readFileSync(p, 'utf8');
  if (s.includes(done)) { console.log('already done: ' + file); return; }
  for (const [from, to, n = 1] of pairs) {
    const found = s.split(from).length - 1;
    if (found !== n) throw new Error(`${file}: expected ${n} of "${from.slice(0, 70)}", found ${found}`);
    s = s.split(from).join(to);
  }
  fs.writeFileSync(p, s);
  console.log('changed: ' + file);
}

for (const slug of Object.keys(PAST)) {
  const file = `ski/${slug}/index.html`;
  const res = (fs.readFileSync(path.join(ROOT, file), 'utf8').match(/^var RES=(\{.*\});$/m) || [])[1];
  if (!res) throw new Error(file + ': resort record not found');
  const next = JSON.stringify({ ...JSON.parse(res), past: PAST[slug].rules });
  edit(file, 'function pastTurn(', [
    [`var RES=${res};`, `var RES=${next};`],
    ['function keysOf(res){var k={};res.routes.forEach(function(r){k[normKey(r,res.state)]=1;});return k;}\n', (m => m + PAST_JS + '\n')('function keysOf(res){var k={};res.routes.forEach(function(r){k[normKey(r,res.state)]=1;});return k;}\n')],
    ["  var list=d['incident-reports'].map(function(r){", "  d['incident-reports']=d['incident-reports'].filter(function(r){return !pastTurn(RES.past,r);});\n  var list=d['incident-reports'].map(function(r){"],
    ['<li class="none">No closure, crash', '<li class="none">No other closure, crash'],
    ["'no closures or crashes reported'", "'no other closures or crashes reported'"],
    ['Nothing listed means nothing posted, not an all-clear.</p>', `Nothing listed means nothing posted, not an all-clear.${pastHint(slug)}</p>`],
    ['not that the road is open. It reloads every five minutes.', `not that the road is open. ${pastFaq(slug)}It reloads every five minutes.`, 2],
  ]);
}

// The red banner here already leaves the Chinook closure out. The map and the alert count now use the same rule. A crash
// past the turn still shows, and so does a closure posted as one point right at the turn.
const OLD = "/* SR 410 closes for the winter east of the Crystal Mountain turnoff (MP 57). That is not on this drive (2026-12-23). */const pastTurnoff=x=>/\\b410\\b/.test(String(x.route||''))&&+x.mp>=57&&!(+x.mpEnd>0&&+x.mpEnd<57);";
const RULE = OLD.replace("String(x.route||''))&&", "String(x.route||''))&&isFullClosure(x)&&").replace('+x.mpEnd<57);', '+x.mpEnd<57)&&(+x.mp>57||+x.mpEnd>57);');
edit('passes/crystal-mountain/index.html', 'ALERTS=a.filter(x=>!pastTurnoff(x))', [
  [OLD, ''],
  ['.then(([c,a,w])=>{CAMS=thin(c,3);ALERTS=a;', `.then(([c,a,w])=>{${RULE}CAMS=thin(c,3);ALERTS=a.filter(x=>!pastTurnoff(x));`],
  ['ALERTS.filter(x=>isFullClosure(x)&&!pastTurnoff(x))', 'ALERTS.filter(isFullClosure)'],
]);

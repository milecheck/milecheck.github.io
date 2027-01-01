// apply-ski-road-first.mjs: puts the road-to-the-ski-area-first order (scripts/lib/ski-road-first.cjs) into the ski pages
// that are already on the site (2026-12-31). gen-ski-resort-pages.js has the same change; a full rebuild is not used here
// because it also undoes later page edits. Each edit must match once, or nothing is written. Safe to run again.
//
// Run: node scripts/apply-ski-road-first.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const { wayJs, SORT_OLD, SORT_NEW, ROWS_OLD, ROWS_NEW } = createRequire(import.meta.url)('./lib/ski-road-first.cjs');
const SKI = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'ski');
const KEYS = 'function keysOf(res){var k={};res.routes.forEach(function(r){k[normKey(r,res.state)]=1;});return k;}\n';

const out = [];
for (const slug of fs.readdirSync(SKI)) {
  const p = path.join(SKI, slug, 'index.html');
  if (!fs.existsSync(p)) continue;
  let s = fs.readFileSync(p, 'utf8');
  if (!s.includes(KEYS) || s.includes('function offWay(')) continue;
  const res = JSON.parse(s.match(/^var RES=(\{.*\});$/m)[1]);
  const line = s.match(/<p class="sub">(.*?)<\/p>/s);
  if (!line) throw new Error(`ski/${slug}: no "how to get there" line`);
  for (const [from, to] of [[KEYS, KEYS + wayJs(res.routes, line[1]) + '\n'], [SORT_OLD, SORT_NEW], [ROWS_OLD, ROWS_NEW]]) {
    const n = s.split(from).length - 1;
    if (n !== 1) throw new Error(`ski/${slug}: expected 1 of "${from.slice(0, 60)}", found ${n}`);
    s = s.split(from).join(to);
  }
  out.push([p, s]);
}
for (const [p, s] of out) fs.writeFileSync(p, s);
console.log(`changed ${out.length} ski pages`);

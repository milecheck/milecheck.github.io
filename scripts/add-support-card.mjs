#!/usr/bin/env node
// add-support-card.mjs — adds the reader-support card script to every index.html (2026-12-08).
// Idempotent. Skips maptest/, api/, sponsor/, get/, tv/ and pages without </body>.
//   node scripts/add-support-card.mjs          # write
//   node scripts/add-support-card.mjs --check  # count only
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
const CHECK = process.argv.includes('--check');
const SKIP = new Set(['maptest', 'api', 'sponsor', 'get', 'partners', 'data-sources', 'fleets', 'geotab', 'mile-marker-database', 'milepost-dataset', 'enchantments', 'tv', 'node_modules', '.git']);
const TAG = '<script src="/assets/support-card.js" defer></script>';
let changed = 0, already = 0, noBody = 0;
(function walk(d) {
  for (const f of readdirSync(d)) {
    if (SKIP.has(f)) continue;
    const p = join(d, f);
    const st = statSync(p);
    if (st.isDirectory()) { walk(p); continue; }
    if (f !== 'index.html') continue;
    const s = readFileSync(p, 'utf8');
    if (s.includes('/assets/camera-pilot.js')) continue;
    if (s.includes('/assets/support-card.js')) { already++; continue; }
    const i = s.lastIndexOf('</body>');
    if (i < 0) { noBody++; continue; }
    changed++;
    if (!CHECK) writeFileSync(p, s.slice(0, i) + TAG + '\n' + s.slice(i));
  }
})('.');
console.log(`${CHECK ? '[check] ' : ''}${changed} pages ${CHECK ? 'would change' : 'changed'}, ${already} already done, ${noBody} skipped (no </body>)`);

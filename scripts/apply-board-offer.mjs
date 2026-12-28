#!/usr/bin/env node
// apply-board-offer.mjs: put the store board offer on every page that states it (2026-12-28).
// The wording lives in data/board-offer.json. Each spot on a page looks like
//   <!-- offer:hero -->text<!-- /offer -->
// so the price or terms change in one file, not on five pages.
//   node scripts/apply-board-offer.mjs            write the pages
//   node scripts/apply-board-offer.mjs --check    exit 1 if a page is out of date or a spot is missing
//   node scripts/apply-board-offer.mjs --offer FILE --out DIR    write copies to DIR (private previews)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const CHECK = process.argv.includes('--check');
const OUT = arg('--out');
const offer = JSON.parse(readFileSync(arg('--offer') || 'data/board-offer.json', 'utf8'));
const SPOT = /(<!-- offer:([a-z_]+) -->)[\s\S]*?(<!-- \/offer -->)/g;
let bad = 0, spots = 0;

for (const page of offer.pages) {
  const html = readFileSync(page, 'utf8');
  let here = 0;
  const next = html.replace(SPOT, (m, open, key, close) => {
    if (typeof offer[key] !== 'string') { console.error(`${page}: no wording for "${key}"`); bad++; return m; }
    here++;
    return open + offer[key] + close;
  });
  if (!here) { console.error(`${page}: no offer spot found`); bad++; }
  spots += here;
  if (OUT) { const f = join(OUT, page); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, next); }
  else if (next !== html) { if (CHECK) { console.error(`${page}: out of date`); bad++; } else writeFileSync(page, next); }
}
console.log(`Board offer: ${spots} spots on ${offer.pages.length} pages${CHECK ? ' checked' : ''}.`);
process.exit(bad ? 1 : 0);

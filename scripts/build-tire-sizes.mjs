// data/tire-sizes-source.json (one row per size, each with a source link) -> data/tire-sizes.json (what the page loads).
// Run: node scripts/build-tire-sizes.mjs. Fails on a bad row instead of publishing it.
import fs from 'node:fs';
const src = JSON.parse(fs.readFileSync('data/tire-sizes-source.json', 'utf8'));
const SIZE = /^\d{3}\/\d{2}R\d{2}$/;
const sizes = {}, bad = [], seen = new Set();
for (const r of src) {
  const f = r.front_rear, key = [r.make, r.model, r.from, r.to, r.trims, r.size].join('|');
  if (!r.make || !r.model || !r.trims || !/^https:\/\//.test(r.source_url || '') || !(r.from >= 2010 && r.to >= r.from && r.to <= 2027) ||
    (f ? !SIZE.test(f.front) || !SIZE.test(f.rear) : !SIZE.test(r.size))) { bad.push(key); continue; }
  if (seen.has(key)) continue;
  seen.add(key);
  const row = [r.from, r.to, r.trims, f ? f.front : r.size];
  if (f) row.push(f.rear);
  ((sizes[r.make] ??= {})[r.model] ??= []).push(row);
}
if (bad.length) { console.error('Bad rows:\n' + bad.join('\n')); process.exit(1); }
fs.writeFileSync('data/tire-sizes.json', JSON.stringify({ sizes }) + '\n');
console.log(Object.values(sizes).reduce((n, m) => n + Object.keys(m).length, 0) + ' models, ' + seen.size + ' rows');

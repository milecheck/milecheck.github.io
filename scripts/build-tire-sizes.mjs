// data/tire-sizes-source.json (one row per size, each with a source link) -> data/tire-sizes.json (what the page loads).
// Run: node scripts/build-tire-sizes.mjs. Fails on a bad row instead of publishing it.
// "complete": true on a source row means its source shows every factory size for that model and year. Where every row
// for a car says so and they all give one size, the car goes in "only", and the page fills that size in without asking.
// "complete": false means the source may leave sizes out. Those cars go in "partial": a VIN can pick the trim, not the size.
import fs from 'node:fs';
const src = JSON.parse(fs.readFileSync('data/tire-sizes-source.json', 'utf8'));
const SIZE = /^\d{3}\/\d{2}R\d{2}$/;
const sizes = {}, only = {}, partial = {}, cars = {}, bad = [], seen = new Set();
for (const r of src) {
  const f = r.front_rear, key = [r.make, r.model, r.from, r.to, r.trims, r.size].join('|');
  if (!r.make || !r.model || !r.trims || !/^https:\/\//.test(r.source_url || '') || !(r.from >= 2010 && r.to >= r.from && r.to <= 2027) ||
    (f ? !SIZE.test(f.front) || !SIZE.test(f.rear) : !SIZE.test(r.size))) { bad.push(key); continue; }
  if (seen.has(key)) continue;
  seen.add(key);
  const row = [r.from, r.to, r.trims, f ? f.front : r.size];
  if (f) row.push(f.rear);
  ((sizes[r.make] ??= {})[r.model] ??= []).push(row);
  for (let y = r.from; y <= r.to; y++) (((cars[r.make] ??= {})[r.model] ??= {})[y] ??= []).push({ size: f ? '' : r.size, complete: r.complete === true, partial: r.complete === false });
}
if (bad.length) { console.error('Bad rows:\n' + bad.join('\n')); process.exit(1); }
for (const [make, models] of Object.entries(cars)) for (const [model, years] of Object.entries(models)) {
  for (const [y, rs] of Object.entries(years)) {
    if (rs.some(r => r.partial)) {
      const p = (partial[make] ??= {})[model] ??= [], end = p[p.length - 1];
      if (end && end[1] === +y - 1) end[1] = +y; else p.push([+y, +y]);
    }
    if (!rs.every(r => r.complete && r.size && r.size === rs[0].size)) continue;
    const runs = (only[make] ??= {})[model] ??= [], last = runs[runs.length - 1];
    if (last && last[1] === +y - 1 && last[2] === rs[0].size) last[1] = +y; else runs.push([+y, +y, rs[0].size]);
  }
}
fs.writeFileSync('data/tire-sizes.json', JSON.stringify({ sizes, only, partial }) + '\n');
console.log(Object.values(sizes).reduce((n, m) => n + Object.keys(m).length, 0) + ' models, ' + seen.size + ' rows');

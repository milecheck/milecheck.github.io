// The VIN page passes the trim and series NHTSA gives to the tire size lookup, so an exact match can be filled in.
// Run once: node scripts/vin-pass-trim.mjs. Stops if the line isn't exactly as expected; a second run changes nothing.
import fs from 'node:fs';
const file = 'is-my-car-all-wheel-drive/index.html';
const was = 'detail:{year:r.ModelYear,make:r.Make,model:r.Model}}';
const now = 'detail:{year:r.ModelYear,make:r.Make,model:r.Model,trim:r.Trim,series:r.Series}}';
const html = fs.readFileSync(file, 'utf8');
if (html.includes(now)) { console.log('Already done'); process.exit(0); }
if (html.split(was).length !== 2) { console.error('Expected the line once in ' + file); process.exit(1); }
fs.writeFileSync(file, html.replace(was, () => now));
console.log('Updated ' + file);

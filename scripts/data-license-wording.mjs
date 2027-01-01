// One offer, "Mile marker data license", with sizes under it. No "flat" and no "from $600" outside the price tables
// (Leah, 2027-01-01). Every line must match exactly once per listed count, or nothing is written.
//   node scripts/data-license-wording.mjs          # apply (a second run changes nothing)
//   node scripts/data-license-wording.mjs --list   # print old and new lines
import fs from 'node:fs';
const P = '<a href="/milepost-dataset/#pricing">See the prices</a>';
const BLOG = ['The mile marker file license is a flat yearly fee from $600.', 'The mile marker data license is sold by the year.'];
export const EDITS = [
  ['index.html', 'All 50 states and Canada. Flat yearly fee from $600.', 'The mile marker file for all 50 states and Canada, with a monthly snapshot.'],
  ['index.html', 'For a data or fleet license, email', 'For a mile marker data license, email', 2],
  ['llms.txt', 'Flat yearly license, Starter $600, fleets $2,500 to $7,000, apps $750 to $8,000, Supported adds 25%', 'Mile marker data license, by the year, priced by size (one small fleet or one app, larger fleets, apps for the public)'],
  ['partners/index.html', 'All 50 states and Canada, as files you keep. Flat yearly fee from $600.', 'For fleets, dispatch and apps. The mile marker file for all 50 states and Canada, with a monthly snapshot.'],
  ['partners/index.html', `      <div class="biz-card">
        <h2>Fleets and dispatch</h2>
        <p>Put a mile marker beside each vehicle&rsquo;s location.</p>
        <a class="biz-btn" href="/fleets/">See the fleet page</a>
      </div>
`, ''],
  ['partners/index.html', '<div><dt>Per year</dt><dd>Starter $600, apps from $750, fleets from $2,500</dd></div>', `<div><dt>Price</dt><dd>By the year, set by size. ${P}</dd></div>`],
  ['partners/index.html', '<p class="biz-dev">Developers can also look up', '<p class="biz-dev">Running a fleet? <a href="/fleets/">See how dispatch uses it</a></p>\n        <p class="biz-dev">Developers can also look up'],
  ['milepost-dataset/index.html', 'and a flat yearly license from $600 a year.', 'licensed by the year.'],
  ['milepost-dataset/index.html', 'It is a flat yearly license from $600 a year. There are no API calls', 'It is licensed by the year. There are no API calls'],
  ['milepost-dataset/index.html', '<h2 id="pricing">Pricing</h2>\n  <p>It is a yearly license for the files. One flat price, set by size.', '<h2 id="pricing">Mile marker data license prices</h2>\n  <p>It is one yearly license for the files. The price is set by size.'],
  ['milepost-dataset/index.html', '  <h3>Starter</h3>\n  <p><b>$600 a year</b> for one small fleet or one app. Download plus email help only. There is no Supported option on Starter.</p>\n', ''],
  ['milepost-dataset/index.html', '  <h3>Fleets and dispatch</h3>\n', '  <h3>Starter, one small fleet or one app</h3>\n  <p><b>$600 a year.</b> Download plus email help only. There is no Supported option on Starter.</p>\n  <h3>Larger fleets and dispatch</h3>\n'],
  ['mile-marker-api/index.html', 'refreshed monthly, on a flat yearly license from $600 a year.', 'refreshed monthly and licensed by the year.', 2],
  ['mile-marker-api/index.html', 'is a flat yearly license from $600 a year. Fleets start at $2,500 and apps at $750. <a href="/milepost-dataset/#pricing">See every tier</a>.', `is licensed by the year, priced by size. ${P}.`],
  ['mile-marker-database/index.html', 'It is sold as a flat yearly license from $600 a year (fleets from $2,500, apps from $750), with a free Utah sample.', 'It is licensed by the year, priced by size, with a free Utah sample.'],
  ['mile-marker-lookup-for-dispatch/index.html', 'and the flat yearly dataset license, from $600 a year, covers', 'and the mile marker data license covers', 2],
  ['where-can-i-get-mile-marker-data/index.html', 'It is a flat yearly license from $600 a year, with fleets from $2,500 and apps from $750.', `It is licensed by the year, priced by size. ${P}.`],
  ['api/index.html', 'for a flat yearly fee from $600, with a monthly snapshot', 'licensed by the year, with a monthly snapshot', 2],
  ['api/index.html', 'for a flat yearly fee, with no call limits.', 'by the year, with no call limits.'],
  ['api/index.html', 'for a flat yearly fee from $600 a year, and you keep it.', 'on a yearly license.'],
  ['api/index.html', 'mile marker dataset license</a> below (from $600 a year)', 'mile marker data license</a> below'],
  ['api/index.html', 'A flat yearly license: Starter $600, fleets from $2,500, apps from $750. Supported adds 25%. No call limits. <a href="/milepost-dataset/#pricing">See every tier</a>.', `It is licensed by the year, priced by size, with no call limits. ${P}.`],
  ['api/index.html', 'No resale. Flat fee, no call limits.', 'No resale. No call limits.'],
  ['api/plan/index.html', 'The dataset is a yearly fee from $600.', 'The file is licensed by the year.', 3],
  ['api/plan/index.html', 'The mile marker dataset is a flat yearly license from $600 a year.', 'The mile marker file is licensed by the year.'],
  ['api/plan/index.html', 'You pay a flat yearly fee, with no call limits.', 'You pay by the year, with no call limits.'],
  ['api/plan/index.html', 'Flat yearly price from $600. Fleets from $2,500, apps from $750.', 'By the year, priced by size.'],
  ['api/plan/index.html', 'use files for a flat yearly fee.', 'use files you license by the year.'],
  ['api/plan/index.html', 'Files for a flat yearly fee. No call limits.', 'Files by the year. No call limits.'],
  ['api/plan/index.html', 'The Milepost dataset is a flat yearly fee. There are no call limits.', 'The mile marker data license is sold by the year. There are no call limits.'],
  ['api/plan/index.html', '<strong>Fleets.</strong> Up to 200', '<strong>Larger fleets.</strong> Up to 200'],
  ['fleets/index.html', 'From $2,500 a year for fleets.', `It is licensed by the year. ${P}`],
  ['fleets/index.html', 'or license the mile marker file to keep, from $2,500 a year for fleets.', 'or license the mile marker file by the year.'],
  ['api/index.html', 'The dataset license is', 'The mile marker data license is', 2],
  ['api/index.html', 'Mile marker dataset license', 'Mile marker data license'],
  ['api/plan/index.html', 'The dataset license lets', 'The mile marker data license lets'],
  ['fleets/index.html', '<h3>Fleet file license</h3>', '<h3>Mile marker data license</h3>'],
  ['llms.txt', 'mile marker lookup API, fleet file license)', 'mile marker lookup API, mile marker data license)'],
  ['pricing/index.html', 'The mile marker file license starts at $600 a year.', 'The mile marker file is licensed by the year.', 2],
  ...['blog/road-report-october-2026-preview.html', 'blog/road-report-october-2026.html', 'data/highway-report-whats-new-2026-10.json'].map(f => [f, 'Flat yearly fee, no call limits.', 'Licensed by the year, no call limits.']),
  ...['dot-alerts-api-for-fleets', 'fleet-dispatch-mile-markers', 'geotab-marketplace', 'how-one-app-reads-fifty-dot-systems'].map(b => [`blog/${b}.html`, ...BLOG]),
];
const files = {}, bad = []; let n = 0;
for (const [f, a, b, want = 1] of EDITS) {
  const s = files[f] ??= fs.readFileSync(f, 'utf8'), c = s.split(a).length - 1;
  if (process.argv.includes('--list')) { console.log(`${f}\n  was: ${a.trim()}\n  now: ${b.trim() || '(removed)'}`); continue; }
  if (c === want && !(b.includes(a) && s.includes(b))) { files[f] = s.split(a).join(b); n += c; }
  else if (!(b ? s.includes(b) : c === 0)) bad.push(`${f}: ${c} of ${want}: ${a.slice(0, 70)}`);
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
if (!process.argv.includes('--list')) { for (const f in files) fs.writeFileSync(f, files[f]); console.log(`data license wording: ${n} changed`); }

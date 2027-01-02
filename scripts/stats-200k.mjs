#!/usr/bin/env node
// stats-200k.mjs: one site-views line everywhere, "200k views in the last 30 days" (Leah, 2027-01-01).
// Source: Google Analytics, 200,919 page views, Dec 2 to Dec 31, 2026. Run once, then scripts/update-audience.mjs.
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
const OLD = 'MileCheck had 127,257 page views last month, plus', NEW = 'MileCheck had 200k views in the last 30 days, plus';
let n = 0;
for (const f of execFileSync('git', ['grep', '-lF', OLD, '--', ':!scripts/stats-200k.mjs', ':!search-index.json'], { encoding: 'utf8' }).trim().split('\n')) {
  const t = readFileSync(f, 'utf8'); writeFileSync(f, t.replaceAll(OLD, NEW)); n++;
}
const edit = (f, pairs) => {
  let t = readFileSync(f, 'utf8');
  for (const [a, b] of pairs) { if (t.split(a).length !== 2) throw new Error(`${f}: expected once: ${a}`); t = t.replace(a, b); }
  writeFileSync(f, t); n++;
};
const W = 'Nov 28 to Dec 27, 2026';
edit('data/audience.json', [['"views": 177329,', '"views": "200k",\n  "views_exact": 200919,\n  "views_window": "Dec 2 to Dec 31, 2026",\n  "views_read": "Jan 1, 2027",']]);
edit('sponsor/index.html', [
  [`page views, <span data-aud="site_window">${W}</span></div>`, 'views in the last 30 days</div>'],
  ['site users, same window,', `site users, <span data-aud="site_window">${W}</span>,`],
  ['As of <span data-aud="site_read">Dec 28, 2026</span>: site numbers from <span data-aud="site_source">Google Analytics</span>.', 'Views read <span data-aud="views_read">Jan 1, 2027</span>, other site numbers <span data-aud="site_read">Dec 28, 2026</span>, all from <span data-aud="site_source">Google Analytics</span>.']]);
const st = ' style="font:inherit;color:inherit"';
edit('sponsor/slot/index.html', [
  [`page views, <span data-aud="site_window"${st}>${W}</span></span>`, 'views in the last 30 days</span>'],
  ['site users, same window,', `site users, <span data-aud="site_window"${st}>${W}</span>,`]]);
edit('sponsor/highway-report/index.html', [
  [`page views on milecheckapp.com, <span data-aud="site_window">${W}</span> (<span data-aud="site_source">Google Analytics</span>, read <span data-aud="site_read">Dec 28, 2026</span>)`,
   'views in the last 30 days on milecheckapp.com (<span data-aud="site_source">Google Analytics</span>, read <span data-aud="views_read">Jan 1, 2027</span>)']]);
console.log(n, 'files changed');

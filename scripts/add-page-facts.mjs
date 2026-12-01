#!/usr/bin/env node
// add-page-facts.mjs: a "by the numbers" section on every indexed camera hub and pass page,
// built only from MileCheck's own data (2026-11-30, Leah: camera and pass pages must stand on
// their own value; Ad Manager called them replicated content on 11/12).
//   Passes: elevation, route, DOT, steepest grades within 25 mi (data/grades.json, from our
//   milepost + elevation work), WSDOT chain/closure hours we logged (data/chains-by-pass.json),
//   nearest other passes with distance, and our guides.
//   Camera hubs: the state's steepest grades, its passes, and its other MileCheck pages.
// Sits right above the guide section (below the camera/map), so the first in-content ad
// lands below the camera. Idempotent: strips its own markers and re-inserts.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const START = '<!-- facts:start -->', END = '<!-- facts:end -->';
const RE = /<!-- facts:start -->[\s\S]*?<!-- facts:end -->\n?/g;
const grades = JSON.parse(readFileSync(join(ROOT, 'data/grades.json'), 'utf8')).stretches;
const chains = JSON.parse(readFileSync(join(ROOT, 'data/chains-by-pass.json'), 'utf8'));

// Pass list from the generator, without running it.
const src = readFileSync(join(ROOT, 'scripts/gen-pass-pages.js'), 'utf8');
const PASSES = [];
const parts = src.split(/\bslug: (?=')/);
for (let i = 1; i < parts.length; i++) {
  const blk = parts[i], prevKind = parts[i - 1].slice(-40);
  const g = (re) => (blk.match(re) || [])[1];
  const p = { slug: g(/^'([^']+)'/), name: g(/name: '([^']+)'/) || g(/title: '([^'|]+)/), route: g(/route: '([^']+)'/), st: g(/state: '([A-Z]{2})'/), stateName: g(/stateName: '([^']+)'/), dot: g(/dot: '([^']+)'/), lat: +g(/lat: ([-\d.]+)/), lon: +g(/lon: ([-\d.]+)/), elev: g(/elev: '([^']+)'/), area: /^'[^']+'/.test(blk) && /kind: 'area'/.test(prevKind), elevLabel: g(/elevLabel: '([^']+)'/) };
  if (p.slug && p.name && p.route && p.lat && p.elev && existsSync(join(ROOT, 'passes', p.slug, 'index.html'))) PASSES.push(p);
}

const STATES = { alabama: 'AL', alaska: 'AK', arizona: 'AZ', arkansas: 'AR', california: 'CA', colorado: 'CO', connecticut: 'CT', delaware: 'DE', florida: 'FL', georgia: 'GA', hawaii: 'HI', idaho: 'ID', illinois: 'IL', indiana: 'IN', iowa: 'IA', kansas: 'KS', kentucky: 'KY', louisiana: 'LA', maine: 'ME', maryland: 'MD', massachusetts: 'MA', michigan: 'MI', minnesota: 'MN', mississippi: 'MS', missouri: 'MO', montana: 'MT', nebraska: 'NE', nevada: 'NV', 'new-hampshire': 'NH', 'new-jersey': 'NJ', 'new-mexico': 'NM', 'new-york': 'NY', 'north-carolina': 'NC', 'north-dakota': 'ND', ohio: 'OH', oklahoma: 'OK', oregon: 'OR', pennsylvania: 'PA', 'rhode-island': 'RI', 'south-carolina': 'SC', 'south-dakota': 'SD', tennessee: 'TN', texas: 'TX', utah: 'UT', vermont: 'VT', virginia: 'VA', washington: 'WA', 'west-virginia': 'WV', wisconsin: 'WI', wyoming: 'WY' };
const title = (slug) => slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');

const mi = (a, b, c, d) => {
  const r = Math.PI / 180, x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2;
  return 3958.8 * 2 * Math.asin(Math.sqrt(x));
};
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const gradeLi = (g) => `<li><strong>${g.route}</strong>, milepost ${g.from} to ${g.to}: ${g.miles} mi at ${g.avg}% average, ${g.max}% at the steepest, ${fmt(g.climbFt)} ft of climb.</li>`;
const GUIDES = `<p>Before you go: <a href="/chains-required-explained/">what "chains required" means</a>, <a href="/how-to-put-on-tire-chains/">how to put on tire chains</a>, <a href="/how-do-you-know-if-a-mountain-pass-is-open/">how to know if a pass is open</a>, and <a href="/runaway-truck-ramp/">how runaway truck ramps work</a>.</p>`;
const section = (h, body) => `${START}<section class="mc-facts" id="facts" style="max-width:760px;margin:28px auto;padding:0 16px"><h2>${h}</h2>${body}</section>${END}\n`;
const ANCHOR_RE = /<section class="co-guide">|<section class="co-faq">|<section class="mc-related"/;

function passFacts(p) {
  const near = grades.filter((g) => g.lat && mi(p.lat, p.lon, g.lat, g.lon) <= 25)
    .sort((a, b) => (b.route === p.route) - (a.route === p.route) || b.max - a.max).slice(0, 3);
  const key = p.name.replace(/ Pass$/, '').toLowerCase();
  const c = chains.passes.find((x) => x.name.toLowerCase().startsWith(key) && x.name.includes(p.route.replace('-', ' ').replace('I ', 'I-')))
    || chains.passes.find((x) => x.name.toLowerCase().startsWith(key));
  const others = PASSES.filter((o) => o.slug !== p.slug).map((o) => ({ ...o, d: mi(p.lat, p.lon, o.lat, o.lon) })).sort((a, b) => a.d - b.d).slice(0, 3);
  let b = p.area
    ? `<p>The drive to ${p.name} in ${p.stateName || p.st} uses ${p.route}. The ${p.elevLabel || 'summit'} sits at ${p.elev}.`
    : `<p>${p.name} carries ${p.route} at ${p.elev} in ${p.stateName || p.st}. The cameras and road reports on this page come from ${p.dot}, read live by MileCheck.</p>`;
  if (near.length) b += `<p>Steepest grades within 25 miles, measured by MileCheck from mileposts and elevation along the road:</p><ul>${near.map(gradeLi).join('')}</ul>`;
  else b += `<p>MileCheck's grade survey found no stretch of 4% or steeper for 2 miles or more within 25 miles of the summit.</p>`;
  if (c) {
    const d = (s) => new Date(s).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    b += `<p>From ${d(chains.from)} to ${d(chains.asOf)}, MileCheck logged ${c.snapshots} hourly WSDOT readings here. Chains were advised for ${c.advised} hours, required for ${c.required}, and the road was closed for ${c.closed}.</p>`;
  }
  b += `<p>Nearest other passes: ${others.map((o) => `<a href="/passes/${o.slug}/">${o.name}</a> (${fmt(o.d)} mi, ${o.route}, ${o.elev})`).join(', ')}.</p>`;
  return section(`${p.name} by the numbers`, b + GUIDES);
}

function stateFacts(slug, st) {
  const name = title(slug);
  const mine = grades.filter((g) => g.state === st);
  const top = [...mine].sort((a, b) => b.max - a.max).slice(0, 3);
  const passes = PASSES.filter((p) => p.st === st);
  let b = `<p>MileCheck's grade survey found ${mine.length} stretches in ${name} of 4% or steeper for 2 miles or more, measured from mileposts and elevation along the road.</p>`;
  if (top.length) b += `<p>The steepest:</p><ul>${top.map(gradeLi).join('')}</ul>`;
  if (passes.length) b += `<p>Mountain passes in ${name} with their own live page: ${passes.map((p) => `<a href="/passes/${p.slug}/">${p.name}</a> (${p.route}, ${p.elev})`).join(', ')}.</p>`;
  const links = [['road-conditions', 'road conditions'], ['rest-areas', 'rest areas'], ['chain-laws', 'chain law']].filter(([d]) => existsSync(join(ROOT, d, slug, 'index.html'))).map(([d, t]) => `<a href="/${d}/${slug}/">${name} ${t}</a>`);
  b += `<p>More for ${name} on MileCheck${links.length ? `: ${links.join(', ')}.` : ' is listed in the footer.'}</p>`;
  return section(`${name} roads by the numbers`, b + GUIDES);
}

const counts = {};
let n = 0, skipped = [];
let kindOf = '';
const apply = (rel, html, kind) => {
  kindOf = kind;
  const f = join(ROOT, rel);
  const before = readFileSync(f, 'utf8');
  let s = before.replace(RE, '');
  if (!ANCHOR_RE.test(s)) { skipped.push(rel); if (s !== before) writeFileSync(f, s); return; }
  s = s.replace(ANCHOR_RE, (m) => html + m);
  if (s !== before) writeFileSync(f, s);
  n++; counts[kindOf] = (counts[kindOf] || 0) + 1;
};
// City camera pages: data from the city generator, without running it.
const CITIES = [];
for (const m of readFileSync(join(ROOT, 'scripts/gen-city-camera-pages.js'), 'utf8').matchAll(/\{ slug:'([^']+)', name:'([^']+)', state:'([A-Z]{2})', dot:'([^']+)'[^\n]*?lat:([-\d.]+), lon:([-\d.]+)/g))
  CITIES.push({ slug: m[1], name: m[2], st: m[3], dot: m[4], lat: +m[5], lon: +m[6] });
const stSlug = Object.fromEntries(Object.entries(STATES).map(([k, v]) => [v, k]));

function cityFacts(c) {
  const near = grades.filter((g) => g.lat && mi(c.lat, c.lon, g.lat, g.lon) <= 40).sort((a, b) => b.max - a.max).slice(0, 3);
  const passes = PASSES.map((p) => ({ ...p, d: mi(c.lat, c.lon, p.lat, p.lon) })).sort((a, b) => a.d - b.d).slice(0, 3);
  const hub = stSlug[c.st];
  let b = `<p>The cameras on this page are ${c.dot} cameras around ${c.name}, read live by MileCheck and tagged with route and milepost.</p>`;
  b += near.length ? `<p>Steepest grades within 40 miles of ${c.name}, measured by MileCheck from mileposts and elevation along the road:</p><ul>${near.map(gradeLi).join('')}</ul>`
    : `<p>MileCheck's grade survey found no stretch of 4% or steeper for 2 miles or more within 40 miles of ${c.name}.</p>`;
  b += `<p>Nearest mountain passes with a live page: ${passes.map((p) => `<a href="/passes/${p.slug}/">${p.name}</a> (${fmt(p.d)} mi, ${p.route}, ${p.elev})`).join(', ')}.</p>`;
  if (hub && existsSync(join(ROOT, 'cameras', hub, 'index.html'))) b += `<p>Every ${title(hub)} camera on one map: <a href="/cameras/${hub}/">${title(hub)} cameras</a>.</p>`;
  return section(`${c.name} roads by the numbers`, b + GUIDES);
}

function corridorFacts(slug) {
  const route = slug.toUpperCase();
  const mine = grades.filter((g) => g.route === route);
  const states = [...new Set(mine.map((g) => g.state))];
  const top = [...mine].sort((a, b) => b.max - a.max).slice(0, 3);
  const passes = PASSES.filter((p) => p.route.replace(/\s/g, '-').toUpperCase() === route);
  let b = mine.length
    ? `<p>MileCheck's grade survey found ${mine.length} stretches on ${route} of 4% or steeper for 2 miles or more, in ${states.length} ${states.length === 1 ? 'state' : 'states'} (${states.join(', ')}).</p><p>The steepest:</p><ul>${top.map((g) => gradeLi(g).replace('</strong>,', `</strong> (${g.state}),`)).join('')}</ul>`
    : `<p>MileCheck's grade survey found no stretch of ${route} at 4% or steeper for 2 miles or more.</p>`;
  if (passes.length) b += `<p>Mountain passes on ${route} with their own live page: ${passes.map((p) => `<a href="/passes/${p.slug}/">${p.name}</a> (${p.elev})`).join(', ')}.</p>`;
  b += `<p>Cameras and alerts on this page come from each state's DOT along ${route}, read live by MileCheck and tagged with milepost.</p>`;
  return section(`${route} by the numbers`, b + GUIDES);
}

const PROV = { alberta: 'AB', 'british-columbia': 'BC', ontario: 'ON', quebec: 'QC', manitoba: 'MB', saskatchewan: 'SK', yukon: 'YT', 'nova-scotia': 'NS', 'new-brunswick': 'NB' };
function provFacts(slug, code) {
  const name = title(slug);
  const passes = PASSES.filter((p) => p.st === code);
  let b = `<p>The cameras on this page come from ${name}'s highway cameras, read live by MileCheck.</p>`;
  b += passes.length ? `<p>Passes in ${name} with their own live page: ${passes.map((p) => `<a href="/passes/${p.slug}/">${p.name}</a> (${p.route}, ${p.elev})`).join(', ')}.</p>` : `<p>For mountain driving into ${name}, see the <a href="/passes/">MileCheck pass list</a>.</p>`;
  const links = [['road-conditions', 'road conditions'], ['chain-laws', 'winter tire and chain rules']].filter(([d]) => existsSync(join(ROOT, d, slug, 'index.html'))).map(([d, t]) => `<a href="/${d}/${slug}/">${name} ${t}</a>`);
  if (links.length) b += `<p>More for ${name} on MileCheck: ${links.join(', ')}.</p>`;
  return section(`${name} roads by the numbers`, b + GUIDES);
}

for (const p of PASSES) apply(`passes/${p.slug}/index.html`, passFacts(p), 'pass pages');
for (const d of readdirSync(join(ROOT, 'cameras'))) {
  if (!existsSync(join(ROOT, 'cameras', d, 'index.html'))) continue;
  const c = CITIES.find((x) => x.slug === d);
  if (STATES[d]) apply(`cameras/${d}/index.html`, stateFacts(d, STATES[d]), 'state camera pages');
  else if (PROV[d]) apply(`cameras/${d}/index.html`, provFacts(d, PROV[d]), 'province camera pages');
  else if (c) apply(`cameras/${d}/index.html`, cityFacts(c), 'city camera pages');
  else skipped.push(`cameras/${d} (no data)`);
}
for (const d of readdirSync(join(ROOT, 'corridors'))) if (/^i-\d+$/.test(d) && existsSync(join(ROOT, 'corridors', d, 'index.html'))) apply(`corridors/${d}/index.html`, corridorFacts(d), 'corridor pages');
console.log(`Facts on ${n} pages: ${JSON.stringify(counts)}.${skipped.length ? ` Skipped: ${skipped.join(', ')}` : ''}`);

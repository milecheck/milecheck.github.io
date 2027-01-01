#!/usr/bin/env node
// switch-highway-report-latest.mjs: makes a new monthly Highway Report the "latest" one, with exact-match asserts.
// Adds the report's pages to sitemap.xml and search-index.json, points the homepage, blog index, fleets page and
// /report/ sign-up page at the new month, and adds the month to the /report/ past-issues list. Idempotent.
// (build-sitemap.mjs rewrites every lastmod from git history, which is why this does not call it.)
//   node scripts/switch-highway-report-latest.mjs 2026-12 2026-11      (new month, month it replaces)
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [NEW, OLD] = process.argv.slice(2);
if (!/^\d{4}-\d{2}$/.test(NEW || '') || !/^\d{4}-\d{2}$/.test(OLD || '')) { console.error('usage: switch-highway-report-latest.mjs 2026-12 2026-11'); process.exit(1); }
const name = (m) => { const [y, mo] = m.split('-').map(Number); return new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' }); };
const key = (m) => `${name(m).toLowerCase()}-${m.slice(0, 4)}`;
const NK = key(NEW), OK = key(OLD), NN = name(NEW), ON = name(OLD);
const rd = (f) => readFileSync(resolve(ROOT, f), 'utf8');
const wr = (f, s) => writeFileSync(resolve(ROOT, f), s);
const swap = (f, pairs) => { let s = rd(f); for (const [a, b, count = 1] of pairs) { if (s.includes(b) && !s.includes(a)) continue; const c = s.split(a).length - 1; if (c !== count) throw new Error(`${f}: expected ${count} of ${a.slice(0, 70)}, found ${c}`); s = s.split(a).join(b); } wr(f, s); };
const LINK = (k) => `/blog/road-report-${k}.html`;

// 1. latest links
swap('index.html', [[`<a href="${LINK(OK)}">Read the latest Highway Report`, `<a href="${LINK(NK)}">Read the latest Highway Report`], [`<a href="${LINK(OK)}">See the ${ON} report</a>`, `<a href="${LINK(NK)}">See the ${NN} report</a>`]]);
for (const f of ['fleets/index.html', 'blog/index.html']) swap(f, [[`<a href="${LINK(OK)}">See the ${ON} report</a>`, `<a href="${LINK(NK)}">See the ${NN} report</a>`]]);
const haveLi = rd('report/index.html').includes(`<li><a href="${LINK(NK)}" target="_blank" rel="noopener">${NN} ${NEW.slice(0, 4)}<span>`);
swap('report/index.html', [
  [`<a href="${LINK(OK)}" target="_blank" rel="noopener">Read the ${ON} 2026 report</a>`, `<a href="${LINK(NK)}" target="_blank" rel="noopener">Read the ${NN} ${NEW.slice(0, 4)} report</a>`],
  [`<a href="${LINK(OK)}">See the ${ON} report</a>`, `<a href="${LINK(NK)}">See the ${NN} report</a>`],
  [`        <li><a href="${LINK(OK)}" target="_blank" rel="noopener">${ON} 2026<span>`, `        <li><a href="${LINK(NK)}" target="_blank" rel="noopener">${NN} ${NEW.slice(0, 4)}<span>A page and a report for every state and province</span></a></li>\n        <li><a href="${LINK(OK)}" target="_blank" rel="noopener">${ON} 2026<span>`],
].filter((pair, i) => !(i === 2 && haveLi)));

// 2. sitemap and search index: the new report's pages
const dir = `blog/highway-report-${NK}-states`;
const files = readdirSync(resolve(ROOT, dir)).filter((f) => f.endsWith('.html')).sort();
const PUB = process.env.PUBLISHED || new Date().toISOString().slice(0, 10);
const pages = [{ u: LINK(NK), p: '0.8', f: `blog/road-report-${NK}.html` }, { u: `/${dir}/`, p: '0.6', f: `${dir}/index.html` }, ...files.filter((f) => f !== 'index.html').map((f) => ({ u: `/${dir}/${f}`, p: '0.6', f: `${dir}/${f}` }))];
let sm = rd('sitemap.xml');
if (sm.split('</urlset>').length !== 2) throw new Error('sitemap.xml: </urlset> not found once');
const add = pages.filter((p) => !sm.includes(`<loc>https://milecheckapp.com${p.u}</loc>`));
sm = sm.replace('</urlset>', add.map((p) => `  <url>\n    <loc>https://milecheckapp.com${p.u}</loc>\n    <lastmod>${PUB}</lastmod>\n    <priority>${p.p}</priority>\n  </url>\n`).join('') + '</urlset>');
wr('sitemap.xml', sm);
const dec = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const SI = JSON.parse(rd('search-index.json'));
let added = 0;
for (const p of pages) {
  if (SI.pages.some((e) => e.u === p.u)) continue;
  const h = rd(p.f); const t = dec((/<title>([^<]*)<\/title>/.exec(h) || [])[1] || ''), d = dec((/<meta name="description" content="([^"]*)"/.exec(h) || [])[1] || '');
  SI.pages.push({ u: p.u, t, d, h: '', s: 'Blog', l: 'en' }); added++;
}
SI.n = SI.pages.length;
wr('search-index.json', JSON.stringify(SI));
console.log(`latest report is ${NN}: ${add.length} sitemap entries and ${added} search entries added`);

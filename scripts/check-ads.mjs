#!/usr/bin/env node
// check-ads.mjs: the one ad check every push must pass (Leah 11/30: ads are MileCheck's #1 income).
// 1. Mediavine tag on every page data/ad-pages.json allows, absent on every excluded page
//    (delegates to check-mediavine.mjs, which shares the rules with the writer).
// 2. ads.txt has the Mediavine DIRECT line, the AdSense line, and every adsTxtRequired line.
// 3. Both GA4 tags (Pacific reporting property + Eastern Mediavine property) on every GA page.
// 4. The privacy policy's Google ads paragraph (#google-ads). That page is served from the
//    milecheck-privacy repo, so it is checked live, only with --live (skipped offline).
//   node scripts/check-ads.mjs          # local files; exit 1 on any failure
//   node scripts/check-ads.mjs --live   # also fetch live ads.txt + privacy page
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NO_GA_DIRS } from './ga4-check.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const LIVE = process.argv.includes('--live');
const GA_IDS = ['G-CDMSB5630W', 'G-N6RV0JRT8E'];
const ADSENSE = 'google.com, pub-1438554153985028, DIRECT, f08c47fec0942fa0';
const fails = [];

// 1. Mediavine placement
try {
  execFileSync('node', [join(ROOT, 'scripts/check-mediavine.mjs')], { stdio: 'pipe' });
} catch (e) {
  fails.push('Mediavine tag placement:\n' + String(e.stdout || '') + String(e.stderr || ''));
}

// 2. ads.txt
const cfg = JSON.parse(readFileSync(join(ROOT, 'data/ad-pages.json'), 'utf8'));
const checkAdsTxt = (txt, where) => {
  const lines = txt.split('\n').map((l) => l.trim());
  const need = [ADSENSE, `mediavine.com, ${cfg.siteId}, DIRECT, 1363c924529b3998`, ...(cfg.adsTxtRequired || [])];
  for (const l of need) if (!lines.includes(l)) fails.push(`${where} ads.txt missing: ${l}`);
};
checkAdsTxt(readFileSync(join(ROOT, 'ads.txt'), 'utf8'), 'local');

// 3. GA4, both properties
const walk = (d, out = []) => {
  for (const n of readdirSync(d)) {
    if (n.startsWith('.') || n === 'node_modules' || n === 'scripts') continue;
    const f = join(d, n);
    if (statSync(f).isDirectory()) { if (!(d === ROOT && NO_GA_DIRS.includes(n))) walk(f, out); }
    else if (n.endsWith('.html')) out.push(f);
  }
  return out;
};
const noGa = [];
for (const f of walk(ROOT)) {
  const s = readFileSync(f, 'utf8');
  if (!/<head(?:\s[^>]*)?>/i.test(s)) continue;
  const missing = GA_IDS.filter((id) => !s.includes(`gtag('config','${id}'`));
  if (missing.length) noGa.push(`${relative(ROOT, f)} (${missing.join(', ')})`);
}
if (noGa.length) fails.push(`GA4 tag missing on ${noGa.length} pages (fix: node scripts/add-analytics.mjs):\n  ` + noGa.slice(0, 20).join('\n  '));

// 4. Live checks
if (LIVE) {
  const get = async (u) => { const r = await fetch(u, { redirect: 'follow' }); if (!r.ok) throw new Error(`${u} ${r.status}`); return r.text(); };
  try { checkAdsTxt(await get('https://milecheckapp.com/ads.txt'), 'live'); } catch (e) { fails.push(`live ads.txt: ${e.message}`); }
  try {
    const p = await get('https://milecheckapp.com/milecheck-privacy/');
    if (!/id="google-ads"/.test(p)) fails.push('privacy page has no #google-ads paragraph');
  } catch (e) { fails.push(`privacy page: ${e.message}`); }
}

if (fails.length) { console.error('AD CHECK FAILED\n- ' + fails.join('\n- ')); process.exit(1); }
console.log(`Ad check OK: Mediavine placement, ads.txt, GA4 x2${LIVE ? ', live ads.txt + privacy paragraph' : ''}.`);

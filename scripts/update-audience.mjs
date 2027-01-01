#!/usr/bin/env node
// update-audience.mjs: one source for every audience/traffic number on the site (Leah 12/11: "MAKE SURE IT STAYS CURRENT").
// Reads data/audience.json and rewrites the text of every <span data-aud="key">…</span> in every .html page.
// Keys: views users us_pct us_users pages app_active app_new site_window site_source site_read top_window top_read app_window app_source app_read,
// plus top_N_name / top_N_views / top_N_path (N = 1..). Numbers get US commas. Idempotent: a second run changes nothing.
//   node scripts/update-audience.mjs          rewrite pages, print the files changed
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const A = JSON.parse(readFileSync(resolve(ROOT, 'data/audience.json'), 'utf8'));
const vals = {};
for (const [k, v] of Object.entries(A)) if (!Array.isArray(v)) vals[k] = v;
(A.top_pages || []).forEach((p, i) => { vals[`top_${i + 1}_name`] = p.name; vals[`top_${i + 1}_views`] = p.views; vals[`top_${i + 1}_path`] = p.path; });
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const fmt = (v) => esc(typeof v === 'number' ? v.toLocaleString('en-US') : v);
const SKIP = new Set(['.git', 'node_modules']);
function* walk(d) { for (const f of readdirSync(d)) { if (SKIP.has(f)) continue; const p = join(d, f); const s = statSync(p); if (s.isDirectory()) yield* walk(p); else if (f.endsWith('.html')) yield p; } }
const missing = new Set(); const changed = [];
for (const file of walk(ROOT)) {
  const src = readFileSync(file, 'utf8');
  if (!src.includes('data-aud=')) continue;
  const out = src.replace(/(<(span|a|b|strong|td|div)\b[^>]*\bdata-aud="([a-z0-9_]+)"[^>]*>)([^<]*)(<\/\2>)/g, (m, open, tag, key, _old, close) => {
    if (!(key in vals)) { missing.add(key); return m; }
    return open + fmt(vals[key]) + close;
  });
  if (out !== src) { writeFileSync(file, out); changed.push(relative(ROOT, file)); }
}
if (missing.size) { console.error('unknown data-aud keys:', [...missing].join(', ')); process.exitCode = 1; }
console.log(changed.length ? `updated ${changed.length}: ${changed.join(', ')}` : 'no changes');

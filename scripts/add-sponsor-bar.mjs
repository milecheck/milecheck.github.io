#!/usr/bin/env node
// add-sponsor-bar.mjs — puts the sponsor bar's script tag on every public page (Leah, 2026-12-19:
// the /sponsor/slot/ page sells "the bar at the top of every page on milecheckapp.com").
// The tag loads /assets/sponsor-bar.js, which reads data/sponsor-bar.json and shows nothing
// when no sponsor is set. So this script only has to run once, and again after a generator
// rewrites pages (it is a step in finish-pages.mjs). Switching a sponsor on or off never needs it.
//   node scripts/add-sponsor-bar.mjs          # write
//   node scripts/add-sponsor-bar.mjs --check  # list pages without the tag, exit 1 if any
// Idempotent: the tag sits between <!-- sponsor-bar --> markers and is replaced, never doubled.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NO_GA_DIRS } from './ga4-check.mjs';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
export const VERSION = '20261219-1';
const TAG = `<!-- sponsor-bar --><script src="/assets/sponsor-bar.js?v=${VERSION}" defer></script><!-- /sponsor-bar -->`;
const BLOCK_RE = /<!-- sponsor-bar -->[\s\S]*?<!-- \/sponsor-bar -->/;
// Same pages as the GA4 tag (TV boards, Geotab add-ins and /maptest/ stay out), plus tooling,
// design drafts and data fragments that nobody visits as a page.
const SKIP_DIRS = new Set([...NO_GA_DIRS, 'design-options', 'internal', 'data', 'scripts', 'node_modules', 'images', 'assets']);
const SKIP_FILES = new Set(['googlede7b1a5eb2be0ab7.html', 'index-v1-classic.html', 'index-v2-preview.html', 'enterprise-preview.html']);

function walk(root, d, out) {
  for (const n of readdirSync(d)) {
    if (n.startsWith('.')) continue;
    const f = join(d, n);
    if (statSync(f).isDirectory()) {
      if (d === root && SKIP_DIRS.has(n)) continue;
      walk(root, f, out);
    } else if (n.endsWith('.html') && !(d === root && SKIP_FILES.has(n))) out.push(f);
  }
  return out;
}

export function withTag(html) {
  if (!/<head(?:\s[^>]*)?>/i.test(html) || !/<\/head>/i.test(html)) return html; // fragments, redirects
  if (/http-equiv=["']refresh/i.test(html)) return html; // redirect stubs
  if (BLOCK_RE.test(html)) return html.replace(BLOCK_RE, TAG);
  return html.replace(/<\/head>/i, `  ${TAG}\n</head>`);
}

const missing = [];
let changed = 0, pages = 0;
for (const f of walk(SITE, SITE, [])) {
  const html = readFileSync(f, 'utf8');
  const out = withTag(html);
  if (out === html && !BLOCK_RE.test(html)) continue; // not a full page
  pages++;
  if (out === html) continue;
  if (CHECK) { missing.push(relative(SITE, f)); continue; }
  writeFileSync(f, out);
  changed++;
}
if (CHECK) {
  for (const f of missing) console.error(`  no sponsor bar tag  ${f}`);
  if (missing.length) { console.error(`\n${missing.length} page(s) without the sponsor bar tag. Run: node scripts/add-sponsor-bar.mjs`); process.exit(1); }
  console.log(`Sponsor bar: all ${pages} pages carry the tag.`);
} else {
  console.log(`Sponsor bar tag: ${changed} page(s) updated, ${pages} pages carry it.`);
}

#!/usr/bin/env node
// fix-lang-hreflang.mjs (2026-12-11) — every served page gets <html lang>, and every translated page
// under es/ fr/ pa/ pt/ vi/ zh/ gets a full reciprocal hreflang set with its English original
// (same path without the language folder) plus x-default -> English. Idempotent; runs in finish-pages.
//   node scripts/fix-lang-hreflang.mjs [--check]
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, resolve, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const BASE = 'https://milecheckapp.com';
const LANGS = ['es', 'fr', 'pa', 'pt', 'vi', 'zh'];
const SKIP_DIRS = new Set(['.git', 'node_modules', 'scripts', 'data']);
const walk = (d, a = []) => { for (const n of readdirSync(d)) { if (SKIP_DIRS.has(n)) continue; const p = join(d, n); statSync(p).isDirectory() ? walk(p, a) : n.endsWith('.html') && a.push(p); } return a; };
const url = (rel) => rel.endsWith('index.html') ? `${BASE}/${rel.slice(0, -10)}` : `${BASE}/${rel}`;
let langFixed = 0, hreflangPages = 0, changedFiles = 0;
const files = walk(ROOT).map((f) => relative(ROOT, f).split('\\').join('/'));
const out = new Map();
const read = (rel) => out.get(rel) ?? readFileSync(resolve(ROOT, rel), 'utf8');

// 1. <html lang>
for (const rel of files) {
  let s = read(rel);
  const top = rel.split('/')[0];
  const want = LANGS.includes(top) ? (top === 'zh' ? 'zh-Hans' : top) : 'en';
  const m = s.match(/<html\b[^>]*>/i);
  if (!m) continue;
  let tag = m[0];
  if (!/\slang=/i.test(tag)) tag = tag.replace(/<html/i, `<html lang="${want}"`);
  else if (top === 'zh') tag = tag.replace(/lang="zh"/, 'lang="zh-Hans"');
  if (tag !== m[0]) { s = s.replace(m[0], tag); out.set(rel, s); langFixed++; }
}
// 2. hreflang clusters
const langOf = (rel) => (read(rel).match(/<html\b[^>]*\slang="([^"]+)"/i) || [])[1] || 'en';
const clusters = new Map();
for (const rel of files) {
  const top = rel.split('/')[0];
  if (!LANGS.includes(top)) continue;
  const en = rel.slice(top.length + 1);
  if (!existsSync(resolve(ROOT, en))) continue; // no clear English original
  if (/noindex/.test((read(en).match(/<meta name="robots"[^>]*>/) || [''])[0])) continue;
  if (!clusters.has(en)) clusters.set(en, [en]);
  clusters.get(en).push(rel);
}
for (const [en, members] of clusters) {
  const lines = members.map((r) => `  <link rel="alternate" hreflang="${r === en ? 'en' : langOf(r)}" href="${url(r)}">`);
  lines.push(`  <link rel="alternate" hreflang="x-default" href="${url(en)}">`);
  const block = lines.join('\n');
  for (const r of members) {
    let s = read(r);
    const stripped = s.replace(/\n?[ \t]*<link rel="alternate" hreflang="[^"]*" href="[^"]*">/g, '');
    const anchor = stripped.match(/<link\s+rel="canonical"[^>]*>/i);
    if (!anchor) { console.error('no canonical in ' + r); continue; }
    const next = stripped.replace(anchor[0], anchor[0] + '\n' + block);
    hreflangPages++;
    if (next !== s) out.set(r, next);
  }
}
for (const [rel, s] of out) if (s !== readFileSync(resolve(ROOT, rel), 'utf8')) { changedFiles++; if (!CHECK) writeFileSync(resolve(ROOT, rel), s); }
console.log(`lang: ${langFixed} tag(s) set; hreflang: ${clusters.size} cluster(s), ${hreflangPages} page(s); ${changedFiles} file(s) ${CHECK ? 'would change' : 'changed'}`);

#!/usr/bin/env node
// build-images.mjs: serve photos as AVIF/WebP with the original PNG/JPG as fallback (Leah, Dec 1:
// "serve photos as WebP or AVIF", as a build step, not by hand). Runs in the images workflow on
// every push to main, and by hand after adding images:
//   npm install --no-save sharp@0.33.5 && node scripts/build-images.mjs
//   node scripts/build-images.mjs --check   # exit 1 if anything is missing (no writes)
// 1. For every PNG/JPG of 20 KB or more, writes name.avif and name.webp next to it (same size in
//    pixels), keeping each only when it is smaller than the original.
// 2. In every HTML page, wraps <img src="...png|jpg"> in <picture> with AVIF and WebP <source>s.
//    The original <img> stays inside untouched (alt, width, height, loading, classes), so old
//    browsers, social cards and anything linking the PNG still work. <picture> gets
//    display:contents so page layout is exactly as before. Skips <img> inside <script>,
//    <template>, <noscript> and existing <picture>, and <img> that already has srcset.
// Ad tags, GA and ads.txt are never touched (only <img> markup changes).
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, dirname, resolve, relative, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const MIN_BYTES = 20 * 1024;
// Private, print-only and tooling folders stay as they are.
const SKIP_DIRS = new Set(['.git', '.github', 'node_modules', 'scripts', 'or-family', 'docs', '.claude', '.cache']);
const SKIP_PATHS = ['boards/print/'];
const SKIP_NAMES = /^(favicon|apple-touch-icon)/i;
const RASTER = /\.(png|jpe?g)$/i;

const walk = (d, test, out = []) => {
  for (const n of readdirSync(d)) {
    const f = join(d, n), rel = relative(ROOT, f).split('\\').join('/');
    if (SKIP_DIRS.has(n) || SKIP_PATHS.some((p) => (rel + '/').startsWith(p))) continue;
    const st = statSync(f);
    if (st.isDirectory()) walk(f, test, out);
    else if (test(n, st)) out.push(f);
  }
  return out;
};
const stem = (f) => f.slice(0, -extname(f).length);

// 1. Variants
let sharp = null;
const loadSharp = async () => {
  if (sharp) return sharp;
  try { sharp = (await import('sharp')).default; } catch {
    console.error('build-images: sharp is not installed. Run: npm install --no-save sharp@0.33.5');
    process.exit(2);
  }
  return sharp;
};
const sources = walk(ROOT, (n, st) => RASTER.test(n) && !SKIP_NAMES.test(n) && st.size >= MIN_BYTES);
let made = 0, missing = 0;
// data/image-variants.json records, per photo, a hash of the original and which copies were kept. A photo that
// is replaced under the same name gets new copies, so visitors never see the old picture (Dec 28). A .webp
// someone made by hand is used only when it has the same pixel size as the original.
const LOG = join(ROOT, 'data/image-variants.json');
const log = existsSync(LOG) ? JSON.parse(readFileSync(LOG, 'utf8')) : {};
const next = {};
const FORMATS = { avif: { quality: 50, effort: 4 }, webp: { quality: 80, effort: 5 } };
const build = async (src) => {
  const rel = relative(ROOT, src).split('\\').join('/');
  const data = readFileSync(src);
  const hash = createHash('sha1').update(data).digest('hex').slice(0, 12);
  const old = log[rel];
  if (old && old.hash === hash && old.kept.every((e) => existsSync(stem(src) + '.' + e))) { next[rel] = old; return; }
  missing++;
  if (CHECK) { console.log('missing or out of date', rel); next[rel] = old || { hash, kept: [] }; return; }
  const s = await loadSharp();
  const dim = await s(data).metadata();
  const kept = [];
  for (const [ext, opts] of Object.entries(FORMATS)) {
    const out = stem(src) + '.' + ext;
    if (existsSync(out) && !(old && old.kept.includes(ext))) {
      const m = await s(out).metadata();
      if (m.width === dim.width && m.height === dim.height) kept.push(ext);
      continue; // made by hand: never overwritten
    }
    const buf = await s(data, { animated: false }).rotate()[ext](opts).toBuffer();
    if (buf.length < data.length * 0.9) { writeFileSync(out, buf); made++; kept.push(ext); }
  }
  next[rel] = { hash, kept };
};
const queue = [...sources];
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await build(queue.shift()); }));
if (!CHECK) writeFileSync(LOG, JSON.stringify(Object.fromEntries(Object.entries(next).sort()), null, 1) + '\n');

// 2. <picture> markup
const PROTECT = /<(script|template|noscript|picture|textarea)\b[\s\S]*?<\/\1\s*>|<!--[\s\S]*?-->/gi;
const attr = (tag, name) => { const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i')); return m ? (m[2] ?? m[3]) : null; };
const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
let pagesChanged = 0, tagsWrapped = 0;
for (const page of walk(ROOT, (n) => n.endsWith('.html'))) {
  const html = readFileSync(page, 'utf8');
  if (!/<img\b/i.test(html)) continue;
  const pageDir = dirname(page);
  let n = 0;
  const wrap = (seg) => seg.replace(/<img\b[^>]*>/gi, (tag) => {
    const src = attr(tag, 'src');
    if (!src || attr(tag, 'srcset') !== null || !RASTER.test(src.split(/[?#]/)[0])) return tag;
    if (/^(?:[a-z]+:)?\/\//i.test(src) || src.startsWith('data:')) return tag;
    const path = src.split(/[?#]/)[0];
    const file = path.startsWith('/') ? join(ROOT, path) : resolve(pageDir, path);
    if (!file.startsWith(ROOT) || !existsSync(file)) return tag;
    const url = (ext) => path.replace(RASTER, '.' + ext);
    const srcs = ['avif', 'webp'].filter((e) => (next[relative(ROOT, file).split('\\').join('/')]?.kept || []).includes(e))
      .map((e) => `<source type="image/${e}" srcset="${esc(url(e))}">`);
    if (!srcs.length) return tag;
    n++;
    return `<picture style="display:contents">${srcs.join('')}${tag}</picture>`;
  });
  let out = '', last = 0;
  for (const m of html.matchAll(PROTECT)) { out += wrap(html.slice(last, m.index)) + m[0]; last = m.index + m[0].length; }
  out += wrap(html.slice(last));
  if (n && out !== html) {
    pagesChanged++; tagsWrapped += n;
    if (CHECK) console.log('needs <picture>', relative(ROOT, page), n);
    else writeFileSync(page, out);
  }
}
console.log(`build-images: ${sources.length} photos checked, ${CHECK ? missing + ' variants missing' : made + ' variants written'}, ${tagsWrapped} <img> ${CHECK ? 'to wrap' : 'wrapped'} on ${pagesChanged} pages`);
if (CHECK && (missing || tagsWrapped)) process.exit(1);

// ga4-check.mjs: every public page must carry the current GA4 tag (2026-10-28).
// The 10/15 snowplow regeneration dropped the tag from 15 camera pages and the September
// state reports, and nobody saw it for two weeks (no page views, no clicks). This finds
// those pages. It is used by finish-pages.mjs (fails the run) and check-data-health.mjs.
//   node scripts/ga4-check.mjs      # lists pages without the tag, exits 1 if any
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Pages that must NOT carry GA4: TV boards (loops that would count as real traffic; they ping
// the Worker's /metric instead), partner add-in pages that open inside Geotab, and the unlisted
// own-map test pages (/maptest/, noindex, Leah-only).
export const NO_GA_DIRS = ['boards', 'tv', 'geotab', 'maptest'];
const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function walk(root, d, out) {
  for (const n of readdirSync(d)) {
    if (n.startsWith('.') || n === 'node_modules' || n === 'scripts') continue;
    const f = join(d, n);
    if (statSync(f).isDirectory()) {
      if (d === root && NO_GA_DIRS.includes(n)) continue;
      walk(root, f, out);
    } else if (n.endsWith('.html')) out.push(f);
  }
  return out;
}

// Where the tag goes: right after <title>. gtag.js reads document.title when it handles the config
// call, so a tag above the title can record a view with no title, which GA shows as "(not set)"
// (Leah 12/22/2026). That got likelier on 12/19, when text-size.css went in above the tag: the
// browser holds the inline config call, and everything below it, until that stylesheet arrives.
const HEAD_RE = /<head(?:\s[^>]*)?>/i; // <head> or <head lang=...>, never <header>
const TITLE_RE = /<title[^>]*>[^<]*<\/title>/i;
const TAGS_RE = /\n?[ \t]*<!-- ga4 -->[\s\S]*?<!-- \/ga4 -->/g;

// Puts exactly one copy of `tag` right after <title> (right after <head> if there is no title).
// Returns null for a page with no <head>. Idempotent.
export function placeGa4Tag(html, tag) {
  const s = html.replace(TAGS_RE, '');
  const head = HEAD_RE.exec(s);
  if (!head) return null;
  const end = s.search(/<\/head>/i);
  const from = head.index + head[0].length;
  const title = TITLE_RE.exec(s.slice(from, end < 0 ? undefined : end));
  const at = title ? from + title.index + title[0].length : from;
  return s.slice(0, at) + '\n' + tag + s.slice(at);
}

// 'double' (each view counts twice), 'early' (tag above the title), or null.
export function ga4TagProblem(html) {
  const first = html.indexOf('<!-- ga4 -->');
  if (first < 0) return null;
  if (html.indexOf('<!-- ga4 -->', first + 1) >= 0) return 'double';
  // A second Google loader without the marker also counts every view twice (found Dec 25 on two pages).
  if ((html.match(/googletagmanager\.com\/gtag\/js/g) || []).length > 1) return 'double';
  const title = TITLE_RE.exec(html);
  return title && title.index > first ? 'early' : null;
}

// Returns { missing, stale, misplaced }: pages with no tag, pages whose tag lacks the current
// outbound test, and pages with the tag above the title or in there twice.
export function checkGa4(root = SITE) {
  const missing = [], stale = [], misplaced = [];
  for (const f of walk(root, root, [])) {
    const s = readFileSync(f, 'utf8');
    if (!/<head(?:\s[^>]*)?>/i.test(s)) continue; // fragments and redirects without a head
    if (!s.includes('<!-- ga4 -->')) missing.push(relative(root, f));
    else if (!s.includes('function mcOut(')) stale.push(relative(root, f));
    if (ga4TagProblem(s)) misplaced.push(relative(root, f));
  }
  return { missing, stale, misplaced };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { missing, stale, misplaced } = checkGa4();
  for (const f of missing) console.error(`  no GA4 tag  ${f}`);
  for (const f of stale) console.error(`  old GA4 tag ${f}`);
  for (const f of misplaced.slice(0, 20)) console.error(`  GA4 tag above the title, or doubled ${f}`);
  if (missing.length || stale.length || misplaced.length) {
    console.error(`\nGA4 check failed: ${missing.length} page(s) without the tag, ${stale.length} with an old tag, ${misplaced.length} with it above the title or doubled. Run: node scripts/add-analytics.mjs`);
    process.exit(1);
  }
  console.log('GA4 check: every public page carries the current tag, once, after its title.');
}

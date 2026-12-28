// check-page-structure.mjs — every page is ONE page (2026-12-22).
// Dec 19 (#91) a one-off edit to the November state-report index pasted the end of the page
// (app box, store buttons, "Built from MileCheck's archive...") into the middle of the
// <html lang="en"> tag. On iPhone the page showed its own ending, a stray ng="en">, and then
// the whole page again under it. It was live for three days before Leah saw it
// ("That whole page looks awful."). Nothing checked for that, so this does.
//
// A page fails when it has more than one <!DOCTYPE>, <html>, </html>, <head>, <body> or site
// header, when the <html> tag is cut off (a "<" inside it), or when anything but comments
// sits between <html> and <head>.
//
//   node scripts/check-page-structure.mjs   # lists broken pages, exits 1 if any
//
// Runs in finish-pages.mjs (last step), the pre-push hook and .github/workflows/page-structure.yml.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function walk(d, out) {
  for (const n of readdirSync(d)) {
    if (n.startsWith('.') || n === 'node_modules' || n === 'scripts') continue;
    const f = join(d, n);
    if (statSync(f).isDirectory()) walk(f, out);
    else if (n.endsWith('.html')) out.push(f);
  }
  return out;
}

const count = (s, re) => (s.match(re) || []).length;

// Tags inside comments, scripts and styles don't count (states/index.html mentions <head> in CSS).
const bare = (s) => s
  .replace(/<!--[\s\S]*?-->/g, '')
  .replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/gi, '$1</script>')
  .replace(/(<style\b[^>]*>)[\s\S]*?<\/style>/gi, '$1</style>');

export function pageProblems(raw) {
  const p = [];
  const s = bare(raw);
  const once = [
    ['<!DOCTYPE>', /<!DOCTYPE/gi],
    ['<html>', /<html[\s>]/gi],
    ['</html>', /<\/html\s*>/gi],
    ['<head>', /<head[\s>]/gi],
    ['<body>', /<body[\s>]/gi],
    ['site header', /<header\b[^>]*\bmc-site-header\b/gi],
  ];
  for (const [name, re] of once) {
    const n = count(s, re);
    if (n > 1) p.push(`${n} x ${name}`);
  }
  const at = s.search(/<html[\s>]/i);
  if (at >= 0) {
    const end = s.indexOf('>', at);
    const tag = end < 0 ? s.slice(at) : s.slice(at, end + 1);
    if (end < 0 || tag.slice(1).includes('<')) p.push('<html> tag is cut off');
    else {
      const head = s.slice(end + 1).search(/<head[\s>]/i);
      if (head >= 0) {
        const between = s.slice(end + 1, end + 1 + head).replace(/<!--[\s\S]*?-->/g, '');
        if (between.trim()) p.push('content before <head>');
      }
    }
  }
  return p;
}

export function checkSite(root = SITE) {
  const bad = [];
  const files = walk(root, []);
  for (const f of files) {
    const probs = pageProblems(readFileSync(f, 'utf8'));
    if (probs.length) bad.push({ page: relative(root, f), probs });
  }
  return { pages: files.length, bad };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { pages, bad } = checkSite();
  if (bad.length) {
    for (const b of bad) console.error(`  ${b.page}: ${b.probs.join(', ')}`);
    console.error(`check-page-structure: ${bad.length} of ${pages} pages are broken (doubled or cut-off page).`);
    process.exit(1);
  }
  console.log(`check-page-structure: ok (${pages} pages, each one page)`);
}

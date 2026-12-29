#!/usr/bin/env node
// Legal footer (compliance audit 2026-12-01): every English page with the standard site footer gets
//  1. one road-safety line under the copyright line (data can be late or wrong, don't use while
//     driving, check the official DOT or 511 source, not affiliated with any government agency), and
//  2. the same Help & legal links: Data sources, Privacy policy, Terms of service, Do Not Sell or
//     Share My Information, Contact, Accessibility. Missing links are added after Privacy policy.
//   node scripts/add-legal-footer.mjs          # write
//   node scripts/add-legal-footer.mjs --check  # count only
// Idempotent: the safety line carries class footer-safety, links are matched by href.
// Skips private, preview and verification paths (add-site-nav.mjs exclusion) and non-English pages.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exclusion } from './add-site-nav.mjs';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const CHECK = process.argv.includes('--check');
export const SAFETY = 'Road, camera and weather information comes from public agencies and can be late or wrong. '
  + 'Don&rsquo;t use this site while driving. Check posted signs and the official state DOT or 511 source before you go. '
  + 'MileCheck is not affiliated with any government agency.';
const SAFETY_P = `<p class="footer-fineprint footer-safety">${SAFETY}</p>`;
const PRIVACY = 'https://milecheckapp.com/milecheck-privacy/';
const LINKS = [
  ['https://milecheckapp.com/milecheck-privacy/terms.html', 'Terms of service'],
  ['https://milecheckapp.com/milecheck-privacy/#do-not-sell', 'Do Not Sell or Share My Information'],
  ['/contact/', 'Contact'],
  ['/accessibility/', 'Accessibility'],
];
const SKIP_REASONS = new Set(['private or support path', 'preview or verification']);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || name === 'node_modules') continue;
    const p = join(dir, name);
    const s = statSync(p);
    if (s.isDirectory()) walk(p, out); else if (name.endsWith('.html')) out.push(p);
  }
  return out;
}

export function patch(html) {
  const fs = html.indexOf('<footer class="site-footer">');
  if (fs < 0) return html;
  const fe = html.indexOf('</footer>', fs);
  if (fe < 0) return html;
  let f = html.slice(fs, fe);
  // 1. safety line after the first fineprint paragraph (the copyright line)
  if (!f.includes('footer-safety')) {
    const m = /( *)<p class="footer-fineprint">[\s\S]*?<\/p>\n?/.exec(f);
    if (m) {
      const end = m.index + m[0].length;
      const nl = m[0].endsWith('\n') ? '' : '\n';
      f = f.slice(0, end) + nl + m[1] + SAFETY_P + '\n' + f.slice(end).replace(/^\n/, '');
    }
  }
  // Slim footer (the /bridges/ state pages): one centered line, no link columns. Safety line plus a row of links.
  if (!f.includes('footer-safety')) {
    const m = /( *)<p class="footer-fineprint" style="text-align:center;">[\s\S]*?<\/p>\n?/.exec(f);
    if (m) {
      const end = m.index + m[0].length;
      const row = LINKS.map(([href, t]) => `<a href="${href}" style="display:inline-block;padding:14px 8px;">${t}</a>`).join('\n        ');
      f = f.slice(0, end) + `${m[1]}<p class="footer-fineprint footer-safety" style="text-align:center;">${SAFETY}</p>\n`
        + `${m[1]}<p class="footer-fineprint" style="text-align:center;">\n        ${row}\n${m[1]}</p>\n` + f.slice(end);
    }
  }
  // 2. Help & legal links
  const h = /(Help &amp; legal<\/p>\s*<ul class="footer-list">)([\s\S]*?)(\n?\s*<\/ul>)/.exec(f);
  if (h) {
    let list = h[2];
    const indent = (/\n( *)<li>/.exec(list) || [, '            '])[1];
    const has = (href) => list.includes(`href="${href}"`);
    if (!has('/data-sources/')) list = `\n${indent}<li><a href="/data-sources/">Data sources</a></li>` + list;
    const add = LINKS.filter(([href]) => !has(href)).map(([href, t]) => `\n${indent}<li><a href="${href}">${t}</a></li>`).join('');
    if (add) {
      const pi = list.indexOf(`href="${PRIVACY}"`);
      if (pi >= 0) {
        const liEnd = list.indexOf('</li>', pi) + 5;
        list = list.slice(0, liEnd) + add + list.slice(liEnd);
      } else list += add;
    }
    f = f.replace(h[0], h[1] + list + h[3]);
  }
  return html.slice(0, fs) + f + html.slice(fe);
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isMain) {
  let changed = 0, seen = 0;
  for (const p of walk(ROOT)) {
    const rel = relative(ROOT, p).split(sep).join('/');
    const html = readFileSync(p, 'utf8');
    if (!html.includes('<footer class="site-footer">')) continue;
    if (SKIP_REASONS.has(exclusion(rel, ''))) continue;
    if (rel.startsWith('mountain-visibility-privacy/')) continue; // another app's own legal page
    const lang = (/<html[^>]*\blang="([^"]+)"/i.exec(html) || [, 'en'])[1].toLowerCase();
    if (!lang.startsWith('en')) continue;
    seen++;
    const out = patch(html);
    if (out !== html) { changed++; if (!CHECK) writeFileSync(p, out); }
  }
  console.log(`add-legal-footer: ${seen} pages with the site footer, ${changed} ${CHECK ? 'need' : 'got'} the legal footer`);
}

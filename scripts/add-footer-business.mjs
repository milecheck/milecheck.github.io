#!/usr/bin/env node
// add-footer-business.mjs: one "For business" list in the footer of every English page, each link starting with who it is for
// (Leah, 2027-01-01: "Unclear of the differences for these. Like, I wouldn't know which one to click for what.").
// It replaces the older "For business", "For partners" and "B2B Opportunities" lists, and the link site-nav.js used to add.
// Change LINKS here and run it again. A second run changes nothing. Styles: .footer-biz in style.css.
//   node scripts/add-footer-business.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exclusion } from './add-site-nav.mjs';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
export const LINKS = [
  ['/partners/corridor-boards.html', 'Gas stations and truck stops', 'Road boards for your TV'],
  ['/fleets/', 'Fleets and dispatch', 'Mile markers for your vehicles'],
  ['/milepost-dataset/', 'Software and map companies', 'Mile marker data license'],
  ['/sponsor/', 'Advertisers', 'Sponsor MileCheck'],
  ['mailto:sales@milecheckapp.com', 'Anything else', 'Email us'],
];
const YEAR = 2027;
export const BLOCK = `        <!-- footer-biz:start -->
        <div class="footer-col footer-biz">
          <p class="footer-label">For business</p>
          <ul class="footer-list">
${LINKS.map(([h, who, what]) => `            <li><a href="${h}"${h.startsWith('/') ? ' target="_blank" rel="noopener"' : ''}><b>${who}</b> <span>${what}</span></a></li>`).join('\n')}
          </ul>
        </div>
        <!-- footer-biz:end -->
`;
const SKIP = new Set(['private or support path', 'preview or verification']);
function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}
export function patch(html) {
  const a = html.indexOf('<footer class="site-footer">'), z = a < 0 ? -1 : html.indexOf('</footer>', a);
  if (z < 0) return html;
  let f = html.slice(a, z).replace(/(&copy;|©) 20\d\d MileCheck/g, `$1 ${YEAR} MileCheck`);
  if (f.includes('class="footer-grid"')) {
    f = f.replace(/[ \t]*<!-- footer-biz:start -->[\s\S]*?<!-- footer-biz:end -->\n/g, '')
      .replace(/[ \t]*<div class="footer-col">\s*<p class="footer-label">(?:For business|For partners|B2B Opportunities)<\/p>[\s\S]*?<\/div>\n?/g, '');
    // the grid's own closing tag is the one right after the last column
    const last = f.lastIndexOf('<div class="footer-col'), end = f.indexOf('</div>', f.indexOf('</ul>', last));
    if (last < 0 || end < 0 || !/^<\/div>\s*<\/div>/.test(f.slice(end))) throw new Error('footer columns not as expected');
    f = f.slice(0, end + 6) + '\n' + BLOCK + f.slice(end + 6).replace(/^\n/, '');
  }
  return html.slice(0, a) + f + html.slice(z);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let n = 0, seen = 0;
  for (const p of walk(ROOT)) {
    const rel = relative(ROOT, p).split(sep).join('/'), html = readFileSync(p, 'utf8');
    if (!html.includes('<footer class="site-footer">') || SKIP.has(exclusion(rel, '')) || rel.startsWith('mountain-visibility-privacy/')) continue;
    if (!(/<html[^>]*\blang="([^"]+)"/i.exec(html) || [, 'en'])[1].toLowerCase().startsWith('en')) continue;
    seen++;
    let out; try { out = patch(html); } catch (e) { throw new Error(`${rel}: ${e.message}`); }
    if (out !== html) { writeFileSync(p, out); n++; }
  }
  console.log(`add-footer-business: ${seen} pages, ${n} changed`);
}

#!/usr/bin/env node
// add-footer.mjs: one short footer for the whole site, grouped by who it is for: drivers, businesses, help and legal
// (Leah, 2027-01-01: "footer", and "Unclear of the differences for these. Like, I wouldn't know which one to click for what.").
// It rebuilds the inside of <footer class="site-footer"> and keeps each page's own fine print, safety line, Amazon line and app store links.
// Pages in other languages keep their own translated lists in the same look. A second run changes nothing. Styles: assets/footer.css.
//   node scripts/add-footer.mjs
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exclusion } from './add-site-nav.mjs';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const V = createHash('sha256').update(readFileSync(join(ROOT, 'assets/footer.css'))).digest('hex').slice(0, 8);
const YEAR = 2027, PRIV = 'https://milecheckapp.com/milecheck-privacy/';
export const DRIVERS = [['/maps/mile-markers/', 'Mile marker map'], ['/cameras/', 'Live cameras'], ['/closures/', 'Road closures'], ['/passes/', 'Mountain passes'], ['/maps/', 'All maps']];
export const BUSINESS = [['/partners/corridor-boards.html', 'Road boards for stores'], ['/partners/', 'Mile marker data license'], ['/sponsor/', 'Sponsor MileCheck'], ['mailto:sales@milecheckapp.com', 'Email sales']];
export const HELP = [['/contact/', 'Contact'], ['mailto:feedback@milecheckapp.com', 'Send feedback'], ['/data-sources/', 'Data sources'], ['/accessibility/', 'Accessibility'],
  [PRIV, 'Privacy policy'], [PRIV + 'terms.html', 'Terms of service'], [PRIV + '#do-not-sell', 'Do Not Sell or Share My Information']];
const MORE = [['/blog/', 'Blog'], ['https://www.instagram.com/milecheck_app', 'Instagram'], ['https://www.facebook.com/share/1FT9JtkH5D/?mibextid=wwXIfr', 'Facebook'],
  ['https://www.linkedin.com/company/milecheck', 'LinkedIn'], ['https://www.reddit.com/user/MileCheckApp/', 'Reddit']];
// The section a page is in takes the "Mountain passes" place.
const SECTION = [[/^(maptest\/)?mountains\//, ['/mountains/', 'Mountain conditions']], [/^(seattle-drawbridges|bridges)\//, ['/bridges/', 'Drawbridges by state']]];
const a = ([h, t]) => `<a href="${h}"${h.startsWith('mailto:') ? '' : ' target="_blank" rel="noopener"'}>${t}</a>`;
const li = (l) => `              <li>${typeof l === 'string' ? l : a(l)}</li>`;
const group = (label, items, cls = '') => `          <details class="footer-col${cls}" open>
            <summary class="footer-label">${label}</summary>
            <ul class="footer-list">
${items}
            </ul>
          </details>`;
const col = (label, links, cls) => group(label, links.map(li).join('\n'), cls);
// Phones: each group starts closed, one tap opens it. Without JavaScript all groups are open.
const FOLD = '<script>if(window.matchMedia&&matchMedia("(max-width:760px)").matches)document.querySelectorAll(".site-footer details").forEach(function(d){d.removeAttribute("open")});</script>';
function walk(dir, out = []) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules') continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p, out); else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}
export function patch(html, rel) {
  const s = html.indexOf('<footer class="site-footer">'), z = s < 0 ? -1 : html.indexOf('</footer>', s);
  if (z < 0) return html;
  const f = html.slice(s, z), en = (/<html[^>]*\blang="([^"]+)"/i.exec(html) || [, 'en'])[1].toLowerCase().startsWith('en');
  const fine = [...f.matchAll(/<p class="footer-fineprint[^"]*"[^>]*>[\s\S]*?<\/p>/g)].map((m) => m[0])
    .filter((p) => !/<a [^>]*>\s*(Terms of service|Privacy Policy)\s*<\/a>/.test(p))
    .map((p) => p.replace(/\s*(?:&middot;|·)?\s*<a [^>]*milecheck-privacy\/"[^>]*>Privacy policy<\/a>/, '').replace(/ style="[^"]*"/, '').replace(/(&copy;|©) 20\d\d MileCheck/, `$1 ${YEAR} MileCheck`));
  if (!fine.length) throw new Error('no fine print');
  let cols;
  if (en) {
    const store = (re, t) => { const m = new RegExp(`<a [^>]*href="[^"]*${re}[^"]*"[^>]*>`).exec(f); return m ? [`${m[0]}${t}</a>`] : []; };
    const sec = SECTION.find(([re]) => re.test(rel));
    const drivers = DRIVERS.map((l) => (sec && l[0] === '/passes/' ? sec[1] : l));
    if (!f.includes('class="footer-grid"')) cols = null; // map pages and the /bridges/ state pages: one row of links, no lists
    else cols = [col('Drivers', [...drivers, ...store('apps\\.apple\\.com', 'iPhone app'), ...store('play\\.google\\.com', 'Android app')], ' footer-col-two'),
      col('Businesses', rel === 'partners/corridor-boards.html' ? BUSINESS.filter((l) => l[0] !== '/sponsor/') : BUSINESS),
      col('Help and legal', HELP, ' footer-col-two footer-col-help')];
  } else {
    cols = [...f.matchAll(/<(?:p|summary) class="footer-label"[^>]*>([\s\S]*?)<\/(?:p|summary)>\s*<ul class="footer-list">([\s\S]*?)<\/ul>/g)]
      .map((m) => group(m[1], [...m[2].matchAll(/<li>([\s\S]*?)<\/li>/g)].map((x) => li(x[1])).join('\n'), ' footer-col-plain'));
    if (!cols.length) throw new Error('no lists');
  }
  const body = `<footer class="site-footer">
    <!-- footer:start (scripts/add-footer.mjs) -->
    <link rel="stylesheet" href="/assets/footer.css?v=${V}">
    <div class="container">
      <div class="footer-glass">
        <div class="footer-top">
          <div class="footer-col-brand"><img width="120" height="120" src="/assets/app-icon-60.png" alt=""><p class="footer-brand">MileCheck</p></div>${en ? `\n          <p class="footer-more">${(cols ? MORE : HELP.filter((l) => !/feedback|data-sources/.test(l[0]))).map(a).join(' ')}</p>` : ''}
        </div>${cols ? `\n        <div class="footer-grid">\n${cols.join('\n')}\n        </div>\n        ${FOLD}` : ''}
      </div>
      ${fine.join('\n      ')}
    </div>
    <!-- footer:end -->
  `;
  return html.slice(0, s) + body + html.slice(z);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let n = 0, seen = 0;
  for (const p of walk(ROOT)) {
    const rel = relative(ROOT, p).split(sep).join('/'), html = readFileSync(p, 'utf8');
    if (!html.includes('<footer class="site-footer">') || exclusion(rel, '') === 'private or support path' || rel.startsWith('mountain-visibility-privacy/')) continue;
    seen++;
    let out; try { out = patch(html, rel); } catch (e) { throw new Error(`${rel}: ${e.message}`); }
    if (out !== html) { writeFileSync(p, out); n++; }
  }
  console.log(`add-footer: ${seen} pages, ${n} changed`);
}

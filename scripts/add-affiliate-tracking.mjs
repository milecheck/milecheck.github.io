// Every Amazon affiliate link sends a GA4 affiliate_click (12/3: guide pages had none, so GA4 missed those clicks).
// Idempotent: skips links that already carry an onclick with affiliate_click.
import fs from 'node:fs'; import path from 'node:path';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
let pages = 0, links = 0;
function placement(rel) { return rel.startsWith('gear/') ? 'gear-page' : 'guide-link'; }
function walk(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name.startsWith('.') || e.name === 'node_modules' || e.name === 'scripts') continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    if (!p.endsWith('.html')) continue;
    const s = fs.readFileSync(p, 'utf8'); let n = 0;
    const pl = placement(path.relative(root, p));
    const out = s.replace(/<a (?=[^>]*href="https?:\/\/(?:www\.)?(?:amazon\.com|amzn\.to)[^"]*")([^>]*)>/g, (m, attrs) => {
      if (/onclick=/.test(attrs)) return m;
      n++;
      return `<a ${attrs} onclick="window.gtag&&gtag('event','affiliate_click',{partner:'amazon',placement:'${pl}',page_path:location.pathname})">`;
    });
    if (n) { fs.writeFileSync(p, out); pages++; links += n; }
  }
}
walk(root);
console.log(`add-affiliate-tracking: ${links} links on ${pages} pages`);

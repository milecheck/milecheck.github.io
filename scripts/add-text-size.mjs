// Adds the text size control to every page that carries the shared nav or the Support tab.
// Head: inline snippet (sets data-ts before paint, no jump) + text-size.css. Body: text-size.js.
// Idempotent: a page that already has the marker is skipped. Run after any page generator.
import fs from 'node:fs'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const MARK = 'mc-ts-head';
const HEAD = `<script id="${MARK}">try{var s=localStorage.getItem('mc-ts');if(s==='1'||s==='2')document.documentElement.setAttribute('data-ts',s)}catch(e){}</script><link rel="stylesheet" href="/assets/text-size.css">`;
const BODY = '<script src="/assets/text-size.js" defer></script>';
let changed = 0, seen = 0;
function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) {
  if (f.name.startsWith('.') || f.name === 'node_modules') continue;
  const p = path.join(d, f.name);
  if (f.isDirectory()) walk(p); else if (f.name.endsWith('.html')) fix(p);
} }
function fix(p) {
  let t = fs.readFileSync(p, 'utf8');
  if (!/assets\/(site-nav\.css|support-card\.js)/.test(t) || !/<head[^>]*>/i.test(t) || !/<\/body>/i.test(t)) return;
  seen++; if (t.includes(MARK)) return;
  t = t.replace(/<head([^>]*)>/i, m => m + '\n' + HEAD);
  t = t.replace(/<\/body>/i, BODY + '\n</body>');
  fs.writeFileSync(p, t); changed++;
}
walk(ROOT);
console.log(`text size: ${changed} pages updated, ${seen} eligible`);

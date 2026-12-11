// Link /corridors/i-4/ from the Florida camera pages that sit on I-4 (audit 11/11, Leah "go"). A plain list item in the
// existing "Keep exploring" list. Runs after add-related-links.mjs, which rebuilds that list. Idempotent.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const PAGES = ['cameras/florida', 'cameras/orlando', 'cameras/tampa', 'cameras/daytona-beach'];
const LI = '<li><a href="/corridors/i-4/" data-k="Interstate corridor">I-4 traffic cameras and conditions</a></li>';
const OLD = /<li><a href="\/corridors\/i-4\/"(?: data-k="[^"]*")?>[^<]*<\/a><\/li>/;
let changed = 0;
for (const p of PAGES) {
  const f = `${p}/index.html`;
  if (!existsSync(f)) continue;
  const o = readFileSync(f, 'utf8');
  let s = o;
  if (OLD.test(s)) s = s.replace(OLD, LI);
  else {
    const i = s.indexOf('<!-- related:start -->');
    const j = i < 0 ? -1 : s.indexOf('</ul>', i);
    if (j < 0) continue;
    s = s.slice(0, j) + '  ' + LI + '\n    ' + s.slice(j);
  }
  if (s !== o) { writeFileSync(f, s); changed++; }
}
console.log(`i-4 camera links: ${changed} pages changed`);

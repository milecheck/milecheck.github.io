#!/usr/bin/env node
// home-sky-lower.mjs: the homepage's lower half in the sky look (Leah, 2026-12-31). Adds assets/home-lower.css, an icon on
// each business card, and writes two all-caps buttons in normal case. No wording or price changes. A second run changes nothing.
//   node scripts/home-sky-lower.mjs
import fs from 'node:fs';
const V = '20261231-1', F = 'index.html';
const was = fs.readFileSync(F, 'utf8'); let s = was.replace(/<!-- home-lower -->.*?<!-- \/home-lower -->\n?/g, '').replace(/<!-- bi -->.*?<!-- \/bi -->/g, '');
const put = (from, to) => { const n = s.split(from).length - 1; if (n !== 1) throw new Error(`${F}: ${n} of ${from}`); s = s.replace(from, () => to); };
put('</head>', `<!-- home-lower --><link rel="stylesheet" href="/assets/home-lower.css?v=${V}"><!-- /home-lower -->\n</head>`);
const ICON = {
  'api/': 'M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 5l-3 14',
  'api/plan/': 'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3zM4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
  'fleets/': 'M2 6h12v11H2zM14 10h4l4 4v3h-8M6 20a2 2 0 100-4 2 2 0 000 4zM18 20a2 2 0 100-4 2 2 0 000 4z',
  'partners/corridor-boards.html': 'M3 4h18v12H3zM8 21h8M12 16v5',
  'sponsor/': 'M4 10v4h3l9 5V5l-9 5zM19.5 9a4 4 0 010 6',
};
for (const [href, d] of Object.entries(ICON)) {
  const a = `<a class="linkrow" href="${href}">`;
  put(a, `${a}<!-- bi --><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg><!-- /bi -->`);
}
s = s.replace('>ALL BUSINESS PRODUCTS &rarr;<', '>All business products<').replace('>MORE INFORMATION &rarr;<', '>More information<').replace(/<span class="tag">&#9679; /g, '<span class="tag">');
if (s !== was) fs.writeFileSync(F, s);
console.log(`home-sky-lower: ${s !== was ? 1 : 0} changed`);

#!/usr/bin/env node
// sky-article-pages.mjs: the homepage's sky and glass look on blog articles (Leah, 2027-01-01: "it needs to be in new ui").
// Add an article to PAGES to give it the look. Text, prices and schema are not touched. Runs after every add-* step.
// A second run changes nothing. A missing piece stops the run.
//   node scripts/sky-article-pages.mjs
import fs from 'node:fs';
const V = '20270101-4';
const road = fs.readFileSync(new URL('./sky-road-pages.mjs', import.meta.url), 'utf8');
const piece = (n) => (new RegExp(`const ${n} = '(.*)';`).exec(road) || (() => { throw new Error(`no ${n} in sky-road-pages.mjs`); })())[1];
const HEAD = `<!-- sky:head --><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/sky-page.css?v=${piece('V')}"><link rel="stylesheet" href="/assets/sky-article.css?v=${V}"><!-- /sky:head -->\n`;
export const PAGES = ['blog/ship-your-car-or-rent-turo-or-drive.html', 'blog/pokemon-go-map-vs-mile-markers.html'];
let n = 0;
for (const f of PAGES) {
  const was = fs.readFileSync(f, 'utf8');
  let s = was.replace(/<!-- sky:(\w+) -->[\s\S]*?<!-- \/sky:\1 -->\n?/g, '');
  const put = (from, to) => { if (s.split(from).length !== 2) throw new Error(`${f}: ${s.split(from).length - 1} of ${from}`); s = s.replace(from, () => to); };
  put('</head>', HEAD + '</head>');
  const skip = '<a class="skip-link" href="#main-content">Skip to content</a>\n';
  put(skip, skip + piece('BAND') + piece('SPONSOR') + '\n');
  if (s !== was) { fs.writeFileSync(f, s); n++; }
}
console.log(`sky-article-pages: ${n} changed`);

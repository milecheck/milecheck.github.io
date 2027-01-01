#!/usr/bin/env node
// sky-search-page.mjs: puts the homepage's sky look on /search/ and 404.html (Leah, 2026-12-31: "lets make this one the new ui ux").
// Same pieces as sky-road-pages.mjs. Runs after gen-search-page.mjs and every add-* step. A second run changes nothing.
//   node scripts/sky-search-page.mjs
import fs from 'node:fs';
const V = '20261231-1';
const road = fs.readFileSync(new URL('./sky-road-pages.mjs', import.meta.url), 'utf8');
const piece = (n) => (new RegExp(`const ${n} = '(.*)';`).exec(road) || (() => { throw new Error(`no ${n} in sky-road-pages.mjs`); })())[1];
const skyV = piece('V'), BAND = piece('BAND'), SPONSOR = piece('SPONSOR');
const HEAD = `<!-- sky:head --><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/sky-page.css?v=${skyV}"><link rel="stylesheet" href="/assets/sky-search.css?v=${V}"><!-- /sky:head -->\n`;
let n = 0;
for (const f of ['search/index.html', '404.html']) {
  const was = fs.readFileSync(f, 'utf8'); let s = was.replace(/<!-- sky:(\w+) -->[\s\S]*?<!-- \/sky:\1 -->\n?/g, '');
  const put = (from, to) => { if (s.split(from).length !== 2) throw new Error(`${f}: ${s.split(from).length - 1} of ${from}`); s = s.replace(from, () => to); };
  put('</head>', HEAD + '</head>');
  const skip = '<a class="skip-link" href="#main-content">Skip to content</a>\n';
  put(skip, skip + BAND + (f === '404.html' ? '' : SPONSOR) + '\n');
  if (s !== was) { fs.writeFileSync(f, s); n++; }
}
console.log(`sky-search-page: ${n} changed`);

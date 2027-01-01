#!/usr/bin/env node
// sky-hub-pages.mjs: the homepage's sky look on the eight main list pages (Leah, 2026-12-31: "i think we're ready to move the
// whole website over to the new ui design in batches"). Batch 1. Text, titles, answers and schema are not touched.
// It also puts the app prompt low on /maps/, removes the second one on /cameras/, and gives /passes/ the same menu as the
// other pages. Runs after every add-* step. A second run changes nothing. A missing piece stops the run.
//   node scripts/sky-hub-pages.mjs
import fs from 'node:fs';
import { headerPartial } from './add-site-nav.mjs';
const V = '20270101-1';
const road = fs.readFileSync(new URL('./sky-road-pages.mjs', import.meta.url), 'utf8');
const piece = (n) => (new RegExp(`const ${n} = '(.*)';`).exec(road) || (() => { throw new Error(`no ${n} in sky-road-pages.mjs`); })())[1];
const BAND = piece('BAND'), SPONSOR = piece('SPONSOR');
const HEAD = `<!-- sky:head --><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/sky-page.css?v=${piece('V')}"><link rel="stylesheet" href="/assets/sky-hub.css?v=${V}"><!-- /sky:head -->\n`;
export const HUBS = ['maps', 'cameras', 'passes', 'corridors', 'road-conditions', 'seasonal']; // 'states' and 'canada' wait for a new list design (Leah, 2027-01-01)
const APP = /<!-- app-block:start -->[\s\S]*?<!-- app-block:end -->\n?/;
let n = 0;
for (const h of HUBS) {
  const f = `${h}/index.html`, was = fs.readFileSync(f, 'utf8');
  let s = was.replace(/<!-- sky:(\w+) -->[\s\S]*?<!-- \/sky:\1 -->\n?/g, '');
  const put = (from, to) => { if (s.split(from).length !== 2) throw new Error(`${f}: ${s.split(from).length - 1} of ${from}`); s = s.replace(from, () => to); };
  if (h === 'passes' && !s.includes('mc-site-header')) {
    const nav = /<!-- site-nav:assets -->[\s\S]*?<!-- \/site-nav:assets -->\n?/.exec(fs.readFileSync('corridors/index.html', 'utf8'));
    const old = /[ \t]*<header class="site-header">[\s\S]*?<\/header>\n/.exec(s), js = /<script>\(function\(\)\{var t=document\.querySelector\("\.nav-toggle"\)[\s\S]*?<\/script>\n?/.exec(s);
    if (!nav || !old || !js) throw new Error(`${f}: old menu not found`);
    put(old[0], headerPartial(f).trim() + '\n'); put(js[0], ''); put('</head>', '  ' + nav[0] + '</head>');
  }
  if (h === 'maps' || h === 'cameras') {
    const app = APP.exec(s); // add-app-block.mjs puts it under the title
    if (h === 'maps' && !app) throw new Error(`${f}: no app block`);
    if (app) s = s.replace(app[0], '');
    if (h === 'maps') put('<!-- footer-hub:start -->', app[0].trimEnd() + '\n<!-- footer-hub:start -->');
  }
  put('</head>', HEAD + '</head>');
  const skip = '<a class="skip-link" href="#main-content">Skip to content</a>\n';
  put(skip, skip + BAND + SPONSOR + '\n');
  if (s !== was) { fs.writeFileSync(f, s); n++; }
}
console.log(`sky-hub-pages: ${n} changed`);

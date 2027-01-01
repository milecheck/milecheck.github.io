#!/usr/bin/env node
// gen-ask-roy-page.mjs: /ask-roy/, the page Google can show for "ask roy" (Leah, 2026-12-31).
// The header, footer and sky come from the finished /search/ page, so they match the site. Wording passed through ChatGPT 12/31.
// Runs in finish-pages.mjs after sky-search-page.mjs. A second run changes nothing.
//   node scripts/gen-ask-roy-page.mjs
import fs from 'node:fs';
const V = '20261231-2', F = 'ask-roy/index.html', URL_ = 'https://milecheckapp.com/ask-roy/';
const TITLE = 'Ask Roy about road conditions | MileCheck';
const DESC = 'Ask Roy about closures or chain controls. He also answers questions about pass conditions. Answers use live state DOT feeds and show the source and time.';
const FAQ = [
  ['What is Ask Roy?', 'Ask Roy is the question box on milecheckapp.com. Roy answers road questions using the same state DOT feeds as MileCheck. Roy is MileCheck’s mascot, a cartoon badger in a hard hat.'],
  ['What can I ask Roy?', 'Ask about closures or crashes. You can also ask about chain controls or roadwork. Roy can report road surface conditions on mountain passes. Name the highway and state, or give the highway and a town or pass. Roy does not plan routes or tell you whether to go.'],
  ['Where do the answers come from?', 'Answers come from the state DOT responsible for the road. Roy names the DOT and tells you how long ago the report was read. A DOT feed with nothing listed does not mean the road is clear. Some states publish less information than others.'],
  ['How many questions can I ask?', 'You can ask 5 questions a day. The count resets each day.'],
];
const TRY = ['Is there ice on Snoqualmie Pass?', 'Is I-80 closed in Wyoming?', 'Do I need chains on Donner Pass?'];
let s = fs.readFileSync('search/index.html', 'utf8');
const swap = (re, to) => { const m = s.match(new RegExp(re.source, re.flags.replace('g', '') + 'g')); if (!m || m.length !== 1) throw new Error(`${m ? m.length : 0} of ${re}`); s = s.replace(re, () => to); };
swap(/<meta name="robots" content="noindex,follow">\n/, '');
swap(/<title>[^<]*<\/title>/, `<title>${TITLE}</title>`);
for (const [k, v] of [['name="description"', DESC], ['property="og:title"', TITLE], ['property="og:description"', DESC], ['property="og:url"', URL_], ['name="twitter:title"', TITLE], ['name="twitter:description"', DESC]]) swap(new RegExp(`<meta ${k} content="[^"]*">`), `<meta ${k} content="${v}">`);
swap(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${URL_}">`);
swap(/<link rel="stylesheet" href="\/assets\/sky-search\.css\?v=[^"]*">/, `<link rel="stylesheet" href="/assets/ask-roy.css?v=${V}">`);
swap(/<style>\s*\.srch\{[\s\S]*?<\/style>\n?/, '');
const org = { '@type': 'Organization', '@id': 'https://milecheckapp.com/#org', name: 'MileCheck', url: 'https://milecheckapp.com/' };
const ld = [
  { '@context': 'https://schema.org', '@type': 'WebPage', '@id': URL_ + '#webpage', url: URL_, name: 'Ask Roy about road conditions', alternateName: 'Ask Roy', description: DESC, publisher: org, dateModified: '2026-12-31' },
  { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
];
if (!s.includes('application/ld+json')) throw new Error('no JSON-LD in /search/');
s = s.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g, '').replace('</head>', () => ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x)}</script>\n`).join('') + '</head>');
swap(/<main id="main-content"[\s\S]*?<\/main>\s*<script>[\s\S]*?<\/script>/, `<main id="main-content" class="ar" tabindex="-1">
    <div class="ar-top"><div><h1>Ask Roy about road conditions</h1>
    <p class="ar-lede">Type a road and a place. Roy checks live state DOT feeds and tells you what they report.</p></div>
    <img src="/assets/home/roy.webp" width="360" height="630" alt="Roy, MileCheck’s badger in a hard hat"></div>
    <div class="ar-box"><form id="roy-form"><textarea id="roy-q" maxlength="300" rows="3" aria-label="Your road question" placeholder="${TRY[0]}"></textarea>
      <div class="ar-row"><button type="submit">Ask Roy</button><p id="roy-count" aria-live="polite">5 questions a day.</p></div></form>
      <div id="roy-out" aria-live="polite" hidden></div>
      <div class="ar-try">${TRY.map((q) => `<button type="button" data-q="${q}">${q}</button>`).join('')}</div>
      <p class="ar-note">Roy is in beta. Answers can be wrong or out of date. Check the linked page and posted signs before you drive.</p></div>
    <div class="ar-faq">${FAQ.map(([q, a]) => `<section><h2>${q}</h2><p>${a}</p></section>`).join('')}</div>
    <div class="ar-more"><a href="/road-conditions/">Road conditions by state</a><a href="/closures/">Closures map</a><a href="/passes/">Mountain passes</a><a href="/chain-laws/">Chain laws by state</a><a href="/data-sources/">Data sources</a></div>
  </main>
  <script src="/assets/ask-roy.js?v=${V}" defer></script>`);
swap(/(<a href="\/search\/" data-nav-link="search" class="mc-nav-search") aria-current="page"/, '<a href="/search/" data-nav-link="search" class="mc-nav-search"');
s = s.replace(/ct=search\b/g, 'ct=ask-roy').replace(/utm_campaign%3Dsearch\b/g, 'utm_campaign%3Dask-roy');
fs.mkdirSync('ask-roy', { recursive: true });
const was = fs.existsSync(F) ? fs.readFileSync(F, 'utf8') : '';
if (s !== was) fs.writeFileSync(F, s);
// Links to the page from the pages people land on. Each is added once.
const LINKS = {
  'index.html': ['<p class="hs-more">Also: ', '<a href="/ask-roy/">Ask Roy a road question</a>'],
  'road-conditions/index.html': ['For one national view, use the <a href="/closures/">US closures map</a>.', ' You can also <a href="/ask-roy/">ask Roy</a> about one road.'],
  'search/index.html': ['<h2>Or start from a hub</h2>\n      ', '<a href="/ask-roy/">Ask Roy</a>'],
  '404.html': ['<h2>Or start from a hub</h2>\n      ', '<a href="/ask-roy/">Ask Roy</a>'],
};
for (const [f, [after, add]] of Object.entries(LINKS)) {
  const p = fs.readFileSync(f, 'utf8'); if (p.includes(add)) continue;
  if (p.split(after).length !== 2) throw new Error(`${f}: ${p.split(after).length - 1} of ${after}`);
  fs.writeFileSync(f, p.replace(after, () => after + add)); console.log(`  linked from ${f}`);
}
console.log(`gen-ask-roy-page: ${s !== was ? 1 : 0} changed`);

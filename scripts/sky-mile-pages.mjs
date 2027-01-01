#!/usr/bin/env node
// sky-mile-pages.mjs: /what-mile-marker-am-i-at/ and /what-highway-am-i-on/ in the homepage's sky look, with the street answer
// for a phone that is off the highway (Leah, 2026-12-31). Header, footer and sky come from the finished /search/ page.
// The title, description, canonical, guide, links and state list are kept from each page as it stands. New wording went through ChatGPT 12/31.
// Runs in finish-pages.mjs after sky-search-page.mjs. A second run changes nothing.
//   node scripts/sky-mile-pages.mjs
import fs from 'node:fs';
const V = '20261231-1';
const PAGES = {
  'what-mile-marker-am-i-at': ['Find the nearest highway mile marker. On a U.S. street, see the street name and cross streets.', ''],
  'what-highway-am-i-on': ['Find your highway and the nearest mile marker. On a U.S. street, see the street name and cross streets.', ' mk-hwy'],
};
const HOW = '<p>If you’re not on a highway, the page shows the street name and cross streets when available. Street names come from U.S. Census Bureau maps. Block numbers are currently available only around Seattle, Portland and Orlando.</p>';
const shell = fs.readFileSync('search/index.html', 'utf8');
let n = 0;
for (const [slug, [lede, cls]] of Object.entries(PAGES)) {
  const F = `${slug}/index.html`, was = fs.readFileSync(F, 'utf8');
  const take = (re, optional) => { const m = was.match(re); if (!m && !optional) throw new Error(`${F}: no ${re}`); return m ? m[0] : ''; };
  const title = take(/<title>[^<]*<\/title>/), h1 = take(/<h1>[^<]*<\/h1>/), canon = take(/<link rel="canonical" href="[^"]*">/);
  const metas = ['name="description"', 'property="og:title"', 'property="og:description"', 'property="og:url"', 'name="twitter:title"', 'name="twitter:description"'].map((k) => [k, take(new RegExp(`<meta ${k} content="[^"]*">`))]);
  const ld = was.match(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g); if (!ld) throw new Error(`${F}: no JSON-LD`);
  let how = take(/<details class="marker-details">[\s\S]*?<\/details>/); if (!how.includes(HOW)) how = how.replace('<p>This lookup runs once.', () => HOW + '<p>This lookup runs once.');
  if (!how.includes(HOW)) throw new Error(`${F}: details text changed`);
  const apps = take(/<p[^>]*>Does your map app show it\?[\s\S]*?<\/p>/, true), q = take(/<!-- qlinks:start -->[\s\S]*?<!-- qlinks:end -->/, true);
  const guide = take(/<!-- guide:start -->[\s\S]*?<!-- guide:end -->/, true), states = take(/<script type="application\/json" id="marker-states">[\s\S]*?<\/script>/);
  let s = shell;
  const swap = (re, to) => { const m = s.match(new RegExp(re.source, 'g')); if (!m || m.length !== 1) throw new Error(`${F}: ${m ? m.length : 0} of ${re}`); s = s.replace(re, () => to); };
  swap(/<meta name="robots" content="noindex,follow">\n/, '');
  swap(/<title>[^<]*<\/title>/, title); swap(/<link rel="canonical" href="[^"]*">/, canon);
  for (const [k, v] of metas) swap(new RegExp(`<meta ${k} content="[^"]*">`), v);
  swap(/<link rel="stylesheet" href="\/assets\/sky-search\.css\?v=[^"]*">/, `<link rel="stylesheet" href="/assets/mile-page.css?v=${V}">`);
  swap(/<style>\s*\.srch\{[\s\S]*?<\/style>\n?/, '');
  s = s.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g, '').replace('</head>', () => ld.join('\n') + '\n</head>');
  swap(/<main id="main-content"[\s\S]*?<\/main>\s*<script>[\s\S]*?<\/script>/, `<main id="main-content" class="mk${cls}" tabindex="-1">
    ${h1}
    <p class="mk-lede">${lede}</p>
    <div class="mk-box">
      <button id="locate" type="button">Use my location</button>
      <p id="location-status" role="status" aria-live="polite" aria-atomic="true"></p>
      <p class="marker-note">U.S. and Canadian highways. Your coordinates stay in this browser.</p>
      <noscript><p>JavaScript is needed for location lookup. <a href="/blog/how-to-find-your-mile-marker.html">How to find a mile marker</a></p></noscript>
      <ul id="marker-choices" aria-label="Nearby mile markers" hidden></ul>
      <section id="marker-result" class="mk-ans" aria-label="Nearby mile marker" hidden>
        <p id="marker-road"></p>
        <div class="marker-sign"><small id="marker-unit">MILE</small><strong id="marker-number"></strong></div>
        <p class="eyebrow" id="marker-eyebrow" hidden>Nearest recorded milepost</p>
        <p id="marker-distance"></p>
        <div class="mk-acts"><a id="marker-map" data-marker-action="open_map" href="/maps/mile-markers/">Show on map</a><button id="marker-copy" type="button" data-marker-action="copy">Copy milepost</button></div><p id="marker-copied" role="status"></p>
      </section>
      <section id="street-result" class="mk-ans" aria-label="Nearby street" hidden>
        <p class="eyebrow">You’re not on a highway</p>
        <p id="street-road"></p>
        <p id="street-cross"></p>
        <p id="street-near"></p>
        <div class="mk-acts"><button id="street-copy" type="button" data-marker-action="copy">Copy street</button><button id="street-marker" type="button">On a highway? Show the mile marker</button></div><p id="street-copied" role="status"></p>
      </section>
    </div>
    <nav id="marker-next" aria-label="Check this state" hidden>
      <a id="marker-conditions" data-marker-action="conditions" href="/road-conditions/">Road conditions</a>
      <a id="marker-cameras" data-marker-action="cameras" href="/cameras/">Highway cameras</a>
      <a href="/#subscribe" data-marker-action="report">Get your state's monthly road alert report</a>
    </nav>
    <div id="marker-app-box"><a href="/get/?utm_source=site&amp;utm_medium=finder&amp;utm_campaign=${slug}" data-marker-action="app">See your mile marker update as you drive</a><p>In the MileCheck app.</p></div>
    ${how}
    ${apps || q ? `<div class="mk-links">${apps}\n${q}</div>` : ''}
    ${guide}
  </main>
  ${states}
  <script src="/assets/mc-routes.js"></script>
  <script src="/assets/nearby-mile-marker.js"></script>
  <script src="/assets/street-line.js?v=${V}"></script>
  <script src="/assets/where-am-i.js?v=${V}"></script>`);
  swap(/(<a href="\/search\/" data-nav-link="search" class="mc-nav-search") aria-current="page"/, '<a href="/search/" data-nav-link="search" class="mc-nav-search"');
  s = s.replace(/ct=search\b/g, `ct=${slug}`).replace(/utm_campaign%3Dsearch\b/g, `utm_campaign%3D${slug}`);
  if (!s.includes('/assets/new-tab.js')) s = s.replace('</head>', () => '<script src="/assets/new-tab.js?v=20261102-1" defer></script><!-- new-tab -->\n</head>');
  if (s !== was) { fs.writeFileSync(F, s); n++; }
}
console.log(`sky-mile-pages: ${n} changed`);

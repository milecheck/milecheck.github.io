#!/usr/bin/env node
// add-sierra-pages.mjs: puts the live Sierra answer on the site (2026-12-28, Leah: "Make sure our website has everything whilst
// people are searching about this and that it constantly stays up to date.").
//   1. /passes/donner/ and /passes/echo-summit/: the answer box takes the place of the old "No closures listed" box, and the text that
//      sent readers elsewhere for the chain level now points at the box.
//   2. /is-i-80-open-donner-pass/: the storm page, built from the R1/R2/R3 page's own header and footer.
//   3. One evergreen line linking to the storm page from the I-80, chain, Christmas, Mount Rose and Sierra ski pages.
// Every edit needs an exact match and stops the run if a page has changed. Safe to run again. Then run scripts/bake-sierra.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const P = (f) => path.join(SITE, f);
const EMPTY = '<!-- sierra:start --><!-- sierra:end -->', URL_ = '/is-i-80-open-donner-pass/';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
let wrote = 0;
function edit(file, edits) {
  let s = fs.readFileSync(P(file), 'utf8'); const o = s;
  for (const [a, b, times = 1] of edits) {
    if (s.split(b).length - 1 >= times && !s.includes(a)) continue; // done on an earlier run
    if (b.includes(a) && s.includes(b)) continue;
    const n = s.split(a).length - 1; if (n !== times) throw new Error(`${file}: expected ${times} of "${a.slice(0, 70)}", found ${n}`);
    s = s.split(a).join(b);
  }
  if (s !== o) { fs.writeFileSync(P(file), s); wrote++; console.log('edited', file); }
}
function box(file) {
  const s = fs.readFileSync(P(file), 'utf8'); if (s.includes('<!-- sierra:start -->')) return;
  const RE = /<!-- passnow:start -->[\s\S]*?<!-- passnow:end -->/g; if ((s.match(RE) || []).length !== 1) throw new Error(`${file}: no single passnow block`);
  fs.writeFileSync(P(file), s.replace(RE, () => EMPTY)); wrote++; console.log('answer box', file);
}
const titles = (oldT, newT, oldD, newD) => [[`<title>${oldT}</title>`, `<title>${newT}</title>`], [`content="${oldT}"`, `content="${newT}"`, 1], [`content="${oldD}"`, `content="${newD}"`, 2]];

// ---- 1. the two pass pages ----
box('passes/donner/index.html'); box('passes/echo-summit/index.html');
const D_T = 'Donner Pass road conditions: I-80 chains, closures, cameras', D_D = 'I-80 over Donner Pass right now: closures, the Caltrans chain level (R1, R2 or R3), storm alerts, when the snow is worst and live cameras, each with its time.';
edit('passes/donner/index.html', [
  ...titles('Donner Pass Road Conditions and Caltrans Cameras | MileCheck', D_T, 'Donner Pass road conditions on I-80 from live Caltrans cameras with the mile marker, chain and traction rules, closures and snow. Check the pass before you go.', D_D),
  ['Elevation 7,056 ft', 'Elevation about 7,240 ft'],
  ['<div class="n">7,056 ft</div><div class="l">summit elevation</div>', '<div class="n">7,240 ft</div><div class="l">I-80 summit, about</div>'],
  ['Donner Pass carries I-80 over the Sierra Nevada at 7,056 ft.', 'I-80 crosses the Sierra Nevada at Donner Summit, about 7,240 ft. The old Donner Pass, on Donner Pass Road, is 7,056 ft.'],
  ['Donner Pass carries I-80 at 7,056 ft in California.', 'Donner Pass carries I-80 at about 7,240 ft in California.'],
  ['At 7,056 feet, Donner sees', 'At about 7,240 feet, Donner Summit sees'],
  ['R2 (chains required) is a regular', 'R2 (chains on everything except AWD and 4WD with snow tires) is a regular'],
  ["bindTooltip('Donner Pass · 7,056 ft'", "bindTooltip('Donner Summit · about 7,240 ft'"],
  ['The I-80 summit is 7,056 feet in the Sierra Nevada, far higher and snowier than the coastal passes.', 'The I-80 summit is about 7,240 feet in the Sierra Nevada. The old Donner Pass, on Donner Pass Road just south of it, is 7,056 feet. Both are far higher and snowier than the coastal passes.', 2],
  ['The <a href="#comap">live map above</a> shows active closures and incidents on I-80 over the summit, straight from Caltrans. See the whole route', `The box at the top of this page reads Caltrans’ closure list when you open it. If Caltrans doesn’t answer, it says so. For the storm answers in one place, see <a href="${URL_}">Is I-80 open over Donner Pass?</a> See the whole route`],
  ['The live map above shows active closures and incidents on I-80 over the summit, straight from Caltrans. See the whole route', 'The box at the top of this page reads Caltrans’ closure list when you open it. If Caltrans doesn’t answer, it says so. See the whole route'],
  ['Very often in winter. Caltrans sets chain controls (R1/R2/R3) on I-80 that change with each storm. Watch the <a href="#comap">live cameras above</a> for snow on the roadway and always follow the posted control level.', 'Very often in winter. The box at the top of this page shows the level Caltrans has posted right now (R1, R2 or R3), where it starts and ends, and what it means for two-wheel drive, AWD and 4WD. The signs on the road have the final word.'],
  ['Very often in winter. Caltrans sets chain controls (R1/R2/R3) on I-80 that change with each storm. Watch the live cameras above for snow on the roadway and always follow the posted control level.', 'Very often in winter. The box at the top of this page shows the level Caltrans has posted right now (R1, R2 or R3), where it starts and ends, and what it means for two-wheel drive, AWD and 4WD. The signs on the road have the final word.'],
]);
const E_T = 'Echo Summit road conditions: US-50 chains and closures', E_D = 'US-50 over Echo Summit right now: closures, the Caltrans chain level (R1, R2 or R3), storm alerts, when the snow is worst and live cameras, each with its time.';
edit('passes/echo-summit/index.html', [
  ...titles('Echo Summit road conditions and chains | MileCheck', E_T, 'Is Echo Summit open? Today’s US 50 road conditions near South Lake Tahoe from Caltrans, closures, chain control rules, snow and webcams.', E_D),
  ['MileCheck does not yet read Caltrans chain-control status, so confirm the level on QuickMap or the signs.', 'The box at the top of this page shows the level Caltrans has posted right now. The signs on the road have the final word.'],
  ['The <a href="#comap">live map above</a> shows closures and incidents on US 50 near the summit, from Caltrans, and the box above it says what the Caltrans feed listed at the last update.', `The box at the top of this page reads Caltrans’ closure list when you open it. If Caltrans doesn’t answer, it says so. For I-80 and US 50 side by side, see <a href="${URL_}">Is I-80 open over Donner Pass?</a>`],
  ['The live map above shows closures and incidents on US 50 near the summit, from Caltrans, and the box above it says what the Caltrans feed listed at the last update.', 'The box at the top of this page reads Caltrans’ closure list when you open it. If Caltrans doesn’t answer, it says so.'],
  ['Caltrans posts chain controls on US 50 by segment, and they change with the storm. Check <a href="https://quickmap.dot.ca.gov/" target="_blank" rel="noopener">QuickMap</a> or the signs.', 'Caltrans posts chain controls on US 50 by segment, and they change with the storm. The box at the top of this page shows the level posted right now and where. The signs on the road have the final word.'],
  ['Caltrans posts chain controls on US 50 by segment, and they change with the storm. Check QuickMap or the signs.', 'Caltrans posts chain controls on US 50 by segment, and they change with the storm. The box at the top of this page shows the level posted right now and where. The signs on the road have the final word.'],
]);

// ---- 2. the storm page ----
const T = 'Is I-80 open over Donner Pass? Chains, closures, best time', DESC = 'Is I-80 closed at Donner? Are chains required? When is the snow worst, and is US-50 any better? Live answers from Caltrans and the National Weather Service.', H1 = 'Is I-80 open over Donner Pass right now?';
const n = (i) => `<sup><a href="#src-${i}" aria-label="Source ${i}">${i}</a></sup>`;
const SOURCES = [
  ['https://dot.ca.gov/travel/winter-driving-tips/chain-controls', 'Caltrans, chain controls'],
  ['https://dot.ca.gov/caltrans-near-me/district-3/d3-news/d3-news-release-23-011', 'Caltrans District 3, winter driving on I-80 and US-50'],
  ['https://dot.ca.gov/caltrans-near-me/district-3/d3-news/d3-news-release-25-262', 'Caltrans District 3, side roads and traffic metering in storms'],
  ['https://quickmap.dot.ca.gov/', 'Caltrans QuickMap'],
  ['https://www.weather.gov/sto/', 'National Weather Service, Sacramento'],
];
const FAQ = [
  ['Is I-80 closed at Donner Pass right now?', 'The first line at the top of this page is read from Caltrans when you open it. “No closure listed” means Caltrans has no full closure on its list. It doesn’t mean the road is clear.'],
  ['Are chains required on I-80 right now?', 'The chain line at the top shows the level Caltrans has posted, R1, R2 or R3, and which checkpoints it covers. When nothing is posted, you may still need to carry chains: the level can change while you drive.'],
  ['Do I need chains with AWD or 4WD?', 'At R1 and R2, not on the tires if all four are snow-tread tires, but you must carry chains. At R3 every vehicle needs them on, AWD and 4WD too.'],
  ['When is the best time to drive over Donner Pass in a storm?', 'Before it starts or after Caltrans has caught up with it. The “When to go” line gives the worst stretch in the National Weather Service forecast for the summit. If your trip can move, move it off those hours.'],
  ['Is US-50 over Echo Summit better than I-80 in a storm?', 'Usually not. The two summits are about 38 miles apart and the same storm tends to hit both. US-50 gets chain controls and closures of its own, so check both boxes before you switch.'],
  ['How long does I-80 stay closed?', 'Caltrans rarely gives a reopening time in a snowstorm. It can be an hour for spinouts or more than a day in a big one. If Caltrans has posted an end time, the road line shows it.'],
];
const strip = (s) => s.replace(/<sup>.*?<\/sup>/g, '').replace(/<[^>]+>/g, '');
const ARTICLE = `<article id="main-content" class="art" tabindex="-1">
    <div class="eyebrow">I-80 and US-50 over the Sierra</div>
    <h1>${H1}</h1>
    ${EMPTY}
    <h2>Is US-50 a way around it?</h2>
    <p>Usually not. Echo Summit is about 38 miles south of Donner and takes the same storms. Here is what US-50 is doing.</p>
    ${EMPTY}

    <h2>What R1, R2 and R3 mean for your car</h2>
    <table>
      <tr><th>Level</th><th>Two-wheel drive</th><th>AWD and 4WD</th></tr>
      <tr><td><strong>R1</strong></td><td>Chains on, unless you’re under 6,000 lb with snow tires on at least two drive wheels. Then carry them.</td><td>Carry chains, with snow tires on.</td></tr>
      <tr><td><strong>R2</strong></td><td>Chains on.</td><td>No chains on if all four tires are snow-tread. Carry them.</td></tr>
      <tr><td><strong>R3</strong></td><td>Chains on.</td><td>Chains on. No exceptions.</td></tr>
    </table>
    <p>Towing means chains on one drive axle at every level.${n(1)} The limit under chain control is usually 25 or 30 mph, and Caltrans often closes the road before it gets to R3.${n(1)}</p>

    <h2>Before you leave</h2>
    <ol class="steps">
      <li><strong>Check Caltrans last, right before you go.</strong> <a href="https://quickmap.dot.ca.gov/" target="_blank" rel="noopener">QuickMap</a>${n(4)} or 800-427-7623. Levels change while you’re driving.</li>
      <li><strong>Carry chains that fit, whatever you drive.</strong> <a href="/how-to-put-on-tire-chains/">Practice once</a> in the driveway, not on the shoulder.</li>
      <li><strong>Fill the tank and pack for a long stop.</strong> Traffic can be held or let through in batches.${n(3)} Water, food, blankets, a charger.</li>
      <li><strong>Stay on the highway.</strong> Caltrans says not to let GPS take you around chain control. The side roads may not be plowed.${n(3)}</li>
    </ol>

    <h2>Why I-80 closes at Donner</h2>
    <p>Whiteouts, spinouts and avalanche work.${n(2)} One jackknifed truck can block every lane, and plows can’t clear what they can’t reach.</p>

    <h2>Questions, answered</h2>
    <div class="faq">
${FAQ.map(([q, a]) => `      <details><summary>${q}</summary><p>${a}</p></details>`).join('\n')}
    </div>

    <p class="g-related">Related: <a href="/passes/donner/">Donner Pass cameras and map</a> · <a href="/passes/echo-summit/">Echo Summit cameras and map</a> · <a href="/chain-laws/california/">California chain law</a> · <a href="/what-do-r1-r2-r3-chain-controls-mean-on-i-80/">R1, R2 and R3 in full</a> · <a href="/corridors/i-80/">I-80, coast to coast</a> · <a href="/ski/">Ski area roads</a></p>

    <h2 style="font-size:18px">Sources</h2>
    <p class="src">The live boxes read Caltrans’ chain, closure, sign and camera feeds, CHP reports and the National Weather Service${n(5)} each time you open the page.</p>
    <ol class="src" style="padding-left:20px;margin:0">
${SOURCES.map(([u, t], i) => `      <li id="src-${i + 1}"><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join('\n')}
    </ol>
  </article>`;
{
  const f = 'is-i-80-open-donner-pass/index.html', old = fs.existsSync(P(f)) ? fs.readFileSync(P(f), 'utf8') : '';
  const from = 'what-do-r1-r2-r3-chain-controls-mean-on-i-80'; let s = fs.readFileSync(P(`${from}/index.html`), 'utf8');
  const sub = (re, to) => { const m = s.match(new RegExp(re.source, re.flags.replace('g', '') + 'g')) || []; if (m.length !== 1) throw new Error(`template: ${re} matched ${m.length}`); s = s.replace(re, () => to); };
  sub(/<article [^>]*class="art"[^>]*>[\s\S]*?<\/article>/, ARTICLE);
  sub(/<title>[^<]*<\/title>/, `<title>${T}</title>`);
  sub(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(DESC)}">`);
  sub(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(T)}">`); sub(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${esc(T)}">`);
  sub(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(DESC)}">`); sub(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${esc(DESC)}">`);
  s = s.replace(/\s*<meta property="article:modified_time"[^>]*>/, '');
  const U = `https://milecheckapp.com${URL_}`, ld = (o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;
  sub(/<script type="application\/ld\+json">\{"@context":"https:\/\/schema\.org","@type":"FAQPage"[\s\S]*?<\/script>/, ld({ '@context': 'https://schema.org', '@type': 'FAQPage', '@id': `${U}#faqpage`, isPartOf: { '@id': 'https://milecheckapp.com/#website' }, mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: strip(a) } })) }));
  sub(/<script type="application\/ld\+json">\{"@context":"https:\/\/schema\.org","@type":"Article"[\s\S]*?<\/script>/, ld({ '@context': 'https://schema.org', '@type': 'WebPage', '@id': U, url: U, name: H1, description: DESC, isPartOf: { '@id': 'https://milecheckapp.com/#website' }, publisher: { '@id': 'https://milecheckapp.com/#org' } }));
  sub(/<script type="application\/ld\+json">\{"@context": "https:\/\/schema\.org", "@type": "BreadcrumbList"[\s\S]*?<\/script>/, ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['MileCheck', 'https://milecheckapp.com/'], ['Mountain Passes', 'https://milecheckapp.com/passes/'], ['Is I-80 open over Donner Pass?', U]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) }));
  s = s.split(from).join('is-i-80-open-donner-pass').split(`href="${URL_}">R1, R2 and R3 in full`).join(`href="/${from}/">R1, R2 and R3 in full`);
  // Keep the saved answers when the page is already there, so a second run changes nothing.
  const saved = old.match(/<!-- sierra:start -->[\s\S]*?<!-- sierra:end -->/g) || []; if (saved.length === 2) { let i = 0; s = s.replace(/<!-- sierra:start -->[\s\S]*?<!-- sierra:end -->/g, () => saved[i++]); }
  if (s !== old) { fs.mkdirSync(path.dirname(P(f)), { recursive: true }); fs.writeFileSync(P(f), s); wrote++; console.log('page', f); }
}

// ---- 3. links in ----
const LINE = (t, w) => `<!-- sierralink:start --><p style="max-width:${w || 760}px;margin:10px 0 14px;font-size:16px;line-height:1.5">${t}</p><!-- sierralink:end -->`;
const A = (t) => `<a href="${URL_}" style="color:#0f7a4f;font-weight:700">${t}</a>`;
const I80 = `Crossing the Sierra on I-80? ${A('Is I-80 open over Donner Pass?')} has closures, the chain level and when the snow is worst, live.`;
const US50 = `Coming over Echo Summit on US-50? ${A('See US-50 and I-80 side by side')}: closures, the chain level and when the snow is worst, live.`;
const CHAIN = `Driving to Tahoe or Reno? ${A('See the chain level on I-80 and US-50 right now')}, with closures and when the snow is worst.`;
const LINKS = [
  ['corridors/i-80/index.html', '<!-- toplinks:start --><!-- toplinks:end -->', I80], ['passes/mt-rose/index.html', '<!-- toplinks:start --><!-- toplinks:end -->', I80],
  ['driving-conditions-i-80-christmas-2026/index.html', 'Christmas 2026?</h1>', I80],
  ['chain-laws/california/index.html', '<h1>Do I need chains in California?</h1>', CHAIN], ['chains-required-explained/index.html', 'traction laws explained</h1>', CHAIN], ['what-do-r1-r2-r3-chain-controls-mean-on-i-80/index.html', 'over Donner Pass?</h1>', I80],
  ...['boreal', 'donner-ski-ranch', 'sugar-bowl', 'tahoe-donner', 'palisades-tahoe', 'northstar', 'homewood', 'mt-rose'].map((x) => [`ski/${x}/index.html`, ' road conditions</h1>', I80]),
  ...['heavenly', 'kirkwood', 'sierra-at-tahoe'].map((x) => [`ski/${x}/index.html`, ' road conditions</h1>', US50]),
];
for (const [file, after, words] of LINKS) {
  const s = fs.readFileSync(P(file), 'utf8'), RE = /<!-- sierralink:start -->[\s\S]*?<!-- sierralink:end -->/; let out;
  if (RE.test(s)) out = s.replace(RE, () => LINE(words)); else { if (s.split(after).length !== 2) throw new Error(`${file}: "${after}" found ${s.split(after).length - 1} times`); out = s.replace(after, () => after + LINE(words)); }
  if (out !== s) { fs.writeFileSync(P(file), out); wrote++; console.log('link', file); }
}
// ---- 4. sitemap, site search and llms.txt: only these pages, so the change stays small (a full rebuild also re-dates 1,700 other pages) ----
const SM = (u, d) => `  <url>\n    <loc>https://milecheckapp.com${u}</loc>\n    <lastmod>${d}</lastmod>\n    <priority>0.8</priority>\n  </url>\n`, NEXT = '  <url>\n    <loc>https://milecheckapp.com/is-mount-st-helens-active-right-now/</loc>';
if (!fs.readFileSync(P('sitemap.xml'), 'utf8').includes(`${URL_}</loc>`)) edit('sitemap.xml', [[NEXT, SM(URL_, '2026-12-28') + NEXT]]);
{
  const s = fs.readFileSync(P('sitemap.xml'), 'utf8'), out = ['/passes/donner/', '/passes/echo-summit/'].reduce((x, u) => x.replace(new RegExp(`(<loc>https://milecheckapp\\.com${u}</loc>\\s*<lastmod>)(?:2026-(?:0\\d|1[01])-\\d\\d|2026-12-(?:[01]\\d|2[0-7]))`), '$12026-12-28'), s);
  if (out !== s) { fs.writeFileSync(P('sitemap.xml'), out); wrote++; console.log('dates sitemap.xml'); }
  const j = JSON.parse(fs.readFileSync(P('search-index.json'), 'utf8')), before = JSON.stringify(j), at = (u) => j.pages.findIndex((x) => x.u === u);
  Object.assign(j.pages[at('/passes/donner/')], { t: D_T, d: D_D }); Object.assign(j.pages[at('/passes/echo-summit/')], { t: E_T, d: E_D });
  const row = { ...j.pages[at(`/what-do-r1-r2-r3-chain-controls-mean-on-i-80/`)], u: URL_, t: T, d: DESC, h: H1 };
  if (at(URL_) < 0) j.pages.push(row); else j.pages[at(URL_)] = row; j.n = j.pages.length;
  if (JSON.stringify(j) !== before) { fs.writeFileSync(P('search-index.json'), JSON.stringify(j) + (fs.readFileSync(P('search-index.json'), 'utf8').endsWith('\n') ? '\n' : '')); wrote++; console.log('search-index.json'); }
  const l = fs.readFileSync(P('llms.txt'), 'utf8'), after = l.split('\n').find((x) => x.includes('/what-do-r1-r2-r3-chain-controls-mean-on-i-80/'));
  if (!l.includes(URL_)) edit('llms.txt', [[after, `- ${H1} Live closures, Caltrans chain level (R1/R2/R3), storm alerts, the worst hours in the forecast, and US-50 over Echo Summit beside it — https://milecheckapp.com${URL_}\n${after}`]]);
}
console.log(`sierra pages: ${wrote} written`);

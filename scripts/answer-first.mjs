#!/usr/bin/env node
// answer-first.mjs (2026-12-31): question headings and first-sentence answers on the 20 busiest search pages plus
// /what-mile-marker-am-i-at/, /ask-roy/ and Snoqualmie. Exact-match edits, safe to run again (a second run changes 0).
// Titles are not touched (the 511 titles are a click test until Jan 19). Run again after PR 336 merges.
import fs from 'node:fs';
import { setWebPage } from './lib-webpage.mjs';
import { CAMERAS } from './bake-answers.mjs';
const DAY = '2026-12-31';
const strip = (h) => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let changed = 0;
const edit = (rel, fn) => { const s = fs.readFileSync(rel, 'utf8'), o = fn(s); if (o !== s) { fs.writeFileSync(rel, o); changed++; console.log('  ', rel); } };
// Change one answer on the page and in the FAQ schema together.
function answer(s, q, a) {
  const re = new RegExp(`(<details[^>]*><summary[^>]*>(?:<h2[^>]*>)?${esc(q)}(?:</h2>)?</summary>)<p>[\\s\\S]*?</p>(?=</details>)`);
  if (!re.test(s)) throw new Error('no question on page: ' + q);
  s = s.replace(re, (_, h) => `${h}<p>${a}</p>`);
  let hit = 0;
  s = s.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (w, b) => {
    const d = JSON.parse(b); if (d['@type'] !== 'FAQPage') return w;
    for (const x of d.mainEntity) if (x.name === q) { x.acceptedAnswer.text = strip(a); hit++; }
    return `<script type="application/ld+json">${JSON.stringify(d).replace(/<\//g, '<\\/')}</script>`;
  });
  if (hit !== 1) throw new Error(`schema has ${hit} of: ${q}`);
  return s;
}
// Each question is a real H2. It looks the same: the heading takes the style of the line it sits in.
const headings = (s) => s.replace(/(<details[^>]*><summary[^>]*>)([^<]*\?)(<\/summary>)/g, '$1<h2 style="all:unset">$2</h2>$3');
const once = (s, a, b) => { if (s.includes(b)) return s; if (s.split(a).length !== 2) throw new Error(`found ${s.split(a).length - 1} times: ${a}`); return s.replace(a, () => b); };

const MAP = '<a href="#comap">', CL = '<a href="../../closures/">closures map</a>';
const box = (dot, where, more = '') => `The box at the top of this page shows the last closure report from ${dot} for ${where}. It shows when the report was read. No closure listed does not mean the pass is open. ${more}For other roads, see the ${CL}.`;
const I5 = 'For the whole route, see the <a href="../../corridors/i-5/">I-5 page</a>. ';
const PASS = {
  grapevine: [['Is the Grapevine closed right now?', box('Caltrans', 'I-5 over the Grapevine', 'Snow and wind close it several times a winter. ' + I5)]],
  lookout: [['Is I-90 over Lookout Pass open right now?', box('ITD and MDT', 'I-90 over Lookout Pass')]],
  siskiyou: [['Is I-5 over Siskiyou Summit open right now?', box('ODOT', 'I-5 over Siskiyou Summit', I5)],
    ['Are chains required on Siskiyou Summit?', `Chain requirements on Siskiyou Summit depend on the weather and the rules set by ODOT. Check <a href="https://tripcheck.com/" target="_blank" rel="noopener">TripCheck</a> and the posted signs for the current rule. The ${MAP}cameras above</a> show snow and ice on the road.`]],
  'fourth-of-july': [['Is Fourth of July Pass open right now?', box('ITD', 'I-90 over Fourth of July Pass', 'For the rest of the state, see <a href="../../road-conditions/idaho/">Idaho road conditions</a>. ')]],
  cajon: [['Is Cajon Pass open right now?', box('Caltrans', 'I-15 over Cajon Pass')]],
  snoqualmie: [['Is Snoqualmie Pass open right now?', box('WSDOT', 'I-90 over Snoqualmie Pass', 'The pass shuts for avalanche control and heavy snow several times each winter. ')]],
};
for (const [p, qa] of Object.entries(PASS)) edit(`passes/${p}/index.html`, (s) => headings(qa.reduce((o, [q, a]) => answer(o, q, a), s)));

const end = (r, more = '') => `The box at the top of this page shows whether the state DOTs list a closure on ${r}, with the time it was read. No closure listed does not mean the road is open. ${more}For other roads, see the ${CL}.`;
const ROAD = {
  'i-5': [['Is I-5 open right now?', end('I-5', 'Winter closures on I-5 most often hit <a href="../../passes/siskiyou/">Siskiyou Summit</a> and <a href="../../passes/grapevine/">the Grapevine</a>. ')],
    ['Where can I watch live I-5 traffic cameras?', `You can watch live I-5 traffic cameras on the ${MAP}map on this page</a>. The cameras come from the state DOTs in Washington, Oregon and California. Each shows its mile marker when the DOT provides one. For other roads, see <a href="../../cameras/">highway cameras in 45 states</a>.`]],
  'i-70': [['Is I-70 open right now?', end('I-70', 'The most common winter closures are at the <a href="../../passes/eisenhower/">Eisenhower Tunnel</a> and <a href="../../passes/vail/">Vail Pass</a> in Colorado. ')]],
  'i-84': [['Is I-84 open right now?', end('I-84')]],
  'i-26': [['Is I-26 open right now?', end('I-26')],
    ['Where can I see I-26 traffic cameras?', `You can see I-26 traffic cameras on the ${MAP}map on this page</a>. Tap a marker for the current image. State pages are <a href="../../cameras/south-carolina/">South Carolina</a> and <a href="../../cameras/north-carolina/">North Carolina</a>.`]],
  'i-81': [['Is I-81 open right now?', end('I-81')]],
};
for (const [p, qa] of Object.entries(ROAD)) edit(`corridors/${p}/index.html`, (s) => headings(qa.reduce((o, [q, a]) => answer(o, q, a), s)));
// WSDOT files interstates as "SR 5", so the alert list on these pages left out every Washington alert.
const WA_OLD = 'return isRoute(rid)&&sl', WA_NEW = "return (isRoute(rid)||(st==='WA'&&isRoute(String(rid||'').replace(/^SR[ -]?/i,''))))&&sl";
for (const p of ['corridors/i-5/index.html', 'corridors/i-90/index.html', 'corridors/i-205/index.html', 'scripts/gen-corridor-pages.js']) edit(p, (s) => once(s, WA_OLD, WA_NEW));

// The red banner counted closure notices from years ago (Missouri lists "I-70 Closed" rows from 2005), so it said "12 full
// closures" over an answer that said none. It now counts only notices that started in the last 14 days, like the answer.
for (const p of fs.readdirSync('corridors').map((d) => `corridors/${d}/index.html`).filter((f) => fs.existsSync(f) && /const fc=/.test(fs.readFileSync(f, 'utf8'))).concat('scripts/gen-corridor-pages.js'))
  edit(p, (s) => { const m = s.match(/const fc=[^;]*;/g); if (m?.length !== 1) throw new Error('banner list: ' + p); return m[0].includes('14*864e5') ? s : s.replace(m[0], () => m[0].slice(0, -1) + '.filter(a=>!(Date.now()-a.t0>14*864e5));'); });

for (const [p, [st, name, dot]] of Object.entries(CAMERAS)) edit(`cameras/${p}/index.html`, (s) => {
  s = s.replace(/[ \t]*<p class="sub">See the actual road before you drive it\. Live [^<]* on one map, each tagged with its route and (?:mile marker|postmile)\. Tap any camera for the latest image\.<\/p>\n?/, '');
  const mark = st === 'CA' ? 'postmile' : 'mile marker';
  s = answer(s, `Where can I watch live ${name} traffic cameras?`, `You can watch live ${dot} traffic cameras on the <a href="#comap">MileCheck map on this page</a>. Each camera shows its route${st === 'IL' ? '' : ` and ${mark}`} when ${dot} provides one. For other states, see <a href="../../cameras/">highway cameras in 45 states</a>.`);
  s = answer(s, `How often do ${name} traffic cameras update?`, `Most ${dot} traffic cameras update every minute or two. Tap a camera for its latest image. Weather and traffic can change between images. Drive to the conditions you see.`);
  return headings(s);
});

edit('cameras/index.html', (s) => {
  s = s.replace(/[ \t]*<p class="sub">See the actual road before you drive it\. Live highway cameras across [\s\S]*?More coverage coming\.<\/p>\n?/, '');
  if (!s.includes('<!-- answer:start -->')) s = once(s, 'highway cameras</span></h1>', 'highway cameras</span></h1><!-- answer:start --><p class="sub">MileCheck shows highway cameras from <!--cov:cameras.us_states-->45<!--/cov--> US states and <!--cov:cameras.provinces-->5<!--/cov--> Canadian provinces on one map. Pick a state or zoom in. Tap a camera for its latest image. Images come from state and provincial DOTs. The map also has Washington State Ferries, FAA weather and National Park cameras.</p><!-- answer:end -->');
  s = once(s, '.state-sel select{flex:1;', '.cl-side>*,.state-sel select{min-width:0}.state-sel select{flex:1;'); // 5px of sideways scroll at 375
  // The FAQ schema listed four questions that were not on the page, one with an old list of 27 states.
  const QA = [
    ['How do I see live highway cameras for my route?', 'Pick a state or zoom the map to your area. Each camera shows as a dot. Tap one for its latest image from the DOT.'],
    ['Which states and provinces have live cameras here?', '45 US states and 5 Canadian provinces have cameras on this map. The provinces are British Columbia, Alberta, Manitoba, Ontario and Québec. Delaware, Maryland and West Virginia send video only.'],
    ['Where do these camera images come from?', 'The images come from state and provincial DOTs. MileCheck puts them on one map.'],
    ['Why are cameras listed by mile marker?', 'Mile markers show where on the highway a camera sits. A camera at mile 52 on I-90 shows the road near mile marker 52.'],
  ];
  if (!s.includes('<!-- cam-faq:start -->')) s = s.replace('<!-- guide:start -->', () => '<!-- cam-faq:start --><!-- cam-faq:end -->\n<!-- guide:start -->');
  if (!s.includes('<!-- cam-faq:start -->')) throw new Error('no place for the camera questions');
  s = s.replace(/<!-- cam-faq:start -->[\s\S]*?<!-- cam-faq:end -->/, () => '<!-- cam-faq:start --><section style="max-width:1160px;margin:28px auto 0;padding:0 20px">' + QA.map(([q, t]) => `<h2 style="font-size:20px;margin:18px 0 4px">${q}</h2><p style="margin:0;font-size:16px;line-height:1.6;max-width:760px">${t}</p>`).join('') + '</section><!-- cam-faq:end -->');
  s = s.replace(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g, (w, b) => { const d = JSON.parse(b); if (d['@type'] !== 'FAQPage') return w; d.mainEntity = QA.map(([q, t]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: t } })); return `<script type="application/ld+json">${JSON.stringify(d)}</script>`; });
  return setWebPage(s, DAY);
});

// Mile marker pages. Their sections come from data/guide-sections.json, so the file and the page change together.
const MM = [
  ['How mile markers are numbered', 'How are mile markers numbered?'], ['Tenths and enhanced markers', 'Why do some mile markers show tenths?'], ['Exit numbers use the same count', 'Do exit numbers match mile markers?'],
  ['Where the numbers work differently', 'Which states number mile markers differently?'], ['Why a pin may not match the sign', 'Why doesn’t the map match the sign?'], ['Using markers on a trip', 'How do I measure distance using mile markers?'],
];
const WM = [
  ['Finding the number without a phone', 'How do I find my mile marker without a phone?'], ['Use the exit number', 'Can I use an exit number instead?'], ['What to tell dispatch', 'What do I tell dispatch?'],
  ['If no marker is in sight', 'What if I can’t see a mile marker?'], ['Why the lookup can be off', 'Why is the mile marker lookup off?'], ['Where the numbers reset', 'Where do mile markers start over?'],
];
const lead = (q, t) => [`<h2>${q}</h2>\n`, `<h2>${q}</h2>\n<p>${t}</p>\n`];
const guide = (pairs, leads) => (s) => { for (const [a, b] of pairs) s = once(s, `<h2>${a}</h2>`, `<h2>${b}</h2>`); for (const [a, b] of leads) s = once(s, a, b); return s; };
const mm = guide(MM, [lead('How are mile markers numbered?', 'Mile markers count up from zero at the south or west state line, or where the route begins within the state.'), lead('Which states number mile markers differently?', 'California, Texas and Nevada use numbering that differs from the usual state-line count.')]);
const wm = guide(WM, [lead('How do I find my mile marker without a phone?', 'To find your mile marker without a phone, look for a small green sign on the right shoulder.'), lead('Can I use an exit number instead?', 'Yes. Most exit numbers follow the same count as mile markers.')]);
edit('maps/mile-markers/index.html', (s) => setWebPage(once(mm(s), 'The 50-state mile marker map.</h1>', 'The 50-state mile marker map.</h1><!-- answer:start --><p style="margin:6px 0 0;font-size:15px;line-height:1.5;color:#3a444d">This map shows recorded highway mile markers in all 50 states. Pick a state and highway to see its markers, or tap Find my mile marker. Positions are approximate and come from state DOT records.</p><!-- answer:end -->'), DAY));
edit('what-mile-marker-am-i-at/index.html', (s) => {
  s = wm(s);
  // PR 336 adds its own opening line. Only add this one when that line is not there.
  if (!/<h1[^>]*>What mile marker am I at\?<\/h1>\s*<p/.test(s) && !s.includes('<!-- answer:start -->')) s = once(s, '<h1>What mile marker am I at?</h1>', '<h1>What mile marker am I at?</h1><!-- answer:start --><p style="margin:0 0 14px;font-size:16px;line-height:1.5">Tap the button to find the nearest recorded highway mile marker to your location.</p><!-- answer:end -->');
  return setWebPage(s, DAY);
});
edit('ask-roy/index.html', (s) => setWebPage(s, DAY));
edit('data/guide-sections.json', (s) => {
  const d = JSON.parse(s); d['maps/mile-markers'] = mm(d['maps/mile-markers']); d['what-mile-marker-am-i-at'] = wm(d['what-mile-marker-am-i-at']);
  const o = JSON.stringify(d, null, s.match(/^\{\n( +)/)?.[1].length || 0) + (s.endsWith('\n') ? '\n' : ''); return JSON.stringify(JSON.parse(s)) === JSON.stringify(d) ? s : o;
});
console.log(`answer-first: ${changed} files changed`);

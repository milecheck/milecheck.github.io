#!/usr/bin/env node
// glass-boards.mjs: makes /boards/<name>-glass.html from /boards/<name>.html (Leah's glass board, 2026-12-31). It copies the
// board's place, cameras and alert rules word for word and puts the new screens around them. Run it again after a board changes.
//   node scripts/glass-boards.mjs          write      node scripts/glass-boards.mjs --check   fail if one is out of date
import fs from 'node:fs';
const V = '20270101-9';
export const BOARDS = {
  'sr410-enumclaw': { title: 'SR 410 Enumclaw', sub: 'Enumclaw to Crystal Mountain', qr: '/passes/crystal-mountain/',
    main: { feed: 'Crystal to Greenwater SR 410', name: 'Greenwater to Crystal', mm: 'MM 46 to 57', mp: [46, 57], at: [47.0731, -121.5779] },
    near: [{ feed: 'Snoqualmie Pass I-90', name: 'I-90 Snoqualmie' }, { feed: 'Chinook Pass SR 410', name: 'SR 410 Chinook Pass' }, { feed: 'White Pass US 12', name: 'US 12 White Pass' }] },
  'i90-snoqualmie': { title: 'I-90 Snoqualmie Pass', sub: 'North Bend to Easton', qr: '/passes/snoqualmie/',
    main: { feed: 'Snoqualmie Pass I-90', name: 'Snoqualmie Pass', mm: 'MM 52', mp: [52, 52], at: [47.41, -121.4058] },
    near: [{ feed: 'Stevens Pass US 2', name: 'US 2 Stevens' }, { feed: 'Blewett Pass US 97', name: 'US 97 Blewett' }, { feed: 'White Pass US 12', name: 'US 12 White Pass' }] },
  'us2-stevens-pass': { title: 'US 2 Stevens Pass', sub: 'Gold Bar to Leavenworth', qr: '/passes/stevens/',
    main: { feed: 'Stevens Pass US 2', name: 'Stevens Pass', mm: 'MM 64', mp: [64, 64], at: [47.7452, -121.0903] },
    near: [{ feed: 'Snoqualmie Pass I-90', name: 'I-90 Snoqualmie' }, { feed: 'Blewett Pass US 97', name: 'US 97 Blewett' }, { feed: 'White Pass US 12', name: 'US 12 White Pass' }] },
  // Oregon reports stretches of road, some of them once per direction. With two names, the board shows the worse report.
  'i84-gorge': { title: 'I-84 Columbia Gorge', sub: 'Troutdale to Rufus', skip7: ['Celilo'], // that camera is black at night
    qr: '/road-conditions/oregon/i-84/', around: 'nearby stretches',
    main: { feed: 'CASCADE LOCKS - HOOD RIVER', name: 'West of Hood River', mm: 'MM 44 to 64', mp: [44, 64], at: [45.6879, -121.7019] },
    near: [{ feed: 'TROUTDALE - CASCADE LOCKS', name: 'West of Cascade Locks' }, { feed: 'HOOD RIVER - THE DALLES', name: 'Hood River to The Dalles' }, { feed: 'THE DALLES - RUFUS', name: 'The Dalles to Rufus' }] },
  'i84-pendleton': { title: 'I-84 Pendleton', sub: 'Hermiston to La Grande', qr: '/passes/cabbage-hill/', around: 'nearby stretches',
    main: { feed: ['CABBAGE HILL EB', 'CABBAGE HILL WB'], name: 'Cabbage Hill', mm: 'MM 216 to 226', mp: [216, 226], at: [45.5857, -118.5993] },
    near: [{ feed: 'PENDLETON', name: 'Pendleton' }, { feed: ['MEACHAM EB', 'MEACHAM WB'], name: 'Meacham' }, { feed: ['LADD CANYON EB', 'LADD CANYON WB'], name: 'Ladd Canyon' }] },
  'i84-baker-city': { title: 'I-84 Eastern Oregon', sub: 'La Grande to Ontario', qr: '/road-conditions/oregon/i-84/', around: 'nearby stretches',
    main: { feed: ['LADD CANYON EB', 'LADD CANYON WB'], name: 'Ladd Canyon', mm: 'MM 266 to 280', mp: [266, 280], at: [45.1892, -117.9939] },
    near: [{ feed: 'BAKER VALLEY', name: 'Baker Valley' }, { feed: ['PLEASANT VALLEY EB', 'PLEASANT VALLEY WB'], name: 'Pleasant Valley' }, { feed: 'BURNT RIVER CANYON', name: 'Burnt River' }] },
  // Arizona's feed has no road surface or chain reports, so this board leaves those out.
  'i17-black-canyon': { title: 'I-17 Black Canyon City', sub: 'Phoenix to Camp Verde', qr: '/corridors/i-17/', nosurf: true,
    main: { name: 'Sunset Point', mm: 'MM 252', mp: [252, 252], at: [34.185, -112.1332] }, near: [] },
};
const one = (s, re, what, f) => { const m = s.match(new RegExp(re.source, re.flags.replace('g', '') + 'g')); if (!m || m.length !== 1) throw new Error(`${f}: ${m ? m.length : 0} of ${what}`); return re.exec(s); };
// Boards that also get a draft in the v7 look, as /boards/<name>-v7.html. Same data, one more stylesheet.
export const V7 = ['sr410-enumclaw', 'i90-snoqualmie', 'i84-pendleton', 'i84-gorge'];
export function build(name, v7) {
  const f = `boards/${name}.html`, s = fs.readFileSync(f, 'utf8'), g = BOARDS[name];
  let cfg = one(s, /<script>\n(\/\/ [^\n]*demo board[\s\S]*?)function resolveLocation/, 'place settings', f)[1];
  cfg = cfg.replace('pastTurn:{', 'pastTurn:{pass:"Chinook Pass",');
  if (v7) for (const n of g.skip7 || []) cfg = cfg.replace(one(cfg, new RegExp(`^ *\\{name:"${n}",.*\\n`, 'm'), `camera ${n}`, f)[0], '');
  let rules = one(s, /(function cleanTxt[\s\S]*?)async function poll\(\)/, 'alert rules', f)[1].split('\n').filter((l) => !/^document\./.test(l)).join('\n');
  let map = one(s, /const now = Date\.now\(\) \/ 1e3;\n\s*const alerts = ([\s\S]*?)\.filter\(Boolean\);/, 'alert list', f)[1];
  if (map.split('kind: "alert",').length !== 2) throw new Error(`${f}: alert shape changed`);
  map = map.replace('kind: "alert",', 'kind: "alert", lo, hi, type,');
  // the old boards miss "SR 410 is closed" when the report does not also say road, highway or avalanche
  const was = 'const full = r["is-full-closure"] === true || isFullClose(t);';
  if (map.split(was).length !== 2) throw new Error(`${f}: closure rule changed`);
  map = map.replace(was, 'const full = r["is-full-closure"] === true || isFullClose(t) || r["event-type-id"] === "CL" && /\\b(?:is|are|remains?|still) closed\\b/i.test(t) && !PARTIAL_RE.test(t);');
  const ga = one(fs.readFileSync('boards/sr410-enumclaw.html', 'utf8'), /<!-- ga4 -->[\s\S]*?<\/script><script>[\s\S]*?<\/script>/, 'GA4 tag', 'boards/sr410-enumclaw.html')[0];
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta name="robots" content="noindex,follow">
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>MileCheck board, ${g.title}</title>
${ga}
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/assets/board-glass.css?v=${V}">${v7 ? `\n<link rel="stylesheet" href="/assets/board-glass7.css?v=${V}">` : ''}
</head>
<body${g.nosurf ? ' class="nosurf"' : ''}>
<!-- Made by scripts/glass-boards.mjs from ${f}. Do not edit here. -->
<div id="tv">
  <div class="hd"><div><h1 id="ttl">${g.title}</h1><p id="sub">${g.sub}</p></div><div class="meta"><b id="upd">Checking</b><span id="src"></span></div></div>
  <div class="ban"><div class="bl" id="b1"><b>CHECKING</b></div><div class="bl" id="b2"><b>CHECKING</b></div>${v7 ? '<div class="bl" id="b3"><b>CHECKING</b></div>' : ''}</div>
  <div class="scr on" id="s1"><div class="card g main"><h2>Road reports by mile marker</h2><div id="rows"></div></div><div class="side"><div class="stat g" id="stT"></div><div class="stat g" id="stW"></div><div class="truck">${TRUCK}</div></div></div>
  <div class="scr" id="s2"><div class="card g main"><h2>Closures, crashes and roadwork</h2><div id="inc"></div></div><div class="side"><div class="card g"><h2>Chain rules and road surface</h2><div id="chain"></div></div></div></div>
  <div class="scr" id="s3"><div class="cams" id="cams"></div><div class="wx g" id="wx"></div></div>
  <div class="ft g"><div class="l"><img src="/images/icon.webp" width="104" height="104" alt=""><b>Powered by <br>MileCheck</b></div><div class="h"><div><b id="host">Hosted by</b><span id="line"></span></div></div><div class="q"><div><b>Road conditions <br>on your phone</b><span>milecheckapp.com</span></div><img src="/boards/assets/qr-${name}-glass.svg" width="178" height="178" alt="Code that opens milecheckapp.com${g.qr}"></div></div>
</div>
<script>
${cfg.trim()}
PCFG.glass=${JSON.stringify(g)};
const WORKER="https://api.milecheckapp.com",P=PCFG,HERE=P.here;
${rules.trim()}
function alertsFrom(inc){
  const now=Date.now()/1e3;
  return ${map}.filter(Boolean);
}
</script>
<script src="/assets/board-glass.js?v=${V}"></script>
</body>
</html>
`;
}
const TRUCK = '<svg viewBox="0 0 520 156" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><g fill="var(--tr1)"><rect x="6" y="22" width="330" height="86" rx="4"/><path d="M346 108V52q0-6 6-10l34-14q10-4 22-4h44q14 0 22 10l18 24q6 8 6 18v32z"/><rect x="340" y="98" width="12" height="16"/><rect x="6" y="108" width="470" height="14"/></g><rect x="6" y="22" width="330" height="5" fill="var(--trl)"/><path d="M398 40h50q8 0 14 8l10 14h-74z" fill="var(--bg1)" opacity=".75"/><g fill="var(--tr2)" stroke="var(--trl)" stroke-width="2"><circle cx="64" cy="124" r="20"/><circle cx="112" cy="124" r="20"/><circle cx="262" cy="124" r="20"/><circle cx="310" cy="124" r="20"/><circle cx="418" cy="124" r="22"/><circle cx="470" cy="124" r="22"/></g><g fill="#8b929c"><circle cx="64" cy="124" r="7"/><circle cx="112" cy="124" r="7"/><circle cx="262" cy="124" r="7"/><circle cx="310" cy="124" r="7"/><circle cx="418" cy="124" r="8"/><circle cx="470" cy="124" r="8"/></g><g fill="#e2a43a"><circle cx="20" cy="30" r="3.5"/><circle cx="110" cy="30" r="3.5"/><circle cx="200" cy="30" r="3.5"/><circle cx="290" cy="30" r="3.5"/></g><rect x="6" y="88" width="8" height="16" rx="2" fill="#d24545"/><rect x="494" y="96" width="14" height="8" rx="2" fill="#f1e6b8"/><path d="M0 150H520" stroke="var(--trl)" stroke-width="3" stroke-dasharray="40 18"/></svg>';
if (process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop())) {
  let n = 0;
  for (const [name, v7] of [...Object.keys(BOARDS).map((n) => [n]), ...V7.map((n) => [n, true])]) {
    const out = `boards/${name}-${v7 ? 'v7' : 'glass'}.html`, html = build(name, v7), was = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : '';
    if (was === html) continue;
    n++; if (!process.argv.includes('--check')) fs.writeFileSync(out, html);
  }
  console.log(`glass-boards: ${n} ${process.argv.includes('--check') ? 'out of date' : 'written'}`);
  if (n && process.argv.includes('--check')) process.exit(1);
}

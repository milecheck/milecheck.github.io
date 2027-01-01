#!/usr/bin/env node
// build-storms-page.mjs — writes /storms/index.html (2026-10-30).
// Flag logic copied from ../scripts/storm-check.mjs (app repo): a state is flagged when it has
// an NWS winter warning/watch zone, 2+ NWS winter weather advisory zones in the mountains
// (pass states only), or its closures + weather reports are at least twice its own 7-day
// median (and 10 above it). Reads ../marketing/social-media/storm/storm-history.json for the
// medians and never writes it. Plain HTML out, no client JS.
//   node scripts/build-storms-page.mjs            # fetch live data, write the page
//   node scripts/build-storms-page.mjs --dry      # print flagged states only
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HIST = path.resolve(SITE, '..', 'marketing', 'social-media', 'storm', 'storm-history.json');
const W = 'https://milepost-proxy.leahgerber93.workers.dev';
const UA = 'MileCheck/1.10 CFNetwork storm-check';
// The feed checker's own daily allowance (2026-12-30), for runs on the laptop. GitHub's runner has no such
// file and reads the feeds without it. Sent to the Worker only, never to weather.gov.
const CHECK_FILE = path.join(os.homedir(), 'Developer', 'tools', 'feed-check.header');
const check = fs.existsSync(CHECK_FILE) ? /^\s*x-mc-check\s*:\s*(\S+)\s*$/im.exec(fs.readFileSync(CHECK_FILE, 'utf8')) : null;
const CHECK = check ? { 'x-mc-check': check[1] } : {};
const NAMES = { WA:'Washington',OR:'Oregon',ID:'Idaho',MT:'Montana',WY:'Wyoming',UT:'Utah',CO:'Colorado',NV:'Nevada',CA:'California',AZ:'Arizona',NM:'New Mexico',AK:'Alaska',SD:'South Dakota',ND:'North Dakota',NE:'Nebraska',MN:'Minnesota',WI:'Wisconsin',MI:'Michigan',IA:'Iowa',NY:'New York',PA:'Pennsylvania',VT:'Vermont',NH:'New Hampshire',ME:'Maine' };
const PASS_STATES = ['WA','OR','ID','CA','CO','UT','WY'];
const PASS_AREA = /cascade|pass|mountain|sierra|siskiyou|wasatch|uinta|crest|summit|higher elevation|western chelan|western okanogan/i;
// Pass pages by state (US only; Canadian passes are not in the storm check).
const PASSES = {
  WA: [['snoqualmie','Snoqualmie'],['blewett','Blewett'],['stevens','Stevens'],['white','White'],['mt-baker-highway','Mt Baker Highway'],['crystal-mountain','Crystal Mountain']],
  OR: [['siskiyou','Siskiyou Summit'],['santiam','Santiam'],['willamette','Willamette'],['mt-hood','Mt Hood'],['cabbage-hill','Cabbage Hill'],['anthony-lakes','Anthony Lakes']],
  ID: [['lookout','Lookout']], MT: [['lookout','Lookout']],
  CA: [['donner','Donner'],['echo-summit','Echo Summit'],['grapevine','The Grapevine'],['cajon','Cajon']],
  CO: [['eisenhower','Eisenhower Tunnel'],['loveland','Loveland'],['berthoud','Berthoud'],['vail','Vail'],['monarch','Monarch'],['wolf-creek','Wolf Creek']],
  UT: [['parleys','Parleys Summit'],['little-cottonwood','Little Cottonwood']],
  WY: [['i80-wyoming','I-80 Summit (Laramie)'],['teton','Teton'],['togwotee','Togwotee']],
};
const slug = s => NAMES[s].toLowerCase().replace(/ /g, '-');
const has = p => fs.existsSync(path.join(SITE, p));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };

async function j(url, headers = {}) {
  const r = await fetch(url, { headers: { 'User-Agent': UA, ...(url.startsWith(W + '/') ? CHECK : {}), ...headers } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r.json();
}
async function stormCount(st) {
  let n = 0, ok = false;
  try { const inc = await j(`${W}/incidents?state=${st}`); ok = true;
    for (const i of inc['incident-reports'] || []) if (['CL','WE'].includes(i['event-type-id'])) n++; } catch {}
  try { const c = await j(`${W}/conditions?state=${st}`); ok = true;
    for (const x of c['road-weather-reports'] || []) if (Number(x['road-surface-condition-id']) >= 3) n++; } catch {}
  return ok ? n : null;
}
async function nwsZones(events, keep = () => true) {
  const out = {};
  try {
    const d = await j(`https://api.weather.gov/alerts/active?status=actual&event=${encodeURIComponent(events.join(','))}`, { 'User-Agent': 'MileCheck storm-check (info@milecheckapp.com)' });
    for (const f of d.features || []) {
      if (!keep(f.properties)) continue;
      for (const z of f.properties.geocode?.UGC || []) out[z.slice(0, 2)] = (out[z.slice(0, 2)] || 0) + 1;
    }
  } catch {}
  return out;
}
const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

const hist = fs.existsSync(HIST) ? JSON.parse(fs.readFileSync(HIST, 'utf8')) : {};
const today = new Date().toISOString().slice(0, 10);
const warn = await nwsZones(['Winter Storm Warning', 'Blizzard Warning', 'Ice Storm Warning']);
const watch = await nwsZones(['Winter Storm Watch', 'Blizzard Watch', 'Ice Storm Watch']);
const advRaw = await nwsZones(['Winter Weather Advisory'], p => PASS_AREA.test(p.areaDesc || ''));
const flagged = [];
for (const st of Object.keys(NAMES)) {
  const n = await stormCount(st);
  const past = Object.entries(hist[st] || {}).filter(([d]) => d < today).sort().slice(-7).map(([, v]) => v);
  const base = past.length >= 3 ? median(past) : null;
  const spike = n !== null && base !== null && n >= Math.max(base * 2, base + 10);
  const adv = PASS_STATES.includes(st) && (advRaw[st] || 0) >= 2 ? advRaw[st] : 0;
  const why = [];
  if (warn[st]) why.push(`${pl(warn[st], 'NWS winter storm warning zone')}`);
  if (watch[st]) why.push(`${pl(watch[st], 'NWS winter storm watch zone')}`);
  if (adv) why.push(`${pl(adv, 'NWS winter weather advisory zone')} in the mountains`);
  if (spike) why.push(`${n} closure and weather reports, usual ${base}`);
  if (why.length) flagged.push({ st, why: why.join('; ') });
}
if (process.argv.includes('--dry')) { console.log(flagged.map(f => `${f.st}: ${f.why}`).join('\n') || 'none flagged'); process.exit(0); }

const now = new Date();
const stamp = now.toLocaleString('en-US', { timeZone: 'America/Los_Angeles', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) + ' PT';
const iso = now.toISOString();
// The live I-80 / US-50 answer page (scripts/add-sierra-pages.mjs), on the California and Nevada cards.
const SIERRA = '<p class="st-pass"><strong>I-80 and US-50 over the Sierra:</strong> <a href="/is-i-80-open-donner-pass/">Closures, chains and when the snow is worst, live</a></p>';
const card = ({ st, why }) => {
  const s = slug(st), N = NAMES[st];
  const links = [[`/road-conditions/${s}/`, 'Alerts and conditions', has(`road-conditions/${s}/index.html`)], [`/cameras/${s}/`, 'Cameras', has(`cameras/${s}/index.html`)], [`/blog/mile-markers-${s}.html`, 'Mile marker map', has(`blog/mile-markers-${s}.html`)]]
    .filter(l => l[2]).map(l => `<a class="st-btn" href="${l[0]}">${l[1]}</a>`).join('');
  const passes = (PASSES[st] || []).filter(p => has(`passes/${p[0]}/index.html`)).map(p => `<a href="/passes/${p[0]}/">${esc(p[1])}</a>`).join('');
  return `<article class="st-card" id="${s}"><h2>${N}</h2><p class="st-why">${esc(why)}</p><p class="st-up">Last updated ${stamp}</p><div class="st-links">${links}</div>${passes ? `<p class="st-pass"><strong>By pass:</strong> ${passes}</p>` : ''}${st === 'CA' || st === 'NV' ? SIERRA : ''}</article>`;
};
const listAll = Object.keys(NAMES).sort((a, b) => NAMES[a].localeCompare(NAMES[b])).filter(st => has(`road-conditions/${slug(st)}/index.html`))
  .map(st => `<li><a href="/road-conditions/${slug(st)}/">${NAMES[st]}</a></li>`).join('');
const body = flagged.length
  ? `<div class="st-grid">${flagged.map(card).join('')}</div><h2 class="st-h2">All states</h2><ul class="st-all">${listAll}</ul>`
  : `<p class="st-calm">No states are flagged right now.</p><ul class="st-all">${listAll}</ul>`;
const desc = 'Which states have winter storms right now, based on National Weather Service winter alerts and unusual closure counts from live state DOT feeds. Links to each state.';
const intro = 'These states have an active National Weather Service winter alert, or far more closure and weather reports than usual from their live state DOT feeds. Each card links to that state\'s alerts, cameras, mile marker map and mountain passes.';
const graph = { '@context': 'https://schema.org', '@graph': [
  { '@type': 'WebPage', '@id': 'https://milecheckapp.com/storms/#webpage', url: 'https://milecheckapp.com/storms/', name: 'Where are the winter storms right now?', description: desc, dateModified: iso, isPartOf: { '@id': 'https://milecheckapp.com/#website' }, breadcrumb: { '@id': 'https://milecheckapp.com/storms/#breadcrumb' } },
  { '@type': 'BreadcrumbList', '@id': 'https://milecheckapp.com/storms/#breadcrumb', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'MileCheck', item: 'https://milecheckapp.com/' }, { '@type': 'ListItem', position: 2, name: 'Current storms', item: 'https://milecheckapp.com/storms/' }] },
] };
const GET = 'https://milecheckapp.com/get/?utm_source=site&utm_medium=storms_page&utm_campaign=storms';
// The sky look (Leah, 2026-12-31). Header, footer and sky come from the finished /search/ page, so they match the site.
const appLine = `<aside class="st-app"><a href="${GET}">Check the mile marker on any road, offline</a><p>In the MileCheck app.</p></aside>`;
let html = fs.readFileSync(path.join(SITE, 'search', 'index.html'), 'utf8');
const swap = (re, to) => { const m = html.match(new RegExp(re.source, 'g')); if (!m || m.length !== 1) throw new Error(`storms: ${m ? m.length : 0} of ${re}`); html = html.replace(re, () => to); };
const TITLE = 'Where Are the Winter Storms Right Now? | MileCheck';
swap(/<meta name="robots" content="noindex,follow">\n/, '');
swap(/<title>[^<]*<\/title>/, `<title>${TITLE}</title>`);
swap(/<link rel="canonical" href="[^"]*">/, '<link rel="canonical" href="https://milecheckapp.com/storms/">');
for (const [k, v] of [['name="description"', desc], ['property="og:title"', TITLE], ['property="og:description"', desc], ['property="og:url"', 'https://milecheckapp.com/storms/'], ['name="twitter:title"', TITLE], ['name="twitter:description"', desc]]) swap(new RegExp(`<meta ${k} content="[^"]*">`), `<meta ${k} content="${esc(v)}">`);
swap(/<link rel="stylesheet" href="\/assets\/sky-search\.css\?v=[^"]*">/, '<link rel="stylesheet" href="/assets/storms-page.css?v=20261231-1">');
swap(/<style>\s*\.srch\{[\s\S]*?<\/style>\n?/, '');
html = html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>\n?/g, '').replace('</head>', () => `<script type="application/ld+json">${JSON.stringify(graph)}</script>\n</head>`);
swap(/<main id="main-content"[\s\S]*?<\/main>\s*<script>[\s\S]*?<\/script>/, `<main id="main-content" class="st" tabindex="-1"><div id="st-main" data-generated="${iso}">
    <h1>Where are the winter storms right now?</h1>
    <p class="st-intro">${esc(intro)}</p>
    <a class="st-closures" href="/closures/"><span><b>Road closures</b>See closures reported by states on the map.</span></a>
    <p class="st-check">Checked about twice a day, morning and mid-afternoon Pacific. The time on each card is when it was last checked.</p>
    <p class="st-stale" id="st-stale" hidden>This page has not refreshed recently. The state pages linked below show live DOT feeds.</p>
    ${body}
    ${appLine}
    <p class="st-report"><a href="/#subscribe">Sign up to receive the monthly Highway Report</a></p>
    <p class="st-note">A state is listed when the National Weather Service has an active winter storm warning or watch for it, mountain zones are under a winter weather advisory, or its closures and weather reports are at least twice its own usual count. Counts come from live state DOT feeds and are only compared with the same state's past week. Last reported data only; always follow posted signs.</p>
  </div></main>
  <script>try{var m=document.getElementById('st-main'),g=Date.parse(m.getAttribute('data-generated'));if(g&&Date.now()-g>20*3600000){document.getElementById('st-stale').hidden=false;}}catch(e){}</script>`);
swap(/(<a href="\/search\/" data-nav-link="search" class="mc-nav-search") aria-current="page"/, '<a href="/search/" data-nav-link="search" class="mc-nav-search"');
html = html.replace(/ct=search\b/g, 'ct=storms').replace(/utm_campaign%3Dsearch\b/g, 'utm_campaign%3Dstorms');
fs.mkdirSync(path.join(SITE, 'storms'), { recursive: true });
fs.writeFileSync(path.join(SITE, 'storms', 'index.html'), html);
console.log(`wrote storms/index.html; flagged: ${flagged.map(f => f.st).join(', ') || 'none'}`);
// The finishing steps every public page gets from finish-pages.mjs (2026-11-06: a bare build dropped the SEO head
// tags, the footer link hub and the JSON-LD graph, 134 lines short of the live page). Each script is idempotent and
// site-wide, so other pages are unchanged when the tree is current; the daily refresh commits storms/index.html only.
// --no-finish skips them (tests, dry runs).
if (!process.argv.includes('--no-finish')) {
  const { execFileSync } = await import('node:child_process');
  for (const step of ['add-seo-fixes.mjs', 'add-footer-hub.mjs', 'add-social-tags.mjs', 'add-analytics.mjs', 'link-jsonld.mjs']) {
    try { execFileSync(process.execPath, [path.join(SITE, 'scripts', step)], { cwd: SITE, stdio: ['ignore', 'ignore', 'inherit'] }); }
    catch (e) { console.error(`finish step ${step} failed: ${e.message}`); }
  }
  console.log('finish steps done (seo fixes, footer hub, social tags, GA4, JSON-LD)');
}

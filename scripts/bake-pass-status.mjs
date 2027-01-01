#!/usr/bin/env node
// bake-pass-status.mjs — puts a dated, plain-HTML status block on every /passes/<slug>/ page (2026-11-01).
// Why: the pass pages draw their data with JavaScript, so Google's copy of the page reads "Loading live data…".
// This reads the same Worker feeds the page uses, and writes what they say into the HTML between
// <!-- passnow:start --> and <!-- passnow:end -->, with the time it was read. The live map under it still updates.
// The wording only says what the DOT feed lists. A pass with no closure listed is "no closure listed", never "open".
// Idempotent: the block is replaced on each run. Runs every 3 hours from .github/workflows/pass-status.yml (2026-11-11;
// it had been baked by hand once on 11/1 and went 10 days stale). assets/passnow-live.js re-reads the feeds in the browser. Run it before a publish, or on the storms-page schedule.
//   node scripts/bake-pass-status.mjs            # all /passes/ pages
//   node scripts/bake-pass-status.mjs snoqualmie  # one page
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { setWebPage } from './lib-webpage.mjs';

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const W = 'https://milepost-proxy.leahgerber93.workers.dev';
const UA = 'MileCheck/1.10 CFNetwork pass-status';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// slug -> the question as a reader types it, the agency, and its public pass page.
const META = {
  snoqualmie: { q: 'Snoqualmie Pass', dot: 'WSDOT', url: 'https://wsdot.com/travel/real-time/mountainpasses/snoqualmie', weather: "What's the weather at Snoqualmie Pass? The current summit temperature is shown in the WSDOT conditions report near the top of this page. Scroll to Snow at Snoqualmie Pass for the National Weather Service forecast, including expected temperatures and precipitation." },
  stevens: { q: 'Stevens Pass', dot: 'WSDOT', url: 'https://wsdot.com/travel/real-time/mountainpasses/stevens' },
  white: { q: 'White Pass', dot: 'WSDOT', url: 'https://wsdot.com/travel/real-time/mountainpasses/white' },
  'mt-baker-highway': { q: 'the Mt Baker Highway', dot: 'WSDOT', url: 'https://wsdot.com/travel/real-time/mountainpasses/' },
  'crystal-mountain': { q: 'the road to Crystal Mountain (SR 410)', dot: 'WSDOT', url: 'https://wsdot.com/travel/real-time/mountainpasses/' },
  siskiyou: { q: 'Siskiyou Summit', dot: 'ODOT', url: 'https://tripcheck.com/' },
  santiam: { q: 'Santiam Pass', dot: 'ODOT', url: 'https://tripcheck.com/' },
  willamette: { q: 'Willamette Pass', dot: 'ODOT', url: 'https://tripcheck.com/' },
  'mt-hood': { q: 'US 26 at Mt Hood', dot: 'ODOT', url: 'https://tripcheck.com/' },
  'cabbage-hill': { q: 'Cabbage Hill on I-84', dot: 'ODOT', url: 'https://tripcheck.com/' },
  'anthony-lakes': { q: 'the road to Anthony Lakes', dot: 'ODOT', url: 'https://tripcheck.com/' },
  lookout: { q: 'Lookout Pass', dot: 'ITD and MDT', url: 'https://511.idaho.gov/' },
  'fourth-of-july': { q: 'Fourth of July Pass', dot: 'ITD', url: 'https://511.idaho.gov/' },
  grapevine: { q: 'the Grapevine', dot: 'Caltrans', url: 'https://quickmap.dot.ca.gov/' },
  donner: { q: 'Donner Pass', dot: 'Caltrans', url: 'https://quickmap.dot.ca.gov/' },
  cajon: { q: 'Cajon Pass', dot: 'Caltrans', url: 'https://quickmap.dot.ca.gov/' },
  parleys: { q: 'Parleys Summit', dot: 'UDOT', url: 'https://www.udottraffic.utah.gov/' },
  'little-cottonwood': { q: 'Little Cottonwood Canyon', dot: 'UDOT', url: 'https://www.udottraffic.utah.gov/' },
  eisenhower: { q: 'the Eisenhower Tunnel', dot: 'CDOT', url: 'https://www.cotrip.org/' },
  vail: { q: 'Vail Pass', dot: 'CDOT', url: 'https://www.cotrip.org/' },
  'wolf-creek': { q: 'Wolf Creek Pass', dot: 'CDOT', url: 'https://www.cotrip.org/' },
  monarch: { q: 'Monarch Pass', dot: 'CDOT', url: 'https://www.cotrip.org/' },
  loveland: { q: 'Loveland Pass', dot: 'CDOT', url: 'https://www.cotrip.org/' },
  berthoud: { q: 'Berthoud Pass', dot: 'CDOT', url: 'https://www.cotrip.org/' },
  'i80-wyoming': { q: 'I-80 between Laramie and Cheyenne', dot: 'WYDOT', url: 'https://wyoroad.info/' },
  teton: { q: 'Teton Pass', dot: 'WYDOT and Idaho 511', url: 'https://wyoroad.info/' },
  togwotee: { q: 'Togwotee Pass', dot: 'WYDOT', url: 'https://wyoroad.info/' },
  'echo-summit': { q: 'Echo Summit', dot: 'Caltrans', url: 'https://quickmap.dot.ca.gov/' },
  blewett: { q: 'Blewett Pass', dot: 'WSDOT', url: 'https://wsdot.com/travel/real-time/mountainpasses/blewett' },
  coquihalla: { q: 'the Coquihalla Highway', dot: 'DriveBC', url: 'https://drivebc.ca/' },
  'sea-to-sky': { q: 'the Sea-to-Sky Highway', dot: 'DriveBC', url: 'https://drivebc.ca/' },
  'rogers-pass': { q: 'Rogers Pass', dot: 'DriveBC', url: 'https://drivebc.ca/' },
  'kootenay-pass': { q: 'Kootenay Pass', dot: 'DriveBC', url: 'https://drivebc.ca/' },
};
// Pages whose JS has no PASS constant (hand-built layout).
// Crystal Mountain (2026-12-23): the turnoff is at SR 410 mile 57, and SR 410 closes for the winter from there east over
// Chinook Pass. That closure is not on the way to the resort, so only SR 410 short of mile 57 counts, and the Chinook and
// Cayuse Pass reports are left out. Before this the page said "Closure reported on SR 410" all winter.
const MANUAL = { 'crystal-mountain': { states: ['WA'], lat: 46.9355, lon: -121.4743, radiusKm: 30, only: null, route: 'SR 410', maxMile: 57, skip: 'chinook|cayuse' } };

const km = (a, b, c, d) => { const p = Math.PI / 180, x = Math.sin((c - a) * p / 2) ** 2 + Math.cos(a * p) * Math.cos(c * p) * Math.sin((d - b) * p / 2) ** 2; return 12742 * Math.asin(Math.sqrt(x)); };
const PA = createRequire(import.meta.url)('../assets/pass-answer.js'); // the rules and the answer block, shared with the browser
const feeds = new Map();
async function feed(kind, st) {
  const key = kind + st;
  if (!feeds.has(key)) {
    feeds.set(key, (async () => {
      try {
        const r = await fetch(`${W}/${kind}?state=${st}`, { headers: { 'User-Agent': UA } });
        if (!r.ok) return null;
        return PA.usable(kind, await r.json());
      } catch { return null; }
    })());
  }
  return feeds.get(key);
}
// The Grapevine rules check the two Caltrans districts themselves, so they need the feed as it came.
const rawCA = async () => { try { const r = await fetch(`${W}/incidents?state=CA`, { headers: { 'User-Agent': UA } }); return r.ok ? await r.json() : null; } catch { return null; } };
const PT = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
const stamp = (d) => PT.format(d).replace(',', ',') + ' PT';
const clean = (s, n = 140) => String(s || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

const routeNum = (r) => { const m = String(r || '').match(/(\d+)/); return m ? String(+m[1]) : ''; };
const FRESH_MS = 36 * 3600e3;
const JUNK = /^(unknown|n\/a|no current information available\.?)$/i;
const useful = (x) => { const t = clean(x, 120); return t && !JUNK.test(t) ? t : ''; };

function parsePass(html, slug) {
  if (MANUAL[slug]) return MANUAL[slug];
  const m = html.match(/const PASS=(\{[^}]*\})/);
  if (!m) return null;
  return new Function('return (' + m[1] + ')')();
}
const restrictionText = (r) => {
  const all = [r['restriction-one'], r['restriction-two']].map((x) => clean(x, 120)).filter(Boolean);
  const real = [...new Set(all.filter((x) => !/^no restrict/i.test(x)))];
  return real.length ? real.join(' / ') : (all.length ? 'no restrictions posted' : '');
};

async function status(slug, P) {
  const meta = META[slug];
  const rMi = Math.round(P.radiusKm / 1.609344);
  const sources = []; let anyFeed = false;
  const reports = []; const closures = []; let other = 0;
  for (const st of P.states) {
    const [c, i] = await Promise.all([P.conds === false ? null : feed('conditions', st), feed('incidents', st)]);
    if (c) { if (!c.none) anyFeed = true; for (const r of c['road-weather-reports'] || []) {
      const sl = r.location && r.location['start-location'];
      const lat = +(r.latitude != null ? r.latitude : sl && sl['start-lat']); const lon = +(r.longitude != null ? r.longitude : sl && sl['start-long']);
      if (!isFinite(lat) || !isFinite(lon)) continue;
      // Stale reports are dropped, except a "closed for the season" notice, which stands until the DOT lifts it (the report's own date is shown).
      // An undated report counts only if it carries a live air-temperature reading.
      const upd = Date.parse(r['date-updated'] || '');
      const onRoute = !routeNum(P.route) || new RegExp('(^|\\D)' + routeNum(P.route) + '(\\D|$)').test(`${r['location-name'] || ''} ${r['route-id'] || ''}`);
      if (P.skip && new RegExp(P.skip, 'i').test(r['location-name'] || '')) continue;
      const words = [r['road-surface-condition'], r['weather-condition'], r['restriction-one'], r['restriction-two']].join('\n');
      const closedText = onRoute && PA.closedNow(words);
      const hasTemp = r['air-temperature'] != null && r['air-temperature'] !== '' && isFinite(+r['air-temperature']);
      const fresh = isFinite(upd) ? Date.now() - upd <= FRESH_MS : hasTemp;
      if (!fresh && !closedText) continue;
      const d = km(P.lat, P.lon, lat, lon); if (d <= P.radiusKm) reports.push({ r, d, closedText, notice: onRoute ? PA.notice(words) : '' });
    } }
    if (i) { anyFeed = true; for (const a of i['incident-reports'] || []) {
      const sl = a.location && a.location['start-location']; if (!sl) continue;
      const lat = +sl['start-lat'], lon = +sl['start-long']; if (!isFinite(lat) || !isFinite(lon)) continue;
      if (km(P.lat, P.lon, lat, lon) > P.radiusKm) continue;
      if (!PA.onRoad(P, meta.q, a)) continue;
      const t0 = Date.parse(a['start-time'] || ''); if (isFinite(t0) && t0 > Date.now()) continue; // scheduled for later, not closed now
      const end = Date.parse(a['end-time'] || ''); if (isFinite(end) && end < Date.now()) continue;
      if (a['event-type-id'] === 'CL' && !/rest area/i.test(`${a.headline} ${a.description}`)) closures.push(a); else other++;
    } }
  }
  if (!anyFeed) return null;
  reports.sort((a, b) => a.d - b.d);
  return { meta, rMi, reports, closures, other, ca: P.states.includes('CA'), P };
}

// The block carries what assets/passnow-live.js needs to read the same feeds in the browser and rewrite it in place
// (2026-12-11). GitHub runs this job about twice a day, not every 3 hours, so the baked read can be 12 hours old.
// The block opens with "Last updated <time>". If the live read fails and the bake is over an hour old, that line turns
// large and orange. There is no "out of date" box (Leah, 12/10: "Just say when last updated in larger like orange letters").
// pass-answer.js holds the shared rules, so it always loads first.
const LIVE = '<script src="/assets/pass-answer.js?v=2" defer></script>\n<script src="/assets/passnow-live.js?v=3" defer></script>';
export const liveAttrs = (P, meta, kind) => ` data-kind="${kind}" data-q="${esc(meta.q)}" data-dot="${esc(meta.dot)}" data-pass="${esc(JSON.stringify({ states: P.states, lat: P.lat, lon: P.lon, radiusKm: P.radiusKm, route: P.route || '', only: P.only || null, conds: P.conds === false ? false : undefined, maxMile: P.maxMile, skip: P.skip }))}"`;

// Chains pages (/chains-required-<pass>/) take the same reading but lead with the restriction line.
const CHAINS = { 'chains-required-snoqualmie-pass': 'snoqualmie', 'chains-required-stevens-pass': 'stevens', 'chains-required-mt-hood': 'mt-hood' };
function renderChains(slug, s, now) {
  const { meta, rMi, reports, closures } = s;
  // "No restrictions" on a report that says nothing else (WSDOT's "No current information available") is not a reading.
  const trusted = (r) => useful(r['road-surface-condition']) || useful(r['weather-condition']) || (restrictionText(r) && !/^no restrict/i.test(restrictionText(r)));
  const withRs = reports.filter(({ r }) => trusted(r)).map(({ r }) => ({ r, rs: restrictionText(r) })).filter((x) => x.rs);
  const top = withRs[0];
  const nm = top ? clean(top.r['location-name'] || (top.r.location && top.r.location['location-name']) || 'the pass', 70) : '';
  const upd = top ? Date.parse(top.r['date-updated'] || '') : NaN;
  const lead = top
    ? `<strong>${esc(meta.dot)}’s last restriction line for ${esc(nm)}:</strong> ${esc(top.rs)}${isFinite(upd) ? ` (reported ${esc(stamp(new Date(upd)))})` : ''}.`
    : `<strong>No current restriction reading.</strong> The ${esc(meta.dot)} feed has no restriction line for ${esc(meta.q)} within ${rMi} mi right now.`;
  const closeNote = closures.length ? ` ${closures.length} closure${closures.length > 1 ? 's are' : ' is'} listed within ${rMi} mi, so check the ${esc(meta.dot)} page first.` : '';
  return `<!-- passnow:start -->
<section class="mc-passnow" aria-label="Are chains required on ${esc(meta.q)}" data-read="${now.toISOString()}"${liveAttrs(s.P, meta, 'chains')} style="margin:18px 0;padding:16px 20px;border:1px solid #dbe5df;border-radius:12px;background:#f7faf8;font:15px/1.55 Inter,-apple-system,'Segoe UI',sans-serif;color:#1b2420">
<h2 style="font-size:19px;margin:0 0 6px">Chains and traction right now</h2>
<p class="mc-pn-asof" style="margin:0 0 6px;font-size:14px;color:#5b6670">Last updated ${esc(stamp(now))}</p>
<p class="mc-pn-lead" style="margin:0">${lead}${closeNote}</p>
<p style="margin:10px 0 0;font-size:14px;color:#5b6670">Read from the ${esc(meta.dot)} feed on <span class="mc-pn-when">${esc(stamp(now))}</span>. The line changes through the day. Read it again on the ${esc(meta.dot)} page, and go by the sign on the road: <a href="${esc(meta.url)}" target="_blank" rel="noopener" style="color:#0f7a4f;font-weight:700">${esc(meta.dot)} page</a>.</p>
</section>
${LIVE}
<!-- passnow:end -->`;
}

// The answer block (rewritten 2026-12-18): instant answer, one line of what and where, "More details", one caveat.
// The HTML comes from assets/pass-answer.js, the same file the browser uses to rewrite it live.
function render(slug, name, s, now) {
  const { meta } = s;
  // The saved copy carries a clock time, not "just now": Google and a reader without JavaScript see it hours later. wire() turns it back to "5 min ago".
  const inner = PA.html(PA.model(s, meta.q, meta.dot, meta.url, now.getTime()), now.getTime())
    .replace(/(<span class="mc-pa-ago" data-t="([^"]+)">)[^<]*/g, (_, tag, t) => tag + esc(stamp(new Date(t))));
  return `<!-- passnow:start -->
<section class="mc-passnow" aria-label="Is ${esc(meta.q)} open" data-read="${now.toISOString()}"${liveAttrs(s.P, meta, 'pass')} data-url="${esc(meta.url)}" style="max-width:1000px;margin:10px auto 18px;padding:12px 18px;border:1px solid #dbe5df;border-radius:12px;background:#f7faf8;font:15px/1.55 Inter,-apple-system,'Segoe UI',sans-serif;color:#1b2420;box-sizing:border-box;overflow-wrap:anywhere">
<div class="mc-pa">${inner}</div>
</section>
${LIVE}
<!-- passnow:end -->`;
}

// The Grapevine has its own answer block ("Is the Grapevine closed right now?", Leah approved the mockup 2026-12-21).
// assets/grapevine-now.js holds the rules. The bake writes the answer and its time into the HTML (2026-12-31; it used to write only
// "Checking the road report…", which is all Google ever saw, because its crawler cannot read /incidents). The browser keeps it current.
// This keeps the block between the same passnow markers so the other scripts that anchor on them still work, and so a
// bake never puts the generic "Is the Grapevine open today?" block back.
const GV_CSS = '.mc-gv{max-width:1000px;margin:12px auto 16px;box-sizing:border-box;background:#fff;border:2px solid #0f7a4f;border-radius:12px;padding:14px 16px 12px;font:15px/1.45 Inter,-apple-system,"Segoe UI",sans-serif;color:#0F1419;overflow-wrap:anywhere}.mc-gv p{margin:0}.mc-gv .mc-gv-q{font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#0f7a4f;margin:0 0 6px}.mc-gv .mc-gv-a{font-size:20px;font-weight:800;margin:0 0 6px;line-height:1.25}.mc-gv .mc-gv-dot{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:8px;vertical-align:1px}.mc-gv .mc-gv-d{margin:0 0 8px}.mc-gv .mc-gv-c{font-size:14px;color:#3b4650;margin:0 0 6px}.mc-gv .mc-gv-s{font-size:13px;color:#5A6670;margin:0 0 6px}.mc-gv .mc-gv-l{display:inline-flex;align-items:center;min-height:44px;font-size:14px;font-weight:700;color:#0f7a4f;text-decoration:none}.mc-gv.closed{border-color:#b91c1c}.mc-gv.closed .mc-gv-q{color:#b91c1c}.mc-gv.none{border-color:#d1d5db}.mc-gv.none .mc-gv-q{color:#4a5560}.mc-gv.down{border-color:#9ca3af;background:#fafafa}.mc-gv.down .mc-gv-q{color:#6b7280}';
const GV = createRequire(import.meta.url)('../assets/grapevine-now.js');
function renderGrapevine(s, now) {
  const { meta, P } = s, w = s.feed ? GV.answer(P, s.feed, now.getTime(), (t) => stamp(new Date(t))) : null;
  if (!w) return null;
  const data = esc(JSON.stringify({ lat: P.lat, lon: P.lon, radiusKm: P.radiusKm, route: P.route }));
  return `<!-- passnow:start -->
<style>${GV_CSS}</style><section class="mc-gv${w.cls ? ' ' + w.cls : ''}" aria-live="polite" data-gv="${data}" data-read="${now.toISOString()}"><h2 class="mc-gv-q">Is the Grapevine closed right now?</h2><p class="mc-gv-a">${w.color ? `<span class="mc-gv-dot" aria-hidden="true" style="background:${w.color}"></span>` : ''}${esc(w.a)}</p><p class="mc-gv-d">${esc(w.d)}</p><p class="mc-gv-c"${w.c ? '' : ' style="display:none"'}>${esc(w.c)}</p><p class="mc-gv-s">${esc(w.s)}</p><a class="mc-gv-l" href="${esc(meta.url)}" target="_blank" rel="noopener">Check ${esc(meta.dot)} QuickMap before you go →</a></section>
<script src="/assets/grapevine-now.js?v=2" defer></script>
<!-- passnow:end -->`;
}

const RE = /<!-- passnow:start -->[\s\S]*?<!-- passnow:end -->/;
const only = process.argv.slice(2);
const jobs = [];
for (const d of fs.readdirSync(path.join(SITE, 'passes'))) if (fs.existsSync(path.join(SITE, 'passes', d, 'index.html'))) jobs.push({ slug: d, file: path.join(SITE, 'passes', d, 'index.html'), page: d });
for (const [page, pass] of Object.entries(CHAINS)) if (fs.existsSync(path.join(SITE, page, 'index.html'))) jobs.push({ slug: pass, file: path.join(SITE, page, 'index.html'), page, chains: true });
const now = new Date(); let changed = 0; const skipped = []; let n = 0;
for (const job of jobs) {
  if (only.length && !only.includes(job.page)) continue;
  n++;
  const { slug, file } = job;
  let html = fs.readFileSync(file, 'utf8');
  if (html.includes('<!-- sierra:start -->')) { skipped.push(`${job.page} (has its own live answer, scripts/bake-sierra.mjs)`); continue; }
  if (!META[slug]) { skipped.push(`${job.page} (no META)`); continue; }
  const passHtml = job.chains ? fs.readFileSync(path.join(SITE, 'passes', slug, 'index.html'), 'utf8') : html;
  const P = parsePass(passHtml, slug);
  if (!P) { skipped.push(`${job.page} (no PASS)`); continue; }
  const s = (slug === 'grapevine' && !job.chains) ? { meta: META[slug], P, feed: await rawCA() } : await status(slug, P);
  if (!s) { skipped.push(`${job.page} (feed not live)`); continue; }
  const block = job.chains ? renderChains(slug, s, now) : slug === 'grapevine' ? renderGrapevine(s, now) : render(slug, META[slug].q, s, now);
  if (!block) { skipped.push(`${job.page} (feed not live)`); continue; }
  let out;
  if (job.chains) out = RE.test(html) ? html.replace(RE, block) : html;
  else {
    // Above the hero paragraph, so it sits in the first screen on a phone. Remove the old block first.
    // A Mount Rainier/Hood card right under the answer (add-mountain-card.mjs) moves with it, so it stays second.
    const card = html.match(/<!-- passnow:end -->[ \t]*(<!-- mountain-card:start -->[\s\S]*?<!-- mountain-card:end -->)/)?.[1] || '';
    // The old block, the card and the whitespace around them all go, so each run writes the same layout
    // (before 12/11 every run left one more blank line above the answer).
    let bare = card ? html.replace(card, '') : html;
    bare = bare.replace(/<!-- passnow:start -->[\s\S]*?<!-- passnow:end -->\s*/, '');
    // Right under the H1 (12/18), so the answer is on the first phone screen, above the app card.
    const h1 = bare.indexOf('</h1>');
    const m = h1 >= 0 ? null : bare.match(/<p class="sub">/);
    if (h1 < 0 && !m) { skipped.push(`${job.page} (no hero paragraph)`); continue; }
    const k = h1 >= 0 ? h1 + 5 : bare.indexOf(m[0]);
    out = bare.slice(0, k).replace(/\s*$/, '') + '\n    ' + block + card + '\n    ' + bare.slice(k);
  }
  // The map's loading text is what a crawler sees first. Say what the map is.
  out = out.replace(/(<div class="co-bs" id="coStatus">)Loading live [^<]*?…(<\/div>)/, '$1Live cameras and alerts$2');
  out = setWebPage(out, now.toISOString()); // the page was read from the feed just now, so dateModified is that time
  if (out !== html) { fs.writeFileSync(file, out); changed++; }
}
console.log(`pass status: ${changed} of ${n} pages changed${skipped.length ? '; skipped ' + skipped.join(', ') : ''}`);

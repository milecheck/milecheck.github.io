#!/usr/bin/env node
// gen-highway-report-glass.mjs: the monthly Highway Report in the sky and glass look, national page plus one page per
// state and province. Built from gen-highway-report-pages.mjs (page shell, method wording, picker hooks) and
// gen-highway-report-v2-november.mjs (what to show), parameterised by month. Written 2027-01-01 for December 2026.
//
//   node scripts/gen-highway-report-glass.mjs 2026-12
//   reads  data/road-report-<month>-<year>.json and the month before it (for "against last month")
//   writes data/road-report-<month>-<year>-math.json   every headline number with its arithmetic and checks
//          blog/road-report-<month>-<year>.html         national page
//          blog/highway-report-<month>-<year>-states/<state>.html  and index.html
//   then:  node scripts/report-maps/... (map pictures), node scripts/finish-pages.mjs
// Rules it keeps: each state is compared only with its own earlier month, no ranking of states, no alert totals in
// the state-page strip, no keyword-derived weather claims, every number comes from the data file and is checked.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MONTH = process.argv[2];
if (!/^\d{4}-\d{2}$/.test(MONTH || '')) { console.error('usage: node scripts/gen-highway-report-glass.mjs YYYY-MM'); process.exit(1); }
const PUBLISHED = process.env.PUBLISHED || new Date().toISOString().slice(0, 10);
const [YEAR, MM] = MONTH.split('-').map(Number);
const monthName = (y, m) => new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'long', timeZone: 'UTC' });
const MONTH_NAME = monthName(YEAR, MM), KEY = `${MONTH_NAME.toLowerCase()}-${YEAR}`;
const PY = MM === 1 ? YEAR - 1 : YEAR, PM = MM === 1 ? 12 : MM - 1;
const PREV_NAME = monthName(PY, PM), PKEY = `${PREV_NAME.toLowerCase()}-${PY}`, PMONTH = `${PY}-${String(PM).padStart(2, '0')}`;
const LAST_DAY = new Date(Date.UTC(YEAR, MM, 0)).getUTCDate(), PREV_DAYS = new Date(Date.UTC(PY, PM, 0)).getUTCDate();
const MON = ['Jan.', 'Feb.', 'March', 'April', 'May', 'June', 'July', 'Aug.', 'Sept.', 'Oct.', 'Nov.', 'Dec.'];
const D = JSON.parse(readFileSync(resolve(ROOT, `data/road-report-${KEY}.json`), 'utf8'));
const P = JSON.parse(readFileSync(resolve(ROOT, `data/road-report-${PKEY}.json`), 'utf8'));
const STATE_DIR = `highway-report-${KEY}-states`;
const OUT = resolve(ROOT, 'blog', STATE_DIR); mkdirSync(OUT, { recursive: true });
const NAMES = { AL:'Alabama', AK:'Alaska', AZ:'Arizona', AR:'Arkansas', CA:'California', CO:'Colorado', CT:'Connecticut', DE:'Delaware', FL:'Florida', GA:'Georgia', HI:'Hawaii', ID:'Idaho', IL:'Illinois', IN:'Indiana', IA:'Iowa', KS:'Kansas', KY:'Kentucky', LA:'Louisiana', ME:'Maine', MD:'Maryland', MA:'Massachusetts', MI:'Michigan', MN:'Minnesota', MS:'Mississippi', MO:'Missouri', MT:'Montana', NE:'Nebraska', NV:'Nevada', NH:'New Hampshire', NJ:'New Jersey', NM:'New Mexico', NY:'New York', NC:'North Carolina', ND:'North Dakota', OH:'Ohio', OK:'Oklahoma', OR:'Oregon', PA:'Pennsylvania', RI:'Rhode Island', SC:'South Carolina', SD:'South Dakota', TN:'Tennessee', TX:'Texas', UT:'Utah', VT:'Vermont', VA:'Virginia', WA:'Washington', WV:'West Virginia', WI:'Wisconsin', WY:'Wyoming', BC:'British Columbia', AB:'Alberta', MB:'Manitoba' };
const DOT_NAME = { BC: 'DriveBC', AB: '511 Alberta', MB: 'Manitoba 511' };
const CANADA = new Set(['BC', 'AB', 'MB']);
const poss = (x) => (x.endsWith('s') ? `${x}'` : `${x}'s`);
const dotOf = (st) => DOT_NAME[st] || `${poss(NAMES[st])} department of transportation`;
const slug = (st) => NAMES[st].toLowerCase().replace(/\s+/g, '-');
const n = (x) => Number(x || 0).toLocaleString('en-US');
const sn = (x) => (x > 0 ? '+' : x < 0 ? '\u2212' : '') + n(Math.abs(x));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plural = (k, one, many) => (k === 1 ? one : many);
const listAnd = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]);
const STATES = D.jurisdictionSummary.map((j) => j.state).sort((a, b) => NAMES[a].localeCompare(NAMES[b]));
const J = Object.fromEntries(D.jurisdictionSummary.map((j) => [j.state, j]));
const JP = Object.fromEntries(P.jurisdictionSummary.map((j) => [j.state, j]));
const COV = Object.fromEntries(D.stateCoverage.map((c) => [c.state, c]));
const PCOV = Object.fromEntries(P.stateCoverage.map((c) => [c.state, c]));
const TYPES = ['crash', 'closure', 'construction', 'weather', 'hazard', 'other'];

// ---------- the math: every number on the pages comes from here, and is checked ----------
const checks = [];
const check = (name, ok, detail) => { checks.push({ name, ok: !!ok, detail }); if (!ok) throw new Error('CHECK FAILED: ' + name + ' ' + (detail || '')); };
const pct = (a, b) => (b ? Math.round(((a - b) / b) * 1000) / 10 : null);
const MATH = { month: MONTH, previousMonth: PMONTH, days: LAST_DAY, previousDays: PREV_DAYS, definition: 'Unique alerts per state feed over the month, deduplicated by incident id from one daily copy per state (same rule both months).', national: {}, states: {}, checks };
check('both files cover every jurisdiction', STATES.length === D.statesWithData && STATES.every((s) => JP[s]), STATES.length);
check('type totals add up to the month total', TYPES.reduce((a, t) => a + (D.byType[t] || 0), 0) === D.totalUniqueEvents, D.totalUniqueEvents);
check('state totals add up to the national total', D.jurisdictionSummary.reduce((a, j) => a + j.total, 0) === D.totalUniqueEvents);
check('previous month state totals add up', P.jurisdictionSummary.reduce((a, j) => a + j.total, 0) === P.totalUniqueEvents);
for (const s of STATES) {
  const h = (D.stateHistory[s] || []).find((x) => x.month === PMONTH);
  check(`${s}: the history row for ${PMONTH} matches the ${PKEY} file`, h && h.total === JP[s].total && h.crash === JP[s].crash && h.closure === JP[s].closure && h.construction === JP[s].construction, s);
  check(`${s}: types add up to total`, TYPES.reduce((a, t) => a + (J[s][t] || 0), 0) === J[s].total, s);
  check(`${s}: both months are full months`, (D.stateHistory[s].find((x) => x.month === MONTH) || {}).comparable && h.comparable, s);
}
const movers = (t) => STATES.map((s) => ({ s, d: (J[s][t] || 0) - (JP[s][t] || 0), now: J[s][t] || 0, was: JP[s][t] || 0 })).filter((x) => x.d).sort((a, b) => b.d - a.d);
const moversLine = (t) => {
  const m = movers(t), up = m.filter((x) => x.d > 0).slice(0, 2), down = m.filter((x) => x.d < 0).slice(-2).reverse();
  const bits = [...up, ...down].map((x) => `${NAMES[x.s]} ${sn(x.d)}`);
  return bits.length ? `Biggest changes: ${bits.join(', ')}.` : '';
};
const NAT = {};
for (const t of ['total', ...TYPES]) {
  const now = t === 'total' ? D.totalUniqueEvents : D.byType[t], was = t === 'total' ? P.totalUniqueEvents : P.byType[t];
  const sumStates = STATES.reduce((a, s) => a + (J[s][t] || 0), 0), sumWas = STATES.reduce((a, s) => a + (JP[s][t] || 0), 0);
  check(`national ${t}: sum of states equals the national count, both months`, sumStates === now && sumWas === was, `${sumStates}/${now} ${sumWas}/${was}`);
  const mv = t === 'total' ? STATES.map((s) => ({ s, d: J[s].total - JP[s].total })).filter((x) => x.d).sort((a, b) => b.d - a.d) : movers(t);
  check(`national ${t}: movers add up to the change`, mv.reduce((a, x) => a + x.d, 0) === now - was);
  NAT[t] = { now, was, delta: now - was, pct: pct(now, was), perDayNow: Math.round(now / LAST_DAY), perDayWas: Math.round(was / PREV_DAYS), topUp: mv.filter((x) => x.d > 0).slice(0, 3), topDown: mv.filter((x) => x.d < 0).slice(-3).reverse() };
}
MATH.national = NAT;
const chgText = (o) => (o.delta === 0 ? 'Same as ' + PREV_NAME : `${o.delta > 0 ? 'Up' : 'Down'} ${Math.abs(Math.round(o.pct))}% from ${PREV_NAME}`);
const arrow = (o) => (o.delta === 0 ? '' : o.delta > 0 ? '\u25B2 ' : '\u25BC ');

// ---------- text helpers ----------
const fmtD = (iso) => { const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' }); };
const fmtDY = (iso) => { const [y, m, d] = iso.slice(0, 10).split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long', day: 'numeric', year: 'numeric' }); };
const WA_I = new Set(['5', '82', '90', '182', '205', '405', '705']), WA_US = new Set(['2', '12', '97', '101', '195', '395', '730']);
function route(st, r) {
  r = String(r || ''); const m = r.match(/^SR\s*-?\s*(\d+[A-Z]?)$/i);
  if (m && st === 'WA') return WA_I.has(m[1]) ? `I-${m[1]}` : WA_US.has(m[1]) ? `US-${m[1]}` : `SR-${m[1]}`;
  if (m) return `SR-${m[1]}`;
  if (r === 'NJ TURNPIKE') return 'NJ Turnpike'; if (r === 'GSP') return 'Garden State Parkway';
  const tl = r.match(/^TX-(LOOP|SPUR)-(\w+)$/i); if (tl) return tl[1][0].toUpperCase() + tl[1].slice(1).toLowerCase() + ' ' + tl[2];
  if (/^[A-Z][A-Z .'-]+$/.test(r) && /[A-Z]{3,}/.test(r) && !/^(I|US|SR)\b/.test(r)) return r.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
  return r;
}
const sentence = (t) => { t = String(t || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').replace(/^[-\u2013\u2014\s]+/, '').trim(); if (t === t.toUpperCase()) t = t.toLowerCase().replace(/(^|[.!?]\s+)([a-z])/g, (m, a, b) => a + b.toUpperCase()); return t; };
const cut = (t, max = 190) => { t = sentence(t); if (t.length <= max) return t; const i = Math.max(t.lastIndexOf('. ', max), t.lastIndexOf('; ', max)); if (i > 60) return t.slice(0, i + 1); return t.slice(0, max).replace(/\s+\S*$/, '') + '\u2026'; };
const tz = { WA: 'America/Los_Angeles', CA: 'America/Los_Angeles', TX: 'America/Chicago', NY: 'America/New_York', MI: 'America/Detroit', AZ: 'America/Phoenix' };
const localDay = (iso, st) => { const d = new Date(iso.replace(/Z$/, ':00Z').replace(':00:00Z', ':00Z')); return d.toLocaleDateString('en-US', { timeZone: tz[st] || 'UTC', month: 'short', day: 'numeric' }); };
const hm = (m) => { const h = Math.floor(m / 60), r = m % 60; return h ? `${h} ${plural(h, 'hour', 'hours')}${r ? ` ${r} min` : ''}` : `${r} min`; };
const newTab = (h) => h.replace(/<a (?![^>]*\btarget=)([^>]*\bhref="(?!#|mailto:|tel:)[^"]*"[^>]*)>/g, '<a $1 target="_blank" rel="noopener">');

// ---------- maps ----------
const MAPDIR = `/blog/highway-report-maps/${KEY}`;
const mapFile = (f) => existsSync(resolve(ROOT, 'blog/highway-report-maps', KEY, f));
const CREDIT = 'Map data: US Census, USGS, FHWA, state DOTs, Natural Earth. Canada: Statistics Canada and Natural Resources Canada, Open Government Licence - Canada.';
const mapFig = (f, cap, note, alt) => (mapFile(f) ? `<figure class="gl gl-map"><img src="${MAPDIR}/${f}" alt="${esc(alt)}" width="1200" height="760" loading="lazy" decoding="async"><figcaption>${esc(cap)}<small>${esc(note)} ${esc(CREDIT)}</small></figcaption></figure>` : '');

// ---------- page shell (the bare shell gen-highway-report-pages.mjs uses, plus the sky and glass head) ----------
const SPONSOR = '<div class="mc-sponsor-bar" role="region" aria-label="Sponsor">One business can sponsor this slot. <a href="/sponsor/#audience" target="_blank" rel="noopener">See who uses MileCheck</a></div>';
const BAND = '<picture class="sky-band" aria-hidden="true"><source media="(max-width:640px)" srcset="/assets/home/sky-sm.webp" width="860" height="1120"><source media="(max-width:1000px)" srcset="/assets/home/sky-md.webp" width="1600" height="848"><img src="/assets/home/sky-xl.webp" width="2000" height="640" alt="" fetchpriority="high"></picture>';
const V = '20270101-1';
function shell({ canonical, title, description, h1, byline, body, jsonld }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta name="apple-itunes-app" content="app-id=6759212851">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}">
  <meta property="og:title" content="${esc(title)}">
  <meta property="og:description" content="${esc(description)}">
  <meta property="og:image" content="https://milecheckapp.com/images/og-banner-light.png">
  <meta property="og:url" content="${canonical}">
  <meta property="og:type" content="article">
  <link rel="icon" type="image/png" href="/images/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&amp;family=JetBrains+Mono:wght@400;500;600;700&amp;display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/style.css">
  <link rel="stylesheet" href="/blog/blog.css">
  <!-- Cloudflare Web Analytics --><script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "b22dd97eac65485dae41ab1e51f823e9"}'></script><!-- End Cloudflare Web Analytics -->
  <link rel="canonical" href="${canonical}">
  <script type="application/ld+json">${JSON.stringify(jsonld)}</script>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&amp;family=IBM+Plex+Sans:wght@400;500;600;700&amp;display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/sky-page.css?v=${V}"><link rel="stylesheet" href="/assets/report-glass.css?v=${V}">
</head>

<body class="hr-glass">
${BAND}${SPONSOR}

  <header class="site-header">
    <div class="container header-inner">
      <a href="/index.html" class="brand" style="display:inline-flex;align-items:center;gap:9px;"><img src="/assets/app-icon-60.png" alt="" style="width:28px;height:28px;border-radius:7px;flex-shrink:0;">MileCheck</a>
      <button class="nav-toggle" aria-label="Menu"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#0F1419" stroke-width="2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg></button>
      <nav class="primary-nav">
        <a href="/index.html">Home</a>
        <a href="/maps/">Maps</a>
        <a href="/cameras/">Cameras</a>
        <a href="/states/">United States</a>
        <a href="/canada/">Canada</a>
        <a href="/index.html#story">Story</a>
        <a href="/index.html#b2b">B2B</a>
        <a href="/blog/" class="active">Blog</a>
        <a href="/get/" class="nav-cta">Get the app</a>
      </nav>
    </div>
  </header>

  <main class="article">
    <div class="article-wrap">
      <a href="/blog/" class="article-back">All articles</a>
      <p class="article-eyebrow">MileCheck Highway Report</p>
      <h1 class="article-title">${esc(h1)}</h1>
      <p class="article-byline">${byline}</p>

${body}

      <div class="article-cta">
        <h3>The live version is in the app.</h3>
        <p>MileCheck shows state DOT feeds for crashes, closures, and delays in all 50 states, British Columbia, Alberta and Manitoba as they are published, with your nearest mile marker, or kilometre marker in Canada.</p>
        <a href="https://apps.apple.com/app/apple-store/id6759212851?pt=128447811&mt=8" class="btn btn-primary" target="_blank" rel="noopener">App Store</a>
        <a href="https://play.google.com/store/apps/details?id=app.milecheck.mobile" class="btn btn-primary" target="_blank" rel="noopener">Google Play</a>
      </div>
      <p class="article-note">Built from MileCheck's archive of state DOT road feeds. A new Highway Report comes out at the start of every month.</p>
    </div>
  </main>

  <section class="mc-signup" id="subscribe">
    <div class="mc-signup-inner">
      <p class="mc-eyebrow">The Monthly Highway Report</p>
      <h2>Get your state's monthly road alert report</h2>
      <p class="mc-sub">Closures, crashes and roadwork from the state road feeds, once a month in your inbox.${canonical.endsWith(`/blog/road-report-${KEY}.html`) ? '' : ` <a href="/blog/road-report-${KEY}.html">See the ${MONTH_NAME} report</a>.`} No spam.</p>
      <div class="ml-embedded" data-form="LjADY8"></div>
    </div>
  </section>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-col footer-col-brand">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;"><img src="/assets/app-icon-60.png" alt="MileCheck" style="width:36px;height:36px;border-radius:9px;flex-shrink:0;"><p class="footer-brand" style="margin-bottom:0;">MileCheck</p></div>
          <p class="footer-tagline">Mile markers in all 50 US states.</p>
        </div>
        <div class="footer-col"><p class="footer-label">Get the app</p><ul class="footer-list"><li><a href="https://apps.apple.com/app/apple-store/id6759212851?pt=128447811&mt=8" target="_blank" rel="noopener">iOS App Store</a></li><li><a href="https://play.google.com/store/apps/details?id=app.milecheck.mobile" target="_blank" rel="noopener">Google Play</a></li></ul></div>
        <div class="footer-col"><p class="footer-label">Help &amp; legal</p><ul class="footer-list"><li><a href="mailto:feedback@milecheckapp.com">Send feedback</a></li><li><a href="https://milecheckapp.com/milecheck-privacy/">Privacy policy</a></li></ul></div>
        <div class="footer-col"><p class="footer-label">B2B Opportunities</p><ul class="footer-list"><li><a href="/index.html#b2b">Partner info</a></li></ul></div>
        <div class="footer-col"><p class="footer-label">Follow</p><ul class="footer-list"><li><a href="https://www.instagram.com/milecheck_app" target="_blank" rel="noopener">Instagram</a></li><li><a href="https://www.facebook.com/share/1FT9JtkH5D/?mibextid=wwXIfr" target="_blank" rel="noopener">Facebook</a></li><li><a href="https://www.linkedin.com/company/milecheck" target="_blank" rel="noopener">LinkedIn</a></li><li><a href="https://www.reddit.com/user/MileCheckApp/" target="_blank" rel="noopener">Reddit</a></li></ul></div>
      </div>
      <p class="footer-fineprint">&copy; ${YEAR} MileCheck LLC. Mile marker positions are approximate and may not reflect actual sign locations. Built for highway travelers &mdash; use responsibly.</p>
    </div>
  </footer>

  <script>(function(){var t=document.querySelector(".nav-toggle"),n=document.querySelector(".primary-nav");if(t&&n){t.addEventListener("click",function(){n.classList.toggle("open");});document.addEventListener("click",function(e){if(!e.target.closest(".header-inner"))n.classList.remove("open");});}})();</script>
  <!-- MailerLite Universal -->
  <script>
  (function(w,d,e,u,f,l,n){w[f]=w[f]||function(){(w[f].q=w[f].q||[]).push(arguments);},l=d.createElement(e),l.async=1,l.src=u,n=d.getElementsByTagName(e)[0],n.parentNode.insertBefore(l,n);})(window,document,'script','https://assets.mailerlite.com/js/universal.js','ml');
  ml('account', '2507175');
  </script>
  <!-- End MailerLite Universal -->
</body>
</html>
`;
}
const ld = (url, headline, description) => ({ '@context': 'https://schema.org', '@type': 'NewsArticle', headline, description, about: `MileCheck Highway Report, ${MONTH_NAME} ${YEAR}`, datePublished: PUBLISHED, dateModified: PUBLISHED, author: { '@type': 'Organization', '@id': 'https://milecheckapp.com/#org', name: 'MileCheck', url: 'https://milecheckapp.com/' }, publisher: { '@type': 'Organization', '@id': 'https://milecheckapp.com/#org', name: 'MileCheck', url: 'https://milecheckapp.com/' }, mainEntityOfPage: url });
const BYLINE = `by MileCheck &middot; Published ${fmtDY(PUBLISHED)}`;
const section = (h, sub, inner) => `<section class="gl gl-sec"><h2>${h}</h2>${sub ? `<p class="gl-sub">${sub}</p>` : ''}${inner}</section>`;
const more = (label, inner) => `<details class="gl-more"><summary>${label}</summary>${inner}</details>`;

// ---------- shared pieces ----------
const WINDOW = `${MONTH_NAME} 1 through ${MONTH_NAME} ${LAST_DAY}, ${YEAR}`;
const FEED_GAPS = {}; // state -> note, filled from the coverage check below
for (const s of STATES) { const f = COV[s].files; if (f < LAST_DAY) FEED_GAPS[s] = `MileCheck's daily copy for ${NAMES[s]} covers ${f} of the ${LAST_DAY} days in ${MONTH_NAME}, so its counts can run low.`; }
MATH.feedGaps = FEED_GAPS;
const card = (k, v, delta, why, flat) => `<li class="gl gl-card"><span class="k">${k}</span><span class="v">${v}</span>${delta ? `<span class="d${flat ? ' flat' : ''}">${delta}</span>` : ''}${why ? `<p class="w">${why}</p>` : ''}</li>`;
const numCard = (label, o, extraWhy) => card(label, n(o.now), `${arrow(o)}${chgText(o)} (${n(o.was)})`, extraWhy, o.delta === 0);
// A seasonal record is a highway unless it is a facility (rest area, dump station) or a construction closure that happens to
// mention a winter gate. One entry per route.
const FACILITY = /rest area|dump station|visitor cent/i, BUILD = /construction|rebuild/i;
const seasonalOf = (st) => { const seen = new Set(); return ((D.seasonalClosures || {})[st] || []).filter((e) => !BUILD.test(e.headline)).map((e) => ({ ...e, rest: FACILITY.test(e.headline) })).filter((e) => { const k = e.route + e.rest; if (seen.has(k)) return false; seen.add(k); return true; }); };
// A start date is shown only when it is recent. Older records carry the date a feed first listed the road, which can be months before the closing.
const RECENT = `${PY}-${String(PM).padStart(2, '0')}-01`;
const since = (e) => (e.start && e.start.slice(0, 10) >= RECENT ? fmtD(e.start) : '');
const winterLine = (e, st) => `<li><b>${esc(route(st, e.route))}${e.rest ? ' (rest area)' : ''}</b><span>${esc(cut(e.headline, 170))}${since(e) ? ` On the feed since ${since(e)}.` : ''}</span></li>`;
const METHOD_SCOPE = 'each state department of transportation (DOT) road feed, DriveBC, 511 Alberta and Manitoba 511';
const methodNational = `Counts are unique alerts published by ${METHOD_SCOPE}, from a daily copy taken ${WINDOW}. Each alert is counted once, and alerts posted and removed between two daily copies are not counted, so these figures show what each feed published, not every event on the road. Feeds publish different kinds of records and in very different volumes, so a state is compared only with its own ${PREV_NAME}, never with another state. Against ${PREV_NAME} means the same counting rule on the same feeds (${LAST_DAY} days this month, ${PREV_DAYS} last month). Alaska, Arizona, Montana and Utah post roadwork as road conditions, so each roadwork condition is counted once per route, milepost and description. Border waits are from U.S. Customs and Border Protection, saved every hour, and readings over five hours were treated as feed errors.${Object.values(FEED_GAPS).length ? ' ' + Object.values(FEED_GAPS).join(' ') : ''}`;

// ---------- national page ----------
const bc = NAT; // short
const wxB = movers('weather');
const border = (D.borderWaits.byMax || [])[0];
const borderAvg = (D.borderWaits.byAvg || [])[0];
const roadsClosed = STATES.flatMap((s) => seasonalOf(s).filter((e) => !e.rest).map((e) => ({ s, ...e })));
const newWinter = roadsClosed.filter((e) => e.start.slice(0, 7) === MONTH);
const crashRows = STATES.filter((s) => (D.crashHotspots[s] || { routes: [] }).routes.length);
MATH.national.highlights = { border: border && { state: border.state, port: border.port, maxMin: border.maxMin, maxAt: border.maxAt }, borderAvg: borderAvg && { state: borderAvg.state, port: borderAvg.port, avgMin: borderAvg.avgMin }, winterClosedRoads: roadsClosed.length, winterClosedNewThisMonth: newWinter.map((e) => `${e.s} ${e.route} ${e.start.slice(0, 10)}`) };
const stood = [];
const ties = (D.borderWaits.byMax || []).filter((x) => border && x.maxMin === border.maxMin);
if (border) stood.push(`<li><b>Longest posted border wait: ${hm(border.maxMin)}.</b><span>${listAnd(ties.map((x) => `${esc(x.port)}${x.crossing ? ' / ' + esc(x.crossing) : ''}, ${NAMES[x.state]}, on ${localDay(x.maxAt, x.state)}`))}. ${borderAvg ? `Over the month, ${esc(borderAvg.port)}, ${NAMES[borderAvg.state]}, had the longest typical wait, ${hm(borderAvg.avgMin)} per hourly reading.` : ''} <a href="/borders/" target="_blank" rel="noopener">Border waits now</a></span></li>`);
stood.push(`<li><b>${n(roadsClosed.length)} ${plural(roadsClosed.length, 'highway', 'highways')} closed for the winter on the feeds at the end of ${MONTH_NAME}.</b><span>${newWinter.length ? `${listAnd(newWinter.map((e) => `${esc(route(e.s, e.route))} in ${NAMES[e.s]} (${fmtD(e.start)})`))} ${plural(newWinter.length, 'was', 'were')} added in ${MONTH_NAME}. ` : ''}The full list is below.</span></li>`);
if (NAT.weather.delta !== 0) stood.push(`<li><b>Weather alerts ${NAT.weather.delta > 0 ? 'rose' : 'fell'} ${Math.abs(Math.round(NAT.weather.pct))}% from ${PREV_NAME}.</b><span>${n(NAT.weather.was)} in ${PREV_NAME}, ${n(NAT.weather.now)} in ${MONTH_NAME}. ${moversLine('weather')} These are alerts the feeds labeled as weather. Alerts whose text names snow, ice or chain rules on the road went from ${n(P.snowRoadCount)} to ${n(D.snowRoadCount)}.</span></li>`);
MATH.national.snowRoad = { now: D.snowRoadCount, was: P.snowRoadCount, pct: pct(D.snowRoadCount, P.snowRoadCount), definition: 'alert text names snow, ice or chain rules on the road (SNOW_ROAD in the app repo gen-road-report.mjs), same rule both months' };
const whyTotal = `${LAST_DAY} days this month against ${PREV_DAYS}. ${moversLine('total')}`;
const cardsNat = [
  numCard('Alerts MileCheck archived', NAT.total, whyTotal),
  numCard('Crash alerts', NAT.crash, moversLine('crash')),
  numCard('Closure alerts', NAT.closure, moversLine('closure')),
  numCard('Roadwork alerts', NAT.construction, moversLine('construction')),
  numCard('Weather alerts', NAT.weather, moversLine('weather')),
  card('States and provinces', n(STATES.length), `${STATES.filter((s) => !CANADA.has(s)).length} states and ${STATES.filter((s) => CANADA.has(s)).length} provinces`, `Each has its own page below. ${Object.keys(FEED_GAPS).length ? listAnd(Object.keys(FEED_GAPS).map((s) => NAMES[s])) + ' has ' + (Object.keys(FEED_GAPS).length === 1 ? 'a gap' : 'gaps') + ' in its daily copy.' : ''}`, true),
].join('');
MATH.national.cards = Object.fromEntries(['total', ...TYPES].map((t) => [t, { now: NAT[t].now, was: NAT[t].was, delta: NAT[t].delta, pct: NAT[t].pct, perDayNow: NAT[t].perDayNow, perDayWas: NAT[t].perDayWas }]));

const winterRows = STATES.filter((s) => seasonalOf(s).length).map((s) => `<tr><td>${NAMES[s]}</td><td>${seasonalOf(s).filter((e) => !e.rest).map((e) => `${esc(route(s, e.route))}${since(e) ? ` <small>(${since(e)})</small>` : ''}`).join(', ') || '<span class="muted">Rest areas only</span>'}</td></tr>`).join('');
const crashTable = `<div class="gl-scroll"><table class="gl-tbl"><thead><tr><th>State</th><th>Roads with the most crash alerts</th><th>Where they bunched</th></tr></thead><tbody>${crashRows.map((s) => { const h = D.crashHotspots[s]; const pl = [...new Set((h.places || []).map((p) => p.place).filter((p) => p && p.length <= 30 && !/\d|loop|highway|hwy/i.test(p)))].slice(0, 2); return `<tr><td><a href="/blog/${STATE_DIR}/${slug(s)}.html">${NAMES[s]}</a></td><td>${h.routes.slice(0, 3).map((r) => esc(route(s, r[0]))).join(', ')}</td><td>${pl.map(esc).join(', ') || ''}</td></tr>`; }).join('')}</tbody></table></div>`;
const MONTHS_BACK = [['november', 2026], ['october', 2026], ['september', 2026], ['august', 2026]].filter(([m, y]) => `${m}-${y}` !== KEY && existsSync(resolve(ROOT, `blog/road-report-${m}-${y}.html`)));
const earlier = `<ul class="gl-grid">${MONTHS_BACK.map(([m, y]) => `<li><a href="/blog/road-report-${m}-${y}.html">${m[0].toUpperCase() + m.slice(1)} ${y}</a></li>`).join('')}</ul>`;
const natBody = [
  `<ul class="gl-cards">${cardsNat}</ul>`,
  `<details class="method-fold"><summary>About this report and where the numbers come from</summary><div class="method-box">${methodNational}</div></details>`,
  section(`What stood out on the roads in ${MONTH_NAME}?`, '', `<ul class="gl-list">${stood.join('')}</ul>`),
  `<div class="gl-maps2">${mapFig('crash.webp', `Crash alerts, ${MONTH_NAME} ${YEAR}`, 'One dot per crash alert with a location, lower 48 and southern Canada. Dots show alerts the feeds published, not every crash, and dot density is not a crash rate.', `Map of crash alerts in the lower 48 states and southern Canada, ${MONTH_NAME} ${YEAR}`)}${mapFig('snow.webp', `Snow, ice and winter road conditions, ${MONTH_NAME} ${YEAR}`, 'One dot per alert whose text names snow, ice or chain rules on the road, lower 48 and southern Canada.', `Map of snow and ice road condition reports, ${MONTH_NAME} ${YEAR}`)}</div>`,
  section('Which highways are closed for the winter?', `Confirmed on the state feeds as of ${MONTH_NAME} ${LAST_DAY}. Rest areas closed for the season are on each state page.`, `<div class="gl-scroll"><table class="gl-tbl"><thead><tr><th>State</th><th>Closed for the season</th></tr></thead><tbody>${winterRows}</tbody></table></div><p class="gl-note" style="margin:12px 0 0">Live closures and chain rules are on the <a href="/closures/">road closure map</a> and the <a href="/chain-laws/">chain law pages</a>.</p>`),
  section('Which roads had the most crash alerts in each state?', 'This ranks roads inside each state, not states against each other.', more(`Show all ${crashRows.length} states and provinces`, crashTable)),
  section('Read your state\u2019s report', `A page for every state and province, with its own ${PREV_NAME} comparison, crash roads, winter closures and major roadwork.`, `<ul class="gl-grid">${STATES.map((s) => `<li><a href="/blog/${STATE_DIR}/${slug(s)}.html">${NAMES[s]}</a></li>`).join('')}</ul>`),
  section('Earlier reports', '', earlier),
].join('\n');
const natTitle = `MileCheck Highway Report, ${MONTH_NAME} ${YEAR}: road closures, crashes and roadwork in every state`;
const natDesc = `MileCheck Highway Report, ${MONTH_NAME} ${YEAR}: crash, closure, roadwork and weather alerts against ${PREV_NAME}, winter closures, border waits, and a report for every state and province.`;
const natUrl = `https://milecheckapp.com/blog/road-report-${KEY}.html`;
writeFileSync(resolve(ROOT, `blog/road-report-${KEY}.html`), newTab(shell({ canonical: natUrl, title: natTitle, description: natDesc, h1: `What happened on the roads in ${MONTH_NAME} ${YEAR}?`, byline: BYLINE, body: natBody, jsonld: ld(natUrl, natTitle, natDesc) })));

// ---------- state pages ----------
const lnk = (href, t) => `<a href="${href}" target="_blank" rel="noopener">${t}</a>`;
const ROADCOND = (st) => `/road-conditions/${slug(st)}/`;
const dateSpan = (p) => `${fmtDY(p.start)}${p.end ? ' to ' + fmtDY(p.end) : ''}`;
const projLine = (st, p, tag) => `<li><b>${esc(route(st, p.route))}${p.place ? ', ' + esc(p.place) : ''}${p.closure ? ' (closed)' : ''}</b><span>${esc(cut(p.headline, 200))} <em>${tag}${p.start ? `, ${dateSpan(p)}` : ''}.</em></span></li>`;
function statePage(st) {
  const name = NAMES[st], j = J[st], jp = JP[st], h = D.crashHotspots[st] || { routes: [], places: [] };
  const sc = seasonalOf(st), roads = sc.filter((e) => !e.rest), mw = (D.majorWork || {})[st] || { ongoing: [], started: [], finished: [] };
  const rows = [['Crash alerts', 'crash'], ['Closure alerts', 'closure'], ['Roadwork alerts', 'construction'], ['Weather alerts', 'weather'], ['Hazard alerts', 'hazard'], ['Other alerts', 'other'], ['All alerts', 'total']].map(([l, t]) => ({ l, t, now: j[t] || 0, was: jp[t] || 0 }));
  const st_ = { st, rows: rows.map((r) => ({ ...r, delta: r.now - r.was, pct: pct(r.now, r.was) })), coverageDays: COV[st].files, coverageDaysPrev: PCOV[st].files };
  MATH.states[st] = st_;
  const parts = rows.filter((r) => r.t !== 'total').map((r) => ({ ...r, d: r.now - r.was })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
  const tot = rows.find((r) => r.t === 'total'), big = parts[0];
  const why = tot.now === tot.was ? `${name} posted the same number of alerts as in ${PREV_NAME}.` : `${name}'s feed posted ${n(Math.abs(tot.now - tot.was))} ${tot.now > tot.was ? 'more' : 'fewer'} alerts than in ${PREV_NAME}, ${Math.abs(Math.round(pct(tot.now, tot.was)))}% ${tot.now > tot.was ? 'up' : 'down'}. ${big.d ? `${big.l.replace(' alerts', '')} alerts moved the most, ${sn(big.d)}.` : ''}`;
  st_.why = why;
  const crashTop = h.routes.length ? listAnd(h.routes.slice(0, 2).map((r) => esc(route(st, r[0])))) : 'No crash alerts in this feed';
  const wintTop = roads.length ? listAnd(roads.slice(0, 2).map((e) => esc(route(st, e.route)))) : 'None on the feed at month end';
  const work = [...mw.started, ...mw.ongoing].sort((a, b) => (b.closure ? 1 : 0) - (a.closure ? 1 : 0));
  const workTop = work.length ? esc(route(st, work[0].route)) : 'None listed';
  const strip = `<ul class="gl-cards">${card('Most crash alerts on', crashTop, '', '', true).replace('class="v"', 'class="v" style="font-size:22px;font-family:Fraunces,Georgia,serif"')}${card('Closed for the winter', wintTop, '', '', true).replace('class="v"', 'class="v" style="font-size:22px;font-family:Fraunces,Georgia,serif"')}${card('Roadwork to know about', workTop, '', '', true).replace('class="v"', 'class="v" style="font-size:22px;font-family:Fraunces,Georgia,serif"')}</ul>`;
  const tbl = `<div class="gl-scroll"><table class="gl-tbl"><thead><tr><th></th><th class="n">${MONTH_NAME}</th><th class="n">${PREV_NAME}</th><th class="n">Change</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r.l}</td><td class="n">${n(r.now)}</td><td class="n">${n(r.was)}</td><td class="n">${r.now === r.was ? 'same' : sn(r.now - r.was)}</td></tr>`).join('')}</tbody></table></div><p class="gl-note" style="margin:12px 0 0">${esc(why)} ${FEED_GAPS[st] ? esc(FEED_GAPS[st]) : ''}</p>`;
  const crashMap = mapFig(`states/${st}-crash.webp`.replace('/', '/'), `Crash alerts in ${name}, ${MONTH_NAME}`, 'One dot per alert with a location.', `Map of crash alerts in ${name}, ${MONTH_NAME} ${YEAR}`).replace(`${MAPDIR}/states/`, `${MAPDIR}/states/`);
  const crashSec = h.routes.length ? section(`Where were the crash alerts in ${name}?`, 'Roads inside this state, not a ranking against other states.', `${crashMap}<ul class="gl-list">${h.routes.slice(0, 3).map((r, i) => `<li><b>${esc(route(st, r[0]))}</b><span>${['Most', 'Second most', 'Third most'][i]} crash alerts in ${name}'s feed in ${MONTH_NAME}.</span></li>`).join('')}${(h.places || []).filter((p) => p.place && p.place.length <= 30 && !/\d|loop/i.test(p.place)).slice(0, 3).map((p) => `<li><b>${esc(p.place)} (${esc(route(st, p.route))})</b><span>named in ${p.crashes} crash alerts.</span></li>`).join('')}</ul><p class="gl-note" style="margin:10px 0 0">Live crash alerts: ${lnk(ROADCOND(st), `${name} road conditions`)}.</p>`) : section(`Were there crash alerts in ${name}?`, '', `<p>${name}'s feed did not carry crash alerts in ${MONTH_NAME}. Some feeds do not publish crashes at all. Live alerts: ${lnk(ROADCOND(st), `${name} road conditions`)}.</p>`);
  const wintSec = sc.length ? section(`Which roads in ${name} are closed for the winter?`, `On ${poss(name)} feed as of ${MONTH_NAME} ${LAST_DAY}.`, `<ul class="gl-list">${sc.map((e) => winterLine(e, st)).join('')}</ul><p class="gl-note" style="margin:10px 0 0">Live chain and winter road map: ${lnk('/road-conditions/', 'road conditions')}.</p>`) : '';
  const wk = (list, tag, k) => list.slice(0, k).map((p) => projLine(st, p, tag)).join('');
  const workHtml = [wk(mw.started, 'Started', 4), wk(mw.finished.slice().sort((a, b) => (b.end || '').localeCompare(a.end || '')), 'Ended', 4), wk(mw.ongoing.slice().sort((a, b) => (b.closure ? 1 : 0) - (a.closure ? 1 : 0) || b.projectDays - a.projectDays), 'Still posted', 4)].join('');
  const workSec = workHtml ? section(`What major roadwork is going on in ${name}?`, `Projects of a month or longer on ${poss(name)} feed, with the dates the agency posted. Short lane closures are left out.`, `<ul class="gl-list">${workHtml}</ul>`) : '';
  const method = `<details class="method-fold"><summary>Where these numbers come from</summary><div class="method-box">These are unique alerts published by ${esc(dotOf(st))}${CANADA.has(st) ? '' : ' (DOT)'} road feed, from a daily copy taken ${WINDOW}. Each alert is counted once. An alert posted and removed between two daily copies is not counted. Feeds publish different kinds of records, so these figures describe what this feed showed, not every event on the road, and ${name} is compared only with itself in ${PREV_NAME}. Border waits are from U.S. Customs and Border Protection.</div></details>`;
  const nav = `<p class="gl-note">Part of the ${lnk(`/blog/road-report-${KEY}.html`, `national ${MONTH_NAME} report`)}. ${PREV_NAME} for ${name}: ${lnk(`/blog/highway-report-${PKEY}-states/${slug(st)}.html`, `${PREV_NAME} report`)}.</p>`;
  const body = [strip, nav, section(`How did ${MONTH_NAME} compare with ${PREV_NAME} in ${name}?`, 'Counts are alerts the feed published. They are not a count of incidents on the road.', tbl), crashSec, wintSec, workSec, method].join('\n');
  const title = `MileCheck Highway Report: ${name}, ${MONTH_NAME} ${YEAR}`;
  const desc = `${name} in ${MONTH_NAME} ${YEAR}: roads with the most crash alerts, highways closed for the winter, major roadwork and how alerts compare with ${PREV_NAME}.`;
  const url = `https://milecheckapp.com/blog/${STATE_DIR}/${slug(st)}.html`;
  writeFileSync(resolve(OUT, `${slug(st)}.html`), newTab(shell({ canonical: url, title, description: desc, h1: `What happened on ${poss(name)} roads in ${MONTH_NAME} ${YEAR}?`, byline: BYLINE, body, jsonld: ld(url, title, desc) })));
}
for (const st of STATES) statePage(st);
// folder index
{ const url = `https://milecheckapp.com/blog/${STATE_DIR}/index.html`, title = `MileCheck Highway Report, ${MONTH_NAME} ${YEAR}: every state and province`, desc = `Pick your state or province for the ${MONTH_NAME} ${YEAR} MileCheck Highway Report.`;
  writeFileSync(resolve(OUT, 'index.html'), newTab(shell({ canonical: url, title, description: desc, h1: `Which state's ${MONTH_NAME} report do you want?`, byline: BYLINE, body: section('Every state and province', '', `<ul class="gl-grid">${STATES.map((s) => `<li><a href="/blog/${STATE_DIR}/${slug(s)}.html">${NAMES[s]}</a></li>`).join('')}</ul>`), jsonld: ld(url, title, desc) }))); }
writeFileSync(resolve(ROOT, `data/road-report-${KEY}-math.json`), JSON.stringify(MATH, null, 1));
console.log(`wrote national + ${STATES.length} state pages, ${checks.length} checks passed`);

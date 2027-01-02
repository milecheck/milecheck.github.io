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
const KIND = { BUS: 'Business Loop', BUSINESS: 'Business Loop', ALT: 'Alternate', ALTERNATE: 'Alternate', SPUR: 'Spur', CONN: 'Connector', CONNECTOR: 'Connector', LOOP: 'Loop', TRK: 'Truck Route', TRUCK: 'Truck Route', BYP: 'Bypass', BYPASS: 'Bypass' };
// "I-90 BUS" is the business loop: it runs through a town, off the main interstate. Readers should never see the raw label.
function labelRoad(r) {
  const m = String(r).match(/^((?:I|US|SR|[A-Z]{2})-\d+[A-Z]?)\s+(BUS|BUSINESS|ALT|ALTERNATE|SPUR|CONN|CONNECTOR|LOOP|TRK|TRUCK|BYP|BYPASS)\.?$/i);
  return m ? `${KIND[m[2].toUpperCase()]} ${m[1]}` : r;
}
function route(st, r) { return labelRoad(route0(st, r)); }
function route0(st, r) {
  r = String(r || ''); const ca = r.match(/^(?:BC|AB|MB)-(\d+[A-Z]?)$/); if (ca) return `Highway ${ca[1]}`;
  const m = r.match(/^SR\s*-?\s*(\d+[A-Z]?)$/i);
  if (m && st === 'WA') return WA_I.has(m[1]) ? `I-${m[1]}` : WA_US.has(m[1]) ? `US-${m[1]}` : `SR-${m[1]}`;
  if (m && st === 'CA') return `Highway ${m[1]}`;
  const cb = r.match(/^CA-(\d+[A-Z]?)$/); if (cb) return `Highway ${cb[1]}`;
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
const mapFig = (f, cap, note, alt, chips = [], kind = 'crash') => (mapFile(f) ? `<figure class="gl gl-map"><div class="gl-mapwrap"><img src="${MAPDIR}/${f}" alt="${esc(alt)}" width="1200" height="760" loading="lazy" decoding="async"><div class="gl-chips"><span class="gl-chip"><i class="dot ${kind}"></i>${kind === 'snow' ? 'Snow and ice alert' : 'Crash alert'}</span>${chips.map((c) => `<span class="gl-chip">${esc(c)}</span>`).join('')}</div></div><figcaption>${esc(cap)}<small>${esc(note)} ${esc(CREDIT)}</small></figcaption></figure>` : '');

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
      <h2>Get the monthly Highway Report</h2>
      <p class="mc-sub">The month’s road stories, closures and crash numbers from the state road feeds, once a month in your inbox.${canonical.endsWith(`/blog/road-report-${KEY}.html`) ? '' : ` <a href="/blog/road-report-${KEY}.html">See the ${MONTH_NAME} report</a>.`} No spam.</p>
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
const methodNational = `Counts are unique alerts published by ${METHOD_SCOPE}, from a daily copy taken ${WINDOW}. Each alert is counted once, and alerts posted and removed between two daily copies are not counted, so these figures show what MileCheck captured in its daily copies, not every event on the road. Feeds publish different kinds of records and in very different volumes, so a state is compared only with its own ${PREV_NAME}, never with another state. Against ${PREV_NAME} means the same counting rule on the same feeds (${LAST_DAY} days this month, ${PREV_DAYS} last month). Border waits are from U.S. Customs and Border Protection, saved every hour, and readings over five hours were treated as feed errors.${Object.values(FEED_GAPS).length ? ' ' + Object.values(FEED_GAPS).join(' ') : ''}`;

// ---------- national page: the month as road news, with MileCheck's own numbers beside it ----------
// Each story is from a named source (news reports or the agency). The "data" line is from MileCheck's archive of the
// state feeds and is kept apart from the reporting. Nothing here is a percent change or a total of alerts.
const SRC = {
  fox5: ['Fox 5 Vegas, Dec. 15', 'https://www.fox5vegas.com/2026/12/15/i-80-traffic-moves-through-carlin-area-hours-of-service-waiver-ends/'],
  ksnv: ['KSNV News 3 Las Vegas, Dec. 16', 'https://news3lv.com/news/local/police-confirm-carlin-tunnel-crash-involved-16-vehicles-sparking-multiple-explosions-i80-interstate-80-elko-county-eureka-county-nevada-state-police-highway-patrol-troopers-carlin-police-department-nevada-department-of-transportation-state-of-emergency'],
  iaD22: ['Iowa DOT, Dec. 22', 'https://iowadot.gov/news/2026-12-22/iowa-dot-closing-portions-i-35-and-i-80-advance-winter-storm'],
  iaD23: ['Iowa DOT, Dec. 23', 'https://iowadot.gov/news/2026-12-23/iowa-dot-reopening-i-80-8pm-following-blizzard-i-35-remain-closed-overnight'],
  iaD24: ['Iowa DOT, Dec. 24', 'https://iowadot.gov/news/2026-12-24/iowa-dot-reopening-i-35-following-blizzard'],
  mbCtv: ['CTV News Winnipeg, Dec. 19', 'https://www.ctvnews.ca/winnipeg/article/shell-river-bridge-reopened-following-summer-rainfall-closure/'],
  mbCbc: ['CBC Manitoba', 'https://www.cbc.ca/news/canada/manitoba/highway-83-bridge-reopens-heavy-rain-9.7468359'],
  stn: ['South Tahoe Now, Dec. 31', 'https://southtahoenow.com/12/31/2026/us50-reopens-over-echo-summit'],
  akp: ['Alaska Public Media, Dec. 23', 'https://alaskapublic.org/news/environment/2026-12-23/seward-highway-reopens-after-storm-closure'],
  gnAb: ['Global News, Dec. 21', 'https://globalnews.ca/news/12201808/alberta-snowfall-qeii-tow-ban-december-21/'],
  wowt: ['WOWT, Dec. 23', 'https://wowt.com/2026/12/23/i-80-i-35-closed-iowa-winter-storm-makes-travel-dangerous/'],
  ap: ['Associated Press via KUOW, Dec. 24', 'https://www.kuow.org/npr-news/2026-12-23/snow-and-heavy-rains-are-making-a-mess-of-christmas-holiday-travel'],
  ak: ["Alaska's News Source, Dec. 23", 'https://www.alaskasnewssource.com/2026/12/23/part-seward-highway-closed-due-heavy-snow/'],
  ctv: ['CTV News Vancouver, Dec. 24', 'https://www.ctvnews.ca/vancouver/article/heavy-snowfall-hampers-travel-on-major-bc-highways-on-christmas-eve/'],
  nye: ['MileCheck New Year\u2019s Eve page, Dec. 30 (Caltrans, National Weather Service)', '/blog/new-years-eve-2026.html'],
};
const rankOf = (st, t) => 1 + STATES.filter((s) => (J[s][t] || 0) > (J[st][t] || 0)).length;
const ord = (k) => { const v = k % 100; return k + (['th', 'st', 'nd', 'rd'][(v - 20) % 10] || ['th', 'st', 'nd', 'rd'][v] || 'th'); };
const rankTxt = (st, t) => { const v = J[st][t] || 0, tied = STATES.filter((x) => x !== st && (J[x][t] || 0) === v).length; return ord(rankOf(st, t)) + (tied ? ' (tied)' : ''); };
const mergeRoutes = (st, rs) => { const m = new Map(); for (const [r, c] of rs) { const k = route(st, r); m.set(k, (m.get(k) || 0) + c); } return [...m].sort((a, b) => b[1] - a[1]); };
const PLACE_FIX = { 'South Sac': 'South Sacramento' };
const placeOk = (pl) => pl && !/[@\d&;]|\bBdy\b/i.test(pl) && pl.length > 2;
// Carlin: crash about 10:47 a.m. Fri. Dec. 11, traffic moving both ways again by 5:40 p.m. Sat. Dec. 12 (Fox 5 Vegas). Both Pacific time.
const carlinMin = (24 * 60 + 17 * 60 + 40) - (10 * 60 + 47);
check('Carlin Tunnel: crash to traffic moving is 30 hours 53 minutes', carlinMin === 30 * 60 + 53, carlinMin);
const carlinHrs = `about ${Math.round(carlinMin / 60)} hours`;
const STORIES = [
  { id: 'carlin', st: ['NV'], date: 'Dec. 11 to 12', place: 'I-80, Carlin Tunnels, Nevada', head: 'Traffic was moving on I-80 again about 31 hours after a crash and fire in the Carlin Tunnels',
    what: `At about 10:47 a.m. on Friday, Dec. 11, a crash and fire in the Carlin Tunnels involved 16 vehicles, including fuel and propane tankers, according to Nevada State Police. Nine people had minor injuries and none died. I-80 closed in both directions between Elko and Battle Mountain, and drivers were sent on long detours. Traffic was moving both ways again by 5:40 p.m. Saturday, Dec. 12, which is ${carlinHrs} after the crash. The governor declared a state of emergency because of the tunnel damage. As of Dec. 15 and 16, eastbound traffic used its tunnel and westbound traffic used the three-mile Carlin Canyon bypass while the westbound tunnel was repaired. The governor ended a trucker hours waiver for the detour routes on Dec. 14.`,
    meaning: 'Nevada State Police have not given a cause in the reports we found.', src: ['fox5', 'ksnv'], howLong: `${carlinHrs} (crash to traffic moving; the westbound tunnel stayed closed)`, why: 'Multi-vehicle crash and fire', when: 'Dec. 11, about 10:47 a.m., to Dec. 12, 5:40 p.m.',
    table: ['I-80 near the Carlin Tunnels, NV', 'Dec. 11, about 10:47 a.m.', `${carlinHrs} until traffic was moving both ways (the westbound tunnel stayed closed)`, 'Multi-vehicle crash and fire', ['fox5']] },
  { id: 'border', st: ['TX', 'CA'], date: 'Dec. 13 and 20', place: 'Eagle Pass, Texas, and Tecate, California', head: 'Two border crossings reported waits of five hours',
    what: `The longest waits MileCheck recorded at a US border crossing in December were 5 hours, at Eagle Pass Bridge II in Texas on Dec. 13 and at Tecate in California on Dec. 20. San Ysidro, California, had the highest average wait of any crossing, 1 hour 32 minutes across its hourly readings.`, meaning: '', src: [], data: 'This one is MileCheck data only. It comes from hourly border wait readings, no news source.' },
  { id: 'mb', st: ['MB'], date: 'Dec. 18 and 19', place: 'Highway 83, Shell River bridge near Inglis, Manitoba', head: 'The Highway 83 bridge near Inglis, Manitoba, reopened after a six-month flood closure',
    what: 'The Highway 83 bridge over the Shell River near Inglis had been closed since June 11, after heavy rain damaged the riverbank and the bridge foundation. The province announced the reopening on Dec. 18, and CTV Winnipeg reported it on Dec. 19. Reports say crews rebuilt the damaged sections. Traffic had used Road 482 and Highway 5 through Roblin.', meaning: 'This is a reopening, not a new December closure.', src: ['mbCtv', 'mbCbc'], howLong: 'About six months', why: 'Heavy rain damaged the bridge', when: 'Closed June 11, reopened mid-December',
    table: ['Highway 83, Shell River bridge near Inglis, MB', 'June 11 (closed); reopening announced Dec. 18', 'About six months', 'Flood damage', ['mbCtv', 'mbCbc']] },
  { id: 'ab', st: ['AB'], date: 'Dec. 21', place: 'Highway 2, Leduc to Calgary, Alberta', head: 'A snowstorm shut Highway 2 near Airdrie, Alberta',
    what: 'Heavy snow started Sunday evening and was worst by Monday morning, Dec. 21. At 2 p.m. Alberta RCMP put a tow ban on Highway 2 from Leduc to Calgary, after several collisions around Blackfalds, and said the road was not passable. A provincial legislator posted that Highway 2 was closed in both directions between Highways 72 and 567 near Airdrie. Environment Canada expected 20 to 30 cm around Red Deer and Calgary and 40 to 60 cm west of Lethbridge.', meaning: 'Reopening times were not in the report.', src: ['gnAb'], howLong: 'Not reported', why: 'Snow, blowing snow and collisions', when: 'Dec. 21',
    table: ['Highway 2, near Airdrie, AB', 'Dec. 21', 'Not reported', 'Snow, blowing snow and collisions', ['gnAb']] },
  { id: 'iowa', st: ['IA', 'MN'], date: 'Dec. 22 to 24', place: 'I-80 and I-35, Iowa', head: 'Iowa closed I-80 from Council Bluffs to West Des Moines and I-35 north of Ames for a Christmas blizzard',
    what: 'Iowa DOT closed I-80 in both directions from Council Bluffs (mile 8) to West Des Moines (mile 121), about 113 miles, at about 9 p.m. Tuesday, Dec. 22. I-880 closed at the same time. I-35 from Ames (mile 111) to the Minnesota line and the US-18 freeway from I-35 to US-65 closed at about 10 p.m. The DOT closed the roads ahead of the storm to prevent crashes. I-80 and I-880 reopened at about 8 p.m. Wednesday. I-35 stayed closed overnight and the DOT said it should open around 10 a.m. Thursday, Dec. 24. The Associated Press reported hundreds of crashes and nearly 500 calls to the Iowa State Patrol.', meaning: 'That is about 23 hours for I-80 and about 36 hours for I-35, by the DOT\u2019s stated times.', src: ['iaD22', 'iaD23', 'iaD24', 'ap'], howLong: 'I-80 about 23 hours, I-35 about 36 hours', why: 'Blizzard, blowing and drifting snow', when: 'Dec. 22 to 24',
    table: [['I-80, Council Bluffs to West Des Moines, IA', 'Dec. 22, about 9 p.m.', 'About 23 hours, based on the announced reopening time (about 8 p.m. Dec. 23)', 'Blizzard', ['iaD22', 'iaD23']], ['I-880, Council Bluffs area, IA', 'Dec. 22, about 9 p.m.', 'About 23 hours (reopened with I-80)', 'Blizzard', ['iaD22', 'iaD23']], ['I-35, Ames to the Minnesota line, IA', 'Dec. 22, about 10 p.m.', 'About 36 hours, based on the announced reopening time (about 10 a.m. Dec. 24)', 'Blizzard', ['iaD22', 'iaD24']], ['US-18 freeway, I-35 to US-65, IA', 'Dec. 22, about 10 p.m.', 'About 36 hours, based on the announced reopening time (about 10 a.m. Dec. 24)', 'Blizzard', ['iaD22', 'iaD24']]] },
  { id: 'alaska', st: ['AK'], date: 'Dec. 23 to 24', place: 'Seward, Hope and Richardson Highways, Alaska', head: 'Heavy snow closed three Alaska highways on Dec. 23',
    what: 'Alaska DOT&PF closed the Seward Highway from mile 37 to mile 75, near Tern Lake Junction. It was closed for about five hours and partially reopened around 4 p.m. with one lane each way. The Hope Highway was closed from mile 1 to 16 and reopened around 9 p.m. The Richardson Highway over Thompson Pass was closed in a 34-mile stretch, which cut off Valdez, and it reopened Thursday, Dec. 24, at a time the report does not give. The Haines Highway also closed for an avalanche and reopened at 3:30 p.m. on Dec. 23.', meaning: '', src: ['ak', 'akp'], howLong: 'Seward about 5 hours, Hope about 9 p.m. reopening', why: 'Heavy snow and low visibility', when: 'Dec. 23 to 24',
    table: [['Seward Highway, AK, mile 37 to 75', 'Dec. 23', 'About 5 hours', 'Heavy snow', ['ak', 'akp']], ['Hope Highway, AK', 'Dec. 23', 'Reopened about 9 p.m.; start not reported', 'Weather', ['akp']], ['Richardson Highway, Thompson Pass, AK', 'Dec. 23', 'Overnight, reopened Dec. 24 (time not reported)', 'Hazardous conditions', ['akp']], ['Haines Highway, AK', 'Dec. 23', 'Reopened 3:30 p.m.; start not reported', 'Avalanche', ['akp']]] },
  { id: 'ne', st: ['NY', 'NJ'], date: 'Dec. 24', place: 'New York and the Northeast', head: 'Wind closed the Verrazano Bridge upper level on Christmas Eve',
    what: 'The upper level of the Verrazano-Narrows Bridge closed because of wind on Thursday, Dec. 24, and a roadway through Central Park flooded. The Associated Press said more than 260,000 customers had no power that morning, led by New Jersey, New York, Michigan, Connecticut and Washington. Rain of up to 4 inches and gusts to 50 mph were forecast for New York City, with a travel advisory through Friday.', meaning: '', src: ['ap'], howLong: 'Not reported', why: 'Wind', when: 'Dec. 24',
    table: ['Verrazano-Narrows Bridge, upper level, NY', 'Dec. 24', 'Not reported', 'High wind', ['ap']] },
  { id: 'bc', st: ['BC'], date: 'Dec. 24', place: 'British Columbia coast', head: 'A storm surge brought a coastal flooding statement and road worries to Squamish, B.C.',
    what: 'CTV News Vancouver reported a coastal flooding statement on Dec. 24 because of a storm surge, with flooding concerns and dangerous road conditions in Squamish. The short report did not name any closed highway.', meaning: '', src: ['ctv'] },
  { id: 'sierra', st: ['CA', 'NV'], date: 'Dec. 30 to Jan. 2', place: 'I-80 and US-50, Sierra Nevada, California', head: 'A blizzard warning covered I-80 and US-50 over the Sierra for New Year\u2019s Eve',
    what: 'At 11:33 a.m. Pacific on Wednesday, Dec. 30, Caltrans listed US-50 closed from Pollock Pines to Meyers because of snow, and I-80 open over Donner Summit with chains required. The National Weather Service warned of 2 to 5 feet of snow between 5,000 and 7,000 feet and gusts of 70 to 80 mph, with the warning running until 4 a.m. Saturday, Jan. 2. On Dec. 31, South Tahoe Now reported that Caltrans had tried to reopen US-50 over Echo Summit earlier and that it reopened at 6:30 p.m. with chains required from Sand Flat to Meyers. Its 11 p.m. update had I-80 reopened with chain restrictions from the Nevada line to Colfax.', meaning: 'Our New Year\u2019s Eve page has the full road-by-road forecast. The reports do not give start times for the Dec. 31 closures.', src: ['nye', 'stn'], howLong: 'US-50 closed Dec. 30 and 31, reopened 6:30 p.m. Dec. 31', why: 'Blizzard, snow', when: 'Dec. 30 to 31',
    table: [['US-50, Pollock Pines to Meyers, CA', 'Dec. 30 (listed closed at 11:33 a.m.)', 'Reopened 6:30 p.m. Dec. 31 after a daylong closure and earlier attempts to reopen (times not reported)', 'Snow', ['nye', 'stn']], ['I-80, Colfax to the Nevada line, CA', 'Dec. 31 (start not reported)', 'Reopened with chain restrictions by 11 p.m.', 'Snow', ['stn']]] },
];
// our data, tied to each story's state (state-level counts from the archive of each feed, Dec. 1 to 31)
const dataLine = (s) => `${NAMES[s]} ranks ${ord(rankOf(s, 'closure'))} of ${STATES.length} states and provinces for closure alerts in ${MONTH_NAME}.`;
const STORY_DATA = {
  carlin: 'MileCheck keeps one copy of each state feed a day, so it cannot time this closure to the hour. The closing and reopening times above are from the reports.',
  ab: 'MileCheck keeps one copy of 511 Alberta\u2019s feed a day, so it cannot time this closure. The times above are from the news report.',
  iowa: `The closing and reopening times above are from Iowa DOT. MileCheck keeps one copy of the feed a day and cannot time closures to the hour. The AP reported hundreds of crashes, while MileCheck\u2019s daily copies captured ${J.IA.crash} crash alerts, so the archive is not a full record of crashes.`,
  alaska: 'The closing and reopening times above are from the news reports. MileCheck keeps one copy of the feed a day and cannot time closures to the hour.',
  ne: dataLine('NY'),
  sierra: dataLine('CA') + ' That is the highest of any state.',
};
check('California has the most closure alerts of any state', rankOf('CA', 'closure') === 1);
MATH.stories = STORIES.map((s) => ({ id: s.id, date: s.date, place: s.place, sources: s.src.map((k) => SRC[k][1]), data: STORY_DATA[s.id] || null }));
const srcLinks = (keys) => keys.map((k) => `<a href="${SRC[k][1]}">${esc(SRC[k][0])}</a>`).join(', ');
const storyCard = (s) => `<article class="gl gl-story" id="${s.id}"><p class="gl-date">${esc(s.date)} <span>${esc(s.place)}</span></p><h3>${esc(s.head)}</h3><p>${esc(s.what)}</p>${s.meaning ? `<p class="gl-m">${esc(s.meaning)}</p>` : ''}${s.src.length ? `<p class="gl-src"><b>${s.id === 'sierra' ? 'Sources.' : 'From news reports.'}</b> ${srcLinks(s.src)}.</p>` : ''}${STORY_DATA[s.id] ? `<p class="gl-src gl-ours"><b>From MileCheck\u2019s archive.</b> ${esc(typeof st === 'string' && s.id === 'sierra' ? dataLine(st) : STORY_DATA[s.id])}</p>` : (s.data ? `<p class="gl-src gl-ours"><b>From MileCheck\u2019s archive.</b> ${esc(s.data)}</p>` : '')}</article>`;
// ---- top crash states: what each feed published, with the road that had the most ----
check('Top three crash states are Alabama, Florida and Virginia', ['AL','FL','VA'].every((x) => STATES.slice().sort((a, b) => J[b].crash - J[a].crash).slice(0, 3).includes(x)));
const crashRank = STATES.slice().sort((a, b) => (J[b].crash - J[a].crash) || a.localeCompare(b)).slice(0, 7);
const rankRows = crashRank.map((s, i) => { const h = D.crashHotspots[s] || { routes: [] }; const r0 = h.routes[0]; check(`${s}: the top crash road count is at most the state's crash count`, !r0 || r0[1] <= J[s].crash); return { s, i: i + 1, crash: J[s].crash, road: r0 ? route(s, r0[0]) : null, roadN: r0 ? r0[1] : 0, h }; });
MATH.national.topCrashStates = rankRows.map((r) => ({ state: r.s, crashAlerts: r.crash, topRoad: r.road, topRoadAlerts: r.roadN }));
const rankHtml = `<ol class="gl-rank">${rankRows.map((r) => `<li class="gl gl-r"><span class="no">${r.i}</span><span class="nm"><a href="/blog/${STATE_DIR}/${slug(r.s)}.html">${NAMES[r.s]}</a>${r.road ? `<small>Most on ${esc(r.road)}, ${n(r.roadN)} alerts</small>` : ''}</span><span class="ct">${n(r.crash)}<small>crash alerts</small></span></li>`).join('')}</ol>`;
const closeRows = STORIES.filter((s) => s.table).flatMap((s) => (Array.isArray(s.table[0]) ? s.table : [s.table])).map((t) => `<tr><td>${esc(t[0])}</td><td>${esc(t[1])}</td><td>${esc(t[2])}</td><td>${esc(t[3])}</td><td>${srcLinks(t[4])}</td></tr>`).join('');
const closeTable = `<div class="gl-scroll"><table class="gl-tbl"><thead><tr><th>Road</th><th>When it closed</th><th>How long</th><th>Why</th><th>Source</th></tr></thead><tbody>${closeRows}</tbody></table></div><p class="gl-note" style="margin:10px 0 0">Closing and reopening times are from the agencies and news reports. MileCheck keeps one copy of each state feed a day, so it cannot time a closure to the hour. Where a report did not give a time, the table says so.</p>`;
const MONTHS_BACK = [['november', 2026], ['october', 2026], ['september', 2026], ['august', 2026]].filter(([m, y]) => `${m}-${y}` !== KEY && existsSync(resolve(ROOT, `blog/road-report-${m}-${y}.html`)));
const earlier = `<ul class="gl-grid">${MONTHS_BACK.map(([m, y]) => `<li><a href="/blog/road-report-${m}-${y}.html">${m[0].toUpperCase() + m.slice(1)} ${y}</a></li>`).join('')}</ul>`;
const lede = `<p class="gl-lede">A Christmas-week blizzard closed I-80 from Council Bluffs to West Des Moines for about 23 hours. A crash and fire in the Carlin Tunnels in Nevada closed I-80 in both directions for about 31 hours, and the westbound tunnel stayed closed after that. Snow closed three highways in Alaska, and a storm hit the Sierra as the year ended. Alabama, Florida and Virginia had the most crash alerts in MileCheck\u2019s archive. These are the road stories of ${MONTH_NAME}, with what MileCheck\u2019s archive of the state road feeds shows next to them.</p>`;
const natBody = [
  lede,
  `<details class="method-fold"><summary>About this report and where the numbers come from</summary><div class="method-box">${methodNational}</div></details>`,
  section(`What were the biggest road stories of ${MONTH_NAME}?`, 'In order by date. Each one says what came from news reports and what came from MileCheck\u2019s archive.', `<div class="gl-stories">${STORIES.map(storyCard).join('')}</div>`),
  section(`Which major road closures affected drivers in ${MONTH_NAME}?`, 'From the stories above, with how long each lasted and why. The Manitoba bridge is a reopening of a closure that began in June.', closeTable),
  section(`Which seven states had the most crash alerts in ${MONTH_NAME}?`, 'Crash alerts each state\u2019s feed published. States report crashes differently, so this is not a ranking of which roads are safest.', rankHtml + mapFig('crash.webp', `Crash alerts, ${MONTH_NAME} ${YEAR}`, 'One dot per crash alert with a location, lower 48 and southern Canada. Dot density is not a crash rate.', `Map of crash alerts across the lower 48 states and southern Canada in ${MONTH_NAME} ${YEAR}`, [`${n(D.mapPoints.crash.filter((p) => !['AK', 'HI'].includes(p[2])).length)} crash alerts with a location`])),
  section('Where did snow and ice show up on the roads?', 'Alerts whose text names snow, ice or chain rules on the road.', mapFig('snow.webp', `Snow, ice and winter road conditions, ${MONTH_NAME} ${YEAR}`, 'One dot per alert whose text names snow, ice or chain rules on the road, lower 48 and southern Canada.', `Map of snow and ice road alerts in ${MONTH_NAME} ${YEAR}`, [`${n(D.snowRoadCount)} snow and ice alerts`], 'snow')),
  section('Read your state\u2019s December', `A page for every state and province with its crash roads, its closures and any big story from above.`, `<ul class="gl-grid">${STATES.map((s) => `<li><a href="/blog/${STATE_DIR}/${slug(s)}.html">${NAMES[s]}</a></li>`).join('')}</ul>`),
  section('Earlier reports', '', earlier),
].join('\n');
MATH.national.snowRoad = { now: D.snowRoadCount, definition: 'alert text names snow, ice or chain rules on the road (SNOW_ROAD in the app repo gen-road-report.mjs)' };
const natTitle = `MileCheck Highway Report, ${MONTH_NAME} ${YEAR}: the road stories of the month`;
const natDesc = `The biggest road stories of ${MONTH_NAME} ${YEAR}: the Carlin Tunnel fire on I-80, the Iowa blizzard, Alaska closures, the seven states with the most crash alerts, and a page for every state and province.`;
const natUrl = `https://milecheckapp.com/blog/road-report-${KEY}.html`;
writeFileSync(resolve(ROOT, `blog/road-report-${KEY}.html`), newTab(shell({ canonical: natUrl, title: natTitle, description: natDesc, h1: `What happened on the roads in ${MONTH_NAME} ${YEAR}?`, byline: BYLINE, body: natBody, jsonld: ld(natUrl, natTitle, natDesc) })));

// ---------- state pages ----------
const lnk = (href, t) => `<a href="${href}" target="_blank" rel="noopener">${t}</a>`;
const ROADCOND = (st) => `/road-conditions/${slug(st)}/`;
const dateSpan = (p) => `${fmtDY(p.start)}${p.end ? ' to ' + fmtDY(p.end) : ''}`;
const projLine = (st, p, tag) => `<li><b>${esc(route(st, p.route))}${p.place ? ', ' + esc(p.place) : ''}${p.closure ? ' (closed)' : ''}</b><span>${esc(cut(p.headline, 200))} <em>${tag}${p.start ? `, ${dateSpan(p)}` : ''}.</em></span></li>`;
function statePage(st) {
  const name = NAMES[st], j = J[st], h = D.crashHotspots[st] || { routes: [], places: [] };
  const sc = seasonalOf(st), roads = sc.filter((e) => !e.rest);
  const crashRk = rankOf(st, 'crash'), closeRk = rankOf(st, 'closure');
  const ownStories = STORIES.filter((s) => s.st.includes(st)).sort((a, b) => (b.table ? 1 : 0) - (a.table ? 1 : 0));
  const mr = mergeRoutes(st, h.routes);
  MATH.states[st] = { st, crash: j.crash, crashRank: crashRk, closure: j.closure, closureRank: closeRk, stories: ownStories.map((s) => s.id), coverageDays: COV[st].files };
  const ofN = STATES.length;
  const items = [];
  items.push(`<li><b>${n(j.crash)} crash ${plural(j.crash, 'alert', 'alerts')}, ${rankTxt(st, 'crash')} most of ${ofN} states and provinces.</b><span>${mr.length ? `${listAnd(mr.slice(0, 3).map((r) => `${esc(r[0])} (${n(r[1])})`))} had the most.` : `${esc(name)}'s feed published no crash alerts with a road name.`} These are crash alerts the feed published, not every crash.</span></li>`);
  items.push(`<li><b>${esc(name)} ranked ${rankTxt(st, 'closure')} of ${ofN} for closure alerts.</b><span>Counted from ${poss(name)} feed in ${MONTH_NAME}, for any reason.</span></li>`);
  const story = ownStories.length ? section(`What was the big road story in ${name} in ${MONTH_NAME}?`, `From news reports, with the source. MileCheck\u2019s own numbers for ${CANADA.has(st) ? 'the province' : 'the state'} are above and below.`, `<div class="gl-stories">${ownStories.map((s) => `<article class="gl gl-story"><p class="gl-date">${esc(s.date)} <span>${esc(s.place)}</span></p><h3>${esc(s.head)}</h3><p>${esc(s.what)}</p>${s.meaning ? `<p class="gl-m">${esc(s.meaning)}</p>` : ''}${s.src.length ? `<p class="gl-src"><b>${s.id === 'sierra' ? 'Sources.' : 'From news reports.'}</b> ${srcLinks(s.src)}.</p>` : ''}${STORY_DATA[s.id] ? `<p class="gl-src gl-ours"><b>From MileCheck\u2019s archive.</b> ${esc(typeof st === 'string' && s.id === 'sierra' ? dataLine(st) : STORY_DATA[s.id])}</p>` : (s.data ? `<p class="gl-src gl-ours"><b>From MileCheck\u2019s archive.</b> ${esc(s.data)}</p>` : '')}</article>`).join('')}</div><p class="gl-note" style="margin:12px 0 0"><a href="/blog/road-report-${KEY}.html#${ownStories[0].id}">All the ${MONTH_NAME} stories are on the national report.</a></p>`) : '';
  const nPts = (D.mapPoints.crash || []).filter((p) => p[2] === st).length;
  const crashMap = mapFig(`states/${st}-crash.webp`, `Crash alerts in ${name}, ${MONTH_NAME}`, 'One dot per crash alert with a location, zoomed to where they are.', `Map of crash alerts in ${name}, ${MONTH_NAME} ${YEAR}`, [`${n(nPts)} crash ${plural(nPts, 'alert', 'alerts')} with a location`]);
  const crashSec = mr.length ? section(`Where were the crash alerts in ${name}?`, (CANADA.has(st) ? `Roads within ${name}, not a ranking against other states and provinces.` : 'Roads inside this state, not a ranking against other states.'), `${crashMap}<ul class="gl-list">${mr.slice(0, 3).map((r, i) => { const rk = 1 + mr.filter((x) => x[1] > r[1]).length, tied = mr.filter((x) => x[1] === r[1]).length > 1; return `<li><b>${esc(r[0])}</b><span>${tied ? 'Tied for ' + ['most', 'second most', 'third most'][rk - 1] : ['Most', 'Second most', 'Third most'][rk - 1]} crash alerts in ${poss(name)} feed in ${MONTH_NAME}, ${n(r[1])}.</span></li>`; }).join('')}</ul>${h.places.filter((p) => placeOk(p.place) && !/highway|interstate/i.test(p.place)).length ? `<p class="gl-note" style="margin:10px 0 0">Most in one spot: ${listAnd(h.places.filter((p) => placeOk(p.place) && !/highway|interstate/i.test(p.place)).slice(0, 3).map((p) => `${esc(route(st, p.route))} at ${esc(PLACE_FIX[p.place] || cut(p.place, 60))} (${n(p.crashes)})`))}.</p>` : ''}`) : '';
  const wintSec = sc.length ? section(`Which roads in ${name} are closed for the season?`, `On ${poss(name)} feed as of ${MONTH_NAME} ${LAST_DAY}.`, `<ul class="gl-list">${sc.map((e) => winterLine(e, st)).join('')}</ul><p class="gl-note" style="margin:10px 0 0">Live closures and chain rules are on the ${lnk(ROADCOND(st), `${esc(name)} road conditions page`)}.</p>`) : '';
  const feedNote = FEED_GAPS[st] ? ` ${esc(FEED_GAPS[st])}` : '';
  const provNote = CANADA.has(st) ? ` ${esc(name)} is a Canadian province. Its alerts come from ${esc(DOT_NAME[st])} and use kilometre markers.${st === 'AB' || st === 'MB' ? ` MileCheck\u2019s daily copies captured ${n(J[st].crash)} crash ${plural(J[st].crash, 'alert', 'alerts')} from the feed in ${MONTH_NAME}.` : ''}` : '';
  const method = `<details class="method-fold"><summary>Where these numbers come from</summary><div class="method-box">These are unique alerts published by ${esc(dotOf(st))}${CANADA.has(st) ? '' : ' (DOT)'} road feed, from a daily copy taken ${WINDOW}. Each alert is counted once, and alerts posted and removed between two daily copies are not counted. Counts show what MileCheck captured in its daily copies, not every event on the road. Rankings compare the ${ofN} feeds MileCheck archives, which report crashes and closures in different ways.${CANADA.has(st) ? '' : ' Road names such as Business Loop, Alternate and Spur routes run through or around a town, off the main highway.'}${feedNote}${provNote}</div></details>`;
  const noStory = ownStories.length ? '' : `<p class="gl-note">No single big road story for ${esc(name)} is in this report. What follows is what MileCheck\u2019s archive shows.</p>`;
  const nav = `${noStory}<p class="gl-note">Part of the ${lnk(`/blog/road-report-${KEY}.html`, `national ${MONTH_NAME} report`)}.</p>`;
  const lede = `<p class="gl-lede">${ownStories.length ? `${esc(ownStories[0].head.replace(/\.$/, ''))}. ` : ''}${esc(name)} ranked ${rankTxt(st, 'crash')} for crash alerts and ${rankTxt(st, 'closure')} for closure alerts among the ${ofN} states and provinces MileCheck archives.${!ownStories.length && mr.length ? ` ${esc(mr[0][0])} had ${n(mr[0][1])} of ${poss(name)} ${n(j.crash)} crash alerts.` : ''}</p>`;
  const body = [lede, nav, story, section(`What stood out in ${name} in ${MONTH_NAME}?`, '', `<ul class="gl-list">${items.join('')}</ul>`), crashSec, method].join('\n');
  const title = `MileCheck Highway Report: ${name}, ${MONTH_NAME} ${YEAR}`;
  const desc = `${name} in ${MONTH_NAME} ${YEAR}: where crash alerts bunched and the road stories of the month.`;
  const url = `https://milecheckapp.com/blog/${STATE_DIR}/${slug(st)}.html`;
  writeFileSync(resolve(OUT, `${slug(st)}.html`), newTab(shell({ canonical: url, title, description: desc, h1: `What happened on ${poss(name)} roads in ${MONTH_NAME} ${YEAR}?`, byline: BYLINE, body, jsonld: ld(url, title, desc) })));
}
for (const st of STATES) statePage(st);
// folder index
{ const url = `https://milecheckapp.com/blog/${STATE_DIR}/index.html`, title = `MileCheck Highway Report, ${MONTH_NAME} ${YEAR}: every state and province`, desc = `Pick your state or province for the ${MONTH_NAME} ${YEAR} MileCheck Highway Report.`;
  writeFileSync(resolve(OUT, 'index.html'), newTab(shell({ canonical: url, title, description: desc, h1: `Which state's ${MONTH_NAME} report do you want?`, byline: BYLINE, body: section('Every state and province', '', `<ul class="gl-grid">${STATES.map((s) => `<li><a href="/blog/${STATE_DIR}/${slug(s)}.html">${NAMES[s]}</a></li>`).join('')}</ul>`), jsonld: ld(url, title, desc) }))); }
writeFileSync(resolve(ROOT, `data/road-report-${KEY}-math.json`), JSON.stringify(MATH, null, 1));
console.log(`wrote national + ${STATES.length} state pages, ${checks.length} checks passed`);

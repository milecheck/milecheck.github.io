#!/usr/bin/env node
// gen-road-today-pages.mjs — "Road conditions today" pages, by state and by highway (2026-12-11).
// Idea from a regional news post that listed each eastern Oregon and Washington highway, spot by spot, as
// bare, icy or no report. These pages do that from the same DOT feeds the app reads, with mile markers and cameras.
//
//   node scripts/gen-road-today-pages.mjs          # write pages with the last saved reading (data/road-today-saved.json)
//   node scripts/gen-road-today-pages.mjs --bake   # read the feeds first, save the reading, then write pages
//
// Pages:  /road-conditions/<state>/today/        every highway in data/road-today.json for that state, stretch by stretch
//         /road-conditions/<state>/<highway>/    one highway: each reporting spot, alerts, cameras, "Roy answers", Ask Roy
// The live list is drawn in the browser by assets/road-today.js. What is written here is the saved reading, for readers
// without JavaScript and for search engines. When the feed fails in the browser, the saved reading stays and its
// "Last updated" line turns large and orange. The bake runs from .github/workflows/pass-status.yml.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const RT = require(path.join(SITE, 'assets/road-today.js'));
const CFG = JSON.parse(fs.readFileSync(path.join(SITE, 'data/road-today.json'), 'utf8'));
const SAVED_FILE = path.join(SITE, 'data/road-today-saved.json');
const BAKE = process.argv.includes('--bake');
const W = 'https://milepost-proxy.leahgerber93.workers.dev';
const UA = 'MileCheck/1.10 CFNetwork road-today';
const BASE = 'https://milecheckapp.com';
const esc = RT.esc;
const V = '20261223';

// ---- Reading the feeds (bake only) --------------------------------------------------------------------------
async function getJson(url) {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA } });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const j = await r.json();
      if (j && (j.unavailable === true || j.supported === false || j.source_status === 'unsupported')) return null;
      return j;
    } catch (e) { await new Promise((s) => setTimeout(s, 1500 * (i + 1))); }
  }
  return null;
}
function loadPostsDecoder() {
  const ctx = { window: {}, console };
  ctx.self = ctx.window;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(SITE, 'assets/mc-routes.js'), 'utf8') + ';window.MCRoutes=MCRoutes;', ctx);
  const NMM = require(path.join(SITE, 'assets/nearby-mile-marker.js'));
  return (j, code) => NMM.decode(j, code, ctx.window.MCRoutes.formatRouteName);
}
async function readFeeds() {
  const codes = [...new Set(CFG.highways.flatMap((h) => h.feeds || [h.state]))];
  const decode = loadPostsDecoder();
  const feeds = {};
  for (const c of codes) {
    const [conditions, incidents, cameras, mp] = await Promise.all(['conditions', 'incidents', 'cameras', 'mileposts'].map((k) => getJson(`${W}/${k}?state=${c}`)));
    let posts = null; try { posts = mp ? decode(mp, c) : null; } catch { posts = null; }
    feeds[c] = { conditions, incidents, cameras, posts };
    console.log(`${c}: conditions ${conditions ? (conditions['road-weather-reports'] || []).length : 'failed'}, alerts ${incidents ? (incidents['incident-reports'] || []).length : 'failed'}, cameras ${cameras ? (cameras.cameras || []).length : 'failed'}, posts ${posts ? posts.length : 'failed'}`);
  }
  return feeds;
}

// ---- Page pieces --------------------------------------------------------------------------------------------
const tpl = fs.readFileSync(path.join(SITE, 'road-closures-today/index.html'), 'utf8');
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('template marker missing: ' + a); return s.slice(i, j + b.length); };
const GA = tpl.split('\n').find((l) => l.startsWith('<!-- ga4 -->'));
const NAV_ASSETS = between(tpl, '<!-- site-nav:assets -->', '<!-- /site-nav:assets -->');
const NAV = between(tpl, '<!-- site-nav:header -->', '<!-- /site-nav:header -->');
const MAILERLITE = between(tpl, '<!-- MailerLite Universal -->', '<!-- End MailerLite Universal -->');
const footer = (ct) => between(tpl, '<footer class="site-footer">', '</footer>').replace(/ct=road-closures-today/g, 'ct=' + ct).replace(/utm_campaign%3Droad-closures-today/g, 'utm_campaign%3D' + ct);
if (!GA) throw new Error('ga4 line missing in template');

const CSS = `
.rt{max-width:760px;margin:0 auto;padding:22px 16px 8px;font-family:Inter,-apple-system,"Segoe UI",sans-serif;color:#1b2228}
.rt-eye{font-size:14px;font-weight:800;color:#0f7a4f;margin:0 0 6px}
.rt h1{font-size:clamp(26px,6vw,38px);line-height:1.12;letter-spacing:-.02em;margin:0 0 10px;text-wrap:balance}
.rt-stamp{font-size:14px;font-weight:600;color:#5b6670;margin:0 0 8px}
.rt-stamp.rt-old{font-size:20px;font-weight:800;color:#e8780c;line-height:1.3}
.rt-note{font-size:14px;color:#8a4b0c;margin:0 0 8px}.rt-note:empty{display:none}
.rt-ans{font-size:18px;line-height:1.5;font-weight:600;margin:0 0 6px;color:#0e1116}
.rt-ans sup a,.rt sup a{color:#0f7a4f;text-decoration:none;font-weight:700;font-size:12px}
.rt-cav{font-size:14px;color:#5b6670;margin:0 0 14px;line-height:1.5}
.rt-key{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 14px}
.rt-b{display:inline-flex;align-items:center;justify-content:center;min-width:86px;padding:4px 8px;border-radius:6px;font-size:13px;font-weight:800;line-height:1.2;text-align:center;flex:none}
.rt-closed{background:#1b1b1b;color:#fff}.rt-ice{background:#c62828;color:#fff}.rt-snow{background:#7b3fb3;color:#fff}.rt-wet{background:#1e6bb8;color:#fff}.rt-dry{background:#e3f1ea;color:#0b5c3a}.rt-other{background:#f2e6c9;color:#5a4300}.rt-none{background:#eceff1;color:#4a545e}
.rt-segs{list-style:none;margin:0;padding:0}
.rt-seg{border:1px solid #e2e6ea;border-radius:12px;padding:12px;margin:0 0 12px;background:#fff}
.rt-sh{display:flex;gap:10px;align-items:flex-start}
.rt-sh h3{font-size:17px;margin:2px 0 0;line-height:1.25}.rt-via{margin:2px 0 0;font-size:14px;color:#5b6670}
.rt-spots{list-style:none;margin:10px 0 0;padding:0}
.rt-spots li,.rt-rows li{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-top:1px solid #f0f2f4;font-size:15px;line-height:1.45}
.rt-spots b,.rt-rows b{font-weight:700}
.rt-mp{font-size:13px;font-weight:700;color:#0f7a4f;white-space:nowrap}
.rt-d{display:block;color:#3a444d;overflow-wrap:anywhere}
.rt-when{color:#6b757e;font-size:13px;white-space:nowrap}
.rt-chain{color:#8a1c1c}
.rt-alc{color:#8a4b0c;font-weight:600}
p.rt-none{background:none;color:#4a545e;font-size:14px;margin:10px 0 0}
.rt-al{font-size:14px;line-height:1.5;color:#3a444d;margin:8px 0 0;padding:8px 10px;background:#fff6ec;border-radius:8px}.rt-al span{display:block}
.rt-cams{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;margin:10px 0 0;padding-bottom:4px}
.rt-cams figure{flex:0 0 72%;max-width:260px;margin:0;scroll-snap-align:start}
.rt-cams img{display:block;width:100%;height:auto;aspect-ratio:16/9;object-fit:cover;border-radius:8px;background:#e9edf0}
.rt-cams figcaption{font-size:12.5px;color:#5b6670;margin-top:3px;line-height:1.3}
.rt-hw{margin:0 0 18px}.rt-hw h3{font-size:19px;margin:0 0 4px}.rt-hw h3 a{color:#0e1116}.rt-hw h3 span{font-size:14px;font-weight:600;color:#5b6670}
.rt-rows{list-style:none;margin:0;padding:0}
.rt h2{font-size:22px;line-height:1.25;margin:30px 0 10px}
.rt-qa h3{font-size:16px;margin:14px 0 4px}.rt-qa p{margin:0;font-size:15.5px;line-height:1.55;color:#3a444d}
.rt-roy{border:2px solid #0f7a4f;border-radius:14px;padding:14px;margin:18px 0 0;background:#f4faf7}
.rt-roy-h{display:flex;gap:12px;align-items:center;margin:0 0 8px}.rt-roy-h img{width:44px;height:66px;object-fit:contain}
.rt-roy-h p{margin:0;font-weight:800;font-size:17px}.rt-roy-h span{font-size:11px;font-weight:700;color:#0f7a4f;border:1px solid #0f7a4f;border-radius:4px;padding:0 4px;margin-left:4px}
.rt-roy small{display:block;color:#5b6670;font-size:13px;margin:0 0 8px;line-height:1.4}
.rt-chips{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}.rt-chips button{min-height:44px;padding:0 12px;border:1px solid #bcd9cb;border-radius:22px;background:#fff;font:600 14px Inter,sans-serif;color:#0f5c3c;cursor:pointer}
.rt-roy textarea{width:100%;min-height:76px;font:16px Inter,sans-serif;padding:10px 12px;border:1px solid #c9ced6;border-radius:10px;box-sizing:border-box}
.rt-roy button[type=submit]{margin-top:8px;width:100%;min-height:46px;border:0;border-radius:10px;background:#0f7a4f;color:#fff;font:700 16px Inter,sans-serif;cursor:pointer}
.rt-roy-out{margin-top:10px;padding:10px 12px;background:#fff;border-radius:10px;font-size:15px;line-height:1.5}.rt-roy-out a{color:#0f7a4f;font-weight:700}
.rt-body p,.rt-body li{font-size:16px;line-height:1.6;color:#3a444d}.rt-body a{color:#0f7a4f;font-weight:600}
.rt-app{display:flex;flex-direction:column;gap:10px;border:1px solid #e2e6ea;border-radius:14px;padding:14px;margin:26px 0 0}
.rt-app p{margin:0;font-size:16px;line-height:1.5}.rt-store{display:flex;gap:8px;flex-wrap:nowrap}
.rt-store a{flex:1 1 0;display:flex;align-items:center;justify-content:center;min-height:48px;padding:0 10px;border-radius:10px;background:#0e1116;color:#fff;font:700 15px Inter,sans-serif;text-decoration:none;white-space:nowrap}
.rt-more{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:1fr;gap:8px}
.rt-more a{display:flex;flex-direction:column;justify-content:center;min-height:56px;padding:8px 12px;border:1px solid #e2e6ea;border-radius:10px;color:#0e1116;text-decoration:none;font-weight:700;font-size:15px}
.rt-more a span{font-size:12.5px;font-weight:600;color:#0f7a4f}
@media(min-width:620px){.rt-more{grid-template-columns:1fr 1fr}}
.rt-src{font-size:14px;line-height:1.5;color:#4a545e;padding-left:22px}.rt-src a{color:#0f7a4f}
`;

function head({ title, desc, url, ld }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
${GA}
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <meta name="apple-itunes-app" content="app-id=6759212851">
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${esc(title)} | MileCheck</title>
  <meta name="description" content="${esc(desc)}">
  <link rel="canonical" href="${url}">
  <meta property="og:title" content="${esc(title)} | MileCheck">
  <meta property="og:description" content="${esc(desc)}">
  <meta property="og:image" content="https://milecheckapp.com/images/og-banner-light.png">
  <meta property="og:url" content="${url}">
  <meta property="og:type" content="website">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${esc(title)} | MileCheck">
  <meta name="twitter:description" content="${esc(desc)}">
  <meta name="twitter:image" content="https://milecheckapp.com/images/og-banner-light.png">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png">
  <link rel="icon" type="image/png" href="/images/favicon.png">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="/style.css">
  <script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
  <style>${CSS}</style>
<style data-seo-img>:where(img[width][height]){height:auto}</style>
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Organization","@id":"https://milecheckapp.com/#org","name":"MileCheck","url":"https://milecheckapp.com/"}</script>
  ${NAV_ASSETS}
</head>
<body>
  ${NAV}
`;
}
function tail(ct, extraScripts) {
  return `${footer(ct)}
<script>(function(){var t=document.querySelector(".nav-toggle"),n=document.querySelector(".primary-nav");if(t&&n){t.addEventListener("click",function(){n.classList.toggle("open");});document.addEventListener("click",function(e){if(!e.target.closest(".header-inner"))n.classList.remove("open");})}})();</script>
  ${MAILERLITE}
${extraScripts}
<script src="/assets/support-card.js" defer></script>
</body>
</html>
`;
}
const KEY = `<div class="rt-key" aria-label="What the labels mean">${['ice', 'snow', 'wet', 'dry', 'closed', 'none'].map((k) => RT.badge(k)).join('')}</div>`;
const store = (ct, line) => `<div class="rt-app"><p>${line}</p><div class="rt-store"><a href="https://apps.apple.com/app/apple-store/id6759212851?pt=128447811&ct=${ct}&mt=8" target="_blank" rel="noopener">App Store</a><a href="https://play.google.com/store/apps/details?id=app.milecheck.mobile&referrer=utm_source%3Dmilecheckapp.com%26utm_medium%3Dweb%26utm_campaign%3D${ct}" target="_blank" rel="noopener">Google Play</a></div></div>`;
const SUPPORT = `<!-- supportline:start --><div class="mc-supportline" style="max-width:760px;margin:18px auto;padding:12px 16px;border-top:1px solid #e6e8ec;border-bottom:1px solid #e6e8ec;font:15px/1.5 Inter,-apple-system,system-ui,sans-serif;color:#3b414c"><p style="margin:0">Checked the road before you left? MileCheck has no banner ads and runs on reader support. <a href="https://buy.stripe.com/aFabJ39gobe40DAe18aAw08" data-mc-support="road-today" rel="noopener" style="color:#0f7a4f;font-weight:600">Support MileCheck &rarr;</a></p></div><!-- supportline:end -->`;
const more = (items) => `<h2>Keep exploring</h2><ul class="rt-more">${items.filter((x) => x && fs.existsSync(path.join(SITE, x.href.replace(/^\//, ''), 'index.html'))).map((x) => `<li><a href="${x.href}"><span>${esc(x.tag)}</span>${esc(x.text)}</a></li>`).join('')}</ul>`;
function roy(chips) {
  return `<form class="rt-roy" id="rt-roy"><div class="rt-roy-h"><img src="/assets/roy.png" alt="" width="44" height="66"><p>Ask Roy<span>BETA</span></p></div>
<small>Roy reads the same live DOT feeds as this page. Answers can be wrong or out of date, so check the list above and posted signs before you drive. 5 questions a day.</small>
<div class="rt-chips">${chips.map((q) => `<button type="button" data-roy-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
<textarea maxlength="300" rows="3" aria-label="Your road question" placeholder="${esc(chips[0])}"></textarea><button type="submit">Ask Roy</button><div class="rt-roy-out" id="rt-roy-out" aria-live="polite" hidden></div></form>`;
}
const sources = (st, hwyName) => {
  const condSrc = st.dot === 'ODOT' ? 'ODOT road and weather station reports (TripCheck), read through MileCheck\u2019s DOT feed.' : 'WSDOT mountain pass reports, read through MileCheck\u2019s DOT feed. WSDOT posts surface reports for its mountain passes, not for every stretch of highway.';
  return `<h2 id="sources">Sources</h2><ol class="rt-src">
<li id="src-1">${condSrc} <a href="${st.dotPage}" target="_blank" rel="noopener">${esc(st.dotPageName)}</a></li>
<li id="src-2">${esc(st.dot)} traffic alerts (closures, crashes, roadwork, chain requirements), read through MileCheck\u2019s DOT feed.</li>
<li id="src-3">${esc(st.dot)} highway cameras. Pictures are the camera\u2019s latest frame.</li>
<li id="src-4">Mile markers: ${esc(st.dot)} milepost data. A spot\u2019s MP is the recorded milepost nearest the reporting station${hwyName ? ' on ' + esc(hwyName) : ''}.</li>
</ol>`;
};

// ---- Pages --------------------------------------------------------------------------------------------------
const saved = fs.existsSync(SAVED_FILE) ? JSON.parse(fs.readFileSync(SAVED_FILE, 'utf8')) : { pages: {} };
function savedFor(key, fallback) { return saved.pages[key] || fallback; }

function highwayPage(h, st, read) {
  const url = `${BASE}/road-conditions/${st.slug}/${h.slug}/`, ct = `road-today-${st.slug}-${h.slug}`;
  const title = `${h.name} road conditions today in ${st.name}`;
  const desc = `Ice, snow, wet or bare on ${h.name} in ${st.name} (${h.span}), stretch by stretch with mile markers and cameras. Live from ${st.dot}.`;
  const sameState = CFG.highways.filter((x) => x.state === h.state && x.slug !== h.slug);
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': url + '#page', url, name: title, description: desc, isPartOf: { '@id': 'https://milecheckapp.com/#website' }, publisher: { '@id': 'https://milecheckapp.com/#org' }, ...(read.at ? { dateModified: new Date(read.at).toISOString() } : {}) },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Road conditions', item: `${BASE}/road-conditions/` },
      { '@type': 'ListItem', position: 2, name: st.name, item: `${BASE}/road-conditions/${st.slug}/` },
      { '@type': 'ListItem', position: 3, name: `${st.name} roads today`, item: `${BASE}/road-conditions/${st.slug}/today/` },
      { '@type': 'ListItem', position: 4, name: h.name, item: url }] }] };
  const cfg = { kind: 'highway', state: st, highways: [h] };
  const stamp = read.at ? `Last updated ${RT.stamp(read.at, st.tz, true)}` : 'Loading the live DOT feed\u2026';
  const chips = [`Is there ice on ${h.name} today?`, `Are chains required on ${h.name}?`, `What mile marker is ${h.segments[Math.min(3, h.segments.length - 1)].name.split(' to ')[0]} on ${h.name}?`];
  const moreItems = [
    h.corridor && { href: h.corridor, tag: 'Live map and cameras', text: `${h.name} corridor map` },
    ...(h.passes || []).map((p) => ({ href: p, tag: 'Mountain pass', text: path.basename(p).replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()).replace(/^Mt /, 'Mt ').replace(/^(?!.*Pass$)(.*)$/, '$1') })),
    { href: `/road-conditions/${st.slug}/today/`, tag: 'Road conditions today', text: `Every ${st.name} highway on one list` },
    { href: st.chainLaw, tag: 'Chain law', text: `${st.name} chain and traction rules` },
    { href: st.cameras, tag: 'Live cameras', text: `${st.name} highway cameras` },
    ...sameState.slice(0, 3).map((x) => ({ href: `/road-conditions/${st.slug}/${x.slug}/`, tag: 'Road conditions today', text: `${x.name}, ${x.span}` })),
  ];
  return head({ title, desc, url, ld }) + `  <main class="rt">
    <p class="rt-eye">Road conditions today</p>
    <h1>${esc(title)}</h1>
    <p class="rt-stamp${read.at ? '' : ''}" id="rt-stamp">${esc(stamp)}</p>
    <p class="rt-note" id="rt-note"></p>
    <p class="rt-ans"><span id="rt-answer">${esc(read.answer || `Reading ${st.dot} road reports for ${h.name}\u2026`)}</span><sup><a href="#src-1">1</a></sup><sup><a href="#src-2">2</a></sup></p>
    <p class="rt-cav">${esc(h.name)} from ${esc(h.span)}, in ${h.segments.length} stretches. Each spot is a road report from ${esc(st.dot)}, as of the time shown. No report is not the same as dry. Confirm on <a href="${st.dotPage}" target="_blank" rel="noopener">${esc(st.dotPageName)}</a> and posted signs before you leave.</p>
    ${KEY}
    <div id="rt-live" data-read="${read.at ? new Date(read.at).toISOString() : ''}">${read.html || '<p class="rt-none">Loading the live list\u2026</p>'}</div>
    <h2>Roy answers: ${esc(h.name)} questions</h2>
    <div id="rt-qa">${read.qa || ''}</div>
    ${roy(chips)}
    <section class="rt-body">
      <h2>How often does this update?</h2>
      <p>The list re-reads the ${esc(st.dot)} feed when you open the page and every 10 minutes while it is open. Each spot shows when ${esc(st.dot)} reported it. If the live feed does not answer, the page shows its last saved reading, and the time at the top turns orange.</p>
      <h2>What does No report mean?</h2>
      <p>${esc(st.dot)} has no road surface report for that stretch right now. It does not mean the road is dry. ${st.slug === 'washington' ? 'WSDOT posts surface reports for its mountain passes, so most stretches away from a pass show No report. ' : ''}Look at the cameras on that stretch.</p>
      <h2>Where do the mile markers come from?</h2>
      <p>Each MP is the recorded ${esc(st.dot)} milepost nearest the reporting station<sup><a href="#src-4">4</a></sup>. To find your own mile marker from your location, use <a href="/what-mile-marker-am-i-at/">What mile marker am I at?</a></p>
    </section>
    ${store(ct, `Get spoken alerts for ice, closures and chain requirements on ${esc(h.name)} as you drive, by mile marker.`)}
    ${SUPPORT}
    ${more(moreItems)}
    ${sources(st, h.name)}
  </main>
<script type="application/json" id="rt-config">${JSON.stringify(cfg).replace(/</g, '\\u003c')}</script>
` + tail(ct, `<script src="/assets/mc-routes.js" defer></script>
<script src="/assets/nearby-mile-marker.js" defer></script>
<script src="/assets/pass-answer.js?v=2" defer></script>
<script src="/assets/road-today.js?v=${V}" defer></script>`);
}

function statePage(code, st, hws, read) {
  const url = `${BASE}/road-conditions/${st.slug}/today/`, ct = `road-today-${st.slug}`;
  const title = `${st.name} road conditions today, by highway`;
  const names = hws.map((h) => h.name);
  const desc = `Ice, snow, wet or bare on ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}, stretch by stretch. Live from ${st.dot}, with mile markers.`;
  const ld = { '@context': 'https://schema.org', '@graph': [
    { '@type': 'WebPage', '@id': url + '#page', url, name: title, description: desc, isPartOf: { '@id': 'https://milecheckapp.com/#website' }, publisher: { '@id': 'https://milecheckapp.com/#org' }, ...(read.at ? { dateModified: new Date(read.at).toISOString() } : {}) },
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Road conditions', item: `${BASE}/road-conditions/` },
      { '@type': 'ListItem', position: 2, name: st.name, item: `${BASE}/road-conditions/${st.slug}/` },
      { '@type': 'ListItem', position: 3, name: `${st.name} roads today`, item: url }] }] };
  const cfg = { kind: 'state', state: st, base: `/road-conditions/${st.slug}/`, highways: hws };
  const stamp = read.at ? `Last updated ${RT.stamp(read.at, st.tz, true)}` : 'Loading the live DOT feed\u2026';
  const chips = [`Is there ice on ${names[0]} today?`, `Is ${names[1] || names[0]} open?`, `Are chains required on ${names[0]}?`];
  const otherStates = Object.entries(CFG.states).filter(([c]) => c !== code);
  const moreItems = [
    ...hws.filter((h) => h.corridor).map((h) => ({ href: h.corridor, tag: 'Live map and cameras', text: `${h.name} corridor map` })),
    { href: `/road-conditions/${st.slug}/`, tag: 'Live map', text: `${st.name} road conditions map` },
    { href: st.chainLaw, tag: 'Chain law', text: `${st.name} chain and traction rules` },
    { href: st.cameras, tag: 'Live cameras', text: `${st.name} highway cameras` },
    { href: '/passes/', tag: 'Mountain passes', text: 'Is the pass open today?' },
    ...otherStates.map(([, s]) => ({ href: `/road-conditions/${s.slug}/today/`, tag: 'Road conditions today', text: `${s.name} highways today` })),
  ];
  return head({ title, desc, url, ld }) + `  <main class="rt">
    <p class="rt-eye">Road conditions today</p>
    <h1>${esc(title)}</h1>
    <p class="rt-stamp" id="rt-stamp">${esc(stamp)}</p>
    <p class="rt-note" id="rt-note"></p>
    <p class="rt-ans"><span id="rt-answer">${esc(read.answer || `Reading ${st.dot} road reports\u2026`)}</span><sup><a href="#src-1">1</a></sup><sup><a href="#src-2">2</a></sup></p>
    <p class="rt-cav">Each row is one stretch of highway, with the worst ${esc(st.dot)} road report on it. Tap a highway for every spot, mile markers and cameras. No report is not the same as dry. Confirm on <a href="${st.dotPage}" target="_blank" rel="noopener">${esc(st.dotPageName)}</a> before you leave.</p>
    ${KEY}
    <div id="rt-live" data-read="${read.at ? new Date(read.at).toISOString() : ''}">${read.html || '<p class="rt-none">Loading the live list\u2026</p>'}</div>
    <h2>One page per highway</h2>
    <ul class="rt-more">${hws.map((h) => `<li><a href="/road-conditions/${st.slug}/${h.slug}/"><span>${esc(h.span)}</span>${esc(h.name)} road conditions today</a></li>`).join('')}</ul>
    ${roy(chips)}
    <section class="rt-body">
      <h2>How often does this update?</h2>
      <p>The list re-reads the ${esc(st.dot)} feed when you open the page and every 10 minutes while it is open. If the live feed does not answer, the page shows its last saved reading, and the time at the top turns orange.</p>
      <h2>What does No report mean?</h2>
      <p>${esc(st.dot)} has no road surface report for that stretch right now. It does not mean the road is dry.${code === 'WA' ? ' WSDOT posts surface reports for its mountain passes, so stretches away from a pass usually show No report.' : ''}</p>
    </section>
    ${store(ct, `Get spoken alerts for ice, closures and chain requirements on your route as you drive, by mile marker.`)}
    ${SUPPORT}
    ${more(moreItems)}
    ${sources(st, '')}
  </main>
<script type="application/json" id="rt-config">${JSON.stringify(cfg).replace(/</g, '\\u003c')}</script>
` + tail(ct, `<script src="/assets/mc-routes.js" defer></script>
<script src="/assets/nearby-mile-marker.js" defer></script>
<script src="/assets/pass-answer.js?v=2" defer></script>
<script src="/assets/road-today.js?v=${V}" defer></script>`);
}

// ---- Run ----------------------------------------------------------------------------------------------------
let feeds = null;
if (BAKE) feeds = await readFeeds();
const now = Date.now();
const out = { _note: 'Saved reading for the road-today pages, written by scripts/gen-road-today-pages.mjs --bake. Shown when the live feed does not answer.', pages: { ...saved.pages } };
let written = 0;
for (const [code, st] of Object.entries(CFG.states)) {
  const hws = CFG.highways.filter((h) => h.state === code);
  if (!hws.length) continue;
  const models = feeds ? hws.map((h) => RT.build(h, feeds, now)) : null;
  for (let i = 0; i < hws.length; i++) {
    const h = hws[i], key = `${st.slug}/${h.slug}`;
    let read = savedFor(key, {});
    if (models && (models[i].got.conditions || models[i].got.incidents)) {
      read = { at: now, answer: RT.answer(models[i], st), html: RT.highwayHtml(models[i], st), qa: RT.qaHtml(RT.qa(models[i], st)) };
      out.pages[key] = read;
    }
    const dir = path.join(SITE, 'road-conditions', st.slug, h.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), highwayPage(h, st, read)); written++;
  }
  const key = `${st.slug}/today`;
  let read = savedFor(key, {});
  if (models && models.some((m) => m.got.conditions || m.got.incidents)) {
    read = { at: now, answer: RT.stateAnswer(models, st), html: RT.stateHtml(models, st, `/road-conditions/${st.slug}/`) };
    out.pages[key] = read;
  }
  const dir = path.join(SITE, 'road-conditions', st.slug, 'today');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), statePage(code, st, hws, read)); written++;
}
if (BAKE) fs.writeFileSync(SAVED_FILE, JSON.stringify(out, null, 0) + '\n');
console.log(`road-today: ${written} pages written${BAKE ? ', reading saved' : ''}.`);

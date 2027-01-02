// sponsor-slot.js — the one sponsor slot on the corridor + camera page templates.
// Added 2026-09-15 so a placement exists, and is counted, before the first sale.
//
// Where it sits: at the top of the page, above the eyebrow, on every page
// written by gen-corridor-pages.js, gen-state-camera-pages.js,
// gen-city-camera-pages.js and gen-pass-pages.js, and on every static page
// scripts/add-sponsor-slots.mjs knows (home, guides, articles, bridges, hubs,
// the live-conditions pages). Static HTML plus ~2 KB of inline CSS and JS. No
// third-party script, no cookie, no visitor ID, no extra request until the
// slot has actually been seen.
//
// Config: data/sponsors.json (read its _readme). An unsold slot renders the
// house version ("Sponsor this page" → /partners/#sponsor) and is counted the
// same way, so the numbers exist before anyone buys.
//
// Counting: one beacon per page view once the slot has been at least half
// visible for one second (the IAB viewable-impression rule), and one beacon
// per click on the slot. POST /sponsor-beacon on the Worker → Analytics
// Engine. Report: node scripts/sponsor-report.mjs in the app repo.

'use strict';
const fs = require('fs');
const path = require('path');

const CONFIG_PATH = path.join(__dirname, '..', '..', 'data', 'sponsors.json');
const BEACON_URL = 'https://api.milecheckapp.com/sponsor-beacon';

let cfgCache = null;
const placed = [];

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); // every attribute is double-quoted
}

// Every href and src the slot writes goes through this (2026-10-09 sponsor review). Allowed:
// https:// and http:// web addresses, tel: with digits and an optional +, and site-relative paths
// (/sponsor/, /images/sponsors/x.png). Anything else (javascript:, data:, //host, a URL with a
// login) returns '' and the generator refuses the config, so a bad link never reaches a page.
function safeHref(u, { tel = true, relative = true } = {}) {
  const s = String(u == null ? '' : u).trim();
  if (!s || /[\u0000-\u001f\u007f\s<>"'`]/.test(s)) return '';
  if (tel && /^tel:\+?\d{7,15}$/i.test(s)) return s;
  if (relative && /^\/(?!\/)/.test(s)) return s;
  let url;
  try { url = new URL(s); } catch (e) { return ''; }
  if ((url.protocol !== 'https:' && url.protocol !== 'http:') || !url.hostname || url.username || url.password) return '';
  return url.href;
}
function assertSafeLinks(cfg) {
  const bad = [];
  for (const [k, s] of Object.entries(cfg.slots || {})) {
    if (!s || typeof s !== 'object') continue;
    if (s.url && !safeHref(s.url)) bad.push(k + '.url');
    if (s.logo && !safeHref(s.logo, { tel: false })) bad.push(k + '.logo');
  }
  const h = cfg.house || {};
  if (h.url && !safeHref(h.url, { tel: false })) bad.push('house.url');
  if (h.roy && !safeHref(h.roy, { tel: false })) bad.push('house.roy');
  if (cfg.reportSponsorUrl && !safeHref(cfg.reportSponsorUrl, { tel: false, relative: false })) bad.push('reportSponsorUrl');
  if (bad.length) throw new Error('data/sponsors.json: links must be https://, http://, tel:+digits or a /site path. Refusing: ' + bad.join(', '));
}

// A slot key is <family>:<slug>. Families are what sales sells (2026-09-24, Leah:
// not by state or location): home, cameras, corridor, pass, bridge, guide (state and
// province mile-marker guides), basics (the highway-basics explainers), article
// (blog posts and reports), live (borders, ferries, fires, closures, weather),
// mountain (the Mountain Visibility hub, 2026-09-24: a scenic-flight operator is the
// obvious buyer), drawbridge (the Seattle Drawbridges app site).
// Every page belongs to exactly one family, so families never overlap. The config
// still carries one entry per page; a family sale is one entry per page in it.
// Pricing is not public: the house slot and /sponsor/ point at sales@.
const FAMILIES = ['home', 'cameras', 'corridor', 'pass', 'bridge', 'guide', 'basics', 'article', 'live', 'mountain', 'drawbridge'];
const PAGE_KEY_RE = new RegExp('^(' + FAMILIES.join('|') + '):[a-z0-9-]{1,60}$');
function assertPagesOnly(cfg) {
  const bad = Object.keys(cfg.slots || {}).filter((k) => !PAGE_KEY_RE.test(k));
  if (bad.length) {
    throw new Error(`data/sponsors.json: slot keys are <family>:<slug> with family one of ${FAMILIES.join(', ')}. Refusing: ${bad.join(', ')}`);
  }
}

function loadConfig() {
  if (!cfgCache) {
    cfgCache = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));
    assertPagesOnly(cfgCache);
    assertSafeLinks(cfgCache);
  }
  return cfgCache;
}

function today() {
  return process.env.SPONSOR_TODAY || new Date().toISOString().slice(0, 10);
}

// Keys to try for a page, most specific first.
function keysFor(kind, page) {
  // One key per page, <family>:<slug>. No fallbacks: a family sale is one entry per page.
  return [prefixFor(kind) + page.slug];
}

function isActive(s, day) {
  if (!s || typeof s !== 'object' || !s.id || !safeHref(s.url) || !s.name) return false;
  if (s.start && day < s.start) return false;
  if (s.end && day > s.end) return false;
  return true;
}

function resolve(cfg, keys, day) {
  for (const k of keys) {
    const s = cfg.slots && cfg.slots[k];
    if (isActive(s, day)) return { key: k, sponsor: s };
  }
  return { key: null, sponsor: null };
}

function slotHtml(slotKey, sponsor, house, size) {
  const mini = size === 'mini' ? ' spon-mini' : ''; // smaller banner for the report state pages (Leah 2026-11-06)
  if (!sponsor) {
    // House version: Roy on the left, pointing at the message (Leah, 2026-09-24).
    // The placeholder is a crop of roy-crew.png until the pointing Roy arrives.
    // Logo slot (2026-12-21, Leah: "Let's move the learn more underneath the logo so that it looks more visually
    // balanced just on mobile."): the logo box sits inside the link with a second "Learn more" under it. CSS shows
    // that one on phones (<=600px) and the one after the text on wider screens, so only one is ever on screen or read
    // out. Desktop looks the same as before; the logo box is now part of the link, so tapping it opens the sponsor page.
    return `  <aside class="spon spon-house${mini}" id="spon" data-slot="${esc(slotKey)}" data-sponsor="house" aria-label="Sponsor">
    ${house.logoSlot ? '' : `<img class="spon-roy" src="${esc(safeHref(house.roy, { tel: false }) || '/images/sponsors/roy-sponsor.png')}" width="276" height="235" alt="" loading="lazy" decoding="async">\n    `}<a class="spon-body${house.logoSlot ? ' spon-body-logo' : ''}" href="${esc(safeHref(house.url, { tel: false }) || '/sponsor/')}"${house.newTab ? ' target="_blank" rel="noopener"' : ''} data-spon-link>
      ${house.logoSlot ? `<span class="spon-logo-col"><span class="spon-roy spon-logo-slot" style="flex:none;display:flex;align-items:center;justify-content:center;width:120px;min-height:60px;border:2px dashed #0f7a4f;border-radius:10px;color:#0f7a4f;font-weight:800;font-size:13px;text-align:center;padding:6px;">Your logo here</span><span class="spon-cta spon-cta-m">${esc(house.cta)} →</span></span>
      ` : ''}<span class="spon-text"><strong>${esc(house.title || 'Want to advertise with us?')}</strong>${house.copy ? (house.sub ? '<span class="spon-sub">' + esc(house.copy) + '</span>' : ' ' + esc(house.copy)) : ''}</span>
      <span class="spon-cta${house.logoSlot ? ' spon-cta-d' : ''}">${esc(house.cta)} →</span>
    </a>
  </aside>`;
  }
  const logoSrc = safeHref(sponsor.logo, { tel: false });
  const logo = logoSrc
    ? `\n      <img class="spon-logo" src="${esc(logoSrc)}" width="${Math.round(+sponsor.logoW) || 264}" height="${Math.round(+sponsor.logoH) || 72}" alt="" loading="lazy" decoding="async">`
    : '';
  return `  <aside class="spon${mini}" id="spon" data-slot="${esc(slotKey)}" data-sponsor="${esc(sponsor.id)}" aria-label="Sponsor">
    <span class="spon-tag">Sponsor</span>
    <a class="spon-body" href="${esc(safeHref(sponsor.url))}" rel="sponsored noopener" target="_blank" data-spon-link>${logo}
      <span class="spon-text"><strong>${esc(sponsor.name)}</strong> ${esc(sponsor.copy || '')}</span>
      <span class="spon-cta">${esc(sponsor.cta || 'Learn more')} →</span>
    </a>
  </aside>`;
}

// width/align-self/grid-column (2026-10-23): the slot spans its whole column on every layout,
// including flex heroes (centered or wrapping) and grid heroes where it is the first grid child.
// Matches the page's own inline styles (white card, 1px #E5E5E5, 12px radius).
// min-height reserves the strip's box before fonts load, so nothing below it moves.
const CSS = `    .spon{display:flex;align-items:center;gap:12px;min-height:74px;margin:0 0 12px;padding:12px 16px;border:1px solid #E5E5E5;border-radius:12px;background:#fff;box-sizing:border-box;width:100%;max-width:100%;flex-shrink:0;align-self:stretch;grid-column:1/-1;}
    .spon-tag{flex:none;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#5b6670;border:1px solid #E5E5E5;border-radius:6px;padding:3px 7px;line-height:1.3;}
    .spon-body{display:flex;align-items:center;gap:12px;flex:1;min-width:0;text-decoration:none;color:#0E1116;}
    .spon-logo{flex:none;height:36px;width:auto;max-width:132px;object-fit:contain;}
    .spon-text{flex:1;min-width:0;font-size:14.5px;line-height:1.35;color:#3a444d;}
    .spon-text strong{color:#0E1116;font-weight:800;}
    /* 2026-11-06 (Leah): the report slot was almost too big; Roy 80→60px, min-height 96→72px. */
    .spon-house{background:linear-gradient(90deg,#f3f7f4,#fff 45%);border-color:#cfe3d7;}
    .spon.spon-house{min-height:72px;padding:6px 14px 6px 10px;}
    .spon-roy{flex:none;height:60px;width:auto;margin:0;align-self:center;}
    .spon-house .spon-text{color:#1f3b2d;}
    .spon-house .spon-text strong{color:#0f7a4f;}
    .spon-logo-ph{display:inline-flex;align-items:center;justify-content:center;width:96px;height:36px;border:1px dashed #b9c0c7;border-radius:6px;font-size:11px;color:#5b6670;background:#f6f7f8;}
    .spon-preview{flex:none;font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#fff;background:#0f7a4f;border-radius:6px;padding:3px 7px;}
    .spon-cta{flex:none;font-size:13.5px;font-weight:700;color:#0f7a4f;white-space:nowrap;}
    .article-wrap .spon-roy{height:170px;width:auto;} /* article pages: .article-wrap img{height:auto} beat the 60px rule; Leah 11/6 likes the big Roy, a little shorter */
    .spon.spon-mini{min-height:64px;padding:12px 16px 12px 10px;margin:0 0 14px;gap:12px;}
    .spon-mini .spon-roy{height:52px;}
    .spon-mini .spon-text{font-size:13px;line-height:1.3;}
    .spon-mini .spon-cta{font-size:12.5px;}
    .spon-mini .spon-logo{height:28px;}
    .spon-body:hover .spon-cta{text-decoration:underline;}
    .spon-mini .spon-text strong{display:block;}
    .spon-mini .spon-sub{display:block;font-weight:400;margin-top:2px;font-size:13px;line-height:1.3;}
    .spon-mini .spon-body{min-height:44px;}
    .spon-logo-col{flex:none;display:flex;flex-direction:column;align-items:center;gap:6px;}
    .spon-cta.spon-cta-m{display:none;}
    @media(max-width:600px){ .spon.spon-mini{padding:12px 12px 12px 8px;min-height:76px;} .spon-mini .spon-roy{height:46px;} .spon-mini .spon-text strong{font-size:14px;} .spon-mini .spon-sub{font-size:12.5px;} }
    @media(max-width:600px){ .spon.spon-house{flex-wrap:nowrap;align-items:center;gap:10px;padding:10px 12px;min-height:0;} .spon-roy{height:50px;margin:0;align-self:center;} .spon.spon-house .spon-body{flex:1 1 auto;flex-basis:auto;flex-direction:column;align-items:flex-start;gap:3px;flex-wrap:nowrap;} .spon-house .spon-text{font-size:13.5px;} .spon-house .spon-cta{margin-left:0;} .spon{flex-wrap:wrap;gap:8px 12px;padding:12px 14px;min-height:56px;} .spon-body{flex-basis:100%;flex-wrap:wrap;} .spon-text{flex:1 1 60%;} .spon-cta{margin-left:auto;} }
    @media(max-width:600px){ .spon.spon-house .spon-body.spon-body-logo{flex-direction:row;align-items:center;gap:12px;} .spon-body-logo .spon-cta.spon-cta-d{display:none;} .spon-body-logo .spon-cta.spon-cta-m{display:block;margin:0;text-align:center;} }`;

// Impression = slot at least 50% visible, in a visible tab, for 1 second, once
// (a browser without IntersectionObserver counts nothing, so every recorded
// impression met the test; fixed 2026-09-17 after the media-kit review)
// per page view. Click = any click or middle-click on the slot's link. Both go
// out as a single POST with no body via sendBeacon (survives navigation, no
// preflight). Automation (navigator.webdriver) sends nothing.
const JS = `<script>(function(){var el=document.getElementById('spon');if(!el)return;var q=new URLSearchParams(location.search);if(q.get('sponsor')==='preview'){var nm=(q.get('name')||'Your company').slice(0,60),cp=(q.get('copy')||'One sentence about what you do for the drivers on this page.').slice(0,120),ct=(q.get('cta')||'Your link').slice(0,30);el.setAttribute('data-sponsor','preview');el.innerHTML='';var tg=document.createElement('span');tg.className='spon-tag';tg.textContent='Sponsor';var a=document.createElement('a');a.className='spon-body';a.href='#';a.addEventListener('click',function(ev){ev.preventDefault();});var lg=document.createElement('span');lg.className='spon-logo spon-logo-ph';lg.textContent='Your logo';var tx=document.createElement('span');tx.className='spon-text';var st=document.createElement('strong');st.textContent=nm;tx.appendChild(st);tx.appendChild(document.createTextNode(' '+cp));var c=document.createElement('span');c.className='spon-cta';c.textContent=ct+' \u2192';a.appendChild(lg);a.appendChild(tx);a.appendChild(c);el.appendChild(tg);el.appendChild(a);var pv=document.createElement('span');pv.className='spon-preview';pv.textContent='Preview';el.appendChild(pv);return;}if(navigator.webdriver)return;var B=${JSON.stringify(BEACON_URL)},S=el.getAttribute('data-slot'),A=el.getAttribute('data-sponsor'),P=location.pathname;function send(e){var u=B+'?e='+e+'&s='+encodeURIComponent(S)+'&a='+encodeURIComponent(A)+'&p='+encodeURIComponent(P);try{if(navigator.sendBeacon)navigator.sendBeacon(u);else fetch(u,{method:'POST',keepalive:true}).catch(function(){});}catch(x){}}var done=false,t=null,inView=false,io=null;function arm(){if(done||t||!inView||document.visibilityState!=='visible')return;t=setTimeout(function(){t=null;if(done||!inView||document.visibilityState!=='visible')return;done=true;if(io)io.disconnect();send('imp');},1000);}function disarm(){if(t){clearTimeout(t);t=null;}}if('IntersectionObserver' in window){io=new IntersectionObserver(function(en){en.forEach(function(x){inView=x.isIntersecting&&x.intersectionRatio>=0.5;if(inView)arm();else disarm();});},{threshold:[0,0.5,1]});io.observe(el);document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')arm();else disarm();});}var a=el.querySelector('[data-spon-link]');if(a){a.addEventListener('click',function(){send('click');});a.addEventListener('auxclick',function(ev){if(ev.button===1)send('click');});}})();</script>`;

// kind = the family (see FAMILIES). 'cameras' and 'corridor' keep their 2026-09-15 spellings.
function prefixFor(kind) { if (!FAMILIES.includes(kind)) throw new Error('sponsor-slot: unknown family ' + kind); return kind + ':'; }

// 2026-10-29 (Leah, printed list: "Remove web sponsor. Raptive will just do it once approved. Monthly report sponsor stays."):
// the web-page sponsor offer is off. slot() writes nothing for a page unless it is a monthly Highway Report page, which
// keeps its "Sponsor next month's Highway Report" slot. scripts/remove-web-sponsor-slots.mjs took the old slots off the pages.
const WEB_SPONSORS_ENABLED = false;

// Called once per generated page.
// page: { slug, name, state? } — state is the 2-letter code for camera pages.
function slot({ kind, slug, state, name, size }) {
  const cfg = loadConfig();
  const day = today();
  const slotKey = prefixFor(kind) + slug;
  if (!WEB_SPONSORS_ENABLED && !/road-report|highway-report/.test(slug)) return { key: slotKey, sponsorId: 'none', html: '', css: '', js: '' };
  const { key, sponsor } = resolve(cfg, keysFor(kind, { slug, state }), day);
  const house = Object.assign({ url: '/sponsor/', cta: 'Learn more', title: 'Want to advertise with us?', copy: '' }, cfg.house || {});
  // Monthly Highway Report pages sell the NEXT report, not the page (Leah 10/1).
  if (/road-report|highway-report/.test(slug)) Object.assign(house, { title: "MileCheck had 200k views in the last 30 days, plus 3,337 active app users.", copy: 'Sponsor this slot to get your name in front of drivers this winter.', sub: true, newTab: true, url: '/sponsor/slot/', cta: 'Learn more', logoSlot: true }); // 2026-12-19 (Leah): one global monthly sponsor, site + app, sold at /sponsor/slot/ // monthly sponsor page; price lives on that page (12/11 soft launch)
  placed.push({ slotKey, name, via: key, sponsorId: sponsor ? sponsor.id : 'house' });
  return {
    key: slotKey,
    sponsorId: sponsor ? sponsor.id : 'house',
    html: slotHtml(slotKey, sponsor, house, size),
    css: CSS,
    js: JS,
  };
}

// One line per page for the generator's console output.
function summary() {
  const sold = placed.filter(p => p.sponsorId !== 'house');
  const lines = [`Sponsor slots: ${placed.length} pages, ${sold.length} sold, ${placed.length - sold.length} house.`];
  for (const p of sold) lines.push(`  ${p.slotKey} → ${p.sponsorId} (via ${p.via})`);
  return lines.join('\n');
}

module.exports = { WEB_SPONSORS_ENABLED, CSS, slot, summary, keysFor, resolve, isActive, slotHtml, assertPagesOnly, assertSafeLinks, safeHref, esc, PAGE_KEY_RE, FAMILIES, BEACON_URL, CONFIG_PATH };

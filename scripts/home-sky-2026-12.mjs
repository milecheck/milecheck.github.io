// Homepage in the sky and glass look (Leah, 2026-12-30: "build it with title 1").
// Replaces the first screen, the map links and the app section of index.html. FAQ, pricing, business,
// dash display, Story, signup, hub and footer keep their markup. Every edit asserts one exact match,
// so a second run stops without writing. The shared header markup stays as add-site-nav.mjs made it.
import { readFileSync, writeFileSync } from 'node:fs';
const F = new URL('../index.html', import.meta.url);
let s = readFileSync(F, 'utf8');
const one = (x) => { const n = s.split(x).length - 1; if (n !== 1) throw new Error(`expected 1, found ${n}: ${x.slice(0, 80)}`); return s.indexOf(x); };
const cut = (a, b, to, keepB = true) => { const i = one(a), j = s.indexOf(b, i); if (j < 0) throw new Error('no end: ' + b); const old = s.slice(i, keepB ? j : j + b.length); s = s.slice(0, i) + to + s.slice(i + old.length); return old; };

const pic = (n, cls, extra) => `<picture class="${cls}" aria-hidden="true"><source media="(max-width:640px)" srcset="/assets/home/${n}-sm.webp" width="860" height="${n === 'sky' ? 1120 : 1520}"><source media="(max-width:1000px)" srcset="/assets/home/${n}-md.webp" width="1600" height="${n === 'sky' ? 848 : 1024}"><img src="/assets/home/${n}-xl.webp" width="2000" height="${n === 'sky' ? 640 : 720}" alt="" ${extra}></picture>`;

// 1. First screen. The wrapper stays for the Story tab, where only the header sits on the sky.
cut('<div class="scene">', '<!-- site-nav:header -->', `<div class="hs-hero">\n    ${pic('sky', 'hs-sky', 'fetchpriority="high"')}\n    `);
const card = (h, img, t, p) => `<a class="hs-card" href="${h}"><img src="/assets/home/${img}.webp" width="320" height="320" alt="" decoding="async"><span><strong>${t}</strong><span>${p}</span></span></a>`;
const hero = cut('<!-- ============== HERO (Night Shift) ============== -->', '<section data-panel="home" class="home-report"', `<!-- ============== HERO (sky, 2026-12-30) ============== -->
    <section data-panel="home" class="hs-top">
      <div class="hs-w hs-first">
        <div class="hs-copy">
          <h1>Mile markers and road conditions across the US and Canada.</h1>
          <p>Check DOT reports and highway cameras. Find your nearest mile or kilometer marker on the web or in the app.</p>
          <div class="hs-btns"><a href="/what-mile-marker-am-i-at/?go=1" class="hs-b">Find my mile marker</a><a href="/get/" data-dl class="hs-b hs-g">Get the app</a></div>
        </div>
        <img class="hs-roy" src="/assets/home/roy.webp" width="360" height="630" alt="Roy, MileCheck's road-crew badger">
      </div>
    </section>
  </div>

  <main>
    <section data-panel="home" class="hs-dock hs-w" aria-label="Main maps">
      ${card('/maps/mile-markers/', 'card-miles', 'Mile Marker Map', 'Mile and kilometer markers across the US and Canada.')}
      ${card('/closures/', 'card-closed', 'Road Closures Map', 'From live state DOT feeds.')}
      ${card('/cameras/', 'card-camera', 'Highway Cameras', 'Live DOT cameras by state.')}
      ${card('/passes/', 'card-pass', 'Mountain Passes', 'Snow conditions and chain rules, with cameras.')}
    </section>

    `);
if (!hero.includes('hero-roy')) throw new Error('hero block changed');
const report = cut('<section data-panel="home" class="home-report"', '</section>', '', false);

// 2. Live road maps
const I = { map: 'M4 6l6-2 5 2 5-2v14l-5 2-5-2-6 2zM10 4v14M15 6v14', snow: 'M12 3v18M4 7.5l16 9M4 16.5l16-9', mtn: 'M2 20L9 7l4 6 3-4 6 11z', bridge: 'M3 19V9m18 10V9M3 14h6l3-6m9 6h-6l-1-2', cam: 'M3 8h12v9H3zM15 11l6-3v9l-6-3' };
const tile = (h, i, t, p) => `<a class="hs-tile" href="${h}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[i]}"/></svg><span><h3>${t}</h3><p>${p}</p></span></a>`;
const maps = cut('<!-- ============== THE WEBSITE ============== -->', '<!-- ============== WHAT IT SHOWS ============== -->', `<!-- ============== LIVE ROAD MAPS ============== -->
    <section data-panel="home" class="hs-maps" id="livemaps">
      <div class="hs-w">
        <h2 id="routes">Live road maps.</h2>
        <p class="hs-sub">Built on the same data as the app, with no sign-in. Plus guides to the road itself.</p>
        <div class="hs-grid">
          ${[
    tile('/storms/', 'snow', 'Where are the winter storms right now?', 'Winter alerts by state, plus unusually high closure counts.'),
    tile('/passes/grapevine/', 'map', 'Grapevine and Tejon Pass', 'I-5 traffic cameras and road conditions.'),
    tile('/cameras/virginia/', 'cam', 'Virginia cameras', 'VDOT cameras on a live map.'),
    tile('/cameras/washington/', 'cam', 'Washington cameras', 'WSDOT cameras on a live map.'),
    tile('/corridors/i-5/', 'map', 'I-5 road conditions', 'Cameras and conditions from border to border.'),
    tile('/passes/lookout/', 'mtn', 'Lookout Pass', 'I-90 road conditions and cameras at the Idaho-Montana border.'),
    tile('/mountains/', 'mtn', 'Mountain Visibility', 'Is the mountain out right now? Rainier, Hood, Baker and more.'),
    tile('/seattle-drawbridges/', 'bridge', 'Seattle Drawbridges', 'Live status for Ballard, Fremont, Montlake and more.'),
  ].join('\n          ')}
        </div>
        <p class="hs-more">Also: <a href="/road-conditions/">Road conditions by state</a><a href="/passes/siskiyou/">Siskiyou Summit</a><a href="/chain-laws/">Chain laws</a><a href="/rest-areas/">Rest area rules</a><a href="/seasonal/">Seasonal closures</a></p>
      </div>
    </section>

    `);
const guides = maps.slice(maps.indexOf('<details class="more-guides">'), maps.indexOf('</details>') + 10);
if (!guides.includes('all highway guides')) throw new Error('guides list changed');

// 3. The app
const shot = (n, alt, b, p) => `<figure><figcaption><b>${b}</b><span>${p}</span></figcaption><img loading="lazy" decoding="async" src="/assets/home/${n}.webp" width="640" height="1070" alt="${alt}"></figure>`;
cut('<!-- ============== WHAT IT SHOWS ============== -->', '<section data-panel="home" id="faq">', `<!-- ============== THE APP ============== -->
    <section data-panel="home" class="hs-app" id="the-app">
      ${pic('night', 'hs-night', 'loading="lazy" decoding="async"')}
      <div class="hs-w">
        <h2>Mile markers and DOT alerts on your phone</h2>
        <p class="hs-sub">Also on CarPlay &amp; Android Auto</p>
        <div class="hs-ph" tabindex="0" role="group" aria-label="App screens">
          ${shot('app-mile', 'Mile tab showing I-90 East, mile 54.7', 'Your mile marker.', 'Shown to a tenth of a mile, with the next exit.')}
          ${shot('app-alerts', 'Chains required alert on I-90', 'Alerts ahead.', 'Live state DOT reports on chain requirements, crashes and closures.')}
          ${shot('app-wind', 'Map showing 32 mph wind on I-80 between mile 249 and 279', 'Wind on your highway.', 'Orange shows strong wind. The bar shows wind speed and mile markers.')}
        </div>
      </div>
    </section>

    ${report.replace('</section>', `<div class="container">${guides}</div>\n    </section>`)}

    `);

// 4. Styles: old rules for the parts above go, new ones come in.
const css0 = s.indexOf('<style>'), css1 = s.indexOf('</style>', css0);
let css = s.slice(css0, css1); const body = s.slice(css1);
const dead = /^\s*(@media[^{]*\{)?\.(scene|hero-|eyebrow|entr(y|ies)|carousel-|cc-|highway-|location-tool|home-spon|screens)/;
css = css.split('\n').filter((l) => !(dead.test(l) && !/\.price|\.btn|\.linkrow|\.more-guides/.test(l)) && !/^\s*(@media[^{]*\{)?#livemaps/.test(l) && !/^\s*background:linear-gradient\(180deg,var\(--sky1\)/.test(l)).join('\n');
for (const c of ['hero-', 'entry', 'entries', 'carousel-', 'cc-phone', 'highway-tools', 'location-tool', 'home-spon', 'class="scene"', 'class="eyebrow']) if (body.includes(c.startsWith('class') ? c : `class="${c}`)) throw new Error('still used: ' + c);
s = s.slice(0, css0) + css + `
    /* ---- sky and glass first screens (2026-12-30) ---- */
    :root{--paper:#f4f8fa;--paper2:#edf4f7;--rule:#c3cfd6;--hi:#0B1420;--hi2:#33424f}
    .hs-w{width:min(1200px,100% - 40px);margin-inline:auto}
    .hs-hero{position:relative;display:flex;flex-direction:column;color:var(--hi);background:#7DB7E2;padding-top:12px}
    .hs-sky,.hs-night{position:absolute;inset:0;overflow:hidden;display:block}
    .hs-sky img,.hs-night img{display:block;width:100%;height:100%;max-width:none;object-fit:cover;object-position:50% 100%}
    .hs-hero h1,.hs-maps h2,.hs-maps h3,.hs-app h2,.hs-card strong{font-family:var(--serif);font-weight:600;line-height:1.08;letter-spacing:-.01em;text-wrap:balance}
    .hs-top{position:relative;padding:0;flex:1;display:flex}
    .hs-first{position:relative;min-height:556px;padding-bottom:64px}
    .hs-copy{position:relative;z-index:1;padding-top:clamp(36px,7vh,84px);max-width:700px}
    .hs-hero h1{font-size:clamp(34px,4.7vw,58px)}
    .hs-copy p{font-size:19px;line-height:1.55;margin:18px 0 0;max-width:30em}
    .hs-btns{display:flex;flex-wrap:wrap;gap:12px;margin-top:26px}
    .hs-b{display:inline-flex;align-items:center;min-height:54px;padding:0 24px;border-radius:18px;font-weight:700;font-size:17px;text-decoration:none;background:#f0ab1d;color:#17130a;box-shadow:0 8px 22px rgba(11,20,32,.22)}
    .hs-g{background:rgba(250,252,253,.72);color:var(--hi);border:1px solid rgba(255,255,255,.6);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px)}
    .hs-b:active,.hs-card:active,.hs-tile:active{transform:scale(.985)}
    .hs-hero a:focus-visible,.hs-hero button:focus-visible,.hs-dock a:focus-visible,.hs-maps a:focus-visible{outline:3px solid #1769d1;outline-offset:3px}
    .hs-roy{position:absolute;right:3%;bottom:92px;height:270px;width:auto;filter:drop-shadow(0 10px 8px rgba(0,0,0,.25))}
    .hs-dock{position:relative;z-index:2;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-top:-56px;padding:0}
    .hs-card,.hs-tile{display:flex;border-radius:18px;color:var(--hi);text-decoration:none;border:1px solid rgba(255,255,255,.9);box-shadow:0 1px 0 rgba(11,20,32,.12),0 12px 32px rgba(11,20,32,.12);transition:transform .2s ease-out,box-shadow .2s ease-out}
    @media(hover:hover){.hs-card:hover,.hs-tile:hover{transform:translateY(-4px);box-shadow:0 20px 44px rgba(11,20,32,.18)}}
    .hs-card{align-items:center;gap:14px;padding:10px;background:#fff}
    .hs-card img{width:92px;height:92px;flex:none;border-radius:12px;object-fit:cover}
    .hs-card>span{min-width:0}.hs-card strong{display:block;font-size:17px}
    .hs-card span span{display:block;color:var(--hi2);font-size:14px;line-height:1.45;margin-top:3px}
    .hs-maps{padding:44px 0 54px;background:linear-gradient(#f4f8fa,#edf4f7);color:var(--hi);margin-top:-1px}
    .hs-maps h2,.hs-app h2{font-size:clamp(32px,4.4vw,50px);margin:0}
    .hs-sub{color:var(--hi2);font-size:19px;line-height:1.55;margin:12px 0 30px;max-width:36em}
    .hs-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
    .hs-tile{align-items:flex-start;gap:13px;padding:15px 16px;background:rgba(255,255,255,.86)}
    .hs-tile>span{min-width:0}.hs-tile h3{font-size:18px}
    .hs-tile p{color:var(--hi2);font-size:14.5px;line-height:1.45;margin:3px 0 0}
    .hs-tile svg{flex:none;width:40px;height:40px;border-radius:12px;padding:9px;background:linear-gradient(#d5e9f4,#b3d3e4);color:#133c52}
    .hs-more{margin:14px 0 0;font-size:15px;color:var(--hi2)}
    .hs-more a{display:inline-flex;align-items:center;min-height:44px;margin-left:16px;color:inherit;font-weight:600}
    .hs-app{position:relative;overflow:hidden;color:#fff;background:#0a1d30;border-radius:32px 32px 0 0;padding:36px 0 0;margin-top:-32px}
    .hs-app .hs-w{position:relative}.hs-app .hs-sub{color:#d3dce2;margin:8px 0 22px}.hs-app h2{color:#fff}
    .hs-ph{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:24px;align-items:stretch}
    .hs-ph figure{margin:0;display:flex;flex-direction:column;min-width:0}
    .hs-ph figcaption{flex:1;padding:16px 20px;border-radius:20px;background:rgba(12,22,32,.62);border:1px solid rgba(255,255,255,.2)}
    .hs-ph b{display:block;font-size:19px;line-height:1.3;margin-bottom:4px}
    .hs-ph span{display:block;color:#d3dce2;font-size:16px;line-height:1.45}
    .hs-ph img{display:block;flex:none;width:min(270px,100%);height:auto;aspect-ratio:270/430;object-fit:cover;object-position:top;margin:18px auto 0;border-radius:34px 34px 0 0;border:7px solid #0a141c;border-bottom:0;box-shadow:0 0 0 1px rgba(255,255,255,.25),0 -10px 60px rgba(90,180,210,.25)}
    .home-report .more-guides{margin-top:14px}.home-report .more-guides summary{min-height:44px;display:flex;align-items:center;gap:6px}
    @media(min-width:641px){.hs-card>span{align-self:flex-start;padding-top:8px}}
    [data-panel="home"] .container{width:min(1200px,100% - 40px);max-width:none;padding-inline:0}
    .hs-hero .mc-ts{border-color:rgba(11,20,32,.22);border-radius:12px}
    /* shared header as a glass bar, this page only */
    .hs-hero .mc-site-header{top:12px;width:min(1200px,100% - 40px);margin:0 auto;border:1px solid rgba(255,255,255,.6);border-radius:20px;background:rgba(250,252,253,.72);color:var(--hi);box-shadow:0 6px 24px rgba(11,20,32,.12);-webkit-backdrop-filter:blur(18px) saturate(1.5);backdrop-filter:blur(18px) saturate(1.5)}
    .hs-hero .mc-site-header .mc-header-inner{min-height:58px;padding:0 10px 0 16px}
    .hs-hero .mc-site-header .mc-brand,.hs-hero .mc-site-header .mc-primary-nav a,.hs-hero .mc-site-header .mc-primary-nav a:hover{color:var(--hi)}
    .hs-hero .mc-site-header .mc-primary-nav a[aria-current]{color:#0f5a3b}
    .hs-hero .mc-site-header .mc-primary-nav .mc-nav-cta,.hs-hero .mc-site-header .mc-primary-nav .mc-nav-cta:hover{background:var(--hi);border:0;border-radius:14px;color:#fff;padding:0 16px;font-size:14px}
    .hs-hero .mc-site-header .mc-nav-toggle{border:0;color:var(--hi)}
    .hs-hero .mc-site-header a:focus-visible,.hs-hero .mc-site-header button:focus-visible{outline-color:#1769d1}
    @media(max-width:1152px){
      .hs-hero .mc-site-header .mc-primary-nav{top:66px;background:#fff;color:var(--hi);border:0;border-radius:18px;max-height:calc(100vh - 100px);max-height:calc(100dvh - 100px)}
      .hs-hero .mc-site-header .mc-primary-nav a{border-bottom-color:rgba(11,20,32,.1)}
      .hs-hero .mc-site-header .mc-primary-nav .mc-nav-cta{padding:10px 16px}
    }
    @media(max-width:1000px){
      .hs-first{min-height:446px}.hs-roy{height:215px;bottom:86px}.hs-copy{padding-top:36px}
      .hs-dock,.hs-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
    }
    @media(min-width:641px) and (max-width:1000px){.hs-ph{gap:14px}.hs-ph figcaption{padding:14px}.hs-ph b{font-size:17px}.hs-ph span{font-size:15px}}
    @media(max-width:640px){
      .hs-first{min-height:476px;padding-bottom:52px}.hs-copy{padding-top:34px}.hs-copy p{font-size:17px}
      .hs-roy{height:138px;bottom:58px;right:-6px}
      .hs-dock{width:calc(100% - 32px);margin-top:-40px;gap:10px}
      .hs-card{flex-direction:column;align-items:flex-start;gap:8px}.hs-card img{width:72px;height:72px}.hs-card strong{font-size:clamp(12.5px,4vw,16px);white-space:nowrap}
      .hs-maps{padding:32px 0 46px}.hs-grid{grid-template-columns:minmax(0,1fr)}.hs-more{display:flex;flex-wrap:wrap;align-items:center;column-gap:16px}.hs-more a{margin:0}
      .hs-app{border-radius:24px 24px 0 0;padding-top:28px}
      .hs-ph{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;margin-inline:-20px;padding-inline:20px;scrollbar-width:none}.hs-ph::-webkit-scrollbar{display:none}
      .hs-ph figure{flex:0 0 78%;scroll-snap-align:center}
    }
    ` + s.slice(css1);
writeFileSync(F, s);
console.log('homepage built,', s.length, 'bytes');

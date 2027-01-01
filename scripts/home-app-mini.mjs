#!/usr/bin/env node
// home-app-mini.mjs: the homepage app section as one short row (Leah, 2026-12-31: "this is too big and in face").
// Replaces the dark full-width band and its three tall phones. The app button stays at the top of the page only.
// Small pictures are assets/home/app-*-sm.webp, cut from the top 930px of app-*.webp at 234 x 340. A second run changes nothing.
import { readFileSync, writeFileSync } from 'node:fs';
const F = new URL('../index.html', import.meta.url);
let s = readFileSync(F, 'utf8');
if (s.includes('class="hs-mini"')) { console.log('home-app-mini: 0 changed'); process.exit(0); }
const swap = (re, to) => { const m = s.match(new RegExp(re.source, 'gm')); if (!m || m.length !== 1) throw new Error(`${m ? m.length : 0} of ${re}`); s = s.replace(m[0], () => to); };
const P = ' <em>Premium</em>';
const tile = (n, alt, b, p, tag = '') => `<li><img loading="lazy" decoding="async" src="/assets/home/app-${n}-sm.webp" width="234" height="340" alt="${alt}"><span><b>${b}${tag}</b><span>${p}</span></span></li>`;
swap(/    <section data-panel="home" class="hs-app" id="the-app">[\s\S]*?<\/section>\n/, `    <section data-panel="home" class="hs-mini" id="the-app">
      <div class="hs-w">
        <div class="hs-mh"><h2>In the MileCheck app</h2><p>Also on CarPlay &amp; Android Auto</p></div>
        <ul>
          ${tile('mile', 'Mile tab showing I-90 East, mile 54.7', 'Your mile marker', 'Shown to a tenth of a mile, with the next exit.')}
          ${tile('alerts', 'Chains required alert on I-90', 'Alerts ahead', 'Chain requirements, crashes and closures.', P)}
          ${tile('wind', 'Map showing strong wind in orange on I-80', 'Wind on your highway', 'Orange shows strong wind.', P)}
        </ul>
      </div>
    </section>
`);
swap(/^    \.hs-ph\{display:grid[\s\S]*?^    \.hs-ph img\{.*\n/, `    .hs-mini{padding:0 0 4px;background:#edf4f7;color:var(--hi)}
    .hs-mh{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 16px;margin:0 0 12px}
    .hs-mh h2{font:600 24px/1.2 var(--serif);margin:0}.hs-mh p{margin:0;font-size:16px;color:var(--hi2)}
    .hs-mini ul{list-style:none;margin:0;padding:12px 20px 0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;background:#fff;border-radius:18px;overflow:hidden;box-shadow:0 1px 0 rgba(11,20,32,.12),0 12px 32px rgba(11,20,32,.1)}
    .hs-mini li{display:flex;align-items:flex-start;gap:14px;min-width:0}
    .hs-mini img{display:block;flex:none;align-self:flex-end;width:76px;height:98px;object-fit:cover;object-position:top;border:3px solid #0a141c;border-bottom:0;border-radius:13px 13px 0 0}
    .hs-mini li>span{min-width:0;padding:6px 0 12px}.hs-mini b{display:block;font-size:17px;line-height:1.3}.hs-mini b+span{display:block;margin-top:3px;font-size:15px;line-height:1.4;color:var(--hi2)}
    .hs-mini em{display:inline-block;font:600 13px/1.4 var(--sans);color:#6b4700;background:#ffefc9;border-radius:6px;padding:0 6px;vertical-align:1px}
`);
swap(/^    @media\(min-width:641px\) and \(max-width:1000px\)\{\.hs-ph\{.*\n/, '');
swap(/^      \.hs-ph\{display:flex;.*\n      \.hs-ph figure\{.*\n/, `      .hs-mini ul{gap:8px;padding:14px 10px 12px}.hs-mini li{flex-direction:column;align-items:center;gap:8px;text-align:center}
      .hs-mini img{width:66px;height:84px;align-self:center;border-bottom:3px solid #0a141c;border-radius:12px}.hs-mini li>span{padding:0}.hs-mini b{font-size:15px}.hs-mini b+span{display:none}
`);
swap(/\.hs-maps\{padding:44px 0 54px;/, '.hs-maps{padding:44px 0 26px;');
swap(/\.hs-maps\{padding:32px 0 46px\}/, '.hs-maps{padding:32px 0 20px}');
if (/\.hs-ph\b|class="hs-ph"/.test(s)) throw new Error('old phone styles left: ' + s.match(/.*\.hs-ph.*/)?.[0].slice(0, 120));
writeFileSync(F, s); console.log('home-app-mini: 1 changed');

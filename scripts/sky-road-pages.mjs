#!/usr/bin/env node
// sky-road-pages.mjs: the look and order of /closures/ and the 50 state /road-conditions/ pages (Leah, 2026-12-30).
// Her order: closed right now (with chain rules and truck bans), the map, closed for winter, long-term closures, app box,
// then the rest. No search box, count or in-view list on these maps, no app banner on top, the sponsor strip above the menu.
// It reads the pieces out of a page and puts them back in that order, so it can run on a fresh page from
// gen-road-conditions-pages.js or on one it already did. A second run changes nothing. Any missing piece stops the run.
//   node scripts/sky-road-pages.mjs
import fs from 'node:fs';
import { createRequire } from 'node:module';
const RN = createRequire(import.meta.url)('../assets/road-now.js');
const V = '20261230-1';
const COPY = {
  stateSub: 'Emergency closures and chain requirements, interstates first.',
  natSub: 'Emergency closures, truck bans and chain requirements on interstates.',
  appTitle: 'See your mile marker in the app',
  natApp: 'Road closures can be posted by mile marker. MileCheck shows the mile marker you are passing, even offline, in all 50 states. Closure alerts on your route are part of MileCheck Premium and need a connection.',
};
const CHAIN = { AK: 'arizona-new-mexico-alaska', AZ: 'arizona-new-mexico-alaska', NM: 'arizona-new-mexico-alaska' };
for (const c of ['CA', 'CO', 'ID', 'MD', 'MT', 'NV', 'NY', 'OR', 'PA', 'SD', 'UT', 'VT', 'WA', 'WY']) CHAIN[c] = RN.NAMES[c].toLowerCase().replace(/ /g, '-');
// States whose feed carries chain or traction rules MileCheck reads. Elsewhere the empty box does not mention chains.
const READS_CHAINS = new Set(['WA', 'OR', 'ID', 'CO', 'UT', 'MT', 'AK', 'CA']);
const SPONSOR = '<!-- sky:sponsor --><div class="mc-sponsor-bar" role="region" aria-label="Sponsor">One business can sponsor this slot. <a href="/sponsor/#audience" target="_blank" rel="noopener">See who uses MileCheck</a></div><!-- /sky:sponsor -->';
const BAND = '<!-- sky:band --><picture class="sky-band" aria-hidden="true"><source media="(max-width:640px)" srcset="/assets/home/sky-sm.webp" width="860" height="1120"><source media="(max-width:1000px)" srcset="/assets/home/sky-md.webp" width="1600" height="848"><img src="/assets/home/sky-xl.webp" width="2000" height="640" alt="" fetchpriority="high"></picture><!-- /sky:band -->';
const HEAD = `<!-- sky:head --><link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/sky-page.css?v=${V}"><!-- /sky:head -->`;
let s, file;
const die = (m) => { throw new Error(`${file}: ${m}`); };
// The element that starts at i, by counting its own tag.
function elAt(i) {
  const tag = /^<(\w+)/.exec(s.slice(i, i + 20))[1], re = new RegExp(`<${tag}\\b|</${tag}>`, 'g'); re.lastIndex = i; let d = 0, m;
  while ((m = re.exec(s))) { d += m[0][1] === '/' ? -1 : 1; if (!d) return s.slice(i, m.index + m[0].length); }
  die(`<${tag}> at ${i} is not closed`);
}
function cut(start, { opt = false, end } = {}) {
  const n = s.split(start).length - 1; if (!n && opt) return ''; if (n !== 1) die(`${n} of ${start}`);
  const i = s.indexOf(start); let out;
  if (end) { const j = s.indexOf(end, i); if (j < 0) die(`no ${end}`); out = s.slice(i, j + end.length); } else out = elAt(i);
  s = s.slice(0, i) + s.slice(i + out.length); return out;
}
function put(from, to, n = 1) { const c = s.split(from).length - 1; if (c !== n) die(`${c} of ${from.slice(0, 80)}`); s = s.split(from).join(to); }
function once(to, from) { if (!s.includes(to)) put(from, to); }
function shell() {
  s = s.replace(/<!-- sky:(\w+) -->[\s\S]*?<!-- \/sky:\1 -->\n?/g, '');
  put('</head>', HEAD + '\n</head>');
  const skip = '<a class="skip-link" href="#main-content">Skip to content</a>';
  if (s.includes(skip)) put(skip, `${skip}\n${BAND}${SPONSOR}`); else put('<body>', `<body>\n${BAND}${SPONSOR}`);
}
const tidy = (h) => h.replace(/^\s*\n/gm, '');
const JS = `<!-- sky:js --><script src="/assets/road-now.js?v=${V}"></script><!-- /sky:js -->\n`;

function state(slug) {
  shell();
  const m = /var ST="(\w\w)",DOT="([^"]+)",DOTURL="([^"]+)"/.exec(s) || die('no ST'); const [, st, dot, url] = m, name = RN.NAMES[st];
  cut('<!-- statenow:start -->', { opt: true, end: '<!-- statenow:end -->' });
  let now = cut('<!-- roadnow:start -->', { opt: true, end: '<!-- roadnow:end -->' }), long = cut('<!-- roadlong:start -->', { opt: true, end: '<!-- roadlong:end -->' });
  const law = CHAIN[st] ? ` <a href="/chain-laws/${CHAIN[st]}/" target="_blank" rel="noopener">${name} chain law</a>` : '';
  if (!now) now = `<!-- roadnow:start --><section class="rn" data-state="${st}" data-dot="${dot}" data-url="${url}"${READS_CHAINS.has(st) ? ' data-chains' : ''} aria-labelledby="rn-h">
<h2 id="rn-h">Closed right now</h2>
<p class="rn-sub">${COPY.stateSub}</p>
<div class="rn-b" aria-live="polite"><div class="rn-none"><b>Loading the ${dot} feed.</b><span>If this stays here, check <a href="${url}" target="_blank" rel="noopener">${dot}</a>.</span></div></div>
<p class="rn-foot"><span class="rn-s"></span>${law}</p>
</section><!-- roadnow:end -->`;
  if (!long) long = `<!-- roadlong:start --><div class="rn-two" hidden><section class="rn-box rn-winter-box" hidden><h2>Closed for winter</h2><div class="rn-r"></div></section><section class="rn-box rn-long-box" hidden><h2>Long-term closures</h2><div class="rn-r"></div></section></div><!-- roadlong:end -->`;
  const cta = cut(s.includes('<div data-card-moved="1" class="cta">') ? '<div data-card-moved="1" class="cta">' : '<div class="cta">').replace(' data-card-moved="1"', '').replace(/<h3>[^<]*<\/h3>/, `<h3>${COPY.appTitle}</h3>`);
  const main = '<div id="main-content" class="rc-wrap" tabindex="-1">'; if (s.split(main).length !== 2) die('no main');
  const at = s.indexOf(main), wrap = elAt(at); s = s.slice(0, at) + '@@MAIN@@' + s.slice(at + wrap.length);
  const rest = s; s = wrap.slice(main.length, -6);
  const eyebrow = cut('<p class="rc-eyebrow">'), h1 = cut('<h1>'), lede = cut('<p class="rc-lede">'), map = cut('<div class="rc-mapbox">'), legend = cut('<div class="rc-legend"'), official = cut('<div class="rc-official">');
  let plow = cut('<div class="rn-plow">', { opt: true });
  const box = cut('<div class="rc-list">', { opt: true });
  if (box.includes('rcPlowCount')) {
    const keep = s; s = box; const lab = cut('<label>'); s = keep;
    plow = `<div class="rn-plow"><span>Snowplows <span id="rcPlowCount">loading</span></span>${lab}<span id="rcPlowNote" style="display:none"></span></div>`;
  }
  // What is left is the small links and notes other scripts own. Keep their markers and order.
  const extra = tidy(s.replace(/<div class="(?:rc-live|rc-side|rn-below)">/g, '').replace(/<\/div>\s*$/g, '')).replace(/(?:\s*<\/div>)+\s*$/, (x) => x);
  let open = (extra.match(/<div\b/g) || []).length, close = (extra.match(/<\/div>/g) || []).length, left = extra;
  while (close > open) { const i = left.lastIndexOf('</div>'); left = left.slice(0, i) + left.slice(i + 6); close--; }
  if (open !== close) die(`uneven leftovers ${open}/${close}`);
  s = rest.replace('@@MAIN@@', () => `${main}
    ${eyebrow}
    ${h1}
    ${now}
    <div class="rc-live">
      ${map}
    </div>
    <div class="rn-below">
      ${[legend, plow, long, cta, lede, tidy(left).trim(), official].filter(Boolean).join('\n      ')}
    </div>
  </div>`);
  // The map script: no list, no count, no search. It hands its feed to road-now.js.
  s = s.replace(/^ {2}var listed=list\.filter[^\n]*\n {2}if\(!listed\.length\)[^\n]*\n {2}else rows\.innerHTML=[^\n]*\n/m, '')
    .replace(/^ {2}count\.textContent=[^\n]*\n/m, '').replace(/^rows\.addEventListener\('click'[^\n]*\n/m, '')
    .replace(/^ {4}if\(!last\)rows\.innerHTML=[^\n]*\n/m, "    if(window.MCRoadNow&&MCRoadNow.fail)MCRoadNow.fail();\n")
    .replace(",rows=document.getElementById('rcRows'),count=document.getElementById('rcCount')", '')
    .replace("window.mcExtraLayers={state:ST,on:['mileposts']};", "window.mcExtraLayers={state:ST,on:['mileposts'],search:false};");
  once("throw new Error('unexpected payload');\n    if(window.MCRoadNow&&MCRoadNow.feed)MCRoadNow.feed(d);", "throw new Error('unexpected payload');");
  for (const w of ['search:false', 'MCRoadNow.feed(d)', 'MCRoadNow.fail()']) if (s.split(w).length !== 2) die(`map script: ${w}`);
  if (/\b(?:rows|count)\.(?:innerHTML|textContent|addEventListener)|rcRows|rcCount/.test(s)) die('the old list is still wired up');
  const k = s.lastIndexOf('<script', s.indexOf('var ST="')); s = s.slice(0, k) + JS + s.slice(k);
  s = s.replaceAll(' are listed as scheduled, and ramp and lane closures sit under the toggle so the list stays readable.', ' show faded, and ramp and lane closures are under the layers button.')
    .replaceAll('closures are listed under the toggle, not as full closures.', 'closures are under the layers button, not shown as full closures.');
}

function closures() {
  shell();
  cut('<!-- app-block:start -->', { opt: true, end: '<!-- app-block:end -->' }); cut('<p class="sub">', { opt: true });
  cut('<!-- roadnow:start -->', { opt: true, end: '<!-- roadnow:end -->' });
  const now = `<!-- roadnow:start --><section class="rn" data-national aria-labelledby="rn-h">
<h2 id="rn-h">Interstates closed right now</h2>
<p class="rn-sub">${COPY.natSub}</p>
<div class="rn-b" aria-live="polite"><div class="rn-none"><b>Reading the state DOT feeds.</b><span>If this stays here, pick a state below.</span></div></div>
<p class="rn-foot"><span class="rn-s"></span> <a href="/chain-laws/" target="_blank" rel="noopener">Chain laws by state</a></p>
</section><!-- roadnow:end -->`;
  const big = cut('<!-- big:start -->', { end: '<!-- big:end -->' });
  const pick = cut('<div class="state-sel">'), cta = cut('<div class="cl-cta">').replace(/<h3>[^<]*<\/h3>/, `<h3>${COPY.appTitle}</h3>`).replace(/<p>[\s\S]*?<\/p>/, `<p>${COPY.natApp}</p>`), map = cut('<div class="cl-mapbox">');
  cut('<div class="rn-pick">', { opt: true }); cut('<div class="rn-app">', { opt: true }); cut('<div class="cl-wrap">');
  const h1 = s.indexOf('</h1>') + 5; s = s.slice(0, h1) + '\n    ' + now + s.slice(h1);
  put('<div class="cl-notes">', `<div class="rn-pick">${pick}</div>
  <div class="cl-wrap">
    ${map}
  </div>
  <div class="rn-app">${big}${cta}</div>
  <div class="cl-notes">`);
  s = s.replace(/\n(?:[ \t]*\n){2,}/g, '\n\n');
  // The map script: no list, no in-view count, no search.
  s = s.replace("window.mcExtraLayers={state:'ALL'};", "window.mcExtraLayers={state:'ALL',search:false};").replace('const NO_FEED=new Set(["WY","RI"]);', 'const NO_FEED=new Set();');
  s = s.replace(/\n {4}document\.getElementById\("clRows"\)\.innerHTML=`[^`]*`;/g, '');
  s = s.replace(/ {4}bs\.textContent=inView\.length\n {6}\? [^\n]*\n {6}: failedNote;\n/, '    bs.textContent=failedNote;\n');
  s = s.replace(/ {4}bs\.className="bigstatus";\n {4}bs\.textContent=inView\.length\?[^\n]*\n {4}if\(!inView\.length\)[^\n]*\n/, '    bs.className="bigstatus off";bs.textContent="";\n');
  s = s.replace(/\n {2}const rows=document\.getElementById\("clRows"\);[\s\S]*?\n\}\nlet busy=false;/, '\n}\nlet busy=false;');
  s = s.replace('.bigstatus.hint{top:50%', '.bigstatus.off{display:none}.bigstatus.hint{top:50%').replace('.bigstatus.off{display:none}.bigstatus.off{display:none}', '.bigstatus.off{display:none}');
  if (/clRows|in view"|cl-list"/.test(s.slice(s.indexOf('<body')))) die('the old list is still wired up');
  if (!s.includes('search:false') || !s.includes('bs.textContent=failedNote;')) die('map script');
  const k = s.lastIndexOf('<script', s.indexOf("const map=L.map('clmap'")); s = s.slice(0, k) + JS + s.slice(k);
}

let changed = 0, seen = 0;
const run = (f, fn) => { file = f; const o = s = fs.readFileSync(f, 'utf8'); fn(); seen++; if (s !== o) { fs.writeFileSync(f, s); changed++; } };
run('closures/index.html', closures);
for (const st of Object.values(RN.NAMES)) { const slug = st.toLowerCase().replace(/ /g, '-'); run(`road-conditions/${slug}/index.html`, () => state(slug)); }
console.log(`sky road pages: ${changed} changed of ${seen}`);

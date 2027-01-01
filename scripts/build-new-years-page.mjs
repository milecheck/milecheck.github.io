#!/usr/bin/env node
// build-new-years-page.mjs: builds blog/new-years-eve-2026.html and the links to it.
// The page shell (head, header, sign-up box, footer, live NWS alert table) comes from
// blog/thanksgiving-2026.html. The words live in scripts/new-years/body.html.
// Every replacement must match the exact number of times given, or nothing is written.
// Safe to run again: links already in place are left alone.
//   node scripts/build-new-years-page.mjs          write the files
//   node scripts/build-new-years-page.mjs --check  exit 1 if anything would change
import fs from 'node:fs';
import assert from 'node:assert/strict';

const CHECK = process.argv.includes('--check');
const SLUG = 'blog/new-years-eve-2026.html', URL_ = 'https://milecheckapp.com/' + SLUG;
const TITLE = "What will the roads be like for New Year's Eve 2026?";
const DESC = "Worst times to drive Dec. 30 to Jan. 3, the Sierra storm on I-80 and US-50, city road closures on New Year's Eve, and states pausing construction.";
const DATE = '2026-12-30';
const read = f => fs.readFileSync(f, 'utf8');
const out = new Map();
const count = (s, a) => s.split(a).length - 1;
function swap(s, from, to, n = 1) {
  assert.equal(count(s, from), n, `expected ${n} of ${JSON.stringify(from.slice(0, 80))}, found ${count(s, from)}`);
  return s.split(from).join(to);
}
function between(s, a, b) {
  assert.equal(count(s, a), 1, 'start marker: ' + a); const i = s.indexOf(a), j = s.indexOf(b, i);
  assert.ok(j > i, 'end marker: ' + b); return s.slice(i, j + b.length);
}

const shell = read('blog/thanksgiving-2026.html');
const i80 = read('driving-conditions-i-80-christmas-2026/index.html');
let body = read('scripts/new-years/body.html');
body = swap(body, '<!--SIGNUPCTA-->', between(shell, '<!-- signupcta:start -->', '<!-- signupcta:end -->'));
body = swap(body, '<!--STATEGRID-->', between(shell, '<ul class="state-grid">', '</ul>'));

let p = shell;
p = swap(p, between(p, '      <p class="article-eyebrow">', '    </div>\n  </main>'), body.trimEnd() + '\n  </main>');
p = swap(p, between(p, '<title>', '</title>'), `<title>${TITLE} | MileCheck</title>`);
const oldDesc = between(p, '<meta name="description" content="', '">').slice(34, -2);
const oldTitle = 'What are the roads like for Thanksgiving 2026?';
const ld = [...p.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)];
assert.equal(ld.length, 2);
const art = JSON.parse(ld[0][1]);
assert.equal(art['@type'], 'NewsArticle');
Object.assign(art, { headline: TITLE, description: DESC, about: "New Year's Eve 2026 road travel", datePublished: DATE, dateModified: DATE, mainEntityOfPage: URL_, '@id': URL_ + '#newsarticle' });
const faqOld = JSON.parse(ld[1][1]); assert.equal(faqOld['@type'], 'FAQPage');
// FAQ answers are the first paragraph under each question, so the two cannot drift apart.
const strip = h => h.replace(/<[^>]+>/g, '').replace(/&middot;/g, '·').replace(/&amp;/g, '&').trim();
const ask = ['When is the worst time', 'Are I-80 and US-50 open', 'Do I need chains', "How many New Year's crash deaths", 'Are ferries and border crossings'];
const faq = { ...faqOld, mainEntity: ask.map(q => {
  const m = body.match(new RegExp(`<h2 class="rc">(${q}[^<]*)</h2>\\s*<p>(.*?)</p>`)); assert.ok(m, 'FAQ: ' + q);
  return { '@type': 'Question', name: m[1], acceptedAnswer: { '@type': 'Answer', text: strip(m[2]) } };
}) };
for (const k of ['@id', 'mainEntityOfPage', 'url']) if (typeof faq[k] === 'string') faq[k] = faq[k].replace('thanksgiving-2026.html', 'new-years-eve-2026.html');
p = swap(p, ld[0][0], `<script type="application/ld+json">${JSON.stringify(art)}</script>`);
p = swap(p, ld[1][0], `<script type="application/ld+json">${JSON.stringify(faq)}</script>`);
p = swap(p, `content="${oldDesc}"`, `content="${DESC}"`, 2);
p = swap(p, `content="${oldTitle}"`, `content="${TITLE}"`);
p = swap(p, `<meta property="og:url" content="https://milecheckapp.com/blog/thanksgiving-2026.html">`, `<meta property="og:url" content="${URL_}">`);
p = swap(p, `<link rel="canonical" href="https://milecheckapp.com/blog/thanksgiving-2026.html">`, `<link rel="canonical" href="${URL_}">`);
p = swap(p, 'blog-thanksgiving-2026', 'blog-new-years-eve-2026', 2);
// Live alert table: last day of this holiday, California first, its own saved choice.
p = swap(p, "LAST_DAY='2026-11-30'", "LAST_DAY='2027-01-03'");
p = swap(p, "KEY='mc-tg-wx-state'", "KEY='mc-ny-wx-state'");
p = swap(p, "var state='WA'", "var state='CA'");
p = swap(p, 'on the Thanksgiving day table', "on the New Year's day table");
// California can have dozens of alerts at once. Show one line per alert type, with the latest end time.
p = swap(p, "row.getAttribute('data-date'),now,tz),r=slot(row)", "row.getAttribute('data-date'),now,tz),r=slot(row),g={}");
p = swap(p, "        td.textContent='';\n", `        td.textContent='';
        list.forEach(function(x){var h=g[x.event];if(!h){g[x.event]=h={event:x.event,severity:x.severity,areaDesc:x.areaDesc,end:x.end,n:0};}h.n++;if(x.end>h.end)h.end=x.end;});
        list=Object.keys(g).map(function(k){return g[k];});var more=list.length-3;list=list.slice(0,3);\n`);
p = swap(p, "+' · '+A.formatUntil(x.end,tz)", "+(x.n>1?' and other areas':'')+' · '+A.formatUntil(x.end,tz)");
// Three lines a day at most, then a link to the rest.
p = swap(p, "        td.appendChild(wrap);r.hidden=false;", `        if(more>0){var m=document.createElement('a');m.href='https://www.weather.gov/';m.target='_blank';m.rel='noopener';m.className='wx-more';m.textContent=more+' more alert '+(more>1?'types':'type')+' at weather.gov';wrap.appendChild(m);}
        td.appendChild(wrap);r.hidden=false;`);
// Map of winter alerts on I-80, same parts as the Christmas interstate guides.
const leaf = '<link rel="stylesheet" href="/assets/vendor/leaflet@1.9.4/leaflet.css"><script src="/assets/vendor/leaflet@1.9.4/leaflet.js" defer></script>';
assert.equal(count(i80, leaf), 1);
const warn = i80.match(/<script[^>]*src="\/assets\/christmas-warnings\.js[^>]*><\/script>/); assert.ok(warn);
const xw = between(i80, '<style>.xw{', '</style>');
const warnTag = warn[0].replace(/christmas-warnings\.js[^"]*/, 'christmas-warnings.js?v=20261230-ny');
p = swap(p, '  </style>\n  <script src="/assets/new-tab.js', `    .rc-live a{display:inline-block;padding:12px 0;}\n    .wx-more{display:inline-block;padding:12px 0;font-size:14px;}\n    .tg td:first-child a{white-space:normal;}\n    @media (max-width:600px){.tg td:first-child{white-space:normal;min-width:92px;}.tg-wrap .tg{font-size:14px;}.tg th,.tg td{padding:10px 9px;}}\n  </style>\n  ${leaf}${xw}${warnTag}\n  <script src="/assets/new-tab.js`);
const left = [...p.replace(body, '').matchAll(/thanksgiving[^"'\s<]*/gi)].map(m => m[0]).filter(x => !/^thanksgiving-advisories\.js/.test(x));
assert.deepEqual(left, [], 'Thanksgiving words left over');
out.set(SLUG, p);

function edit(f, already, fn) { const s = read(f); out.set(f, s.includes(already) ? s : fn(s)); }
for (const c of [5, 40, 70, 80, 90]) edit(`driving-conditions-i-${c}-christmas-2026/index.html`, 'new-years-eve-2026.html', s => {
  const h = `<h2>Are there winter warnings on I-${c} right now?</h2>`;
  return swap(s, h, `<p>Driving for New Year's? <a href="/${SLUG}">${TITLE}</a></p>\n${h}`);
});
edit('blog/thanksgiving-2026.html', 'new-years-eve-2026.html', s =>
  swap(s, 'what happened on U.S. roads over Thanksgiving 2026</a>.</p>', `what happened on U.S. roads over Thanksgiving 2026</a>. Next trip: <a href="new-years-eve-2026.html">${TITLE}</a></p>`));
edit('blog/index.html', 'new-years-eve-2026.html', s => {
  const a = '        <a class="article-card" href="are-snow-socks-legal-instead-of-chains.html">';
  return swap(s, a, `        <a class="article-card" href="new-years-eve-2026.html">
          <div class="article-card-meta">
            <span class="article-card-cat">Holiday travel</span>
            <span>December 30, 2026</span>
            <span>5 min read</span>
          </div>
          <h2 class="article-card-title">${TITLE}</h2>
          <p class="article-card-excerpt">${DESC}</p>
          <span class="article-card-readmore">Read</span>
        </a>

${a}`);
});
edit('llms.txt', 'new-years-eve-2026.html', s => {
  const a = "- What's the best time to drive I-5 for Christmas and New Year's 2026?";
  return swap(s, a, `- ${TITLE} ${DESC} ${URL_}\n${a}`);
});
edit('sitemap.xml', 'new-years-eve-2026.html', s => {
  const a = '  <url>\n    <loc>https://milecheckapp.com/blog/thanksgiving-2026.html</loc>';
  return swap(s, a, `  <url>\n    <loc>${URL_}</loc>\n    <lastmod>${DATE}</lastmod>\n    <priority>0.8</priority>\n  </url>\n${a}`);
});

{
  const f = 'search-index.json', s = read(f), j = JSON.parse(s), a = Object.values(j).find(Array.isArray) || j;
  if (!a.some(x => x.u === '/' + SLUG)) {
    const e = JSON.stringify({ u: '/' + SLUG, t: TITLE, d: DESC, h: TITLE, s: 'Blog', l: 'en' });
    assert.ok(s.endsWith('"l":"en"}]}')); out.set(f, s.slice(0, -2) + ',' + e + ']}');
  }
}
let changed = 0;
for (const [f, s] of out) if (!fs.existsSync(f) || read(f) !== s) { changed++; console.log((CHECK ? 'would change ' : 'wrote ') + f); if (!CHECK) fs.writeFileSync(f, s); }
console.log(changed + ' file(s) ' + (CHECK ? 'out of date' : 'written'));
if (CHECK && changed) process.exit(1);

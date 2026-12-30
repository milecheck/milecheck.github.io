#!/usr/bin/env node
// Ski trip articles (12/30) from data/ski-articles.json. The words are ChatGPT's, the sources were opened and checked.
// Head, header and footer come from do-all-wheel-drive-cars-need-chains/. Rerun safe: each page is rewritten whole,
// then finish-pages.mjs adds the site-wide blocks. Also links the pages from /ski/, /gear/, the chain page, the blog
// index and llms.txt, between marker comments.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const SITE = 'https://milecheckapp.com';
const DATE = '2026-12-30', DATE_TEXT = 'December 30, 2026';
const TAG = 'trailapps-20';
const items = JSON.parse(readFileSync('data/ski-articles.json', 'utf8'));
const base = readFileSync('do-all-wheel-drive-cars-need-chains/index.html', 'utf8');
const OLD = 'do-all-wheel-drive-cars-need-chains';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (s) => esc(s).replace(/"/g, '&quot;');
const amz = (q) => `https://www.amazon.com/s?k=${encodeURIComponent(q).replace(/%20/g, '+')}&tag=${TAG}`;
const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;

const CSS = `
    .pick{border:1px solid #E5E5E5;border-radius:14px;padding:16px 18px;margin:12px 0;background:#fff;}
    .pick h3{font-size:18px;margin:0 0 4px;}
    .pick p{margin:0 0 10px;}
    .pick a.pick-buy{display:inline-flex;align-items:center;min-height:44px;padding:0 18px;border-radius:10px;background:#0f7a4f;color:#fff;font-size:15px;}
    .art .aff-line{font-size:14px;color:#5b6670;}
    .art ul.list{margin:0 0 16px;padding-left:22px;list-style:disc;}
    .art ul.list li{font-size:16px;line-height:1.7;color:#2a333b;}
    .art .from{font-size:14px;color:#5b6670;overflow-wrap:anywhere;}
    .art .ski-next a{display:flex;align-items:center;min-height:44px;}`;

function page(a) {
  const url = `${SITE}/${a.slug}/`;
  let head = base.slice(0, base.indexOf('<article id="main-content"'));
  const tail = base.slice(base.indexOf('</article>'));
  const oldTitle = 'Do all-wheel drive cars need chains?';
  const oldDesc = head.match(/<meta name="description" content="([^"]*)"/)[1];
  head = head.split(oldTitle).join(esc(a.title)).split(oldDesc).join(attr(a.description)).split(`/${OLD}/`).join(`/${a.slug}/`);
  // This page's own structured data. link-jsonld.mjs joins it to the site graph afterwards.
  head = head.replace(/\s*<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '');
  const org = { '@type': 'Organization', '@id': `${SITE}/#org`, name: 'MileCheck', url: `${SITE}/` };
  const data = [
    ld({ '@context': 'https://schema.org', '@type': 'Article', '@id': `${url}#article`, headline: a.title, description: a.description, author: org, publisher: { ...org, logo: { '@type': 'ImageObject', url: `${SITE}/apple-touch-icon.png`, width: 180, height: 180 } }, inLanguage: 'en', mainEntityOfPage: url, isPartOf: { '@id': `${SITE}/#website` }, image: `${SITE}/images/og-banner-light.png`, datePublished: DATE, dateModified: DATE }),
    ld({ '@context': 'https://schema.org', '@type': 'FAQPage', '@id': `${url}#faq`, mainEntity: a.faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) }),
    ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'MileCheck', item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name: 'Ski', item: `${SITE}/ski/` }, { '@type': 'ListItem', position: 3, name: a.title, item: url }] }),
  ].join('\n  ');
  head = head.replace('</head>', `  ${data}\n</head>`).replace('.g-related{', `${CSS.trim()}\n    .g-related{`);

  const sec = a.sections.map((x) => `    <h2>${esc(x.h2)}</h2>
${x.paragraphs.map((p) => `    <p>${esc(p)}</p>`).join('\n')}${x.bullets.length ? `\n    <ul class="list">\n${x.bullets.map((b) => `      <li>${esc(b)}</li>`).join('\n')}\n    </ul>` : ''}
    <p class="from">From ${x.sources.map((r) => `<a href="${attr(r.url)}" target="_blank" rel="noopener">${esc(r.label)}</a>`).join(', ')}</p>`).join('\n');
  const gear = a.gear.map((g) => `    <div class="pick"><h3>${esc(g.name)}</h3><p>${esc(g.why)}</p><a class="pick-buy" href="${attr(amz(g.amazon_search))}" target="_blank" rel="sponsored noopener">See it on Amazon</a></div>`).join('\n');
  const others = items.filter((o) => o.slug !== a.slug);
  const body = `<article id="main-content" class="art" tabindex="-1">
    <div class="eyebrow">Ski trip</div>
    <h1>${esc(a.title)}</h1>
    <p class="page-dates" style="font-size:.85em;opacity:.7;margin:.25em 0 1em">Published <time datetime="${DATE}">${DATE_TEXT}</time></p>
    <p class="lede">${esc(a.lede)}</p>
${sec}
    <h2 id="gear">Gear for this</h2>
    <p class="aff-line">Product links go to Amazon. MileCheck earns a commission if you buy through them. The price is the same for you.</p>
${gear}
    <div class="cta">
      <h3>${esc(a.app_title)}</h3>
      <p>${esc(a.app_line)}</p>
      <div class="btns">
        <a class="primary" href="https://apps.apple.com/app/apple-store/id6759212851?pt=128447811&amp;ct=${a.slug}&amp;mt=8" target="_blank" rel="noopener">iOS App Store</a>
        <a class="ghost" href="https://play.google.com/store/apps/details?id=app.milecheck.mobile&amp;referrer=utm_source%3Dmilecheckapp.com%26utm_medium%3Dweb%26utm_campaign%3D${a.slug}" target="_blank" rel="noopener">Google Play</a>
      </div>
    </div>
    <h2>Questions</h2>
    <div class="faq">${a.faq.map((f) => `<details><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('')}</div>
    <h2>Before you drive up</h2>
    <div class="ski-next">
      <a href="/ski/">Ski resort road conditions</a>
      <a href="/passes/">Mountain pass conditions and cameras</a>
      <a href="/chain-laws/">Chain laws by state</a>
      <a href="/best-tire-chains-for-mountain-passes/">Tire chains and snow socks</a>
${others.map((o) => `      <a href="/${o.slug}/">${esc(o.title)}</a>`).join('\n')}
    </div>
  `;
  return head + body + tail;
}

for (const a of items) { mkdirSync(a.slug, { recursive: true }); writeFileSync(`${a.slug}/index.html`, page(a)); }

// Links in from pages people already read.
const S = '<!-- ski-articles:start -->', E = '<!-- ski-articles:end -->';
const links = `${S}<section aria-label="Ski trip guides" style="max-width:760px;margin:24px auto;padding:0 20px;box-sizing:border-box;font-family:Inter,-apple-system,sans-serif"><h2 style="font-size:20px;margin:0 0 6px">Planning a ski trip?</h2>${items.map((a) => `<a href="/${a.slug}/" style="display:flex;align-items:center;min-height:44px;color:#0f6b3f;font-weight:600;font-size:16px;text-decoration:none">${esc(a.title)}</a>`).join('')}</section>${E}`;
for (const f of ['ski/index.html', 'gear/index.html', 'best-tire-chains-for-mountain-passes/index.html', 'chain-laws/index.html', 'passes/index.html']) {
  let s = readFileSync(f, 'utf8').replace(new RegExp(`${S}[\\s\\S]*?${E}\\n?`), '');
  const i = ['<!-- gear-card -->', '<!-- footer-hub:start -->', '<footer'].map((k) => s.indexOf(k)).filter((n) => n > 0).sort((x, y) => x - y)[0];
  if (!i) { console.log('no place for links in', f); continue; }
  writeFileSync(f, s.slice(0, i) + links + '\n' + s.slice(i));
}
{
  let s = readFileSync('llms.txt', 'utf8');
  for (const a of items) if (!s.includes(`/${a.slug}/`)) s = s.replace(/(- Do all-wheel drive cars need chains\?[^\n]*\n)/, `$1- ${a.title} — ${SITE}/${a.slug}/\n`);
  writeFileSync('llms.txt', s);
}
{
  const B = '<!-- ski-cards:start -->', Z = '<!-- ski-cards:end -->';
  let s = readFileSync('blog/index.html', 'utf8').replace(new RegExp(`${B}[\\s\\S]*?${Z}\\s*`), '');
  const cards = items.map((a) => {
    const words = JSON.stringify([a.lede, a.sections.map((x) => [x.paragraphs, x.bullets])]).split(/\s+/).length;
    return `<a class="article-card" href="/${a.slug}/">
          <div class="article-card-meta">
            <span class="article-card-cat">Winter driving</span>
            <span>${DATE_TEXT}</span>
            <span>${Math.max(2, Math.round(words / 220))} min read</span>
          </div>
          <h2 class="article-card-title">${esc(a.title)}</h2>
          <p class="article-card-excerpt">${esc(a.description)}</p>
          <span class="article-card-readmore">Read</span>
        </a>`;
  }).join('\n        ');
  const i = s.indexOf('<a class="article-card" href="/is-my-car-all-wheel-drive/">');
  if (i > 0) writeFileSync('blog/index.html', s.slice(0, i) + B + cards + Z + '\n        ' + s.slice(i));
}
{ // one line per page, the file's own layout
  const f = 'data/article-dates.json'; let s = readFileSync(f, 'utf8');
  for (const a of items) if (!s.includes(`"/${a.slug}/"`)) s = s.replace(/^\{/, `{\n  "/${a.slug}/": { "published": "${DATE}", "modified": "${DATE}" },`);
  JSON.parse(s); writeFileSync(f, s);
}
console.log(`ski articles: ${items.length} pages`);

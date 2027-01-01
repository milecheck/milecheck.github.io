// lib-webpage.mjs: one WebPage JSON-LD block per page, with dateModified (2026-12-31).
// dateModified is the time the answer on the page was read. Callers pass it only after a good feed read, never "now" for its own sake.
const RE = /<script type="application\/ld\+json">(\{[^<]*"@type":"WebPage"[^<]*\})<\/script>/;
const un = (s) => s.replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, '’').replace(/&quot;/g, '"');
export function setWebPage(html, iso) {
  const canon = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1], title = html.match(/<title>([^<]*)<\/title>/)?.[1];
  const desc = html.match(/<meta name="description" content="([^"]*)"/)?.[1];
  if (!canon || !title) throw new Error('page has no canonical or title');
  const had = html.match(RE);
  let d = had ? JSON.parse(had[1]) : { '@context': 'https://schema.org', '@type': 'WebPage', name: un(title).replace(/ \| MileCheck$/, ''), url: canon, ...(desc ? { description: un(desc) } : {}), isPartOf: { '@id': 'https://milecheckapp.com/#website' }, publisher: { '@id': 'https://milecheckapp.com/#org' }, '@id': `${canon}#webpage` };
  d = { ...d, dateModified: iso };
  const tag = `<script type="application/ld+json">${JSON.stringify(d).replace(/<\//g, '<\\/')}</script>`;
  if (had) return html.replace(had[0], () => tag);
  const at = html.indexOf('<script type="application/ld+json">');
  return at < 0 ? html.replace('</head>', () => `${tag}\n</head>`) : html.slice(0, at) + tag + '\n' + html.slice(at);
}

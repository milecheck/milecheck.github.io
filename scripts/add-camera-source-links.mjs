// Link camera sources on the state/province pages listed in the English hub.
// Run after generating pages so the links remain in the committed HTML.
import { readFileSync, writeFileSync } from 'node:fs';
import { STATES, PROVINCES } from './data-sources-data.mjs';

const dir = new URL('../cameras/', import.meta.url);
const read = path => readFileSync(new URL(path, dir), 'utf8');
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const slug = s => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll(' ', '-');
const sources = new Map([...STATES, ...PROVINCES].map(([, name, agency, url]) => [slug(name), { agency, url }]));
const hub = read('index.html').split('<h2>Live cameras by state</h2>')[1]?.split('<h2>Live cameras by city</h2>')[0];
if (!hub) throw new Error('Camera hub state/province section missing');
const pages = [...new Set([...hub.matchAll(/<a href="([a-z-]+)\/"/g)].map(m => m[1]))];
if (!pages.length) throw new Error('No state/province camera pages in hub');

// Target only the camera-source card. Leave ads, maps, and metadata alone.
const stat = /(<div class="co-stat"><div class="n"[^>]*>)([^<>]+|<a\b[^>]*>[^<>]+<\/a>)(<\/div><div class="l">camera source<\/div><\/div>)/g;
const changes = [];
for (const page of pages) {
  const source = sources.get(page);
  if (!source || new URL(source.url).protocol !== 'https:') throw new Error('Missing HTTPS camera source: ' + page);
  const path = page + '/index.html';
  const before = read(path);
  const hits = [...before.matchAll(stat)];
  if (hits.length !== 1) throw new Error('Expected one camera-source card in ' + path);
  const after = before.replace(stat, (_, open, label, close) => {
    const text = label.replace(/^<a\b[^>]*>|<\/a>$/g, '');
    return open + '<a href="' + esc(source.url) + '" aria-label="Official camera source: ' +
      esc(source.agency) + '" style="color:inherit;text-decoration:underline">' + text + '</a>' + close;
  });
  if (before !== after) changes.push({ path, after });
}
for (const { path, after } of changes) writeFileSync(new URL(path, dir), after);
console.log('Camera source links: ' + pages.length + ' checked, ' + changes.length + ' updated');

#!/usr/bin/env node
// bake-answers.mjs (2026-12-31): writes a dated answer under the title of the busiest interstate and camera pages.
// Why: Google's crawler cannot read /incidents, and these pages drew everything with JavaScript, so Google's copy had no answer.
// Interstates: "Is I-5 closed right now?" from the state DOT feeds (rules in assets/corridor-answer.js, same as the browser).
// Cameras: how many cameras the DOT lists, with the time read. Runs every 3 hours from .github/workflows/pass-status.yml.
// If a feed gives nothing usable, the page keeps its last answer and that answer's own time.
//   node scripts/bake-answers.mjs [i-5 virginia ...]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { setWebPage } from './lib-webpage.mjs';
const CA = createRequire(import.meta.url)('../assets/corridor-answer.js');
const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://milepost-proxy.leahgerber93.workers.dev', UA = 'MileCheck/1.10 CFNetwork answers';
const CORRIDORS = ['i-5', 'i-70', 'i-84', 'i-26', 'i-81'];
export const CAMERAS = {
  washington: ['WA', 'Washington', 'WSDOT', 'WSDOT'], virginia: ['VA', 'Virginia', 'VDOT', 'VDOT (511 Virginia)'], utah: ['UT', 'Utah', 'UDOT', 'UDOT Traffic'],
  'new-mexico': ['NM', 'New Mexico', 'NMDOT', 'NMDOT (NMRoads)'], california: ['CA', 'California', 'Caltrans', 'Caltrans (QuickMap)'],
  illinois: ['IL', 'Illinois', 'IDOT', 'IDOT (Getting Around Illinois)'], oregon: ['OR', 'Oregon', 'ODOT', 'ODOT (TripCheck)'], minnesota: ['MN', 'Minnesota', 'MnDOT', 'MnDOT (511MN)'],
};
const feeds = new Map();
const feed = (kind, st) => {
  const k = kind + st;
  if (!feeds.has(k)) feeds.set(k, fetch(`${API}/${kind}?state=${st}`, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null));
  return feeds.get(k);
};
const RE = /<!-- answer:start -->[\s\S]*?<!-- answer:end -->/;
// Right under the title, above the app card.
export function place(html, block) {
  const b = `<!-- answer:start -->${block}<!-- answer:end -->`;
  if (RE.test(html)) return html.replace(RE, () => b);
  const k = html.indexOf('</h1>'); if (k < 0) throw new Error('no h1');
  return html.slice(0, k + 5) + b + html.slice(k + 5);
}
export function corridorBlock(m, iso) {
  return `<section class="mc-ca" aria-live="polite" aria-label="Is ${m.route} closed right now" data-route="${m.route}" data-states="${m.states.join(',')}" data-read="${iso}" style="max-width:1000px;margin:10px auto 14px;padding:12px 18px 4px;border:1px solid #dbe5df;border-radius:12px;background:#f7faf8;font:15px/1.55 Inter,-apple-system,'Segoe UI',sans-serif;color:#1b2420;box-sizing:border-box;overflow-wrap:anywhere">${CA.html(m)}</section><script src="/assets/corridor-answer.js?v=1" defer></script>`;
}
export function cameraBlock([st, name, dot, source], j, now) {
  const cams = ((j && j.cameras) || []).filter((c) => c.isActive !== false && +c.lat && (c.imageUrl || c.streamUrl));
  if (!cams.length) return null;
  const miles = cams.filter((c) => c.mile != null && c.mile !== '').length, n = (x) => x.toLocaleString('en-US');
  return `<p class="sub">${dot} lists ${n(cams.length)} traffic cameras in ${name}. MileCheck shows them on one map.${miles ? ` ${n(miles)} have a ${st === 'CA' ? 'postmile' : 'mile marker'}.` : ''} Tap a camera for its latest image.<br><small style="font-size:14px">Source ${source}. Read ${CA.stamp(now)}.</small></p>`;
}
async function main() {
  const only = process.argv.slice(2), now = new Date(), iso = now.toISOString(), skipped = []; let changed = 0;
  const save = (f, html, block) => { const out = setWebPage(place(html, block), iso); if (out !== html) { fs.writeFileSync(f, out); changed++; } };
  for (const c of CORRIDORS) {
    if (only.length && !only.includes(c)) continue;
    const f = path.join(SITE, 'corridors', c, 'index.html'), html = fs.readFileSync(f, 'utf8');
    const states = JSON.parse(html.match(/const STATES=(\[[^\]]*\])/)[1]), got = {};
    await Promise.all(states.map(async (s) => { got[s] = await feed('incidents', s); }));
    const m = CA.model(c.toUpperCase(), states, got, now.getTime());
    if (m.state === 'unknown') { skipped.push(c); if (RE.test(html)) continue; }
    save(f, html, corridorBlock(m, iso));
  }
  for (const [slug, meta] of Object.entries(CAMERAS)) {
    if (only.length && !only.includes(slug)) continue;
    const f = path.join(SITE, 'cameras', slug, 'index.html'), block = cameraBlock(meta, await feed('cameras', meta[0]), now.getTime());
    if (!block) { skipped.push(slug); continue; }
    save(f, fs.readFileSync(f, 'utf8'), block);
  }
  console.log(`answers: ${changed} pages changed${skipped.length ? '; feed not readable, kept as is: ' + skipped.join(', ') : ''}`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();

#!/usr/bin/env node
// bake-sierra.mjs: saves a dated copy of the live answer box (assets/sierra-live.js) into the Donner, Echo and "Is I-80 open" pages (2026-12-28).
// The browser reads Caltrans and the National Weather Service itself, so this copy is for Google and for readers without JavaScript.
// It runs the same code as the page. A source that doesn't answer is saved as "Unknown right now", never as the last good reading.
// If Caltrans' chain list and closure list both fail, nothing is written and the job goes red: the old copy keeps its old time.
//   node scripts/bake-sierra.mjs                      # fetch and write
//   node scripts/bake-sierra.mjs --fixture file.json  # use saved readings (tests, preview)
// Runs from .github/workflows/sierra-status.yml.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const S = createRequire(import.meta.url)('../assets/sierra-live.js');
export const ROADSCELL = (n) => `https://roads.dot.ca.gov/roadscell.php?roadnumber=${n}`;
export const JS_V = '2';
export const PAGES = [
  { file: 'passes/donner/index.html', boxes: [{ road: 'donner' }] },
  { file: 'passes/echo-summit/index.html', boxes: [{ road: 'echo' }] },
  { file: 'is-i-80-open-donner-pass/index.html', boxes: [{ road: 'donner' }, { road: 'echo', both: true }] },
];
const WORKER = 'https://milepost-proxy.leahgerber93.workers.dev';
const UA = { nws: 'MileCheck sierra-status (info@milecheckapp.com)', worker: 'MileCheck/1.10 CFNetwork pass-status', ct: 'MileCheck-SierraStatus/1.0 (+https://milecheckapp.com)' };

// Caltrans' road report by itself, for a page that is already open. A road it couldn't read keeps its last copy: the page says how old it is.
export const REPORT = 'assets/sierra-report.json';
export const report = (rr, old) => JSON.stringify({ donner: rr.donner || old?.donner || null, echo: rr.echo || old?.echo || null }, null, 1) + '\n';

async function once(url, json) {
  const u = url.replace('https://api.milecheckapp.com', WORKER), ua = /weather\.gov/.test(u) ? UA.nws : /workers\.dev/.test(u) ? UA.worker : UA.ct;
  const r = await fetch(u, { headers: { 'User-Agent': ua }, signal: AbortSignal.timeout(45e3) }); if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return json ? r.json() : r.text();
}
async function read(url, json = true) {
  for (let i = 0; i < 3; i++) { try { return { j: await once(url, json), t: Date.now() }; } catch (e) { if (i === 2) { console.log(`::warning::no answer from ${new URL(url).host}${new URL(url).pathname}: ${e.message}`); return { j: null, t: NaN }; } await new Promise((r) => setTimeout(r, 4000)); } }
}
export async function readAll() {
  const keys = Object.keys(S.URLS), got = await Promise.all([...keys.map((k) => read(S.URLS[k])), read(ROADSCELL(80), false), read(ROADSCELL(50), false)]);
  const raw = Object.fromEntries(keys.map((k, i) => [k, got[i]]));
  return { raw, now: Date.now(), rr: { donner: S.roadReport(got.at(-2).j, S.ROADS.donner), echo: S.roadReport(got.at(-1).j, S.ROADS.echo) } };
}
export function fromFixture(fx) {
  const now = Date.parse(fx.now), raw = Object.fromEntries(Object.keys(S.URLS).map((k) => [k, { j: fx[k] || null, t: fx[k] ? now : NaN }]));
  return { raw, now, rr: { donner: S.roadReport(fx.roads80, S.ROADS.donner), echo: S.roadReport(fx.roads50, S.ROADS.echo) } };
}
// Why the job should keep reading (scripts/sierra-watch.mjs), or '' on a quiet day.
export function stormy(M) {
  return ['donner', 'echo'].map((k) => { const p = M[k], w = [];
    if (p.storm) w.push('snow alert or half a foot of snow within three days'); if (p.chain.rank > 0) w.push(`chain list at ${p.chain.code}`);
    if (p.road.s === 'bad' || (p.road.s === 'warn' && !p.road.missing)) w.push(p.road.v); if (p.rr && (p.rr.closed.length || p.rr.chains.length)) w.push('road report lists chains or a closure');
    return w.length ? `${p.R.route}: ${w.join(', ')}` : ''; }).filter(Boolean).join('; ');
}
const attr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
export function section(M, b, rr) {
  return `<section class="mc-si" aria-label="${S.ROADS[b.road].route} over ${S.ROADS[b.road].pass} right now" data-road="${b.road}"${b.both ? ' data-both' : ''} data-read="${new Date(M.now).toISOString()}" data-rr="${attr(JSON.stringify(rr))}">${S.box(M, b.road, { both: b.both })}<noscript><p class="fin">This is a saved copy from ${S.at(M.now)}. Turn on JavaScript for the live answer.</p></noscript></section>`;
}
// Each page has one <!-- sierra:start -->...<!-- sierra:end --> per box. The first one carries the style and the script.
export function bake(html, boxes, M, rr) {
  let i = 0;
  const out = html.replace(/<!-- sierra:start -->[\s\S]*?<!-- sierra:end -->/g, () => {
    const b = boxes[i++]; if (!b) throw new Error('more sierra blocks than expected');
    return `<!-- sierra:start -->\n${i === 1 ? `<style>${S.CSS}</style>\n` : ''}${section(M, b, rr)}\n${i === 1 ? `<script src="/assets/sierra-live.js?v=${JS_V}" defer></script>\n` : ''}<!-- sierra:end -->`;
  });
  if (i !== boxes.length) throw new Error(`expected ${boxes.length} sierra blocks, found ${i}`);
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const fi = process.argv.indexOf('--fixture');
  const { raw, now, rr: fresh } = fi > 0 ? fromFixture(JSON.parse(fs.readFileSync(process.argv[fi + 1], 'utf8'))) : await readAll();
  const rf = path.join(SITE, REPORT), text = report(fresh, fs.existsSync(rf) ? JSON.parse(fs.readFileSync(rf, 'utf8')) : null), rr = JSON.parse(text);
  const M = S.build(raw, now, rr);
  if (!M.donner.chain.ok && !M.donner.lcs.ok) { console.log('::error::Caltrans answered neither the chain list nor the closure list. Pages left as they were.'); process.exit(1); }
  fs.writeFileSync(rf, text);
  for (const p of PAGES) {
    const f = path.join(SITE, p.file), html = fs.readFileSync(f, 'utf8'), out = bake(html, p.boxes, M, rr);
    if (out !== html) fs.writeFileSync(f, out);
    console.log(`${p.file}: ${out === html ? 'same' : 'written'}`);
  }
  for (const k of ['donner', 'echo']) console.log(`${S.ROADS[k].route}: ${M[k].road.v}; chains: ${S.chainRow(M[k]).v}; ${S.alertRow(M[k]).v}; ${S.whenRow(M[k]).v}`);
  if (process.env.SIERRA_STORMY) fs.writeFileSync(process.env.SIERRA_STORMY, stormy(M));
}

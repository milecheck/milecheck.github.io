#!/usr/bin/env node
// check-sierra.mjs: is the live Sierra answer right, and is it fresh? (2026-12-28). Runs after each bake (.github/workflows/sierra-status.yml).
//   1. Stale feed: Caltrans' chain, closure and sign files must be minutes old. The page already says "Unknown" when they aren't.
//   2. Wrong answer: our reading of the chain and closure lists must agree with Caltrans' own road conditions page for I-80 and US-50.
//   3. Stale copy: the saved answer in our pages must be under 14 hours old. GitHub runs scheduled jobs late, often twice a day.
// Red means GitHub emails the repo owner. A source that can't be read at all is a warning: the page tells readers so by itself.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { PAGES, readAll } from './bake-sierra.mjs';
const S = createRequire(import.meta.url)('../assets/sierra-live.js'), SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOUR = 3600e3, LAG = 45 * 60e3; // Caltrans' page and its files are updated minutes apart
export const COPY_MAX = 14 * HOUR;

// Caltrans' words -> 'R-1' | 'R-2' | 'R-3' | '' for one line of its road page.
export const level = (t) => (/all vehicles?[^.]*no exceptions|\bR-?3\b/i.test(t) ? 'R-3' : /except (for )?(4|four)[- ]?wheel|\bR-?2\b/i.test(t) ? 'R-2' : /chains? (or traction devices )?(are|is) required/i.test(t) ? 'R-1' : '');
export function compare(M, now = Date.now()) {
  const wrong = [], warn = [];
  for (const k of ['donner', 'echo']) {
    const p = M[k], r = p.R.route;
    if (!p.chain.ok) warn.push(`${r}: the chain list is ${isFinite(p.chain.at) ? `from ${S.at(p.chain.at)}` : 'not answering'}`);
    if (!p.lcs.ok) warn.push(`${r}: the closure list is ${isFinite(p.lcs.at) ? `from ${S.at(p.lcs.at)}` : 'not answering'}`);
    if (!p.rr) { warn.push(`${r}: Caltrans' road page couldn't be read, so nothing to compare with`); continue; }
    if (!p.chain.ok || !p.lcs.ok) continue;
    const fresh = p.chain.pts.some((x) => now - x.since < LAG); // a level that just changed may not be on the road page yet
    const cars = p.chain.pts.filter((x) => /^R-[123]/.test(x.code)), page = p.rr.chains;
    if (!fresh && !cars.length && page.length) wrong.push(`${r}: we say no chains, Caltrans' road page says "${page[0]}"`);
    if (!fresh && cars.length && !page.length && !p.rr.closed.length && !p.rr.held.length) wrong.push(`${r}: we say ${cars[0].code}, Caltrans' road page (as of ${S.at(p.rr.at)}) lists no chains`);
    const top = cars.map((x) => x.code.slice(0, 3)).sort().at(-1), theirs = page.map(level).sort().at(-1);
    if (!fresh && top && theirs && top !== theirs) wrong.push(`${r}: we say ${top} at most, Caltrans' road page reads like ${theirs}: "${page.find((t) => level(t) === theirs)}"`);
    const shut = p.lcs.now.length || p.chain.pts.some((x) => x.code === 'RC');
    const began = p.lcs.now.some((c) => now - c.start < LAG);
    if (shut && !began && !fresh && !p.rr.closed.length) wrong.push(`${r}: we say closed, Caltrans' road page (as of ${S.at(p.rr.at)}) doesn't`);
  }
  return { wrong, warn };
}
export function copies(now = Date.now(), read = (f) => fs.readFileSync(path.join(SITE, f), 'utf8')) {
  const old = [];
  for (const p of PAGES) for (const m of read(p.file).matchAll(/class="mc-si"[^>]*data-read="([^"]*)"/g)) if (!(now - Date.parse(m[1]) < COPY_MAX)) old.push(`${p.file}: the saved copy is from ${m[1]}`);
  return old;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { raw, now, rr } = await readAll(), M = S.build(raw, now, rr), { wrong, warn } = compare(M, now), old = copies(now);
  for (const k of ['donner', 'echo']) console.log(`${S.ROADS[k].route}: ${M[k].road.v}; chains: ${S.chainRow(M[k]).v}; Caltrans' road page: ${M[k].rr ? `${M[k].rr.closed.length} closed, ${M[k].rr.some.length} closed to some, ${M[k].rr.held.length} held, ${M[k].rr.chains.length} chain lines` : 'not read'}`);
  for (const x of warn) console.log(`::warning::${x}`);
  for (const x of [...wrong, ...old]) console.log(`::error::${x}`);
  if (wrong.length || old.length) process.exit(1);
  console.log('Sierra answer agrees with Caltrans and is fresh.');
}

#!/usr/bin/env node
// bake-state-status.mjs: writes "Closed right now", "Closed for winter" and "Long-term closures" into the HTML of the 9
// winter-state /road-conditions/ pages, so a crawler or a reader without JavaScript sees the last read, with its time.
// .github/workflows/state-status.yml runs it every 3 hours. In the browser assets/road-now.js fills the same boxes from the
// live feed, and both share its wording. 2026-12-30: replaced the "at the last read" box (assets/state-now.js) when Leah
// put emergency closures and chain rules on top. The boxes themselves come from scripts/sky-road-pages.mjs.
//   node scripts/bake-state-status.mjs
import fs from 'node:fs';
import { createRequire } from 'node:module';
const RN = createRequire(import.meta.url)('../assets/road-now.js');
const W = 'https://milepost-proxy.leahgerber93.workers.dev';
const UA = 'MileCheck/1.10 CFNetwork state-status';
// [code, time zone the stamp is written in]. Idaho: Boise's zone (most of the state's people).
const PT = 'America/Los_Angeles', MT = 'America/Denver';
const STATES = { washington: ['WA', PT], oregon: ['OR', PT], colorado: ['CO', MT], utah: ['UT', MT], idaho: ['ID', 'America/Boise'], montana: ['MT', MT], california: ['CA', PT], wyoming: ['WY', MT], alaska: ['AK', 'America/Anchorage'] };
const now = Date.now(); let changed = 0; const skipped = [];
const get = async (path, key) => { try { const r = await fetch(W + path, { headers: { 'User-Agent': UA } }); const j = r.ok ? await r.json() : null; return j && Array.isArray(j[key]) ? j : null; } catch { return null; } };
for (const [slug, [code, tz]] of Object.entries(STATES)) {
  const file = `road-conditions/${slug}/index.html`;
  if (!fs.existsSync(file)) continue;
  const reads = RN.CONDITIONS.includes(code);
  const [j, c] = await Promise.all([get(`/incidents?state=${code}`, 'incident-reports'), reads ? get(`/conditions?state=${code}`, 'road-weather-reports') : null]);
  // A feed that failed, or chain rules that did not load, keeps the last good box with its own time on it.
  if (!j || (j.source_status && !/^(?:live|partial)/.test(j.source_status))) { skipped.push(`${slug} (feed ${j && j.source_status})`); continue; }
  if (reads && !c) { skipped.push(`${slug} (chain rules did not load)`); continue; }
  const html = fs.readFileSync(file, 'utf8');
  const box = html.match(/<!-- roadnow:start -->[\s\S]*?<!-- roadnow:end -->/), low = html.match(/<!-- roadlong:start -->[\s\S]*?<!-- roadlong:end -->/);
  if (!box || !low) { console.error(`${file}: no road-now box. Run scripts/sky-road-pages.mjs`); process.exitCode = 1; continue; }
  const dot = box[0].match(/data-dot="([^"]+)"/)[1], m = RN.state(code, j, c, now), at = Date.parse(j.fetched_at || '') || now;
  const stamp = new Date(at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: tz, timeZoneName: 'short' });
  const nb = box[0].replace(/<div class="rn-b"[^>]*>[\s\S]*?<\/div>\n<p class="rn-foot">/, () => `<div class="rn-b" aria-live="polite">${RN.stateHtml(m, { dot, chains: box[0].includes(' data-chains'), now, tz, partial: j.source_status === 'partial' })}</div>\n<p class="rn-foot">`)
    .replace(/<span class="rn-s">[\s\S]*?<\/span>/, () => `<span class="rn-s">Read ${stamp}.${j.source_status === 'partial' ? RN.part(dot) : ''}</span>`);
  const sec = (k, h) => `<section class="rn-box rn-${k}-box"${m[k].length ? '' : ' hidden'}><h2>${h}</h2><div class="rn-r">${m[k].length ? RN.rows(m[k]) : ''}</div></section>`;
  const nl = `<!-- roadlong:start --><div class="rn-two"${m.winter.length || m.long.length ? '' : ' hidden'}>${sec('winter', 'Closed for winter')}${sec('long', 'Long-term closures')}</div><!-- roadlong:end -->`;
  const out = html.replace(box[0], () => nb).replace(low[0], () => nl);
  if (out !== html) { fs.writeFileSync(file, out); changed++; }
}
console.log(`state status: ${changed} pages changed${skipped.length ? '; skipped ' + skipped.join(', ') : ''}`);

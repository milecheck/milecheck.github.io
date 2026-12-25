#!/usr/bin/env node
// Twice a day: does Caltrans agree with every road we show as closed in California, and do we show every road it has closed?
// Why (2026-12-25): the Grapevine page said I-5 was closed when Caltrans had one lane closed. Our road feed read "lane 4" as
// "4 lanes". A visitor found it, not us. This reads Caltrans's own lane closure files and compares record by record.
//   node scripts/check-closures.mjs          compare, exit 1 and list what disagrees
//   node scripts/check-closures.mjs --raw    the same, without the correction in assets/caltrans-lanes.js (shows what the feed sends)
// Red means a page tells drivers something Caltrans doesn't. A Caltrans file that can't be read is a warning, unless most can't.
// The rules are in compare(), tested in scripts/check-closures.test.mjs.
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const FEED = 'https://api.milecheckapp.com/incidents?state=CA';
const CALTRANS = (d) => `https://cwwp2.dot.ca.gov/data/d${d}/lcs/lcsStatusD${String(d).padStart(2, '0')}.json`;
const UA = 'MileCheck-ClosureCheck/1.0 (+https://milecheckapp.com)';
const THROUGH = /^(Mainline|Conventional Hwy|Toll Bridge|Tunnels\/Tubes)$/i; // the road itself, not a ramp or a connector
const LAG_MS = 30 * 60e3; // our feed and Caltrans's file are read minutes apart, so ignore anything that began or changed this recently

// Is every lane closed, going only by Caltrans's own record? "4, RShoulder" is lane number 4 and the shoulder, not four lanes.
export function allLanesClosed(closure) {
  const list = String(closure.lanesClosed || '');
  if (/^full$/i.test(String(closure.typeOfClosure || '')) || /\ball\b/i.test(list)) return true;
  const total = parseInt(closure.totalExistingLanes, 10);
  const lanes = new Set(list.split(',').map((x) => x.trim()).filter((x) => /^\d{1,2}$/.test(x)));
  return total > 0 && lanes.size >= total;
}
const sec = (x) => { const n = parseInt(x, 10); return Number.isFinite(n) && n > 0 ? n * 1e3 : NaN; };
const yes = (x) => String(x).toLowerCase() === 'true';

// reports: our feed's incident-reports. records: Caltrans's lcs rows from every district that could be read.
export function compare(reports, records, now = Date.now()) {
  const ours = new Map();
  for (const a of reports) if (String(a && a.id || '').startsWith('CA-LCS-')) ours.set(a.id.slice(7), a);
  const wrong = [], missed = [], ended = []; let checked = 0;
  for (const row of records) {
    const l = row && (row.lcs || row); if (!l || !l.closure || !l.index) continue;
    const c = l.closure, ts = c.closureTimestamp || {}, a = ours.get(l.index);
    const start = sec(ts.closureStartEpoch), end = yes(ts.isClosureEndIndefinite) ? NaN : sec(ts.closureEndEpoch);
    const b = (l.location && l.location.begin) || {};
    const where = `${b.beginRoute || '?'} ${(l.location && l.location.travelFlowDirection) || ''} ${b.beginLocationName || b.beginNearbyPlace || ''} (${c.closureID || l.index})`.replace(/\s+/g, ' ');
    const says = `Caltrans: ${c.typeOfClosure || 'no type'}, lanes "${c.lanesClosed || ''}" of ${c.totalExistingLanes || '?'}`;
    const all = allLanesClosed(c), closed = a && a['event-type-id'] === 'CL';
    if (closed) checked++;
    const active = !(start > now) && !(end < now);
    if (closed && !all) wrong.push({ where, says, active, start });
    if (closed && all && active && yes((c.code1098 || {}).isCode1098)) ended.push({ where, says });
    const settled = start < now - LAG_MS && !(end < now + LAG_MS) && !(sec((l.recordTimestamp || {}).recordEpoch) > now - LAG_MS && !a);
    if (all && !closed && settled && THROUGH.test(String(c.facility || '')) && !yes((c.code1098 || {}).isCode1098) && !yes((c.code1022 || {}).isCode1022)) missed.push({ where, says, have: a ? a['event-type-id'] : 'nothing' });
  }
  return { wrong, missed, ended, checked };
}

async function getJson(url) {
  let last;
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(60000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) { last = e; await new Promise((s) => setTimeout(s, 2000 * (i + 1))); }
  }
  throw last;
}

async function main() {
  const fixFile = fileURLToPath(new URL('../assets/caltrans-lanes.js', import.meta.url));
  const fix = !process.argv.includes('--raw') && fs.existsSync(fixFile) ? createRequire(import.meta.url)(fixFile).fix : (x) => x;
  const feed = fix(await getJson(FEED));
  const records = [], unread = [];
  await Promise.all([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(async (d) => {
    try { const j = await getJson(CALTRANS(d)); if (!Array.isArray(j.data)) throw new Error('no data list'); records.push(...j.data); } catch (e) { unread.push(`district ${d}: ${e.message}`); }
  }));
  const { wrong, missed, ended, checked } = compare(feed['incident-reports'] || [], records);
  const line = (x) => `  ${x.where}. ${x.says}${x.active === false ? `. Starts ${new Date(x.start).toISOString().slice(0, 16)}Z` : ''}${x.have ? `. We have: ${x.have}` : ''}`;
  console.log(`Read ${records.length} Caltrans records and ${(feed['incident-reports'] || []).length} of ours. Compared ${checked} closures.`);
  for (const u of unread) console.log(`::warning::Caltrans file not read, ${u}`);
  if (ended.length) console.log(`::warning::${ended.length} closures we show may be over: Caltrans marks them as picked up\n${ended.map(line).join('\n')}`);
  if (missed.length) console.log(`\nCLOSED at Caltrans, not on our pages: ${missed.length}\n${missed.map(line).join('\n')}`);
  if (wrong.length) console.log(`\nWe say CLOSED, Caltrans has a lane open: ${wrong.length} (${wrong.filter((x) => x.active).length} now)\n${wrong.map(line).join('\n')}`);
  if (unread.length > 6) { console.log('\nMost of Caltrans could not be read, so this check proves nothing today.'); process.exitCode = 1; }
  if (wrong.length || missed.length) process.exitCode = 1;
  else if (!process.exitCode) console.log('Caltrans agrees with every closure we show.');
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main();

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

// Is the road closed, going only by Caltrans's own record? "4, RShoulder" is lane number 4 and the shoulder, not four lanes.
// 'full': Caltrans says Full or All. 'lanes': its list names every lane it says the road has. '': a lane is open.
export function closedBy(c) {
  const list = String(c.lanesClosed || ''), type = String(c.typeOfClosure || '');
  if (/^full$/i.test(type)) return 'full';
  if (/^(one-way traffic|alternating lanes|moving)$/i.test(type)) return ''; // traffic still gets through, in turns
  if (/\ball\b/i.test(list)) return 'full';
  const total = parseInt(c.totalExistingLanes, 10);
  const lanes = new Set(list.split(',').map((x) => x.trim()).filter((x) => /^\d{1,2}$|\b(HOV|Express)\b/i.test(x)));
  return total > 0 && lanes.size >= total ? 'lanes' : '';
}
// Caltrans marks a closure 1098 when it is picked up and 1022 when it is cancelled, and leaves it in the file.
const yes = (x) => String(x).toLowerCase() === 'true';
export const over = (c) => (yes((c.code1098 || {}).isCode1098) ? 'reopened' : yes((c.code1022 || {}).isCode1022) ? 'cancelled' : '');
const sec = (x) => { const n = parseInt(x, 10); return Number.isFinite(n) && n > 0 ? n * 1e3 : NaN; };

// reports: our feed's incident-reports. records: Caltrans's lcs rows from every district that could be read.
export function compare(reports, records, now = Date.now()) {
  const ours = new Map();
  for (const a of reports) if (String(a && a.id || '').startsWith('CA-LCS-')) ours.set(a.id.slice(7), a);
  const wrong = [], missed = [], maybe = [], ended = []; let checked = 0;
  for (const row of records) {
    const l = row && (row.lcs || row); if (!l || !l.closure || !l.index) continue;
    const c = l.closure, ts = c.closureTimestamp || {}, a = ours.get(l.index);
    const start = sec(ts.closureStartEpoch), end = yes(ts.isClosureEndIndefinite) ? NaN : sec(ts.closureEndEpoch);
    const b = (l.location && l.location.begin) || {};
    const where = `${b.beginRoute || '?'} ${(l.location && l.location.travelFlowDirection) || ''} ${b.beginLocationName || b.beginNearbyPlace || ''} (${c.closureID || l.index})`.replace(/\s+/g, ' ');
    const says = `Caltrans: ${c.typeOfClosure || 'no type'}, lanes "${c.lanesClosed || ''}" of ${c.totalExistingLanes || '?'}`;
    const by = closedBy(c), done = over(c), closed = a && a['event-type-id'] === 'CL';
    const active = !(start > now) && !(end < now);
    if (closed) checked++;
    const t = (c.code1098 || {}).code1098Timestamp || {};
    if (closed && done) { if (active && !(sec(t.code1098Epoch) > now - LAG_MS)) ended.push({ where, says: `${says}. ${done}${t.code1098Date && done === 'reopened' ? ` ${t.code1098Date} ${t.code1098Time} Pacific` : ''}`, active }); }
    else if (closed && !by) wrong.push({ where, says, active, start });
    if (by && !closed && !done && active && start < now - LAG_MS && THROUGH.test(String(c.facility || ''))) (by === 'full' ? missed : maybe).push({ where, says, have: a ? a['event-type-id'] : 'nothing' });
  }
  return { wrong, missed, maybe, ended, checked };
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
  const { wrong, missed, maybe, ended, checked } = compare(feed['incident-reports'] || [], records);
  const line = (x) => `  ${x.where}. ${x.says}${x.active === false ? `. Starts ${new Date(x.start).toISOString().slice(0, 16)}Z` : ''}${x.have ? `. We have: ${x.have}` : ''}`;
  console.log(`Read ${records.length} Caltrans records and ${(feed['incident-reports'] || []).length} of ours. Compared ${checked} closures.`);
  for (const u of unread) console.log(`::warning::Caltrans file not read, ${u}`);
  if (ended.length) console.log(`\nWe say CLOSED, Caltrans has reopened it or cancelled the work: ${ended.length}\n${ended.map(line).join('\n')}`);
  if (maybe.length) console.log(`::warning::${maybe.length} closed by lane count, though Caltrans calls it a lane closure. Not on our pages as closed:\n${maybe.map(line).join('\n')}`);
  if (missed.length) console.log(`\nCLOSED at Caltrans, not on our pages: ${missed.length}\n${missed.map(line).join('\n')}`);
  if (wrong.length) console.log(`\nWe say CLOSED, Caltrans has a lane open: ${wrong.length} (${wrong.filter((x) => x.active).length} now)\n${wrong.map(line).join('\n')}`);
  if (unread.length > 6) { console.log('\nMost of Caltrans could not be read, so this check proves nothing today.'); process.exitCode = 1; }
  if (wrong.length || missed.length || ended.length) process.exitCode = 1;
  else if (!process.exitCode) console.log('Caltrans agrees with every closure we show.');
}
if (import.meta.url === pathToFileURL(process.argv[1] || '').href) await main();

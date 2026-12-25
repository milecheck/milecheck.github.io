// Temporary: read Caltrans's 12 closure files and our California feed once, print how closures are worded. Branch is deleted after.
import fs from 'node:fs'; import zlib from 'node:zlib';
const UA = { headers: { 'User-Agent': 'MileCheck-ClosureCheck/1.0 (+https://milecheckapp.com)' } };
const get = async (u) => { for (let i = 0; i < 3; i++) { try { const r = await fetch(u, UA); if (r.ok) return await r.json(); } catch {} await new Promise((s) => setTimeout(s, 3000)); } console.log('UNREAD', u); return null; };
fs.mkdirSync('out', { recursive: true });
const rows = [];
for (let d = 1; d <= 12; d++) { const j = await get(`https://cwwp2.dot.ca.gov/data/d${d}/lcs/lcsStatusD${String(d).padStart(2, '0')}.json`); if (j) { rows.push(...j.data); console.log('D' + d, j.data.length); } }
const feed = await get('https://api.milecheckapp.com/incidents?state=CA');
fs.writeFileSync('out/lcs.json', JSON.stringify(rows)); fs.writeFileSync('out/feed.json', JSON.stringify(feed));
const T = /^(Mainline|Conventional Hwy|Toll Bridge|Tunnels\/Tubes)$/i, n = {};
for (const r of rows) { const c = (r.lcs || r).closure || {}; if (!T.test(c.facility || '')) continue; const k = `${c.typeOfClosure}|${c.lanesClosed}|${c.totalExistingLanes}`; n[k] = (n[k] || 0) + 1; }
console.log('TYPES ' + zlib.gzipSync(JSON.stringify(n)).toString('base64'));
const full = rows.map((r) => r.lcs || r).filter((l) => T.test((l.closure || {}).facility || '') && /full/i.test(l.closure.typeOfClosure || ''));
console.log('FULL through', full.length, 'not All', full.filter((l) => !/\ball\b/i.test(l.closure.lanesClosed || '')).length);
const dump = (name, x) => { const b = zlib.gzipSync(JSON.stringify(x), { level: 9 }).toString('base64'); for (let i = 0; i < b.length; i += 6000) console.log(`@@${name} ` + b.slice(i, i + 6000)); };
dump('LCS', rows); dump('FEED', feed);

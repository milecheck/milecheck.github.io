const j = await (await fetch('https://cwwp2.dot.ca.gov/data/d3/lcs/lcsStatusD03.json')).json(), now = Date.now();
const f = (x) => x && new Date(x * 1e3).toLocaleString('en-US', { timeZone: 'America/Los_Angeles' });
const rows = j.data.filter((r) => r.lcs.location.begin.beginRoute === 'US-50' && +r.lcs.location.begin.beginMilepost >= 40);
console.log('US-50 rows', rows.length, 'read', new Date(now).toISOString());
for (const r of rows) { const l = r.lcs, c = l.closure, t = c.closureTimestamp; if (/Five Mile|Paul Bun/i.test(JSON.stringify(l.location))) console.log('FULL', JSON.stringify(l, null, 1));
  console.log([l.index, l.location.travelFlowDirection, l.location.begin.beginMilepost, l.location.begin.beginLocationName, '>', l.location.end.endLocationName, '|', c.facility, c.typeOfClosure, c.typeOfWork, 'closed', c.lanesClosed, 'of', c.totalExistingLanes, f(t.closureStartEpoch), '>', f(t.closureEndEpoch), 'inplace', c.code1097?.isCode1097, 'done', c.code1098?.isCode1098, 'cancel', c.code1022?.isCode1022].join(' ')); }
const S = (await import('module')).createRequire(import.meta.url)('../assets/sierra-live.js');
for (const k of ['donner', 'echo']) { const o = S.closures(j, S.ROADS[k], now); console.log(k, JSON.stringify(o)); }
// How often is a record that started never confirmed? Whole district, closures of the whole road only.
const all = j.data.filter((r) => S.closedBy(r.lcs.closure) && r.lcs.closure.closureTimestamp.closureStartEpoch * 1e3 < now && r.lcs.closure.closureTimestamp.closureEndEpoch * 1e3 > now);
console.log('district full closures due now', all.length, 'confirmed', all.filter((r) => String(r.lcs.closure.code1097.isCode1097) === 'true').length);
for (const r of all) { const l = r.lcs, c = l.closure; console.log(' ', l.location.begin.beginRoute, l.location.begin.beginLocationName, '|', c.facility, c.typeOfClosure, c.typeOfWork, c.lanesClosed, '/', c.totalExistingLanes, f(c.closureTimestamp.closureStartEpoch), f(c.closureTimestamp.closureEndEpoch), c.code1097.isCode1097); }
const h = await (await fetch('https://roads.dot.ca.gov/roadscell.php?roadnumber=50')).text(); console.log(h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 2500));
const p = await fetch('https://roads.dot.ca.gov/roadscell.php?roadnumber=50', { headers: { Origin: 'https://milecheckapp.com' } }); console.log('CORS', p.headers.get('access-control-allow-origin'), [...p.headers].map((x) => x.join('=')).join('; '));

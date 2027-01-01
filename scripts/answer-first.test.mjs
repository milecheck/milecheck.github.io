// node --test scripts/answer-first.test.mjs: what Google can read on the busiest pages without running a script (2026-12-31).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const GV = createRequire(import.meta.url)('../assets/grapevine-now.js');
const P = ['grapevine', 'lookout', 'siskiyou', 'fourth-of-july', 'cajon', 'snoqualmie'].map((x) => `passes/${x}`)
  .concat(['i-5', 'i-70', 'i-84', 'i-26', 'i-81'].map((x) => `corridors/${x}`), ['washington', 'virginia', 'utah', 'new-mexico', 'california', 'illinois', 'oregon', 'minnesota'].map((x) => `cameras/${x}`), ['cameras', 'maps/mile-markers', 'what-mile-marker-am-i-at', 'ask-roy']);
const text = (h) => h.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
for (const p of P) test(p, () => {
  const s = fs.readFileSync(`${p}/index.html`, 'utf8'), body = s.slice(s.indexOf('</h1>') + 5);
  const first = text(body.slice(0, 14000)).slice(0, 700);
  if (p !== 'ask-roy' && p !== 'what-mile-marker-am-i-at') assert.ok(!/^(?:MileCheck app|Checking the road)/.test(first), first.slice(0, 80));
  assert.ok(!/Checking the road report/.test(text((body.match(/<!-- (?:passnow|answer):start -->[\s\S]*?<!-- (?:passnow|answer):end -->/) || [''])[0])), 'placeholder in the answer');
  assert.ok(!/noindex/i.test(s.slice(0, s.indexOf('</head>'))));
  const ld = [...s.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const web = ld.filter((d) => d['@type'] === 'WebPage'); assert.equal(web.length, 1); assert.ok(Date.parse(web[0].dateModified) <= Date.now() + 864e5);
  // Every question in the schema is on the page, with the same first sentence.
  const page = text(s.slice(s.indexOf('<body'))).replace(/[’]/g, "'");
  if (p !== 'cameras') for (const d of ld.filter((x) => x['@type'] === 'FAQPage')) for (const q of d.mainEntity) assert.ok(page.includes(q.name.replace(/[’]/g, "'")), q.name);
  if (/^(passes|corridors)/.test(p)) { assert.match(first, /(?:Updated|[Rr]ead) (?:\w{3} \d+, )\d+:\d\d\sPM PT|(?:Updated|[Rr]ead) \w{3} \d+, \d+:\d\d\sAM PT/); assert.ok(!/just now/.test(first)); }
});
test('Grapevine: no recent report and a dead feed are never an all-clear', () => {
  const p = { lat: 34.8, lon: -118.9, radiusKm: 35, route: 'I-5' }, now = Date.parse('2027-01-01T05:00:00Z');
  assert.equal(GV.answer(p, null, now), null);
  assert.equal(GV.answer(p, { source_status: 'live', 'incident-reports': [] }, now).a, 'No recent Caltrans report.');
  const row = { 'event-type-id': 'CL', headline: 'x', description: 'Mainline is closed', 'last-updated': '2027-01-01T04:50:00Z', location: { 'route-id': 'I-5', direction: 'NB', 'start-location': { 'start-lat': 34.8, 'start-long': -118.9, 'start-mile-marker': 205 } } };
  const w = GV.answer(p, { source_status: 'live', 'incident-reports': [row] }, now, () => 'CLOCK');
  assert.match(w.a, /reports a closure on I-5 northbound/); assert.match(w.d, /Updated CLOCK\.$/);
});

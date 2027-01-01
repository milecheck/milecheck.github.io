// Checks the ship / rent / Turo / drive calculator and the numbers printed in its article.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../../assets/ship-car-data.js';
import '../../assets/ship-car-decider.js';

const { calc, route, DEFAULTS } = globalThis.McShipCar;
const page = fs.readFileSync(new URL('../../blog/ship-your-car-or-rent-turo-or-drive.html', import.meta.url), 'utf8');
const DATA = globalThis.McShipCarData, CITY = n => DATA.cities.findIndex(c => c[0].startsWith(n));
const usd = n => '$' + Math.round(n).toLocaleString('en-US');

test('each tipping point is the first stay where the order flips for good', () => {
  const { tips } = calc({});
  for (const [key, own, hire] of [['shipRent', 'ship', 'rent'], ['shipTuro', 'ship', 'turo'], ['driveRent', 'drive', 'rent'], ['driveTuro', 'drive', 'turo']]) {
    const day = tips[key], at = d => calc({ days: d }).options;
    assert.ok(at(day)[own].cost <= at(day)[hire].cost, key);
    assert.ok(at(day - 1)[own].cost > at(day - 1)[hire].cost, key);
    for (let d = day; d <= 365; d++) assert.ok(at(d)[own].cost <= at(d)[hire].cost, `${key} ${d}`);
  }
});

test('a move compares only shipping and driving', () => {
  const r = calc({ trip: 'one' });
  assert.deepEqual(Object.keys(r.options).sort(), ['drive', 'ship']);
  assert.equal(r.ways, 1);
  assert.equal(r.tips, null);
});

test('a typed quote replaces the estimate, and dearer gas costs more', () => {
  assert.equal(calc({ quote: 2000 }).each, 2000);
  assert.ok(calc({ gas: 5 }).options.drive.cost > calc({}).options.drive.cost);
});

test('odd entries never give NaN', () => {
  for (const o of [{ miles: 0 }, { mpg: 0 }, { days: 0 }, { hours: 0 }, { mph: 0 }, { people: 0 }, { miles: 'x' }, { gas: -3 }])
    for (const v of Object.values(calc(o).options)) assert.ok(Number.isFinite(v.cost) && v.cost >= 0, JSON.stringify(o));
});

test('the page starts on the same defaults the script uses', () => {
  for (const [k, v] of Object.entries(DEFAULTS)) {
    const m = page.match(new RegExp(`id="d-${k}"[^>]*? value="([^"]*)"`));
    if (m) assert.equal(m[1], k === 'quote' || k === 'turoQ' ? '' : String(v), k);
  }
});

test('the table in the article matches the calculator', () => {
  const w = route(CITY('Chicago'), CITY('Phoenix'));
  for (const days of [14, 30, 60, 90, 180]) {
    const o = calc({ ...w, days }).options;
    const row = ['drive', 'turo', 'rent', 'buy', 'ship'].map(k => `<td(?: class="lo")?>\\${usd(o[k].cost)}</td>`).join('');
    assert.match(page, new RegExp(row), `${days} days`);
  }
});

test('every pair of cities gives sane miles, and every bill adds up', () => {
  const n = DATA.cities.length;
  assert.equal(n, 60);
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    const w = route(a, b);
    if (a === b) { assert.equal(w, null); continue; }
    assert.ok(w.miles > 30 && w.miles < 3600, `${w.from} ${w.to} ${w.miles}`);
    assert.equal(w.miles, route(b, a).miles);
    assert.ok(w.fly === 0 || (w.fly > 50 && w.fly < 700), `${w.from} ${w.to} ${w.fly}`);
    for (const trip of ['round', 'one']) {
      const r = calc({ miles: w.miles, fly: w.fly || DEFAULTS.fly, rent: w.rent || DEFAULTS.rent, turo: w.turo || DEFAULTS.turo, trip, pay: 400 });
      for (const o of Object.values(r.options)) {
        const sum = Object.entries(o).reduce((t, [k, v]) => t + (k === 'cost' ? 0 : v), 0);
        assert.ok(Math.abs(sum - o.cost) < 0.01);
      }
    }
  }
});

test('a car payment goes in every round-trip total and never changes the order', () => {
  const a = calc({ days: 60 }), b = calc({ days: 60, pay: 450 });
  assert.deepEqual(a.order, b.order);
  for (const k of a.order) assert.equal(Math.round(b.options[k].cost - a.options[k].cost), 900);
  assert.equal(calc({ trip: 'one', pay: 450 }).options.drive.cost, calc({ trip: 'one' }).options.drive.cost);
});

test('the article credits no group or person for advice', () => assert.doesNotMatch(page, /trucker (Facebook )?group/i));

test('every little number has a source, and every source is used', () => {
  const cited = new Set([...page.matchAll(/href="#src-(\d+)"/g)].map(m => m[1]));
  const listed = new Set([...page.matchAll(/id="src-(\d+)"/g)].map(m => m[1]));
  assert.deepEqual([...cited].sort(), [...listed].sort());
});

test('the 2,500-mile example, the shipping table and the Google answers match the calculator', () => {
  const r = calc({ trip: 'one' }), d = r.options.drive;
  for (const n of [d.gas, d.hotel, d.wear, d.food]) assert.ok(page.includes(`<td>${usd(n)}</td>`), usd(n));
  assert.ok(page.includes(`about ${usd(d.cost)} one way`));
  assert.ok(page.includes(`about ${Math.round(r.drive.hoursOne)} hours on the road`));
  for (const miles of [500, 1000, 2500]) {
    const q = calc({ miles });
    assert.ok(page.includes(`<td>${usd(q.shipRange[0])} to ${usd(q.shipRange[1])}</td><td>${usd(q.each)}</td><td>${q.arriveDays.join(' to ')} days</td>`), miles);
  }
  const w = route(CITY('Chicago'), CITY('Phoenix'));
  assert.equal(page.split(`once you stay ${calc({ ...w }).tips.shipRent} days`).length, 3); // text and Google answer
});

test('the shipping range holds the published average and both real quotes', () => {
  const [lo, hi] = calc({ miles: 2500 }).shipRange;
  for (const q of [1406, 1735, 2150]) assert.ok(q >= lo && q <= hi, q);
});

test('the article keeps the sky look and has one app prompt', () => {
  assert.equal(page.split('sky-article.css').length, 2);
  assert.equal(page.split('class="sky-band"').length, 2);
  assert.equal(page.split('class="article-cta"').length, 2);
});

test('a small town: airport miles cost gas on every choice but driving, and the bills still add up', () => {
  const far = { miles: 2513, fly: 208, rent: 67, turo: 57, days: 14 }, a = calc(far), b = calc({ ...far, air: 223 });
  const gas = 223 * 2 * DEFAULTS.gas / DEFAULTS.mpg;
  assert.equal(b.options.drive.cost, a.options.drive.cost);
  for (const k of ['ship', 'rent', 'turo', 'buy']) {
    const o = b.options[k];
    assert.ok(Math.abs(o.cost - a.options[k].cost - gas) < 0.01, k);
    assert.ok(Math.abs(Object.entries(o).reduce((t, [n, v]) => t + (n === 'cost' ? 0 : v), 0) - o.cost) < 0.01, k);
  }
  assert.ok(b.tips.driveRent <= a.tips.driveRent);
  assert.match(page, /id="d-road"/);
});

test('any town: miles land near the real road miles', () => {
  const { place, between } = globalThis.McShipCar;
  const baker = place('Baker City, OR', -117.83, 44.77), island = place('St. George Island, FL', -84.89, 29.65), w = between(baker, island);
  assert.equal(w.fromHub, 'Boise, ID');
  assert.ok(Math.abs(w.miles / 2513 - 1) < 0.06, w.miles); // OpenStreetMap roads, 2,513
  assert.ok(Math.abs(baker.off / 128 - 1) < 0.2, baker.off);
  const a = place('Chicago, IL'), b = place('Phoenix, AZ');
  assert.equal(between(a, b).miles, route(CITY('Chicago'), CITY('Phoenix')).miles);
  assert.equal(between(a, b).air, 0);
  assert.equal(between(a, a), null);
});

test('a Turo price the reader found replaces the daily price, the fee and the discount', () => {
  assert.equal(calc({ days: 30, turoQ: 600 }).options.turo.car, 600);
  assert.equal(calc({ days: 30, turoQ: 0 }).options.turo.cost, calc({ days: 30 }).options.turo.cost);
});

test('the town files hold every listed city and only clean rows', () => {
  let n = 0;
  for (const f of fs.readdirSync(new URL('../../assets/towns/', import.meta.url))) for (const l of fs.readFileSync(new URL('../../assets/towns/' + f, import.meta.url), 'utf8').trim().split('\n')) { n++; assert.match(l, /^[^|]+\|[A-Z]{2}\|-\d+\.\d\d\|\d\d\.\d\d$/); }
  assert.ok(n > 30000, n);
  assert.equal(DATA.at.length, DATA.cities.length);
});

test('stay, then on to a third place: driving covers both legs, flying still has to move the car', () => {
  const far = { trip: 'on', miles: 2500, miles2: 1900, miles3: 1000, days: 60, fly: 300, fly2: 250, turoQ: 1300 }, r = calc(far), o = r.options;
  const one = m => { const d = calc({ trip: 'one', miles: m }).options.drive; return d.cost; };
  const local = 60 * 30 * DEFAULTS.gas / DEFAULTS.mpg;
  assert.ok(Math.abs(o.drive.cost - one(2500) - one(1900) - local) < 0.01);
  assert.ok(Math.abs(o.turo.cost - 1300 - 600 - one(1000) - local) < 0.01);
  assert.ok(Math.abs(o.ship.fly - 550) < 0.01);
  for (const v of Object.values(o)) assert.ok(Math.abs(Object.entries(v).reduce((t, [k, n]) => t + (k === 'cost' ? 0 : n), 0) - v.cost) < 0.01);
});

test('service, parking and premium gas land only where they belong', () => {
  const a = calc({ days: 60 }).options, b = calc({ days: 60, service: 300, park: 100, gas: 4.25, hireGas: 3.33 }).options;
  assert.ok(b.drive.cost - a.drive.cost > 300);
  for (const k of ['rent', 'turo', 'buy']) assert.ok(Math.abs(b[k].cost - a[k].cost - 200) < 0.01, k);
  assert.equal(b.drive.park, undefined);
});

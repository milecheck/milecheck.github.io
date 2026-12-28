// Checks the ship / rent / Turo / drive calculator and the numbers printed in its article.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../../assets/ship-car-decider.js';

const { calc, DEFAULTS } = globalThis.McShipCar;
const page = fs.readFileSync(new URL('../../blog/ship-your-car-or-rent-turo-or-drive.html', import.meta.url), 'utf8');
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
    if (m) assert.equal(m[1], k === 'quote' ? '' : String(v), k);
  }
});

test('the table in the article matches the calculator', () => {
  for (const days of [14, 30, 60, 90, 120]) {
    const o = calc({ days }).options;
    const row = ['ship', 'rent', 'turo', 'drive'].map(k => `<td(?: class="lo")?>\\${usd(o[k].cost)}</td>`).join('');
    assert.match(page, new RegExp(row), `${days} days`);
  }
});

test('every little number has a source, and every source is used', () => {
  const cited = new Set([...page.matchAll(/href="#src-(\d+)"/g)].map(m => m[1]));
  const listed = new Set([...page.matchAll(/id="src-(\d+)"/g)].map(m => m[1]));
  assert.deepEqual([...cited].sort(), [...listed].sort());
});

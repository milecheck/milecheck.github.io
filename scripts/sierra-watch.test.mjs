// The job that keeps the storm answers fresh, with a pretend clock.
//   node --test scripts/sierra-watch.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { watch, wait } from './sierra-watch.mjs';
const MIN = 60e3;
async function go(results, o = {}) {
  let t = 0; const at = [], r = await watch({ now: () => t, sleep: async (ms) => { t += ms; }, log() {}, ...o, pass: async (n) => { at.push(Math.round(t / MIN)); t += 2 * MIN; return results[Math.min(n, results.length) - 1]; } });
  return { ...r, at };
}
const storm = { ok: true, why: 'chains' }, quiet = { ok: true, why: '' }, bad = { ok: false, why: 'chains' };
test('a quiet day is one reading', async () => assert.deepEqual(await go([quiet]), { ok: true, n: 1, at: [0] }));
test('in a storm it reads every 20 minutes for up to five hours', async () => {
  const r = await go([storm]); assert.equal(r.ok, true); assert.deepEqual(r.at.slice(0, 4), [0, 20, 40, 60]); assert.equal(r.at.at(-1), 280);
});
test('it stops when the storm does', async () => assert.deepEqual(await go([storm, storm, quiet]), { ok: true, n: 3, at: [0, 20, 40] }));
test('one bad pass is given another look, two in a row end it red', async () => {
  assert.equal((await go([storm, bad, storm, quiet])).ok, true); assert.deepEqual(await go([storm, bad, bad]), { ok: false, n: 3, at: [0, 20, 40] });
});
test('on a quiet day one bad pass is red at once', async () => assert.equal((await go([{ ok: false, why: '' }])).ok, false));
test('a run that starts right after another waits until the copy is 20 minutes old', () => {
  const now = Date.parse('2026-12-29T22:10:00Z'), h = (t) => `<section class="mc-si" data-read="${t}">`;
  assert.equal(wait(h('2026-12-29T22:00:00.000Z'), now), 10 * MIN); assert.equal(wait(h('2026-12-29T21:00:00.000Z'), now), 0); assert.equal(wait('', now), 0); assert.equal(wait(h('2026-12-29T23:00:00.000Z'), now), 0);
});

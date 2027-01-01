import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chainsRequired, decide, describe, fileFor, look, parseArgs, serve } from '../capture-board-shots.mjs';

const root = resolve(fileURLToPath(new URL('../../', import.meta.url)));
const SNOQ = 'WSDOT: Traction Tires Required, Chains required on Vehicles over 10,000 gross vehicle weight. Oversize Vehicles Prohibited. Snow and slush';
const STEVENS = 'WSDOT: Eastbound: Traction Tires Required, Chains required on Vehicles over 10,000 gross vehicle weight. Oversize Vehicles Prohibited. Westbound: Traction Tires Advised, Oversize Vehicles Prohibited. Compact snow and ice.';

test('chains count only when the DOT says they are required', () => {
  for (const s of [SNOQ, STEVENS, 'Chains are required', 'Westbound: chains required except AWD']) assert.equal(chainsRequired(s), true, s);
  for (const s of ['', null, 'Carry chains or traction tires', 'Chains not required', 'No chains required', 'Chains are no longer required',
    'Traction tires required, carry chains', 'Chains or traction tires required', 'Chains may be required', 'Chains required when snowing',
    'Chain up area closed']) assert.equal(chainsRequired(s), false, String(s));
});

test('a chain requirement is saved once, then again after it lifts and returns', () => {
  const on = { status: 'CHAINS REPORTED', desc: SNOQ }, off = { status: 'WINTER REPORT', desc: 'WSDOT: Snow' };
  let r = decide(undefined, on);
  assert.equal(r.save, 'chains-required');
  r = decide(r.state, on);
  assert.equal(r.save, null);
  r = decide(r.state, off);
  assert.equal(r.save, null);
  assert.equal(decide(r.state, on).save, 'chains-required');
  assert.equal(decide(undefined, { status: 'CHAINS REPORTED', desc: 'WSDOT: Carry chains' }).save, null);
});

test('a closure is saved, and reopened only after a closure was seen', () => {
  const shut = { status: 'CLOSURE REPORTED', desc: 'ODOT: Crash, 6 mi E' }, open = { status: 'NO CLOSURES REPORTED', desc: 'none' };
  assert.equal(decide(undefined, open).save, null);
  const a = decide(undefined, shut);
  assert.equal(a.save, 'closed');
  assert.equal(decide(a.state, shut).save, null);
  assert.equal(decide(a.state, { ...shut, desc: 'ODOT: Rock slide, 9 mi E' }).save, 'closed');
  const b = decide(a.state, open);
  assert.equal(b.save, 'reopened');
  assert.equal(decide(b.state, open).save, null);
});

test('a board that is loading or cut off never counts as reopened', () => {
  const shut = decide(undefined, { status: 'CLOSURE REPORTED', desc: 'x' }).state;
  for (const status of ['', undefined, 'CHECKING…', 'REPORTS UNAVAILABLE']) {
    const r = decide(shut, { status, desc: '' });
    assert.equal(r.save, null);
    assert.deepEqual(r.state, shut);
  }
});

test('the note beside a picture carries the exact words and the caution', () => {
  const seen = { status: 'CHAINS REPORTED', desc: SNOQ, clock: '1:53 AM' };
  const t = describe({ board: 'i90-snoqualmie', kind: 'chains-required', seen, at: 'now' });
  assert.ok(t.includes(SNOQ) && t.includes('1:53 AM'));
  assert.match(describe({ board: 'b', kind: 'reopened', seen, at: 'now', before: 'crash' }), /crash[\s\S]*Check the DOT site/);
});

test('the local server serves boards and nothing outside the site or hidden', async () => {
  assert.equal(fileFor(root, '/boards/i84-pendleton'), join(root, 'boards/i84-pendleton.html'));
  for (const p of ['/../../etc/passwd', '/%2e%2e/%2e%2e/etc/passwd', '/.git/config', '/boards/nope', '/%']) assert.equal(fileFor(root, p), null, p);
  const s = await serve(root);
  try {
    const r = await fetch(`http://127.0.0.1:${s.address().port}/boards/i84-pendleton.html?x=1`);
    assert.equal(r.status, 200);
    assert.match(await r.text(), /id="statusVal"/);
  } finally { s.close(); }
});

// A stand-in for Chrome that reads out one board state after another.
function fakeChrome(reads) {
  let i = 0;
  return async (method) => {
    if (method === 'Runtime.evaluate') return { result: { value: reads[Math.min(i++, reads.length - 1)] } };
    return method === 'Page.captureScreenshot' ? { data: Buffer.from('picture').toString('base64') } : {};
  };
}

test('one look waits for loading, then writes the picture and its note', async () => {
  const out = mkdtempSync(join(tmpdir(), 'shots-test-'));
  const args = { base: 'http://x', boards: ['i90-snoqualmie'], out, log() {}, wait: async () => {} };
  const on = { status: 'CHAINS REPORTED', desc: SNOQ, clock: '1:53 AM', camerasLoading: false };
  try {
    const state = {};
    await look({ ...args, state, send: fakeChrome([{ status: 'CHECKING…' }, { ...on, camerasLoading: true }, on]) });
    const files = readdirSync(out).sort();
    assert.equal(files.length, 2);
    assert.match(files[0], /^i90-snoqualmie-chains-required-\d{4}-\d\d-\d\d-\d{4}\.png$/);
    assert.equal(readFileSync(join(out, files[0]), 'utf8'), 'picture');
    assert.ok(readFileSync(join(out, files[1]), 'utf8').includes(SNOQ));
    assert.equal(state['i90-snoqualmie'].kind, 'chains-required');
  } finally { rmSync(out, { recursive: true }); }
});

test('a board that changes during the picture is not saved', async () => {
  const out = mkdtempSync(join(tmpdir(), 'shots-test-'));
  const on = { status: 'CHAINS REPORTED', desc: SNOQ, camerasLoading: false };
  try {
    const state = {};
    await look({ base: 'http://x', boards: ['i90-snoqualmie'], out, state, log() {}, wait: async () => {},
      send: fakeChrome([on, { status: 'WINTER REPORT', desc: 'Snow', camerasLoading: false }]) });
    assert.deepEqual(readdirSync(out), []);
    assert.deepEqual(state, {});
  } finally { rmSync(out, { recursive: true }); }
});

test('options are checked', () => {
  assert.equal(parseArgs(['--every', '10', '--boards', 'i84-pendleton.html']).boards[0], 'i84-pendleton');
  for (const a of [['--every', '1'], ['--boards', '../x'], ['--boards', 'nope'], ['--wat'], ['--out']]) assert.throws(() => parseArgs(a));
});

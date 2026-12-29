#!/usr/bin/env node
// sierra-watch.mjs: keeps the Sierra storm answers fresh although GitHub skips most of our scheduled runs (2026-12-29).
// Between Dec 28, 10 PM and Dec 29, 2 PM GitHub started 2 of about 32 runs. So a run that does start stays: while there is a storm it reads
// Caltrans again every 20 minutes for up to five hours. A run that GitHub started meanwhile is waiting and takes over. On a quiet day it reads once.
// Each pass takes the newest main, runs the tests, saves the copies, pushes them and checks them against Caltrans' own road page.
// One bad pass can be Caltrans changing its mind between two pages. Two in a row end the run red, and GitHub emails the repo owner.
//   node scripts/sierra-watch.mjs        # from .github/workflows/sierra-status.yml only: it resets the checkout and pushes
// It pushes to the branch it runs on, so a trial run on another branch never touches the live site.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
const MIN = 60e3;

// Runs passes until time is up, the storm is over or two passes in a row fail. Everything it touches is passed in, so the test can run it.
export async function watch({ pass, sleep, now, every = 20 * MIN, total = 300 * MIN, log = console.log }) {
  const end = now() + total; let bad = 0, n = 0;
  for (;;) {
    const t = now(), r = await pass(++n); bad = r.ok ? 0 : bad + 1;
    log(`Pass ${n}: ${r.ok ? 'good' : 'not good'}. ${r.why ? `Staying on, ${r.why}` : 'Nothing going on'}`);
    if (!r.ok && (bad > 1 || !r.why)) return { ok: false, n };
    if (!r.why || t + every >= end) return { ok: true, n };
    await sleep(Math.max(0, t + every - now()));
  }
}
// How long until the saved copy is 20 minutes old. A copy with no time, or one from the future, is read again at once.
export function wait(html, now, every = 20 * MIN) { const m = html.match(/class="mc-si"[^>]*data-read="([^"]*)"/), a = m ? now - Date.parse(m[1]) : NaN; return a >= 0 && a < every ? every - a : 0; }

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), BRANCH = process.env.GITHUB_REF_NAME, WHY = path.join(process.env.RUNNER_TEMP || '/tmp', 'sierra-stormy');
  if (!process.env.GITHUB_ACTIONS || !BRANCH) { console.log('This resets the checkout and pushes, so it only runs in GitHub Actions.'); process.exit(1); }
  const FILES = ['passes/donner/index.html', 'passes/echo-summit/index.html', 'is-i-80-open-donner-pass/index.html', 'assets/sierra-report.json'];
  const run = (c, ...a) => spawnSync(c, a, { cwd: SITE, stdio: 'inherit', env: { ...process.env, SIERRA_STORMY: WHY } }).status === 0;
  const latest = () => run('git', 'fetch', '-q', '--depth', '1', 'origin', BRANCH) && run('git', 'reset', '-q', '--hard', 'FETCH_HEAD');
  const nap = (ms) => new Promise((f) => setTimeout(f, ms));
  // GitHub starts several of our jobs minutes apart, and a waiting run starts right after the one before it. One reading per 20 minutes is enough.
  if (/^(schedule|workflow_run)$/.test(process.env.GITHUB_EVENT_NAME)) { latest(); const w = wait(fs.readFileSync(path.join(SITE, FILES[0]), 'utf8'), Date.now()); console.log(`Waiting ${Math.round(w / MIN)} minutes: the saved copy is new.`); await nap(w); }
  const save = () => {
    const bake = () => run('node', 'scripts/bake-sierra.mjs') && run('node', 'scripts/check-page-structure.mjs') && run('git', 'add', ...FILES);
    for (let i = 0; i < 3; i++) { // somebody else may push while we read: take theirs and read again
      if (!latest() || !run('node', '--test', '--test-reporter=dot', 'scripts/sierra-live.test.mjs', 'scripts/sierra-pages.test.mjs', 'scripts/sierra-report.test.mjs', 'scripts/sierra-watch.test.mjs') || !bake()) return false;
      if (run('git', 'diff', '--cached', '--quiet')) return true;
      if (run('git', 'commit', '-qm', `Sierra storm answers refresh ${new Date().toISOString().slice(0, 16)}Z`) && run('git', 'push', '-q', 'origin', `HEAD:${BRANCH}`)) return true;
    }
    return false;
  };
  let why = '';
  const pass = async (n) => {
    console.log(`::group::Pass ${n}, ${new Date().toISOString()}`); fs.rmSync(WHY, { force: true });
    const saved = save(), right = run('node', 'scripts/check-sierra.mjs'); console.log('::endgroup::');
    if (fs.existsSync(WHY)) why = fs.readFileSync(WHY, 'utf8'); // no reading this time: go by the last one
    return { ok: saved && right, why };
  };
  const num = (v, d) => (+v > 0 ? +v * MIN : d);
  const r = await watch({ pass, now: Date.now, sleep: nap, every: num(process.env.SIERRA_EVERY, 20 * MIN), total: num(process.env.SIERRA_TOTAL, 300 * MIN) });
  console.log(r.ok ? `Done after ${r.n} pass(es).` : '::error::Sierra answers: a pass failed. Open the last group above to see which step.');
  process.exit(r.ok ? 0 : 1);
}

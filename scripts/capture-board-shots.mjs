// capture-board-shots.mjs: saves a TV-size picture of a road board when something real is happening.
//
// Leah wants pictures of the boards with chains required, a road closed and a road reopened
// (Dec 30, 2026). Those only last a few hours, so this watches the boards and saves the
// picture when the DOT really reports it. It never changes what a board shows.
//
//   node scripts/capture-board-shots.mjs                      # look once
//   node scripts/capture-board-shots.mjs --every 10           # look every 10 minutes until stopped
//   node scripts/capture-board-shots.mjs --boards i90-snoqualmie,i84-pendleton
//   node scripts/capture-board-shots.mjs --now                # save each board as it is, whatever it says
//
// Pictures go to ~/milecheck-board-shots (change with --out). Each one is 1920x1080 with a
// .txt beside it holding the DOT's exact words and the time. Nothing is uploaded or posted.
//
// Needs Node 22 or newer and Google Chrome, and installs nothing. If Chrome is somewhere
// unusual, set CHROME_PATH. It shows the boards from this checkout, so run it from the branch
// whose boards you want in the picture.
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_BOARDS = ['i90-snoqualmie', 'i84-pendleton', 'us2-stevens-pass'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// True only when the DOT's words say chains are required now. "Carry chains", "chains not
// required" and "chains or traction tires required" are all a no: a missed picture is better
// than a wrong one.
export function chainsRequired(text) {
  return String(text || '').split(/[.;,\n]|\bEastbound:|\bWestbound:|\bNorthbound:|\bSouthbound:/i).some((part) =>
    /\bchains?\s+(?:(?:are|is|now)\s+)*(?:required|mandatory)\b/i.test(part) &&
    !/\b(?:not?|carry|carried|when|if|may|unless|possible|expected)\b/i.test(part));
}

// What to save for one look at one board. `prev` is what the last look left behind.
// Returns { save: null | 'chains-required' | 'closed' | 'reopened', state }.
export function decide(prev, { status, desc }) {
  const last = prev || {};
  if (!status || /^(CHECKING|REPORTS UNAVAILABLE)/i.test(status)) return { save: null, state: last };
  if (/^CLOSURE REPORTED/i.test(status)) {
    return { save: last.kind === 'closed' && last.desc === desc ? null : 'closed', state: { kind: 'closed', desc } };
  }
  const chains = /^CHAINS REPORTED/i.test(status) && chainsRequired(desc);
  const state = { kind: chains ? 'chains-required' : 'other', desc };
  if (last.kind === 'closed') return { save: 'reopened', state: { ...state, closedDesc: last.desc } };
  return { save: chains && last.kind !== 'chains-required' ? 'chains-required' : null, state };
}

export function describe({ board, kind, seen, at, before }) {
  return [
    `Board: ${board}`,
    `Saved because: ${kind}`,
    `Saved at: ${at}`,
    `Clock on the board: ${seen.clock}`,
    `Board says: ${seen.status}`,
    `DOT's words: ${seen.desc}`,
    kind === 'reopened' ? `Closure on the board before this: ${before}` : '',
    kind === 'reopened' ? 'The closure is gone from the board. Check the DOT site before you call the road reopened.' : '',
    kind === 'closed' ? 'Read the DOT\'s words before you post: it can be a ramp, one direction or a seasonal closure.' : '',
    seen.camerasLoading ? 'At least one camera had not loaded when this was saved.' : '',
  ].filter(Boolean).join('\n') + '\n';
}

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2' };

// The file a web address stands for, or null when it is missing or outside the site.
export function fileFor(root, urlPath) {
  let p;
  try { p = decodeURIComponent(urlPath.split(/[?#]/)[0]); } catch { return null; }
  const base = resolve(root, '.' + p);
  if (base !== root && !base.startsWith(root + sep)) return null;
  if (base.slice(root.length).split(sep).some((n) => n.startsWith('.'))) return null;
  return [base, base + '.html', join(base, 'index.html')].find((f) => existsSync(f) && statSync(f).isFile()) || null;
}

export function serve(root) {
  const server = createServer((req, res) => {
    const f = fileFor(root, req.url || '/');
    if (!f) { res.writeHead(404).end('Not found'); return; }
    res.writeHead(200, { 'content-type': TYPES[extname(f)] || 'application/octet-stream' }).end(readFileSync(f));
  });
  return new Promise((done) => server.listen(0, '127.0.0.1', () => done(server)));
}

const READ = `(() => {
  const t = (id) => (document.getElementById(id) || {}).textContent || '';
  return { status: t('statusVal').trim(), desc: t('statusDesc').trim(), clock: t('clock').trim(),
    camerasLoading: document.body.innerText.includes('Loading camera') };
})()`;

// Opens a board and waits until its reports, then its cameras, have loaded.
export async function readBoard(send, url, { wait = sleep, tries = 60 } = {}) {
  await send('Page.navigate', { url });
  let seen = {};
  for (let i = 0; i < tries; i++) {
    await wait(500);
    const r = await send('Runtime.evaluate', { expression: READ, returnByValue: true });
    seen = (r.result && r.result.value) || {};
    if (seen.status && !/^CHECKING/i.test(seen.status) && !seen.camerasLoading) break;
  }
  return seen;
}

function chromePath() {
  const pf = [process.env.PROGRAMFILES, process.env['PROGRAMFILES(X86)'], process.env.LOCALAPPDATA].filter(Boolean);
  return [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ...pf.map((d) => join(d, 'Google/Chrome/Application/chrome.exe')),
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable'].find((f) => f && existsSync(f));
}

async function openChrome() {
  const bin = chromePath();
  if (!bin) throw new Error('Google Chrome was not found. Set CHROME_PATH to where it is.');
  const profile = mkdtempSync(join(tmpdir(), 'milecheck-shots-'));
  const proc = spawn(bin, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  let failed = null;
  proc.on('error', (e) => { failed = e; });
  const close = async () => {
    if (proc.exitCode === null && !failed) {
      const gone = new Promise((r) => proc.once('exit', r));
      proc.kill();
      await Promise.race([gone, sleep(5000)]);
    }
    try { rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* the system clears temp folders */ }
  };
  try {
    const portFile = join(profile, 'DevToolsActivePort');
    let port = '';
    for (let i = 0; i < 60 && !port; i++) {
      if (failed) throw failed;
      await sleep(250);
      if (existsSync(portFile)) port = readFileSync(portFile, 'utf8').split('\n')[0].trim();
    }
    if (!port) throw new Error('Chrome did not start.');
    const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
    const ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
    await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = () => no(new Error('Could not talk to Chrome.')); });
    let id = 0;
    const waiting = new Map();
    ws.onmessage = (m) => {
      const d = JSON.parse(m.data), w = waiting.get(d.id);
      if (!w) return;
      waiting.delete(d.id);
      d.error ? w.no(new Error(d.error.message)) : w.ok(d.result);
    };
    ws.onclose = () => { for (const w of waiting.values()) w.no(new Error('Chrome closed.')); waiting.clear(); };
    const send = (method, params = {}) => new Promise((ok, no) => {
      waiting.set(++id, { ok, no });
      ws.send(JSON.stringify({ id, method, params }));
    });
    await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    return { send, close: async () => { ws.close(); await close(); } };
  } catch (e) { await close(); throw e; }
}

const stamp = (d) => {
  const n = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())}-${n(d.getHours())}${n(d.getMinutes())}`;
};

// One look at every board. `state` is changed in place and only moves on once a picture is saved.
export async function look({ send, base, boards, state, out, now = false, log = console.log, wait }) {
  for (const board of boards) {
    try {
      const seen = await readBoard(send, `${base}/boards/${board}.html`, { wait });
      const { save, state: next } = decide(state[board], seen);
      const kind = now ? (seen.status ? 'as-it-is' : null) : save;
      if (kind) {
        const shot = await send('Page.captureScreenshot', { format: 'png' });
        // The board can refresh while it is being photographed, so check that it still says the same.
        const after = (await send('Runtime.evaluate', { expression: READ, returnByValue: true })).result.value;
        if (after.status !== seen.status || after.desc !== seen.desc) { log(`${board}: changed during the picture, will look again`); continue; }
        const d = new Date(), name = join(out, `${board}-${kind}-${stamp(d)}`);
        writeFileSync(name + '.png', Buffer.from(shot.data, 'base64'));
        writeFileSync(name + '.txt', describe({ board, kind, seen, at: d.toString(), before: (state[board] || {}).desc }));
        log(`${board}: saved ${name}.png`);
      } else {
        log(`${board}: nothing to save. ${seen.status || 'The board did not load'}${seen.desc ? '. ' + seen.desc : ''}`);
      }
      if (!now) state[board] = next;
    } catch (e) { log(`${board}: skipped, ${e.message}`); }
  }
  return state;
}

export function parseArgs(argv) {
  const o = { boards: DEFAULT_BOARDS, every: 0, now: false, out: join(homedir(), 'milecheck-board-shots') };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i], v = argv[i + 1];
    if (a === '--now') { o.now = true; continue; }
    if (!['--boards', '--every', '--out'].includes(a) || !v || v.startsWith('--')) throw new Error(`Can't read "${a}". See the top of this file.`);
    i++;
    if (a === '--boards') o.boards = v.split(',').map((s) => s.trim().replace(/\.html$/, '')).filter(Boolean);
    if (a === '--out') o.out = resolve(v);
    if (a === '--every') { o.every = Number(v); if (!(o.every >= 5)) throw new Error('--every is in minutes, 5 or more.'); }
  }
  for (const b of o.boards) if (!/^[a-z0-9-]+$/.test(b) || !existsSync(join(SITE, 'boards', b + '.html'))) throw new Error(`There is no board called "${b}".`);
  return o;
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  mkdirSync(o.out, { recursive: true });
  const stateFile = join(o.out, 'last-seen.json');
  let state = {};
  try { state = JSON.parse(readFileSync(stateFile, 'utf8')); } catch { /* first run */ }
  const server = await serve(SITE);
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    do {
      // A fresh Chrome each time, so one bad look can't spoil the next.
      try {
        const chrome = await openChrome();
        try { await look({ send: chrome.send, base, boards: o.boards, state, out: o.out, now: o.now }); }
        finally { await chrome.close(); }
        writeFileSync(stateFile, JSON.stringify(state, null, 2));
      } catch (e) { if (!o.every) throw e; console.log(`Skipped this look: ${e.message}`); }
      if (o.every) await sleep(o.every * 60000);
    } while (o.every);
  } finally { server.close(); }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}

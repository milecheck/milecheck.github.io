// Two homepage wording fixes (Leah, 2026-12-30: "fix both"). Exact-match asserts; a second run stops.
import { readFileSync, writeFileSync } from 'node:fs';
const F = new URL('../index.html', import.meta.url);
let s = readFileSync(F, 'utf8');
const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`expected 1, found ${n}: ${a}`); s = s.replace(a, () => b); };
rep('<h1>Mile markers and road conditions across the US and Canada.</h1>', '<h1>Mile markers across the US and Canada, with live road conditions.</h1>');
rep('<b>Alerts ahead.</b>', '<b>Alerts ahead. <em>Premium</em></b>');
rep('<b>Wind on your highway.</b>', '<b>Wind on your highway. <em>Premium</em></b>');
rep('    .hs-ph span{display:block;', '    .hs-ph em{display:inline-block;font:600 13px/1.4 var(--sans);color:#ffd479;border:1px solid rgba(255,212,121,.6);border-radius:7px;padding:1px 7px;margin-left:4px;vertical-align:2px}\n    @media(max-width:1000px){.hs-ph em{display:block;width:fit-content;margin:5px 0 2px}}\n    .hs-ph span{display:block;');
writeFileSync(F, s);
console.log('wording fixed');

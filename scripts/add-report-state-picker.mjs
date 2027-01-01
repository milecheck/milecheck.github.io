#!/usr/bin/env node
// add-report-state-picker.mjs: puts a "See your state's report" picker right under the opening paragraph of every
// national Highway Report from November 2026 on, so a reader finds their state without scrolling.
//
// Why (Leah, 2026-12-21, on the November national report): "On the national report, it was hard to see where to pick
// a state, like see the report for your state. Make that note as well for next time." The November picker sat under
// "What stood out", about two phone screens down. Lesson for every future report: the state picker goes in the first
// screen, under the opening paragraph, before anything else.
//
// The picker is a plain <select> that opens the state page in the same tab (same as #95: a new tab from a select is
// a pop-up some browsers block). The list is built from the report's own states folder, US states first, then the
// Canadian provinces, so a new month needs no edits here. It runs from scripts/finish-pages.mjs, so a new month's
// national page gets it as soon as its folder blog/highway-report-<month>-<year>-states/ exists.
//
// STICKY (Leah's pick, off until she chooses it): on phones, a "See your state's report" bar stays at the bottom of
// the screen once the top picker scrolls away, and hides again when another picker or the page footer is on screen.
//
//   node scripts/add-report-state-picker.mjs           write
//   node scripts/add-report-state-picker.mjs --check   exit 1 if a page is missing the picker or out of date
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BLOG = resolve(ROOT, 'blog');
const CHECK = process.argv.includes('--check');
const STICKY = false;
const FIRST = 2026 * 12 + 10; // November 2026 (0-based month): earlier reports keep their own layout
const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const CANADA = new Set(['alberta', 'british-columbia', 'manitoba', 'ontario', 'quebec', 'saskatchewan', 'new-brunswick', 'nova-scotia', 'yukon']);
const START = '<!-- statepick:start -->', END = '<!-- statepick:end -->';
const BLOCK_RE = /\n?[ \t]*<!-- statepick:start -->[\s\S]*?<!-- statepick:end -->/g;

const nameOf = (slug) => slug.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function stats(folder, slugs) {
  // Per-state numbers read from the state pages already in the folder (nothing new is fetched or invented).
  const out = {};
  for (const s of slugs) {
    const h = readFileSync(resolve(BLOG, folder, s + '.html'), 'utf8');
    const o = { n: nameOf(s) };
    const c = /<div><b>([\d,]+)<\/b><span>crash alerts<\/span>/.exec(h);
    const w = /<div><b>([\d,]+)<\/b><span>(winter closures[^<]*)<\/span>/.exec(h);
    if (c) o.c = c[1];
    if (w) o.w = w[1] + ' ' + w[2];
    out[s] = o;
  }
  return out;
}

function block(folder, slugs, data, month) {
  const us = slugs.filter((s) => !CANADA.has(s)), ca = slugs.filter((s) => CANADA.has(s));
  const opts = (list) => list.map((s) => `<option value="${esc(folder)}/${esc(s)}.html">${esc(nameOf(s))}</option>`).join('');
  const select = (id, cls) => `<select id="${id}" class="${cls}" onchange="if(this.value)location.href=this.value"><option value="">Choose your state or province</option><optgroup label="United States">${opts(us)}</optgroup>${ca.length ? `<optgroup label="Canada">${opts(ca)}</optgroup>` : ''}</select>`;
  const css = `<style>.rp-top{margin:4px 0 22px;padding:14px 16px 16px;background:#eef6f1;border:2px solid #0f7a4f;border-radius:12px;}.rp-top label{display:block;margin:0 0 8px;font-size:19px;font-weight:800;line-height:1.25;color:#0E1116;}.rp-sel{display:block;width:100%;max-width:420px;min-height:48px;box-sizing:border-box;padding:10px 12px;font-size:17px;font-weight:600;color:#0E1116;background:#fff;border:1px solid #0f7a4f;border-radius:8px;}.method-fold.rp-about{margin:0 0 14px;}.method-fold.rp-about summary{min-height:44px;display:flex;align-items:center;padding:0;}</style>`;
  const top = `<div class="rp-top" id="your-state"><label for="rp-top-sel">See your state's report</label>${select('rp-top-sel', 'rp-sel')}</div>`;
  const bar = '', js = '';
  return `${START}${css}${top}${js}${bar}${END}`;
}

let changed = 0, ok = 0;
const bad = [];
for (const f of readdirSync(BLOG).sort()) {
  const m = /^road-report-([a-z]+)-(\d{4})\.html$/.exec(f);
  if (!m || !MONTHS.includes(m[1])) continue;
  if (+m[2] * 12 + MONTHS.indexOf(m[1]) < FIRST) continue;
  const folder = `highway-report-${m[1]}-${m[2]}-states`;
  if (!existsSync(resolve(BLOG, folder))) continue;
  const slugs = readdirSync(resolve(BLOG, folder)).filter((x) => x.endsWith('.html') && x !== 'index.html').map((x) => x.slice(0, -5)).sort();
  const p = resolve(BLOG, f);
  const html = readFileSync(p, 'utf8');
  // One folded "About this report" section sits right under the picker, so the report starts on the first screen.
  // Leah 2026-12-27: the old "About this report" fold and the "Where these numbers come from" fold repeated each other.
  let clean = html.replace(BLOCK_RE, '');
  clean = clean.replace(/<details class="rp-about" id="rp-about"><summary>About this report<\/summary>[\s\S]*?<\/details>/, '');
  clean = clean.replace(/\n?[ \t]*<p class="article-lead">[\s\S]*?<\/p>/, ''); // the lead repeats the recap section below
  const mf = /\n?[ \t]*<details class="method-fold( rp-about)?"[^>]*><summary>[\s\S]*?<\/summary><div class="method-box">([\s\S]*?)<\/div><\/details>/.exec(clean);
  if (!mf) { bad.push(`${f}: no method-fold (where the numbers come from) to merge into the About section`); continue; }
  const longText = mf[2];
  const scope = /published by (.+?), from a daily copy/.exec(longText), win = /daily copy taken (.+?)\.(?= |$)/.exec(longText);
  let body = longText;
  if (!mf[1]) {
    if (!scope || !win) { bad.push(`${f}: cannot read source line from the method text`); continue; }
    const four = /Alaska, Arizona, Montana and Utah/.test(longText) ? ' Alaska, Arizona, Montana and Utah post roadwork as road conditions, so each roadwork condition is counted once per route, milepost and description.' : '';
    body = `Counts are unique alerts published by ${scope[1]}, from a daily copy taken ${win[1]}. Each alert is counted once, and alerts posted and removed between two daily copies are not counted, so these figures show what MileCheck captured in its daily copies, not every event on the road.${four}`;
  }
  clean = clean.replace(mf[0], '');
  const by = /<p class="article-byline">[\s\S]*?<\/p>/.exec(clean);
  if (!by) { bad.push(`${f}: no <p class="article-byline"> to put the picker under`); continue; }
  const at = by.index + by[0].length;
  const fold = `<details class="method-fold rp-about" id="rp-about"><summary>About this report and where the numbers come from</summary><div class="method-box">${body}</div></details>`;
  const out = clean.slice(0, at) + '\n      ' + block(folder, slugs) + fold + clean.slice(at);
  if (out === html) { ok++; continue; }
  if (CHECK) { bad.push(`${f}: state picker missing or out of date (run node scripts/add-report-state-picker.mjs)`); continue; }
  writeFileSync(p, out); changed++;
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`report state picker: ${changed} written, ${ok} already current`);

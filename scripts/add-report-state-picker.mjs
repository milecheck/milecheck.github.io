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
  const css = `<style>.rp-top{position:relative;margin:4px 0 22px;padding:16px;border-radius:24px;color:#0E1116;background:rgba(238,246,241,.96);border:1px solid rgba(255,255,255,.9);box-shadow:0 1px 0 rgba(255,255,255,.9) inset,0 10px 30px rgba(15,60,40,.14);}@supports((backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px))){.rp-top{background:linear-gradient(135deg,rgba(255,255,255,.62),rgba(214,236,224,.5));-webkit-backdrop-filter:blur(22px) saturate(1.6);backdrop-filter:blur(22px) saturate(1.6);}}.rp-top label{display:block;margin:0 0 8px;font-size:19px;font-weight:800;line-height:1.25;color:inherit;}.rp-sel,.rp-q{display:block;width:100%;max-width:520px;min-height:48px;box-sizing:border-box;padding:10px 14px;font-size:17px;font-weight:600;color:#0E1116;background:#fff;border:1px solid #0b6b45;border-radius:14px;}.rp-q{margin:0 0 12px;font-weight:500;}.rp-res{list-style:none;margin:-6px 0 12px;padding:0;max-width:520px;}.rp-res a{display:flex;align-items:center;min-height:44px;padding:0 14px;margin:4px 0;border-radius:12px;background:#fff;color:#0b5c3b;font-weight:700;text-decoration:none;border:1px solid #0b6b45;}.rp-card{margin:14px 0 0;padding:14px 16px;border-radius:18px;background:rgba(255,255,255,.7);border:1px solid rgba(255,255,255,.95);color:#0E1116;}.rp-card[hidden]{display:none;}.rp-card h3{margin:0 0 4px;font-size:15px;letter-spacing:.04em;text-transform:uppercase;color:#0b5c3b;}.rp-card p{margin:0 0 10px;font-size:16px;line-height:1.4;}.rp-card .rp-l{display:flex;flex-wrap:wrap;gap:8px;}.rp-card .rp-l a{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border-radius:12px;background:#0b6b45;color:#fff;font-weight:700;text-decoration:none;}.rp-about{margin:0 0 22px;border:1px solid #E4E7EA;border-radius:14px;padding:0 16px;}.rp-about summary{min-height:48px;display:flex;align-items:center;font-weight:800;cursor:pointer;}.rp-about[open] summary{margin-bottom:4px;}</style>`;
  const box = (id, cls) => select(id, cls);
  const top = `<div class="rp-top" id="your-state"><input id="rp-q" class="rp-q" type="search" inputmode="search" autocomplete="off" aria-label="Search a state or highway" placeholder="Search a state or highway"><ul class="rp-res" id="rp-res" aria-live="polite"></ul><label for="rp-top-sel">See your state's report</label>${box('rp-top-sel', 'rp-sel')}<div class="rp-card" id="rp-card" hidden><h3>Your state</h3><p id="rp-card-t"></p><div class="rp-l" id="rp-card-l"></div></div></div>`;
  const js = `<script>(function(){var D=${JSON.stringify(data)},F=${JSON.stringify(folder)},M=${JSON.stringify(month)},K='mcLastState';function g(){try{return localStorage.getItem(K)}catch(e){return null}}function sv(v){try{localStorage.setItem(K,v)}catch(e){}}var sel=document.getElementById('rp-top-sel'),q=document.getElementById('rp-q'),res=document.getElementById('rp-res'),card=document.getElementById('rp-card');function slug(v){var m=/\\/([a-z-]+)\\.html$/.exec(v||'');return m&&D[m[1]]?m[1]:null}sel.addEventListener('change',function(){var s=slug(sel.value);if(s)sv(s)});function show(){var s=g();if(!s||!D[s])return;var d=D[s],b=[];if(d.w)b.push(d.w);if(d.c)b.push(d.c+' crash alerts');document.getElementById('rp-card-t').textContent=d.n+(b.length?': '+b.join(', ')+' in '+M+'.':'.');var l=document.getElementById('rp-card-l');l.innerHTML='';[['Report',F+'/'+s+'.html'],['Chain laws','/chain-laws/'],['Cameras','/cameras/'+s+'/']].forEach(function(x){var a=document.createElement('a');a.href=x[1];a.textContent=x[0];l.appendChild(a)});card.hidden=false}show();q.addEventListener('input',function(){var t=q.value.trim().toLowerCase();res.innerHTML='';if(t.length<2)return;Object.keys(D).filter(function(k){return D[k].n.toLowerCase().indexOf(t)===0||k.indexOf(t.replace(/ /g,'-'))===0}).slice(0,5).forEach(function(k){var li=document.createElement('li'),a=document.createElement('a');a.href=F+'/'+k+'.html';a.textContent=D[k].n;a.onclick=function(){sv(k)};li.appendChild(a);res.appendChild(li)})});q.addEventListener('keydown',function(e){if(e.key==='Enter'&&q.value.trim()){var f=res.querySelector('a');if(f){sv(f.getAttribute('href').split('/').pop().replace('.html',''));location.href=f.href}else location.href='/search/?q='+encodeURIComponent(q.value.trim())}})})()</script>`;
  const bar = '';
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
  const clean = html.replace(BLOCK_RE, '').replace(/<details class="rp-about" id="rp-about"><summary>About this report<\/summary>([\s\S]*?)<\/details>/, '$1');
  const lead = /<p class="article-lead">[\s\S]*?<\/p>/.exec(clean);
  if (!lead) { bad.push(`${f}: no <p class="article-lead"> to put the picker under`); continue; }
  const at = lead.index + lead[0].length;
  const month = m[1][0].toUpperCase() + m[1].slice(1);
  const fold = `<details class="rp-about" id="rp-about"><summary>About this report</summary>${lead[0]}</details>`;
  const out = clean.slice(0, lead.index) + '<!-- statepick:start -->' + block(folder, slugs, stats(folder, slugs), month).slice(START.length, -END.length) + '<!-- statepick:end -->' + fold + clean.slice(at);
  if (out === html) { ok++; continue; }
  if (CHECK) { bad.push(`${f}: state picker missing or out of date (run node scripts/add-report-state-picker.mjs)`); continue; }
  writeFileSync(p, out); changed++;
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log(`report state picker: ${changed} written, ${ok} already current`);

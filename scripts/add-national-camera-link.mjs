#!/usr/bin/env node
// add-national-camera-link.mjs: a link to /cameras/ (the US and Canada camera map) above the map on every
// /cameras/<state or city>/ page (Leah, 2026-12-30). A second run changes nothing.
//   node scripts/add-national-camera-link.mjs
import fs from 'node:fs';
const LINE = '<!-- national-cams:start --><p class="co-wrap" style="margin-bottom:6px;font-size:15px"><a href="/cameras/" target="_blank" rel="noopener" style="color:#00704A;font-weight:600;display:inline-flex;align-items:center;min-height:44px">US and Canada camera map</a></p><!-- national-cams:end -->';
let changed = 0, seen = 0; const missing = [];
for (const d of fs.readdirSync('cameras')) {
  const f = `cameras/${d}/index.html`; if (!fs.existsSync(f)) continue;
  const o = fs.readFileSync(f, 'utf8'); if (!o.includes('id="comap"')) { missing.push(d); continue; }
  let s = o.replace(/ *<!-- national-cams:start -->[\s\S]*?<!-- national-cams:end -->\n/, ''); seen++;
  const END = '<!-- camera-route:end -->';
  let i = s.indexOf(END); if (i >= 0) i = s.indexOf('\n', i) + 1;
  if (i < 0) { const m = s.indexOf('id="comap"'); i = s.lastIndexOf('<div class="co-wrap', m); }
  if (i < 0) { missing.push(d); continue; }
  if (s[i - 1] !== '\n') i = s.lastIndexOf('\n', i) + 1;
  s = s.slice(0, i) + '  ' + LINE + '\n' + s.slice(i);
  if (s !== o) { fs.writeFileSync(f, s); changed++; }
}
console.log(`national camera link: ${changed} changed of ${seen}${missing.length ? `, no map found on ${missing.join(', ')}` : ''}`);

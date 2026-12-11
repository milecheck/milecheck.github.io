#!/usr/bin/env node
// add-page-guides.mjs (2026-12-04): page-specific "what to know" sections from data/page-guides.json.
// AdSense/Ad Manager rejected the site 12/4; these pages shared most of their text with sibling pages.
// Copy drafted by ChatGPT, approved by Leah before push. Idempotent (marker comments); placed before the footer link hub.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url));
const START = '<!-- page-guide:start -->', END = '<!-- page-guide:end -->';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const guides = JSON.parse(readFileSync(resolve(ROOT, 'data/page-guides.json'), 'utf8'));
let n = 0;
for (const [path, g] of Object.entries(guides)) {
  const f = resolve(ROOT, path, 'index.html');
  if (!existsSync(f)) { console.error('missing', path); continue; }
  const html = readFileSync(f, 'utf8');
  const block = `${START}
<section class="mc-guide" style="max-width:1000px;margin:28px auto 0;padding:0 20px;">
  <h2 style="font-size:24px;margin:0 0 12px;">${esc(g.h2)}</h2>
${g.paras.map((p) => `  <p style="font-size:16px;line-height:1.65;color:#2b343c;margin:0 0 14px;">${esc(p)}</p>`).join('\n')}
</section>
${END}
`;
  const rx = new RegExp(`${START}[\\s\\S]*?${END}\\n?`);
  let next = rx.test(html) ? html.replace(rx, () => block)
    : html.includes('<!-- footer-hub:start -->') ? html.replace('<!-- footer-hub:start -->', () => block + '<!-- footer-hub:start -->')
    : html.replace(/([ \t]*)<footer\b/i, (m) => block + m);
  if (next !== html) { writeFileSync(f, next); n++; }
}
console.log(`Page guides: ${n} pages changed of ${Object.keys(guides).length}.`);

#!/usr/bin/env node
// add-numbered-sources.mjs — every page cites its sources with small numbers that jump to one
// numbered Sources list at the bottom (Leah, 2026-11-27: "use the little numbers in our articles to
// go down to a source list ... change the entire website to be like that").
//
// What it does, per page:
//   * A paragraph (or simple div) that starts "Source:" / "Sources:" comes out of the text. Its links
//     (and any note that came with them) become items in the Sources list, and a superscript number
//     goes on the end of the paragraph or list item just above it (or on the heading above, if the
//     source line sits right under a heading).
//   * "... sentence. Source: <a>X</a>." inside a sentence becomes "... sentence.¹".
//   * The list goes at the end of the page's main content, between
//     <!-- numsrc:start --> and <!-- numsrc:end -->. A rerun keeps the numbers already given and adds
//     any new ones, so it is idempotent and safe to run after any generator (it's in finish-pages).
// Pages with no "Source:" lines are left alone. Script, style and JSON-LD text is never touched.
// Pages that already carry their own numbered list (<ol class="article-sources">, the article
// pattern from 2026-11-28) are skipped, as are test pages (maptest, design-options) and drafts.
//
//   node scripts/add-numbered-sources.mjs            # rewrite pages
//   node scripts/add-numbered-sources.mjs --check    # exit 1 if any page still needs it
//   node scripts/add-numbered-sources.mjs --list     # print the pages it would change
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const CHECK = process.argv.includes('--check');
const LIST = process.argv.includes('--list');
const SKIP = /^(?:\.|node_modules|scripts|assets|data|images|video|docs|boards|internal|admin|private|design-options|geotab|maptest|api)(?:\/|$)/;
// The Thanksgiving article is rebuilt by hand in its own PR; leave it to that PR.
const SKIP_FILES = new Set(['blog/thanksgiving-2026.html']);
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);

const CSS = `<style id="numsrc-css">sup.cite{font-size:.7em;line-height:0;vertical-align:super;margin-left:1px;white-space:nowrap;}` +
  `sup.cite a{display:inline-block;padding:0 2px;color:#0f6b3f;text-decoration:none;font-weight:600;border:0;}` +
  `sup.cite a:hover{text-decoration:underline;}` +
  `.numsrc{margin:36px 0 8px;padding-top:18px;border-top:1px solid #E4E7EA;}` +
  `.numsrc h2{font-size:18px;margin:0 0 10px;}` +
  `.numsrc ol{font-size:13.5px;line-height:1.5;color:#5b6670;margin:0;padding-left:22px;overflow-wrap:anywhere;}` +
  `.numsrc li{margin:0 0 6px;}.numsrc li:target{background:#eef6f1;}` +
  `.numsrc a{color:#5b6670;text-decoration:underline;font-weight:400;}</style><!-- numsrc-css -->`;

let changed = 0, checked = 0;
const touched = [];

const walk = (d) => {
  for (const n of readdirSync(d)) {
    const p = join(d, n), r = relative(ROOT, p);
    if (SKIP.test(r)) continue;
    const st = statSync(p);
    if (st.isDirectory()) walk(p);
    else if (n.endsWith('.html')) fix(p, r);
  }
};

// Replace script/style/noscript/template bodies and comments with same-length filler so positions
// stay valid but nothing inside them can match.
function mask(s) {
  return s.replace(/<(script|style|noscript|template|textarea)\b[\s\S]*?<\/\1\s*>|<!--[\s\S]*?-->/gi, (m) => m.replace(/[^\n]/g, '\u0001'));
}

const stripTags = (h) => h.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
const anchorsIn = (h) => [...h.matchAll(/<a\b[^>]*>[\s\S]*?<\/a>/gi)].map((m) => m[0]);
const hrefOf = (a) => (a.match(/\bhref\s*=\s*"([^"]*)"/i) || [])[1] || '';
const norm = (h) => h.replace(/\s+/g, ' ').trim();

// Turn the inside of a "Source(s):" line into list items.
function itemsFrom(inner) {
  let h = norm(inner).replace(/^(?:\s*<\/?(?:em|small|span|strong|b|i)\b[^>]*>\s*)*Sources?:\s*/i, '');
  h = h.replace(/^(?:<\/(?:em|small|span|strong|b|i)>\s*)+/i, '').trim();
  const as = anchorsIn(h);
  if (as.length > 1) {
    let rest = h;
    for (const a of as) rest = rest.replace(a, '');
    // Only separators left: one item per link.
    if (/^[\s,;.·|]*(?:(?:&middot;|&#183;|and|&amp;|plus)[\s,;.·|]*)*$/i.test(stripTags(rest).trim()) ||
        !stripTags(rest).replace(/&middot;|&#183;|\band\b|&amp;|[\s,;.·|]/gi, '').trim()) {
      return as.map((a) => a.replace(/\s+/g, ' '));
    }
  }
  h = h.replace(/[\s.]*$/, '');
  return h ? [h] : [];
}

function fix(p, r) {
  if (SKIP_FILES.has(r) || /preview|google[0-9a-f]+\.html$/i.test(r)) return;
  let s = readFileSync(p, 'utf8');
  if (!/<body\b/i.test(s)) return;
  if (/<ol class="article-sources"/.test(s)) return; // already has a hand-made numbered list
  checked++;

  // Existing generated list (rerun): keep its items and numbers.
  const items = []; // {html, key}
  const blockRe = /\n?[ \t]*<!-- numsrc:start -->[\s\S]*?<!-- numsrc:end -->/;
  const old = s.match(blockRe);
  if (old) {
    for (const m of old[0].matchAll(/<li id="src-(\d+)">([\s\S]*?)<\/li>/g)) items[+m[1] - 1] = { html: m[2], key: keyOf(m[2]) };
  }
  function keyOf(h) { const a = anchorsIn(h); return a.length === 1 ? 'h:' + hrefOf(a[0]) : 't:' + norm(stripTags(h)).toLowerCase(); }
  function num(h) {
    const k = keyOf(h);
    const i = items.findIndex((x) => x && x.key === k);
    if (i >= 0) return i + 1;
    items.push({ html: h, key: k });
    return items.length;
  }
  const sup = (ns) => `<sup class="cite">${[...new Set(ns)].map((n) => `<a href="#src-${n}">${n}</a>`).join(',')}</sup>`;

  const edits = []; // {at, del, ins} on original coordinates
  let m;
  let masked = mask(s);
  const bodyAt = masked.search(/<body\b/i);

  // 1) Standalone source lines: <p ...>Source: ...</p> or a <div> with no block children.
  const lineRe = /<(p|div)(\s[^>]*)?>(\s*(?:<(?:em|small|span|strong|b|i)\b[^>]*>\s*)*Sources?:[\s\S]*?)<\/\1>/gi;
  while ((m = lineRe.exec(masked))) {
    if (m.index < bodyAt) continue;
    const inner = s.slice(m.index + m[0].indexOf(m[3]), m.index + m[0].indexOf(m[3]) + m[3].length);
    if (/<(?:p|div|table|ul|ol|h[1-6]|section)\b/i.test(inner)) continue;
    if (!/<a\b/i.test(inner) && stripTags(inner).length > 400) continue;
    const its = itemsFrom(inner);
    if (!its.length) continue;
    const ns = its.map(num);
    // Where the number goes: end of the last </p> or </li> above, unless a heading is closer.
    const before = masked.slice(bodyAt, m.index);
    const removed = (x) => edits.some((e) => e.del && bodyAt + x >= e.at && bodyAt + x < e.at + e.del);
    const inChrome = (x) => /<(nav|header|footer|aside|button|figcaption|summary)\b/i.test(before.slice(0, x)) &&
      ['nav', 'header', 'footer', 'aside', 'button', 'figcaption', 'summary'].some((t) => { const o = before.lastIndexOf('<' + t, x); return o >= 0 && before.indexOf('</' + t + '>', o) > x; });
    // A paragraph that is only links ("Related: ...", corridor links) is not where a source number goes.
    const linksOnly = (x) => { const o = Math.max(before.lastIndexOf('<p', x), before.lastIndexOf('<li', x)); const h = before.slice(o, x).replace(/^<[^>]*>/, '');
      return stripTags(h.replace(/<a\b[\s\S]*?<\/a>/gi, '')).replace(/[\s.,;:·|&middot;→&rarr;-]/g, '').length < 20; };
    const ends = [...before.matchAll(/<\/(?:p|li)>/gi)].map((x) => x.index).filter((x) => !removed(x) && !inChrome(x) && !linksOnly(x));
    const lastBlock = ends.length ? ends[ends.length - 1] : -1;
    const hm = [...before.matchAll(/<\/h[1-6]>/gi)].pop();
    const lastHeadOpen = Math.max(...[...before.matchAll(/<h[1-6]\b/gi)].map((x) => x.index), -1);
    let at;
    if (lastBlock > lastHeadOpen && lastBlock >= 0) at = bodyAt + lastBlock;
    else if (hm) at = bodyAt + hm.index;
    if (at === undefined) { edits.push({ at: m.index, del: m[0].length, ins: `<p class="cite-line">${sup(ns)}</p>` }); continue; }
    // Put it before trailing whitespace inside that element.
    while (at > 0 && /\s/.test(s[at - 1])) at--;
    edits.push({ at, del: 0, ins: sup(ns) });
    // Remove the source line and the whitespace before it.
    let start = m.index; while (start > 0 && /[ \t]/.test(s[start - 1])) start--;
    if (s[start - 1] === '\n') start--;
    edits.push({ at: start, del: m.index + m[0].length - start, ins: '' });
  }

  // 2) Sources inside a sentence: "... period. Source: <a>X</a>."  ->  "... period.¹"
  const inRe = /([.)!?])\s*(?:<span\b[^>]*>)?\s*Sources?:\s+((?:<a\b[^>]*>[^<]*<\/a>)(?:\s*(?:,|;|and|&amp;|&middot;|·)\s*<a\b[^>]*>[^<]*<\/a>)*)\s*\.?/g;
  while ((m = inRe.exec(masked))) {
    if (m.index < bodyAt) continue;
    if (edits.some((e) => e.del && m.index >= e.at && m.index < e.at + e.del)) continue; // inside a removed line
    let src = s.slice(m.index, m.index + m[0].length);
    if (/<span\b/i.test(src)) { const close = masked.slice(m.index + m[0].length).match(/^\s*<\/span>/); if (!close) continue; m[0] += close[0]; src += close[0]; }
    const as = anchorsIn(src);
    const ns = as.map((a) => num(a.replace(/\s+/g, ' ')));
    edits.push({ at: m.index, del: m[0].length, ins: m[1] + sup(ns) });
  }

  // 3) Any other small source span: "</p> <span class="x-src">Source: <a>X</a></span>". The number
  //    goes inside that </p> if the span follows one, otherwise where the span was.
  const spanRe = /\s*<span\b[^>]*>\s*Sources?:\s*((?:<a\b[^>]*>[^<]*<\/a>)(?:\s*(?:,|;|and|&amp;|&middot;|·)\s*<a\b[^>]*>[^<]*<\/a>)*)\s*\.?\s*<\/span>/g;
  while ((m = spanRe.exec(masked))) {
    if (m.index < bodyAt) continue;
    if (edits.some((e) => e.del && m.index < e.at + e.del && m.index + m[0].length > e.at)) continue;
    const ns = anchorsIn(s.slice(m.index, m.index + m[0].length)).map((a) => num(a.replace(/\s+/g, ' ')));
    if (masked.slice(0, m.index).endsWith('</p>')) {
      edits.push({ at: m.index - 4, del: 0, ins: sup(ns) });
      edits.push({ at: m.index, del: m[0].length, ins: '' });
    } else edits.push({ at: m.index, del: m[0].length, ins: sup(ns) });
  }

  if (!edits.length) return;
  edits.sort((a, b) => b.at - a.at || b.del - a.del);
  let out = s;
  for (const e of edits) out = out.slice(0, e.at) + e.ins + out.slice(e.at + e.del);

  // Number in reading order: the first number on the page is 1.
  const bodyOut = old ? out.replace(blockRe, '') : out;
  const order = [];
  for (const x of bodyOut.matchAll(/<sup class="cite">((?:,?<a href="#src-\d+">\d+<\/a>)+)<\/sup>/g))
    for (const y of x[1].matchAll(/#src-(\d+)/g)) if (!order.includes(+y[1])) order.push(+y[1]);
  items.forEach((x, i) => { if (x && !order.includes(i + 1)) order.push(i + 1); });
  const map = new Map(order.map((o, i) => [o, i + 1]));
  out = out.replace(/<sup class="cite">((?:,?<a href="#src-\d+">\d+<\/a>)+)<\/sup>/g, (all, inner) =>
    `<sup class="cite">${inner.replace(/<a href="#src-(\d+)">\d+<\/a>/g, (_, n) => { const k = map.get(+n) || +n; return `<a href="#src-${k}">${k}</a>`; })}</sup>`);
  const sorted = order.map((o) => items[o - 1]).filter(Boolean);
  items.length = 0; items.push(...sorted);

  // 3) The list.
  const list = items.map((x, i) => `        <li id="src-${i + 1}">${x.html}</li>`).join('\n');
  const block = `\n      <!-- numsrc:start --><section class="numsrc" aria-labelledby="sources"><h2 id="sources">Sources</h2>\n      <ol>\n${list}\n      </ol></section><!-- numsrc:end -->`;
  if (old) out = out.replace(blockRe, block);
  else {
    const at = listSpot(out);
    let a2 = at; while (a2 > 0 && /[ \t]/.test(out[a2 - 1])) a2--;
    out = out.slice(0, a2) + block.replace(/^\n/, a2 > 0 && out[a2 - 1] === '\n' ? '' : '\n') + '\n' + out.slice(a2);
  }
  if (!out.includes('<!-- numsrc-css -->')) out = out.replace(/<\/head>/i, `  ${CSS}\n</head>`);
  if (out === s) return;
  changed++; touched.push(r);
  if (!CHECK && !LIST) writeFileSync(p, out);
}

// The end of the main content: the closing tag of the top content wrapper that holds the last cite.
function listSpot(s) {
  const masked = mask(s);
  const lastCite = masked.lastIndexOf('<sup class="cite">');
  // Build the open-element stack at lastCite.
  const stack = [];
  const tagRe = /<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*>/g;
  let t;
  while ((t = tagRe.exec(masked)) && t.index < lastCite) {
    const name = t[1].toLowerCase();
    if (VOID.has(name) || t[0].endsWith('/>')) continue;
    if (t[0][1] === '/') { const i = stack.map((x) => x.name).lastIndexOf(name); if (i >= 0) stack.length = i; }
    else stack.push({ name, at: t.index, tag: t[0] });
  }
  // Prefer: the child of <main>/<article> that holds the cite; else <main>/<article> itself; else the
  // outermost wrapper under <body> whose class looks like a content column.
  const COL = /class="[^"]*(wrap|content|article|prose|inner|container|body|main|col)/i;
  const box = (x) => x && /^(div|section)$/.test(x.name);
  let pick = -1;
  const mi = stack.findIndex((x) => x.name === 'main' || x.name === 'article');
  if (mi >= 0) pick = box(stack[mi + 1]) && COL.test(stack[mi + 1].tag) ? mi + 1 : mi;
  else pick = stack.findIndex((x) => box(x) && COL.test(x.tag));
  if (pick < 0) pick = stack.findIndex(box);
  if (pick < 0) { // content sits straight under <body>: go just above the shared footer blocks
    const tail = s.slice(lastCite).search(/<!-- (?:footer-hub|signup-band)|<nav class="mc-hub"|<section class="mc-signup"|<footer\b/);
    return tail >= 0 ? lastCite + tail : masked.search(/<\/body>/i);
  }
  // Find that element's closing tag.
  const el = stack[pick];
  let depth = 0;
  tagRe.lastIndex = el.at;
  while ((t = tagRe.exec(masked))) {
    const name = t[1].toLowerCase();
    if (VOID.has(name) || t[0].endsWith('/>') || name !== el.name) continue;
    if (t[0][1] === '/') { depth--; if (depth === 0) return t.index; }
    else depth++;
  }
  return masked.search(/<\/body>/i);
}

walk(ROOT);
if (LIST) for (const r of touched) console.log(r);
console.log(`numbered-sources: ${changed} page(s) ${CHECK || LIST ? 'need' : 'got'} numbered sources, ${checked} checked.`);
if (CHECK && changed) process.exitCode = 1;

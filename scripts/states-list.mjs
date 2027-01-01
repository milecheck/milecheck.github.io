#!/usr/bin/env node
// states-list.mjs: one plain list of states (and provinces) instead of 50 cards. Leah, 2027-01-01, on the card version:
// "this page is odd", "feels AI", "its the list that is bugging me".
// Each row is the name and the highways its guide talks about most, counted from the guide itself. A second run changes nothing.
import fs from 'node:fs';
const plain = (h) => h.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ');
function roads(file, ca) {
  const h = fs.readFileSync(file, 'utf8'), i = h.indexOf('article-body'); if (i < 0) throw new Error(`${file}: no article body`);
  const t = plain(h.slice(h.lastIndexOf('<', i), h.indexOf('</article>', i) > 0 ? h.indexOf('</article>', i) : undefined)), n = new Map();
  const re = ca ? /\b(Trans-Canada|QEII|Coquihalla|Highway \d{1,3}|Autoroute \d{1,3}|\d{3}-series)\b/g : /hawaii/.test(file) ? /\b(H-\d|Hana Highway)\b/g : /\b(I-\d{1,3}[EW]?|US[- ]\d{1,3}|(?:Seward|Glenn|Parks|Dalton|Richardson|Alaska|Hana) Highway)\b/g;
  // named in the guide only to compare; the road is not in that state
  const notHere = /nebraska/.test(file) ? ['I-29'] : /kentucky/.test(file) ? ['US-31'] : [];
  for (const m of t.matchAll(re)) { const k = m[1].replace(/^US /, 'US-'); if (notHere.includes(k) || (/oklahoma/.test(file) && k[0] === 'I' && !['I-35', 'I-40', 'I-44'].includes(k))) continue; n.set(k, (n.get(k) || 0) + 1); }
  const top = [...n].sort((a, b) => b[1] - a[1]).slice(0, ca ? 2 : /alaska/.test(file) ? 3 : 4).map(([k]) => k.replace(/^(Seward|Glenn|Parks|Dalton|Richardson|Alaska) Highway$/, '$1'));
  const num = (k) => +(/\d+/.exec(k) || [0])[0], kind = (k) => (k[0] === 'I' ? 0 : k[0] === 'U' ? 1 : 2);
  return top.sort((a, b) => kind(a) - kind(b) || num(a) - num(b));
}
let changed = 0;
for (const [page, ca] of [['states', false], ['canada', true]]) {
  const f = `${page}/index.html`, was = fs.readFileSync(f, 'utf8'); let s = was;
  if (!s.includes('st-list')) {
    const a = s.indexOf('  <div class="st-grid">'), b = s.indexOf('  <aside class="st-reader"', a); if (a < 0 || b < 0) throw new Error(`${f}: list not found`);
    const old = s.slice(a, b), rows = [], rest = { live: [], soon: [] };
    for (const m of old.matchAll(/<(a|div) class="stcard[^"]*"(?: href="([^"]+)")?>([\s\S]*?)<\/\1>\s*(?=<a class="stcard|<div class="stcard|<\/div>)/g)) {
      const name = /<h2>([^<]+)<\/h2>/.exec(m[3])[1];
      if (m[2]) rows.push(`    <a class="stcard has-guide" href="${m[2]}"><h2>${name}</h2><span>${roads(m[2].replace('../', ''), ca).join(', ')}${/alaska/.test(m[2]) ? ' highways' : ''}</span></a>`);
      else rest[m[3].includes('st-soon') ? 'soon' : 'live'].push(name);
    }
    if (rows.length !== (ca ? 6 : 50)) throw new Error(`${f}: ${rows.length} guides`);
    const join = (l) => l.slice(0, -1).join(', ') + ' and ' + l.at(-1);
    const more = ca ? `\n  <p class="st-rest">In the app, with no guide yet: ${join(rest.live)}.${rest.soon.length ? ` Not in the app yet: ${join(rest.soon)}.` : ''}</p>` : '';
    s = s.slice(0, a) + `  <div class="st-side">\n  <div class="st-list">\n${rows.join('\n')}\n  </div>${more}\n  </div>\n` + s.slice(b);
    const one = (re, to) => { const n = (s.match(new RegExp(re.source, 'g')) || []).length; if (n !== 1) throw new Error(`${f}: ${n} of ${re}`); s = s.replace(re, () => to); };
    one(/<p class="sub">(?:MileCheck covers|Canada counts)[\s\S]*?<\/p>/, ca ? '<p class="sub">Canada marks its highways in kilometres, and each province does it a little differently. Pick one to see how its markers work.</p>' : '<p class="sub">Every state numbers its highways a little differently. Pick one to see how its mile markers work.</p>');
    one(/<div class="rd-empty">[\s\S]*?<\/div>/, `<div class="rd-empty">Pick a ${ca ? 'province' : 'state'} to read its guide here.</div>`);
    if (!ca) one(/<a class="border-pin" href="\.\.\/borders\/">[\s\S]*?<\/a>/, '<a class="border-pin" href="../road-conditions/">Road conditions by state</a>\n      <a class="border-pin" href="../bridges/">Drawbridges</a>\n      <a class="border-pin" href="../borders/">Border wait times</a>');
    s = s.replace(/(<a class="border-pin"[^>]*>)<span class="dot"><\/span>/g, '$1').replace(/(<a class="border-pin"[^>]*>[^<&]*?) &rarr;<\/a>/g, '$1</a>');
    // on a computer the reading side opens with the first guide, so it is never an empty box
    one(/  \/\/ Deep link: [^\n]*\n  if\(isSplit\(\)&&location\.hash\.length>1\)\{/, `  if(isSplit()&&location.hash.length<2){var first=document.querySelector('a.stcard.has-guide');if(first)loadGuide(first.getAttribute('href'),first,false);}\n  // Deep link opens that guide in the panel.\n  if(isSplit()&&location.hash.length>1){`);
  }
  if (s !== was) { fs.writeFileSync(f, s); changed++; }
}
console.log(`states-list: ${changed} changed`);

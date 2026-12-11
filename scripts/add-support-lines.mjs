// Inline support + newsletter lines on high-value pages (Leah 12/8, ideas from ChatGPT + Gemini).
// Support goal copy (Leah 12/10): "chip in" / "support", never "donate". The empty data-mc-goal line is filled by
// assets/support-card.js with the goal and the supporter count while the goal runs, and stays hidden after.
// Re-runnable: replaces <!-- supportline:start -->...<!-- supportline:end -->.
import fs from 'fs'; import path from 'path';
const PAY = 'https://buy.stripe.com/aFabJ39gobe40DAe18aAw08';
const S = 'max-width:760px;margin:18px auto;padding:12px 16px;border-top:1px solid #e6e8ec;border-bottom:1px solid #e6e8ec;font:15px/1.5 Inter,-apple-system,system-ui,sans-serif;color:#3b414c';
const A = 'color:#0f7a4f;font-weight:600';
const line = (where, sup, news) => `<!-- supportline:start --><div class="mc-supportline" style="${S}"><p style="margin:0">${sup} <a href="${PAY}" data-mc-support="${where}" rel="noopener" style="${A}">Support MileCheck &rarr;</a></p><p data-mc-goal hidden style="margin:6px 0 0;font-size:14px;${A}"></p>${news ? `<p style="margin:6px 0 0">${news} <a href="/#subscribe" style="${A}">Get The Monthly Road Report &rarr;</a></p>` : ''}</div><!-- supportline:end -->`;
const FAM = [
  { dir: 'passes', before: '<!-- facts:start -->', html: line('pass', 'Did this save you a surprise at the summit? MileCheck stays free with no ads. Drivers chip in to cover our data and server costs.', 'One email a month on pass closures and seasonal changes.') },
  { dir: 'closures', before: '<!-- dq:start -->', html: line('closure', 'Glad you caught this before you left. MileCheck stays free with no ads. Drivers chip in to cover our data and server costs.', 'One email a month on the closures that mattered.') },
  { dir: 'seattle-drawbridges', before: '<!-- dq:start -->', html: line('drawbridge', 'Beat the bridge? Chip in to help cover our data and server costs.', null) },
  { dir: 'maps', before: '<!-- dq:start -->', html: line('maps', 'No ads, just maps. Drivers chip in to cover our data and server costs.', 'One email a month on what changed on the roads.') },
];
let n = 0;
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : e.name === 'index.html' ? [path.join(d, e.name)] : []);
for (const f of FAM) for (const file of walk(f.dir)) {
  let s = fs.readFileSync(file, 'utf8'); const o = s;
  s = s.replace(/<!-- supportline:start -->[\s\S]*?<!-- supportline:end -->/g, '');
  const i = s.indexOf(f.before); if (i < 0) continue;
  s = s.slice(0, i) + f.html + s.slice(i);
  if (s !== o) { fs.writeFileSync(file, s); n++; }
}
console.log('support lines:', n, 'pages changed');

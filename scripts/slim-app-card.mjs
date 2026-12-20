import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const LINE = 'See your nearest mile marker and traffic camera, plus alerts along your route.';
const btn = 'background:#0E1116;color:#fff;border-radius:10px;padding:0 16px;min-height:44px;display:inline-flex;align-items:center;font-size:15px;font-weight:700;text-decoration:none';
export const row = (ios, play) => `<div class="co-app" style="max-width:1000px;margin:16px auto 20px;display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:10px 14px;border:1px solid #E4EAE6;border-radius:12px;background:#fff;box-sizing:border-box;font-family:'Inter',-apple-system,BlinkMacSystemFont,sans-serif"><span style="flex:1 1 220px;font-size:14px;line-height:1.4;color:#2a333b"><b style="color:#0E1116">MileCheck app.</b> ${LINE}</span><span style="display:flex;flex-wrap:wrap;gap:8px"><a href="${ios}" target="_blank" rel="noopener" style="${btn}">App Store</a><a href="${play}" target="_blank" rel="noopener" style="${btn}">Google Play</a></span></div>`;
// find balanced <div> starting at idx
function close(s, i) { const re = /<div\b|<\/div>/g; re.lastIndex = i; let d = 0, m; while ((m = re.exec(s))) { d += m[0] === '</div>' ? -1 : 1; if (d === 0) return m.index + 6; } return -1; }
const OPEN = /<div(?: data-card-moved="1")? class="co-cta">|<div class="ski-app" id="ski-app" data-ski-app>/g;
export function fix(s) {
  let out = s, m, changed = 0;
  OPEN.lastIndex = 0;
  while ((m = OPEN.exec(out))) {
    const end = close(out, m.index); if (end < 0) break;
    const blk = out.slice(m.index, end);
    if (!/id6759212851/.test(blk)) continue;
    const ios = (blk.match(/href="(https:\/\/apps\.apple\.com[^"]*)"/) || [])[1];
    const play = (blk.match(/href="(https:\/\/play\.google\.com[^"]*)"/) || [])[1];
    if (!ios || !play) continue;
    const ski = m[0].includes('ski-app');
    // A page that already carries the top app row (mc-app-block, scripts/add-app-block.mjs) keeps only that one.
    const keepTop = !ski && /class="mc-app-block"/.test(out);
    let r = keepTop ? '' : row(ios, play);
    if (ski) r = r.replace('<div class="co-app"', '<div class="co-app" id="ski-app" data-ski-app');
    out = out.slice(0, m.index) + r + out.slice(end); changed++;
    OPEN.lastIndex = m.index + 10;
  }
  // the extra in-text jump link on ski pages
  out = out.replace(/\s*<p class="ski-get"><a href="#ski-app">[^<]*<\/a><\/p>/g, () => { changed++; return ''; });
  return [out, changed];
}
if (process.argv[2] === 'run') {
  let n = 0; const by = {};
  (function walk(d){ for (const f of readdirSync(d,{withFileTypes:true})) { if (['.git','node_modules','maptest'].includes(f.name)) continue; const p=d+'/'+f.name; if (/^\.\/blog\/(highway-report-|road-report-)/.test(p)) continue; if (f.isDirectory()) walk(p); else if (f.name==='index.html') { const s=readFileSync(p,'utf8'); if (!s.includes('co-cta') && !s.includes('ski-app')) continue; const [o,c]=fix(s); if (c) { writeFileSync(p,o); n++; const k=p.split('/')[1]; by[k]=(by[k]||0)+1; } } } })('.');
  console.log(n, JSON.stringify(by));
}

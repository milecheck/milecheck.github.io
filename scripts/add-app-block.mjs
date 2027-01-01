// App download block on top landing pages (planner 10/15: send site traffic to the app, attributed per page).
// One compact block right after the title row (first phone screen), tagged per page for App Store Connect (ct=) and Play (utm_campaign=).
// Idempotent: strips its own block and re-adds. Held road-status pages are never in the list.
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
const pages = [
  // Every corridor (12/31): I-5, I-81 and 15 others had no store button until about 3,000px down on a phone.
  ...readdirSync('corridors').filter(d => existsSync(`corridors/${d}/index.html`)).map(d => `corridors/${d}/index.html`),
  'mountains/hood/roads/index.html', 'maps/index.html', 'maps/mile-markers/index.html', 'rest-areas/index.html', 'gas-prices/index.html', 'road-workers/index.html', 'road-workers/dot-jobs/index.html', 'road-workers/truck-drivers/index.html', 'road-workers/emts/index.html', 'ev-chargers/index.html', 'ev-charging-cost/index.html', 'gas-vs-electric-car/index.html', 'how-long-do-crashes-take-to-clear/index.html', 'what-vehicles-do-state-dots-and-police-drive/index.html', 'border-wait-times/index.html', 'how-to-charge-an-electric-car/index.html', ...['es', 'fr', 'pt', 'pa', 'zh', 'vi'].map(l => `${l}/how-to-charge-an-electric-car/index.html`), 'when-is-gas-cheapest/index.html', 'which-states-pump-your-gas/index.html', 'how-to-pump-gas/index.html', ...['es', 'fr', 'pt', 'pa', 'zh', 'vi'].map(l => `${l}/how-to-pump-gas/index.html`), 'runaway-truck-ramp/index.html', 'what-is-my-mile-marker/index.html', 'passes/cajon/index.html', 'cameras/index.html',
  ...readdirSync('cameras').filter(d => existsSync(`cameras/${d}/index.html`)).map(d => `cameras/${d}/index.html`),
  ...(existsSync('rest-areas') ? readdirSync('rest-areas').filter(d => existsSync(`rest-areas/${d}/index.html`)).map(d => `rest-areas/${d}/index.html`) : [])];
const STRIP = /<!-- app-block:start -->[\s\S]*?<!-- app-block:end -->/g;
const block = slug => `<!-- app-block:start --><div class="mc-app-block" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:12px 0 16px;padding:12px 14px;border:1px solid #E4EAE6;border-radius:12px;background:#fff;font-family:'Inter',-apple-system,BlinkMacSystemFont,sans-serif"><span style="flex:1 1 220px;font-size:14px;line-height:1.4;color:#2a333b"><b style="color:#0E1116">MileCheck app.</b> See your nearest mile marker and traffic camera, plus alerts along your route.</span><span style="display:flex;flex-wrap:nowrap;gap:8px;flex:0 0 auto"><a href="https://apps.apple.com/app/apple-store/id6759212851?pt=128447811&amp;ct=${slug}-block&amp;mt=8" target="_blank" rel="noopener" style="background:#0E1116;color:#fff;border-radius:10px;padding:0 18px;min-height:44px;display:inline-flex;align-items:center;font-size:15px;font-weight:700;text-decoration:none">App Store</a><a href="https://play.google.com/store/apps/details?id=app.milecheck.mobile&amp;referrer=utm_source%3Dsite%26utm_medium%3Dweb%26utm_campaign%3D${slug}-block" target="_blank" rel="noopener" style="background:#0E1116;color:#fff;border-radius:10px;padding:0 18px;min-height:44px;display:inline-flex;align-items:center;font-size:15px;font-weight:700;text-decoration:none">Google Play</a></span></div><!-- app-block:end -->`;
function dropCoApp(s) { const i = s.indexOf('<div class="co-app"'); if (i < 0) return s; const re = /<div\b|<\/div>/g; re.lastIndex = i; let d = 0, m; while ((m = re.exec(s))) { d += m[0] === '</div>' ? -1 : 1; if (!d) return s.slice(0, i) + s.slice(m.index + 6); } return s; }
let changed = 0;
// Highway Report pages already carry their one app box ("The live version is in the app"); never add a second (Leah 12/18).
const HR = /^blog\/(highway-report-|road-report-)/;
for (const f of pages) {
  if (HR.test(f) || !existsSync(f)) continue;
  const o = readFileSync(f, 'utf8');
  // A card that carries the desktop QR (class="mc-qr", maps/mile-markers 12/13) is hand-kept: leave it alone.
  if ((o.match(STRIP) || []).some(b => b.includes('class="mc-qr"'))) continue;
  let s = o.replace(STRIP, '');
  // One app prompt per page (Leah 12/18): this top row is it, so drop the lower co-app row a generator may have added.
  s = dropCoApp(s);
  const slug = f.replace(/\/index\.html$/, '').replace(/\//g, '-');
  // after the related-links chips if present, else right after the h1
  // Corridor pages and the California camera page: card goes right under the h1, above the related-links chips (first phone screen, audit 11/11).
  const top = f.startsWith('corridors/') || f === 'cameras/california/index.html' || f === 'passes/cajon/index.html';
  // Live maps (Leah 12-08): the intro line comes first, the card right under it.
  const sub = f === 'maps/index.html' ? s.indexOf('</p>', s.indexOf('<p class="sub">')) : -1;
  let at = top ? -1 : s.indexOf('<!-- toplinks:end -->');
  if (sub >= 0) at = sub + 4 - '<!-- toplinks:end -->'.length;
  if (at >= 0) at += '<!-- toplinks:end -->'.length; else { at = s.indexOf('</h1>'); if (at < 0) continue; at += 5; at += (s.slice(at).match(/^\s*<!-- (passnow|answer):start -->[\s\S]*?<!-- \1:end -->/)?.[0] || '').length; } // the answer stays first, the app card second (2026-12-31)
  s = s.slice(0, at) + block(slug) + s.slice(at);
  if (s !== o) { writeFileSync(f, s); changed++; }
}

// Seattle Drawbridges app card on /bridges/ (audit 11/11): same words as the "The app" box on the Seattle Drawbridges pages, same two store links.
{
  const f = 'bridges/index.html';
  if (existsSync(f)) {
    const o = readFileSync(f, 'utf8');
    let s = o.replace(/<!-- drawbridge-card:start -->[\s\S]*?<!-- drawbridge-card:end -->/g, '');
    const btn = 'background:#0E1116;color:#fff;border-radius:10px;padding:0 18px;min-height:44px;display:inline-flex;align-items:center;font-size:15px;font-weight:700;text-decoration:none';
    const card = `<!-- drawbridge-card:start --><div class="mc-app-block" style="display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:12px 0 16px;padding:12px 14px;border:1px solid #E4EAE6;border-radius:12px;background:#fff;font-family:'Inter',-apple-system,BlinkMacSystemFont,sans-serif"><span style="flex:1 1 220px;font-size:14px;line-height:1.4;color:#2a333b"><b style="color:#0E1116">Seattle Drawbridges.</b> The Now screen shows which bridge is up at a glance.</span><a href="https://apps.apple.com/us/app/id6811393568?pt=128447811&amp;ct=bridges-block&amp;mt=8" target="_blank" rel="noopener" style="${btn}">App Store</a><a href="https://play.google.com/store/apps/details?id=app.milecheck.seattledrawbridges&amp;referrer=utm_source%3Dmilecheckapp.com%26utm_medium%3Dweb%26utm_campaign%3Dbridges-block" target="_blank" rel="noopener" style="${btn}">Google Play</a></div><!-- drawbridge-card:end -->`;
    let at = s.indexOf('<!-- toplinks:end -->');
    if (at >= 0) at += '<!-- toplinks:end -->'.length; else { at = s.indexOf('</h1>'); if (at >= 0) at += 5; }
    if (at >= 0) { s = s.slice(0, at) + card + s.slice(at); if (s !== o) { writeFileSync(f, s); changed++; } }
  }
}
console.log(`app block: ${changed} pages changed of ${pages.length}`);

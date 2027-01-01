// Story tab in the homepage's sky and glass look (Leah, 2026-12-30: "Build it").
// Her words are lifted from the page as they are. Every edit asserts one exact match, so a second run stops.
import { readFileSync, writeFileSync } from 'node:fs';
const F = new URL('../index.html', import.meta.url);
let s = readFileSync(F, 'utf8');
const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) throw new Error(`expected 1, found ${n}: ${a.slice(0, 80)}`); s = s.replace(a, () => b); };
const all = (t, re, n, what) => { const m = [...t.matchAll(re)]; if (m.length !== n) throw new Error(`${what}: expected ${n}, found ${m.length}`); return m; };

const A = s.indexOf('<section data-panel="story" id="roy">'), B = s.indexOf('</main>', A);
if (A < 0 || B < 0) throw new Error('story block not found');
const old = s.slice(A, B), note = old.match(/<!-- id is "our-story"[\s\S]*?-->/)[0];
const roy = all(old, /<p class="prose">([\s\S]*?)<\/p>/g, 2, 'Roy text').map((m) => m[1]);
const body = old.slice(old.indexOf('<div class="story-body">'));
const paras = all(body.slice(0, body.indexOf('</div>')), /<p>([\s\S]*?)<\/p>/g, 5, 'story text').map((m) => m[1]);
const vals = body.slice(body.indexOf('story-values'));
const [mission, does] = all(vals, /<\/h3>\s*<p>([\s\S]*?)<\/p>/g, 2, 'mission').map((m) => m[1]);
const items = all(vals, /<li[^>]*><strong>([\s\S]*?)<\/strong>([\s\S]*?)<\/li>/g, 4, 'values');
const icons = ['M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z', 'M12 21s7-6.5 7-12a7 7 0 1 0-14 0c0 5.5 7 12 7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6', 'M9 21L11 3M15 21L13 3M12 6v2M12 11v2M12 16v2'];

s = s.slice(0, A) + `${note}
    <section data-panel="story" id="our-story" class="hs-story hs-w" aria-labelledby="story-title">
      <div class="hs-paper">
        ${paras.map((p) => `<p>${p}</p>`).join('\n        ')}
      </div>
      <div class="hs-two">
        <div class="hs-box"><h3>Our mission</h3><p>${mission}</p></div>
        <div class="hs-box"><h3>What we do</h3><p>${does}</p></div>
      </div>
      <h2 class="hs-vh">Our values</h2>
      <div class="hs-vals">
        ${items.map((m, i) => `<div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[i]}"/></svg><h3>${m[1]}</h3><p>${m[2].trim()}</p></div>`).join('\n        ')}
      </div>
      <p class="hs-pp">You can read more in our <a href="https://milecheckapp.com/milecheck-privacy/">privacy policy</a>.</p>
    </section>

    <section data-panel="story" id="roy" class="hs-app hs-royband">
      <picture class="hs-night" aria-hidden="true"><img src="/assets/home/night-xl.webp" width="2000" height="720" alt="" loading="lazy" decoding="async"></picture>
      <div class="hs-w hs-rg">
        <img loading="lazy" decoding="async" src="/assets/home/roy-story.webp" width="480" height="720" alt="Roy, MileCheck's road-crew foreman, a badger in a hard hat and hi-vis vest holding a clipboard">
        <div>
          <h2>This is Roy.</h2>
          <p>${roy[0]}</p>
          <p>${roy[1]}</p>
          <a class="hs-ig" href="https://www.instagram.com/milecheck_app" target="_blank" rel="noopener">Reminders from Roy on our Instagram</a>
        </div>
      </div>
    </section>

    <section data-panel="story" class="hs-end">
      <p>Find your milepost &mdash; it&rsquo;s the first thing dispatch asks for.</p>
      <a href="/get/" data-dl class="hs-b">Get the app</a>
    </section>

  ` + s.slice(B);

// The sky behind the header: day on Home, sunset on Story. The tab script shows one or the other.
rep('<picture class="hs-sky" aria-hidden="true">', `<picture class="hs-sky" data-panel="story" style="display:none" aria-hidden="true"><source media="(max-width:640px)" srcset="/assets/home/sunset-sm.webp" width="860" height="1120"><source media="(max-width:1000px)" srcset="/assets/home/sunset-md.webp" width="1600" height="848"><img src="/assets/home/sunset-xl.webp" width="2000" height="640" alt="" loading="lazy" decoding="async"></picture>
    <picture class="hs-sky" data-panel="home" aria-hidden="true">`);
rep('    <!-- ============== HERO (sky, 2026-12-30) ============== -->', `    <section data-panel="story" class="hs-top" style="display:none">
      <div class="hs-w hs-sfirst"><h2 id="story-title">Why we built MileCheck.</h2></div>
    </section>
    <!-- ============== HERO (sky, 2026-12-30) ============== -->`);
// Old styles only the Story tab used
const c0 = s.indexOf('<style>'), c1 = s.indexOf('</style>', c0);
const html = s.slice(c1);
if (/class="(story-|roy-img|roy-tag)/.test(html)) throw new Error('old story class still used');
s = s.slice(0, c0) + s.slice(c0, c1).split('\n').filter((l) => !/^\s*(@media[^{]*\{)?\.(story-|roy-img|roy-tag)/.test(l)).join('\n') + `/* ---- Story tab (2026-12-30) ---- */
    .hs-sfirst{min-height:232px;padding-top:clamp(36px,5vh,56px);padding-bottom:84px}
    .hs-sfirst h2{font-family:var(--serif);font-weight:600;font-size:clamp(34px,4.7vw,58px);line-height:1.08;letter-spacing:-.01em;margin:0;color:#fff;text-shadow:0 1px 14px rgba(20,16,40,.55);text-wrap:balance}
    .hs-story{position:relative;z-index:2;margin-top:-56px;padding:0 0 76px;color:var(--hi)}
    .hs-paper,.hs-box,.hs-vals{background:#fff;box-shadow:0 1px 0 rgba(11,20,32,.12),0 12px 32px rgba(11,20,32,.1)}
    .hs-paper{border-radius:24px;padding:44px clamp(22px,6vw,84px)}
    .hs-paper p{font-size:19px;line-height:1.7;color:var(--hi2);max-width:40em;margin:0 auto 22px}
    .hs-paper p:last-child{margin-bottom:0;color:var(--hi)}
    .hs-two{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:14px}
    .hs-box{border-radius:18px;padding:24px 26px}
    .hs-box h3,.hs-vals h3{font-family:var(--serif);font-weight:600;line-height:1.2;font-size:20px}.hs-box h3{font-size:26px}
    .hs-box p{color:var(--hi2);margin:8px 0 0}
    .hs-story .hs-vh{font-weight:600;font-size:clamp(32px,4.4vw,46px);line-height:1.08;margin:44px 0 22px}
    .hs-vals{border-radius:24px;padding:8px 26px}
    .hs-vals>div{display:grid;grid-template-columns:40px 230px 1fr;gap:18px;align-items:start;padding:22px 0;border-bottom:1px solid #dbe3e8}.hs-vals>div:last-child{border:0}
    .hs-vals svg{width:40px;height:40px;border-radius:12px;padding:9px;background:linear-gradient(#d5e9f4,#b3d3e4);color:#133c52}
    .hs-vals h3{padding-top:8px}.hs-vals p{font-size:17px;line-height:1.55;margin:0;padding-top:6px;color:var(--hi2)}
    .hs-pp{margin:18px 0 0;color:var(--hi2)}.hs-pp a{color:inherit;font-weight:600}
    .hs-royband{padding:44px 0 56px}
    .hs-rg{display:grid;grid-template-columns:240px 1fr;gap:48px;align-items:center;max-width:920px}.hs-rg img{width:240px;height:auto;display:block}
    .hs-rg p{color:#d3dce2;font-size:18px;margin:14px 0 0}
    .hs-ig{display:inline-flex;align-items:center;min-height:44px;margin-top:14px;color:#fff;font-weight:600;text-decoration:underline;text-underline-offset:4px}
    .hs-end{text-align:center;padding:48px 20px 64px;background:#f4f8fa}.hs-end p{font-size:19px;color:var(--hi2);margin:0 0 18px}
    @media(max-width:640px){
      .hs-sfirst{min-height:172px}.hs-story{width:calc(100% - 24px)}.hs-paper{padding:28px 20px}.hs-paper p{font-size:18px}
      .hs-two{grid-template-columns:1fr}.hs-vals{padding:4px 18px}.hs-vals>div{grid-template-columns:40px 1fr;gap:6px 14px}.hs-vals p{grid-column:1/-1}
      .hs-rg{grid-template-columns:1fr;gap:20px}.hs-rg img{width:170px}
    }
    ` + html;
writeFileSync(F, s);
console.log('story built,', s.length, 'bytes');

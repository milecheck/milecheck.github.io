#!/usr/bin/env node
// home-calm.mjs: Roy near the top, fewer and evenly spaced sections on the homepage, and Roy first on the Story page.
// Leah, 2026-12-31, looking at /#story: "i want roy higher and like idk the page to be a bit resigned its clunky as you scroll down further".
// Every step matches exactly once or the script stops. A second run changes nothing.
import { readFileSync, writeFileSync } from 'node:fs';
const F = new URL('../index.html', import.meta.url), V = '20261231-1';
let s = readFileSync(F, 'utf8');
if (s.includes('class="hs-ask hs-w"')) { console.log('home-calm: 0 changed'); process.exit(0); }
const once = (re) => { const m = s.match(new RegExp(re.source, 'g')); if (!m || m.length !== 1) throw new Error(`${m ? m.length : 0} of ${re}`); return m[0]; };
const swap = (re, to) => { const a = once(re); s = s.replace(a, () => (typeof to === 'function' ? to(a) : to)); };
const cut = (re) => { const a = once(re); s = s.replace(a, () => ''); return a; };
const sect = (id) => new RegExp(`    <section data-panel="home"(?: class="[^"]*")? id="${id}"[\\s\\S]*?<\\/section>\\n`);

swap(/<!-- \/home-lower -->/, `<!-- /home-lower --><link rel="stylesheet" href="/assets/home-calm.css?v=${V}">`);

// Homepage: Roy and the question box after the four main cards
swap(/(?=    <section data-panel="home" class="hs-maps" id="livemaps">)/, '');
s = s.replace('    <section data-panel="home" class="hs-maps" id="livemaps">', () => `    <section data-panel="home" class="hs-ask hs-w" id="ask-roy-home" aria-labelledby="ask-roy-t">
      <img src="/assets/home/roy.webp" width="360" height="630" alt="Roy, MileCheck’s badger in a hard hat" loading="lazy" decoding="async">
      <div>
        <h2 id="ask-roy-t">Ask Roy a road question.</h2>
        <p class="hs-lede">Type a road and a place. Roy checks live state DOT feeds and tells you what they report.</p>
        <form id="roy-form" data-where="home"><textarea id="roy-q" maxlength="300" rows="1" aria-label="Your road question" placeholder="Is there ice on Snoqualmie Pass?"></textarea><button type="submit">Ask Roy</button></form>
        <div id="roy-out" aria-live="polite" hidden></div>
        <p class="hs-fine"><span id="roy-count" aria-live="polite">5 questions a day.</span> Roy is in beta. Check the linked page and posted signs before you drive.</p>
        <p class="hs-who">Who is Roy? <a href="/#story" data-tab="story" style="margin-left:6px">Read our story</a></p>
      </div>
    </section>

` + '    <section data-panel="home" class="hs-maps" id="livemaps">');

// The extra map links and the guides list become one closed list under the maps. The report links stay in the sign-up section.
const report = cut(/    <section data-panel="home" class="home-report"[\s\S]*?<\/section>\n/);
const guides = report.match(/<details class="more-guides">[\s\S]*?<\/details>/)[0]
  .replace('<p class="basics">', '<p class="basics">\n          <a href="/road-conditions/">road conditions by state</a> &middot;\n          <a href="/chain-laws/">chain laws</a> &middot;\n          <a href="/rest-areas/">rest area rules</a> &middot;\n          <a href="/seasonal/">seasonal closures</a> &middot;\n          <a href="/passes/siskiyou/">Siskiyou Summit</a> &middot;');
swap(/<p class="hs-more">Also:[^\n]*<\/p>/, guides);

// Order: app, price, business, dash display, questions
const faq = cut(sect('faq'));
swap(/    <!-- ============== FAQ ============== -->\n\n/, '');
swap(/\n    <!-- ===== STORY TAB ===== -->/, (a) => `\n    <!-- ============== FAQ ============== -->\n${faq}${a}`);

// The all-products button goes after the last business card, which is the dash display
const all = cut(/        <p class="mp-sub" style="margin-top:16px"><a href="partners\/" class="btn btn-primary">All business products<\/a><\/p>\n/);
swap(/[\s\S]{0}<section data-panel="home" id="dash-display"[\s\S]*?<\/section>/, (a) => a.replace(/(        <\/div>\n)(      <\/div>\n    <\/section>)$/, (x, b, c) => b + all + c));

// Story page: Roy beside the first paragraph, then one card for the mission and values
const roy = cut(/    <section data-panel="story" id="roy"[\s\S]*?<\/section>\n\n/);
const ps = roy.match(/<p>[\s\S]*?<\/p>/g), ig = roy.match(/<a class="hs-ig"[^\n]*<\/a>/)[0].replace(' class="hs-ig"', ''), img = roy.match(/<img [^>]*roy-story\.webp[^>]*>/)[0].replace('loading="lazy" ', '');
if (ps.length !== 2) throw new Error('Roy text changed');
swap(/      <div class="hs-paper">\n/, (a) => `${a}        <aside class="hs-meet" id="roy">${img}<h2>This is Roy.</h2>${ps.join('')}${ig}</aside>\n`);
swap(/      <div class="hs-two">/, (a) => `      <div class="hs-one">\n${a}`);
swap(/      <p class="hs-pp">[^\n]*<\/p>\n/, (a) => `${a}      </div>\n`);

// The question box uses the same script as /ask-roy/. The floating Roy steps aside while the big one is on screen.
swap(/  <!-- Download chooser modal -->/, (a) => `  <script src="/assets/ask-roy.js?v=${V}-home" defer></script>
  <script>(function(){var e=document.querySelectorAll('#ask-roy-home,#roy');if(!window.IntersectionObserver)return;var on=new Set();var o=new IntersectionObserver(function(l){l.forEach(function(x){x.isIntersecting?on.add(x.target):on.delete(x.target)});document.body.classList.toggle('roy-on',on.size>0)});e.forEach(function(x){o.observe(x)})})();</script>
${a}`);
writeFileSync(F, s);
const J = new URL('../assets/ask-roy.js', import.meta.url); let j = readFileSync(J, 'utf8');
if (!j.includes("getAttribute('data-where')")) { const a = "{ where: 'ask_roy_page' }"; if (j.split(a).length !== 2) throw new Error('ask-roy.js changed'); writeFileSync(J, j.replace(a, "{ where: f.getAttribute('data-where') || 'ask_roy_page' }")); }
console.log('home-calm: 1 changed');

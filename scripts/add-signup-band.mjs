#!/usr/bin/env node
// add-signup-band.mjs — the Highway Report email signup (MailerLite form LjADY8) on the
// pages that carry the traffic, plus one offer everywhere (Leah, 2026-09-25: the form had
// 6,148 views and 1 signup, so the offer now links a real sample report).
// Run after the generators, alongside add-sponsor-slots.mjs. Idempotent: a second run
// writes nothing (checked 2026-09-28 by running it twice on a copy of the site).
//   - pages that already have a band: eyebrow/h2/sub rewritten to the current copy
//   - camera, pass, corridor and guide pages (English, from data/sponsor-pages.json): band
//     inserted above the footer between <!-- signup:start/end --> markers
//   - MailerLite loader added once per page if missing
import { readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';

const EYEBROW = 'The Monthly Highway Report';
const H2 = "Get MileCheck's monthly Highway Report";  // Leah 2026-11-06: not 'your state's', not 'road alert report'
// Newest report by the JSON's own `month` field, so a new month takes over without a code change (2026-11-01).
const RPT = readdirSync('data').filter((f) => /^road-report-[a-z]+-\d{4}\.json$/.test(f))
  .map((f) => ({ f, m: JSON.parse(readFileSync('data/' + f, 'utf8')).month || '' }))
  .sort((a, b) => b.m.localeCompare(a.m))[0].f.replace(/^road-report-|\.json$/g, '');
const RPT_MONTH = RPT.split('-')[0].replace(/^./, (c) => c.toUpperCase());
const SUB = `Closures, crashes and roadwork from the state road feeds, once a month in your inbox. <a href="/blog/road-report-${RPT}.html">See the ${RPT_MONTH} report</a>. No spam.`;
const FAMILIES = new Set(['cameras', 'pass', 'corridor', 'guide']);

const CSS = `.mc-signup{background:#F4F8F6;border-top:1px solid #E4EAE6;border-bottom:1px solid #E4EAE6;padding:33px 0;}
      .mc-signup .mc-signup-inner{max-width:560px;margin:0 auto;text-align:center;padding:0 20px;}
      .mc-signup .mc-eyebrow{font-family:'Inter',-apple-system,sans-serif;font-size:14px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#00A86B;margin:0 0 8px;}
      .mc-signup h2{font-family:'Inter',-apple-system,sans-serif;font-size:24px;font-weight:800;letter-spacing:-.01em;color:#0F1419;margin:0 0 8px;}
      .mc-signup .mc-sub{font-family:'Inter',-apple-system,sans-serif;font-size:15px;line-height:1.55;color:#5A6670;margin:0 auto 12px;max-width:44ch;}
.mc-signup .ml-form-embedBody{padding-top:6px !important;padding-bottom:0 !important;}
      .mc-signup .mc-sub a{color:#00A86B;font-weight:700;}
      .mc-signup .ml-form-embedContent{display:none !important;}
      .mc-signup .ml-form-embedWrapper{background:transparent !important;box-shadow:none !important;max-width:440px;margin:0 auto;}
      .mc-signup input[type=email]{border-radius:8px !important;}
      .mc-signup select[name="fields[state]"]{border-radius:8px !important;height:auto;min-height:44px;font-size:14px;padding:10px 12px;background:#fff;border:1px solid #cccccc;color:#333;}
      .mc-signup button,.mc-signup .primary{background:#00C880 !important;border-radius:8px !important;font-weight:700 !important;}
      .mc-signup input[type=email],.mc-signup input[type=text],.mc-signup button{min-height:44px !important;box-sizing:border-box !important;}`;
const inner = `<p class="mc-eyebrow">${EYEBROW}</p>
      <h2>${H2}</h2>
      <p class="mc-sub">${SUB}</p>`;
// The report page itself gets no "See the report" link: it would point at the page the reader is on (2026-11-04).
const SUB_SELF = "Closures, crashes and roadwork from the state road feeds, once a month in your inbox. No spam.";
const innerFor = (f) => f === `blog/road-report-${RPT}.html` ? inner.replace(SUB, SUB_SELF) : inner;
// What the signup does with the email, right under the form (form consent, 2026-12-07).
// A div, not a p: a third <p> in the band can pull the journey-content marker (ads) off the article.
const CONSENT = `<div class="mc-sub mc-consent" style="font-size:13px;margin:12px auto 0">One email a month. Unsubscribe any time.<br>We use your email only to send the newsletter and never sell it.<br><a href="/milecheck-privacy/" style="color:#0f6b3f;display:inline-block;padding:12px 8px">How we use your email</a></div>`;
const BAND = `<!-- signup:start -->
  <section class="mc-signup" id="subscribe">
    <style>
      ${CSS}
    </style>
    <div class="mc-signup-inner">
      ${inner}
      <div class="ml-embedded" data-form="LjADY8"></div>
      ${CONSENT}
    </div>
  </section>
<!-- signup:end -->
`;
const LOADER = `<!-- MailerLite Universal -->
  <script>
  (function(w,d,e,u,f,l,n){w[f]=w[f]||function(){(w[f].q=w[f].q||[]).push(arguments);},l=d.createElement(e),l.async=1,l.src=u,n=d.getElementsByTagName(e)[0],n.parentNode.insertBefore(l,n);})(window,document,'script','https://assets.mailerlite.com/js/universal.js','ml');
  ml('account', '2507175');
  </script>
  <!-- End MailerLite Universal -->
`;

const inv = JSON.parse(readFileSync('data/sponsor-pages.json', 'utf8')).pages;
const targets = new Set(inv.filter(p => FAMILIES.has(p.key.split(':')[0]))
  .map(p => p.path.replace(/^\//, '').replace(/\/$/, '/index.html'))
  .filter(f => !/^(es|fr|pa|pt)\//.test(f) && existsSync(f)));
// plus every page that already has a band (blog, homepage)
import { execSync } from 'node:child_process';
for (const f of execSync(`grep -rl 'data-form="LjADY8"' --include='*.html' . || true`).toString().split('\n').filter(Boolean))
  if (!/preview|design-options|v1-classic/.test(f)) targets.add(f.replace(/^\.\//, ''));

let updated = 0, added = 0;
for (const f of targets) {
  let s = readFileSync(f, 'utf8'); const o = s;
  // The band goes in with a two-space indent (see the insert below), so the strip has to
  // take that indent with it. Until 2026-09-28 it started at the comment marker, left the
  // two spaces behind, and every run pushed the footer two spaces further right: 219 pages
  // rewritten per run with nothing but whitespace.
  const STRIP = /[ \t]*<!-- signup:start -->[\s\S]*?<!-- signup:end -->\n?/;
  const was = s.search(STRIP); // put the band back exactly where it was, so a re-run is a no-op
  s = s.replace(STRIP, '');
  if (/data-form="LjADY8"/.test(s)) {
    s = s.replace(/<p class="mc-eyebrow">[\s\S]*?<\/p>\s*<h2>[\s\S]*?<\/h2>\s*<p class="mc-sub">[\s\S]*?<\/p>/, innerFor(f));
    if (!s.includes('.mc-signup .mc-sub a')) s = s.replace('.mc-signup .ml-form-embedContent{', '.mc-signup .mc-sub a{color:#00A86B;font-weight:700;}\n      .mc-signup .ml-form-embedContent{');
    if (!s.includes('.mc-signup select[name="fields[state]"]')) s = s.replace('.mc-signup input[type=email]{border-radius:8px !important;}', '.mc-signup input[type=email]{border-radius:8px !important;}\n      .mc-signup select[name="fields[state]"]{border-radius:8px !important;height:auto;min-height:44px;font-size:14px;padding:10px 12px;background:#fff;border:1px solid #cccccc;color:#333;}');
    // Consent line under the form, once. Pages written by the generators get it here.
    if (!s.includes('class="mc-sub mc-consent"')) s = s.replace(/([ \t]*)<div class="ml-embedded" data-form="LjADY8"><\/div>\n/, (m, ind) => m + ind + CONSENT + '\n');
    if (s !== o) updated++;
  } else {
    // The desktop QR block (add-desktop-qr.mjs) also sits right above the footer, below this
    // band. Insert above it when it is there, or the two scripts swap places on every run.
    const footer = s.indexOf('<footer class="site-footer">');
    if (footer < 0) { console.error('no footer:', f); continue; }
    const dq = s.indexOf('<!-- dq:start -->');
    const anchor = dq > -1 && dq < footer ? dq : footer;
    const lineStart = was > -1 ? was : s.lastIndexOf('\n', anchor) + 1;
    s = s.slice(0, lineStart) + '  ' + BAND + s.slice(lineStart);
    if (!o.includes('<!-- signup:start -->')) added++;
  }
  if (!s.includes('assets.mailerlite.com/js/universal.js')) s = s.replace('</body>', '  ' + LOADER + '</body>');
  // State dropdown for the signup (assets/state-pick.js). One tag per page, after the loader.
  if (!s.includes('/assets/state-pick.js')) s = s.replace('</body>', '  <script src="/assets/state-pick.js" defer></script>\n</body>');
  if (s !== o) writeFileSync(f, s);
}
console.log(`signup band: ${updated} updated, ${added} added, ${targets.size} pages checked`);

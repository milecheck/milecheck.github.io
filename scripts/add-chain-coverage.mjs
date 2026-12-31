#!/usr/bin/env node
// add-chain-coverage.mjs: say plainly where MileCheck has no chain alerts (Leah, 2026-12-31).
// Places come from scripts/lib/chain-coverage.mjs. State road pages and /closures/ are done by sky-road-pages.mjs.
// A second run changes nothing.   node scripts/add-chain-coverage.mjs
import fs from 'node:fs';
import { NOTE } from './lib/chain-coverage.mjs';
let changed = 0;
function page(f, fn) {
  const o = fs.readFileSync(f, 'utf8'); let s = o;
  // swap(from, to, n): exact text, n times, or already done.
  const swap = (from, to, n = 1) => {
    if (to.includes(from) && s.includes(to)) return;
    const c = s.split(from).length - 1;
    if (c === n) { s = s.split(from).join(to); return; }
    if (!s.includes(to)) throw Error(`${f}: found ${c}, wanted ${n}: ${from.slice(0, 90)}`);
  };
  const note = (before, style) => {
    s = s.replace(/ *<!-- chain-coverage:start -->[\s\S]*?<!-- chain-coverage:end -->\n/, '');
    if (s.split(before).length !== 2) throw Error(`${f}: note anchor`);
    s = s.replace(before, () => `<!-- chain-coverage:start --><p class="chain-cov" style="${style}">${NOTE}</p><!-- chain-coverage:end -->\n${before}`);
  };
  const drop = (re, gone) => { if (re.test(s)) s = s.replace(re, ''); else if (s.includes(gone)) throw Error(`${f}: could not remove ${gone}`); };
  fn({ swap, note, drop });
  if (s !== o) { fs.writeFileSync(f, s); changed++; console.log('changed', f); }
}
const BOX = 'max-width:78ch;margin:12px 0 16px;padding:12px 14px;border-left:4px solid #b45309;background:#fff7ed;color:#3a2a12;font-size:15px;line-height:1.5';

page('chains/index.html', ({ swap, note }) => {
  note('  <div class="cl-wrap">\n    <div class="cl-mapbox">', `${BOX};margin-left:auto;margin-right:auto;box-sizing:border-box;width:calc(100% - 40px);max-width:1080px`);
  swap('Works offline in all 50 states.', 'Mile markers work offline in all 50 states.');
});
page('chain-laws/index.html', ({ swap, note }) => {
  swap('Each page links to its official sources and shows chain reports from the state feed.', 'Each page links to its official sources and shows chain reports where the state feed has them.');
  note('    <div class="sc-cards">\n      <a class="sc-card" href="/chain-laws/washington/">', BOX);
});
page('chain-laws/pennsylvania/index.html', ({ swap, drop }) => {
  swap('The rules and fines with links to the official source, and the chain reports 511PA is posting right now.', 'The rules and fines, with links to the official source.', 4);
  swap('Current chain and traction reports from <a href="https://www.511pa.com" target="_blank" rel="noopener">511PA</a> appear below, followed by the rules and their official sources.', 'The rules and their official sources are below.');
  drop(/    <div class="sc-live">[\s\S]*?Reloads every five minutes\.<\/div>\n    <\/div>\n/, 'clStatus');
  drop(/<script>\n\(function\(\)\{\nvar ST="PA"[\s\S]*?load\(\);setInterval\(load,300000\);\n\}\)\(\);<\/script>\n/, 'setInterval(load,300000)');
  swap('    <p class="sc-lede">', `    <p class="chain-cov" style="${BOX}">Chain alerts unavailable in Pennsylvania. Check <a href="https://www.511pa.com" target="_blank" rel="noopener">511PA</a> and the posted signs.</p>\n    <p class="sc-lede">`);
  swap('511PA posts current requirements. The block at the top of this page reads the 511PA feed every five minutes and lists chain and traction reports. If the feed cannot be reached, the page says so.', '511PA and the posted signs are the record. Chain alerts are unavailable for Pennsylvania on this site and in the MileCheck app.', 2);
  swap('<h3>See chain rules on your route</h3>', '<h3>See your mile marker in the app</h3>');
  swap('Your mile marker shows even offline. 511PA alerts on your route, chain rules included, are part of MileCheck Premium and need a connection to update.', 'Your mile marker shows even offline. 511PA alerts on your route are part of MileCheck Premium and need a connection to update. Chain alerts are unavailable in Pennsylvania.');
});
page('chain-laws/district-of-columbia/index.html', ({ swap }) => {
  swap('The rules and fines with links to the official source, and the chain reports DDOT is posting right now.', 'The rules and fines, with links to the official source.', 4);
  swap('    <p class="sc-lede">', `    <p class="chain-cov" style="${BOX}">Chain alerts unavailable in Washington DC. Check the official sources below and the posted signs.</p>\n    <p class="sc-lede">`);
  swap('This page does not show a live feed for District of Columbia.', 'Chain alerts are unavailable for Washington DC on this site and in the MileCheck app.', 2);
  swap('<h3>See chain rules on your route</h3>', '<h3>See your mile marker in the app</h3>');
  swap('Your mile marker shows even offline. DDOT alerts on your route, chain rules included, are part of MileCheck Premium and need a connection to update.', 'Your mile marker shows even offline. Chain alerts are unavailable in Washington DC.');
});
page('chains-required-explained/index.html', ({ swap }) => {
  swap('See current mountain pass conditions for the pass on your route."', `See current mountain pass conditions for the pass on your route. ${NOTE}"`);
  swap('<a href="../passes/">mountain pass conditions</a> for the pass on your route.</p></details>', `<a href="../passes/">mountain pass conditions</a> for the pass on your route. ${NOTE}</p></details>`);
});
page('what-is-511/index.html', ({ swap }) => {
  swap('<a href="../cameras/">Browse live highway cameras →</a></p>', `${NOTE} <a href="../cameras/">Browse live highway cameras →</a></p>`);
});
page('blog/chain-control-alerts-for-fleets.html', ({ swap }) => {
  swap('in the same form no matter which state issued it.', 'in the same form for each state whose feed carries them.');
  swap('Chain controls, closures, and construction from every state DOT on the route are live in the app today.', `Chain controls, closures, and construction are in the app today where the state DOT feed carries them. ${NOTE}`);
});
page('blog/carplay-approved.html', ({ swap }) => {
  swap("closures, crashes, construction, chain requirements — for the road you're on.", "closures, crashes, construction, and chain requirements where the feed carries them — for the road you're on.");
});
console.log(`chain coverage: ${changed} changed`);

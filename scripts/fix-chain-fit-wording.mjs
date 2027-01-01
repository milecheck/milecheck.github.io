#!/usr/bin/env node
// fix-chain-fit-wording.mjs: wording only. A tire size alone doesn't tell a driver that chains fit:
// some carmakers don't allow chains on certain wheel sizes, and the owner's manual (not "AWD") names
// the axle. Every swap below must match exactly the number of times given, or nothing is written.
// Safe to run again: a page that already has the new words is left alone. (2026-12-31)
import { readFileSync, writeFileSync } from 'node:fs';

const LOOKUP_WARN = [
  'Many AWD crossovers have little room between the tire and the car. Their owner\'s manuals often say Class S cables only. Check yours before you buy. Some states do not accept socks as chains.',
  '<strong>Check your owner\'s manual first.</strong> Some carmakers don\'t allow chains on certain wheel sizes, even when the tire size matches. The manual also says which wheels they go on. Many AWD crossovers have little room around the tire and take Class S cables only. Some states do not accept socks as chains.', 1];

const FIXES = {
  'do-all-wheel-drive-cars-need-chains/index.html': [LOOKUP_WARN],
  'is-my-car-all-wheel-drive/index.html': [LOOKUP_WARN],
  'how-to-put-on-tire-chains/index.html': [
    // FAQ answer, once in the structured data and once on the page
    ['For all-wheel drive, check the owner\'s manual — most manufacturers specify the front tires, and some don\'t allow chains at all on certain AWD systems.',
     'For all-wheel drive, use the wheels your owner\'s manual names. It can be the front or the rear, so don\'t guess. Some carmakers don\'t allow chains at all on certain wheel sizes.', 2],
    ['For all-wheel drive, check the owner\'s manual; some AWD systems specify the front tires only, and a few don\'t permit chains at all.',
     'For all-wheel drive, use the wheels your owner\'s manual names. It can be the front or the rear, so don\'t guess. Some carmakers don\'t allow chains at all on certain wheel sizes.', 1],
  ],
  'best-tire-chains-for-mountain-passes/index.html': [
    ['Chain size is based on your <strong>tire size</strong>, printed on your sidewall — not your car\'s make or model. Check that number against the sizing chart on the package or the manufacturer\'s site before you buy.',
     'Start with your <strong>owner\'s manual</strong>. Some carmakers don\'t allow chains on certain wheel sizes, even when the tire size matches. If yours allows them, match the <strong>tire size</strong> printed on your sidewall to the chain maker\'s sizing chart before you buy.', 1],
    ['Chain size is based on your tire size, not your car\'s make or model. Check the sizing chart on the package or the manufacturer\'s site against the tire size printed on your sidewall.',
     'Check your owner\'s manual first. Some carmakers don\'t allow chains on certain wheel sizes, even when the tire size matches. If yours allows them, match the tire size printed on your sidewall to the chain maker\'s sizing chart.', 2],
    ['Often not required at the lower restriction levels if the vehicle has snow tires on all four wheels, but the highest level requires chains on every vehicle, AWD included.',
     'Only if the owner\'s manual allows them. It also says which wheels they go on. Chains are often not required at the lower restriction levels if the vehicle has snow tires on all four wheels, but the highest level requires chains on every vehicle, AWD included.', 2],
    ['HP697 is one size in the range.', 'Each model number fits only certain tire sizes, so match yours to AutoSock\'s size chart.', 1],
  ],
  'chains-required-explained/index.html': [
    ['Check your tire size on the sidewall before ordering, and practice putting them on once in the driveway.',
     'It fits only certain tire sizes. Before ordering, check that your owner\'s manual allows chains on your wheel size, then match your tire size to the maker\'s chart. Practice putting them on once in the driveway.', 1],
  ],
  // the generator that wrote the box above, so a rebuild keeps the new words
  'scripts/add-amazon-links.mjs': [
    ['Check your tire size on the sidewall before ordering, and practice putting them on once in the driveway.',
     'It fits only certain tire sizes. Before ordering, check that your owner\\\'s manual allows chains on your wheel size, then match your tire size to the maker\\\'s chart. Practice putting them on once in the driveway.', 1],
  ],
};

const count = (s, t) => s.split(t).length - 1;
const out = [];
for (const [file, swaps] of Object.entries(FIXES)) {
  let s = readFileSync(file, 'utf8');
  for (const [from, to, n] of swaps) {
    if (count(s, from) === 0 && count(s, to) >= n) continue;
    if (count(s, from) !== n) throw new Error(`${file}: expected ${n} match(es), found ${count(s, from)}: ${from.slice(0, 60)}`);
    s = s.split(from).join(to);
  }
  out.push([file, s]);
}
for (const [file, s] of out) writeFileSync(file, s);
console.log(`chain fit wording: ${out.length} files checked`);

#!/usr/bin/env node
// One-time sweep, 2026-12-31. Leah: "$9.99 final" and "make sure you are updating that everywhere".
// The store pays for its board and runs its own ads. No board sponsors, no free board, no share.
// Every replacement must match exactly the expected number of times or the script stops.
import { readFileSync, writeFileSync } from 'node:fs';
const swap = (file, pairs) => {
  let s = readFileSync(file, 'utf8');
  for (const [a, b, n] of pairs) {
    const c = s.split(a).length - 1;
    if (c !== n) throw new Error(`${file}: expected ${n}, found ${c}: ${a.slice(0, 60)}`);
    s = s.split(a).join(b);
  }
  writeFileSync(file, s);
  console.log(file, pairs.reduce((t, p) => t + p[2], 0));
};
swap('or-family/index.html', [
  ['The gas station gets the screen for free and a cut of the advertising. Local businesses pay to be on it. And every', 'The gas station gets 30 days free, then pays $9.99 a month for 12 months, or $99 up front. Its own ads run along the bottom. And every', 1],
  ['the gas station screens above &mdash; advertising revenue, split with the station.', 'the gas station screens above &mdash; the stations pay $9.99 a month.', 1],
]);
swap('sponsor/index.html', [['want a free board for your store?', 'want a board for your store?', 1]]);
swap('llms.txt', [['- Corridor boards for truck stops and diners (TV board) — ', '- Corridor boards for truck stops and diners (TV board in the store, showing live road reports and the store\'s own ads. Free for 30 days, then $9.99 a month with a 12-month commitment, or $99 up front) — ', 1]]);
// boards/all-concepts.html was an internal sheet about selling board ads to sponsors. It now sends people to the store page.
writeFileSync('boards/all-concepts.html', readFileSync('sponsor/boards/index.html', 'utf8'));
swap('data/sponsors.json', [[',\n  "reportSponsorUrl": "https://buy.stripe.com/aFa9AVdwEfukgCy1emaAw05",\n  "reportSponsorPrice": "$99"', '', 1]]);

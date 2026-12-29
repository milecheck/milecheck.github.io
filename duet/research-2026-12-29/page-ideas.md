---
published: false
sitemap: false
---

# Curated page ideas for milecheckapp.com (Dec 1, 2026)

Proposals only. Nothing built. Leah picks before any PR.
Checked against repo milecheck/milecheck.github.io at main 965192b (Dec 1, 06:11 UTC).

## What the site already has (so we don't build these twice)
- Holiday travel: /thanksgiving/ (52 pages, 50 states + DC). No Christmas or New Year's pages anywhere.
- Mountain passes: /passes/ hub (38 pass pages). 32 pass pages carry a status block baked into the HTML every
  3 hours (scripts/bake-pass-status.mjs, workflow pass-status.yml). The /passes/ hub itself shows no status.
  Not baked yet: fourth-of-july, homestake, mt-rose, rabbit-ears, red-mountain, soldier-summit.
- Chains: /chain-laws/ (rules by state, 18 pages) and /chains/ (live chain control map). /chains/ fills by
  JavaScript only, so Google reads no "right now" answer there.
- Closures: /road-closures-today/, /storms/, /weather/, /closures/ (15). The first two are also JavaScript-only.
- Seattle drawbridges: /seattle-drawbridges/ (15) and /bridges/ (28) already answer "is the bridge up right now".
- Seasonal closures: /seasonal/ (43). Ski roads: /ski/ (64).
- Pattern that works: state pages and pass pages bake a dated "Current as of" block into the HTML on a schedule,
  so Google and AI answers can quote it (bake-state-status.mjs, bake-pass-status.mjs).

## Ideas, best first

### 1. Christmas and New Year's road travel 2026, by state  (new)
- Searches it targets: "christmas travel weather 2026", "road conditions christmas eve", "[state] road conditions
  christmas", "is it safe to drive on new year's", "best day to drive for christmas".
- Data already there: the whole Thanksgiving build (scripts/build-thanksgiving-pages.mjs, corridors.json,
  assets/thanksgiving-advisories.js for NWS alerts per day, thanksgiving-state.js for DOT alert counts by route).
- Missing: day rows for Dec 19 to Jan 4, a "busiest days" list (AAA's holiday forecast usually lands mid-December;
  cite it once out), and a baked "current as of" block so Google sees more than "loading".
- Stays current: same live NWS + DOT fetch as Thanksgiving; add the page to the 3-hour status workflow.
- Timing: needs to be live by about Dec 12 to have a chance to rank. Use an evergreen URL (/holiday-travel/)
  rather than a dated one, so links and rankings carry over to next year.

### 2. Mountain pass status right now, every pass on one page  (upgrade /passes/)
- Searches: "mountain pass conditions", "are the passes open", "pass report today", "washington passes today",
  "colorado mountain passes status".
- Data already there: the 32 baked status blocks, refreshed every 3 hours.
- Missing: a roll-up of those blocks on the /passes/ hub, grouped by state and province, and the 6 unbaked passes above.
- Stays current: one more step in bake-pass-status.mjs; no new feed.
- Overlap: this is the same change as pick 1 (live badges on /passes/) in the list-page proposals. Build it once.

### 3. Where chain controls are in effect right now  (bake into /chains/)
- Searches: "are chains required right now", "chain control I-80 today", "chains required snoqualmie today",
  "chain requirements california now".
- Data already there: the live /chains/ map, data/chains-by-pass.json, data/chain-laws-50-states-2026-11-01.json,
  and the same Worker feeds the pass and state bakers read.
- Missing: a baked "chain controls listed right now" list in the HTML (today Google reads an empty map).
  Same wording rule as the pass baker: say what the DOT feed lists, never "no chains needed".
- Stays current: add to the 3-hour state-status workflow. The same treatment would help /road-closures-today/
  and /storms/, which are also JavaScript-only today.

### 4. Winter driving this weekend (a dated roundup, twice a week)  (new)
- Searches: "road conditions this weekend", "winter storm travel this weekend", "is I-80 open this weekend".
- Data already there: /storms/ flag logic (build-storms-page.mjs), pass and state status blocks, closures.
- Missing: a generator that writes one short dated article (NewsArticle schema) every Monday and Thursday,
  and Leah's quick read before it goes live. Old ones get noindexed after 30 days
  (noindex-old-reports.mjs already does this for monthly reports).
- Why: fresh dated articles are what Google's Top Stories (and preferred sources) favor. The site's monthly
  Highway Report is too slow for that.

### 5. BC winter highways now: Coquihalla, Rogers Pass, Kootenay Pass, Sea to Sky  (new roll-up)
- Searches: "coquihalla road conditions", "bc highway conditions today", "rogers pass road report".
- Data already there: all four BC pass pages are baked every 3 hours; /road-conditions/british-columbia/;
  BC chain/winter tire rules in /chain-laws/british-columbia/.
- Missing: one page that puts the four together with BC's winter tire dates (Oct 1 to Apr 30 on most highways;
  confirm on the province's page when building). Smaller audience than 1 to 4, but no US site serves it well.
- Stays current: reads the same baked blocks.

## Left out
- Seattle drawbridge openings today: /bridges/ and /seattle-drawbridges/ already cover it.
- Winter chain-up rules by state: /chain-laws/ already covers it.
- Image formats: belongs to the separate speed work.

## Where these stand (Dec 29)
- Idea 1 (Christmas and New Year's): missed this season. Keep for next year as /holiday-travel/.
- Ideas 2 to 5: not built. Waits on: Leah's pick. Idea 2 is the same work as list-page pick 1 (live badges on /passes/).

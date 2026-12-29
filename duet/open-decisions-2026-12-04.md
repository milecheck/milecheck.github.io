---
published: false
---

# Website: everything open from Duet (updated Dec 28, 2026, 10:40 PM)

For Leah's desktop Claude. This file holds every open website PR, question, pick, comment and check from the Duet chat, so nothing lives only in Duet. Nothing here is built unless it says so. Leah merges; Duet never merges or deploys.

## Start here, all repos (Dec 25, pointers re-checked Dec 28, for Claude Desktop)

Leah, Dec 25: "push everything, have some instructions to do like whatever is important and quick, so that when I have Claude desktop, pull it, it knows what to do, because I don't have a lot of time today", then "Oh, and not just for the website, but for all of the sessions."

**Urgent first (Dec 28, 10:40 PM):** website #282. #271's storm pages are live and show a red "Closed" for trucks-only closures on I-80 and US-50, and miss the eastbound I-80 hold. #282 fixes both and needs Leah's yes, which she hasn't given yet. Ask her before anything else.

Then #122 and #123, then **#286** (camera map fixes and Roy camera mockups; see "Website: do these first").

Each repo has its own "Do these first" list. Work them in this order:

1. `milecheck-native` main app: `docs/reviews/desktop-start-2026-12-25.md`, now on `next-build` (PR 367 merged Dec 26).
2. `milecheck-native` PR 255 (maps): the two maps jobs at the top of its description.
3. `milecheck-native` PR 370 (dev-2): "Do these first" in that docs-only draft into `next-build`.
4. `milecheck-native` PR 308 (licensing): the nine quick jobs at the top.
5. This repo (website): the list below.
6. `seattle-drawbridges` PR 41: the list at the top.
7. `mountain-engine` PR 51: `docs/duet/open-items-2026-12-25.md`.

**How:** read each repo's own rules first (its `CLAUDE.md`) and follow them over anything here. Do every list's no-decision items first, across all repos. Then bring Leah all the yes questions together, in one go. "Push everything" approves no merge or deploy. Business, pricing, legal and people questions live in the private repos' own notes, not here, because this repo is public.

## Website: do these first

**Updated Dec 28, 10:40 PM Pacific** (main at `a19168e49`, right after #16). Leah wants everything open in GitHub so Desktop can pick it up. That's not a yes to merge, close or deploy anything.

**Done since 1:40 PM, nothing to do:** #271 (Donner and Echo Summit storm pages, "Is I-80 open?") went live at 10:09 PM. Also merged: #17 (legal footer and accessibility page), #16 (site speed: no phone menu jump, self-hosted Leaflet, AVIF/WebP photos), #278 (drawbridge legal footer), #279 and #280 (own map), #281 (Louisiana drawbridge map).

### The website's yes questions for Leah (ask them with the other repos' questions, most urgent first)

> 1. **Urgent:** "Can I merge #282? The live Donner, Echo and 'Is I-80 open' pages show a red 'Closed' when Caltrans has closed I-80 or US-50 only to certain trucks, and they miss the eastbound I-80 hold." (Asked in Duet at 10:21 PM, no answer yet.)
> 2. "Can I merge #122 and #123? #122: two pages count every view twice in Analytics. #123: California message signs about another road mark their own spot 'Closed'; they'd read 'Road sign' instead."
> 3. For #286 (camera map and Roy's camera answers): the nine picks listed in #286's own notes. Its fixes are ready but haven't been tried on a real iPhone or with live feeds.
> 4. "Should I build all nine phone road boards the way the #274 mockup shows?"
> 5. For #276 with app PR 400 (store boards run the store's own ads): "Can the price and terms go in the public PR? Is the offer wording right? Are the two new videos and the draft agreement right? And the five picks in #276, including whether to build a Donner board." The price, terms and agreement stay out of this repo until she answers.
> 6. "The public TV code file lists store names, and one concept board names a real business. Can we move that file to a private repo and use a made-up name on the board?" (My suggestion: yes to both.) Don't repeat the names here.
> 7. "Should I ask the social channel to redo the board videos posted on social?"
> 8. For #269 (car shipping article): "What did you change after reading it? May we name the route, car and companies? Did quote 2 use the same pickup city?" Don't write those details in this repo.
> 9. Older picks, still waiting: #115 (ski day mockup), #39 (Oregon and Idaho storm page, 9 picks), #71 (radar ideas, picks and a phone check).

### Things only Leah can do (no question needed)

- **Search Console, now that #271 is live:** URL Inspection, then Request indexing, for the "Is I-80 open" page, `/passes/donner/` and `/passes/echo-summit/`. Do it again after #282 merges.
- **Check the shared sales inbox** for replies from stores that were emailed about boards in October. Duet couldn't see that inbox. Anything a store was promised there matters for #276.
- **Private decisions for #276** (kept out of this repo): the offer's terms questions for her lawyer, and one store that already has a free board. They're in Duet's private notes and the private files #276 lists.

### B) Needs Leah's yes, a pick or her review, in this order

1. **#282, trucks-only closures shown as "Closed" (urgent, live pages are wrong now).** Draft, 5 files, clean with main, checks pass. The storm thread keeps its description current; follow the steps there. *After merge:* the `sierra-status` job saves fresh copies of the three pages by itself. Open one on a phone and read the Road line. At the first chain control, check that the pages show it. *If not:* write what the page shows and what Caltrans shows in a new draft PR.
2. **#122, two pages count views twice.** Clean, checks pass. Ready for review, then Squash and merge. *Worked if:* the live source of `/what-highway-am-i-on/` and `/what-mile-marker-am-i-at/` shows `googletagmanager.com/gtag/js` once each. Their views should roughly halve; that's the fix. *If not:* revert the merge commit.
3. **#123, California sign labels and road conditions page width.** Clean, checks pass, fine with #122 in either order. *Worked if:* on `/road-conditions/california/` at phone width, sign spots about another road read "Road sign" and the page doesn't scroll sideways. *If not:* revert.
4. **#286, camera map fixes and Roy camera mockups.** Draft, 4 files (`assets/map-kit.js`, `cameras/index.html` and two tests), clean with main, checks pass. The fixes (search box no longer covers the map buttons, big states load) are ready but untested on a real iPhone or with live feeds. Nine picks wait on Leah and are in #286's own notes. Roy's part also needs a change in the app repo (`milecheck-native`), so it isn't done when #286 merges. Overlap: #71 and #11 also change `assets/map-kit.js`; both already conflict with main there, and #286 adds to that, so redo their map-kit changes on top of main after #286. *Before merge:* try `/cameras/` on a real phone.
5. **#274, phone road boards mockup (one file, nothing live changes).** Clean, checks pass. Waits on question 4. The boards thread does the build.
6. **#276 with app PR 400.** Merge them together. **#276 now conflicts with main on `search-index.json`** (because #271 merged). App PR 400 (`milecheck-native`) is a draft, tests pass. Waits on questions 5 and 6. Don't merge until the two partner page videos are replaced (see #276).
7. **#269, car shipping article.** **Now conflicts with main on `search-index.json`** (because #271 merged). Checks pass. Waits on question 8. Phone-check before merge.

**Merge order and the search index:** #282 first. Then, for #269 and #276 (and again for whichever merges second): merge main into the branch, take main's `search-index.json`, run `node scripts/build-search-index.mjs`, commit, and let the checks run. #122, #123, #274, #286 and #245 are clean with main and each other.

### A) No decision needed, in this order

1. **Check that PR 369's fix is in the app's `next-build`** (it's in the app repo's list too; do it once). 369's two commits aren't on `next-build` under their own ids. Check the code, not the ids. *If it's missing:* add it to the app repo's list.
2. **Google Analytics "(not set)" check for #112 (due now).** Follow the steps in #112. *Worked if:* "(not set)" views are near zero from Dec 26. *If not:* list the pages in #112.
3. **Check the other states' road conditions pages for #123's sign mistake.** Washington, Oregon, Vermont and Nevada are done; Colorado's list didn't load. *If found:* list the state, road and sign text in #123.
4. **Phone-check the storm pass pages** (Donner, Echo Summit, "Is I-80 open", Stevens, Crystal Mountain, Lookout) against each state DOT's own pass page. *If wrong:* fix the generator or its job in a new draft PR. Don't hand-edit pages that jobs rewrite.
5. **Search Console for #117** (needs Leah's Google sign-in): URL Inspection, then Request indexing, for `/is-my-car-all-wheel-drive/` and `/chains-required-snoqualmie-pass/`.
6. **GoFundMe profile to public** (Leah's own ask, Dec 18). Then open the link signed out. *If you can't:* tell her in one line.
7. **#245 (camera symbol option A on the map test page)**, Desktop's own, not a draft, clean, checks pass. Merge it if it's done, or say what it's waiting on.
8. **Sponsor bar missing on job-made pages.** `node scripts/add-sponsor-bar.mjs --check` on main (Dec 28, 1:40 PM) listed 14 Oregon and Washington road conditions pages and `/storms/`. Those jobs rewrite the pages without the tag. Fix the generators in a draft PR. The bar shows nothing until a sponsor is set.
9. **Self-host Google Fonts**, the next step planned after #16 (from #22's notes), now that #16 is merged. Draft PR, then a phone check.

### C) Can wait (full list in sections 1 and 3)

- Picks (mockups only): the storm pass pages mockup (https://claude.ai/artifact/7TLzqYVkEFMv859uDqVHEX), #115 (ski day), the VIN link on chain pages (#117's notes). Don't ask about #114; the December Highway Report is done.
- #39 (9 picks), #71 (picks and a phone check; conflicts on `assets/map-kit.js`).
- Left over from #112: the Google tag on 10 TV board pages, and the text size button on 28 road pages (check again after #255 moved the button).
- `boards/all-concepts.html` is a public page of old sales ideas; #276 suggests taking it down (my suggestion too).
- The older PRs that conflict with main (section 2): #40 (8 files), #38, #36, #21, #19, #15 (184 files), #14, #13, #12, #11, #10. #16, #17 and #18 are merged now.
- Privacy repo: #5, #4 and #2 conflict with main after privacy #9 (Dec 28); #3 is clean.
- Branches `claude/report-fix-shots` and `claude/pr110-shots` (section 5).

### When you finish

Write Leah a short summary: what's live now, what's left, and any check that failed. Record what you did here, or in the PR it belongs to.

## Where things stand

Dec 28, 10:40 PM Pacific: main at `a19168e49`. Open: #286, #282, #276, #274, #269, #245, #123, #122, #117, #115, #85, #71, #40, #39, #38, #36, #21, #20, #19, #15, #14, #13, #12, #11, #10. Merged since 1:40 PM: #271 (live 10:09 PM), #17, #16, #278, #279, #280, #281. #269 and #276 now conflict with main on `search-index.json`.

Dec 28, 1:40 PM Pacific: main at `601348131`. Open: #276, #274, #271, #269, #245, #123, #122, #117, #115, #85, #71, #40, #39, #38, #36, #21, #20, #19, #17, #16, #15, #14, #13, #12, #11, #10. Merged since 5:50 AM: #18, #272, #273, #275, #277. #271 now conflicts with main on one file (see "do these first").

Dec 28, about 5:50 AM Pacific: main at `fc7c3799d`. Open: #271, #269, #245, #123, #122, #117, #115, #85, #71, #40, #39, #38, #36, #21, #20, #19, #18, #17, #16, #15, #14, #13, #12, #11, #10. Since Dec 25, merged: #231 to #263 and #265 to #272 (Desktop), closed without merging: #114, #264. New conflict: #71 on `assets/map-kit.js`. #40 conflicts on 8 files now. The rest of the conflict list is unchanged.

Checked on GitHub on Dec 25, 2026 at about 2:05 PM Pacific (main at `def2bffea`). Earlier full checks Dec 17 to Dec 23.

Dec 25: on Leah's yes, #118 (Grapevine fix), #116 (storm pass pages), #113 (Highway Report page) and #112 (Google tag after the title) merged between 12:51 and 1:01 PM Pacific. #120 (closure safeguard), #121 (removes #118's patch) and #119 (closure check twice a day) merged between 1:51 and 1:55 PM, after the app's road feed fix (`milecheck-native` PR 369) merged at 1:48 PM. The app channel reports that 369 went live by itself. Duet saw the merge on GitHub but didn't check the deploy. Still open from Dec 25: #123 (California message signs marked their own spot "Closed"; draft from the storm thread) and #122 (two pages counted every view twice: PR 112 missed an older second Google loader near the end of `what-highway-am-i-on/` and `what-mile-marker-am-i-at/`). It merges cleanly, and its check passed.

Since 12:55 PM Dec 23: nothing merged; #116, #113 and #112 are still open drafts. Main's pass status job re-saved the Crystal Mountain answer on Dec 24, so #116 conflicted on `passes/crystal-mountain/index.html`. Duet merged main into #116 on Dec 24, keeping #116's Crystal Mountain settings (the saved answer refreshes when the job runs after the merge). #116, #113 and #112 merge cleanly together again in either order; the GA4, page structure and pass answer checks pass. Duet also opened draft **#117**, notes only (`duet/ai-overview-win-2026-12-24.md`, `published: false`): Google's AI Overview named MileCheck on Snoqualmie AWD and chain rules.

Since 12:40 PM Dec 23: Duet opened draft **#116** (storm pass pages: Stevens, Crystal Mountain and Lookout Pass said closed while open, stuck winter alerts job, store link names on ski pages). #116, #113 and #112 merge together in any order with no conflicts, on main as of 12:51 PM. On the combined result, the GA4, ad markup and page structure checks pass, and the tests fail the same 15 ways main already does (camera stream, site menu and similar, by test name). Merge #116 first, tonight, before WSDOT's 4 AM Thursday avalanche stop on Stevens.

Since 4:50 PM Dec 20: desktop merged #105 to #111 (Christmas corridor winter warnings map and hourly warnings, AWD chains that fit your car and info icons, road-conditions boxes without alert counts, Highway Report Learn more and state picker, Grapevine live answer box). Privacy: #7 (build 140) and #8 (vehicle size sent with route planning) merged Dec 21. Duet opened four drafts: **#113** (doubled November Highway Report by-state page, plus a page structure check), **#112** (Google Analytics tag after the title, so views stop showing as "(not set)"), **#114** (Highway Report phone mockup, picks open) and **#115** (ski day "Should I go tomorrow?" mockup, picks open). #112 conflicted on the 4 gas and EV price pages after the weekly price job ran Dec 22; Duet merged main into #112 on Dec 23 and it is clean again (section 2). Every other PR is in the same state as Dec 20. No new comments or reviews from anyone.

Since 2:35 PM Dec 19: desktop merged #57 (Sponsor this slot), #65 (faster radar), #68 (snow table on phones), #72 (sponsor bar on every page, empty until `data/sponsor-bar.json` is filled), #73 to #84 (sponsor price now $1,499 a month flat with a new Stripe link, Christmas corridor and state page work, text size button), #87 to #104 (November report, Highway Report sponsor strip, sponsor strip wording, newsletter form, Ask Roy dots, "Is it icy right now?" block). Open new: #71 (draft, radar ideas A to F) and #85 (desktop's draft crash records page, do not merge). Main moved a lot, so #11, #17 and #40 now conflict too, and #15 and #16 conflict on many more pages. Privacy: #6 merged, so #5 now conflicts.

Since 11:55 AM Dec 19: Duet opened draft #65 (faster weather radar) and draft #68 (snow forecast table fits a phone). Desktop merged #66 (oil article title), #67 (phone map sheets), #69 (all-wheel drive articles) and #70 (camera sheet on phones). Because of #69, the articles #10, #12, #13 and #21 now also conflict on `sitemap.xml`. #65 conflicts with #11 on `assets/map-kit.js`. No new comments; privacy repo unchanged.

Since 12:15 AM Dec 19: desktop merged #55 (own data only), #59 (pass pages instant answer), #60 (dash page update block and GoFundMe section, with the GoFundMe address now set), #61 (pre-trip articles), #62 (ski Support tab), #63 (oil article) and #64 (Support tab on Snoqualmie and Soldier Summit), and closed #50. #57 now merges cleanly and is next. #18 now conflicts on 73 files (64 ski pages plus 4 API pages from #55, cameras, closures, storms and both sponsor pages). #36 and #38 now also conflict on `blog/index.html`. Christmas travel pages: the five Christmas corridor pages (I-5, I-90, I-80, I-70, I-40) have been on main since Dec 13; there is no open PR or branch for them in either repo. Privacy repo unchanged since Dec 9; its `support-card` branch has nothing that isn't on main. No new comments.

Since 10:20 PM Dec 18: desktop merged #58 (declutter: one small app row per page, support tab left, Ask Roy right) and committed a Grapevine winter storm note to main. Desktop opened #59 (draft, pass pages instant answer; conflicts with main on 13 pass pages), #60 (draft, dash page update block and hidden GoFundMe section), #61 (four pre-trip check articles; conflicts with #55 on `search-index.json` only) and #62 (Support tab and Ask Roy on all 284 ski pages). #18 now conflicts on 69 ski pages. No new comments. Every branch with work not on main is pushed and has a PR. No comments or reviews from anyone but Duet's own notes on any open PR in either repo since Dec 11.

Since 4:45 PM Dec 18: Duet opened two drafts from Leah's Duet decisions that evening, #55 (sell only MileCheck's own data, take the DOT feed offers off the business pages) and #57 (short "Sponsor this slot" page for the app's sponsor card). Desktop merged #53, #54 and #56 (own map test pages and live layers) and committed straight to main: about 220 new ski resort pages (283 now, was 63), a Ski item in the site menu, new ski page layouts, count boxes removed from every page, map scrolling that passes over the map, and a scheduled `/storms/` rebuild (every 3 hours plus 5 AM and 6 PM Pacific). #18's conflicts are now only on ski pages (67); it no longer conflicts on the sponsor pages. dot-jobs failed again on Oregon 429s at 9:29 PM. Privacy repo unchanged since Dec 9.

Since the Dec 17 check: desktop merged #51 (chain law pages read the DOT pass restriction fields), opened draft #52 (sponsor top bar and device-mix block, marked preview only), and committed straight to main an About page change that replaces the ads section with a sponsor slot and an affiliate link disclosure. Conflicts are unchanged. dot-jobs passes again.

Since 11:30 AM Dec 18: desktop merged #52 (sponsor top bar and device mix) and #37 (dataset prices), and committed a sponsor page update and a Mountain Visibility privacy section straight to main. Because #37 merged, #19 now conflicts with main on `pricing/index.html`, and #18 and #15 now also conflict on the sponsor pages (section 2). data-health passed.

Main moved again since Dec 14. Desktop merged #41 to #49 (WSDOT pass restrictions and ski area search, dash cam and Audi pages, support goal removed and founder note added, mobile camera-minutes pilot, tire-size winter shopping). Desktop also opened #40 (tap targets) and labeled #10, 12, 13, 14, 15, 16, 18, 21, 36 and 38 `needs-conflict-review` on Dec 16. Section 2 says what conflicts now and how to fix each.

None of the open PRs, and none of the PRs merged Dec 7 to Dec 11, has been checked on a real phone.

## How to work through this (for desktop Claude)

0. Start with "Start here, all repos" and "Website: do these first" at the top. Then, when Leah has time:
1. Walk Leah through section 1 (merge list) and section 3 (questions). Ask the questions one at a time, short, with "My suggestion" where there is one.
2. Fix conflicts as section 2 says, one PR at a time, re-checking the next PR after each merge.
3. Record each answer here or in the PR it belongs to, so Duet and desktop stay in sync.
4. Add what you learn to your lessons learned file (see section 6).

## 1. Merge list

All PRs in both repos target `main`.

### Privacy repo (milecheck/milecheck-privacy)

Re-checked Dec 25: nothing new since #7 and #8 merged Dec 21; the conflicts below are unchanged. Dec 20: #6 (Sentry usage events and anonymous app ID) merged. #5, #2 and #4 now conflict on `index.html`; #3 still merges cleanly. Branch `sentry-usage-events-2026-12-19` is fully on main (suggest deleting). Branch `support-card` is fully on main too.

| Order | PR | What it does | State Dec 17 | Notes |
|---|---|---|---|---|
| close | #2 | Google ad-cookie disclosures, names Mediavine | Conflicts | No ads on the website any more. Replaced by #5. Close without merging. |
| 1 | #5 (draft) | Search snippet, summary box and location line say the website shows no ads | **Conflicts** on `index.html` since #6 (Sentry usage events) merged Dec 20 | The live policy still says the website shows Mediavine ads in two places. Merge first. |
| 2 | #3 | Terms and privacy cover the website, state privacy rights, copyright complaints | Can merge (also after #5) | Lawyer items in section 3. Check it says nothing about website ads. |
| hold | #4 (draft) | Live Traffic, Expo Observe, upgrade-screen errors | Conflicts on `index.html` | Hold until the app build with those features ships, then rebase. |
| hold | branch `turn-by-turn-stadia` (no PR) | One line: Stadia Maps for turn-by-turn directions | Merges cleanly | Desktop pushed it Dec 13 with "hold until the feature ships". Open a PR when turn-by-turn ships. |

### Website repo (milecheck/milecheck.github.io)

| Order | PR | What it does | State Dec 28, 10:40 PM | Notes |
|---|---|---|---|---|
| B0, urgent (Leah's yes) | #282 (draft) | Donner and Echo: trucks-only closures no longer read "Closed"; eastbound hold shown | Can merge | Live pages are wrong until this merges. |
| done | #271 | "Is I-80 open?" and the Donner and Echo Summit pages | Live Dec 28, 10:09 PM | Search Console indexing owed (Leah). |
| B1b (Leah's review) | #269 (draft) | Article: ship your car, rent, Turo or drive, with a calculator | Conflicts with main on `search-index.json` (after #271) | Waits on her review, final price, and whether route, car and company may be named (never in this repo until she says). Rebuild the search index for whichever merges second. |
| B1c (Leah's yes) | #274 (draft) | Mockup: phone road boards (nothing live) | Can merge | Build all nine only on her yes. |
| B1d (Leah's answer) | #276 (draft) + app PR 400 | Store boards run the store's own ads | Conflicts with main on `search-index.json` (after #271) | Merge together. Open question: price and term in the public PR? |
| B1 (Leah's yes) | #122 (draft) | "What highway am I on" and "What mile marker am I at" stop counting views twice; GA4 check flags any second loader | Can merge; all checks pass, 15 tests fail as on main | Their views roughly halve in Analytics after merge; that's the fix. Overlaps #40 (section 2). |
| B2 (Leah's yes) | #123 (draft) | California message signs about another road read "Road sign", not "Closed"; road conditions pages fit the phone again | Can merge; clean with #122 either order; check passed | 390 files (generators re-run). Other states' signs not all checked (see "Do these first" A7). |
| B2b (Leah's picks) | #286 (draft) | Camera map: search box no longer covers buttons, big states load; Roy camera mockups | Can merge; also touches `assets/map-kit.js` like #71 and #11 | Untested on a real iPhone and live feeds; 9 picks in its notes; Roy needs an app repo change too. |
| any time | #245 (Desktop's) | Map test page: camera symbol option A | Can merge | Desktop opened it Dec 27; merge if done. |
| any time | #117 (draft) | Notes only: Google AI Overview named MileCheck on Snoqualmie AWD and chains (Dec 24) | Can merge | Not a page (`published: false`). Search Console steps below in section 4; its suggestions are picks in section 3. |
| hold (picks) | #115 (draft) | Mockup only: ski pages and Ask Roy answer "Should I ski tomorrow?" with Go, Maybe or Skip | Can merge | Picks for Leah (section 3). Build nothing until she picks. |
| any time | #39 (draft) | Oregon and Idaho storm page: notes file and a noindex mockup only | Can merge | Nine picks for Leah (section 3). Merging it doesn't build the page. |
| after phone check | #71 (draft) | Radar ideas A to F (clock time, progress dots, tap to pause, amber tag for old radar, refresh every 5 minutes, one radar switch on the weather page), one commit each | Can merge | Leah: drop any idea you didn't mean (revert its commit), then phone-check a pass page and the weather page before merging. F is untested. |
| hold | #85 (draft, desktop's) | /crash-records/ sales page | Can merge | Its own note says "Do not merge." |
| 1 | #19 | Pricing page: auto-renew, trial turns paid, refunds through Apple or Google | **Conflicts with main** on `pricing/index.html` | Keep main's prices, add #19's wording (section 2). |
| 2 | #11 | Website maps no longer go blank when zoomed in | **Conflicts with main** on `assets/map-kit.js` (new Dec 19, after #65) | Keep #65's radar code and add #11's zoom fix. Merge before #71, or #71 conflicts too. |
| 3 | #40 (desktop's) | 44×44 tap targets and 16px phone text | **Conflicts with main** on 5 pages (`get/`, `get/drawbridges/`, `get/mountains/`, `what-highway-am-i-on/`, `what-mile-marker-am-i-at/`) | New Dec 20. Keep main's pages and re-apply #40's tap target change. |
| 4 | #17 | Footer road-safety line, full legal links, /accessibility/ page | Merged Dec 28 | Done. |
| 5 | #18 | Skip link, visible keyboard focus, readable label contrast | Merged Dec 28, 1:21 PM | Done. |
| 6 | #16 | Site speed: no phone-menu jump, self-hosted map library, AVIF/WebP photos | Merged Dec 28, 10:32 PM | Done. Next: self-host Google Fonts (A9). |
| 7 | #15 | Numbered sources at the bottom of every page that has them | **Conflicts with main** on about 184 pages across the site | Same: re-run `add-numbered-sources.mjs` on main. |
| 8 | #10 | Articles: full moon crashes, king tides | **Conflicts with main** (`search-index.json`, `sitemap.xml`) | Section 2 covers all the articles. |
| 9 | #12 | Article: federal road data rule | **Conflicts with main** (`search-index.json`, `sitemap.xml`) | |
| 10 | #13 | Article: Cascadia earthquake | **Conflicts with main** (`search-index.json`, `sitemap.xml`) | |
| 11 | #21 (draft) | Article: what trucker light flashes mean | **Conflicts with main** (`search-index.json`, `sitemap.xml`) | Forum citation is Leah's call. |
| 12 | #36 (draft) | Article: snow socks instead of chains, state by state | **Conflicts with main** (`blog/index.html`, `search-index.json`) | Picks in section 3. |
| 13 | #38 (draft) | Article: snow blocking your exhaust | **Conflicts with main** (`blog/index.html`, `search-index.json`) | Picks in section 3. |
| close? | #14 | Thanksgiving page fix | Conflicts on `blog/thanksgiving-2026.html` | The holiday has passed. Close it? |
| last | #20 (draft) | This notes file (`published: false`) | Can merge | Merge or close once everything here is handled. |

Merged since Dec 14 (by desktop), nothing to do here: #37, #41 to #49, #51 to #70 except #50 (closed), #72 to #84, #87 to #104 (Dec 20), #105 to #111 (Dec 20 to 21), #118, #116, #113, #112, #120, #121 and #119 (Dec 25, on Leah's yes). #86 closed (folded into #87).

## 2. Conflicts and how to fix them

Duet test-merged every open PR against main, and the pairs that overlap, on Dec 17, and every PR against main again on Dec 18 (same result). Duet didn't refresh any branch this time because the ask was to merge nothing; it can on request.

- **#18 vs main (67 ski pages):** #41 and the Dec 18 ski commits rebuilt every `ski/*/index.html` page (the sponsor pages no longer conflict). #18 adds a skip link and puts `id="main-content"` on the main block. Keep main's pages and re-run #18's `add-skip-link.mjs` on all 283 ski pages. The ski pages are built by `scripts/gen-ski-resort-pages.js`, so add the skip link and `id="main-content"` there too, or the next rebuild drops them.
- **#16 vs main (11 pages):** the scheduled jobs rewrote these since #16 was made. The exact list shifts with each job run.
  - 5 closure pages (`closures/us-101-hoh-river-bridge`, `us-16a-keystone-bridge`, `us-31-southbound-106th-street`, `us-35-la-porte`, `us-62-simon-kenton-bridge-maysville`): keep main's version, then change the Leaflet links from `https://unpkg.com/leaflet@1.9.4/dist/` to `/assets/vendor/leaflet@1.9.4/`, as #16 did elsewhere. #16 also changes `scripts/closures/gen-closure-pages.mjs`, so later closure runs write the self-hosted links themselves.
  - 6 highway pages under `road-conditions/oregon/` and `road-conditions/washington/`: #16 only wrapped the Ask Roy image in `<picture>`. Keep main's version. The pass job rebuilds these every run from `scripts/gen-road-today-pages.mjs`, which #16 doesn't change, so if the `<picture>` wrap is wanted there, add it to that script.
- **#16 photos:** sharp wasn't installed in Duet, so no new AVIF/WebP copies were made there; photos that already had copies use them. The images workflow makes copies for new photos. Check it runs after merge.
- **#16 and PageSpeed:** #16 is the speed PR. After it merges, run PageSpeed Insights on the home page, one pass page, one road conditions page and one article on mobile, and compare with the scores before. Self-hosting Google Fonts is the next speed step.
- **#15 vs main (10 pages):** `passes/snoqualmie/index.html` (from #41), `sponsor/highway-report/index.html` (from #52) and `road-conditions/{california,colorado,idaho,montana,oregon,utah,washington,wyoming}/index.html` (rewritten by the state-status job). Keep main's version and re-run `node scripts/add-numbered-sources.mjs`. The state-status job runs `scripts/bake-state-status.mjs` and not `finish-pages.mjs` (where #15 adds its numbered-sources step), so check whether its next run puts the old "Source:" lines back. If it does, add `add-numbered-sources.mjs` to that job.
- **#15 after #16 (1 page):** `how-to-put-on-tire-chains/index.html`. Keep #16's `<picture>` markup and add #15's `<sup class="cite">` after the last chain figure.
- **Articles #10, #12, #13, #21, #36, #38:** each adds its own card to `blog/index.html` and entries to `sitemap.xml`, `search-index.json`, `data/article-dates.json` and `data/seo-meta.json`. Each conflicts with main on `search-index.json` now, and with each other once one merges. Keep every side's entries (newest card first under "More posts"), then run `node scripts/build-search-index.mjs` and `node scripts/add-mediavine.mjs` (it now strips any ad markup).
- **#15, #17, #18 and the chain law pages:** they merge cleanly after #51, but each edits the `chain-laws/` pages by script through `finish-pages.mjs`, and #51 changed `scripts/gen-chain-law-pages.js`. Whenever the chain law pages are rebuilt from that generator, run `finish-pages.mjs` after it, or the numbered sources, footer and skip link drop off those pages.
- **#14 vs main:** `blog/thanksgiving-2026.html`. Only matters if Leah keeps it.
- **#55 vs #50:** #50 was closed Dec 19, so nothing to do.
- **#55 and the pass page template:** #55 changed the "Use this data in your own software" box on 120 pass and road condition pages. When #15, #16 or #17 re-run scripts on those pages, check the old "MileCheck's API returns them for all 50 states" box doesn't come back from a template.
- **#57 and #15, #17, #18:** those carry older copies of the sponsor pages. Keep main's version, including #57's banner line.
- **#19 vs main (`pricing/index.html`):** #37 merged on Dec 18 with the new dataset prices, edited on the page only. Keep main's prices and add #19's auto-renew, trial and refund wording. #19 also changes `scripts/gen-pricing-page.mjs`, so put #37's prices into that generator too, or the next pricing rebuild puts the old prices back.

- **New Dec 23, #112 vs main (4 gas and EV pages), fixed:** the weekly price job (`gas-prices.yml`, Tuesdays and Wednesdays 7:30 AM Pacific) rewrote `gas-prices/`, `ev-chargers/`, `ev-charging-cost/` and `gas-vs-electric-car/` on Dec 22. Duet merged main into #112, kept main's pages and re-ran `scripts/add-analytics.mjs`, which moved only the tag line; ga4-check and #112's tests pass. If the job runs again before #112 merges, do the same. After #112 merges the job is safe: its generators drop the tag, and `finish-pages.mjs` adds it back after the title.
- **New Dec 25, #122 and #40:** both edit `what-highway-am-i-on/` and `what-mile-marker-am-i-at/`, and #40 already conflicts with main there. Merge #122 first; when redoing #40, keep main's pages (one Google tag each) and re-apply #40's tap target change. 
- **#116 and #15 (#116 merged Dec 25):** #15 edits 4 pass pages and 53 road conditions pages that #116 also touches. Merge #116 first; when redoing #15 on main, re-run its script as above.
- **#113 and #17:** #113 adds its page structure check as the last step of `scripts/finish-pages.mjs`, which #17 also conflicts on. Keep every step from both.
- **New Dec 20, #11 vs main (`assets/map-kit.js`):** #65 changed the radar code in that file. Keep #65's code and add #11's zoom fix. Merge #11 before #71, which also edits that file.
- **New Dec 20, #17 vs main (`scripts/finish-pages.mjs`):** desktop added steps to the finishing script. Keep both sides' steps, then re-run it.
- **New Dec 20, #40 vs main (5 pages):** the app download prompt work changed `get/`, `get/drawbridges/`, `get/mountains/`, `what-highway-am-i-on/` and `what-mile-marker-am-i-at/`. Keep main's pages and re-apply the tap target change.
- **#15 and #16 now touch far more pages:** the sponsor bar (#72) and Highway Report work changed most pages. Don't resolve by hand: start from main, re-run #15's and #16's scripts, and commit the result.
- **After #18 merges:** done. The sponsor bar is still on the I-75 corridor pages (checked Dec 28).

## 3. Every open question and pick (Leah's call)

Build only what she says yes to, as PRs. "My suggestion" is Claude's.

### In open PRs

- **Grapevine and road closures (Dec 25).** A visitor wrote Dec 23 that the site showed the Grapevine closed while it was open. Leah, Dec 25: "I want to find the cause so that we can fix it right now and for going forward." The cause: the road feed read Caltrans's lane number 4 as four lanes closed. Fixed Dec 25: the app's road feed fix (`milecheck-native` PR 369) and #118, #119, #120 and #121 are all merged. Still owed: copy PR 369 into `next-build`, and check the first closure-check runs. A known gap was closed by PR 369: a full closure listed by lane number instead of "All". Draft #123 fixes California message signs wrongly marked "Closed" (Leah's yes needed); other states' sign pages not all checked.
- **#122 double Google tag (draft):** no pick beyond the merge yes.
- **#117 AI Overview win (notes only, draft).** Leah, Dec 24: "The first thing is pretty awesome about our chain rules coming through, because I know we spent some time on that. Ideally, it would have had the VIN lookup thing too, but that's okay." Five "My suggestion" items in its section 5: a plain answer at the top of the VIN page, a VIN page link on the chains-required and chain law pages, the same link in the pass pages' AWD block, question-and-answer markup on the VIN page, and two wording fixes. The VIN page changes and the chain page links are visible changes, so each needs a mockup Leah approves before anything is built.
- **#116 storm pass pages (merged and live Dec 25):** its questions are still open, each with my suggestion: (1) snow depth, 24-hour change, snow water and temperature are hidden on 38 pass pages by the Dec 18 rule that removed count boxes (`.co-stats`); bring them back as one line of text? (2) eight pass pages still say "Driving ... at Thanksgiving" (Lookout, Donner, Grapevine, Eisenhower, Parleys, Siskiyou, Snoqualmie, Vail; text in `data/guide-sections.json`); change to Christmas and New Year? (3) **Mockup pick, not built:** on 25 of 38 pass pages the store buttons come after the map, and Snoqualmie, Stevens, White and Mt Hood offer a mountain app on the first screen. The mockup moves MileCheck's store buttons up top and adds a storm warning strip and the snow line: https://claude.ai/artifact/7TLzqYVkEFMv859uDqVHEX. Build it as a second PR? (4) the homepage says sponsoring costs $1,499 a month, the sponsor page plan says $2,000: which is right? Also in #116: how to see which pages brought store clicks Dec 20 to 23 (Reports, Engagement, Pages and screens, event `store_click`).
- **#112 Google tag after the title (merged and live Dec 25):** two questions still open: (1) ten TV board pages in `boards/` carry the tag, though boards shouldn't, since a screen left on counts as traffic. Take it off? My suggestion: yes. (2) 28 closure and road conditions pages lost the text size button because their scheduled rebuild doesn't add it back. My suggestion: add `add-text-size.mjs` to those two jobs.
- **#114 Highway Report phone mockup (draft).** Leah, Dec 22: "That whole page looks awful." Picks, one at a time: (1) sponsor box: under the state picker (my suggestion) or above the title like today; (2) Support and Ask Roy: a row near the end (my suggestion) or a slim bar along the bottom; (3) email pop-up on report pages: drop it and keep one sign-up box at the end (my suggestion; this reverses her Nov 9 call and may cost some sign-ups) or keep it; (4) which reports: December first in early January, leave older ones (my suggestion), or redo November too. Mockup: https://claude.ai/artifact/MxDkCbiipSp748hQwgnY3K
- **#115 ski day mockup (draft).** Leah, Dec 23: "should I go tomorrow or is there another day that I should go". Build with these picks? My suggestions: the answer goes on the existing `/ski/<slug>/` pages, not new ones; Go, Maybe or Skip; chains required = Maybe; Washington and Oregon areas first (18); Ask Roy asks up to 2 free follow-ups; Roy's row sits in the page. The wind limits (35 and 55 mph gusts) are cautious guesses and should be per mountain. The live forecast fields (wind, gusts) aren't confirmed yet. Mockup: https://claude.ai/artifact/WomM1DqQiCYsqxW5sGB1Db
- **#71 radar ideas A to F (draft).** Built all six from a secondhand "do all"; Leah: keep all six, or which to drop? Then phone-check a pass page and the weather page. F (one radar switch on the weather page) is untested.
- **#85 crash records page (desktop's draft):** marked do not merge; nothing from Duet.
- **#65 faster radar (merged Dec 19).** Leah, Dec 19: "How can we creatively get the weather Doppler to be faster on both mobile and web? There's got to be a way that we can make it like magically seamless." Mockup: https://claude.ai/artifact/Y1AQ3vBkQmQgkDniLt8EHD. Picks: which of ideas A to F to build (see the PR); keep the `/maptest/` radar timing page or remove it after? The Cloudflare Worker has no radar route yet; the site switch is one line and the route proposal is in the PR notes. App side is in the app channel.
- **#68 snow table on phones (merged Dec 19 as option A; phone check Crystal Mountain and Mt Baker on the smallest iPhone).** Leah, Dec 19, on the mountain page 7-day snow forecast: "Can we optimize this for mobile better?" Mockup: https://claude.ai/artifact/X5WPMtrDes3ugRmQoMKCkb. Picks: layout (A, My suggestion; B cards; C frozen first column); shade big days of 6 inches or more; add a 7-day total; short NWS footnote; "Upper" vs "Top" label; "Today" label. Phone check after merge.
- **#55 own data only (merged by desktop Dec 19; its questions still stand).** Leah, Dec 18 7:15 PM: "Mile markers yes but not reselling API feeds", then "Yes on all that". Questions in the PR: (1) turn the feed endpoints off on the API server itself, and when for existing keys; (2) Geotab Add-In: paid, and does it count as selling feeds; (3) corridor boards treated as advertising, agree; (4) bridge lift history removed from sale, keep removed; (5) two mockup images still show feed products; (6) test key "instant" vs "by email"; (7) Canadian coverage, 3 provinces or 10; (8) two /api/errors/ rows; (9) wording picks on /api/plan/, /fleets/, /partners/; (10) old classic home page; (11) dateModified. My suggestions: add "Ask about chain-up areas, pull-offs and grade data" once those files are ready; keep the six feed question articles for now and check GA in a month; close #50.
- **#57 Sponsor this slot (merged Dec 19; desktop set the price and Stripe link in #74). Still open from its questions: shared or one sponsor, what ads to refuse and refunds, fresh audience numbers, banner color; the app's sponsor card still opens the old /sponsor/ address.** Leah, Dec 18 9:49 PM on: "This is a terrible page to go to when you click the sponsor thing... just make it super duper easy. Sometimes too much information is not a good thing.", "don't worry about the corridor boards and stuff right now", "make it like a no-brainer for them to buy", "Put slot but I love this banner location. Might change color later to make it pop but let's see how the blue trust color goes", and keep the analytics. Questions in the PR: (1) price for 30 days; (2) one sponsor at a time (My suggestion) or shared; (3) app card plus website bar (My suggestion) or app only; (4) which pages carry the bar; (5) what ads she'd refuse and refunds; (6) Stripe Payment Link with 3 fields (My suggestion); (7) total downloads; (8) fresh audience numbers; (9) keep the small contact line; (10) banner color. The app's sponsor card still opens /sponsor/; it needs the new link, and My suggestion is the app reads the sponsor's name and link from a small file on the site.
- **#50 API docs:** closed by desktop Dec 19 (feed for sale, against the licensing decision). If the health check should be documented, add only `/v1/health` to #55 once it's confirmed live.
- **#21 trucker light flashes:** keep the forum citation? Slug OK?
- **#14:** close it?
- **#36 snow socks:**
  - Title: keep "Are Snow Socks Legal Instead of Chains? State by State" (My suggestion) or "Are Snow Socks DOT Approved? What Each State Says".
  - Link it from `/chain-laws/` and the CA, CO, WA, OR, UT, MT, NV, ID, WY chain law pages in a small PR after #15 merges? My suggestion: yes.
  - Email ODOT Motor Carrier to ask whether textile devices count as chains, to firm up the Oregon row?
  - A reply in the truckers' Facebook thread linking the post (public post, hers to send; can be drafted)?
  - Desktop checks: Washington State Patrol approved list (which vehicle columns AutoSock is checked for; Duet couldn't open wsp.wa.gov), Colorado's approved product list still has AutoSock, phone check of the table cards.
- **#38 snow-blocked exhaust:**
  - Title: keep "Snow Blocking Your Exhaust: How to Stay Safe If You're Stuck" (My suggestion) or "Can Snow Blocking Your Tailpipe Poison You?".
  - Link it from `/storms/`, `/best-winter-car-emergency-kits/`, `/what-should-i-do-if-i-break-down-on-the-interstate/` and the Oregon and Idaho chain law pages in a small PR after #15? My suggestion: yes. The new winter guide from #41 is another good place for a link.
  - Keep the social post consistent with the five safety points in the PR description.
  - Desktop checks: the ITD source link (swap in the normal address if it redirects), CDC source 11 still loads, phone check.
- **#39 storm page (nine picks, each with My suggestion in the PR):** lasting page at `/storms/oregon-idaho/` (My suggestion) vs dated article; storm link on chain law, road conditions and pass pages only while alerts are active; add Idaho highways (US-12, US-95, SH-55) to the road conditions today pages; social post linking Cabbage Hill, the Oregon chain law page and Lookout Pass; read alerts automatically; no new map; say "warning" and "advisory," not "severe"; say plainly there are no chain codes in Oregon or Idaho; move `/storms/` to the scheduled site job (done by desktop Dec 18: `storms-page.yml`, every 3 hours plus 5 AM and 6 PM Pacific). App claims wait on app PR 254. Check the $800 vs $880 Oregon fine wording before quoting a number.
- **#37 dataset prices:** merged by desktop Dec 18. Check the pricing page on a phone.
- **#52 sponsor top bar:** merged by desktop Dec 18. My suggestion: check the device-mix block on a phone, since sponsors read it first.

### From PRs merged Dec 7 to Dec 11

- **#34 road conditions today:** what "Roy Answers" meant; ODOT chain codes; Washington "No report" stretches; links from the state and corridor pages; which states next (Idaho is the storm thread's suggestion).
- **#29 ads off:** keep the second GA4 property (added for Mediavine's dashboard) or drop it? Put "no ads" back on the app lines? Keep "Advertise with us" on 53 pages?
- **#30 search:** resubmit the sitemap in Google Search Console (Sitemaps, then submit `sitemap.xml` again) so Google recrawls sooner; only Leah can do this. What to do with the 594 low-click pages?
- **#31 support goal:** mostly settled by #44, which removed the goal, countdown and supporter counts. The read-only Stripe Worker for the supporter count is no longer needed unless she brings the goal back. Still open: say "no ads" or "no banner ads" in the support card, given the Amazon gear cards?
- **#32 Live maps fixes:** an outside timer (Cloudflare Worker cron with a GitHub token Leah adds) so the scheduled jobs run on time, since GitHub runs them only about twice a day? Work out missing mileposts from map data? Bump `map-kit.js?v=`?
- **#27 Live maps on phones:** OK that Roy hides while scrolling down? Bring back the length tiles (Little Cottonwood, BC routes)? Shorter "Open" links on narrow phones?
- **#33 Keep exploring:** Mount Rainier box placement on pass pages (#46 to #48 moved it below road details on the pilot pages; use the same everywhere?); Keep exploring on 7 more pass pages; card labels; a script for the 37 hand-placed boxes.
- **#28 tanker article:** keep the two non-government sources? Add a picture of the tank shapes?
- **#25 sponsor page:** let the daily stats job update it automatically? (Its figures still cover Oct 12 to Nov 8; the refresh script only runs on Leah's Mac.)
- **#22 forms:**
  - Newsletter state field vs the privacy policy saying the newsletter collects only the email address: change the policy or drop the field?
  - MailerLite double opt-in is off; turn it on (proof of consent for EU/UK sign-ups)?
  - Where did the 5 chain-guide photos (`assets/guides/chains/`) and the 5 mountain app shots (`images/mountains/shot-*.jpg`) come from? Stock or someone else's photos need a licence and maybe a credit line.
  - `blog/lane-closed-mp142.html` and `android.html` say the app is "used by" truck drivers, DOT crews, EMTs and snowplow drivers. Keep only if she knows users in those jobs.
- **#23 / app:** app PR 205 fixes are in the next build. Should the trip dot stop pulsing while moving, or keep pulsing?

### From PRs desktop merged Dec 14 to 17 (facts, no Duet question)

- **Camera-minutes pilot (#46 to #48):** GA4 events `cam_pilot_page`, `cam_window_start`, `cam_limit_view` and `cam_limit_store` on 4 pages. Decide when to read the results and what number means "roll it out" or "stop". My suggestion: pick both before looking at the data, for example a week of data and a store-click rate from `cam_limit_view` to `cam_limit_store` that beats the site's normal store_click rate.

### Ideas waiting on her pick

- **List page upgrades and "AI look" fixes.** Mockup: https://claude.ai/artifact/YJLJCUcacKbfgVAZW5Fk2T. List pages as three PRs: A live pass status and state chips on /passes/; B tap targets, 7-item phone menu, polish (#40 now covers tap targets); C price next to app buttons. AI-look fixes: A label the dash display image a concept render, B home page pass count vs /passes/, C plainer hub intros, D drawn map icons instead of emoji. Which?
- **AI-look audit for the drawbridges and mountain pages:** Duet made one for the main site only. Run the same audit on the drawbridges and mountain pages? My suggestion: yes, after she picks from the list above, so the same fixes apply.
- **Curated SEO pages** (Duet project file `seo/curated-page-ideas.md`): holiday road travel by state (desktop added Christmas corridor pages Dec 13 and the winter guide in #41, so check what's left), passes roll-up, live chain controls, weekend winter roundup, BC winter highways. Which?
- **Google Preferred Sources link** (plan in `seo/preferred-sources.md`): footer link on every page plus a band on articles. Build it? Also not yet passed to the social media channel for posts.
- **Directory submissions** (drafted in `seo/directory-listings.md`): submit? Needs her yes; she may hand it to her marketing help.
- **Broken-link check:** find the pages behind 404 views and fix the links in one PR?
- **Federal corridor article:** which program (Eastern Transportation Coalition, WZDx, or Corridors of the Future)?
- **Team section:** roles, photos, and whether each person agreed to be listed. Build nothing until she confirms. This repo is public, so don't write anyone's name here.
- **Report link:** the 50 state mile marker articles linking November's report rather than October's as "last month" (the live site already shows November; check whether anything is left).

### Compliance (Duet project file `compliance/milecheck-website-gaps.md`)

- **Leah:** postal address for the newsletter (required in every issue); consent settings for EU/UK visitors and Google Consent Mode before GA loads. The pilot's new GA4 events make the consent question more pressing.
- **Lawyer:** terms sections on website, sponsors and copyright complaints (privacy #3); state privacy rights wording and the 45-day promise; sponsor and store-board terms and refund policy (none today); "we never sell your data" wording on 12 pages; whether GA needs consent first for EU/UK; Google Fonts loading before consent; privacy policy not naming Cloudflare Web Analytics, MailerLite or the map code CDNs; Do Not Track wording; retention wording that differs across forms. The About page got an affiliate link disclosure on Dec 18. If the Amazon links added in #41 and #49 are affiliate links, the pages that show them may need a short disclosure line too, not only About.
- City camera pages say the app is a paid subscription though the mile marker is free (fix in the page generator after #16).
- **Compliance checklist for the drawbridges and mountain pages:** made for the main site only. Run it on those pages too?

### Analytics

- **GA store_click:** Duet asked Leah Dec 10 for a screenshot of store_click for the last 7 days (she worried clicks had stopped). Still waiting.

## 4. Checks owed

- **Phone checks for Dec 25's merges:** Stevens, Crystal Mountain, Lookout and Echo Summit pass pages (#116), the November Highway Report by-state page (#113), the Grapevine page (#118). Duet's earlier check of the pass answers against the state sites matched on Dec 25 (Idaho's site blocked Duet's browser, so Lookout was checked against Montana only), but none was seen on a phone.
- **Analytics "(not set)" for #112:** from Dec 27, steps in #112.
- **Search Console, for #117 (Leah or Desktop):** URL Inspection for `https://milecheckapp.com/is-my-car-all-wheel-drive/`; if it says "URL is not on Google", press Request indexing. Same for `https://milecheckapp.com/chains-required-snoqualmie-pass/`. Then Performance > Search results > Pages: which Snoqualmie page got impressions on Dec 24.

- **Phone checks** on merged pages: Snoqualmie Pass and `/closures/` first, then PR 22 forms, PR 23 tap targets and motion, PRs 27, 32, 33 and 34 (Live maps, Keep exploring, road conditions today), PR 35 pass answer.
- **9 stale closure pages still live.** The `/closures/` list is fine, but these pages are still live at their own addresses, marked "Status unconfirmed", last checked Oct 1 to Dec 5: `i-70-topeka`, `il-9-mississippi-river-bridge-niota`, `sr-116-chimacum`, `us-421-greensburg`, `us-50-slide-repair-mile-47`, `us-52-metamora-brookville`, `us-6-andover-bridge`, `us-60-magdalena-bridge-damage`, `us-62-st-francis-river-bridge`. The other 5 closure pages were checked Dec 17. Ask Leah: keep them as "unconfirmed", mark them ended, or remove them with redirects? My suggestion: once a closure's end date has passed and the state feed no longer lists it, mark it "Ended" with the date and noindex it, in the closure generator, rather than deleting.
- **data-health job passed on Dec 18 (second run).** The state feeds recovered (New Mexico and Mississippi are back; only Iowa alerts low, a warning). Its first Dec 18 run failed only because its live "no ad script" check couldn't load `mountains/baker/sunset-glow/`; the second run passed, so that was a one-off. From Dec 14 to Dec 17 all 8 runs failed on New Mexico and Mississippi feeds at 0 and low alert counts.
- **dot-jobs keeps failing on Oregon.** It failed 5 of 6 runs Dec 14 to 17, passed twice on Dec 18 morning, and failed again Dec 18 at 2:13 PM and 9:29 PM Pacific for the same reason: Oregon's jobs site answered "429 too many requests", so it kept the last good rows and failed on purpose. My suggestion: slow the Oregon requests and treat a 429 as a warning, not a failure.
- **state-status failed once (Dec 18, 12:07 PM Pacific):** the runner couldn't reach github.com to push. A GitHub network blip, not a data problem; check the next run passes.
- **Pass job:** passing. Spot-check one pass page's answer is current.
- **`/storms/`** was refreshed Dec 18 and now has its own scheduled job (added Dec 18 evening). It hadn't run on schedule yet at 10:20 PM; check its first runs pass.
- **New ski pages:** about 220 resort pages added Dec 18. Phone-check a few, and check the sitemap and search index list them.

- **GoFundMe profile (Leah's account setting, not code).** Leah, Dec 18 10:18 PM: "I thought I had asked my Claude desktop to make my profile not private, and now it's still private, so add that to the PRs to like make sure we do that. GoFundMe is a way that I'm going to get, revenue money in, so we should take it seriously." To do: set her GoFundMe profile to public in GoFundMe's settings, then confirm it while signed out (private window).
  - Found on Dec 18: the website repo had no link to GoFundMe on main or any branch. #60 merged Dec 19 and the dash page now carries the GoFundMe address, so its GoFundMe section shows. Still to do: make the profile public and check the link works while signed out; check the dash page's donation wording says servers and keeping the site free, never tax-deductible. The only mention in the milecheck GitHub org is a doc in `milecheck-ai-handoff` (`docs/ai-roles-2026-12-17.md`), not the site. The app wasn't checked from here.
  - Leah, Dec 18 11:58 PM: "it's good that we don't charge anyone online, and the website's completely free, because it's like donations go to the website, like server costs, because basically we aren't reselling the DOT data, we're providing it for free." So: (1) the fundraiser page and any site wording about donations say they cover server costs and keep the site free; (2) never call donations tax-deductible anywhere, since MileCheck LLC isn't a charity; (3) the lawyer reviews that wording together with the API terms (#55).
  - My suggestion (pushback): MileCheck does charge some people online. The app has a paid subscription, #55 keeps the mile marker API and file license for sale, and #57 adds a paid sponsor slot through Stripe. So say "free for drivers" or "the website is free to use", not "we don't charge anyone", or the fundraiser wording won't match the pricing and sponsor pages.
  - My suggestions (Leah decides): add a GoFundMe link where readers already chip in (the support card and the About page), once the profile is public, and check the app's link if it has one; make sure the fundraiser page says plainly what the money pays for; check GoFundMe's inbox regularly, since donor messages land there, and ignore scam patterns such as vague offers for "your organization", asks to move off GoFundMe, or asks for payment details.

## 5. Branches with commits not on main and no PR

- `api-docs-2026-11-25`: now draft PR #50.
- Already on main or replaced; Duet suggests deleting these branches (Leah's call, nothing is lost): `claude/ad-wording-only` (old ad-review wording; ads are off), `mv-adams-2026-11-11`, `mv-photo2-2026-11-11`, `mv-seo-2026-11-11`, `mv-xlinks-2026-11-11`, `new-pages-2026-11-11` (its corridor pages are on main), `storms-page-2026-10-30` (its `/storms/` page is on main).
- `claude/report-fix-shots` (7 screenshots for #113) and `claude/pr110-shots` (12 screenshots for #110): both PRs are merged and the branches hold only `pr-shots/` pictures. Deleting them loses nothing on the site, but the pictures in #113's and #110's descriptions stop showing. Leah's call; Duet didn't delete them.
- Privacy: `turn-by-turn-stadia` (hold, see section 1).

## 6. For desktop Claude

- **How Leah wants design and feature work done.** Her words, Dec 11: "I want Claude to start, like, when designing, like, pushing back on me a little bit... or just having its own suggestions". For every design or feature: bring your own ideas, push back where usability would suffer (for example move a setting, add a drop-down or collapse, or propose a feature), and label those ideas "My suggestion" in mockups. She still approves before anything is built. Add this to the lessons learned file and the project's CLAUDE.md so every session follows it.
- **Lessons learned:** add any lessons from working through these PRs, conflicts and decisions to your lessons learned file. Two already:
  - Job-generated pages (closures, road conditions, pass pages) change on every scheduled run, so a PR that edits them by hand conflicts within a day. Change the generator and re-run it instead of editing the pages.
  - Big site-wide PRs (#15, #17, #18) go stale fast as other work lands. Merge them soon after review, or re-run their scripts on main instead of resolving conflicts by hand.
- When Leah answers anything in section 3, note her answer here or in the PR you open for it, so Duet and desktop stay in sync.

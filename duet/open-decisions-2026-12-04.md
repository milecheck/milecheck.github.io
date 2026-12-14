---
published: false
---

# Website: everything open from Duet (updated Dec 14, 2026)

For Leah's desktop Claude. This file holds every open website PR, question, pick and check from the Duet chat, so nothing lives only in Duet. Nothing here is built unless it says so. Leah merges; Duet never merges or deploys.

Checked on GitHub on Dec 14, 2026 at about 7:15 AM Pacific. Every branch is pushed. Main has moved a lot since Dec 11 (Christmas corridor pages, drawbridges SEO, the mile-marker QR, and the scheduled jobs), so some PRs that merged cleanly on Dec 11 conflict again. Section 2 says which and how to fix each.

None of the open PRs, and none of the PRs merged Dec 7 to Dec 11, has been checked on a real phone.

## How to work through this (for desktop Claude)

1. Walk Leah through section 1 (merge list) and section 3 (questions). Ask the questions one at a time, short, with "My suggestion" where there is one.
2. Fix conflicts as section 2 says, one PR at a time, re-checking the next PR after each merge.
3. Record each answer here or in the PR it belongs to, so Duet and desktop stay in sync.
4. Add what you learn to your lessons learned file (see section 6).

## 1. Merge list

### Privacy repo (milecheck/milecheck-privacy)

| Order | PR | What it does | State Dec 14 | Notes |
|---|---|---|---|---|
| close | #2 | Google ad-cookie disclosures, names Mediavine | Conflicts | No ads on the website any more. Replaced by #5. Close without merging. |
| 1 | #5 (draft) | Search snippet, summary box and location line say the website shows no ads | Can merge | The live policy still says the website shows Mediavine ads in two places. Merge first. |
| 2 | #3 | Terms and privacy cover the website, state privacy rights, copyright complaints | Can merge (also after #5) | Lawyer items in section 3. Check it says nothing about website ads. |
| hold | #4 (draft) | Live Traffic, Expo Observe, upgrade-screen errors | Conflicts on `index.html` | Hold until the app build with those features ships, then rebase. |
| hold | branch `turn-by-turn-stadia` (no PR) | One line: Stadia Maps for turn-by-turn directions | Merges cleanly today | Desktop pushed it Dec 13 with "hold until the feature ships". Open a PR when turn-by-turn ships. |

### Website repo (milecheck/milecheck.github.io)

| Order | PR | What it does | State Dec 14 | Notes |
|---|---|---|---|---|
| any time | #39 (draft) | Oregon and Idaho storm page: notes file and a noindex mockup only | Can merge | Two new files, no overlap. Nine picks for Leah in it (section 3). Merging it doesn't build the page. |
| 1 | #19 | Pricing page: auto-renew, trial turns paid, refunds through Apple or Google | Can merge | Small. |
| 2 | #11 | Website maps no longer go blank when zoomed in | Can merge | Not tested live. |
| 3 | #17 | Footer road-safety line, full legal links, /accessibility/ page | Can merge | About 1,600 files. Check on a phone that the footer doesn't show links twice. |
| 4 | #18 | Skip link, visible keyboard focus, readable label contrast | Can merge | About 1,660 files. |
| 5 | #16 | Site speed: no phone-menu jump, self-hosted map library, AVIF/WebP photos | **Conflicts with main** on 14 pages | See section 2. Right after it merges: self-host Google Fonts (lawyer item from #22, also faster). |
| 6 | #15 | Numbered sources at the bottom of every page that has them | **Conflicts with main** on 8 pages, and on 1 more page after #16 | See section 2. |
| 7 | #10 | Articles: full moon crashes, king tides | **Conflicts with main** (`search-index.json`) | See section 2 for all the articles. |
| 8 | #12 | Article: federal road data rule | **Conflicts with main** (`search-index.json`) | |
| 9 | #13 | Article: Cascadia earthquake | **Conflicts with main** (`search-index.json`) | |
| 10 | #21 (draft) | Article: what trucker light flashes mean | **Conflicts with main** (`search-index.json`) | Forum citation is Leah's call (section 3). |
| 11 | #36 (draft) | Article: are snow socks legal instead of chains, state by state | **Conflicts with main** (`blog/index.html`, `search-index.json`) | Picks and checks in section 3. |
| 12 | #38 (draft) | Article: snow blocking your exhaust | Can merge today | Conflicts once any article above merges. Merge last of the articles. |
| hold | #37 (draft) | Milepost dataset prices | Can merge today | Desktop's PR. Waits for Leah to say "push pricing". Conflicts with #19 on `pricing/index.html` (section 2). |
| close? | #14 | Thanksgiving page fix | Conflicts | The holiday has passed. Ask Leah whether to close it. |
| last | #20 (draft) | This notes file (`published: false`) | Can merge | Merge or close once everything here is handled. |

Merged since Dec 11, nothing to do: #35 (pass job blank line, Dec 11).

## 2. Conflicts and how to fix them

Duet test-merged every pair of open PRs on Dec 14. Duet can also refresh any branch on request; it didn't this time because the ask was to merge nothing.

- **#16 vs main (14 pages):** the scheduled jobs rewrote these since #16 was made.
  - 5 closure pages (`closures/us-101-hoh-river-bridge`, `us-16a-keystone-bridge`, `us-31-southbound-106th-street`, `us-35-la-porte`, `us-62-simon-kenton-bridge-maysville`): keep main's version, then change the Leaflet links from `https://unpkg.com/leaflet@1.9.4/dist/` to `/assets/vendor/leaflet@1.9.4/`, as #16 did elsewhere. #16 also changes `scripts/closures/gen-closure-pages.mjs`, so later closure runs write the self-hosted links themselves.
  - 9 highway pages under `road-conditions/oregon/` and `road-conditions/washington/`: #16 only wrapped the Ask Roy image in `<picture>`. Keep main's version. The pass job rebuilds these every run from `scripts/gen-road-today-pages.mjs`, which #16 doesn't change, so if the `<picture>` wrap is wanted there, add it to that script.
- **#16 photos:** sharp wasn't installed in Duet, so no new AVIF/WebP copies were made there; photos that already had copies use them. The new images workflow makes copies for new photos. Check it runs after merge.
- **#15 vs main (8 pages):** `road-conditions/{california,colorado,idaho,montana,oregon,utah,washington,wyoming}/index.html`, rewritten by the state-status job. Keep main's version and re-run `node scripts/add-numbered-sources.mjs`. The state-status job runs `scripts/bake-state-status.mjs` and not `finish-pages.mjs` (where #15 adds its numbered-sources step), so check whether its next run puts the old "Source:" lines back. If it does, add `add-numbered-sources.mjs` to that job.
- **#15 after #16 (1 page):** `how-to-put-on-tire-chains/index.html`. Keep #16's `<picture>` markup and add #15's `<sup class="cite">` after the last chain figure.
- **Articles #10, #12, #13, #21, #36, #38:** each adds its own card to `blog/index.html` and entries to `sitemap.xml`, `search-index.json`, `data/article-dates.json` and `data/seo-meta.json`. Each conflicts with main on `search-index.json` now, and with each other once one merges. Keep every side's entries (newest card first under "More posts"), then run `node scripts/build-search-index.mjs` and `node scripts/add-mediavine.mjs` (it now strips any ad markup).
- **#37 after #19:** both change `pricing/index.html`. #19 also changes `scripts/gen-pricing-page.mjs`; #37 edits the page only. Put #37's prices in the generator too, or the next pricing rebuild undoes them.

## 3. Every open question and pick (Leah's call)

Build only what she says yes to, as PRs. "My suggestion" is Claude's.

### In open PRs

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
  - Link it from `/storms/`, `/best-winter-car-emergency-kits/`, `/what-should-i-do-if-i-break-down-on-the-interstate/` and the Oregon and Idaho chain law pages in a small PR after #15? My suggestion: yes.
  - Keep the social post consistent with the five safety points in the PR description.
  - Desktop checks: the ITD source link (swap in the normal address if it redirects), CDC source 11 still loads, phone check.
- **#39 storm page (nine picks, each with My suggestion in the PR):** lasting page at `/storms/oregon-idaho/` vs dated article; storm link on chain law, road conditions and pass pages only while alerts are active; add Idaho highways (US-12, US-95, SH-55) to the road conditions today pages; social post linking Cabbage Hill, the Oregon chain law page and Lookout Pass; read alerts automatically; no new map; say "warning" and "advisory," not "severe"; say plainly there are no chain codes in Oregon or Idaho; move `/storms/` (last refreshed Nov 9, runs only on Leah's Mac) to the scheduled site job. App claims wait on app PR 254. Check the $800 vs $880 Oregon fine wording before quoting a number.
- **#37 dataset prices:** waits for "push pricing".

### From PRs merged Dec 7 to Dec 11

- **#34 road conditions today:** what "Roy Answers" meant; ODOT chain codes; Washington "No report" stretches; links from the state and corridor pages; which states next (Idaho is the storm thread's suggestion).
- **#29 ads off:** keep the second GA4 property (added for Mediavine's dashboard) or drop it? Put "no ads" back on the app lines? Keep "Advertise with us" on 53 pages?
- **#30 search:** resubmit the sitemap in Search Console so Google recrawls sooner. What to do with the 594 low-click pages?
- **#31 support goal:** set up the Cloudflare Worker with a read-only Stripe key so the supporter count shows (steps in `workers/support-progress/README.md`). Is 5 drivers the right point to show the count, and 20 to switch to dollars? "No ads" or "no banner ads", given the Amazon gear cards?
- **#32 Live maps fixes:** an outside timer (Cloudflare Worker cron with a GitHub token Leah adds) so the scheduled jobs run on time, since GitHub runs them only about twice a day? Work out missing mileposts from map data? Bump `map-kit.js?v=`?
- **#27 Live maps on phones:** OK that Roy hides while scrolling down? Bring back the length tiles (Little Cottonwood, BC routes)? Shorter "Open" links on narrow phones?
- **#33 Keep exploring:** Mount Rainier box placement on pass pages; Keep exploring on 7 more pass pages; card labels; a script for the 37 hand-placed boxes.
- **#28 tanker article:** keep the two non-government sources? Add a picture of the tank shapes?
- **#25 sponsor page:** let the daily stats job update it automatically? (Its figures still cover Oct 12 to Nov 8; the refresh script only runs on Leah's Mac.)
- **#22 forms:**
  - Newsletter state field vs the privacy policy saying the newsletter collects only the email address: change the policy or drop the field?
  - MailerLite double opt-in is off; turn it on (proof of consent for EU/UK sign-ups)?
  - Where did the 5 chain-guide photos (`assets/guides/chains/`) and the 5 mountain app shots (`images/mountains/shot-*.jpg`) come from? Stock or someone else's photos need a licence and maybe a credit line.
  - `blog/lane-closed-mp142.html` and `android.html` say the app is "used by" truck drivers, DOT crews, EMTs and snowplow drivers. Keep only if she knows users in those jobs.
- **#23 / app:** app PR 205 fixes are in the next build. Should the trip dot stop pulsing while moving, or keep pulsing?

### Ideas waiting on her pick

- **List page upgrades and "AI look" fixes.** Mockup: https://claude.ai/artifact/YJLJCUcacKbfgVAZW5Fk2T. List pages as three PRs: A live pass status and state chips on /passes/; B tap targets, 7-item phone menu, polish; C price next to app buttons. AI-look fixes: A label the dash display image a concept render, B home page pass count vs /passes/, C plainer hub intros, D drawn map icons instead of emoji. Which?
- **SEO page ideas** (Duet project file `seo/curated-page-ideas.md`): holiday road travel by state (Desktop added Christmas corridor pages Dec 13, so check what's left), passes roll-up, live chain controls, weekend winter roundup, BC winter highways. Which?
- **Google Preferred Sources link** (plan in `seo/preferred-sources.md`): footer link on every page plus a band on articles. Build it?
- **Directory submissions** (drafted in `seo/directory-listings.md`): submit? Needs her yes; she may hand it to her marketing help.
- **Broken-link check:** find the pages behind 404 views and fix the links in one PR?
- **Federal corridor article:** which program (Eastern Transportation Coalition, WZDx, or Corridors of the Future)?
- **Team section:** roles, photos, and whether each person agreed to be listed. Build nothing until she confirms. This repo is public, so don't write anyone's name here.
- **Report link:** the 50 state mile marker articles linking November's report rather than October's as "last month" (the live site already shows November; check whether anything is left).

### Compliance (Duet project file `compliance/milecheck-website-gaps.md`)

- **Leah:** postal address for the newsletter (required in every issue); consent settings for EU/UK visitors and Google Consent Mode before GA loads.
- **Lawyer:** terms sections on website, sponsors and copyright complaints (privacy #3); state privacy rights wording and the 45-day promise; sponsor and store-board terms and refund policy (none today); "we never sell your data" wording on 12 pages; whether GA needs consent first for EU/UK; Google Fonts loading before consent; privacy policy not naming Cloudflare Web Analytics, MailerLite or the map code CDNs; Do Not Track wording; retention wording that differs across forms.
- City camera pages say the app is a paid subscription though the mile marker is free (fix in the page generator after #16).

### Analytics

- **GA store_click:** Duet asked Leah Dec 10 for a screenshot of store_click for the last 7 days (she worried clicks had stopped). Still waiting.

## 4. Checks owed

- **Phone checks** on merged pages: Snoqualmie Pass and `/closures/` first, then PR 22 forms, PR 23 tap targets and motion, PRs 27, 32, 33 and 34 (Live maps, Keep exploring, road conditions today), PR 35 pass answer.
- **Closures job:** it runs (last check Dec 13). The `/closures/` list now shows only the two long closures, so the October closures are off the list. But 9 old closure pages are still live at their own addresses, marked "Status unconfirmed" with "Last checked" dates from Oct 1 to Dec 5 and end dates in October or November (for example `closures/i-70-topeka/`, `us-421-greensburg/`, `us-50-slide-repair-mile-47/`, `us-60-magdalena-bridge-damage/`, `us-6-andover-bridge/`, `us-52-metamora-brookville/`, `sr-116-chimacum/`). Ask Leah: keep them as "unconfirmed", mark them ended, or remove them with redirects? My suggestion: once a closure's end date has passed and the state feed no longer lists it, mark it "Ended" with the date and noindex it, rather than deleting.
- **data-health job is failing.** 9 of its last 10 runs failed (since Dec 12). Latest (Dec 14): Nebraska alerts returned exactly 100 two days running (looks like a page cap), Texas cameras about 35% below the 7-day median, West Virginia cameras about 74% below. Warnings for Florida and New York. The site still serves, but find out whether these are feed changes or bugs. dot-jobs also failed twice (Dec 11, Dec 13) and has passed since.
- **Pass job:** the first real scheduled runs after #33 and #34 succeeded (pass-status passes). Spot-check one pass page's answer is current.
- **`/storms/`** says "updated Nov 9". See #39 pick 9.

## 5. Branches with commits not on main and no PR

- Website: `api-docs-2026-11-25` (Nov 25 API docs: subscribe and health endpoints), `claude/ad-wording-only` (old ad-review wording, likely replaced by the ads-off work; delete?), `new-pages-2026-11-11` (draft corridor pages for I-205, I-76, I-17, I-85, I-84, I-26, waiting on Leah's copy OK), `storms-page-2026-10-30` (9 commits from Oct 30 incl. the first `/storms/` page; check what's already on main).
- Privacy: `turn-by-turn-stadia` (hold, see section 1).

Ask Leah whether each is still wanted.

## 6. For desktop Claude

- **How Leah wants design and feature work done.** Her words, Dec 11: "I want Claude to start, like, when designing, like, pushing back on me a little bit... or just having its own suggestions". For every design or feature: bring your own ideas, push back where usability would suffer (for example move a setting, add a drop-down or collapse, or propose a feature), and label those ideas "My suggestion" in mockups. She still approves before anything is built. Add this to the lessons learned file and the project's CLAUDE.md so every session follows it.
- **Lessons learned:** add any lessons from working through these PRs, conflicts and decisions to your lessons learned file. One already: job-generated pages (closures, road conditions, pass pages) change on every scheduled run, so a PR that edits them by hand conflicts within a day. Change the generator and re-run it instead of editing the pages.
- When Leah answers anything in section 3, note her answer here or in the PR you open for it, so Duet and desktop stay in sync.

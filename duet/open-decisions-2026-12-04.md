---
published: false
---

# Website: open PRs and open decisions from Duet (updated Dec 11, 2026)

For Leah's desktop Claude. This file carries everything about the website that is only in the Duet chat. Nothing here is built unless it says so. Leah merges; Duet never merges or deploys.

PR states below were checked on GitHub on Dec 11, 2026 at about 3:15 PM Pacific, after Duet brought #10, #12, #13, #15, #16, #17, #18 and #21 up to date with main (first written Dec 4). "Conflicts" means GitHub says the PR can't merge into its main branch as it stands.

None of these PRs has been checked on a real phone.

## What changed since Dec 10

- Merged early Dec 11 (Pacific): website #29 (ads off), #30 (393 pages back in search), #31 (support goal), #32 (Live maps fixes), #25 (sponsor dates), #27 (Live maps on phones), #33 (Keep exploring at the end), #34 (Oregon and Washington road conditions today), #28 (tanker article). #26 closed.
- Desktop then put the Nov 27 sections and translations back in search (sitemap 925 to 1,465 URLs), so the PR #30 question about those pages is answered.
- Still open on the privacy repo: #2 (close it), #5 (still needed: the live policy still mentions Mediavine twice), #3, #4.
- Every open website PR except #11, #19 and new #35 (pass job blank-line fix) conflicted with main. Duet merged main into #16, #17, #18, #15, #10, #12, #13 and #21 on Dec 11 (a merge commit on each branch, no history rewritten), and GitHub now says each one can merge. Only #14 still conflicts.
- #21's forum citation was left as it is; that's still Leah's call.

## 1. Open PRs, in suggested merge order

Each PR below merges cleanly into today's main, but some overlap each other. Duet tried merging them one after another in this order: everything through #18 merges without a conflict. Then:

- **#15 after #16:** one file conflicts, `how-to-put-on-tire-chains/index.html` (#16 wraps the chain photos in `<picture>`, #15 adds source numbers to the same lines). Keep #16's `<picture>` markup and add #15's `<sup class="cite">` after the last figure.
- **#12, #13, #21 after #10:** each conflicts on `blog/index.html`, `sitemap.xml`, `search-index.json` and sometimes `data/seo-meta.json`, because every article adds its own entry to those files. Keep both sides' entries, then re-run `node scripts/build-search-index.mjs`.

After each merge, re-check the next PR for conflicts before merging it. Duet can also refresh the next branch after each merge. Where a page lost or regained the Mediavine tag, re-run `node scripts/add-mediavine.mjs` (it now strips ad markup).

| Order | PR | What it does | State Dec 11 | Notes |
|---|---|---|---|---|
| close | milecheck-privacy #2 | Google ad-cookie disclosures, names Mediavine | Conflicts | No ads. Replaced by privacy #5. Close without merging. |
| 1 | milecheck-privacy #5 (draft) | Search snippet, summary box and location line say the website shows no ads | Can merge | The live policy still says the website shows ads from Mediavine in two places. Merge first. |
| 2 | milecheck-privacy #3 | Terms and privacy cover the website, state privacy rights, copyright complaints | Can merge | Check it says nothing about ads on the website before merging. Lawyer items in section 2. |
| hold | milecheck-privacy #4 | Policy text for app Live Traffic, Expo Observe, upgrade-screen errors | Conflicts | Don't merge until the app build with those features ships. Rebase then. |
| 3 | website #35 | Pass job stops adding a blank line above the pass answer on every run | Can merge | One script (`scripts/bake-pass-status.mjs`); nothing else open touches it. Merge early: it stops the pass pages changing on every run, which makes the other rebases smaller. |
| 4 | website #19 | Pricing page: auto-renew, trial turns paid, refunds through Apple or Google | Can merge | Small. |
| 5 | website #11 | Website maps no longer go blank when zoomed in | Can merge | Touches `assets/map-kit.js`, which merged #32 also changed; GitHub still says it merges cleanly. Not tested live. |
| 6 | website #16 | Site speed: no phone-menu jump, self-hosted map library, AVIF/WebP images | Can merge (updated Dec 11) | About 890 files. Main merged in: unpkg map links changed to the self-hosted copy on 80 more pages, and photos with AVIF/WebP copies wrapped in `<picture>` on 182 pages (sharp wasn't installed in Duet, so no new image copies were made; the images job does that for new photos). Right after it merges: self-host Google Fonts (lawyer item from #22, also faster). |
| 7 | website #17 | Footer road-safety line, full legal links, /accessibility/ page | Can merge (updated Dec 11) | About 1,600 files, mostly the footer line. Footer re-run on main's pages (73 more got it); `about/` and `contact/` had the GA4 tag twice after the merge, fixed. Check on a phone that the footer doesn't show links twice. |
| 8 | website #18 | Skip link, visible keyboard focus, readable label contrast | Can merge (updated Dec 11) | About 1,660 files. Skip link re-run on main's pages (264 got it). Overlaps merged #23 (tap targets, motion); #23's changes kept. |
| 9 | website #15 | Numbered sources at the bottom of every page that has them (about 180 pages) | Can merge (updated Dec 11) | Numbers re-run on main's pages (now 185 files). Conflicts on one page after #16 merges (see above). On some pages the number sits on a heading; check on a phone. |
| 10 | website #10, #12, #13, #21 | Articles: full moon and king tides (#10), federal road data rule (#12), Cascadia earthquake (#13), trucker light flashes (#21, draft) | All can merge (updated Dec 11) | Each adds a card to `blog/index.html` and lines to `sitemap.xml`, `search-index.json` and the data files. Each was brought up to date with main separately, so after the first one merges the others conflict on those files (see above). Questions in #21: keep the forum citation? slug OK? |
| close? | website #14 | Thanksgiving page fix | Conflicts | The holiday has passed. Ask Leah whether to close it. |

Merged, nothing to do: website #1 (Nov 23); #22, #23, #24 (Dec 7); #25, #27 to #34 (Dec 11).

Older branches with commits not on main and no PR (not from Duet's website channel): `api-docs-2026-11-25`, `claude/ad-wording-only` (likely replaced), `new-pages-2026-11-11` (draft corridor pages, waiting on Leah's copy OK), `storms-page-2026-10-30`. Check whether each is still wanted.

## Picks still owed from Leah in PRs merged Dec 11

These PRs are merged, but each asked her something in its description and no answer is recorded on GitHub. Ask her, and make a small follow-up PR for any change.

- **#29 ads off:** keep the second GA4 property (added for Mediavine's dashboard) or drop it? Put "no ads" back on the app lines? Keep "Advertise with us" on 53 pages?
- **#30 search:** resubmit the sitemap in Search Console (now 1,465 URLs) so Google recrawls sooner.
- **#31 support goal:** set up the Cloudflare Worker with a read-only Stripe key so the supporter count shows (steps in `workers/support-progress/README.md`). Is 5 drivers the right point to show the count, and 20 to switch to dollars? "No ads" or "no banner ads", given the Amazon gear cards?
- **#32 Live maps fixes:** an outside timer (Cloudflare Worker cron with a GitHub token she adds) so pass summaries and closures refresh on time, since GitHub runs the schedule only about twice a day? Work out missing mileposts from map data? Bump `map-kit.js?v=`?
- **#27 Live maps on phones:** OK that Roy hides while scrolling down? Bring back the length tiles (Little Cottonwood, BC routes)? Shorter "Open" links on narrow phones?
- **#33 Keep exploring:** Mount Rainier box placement on pass pages; Keep exploring on 7 more pass pages; card labels; a script for the 37 hand-placed boxes.
- **#34 road conditions today:** what "Roy Answers" meant; link these pages from the state and corridor pages now that #32 and #33 are in; which states next. First real check is the first `pass-status` run after merge.
- **#28 tanker article:** keep the two non-government sources? Add a picture of the tank shapes?
- **#25 sponsor page:** should the 28-day stats job also refresh it?

## 2. Open decisions (Leah's call)

Ask Leah each of these. Build only what she says yes to, as PRs.

1. **Ads: settled.** No ad networks at all. The open ad questions are under #29 above.
2. **Design and feature work: how Claude should work** (see section 3).
3. **PR 22 follow-ups** (PR 22 is merged; these are its open questions):
   - Newsletter state field: the sign-up form asks for a state, but the privacy policy says the newsletter collects only the email address. Change the policy to "email and, if you pick one, your state", or drop the field?
   - MailerLite double opt-in is off on the live newsletter form. Turning it on gives proof of consent for EU/UK sign-ups. Her call in MailerLite.
   - Where did the 5 chain-guide photos (`assets/guides/chains/`) and the 5 mountain app shots (`images/mountains/shot-*.jpg`) come from? Stock or someone else's photos need a licence and maybe a credit line.
   - `blog/lane-closed-mp142.html` and `android.html` say the app is "used by" truck drivers, DOT crews, EMTs and snowplow drivers. Keep only if she knows users in those jobs.
4. **Close website #14** (Thanksgiving page)?
5. **Team section.** Roles, photos and each person's OK are still pending in Duet. Build nothing until Leah confirms those.
6. **Holiday road travel page and other curated pages.** Christmas and New Year's road travel by state, reusing the Thanksgiving build, at an evergreen URL like /holiday-travel/. Best live by about Dec 12 to have a chance to rank. Other ideas (passes roll-up, live chain controls, weekend winter roundup, BC winter highways) are in the Duet project file `seo/curated-page-ideas.md`. Which to build?
7. **Google Preferred Sources link.** One-file change in `assets/site-nav.js`: a footer link on every page plus a small band on article pages. Plan in the Duet project file `seo/preferred-sources.md`. Build it?
8. **Directory submissions.** Free listings are drafted in the Duet project file `seo/directory-listings.md`. Submitting needs her yes, and she may hand it to her marketing help.
9. **List page upgrades and "AI look" fixes.** Mockup: https://claude.ai/artifact/YJLJCUcacKbfgVAZW5Fk2T. List pages as three PRs: A live pass status and state chips on /passes/; B tap targets, 7-item phone menu, polish (merged #23 may already cover some of the tap targets); C price next to app buttons. AI-look fixes: A label the dash display image a concept render, B home page pass count vs /passes/, C plainer hub intros, D drawn map icons instead of emoji. Which?
10. **Compliance items that are Leah's or a lawyer's** (Duet project file `compliance/milecheck-website-gaps.md` and PR 22's notes):
    - Leah: postal address for the newsletter (required in every issue); consent settings for EU/UK visitors and Google Consent Mode before GA loads (simpler now that there are no ads).
    - Lawyer: terms sections on website, sponsors and copyright complaints (privacy #3); state privacy rights wording and the 45-day promise; sponsor and store-board terms and refund policy (none today); "we never sell your data" wording; whether GA needs consent first for EU/UK; Google Fonts loading before consent; privacy policy not naming Cloudflare Web Analytics, MailerLite or the map code CDNs; Do Not Track wording; retention wording that differs across forms.
    - Also open: city camera pages say the app is a paid subscription though the mile marker is free (fix in the page generator after #16).
11. **Broken-link check.** Duet offered to find the pages behind 404 views and fix the links in one PR. Do it?
12. **Federal corridor article.** Waits on her pick of program (Eastern Transportation Coalition, WZDx, or Corridors of the Future).
13. **App, not website:** milecheck-native PR 205 waits on her trip pulse answer: stop it while moving, or keep it breathing.

## 3. For desktop Claude

- **How Leah wants design and feature work done.** Her words, Dec 11: "I want Claude to start, like, when designing, like, pushing back on me a little bit... or just having its own suggestions". For every design or feature: bring your own ideas, push back where usability would suffer (for example move a setting, add a drop-down or collapse, or propose a feature), and label those ideas "My suggestion" in mockups. She still approves before anything is built. Add this to the lessons learned file and the project's CLAUDE.md so every session follows it.
- Add any lessons learned from working through these PRs and decisions to your lessons learned file.
- When Leah answers a question in section 2 or in the list of owed picks, note her answer here or in the PR you open for it, so Duet and desktop stay in sync.

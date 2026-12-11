---
published: false
---

# Website: open PRs and open decisions from Duet (updated Dec 10, 2026)

For Leah's desktop Claude. This file carries everything about the website that is only in the Duet chat. Nothing here is built unless it says so. Leah merges; Duet never merges or deploys.

PR states below were checked on GitHub on Dec 10, 2026 at about 9:40 PM Pacific (first written Dec 4). "Conflicts" means GitHub says the PR can't merge into its main branch as it stands.

None of these PRs has been checked on a real phone.

## What changed since Dec 9

- **Ads are off for good.** Leah: "We are not going to do Adsense all of that is off the table." No Mediavine, no AdSense, no other ad network. The sponsor page and "Advertise with us" (direct sponsors) stay unless she says otherwise.
- New website PRs: #28 (tanker truck article), #29 (ads off everywhere, drops the ad check), #30 (393 pages hidden for the ad review go back into Google search). #27 (Live maps) now sits on #29.
- #26 is replaced by #29: close it, don't merge it.
- New privacy PR #5 (policy says the website shows no ads) replaces privacy #2: close #2.
- New website PRs: #31 (support goal of $1,500 by Dec 31, with Santa Roy), #32 (Live maps fixes), #33 (Keep exploring to the end of pages), #34 (Oregon and Washington road conditions today). #27, #31, #32 and #33 share many files, so each needs a rebase after the one before it.
- Until #29 merges, the ad check fails on every push, from main too, and takes the closure and DOT status jobs with it. That is why #29 goes first.

## 1. Open PRs, in suggested merge order

After each merge, re-check the next PR for conflicts before merging it. PRs here are squash-merged, so a PR built on another one needs a rebase after that one lands.

| Order | PR | What it does | State Dec 10 | Notes |
|---|---|---|---|---|
| close | website #26 | Old ad-check fix (AdSense-only `ads.txt`) | Conflicts | Replaced by #29. Close without merging. |
| close | milecheck-privacy #2 | Google ad-cookie disclosures, names Mediavine | Conflicts | No ads now. Replaced by privacy #5. Close. |
| 1 | website #29 (draft) | Ads off: Mediavine tag and class stripped from every page, status bots strip ad markup instead of adding it, ad check workflow and script deleted, pre-push hook now checks GA4 and "no ad script" | Can merge | Merge first; it unblocks every other push. Three questions for Leah in the PR: keep the second GA4 property (added for Mediavine)? Put "no ads" back on the app lines? Keep "Advertise with us" on 53 pages? |
| 2 | website #30 (draft) | Puts 393 camera, ski, road-conditions, Thanksgiving, move-over and rest-area pages back in Google search, sitemap and site search | Can merge | Built on #29; after #29 merges it shows only its own commit. Then resubmit the sitemap in Search Console. Question in the PR: bring back the 594 low-click pages hidden Nov 27 too? (PR's pick: leave them out.) |
| 3 | website #31 (draft) | Support goal: "$1,500 by Dec 31" strip on the reader-support card, Santa Roy until Dec 31, supporter count once 5 people chip in | Can merge | Merge after #29 (no shared files with it). Goes before #27, #32, #33 because the goal ends Dec 31. Also changes `assets/support-card.js`, `maps/index.html` and the 38 pass pages, like #27, #32 and #33: each of those needs a rebase after #31, keeping both changes (goal strip from #31, Roy hiding on scroll from #27, card waiting until the map is off screen from #32). The count needs a Cloudflare Worker and a read-only Stripe key that Leah sets up (steps in the PR); safe to merge before that. Questions in the PR: when the count shows (5) and switches to dollars (20), "no ads" vs "no banner ads" with the Amazon gear cards. Look at Santa Roy before merging. |
| 4 | website #27 (draft) | Live maps page reads well on a phone: intro first, Roy button hides while scrolling down, camera-count and distance tiles off all 38 pass pages | Can merge, but needs one rebase | Built on #29. After #29 and #31 merge, rebase (command in the PR), then re-run `node scripts/add-mediavine.mjs`. Five small questions in the PR (Roy hiding, length tiles, CSS cache bump, shorter "Open" links, hub copy). Mockup link in the PR. |
| 5 | website #32 (draft) | Live maps fixes: ended closures drop off, picked state loads, no "MP 0" on 224 pages, live pass conditions with a clear "last updated", support card waits until the map is off screen | Can merge, but needs rebases | Built on #29: rebase after #29 (command in the PR), and again after #31 and #27 (shared `assets/support-card.js`, 38 pass pages, closure pages; keep all changes). With #29 merged, the failing closure, DOT and gas-price jobs pass again. Questions in the PR: an outside timer (Cloudflare Worker cron with a GitHub token Leah adds) so summaries refresh on time? Work out missing mileposts from map data? Bump `map-kit.js?v=`? |
| 6 | website #33 (draft) | "Keep exploring" moves to the end of pass, camera and road-condition pages, with better-picked links; store buttons fixed in the Mount Rainier box on 48 pages | Can merge, but needs rebases | Built on #29. Rebase after #29 (command in the PR) and again after #31, #27 and #32 (shared pass pages, Live maps, `bake-pass-status.mjs`); then re-run `node scripts/add-related-links.mjs`. About 725 files. Questions in the PR: Mount Rainier box placement, Keep exploring on 7 more pass pages, card labels, a script for 37 hand-placed boxes. |
| 7 | website #34 (draft) | "Road conditions today" for Oregon and Washington: 14 live pages by highway, with Roy answering "ice / chains / closed today?" | Can merge, but needs rebases | Built on #29, and needs #30 merged first. Rebase after #29 (command in the PR). Shares `.github/workflows/pass-status.yml` with #27, #30, #32 and #33 (one added step), so expect a small conflict there. No overlap with #31. After #30 merges, run `node scripts/build-sitemap.mjs` to add the pages. Not checked against real DOT feeds or on a phone. Questions in the PR, including what "Roy Answers" meant and whether to link these pages from the state and corridor pages after #32 and #33. |
| 8 | website #25 | Sponsor page dates every traffic figure (Oct 12 to Nov 8, 2026) and drops the "refreshed weekly" promise | Can merge | Before merging, run `node scripts/refresh-sponsor-page.mjs` on Leah's Mac for current numbers. Question in the PR: should the 28-day stats job also refresh this page? |
| 9 | milecheck-privacy #5 (draft) | Search snippet, summary box and location line say the website shows no ads | Can merge | Any time; doesn't depend on #29. |
| 10 | milecheck-privacy #3 | Terms and privacy cover the website, state privacy rights, copyright complaints | Can merge | Before merging, check it says nothing about ads on the website. Lawyer items in section 2. |
| hold | milecheck-privacy #4 | Policy text for app Live Traffic, Expo Observe, upgrade-screen errors | Conflicts | Don't merge until the app build with those features ships. Rebase then. |
| 11 | website #16 | Site speed: no phone-menu jump, self-hosted map library, AVIF/WebP images | Conflicts | About 820 files. Rebase after #29 and #27 (both touch pass and map pages); where the conflict is the Mediavine line, take #16's side and re-run `add-mediavine.mjs`. Right after it merges: self-host Google Fonts (lawyer item from #22, also faster). |
| 12 | website #17 | Footer road-safety line, full legal links, /accessibility/ page | Can merge now; may conflict after #29 | Check the merged footer doesn't show links twice. Same Mediavine-line fix as #16. |
| 13 | website #18 | Skip link, visible keyboard focus, readable label contrast | Conflicts | Overlaps merged #23 (tap targets, motion); keep #23's changes. Same Mediavine-line fix. |
| 14 | website #19 | Pricing page: auto-renew, trial turns paid, refunds through Apple or Google | Can merge | Small. |
| 15 | website #15 | Numbered sources at the bottom of every page that has them (about 180 pages) | Conflicts | On some pages the number sits on a heading; fix while rebasing. Same Mediavine-line fix. Also shares 142 chain-law and road-condition pages with #32 (one script line each). |
| 16 | website #10, #12, #13, #21, #28 | Articles: full moon and king tides (#10), federal road data rule (#12), Cascadia earthquake (#13), trucker light flashes (#21, draft), tanker trucks (#28, draft) | #10, #12, #13 conflict; #21, #28 can merge | All add a card to `blog/index.html` and lines to `sitemap.xml`, `search-index.json` and the data files; keep every entry when resolving. #28 still carries #26's two commits: drop them and rebase after #29. Questions in #21 (forum citation, slug) and #28 (slug, two non-government sources, a picture?). |
| 17 | website #11 | Website maps no longer go blank when zoomed in | Can merge | Not tested live. Shares `assets/map-kit.js` with #32. |
| close? | website #14 | Thanksgiving page fix | Conflicts | The holiday has passed. Ask Leah whether to close it. |

Already merged, nothing to do: website #1 (Nov 23), #22, #23, #24 (Dec 7).

Older branches with commits not on main and no PR (not from Duet's website channel): `api-docs-2026-11-25`, `claude/ad-wording-only` (likely replaced), `new-pages-2026-11-11` (draft corridor pages, waiting on Leah's copy OK), `storms-page-2026-10-30`. Check whether each is still wanted.

## 2. Open decisions (Leah's call)

Ask Leah each of these. Build only what she says yes to, as PRs.

1. **Ads: settled.** No ad networks at all (her words above). Still open from #29: keep the second GA4 property? Put "no ads" back on the app lines? Keep "Advertise with us" and the sponsor page? CLAUDE.md is updated in #29.
2. **Pages hidden for the ad review.** #30 brings back 393. Should the 594 low-click pages hidden on Nov 27 come back too, or stay out (the PR's pick)?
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

- Add any lessons learned from working through these PRs and decisions to your lessons learned file.
- When Leah answers a question in section 2, note her answer here or in the PR you open for it, so Duet and desktop stay in sync.

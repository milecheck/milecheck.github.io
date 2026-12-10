---
published: false
---

# Website: open PRs and open decisions from Duet (updated Dec 9, 2026)

For Leah's desktop Claude. This file carries everything about the website that is only in the Duet chat. Nothing here is built unless it says so. Leah merges; Duet never merges or deploys.

PR states below were checked on GitHub on Dec 9, 2026 at about 5:25 PM Pacific (first written Dec 4). "Conflicts" means GitHub says the PR can't merge into its main branch as it stands.

None of these PRs has been checked on a phone.

## What changed since Dec 7

- Merged Dec 7 (evening, Pacific): website #22 (form consent lines, stale 5-star claim), #23 (UX pass: press feedback, reduced motion, bigger tap targets), #24 (official camera source links).
- Main changed a lot on Dec 8-9: Mediavine route ended, `ads.txt` removed, a reader support card ("no banner ads") and Ask Roy added on many pages. The privacy policy's main branch now says "no ad networks" (Dec 9).
- Because of that: website #18 now conflicts (it didn't before), and privacy #2 and #4 now conflict.
- The `ad-check` workflow has failed on every push to main since Dec 9, because it still expects Mediavine and `ads.txt`. It also makes the closure and DOT status jobs fail. The Mediavine script tag is still on 143 pages. New PR #26 fixes both (decision 2), so it goes first.

## 1. Open PRs, in suggested merge order

After each merge, re-check the next PR for conflicts before merging it.

| Order | PR | What it does | State Dec 9 | Notes |
|---|---|---|---|---|
| 1 | website #26 | Ad check passes again: `ads.txt` with only the AdSense line; Mediavine switched off so its tag leaves all pages and the status bots stop adding it back | Can merge | This is decision 2, option 1. If Leah picks option 2 (turn the check off), drop this PR but keep its second commit (Mediavine off). About 318 files, mostly one line each; may conflict with #15, #17, #18. Its live check looks for a Google ads paragraph on the privacy page, but privacy main says "no ad networks" since Dec 9; check that `--live` passes after merge, and if not, drop that step until AdSense is approved. |
| 2 | website #27 (draft) | Live maps page reads well on a phone: intro first, both store buttons on one row (289 pages), Roy button hides while scrolling down, camera-count and distance tiles off all 38 pass pages | Can merge | Built on top of #26; after #26 merges it shows only its own commit. Mockup link in the PR. Not checked on a real phone. |
| 3 | website #25 | Sponsor page dates every traffic figure (Oct 12 to Nov 8, 2026) and drops the "refreshed weekly" promise | Can merge | Before merging, run `node scripts/refresh-sponsor-page.mjs` on Leah's Mac to load current numbers. Question for Leah in the PR: should the new 28-day stats job also refresh this page? |
| 4 | milecheck-privacy #3 | Terms and privacy cover the website, state privacy rights, copyright complaints | Can merge | Before merging, check its ad wording matches the new "no ad networks" policy. Lawyer items in section 2. |
| close? | milecheck-privacy #2 | Google ad-cookie disclosures, names Mediavine | Conflicts | Out of date now that the policy says no ad networks. Close it, unless Leah picks a Google ad route (decision 1); then rewrite it. |
| hold | milecheck-privacy #4 | Policy text for app Live Traffic, Expo Observe, upgrade-screen errors | Conflicts | Don't merge until the app build with those features ships. Rebase then. Has its own checklist and a shared-id question. |
| 5 | website #16 | Site speed: no phone-menu jump, self-hosted map library, AVIF/WebP images | Conflicts | About 820 files. Rebase first (after #26 and #27, which also touch map and pass pages). Right after it merges: self-host Google Fonts (a lawyer item from #22, also faster). |
| 6 | website #17 | Footer road-safety line, full legal links, /accessibility/ page | Can merge | Main already has About/Contact/Privacy footer links; check the merged footer doesn't show links twice. |
| 7 | website #18 | Skip link, visible keyboard focus, readable label contrast | Conflicts (new) | Likely overlaps merged #23 (tap targets, motion). Rebase and keep #23's changes. |
| 8 | website #19 | Pricing page: auto-renew, trial turns paid, refunds through Apple or Google | Can merge | Small. |
| 9 | website #15 | Numbered sources at the bottom of every page that has them (about 180 pages) | Conflicts | On some pages the number sits on a heading; fix while rebasing. |
| 10 | website #10, #12, #13 | Articles: full moon and king tides (#10), federal road data rule (#12), Cascadia earthquake (#13) | All conflict | All touch the blog index and sitemap. Whichever merges last needs the index and sitemap fixed again. |
| 11 | website #21 | Article: what it means when a trucker flashes their lights (draft) | Can merge | Same index and sitemap files as #10, #12, #13. Two questions for Leah in the PR: keep the forum citation? slug and category OK? |
| 12 | website #11 | Website maps no longer go blank when zoomed in | Can merge | Not tested live. |
| close? | website #14 | Thanksgiving page fix | Conflicts | The holiday has passed. Ask Leah whether to close it. |

Already merged, nothing to do: website #1 (Nov 23), #22, #23, #24 (Dec 7).

Older branches with commits not on main and no PR (not from Duet's website channel): `api-docs-2026-11-25`, `claude/ad-wording-only` (likely replaced), `new-pages-2026-11-11` (draft corridor pages, waiting on Leah's copy OK), `storms-page-2026-10-30`. Check whether each is still wanted.

## 2. Open decisions (Leah's call)

Ask Leah each of these. Build only what she says yes to, as PRs.

1. **Ad route after Mediavine.** Mediavine won't proceed (Google denied the Ad Manager account), and no ads run. Main and the privacy policy moved to "no ad networks" plus reader support on Dec 9. PR #26 removes the leftover Mediavine tags either way. Options: (a) stay with no ad networks for now and close privacy #2; (b) resubmit AdSense (her tick + Resubmit in AdSense, then rewrite privacy #2 for Google ads); (c) another ad network; (d) direct sponsors only. Which?
2. **Ad check.** The `ad-check` workflow and pre-push hook still require Mediavine, so every push fails, from main too, and the closure and DOT status jobs fail with it. Option 1 is PR #26 (check looks for an AdSense-only `ads.txt` and the GA tags). Option 2 is turning the check and hook off while no ads run. Which? Either way, update the first line of CLAUDE.md, which still says ads are the main income and Mediavine is the network.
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
    - Leah: postal address for the newsletter (required in every issue); consent settings for EU/UK visitors and Google Consent Mode before GA loads (simpler now if no ad network).
    - Lawyer: terms sections on website, sponsors and copyright complaints (privacy #3); state privacy rights wording and the 45-day promise; sponsor and store-board terms and refund policy (none today); "we never sell your data" wording; whether GA needs consent first for EU/UK; Google Fonts loading before consent; privacy policy not naming Cloudflare Web Analytics, MailerLite or the map code CDNs; Do Not Track wording; retention wording that differs across forms.
    - Also open: city camera pages say the app is a paid subscription though the mile marker is free (fix in the page generator after #16).
11. **Broken-link check.** Duet offered to find the pages behind 404 views and fix the links in one PR. Do it?
12. **Federal corridor article.** Waits on her pick of program (Eastern Transportation Coalition, WZDx, or Corridors of the Future).
13. **App, not website:** milecheck-native PR 205 waits on her trip pulse answer: stop it while moving, or keep it breathing.

## 3. For desktop Claude

- Add any lessons learned from working through these PRs and decisions to your lessons learned file.
- When Leah answers a question in section 2, note her answer here or in the PR you open for it, so Duet and desktop stay in sync.

---
published: false
---

# Website: open PRs and open decisions from Duet (Dec 4, 2026)

For Leah's desktop Claude. This file carries everything about the website that was only in the Duet chat. Nothing here is built unless it says so. Leah merges; Duet never merges or deploys.

PR states below were re-checked on GitHub on Dec 7, 2026 at about 12:45 AM Pacific (first written Dec 4). Nothing has merged since Dec 4. "Conflicts" means GitHub says the PR can't merge into main as it stands. Main got several commits on Dec 3-4 (footer About/Contact/Privacy links on all indexed pages, About and Contact rewrite, November Highway Report, sitemap and blog index rebuilt), which is why several PRs now conflict.

None of these PRs has been checked on a phone.

## 1. Open PRs, in suggested merge order

After each merge, re-check the next PR for conflicts before merging it.

| Order | PR | What it does | State today | Notes |
|---|---|---|---|---|
| 1 | milecheck-privacy #2 | Google's ad-cookie disclosures and opt-out links | Can merge | Merge first. Ads are running, so the policy should say this. AdSense resubmit waits on it (see section 2). |
| 2 | milecheck-privacy #3 | Terms and privacy cover the website, state privacy rights, copyright complaints | Can merge | Merge after #2. Lawyer items listed in section 2. |
| hold | milecheck-privacy #4 | Policy text for app Live Traffic, Expo Observe, upgrade-screen errors | Opened today by the app work | Don't merge until the app build with those features ships. Has its own checklist and an open question about a shared anonymous id. |
| 3 | website #16 | Site speed: no phone-menu jump, self-hosted map library, AVIF/WebP images | Conflicts with main | Touches about 820 files. Rebase on main first. Map pages still wait about 2 s for the map; that's a separate PR if wanted. |
| 4 | website #17 | Footer road-safety line, full legal links, new /accessibility/ page | Can merge | Today's main commit already added About/Contact/Privacy footer links. Check the merged footer doesn't show links twice. |
| 5 | website #18 | Skip link, visible keyboard focus, readable label contrast | Can merge | Touches about 1,580 pages and style.css. |
| 6 | website #19 | Pricing page: auto-renew, trial turns paid, refunds through Apple or Google | Can merge | Small. |
| 7 | website #22 | Legal pass (draft, opened Dec 7): consent line and privacy link under every newsletter form, what the corridor-board and Dash waitlist forms' details are for, labels on two inputs, removes a wrong "5.0 stars on both stores" line | Can merge | Test-merged with no conflicts against #17 and #18. Four questions for Leah in section 2 and in the PR. Self-hosting Google Fonts is a follow-up after #16 merges. |
| 8 | website #15 | Numbered sources at the bottom of every page that has them (about 180 pages) | Conflicts with main | On some pages the number sits on a heading; fix that while rebasing. |
| 9 | website #10, #12, #13 | New articles: full moon and king tides (#10), federal road data rule (#12), Cascadia earthquake for drivers (#13) | All three conflict with main | All touch the blog index and sitemap, which main rebuilt on Dec 4. Rebase each; whichever merges last needs the index and sitemap fixed again. |
| 10 | website #21 | New article: what it means when a trucker flashes their lights (draft, opened Dec 5) | Can merge today | Touches the same blog index, sitemap, search index and data files as #10, #12, #13, so whichever merges later needs a small rebase. Two questions for Leah are in the PR (keep the forum citation? slug and category OK?). |
| 11 | website #11 | Website maps no longer go blank when zoomed in | Can merge | Not tested live. |
| close | website #14 | Thanksgiving page fix | Conflicts with main | The holiday has passed. Ask Leah whether to close it. |

Website #1 (route dashes in page titles) was already merged Nov 23. Nothing to do.

The Duet threads for #12, #13 and #14 were closed on Dec 5-6, but the PRs themselves are still open on GitHub.

Older branches with commits not on main and no PR (not from Duet's website channel; check whether each is still wanted or already done another way): `api-docs-2026-11-25` (Nov 25), `claude/ad-wording-only` (Nov 24, likely replaced by merged #6), `new-pages-2026-11-11` (draft corridor pages, waiting on Leah's copy OK), `storms-page-2026-10-30` (Oct 30).

Remember the repo rule in CLAUDE.md: run `node scripts/check-ads.mjs --live` before every push.

## 2. Open decisions (Leah's call; nothing built yet)

Ask Leah each of these. Build only what she says yes to, as PRs.

1. **Google Preferred Sources link.** One-file change in `assets/site-nav.js`: a footer link on every page plus a small band on article pages. Full plan is in the Duet project file `seo/preferred-sources.md` (summary: plain link, no Google script, bump the `?v=` cache query, add a case to `scripts/tests/site-nav.test.mjs`). Leah can first tap the Google preferred-source link for milecheckapp.com while signed in to confirm the site is selectable. Question: build it?
2. **List page upgrades.** Mockup: https://claude.ai/artifact/YJLJCUcacKbfgVAZW5Fk2T. Six ideas, proposed as three PRs:
   - PR A: live status badges and chain counts on /passes/, plus sticky state chips, sort by most checked, and no new-tab links on the 12 cards that open one.
   - PR B: 44 px tap targets on camera chips and viewer, phone menu cut from 11 items to 7, polish (tabular numbers, balanced card titles, faded chip-row edges, light list stagger, shorter article line length).
   - PR C: price line next to the app buttons.
   Question: which to build?
3. **"AI look" fixes.** Same mockup, section "slop". A: label the dash display image as a concept render. B: home page pass count doesn't match the /passes/ page. C: plainer copy on about 10 hub page intros. D: drawn map icons instead of emoji markers on about 85 pages. Proposed as A to C in one PR, D in a second. Question: which to build?
4. **Holiday road travel page.** Christmas and New Year's road travel by state, reusing the Thanksgiving build, at an evergreen URL like /holiday-travel/. Needs to be live by about Dec 12 to have a chance to rank. Other curated page ideas (passes roll-up, live chain controls, weekend winter roundup, BC winter highways) are in the Duet project file `seo/curated-page-ideas.md`. Question: build the holiday page now?
5. **Team section.** Roles, photos and each person's OK are still pending in Duet. Don't build anything until Leah confirms those.
6. **Compliance items that are Leah's or a lawyer's.** From the Duet project file `compliance/milecheck-website-gaps.md`:
   - Leah: a postal address for the newsletter (required in every issue); Mediavine consent settings for EU/UK visitors and whether their tool honors Global Privacy Control; then Google Consent Mode v2 before GA loads (a code PR once she's checked Mediavine).
   - Lawyer: terms sections on website, ads, sponsors and copyright complaints (privacy #3); state privacy rights wording and the 45-day answer promise (privacy #3); sponsor and store-board terms and refund policy (none today); "we never sell your data" on about 12 website pages, which doesn't hold for the website's ad partners (suggested: "the app never sells your data"); whether GA needs consent before loading for EU/UK visitors.
   - Also open: city camera pages say the app is a paid subscription though the mile marker is free (fix in the page generator after #16 merges); sponsor page traffic numbers and the "Book the November issue" line are out of date.
7. **AdSense resubmit.** After privacy #2 merges, Leah ticks the box in AdSense and presses Resubmit. Mediavine ads don't depend on it.
8. **Federal corridor article.** An article on a federal corridor program, with MileCheck as a data partner, waits on Leah's pick of which program (Eastern Transportation Coalition, WZDx, or Corridors of the Future).

9. **PR 22 questions (from the Dec 7 legal pass).**
   - Newsletter state field: the sign-up form asks for a state, but the privacy policy says the newsletter collects only the email address. Change the policy to "email and, if you pick one, your state", or drop the state field?
   - MailerLite double opt-in is off on the live newsletter form. Turning it on gives proof of consent for EU/UK sign-ups. Leah's call in MailerLite; no code change.
   - Photo sources: where did the 5 chain-guide photos (`assets/guides/chains/`) and the 5 mountain app shots (`images/mountains/shot-*.jpg`) come from? Stock or someone else's photos need a licence and maybe a credit line; her own or generated ones need nothing.
   - "Used by" lines: `blog/lane-closed-mp142.html` and `android.html` say the app is used by truck drivers, DOT crews, EMTs and snowplow drivers. Keep only if she knows users in those jobs.
   - Lawyer items from PR 22 (Google Fonts before consent, privacy policy not naming Cloudflare Web Analytics, MailerLite or map CDNs, Do Not Track wording, California tracking suits, retention wording that doesn't match across forms) are listed in that PR.

## 3. For desktop Claude

- Add any lessons learned from working through these PRs and decisions to your lessons learned file.
- When Leah answers a question in section 2, note her answer here or in the PR you open for it, so Duet and desktop stay in sync.

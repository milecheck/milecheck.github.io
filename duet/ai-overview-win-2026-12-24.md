---
published: false
---

# AI Overview win: Snoqualmie AWD and chains (Dec 24, 2026)

Notes only. Nothing here changes the live site. Checked against main at b28f4318 (Dec 24, 19:29 UTC).

## 1. The win

- **Date:** Dec 24, 2026.
- **Search:** westbound I-90 Snoqualmie Pass chain requirements.
- **What Google said:** the AWD/4WD bullet says you must still carry chains, with MileCheck named as the source ("MileCheck +3").
- **Compare:** our Dec 1 check found AI Overviews citing WSDOT and the ski area for "is snoqualmie pass open", and WSDOT and KOMO for "washington chain requirements". MileCheck wasn't named for either then.

### Likely cited page (not confirmed)

The screenshot doesn't show the page, so this is a likely match, not proof.

1. **Most likely: /chains-required-snoqualmie-pass/** ("Are chains required on Snoqualmie Pass today?"). Its title matches the search, it mentions westbound, and it says: "An eligible AWD car can be exempt from one chain requirement, but must carry chains; when the sign says chains are required on all vehicles, AWD must install them too." It also gives the full WSDOT condition: all wheels engaged, approved traction devices, chains carried for at least one set of drive tires, passenger vehicles under 10,000 lb.
2. **Also possible: /passes/snoqualmie/**, which carries the same AWD block word for word and also mentions westbound.
3. **Less likely: /do-all-wheel-drive-cars-need-chains/** (Dec 19). It says "WSDOT says 4WD and AWD must still carry chains at this level or face a violation and fine." It doesn't mention westbound or Snoqualmie by name.

"+3" means Google grouped more than one source on that bullet, so it could be more than one of these.

## 2. Leah's wish

Her words (Dec 24, 2:44 PM PT): "The first thing is pretty awesome about our chain rules coming through, because I know we spent some time on that. Ideally, it would have had the VIN lookup thing too, but that's okay."

## 3. Our AWD wording vs WSDOT's rule

WSDOT's rule is WAC 204-24-050 (1)(a): under "chains required", an AWD vehicle under 10,000 lb GVWR is exempt if "all wheels are in gear and are equipped with approved traction devices" and "tire chains for at least one set of drive tires are carried in the vehicle." Under "chains required on all vehicles", nobody is exempt.

- **/chains-required-snoqualmie-pass/ and /passes/snoqualmie/:** match the rule.
- **/do-all-wheel-drive-cars-need-chains/:** matches.
- **/chain-laws/washington/:** the wording is right ("Chains on all vehicles except 4WD and AWD. Those must carry chains and run traction tires."). But each line cites wsdot.wa.gov/commercial-vehicle/permits/chain-requirements, and that page doesn't state the AWD rule; it only lists the sign and points to WAC 204-24-050. My suggestion: cite the WAC (or WSDOT's winter driving page) for the AWD line.
- **/chains-required-explained/:** "In California and Washington, an all-wheel or four-wheel drive car with snow tires can often drive past a chain sign without putting chains on." True, but it leaves out that Washington AWD drivers must still carry chains. My suggestion: add "but must carry chains" to that sentence.

Nothing I found tells drivers something wrong.

## 4. VIN page (/is-my-car-all-wheel-drive/): indexing basics

- **Sitemap:** listed, lastmod 2026-12-19, priority 0.8.
- **noindex:** none, and robots.txt doesn't block it.
- **Canonical:** https://milecheckapp.com/is-my-car-all-wheel-drive/ (points to itself).
- **Schema:** Article only. No question-and-answer markup.
- **Where the AWD answer sits:** under the VIN box, the tire-size box and three groups of Amazon chain links, in "Does AWD mean I don't need chains?". The top of the page is about the VIN lookup only.
- **Not checked:** whether Google has actually indexed it. That needs Search Console.

### Chain pages that don't link to the VIN page

Only 4 link to it: /passes/snoqualmie/, /do-all-wheel-drive-cars-need-chains/, /chains-required-explained/ and /chains-or-all-season-tires/.

Missing the link:
- /chain-laws/ (the hub) and all 17 state pages under it, including /chain-laws/washington/, /chain-laws/oregon/ and /chain-laws/california/
- /chains/ (chain control map)
- /chains-required-snoqualmie-pass/ (the likely cited page), /chains-required-stevens-pass/, /chains-required-mt-hood/
- /how-often-are-chains-required-on-washington-passes/, /how-to-put-on-tire-chains/, /best-tire-chains-for-mountain-passes/, /what-do-r1-r2-r3-chain-controls-mean-on-i-80/
- 37 of 38 pass pages under /passes/ (all but Snoqualmie)

## 5. My suggestions to make the VIN page easier for Google to cite

All are visible changes, so each needs a mockup Leah approves first. None are built.

1. **My suggestion: a plain answer at the top.** One or two sentences right under the title, before the VIN box: "AWD helps you get going, not stop. In Washington, an AWD car under 10,000 lb can skip chains only when the sign allows it, and must still carry them." Google tends to lift the first plain answer on a page.
2. **My suggestion: link the VIN page from the likely cited page first.** Add "Is my car all-wheel drive? Check your VIN" next to the AWD line on /chains-required-snoqualmie-pass/, then the Stevens and Mt Hood pages, then /chain-laws/ and the WA, OR and CA state pages. The chains-required and chain-law pages come from scripts (gen-chains-required-pages.mjs, gen-chain-law-pages.js), so this is a template change, not 20 hand edits.
3. **My suggestion: same link on the pass pages' AWD block**, which already exists on /passes/snoqualmie/. That's one template change for 37 pages.
4. **My suggestion: question-and-answer markup** for "Does AWD mean I don't need chains?" on the VIN page. Low effort. Google no longer shows these as rich results for most sites, but it helps the page read clearly as an answer.
5. **My suggestion: fix the two wording points in section 3** (WAC source on the Washington page, "must carry chains" on /chains-required-explained/).

## 6. Steps for Leah's Desktop (Search Console)

1. Search Console > URL Inspection > paste https://milecheckapp.com/is-my-car-all-wheel-drive/.
2. If it says "URL is not on Google", press **Request indexing**.
3. Do the same for https://milecheckapp.com/chains-required-snoqualmie-pass/ and check Performance > Search results > Pages for which Snoqualmie page got impressions on Dec 24. That's the closest we can get to confirming which page Google cited.

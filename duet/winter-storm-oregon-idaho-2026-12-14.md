---
published: false
---

# Oregon and Idaho winter storm page: outline, mockup and open picks (from Duet, Dec 14, 2026)

Leah's ask (Dec 13, 3:41 PM PT, relayed from her main chat): "there is some severe winter storms right now, especially in Oregon, Idaho, and I really want MileCheck to capitalize on that."

Nothing is built yet. This PR holds the proposal only: this notes file and the phone mockup at `design-options/winter-storm-oregon-idaho.html` (noindex, unlisted). The same mockup is at https://claude.ai/artifact/WcLWdF2HR7qEWsvM75to28. Leah approves every visible change and every new page's content before it is built, so the real page comes in a follow-up PR after her picks below.

## 1. Outline of the proposed page

Proposed address: `/storms/oregon-idaho/` (under the existing "Where are the winter storms right now?" page at `/storms/`).

1. **Answer first.** What the National Weather Service says right now for Oregon and Idaho highways, in plain words: each alert's type (warning or advisory), area, snow amount and end time.
2. **Highways to watch.** One line per highway with the latest road report and a link to the page that already has the map, cameras and mile markers: I-84 Cabbage Hill and Meacham (`/passes/cabbage-hill/`, `/road-conditions/oregon/i-84/`), OR-204 Tollgate (`/road-conditions/oregon/or-204/`), I-84 Ladd Canyon to Baker City, I-90 Fourth of July and Lookout Pass (`/passes/fourth-of-july/`, `/passes/lookout/`). US-12 Lolo Pass and US-95 White Bird Grade have no MileCheck page, so they link to 511 Idaho.
3. **Do I need chains?** Oregon and Idaho side by side, about five lines each, linking to `/chain-laws/oregon/` and `/chain-laws/idaho/`.
4. **Where to check closures.** TripCheck, 511 Idaho and the Idaho 511 app, then MileCheck's Oregon and Idaho road conditions maps, the chain control map and `/storms/`.
5. **How MileCheck helps.** Three lines, every one marked "to confirm" (see section 4).
6. **Sources.** Numbered at the very bottom, as the site already does. Only ODOT (including TripCheck), the Idaho Transportation Department (including 511) and the National Weather Service.

## 2. Facts gathered (Dec 13, about 3:40 PM PT)

Weather (National Weather Service watch, warning and advisory summaries on forecast.weather.gov):
- **Winter Storm Warning**, NWS Pendleton, issued 1:56 PM PST Dec 13: Northern Blue Mountains of Oregon (Meacham, Tollgate). Up to 5 more inches above 4,500 ft; up to 3 inches lower, especially along I-84. Until 4 AM PST Mon Dec 14.
- **Winter Weather Advisory**, NWS Boise, issued 2:43 PM MST Dec 13: Baker County, OR and Idaho's West Central Mountains (McCall, Cascade). 1 to 3 more inches. Until 11 PM MST (10 PM PST) Sun.
- **Winter Weather Advisories**, NWS Missoula, issued 12:50 PM MST Dec 12: US-12 Lowell to Lolo Pass, 5 to 9 inches, 10+ above the highway; US-95 Slate Creek to Riggins, White Bird Grade, Camas Prairie, 2 to 5 inches, up to 8 above the highway; both until 7 AM PST Mon. I-90 Lookout Pass to Haugan (Montana side), 2 to 5 inches, up to 8 at the passes, until 8 AM MST Mon.
- No weather service alerts for the Oregon Cascades (Santiam, Willamette, Mt Hood) at that time.

Oregon rules:
- TripCheck, Oregon Chain Law: rules are posted on signs and message boards; no chain codes. 10,000 lb GVW or less and not towing: chains or traction tires when signed. Towing or over 10,000 lb: chains. Conditional closure can require chains on all vehicles; traction tires don't count then. Ignoring signs is a class C traffic infraction.
- TripCheck, Minimum Chain Requirements: chain placement by vehicle class; trailers with brakes chain one axle.
- ODOT, Winter Snow Zone: studded tires legal Nov 1 to Mar 31; traction tires include the mountain-snowflake symbol.
- ODOT, Winter Commercial Vehicles: commercial vehicles over 10,000 lb GVW must carry chains when Snow Zone signs are posted.

Idaho rules:
- ITD, "Idaho Ready: What you need to know about the chain up law": applies only to commercial vehicles over 26,000 lb on mountain passes, mostly I-90 east of Coeur d'Alene and US-12 at the Montana border. ITD turns on roadside signs. Does not cover most drivers.
- ITD, Idaho Driver's Handbook (July 2026), p. 42: studded tires only Oct 1 to Apr 30.
- Check conditions at 511.idaho.gov or the Idaho 511 app (ITD chain-up article).

## 3. Open picks for Leah (each "My suggestion" is Claude's, for her yes or no)

1. **Lasting page or dated article?** My suggestion: one lasting page at `/storms/oregon-idaho/` that refreshes its top block for each storm. This storm's alerts ended between 10 PM Sunday and 8 AM Monday, so a dated article would be out of date before approval.
2. **Storm link on existing pages, only while alerts are active?** My suggestion: yes, a one-line link at the top of the Oregon and Idaho chain law pages, the Oregon and Idaho road conditions pages, the I-84 and OR-204 today pages, and the Cabbage Hill, Lookout and Fourth of July pass pages, shown only during an active alert and hidden otherwise. That is where storm traffic already lands.
3. **Add Idaho to the "road conditions today" pages?** My suggestion: yes, next. Oregon has today pages by highway; Idaho has none, and this storm hit US-12, US-95 and SH-55, which have no MileCheck page.
4. **Social post for this storm.** My suggestion: post the pages that are already live (Cabbage Hill, the Oregon chain law page, Lookout Pass) rather than wait for the new page. Social is Joshua's side; this only needs Leah's yes to pass it on.
5. **Alerts pulled in automatically.** My suggestion: read the weather service alerts the way the ski resort pages already do (in the visitor's browser) or the way `scripts/build-storms-page.mjs` does, so between storms the block says "No winter storm alerts for Oregon or Idaho highways right now."
6. **No new map on this page.** My suggestion: link to the existing Oregon and Idaho road conditions maps, today pages and pass pages. A fourth map of the same data would slow phones and split visitors.
7. **Wording.** My suggestion: use the weather service's own words, "warning" and "advisory," not "severe." On Dec 13 there was one Winter Storm Warning in these two states; the rest were advisories.
8. **Chain codes.** My suggestion: say plainly that neither Oregon nor Idaho uses chain codes (people search for them because California uses R1 to R3). Oregon uses the sign wording, which the page shows.
9. **`/storms/` is stale.** My suggestion: move `scripts/build-storms-page.mjs` to the scheduled site job. It was last refreshed Nov 9 and shows "This page has not refreshed recently." It runs only on Leah's Mac because it reads `../marketing/social-media/storm/storm-history.json`.

## 4. Waiting on the app check

Every line about what the MileCheck app shows stays marked "to confirm" until the milecheck-dev-2 storm check (PR 254 in the app repo) confirms it: mile marker without a signal, TripCheck and 511 Idaho alerts on the route and the nearest camera, CarPlay and Android Auto.

## 5. Things noticed while checking

- ODOT's Winter Snow Zone page says ignoring carry rules can cost up to $800. `/chain-laws/oregon/` says $880 for commercial trucks, from state law. Both may be right for different cases; check before either page quotes a dollar amount.
- ITD's article names "I-90 east of Coeur d'Alene and US-12 at the Montana border"; `/chain-laws/idaho/` cites Idaho Code 49-948, which names Lookout, Fourth of July and Lolo Passes. They agree. The statute isn't an ODOT, ITD or weather service source, so it is left off this page's source list.
- PR 38 (snow blocking your exhaust) links the live storm map and the Oregon and Idaho pages in place of this page. Once this page is live, link both ways.

## 6. For Desktop

- Walk Leah through section 3 and record each answer in this file or in the follow-up PR.
- Build the page only after her picks, in a new PR, and keep the app lines "to confirm" until PR 254 in the app repo is settled.
- Add any lessons learned from this work to your lessons learned file.
- This PR changes nothing on the live site except adding an unlisted, noindex mockup page under `/design-options/`. Merge it or close it once the picks are handled.

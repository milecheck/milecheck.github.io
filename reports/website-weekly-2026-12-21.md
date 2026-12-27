# Website weekly, 2026-12-21

**NEEDS YOU: say which fixes to do (suggest 1, 2 and 3 below) and I hand them to the Website session. Nothing is live-edited. NO LINK POSSIBLE: Artifact limit is full (1000 of 1000), so the report is a file only.**

## Data (Search Console, 30 days 11/20 to 12/19 vs 10/21 to 11/19)
- Clicks 59.8K vs 26.0K (+130%). Impressions 2.58M vs 1.24M (+108%). CTR 2.3% vs 2.1%. Position 7.4 vs 7.3.
- Top pages by clicks: /corridors/i-70/ 2,350, /passes/grapevine/ 2,138, /cameras/missouri/ 1,927, /passes/lookout/ 1,726, /passes/siskiyou/ 1,720, /corridors/i-5/ 1,647, /cameras/california/ 1,626.
- Top queries (3 months): caltrans cameras 1,999 clicks on 143.8K impressions, what mile marker am i at 961, mile marker map 562, udot cameras 534, drive bc cameras 453, lookout pass road conditions 398.
- GA4 last 7 days: Organic Search 24K sessions (+50%), google/organic 22K, ChatGPT referrals 131 sessions, Bing 983. Seattle is the top city. Store taps per page: not pulled (GA4 deep links redirected to Home). Do next run.
- Not pulled: Pages/indexing report, queries at position 8-20 (Performance table showed clicks and impressions only), prior-period page losses. Next run.

## Fixes (most valuable first)
1. **Title and snippet on big low-CTR pages.** Same impressions, more clicks. /cameras/california/ 1.4% on 112.8K impressions. /cameras/british-columbia/ 0.6% on 94.6K. /cameras/ontario/ 0.17% on 32.9K. /road-conditions/alberta/ 0.3% on 38.2K. /road-conditions/manitoba/ 0.4% on 32.7K. /passes/snoqualmie/ 0.7% on 41.4K. /cameras/idaho/ 0.6% on 26.2K. /cameras/oregon/ 1.1% on 34.4K. Lead each title with what the query says ("Caltrans cameras", "Drive BC cameras") plus "live". Helps search traffic and app taps. Check these are not ranking at position 15+ first, which the next run will confirm.
2. **Roy live block on /passes/grapevine/ and /passes/lookout/.** Grapevine is #2 page (2,138 clicks, 5.8% CTR) and Roy got 4 Grapevine questions on 12/21. Lookout is #4 and Roy got 3 Lookout questions. Helps app installs.
3. **Roy: US 26 and US 20 ice lookups, strip city names before matching a road.** US 26 failed twice. Not a site change, a Roy fix.
4. **/what-mile-marker-am-i-at/ and /maps/mile-markers/.** 680 clicks on 5.6K impressions (12%) and 1,267 on 29.2K. Both queries rank well. Add an app-open button above the fold. Helps installs.
5. **/mountains/hood/roads/ (536 clicks, 3.1%).** Top mountain page. Add the Mt Hood road-cam query words ("mt hood road cams" 61 clicks) to its title.

## Insights
- Traffic more than doubled in 30 days. Cause: winter pass and camera season (Grapevine, I-70, Siskiyou, Lookout all up) plus the Dec 8 to 9 page growth. Do: keep passes and corridors fresh and put the app button on them.
- Camera pages carry the impressions but convert worst. California 112.8K impressions at 1.4%, BC 94.6K at 0.6%. Cause: title says what the page is, not what people typed. Do: fix 1.
- Mountains section: 818 clicks, 36.1K impressions, 2.3% CTR, average position 10.2 (vs 7.4 sitewide). Cause: one page (Mt Hood roads) is most of it. Do: fix 5, and write the other mountain pages around their road-cam queries.

## New pages
None this week. The strongest question-style demand (Grapevine, Lookout, mile marker) is already a page with good rank, so the better move is fix 2 and 4, not a new page. Revisit when position 8-20 queries are pulled.

## Mountain pages check
- Search Console, /mountains/, 30 days: 818 clicks, 36.1K impressions, CTR 2.3%, position 10.2. Prior period not compared.
- Top pages: hood/roads 536 clicks, denali/roads 29, baker/roads 28, sthelens/roads 19, hood 37 (830 impressions), rainier/roads 12 on 1,919 impressions (0.6%, candidate).
- Top queries are all Mt Hood road cams: "mt hood road cams" 61, "mt hood pass cameras" 16, "government camp cameras" 12 (1,806 impressions, 0.7%).
- No "is <mountain> out today" query in the top 10. App taps per 1,000 views: not pulled.
- Two fixes: Hood roads title (fix 5) and Rainier roads title and intro.

## Site health (read-only)
- Home, /mountains/, /milepost-dataset/, /cameras/, /passes/ all return 200 with a correct canonical.
- App Store and Play links present on all five (milepost-dataset has 1 each, passes has 2 Apple and 1 Play).
- Sitemap lists 1,696 URLs. Not checked yet: broken links, structured data, PageSpeed, text overlap.
- Freeze: lifted 12/17. Recommend only anyway.

## Not done this run
Pages/indexing report, queries at position 8-20, per-page store taps in GA4, PageSpeed, structured data, text-overlap check, ChatGPT review (Chrome extension unreliable this run). check-ads.mjs does not exist (ads removed 12/8).

## Ask Roy (12/20 21:49 UTC to 12/21 17:16 UTC, 14 new)
Answered 7, no_data 6, off_topic 1, no_location 0, limit hits 0.
- Asks: Grapevine closed or snowy 4, Lookout Pass 1, Ochoco mile marker 1, Coeur d'Alene safe 1, chain restrictions Milltown MT to Grandview WA 1, US 26 ice 1, Mount Ashland flurries 1, Hwy 13 Mossyrock to I-5 1, "should I avoid this route" 1, other 2.
- Missed (no_data): Mount Ashland snow, US 26 ice, Hwy 13 Mossyrock to I-5, "should I avoid this route" (no route context), plus a Lake Ray Hubbard crash and "Line stripping" which are off scope.
- Cumulative: 39 questions, 13 no_data.
- Top fixes: US 26/US 20 lookups, city-name stripping, Mount Ashland and Hwy 13 coverage.

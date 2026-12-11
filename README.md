
## Maps: one shared kit (added 2026-10-03)

Leaflet maps on the site (199 pages: cameras, passes, corridors, mountains, road
conditions, bridges, fire, weather, chains, ferries, borders, Canada, the mile-marker map)
link `/assets/map-kit.css` and `/assets/map-kit.js`. Not yet: the closures pages and
/grades/, which has its own layers control (cameras on grades, chain rules, winter reports). Change how maps look
or behave there, once, and every map gets it. Do not patch map pages one by one.

- What's in it: the phone layout (camera card across the bottom, one-line status and credit
  line), the near-me button, the layers button that opens and closes the layers panel, and
  the overlay type (sentence case, no 800 weights).
- New map page or new generator: put the two tags before `</head>`, or run
  `node scripts/add-map-kit.mjs` after building (idempotent; `--dry` lists any map page
  missing it). The six map generators already emit the tags.
- Map tiles: Esri (`server.arcgisonline.com`). CARTO's free tiles return an "API KEY
  REQUIRED" image since 2026-10-03.
- Camera card arrows (added 2026-10-16, Leah: "want arrows to skip thru cams ... need this fix on
  many pages ... make rule in future"): the ‹ › buttons on every camera card, and the keyboard
  arrows while the card is open, live in map-kit.js section 5. They step along the open camera's
  route by mile marker, nearest-first when the camera has no route or mile, and pan the map to
  each one. RULE: camera-card behaviour goes in map-kit, never in a page generator. A page only
  has to keep the conventions every camera map already uses (`let CAMS` with lat, lon, title,
  route, mp, img, stream; `function showCard`; `function camCard`; the page-level `map`), or
  register `window.MCCamMap = { list, open }` when it groups cameras (the ski pages do).
- Full screen (added 2026-10-16, Leah: "can we pop out or full screen a map?"): map-kit.js
  section 6 puts a full-screen button under the zoom control on every map it can see. Native
  full screen where the browser allows it; on iPhone, and wherever the native request does not
  answer within 700 ms, the map's box is pinned over the page instead. Esc or the button exits.
  The kit needs the page-level `map` (a `const map` at script top level, or `window.map = ...`
  when the page builds its map inside a function, as the road-conditions pages now do). Pages
  whose map is local to a function get no kit controls at all; expose it, do not patch the page.
- The status pill on the map (added 2026-10-16, Leah: "you have the live cam count twice. remove
  from map. it clutters it."): map-kit.js section 8 hides `.co-bs` whenever its text has a number
  in it, because the stat cards already show the counts, and shows it only for a message
  ("Loading…", "cameras unavailable"). Do not add a second count line to a map.
- Before asking to push a map change: share a preview link and let Leah look first.

## Analytics + attribution (added 2026-09-14)
- `node scripts/tag-store-links.mjs [--pt TOKEN]` — tags every App Store / Play link with the page slug
  (`ct=` for Apple campaigns, `referrer=utm_…` for Play). **Run after any page generator.**
  Apple provider token is `128447811` (App Store Connect → App Analytics → Campaigns). Always run with `--pt 128447811`. GA4 measurement ID is `G-CDMSB5630W`.
- `node scripts/add-nav-search.mjs` — the Search link in every page's nav (2026-09-28). Idempotent. Run after
  any generator; a regenerated page loses the link until this runs.
- `node scripts/link-jsonld.mjs` — connects every page's JSON-LD into one graph (2026-10-02): the home page
  defines MileCheck once with `@id`s `#org`, `#website`, `#app`; every other page references them; page entities
  get their own `@id`; Highway Report pages get Dataset markup from `data/road-report-<month>.json`. Idempotent.
  **Run last, after any generator and after `tag-store-links.mjs`.** `--check` reports without writing.
- `node scripts/build-search-index.mjs` — rebuilds `search-index.json` for `/search/` from every canonical page.
  Run after adding or renaming pages, before `build-sitemap.mjs`.
- `node scripts/gen-road-conditions-pages.js` — `/road-conditions/<state>/` for all 50 states + the index
  (2026-09-28). Per-state prose in `scripts/road-conditions/states.cjs`.
- `node scripts/add-analytics.mjs G-XXXXXXXXXX` — injects the GA4 tag on every page, with `store_click` and
  `outbound_click` events. Idempotent. Run after generators too.

## Ad review cleanup (added 2026-11-24)
**2026-12-11: ads are off.** Google refused the Ad Manager account for good, Mediavine will not run and
AdSense is off the table, so data/ad-pages.json has `enabled: false`, /ads.txt and the ad check are gone,
and no page loads an ad script. The Nov 24 sections below (cameras, ski, road-conditions, thanksgiving,
move-over-laws, rest-areas) are back in search. The Nov 27 low-click template sections in data/noindex-pages.json
are still noindex.

Google Ad Manager (the Mediavine account) and AdSense denied the site three times with no reason given.
Google's publisher policies bar ads on screens used for alerts or navigation, pages built from other
sites' images, and auto-generated near-duplicate pages. So, while the site is under review:
- Every page under cameras/, ski/, road-conditions/, thanksgiving/, move-over-laws/ and rest-areas/ is
  noindex (the section hubs stay indexed). The list is `leafDirs` in data/noindex-pages.json, applied by
  scripts/noindex-old-reports.mjs in finish-pages, so regenerated pages keep the tag. Noindex pages also
  get no ad script (scripts/add-mediavine.mjs) and drop out of sitemap.xml.
- The homepage preview copy (index-refresh-preview.html, which said "no ads, ever") is deleted.
- App "no ads" lines say "in the app", so nothing reads as a claim that the site has no ads. The mountain
  pages come from the Mountain Visibility generator: keep that wording if they are regenerated.
To undo after approval: remove a section from `leafDirs`, strip its robots meta, rerun finish-pages and
build-sitemap.

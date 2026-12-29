---
published: false
sitemap: false
---

# Site speed (measured Dec 1, 2026; fixes merged in PR #16 on Dec 29)

## What was measured
Local Lighthouse 12, phone setting, median of 3 runs (Google's own PageSpeed API hit its daily limit, and the live site wasn't reachable from the cloud).

| Page | Before | After |
|---|---|---|
| Home | 63 | 98 (layout jump 0.64 to 0.02, main image 4.1s to 2.2s) |
| Article (mile marker 420) | 70 | 97 |
| Caltrans cameras | 59 | 77 (layout jump 0.62 to 0.04) |
| Siskiyou Pass | 71 | 77 |

## What caused it
- The phone menu showed open until the script ran, so every page jumped.
- The map library loaded from an outside server and blocked the page.
- The home page Roy picture was 2 MB.

PR #16 fixed all three (merged Dec 29).

## Still open
1. Map pages: the map library still blocks about 1.5 to 2 seconds. Fixing it means changing the inline map code on about 534 pages. Waits on: Desktop, after the older map PRs (#11, #71, #286) settle.
2. Google Fonts are loaded from Google through style.css. Self-host them. Waits on: Desktop (already in PR #20's A list).
3. The 12 KB app icon loads on every page. Small win.
4. Not checked on a real phone yet.

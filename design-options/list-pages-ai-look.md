---
published: false
sitemap: false
---

# List pages and the AI-look audit (Dec 1, 2026), for Leah's picks

Nothing here changes the live site. These are the picks from the Dec 1 design review. The mockup was a Claude page that wasn't kept, so the picks are written out here. Desktop draws a fresh mockup for Leah before building any of them.

## List-page upgrades, best first
1. **Live status badges on /passes/:** Closed, Chains required or Traction on each card, plus a count. Needs one new endpoint on the server (/passes/status) or about 10 state feeds read in the browser. Same work as page idea 2 in the research notes PR.
2. **State chips and a sort on /passes/:** sticky state chips, default sort Most checked (from GA, at build time), plus A to Z. Stop opening 12 of the cards in a new tab, and give those 12 the "See conditions" link the rest have.
3. **Bigger tap targets on /cameras/:** chips are about 32px tall and the viewer buttons 23 to 38px. Make them 44px, with a small press effect.
4. **Phone menu from 11 items to 7:** Passes, Cameras, Maps, States & provinces, Blog, Search, Get the app. Story, B2B and Pricing move to the footer. About 103 pages change, so it goes after the sources PR (#15).
5. **Price line next to the app buttons** on list pages, with the button always last on the card.
6. **Polish:** even-width numbers, balanced card titles, faded edges on chip rows, article text no wider than about 68 characters on desktop.

Skipped on purpose: add to cart, swatches, hover images, star ratings (no real data for them).

Suggested PR grouping: 1 + 2 together (/passes/), then 3 + 4 + 6 (styles and menu), then 5.

## AI-look audit
- **A:** label the dash display picture "Concept render" on the home page and the dash display post.
- **B:** the home page says 32 passes; /passes/ has 38.
- **C:** one copy pass on about 10 hub intros (stock lines, long dashes).
- **D:** emoji map markers on about 85 pages become drawn icons.

Clean already: no buzzwords, no testimonials, no stock or AI pictures; business mockups are stamped "SAMPLE SCREEN".
Keep on purpose: rounded cards and pill chips, purple park-camera legend, white halo on map labels.
Leah's call: founder name or photo on About.

Suggested PR grouping: A + B + C as one copy PR, D on its own.

## Still open
- Leah picks which list-page upgrades (1 to 6) and which audit fixes (A to D) to build. Waits on: Leah.
- The same AI-look check for the drawbridges and mountain sites hasn't been passed on yet.

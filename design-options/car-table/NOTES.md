# Car table and VIN fill-in

What was wrong, what this changes, what is left, and the picks still open. The full working list is in [GAPS.md](GAPS.md).

## How to finish the table

1. Open `data/tire-sizes-source.json`. Each line is one tire size for one model, a run of years and the trims it came on, with a link to the page that says so.
2. Add a size only after opening its page. The carmaker's own page or brochure is enough by itself. Otherwise use two car guides that agree (`"source_type": "two_guides"`, with the second link in `also_sources`).
3. If two pages disagree, leave the size out and write it down in GAPS.md. A wrong size means chains that don't fit.
4. `"complete": true` means the page shows every size that car came with. `"complete": false` means some may be missing. Leave it off if you don't know.
5. Run `node scripts/build-tire-sizes.mjs`. It stops on a bad line instead of publishing it.

What works fastest: Edmunds lists every trim of one model year on one page (`/make/model/year/trims/`), and cars.com has one page per trim. Order to go in: GMC Yukon, Acadia and Canyon, Chevrolet Tahoe, Suburban, Traverse and Colorado, Ford F-150 2014 to 2017 and Explorer, Ram 2500, Kia Soul and Sportage, then Buick, Cadillac and Lincoln (none yet). GAPS.md lists every missing year.

Ram sold two different trucks as the 1500 from 2019 to 2024, and the government VIN lookup calls both "1500". The page asks which one instead of guessing.

## One table for the website and the app

- **Where it lives:** here, `data/tire-sizes.json`, built from the source file. The site serves it at `/data/tire-sizes.json`.
- **Who owns it:** my suggestion is this repo. Sizes get fixed in one place, and the build stops a bad line.
- **How the app gets it:** my suggestion is to copy the file into the app when a build is made, so it works with no signal, and to fetch a newer one when there is signal.
- **Shape:** year, make, model and size are separate, so other facts about the same car can be joined to them later, such as whether the maker allows chains.

```json
{
  "sizes":   { "Make": { "Model": [[2018, 2019, "Trim name (18 in)", "235/60R18"]] } },
  "only":    { "Make": { "Model": [[2017, 2023, "245/60R18"]] } },
  "partial": { "Make": { "Model": [[2018, 2018]] } }
}
```

A fifth item in a `sizes` line is the rear tire, when front and rear differ. `only` is the cars that came with one size: fill it in. `partial` is the cars where sizes may be missing: show the trim, but don't fill the size.

The table says what size a car came with. It never says chains fit it.

## Leah picks on Desktop

Nothing here is built. Draw each one, show her, then build what she picks. Use a made-up car, not anyone's real one.

**1. A make with no cars for that year.** Today "Rivian" looks the same as every other make for 2018, and the driver finds out only after picking it.
- A: keep it in the list as "Rivian (none for 2018)". If the make is picked first, mark the empty years the same way.
- B: gray it out so it can't be picked.
- C: leave it out of the list.
- **My suggestion: A.** B and C can trap someone who picked the wrong year first, and C looks as if we forgot the make.

**2. Several sizes for one car.** Today it's one more drop-down, "Trim or wheel size", and people miss it.
- A: big buttons, one for each size ("235/60R18, 18 inch wheel, Premium"), with "Not sure" last.
- B: keep the drop-down.
- **My suggestion: A when there are 2 to 4 sizes, B for more.** Trucks can have ten, which is too many buttons on a phone. Nothing is chosen until they tap.

**3. The car isn't in the table.** Today a yellow note tells them to read the tire.
- A: the same note, plus a small drawing of a tire with the size circled, and the cursor already in the tire size box.
- B: the note only.
- **My suggestion: A, but move the cursor only when they typed or picked the car themselves.** If it jumps while the page loads, the phone keyboard pops up over the page. The page already has a tire drawing lower down, so reuse that one.

Check each at 320, 375 and 393 wide, with the A button on normal and largest.

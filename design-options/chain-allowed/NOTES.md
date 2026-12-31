# Chains and socks lookup: the answer page

**Leah picks on Desktop. Nothing here is live, and nothing gets built until she has seen the drawing and said yes.**

A tire size tells you what chain fits the tire. It does not tell you whether the car can take a chain. A 2018 Audi Q5 on 255/45R20 is the plain example used here: chains are sold in that size, and Audi says no.

## For Claude Desktop, in this order

1. Read this file. Merge PR 316 first (wording fix on the live chain pages). It stands on its own.
2. If this folder has no drawing yet, draw the page from the spec below: phone first, then computer. Put the pictures in this PR.
3. Show Leah the pictures and the numbered picks. **Wait for her yes before building.**
4. Build only from the "Verified" list. A line under "Not verified yet" never goes on a live page.
5. Re-open each source link on build day. If the words changed, the page changes.

## What the page answers, in this order

Leah has approved this content: AWD filled in from the VIN or model, a plain "how many, which wheels" line, and "chains required" kept apart from "chains required on all vehicles". Layout and wording are still hers to pick.

1. **Can this car take chains on this tire?** From the carmaker, by year, model and tire size. If the answer is no, say so before any product shows.
   - No: "No regular chains on this tire size."
   - Yes: "Chains are allowed. Put them on the [front or rear] wheels."
   - Not known: "We don't have your carmaker's answer. Look up 'snow chains' in your owner's manual."
2. **Do I have AWD?** From the VIN when it settles it, or from the model when every one sold was AWD. If a model came both ways, say so and show how to check. Never guess.
3. **How many, and which wheels?** A number and a place, like "One pair, rear wheels", from the owner's manual only. If the manual has not been read, say so. If the state's minimum and the manual differ, show both.
4. **What does the sign mean for my car?** Two columns, "The sign says" and "What you do". (My suggestion)
5. **Do my tires qualify?** What to look for on the sidewall, and how much tread. (My suggestion)
6. **Which sock or chain fits?** Shows only when the carmaker allows it. The exact model comes from the maker's own chart.

Sources go at the very bottom with small numbers. Detail sits behind a tap.

## Washington table for an AWD car under 10,000 pounds

| The sign says | What you do |
|---|---|
| Traction tires advised | Nothing required. Traction tires are recommended. |
| Traction tires required | Drive on approved traction tires. No traction tires? Put on chains or an approved alternative. |
| Tire chains required | With traction tires on and all wheels engaged, you don't have to chain up. You must carry chains or an approved alternative. No traction tires? Put them on. |
| Chains required on all vehicles | Put on chains or an approved alternative. AWD does not get you out of this one. |

### When your car can't take chains

This is the answer most pages skip, so it gets its own box:

> Washington still expects you to follow the sign. Carry a chain alternative that is on the State Patrol's approved list **and** that your carmaker allows. If you don't have one and the sign says "chains required on all vehicles", don't go over the pass. Wait, or take another road.

The first two sentences come from WSDOT and the State Patrol. "Don't go, wait, or take another road" is my wording for what is left. (My suggestion)

## Verified

All read December 31, 2026.

| # | What it says, word for word | Where |
|---|---|---|
| 1 | "This applies to MY 2018 vehicles only" | [Audi, May 2018](https://static.nhtsa.gov/odi/tsbs/2018/MC-10145010-9999.pdf), page 1 |
| 2 | Column headings "Model Drivetrain Wheel Tire Chains". Q5 2.0T row: "R20 255/45 R20 101W High Performance **no**". All six Q5 2.0T rows and all three SQ5 rows say "no". | Same, page 5 |
| 3 | "AS EQUIPPED, THIS VEHICLE MAY NOT BE OPERATED WITH TIRE CHAINS, BUT MAY ACCOMMODATE SOME OTHER TYPE OF TIRE TRACTION DEVICE." and "SEE OWNER'S MANUAL FOR DETAILS." | Same, page 2 |
| 4 | "Provided the subject tires can accommodate snow chains, such chains can be used on the front and rear wheels if the vehicle is equipped with Quattro." (the middle is joined from two halves of one paragraph) | Same, page 7 |
| 5 | An earlier version has the same Q5 and SQ5 answers | [Audi, March 2018](https://static.nhtsa.gov/odi/tsbs/2018/MC-10138303-9999.pdf) |
| 6 | Audi's newer notice covers all model years but lists no sizes. It sends dealers to Audi's own system: "Please refer to ELSA for the latest VIN-specific tire chain requirements" | [Audi, December 2019](https://static.nhtsa.gov/odi/tsbs/2019/MC-10169098-0001.pdf), page 1 |
| 7 | Tire chains required, AWD: "Must have traction tires installed. If you don't have traction tires installed, you must install chains or an approved chain alternative. Vehicles with optional four-wheel drive must have all wheels engaged. Drivers who do not chain up must still carry tire chains or an approved chain alternative inside the vehicle in case conditions worsen." | [WSDOT, Tires & chains](https://wsdot.com/travel/real-time/mountainpasses/tiresandchains) |
| 8 | Chains required on all vehicles: "ALL vehicles, even four-wheel or all-wheel drive: Chains or an approved chain alternative are required." | Same |
| 9 | Traction tires required: "Approved traction tires are required. If your vehicle does not have traction tires installed, you will need to install tire chains or an approved chain alternative." | Same |
| 10 | "Even if a manufacturer discourages using tire chains on their vehicles, drivers still must follow Washington traction and chain laws when driving in the state. Several approved chain alternatives are available for vehicles that cannot use chains, and the alternatives meet the chain requirement when used instead of chains." | Same |
| 11 | "A chain alternative must be on the approved WSP list to qualify as meeting the chain requirement." | Same |
| 12 | AWD placement: "If chains are required on all vehicles, state law requires chains be installed on at least one set of two tires (either both front tires or both back tires). However, check your owner's manual or car dealership for specifics" | Same |
| 13 | Tires that qualify: "an eighth of an inch tread and a M&S or All Season label with a Mountain/Snowflake symbol" | Same |

The state's rule behind lines 7 and 13 is [WAC 204-24-050](https://app.leg.wa.gov/WAC/default.aspx?cite=204-24-050) and [WAC 204-24-040](https://apps.leg.wa.gov/WAC/default.aspx?cite=204-24-040) (4/32 inch of tread, which is the same eighth of an inch).

**One mismatch to keep an eye on.** WSDOT's page reads as if a tire needs M+S *with* the mountain/snowflake symbol. The rule reads as M+S *or* the symbol. Until that is settled, the page quotes WSDOT and tells drivers to look for both.

## Not verified yet (stays off any live page)

- Which wheels, and how many, for a 2018 Q5. The US owner's manual has not been read. A claim that page 340 says "two rear wheels only" is unconfirmed, and Audi's notice (line 4) reads differently.
- Whether Audi allows snow socks or a low-clearance device on that car. The notice says "some other type of tire traction device" may fit and points to the manual. It names none.
- The sock model for 255/45R20. A UK size guide lists AS697. The maker's US chart has not been read, and US and Europe can differ.
- Whether AutoSock is on the State Patrol's list for passenger cars today. A March 2020 list names it, but its check marks could not be read.
- California, Oregon and other states. Each gets a table only from its own rules.
- Every car except the 2018 Q5 and SQ5.

## The data file

`carmaker-chain-rules.json` holds 8 rows, all from line 2. It joins `data/tire-sizes.json` on make, model, year and tire size, with the same spelling. It does not edit that file. The car table PR owns that file and the lookup's code.

A missing row means "we don't have your carmaker's answer". It never means yes.

## How to get more carmakers

- **Audi 2018 first.** The same notice lists every 2018 Audi, so the A3 through R8 can be copied from pages 3 to 7.
- **Tesla next.** Its manuals are web pages, one per model, with the tire size and the wheels stated.
- **Then** Subaru, Toyota and Honda manuals, one model and year range at a time.
- **Never** from forums, stores or a chatbot. One wrong "yes" can tear a brake line.
- Everyone else gets the honest "look in your manual" answer, with the words to search for.

## Picks for Leah

1. **How loud is a "no"?** a) red box at the top, products hidden until you scroll. b) a plain sentence. My suggestion: a.
2. **What shows under a "no"?** a) only things the carmaker allows, or nothing. b) low-clearance options with a warning. My suggestion: a. Selling something the carmaker hasn't cleared is how we end up in someone's wheel well.
3. **"The sign says / What you do" table.** a) all four signs. b) only the two chain signs, the rest behind a tap. My suggestion: b, it fits a phone.
4. **"Do my tires qualify?"** a) its own short box. b) a tap inside the table. My suggestion: a, because the AWD exemption depends on it.
5. **Cars we have no answer for.** a) say so and point to the manual. b) leave the line out. My suggestion: a.
6. **"Can't take chains" box.** a) only on a "no" result. b) also as its own short article. My suggestion: a now, b later.

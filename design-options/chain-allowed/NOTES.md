# Chains and socks lookup: the answer page

**Leah picks on Desktop. Nothing here is live, and nothing gets built until she has seen the drawing and said yes.**

A tire size tells you what chain fits the tire. It does not tell you whether the car can take a chain. The proof: **225/65R17** is the example size on our own live chain pages. Subaru sold the 2025 Outback on that exact tire and says it can't use chains. No Subaru since 2010 can.

## For Claude Desktop, in this order

1. Read this file. Merge PR 316 first (wording fix on the live chain pages). It stands on its own.
2. Open the drawing: `mockup.html?car=outback`, then `ioniq5`, `modely` and `unknown`. Add `&open=1` to open the taps and `&tags=0` to hide the purple "My suggestion" tags. Those tags are for Leah and never go live.
3. Show Leah the pictures (`phone-all-four.png` first) and the numbered picks. **Wait for her yes before building.**
4. Build only from the "Verified" list. A line under "Not verified yet" never goes on a live page.
5. Re-open each source link on build day. If the words changed, the page changes.

## What the page answers, in this order

Leah has approved this content: AWD filled in from the VIN or model, a plain "how many, which wheels" line, and "chains required" kept apart from "chains required on all vehicles". Layout and wording are still hers to pick.

1. **Can this car take chains on this tire?** From the carmaker, by year, model and tire size. If the answer is no, say so before any product shows.
   - No: "No regular chains on this car", or "on this tire size" when the carmaker says it by size.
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
| Tire chains required | With traction tires on and all wheels engaged, you don't have to chain up. You must carry chains or an approved alternative. No traction tires? Put on chains or an approved alternative. |
| Chains required on all vehicles | Put on chains or an approved alternative. AWD does not get you out of this one. |

### When your car can't take chains

This is the answer most pages skip, so it gets its own box:

> **Washington:** follow the sign, even if your carmaker discourages chains. **Your carmaker:** no chains. Both count. Never put on chains your carmaker rules out. You need something on the State Patrol's list **and** OK with your carmaker. Can't find one? Wait, or take another road.

The two rules come from WSDOT and the carmaker. "Wait, or take another road" is my wording for what is left. (My suggestion)

Three limits on this box:

- It shows only when the carmaker rules chains out and names no exact product. When the manual names a sock, the page shows the sock instead.
- WSDOT's "even if a manufacturer discourages" line sits in its general section. It is not tied to one sign, so the page doesn't tie it to one either.
- It never tells anyone to fit chains the carmaker rules out.

## Verified

All read December 31, 2026.

| # | What it says, word for word | Where |
|---|---|---|
| 1 | "This applies to MY 2018 vehicles only" | [Audi, May 2018](https://static.nhtsa.gov/odi/tsbs/2018/MC-10145010-9999.pdf), page 1 |
| 2 | Column headings "Model Drivetrain Wheel Tire Chains". Each row ends in yes or no. Every Q5 and SQ5 row says "no". | Same, page 5 |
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

| # | More, word for word | Where |
|---|---|---|
| 14 | "Only install snow chains on the *rear* wheels." and "Use of snow chains is only permitted with certain rim/tire combinations due to technical reasons. Check with an authorized Audi dealer" | Audi Q5 2018 owner's manual, North America, 05.2017, [page 340](https://ownersmanuals2.com/audi/q5-2018-owners-manual-72225/page-342) (third-party copy, edition checked on its back cover) |
| 15 | "Any Subaru vehicle manufactured from Model Year 2010 to the present Model Year cannot use tire chains due to the lack of clearance between the tires and vehicle body." Then: "use of another type of traction device (such as spring chains) may be acceptable if use on your vehicle is recommended by the device manufacturer, taking into account tire size and road conditions. Make certain that any traction device you use is an SAE class S device, and use it on the front wheels only." | [Subaru of America support](https://contactus.subaru.com/knowledgebase/article/1002123/en-us) |
| 16 | "20 in. tires use only AutoSocks (fabric snow chains)." and "Install AutoSock (fabric snow chain) only in pairs and on the rear tires." | [Hyundai 2026 owner's manual, code NE1a](https://ownersmanual.hyundai.com/full_webhelp/NE1a/2026/en_US/id93143121fe0.html) |
| 17 | "18 in., 19 in. tires use AutoSocks (Fabric Snow Chains) if possible, or wire chains less than 0.47 in. (12 mm)." | Same |
| 18 | 2026 IONIQ 5 Limited AWD: 255/45R20. No other 2026 version lists that tire. | [Hyundai specs](https://www.hyundaiusa.com/us/en/vehicles/2026-ioniq-5/compare-specs) |
| 19 | 255/45R20 is in the **697** row. 698 covers other 20 inch sizes, like 255/50R20 and 255/55R20. | [AutoSock US size chart](https://autosock.us/products/autosock-hp697) (a picture on that page) |
| 20 | "Tire chains should only be installed on the rear tires." Table: "19/20, König XG-12 Pro size 252". "Do not use snow chains on the front tires." | [Tesla Model Y manual, US](https://service.tesla.com/docs/Public/OwnersManual/modely/en_us/GUID-94F63B13-EA2C-45D9-83AB-5DCA6295D587.html) |
| 21 | AutoSock is approved in every column: front, rear, and all-wheel drive, and heavier vehicles. No axle limit shown. "Approval does not guarantee compatibility with every vehicle. Consult your vehicle owner's manual" | [State Patrol approved list](https://wsp.wa.gov/wp-content/uploads/2026/09/ATD_Approved-List.png), "Updated as of September 2026" |
| 22 | Traction tires "must be labeled M+S or with the mountain/snowflake symbol on the sidewall" | [State Patrol, equipment rules](https://wsp.wa.gov/driver/vehicle-equipment-requirements/) |
| 23 | 2025 Outback: all-wheel drive standard on all nine trims. Base and Premium: 225/65 R17. | [Subaru, 2025 Outback trims](https://subaru.com/services/vehicles/pdf/trimComparison/2025/OBK) |

**Where two sources disagree**

- **Audi, which wheels:** the 2018 manual (line 14) says rear only. The May 2018 notice (line 4) says front and rear on AWD, if the tires can take chains. An Audi answer shows both behind a tap and picks neither. It changes nothing on a size that is a no.
- **Washington, sidewall:** WSDOT (line 13) reads like you need both marks. The State Patrol (line 22) and the rule say either one. The page says either.
- **Washington, what to carry on AWD:** WSDOT says chains or an approved alternative. The State Patrol page says "tire chains for at least one set of drive tires". The page follows WSDOT. Worth one email to WSDOT before launch.

A rear pair works for Washington too: line 12 asks for one pair, front or back.

## Not verified yet (stays off any live page)

- Whether Subaru or Audi allows snow socks. Subaru says another class S device may be OK, and Audi's notice says some other type of device may fit. Neither names socks. Each needs the owner's manual or a dealer.
- Subaru's owner's manuals, model by model. The support page speaks for all of them, but the rear-wheel-drive BRZ needs its own look.
- Which model years the Tesla page covers. It states none.
- The sign table for cars without AWD. Only the AWD lines have been copied, so the page heads that table "if you have AWD".
- California, Oregon and other states. Each gets a table only from its own rules.
- Every car not in the data file. The Ford in the drawing is a made-up example of "no answer yet".

## The data file

`carmaker-chain-rules.json` holds 14 rows: 1 Subaru (every model since 2010), 8 Audi, 3 Hyundai, 2 Tesla. The Tesla rows need years and full tire sizes before use. It joins `data/tire-sizes.json` on make, model, year and tire size, with the same spelling. It does not edit that file. The car table PR owns that file and the lookup's code.

A missing row means "we don't have your carmaker's answer". It never means yes.

## How to get more carmakers

How many could we honestly cover first? In this order:

1. **Subaru.** One support page answers for every model since 2010. The biggest group of cars for the least work.
2. **Hyundai and Kia.** Their US manuals are web pages, one per model and year, with the tire size, the wheels and socks spelled out.
3. **2018 Audi.** The same notice lists every 2018 Audi with a yes or no per size, pages 3 to 7. Later years need the owner's manual or a dealer.
4. **Tesla.** One web page per model.
5. **Then** Toyota and Honda manuals, one model and year range at a time.

Start with the cars people look up most, not a whole brand. Never use forums, stores or a chatbot. Everyone else gets the honest "look in your manual" page, with the three things to find.

## Picks for Leah

1. **How loud is a "no"?** a) red box at the top. b) a plain sentence. My suggestion: a.
2. **What shows under a "no"?** a) only things the carmaker allows, or nothing. b) low-clearance options with a warning. My suggestion: a. Selling something the carmaker hasn't cleared is how we end up in someone's wheel well.
3. **"The sign says / What you do" table.** a) all four signs. b) only the two chain signs, the rest behind a tap. My suggestion: b, it fits a phone.
4. **"Do my tires qualify?"** a) its own short box. b) a tap inside the table. My suggestion: a, because the AWD exemption depends on it.
5. **Cars we have no answer for.** a) say so and point to the manual. b) leave the line out. My suggestion: a.
6. **"When your car can't take chains" box.** a) only on a "no" result. b) also as its own short article. My suggestion: a now, b later.
7. **Washington first?** a) Washington only at launch. b) wait for California and Oregon. My suggestion: a. The other two follow once their own rules are read.
8. **One dry line on the "no answer" page:** "Your brake lines would prefer it that way." a) keep. b) cut. My suggestion: keep.

# Closed for how long, reopened when

Mockup and notes only. Nothing live reads these files. Leah approves the look and the words before anything is built.

Leah, Dec 30, 2026: "road has been closed for X amount of time. I think that's actually really important to know... how long has it been closed? Okay. When did it open?... I think that we should also incorporate that into the website and into the app."

- `index.html` is the preview: TV boards, pass pages, road pages. Every time in it is a sample.
- `closure-words.js` turns one closure record into the words. The preview runs on it, so the website, the boards and the app can share one set of words.

## The words

| What we know | What we say |
|---|---|
| The DOT gave the time it closed | Closed 3 hr 20 min, since 10:15 PM |
| We only know when we first saw it | Closed since at least 10:15 PM |
| No time we trust | Closed (no time) |
| More than two days | Closed since Dec 11 |
| Closed for winter | Closed for the season since Nov 18 |
| Trucks only | Closed to trucks 2 hr 50 min, since 2:40 AM. Orange, never red |
| Traffic held, from a sign | Traffic held. The sign's reading time, no count |
| The DOT said it opened | Reopened 6:40 AM, was closed 8 hr 25 min |
| It opened, but we don't trust the closing time | Reopened 6:40 AM |
| It dropped off a healthy feed, nobody said it opened | No longer listed as closed, as of 6:40 AM |
| The feed stopped answering | Was closed at our last good check, 5:50 AM |
| It closed again within a day | Closed 1 hr 15 min, since 9:05 AM. Closed again. It had reopened at 6:40 AM |

Reopened lines drop off after 24 hours. Times are the road's own time zone. After 12 hours the day goes in front of the clock time ("since Tue 10:15 PM").

The app says "Cleared" and "likely cleared" today for reports that left a feed. A closure is different from a crash: "cleared" next to a closed road reads as open. Suggestion: closures use the words above, crashes keep "Cleared".

## Leah's picks, with a suggestion for each

1. **A closure drops off the list but nobody says it opened.** Suggest "No longer listed as closed", not "Reopened".
2. **We only know when we first saw it.** Suggest "Closed since at least 10:15 PM".
3. **Trucks only.** Suggest yes to the time, in orange, always "to trucks".
4. **Traffic held.** Suggest no time until a DOT gives one. Signs carry none.
5. **Closed more than two days.** Suggest the date, not hours.

## Where a timer would mislead drivers

- **It isn't a countdown.** "Closed 8 hr" can read as "nearly done". Show no guess of when it opens. If the DOT publishes an estimate, show it as the DOT's.
- **Reopened isn't clear.** Chains, holds and ice can stay. The reopened line always says so.
- **Not on** ramps, single lanes, drawbridge lifts, "intermittent" closures, work that closes nightly, work that hasn't started, or a record whose planned end has passed while it's still listed.
- **A state line gives two answers.** See SR-88 below. Show the time from the DOT on that side, with its name.

## What the feeds really give, read Dec 30, 2026, about 1:46 AM Pacific

Real records that would have gone wrong with a simple timer:

| Record | Trap |
|---|---|
| CA, US-50 full closure | Planned end was 3:30 PM Dec 29. Still listed at 1:46 AM |
| CA and NV, SR-88 / NV-88 | The same closed road: California starts it 5:01 PM, Nevada 7:09 PM |
| CA, I-80 trucks closure, Dec 25 | Planned for 2:15 AM, in place about 2:40 AM. Caltrans gives both |
| FL, flooding on SR-46 | The DOT's start is in November. Our server first saw it Dec 30, and it was gone 48 minutes later. A timer would have said about 40 days |
| FL, drawbridge lifts | Arrive as closures. One was seen for 16 minutes |
| NV, six I-15 ramps | Listed now, start Jan 1, 2027 |
| AZ | 41 of 48 records are typed as closures, most of them planned or ramp work |
| BC | Long roadwork and "utility work" typed as closures |
| MT, WY | "Usually closed in winter" rows with no dates. Not a report that the road is shut today |

### Which states give a real start time

"Tracked" means that crash and hazard start times ran a steady 7 to 25 minutes ahead of our first sighting (`data/alert-latency.json`, Sep 26 to Nov 4). That file leaves closures out, so for closures this is a good sign and not proof.

| Group | Where | Use |
|---|---|---|
| Tracked | AL, CO, CT, FL, GA, LA, MD, MS, NC, NM, NV, NY, PA, WA, WI, Alberta, British Columbia | Count from it when the guard below passes. CO falls back to its "updated" time when the start is blank, which the guard drops |
| Two times | CA | Caltrans' closure start is the plan. Count from its "in place" time (code 1097), end at its "picked up" time (code 1098). CHP times are the call time |
| Looked right, few records | IA | Same guard. Two or fewer closures seen |
| A day, a plan or a posting time | AR, AZ, HI, ID, ME, MO, NH, NJ, OH, OR, SC, SD, TX, VA, VT, WV | Good for a date on a long closure. For hours, say "since at least" |
| Start doesn't follow the event | KY (often ahead of the clock), ND, TN | "Since at least" |
| Start is also used as "updated" | IL, OK | "Since at least" |
| No start at all | DE, MA, MI, RI, WY, and Montana's winter list | "Since at least", or no time |
| Not sorted yet | AK, IN, KS, MN, NE, UT, Manitoba, Ontario, Quebec | "Since at least" until checked |

The guard, for every state: the DOT's start must be an actual time, not in the future, not the same as its "updated" time, not later than our first sighting, and no more than 6 hours before it. Anything else falls back to "since at least". Never use "updated" as the start.

Some of this table comes from reading how our server reads each feed, not from a live closure. Only CA, NV, WA, AZ, NM, BC, WY, MT, UT and OR were read live that night. UT had no closure, and none was found in OR. CO and ID were only partly read.

## The history that exists today

There is already one, on our server. Every 16 minutes or so it reads the US states and four Canadian provinces, and keeps when each report was first seen, last seen and gone, plus the DOT's own times. It started Sep 25, 2026. It skips failed and half-empty reads, so an outage doesn't close a record. The app already shows reports that left a feed in the last 3 hours.

What it lacks for this:

1. **When the closure began,** apart from when the report began. A crash can turn into a closure under the same report.
2. **How it ended.** The DOT said so, the lanes opened, or it only left the list.
3. **24 hours of ended closures.** The list keeps 3 hours.
4. **What kind of time the DOT gave:** actual, planned, or a day.
5. **Two misses before "gone".** Illinois gives reports new ids, and Ohio, Mississippi and Oklahoma can number them by position, so one miss isn't enough. Match on road, direction and miles too.

**Where it should live:** on the server, as an addition to that history. The website, the boards and the app all read it. The website shouldn't keep its own, because GitHub's scheduled jobs run hours late and can't be the clock. The closure pages' rule stays: only a person or the DOT's own words can say "Reopened".

## One record, for the website and the app

```json
{
  "id": "WA-000000",
  "state": "WA",
  "dot": "WSDOT",
  "route": "US-2",
  "direction": "both",
  "fromMile": 64,
  "toMile": 66,
  "place": "Stevens Pass",
  "timeZone": "America/Los_Angeles",
  "kind": "closed",
  "who": "all",
  "status": "closed",
  "dotClosedAt": "2026-12-30T06:15:00Z",
  "dotTimeKind": "actual",
  "firstSeenClosedAt": "2026-12-30T06:27:00Z",
  "dotUpdatedAt": "2026-12-30T09:17:00Z",
  "dotExpectsOpenAt": null,
  "endedAt": null,
  "endedBecause": null,
  "lastGoodCheckAt": "2026-12-30T09:30:00Z",
  "previous": null
}
```

| Field | Values |
|---|---|
| `kind` | `closed`, `held`, `seasonal` |
| `who` | `all`, `trucks` |
| `status` | `closed`, `reopened`, `off_list`, `unknown` (the feed isn't answering) |
| `dotTimeKind` | `actual`, `planned`, `day`, `none` |
| `endedBecause` | `dot_said`, `lanes_open`, `off_list` |
| `previous` | the last closing on the same stretch: `closedAt`, `reopenedAt` |

`reopened` needs `dot_said` or `lanes_open` (the same report now says lanes are open). `off_list` needs two healthy reads in a row without it.

## If Leah says yes, in this order

1. Server: add the fields above and the 24 hour list. App team's repo.
2. Compare a week of its closing times with the DOT pages before any count shows. Start with WA, CA, NV and NM.
3. Website: pass pages and road pages.
4. Boards: after the board work in PR 274 and PR 276 settles.
5. App: same words, same record.

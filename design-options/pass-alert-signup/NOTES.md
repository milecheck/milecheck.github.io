# "Tell me when this pass closes": mockup and what I found

Mockup only, Dec 31, 2026. No live page changed, no form is connected, no email can be sent, nothing changed in MailerLite. This is Claude's suggestion. Leah has not approved it.

Files here: `pass-page.html` (the pass page, tap through every state), `emails.html` (three sample emails), and four pictures. A private note with the numbers that don't belong in a public repo exists outside it.

## The short answer

**My suggestion: don't launch this as a fast closure email. Build the same button as a phone alert in the app first.**

- An email would reach people about 10 to 30 minutes after the road closes at best, and in California closer to an hour. WSDOT says avalanche control delays are typically 30 minutes to two hours, longer in severe weather [1], so some closures would be over before the email is read.
- WSDOT already does this better for I-90. It ended its I-90 texts on Aug 31, 2026 and moved them to phone alerts in its own app [2]. It also sends pass emails [3]. Colorado has I-70 texts [4] and Caltrans has phone alerts [5].
- Email suits something slower, like a Thursday "what to expect on the pass this weekend". Being 20 minutes late doesn't matter there. That people want it is a guess.

## Leah's picks

1. **What do we build?**
   - A. Phone alert in the app for a pass you follow, email later. *My suggestion.* It's quicker, has no charge per message, and the app already sends bridge alerts this way. Road alerts in the app are planned, not built.
   - B. This email, on Snoqualmie only, as a small test for one winter month.
   - C. A weekend pass email through MailerLite, using this same button spot and form.
   - D. Nothing for now.
2. **Where does the button go?** *My suggestion:* right under "Is Snoqualmie Pass open today?", as drawn. The page still answers first. The other choice is above the footer, where today's form is.
3. **What does the button say?** *My suggestion:* "Tell me when this pass closes". When the pass is already closed: "Tell me when it's off the closed list".
4. **Make people confirm by email first?** *My suggestion:* yes. It stops typos and someone signing up a stranger. Some people won't finish.
5. **Offer the Highway Report in the same form?** *My suggestion:* yes, as a second box that starts empty.
6. **Link to WSDOT's own alerts after signup?** *My suggestion:* yes. It sends some people away, but if they're driving today it's the honest answer.

## All the wording

| Where | Words |
|---|---|
| Button | Tell me when this pass closes |
| Button, pass closed | Tell me when it's off the closed list |
| Form title | Get an email when Snoqualmie Pass closes |
| Box 1, starts empty | Email me when WSDOT lists Snoqualmie Pass as closed, and when it's no longer listed. |
| Box 2, starts empty | Also send me the monthly Highway Report. Optional. One email a month. |
| Send button | Sign me up |
| Small print | Emails can be late or miss a closure. Check WSDOT before you leave. Stop any time. How we use your email |
| Bad email | Please check your email address. It needs an @. |
| No box ticked | Tick at least one box so we know what to send you. |
| Didn't send | That didn't go through, so you're not signed up. Please try again. |
| After | Now check your email. We sent a link to you@example.com. Tap it to start your emails. |
| Closure email subject | Snoqualmie Pass eastbound is listed as closed |
| Second email subject | Snoqualmie Pass eastbound is no longer listed as closed |

The full emails are in `emails.html`. They never say a road is "open", because a closure dropping off a list doesn't prove that. They carry no sponsor and no app promotion, so they stay plain alerts.

## Where signup forms show today

Measured in this repo on Dec 31.

- The form is on 729 of 2,130 pages. 293 of those 729 are hidden from search engines.
- 26 of 38 pass pages have it. Missing: Berthoud, Blewett, Echo Summit, Fourth of July, Homestake, Loveland, Mt. Rose, Rabbit Ears, Red Mountain, Soldier Summit, Teton, Togwotee.

| Pages | With the form |
|---|---|
| Blog | 385 of 411 |
| Cameras | 72 of 212 |
| Road conditions | 55 of 70 |
| Passes | 27 of 51 (counts map pages too) |
| Mountains | 23 of 449 |
| Corridors | 22 of 28 |
| Ski, bridges, rest areas, closures, move over laws | none |

Why it's easy to skip:

- **Measured:** it sits just above the footer. Only blog posts have a link to it higher up. It asks for a state as well as an email.
- **Guess:** someone on a pass page wants to know about today, and the form offers a monthly report.
- **Can't tell from what we record:** how many people ever scroll down to it.

## Can we send it fast enough?

Not from the website's timers. From the app's server, fast enough to be useful for long closures, not to promise.

| Step | What I found | Measured or guess |
|---|---|---|
| Website's GitHub timers | Set for every hour or every 3 hours. Really run about 6 to 7 hours apart, 11 or more at worst, once 26 hours | Measured, runs since Nov 11 |
| App's server | Runs every 2 minutes. Used for bridges today, not roads | Read in the code |
| State's own delay | Half within: WA 9 min, CO and NV 10, BC 11, CA 20. Three quarters within: WA, CO and NV 14, BC 15, CA 47. No figures for OR, ID, UT, WY, MT | Measured Sep 26 to Nov 4, crashes and hazards only, `data/alert-latency.json`. Closures could differ |
| A second look, to avoid false alarms | 2 to 4 minutes more | Guess |
| Email delivery | Usually a minute or so, sometimes much longer | Guess |

**Realistic total:** about 10 to 30 minutes in WA, CO, NV and BC, and 25 to 55 in CA. From GitHub timers it would be 4 to 11 hours. So the page says "when WSDOT lists it", with no time promise.

**False alarms are the bigger risk.** A wrong page fixes itself. A wrong email doesn't come back.

- On Dec 25, 364 of 415 California "closures" were false, from one misread lane field. Fixed.
- A planned avalanche notice at Stevens was read as a closure on Dec 23. Fixed.
- Trucks-only closures still show as "Closed". Fix waits in #282.
- Message signs still mark their own spot "Closed". Fix waits in #123.
- The storm road report can run hours late. Fix waits in #293.

**Before any email goes out, I'd want all of these:** #282, #293 and #123 merged. All vehicles closed, not only trucks. The pass itself, not a side road or a sign. Seen on two reads in a row. Planned closures never sent as closed. One closed and one off-the-list email per closure, with a daily cap and an off switch. Two weeks of practice sends to us only, compared with the state's page. #300 has the same open question about when a road really reopened.

## What sending would cost

Sending is the cheap part. My assumptions, not measured: everyone on the list follows the pass that closed, two emails per closure, and 2 closures in a quiet month, 6 in a normal winter month, 15 in a stormy one.

| List | Month | Emails | MailerLite [6] | Amazon SES [7] | MailerSend [8] |
|---|---|---|---|---|---|
| 500 | quiet | 2,000 | $12 | $0.32 | $7 |
| 500 | normal | 6,000 | $25 | $0.96 | $8.50 |
| 500 | stormy | 15,000 | $25 | $2.40 | $22 |
| 5,000 | quiet | 20,000 | $49 | $3.20 | $29.50 |
| 5,000 | normal | 60,000 | $69 | $9.60 | $48 |
| 5,000 | stormy | 150,000 | $69 | $24 | $165 |
| 25,000 | quiet | 100,000 | $179 | $16 | $100 |
| 25,000 | normal | 300,000 | $239 | $48 | $360 |
| 25,000 | stormy | 750,000 | $239 | $120 | $945 |

Monthly billing, before tax, public prices read Dec 30 and 31, 2026. MailerLite is the whole plan price, newsletter included: Comfort up to its cap of 10 emails per subscriber, then Power. MailerSend adds the listed overage to Hobby or Starter, and a bigger plan may cost less. Also read: Resend is $20 for 50,000 [9]. Postmark is $15 for 10,000 [10]. Cloudflare's email service is $0.35 per 1,000 after 3,000, but it's in beta and doesn't handle unsubscribes [11].

**Can MailerLite send this at all?** Yes, technically. A program can create a campaign for one group and send it straight away [12]. But it's built for newsletters. Its terms allow for content checks and account reviews that hold up sending [13], with no promise on speed, and its own price page sends people to MailerSend for this kind of email [6]. I'd keep MailerLite for the Highway Report and use a separate sender for alerts. Nothing was tested by sending.

Not in the table: building it, checking false alarms and answering "you were late" emails. Those will cost more than the sending.

## Consent and privacy

As drawn: two boxes, both empty at the start, one per kind of email. Each email has "Stop Snoqualmie Pass emails", "Stop all closure emails" and "Stop all MileCheck email".

What doesn't fit today's privacy page:

- It says we collect "only the email address". The current form also asks for a state, and alerts would store which pass you follow.
- It says the address is used for "sending the newsletter. Nothing else". Alerts are a new use, so the page has to change before the first signup.
- It still calls the newsletter the Monthly Road Report.
- Confirming by email is off on the current form.
- People already on the Highway Report list didn't ask for closure alerts, so they can't be added.
- There's no postal address. The US rule needs one in commercial email, and a PO box counts [14].

**For the lawyer:**

1. Is a plain closure alert commercial email? Does that change if it carries a sponsor or an app link?
2. New privacy wording: the alert list, the pass followed, any new sending company, and how long we keep it.
3. Is "Emails can be late or miss a closure" enough if someone relies on an alert that's late, wrong or never comes?
4. BC passes and Canadian signups. Canada wants boxes that people tick themselves, apart from general terms, with a record of when and how they agreed [15].
5. Which postal address to use.
6. Visitors in Europe and the UK.

## What I couldn't check

- How long a closure itself takes to show in each state's feed. We've only measured crashes and hazards.
- How often each pass closes in a month. The closure counts are assumptions.
- How many people see the current form.
- Whether people want this. No survey or test exists.
- A real iPhone. The pictures come from a phone-size browser window.

## Sources

1. WSDOT, avalanche control: https://apps.wsdot.wa.gov/travel/operations-services/avalanche-control
2. WSDOT, I-90 text alerts move to its app: https://wsdot.wa.gov/about/news/2026/i-90-text-message-alerts-are-taking-new-route-wsdot-mobile-app
3. WSDOT, travel alert signup: https://wsdot.wa.gov/travel/sign-wsdot-travel-alerts
4. CDOT, I-70 text alerts: https://www.codot.gov/news/2025/april/cdot-expands-text-alert-notifications-i70-mountain-corridor-this-summer
5. Caltrans, QuickMap phone alerts: https://dot.ca.gov/news-releases/news-release-2022-031
6. MailerLite prices: https://www.mailerlite.com/pricing
7. Amazon SES prices: https://aws.amazon.com/ses/pricing/
8. MailerSend prices: https://www.mailersend.com/
9. Resend prices: https://resend.com/pricing
10. Postmark prices: https://postmarkapp.com/pricing
11. Cloudflare Email Service: https://developers.cloudflare.com/email-service/platform/pricing/
12. MailerLite campaign docs: https://developers.mailerlite.com/docs/campaigns.html
13. MailerLite terms: https://www.mailerlite.com/legal/terms-of-service
14. FTC, CAN-SPAM guide: https://www.ftc.gov/business-guidance/resources/can-spam-act-compliance-guide-business
15. CRTC bulletin 2012-548: https://crtc.gc.ca/eng/archive/2012/2012-548.htm

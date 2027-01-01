# Send us a mile marker photo: mockup notes

**Mockup only. Claude's suggestion, not approved by Leah.** Nothing here is live. `page.html` has no form, no file picker and no upload, and search engines are told to skip it.

## Short answer

People could send a photo of a mile marker, with the highway and the number on it. Leah looks at each one before it goes on the site. We could use the photos to check our map, and show the good ones on a page.

Her idea, in her words: "send in pictures of mile markers or like, you know, whatever, and we'll put them on our website", and "we don't even really need to pay them for it".

## Leah's picks

1. **How to start:** A, ask for photos by email for a month, on one page with no upload (my suggestion). B, build the upload page in this mockup. C, nothing for now. We don't know yet if anyone will send one, and A costs almost nothing to find out.
2. **Who can take them:** passengers, or people parked somewhere safe (my suggestion). Most mile markers stand on the shoulder, so "parked" could be read as "pull over". That's why the page also says not to stop on the shoulder for one.
3. **What we ask for:** highway, number and state, with first name optional (my suggestion). No email address, so there is less to look after. The catch is that we can't write back.
4. **Location:** use it only if they tick the box, then delete it (my suggestion). Or never use it, which is simpler, but then a photo can't tell us if a marker is off on our map.
5. **Plates and faces:** cover them or don't use the photo (my suggestion). Someone has to do that by hand.
6. **Approval:** Leah approves every photo before it shows (my suggestion).
7. **Pay:** none, with credit by first name (my suggestion).
8. **Photos we don't use:** deleted within 30 days (my suggestion), or another number.

## All the words in the mockup

| Where | Words |
|---|---|
| Title | Send us a mile marker photo |
| Top | Parked, or riding along? Take a photo of the sign and send it here. We use it to check our map. Driving? Leave it for your passenger, and please don't stop on the shoulder for it. |
| Photo box | Add a photo. One clear photo of the green sign |
| Boxes | Highway. Number on the sign. State. First name, if you'd like credit |
| Tick box, starts empty | Also use where I took the photo to check your map. We delete the location after that. |
| Button | Send photo |
| Under the button | By sending it, you're saying it's your photo and we can show it on our website. How we use your photo |
| Errors | Please add a photo. What does the sign say? |
| What happens | A person looks at every photo before it goes on the site. We take the location out before it goes on the site. If it shows a license plate or a face, we cover it or don't use it. If we don't use it, we delete it within 30 days. Changed your mind? Email us and we'll take it down. |
| Pay | We don't pay for photos. You get our thanks, and your first name under it if you want. |
| After sending | Got it. Thanks, Sam. A person will look at your photo of I-90, mile 51. If we use it, it goes on our mile marker photo page with your first name. |
| Photo page | Mile marker photos from drivers and passengers. Real signs, sent in by people who passed them. Each one helps us check our map. |
| Leah's screen | New photo to check. Nothing goes on the site until you press Use it. Use it. Don't use it, delete it |

Every photo in the mockup is our own drawing. Sam and Alex are made up. So is "about 20 feet".

## Privacy page: proposed wording

**Not added anywhere.** It belongs in the "Our Website" section of the privacy page (the milecheck-privacy repo), and it has to be live before the first photo arrives, by email or by upload. Change the 30 days if Leah picks another number.

> **Mile marker photos:** if you send us a photo of a mile marker, we keep the photo, the highway, the number and the state you give us, and your first name if you add it. A photo can also carry the place and time it was taken. We use the place only if you say we can, to check our map, and then we delete it. We remove that hidden information before a photo goes on our website. We look at every photo first, and we cover license plates and faces or don't use the photo. We delete photos we don't use within 30 days. To have a photo taken down or deleted, email info@milecheckapp.com.

If we start by email, add: "If you email us a photo, we also receive your email address. We use it only to reply about your photo."

The privacy page now says precise location and trip history never leave the phone. That is about the app, and it stays true here, because this is the website and the person chooses to send the photo. It would not stay true for the next idea.

## Open idea: GPX files from drives

Leah said "GSX data from driving". We think she means GPX, a common file that records a drive, but she hasn't confirmed it. Nothing in the mockup asks for one.

- **What it could do:** compare where a road and its markers are on our map with where people really drove.
- **What it can't do:** a GPX file normally has places and times. It doesn't say which sign was where, or whether the road is in bad shape.
- **The catch:** it usually starts at someone's home, and shows when they left and how fast they drove. That's far more private than a photo of a sign.
- **If we ever do it (my suggestion):** cut off the first and last few miles on the person's own device before anything is sent, drop the times, and keep only what we need to check the map.
- The app's side of this, like a "share this drive" button, is being handled separately. It would need its own privacy wording.

## How others do it

Mapillary collects street photos from the public and says it blurs faces and license plates automatically. If this ever gets popular, people may expect that from us too. By hand is fine for a handful a week, not for hundreds.

## Questions for the lawyer

- Is one sentence under the button enough permission to show someone's photo, or do we need terms?
- What do we do about photos sent by someone under 18?
- Does a photo with a location change what we have to say under state privacy laws?

## What I didn't check

- What storing and uploading photos would cost, or which service would do it
- How to keep out junk, spam and worse, which any open upload page gets
- Whether anyone wants to send photos. That's a guess until we ask.
- A real iPhone. The screens were checked at 390 and 320 wide in a desktop browser.

## Sources

1. MileCheck privacy page, "Last updated December 2026", read January 1, 2027.
2. Mapillary, technology page: https://www.mapillary.com/technology

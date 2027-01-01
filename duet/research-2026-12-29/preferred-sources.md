---
published: false
sitemap: false
---

# Google Preferred Sources for milecheckapp.com (checked Dec 1, 2026)

## Verdict

Worth doing, small payoff. It's a cheap, one-file change.

- **What it does:** a person who ticks MileCheck as a preferred source sees more MileCheck articles in Top Stories. In AI Mode and AI Overviews, MileCheck links get a "preferred" mark for that person. It affects only people who tick it.
- **Who qualifies:** any domain or subdomain, not just news sites. It's available globally for Top Stories. Google says sites that aren't updated regularly may not show. MileCheck has about 372 dated article pages, so it should be fine.
- **AI features:** MileCheck needs to be included in generative AI features in Search Console. That's on by default unless someone opted out.
- **Couldn't confirm:** the link opens a Google sign-in, so I couldn't see whether milecheckapp.com is selectable. Leah can tap the link while signed in to check.

## The link

https://www.google.com/preferences/source?q=milecheckapp.com

## Proposed change (not opened as a PR)

One file: `assets/site-nav.js`, loaded on 1,538 pages. It already adds a sitewide footer link, so this copies that pattern.

- **Footer, every page:** adds the link "Add MileCheck as a preferred source on Google".
- **Articles only:** pages with Article, BlogPosting or NewsArticle JSON-LD get a small band above the footer. It reads "See more MileCheck road and pass updates in Google Top Stories", with a 44px button.
- **Page weight:** a plain link. It doesn't load Google's optional button script, so nothing is added.
- **New tab:** the existing new-tab rule applies to it automatically.
- **Overlap:** none with open PRs 10 to 15. None of them touch site-nav.js, style.css or the tests.
- **Before push:** bump the `?v=` cache query and add a test case in `scripts/tests/site-nav.test.mjs`.

Not built yet. Desktop can build it from this description.

## Source

Google Search Central's preferred sources guide (updated 2026-09-18).

## Still open
1. Leah taps the link while signed in to Google to see whether milecheckapp.com can be picked.
2. Build the footer link and article band. Waits on: Leah's yes.

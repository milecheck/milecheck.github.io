// finish-pages.mjs — the post-generator steps, in the one order that works (2026-10-08).
// Every generator writes bare pages; these scripts add the shared extras (sponsor slot, map
// kit, store-link tags, email signup, Search link, desktop QR box, footer link, linked
// JSON-LD). Run this after ANY generator instead of remembering the list. Each step is
// idempotent, so on an up-to-date site a run changes nothing.
//
//   node scripts/finish-pages.mjs              # all steps
//   node scripts/finish-pages.mjs --pages-only # skip build-search-index + build-sitemap
//                                              # (site-wide files; build-sitemap needs git history)
//
// link-jsonld runs LAST or the Dataset/@id markup is wiped.
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const PAGES_ONLY = process.argv.includes('--pages-only');
const STEPS = [
  'add-seo-fixes.mjs', // titles, descriptions, img sizes, dates (data/seo-meta.json, data/article-dates.json)
  'add-sponsor-slots.mjs', 'remove-web-sponsor-slots.mjs', 'add-map-kit.mjs', 'tag-store-links.mjs', 'add-related-links.mjs', 'add-question-links.mjs', 'add-report-links.mjs', 'add-app-block.mjs', 'camera-map-first.mjs', 'add-i4-camera-links.mjs', 'add-new-corridor-links.mjs', 'add-mountain-card.mjs', 'add-guide-sections.mjs', 'add-month-numbers.mjs', 'add-signup-band.mjs',
  'add-signup-ctas.mjs', 'add-report-state-picker.mjs', 'add-gear-cards.mjs', 'add-affiliate-tracking.mjs', 'add-nav-search.mjs', 'add-desktop-qr.mjs', 'add-data-sources-link.mjs', 'add-api-link-block.mjs', 'add-state-map-links.mjs', 'add-mile-finder-media.mjs', 'add-camera-route-filter.mjs', 'add-camera-source-links.mjs', 'add-camera-card-app.mjs', 'add-premium-line.mjs', 'add-city-cameras.mjs', 'add-state-corridor-links.mjs', 'add-browser-style-version.mjs', 'add-site-nav.mjs', 'add-new-tab.mjs', 'add-openmb-attribution.mjs', 'add-page-facts.mjs', 'add-page-guides.mjs', 'add-mediavine.mjs',
  'add-footer-hub.mjs', 'add-sponsor-bar.mjs', 'noindex-old-reports.mjs', 'fix-lang-hreflang.mjs', 'add-social-tags.mjs',
  'add-legal-footer.mjs', // road-safety line + Terms, Do Not Sell, Contact, Accessibility links in the footer (2026-12-01)
  ...(PAGES_ONLY ? [] : ['build-search-index.mjs', 'build-sitemap.mjs']),
  'add-chain-coverage.mjs', // where chain alerts are unavailable (2026-12-31)
  'sky-road-pages.mjs', // /closures/ and state road conditions: her order and the sky look (2026-12-30). After every add-* step.
  'sky-search-page.mjs', // /search/ and 404.html: the sky look (2026-12-31).
  'states-list.mjs', // states and provinces as one plain list (2027-01-01). Before the sky look.
  'sky-hub-pages.mjs', // the eight main list pages: the sky look, redesign batch 1 (2026-12-31).
  'sky-article-pages.mjs', // blog articles in the sky look (2027-01-01).
  'gen-ask-roy-page.mjs', // /ask-roy/, built on the finished /search/ shell, and the links to it (2026-12-31).
  'sky-mile-pages.mjs', // the two "where is my phone" pages: sky look and street answer, on the finished /search/ shell (2026-12-31).
  'add-near-states.mjs', // state maps show alerts in every place in view (2026-12-31). After sky-road-pages.
  'add-footer.mjs', // one short footer, grouped by who it is for (2027-01-01). After every step that builds a page.
  'add-skip-link.mjs', // "Skip to content" link after <body> (2026-12-01)
  'add-analytics.mjs',
  'link-jsonld.mjs',
  'ga4-check.mjs',
  'check-mediavine.mjs', // fails the run if any page has the wrong ad markup (data/ad-pages.json)
  'check-page-structure.mjs', // fails the run if a page is doubled or its <html> tag is cut off (Leah 12/22)
];
for (const step of STEPS) {
  if (!existsSync(resolve(SITE, 'scripts', step))) throw new Error(`missing scripts/${step}`);
  console.log(`— ${step}`);
  execFileSync(process.execPath, [`scripts/${step}`], { cwd: SITE, stdio: 'inherit' });
}

# milecheckapp.com site repo

- Ads are off (Leah 12/11/2026: no Mediavine, no AdSense). There is no ads.txt and no ad check. The pre-push hook in `.githooks/` checks that every page keeps its GA4 tag and carries no ad script (in a fresh clone run `git config core.hooksPath .githooks`). Never push with `--no-verify`.
- Highway Report: the "See your state's report" picker goes in the first screen, right under the opening paragraph (Leah 12/21/2026: "it was hard to see where to pick a state"). `scripts/add-report-state-picker.mjs` (run by `finish-pages.mjs`) adds it to every national report from November 2026 on, built from that month's states folder. Don't move it lower on the page.

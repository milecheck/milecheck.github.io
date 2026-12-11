# milecheckapp.com site repo

- Ads are off (Leah 12/11/2026: no Mediavine, no AdSense). There is no ads.txt and no ad check. The pre-push hook in `.githooks/` checks that every page keeps its GA4 tag and carries no ad script (in a fresh clone run `git config core.hooksPath .githooks`). Never push with `--no-verify`.

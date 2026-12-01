# milecheckapp.com site repo

- Before every push, run `node scripts/check-ads.mjs --live` and fix anything it reports (ads are MileCheck's #1 income; the pre-push hook in `.githooks/` and the `ad-check` workflow enforce it; in a fresh clone run `git config core.hooksPath .githooks`). Never push with `--no-verify`.

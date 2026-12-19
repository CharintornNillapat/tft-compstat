# T045 build report: patch labels and set name as data

- **Task:** T045, phase 009, branch `phase-009-patch-as-data` (cut from `main` at `fe23a5d`), nothing committed
- **Spec:** `workflow/stages/01_spec/output/task-T045-spec.md`, owner decisions D1 to D6 all A
- **Date:** 2026-12-19

## Files changed (16 target files)

| File | Change |
|---|---|
| `data/curated/patch-releases.json` | new, LF, the five rows of spec 5.1 |
| `src/lib/sync/patches.ts` | rewritten (CRLF kept): data file import, `parsePatchReleases`, `formatPatchReleases`, `releaseDateFromDailyGames`, `PATCH_RELEASES_FILE` |
| `src/lib/sync/patches.test.ts` | new, LF, 12 tests |
| `src/lib/static/cdragon.ts` | `setDisplayName(number, ...names)`, `SnapshotOptions.setName`, `SET_NAMES` removed |
| `src/lib/static/cdragon.test.ts` | one test rewritten, one expectation changed, one test added |
| `src/lib/static/metatft-static.ts` | set name line uses the shared function with the lookup's name only |
| `src/lib/static/metatft-static.test.ts` | one test added |
| `scripts/lib/meta-feed.ts` | `setName` on the lookup, new `fetchDailyGames` (LF kept) |
| `scripts/sync-static.ts` | lookup name passed to the CommunityDragon snapshot, outage warning reworded |
| `scripts/sync-meta.ts` | `planPatchRelease`, `New patch` line, dry-run summary and write line |
| `scripts/rederive.ts` | comment line 4 only (LF kept) |
| `src/lib/curated/patch-consistency.test.ts` | import, header comment, one message |
| `README.md` | line 213 |
| `context/architecture.md` | line 390 and section 6.4 |
| `AGY_LOG.md` | new T045 entry above T044 |
| `docs/audit/task-ledger.md` | Backlog line 41 reworded, one follow-up row, new Phase 009 table with the T045 row (Commit cell empty) |

Plus this report and its logs under `workflow/stages/02_build/output/logs/`. `git diff --stat` (without `phase-report.md`): 14 tracked files, 281 insertions, 64 deletions; no whole-file ending rewrite (checked with `git ls-files --eol`: CRLF files stayed CRLF, `meta-feed.ts` and `rederive.ts` stayed LF, the two new files are LF).

## Tests added, fail then pass

- **Red** (tests only, before any source edit and before the data file existed), targeted Vitest on `patches.test.ts`, `cdragon.test.ts`, `metatft-static.test.ts`, `patch-consistency.test.ts`, `derive.test.ts`: exit 1, `Test Files  3 failed | 2 passed (5)`, `Tests  16 failed | 64 passed (80)`, as the spec predicts. Reasons:
  - `patches.test.ts`, 12 failed: `parsePatchReleases`, `formatPatchReleases`, `releaseDateFromDailyGames` "is not a function", `The "path" argument must be of type string. Received undefined` (no `PATCH_RELEASES_FILE`), and "keeps every release the code table had" on the missing `source` field.
  - `cdragon.test.ts`, 3 failed: `expected 'Enchanted Wilds' to be 'Set 18'`, the set snapshot name, and `expected 'Space Gods' to be 'Galaxies Reborn'`.
  - `metatft-static.test.ts`, 1 failed: `expected '  ' to be 'Set 19'`.
  - `patch-consistency.test.ts` and `derive.test.ts` passed on both sides.
  - Log: `logs/T045-red.log`.
- **Green** after the change, same five files: exit 0, `Test Files  5 passed (5)`, `Tests  80 passed (80)`. Log: `logs/T045-pass.log`.

## Gates

Log paths are under `workflow/stages/02_build/output/`.

| # | Command | Result | Log |
|---|---|---|---|
| 1 | targeted Vitest, 5 files, before the change | exit 1, 3 files failed, 16 failed, 64 passed (80) | `logs/T045-red.log` |
| 2 | same, after the change | exit 0, 5/5 files, 80/80 | `logs/T045-pass.log` |
| 3 | node forms of `pnpm check`: next typegen, tsc, eslint, vitest, knip | each exit 0; Vitest `61 passed (61)` files, `711 passed (711)` tests | `logs/T045-check.log` |
| 4 | `next build` | exit 0, `Generating static pages using 11 workers (39/39) in 4.6s` | `logs/T045-build.log` |
| 5a | `scripts/sync-meta.ts --dry-run` | exit 0, details below | `logs/T045-dryrun-meta.log` |
| 5b | `scripts/sync-static.ts --dry-run` | exit 0, details below | `logs/T045-dryrun-static.log` |
| 5c | `git status --short -- data/curated` | only `?? data/curated/patch-releases.json` (the new file); nothing under `data/curated/19/` | n/a |
| 6 | live date probe, scratch file in the Builder's own folder, deleted afterwards | exit 0, output below | `logs/T045-probe.log` |
| 7 | `grep -rn "SET_NAMES\|Add a row per patch\|adding a patch to\|to src/lib/sync/patches.ts" src scripts context/architecture.md README.md` | no output (grep exit 1) | n/a |
| 8 | `git status --short` | only target files, the Lead's ` M docs/audit/phase-report.md` and the untracked spec; `file` reports no CRLF in the two new files | list below |
| 9 | em dashes on added lines of `git diff -U0` (phase-report excluded) and in the two new files and this report | 0, 0, 0 (the grep was checked to find an em dash on a test string) | n/a |

### Dry run lines

5a: `Set 19, patch 19.2: 73,648 games, 94 unit and 143 item rows.` No `New patch` line, because 19.2 is in the file. Ends `Dry run: everything valid, nothing written. Would write 2 tier lists and 25 comps, and the augment tier list.` The summary has no `add patch` clause. The feed was still on 19.2, so the 19.3 branch of `planPatchRelease` was not reached.

5b: `Reading set 19 from MetaTFT: CommunityDragon 16.24 lists sets up to 18.`, then `Set 19 · Set 19 (TFTSet19), game data 16.24.1` (50 traits, 90 champions, 159 items), `TFT Academy cross-check: 0 mismatches (90 champions, 50 traits, 152 shared items compared).`, `Dry run: nothing written.`

### Gate 6 output (2026-12-19, MetaTFT `updated` 06:16 UTC)

```
2026-12-19T06:16:55.747Z 8 days
19.2 2026-12-15
19.1 throws: Patch 19.1 has games on every day MetaTFT's daily counts cover (8 days), so its release date cannot be read from them. Add {"set":19,"patch":"19.1","released":"YYYY-MM-DD","source":"hand"} to data/curated/patch-releases.json by hand.
19.3 throws: MetaTFT's daily game counts list no games on patch 19.3 yet. Retry in a moment.
```

19.2 reads 2026-12-15, its release date. This is the spec's expected result: `updated` is before 2026-12-22 UTC.

## `git status --short`

```
 M AGY_LOG.md
 M README.md
 M context/architecture.md
 M docs/audit/phase-report.md
 M docs/audit/task-ledger.md
 M scripts/lib/meta-feed.ts
 M scripts/rederive.ts
 M scripts/sync-meta.ts
 M scripts/sync-static.ts
 M src/lib/curated/patch-consistency.test.ts
 M src/lib/static/cdragon.test.ts
 M src/lib/static/cdragon.ts
 M src/lib/static/metatft-static.test.ts
 M src/lib/static/metatft-static.ts
 M src/lib/sync/patches.ts
?? data/curated/patch-releases.json
?? src/lib/sync/patches.test.ts
?? workflow/stages/01_spec/output/task-T045-spec.md
?? workflow/stages/02_build/output/task-T045-build.md
```

`docs/audit/phase-report.md` was modified before this task and was not touched by it.

## Differences from the spec

None in code, tests or doc text; every hunk applied from the spec text. Notes:

1. Gate 5 says `git status --short -- data/curated` "stays empty". It shows the one new file `data/curated/patch-releases.json`, which is the task's own deliverable. Nothing under `data/curated/19/` changed.
2. The spec's code fences swallow the closing fence onto the last code line (`]```` and `});```` in the file); the fence characters were left out of the written files.
3. Date probe: run at `updated` 2026-12-19, not 2026-12-18; still inside the 8-day window for 19.2 (day 5), as the spec expects.

## Not done

- Review, commit and merge. The work commit should carry the trailer `AGY-Task: T045`.
- The 19.3 branch (`planPatchRelease` adding a row, the `New patch` line, the write) ran only in unit tests of `releaseDateFromDailyGames` and `formatPatchReleases`; `planPatchRelease` and `fetchDailyGames` have no unit test and were not exercised live, since the feed is still on 19.2. The probe exercised `fetchDailyGames` against the real endpoint. Ledger follow-up row added: check the first job-added row at 19.3.
- The job-written row is not run end to end (a real run writes the file; not allowed here).
- T046, `header-meta.ts:40`, Backlog line 42 (D4), the live Set 18 delete: out of scope.
- No live write of any kind was run.

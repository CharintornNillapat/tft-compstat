# Review: T045 Patch labels and set name as data

## Round 1

### 1. Metadata

- Task: T045
- Date: 2026-12-19
- Round: 1
- Reviewer role: strict (`TFT Strict Reviewer`; pause-list hits `scripts/sync-meta.ts`, `scripts/sync-static.ts`, `scripts/lib/meta-feed.ts`, and a Production touch point)
- Verdict: APPROVED
- Branch: `phase-009-patch-as-data` at `fe23a5d`, uncommitted work
- Target files: new `data/curated/patch-releases.json`, `src/lib/sync/patches.test.ts`; modified `src/lib/sync/patches.ts`, `src/lib/static/cdragon.ts`, `src/lib/static/metatft-static.ts`, `scripts/lib/meta-feed.ts`, `scripts/sync-static.ts`, `scripts/sync-meta.ts`, `scripts/rederive.ts`, `src/lib/static/cdragon.test.ts`, `src/lib/static/metatft-static.test.ts`, `src/lib/curated/patch-consistency.test.ts`, `README.md`, `context/architecture.md`, `AGY_LOG.md`, `docs/audit/task-ledger.md`

### 2. Summary

Patch release dates move from a code table to `data/curated/patch-releases.json`, checked at import by `parsePatchReleases`; when the MetaTFT feed reports a label the file lacks, `sync:meta` dates it from MetaTFT's daily game counts and adds the row, or stops with the exact hand row when it cannot. `SET_NAMES` is removed and the set name comes from MetaTFT's `_metadata.setName` on both static paths, with CommunityDragon's own name on a lookup outage. Every code and test file is byte-identical to the scratch copy verified for the spec, and docs, ledger and log match the spec's replacement text.

### 3. Contracts and invariants

| Contract | Result |
|---|---|
| Code and tests match spec section 5 and 6 | Pass. `cmp` of all 11 code and test files against the spec's verified scratch copy: identical bytes. Docs diffs (`README.md:213`, `scripts/rederive.ts:4`, `context/architecture.md:390` and §6.4) are the spec text word for word |
| No hidden fallback (AGENTS.md, architecture §6.4) | Pass. No default rows in code: `PATCH_RELEASES = parsePatchReleases(releasesJson)` (`src/lib/sync/patches.ts:79`), and a malformed, misfiled, undated, duplicated or out-of-order row throws at import (red-run tests prove each message). An unknown match still reads `"<set>.?"`, unchanged. `setDisplayName` reads a missing or internal name as `Set <number>`, which names the gap rather than inventing a title |
| Job cannot write a wrong row on a non-patch day | Pass. `planPatchRelease` returns before any request when the feed's label is already in the file (`scripts/sync-meta.ts:1038`); the dry run on 19.2 printed no `New patch` line |
| Job cannot write a bad file on patch day | Pass. The new row goes through `formatPatchReleases`, which runs `parsePatchReleases` on the combined rows (`src/lib/sync/patches.ts:72`), inside `planPatchRelease` before any plan is built or file written; a label outside the set, a date not after the previous patch, or a duplicate stops the run. `fetchDailyGames` refuses counts for another set (`scripts/lib/meta-feed.ts:227-231`); `releaseDateFromDailyGames` refuses no games and a label on the oldest day. The workflow's "Build against the changed files" step (`.github/workflows/sync-meta.yml:112-114`) also stands between any file and the commit |
| Write order | Pass. The release file is written after tier lists, comps and augments (`scripts/sync-meta.ts:1217-1223`); a dry run returns before it (`:1185-1196`) |
| `tft_sets.is_active` never flipped | Pass. No added or removed line contains `is_active`; the snapshots' `is_active: true` lines are unchanged context |
| No `.github/workflows/` change | Pass. `git diff --quiet HEAD -- .github` exit 0. `git add data/curated` and the `--untracked-files=all -- data/curated` check already cover the root file |
| Set name, D5 A | Pass. CommunityDragon path: `setDisplayName(setId, options.setName, cdSet.name)` (`src/lib/static/cdragon.ts:443`); `fetchLookup` returns `setName` only on success, so an outage falls to CommunityDragon's name (`scripts/sync-static.ts:82-86`). MetaTFT path: `setDisplayName(setId, metadata.setName)` (`src/lib/static/metatft-static.ts:233`). Static dry run: `Set 19 · Set 19 (TFTSet19)`, today's name unchanged |
| D2 A, D3 A, D4 A | Pass. All three `patch-consistency.test.ts` checks stay and read the data file; Set 17 and 18 rows kept; Backlog line 41 reworded exactly as spec section 7; line 42 untouched |
| Line endings | Pass. `git show HEAD:` blobs are LF for every file and the working copies are CRLF checkouts (`core.autocrlf=true`), except `scripts/lib/meta-feed.ts` and `scripts/rederive.ts`, which are LF in the working copy (316 and 73 LF lines, 0 CRLF), as they were before the task. Git's "LF will be replaced by CRLF" warning only concerns checkout; the committed blobs stay LF. The two new files are LF only (7 and 120 lines, 0 CRLF). Only `patches.ts` shows as a whole-file change, because its content was rewritten |
| `AGY_LOG.md` | Pass. Template fields all present, repo-relative paths only, `Deployed: no`, trailer noted for the commit |
| Ledger | Pass. Phase 009 table with the T045 row and an empty Commit cell for the Lead; follow-up row appended after the last Backlog row |
| Zero em dashes | Pass. 0 on added lines of the tracked diff (excluding the Lead's phase report), 0 in both new files, 0 in the build report |

### 4. Gates run

All from the repo root unless stated, `NO_COLOR=1`, foreground. Logs under `workflow/stages/03_review/output/logs/` (gitignored, `.gitignore:45`).

| # | Command | Result | Wall | Exit | Log |
|---|---|---|---|---|---|
| 1 | Red, in a scratch copy (section 5): `node node_modules/vitest/vitest.mjs run src/lib/sync/patches.test.ts src/lib/static/cdragon.test.ts src/lib/static/metatft-static.test.ts src/lib/curated/patch-consistency.test.ts src/lib/sync/derive.test.ts` | `Test Files 3 failed / 2 passed (5)`, `Tests 16 failed / 64 passed (80)` | 2 s | 1 | `T045-red.log` |
| 2 | Same command in the repo | `Test Files 5 passed (5)`, `Tests 80 passed (80)` | 2 s | 0 | `T045-green.log` |
| 3a | `node node_modules/next/dist/bin/next typegen` | clean | 1 s | 0 | `T045-typegen.log` |
| 3b | `node node_modules/typescript/bin/tsc --noEmit` | clean | 3 s | 0 | `T045-tsc.log` |
| 3c | `node node_modules/eslint/bin/eslint.js` | clean | 13 s | 0 | `T045-eslint.log` |
| 3d | `node node_modules/vitest/vitest.mjs run` | `Test Files 61 passed (61)`, `Tests 711 passed (711)` | 10 s | 0 | `T045-vitest.log` |
| 3e | Same, second run (determinism) | `61 passed (61)`, `711 passed (711)` | 9 s | 0 | `T045-vitest2.log` |
| 3f | `node node_modules/knip/bin/knip.js` | no findings | 2 s | 0 | `T045-knip.log` |
| 4 | `node node_modules/next/dist/bin/next build` | `Generating static pages using 11 workers (39/39)` | 16 s | 0 | `T045-build.log` |
| 5a | `node node_modules/tsx/dist/cli.mjs --conditions=react-server --env-file-if-exists=.env.local scripts/sync-meta.ts --dry-run` | `Set 19, patch 19.2: 74,488 games, 94 unit and 143 item rows.`; no `New patch` line; `Dry run: everything valid, nothing written. Would write 2 tier lists and 25 comps, and the augment tier list.` | 7 s | 0 | `T045-sync-meta-dry.log` |
| 5b | `node node_modules/tsx/dist/cli.mjs --conditions=react-server --env-file-if-exists=.env.local scripts/sync-static.ts --dry-run` | `Set 19 · Set 19 (TFTSet19), game data 16.24.1`; `TFT Academy cross-check: 0 mismatches`; `Dry run: nothing written.` | 3 s | 0 | `T045-sync-static-dry.log` |
| 6 | Spec gate 6 probe from a scratch file in my own OpenBot folder (deleted after), repo as working directory | `2026-12-19T06:20:57.545Z 8 days`; `19.2 2026-12-15`; 19.1 throws the "has games on every day ... (8 days)" message with the hand row; 19.3 throws "list no games on patch 19.3 yet" | 2 s | 0 | `T045-probe.log` |
| 7 | `grep -rn "SET_NAMES\|Add a row per patch\|adding a patch to\|to src/lib/sync/patches.ts" src scripts context/architecture.md README.md` | no output | <1 s | 1 | none |
| 8 | `git status --short` | the 14 targets plus `?? data/curated/patch-releases.json`, `?? src/lib/sync/patches.test.ts`, the Lead's ` M docs/audit/phase-report.md`, the spec and the build report; identical before and after gates 4 to 6 | <1 s | 0 | none |
| 9 | Em dash count on added lines and new files | 0 | <1 s | 0 | none |

`.env.local` was loaded by tsx and Next only; it was not opened or printed.

### 5. Checks

- **Independent red run.** `git stash` is forbidden by this order, so step 6 ran in a copy outside the repo: the working tree copied with robocopy (no `.git`, `node_modules` joined, no `.env*`), then `src/lib/sync/patches.ts`, `src/lib/static/cdragon.ts`, `src/lib/static/metatft-static.ts`, `scripts/lib/meta-feed.ts`, `scripts/sync-static.ts` and `scripts/sync-meta.ts` restored from `git show HEAD:` and `data/curated/patch-releases.json` removed. Failures: 12 in `patches.test.ts` (`formatPatchReleases is not a function`, `parsePatchReleases is not a function`, `releaseDateFromDailyGames is not a function`, `The "path" argument must be of type string`), 3 in `cdragon.test.ts` (`expected 'Enchanted Wilds' to be 'Set 18'`, `expected 'Space Gods' to be 'Galaxies Reborn'`, the snapshot set name), 1 in `metatft-static.test.ts` (`expected '  ' to be 'Set 19'`). Repo status was not touched.
- **Day-1 rule across a day boundary.** The spec checked 19.2 at `updated` 2026-12-18; today's probe at 2026-12-19 still gives 2026-12-15 (now day 5). The UTC-date reading of `updated` holds on two consecutive days.
- **Citations verified.** `scripts/sync-meta.ts:1037-1049` (planPatchRelease), `:1107-1110` (call after the static-data check), `:1185-1196` (dry-run summary), `:1217-1223` (write); `src/lib/sync/patches.ts:43-79`, `:112-128`; `scripts/lib/meta-feed.ts:166`, `:206-234`; `scripts/sync-static.ts:56-88`, `:132-141`; `src/lib/static/cdragon.ts:130-142`, `:290-295`, `:443`; `src/lib/static/metatft-static.ts:233`; `.github/workflows/sync-meta.yml:76-125`.
- **Pause-list compliance.** The three pause-list files change only as spec section 5 states; owner `go` on 2026-12-19 covers them. No other pause-list path changed.
- **Scope.** No file outside the targets, bookkeeping and the Lead's phase report. `data/curated/19/` and fixtures unchanged.
- **Builder's point 1 (gate 5 wording).** The spec is wrong, not the build: `git status --short -- data/curated` was always going to show the task's own new file. The intended check holds: the status list is identical before and after both dry runs, and nothing under `data/curated/19/` changed.
- **Builder's point 2 (no unit test for `planPatchRelease` and `fetchDailyGames`).** Acceptable, not blocking. The spec did not ask for them (section 6), and the parts that decide what lands in the file are tested: the known-label early return is one line, the date comes from `releaseDateFromDailyGames` (3 tests), and the file text from `formatPatchReleases`, which re-checks every row (7 tests). `fetchDailyGames` ran against the real endpoint today, including the set check path's parse. The remaining untested glue (picking `feed.rows[0]`, the set-mismatch throw) can only stop the run, not write a wrong row, and the workflow builds before it commits. Logged as a follow-up below, with the existing 19.3 ledger row as the first live proof.
- **Builder's point 3 (stray fences).** My spec's assembly glued each closing fence to the last code line (`]```` at spec line 87 and nine more). The Builder left the fence characters out, and the result is byte-identical to the verified copy. No effect on the build.
- **`AGY_LOG.md` and `context/*.md` sync.** In scope and done. `context/roadmap.md` not in scope (no roadmap task).

### 6. Not verified

- The real write path: a run without `--dry-run` that adds a row, and the workflow committing it. Not allowed here, and the feed is still on 19.2; the first live proof is patch 19.3 (ledger follow-up row).
- `planPatchRelease`'s "no unit rows" and `fetchDailyGames`' set-mismatch throws were not triggered (no fixture, no live condition).
- The Vercel build and the Riot cron reading the JSON on production; the local `next build` bundles the import, which is the same mechanism.

### 7. Blocking

None.

### 8. Non-blocking

- [follow-up] Extract `planPatchRelease` from `scripts/sync-meta.ts` with an injected `fetchDailyGames` and test it: a known label makes no request, an empty feed throws, a new label gives the row and the file text with `source: "metatft"`, and an out-of-order date throws before anything is written. Until then the 19.3 ledger row is the only proof of the glue.
- [nit] Spec gate 5 (my wording) should have read: "`git status --short -- data/curated` shows only the task's own `?? data/curated/patch-releases.json` and does not change during the dry runs."
- [nit] Spec assembly (mine) glued ten closing code fences to their last line; the spec file is left as the owner approved it.
- [nit] `context/architecture.md:392` still lists the 17.1, 18.1 and 18.2 dates by hand; they now duplicate the data file and will not follow new rows. Harmless as history; reword when that section is next touched.

### 9. Rule candidates

- [generic] When a spec is assembled from files, check that every closing code fence starts its own line (`grep -n '.```\s*$'` gives no output) before writing the STATUS line.

STATUS: T045 | APPROVED | workflow/stages/03_review/output/task-T045-review.md

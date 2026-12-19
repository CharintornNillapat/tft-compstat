# T046 build report: comps never stall

- **Task:** T046, phase 010 `comp-always-fresh`, branch `phase-010-comp-always-fresh` (at `53fcec5`), nothing committed
- **Spec:** `workflow/stages/01_spec/output/task-T046-spec.md` (TFT Strict Reviewer), owner decisions D1 to D8 all A
- **Date:** 2026-12-19
- **Method:** the new files and the diffs were taken from the spec's code blocks by script (no retyping), then checked by the gates below. Changed files keep the ending `git ls-files --eol` reported (CRLF, except `scripts/sync-bis.ts` and `scripts/sync-openers.ts`, LF); new files are LF.

## Files changed (32 target files: 19 modified, 1 deleted, 12 new)

| File | Change |
|---|---|
| `src/lib/sync/daily-plan.ts` | new, spec 5.1: `planDailySync`, `syncSetFrom` |
| `src/lib/sync/daily-plan.test.ts` | new, 13 tests |
| `src/lib/sync/run-report.ts` | new, spec 5.2: `REPORTED_STEPS`, `redact`, `failureReport`, `rolloverReport` |
| `src/lib/sync/run-report.test.ts` | new, 7 tests |
| `src/lib/static/prepare.ts` | new, spec 5.3: `prepareTarget`, `prepareSnapshot` |
| `src/lib/static/prepare.test.ts` | new, 6 tests |
| `src/lib/static/load-chosen.ts` | new, spec 5.4: `loadChosen` with injected loaders |
| `src/lib/static/load-chosen.test.ts` | new, 6 tests |
| `scripts/sync-plan.ts`, `scripts/sync-report.ts` | new, spec 5.5 |
| `scripts/lib/meta-feed.test.ts` | new, 2 tests |
| `package.json` | scripts `sync:plan` and `sync:report` |
| `scripts/lib/meta-feed.ts` | `RANKED_QUEUE`, `fetchFeedSet` |
| `scripts/sync-meta.ts` | imports `RANKED_QUEUE` (local constant removed) |
| `scripts/sync-static.ts` | `--prepare` (`storedRows`, `writePrepared`), `loadChosen` moved out, `loadMetatft` takes a mode |
| `src/lib/static/academy-check.ts`, `.test.ts` | prepare mode warns when TFT Academy is unreachable; one test added |
| `src/lib/static/sources.ts`, `.test.ts` | notice text; one test renamed and updated |
| `src/lib/curated/validate.ts`, `.test.ts` | `compsToSeed`; three tests added |
| `scripts/seed-curated.ts` | seeds through `compsToSeed` |
| `scripts/sync-bis.ts`, `scripts/sync-openers.ts` | default to the active set (`syncSetFrom`); `RANKED_QUEUE` shared (BIS) |
| `.github/workflows/sync-meta.yml` | rewritten (spec 5.11), CRLF kept |
| `scripts/sync-meta-workflow.test.ts` | 13 tests added |
| `docs/runbooks/set-rollover.md` | new (62 lines) |
| `docs/runbooks/set-19-rollover.md` | deleted (working tree ` D`, the Lead stages it) |
| `context/architecture.md` | lines 440 and 749 replaced, lines 1348 to 1350 replaced |
| `README.md` | "Daily automation" section replaced |
| `AGY_LOG.md` | new T046 entry above T045 |
| `docs/audit/task-ledger.md` | Backlog lines 44 and 45 set to `done in Phase 010 (T046)`; line 24 left `todo` (D5 A); follow-up row added; new Phase 010 table with the T046 row (Commit cell empty) |

Plus this report and the logs under `workflow/stages/02_build/output/logs/` (gitignored). `git diff --stat` without `phase-report.md`: 20 tracked files, 551 insertions, 261 deletions (about 150 of the deletions are the old runbook). `docs/audit/phase-report.md` was ` M` before this task and was not touched; the spec file stays untracked in place.

## Tests added, fail then pass

Gate 1 (red, before any source edit), `NO_COLOR=1 node node_modules/vitest/vitest.mjs run <the nine files of spec gate 1>`, log `logs/T046-red.log`, exit 1: `Test Files  9 failed (9)`, `Tests  7 failed | 63 passed (70)`, exactly as the spec says.

- 5 files fail at import: `daily-plan.test.ts`, `prepare.test.ts`, `load-chosen.test.ts`, `run-report.test.ts` (modules missing), `sync-meta-workflow.test.ts` (`Cannot find package '@/lib/sync/run-report'`).
- 7 tests fail: 2 in `meta-feed.test.ts` (`fetchFeedSet is not a function`), 3 in `validate.test.ts` (`compsToSeed is not a function`), `academy-check.test.ts` prepare (`expected 'fail' to be 'warn'`), `sources.test.ts` notice (old text).

Gate 2 (green after section 5), same command, log `logs/T046-pass.log`, exit 0: `Test Files  9 passed (9)`, `Tests  119 passed (119)`.

## Gates

| # | Gate | Result | Log |
|---|---|---|---|
| 1 | red | exit 1, 9 files failed, 7 failed / 63 passed of 70 | `T046-red.log` |
| 2 | green | exit 0, 9/9 files, 119/119 | `T046-pass.log` |
| 3 | check, node forms | typegen, tsc, eslint, knip exit 0; vitest `Test Files 66 passed (66)`, `Tests 762 passed (762)` | `T046-check.log` |
| 4 | `next build` | exit 0, `Generating static pages using 11 workers (39/39) in 4.0s` | `T046-build.log` |
| 5 | read-only runs | see below | `T046-g5-*.log` |
| 6 | report check | see below | `T046-report.log`, `T046-report-sync-failure.md` |
| 7 | grep `set-19-rollover` | **one hit** (see "Differences") | none |
| 8 | `git status --short` | only target files, ` D docs/runbooks/set-19-rollover.md`, the Lead's ` M docs/audit/phase-report.md`, spec untracked | none |
| 9 | em dashes | 0 on the added lines of every changed file; 0 in each of the 12 new files and in the workflow; 0 in this report | none |

Gate 5 (prefix `node node_modules/tsx/dist/cli.mjs --conditions=react-server --env-file-if-exists=.env.local`; `.env.local` never opened):

- `scripts/sync-plan.ts`: exit 0, `Plan: refresh set 19.` (MetaTFT still reports set 19).
- `scripts/sync-static.ts --dry-run`: exit 0, `Reading set 19 from MetaTFT: CommunityDragon 16.24 lists sets up to 18.`, 0 mismatches (90 champions, 50 traits, 152 shared items), `Dry run: nothing written.`
- `--set 19 --prepare --dry-run`: exit 1, `--prepare is for a set newer than the active set 19; set 19 is not. pnpm sync:static refreshes the active set.`
- `--set 20 --prepare --allow-set-rollover --dry-run`: exit 1, `--prepare never flips the active set; drop --allow-set-rollover.`
- `--set 20 --prepare --dry-run`: exit 1, `MetaTFT unavailable (GET https://data.metatft.com/lookups/TFTSet20_latest_en_us.json failed: 403 Forbidden); nothing written.` (set 20 does not exist yet, as the spec expects).
- `scripts/sync-meta.ts --dry-run`: exit 0, `Set 19, patch 19.2: 92,328 games`, no `New patch` line, `Dry run: everything valid, nothing written. Would write 2 tier lists and 25 comps, and the augment tier list.`
- Extra, read-only: `ACTIVATE_SET=20 sync-plan.ts` exit 1, `activate_set 20 does not match MetaTFT's ranked feed, which reports set 19. Nothing was synced.`; `GITHUB_REF=refs/heads/phase-010-comp-always-fresh sync-plan.ts` exit 1, `This workflow commits to main, so it runs from main only; this run is on refs/heads/phase-010-comp-always-fresh. Nothing was synced.`

Gate 6 (folder `t046-report` in the Builder's own OpenBot folder, deleted afterwards): exit 0, `Failed steps: Sync static game data.`; `sync-failure.md` named the step and `pnpm sync:static`, indented the three log lines, showed `https://example.invalid/x` as `***/x`; no `set-rollover.md` was written.

## Differences and things not done

1. **Gate 7 is not empty.** The grep finds `docs/runbooks/set-rollover.md:3`, whose text, copied as given, says "It replaces `docs/runbooks/set-19-rollover.md`". The spec's gate 7 expects no output, so the spec contradicts itself. I left the runbook as written and did not work around it. Fix for the Lead or Strict Reviewer: either drop the file name from that sentence or allow that one hit in gate 7. Everything else (code, tests, workflow, README, architecture) has no reference left to the old runbook; the old name stays in `AGY_LOG.md` history and in ledger rows, which the gate does not scan.
2. **Not run live (by rule):** the workflow itself (never started), `sync:static --prepare` without `--dry-run`, the approval path, and the issue steps (`gh`). The prepare, approval and failure-issue paths are proven by tests, the dry runs above and the report check only. The ledger has a follow-up row for the first real new set.
3. `sync:plan` could only show the `refresh` mode live; the `prepare` and `activate` modes are proven by `daily-plan.test.ts` and the two refusals above.
4. Backlog line 24 stays `todo` (D5 A). Lines 14, 34 and 48 were not touched.
5. The spec's file count says 15 files plus 12 new; the tree has 19 modified, 1 deleted and 12 new, because the four doc and bookkeeping files (`AGY_LOG.md`, `task-ledger.md`, `README.md`, `architecture.md`) are in section 2 but not in that count. Nothing outside section 2 was changed.
6. `docs/audit/phase-report.md` changed on disk while I worked (the Lead edits it); I never wrote to it.

STATUS: T046 | BUILT | failed sync steps no longer stop the others (redacted alert, one issue per incident) and a new set is prepared inactive then approved once with activate_set; 32 target files | gates: red 7F/63P of 70, green 119/119, check 762/762 in 66 files (tsc, eslint, knip clean), build 39/39, gate 5 and 6 as spec, gate 7 has 1 hit from the spec's own runbook text

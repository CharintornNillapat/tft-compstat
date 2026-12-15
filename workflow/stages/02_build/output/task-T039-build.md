# Build report: T039

Task: T039, fix `sync:meta` for Set 19 (resolver, augment "+" names, current list follows the active set)
Branch: `phase-002-set-19-only` (from main c10f126). Spec: `workflow/stages/01_spec/output/task-T039-spec.md`.
Owner decisions: stop 2a, "go", option A for D1 to D4.

## Files changed (16, none new, none deleted)

15 spec target files:
- `src/lib/curated/meta-sync.ts` (new exported `resolveFeedRows`, `Resolution`, `nameKey`)
- `src/lib/curated/meta-sync.test.ts` (7 tests)
- `scripts/sync-meta.ts` (uses `resolveFeedRows`, new unknown-names wording)
- `src/lib/curated/schemas.ts` (`augmentApiName`)
- `src/lib/curated/augment-tiers.test.ts` (2 tests)
- `src/lib/curated/augment-sync.test.ts` (1 test)
- `src/lib/static/metatft-static.ts` (`encodeURIComponent` for the icon file)
- `src/lib/static/metatft-static.test.ts` (1 test)
- `src/lib/curated/validate.ts` (`currentListsForActiveSet`)
- `src/lib/curated/validate.test.ts` (4 tests)
- `scripts/seed-curated.ts`
- `scripts/lib/references.ts` (`activeSetId`)
- `docs/runbooks/set-19-rollover.md` (L2 "Since T039" paragraph)
- `context/architecture.md`
- `AGY_LOG.md` (T039 entry)

Bookkeeping: `docs/audit/task-ledger.md` (Phase 002 section with the T039 row, Backlog row 16 marked `done in Phase 002 (T039)`).
Not touched: `docs/audit/phase-report.md` (Lead's file; it shows as modified in `git status` and is not mine).

## Red run (before any code change)

Command: `pnpm vitest run src/lib/curated/meta-sync.test.ts src/lib/curated/augment-tiers.test.ts src/lib/curated/augment-sync.test.ts src/lib/static/metatft-static.test.ts src/lib/curated/validate.test.ts`
Exit 1. Test Files 5 failed (5). Tests 14 failed | 111 passed (125). Log: `logs/T039-red.log`.
- Tests 1 to 7: `TypeError: resolveFeedRows is not a function`.
- Tests 13 to 15: `TypeError: currentListsForActiveSet is not a function`.
- augment-tiers (2) and augment-sync (1): the schema rejects the name (`must be an api_name like DA_18_Ashe`).
- metatft-static (1): the icon URL ends in a raw `+.png`.
- Test 12 (champion and strict) passes today, as the spec says.

## Gates (run in spec order, all in the foreground)

| Gate | Command | Result | Exit | Log |
|---|---|---|---|---|
| Targeted tests | the 5-file vitest run above | 5 files, 125/125 passed | 0 | `logs/T039-pass.log` |
| Check | `pnpm check` | typecheck and lint pass; Test Files 1 failed, 53 passed (54); Tests 3 failed, 663 passed (666). The 3 failures are the older `patch-consistency` ones (T034). Knip is skipped by `&&` | 1 | `logs/T039-check.log` |
| Knip | `pnpm knip` | no output | 0 | `logs/T039-knip.log` |
| Build | `pnpm build` | 43/43 static pages | 0 | `logs/T039-build.log` |
| sync:meta dry run | `pnpm sync:meta --dry-run` | no `resolved "DA_Sona19"` line; `skipped 5 unknown names: DA_BaronNashor19, DA_Rakan19, DA_Smeech19, DA_Sona19, TFT19_Seraphine` with the new wording; `skipped 1 thin sample: Hyperpop Emblem (117)`; `skipped 1 augment: DA_19_HundredPercentChanceOfSlay (not in the CommunityDragon game data)`; ends `Dry run: everything valid, nothing written. Would write 2 tier lists and 25 comps, and the augment tier list.` | 0 | `logs/T039-sync-meta-dry.log` |
| sync:static dry run | `pnpm sync:static --dry-run` | ends `Dry run: nothing written.`; only the known "only TFT Academy lists this item" notes, no new error | 0 | `logs/T039-sync-static-dry.log` |

## D4 rehearsal (owner approved, throwaway copy)

Copy: `scratch/t039-rehearsal` inside my own OpenBot working directory, outside the repo. Made with `robocopy /E /XD node_modules .git .next /XF .env.local`, so `.env.local` was never copied, opened or printed. `node_modules` was a junction to the repo's. The env file was loaded only through `--env-file-if-exists`.
No other live script ran and nothing was written outside the copy.

| Step | Command (run inside the copy) | Exit | Key output | Log |
|---|---|---|---|---|
| 1 | `sync-meta.ts` (no `--seed`) | 0 | the same skips as the dry run (5 unknown names, 1 thin sample, 1 augment); `Wrote 2 tier lists and 25 comps.`; `Wrote data/curated/19/augment-tiers.yaml.` (written in the copy) | `logs/T039-rehearsal-1-sync-meta.log` |
| 2 | `seed-curated.ts --dry-run` | 0 | `data/curated/18/champion-tiers.yaml: says current: true, but set 19 is active, so it is seeded as not current.` and the same for `item-tiers.yaml`; Set 19 lists `champions-19.1 (current), 90 entries` and `items-19.1 (current), 92 entries`; ends `Dry run: all files valid, nothing written.` | `logs/T039-rehearsal-2-seed-dry.log` |
| 3 | `sync-bis.ts --dry-run` | 0 | `No build for ...` list; ends `--dry-run: data/curated/19/champion-bis.yaml not written.` | `logs/T039-rehearsal-3-bis-dry.log` |
| 4 | `sync-openers.ts --dry-run` | 0 | openers printed; ends `--dry-run: data/curated/19/openers.yaml not written.` | `logs/T039-rehearsal-4-openers-dry.log` |

Cleanup: junction removed with `cmd /c rmdir`, the repo's `node_modules` verified still present, then the copy deleted. `git status` shows only the 16 files above, the Lead's `phase-report.md` and the untracked spec.

## Deviations and redone runs

- Rehearsal method: the first attempt called `tsx.CMD`; the repo path contains spaces, so the wrapper split the `--env-file-if-exists` argument and all 4 steps failed before running any script code. I reran all 4 with `node <repo>\node_modules\tsx\dist\cli.mjs --conditions=react-server --env-file-if-exists=<repo>\.env.local scripts/<script>.ts`. Same scripts, same flag, no other change. The failed first logs were overwritten.
- My first insert into `meta-sync.ts` was duplicated by a rerun of my own edit script (TS2300, TS2451 and TS2393 duplicate identifiers). I removed the duplicate, then reran the targeted tests and `pnpm check`. The logs above are from the valid reruns.
- Logs were converted from UTF-16 to UTF-8 where a redirect had produced UTF-16 (the rehearsal logs). Contents are unchanged.
- Line endings: every changed file has consistent CRLF (no bare LF). Em dash check on added lines: 0 in every changed file and in this report.

## Not done or not verified

- The owner's live L2 rerun (`sync:meta --seed`) and a real BIS and openers run. No live write of any kind was made.
- Patch label numbers stay with T034 (the 3 `patch-consistency` failures are not new).
- The work commit and the `AGY-Task: T039` trailer are the Lead's job; the ledger Commit cell is empty on purpose.

STATUS: T039 | BUILT | 16 files changed

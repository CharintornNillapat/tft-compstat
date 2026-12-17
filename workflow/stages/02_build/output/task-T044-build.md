# T044 build report: set-agnostic static source and daily refresh

- **Task:** T044, phase 008, branch `phase-008-set-agnostic-rollover`, HEAD `5e5f2b8`, nothing committed
- **Spec:** `workflow/stages/01_spec/output/task-T044-spec.md`, owner decisions D1 to D6 all A
- **Date:** 2026-12-17

## Files changed (14 target files)

| File | Change |
|---|---|
| `src/lib/static/sources.ts` | no set allow-list; `chooseStaticSource` (stored versions plus what CommunityDragon lists), `storedStaticSource`, `switchBackGaps` |
| `src/lib/static/sources.test.ts` | rewritten for the new choice, stored source and switch-back gaps |
| `src/lib/static/trait-kinds.ts` | new: the T041 holder rule as one shared function |
| `src/lib/static/trait-kinds.test.ts` | new: tests for the holder rule |
| `src/lib/static/cdragon.ts` | CommunityDragon path applies the shared holder rule |
| `src/lib/static/cdragon.test.ts` | one new case: unique trait with several shop holders |
| `src/lib/static/metatft-static.ts` | MetaTFT path calls the shared rule, same warning text |
| `scripts/sync-static.ts` | reads stored set versions, outage fallback for a MetaTFT set, checked switch-back |
| `scripts/sync-meta.ts` | augment source from `storedStaticSource(version)` |
| `AGENTS.md` | line 19, data sources |
| `context/architecture.md` | sources, set choice, holder rule, rollover alarm, augments, daily job |
| `docs/runbooks/set-19-rollover.md` | lines 83, 84, 149 |
| `AGY_LOG.md` | T044 entry |
| `docs/audit/task-ledger.md` | Phase 008 table with the T044 row; Backlog rows 17 and 35 marked `done in Phase 008 (T044)` |

Plus this report and its logs under `workflow/stages/02_build/output/logs/`.

## Tests added, fail then pass

- **Red** (tests written from the spec, before any source change), targeted Vitest on `sources.test.ts`, `trait-kinds.test.ts`, `cdragon.test.ts`: exit 1, `Test Files  3 failed (3)`, `Tests  12 failed | 28 passed (40)`. 11 failures in `sources.test.ts`, 1 in `cdragon.test.ts` (`expected 'unique' to be null`), and `trait-kinds.test.ts` failed to load (`Cannot find module './trait-kinds'`). Log: `logs/T044-red.log`.
- **Green** after the change, same three files: exit 0, `Test Files  3 passed (3)`, `Tests  43 passed (43)`. Log: `logs/T044-pass.log`.

## Gates

Log paths are under `workflow/stages/02_build/output/`.

| # | Command | Result | Log |
|---|---|---|---|
| 1 | targeted Vitest, 3 files, before the change | exit 1, 12 failed, 28 passed (40), as the spec predicts | `logs/T044-red.log` |
| 2 | targeted Vitest, 3 files, after the change | exit 0, 43/43 | `logs/T044-pass.log` |
| 2 | same plus `metatft-static.test.ts` | exit 0, 57/57 in 4 files | `logs/T044-pass4.log` |
| 3 | `pnpm check` steps in node form: typegen, tsc, eslint, vitest, knip | each exit 0; Vitest 697/697 in 60 files | `logs/T044-check.log` |
| 4 | production build | exit 0, `Generating static pages using 11 workers (39/39) in 4.0s` | `logs/T044-build.log` |
| 5a | `scripts/sync-static.ts --dry-run` | exit 0, details below | `logs/T044-dryrun-static.log` |
| 5b | `scripts/sync-static.ts --set 18 --dry-run` | exit 1, rollover refused (expected) | `logs/T044-dryrun-static-18.log` |
| 5c | `scripts/sync-meta.ts --dry-run` | exit 0, details below | `logs/T044-dryrun-meta.log` |
| 5d | `git status --short -- data/curated` | empty | n/a |
| 6 | `grep -rn "METATFT_STATIC_SETS\|augmentSource" src scripts AGENTS.md context docs/runbooks` | no output (grep exit 1) | n/a |
| 7 | `git status --short` | only target files, the untracked spec, this report and ` M docs/audit/phase-report.md` | list below |
| 8 | em dashes on added lines of `git diff -U0` and in the two new files and this report | 0 | n/a |

### Dry run lines

5a took the **MetaTFT branch**, because CommunityDragon does not list Set 19 yet:

- `Fetching CommunityDragon TFT data for game version 16.24…`
- `Reading set 19 from MetaTFT: CommunityDragon 16.24 lists sets up to 18.`
- source MetaTFT `TFTSet19`, patch `pbe`, Data Dragon 16.24.1; 50 traits, 90 champions, 159 items
- `MetaTFT types DA_RnB19 unique, but 2 shop champions carry it; its kind stays null.`
- `TFT Academy cross-check: 0 mismatches (90 champions, 50 traits, 152 shared items compared).`
- `Dry run: nothing written.`

5b read Set 18 from CommunityDragon 16.24 (36 traits, 74 champions, 776 items), then stopped at the unchanged guard:

- `MetaTFT types DA_18_LuxUniqueTrait unique, but 10 shop champions carry it; its kind stays null.`
- `Set rollover refused: the active set is 19, the live game data is set 18.`

5c:

- `Set 19, patch 19.2: 291,480 games, 94 unit and 146 item rows.`
- `Augments for set 19 from MetaTFT's lookup (Data Dragon icons for 346 of 368).`
- `Dry run: everything valid, nothing written. Would write 2 tier lists and 25 comps, and the augment tier list.`

## `git status --short`

```
 M AGENTS.md
 M AGY_LOG.md
 M context/architecture.md
 M docs/audit/phase-report.md
 M docs/audit/task-ledger.md
 M docs/runbooks/set-19-rollover.md
 M scripts/sync-meta.ts
 M scripts/sync-static.ts
 M src/lib/static/cdragon.test.ts
 M src/lib/static/cdragon.ts
 M src/lib/static/metatft-static.ts
 M src/lib/static/sources.test.ts
 M src/lib/static/sources.ts
?? src/lib/static/trait-kinds.test.ts
?? src/lib/static/trait-kinds.ts
?? workflow/stages/01_spec/output/task-T044-spec.md
?? workflow/stages/02_build/output/task-T044-build.md
```

`docs/audit/phase-report.md` was modified before this task and was not touched (sha1 `8c0f91e999ab50f64c34576a465ea4a4847a768f` before and after).

## Differences from the spec

None in code, tests or doc text. Two observations for review:

1. With D5, the holder rule now fires on the CommunityDragon path: in 5b it flags `DA_18_LuxUniqueTrait` (10 shop holders) and leaves its kind null. This is the intended effect, and it would apply to any future set read from CommunityDragon.
2. The runbook text at `docs/runbooks/set-19-rollover.md:149` is the spec's wording. It says the notice ends at `now lists set 19, which MetaTFT wrote`, while the printed notice continues with `; switching back only if it has every champion and trait MetaTFT lists.` Not changed, since the spec gives the line verbatim.

## Not done

- Review, commit and merge. The work commit should carry the trailer `AGY-Task: T044`.
- The switch-back and the CommunityDragon outage fallback were not exercised against live sources (CommunityDragon was up and does not list Set 19 yet). Their decision logic is covered by unit tests of the pure functions; the loading code in `scripts/sync-static.ts` has no unit test.
- T045, T046 and Backlog row 34 (cross-check error message) are out of scope.
- No live write of any kind was run.

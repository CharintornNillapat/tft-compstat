# T041 review: store no kind for a "unique" trait that several shop champions carry

## Round 1

### 1. Metadata

- Task: T041, phase 005 (`phase-005-sync-fix`, uncommitted on top of `94ac238`).
- Date: 2026-12-16. Round 1.
- Reviewer: TFT Strict Reviewer (strict tier).
- Verdict: **APPROVED**.
- Spec: `workflow/stages/01_spec/output/task-T041-spec.md`. Build report: `workflow/stages/02_build/output/task-T041-build.md`.
- Owner choices: D1 A, D2 A, D3 A, D4 A (stop 2a `go`).
- Target files, none ignored by git (`git check-ignore -v` gives no match for any of them):
  - `src/lib/static/metatft-static.ts`
  - `src/lib/static/metatft-static.test.ts`
  - `src/lib/static/academy-check.test.ts`
  - `context/architecture.md`
  - `AGY_LOG.md`

### 2. Summary

- `buildMetatftSnapshot` now counts how many shop champions (cost 1 to 5) carry each trait. A trait MetaTFT types `unique` that two or more of them carry is stored with kind null and one warning. It is left out of the "No trait type" list so it is not reported twice.
- The TFT Academy check then prints its existing "no trait type" note for R&B instead of a mismatch. `academy-check.ts` is unchanged.
- Four tests were added. Docs: the rule in `context/architecture.md`, the T034 nit fixed, a T041 entry in `AGY_LOG.md`, and the ledger rows.

### 3. Contracts and invariants

| Contract | Result |
|---|---|
| Code matches spec 5.1 | Pass. `src/lib/static/metatft-static.ts:10` and `:132-163` are the spec block line for line. The `unbroken` warning (`:164-165`) is unchanged. |
| No hand-made fallback, no TFT Academy value stored | Pass. The rule uses only the lookup's own `playable` units (`:116-117`). There is no per-trait or per-set list. A contradicted kind becomes null (no label), never "origin". |
| Other kind conflicts still stop the run | Pass. `academy-check.ts` is untouched (`git status`). Origin vs class still fails (existing case "reports a different trait kind"). A unique type with one holder still fails (new case "still reports a unique type that one shop champion carries"). |
| Only shop units counted; a unit listing a trait twice counts once | Pass. Counting is over `playable` with `new Set(unit.traitApiNames)` (`:136-137`). The test expects 2 holders where `TFT19_Elise` (not a shop unit) would make 3. |
| Snapshot shape and schema | Pass. `traits.kind` was already nullable. No migration, no new export. knip is clean. |
| Name differences stay notes | Pass. `noteName` (`academy-check.ts:77-79`) is unchanged; the dry run shows the Crownguard note. |
| Repo-relative paths in `AGY_LOG.md`, no em dashes added | Pass. 0 em dashes on added lines in the diff; 0 in the build report; 0 in this file. |
| Set-rollover safety | Pass. Nothing touches `scripts/`, the rollover guard or `tft_sets`. The dry run takes the refresh path with no rollover. |

### 4. Gates run (my own runs, foreground, `NO_COLOR=1`)

| Gate | Command | Exit | Result | Wall time | Log |
|---|---|---|---|---|---|
| Targeted, run 1 | `node node_modules/vitest/vitest.mjs run src/lib/static/metatft-static.test.ts src/lib/static/academy-check.test.ts` | 0 | 2 files passed, 27/27 tests | 1 s | `workflow/stages/03_review/output/logs/T041-targeted-1.log` |
| Targeted, run 2 (determinism) | same | 0 | 2 files passed, 27/27 tests | 2 s | `workflow/stages/03_review/output/logs/T041-targeted-2.log` |
| check | `pnpm check` | 0 | typecheck pass, eslint pass with no output, 56/56 test files, **681/681 tests**, 0 failed, 0 skipped, knip clean | 26 s | `workflow/stages/03_review/output/logs/T041-check.log` |
| build | `pnpm build` | 0 | **68/68 pages**; `.next/prerender-manifest.json` has **54 `/comps/<slug>` paths**; every route 1d / 1w (no 30d or 1y in the log) | 16 s | `workflow/stages/03_review/output/logs/T041-build.log` |
| dry run (read-only) | `node node_modules/tsx/dist/cli.mjs --conditions=react-server --env-file-if-exists=.env.local scripts/sync-static.ts --dry-run` | 0 | see below | 3 s | `workflow/stages/03_review/output/logs/T041-dry-run.log` |

**Dry run.** It read the same lookup as the spec and the failed run: `rls-19.2.0.6144448.Set19.Shipping.pbe, generated 2026-12-15T01:39:20.527Z`. It printed:
- `Refreshing active set 19 from MetaTFT: CommunityDragon 16.24 lists sets up to 18.`
- traits `origin 1 · class 15 · unique 21` (22 unique before the fix)
- the warning `MetaTFT types DA_RnB19 unique, but 2 shop champions carry it; its kind stays null.`
- `TFT Academy cross-check: 0 mismatches (90 champions, 50 traits, 152 shared items compared).`
- the notes `DA_RnB19: MetaTFT gives no trait type; TFT Academy says origin.` and `DA_CrownguardRadiant: name "Radiant Crownguard" on MetaTFT, "Prismatic Crownguard" on TFT Academy.`
- `Dry run: nothing written.`

Every other warning and note is one already known from the spec (12 untyped genre traits, 2 traits with no breakpoints, Viego's ability text, 6 missing icons, items only one side lists). The log contains no secret value.

The builder's numbers (27/27, 681/681, 68/68, 54 paths, dry run 0 mismatches) all match mine.

### 5. Checks

**Independent red run, done without `git stash`.** This thread may not run git commands that change the index or stash. Instead:
- I copied `src/lib/static/` (with the new tests) and `src/lib/supabase/types.ts` into a throwaway folder outside the repo.
- I replaced `metatft-static.ts` there with `git show HEAD:src/lib/static/metatft-static.ts`, a read-only command.
- I ran the same two test files there, with only the `@` path alias in config.
- Result: exit 1, `Tests 2 failed | 25 passed (27)`. The two failures are exactly the spec's:
  - `stores no kind for a unique type that two or more shop champions carry, with one warning`: `AssertionError: expected 'unique' to be null`
  - `notes, not stops on, a unique type that two shop champions carry`: `AssertionError: expected [ Array(1) ] to deeply equal []`, received `"DA_IonicSpark19: kind unique on MetaTFT, origin on TFT Academy."`
- The throwaway folder was removed. `git status --porcelain` is the same before and after. Log: `workflow/stages/03_review/output/logs/T041-red.log`.

**Scope.** `git status --porcelain` lists:
- the 5 target files
- `docs/audit/task-ledger.md` (bookkeeping)
- the spec and build report (untracked)
- `docs/audit/phase-report.md` (the Lead's file, not part of the task)

Nothing else.

**Citations checked:**
- `metatft-static.ts:116-117,132-165`
- `academy-check.ts:77-79,123-128` (unchanged)
- `scripts/sync-static.ts:183-192,201-207,275-283` (unchanged; the dry run returns before `writeSnapshot` and `revalidateSite`)
- `game.ts:44-56`
- the two test files

**Pause list.** No path on `AGENTS.md:76-80` was touched. The strict tier applies because of the Production touch points, and the owner gave stop 2a `go`.

**Docs sync:**
- `context/architecture.md:449`: the new bullet is the spec 5.2 text.
- `context/architecture.md:1171-1172`: reads "Removing the pill returned `/augments` to 30d / 1y before T034, which is how this was confirmed." (D2 A; rewrapped, same words as the T034 review section 8).
- `AGY_LOG.md`: the T041 entry is first, with every template field and `Deployed: no`.
- `docs/audit/task-ledger.md`:
  - The sync-failure row is corrected to the R&B cause and marked done in Phase 005.
  - The T034 nit row is done.
  - Backlog row 13 mentions phase 5 and the owner rerun.
  - 3 follow-up rows, including the D3 A error text row.
  - A Phase 005 table with the T041 row, Commit cell empty.

### 6. Not verified

- **The live write, and Issue #1.** The owner's `sync-meta.yml` run on `main` (D4 A) and closing Issue #1 come after merge and are the owner's to do.
- **What production holds now.** "Prismatic Crownguard" and a null R&B kind are inferred from the 13:33 run log; I did not query the database.
- **Whether sources change before the rerun.** MetaTFT or TFT Academy may change before that run. Gate 4 on `main` just before dispatch will show it.
- **Whether patch 19.2 is live.**

### 7. Blocking

None.

### 8. Non-blocking

- **[follow-up] The same label would come back if Set 19 moves to the CommunityDragon path.**
  - That path also reads trait types from MetaTFT: `scripts/lib/meta-feed.ts:189-192` builds `kinds` from the lookup, used by `scripts/sync-static.ts:60-71`, which feeds `src/lib/static/cdragon.ts:316`.
  - That path has no holder rule and no TFT Academy check. So it would store R&B as `unique`, and the tooltip would read "Unique", with no warning.
  - It is out of scope here (spec section 9), and inactive while Set 19 is on `METATFT_STATIC_SETS`. Add a Backlog row so the rule moves to a shared spot before that switch (architecture.md:445, an attended team task).
- **[nit] `AGY_LOG.md` states an inference as fact.** The T041 "Not done" line says live Crownguard "stays" "Prismatic Crownguard". That comes from the 19.1 run log (spec section 1), not a database read. Fine to leave as it is, or add "(inferred)" at commit time.

### 9. Rule candidates

- **[generic]** When the stage asks for `git stash` but the agent may not change the index, a red run can use a throwaway copy outside the repo, with the HEAD file taken through `git show HEAD:<path>`. Record that this method was used.

STATUS: T041 | APPROVED | workflow/stages/03_review/output/task-T041-review.md

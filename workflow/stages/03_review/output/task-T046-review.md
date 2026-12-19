# T046 review: comps never stall

## Round 1

### 1. Metadata

- **Task:** T046, phase 010 `comp-always-fresh`, branch `phase-010-comp-always-fresh` (HEAD `53fcec5`, build uncommitted in the working tree)
- **Date:** 2026-12-19
- **Round:** 1
- **Reviewer role:** strict (TFT Strict Reviewer; pause-list hits and a production touch point)
- **Verdict:** APPROVED
- **Owner decisions:** D1 to D8 all A (owner `Go`, 2026-12-19)
- **Target files (spec section 2):** 12 new (`src/lib/sync/daily-plan.ts` and test, `src/lib/sync/run-report.ts` and test, `src/lib/static/prepare.ts` and test, `src/lib/static/load-chosen.ts` and test, `scripts/sync-plan.ts`, `scripts/sync-report.ts`, `scripts/lib/meta-feed.test.ts`, `docs/runbooks/set-rollover.md`); 19 modified (`.github/workflows/sync-meta.yml`, `package.json`, `scripts/lib/meta-feed.ts`, `scripts/sync-meta.ts`, `scripts/sync-static.ts`, `scripts/seed-curated.ts`, `scripts/sync-bis.ts`, `scripts/sync-openers.ts`, `scripts/sync-meta-workflow.test.ts`, `src/lib/static/academy-check.ts` and test, `src/lib/static/sources.ts` and test, `src/lib/curated/validate.ts` and test, `context/architecture.md`, `README.md`, `AGY_LOG.md`, `docs/audit/task-ledger.md`); 1 deleted (`docs/runbooks/set-19-rollover.md`).

### 2. Summary

The daily workflow now plans first (`sync:plan`: refresh, prepare or activate), runs static, prepare, meta, BIS and openers with `continue-on-error`, still builds and commits what changed, then fails the run after the commit and files one redacted `sync-failure` issue that a green run closes. A newer MetaTFT feed set is written inactive by `sync:static --set N --prepare` and seeded as not current, with a `set-rollover` issue; only the owner's manual `activate_set` run passes `--allow-set-rollover`. `sync:bis` and `sync:openers` default to the active set, `loadChosen` is extracted and tested, and the Set 19 runbook is replaced by a set-agnostic one.

### 3. Contracts and invariants

| # | Contract | Result |
|---|---|---|
| 1 | Build is exactly the spec | Pass. Every new file and the rewritten workflow are byte-identical to the spec's full-text blocks (CR removed), and all 14 spec diffs applied with `git apply` to `HEAD` give files identical to the working tree. Docs (`architecture.md` lines 440, 749, 1348 to 1350, README section, runbook) match section 7 word for word. |
| 2 | Step order | Pass. checkout, setup, install, Plan, Static, Prepare, Activate, Meta, BIS, Openers, Check for changes, Build, Commit, Summarize, Ask the owner, Close approved issue, Fail gate, Failure issue, Green close (`sync-meta.yml:84-283`). |
| 3 | `continue-on-error` set | Pass. Exactly static (`:97`), prepare (`:105`), meta (`:126`), bis (`:135`), openers (`:144`). Plan, activate, build and commit have none, so they stop the run; steps with a bare `if:` get GitHub's implicit `success()`, so they are skipped after a hard stop. |
| 4 | Only one `--allow-set-rollover` | Pass. The only command use is the Activate step (`:118`); `:11` and `:92` are comments; `package.json` has none. |
| 5 | Scheduled runs cannot activate | Pass. `ACTIVATE_SET` comes from `inputs.activate_set` through env (`:88`), empty on `schedule`; `planDailySync` only enters `activatePlan` for a non-empty trimmed value (`daily-plan.ts:88-89`), which must be a number, newer than active, equal to the feed set and prepared (`:38-62`). |
| 6 | Non-main refs stop at the plan | Pass. `daily-plan.ts:73-77` throws for any `GITHUB_REF` other than `refs/heads/main`; Plan has no `continue-on-error`, so nothing else syncs. Confirmed read-only with `GITHUB_REF=refs/heads/phase-010-comp-always-fresh` by the Builder and pinned by `daily-plan.test.ts`. |
| 7 | Commit and push | Pass. Only when `data/curated` changed and after Build (implicit `success()`), so a failed build blocks the commit; `git pull --rebase` then `git push origin HEAD:main` unchanged; message `chore(auto): daily meta, bis, and openers sync`. |
| 8 | Gate step after the commit | Pass. `Fail the run when a sync step failed` (`:243-249`) runs on `!cancelled() && steps.report.outputs.failed == 'true'`, after Commit, so what the other steps wrote is already on `main`; the failure issue step (`if: failure()`) follows it. |
| 9 | Green close | Pass. `if: success()` (`:275-283`) closes every open `sync-failure` issue, so the next failure opens a new one (D4 A). The rollover issue closes only on `success() && mode == 'activate' && failed == 'false'` (`:229-240`). |
| 10 | Inputs via env, never `${{ }}` in `run` | Pass (read, and mutation M4 below). |
| 11 | Secret redaction in `sync:report` | Pass. Values of the 5 job env secrets (4+ characters) are removed, longest first, from each log before the tail and again from the whole issue text; ANSI codes stripped first (`run-report.ts:20-44`, `sync-report.ts:33,46,50,56`). Proven with fake values (section 4, gate 6 and extras). |
| 12 | `--prepare` never writes `is_active = true` and never updates stored items | Pass. `prepareSnapshot` sets `set.is_active: false` and new items `is_active: false`, keeps only items not stored (`prepare.ts:60-66`); `writePrepared` upserts the set, traits and champions and inserts items with `ignoreDuplicates: true` (`sync-static.ts:260-268`); no `update`, no deactivation, no revalidation; it returns before the rollover guard and `writeSnapshot`. `prepareTarget` refuses `--allow-set-rollover`, no `--set`, no active set, and a set not newer (`prepare.ts:24-40`); api names stored for another set are refused (`:46-59`). |
| 13 | A prepared set stays invisible on the site | Pass. Comps list, slugs and detail read `set.is_active = true` (`queries.ts:344,538-540,564-567`); tier lists and freshness read `is_current` (`:110,151`), and a non-active set's lists are seeded not current (T039); planner reads the active set (`planner-data.ts:25,34`); curated files go through `readActiveCuratedFile` (`curated-files.ts:44-46`); BIS item details are looked up only by api names in the active set's file (`bis.ts:221-226`). Tier list slugs carry the patch (`champions-19.2`), so set N lists cannot take set M's slug. |
| 14 | `sync:bis` and `sync:openers` default to the active set | Pass. Both call `syncSetFrom(values.set, refs.activeSetId)` (`sync-bis.ts:157`, `sync-openers.ts:58`), which throws with no active set instead of guessing; `Math.max(...refs.setIds)` is gone. |
| 15 | `compsToSeed` (D6 A) | Pass. Active set ranks highest, else the newer set; the loser gets a printed note and is not seeded; same-set duplicates still reach `checkCompSet` (`validate.ts:442-469`, `seed-curated.ts:244-254`); 3 tests. |
| 16 | D2 A | Pass. `academyUnavailableOutcome(..., "prepare")` warns; the activate run uses `"write"` and still fails without TFT Academy (`academy-check.ts:165-171`, `sync-static.ts:190-198`). |
| 17 | No hardcoded set, champion or item fallback | Pass. No set number in code paths; plan, prepare and report take sets from Supabase, MetaTFT and the input. |
| 18 | Line endings per `git ls-files --eol` | Pass. All 17 changed code and doc files are `w/crlf` with CR count equal to line count; `scripts/sync-bis.ts` and `scripts/sync-openers.ts` stay `w/lf` with 0 CR; all 12 new files have 0 CR. No mixed endings. |
| 19 | Scope | Pass. `git status --short`: 19 ` M` target files, the Lead's ` M docs/audit/phase-report.md`, ` D docs/runbooks/set-19-rollover.md`, 12 `??` target files, the untracked spec and build report. Nothing under `data/curated/`, `supabase/`, `src/app/`, `vercel.json`, `ci.yml`. `git check-ignore` reports no target file ignored. The only ignored entry outside build output is `supabase/.temp/` (dated 2026-09-11, older than this task). |
| 20 | Ledger and log | Pass. Backlog lines 44 and 45 `done in Phase 010 (T046)`, line 24 stays `todo` (D5 A), lines 14, 34 and 48 unchanged, follow-up row appended, Phase 010 table with an empty Commit cell; `AGY_LOG.md` entry on top in the template with repo-relative paths. |

### 4. Gates run

All from the repo root in the foreground, `NO_COLOR=1`, node forms of spec section 7. Logs under `workflow/stages/03_review/output/logs/` (gitignored).

| # | Command | Result | Time | Exit | Log |
|---|---|---|---|---|---|
| 1 | Red, independent (see section 5) | `Test Files 9 failed (9)`, `Tests 7 failed \| 63 passed (70)` | 3 s | 1 | `T046-red.log` |
| 2 | Green, the 9 files of gate 1 | `Test Files 9 passed (9)`, `Tests 119 passed (119)`; rerun identical (determinism) | 3 s, 2 s | 0, 0 | `T046-green.log`, `T046-green2.log` |
| 3 | `next typegen` | `Types generated successfully` | 0 s | 0 | `T046-typegen.log` |
| 3 | `tsc --noEmit` | clean | 3 s | 0 | `T046-tsc.log` |
| 3 | `eslint` | clean | 12 s | 0 | `T046-eslint.log` |
| 3 | `vitest run` (full) | `Test Files 66 passed (66)`, `Tests 762 passed (762)` | 9 s | 0 | `T046-check-test.log` |
| 3 | `knip` | clean | 3 s | 0 | `T046-knip.log` |
| 4 | `next build` | `Generating static pages using 11 workers (39/39)` | 18 s | 0 | `T046-build.log` |
| 5 | `sync-plan.ts` | `Plan: refresh set 19.` | 2 s | 0 | `T046-g5-plan.log` |
| 5 | `sync-static.ts --dry-run` | `Reading set 19 from MetaTFT`, `TFT Academy cross-check: 0 mismatches (90 champions, 50 traits, 152 shared items compared).`, `Dry run: nothing written.` | 4 s | 0 | `T046-g5-static-dry.log` |
| 5 | `--set 19 --prepare --dry-run` | `--prepare is for a set newer than the active set 19; set 19 is not. pnpm sync:static refreshes the active set.` | 1 s | 1 | `T046-g5-prep19.log` |
| 5 | `--set 20 --prepare --allow-set-rollover --dry-run` | `--prepare never flips the active set; drop --allow-set-rollover.` | 1 s | 1 | `T046-g5-prep20-roll.log` |
| 5 | `--set 20 --prepare --dry-run` | `MetaTFT unavailable (GET .../TFTSet20_latest_en_us.json failed: 403 Forbidden); nothing written.` | 3 s | 1 | `T046-g5-prep20.log` |
| 5 | `sync-meta.ts --dry-run` | `Set 19, patch 19.2: 93,600 games`, 0 `New patch` lines, `Dry run: everything valid, nothing written. Would write 2 tier lists and 25 comps, and the augment tier list.` | 7 s | 0 | `T046-g5-meta-dry.log` |
| 6 | `sync-report.ts`, fake env, folder in my OpenBot folder (deleted after) | `Failed steps: Sync static game data.`; `sync-failure.md` names the step and `pnpm sync:static`, log lines indented, `https://example.invalid/x` shown as `***/x`; no `set-rollover.md` | under 5 s | 0 | `T046-report.log` |
| 7 | `grep -rn "set-19-rollover" ...` | 1 hit: `docs/runbooks/set-rollover.md:3` (ruling in section 5) | instant | 0 | none |
| 8 | `git status --short` | only target files, the deletion, the Lead's phase report, spec and build report (35 entries before this review) | instant | 0 | none |
| 9 | em dashes | 0 on added lines (`git diff -U0`), 0 in each of the 12 new files, the workflow and the build report; 0 en dashes added | instant | 0 | none |

Gate 6 extras (same log, fake values only, no real env):
- Prepare mode with a failed meta step, a fake `SUPABASE_SERVICE_ROLE_KEY` and a fake Supabase URL in a coloured log: both issue texts written, 0 occurrences of either fake value, lines read `Error key=*** token` and `POST ***/rest/v1/comps 500` with colour codes removed; `set-rollover.md` says `Set 20 is not fully prepared yet`; `GITHUB_OUTPUT` gets `failed=true` and the step name.
- Plan failure only: `Plan: none (the run stopped at or before the plan step).`, `failed_steps=Plan the run`.

Mutation check of the workflow tests (in a scratch copy, 17 tests in `scripts/sync-meta-workflow.test.ts`): each change below makes them fail. M1 `--allow-set-rollover` added to the static step: 2 failed. M2 `continue-on-error` removed from meta: 1 failed. M3 `continue-on-error` added to activate: 1 failed. M4 `${{ inputs.activate_set }}` pasted into the plan `run`: 2 failed. M5 the gate step removed: 2 failed. M6 the green-close step removed: 1 failed.

### 5. Checks

- **Red run:** the stage's `git stash` route is not allowed in this order, so I reproduced it without touching the repo: `git archive HEAD` into a scratch folder in my OpenBot folder, copied only the 9 test files of gate 1 from the working tree, linked `node_modules`, no `.env*` but `.env.example`. Result `Test Files 9 failed (9)`, `Tests 7 failed | 63 passed (70)`: 5 files fail at import (`daily-plan`, `prepare`, `load-chosen`, `run-report`, and `sync-meta-workflow` through `@/lib/sync/run-report`); 7 tests fail as the spec says (2 `fetchFeedSet`, 3 `compsToSeed`, 1 academy prepare warn, 1 sources notice). Scratch folder deleted; repo `node_modules` checked working afterwards.
- **Gate 7 ruling: accepted as a spec slip, non-blocking, no change.** The hit is the spec's own runbook text (spec line 2160), copied as required; gate 7 (spec line 2147) should have excluded it. The gate exists to catch live references to a deleted file in code, tests, workflow, README and architecture, and none remain. This sentence is a dated history note in a code span, not a link, like the old name kept in `AGY_LOG.md` and ledger rows. The Builder was right not to change it on their own. Gate 7 for T046 reads: the only hit is `docs/runbooks/set-rollover.md:3`.
- **Citations verified:** `queries.ts:110,151,344,538-540,564-567`; `planner-data.ts:25,34`; `curated-files.ts:44-46`; `bis.ts:221-226`; `lookup.ts:46-63`; `sync-static.ts:245-290,309-344`; `references.ts:12,61`; `data/curated/19/*-tiers.yaml:10` slugs.
- **Pause-list compliance:** no live write, no `--prepare` or `--allow-set-rollover` without `--dry-run`, no SQL, no `/api/*`, no workflow started, no `gh` call, `.env.local` never opened (tsx loaded it for gate 5), no git write, no file edited except this report and its gitignored logs.
- **`AGY_LOG.md` and `context/*.md`:** in scope and match spec section 7.

### 6. Not verified

- The workflow on GitHub (never started on a phase branch): the `if:` behaviour after a `continue-on-error` failure, `steps.*.outcome`, issue creation, labels and the green close are proven by reading, the 17 text tests and the mutation check, not by a run.
- `sync:static --prepare` without `--dry-run`, `writePrepared` and `storedRows` against live Supabase, the seed of a prepared set and the approval run: not allowed here; `prepareSnapshot` and `prepareTarget` are unit-tested and the refusals ran read-only. MetaTFT has no set 20 yet, so `Dry run: would prepare set 20 inactive` could not be shown. Covered by the ledger follow-up row for the first real new set.
- Redaction covers exact secret values only (not URL-encoded or base64 forms, and not a bare host without `https://`); the URL and anon key are public by design, and GitHub still masks logs.

### 7. Blocking

None.

### 8. Non-blocking

- [follow-up] `writePrepared` and `storedRows` (`scripts/sync-static.ts:245-268`) have no unit test; an injected-client test would pin "set inactive, items insert-only" at the write call, not only in `prepareSnapshot`. Low risk while the ledger row checks the first real prepare run.
- [follow-up] The workflow is checked as text only; a pinned `actionlint` step in `ci.yml` would catch expression and syntax mistakes the 17 tests do not model.
- [follow-up] On the first scheduled run after merge, read the log against spec section 8 "Expected log" (Plan `refresh set 19`, prepare and activate skipped, `All sync steps passed.`, green close runs and closes nothing). The Lead's daily watch can do this read-only.
- [nit] `docs/runbooks/set-rollover.md:3`: if the runbook is touched again, `It replaces the Set 19 runbook (T033, removed in T046).` would keep the history without the old path. Not required for T046 (section 5 ruling).
- [nit] Spec section 8 D8 says "15 files plus 12 new"; the real count is 19 modified, 1 deleted, 12 new, because the four doc and bookkeeping files were not counted. Builder report item 5 already says so.

### 9. Rule candidates

- [generic] A spec gate that greps for a removed path must exclude the text the spec itself adds (or the new text must not name the old path).
- [local] When the order forbids `git stash`, the stage 03 red run uses a `git archive HEAD` scratch copy with only the gate's test files copied in.

STATUS: T046 | APPROVED | 0 blocking; all 9 gates rerun (red 7F/63P of 70, green 119/119 twice, check 762/762 in 66 files with typegen, tsc, eslint, knip clean, build 39/39, read-only runs and redaction as spec); workflow, prepare, invisibility, bis/openers default, compsToSeed, line endings and scope pass; gate 7 hit accepted as a spec slip, no change

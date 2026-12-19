# Phase report

## Phase
Phase 10: comp-always-fresh (branch `phase-010-comp-always-fresh`, cut from `main` at `53fcec5` on 2026-12-19).
Goal: comps, BIS and openers never stall again. From 2026-12-03 to 2026-12-15 the daily `sync-meta.yml` failed 13 days in a row (MetaTFT empty result, then "Set 19 has no static data yet", then a TFT Academy cross-check mismatch in the static step), and because every step runs in order, one static failure stopped the comp, BIS and opener updates too. The failure issue (#1) had been open since 2026-09-20 with 18 comments, so nobody noticed. This is T046 of the T044 spec split (D6 A), widened by the owner on 2026-12-19: (a) a static-step failure must not block comps, BIS and openers when stored static data exists (the job still goes red and still reports), and (b) a new set is prepared by the daily job and the owner approves the switch once.
Models: `TFT Lead` claude-opus-5-5, `TFT Builder` claude-sonnet-5-5, `TFT Reviewer` claude-sonnet-5-5, `TFT Strict Reviewer` claude-opus-5-5 (from `workflow/orchestrator/runtimes.md`).

## Tasks
- T046 (owner "ทำทั้งสองข้อนั่นแหละ" on the Lead proposal "phase 10: comp-always-fresh พร้อม task next: T046", 2026-12-19): comps never stall (static failure keeps comps, BIS and openers updating) and prepare-then-approve set rollover; Lead order: strict, pause after spec.

| Task | Sha | Reviewer | Rounds | Result |
|---|---|---|---|---|
| T046 | `71c94f7` | TFT Strict Reviewer | 1 | APPROVED, 0 blocking |

## Owner questions
- 2026-12-19, T046 stop 2a (spec `workflow/stages/01_spec/output/task-T046-spec.md`, section 8): D1 which steps continue after a failure (A static, prepare, meta, BIS and openers / B static only); D2 TFT Academy unreachable while preparing (A warn and prepare from MetaTFT, the approval run still needs the cross-check / B fail the prepare); D3 alert text (A each failed step, command and last 20 log lines with secrets removed / B step names and run link only); D4 closing the `sync-failure` issue (A a green run closes it / B manual); D5 Backlog line 24 seed gap (A out / B in, a database function and migration); D6 a prepared comp on a live slug (A held back until the switch / B set number added to every new slug); D7 `set-rollover` issue on later prepare runs (A one issue per set with a comment per run / B no comments); D8 split (A one task / B T046a and T046b). Spec recommends A for all. Answered 2026-12-19: owner `Go` (all A).

## Decisions
- 2026-12-19, Lead default: T046 ordered as (strict) (pause after spec), as proposed in the phase 9 Suggested next work, because it changes `.github/workflows/sync-meta.yml` (production touch point) and the set rollover path, and needs owner decisions.
- 2026-12-19, owner "ทำทั้งสองข้อนั่นแหละ": the Lead created the OpenBot routine "TFT daily sync and comp freshness check" (daily 08:00 Asia/Bangkok, first run 2026-12-20). It reads only: the latest `sync-meta.yml` runs on `main`, open `sync-failure` issues, the `/comps` "Updated" date and the last `data/curated` commit. It alerts the owner with the failure cause when the newest run failed, no run succeeded in 36 hours, `/comps` is 2 or more days old or not 200, or a `sync-failure` issue is open; it sends nothing when all is fine. It never runs a sync or workflow and never writes to GitHub.
- 2026-12-19, owner `Go` on the T046 spec: D1 A (static, prepare, meta, BIS and openers continue after a failure; plan, activation, build and push stop), D2 A (TFT Academy unreachable while preparing: warn and prepare from MetaTFT; the approval run still needs the cross-check), D3 A (alert names each failed step, its command and last 20 log lines, secrets removed), D4 A (a green run closes the `sync-failure` issue), D5 A (Backlog line 24 left out), D6 A (a prepared comp on a live slug is held back until the switch), D7 A (one `set-rollover` issue per prepared set, a comment per prepare run), D8 A (one task). Build sent to the Builder.

## Unsure or unverified
- T046 spec: `pnpm build` and the read-only `sync:plan` run (gate 5) were not run at Stage 01 (they need `.env.local`); the Builder runs them.
- T046 prepare writes the new set to live Supabase unattended (inactive `tft_sets` row, traits, champions, new inactive items, not-current tier lists, comps not on a live slug). The spec says none of it is served while the set is inactive (section 5.13 invariant 3); first live proof is the Set 20 prepare run.
- GitHub turns off scheduled workflows in a public repo after 60 days with no repo activity; low risk while the bot commits data daily, not checked against current GitHub docs.

## Follow-ups
- T046 review: add an injected-client unit test for `writePrepared` and `storedRows` (`scripts/sync-static.ts:245-268`) so "set inactive, items insert-only" is pinned at the write call.
- T046 review: add a pinned `actionlint` step to `ci.yml`; the workflow is checked as text only.
- First scheduled `sync-meta.yml` run after the T046 merge (2026-12-20 near 09:00 UTC, not run as of 23:45 UTC on 2026-12-19): read the log against spec section 8 "Expected log" (`Plan: refresh set 19.`, prepare and activate skipped, `All sync steps passed.`, the green-close step runs and closes nothing).
- First real new set (Set 20): check the prepare run and the owner approval run against `docs/runbooks/set-rollover.md` (ledger follow-up row).
- Patch 19.3 (about two weeks): check the row the daily `sync:meta` adds against Riot's release date (Backlog row), and expect `patch-consistency.test.ts` red until the 19.3 brief is written.
- `/bis` lists 33 champions after the 2026-12-19 bot sync `3b3d621` (62 the day before). The count has moved between 11 and 62 since 2026-12-15 with the MetaTFT sample size (primary build needs 200 games over 3 days); not a T046 change. Watch it; a floor or a longer window would be a new task.
- First daily run after CommunityDragon lists Set 19: read the log for `Switching set 19 back to CommunityDragon` or `Staying on MetaTFT for set 19`, and holder-rule lines other than `DA_RnB19` (phase 8, D2 A).

## Gates
- 2026-12-19, phase 10 cut: `main` and `origin/main` both `53fcec5`, clean tree; branch pushed.
- 2026-12-19, T046 spec (Strict Reviewer, scratch copy of `53fcec5`): red 7 failed / 63 passed in 9 files, green 119/119, full check 762/762 in 66 files, typegen, tsc, eslint and knip clean; issue text test with a fake env showed secrets as `***`. Pause-list hits: `.github/workflows/sync-meta.yml`, `scripts/sync-static.ts`, `scripts/sync-meta.ts`, `scripts/seed-curated.ts`, `scripts/sync-bis.ts`, `scripts/sync-openers.ts`, `scripts/lib/meta-feed.ts`. Spec 2352 lines, 0 em dashes. Backlog lines 44 and 45 in; 24 (D5), 34 and 48 out.
- 2026-12-19, T046 build (Builder, report `workflow/stages/02_build/output/task-T046-build.md`): red 7 failed / 63 passed of 70 in 9 files, green 119/119, full check 762/762 in 66 files, typegen, tsc, eslint and knip clean, build 39/39; read-only `sync:plan` `Plan: refresh set 19.`, `sync:static --dry-run` 0 mismatches, prepare refusals with the spec messages, `--set 20 --prepare --dry-run` stops on the MetaTFT set 20 lookup 403 and writes nothing, `sync:meta --dry-run` no `New patch`; report check shows secrets as `***`; gate 7 one hit, the spec runbook line `docs/runbooks/set-rollover.md:3`.
- 2026-12-19, T046 strict review APPROVED, 0 blocking (`workflow/stages/03_review/output/task-T046-review.md`): reran all 9 gates (green 119/119 twice, 762/762, build 39/39); workflow byte-identical to the spec, 5 continue-on-error steps, `--allow-set-rollover` only in the activate step, scheduled and non-main runs cannot activate, six deliberate workflow mutations caught by the tests; gate 7 hit ruled a spec slip, non-blocking, no change.
- 2026-12-19, T046 committed on `phase-010-comp-always-fresh` as `71c94f7` (35 files, not pushed); new files stored LF.
- 2026-12-19, release: branch pushed, PR #12 opened (https://github.com/CharintornNillapat/tft-compstat/pull/12); checks `check` pass (47s), Vercel pass, Vercel Preview Comments pass; MERGEABLE CLEAN; `origin/main` still `53fcec5`.
- 2026-12-19, first daily sync with T045 code (run 50467175603, before the merge, old workflow): success; `Reading set 19 from MetaTFT:`, TFT Academy 0 mismatches, `Set 19, patch 19.2`, no `New patch`, `data/curated/patch-releases.json` unchanged; bot commit `3b3d621`. Ledger T044 follow-up (next run logs `Reading set 19 from MetaTFT:`) marked done.
- 2026-12-19, merged: PR #12 merged by the owner at 23:07 UTC as `13e1580` (parents `3b3d621` and `71c94f7`); `main` fast-forwarded; CI on `main` (run 50551801109) success; Vercel production success. Live read-only: `/` 200 `Set 19 · Patch 19.2`, `/comps` 200 with 25 comps and `updatedAt` 2026-12-19T08:48 UTC, `/bis` 200 with 33 champions, `/comps/vanguard-ahri` 200 `Comp not found`. Ledger Phase 010 Commit `71c94f7`; three T046 review follow-up rows added to the Backlog. The first run of the new workflow is the 2026-12-20 schedule (near 09:00 UTC). Deploy record commit `1769e9e`; local branch `phase-010-comp-always-fresh` deleted (GitHub branch kept).
- 2026-12-19, phase 10 closed: `main` and `origin/main` both `1769e9e`, clean tree; no open GitHub issues; the daily watch routine runs from 2026-12-20 08:00 Asia/Bangkok.

## Suggested next work
1. After the 2026-12-20 daily sync: read its log against T046 spec section 8 "Expected log" (first run of the new workflow).
2. Small, one light task: the `writePrepared` test and pinned `actionlint` step (T046 follow-ups) plus the `planPatchRelease` test (T045 follow-up); all test or CI only.
3. Small: T036 `.gitattributes` line-ending check, stale Set 18 comments, `context/architecture.md:392` dates.
4. Watch `/bis` champion count; if it keeps dropping, a task for a floor or a longer MetaTFT window.
5. Not now: the live Set 18 row delete (irreversible; owner go, backup first).

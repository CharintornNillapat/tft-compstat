# Phase report

## Phase
Phase 3: set-19-publish (branch `phase-003-set-19-publish`, cut from `main` at `cb63669` on 2026-12-15).
Goal: make the daily sync commit new `data/curated/<set>/` files so the Set 19 augments, BIS and openers pages are published.
Models: `TFT Lead` claude-opus-5-5, `TFT Builder` claude-sonnet-5-5, `TFT Reviewer` claude-sonnet-5-5, `TFT Strict Reviewer` claude-opus-5-5 (from `workflow/orchestrator/runtimes.md`).

## Tasks
- T040 (owner `task next:`, 2026-12-15): fix `sync-meta.yml` so the "Check for changes" step sees new files in `data/curated`, so L2 commits the Set 19 files (strict) (pause after spec)

| Task | Sha | Reviewer | Rounds | Result |
|---|---|---|---|---|
| T040 | 12154e6 | TFT Strict Reviewer | 0 | APPROVED, committed ("Check for changes" uses `git status --porcelain --untracked-files=all -- data/curated` and prints the file list; `git add` unchanged; new `scripts/sync-meta-workflow.test.ts`; runbook L2 lines; no migration) |

## Owner questions
- 2026-12-15, T040 stop 2a (spec by TFT Strict Reviewer, `workflow/stages/01_spec/output/task-T040-spec.md`; pause list: `.github/workflows/sync-meta.yml`; production touch point: owner L2 rerun on `main` after merge, never on the phase branch): asked `go` / `hold` plus D1 (A: new `scripts/sync-meta-workflow.test.ts` pinning the check, its `if:` gates and `git add`, plus a plain-git temp repo test and a Git Bash run of the step; B: one-off reproduction only; C: Vitest through `bash`, not portable here), D2 (A: keep `git add data/curated`; B: `git add -A -- data/curated`), D3 (A: owner reruns L2 by hand on `main` after the merge deploy, outside 02:30 to 03:45 UTC; B: wait for the 03:00 UTC scheduled run), A recommended for each. Answered `go` (all A).

## Decisions
- 2026-12-15: owner gave `go` on the T040 spec, which picks option A for D1 to D3: D1 new `scripts/sync-meta-workflow.test.ts` (YAML pins plus a plain-git temp repo test) and a Git Bash run of the new step in a throwaway repo outside this repo; D2 keep `git add data/curated` unchanged; D3 owner reruns runbook L2 by hand on `main` after the merge deploy, outside 02:30 to 03:45 UTC.

## Unsure or unverified
- T040 spec evidence (read-only, 2026-12-15): reproduced in a throwaway repo that `git diff --quiet` misses new files while `git status --porcelain --untracked-files=all` lists them; `git add data/curated` already stages new and deleted files (bot commit `2d13671`); `sync-meta.yml:96` is the only such check; the bot push starts no `ci.yml` run. Expected after the first `data/curated/19/` commit: the next CI run fails 2 or 3 `patch-consistency` tests with new messages (no set 19 in `PATCH_RELEASES`), still T034; the `/` pill stays Set 18 and 18.2 until T034.

## Follow-ups
- From the T040 review (non-blocking): `getCompSlugs` (`src/lib/curated/queries.ts:526-533`) has no set filter, so the 29 Set 18 comp pages are still prerendered next to the 25 Set 19 ones (build 68 pages; belongs with dropping Set 18, T035/T036); build page counts depend on live Supabase comp rows, so record the `/comps/[slug]` count next to the page count in build gates.

## Gates
- 2026-12-15, `record` for phase 2: deploy record `cb63669` pushed to `main` (exit 0), branch `phase-002-set-19-only` deleted; phase 3 branch cut from `cb63669`.
- T040 (Strict Reviewer runs, round 1): red run 1 failed, 3 passed (in a throwaway copy, no stash), then 4/4; Git Bash run of the exact step: new-files-only gives `changed=true` with `??` lines (old step `changed=false`), modified, deleted and outside-only cases as the spec says; `GITHUB_OUTPUT` gets only `changed=true|false`; no line-ending noise (index stays LF); `pnpm check` 667/670 (only the 3 T034 failures); knip pass; build 68/68 (43 + 25 Set 19 comp pages from live data, not T040). Builder's runs matched.
- 2026-12-15, after the T040 commit: asked the owner to choose `release` now (recommended; the owner then reruns L2 on `main`) or to add more phase 3 tasks first. Answered `release`.
- Release (2026-12-15): branch pushed, PR #5 (https://github.com/CharintornNillapat/tft-compstat/pull/5) opened. Checks: `check` FAILED only on the same 3 known `patch-consistency` tests (667/670, run 49548633286); Vercel and Vercel Preview Comments SUCCESS. Preview: https://tft-compstat-git-phase-003-set-19-publish-charintorn.vercel.app. No migration or live command needed before merge; the owner reruns L2 on `main` after the merge deploy. Waiting for the owner to merge with Create a merge commit (stop 2c).
- 2026-12-15, `merged`: PR #5 MERGED at 2026-12-15T13:27:38Z as merge commit `30d0c55` (2 parents, not squashed); local `main` fast-forwarded. Main CI run 49551027378 FAILED on the same 3 `patch-consistency` tests (667/670). Vercel Production for `30d0c55`: success. No L2 run on `main` after the merge yet (last sync run is 49535387233 on `1ea2f5d`). Stopped at 2d: asked the owner to accept the red CI with `record`, and to rerun L2 on `main` now that the merge deploy is ready.
- 2026-12-15, owner L2 rerun on `main` (run 49552234109, workflow_dispatch on `30d0c55`): SUCCESS. Log: 5 unknown names skipped (DA_BaronNashor19, DA_Rakan19, DA_Smeech19, DA_Sona19, TFT19_Seraphine); "Data Dragon icons for 345 of 367"; both `data/curated/18/{champion,item}-tiers.yaml` seeded as not current; "Seeded 4 tier lists and 54 comps."; "Check for changes" printed `data/curated changed:` with `?? data/curated/19/...` lines; build and commit ran. Bot commit `2e664fc` added 30 files under `data/curated/19/` (augment, champion and item tiers, champion BIS, openers, 25 comps); Vercel for `2e664fc`: success. T040 fix confirmed on `main`.
- 2026-12-15, live read-only check of https://tft-compstat.vercel.app: `/augments` shows 360 augments, patch 19.1 (file: 360 augments, 345 with a Data Dragon icon, 15 without), 345 images loaded, 0 broken, `All That Shimmers+` icon loads (`DA_AllThatShimmers%252B.png` through `next/image`); `/bis` shows 59 champions, patch 19.1, no Set 18 names; `/` top comps are Set 19 (All 25). Header still reads "Set 19 · Patch 18.2" and the home meta brief is "Patch 18.2 brief" (T034, as the spec expected).
- 2026-12-15, `record` for phase 3: owner accepted the red main CI (same 3 T034 tests); deploy record committed to `main`, phase branch deleted.

## Suggested next work
- T034 (patch data for Set 19, header and meta brief, CI green), T035, Set 18 removal (including the Set 18 comp pages from `getCompSlugs`), set-agnostic rollover, T036 `.gitattributes` last. Next free task id: T041.

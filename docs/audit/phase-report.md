# Phase report

## Phase
Phase 2: set-19-only (branch `phase-002-set-19-only`, cut from `main` at `c10f126` on 2026-12-15).
Goal: keep only Set 19, make the daily sync pass on Set 19 (runbook L2), and make future set changes routine.
Models: `TFT Lead` claude-opus-5-5, `TFT Builder` claude-sonnet-5-5, `TFT Reviewer` claude-sonnet-5-5, `TFT Strict Reviewer` claude-opus-5-5 (from `workflow/orchestrator/runtimes.md`).

## Tasks
- T039 (owner `task next:`, 2026-12-15): fix `sync:meta` so it does not map `DA_Sona19` to Leona and accepts `+` in augment names, so runbook L2 passes (strict) (pause after spec)

| Task | Sha | Reviewer | Rounds | Result |
|---|---|---|---|---|
| T039 | e4b7fd3 | TFT Strict Reviewer | 0 | APPROVED, committed (`resolveFeedRows` case or punctuation only, augment `+` rule and `%2B` icons, seed keeps only the active set's lists current; runbook L2 lines; no migration) |

## Owner questions
- 2026-12-15, T039 stop 2a (spec by TFT Strict Reviewer, `workflow/stages/01_spec/output/task-T039-spec.md`; pause list: `scripts/sync-meta.ts`, `scripts/seed-curated.ts`, `scripts/lib/references.ts`; production touch point: owner L2 rerun after merge): asked `go` / `hold` plus D1 (resolver: case or punctuation correction only, never onto a name the feed lists, no edit-distance guess, unknown names skipped), D2 (augment-only rule with up to 3 trailing `+`, Data Dragon icon names percent-encoded), D3 (seed keeps only the active set's tier lists current, so Set 18 lists become not current with a note), D4 (builder rehearses `sync:meta`, seed, BIS and openers dry runs in a throwaway copy that reads live Supabase), A recommended for each. Answered `go` (all A, D4 rehearsal approved).

## Decisions
- 2026-12-15: owner gave `go` on the T039 spec, which picks option A for D1 to D4: D1 resolver corrects only case or punctuation changes, never onto a name the feed lists, no edit-distance guess, unknown names skipped with a note; D2 augment-only api name rule with up to 3 trailing `+`, Data Dragon icon file names percent-encoded; D3 `seed:curated` keeps only the active set's tier lists current (Set 18 lists seeded as not current, with a note); D4 builder rehearses `sync:meta` (no `--seed`), `seed:curated --dry-run`, `sync:bis --dry-run` and `sync:openers --dry-run` in a throwaway copy outside the repo (reads live Supabase, writes only into the copy).

## Unsure or unverified
- T039 spec evidence (read-only, 2026-12-15): MetaTFT's Set 19 unit feed has 95 rows, 5 not stored by `sync:static` (`DA_BaronNashor19`, `DA_Rakan19`, `DA_Smeech19`, `DA_Sona19` cost 7; `TFT19_Seraphine`); 1 of 372 augments has `+`; Data Dragon answers 403 for a raw `+` icon name and 200 for `%2B`; the next L2 failure after the 2 known ones is two `current: true` tier lists per kind (Set 18 and Set 19). `sync:openers --dry-run` cannot run locally until `data/curated/19/comps` exists.

## Follow-ups
- From the T039 review (non-blocking): after the owner's L2 rerun, check that the `All That Shimmers+` icon loads on the augments page (`%2B` through `next/image`); during the live seed no tier list is current for a few seconds (Set 18 cleared before Set 19 is set; the `tiers` cache is revalidated only at the end); spec gate 7's `tsx.CMD` breaks on the space in the repo path (`node ...\tsx\dist\cli.mjs` used instead).

## Gates
- T039 (Strict Reviewer runs, round 1): red run 14 failed, 111 passed (test 12 passes as a guard); after the fix 125/125 twice; `pnpm check` 663/666 (only the 3 T034 failures); knip, lint, typecheck pass; build 43/43; `sync:meta --dry-run` no Sona to Leona line, 5 unknown names skipped, "everything valid"; D4 rehearsal in a throwaway copy, all 4 steps exit 0, Leona listed once, `%2B` icon, 2 Set 18 lists seeded as not current; nothing left in the repo. Builder's rehearsal matched.
- 2026-12-15, after the T039 commit: asked the owner to choose `release` now so the owner can rerun L2 (recommended), or to add more phase 2 tasks first. Answered `release`.
- Release (2026-12-15): branch pushed, PR #4 (https://github.com/CharintornNillapat/tft-compstat/pull/4) opened. Checks: `check` FAILED only on the same 3 known `patch-consistency` tests (663/666, run 49533071287); Vercel and Vercel Preview Comments SUCCESS. Preview: https://tft-compstat-git-phase-002-set-19-only-charintorn.vercel.app. No migration or live command needed before merge; the owner reruns L2 after merge. Waiting for the owner to merge with Create a merge commit (stop 2c).
- 2026-12-15, `merged`: PR #4 MERGED at 2026-12-15T12:01:41Z as merge commit `1ea2f5d` (2 parents, not squashed); local `main` fast-forwarded. Main CI run 49535280113 FAILED on the same 3 `patch-consistency` tests. Vercel Production for `1ea2f5d`: success.
- 2026-12-15, L2 rerun (workflow_dispatch run 49535387233, owner-started after the merge): SUCCESS. `sync:static` wrote set 19 (0 items marked inactive); `sync:meta` skipped the 5 unknown names (`DA_BaronNashor19, DA_Rakan19, DA_Smeech19, DA_Sona19, TFT19_Seraphine`), no `resolved "DA_Sona19"` line, augments 345 of 367 with Data Dragon icons, wrote 2 tier lists and 25 comps and `data/curated/19/augment-tiers.yaml`; seed printed both Set 18 `seeded as not current` notes, `Seeded 4 tier lists and 54 comps.`, revalidated `tiers, comps`; BIS and openers wrote `data/curated/19/champion-bis.yaml` and `openers.yaml`. But `Check for changes` printed `data/curated is unchanged; nothing to build or commit.`, so build and commit were skipped: `.github/workflows/sync-meta.yml:96` uses `git diff --quiet -- data/curated`, which ignores untracked files, and every `data/curated/19/` file is new. Live check (read-only): `/comps`, `/tiers/champions`, `/tiers/items` show Set 19 (from Supabase); `/bis` and `/augments` still show Set 18 (build-time files never committed); patch label still 18.2 (T034). Stopped at 2d: asked the owner to accept the red CI with `record`, then fix the workflow change check in a new phase.
- 2026-12-15, `record`: owner accepted the red main CI (only the 3 known `patch-consistency` tests, T034) and the skipped L2 commit as-is. Deploy record written: ledger T039 Commit `e4b7fd3`, the `sync-meta.yml` change-check row and 3 T039 `[follow-up]` rows added to the Backlog; no `<sha>` placeholders in `refactor-log.md` or `AGY_LOG.md`. Phase 2 closed.

## Suggested next work
- First: fix the `sync-meta.yml` change check so new `data/curated/<set>/` files are seen (strict, workflow file; owner ordered T040 in phase 3), then the owner reruns L2 so the Set 19 augments, BIS and openers files are built and committed.
- Then: former T034 (Set 19 curated files, patch data, CI green), T035, Set 18 curated removal, patches and set names derived from data, daily job alarm on a new set, generic any-set runbook, T036 `.gitattributes` last.

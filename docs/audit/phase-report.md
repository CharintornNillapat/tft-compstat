# Phase report

## Phase
Phase 8: set-agnostic-rollover (branch `phase-008-set-agnostic-rollover`, cut from `main` at `5e5f2b8` on 2026-12-17).
Goal: make the next TFT set change (Set 20 onward) work without set-number code edits, per the owner's earlier order "make the system support set changes going forward". Known set-tied spots: `METATFT_STATIC_SETS` (`src/lib/static/sources.ts:6`), `SET_NAMES` (`src/lib/static/cdragon.ts:130`), `PATCH_RELEASES` (`src/lib/sync/patches.ts`), the set-named runbook `docs/runbooks/set-19-rollover.md`, and the CommunityDragon trait holder rule (ledger Backlog row 35). The active-set flip itself stays owner-approved (`AGENTS.md`: never flip `tft_sets.is_active` unattended).
Models: `TFT Lead` claude-opus-5-5, `TFT Builder` claude-sonnet-5-5, `TFT Reviewer` claude-sonnet-5-5, `TFT Strict Reviewer` claude-opus-5-5 (from `workflow/orchestrator/runtimes.md`).

## Tasks
- T044 (owner "ระบบเปลี่ยนเซ็ตอัตโนมัติ", 2026-12-17): set-agnostic rollover; Lead order: strict, pause after spec.

| Task | Sha | Reviewer | Rounds | Result |
|---|---|---|---|---|
| T044 | `64d3c74` | `TFT Strict Reviewer` | 1 | APPROVED, 0 blocking |

## Owner questions
- 2026-12-17, T044 stop 2a (pause after spec by order; pause-list hits `scripts/sync-static.ts`, `scripts/sync-meta.ts`, `AGENTS.md` line 19; Production touch points not `none`). Spec: `workflow/stages/01_spec/output/task-T044-spec.md`.
  - D1, what replaces `METATFT_STATIC_SETS`. A (recommended): nothing; MetaTFT for any set CommunityDragon does not list (first load still needs the flag, TFT Academy and 0 mismatches). B: allow-list derived from `data/curated/<setId>/`.
  - D2, CommunityDragon starts listing a set MetaTFT wrote. A (recommended): daily job switches back on its own only when nothing is missing. B: never switch. C: stop and let the owner switch.
  - D3, newer set on CommunityDragon. A (recommended): keep refreshing the active set, alarm stays at `sync:meta`. B: fail `sync:static` at once.
  - D4, Backlog row 17 (CommunityDragon outage). A (recommended): fold in. B: leave.
  - D5, Backlog row 35 (holder rule on the CommunityDragon path). A (recommended): fold in. B: leave.
  - D6, split. A (recommended): T044 now, then T045 (patch labels and set name as data), then T046 (prepare-then-approve rollover). B: one large task.
  - Answer (owner, 2026-12-17): `go`, so D1 to D6 all A.

## Decisions
- 2026-12-17, Lead default: the owner named the work only, so the Lead opened phase 8 with slug `set-agnostic-rollover` and ordered T044 as (strict) (pause after spec), because sync scripts and the set flip are on the pause list. The owner sees the spec before any build.
- 2026-12-17, owner `go` on T044: D1 A (no allow-list), D2 A (auto switch-back to CommunityDragon only with an empty gap list), D3 A (keep refreshing the active set), D4 A (fold in Backlog row 17), D5 A (fold in Backlog row 35), D6 A (T044, then T045, then T046). Lead ordered the T044 build.

## Unsure or unverified
- T044 switch-back of Set 19 to CommunityDragon (D2 A) has not run on live data: CommunityDragon 16.24 lists sets up to 18. Reviewer simulated the outage and switch-back load paths read-only; the gap branch was not reached.
- T045 release-date source: MetaTFT per-patch day counts look usable for an exact date; unverified (spec section 9).

## Follow-ups
- Next daily sync on `main` (2026-12-18): read its log for `Unpublished comps whose file was removed:` with the 29 Set 18 slugs (read-only, from phase 7).
- After T044 merge: next daily run log shows `Reading set 19 from MetaTFT:` (replaces `Refreshing active set 19 from MetaTFT`).
- T044 review follow-ups, added to the ledger Backlog in the deploy record: holder rule on the CommunityDragon path counts form rows as holders (`DA_18_LuxUniqueTrait`, 10 Lux rows); at the first switch-back run read the log for `unique, but N shop champions carry it` lines other than `DA_RnB19`. Extract `loadChosen` in `scripts/sync-static.ts` with injected loaders for unit tests (T046 touches it). Nit: runbook line 149 should read "containing", not "ending" (T046 replaces the runbook).

## Gates
- 2026-12-17, phase 8 cut: `main` and `origin/main` both `5e5f2b8`, clean tree.
- 2026-12-17, T044 spec done (Strict Reviewer, scratch copy outside the repo): red 12 failed / 28 passed of 40, green 43/43 (57/57 with `metatft-static.test.ts`); full suite 697/697 in 60 files; tsc, eslint, knip clean. Build and dry runs not run in Stage 01.
- 2026-12-17, T044 built (Builder, not committed): red 12 failed / 28 passed, green 43/43 (57/57), check 697/697 with knip clean, build 39/39, dry runs as spec (Set 19 from MetaTFT, CommunityDragon lists up to 18, 0 mismatches; `--set 18` refused exit 1; sync:meta Set 19 patch 19.2). Lead scope check: 13 modified (12 targets plus phase-report) and 4 untracked (2 new source files, spec, build report), matches spec section 2. Strict review ordered.
- 2026-12-17, T044 strict review APPROVED, 0 blocking: every gate rerun (red in scratch, green 43/43 and 57/57, check 697/697 twice, build 39/39, three dry runs, grep empty, 0 em dashes, scope clean), plus read-only outage and switch-back simulations. Lead committed `64d3c74` on the phase branch (17 files, staged by path, phase-report excluded); not pushed.
- 2026-12-17, release (owner `release`): pushed `phase-008-set-agnostic-rollover` at `64d3c74`, opened PR #10 into `main`. Checks: `check` pass (59s), Vercel pass, Vercel Preview Comments pass; mergeable, state clean. Preview `https://tft-compstat-qg0ypyi4m-charintorn.vercel.app` (behind the Vercel login wall, not opened by the Lead). Waiting for the owner to merge with a merge commit.
- 2026-12-17, merged (owner `merged`): PR #10 merged at 15:20 UTC as merge commit `13c4a49` (parents `5e5f2b8`, `64d3c74`). Main CI run 50086937978 success; Vercel status success on `13c4a49`.
- 2026-12-17, live checks (read-only curl on `https://tft-compstat.vercel.app`): `/` 200 with "Set 19 · Patch 19.2" and "Patch 19.2 brief", 0 "Set 18"; `/comps` 200 with 25 comp links, 0 "Set 18"; `/bis` 200 "53 champions · patch 19.2"; `/comps/vanguard-ahri` 200 "Comp not found". Unchanged from phase 7, as expected (no UI change).
- 2026-12-17, deploy record: ledger T044 Commit cell `64d3c74`; 4 T044 follow-up rows added to the Backlog; no `<sha>` placeholders in `AGY_LOG.md` or `docs/audit/refactor-log.md`.
- 2026-12-17, phase 8 closed (owner `record`): deploy record `5874570` on `main`; no sync has run since the merge (latest scheduled run at 09:05 UTC, before the 15:20 UTC merge), so the new `Reading set 19 from MetaTFT:` line and the phase 7 Set 18 unpublish are still to be seen. This report committed to `main` with `[skip ci]`.

## Suggested next work
- Order: 1) read-only check of the 2026-12-18 daily sync log (Set 18 unpublish line with the 29 slugs, and `Reading set 19 from MetaTFT:` with 0 mismatches), 2) T045 patch labels and set name as data (spec D6 A, next free id T045), 3) T046 prepare-then-approve rollover (takes Backlog row 24, the `loadChosen` tests and the runbook rewrite), 4) live Set 18 row deletion if the owner wants it, 5) T036 and small cleanups.
- Watch: the first daily run after CommunityDragon lists Set 19 runs the automatic switch-back (D2 A); read its log for `Switching set 19 back to CommunityDragon` or `Staying on MetaTFT for set 19`, and for holder-rule lines other than `DA_RnB19`.

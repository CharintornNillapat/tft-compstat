# Phase report

## Phase
Phase 5: sync-fix (branch `phase-005-sync-fix`, cut from `main` at `94ac238` on 2026-12-16).
Goal: the daily `sync-meta.yml` runs again without hiding real data mismatches. The spec found the real stop is the `DA_RnB19` trait kind, not the `DA_CrownguardRadiant` name (see Unsure).
Models: `TFT Lead` claude-opus-5-5, `TFT Builder` claude-sonnet-5-5, `TFT Reviewer` claude-sonnet-5-5, `TFT Strict Reviewer` claude-opus-5-5 (from `workflow/orchestrator/runtimes.md`).

## Tasks
- T041 (owner `task next: T041`, 2026-12-16): fix the daily sync that fails because the `DA_CrownguardRadiant` name does not match TFT Academy (strict) (pause after spec)

| Task | Sha | Reviewer | Rounds | Result |
|---|---|---|---|---|
| T041 | `9fea7a1` | TFT Strict Reviewer | 1 | APPROVED, 0 blocking |

## Owner questions
- 2026-12-16, T041 stop 2a (pause after spec; production touch points not `none`; no pause-list path hit). Spec: `workflow/stages/01_spec/output/task-T041-spec.md`.
  - D1, the fix. A (recommended): a trait MetaTFT types "unique" while 2 or more shop champions carry it is stored with no kind, with one warning; every other kind conflict still stops the run. B: every kind conflict becomes a note. C: an exception for `DA_RnB19` only. D: store TFT Academy's kind. E: no code change.
  - D2, fold in the T034 nit (`context/architecture.md:1170-1171`). A (recommended): yes, docs-only. B: later task.
  - D3, the error text names the mismatches. A (recommended): follow-up row, no change now. B: in this task (adds `scripts/sync-static.ts`).
  - D4, after merge. A (recommended): the owner, or TFT Lead with owner approval, dispatches `sync-meta.yml` once on `main` (not 02:30 to 03:45 UTC), then closes Issue #1 after a green run. B: wait for the next scheduled run.
  - Answer: owner `go` (2026-12-16), all recommended options.

## Decisions
- T041 (owner `go`, 2026-12-16): D1 A (unique type with 2 or more shop holders stored as null kind, with a warning), D2 A (fold in the `architecture.md:1170-1171` fix), D3 A (error text is a follow-up row), D4 A (one `sync-meta.yml` dispatch on `main` after merge, then close Issue #1 after a green run).

## Unsure or unverified
- Lead read-only finding (2026-12-16): scheduled run 49663120132 (2026-12-15 22:26 UTC, on `aa657af`) failed in "Sync static game data" with "Cross-check failed: 1 mismatches with TFT Academy; nothing written". Issue #1 got a "Failed again" comment.
- Correction from the T041 spec: the one fatal line is `DA_RnB19: kind unique on MetaTFT, origin on TFT Academy.` The Crownguard line is a note and cannot stop a run. The Lead's first reading and the task title were wrong.
- Name: "Radiant Crownguard" is correct from patch 19.2 (Riot 19.2 notes, Data Dragon 16.24.1, MetaTFT). TFT Academy, tactics.tools and OP.GG still show "Prismatic Crownguard". The next green sync stores "Radiant Crownguard".
- MetaTFT's lookup now reads release `rls-19.2.0...` (`patch pbe`), and Riot posted 19.2 notes dated 2026-12-16. The site's "Patch 19.1c" label, the 19.1c brief and `PATCH_RELEASES` may soon be stale. Live patch status not checked. Not in T041 scope.
- Production values for R&B kind (null) and the Crownguard name are inferred from the 13:33 UTC run log, not queried. Review nit (accepted, not blocking): `AGY_LOG.md` states the live "Prismatic Crownguard" name as fact.

## Follow-ups
- T041 review: the CommunityDragon path (`scripts/lib/meta-feed.ts:189-192`) has no holder rule; Backlog row added, decide with T035/T036.
- T041 spec: 3 Backlog rows (Crownguard name note on TFT Academy, MetaTFT tracks PBE builds, error text names the mismatches).

## Gates
- 2026-12-16, phase 5 cut: `main` and `origin/main` both `94ac238`, clean tree.
- 2026-12-16, T041 spec done (Strict Reviewer): throwaway reproduction on live data gives 0 mismatches with the fix; 2 new tests fail on current code; 93/93 `src/lib/static/` tests pass with the fix. No repo file changed except the spec.
- 2026-12-16, T041 build (Builder) and strict review (own reruns): red 2 failed of 27, then 27/27; `pnpm check` exit 0, 681/681, knip clean; build 68/68 pages, 54 `/comps/[slug]` paths, routes 1d / 1w; read-only dry run exit 0, 0 mismatches, nothing written. Committed `9fea7a1` on `phase-005-sync-fix` (9 files).
- 2026-12-16, release (owner `release`): branch pushed, PR #7 opened to `main`; checks `check` (CI run 49747080900), Vercel and Vercel Preview Comments all pass; mergeable. Preview: https://tft-compstat-git-phase-005-sync-fix-charintorn.vercel.app.
- 2026-12-16, merged (owner `merged`): PR #7 merged at 07:58 UTC as merge commit `3092057`. Main CI run 49748711593 pass; Vercel production status success. Branch `phase-005-sync-fix` deleted locally (kept on origin, as for earlier phases).
- Pending (D4 A, owner): one `sync-meta.yml` dispatch on `main` (not 02:30 to 03:45 UTC), then close Issue #1 after a green run. At record time no run after `3092057` exists; the last run is the failed scheduled run 49663120132.

## Suggested next work
- After T041: check patch 19.2 (label, brief, `PATCH_RELEASES` row), T035, Set 18 removal (including the Set 18 comp pages from `getCompSlugs` and the T034 display-name tag follow-up), set-agnostic rollover, T036 `.gitattributes` last. Next free task id after T041: T042.

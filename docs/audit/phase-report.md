# Phase report

## Phase
Phase 7: set-18-removal (branch `phase-007-set-18-removal`, cut from `main` at `8b421b6` on 2026-12-17).
Goal: drop Set 18 from the code and the site now that Set 19 is live on patch 19.2 (owner decision "drop Set 18 entirely"). Candidate scope from the Backlog: the Set 18 comp pages that `getCompSlugs` still prerenders (ledger row 26), the brief display-name tag scope (row 31), the CommunityDragon holder rule (row 35), and the Set 18 rollback path and files (T035/T036 in earlier specs). Deleting live Set 18 database rows is irreversible and needs a separate owner confirmation.
Models: `TFT Lead` claude-opus-5-5, `TFT Builder` claude-sonnet-5-5, `TFT Reviewer` claude-sonnet-5-5, `TFT Strict Reviewer` claude-opus-5-5 (from `workflow/orchestrator/runtimes.md`).

## Tasks
- T043 (owner `task next`, 2026-12-17): cut Set 18 from the code and site (Set 18 comp pages, brief name-tag scope, Set 18 rollback path, `data/curated/18/`); no live database writes (strict) (pause after spec)

| Task | Sha | Reviewer | Rounds | Result |
|---|---|---|---|---|
| T043 | `f7d4c7e` | TFT Strict Reviewer | 1 | APPROVED, 0 blocking |

## Owner questions
- 2026-12-17, T043 stop 2a (pause after spec by order; pause-list hit: deleting 35 files the task did not create; Production touch points not `none`). Spec: `workflow/stages/01_spec/output/task-T043-spec.md`.
  - D1, Set 18 comp URLs after deploy. A (recommended): "Comp not found" soft 404 (HTTP 200 + `noindex`). B: 308 redirect of the 29 slugs to `/comps` in `next.config.ts`. C: real 404 through a new `proxy.ts` with a database check per request.
  - D2, the daily job unpublishes the 29 Set 18 comps after merge (rows kept). A (recommended): accept. B: keep `data/curated/18/comps/` until the live deletion step.
  - D3, Set 18 rollback cut. A (recommended): docs only. B: also a `sync:static` guard (pause-list `scripts/sync-static.ts`).
  - D4, CommunityDragon holder-rule Backlog row. A (recommended): stays in the Backlog for the set-agnostic rollover task. B: fold into T043.
  - Answer: owner `go` (2026-12-17), all recommended options.

## Decisions
- T043 (owner `go`, 2026-12-17): D1 A (soft 404 "Comp not found", no redirect, no `next.config.ts` or `proxy.ts`), D2 A (accept the daily job unpublishing the 29 Set 18 comps; rows kept), D3 A (rollback retired in docs only), D4 A (CommunityDragon holder-rule row stays in the Backlog for the set-agnostic rollover task).

## Unsure or unverified
- `/bis` recovery cause: inferred as too few 19.2 games on the first patch day; not proven in code.

## Follow-ups
- Ledger Backlog row 37 (`/bis`): marked done in the deploy record.
- Add `champion-bis.yaml` and `augment-tiers.yaml` to `patch-consistency.test.ts`'s sources: new Backlog row (not urgent).
- T043 review (non-blocking): spec gate 5 counts 26 `.html` files in `.next/server/app/comps` because of the `[slug].html` fallback shell (25 real comp pages); stale "Set 18" comments in `src/lib/static/lookup.ts` and `src/lib/static/names.ts`; stale comment at `data/curated/19/meta-notes.yaml:4` (owner-approved text). The comment items are new Backlog rows; the gate 5 count is spec wording only.
- Next daily sync on `main`: check the log for `Unpublished comps whose file was removed:` with the 29 Set 18 slugs (Backlog row). The live Set 18 URL check passed (see Gates).
- Deleting live Set 18 rows: separate owner-confirmed step (preconditions in T043 spec section 9; Backlog row).

## Gates
- 2026-12-17, `/bis` recheck (owner `เช็ก /bis`, read-only): scheduled `sync-meta.yml` run 50016696480 (started 09:05 UTC, delayed from 03:00) passed; bot commit `8b421b6` (31 files); Vercel success. `champion-bis.yaml` `patch: "19.2"`, 53 champions; all 6 Set 19 feed files say 19.2; `patch-consistency.test.ts` 3/3 pass. Live `/bis` reads "53 champions · patch 19.2".
- 2026-12-17, phase 7 cut: `main` and `origin/main` both `8b421b6`, clean tree.
- 2026-12-17, T043 spec done (Strict Reviewer, scratch copy outside the repo): red 7 failed / 1 passed of 8 new tests, green 8/8; full suite 690/690 in 59 files with `data/curated/18/` removed; tsc, eslint, knip clean. Build not run in Stage 01; expected 39 pages and 25 `/comps/[slug]` (from 68 and 54).
- 2026-12-17, T043 build (Builder) and strict review (own reruns): red 7 failed / 1 passed, then 8/8; `pnpm check` 690/690 in 59 files, tsc, lint, knip clean; baseline build 68 pages, 54 comps, 37 brief icons; after: 39/39 pages, 25 comp pages (same slugs as the Set 19 files), 0 of the 29 Set 18 slugs, home shows "Set 19 · Patch 19.2" and "Patch 19.2 brief", 37 icons (all 16 tagged lines keep a Set 19 icon); line endings kept; 0 em dashes. Committed `f7d4c7e` on `phase-007-set-18-removal` (49 files, 35 of them deletions under `data/curated/18/`, with `AGY-Task: T043`).
- 2026-12-17, release (owner `release`): branch pushed, PR #9 opened to `main`; checks `check` (CI run 50028581081), Vercel and Vercel Preview Comments all pass; mergeable, state clean. Preview: https://tft-compstat-git-phase-007-set-18-removal-charintorn.vercel.app (Vercel login wall, so not viewed by the Lead).
- 2026-12-17, merged (owner `merged`): PR #9 merged at 11:13 UTC as merge commit `1d88696` (2 parents, not a squash); local `main` fast-forwarded from `8b421b6`. Main CI run 50039779896 success; Vercel production status success on `1d88696`.
- 2026-12-17, live checks (read-only curl on https://tft-compstat.vercel.app): `/comps/vanguard-ahri` HTTP 200 with "Comp not found" and `noindex`; `/comps` links 25 comp pages, none of the sampled Set 18 slugs; Set 19 `/comps/bodyguard-jax-seraphine` renders; `/` shows "Set 19 · Patch 19.2" and "Patch 19.2 brief", no "Set 18"; `/bis` reads "53 champions · patch 19.2".
- 2026-12-17, deploy record: ledger T043 Commit cell `f7d4c7e`, Backlog row 37 done, 5 new Backlog rows (T043 follow-ups, live Set 18 row deletion, BIS and augment patch test), Phase 007 section moved after Phase 006; no `<sha>` placeholders in `docs/audit/refactor-log.md` or `AGY_LOG.md`.
- 2026-12-17, phase 7 closed (owner `record`): deploy record `2ba4c8b` on `main`; no sync has run since the merge (latest scheduled run 50016696480 at 09:05 UTC, before the merge), so the Set 18 unpublish is still to be seen. This report committed to `main` with `[skip ci]`.

## Suggested next work
- Next free task id after T043: T044.
- Order: 1) read-only unpublish check below, 2) live Set 18 row deletion if the owner wants it, 3) set-agnostic rollover before Set 20, 4) T036 and small cleanups.
- After the next daily sync on `main` (2026-12-18, often delayed past 03:00 UTC): read its log for the unpublish line with the 29 Set 18 slugs (read-only).
- Live Set 18 row deletion (owner go only, backup first, then drop the Set 18 rows in `patches.ts` and `SET_NAMES[18]`).
- Set-agnostic rollover (with the CommunityDragon holder rule, Backlog row 35), so Set 20 needs no code edits.
- T036 line-ending check (`.gitattributes`) and the small comment cleanups from T043.

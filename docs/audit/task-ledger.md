# Task ledger

Every ICM task updates this file in Stage 02. Leave the `Commit` cell empty during the phase; `TFT Lead`'s post-merge deploy record fills it once per phase.

Status values: `todo`, `in-progress`, `done`, `dropped` (with one-line reason).

Tasks 1 to 32 (pre-ICM) are recorded in `AGY_LOG.md`. ICM tasks start at **T033** (Phase 1).

## Backlog

| Item | Source | Status |
|---|---|---|
| Diagnose daily `sync-meta.yml` failures (GitHub Issue #1, failing since 2026-12-10) and plan/execute new TFT set rollover (Set 18 -> new active set, `scripts/sync-static.ts`, `data/curated/<setId>/`, live rollover runbook) | Owner request 2026-12-15; GitHub Issue #1 (`sync-failure`) | in-progress (phase 1: Set 19 live via L1; phase 2: L2 sync passes (run 49535387233), but its commit step skips new `data/curated/19/` files, see the `sync-meta.yml` change-check row; phase 3: L2 run 49552234109 committed `data/curated/19/` as `2e664fc`, `/augments` and `/bis` show Set 19; phase 4: T034 merged as `d0f3296`, live header and `/` brief read Patch 19.1c, main CI green; phase 5: T041 merged as `3092057` (fixes the 2026-12-16 daily sync failure in code), main CI green; owner-approved `sync-meta.yml` run 49749490663 on `main` passed (0 mismatches, bot commit `f4282a0`), Issue #1 closed 2026-12-16; phase 6: T042 merged as `2264507`, live header and `/` brief read Patch 19.2, main CI green; phase 7: T043 merged as `1d88696`, `/comps` serves Set 19 only and live `/comps/vanguard-ahri` reads "Comp not found", main CI green; left: live Set 18 row deletion and set-agnostic rollover) |
| Fix stale comps not updating when the TFT meta shifts (audit `scripts/sync-meta.ts`, `scripts/seed-curated.ts`, `src/lib/curated/comp-sync.ts`, `scripts/lib/revalidate.ts`, and `.github/workflows/sync-meta.yml` end to end) | Owner request 2026-12-15 | todo |
| Fix patch label mismatch breaking CI on `main`: synced `champion-tiers.yaml`, `item-tiers.yaml`, `openers.yaml` say 18.7 while `meta-notes.yaml` and `src/lib/sync/patches.ts` stop at 18.2 (3 failing tests in `src/lib/curated/patch-consistency.test.ts`) | Phase 0 deploy record 2026-12-15 (PR #2 and main CI run 49448770908) | done in Phase 004 (T034) |
| Fix `sync:meta` for Set 19 so runbook L2 passes: the near-miss resolver maps MetaTFT `DA_Sona19` (cost 7, not a static champion) to `DA_Leona19` (duplicate in `champion-tiers.yaml`), and augment api_name `DA_AllThatShimmers+` fails the `^[A-Za-z0-9_]+$` schema rule | Phase 1 deploy record 2026-12-15 (L2 run 49515149631) | done in Phase 002 (T039) |
| [follow-up] T037: on path T037 the daily run still needs CommunityDragon `content-metadata.json` and `en_us.json` to pick the source, so a CommunityDragon outage also fails the daily Set 19 refresh | T037 review round 2 | done in Phase 008 (T044) |
| [follow-up] T037: after L2 passes, check the first Set 19 `augment-tiers.yaml` against the `Augments for set 19 from MetaTFT's lookup (Data Dragon icons for X of Y).` line (count and icon coverage) | T037 review round 2 | done (Phase 3 deploy record: L2 run 49552234109 says 345 of 367; committed file has 360 augments, 345 with an icon, 15 without) |
| [follow-up] T038: `riot:setup` sweeps orphan `matches` rows only when a stale account exists (`housekeeping.ts:176`); add the sweep to a plain `riot:setup` or to `riot:purge` | T038 review round 1 | todo |
| [follow-up] T038: `riot:setup --dry-run` now needs the Supabase env and reads live Supabase; add one README sentence | T038 review round 1 | todo |
| [follow-up] T038: Set 18 games in the 20-id window are refetched on every sync (up to 23 calls, inside the 25 cap) until Set 19 games push them out; watch `skippedOtherSet` | T038 review round 1 | todo |
| Fix `.github/workflows/sync-meta.yml` "Check for changes": `git diff --quiet -- data/curated` ignores untracked files, so the new `data/curated/19/` files from L2 (augment tiers, BIS, openers) were never built or committed, and `/augments` and `/bis` still show Set 18 | Phase 2 deploy record 2026-12-15 (L2 run 49535387233) | done in Phase 003 (T040) |
| [follow-up] T039: after the Set 19 augment file is committed, check that the `All That Shimmers+` icon loads on the augments page (`%2B` through `next/image`) | T039 review round 1 | done (Phase 3 deploy record: icon loads on live `/augments`, 0 broken images) |
| [follow-up] T039: during the live seed no tier list is current for a few seconds (Set 18 cleared before Set 19 is set; `tiers` cache revalidated only at the end) | T039 review round 1 | todo |
| [follow-up] T039: spec gate commands that call `tsx.CMD` break on the space in the repo path; use `node <repo>\node_modules\tsx\dist\cli.mjs` in rehearsal steps | T039 review round 1 | todo |
| [follow-up] T040: `getCompSlugs` (`src/lib/curated/queries.ts:526-533`) has no set filter, so the 29 Set 18 comp pages are still prerendered next to the 25 Set 19 ones (build 68 pages); belongs with dropping Set 18 (T035/T036) | T040 review round 1 | done in Phase 007 (T043) |
| [follow-up] T040: build page counts depend on live Supabase comp rows, so they cannot be compared across tasks; record the `/comps/[slug]` count next to the page count in build gates | T040 review round 1 | todo |
| Fix the daily `sync-meta.yml` failure of 2026-12-16 (scheduled run 49663120132 on `aa657af`, Issue #1 comment): "Sync static game data" stopped on the TFT Academy cross-check mismatch `DA_RnB19: kind unique on MetaTFT, origin on TFT Academy` (the `DA_CrownguardRadiant` name line in the log is a note and does not stop a run); nothing written | Phase 4 deploy record 2026-12-16 | done in Phase 005 (T041) |
| [follow-up] T034: `context/architecture.md:1170-1171` still says removing the header pill returns `/augments` to 30d / 1y; since T034 `getAugmentTiers` is `cacheLife("days")` (replacement text in `task-T034-review.md` section 8) | T034 review round 1 | done in Phase 005 (T041) |
| [follow-up] T034: Prodigy Emblem's Riot id is the placeholder `TFT_Emblem_CHANGEME` (icon loads); re-check the brief tag when Data Dragon gives it a real id, no fallback | T034 review round 1 | todo |
| [follow-up] T034: brief tags by display name (`resolveBriefEntity`, `meta-brief.ts:44,53,62`) match across every set's static rows; limit name matches to the active set when Set 18 data is dropped (T035/T036) | T034 review round 1 | done in Phase 007 (T043) |
| [follow-up] T041: TFT Academy, tactics.tools and OP.GG still say "Prismatic Crownguard" after Riot's 19.2 fix; re-check that the Crownguard name note goes away once TFT Academy updates, no action in code | T041 spec | todo |
| [follow-up] T041: MetaTFT's lookup tracks PBE builds (`patch pbe`), so a PBE change can stop the live daily sync before live and TFT Academy catch up | T041 spec | todo |
| [follow-up] T041: the thrown cross-check error names only a count (`Cross-check failed: N mismatches`); put the mismatch lines into it, in `scripts/sync-static.ts:190-192` | T041 spec (D3 A) | todo |
| [follow-up] T041: the CommunityDragon path also takes trait types from MetaTFT (`scripts/lib/meta-feed.ts:189-192`) with no holder rule, so R&B would be stored as "Unique" with no warning if Set 19 ever used that path; decide with the set-agnostic rollover task | T041 review round 1 | done in Phase 008 (T044) |
| Patch 19.2 on `main`: sync run 49749490663 (bot commit `f4282a0`) wrote patch 19.2 into `data/curated/19/champion-tiers.yaml`, `item-tiers.yaml` and `openers.yaml`, while `meta-notes.yaml` says 19.1c and `PATCH_RELEASES` stops at 19.1; `src/lib/curated/patch-consistency.test.ts` fails 3 of 3 locally, so the next CI run on `main` is red; the header still reads 19.1c. Needs a Set 19 brief for 19.2 (owner-approved text) and a `PATCH_RELEASES` 19.2 row | Phase 5 deploy record 2026-12-16 | done in Phase 006 (T042) |
| `/bis` shrank on patch day: sync run 49749490663 (bot commit `f4282a0`) cut `data/curated/19/champion-bis.yaml` from 59 champions to 11 and labelled it `patch: "19.1"` while the other feed files say 19.2; live `/bis` showed "11 champions · patch 19.1" on 2026-12-16. Likely the newest-day patch vote (`scripts/sync-bis.ts:176-187`) and the game floors on a fresh patch; inferred from code, not reproduced. `champion-bis.yaml` and `augment-tiers.yaml` are not in `patch-consistency.test.ts`'s sources. Recheck after the next daily sync | T042 spec 2026-12-16 | done (2026-12-17 scheduled run 50016696480, bot commit `8b421b6`: 53 champions, `patch: "19.2"`, live `/bis` reads "53 champions · patch 19.2"; recovered without a code change, cause still inferred) |
| [follow-up] T043: comments still use Set 18 as the item-count example (`src/lib/static/lookup.ts:14,25`, `src/lib/static/names.ts:96`, "771 in Set 18"); reword set-neutral | T043 review round 1 | todo |
| [follow-up] T043: `data/curated/19/meta-notes.yaml:4` says names resolve across every set, stale since the brief resolves against the active set only; owner-approved file, fix with the next brief edit | T043 review round 1 | todo |
| [follow-up] T043: check the next daily `sync-meta.yml` run on `main` logs `Unpublished comps whose file was removed:` with the 29 Set 18 slugs (rows kept, `is_published=false`) | T043 review round 1 | todo |
| Delete the Set 18 rows from live Supabase (owner go, strict-reviewed script, backup first, run outside 09:30 to 10:45 Thai), then drop the Set 17 and Set 18 rows in `data/curated/patch-releases.json` (`SET_NAMES` was removed in T045) | T043 spec section 9 | todo |
| Add `champion-bis.yaml` and `augment-tiers.yaml` to the `patch-consistency.test.ts` sources so a BIS or augment patch label that lags fails CI | Phase 7 `/bis` check 2026-12-17 | todo |
| [follow-up] T044: the holder rule on the CommunityDragon path counts form rows as holders (Set 18 `DA_18_LuxUniqueTrait`, 10 Lux rows); count holders by champion name or skip form rows, and at the first Set 19 switch-back run read the log for `unique, but N shop champions carry it` lines other than `DA_RnB19` | T044 review round 1 | todo |
| [follow-up] T044: extract `loadChosen` in `scripts/sync-static.ts` with injected loaders so its switch-back and outage branches get unit tests (T046 edits this file) | T044 review round 1 | done in Phase 010 (T046) |
| [follow-up] T044: `docs/runbooks/set-19-rollover.md:149` should read "containing", not "ending", `now lists set 19, which MetaTFT wrote` (T046 replaces the runbook) | T044 review round 1 | done in Phase 010 (T046) |
| [follow-up] T044: check the next daily `sync-meta.yml` run on `main` logs `Reading set 19 from MetaTFT:` (replaces `Refreshing active set 19 from MetaTFT`) with 0 mismatches | T044 review round 1 | done 2026-12-19 (run 50467175603: `Reading set 19 from MetaTFT:`, 0 mismatches) |
| [follow-up] T045: at patch 19.3, check the row the daily `sync:meta` adds to `data/curated/patch-releases.json` against Riot's release date (the day 1 = UTC date of `updated` rule is checked on patch 19.2 only) | T045 spec section 8 | todo |
| [follow-up] T045 review: extract `planPatchRelease` from `scripts/sync-meta.ts` with an injected `fetchDailyGames` and test it (a known label makes no request, an empty feed throws, a new label gives the row and file text with `source: "metatft"`, an out-of-order date throws before a write) | T045 review section 8 | todo |
| [follow-up] T045 review nit: `context/architecture.md:392` still lists the 17.1, 18.1 and 18.2 release dates by hand, duplicating `data/curated/patch-releases.json`; reword when that section is next touched | T045 review section 8 | todo |
| [follow-up] T046: at the first real new set, check the prepare run and the owner's approval run against `docs/runbooks/set-rollover.md` (both paths are proven by tests and dry runs only) | T046 spec section 8 | todo |
| [follow-up] T046 review: add an injected-client test for `writePrepared` and `storedRows` (`scripts/sync-static.ts:245-268`) so "set inactive, items insert-only" is pinned at the write call | T046 review | todo |
| [follow-up] T046 review: add a pinned `actionlint` step to `ci.yml` (the workflow is checked as text only) | T046 review | todo |
| [follow-up] T046 review: read the first scheduled `sync-meta.yml` run after the merge against spec section 8 "Expected log" (`Plan: refresh set 19.`, prepare and activate skipped, `All sync steps passed.`, green close closes nothing) | T046 review | done (run 50604396417 on 2026-12-20: `Plan: refresh set 19.`, prepare and activate skipped, `All sync steps passed.`, bot commit `b310051`) |
| [follow-up] T047 review: make the `/me` header build the admin client lazily so CI no longer needs `SUPABASE_SERVICE_ROLE_KEY`, then give Dependabot only the Supabase URL and anon key (Dependabot PR builds fail without secrets, D6) | T047 review | todo |
| [follow-up] T047: Dependabot PR #15 (npm-major: eslint 10, supabase CLI 3, typescript 7) fails CI at lint because typescript-eslint does not support TS 7.0; hold the majors until typescript-eslint supports TS 7, or ignore the typescript major in `.github/dependabot.yml` | Phase 011 deploy check 2026-12-22 | todo |

## Phase 001: set-19-rollover

| Task | Description | Status | Gate | Commit |
|---|---|---|---|---|
| T033 | Docs only: owner runbook `docs/runbooks/set-19-rollover.md` (source-aware, T037 placeholders) and fix `context/architecture.md:439` (a dry run that meets a rollover throws) | done | pass (docs-only: scope, 1+/1- on architecture.md, 0 em dashes) | f1dc380 |
| T037 | MetaTFT static source for Set 19: allow-list and `--source` flag, TFT Academy cross-check, Data Dragon icons, MetaTFT augments, runbook path T037 | done | targeted 65/65; typecheck, lint, knip, build pass; test 628/631 (3 older `patch-consistency` failures, T034); both dry runs as expected | 058a6f9 (missing `AGY-Task: T037` trailer; owner chose no amend) |
| T038 | Re-key the Riot account (`riot:setup --replace`), store only active-set matches in sync and backfill, new `riot:purge`, `getTrackedPuuid` guard | done | targeted 38/38 (red first); typecheck, lint, knip, build pass; test 648/651 (3 older `patch-consistency` failures, T034); no script run | a1a877a |

## Phase 002: set-19-only

| Task | Description | Status | Gate | Commit |
|---|---|---|---|---|
| T039 | Fix `sync:meta` for Set 19: a feed name is corrected only for a case or punctuation change (`DA_Sona19` is no longer mapped to Leona), augment api names accept a trailing `+` (icon file name percent-encoded), `seed:curated` seeds a `current: true` list of another set as not current | done | targeted 125/125 (red first: 14 failed); typecheck, lint, knip, build 43/43 pass; test 663/666 (3 older `patch-consistency` failures, T034); `sync:meta` and `sync:static` dry runs as expected; D4 rehearsal 4 steps exit 0 | e4b7fd3 |

## Phase 003: set-19-publish

| Task | Description | Status | Gate | Commit |
|---|---|---|---|---|
| T040 | Fix `.github/workflows/sync-meta.yml` "Check for changes": it now uses `git status --porcelain --untracked-files=all -- data/curated`, so new files (a new set folder) are built and committed, and it prints the changed files; new `scripts/sync-meta-workflow.test.ts` | done | targeted 4/4 (red first: 1 failed); typecheck, lint, knip, build 68/68 pass; test 667/670 (3 older `patch-consistency` failures, T034); Git Bash run of old and new step text as expected; no workflow or sync run | 12154e6 |

## Phase 004: set-19-patch

| Task | Description | Status | Gate | Commit |
|---|---|---|---|---|
| T034 | Header patch label and `/` meta brief read only the active set (`readActiveCuratedFile`, also openers, BIS and augments), new Set 19 brief for 19.1c, `PATCH_RELEASES` 19.1, patch-consistency compares the base patch | done | targeted 41/41 (red first: 9 failed); check pass, test 677/677, knip clean; build 68/68 pages, 54 `/comps/[slug]` paths; prerendered header `Set 19 · Patch 19.1c`, card `Patch 19.1c brief`; no sync, seed or rederive run | 34457d4 |

## Phase 005: sync-fix

| Task | Description | Status | Gate | Commit |
|---|---|---|---|---|
| T041 | Fix the daily sync stop on R&B's trait kind: a trait MetaTFT types `unique` while two or more shop champions carry it is stored with no kind and a warning; other kind conflicts still stop the run; T034 docs nit folded in | done | targeted 27/27 (red first: 2 failed); check pass, test 681/681, knip clean; build 68/68 pages, 54 `/comps/[slug]` paths; `sync-static.ts --dry-run` exit 0, 0 mismatches, nothing written | 9fea7a1 |

## Phase 006: set-19-patch-19-2

| Task | Description | Status | Gate | Commit |
|---|---|---|---|---|
| T042 | Set 19 brief for patch 19.2 (owner-approved text), `PATCH_RELEASES` 19.2 released 2026-12-15, CI green | done | targeted 37/37 (red first: 3 failed); check pass, test 682/682, knip clean; build 68/68 pages, 54 `/comps/[slug]` paths; prerendered header `Set 19 · Patch 19.2`, card `Patch 19.2 brief`; no sync, seed or rederive run | `975f0bf` |

## Phase 007: set-18-removal

| Task | Description | Status | Gate | Commit |
|---|---|---|---|---|
| T043 | Cut Set 18 from the code and the site: `/comps/[slug]` and `getComp` read only the active set, the `/` brief resolves names against the active set only, `data/curated/18/` deleted, Set 18 rollback retired in the runbook; no live database write | done | targeted 8/8 (red first: 7 failed, 1 passed); check pass, test 690/690, knip clean; build 39/39 pages, 25 `/comps/[slug]`, no Set 18 slug; brief icons 37/37 | `f7d4c7e` |

## Phase 008: set-agnostic-rollover

| Task | Description | Status | Gate | Commit |
|---|---|---|---|---|
| T044 | Set-agnostic static source: no set number in the source choice, a run with no `--set` refreshes the active set, a set MetaTFT wrote switches back to CommunityDragon only when no champion or trait is missing, a CommunityDragon outage no longer fails a MetaTFT set, one shared holder rule on both paths; no live write | done | targeted 43/43 (red first: 12 failed, 28 passed); check pass, test 697/697, knip clean; build 39/39 pages; dry runs: static exit 0 with 0 mismatches, `--set 18` refused, meta exit 0, nothing written | `64d3c74` |

## Phase 009: patch-as-data

| Task | Description | Status | Gate | Commit |
|---|---|---|---|---|
| T045 | Patch labels and set name as data: release dates move to `data/curated/patch-releases.json`, checked at import, and `sync:meta` adds the row for a new patch from MetaTFT's daily game counts (it stops and prints the hand row when it cannot date one); the set name comes from MetaTFT's lookup on both static paths and `SET_NAMES` is removed; no live write | done | targeted 80/80 (red first: 16 failed, 64 passed); check pass, test 711/711 in 61 files, knip clean; build 39/39 pages; dry runs: meta exit 0 (patch 19.2, no new patch), static exit 0; date probe `19.2 2026-12-15` | `9fccf0c` |

## Phase 010: comp-always-fresh

| Task | Description | Status | Gate | Commit |
|---|---|---|---|---|
| T046 | Comps never stall: a failed static, prepare, meta, BIS or openers step no longer stops the others (what changed is built and committed, then the run ends red and one `sync-failure` issue names each failed step with its command and last 20 log lines, secret values removed; a green run closes it); a new set MetaTFT reports is prepared inactive by the daily job (`sync:plan`, `sync:static --set N --prepare`, seeded not current) and approved once with `activate_set`; `sync:bis` and `sync:openers` default to the active set; `loadChosen` extracted and tested; `docs/runbooks/set-19-rollover.md` replaced by `set-rollover.md`; no live write | done | targeted 119/119 in 9 files (red first: 7 failed, 63 passed of 70, 5 files failed at import); check typegen, tsc, eslint, knip clean, test 762/762 in 66 files; build 39/39 pages; read-only runs: `sync:plan` `Plan: refresh set 19.`, `sync:static` dry run exit 0, the three prepare refusals as the spec, `sync:meta` dry run exit 0; report check hides the secret | `71c94f7` |

## Phase 011: dependency-security

| Task | Description | Status | Gate | Commit |
|---|---|---|---|---|
| T047 | Dependency security upgrade: `next` and `eslint-config-next` 16.5.3, `react` and `react-dom` 19.3.1, `zod` ^4.6.7, `vitest` ^5.1.2, in-range transitive refresh with no overrides; `next.config.ts` `experimental.agentUpgrade: false`; `AGENTS.md:3` heading level; version notes in `context/architecture.md` and `README.md`; new `.github/dependabot.yml` (weekly, grouped, nothing merges on its own) and `scripts/dependency-security.test.ts` (13 tests); no `src/` change, no live write | done | targeted 13/13 (red first: 9 failed, 4 passed); `pnpm audit` 43 to 0 (5 critical, 12 high before) and `--prod` 22 to 0; frozen install exit 0; check typegen, tsc, eslint, knip clean, test 775/775 in 67 files; build 39/39 pages, no agent upgrade message; smoke of 7 pages and one `/_next/image` URL all 200, port 3047 freed | `ff929b8` |

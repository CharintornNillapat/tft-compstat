# Task ledger

Every ICM task updates this file in Stage 02. Leave the `Commit` cell empty during the phase; `TFT Lead`'s post-merge deploy record fills it once per phase.

Status values: `todo`, `in-progress`, `done`, `dropped` (with one-line reason).

Tasks 1 to 32 (pre-ICM) are recorded in `AGY_LOG.md`. ICM tasks start at **T033** (Phase 1).

## Backlog

| Item | Source | Status |
|---|---|---|
| Diagnose daily `sync-meta.yml` failures (GitHub Issue #1, failing since 2026-12-10) and plan/execute new TFT set rollover (Set 18 -> new active set, `scripts/sync-static.ts`, `data/curated/<setId>/`, live rollover runbook) | Owner request 2026-12-15; GitHub Issue #1 (`sync-failure`) | todo |
| Fix stale comps not updating when the TFT meta shifts (audit `scripts/sync-meta.ts`, `scripts/seed-curated.ts`, `src/lib/curated/comp-sync.ts`, `scripts/lib/revalidate.ts`, and `.github/workflows/sync-meta.yml` end to end) | Owner request 2026-12-15 | todo |
| Fix patch label mismatch breaking CI on `main`: synced `champion-tiers.yaml`, `item-tiers.yaml`, `openers.yaml` say 18.7 while `meta-notes.yaml` and `src/lib/sync/patches.ts` stop at 18.2 (3 failing tests in `src/lib/curated/patch-consistency.test.ts`) | Phase 0 deploy record 2026-12-15 (PR #2 and main CI run 49448770908) | todo |

## Phase 001: set-19-rollover

| Task | Description | Status | Gate | Commit |
|---|---|---|---|---|
| T033 | Docs only: owner runbook `docs/runbooks/set-19-rollover.md` (source-aware, T037 placeholders) and fix `context/architecture.md:439` (a dry run that meets a rollover throws) | done | pass (docs-only: scope, 1+/1- on architecture.md, 0 em dashes) | |
| T037 | MetaTFT static source for Set 19: allow-list and `--source` flag, TFT Academy cross-check, Data Dragon icons, MetaTFT augments, runbook path T037 | done | targeted 65/65; typecheck, lint, knip, build pass; test 628/631 (3 older `patch-consistency` failures, T034); both dry runs as expected | |
| T038 | Re-key the Riot account (`riot:setup --replace`), store only active-set matches in sync and backfill, new `riot:purge`, `getTrackedPuuid` guard | done | targeted 38/38 (red first); typecheck, lint, knip, build pass; test 648/651 (3 older `patch-consistency` failures, T034); no script run | |

# Review: T038 Re-key the Riot account and keep only active-set matches

## Round 1

### 1. Metadata

- **Task:** T038
- **Date:** 2026-12-15
- **Round:** 1
- **Reviewer role:** strict (TFT Strict Reviewer; pause-list hits `scripts/riot-*.ts` and `AGENTS.md`, production touch points in spec section 8)
- **Verdict:** APPROVED
- **Target files:** `src/lib/sync/housekeeping.ts` (new), `src/lib/sync/housekeeping.test.ts` (new), `src/lib/sync/sync-service.ts`, `src/lib/sync/sync-service.test.ts`, `scripts/riot-setup.ts`, `scripts/riot-backfill.ts`, `scripts/riot-purge.ts` (new), `package.json`, `README.md`, `docs/runbooks/set-19-rollover.md`, `context/architecture.md`, `AGENTS.md`, `AGY_LOG.md`. Bookkeeping: `docs/audit/task-ledger.md`, `workflow/stages/02_build/output/task-T038-build.md`.

### 2. Summary

A new `housekeeping.ts` reads the active set (an error when none) and plans then deletes the stale account's rows in FK order, plus a guarded purge of other-set matches. The sync and the backfill now store a match only when its set equals the active set, `getTrackedPuuid` throws on two accounts, `riot:setup` refuses a different stored puuid without `--replace`, and a new `pnpm riot:purge [--dry-run]` exists. The docs (README, runbook L3, architecture, AGENTS, AGY_LOG) follow the spec text, and the owner's D1 to D4 picks are all option A.

### 3. Contracts and invariants

Checked against spec section 5 and the code, not the build report.

| # | Contract | Result |
|---|---|---|
| Spec code | `housekeeping.ts`, `riot-purge.ts`, `housekeeping.test.ts` against the spec 5.1, 5.5 and 6.2 blocks | Pass: byte-identical (line endings normalised), compared by script |
| Spec code | Every other fenced block in sections 5 and 6, line by line in the target files | Pass, except one header line (see nit 1) |
| 1 | Active set never guessed: `getActiveSetNumber` reads `tft_sets.is_active` with `maybeSingle()` and throws the exact message; no fallback | Pass (`housekeeping.ts:112-116`). In `syncPlayer` the throw is caught as a plain error: `status: "error"`, `COOLDOWN_S` (120 s), nothing stored (`sync-service.ts:169`, `:221-228`) |
| 2 | Store only the active set; `?? 0` never stored as set 0; active set read only when `missing.length > 0` | Pass (`sync-service.ts:169`, `:180-183`; `riot-backfill.ts:69`, `:75-78`). The backfill reads the active set unconditionally, after its own early exit when nothing is missing, as in spec 5.4 |
| 3 | `SyncResult` ok variant gains `skippedOtherSet`; other variants unchanged | Pass (`sync-service.ts:62`, `:213`). No other producer of the ok variant in `src/` (grep); `actions.ts` compiles unchanged (typecheck pass) |
| 4 | `getTrackedPuuid` `.limit(2)`, throws on 2 rows, 0 rows returns `undefined` | Pass (`sync-service.ts:236-240`) |
| 5 | Replace order without cascades: `sync_state`, `rank_snapshots`, `player_matches` by puuid, orphan `matches` in 100-id batches, then `riot_accounts`; caller upserts after | Pass (`housekeeping.ts:174-184`, `riot-setup.ts:236-252`). Re-checked the FKs: `init.sql:140`, `:165`, `:186` reference `riot_accounts (puuid)` with no `on delete`; only `:164` (`player_matches.match_id`) cascades; no later migration touches these tables (grep of the 8 later migrations: 0 hits) |
| 6 | Plans only read; dry runs write nothing | Pass. `planAccountReplacement` and `planSetPurge` issue only `select`. `riot-setup.ts:224-228` returns before any write; `riot-purge.ts` returns on `--dry-run` and on zero rows before `purgeOtherSets` |
| D1 A | Real run with a different stored puuid and no `--replace` throws "Nothing was written." before any write | Pass (`riot-setup.ts:229-233`; the only earlier write path is the opt-in `--fixture` local file, unchanged) |
| D2 A | Skips are not recorded; no migration, no new table | Pass (no file under `supabase/` changed) |
| D3 A | Purge is a separate owner command; `rank_snapshots`, `riot_accounts`, `sync_state` untouched by it | Pass (`housekeeping.ts:204-211`; `scripts/sync-static.ts` untouched) |
| D4 A | Orphan sweep covers every `matches` row no remaining account references | Pass (`housekeeping.ts:151-165`; test "keeps a match another stored account still references") |
| 7 | Purge re-reads the active set and refuses on change with the exact message; deletes `player_matches` then `matches` by `neq` | Pass (`housekeeping.ts:204-211`). `set_number` is `not null` in both tables (`init.sql:153`, `:168`), so `neq` misses no NULL row and plan counts match the delete |
| 8 | No schema, RLS or grant change | Pass |
| 9 | Scripts bypass the lock, as the backfill already does | Accepted as specified. Not tested (live behaviour) |
| Zero silent fallbacks | No hardcoded set, no pick among accounts, no relabelling | Pass |
| Runbook L3 order | L3 runs after L1, after T038 is merged and its production deploy is ready, after the key is in `.env.local` and on Vercel with a redeploy | Pass (`docs/runbooks/set-19-rollover.md:122-138`); the rollback bullet forbids `riot:purge` while Set 18 is active (`:162`) |
| Spec section 8 | Production touch points: key, merge, L1, L3, purge after later switches | Pass: README step 4, runbook L3 and the architecture paragraph say the same order |
| Paths | `AGY_LOG.md` entry uses repo-relative paths, all template fields, `Deployed: no` | Pass |

### 4. Gates run

All in the foreground on 2026-12-15, `NO_COLOR=1`, logs written through `cmd /c` under `workflow/stages/03_review/output/logs/`.

| Gate | Command | Result | Wall time | Exit | Log |
|---|---|---|---|---|---|
| 1 Red (independent, HEAD code plus the new tests) | `vitest run src/lib/sync/housekeeping.test.ts src/lib/sync/sync-service.test.ts` | Test Files 2 failed (2); Tests 6 failed, 19 passed (25); housekeeping suite: `Cannot find module './housekeeping'` | 2 s | 1 | `T038-red.log` |
| 2 Pass | `pnpm vitest run src/lib/sync/housekeeping.test.ts src/lib/sync/sync-service.test.ts` | Test Files 2 passed (2); Tests 38 passed (38) | 2 s | 0 | `T038-pass.log` |
| 2 Determinism rerun | same | Test Files 2 passed (2); Tests 38 passed (38) | 2 s | 0 | `T038-pass2.log` |
| 3 Check | `pnpm check` | typecheck pass, lint pass, test: Test Files 1 failed, 53 passed (54); Tests 3 failed, 648 passed (651). Only failures: the 3 known `src/lib/curated/patch-consistency.test.ts` tests (T034). Knip not reached by the `&&` chain | 27 s | 1 | `T038-check.log` |
| 3 Knip | `pnpm knip` | no findings | 3 s | 0 | `T038-knip.log` |
| 4 Build | `pnpm build` | Compiled successfully; 43/43 static pages | 17 s | 0 | `T038-build.log` |
| 5 Em dashes | added lines of README, runbook, architecture, AGENTS, AGY_LOG, ledger, package.json, `scripts/`, `src/` (222 lines) plus the 3 new files | 0 | n/a | n/a | n/a |
| 6 No script | none run: not `riot:setup` (also no `--dry-run`), `riot:sync`, `riot:backfill`, `riot:purge` (also no `--dry-run`), `rederive`; no live write | complied | n/a | n/a | n/a |

### 5. Checks

- **Scope:** `git status --porcelain` and `git diff --stat` show only Target files, the ledger, the spec and build files, and the Lead's `docs/audit/phase-report.md`. Nothing outside the list. `git check-ignore -v` on all 13 Target files: none ignored (exit 1). The porcelain output was identical before and after every gate (the build left no new file).
- **Red run (method):** run in an isolated copy, not with `git stash`. `git archive HEAD src test vitest.config.mts tsconfig.json package.json` was unpacked into the reviewer's own OpenBot folder, the working-tree `sync-service.test.ts` and `housekeeping.test.ts` were copied over, and `node_modules` was linked by a junction. Reason: the new non-test files are untracked (a path stash cannot take them without `-u`), and other agents share this working tree. The copy had no `housekeeping.ts`, and its `sync-service.ts` had no `skippedOtherSet`. The repo's git state was never touched.
- **Red run (failures, each matches spec 6.1):** "stores a match of the active set" fails (no `skippedOtherSet`); "another set" and "no set number" fail (`newMatches: 1`, stored); "no set is active" fails with `Request failed: unexpected request to https://sea.api.riotgames.com/tft/match/v1/matches/SG2_173695822`; "nothing is missing" fails (no `skippedOtherSet`); "refuses to pick one of two" fails (`promise resolved "'PUUID_A'" instead of rejecting`). All 18 older tests and "returns the one tracked account" pass, as gate 1 expects.
- **Citations verified:** `init.sql:31-38` (one-active index), `:140`, `:151-153`, `:164-168`, `:186`; `sync-service.ts:60-64`, `:132-240`; `riot-setup.ts` (whole); `riot-backfill.ts` diff; callers of `getTrackedPuuid` (`route.ts:26`, `actions.ts:12`, `me-header.tsx:53`, `queries.ts:99`, `:136`); `vitest.config.mts` (`server-only` stub, `scripts/**` included).
- **Pause list:** `scripts/riot-setup.ts`, `scripts/riot-backfill.ts`, `scripts/riot-purge.ts`, `AGENTS.md` changed exactly as the spec, and the owner approved the spec with `go` at stop 2a. Nothing under `supabase/migrations/`, `src/lib/supabase/`, `src/app/api/`, `src/lib/env.ts`, `src/lib/cache-tags.ts`, `.github/workflows/`, `vercel.json`, `next.config.ts`, `workflow/` (other than stage outputs) or `CLAUDE.md`.
- **Docs sync:** `context/architecture.md` (5.1, 5.2 layer 1, 5.3 pseudo-code, backfill note, housekeeping paragraph), README (rederive block, active-set paragraph, step 4, troubleshooting row, scripts rows), `AGENTS.md:54` and `AGY_LOG.md` match spec 5.7 to 5.11. The README anchor `#4-a-key-from-a-new-riot-app-replace-the-stored-account` matches the new heading.

### 6. Not verified

- Whether `matchSchema` parses a real Set 19 match (no Set 19 fixture; no live call allowed).
- The live row counts (20 player_matches, 1 rank_snapshots, 1 sync_state) and the orphan count: from the Lead's read-only check, not re-read.
- The scripts' wiring against real Supabase and PostgREST (`maybeSingle` on the partial unique index, `in()` with 100 ids, `neq` deletes): typed and linted, but no script was run (gate 6). The owner's L3 dry runs are the first real check.
- Concurrency of `riot:setup --replace` with a cron or `/me` sync during the replace (contract 9), and the non-atomic replace (a failure partway leaves no account until a rerun). Both are reasoned in the spec and not testable without live runs.

### 7. Blocking

None.

### 8. Non-blocking

- [nit] `scripts/riot-setup.ts:7` - the `--fixture` header line has 7 spaces before `also`, while the spec block and the original line have 8, so the column no longer lines up with `--dry-run` and `--replace`. Restore one space when next touching the file.
- [nit] `scripts/riot-backfill.ts:84` - the progress line lost its trailing ellipsis character. This comes from the spec 5.4 text, not from the builder. Harmless.
- [follow-up] `riot:setup` sweeps orphan `matches` rows only when a stale account exists (`housekeeping.ts:176` returns early). An orphan left by a failed `player_matches` upsert under an unchanged puuid still blocks that match for good (this predates T038). A Backlog row could add the sweep to a plain `riot:setup` run or to `riot:purge`.
- [follow-up] `riot:setup --dry-run` now needs the Supabase env and reads live Supabase, so it can no longer run on a machine with only the Riot key. Intended by the spec; worth one README sentence later.
- [follow-up] D2 A cost after L3: each Set 18 game still in the 20-id window is refetched on every sync, including stale-on-read syncs at most every 10 minutes. That is up to 23 calls, inside the 25 cap and the 120 s gate, and it fades as Set 19 games push the Set 18 ones out. The owner can watch `skippedOtherSet` in the `riot:sync` output.

### 9. Rule candidates

- [local] When a Stage 03 red run must remove untracked new files, or other agents share the working tree, reproduce it in an isolated `git archive HEAD` copy with the new test files copied in and `node_modules` linked by a junction, instead of `git stash`. Record the method in the review.

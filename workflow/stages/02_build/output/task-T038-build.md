# Build report: T038 Re-key the Riot account and keep only active-set matches

Branch `phase-001-set-19-rollover`, spec `workflow/stages/01_spec/output/task-T038-spec.md`, owner picks D1 to D4 all option A. Nothing committed, pushed or merged.

## Files changed (14)

New (3): `src/lib/sync/housekeeping.ts`, `src/lib/sync/housekeeping.test.ts`, `scripts/riot-purge.ts`.

Edited (11): `src/lib/sync/sync-service.ts`, `src/lib/sync/sync-service.test.ts`, `scripts/riot-setup.ts`, `scripts/riot-backfill.ts`, `package.json`, `README.md`, `docs/runbooks/set-19-rollover.md`, `context/architecture.md`, `AGENTS.md`, `AGY_LOG.md`, `docs/audit/task-ledger.md` (T038 row, Commit cell empty).

`docs/audit/phase-report.md` shows modified in `git status`; it is the Lead's file and I did not touch it. Code and doc text were taken from the spec as written; the spec section 5 snippets were extracted by script, not retyped. No typing or format adjustment was needed.

## Tests added, red then green

- `housekeeping.test.ts` (new, 13 tests): active set, planning and replacing the account, planning and purging other sets.
- `sync-service.test.ts`: fake extended (`activeSet`, `accounts`, `maybeSingle`), 5 tests in "only the active set is stored (T038)" and 2 in "getTrackedPuuid".

Red run, before any code: `pnpm vitest run src/lib/sync/housekeeping.test.ts src/lib/sync/sync-service.test.ts`, exit 1, log `workflow/stages/02_build/output/logs/T038-red.log`.
- `housekeeping.test.ts`: `Error: Cannot find module './housekeeping'`.
- `sync-service.test.ts`: 6 failed, 19 passed. Failing: stores a match of the active set and reports no skip; fetches but never stores a match of another set; never stores a match with no set number as set 0; stops with an error and stores nothing when no set is active; does not need the active set when nothing is missing; getTrackedPuuid refuses to pick one of two stored accounts.
- Totals: `Test Files 2 failed (2)`, `Tests 6 failed | 19 passed (25)`.

## Gates (all in the foreground, logs in `workflow/stages/02_build/output/logs/`)

| Gate | Command | Result | Log |
|---|---|---|---|
| Red | targeted vitest | exit 1, as above | `T038-red.log` |
| Pass | same targeted vitest | exit 0, 2 files, 38/38 passed | `T038-pass.log` |
| Check | `pnpm check` | exit 1 only on the 3 known `patch-consistency` failures (T034). Typecheck and lint passed. Test Files 1 failed, 53 passed (54); Tests 3 failed, 648 passed (651). Knip skipped by the `&&` chain | `T038-check.log` |
| Knip | `pnpm knip` | exit 0, no output | `T038-knip.log` |
| Build | `pnpm build` | exit 0, 43/43 static pages | `T038-build.log` |

Em dash check: 0 em dashes on added lines of README, runbook, architecture, AGENTS, AGY_LOG, ledger, package.json and the sync files, and 0 in the 3 new files and this report. Older em dashes elsewhere in README and AGENTS (Next.js block) are untouched.

Line endings: CRLF kept in `AGENTS.md` (86), `AGY_LOG.md`, `context/architecture.md` and the ledger, with no bare LF. LF kept in the other files.

## Not done or not verified

- No script of any kind was run (`riot:setup` incl. `--dry-run`, `riot:sync`, `riot:backfill`, `riot:purge`, `rederive`). The scripts have no tests of their own, by spec. L3 in the runbook is the owner's live run.
- Set 19 match parsing is not verified against a real Set 19 match.
- `.env.local` was not read.

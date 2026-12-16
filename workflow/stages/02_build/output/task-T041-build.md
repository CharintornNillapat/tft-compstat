# T041 build report: store no kind for a "unique" trait that several shop champions carry

- Task: T041, phase 005 (`phase-005-sync-fix`, cut from `main` `94ac238`), strict tier.
- Spec: `workflow/stages/01_spec/output/task-T041-spec.md`.
- Owner choices applied (stop 2a, `go`): D1 A, D2 A, D3 A, D4 A.
- Nothing committed, staged or pushed.

## Files changed (6)

| File | Change |
|---|---|
| `src/lib/static/metatft-static.ts` | spec 5.1: a `unique` type with 2+ shop holders (cost 1 to 5) is stored as kind null, one warning, left out of the "No trait type" warning |
| `src/lib/static/metatft-static.test.ts` | 2 tests from spec section 6 (two holders give null, one holder keeps `unique`) |
| `src/lib/static/academy-check.test.ts` | `checkLookup` helper and 2 tests from spec section 6 (two holders give a note, one holder still mismatches) |
| `context/architecture.md` | spec 5.2: new bullet in "MetaTFT static source (T037)"; D2: the `/augments` 30d / 1y sentence now says "before T034" |
| `AGY_LOG.md` | T041 entry |
| `docs/audit/task-ledger.md` | Backlog rows for the sync failure (cause corrected) and the T034 nit marked done, row 13 progress, 3 follow-up rows (including D3 A), Phase 005 table with the T041 row (Commit empty) |

`docs/audit/phase-report.md` shows as modified in `git status`: it is the Lead's file and was not touched. No change to `academy-check.ts`, `scripts/`, `.github/`, fixtures or `data/`.

## Tests: red first, then pass

Command, tests added and implementation unchanged:

```
node node_modules/vitest/vitest.mjs run src/lib/static/metatft-static.test.ts src/lib/static/academy-check.test.ts
```

Exit 1, `Tests 2 failed | 25 passed (27)`. Exactly the two failures the spec predicts:

- `metatft-static.test.ts` > stores no kind for a unique type that two or more shop champions carry, with one warning: `AssertionError: expected 'unique' to be null`
- `academy-check.test.ts` > notes, not stops on, a unique type that two shop champions carry: `AssertionError: expected [ Array(1) ] to deeply equal []`, received `DA_IonicSpark19: kind unique on MetaTFT, origin on TFT Academy.`

Log: `workflow/stages/02_build/output/logs/T041-red.log`.

After spec 5.1, same command: exit 0, `Test Files 2 passed (2)`, `Tests 27 passed (27)`. Log: `workflow/stages/02_build/output/logs/T041-pass.log`.

## Gates

| Gate | Command | Exit | Result | Log |
|---|---|---|---|---|
| check | `pnpm check` | 0 | typecheck pass, lint pass, 56 files, **681/681 tests, 0 failed**, knip clean | `workflow/stages/02_build/output/logs/T041-check.log` |
| build | `pnpm build` | 0 | **68/68 pages**, **54 `/comps/[slug]` paths** (same as T034), route shapes 1d / 1w | `workflow/stages/02_build/output/logs/T041-build.log` |
| dry run | `node node_modules/tsx/dist/cli.mjs --conditions=react-server --env-file-if-exists=.env.local scripts/sync-static.ts --dry-run` | 0 | matches the spec, see below | `workflow/stages/02_build/output/logs/T041-dry-run.log` |

The path count is from `.next/prerender-manifest.json` (concrete `/comps/<slug>` routes).

### Dry run lines the spec expects, all present

- `Refreshing active set 19 from MetaTFT: CommunityDragon 16.24 lists sets up to 18.`
- Same lookup release as the spec: `rls-19.2.0.6144448.Set19.Shipping.pbe, generated 2026-12-15T01:39:20.527Z`
- `TFT Academy cross-check: 0 mismatches (90 champions, 50 traits, 152 shared items compared).`
- Warning: `MetaTFT types DA_RnB19 unique, but 2 shop champions carry it; its kind stays null.`
- Note: `DA_RnB19: MetaTFT gives no trait type; TFT Academy says origin.`
- Note: `DA_CrownguardRadiant: name "Radiant Crownguard" on MetaTFT, "Prismatic Crownguard" on TFT Academy.`
- `Dry run: nothing written.`

## Scope and safety

- No live write script, `sync:*` without `--dry-run`, `seed:*`, `riot:*` or `rederive` was run. No workflow was started, no SQL, no `gh` write.
- `.env.local` was not opened or printed (tsx and Next.js load it themselves for the dry run and the build).
- Em dashes: 0 on added lines in the diff, 0 in this report.

## Not done

- Review and commit.
- Owner-only, after the merge (D4 A): run `sync-meta.yml` once on `main` (not 02:30 to 03:45 UTC, which is 09:30 to 10:45 Thai time), then close Issue #1 when the run is green. Live data does not change until that run.

STATUS: T041 | BUILT | 6 files changed

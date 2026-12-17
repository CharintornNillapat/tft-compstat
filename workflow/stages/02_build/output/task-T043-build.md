# T043 build: cut Set 18 from the code and the site

- Branch: `phase-007-set-18-removal` (cut from `8b421b6`), nothing committed, staged or pushed.
- Spec: `workflow/stages/01_spec/output/task-T043-spec.md`. Owner `go`: D1 A, D2 A, D3 A, D4 A.
- No live database write, no workflow run, no call to production `/api/*`.

## Files changed (46)

| Files | Change | Line endings kept |
|---|---|---|
| `src/lib/curated/queries.ts` | `loadComps` and `getCompSlugs` filter the active set; `getCompSlugs` adds the `static` tag | CRLF |
| `src/lib/static/names.ts` | add `StaticNameRows`, `nameBook`, `activeSetNames` | LF |
| `src/lib/static/lookup.ts` | select `set_id` / `is_active`, add `activeNames` | LF |
| `src/lib/curated/meta-brief.ts` | `getMetaBrief` resolves against `activeNames` | CRLF |
| `src/lib/static/names.test.ts` | new, 3 tests | new (LF) |
| `src/lib/curated/meta-brief-scope.test.ts` | new, 2 tests | new (CRLF) |
| `src/lib/curated/queries.test.ts` | new, 3 tests | new (CRLF) |
| `data/curated/18/` | 35 tracked files deleted (6 top-level YAML, 29 `comps/*.yaml`); no untracked files were in the folder | n/a |
| `docs/runbooks/set-19-rollover.md` | Set 18 rollback retired, spec section 7 text | CRLF |
| `context/architecture.md` | spec section 7 text | CRLF |
| `AGY_LOG.md` | T043 entry at the top of the entries | CRLF |
| `docs/audit/task-ledger.md` | Phase 007 table with the T043 row; Backlog rows 26 and 31 done; row 35 re-pointed | CRLF |

11 files added or modified + 35 deleted = 46. This report, the spec and the Lead's `docs/audit/phase-report.md` are not in the count.

`data/curated/19/meta-notes.yaml`, `scripts/*` and `next.config.ts` have no diff.

## Tests added: fail then pass

Command (both runs):
`NO_COLOR=1 node node_modules/vitest/vitest.mjs run src/lib/static/names.test.ts src/lib/curated/meta-brief-scope.test.ts src/lib/curated/queries.test.ts`

Red, before any source edit (exit 1, `Test Files 3 failed (3)`, `Tests 7 failed | 1 passed (8)`), log `workflow/stages/02_build/output/logs/T043-red.log`:

- `names.test.ts` x3: `TypeError: nameBook is not a function`, `TypeError: activeSetNames is not a function` (twice)
- `meta-brief-scope.test.ts` x2: `AssertionError: expected { Object (kind, name, ...) } to deeply equal { Object (kind, name, ...) }`, `AssertionError: expected { text: 'Elderwood bonus up', ...(1) } to deeply equal { text: 'Elderwood bonus up' }`
- `queries.test.ts` x2: `AssertionError: expected [ [ 'from', 'comps' ], ...(2) ] to deep equally contain [ 'eq', 'set.is_active', true ]` and the same with `...(6)` for `getComp`; the `getComps` guard passed

Green, after the change: exit 0, `Test Files 3 passed (3)`, `Tests 8 passed (8)`, log `workflow/stages/02_build/output/logs/T043-pass.log`.

## Gates

| Gate | Command | Spec expects | Result |
|---|---|---|---|
| 1 red | targeted Vitest | 7 failed, 1 passed of 8 | exit 1, 7 failed, 1 passed of 8, same reasons |
| 2 baseline | `pnpm build` on unchanged source | 68 pages, 54 `/comps/[slug]`, record N | exit 0, 68/68 pages, 54 slugs in `.next/prerender-manifest.json`, **N = 37**. Log `T043-baseline-build.log` |
| 3 green | targeted Vitest | 8/8 | exit 0, 8/8. Log `T043-pass.log` |
| 4 check | `pnpm check` | 690/690 in 59 files, tsc, lint, knip clean | exit 0, 690/690 in 59 files, tsc, lint, knip clean. Log `T043-check.log` |
| 5 build | `pnpm build` | 39/39 pages | exit 0, 39/39 pages, route shapes 1d / 1w. Log `T043-build.log` |
| 5 comp pages | `ls .next/server/app/comps \| grep -c '\.html$'` | 25 | **26 from the literal command = 25 comp pages + `[slug].html`** (see note 2); 25 without it; 25 slugs in the manifest |
| 5 Set 18 slugs | spec's `grep -cE` over the 29 slugs | 0 | 0 |
| 5 home text | `index.html` | `Set 19 · Patch 19.2`, `Patch 19.2 brief` | both present, 1 each |
| 5 brief icons | `grep -o 'class="-my-0.5 shrink-0"' .next/server/app/index.html \| wc -l` | equals N | 37, equals N = 37 |
| 6 scope | `git status --short -uall` | target files, 35 deletions, Lead's phase-report | exactly those, plus the untracked spec (Stage 01 output) and this report |
| 7 em dashes | added lines of `AGY_LOG.md` and the ledger; this report | 0 | 0 |

## Notes

1. **Baseline build procedure.** The first baseline attempt failed in `next build`'s type check, because the new `names.test.ts` imports exports that do not exist before the change (exit 1, no pages built). The three new test files were moved to the Builder's own folder for that one build and moved back unchanged, so the baseline is the unchanged `8b421b6` source. The log named above is from the successful run.
2. **Gate 5 file count.** Next writes the App Shell for the dynamic route as `.next/server/app/comps/[slug].html`. It is already there in the baseline (55 html files for 54 slugs), so the spec's command counts one more than the number of comp pages. The product result matches the spec (25 comp pages); only the counting command is off by one. Review can use `ls .next/server/app/comps | grep '\.html$' | grep -vc '^\[slug\]\.html$'`.

## Not done

- Review, commit, PR and merge.
- Deleting Set 18 rows from live Supabase (spec section 9, separate owner confirmation).
- The stale comment at `data/curated/19/meta-notes.yaml:4` (owner-approved text, listed in the AGY_LOG entry).
- The daily unpublish of the 29 Set 18 comps (spec touch point 5) happens only after the merge, by the existing job; not run or observed here.

STATUS: T043 | BUILT | 46 files changed

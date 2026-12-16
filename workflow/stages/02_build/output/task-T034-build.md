# T034 build report: active-set patch label, Set 19 brief for 19.1c, PATCH_RELEASES 19.1

- Task: T034, phase 004 (`phase-004-set-19-patch`, cut from `main` `aa657af`), strict tier.
- Spec: `workflow/stages/01_spec/output/task-T034-spec.md`.
- Owner choices applied (stop 2a, `go`): D1 A, D2 A, D3 B, D4 A, D5 A, brief text approved as drafted.
- Nothing committed, staged or pushed.

## Files changed (15)

| File | Change |
|---|---|
| `src/lib/curated/curated-files.ts` | `readCuratedFile(setId, name)` + `readActiveCuratedFile(name)`; `readNewestCuratedFile` deleted (spec 8.1) |
| `src/lib/curated/curated-files.test.ts` (new) | 5 tests: one-folder read, no cross-set fallback, active set, no active set |
| `src/lib/curated/meta-brief.ts` | reads the active set's folder |
| `src/lib/curated/meta-brief.test.ts` | 1 test: the committed Set 19 brief parses with no issues and says 19.1c |
| `src/lib/curated/openers.ts` | reads the active set's folder |
| `src/lib/curated/bis.ts` | reads the active set's folder |
| `src/lib/curated/augments.ts` | reads the active set's folder; `cacheTag("static")` + `cacheLife("days")` |
| `src/lib/curated/patch-consistency.test.ts` | compares the base patch (one trailing letter stripped) |
| `src/lib/sync/patches.ts` | `{ set: 19, patch: "19.1", released: "2026-12-01" }` |
| `src/lib/sync/derive.test.ts` | 1 test: Set 19 games are 19.1 from the release, 19.? before it |
| `data/curated/19/meta-notes.yaml` (new) | extracted byte for byte from the approved block in spec 8.5 |
| `context/architecture.md` | module map line, MetaBrief bullet, `/augments` cache contract, patch cross-check paragraph, and the one `readNewestCuratedFile` mention in the openers bullet |
| `context/roadmap.md` | Task 29 cross-check line: same base patch |
| `AGY_LOG.md` | T034 entry |
| `docs/audit/task-ledger.md` | Phase 004 table with the T034 row (Commit empty), Backlog patch label row marked done |

`docs/audit/phase-report.md` shows as modified in `git status`: it is the Lead's file and was not touched. `data/curated/18/` is untouched.

## Tests: red first, then pass

Command (unchanged implementation, new tests in place):

```
node node_modules/vitest/vitest.mjs run src/lib/curated/curated-files.test.ts src/lib/sync/derive.test.ts src/lib/curated/patch-consistency.test.ts src/lib/curated/meta-brief.test.ts
```

Exit 1, `Tests 9 failed | 32 passed (41)`. Failure lines, each the reason the spec states:

- `curated-files.test.ts` 5 failed: `TypeError: files.readCuratedFile is not a function` (2) and `TypeError: files.readActiveCuratedFile is not a function` (3)
- `derive.test.ts` 1 failed: `AssertionError: expected '19.?' to be '19.1'`
- `patch-consistency.test.ts` 2 failed (the baseline): `add { set: 19, patch: "19.1", released: "YYYY-MM-DD" } to src/lib/sync/patches.ts: expected [] to include '19.1'` and `expected undefined to be '19.1'`
- `meta-brief.test.ts` 1 failed: `ENOENT: no such file or directory, open '...\data\curated\19\meta-notes.yaml'`

Second red run, after adding the brief and before changing `patch-consistency.test.ts` (spec section 9, item 3), exit 1, `Tests 3 failed (3)`:

- `curated files disagree: {"meta-notes.yaml":"19.1c","champion-tiers.yaml":"19.1","item-tiers.yaml":"19.1","openers.yaml":"19.1"}: expected [ '19.1c', '19.1' ] to have a length of 1 but got 2`

Both red runs are in `workflow/stages/02_build/output/logs/T034-red.log`.

After the change, same four-file command: exit 0, `Test Files 4 passed (4)`, `Tests 41 passed (41)`. Log: `workflow/stages/02_build/output/logs/T034-pass.log`.

## Gates

| Gate | Command | Exit | Result | Log |
|---|---|---|---|---|
| check | `pnpm check` | 0 | typecheck pass, lint pass, 56 files, **677/677 tests, 0 failed**, knip clean | `workflow/stages/02_build/output/logs/T034-check.log` |
| build | `pnpm build` | 0 | **68/68 pages**, **54 `/comps/[slug]` paths** (same as T040); `/`, `/bis`, `/augments` prerender at 1d / 1w | `workflow/stages/02_build/output/logs/T034-build.log` |

The path count is from `.next/prerender-manifest.json` (concrete `/comps/<slug>` routes).

## Manual check (prerendered HTML in `.next/server/app/`)

- Header pill reads `Set 19 · Patch 19.1c` on `index`, `augments`, `bis`, `comps`, `planner` and `me`. `Patch 18.2` appears 0 times in those six files.
- `/` card title is `Patch 19.1c brief`, with the approved tip and all 17 entries (6 buffs, 6 nerfs, 5 adjustments).
- Icons: 15 of 17 entries render one, and all 15 source URLs returned HTTP 200 from Data Dragon 16.24.1.
- No icon (no fallback added):
  - `Smeech: AoE 315/475 → 225/350 AD` (untagged; not in the static tables, T039)
  - `Lifeguard on Duty: AD per second 12% → 9%` (untagged free text)
- Note: `Prodigy Emblem` renders an icon (an emblem shape with a drop), but the Data Dragon file behind it is named `TFT_Emblem_CHANGEME.png`, which looks like Riot's placeholder file name. Nothing was changed for it.

## Scope and safety

- No sync, seed or rederive script was run. No workflow was started. `.env.local` was not read or printed (Next.js loads it itself for `pnpm build`).
- Em dashes: 0 in `data/curated/19/meta-notes.yaml`, 0 in the new test file, 0 in this report. One changed line in `context/architecture.md` (openers bullet) already contained em dashes; only the function name in it changed.

## Not done

- Review, commit and merge. The live site changes only after the merge and deploy.
- Out of scope per spec section 12: deleting Set 18 files, Set 18 comp pages, `getCuratedFreshness` and `getCompSlugs` set filters.

STATUS: T034 | BUILT | 15 files changed

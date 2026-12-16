# T042 build: Set 19 brief for patch 19.2, `PATCH_RELEASES` 19.2, CI green

Branch `phase-006-set-19-patch-19-2` (on `95bfdfa`). Owner options: D1 A, D2 A, D3 A, D4 A. Built 2026-12-16. Nothing committed or staged.

## Files changed (6)

| File | Change |
|---|---|
| `data/curated/19/meta-notes.yaml` | Whole file replaced with the spec 7.1 YAML, extracted from the spec file (no retyping) |
| `src/lib/sync/patches.ts` | One new row: `{ set: 19, patch: "19.2", released: "2026-12-15" }` (spec 7.2) |
| `src/lib/sync/derive.test.ts` | One new test, "labels Set 19 games 19.2 from the 19.2 release" (spec 7.3) |
| `src/lib/curated/meta-brief.test.ts` | Committed-brief expectation `19.1c` to `19.2` (spec 7.4) |
| `AGY_LOG.md` | T042 entry above T041 (spec 7.5) |
| `docs/audit/task-ledger.md` | Patch 19.2 Backlog row marked done, `/bis` Backlog row added verbatim (D4 A), Phase 006 table with the T042 row, Commit cell empty (spec 7.5) |

All six files keep their CRLF line endings. `docs/audit/phase-report.md` was modified before this build and was not touched.

## Gates

Logs are in `workflow/stages/02_build/output/logs/`.

### 1. Red (brief and tests applied, `patches.ts` unchanged)

`NO_COLOR=1 node node_modules/vitest/vitest.mjs run src/lib/curated/patch-consistency.test.ts src/lib/curated/meta-brief.test.ts src/lib/sync/derive.test.ts`

Exit 1, `Test Files  2 failed | 1 passed (3)`, `Tests  3 failed | 34 passed (37)`, exactly the spec's three:

```
FAIL  src/lib/curated/patch-consistency.test.ts > patch labels agree across set 19 > PATCH_RELEASES knows that patch, so synced matches carry the same label
AssertionError: add { set: 19, patch: "19.2", released: "YYYY-MM-DD" } to src/lib/sync/patches.ts: expected [ '19.1' ] to include '19.2'
FAIL  src/lib/curated/patch-consistency.test.ts > patch labels agree across set 19 > the newest release in PATCH_RELEASES is the patch the site is showing
AssertionError: expected '19.1' to be '19.2' // Object.is equality
FAIL  src/lib/sync/derive.test.ts > patchForMatch > labels Set 19 games 19.2 from the 19.2 release
AssertionError: expected '19.1' to be '19.2' // Object.is equality
```

Log: `T042-red.log`

### 2. Green (`patches.ts` row added)

Same command. Exit 0, `Test Files  3 passed (3)`, `Tests  37 passed (37)`. Log: `T042-pass.log`

### 3. `pnpm check`

Exit 0: typecheck and lint pass, `Test Files  56 passed (56)`, `Tests  682 passed (682)`, knip clean. Log: `T042-check.log`

### 4. `pnpm build`

Exit 0: 68/68 static pages, 54 `/comps/[slug]` paths in `.next/prerender-manifest.json`, route shapes 1d / 1w. Same counts as T041. Log: `T042-build.log`

`.next/server/app/index.html` (React's `<!-- -->` text separators removed before counting):

| Text | Occurrences |
|---|---|
| `Patch 19.2 brief` | 1 |
| `Set 19 · Patch 19.2` | 1 |
| `Arcanist: 6-piece team AP` | 1 |
| `Double Up: less loot` | 1 |
| `19.1c` | 0 |

### 5. Em dashes

U+2014 count: 0 on the added lines of `AGY_LOG.md`, 0 on the added lines of `docs/audit/task-ledger.md`, 0 in this report.

## Not done

- Review, commit, push and merge (Lead and owner). The live header changes only after the deploy.
- No `pnpm rederive` (D3 A): 19.2 games synced before the merge keep the label 19.1.
- `/bis` at 11 champions is unchanged (D4 A): Backlog row added, recheck after the next daily sync.
- No live write script, workflow, SQL or `gh` command was run.

STATUS: T042 | BUILT | 6 files changed

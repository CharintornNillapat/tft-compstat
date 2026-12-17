# T043 review: cut Set 18 from the code and the site

## Round 1

### 1. Metadata

- Task: T043, phase 007 `phase-007-set-18-removal` (uncommitted on `8b421b6`)
- Date: 2026-12-17
- Round: 1
- Reviewer: TFT Strict Reviewer (strict)
- Verdict: APPROVED
- Owner decisions applied: D1 A, D2 A, D3 A, D4 A (owner `go`, seq 530)
- Target files: `src/lib/curated/queries.ts`, `src/lib/static/names.ts`, `src/lib/static/lookup.ts`, `src/lib/curated/meta-brief.ts`, `src/lib/static/names.test.ts` (new), `src/lib/curated/meta-brief-scope.test.ts` (new), `src/lib/curated/queries.test.ts` (new), `data/curated/18/` (35 deletions), `docs/runbooks/set-19-rollover.md`, `context/architecture.md`, `AGY_LOG.md`, `docs/audit/task-ledger.md`

### 2. Summary

`loadComps` and `getCompSlugs` now always filter `set.is_active`, so `/comps/[slug]` prerenders and serves only the 25 Set 19 comps and a Set 18 slug falls through to the existing "Comp not found" soft 404. `getStaticNames` gains `activeNames` (active set's champions and traits by `set_id`, active items), which only the `/` brief uses. `data/curated/18/` is gone, the Set 18 rollback is retired in the runbook, and architecture, log and ledger are updated with the spec's exact text.

### 3. Contracts and invariants

| Contract | Result |
|---|---|
| Source edits equal spec section 5 replacement text | pass: `git diff` of the 4 source files matches the spec blocks line for line |
| New tests equal spec section 6 | pass: all 3 files byte-identical to the spec code blocks after CR stripping (Builder note 2 confirmed: the files moved out for the baseline build came back unchanged) |
| Active set only for `/comps`, `/comps/[slug]`, `getComp` | pass: one query path, `.eq("set.is_active", true)` always applied; build lists exactly the 25 `data/curated/19/comps/*.yaml` slugs |
| A retired set's slug behaves like an unknown slug, no redirect list | pass: `src/app/comps/[slug]/page.tsx`, `next.config.ts` and `proxy.ts` untouched (D1 A); page still calls `notFound()` when `getComp` returns null |
| `names` stays the full book; only the brief uses `activeNames` | pass: `bis.ts`, `openers.ts`, `stats/queries.ts`, `curated-files.ts`, `header-meta.ts` unchanged; `activeNames` used only at `meta-brief.ts:170-172` |
| No hard-coded set, champion or item fallback | pass: `activeSetNames(rows, null)` returns an empty book, never every set; no literal set ids added |
| No `tft_sets.is_active` flip, no live write | pass: no script, seed, sync, SQL or `/api/*` call in the diff or in my gates; build reads Supabase read-only |
| Cache tags from `src/lib/cache-tags.ts` only | pass: `getCompSlugs` uses existing `comps` and `static` |
| Next 16 Cache Components | pass: no `dynamicParams`; route shapes unchanged (1d / 1w), `/comps/[slug]` still Partial Prerender |
| Supabase column types | pass: `tsc --noEmit` accepts `set_id` on champions/traits and `is_active` on items in the selects |
| `AGY_LOG.md` template, repo-relative paths, `AGY-Task: T043` trailer noted | pass |
| Ledger: Backlog `getCompSlugs` and brief-tags rows `done in Phase 007 (T043)`; holder-rule row re-pointed, still `todo` (D4 A); Lead's rows untouched | pass |
| Runbook: `:84`, `:153`, rollback section replaced with spec text; no other file links to the old heading | pass (`grep` for `Rollback (owner)` / `rollback-owner` outside `workflow/stages` finds nothing) |
| Line endings | pass: each changed file is uniform (CRLF: `queries.ts`, `meta-brief.ts`, the 4 docs files, 2 new tests; LF: `names.ts`, `lookup.ts`, `names.test.ts`); `git diff --stat` shows no whole-file churn; the index is LF in every case |
| `data/curated/19/meta-notes.yaml`, `scripts/*`, `.github/`, `src/lib/supabase/`, `src/app/` unchanged | pass: `git diff --name-only 8b421b6` over those paths is empty |
| Zero em dashes | pass: 0 in added lines of `AGY_LOG.md`, ledger, runbook, architecture; 0 in the build report; 0 in this file |

### 4. Gates run (my own runs, logs under `workflow/stages/03_review/output/logs/`, gitignored by `.gitignore:45`)

| Gate | Command | Result | Wall time | Exit | Log |
|---|---|---|---|---|---|
| Independent red | targeted Vitest (below) on a copy outside the repo with the 4 source files restored from `8b421b6` | `Test Files 3 failed (3)`, `Tests 7 failed \| 1 passed (8)` | 2 s | 1 | `T043-red.log` |
| Green run 1 | `NO_COLOR=1 node node_modules/vitest/vitest.mjs run src/lib/static/names.test.ts src/lib/curated/meta-brief-scope.test.ts src/lib/curated/queries.test.ts` | 3 files, 8 passed, 0 failed, 0 skipped | 2 s | 0 | `T043-green-1.log` |
| Green run 2 (determinism) | same | 3 files, 8 passed | 1 s | 0 | `T043-green-2.log` |
| Check | `NO_COLOR=1 pnpm check` | typecheck clean, eslint clean, `Test Files 59 passed (59)`, `Tests 690 passed (690)`, knip no output | 31 s | 0 | `T043-check.log` |
| Build | `NO_COLOR=1 pnpm build` | `Generating static pages (39/39)`; `/comps/[slug]` shows 2 paths + `[+23 more paths]` = 25; all routes 1d / 1w | 17 s | 0 | `T043-build.log` |
| Comp pages | `.next/server/app/comps/*.html` minus `[slug].html` | 25, identical to the 25 `data/curated/19/comps/*.yaml` slugs (`diff` empty); 26 including `[slug].html` | | | |
| Prerender manifest | `/comps/*` keys in `.next/prerender-manifest.json` | 25; 0 of the 29 Set 18 slugs | | | |
| Set 18 slugs anywhere in output | `grep -rlE` of the 29 slugs (from `git ls-tree 8b421b6 data/curated/18/comps/`) over `.next/server/app` | 0 files | | | |
| Home | `.next/server/app/index.html` | `Set 19 · Patch 19.2` x1, `Patch 19.2 brief` x1, `class="-my-0.5 shrink-0"` x37 (Builder's N = 37) | | | |
| Brief per line | the 18 brief `<li>` entries in `index.html` | all 16 tagged lines show an icon, each from its own tag (`tft-trait/DA_Arcanist19`, `DA_TrueDamage19`, `tft-champion/DA_DrMundo19`, `DA_TwistedFate19`, `DA_KSante19`, `tft-item/DA_DragonsClaw`, `DA_Seraphine19_Indie`, `DA_Gragas19`, `DA_Jax19`, `DA_Graves19`, `DA_Aurora19`, `DA_AkaliKDA19`, `tft-trait/DA_Jazz19`, `DA_Virtuosos19`, `DA_IonicSpark19`, `tft-champion/DA_Lulu19`); the 2 untagged lines ("Star Power augment ...", "Double Up: ...") have none | | | |
| Scope | `git status --porcelain` before and after my gates | identical (49 lines): 8 modified target files + Lead's `docs/audit/phase-report.md`, 3 new tests, 35 ` D data/curated/18/...` (all 35 tracked at `8b421b6`), spec and build md | | | |

### 5. Checks

- Citations verified: `queries.ts:342-345,495,508,526-544`; `lookup.ts:5,17-23,43-64`; `names.ts:21-51`; `meta-brief.ts:160-177`; `src/app/comps/[slug]/page.tsx:1-40`; `set-19-rollover.md:84,153-160`; `architecture.md:470,627,655,704,713,1120-1121,1136`; ledger Backlog rows and the Phase 007 table; `AGY_LOG.md:28-41`.
- Red run: the Stage 03 step 6 stash was replaced by an equivalent that writes nothing in the repo, because this assignment forbids `git stash`. I copied the working tree (no `.git`, `.env*`, `.next`, `node_modules` junction only) to my own folder, restored `queries.ts`, `names.ts`, `lookup.ts`, `meta-brief.ts` with `git show 8b421b6:<file>` (each confirmed equal to `8b421b6`), kept the 3 new tests, ran the targeted command, then deleted the copy. Failures: `TypeError: nameBook is not a function`, `TypeError: activeSetNames is not a function` (x2), `AssertionError: expected { Object (kind, name, ...) } to deeply equal { Object (kind, name, ...) }`, `AssertionError: expected { text: 'Elderwood bonus up', …(1) } to deeply equal { text: 'Elderwood bonus up' }`, `AssertionError: expected [ [ 'from', 'comps' ], …(2) ] to deep equally contain [ 'eq', 'set.is_active', true ]` and the same with `…(6)`; the `getComps` guard passed. Same as the spec.
- `git check-ignore -v` on every target file: none ignored.
- Pause list: the only hit is deleting the 35 files under `data/curated/18/`, covered by the owner's `go` (D2 A). No pause-list path is edited.
- Builder note 1 (gate 5 count 26): confirmed. `.next/server/app/comps/[slug].html` is the fallback shell of the Partial Prerender route, not a comp page; excluding it gives 25 and the manifest agrees. Spec wording issue only, not a product defect.
- Builder note 2 (tests moved out for the baseline build): confirmed harmless; the files are byte-identical to the spec.
- `AGY_LOG.md` and `context/architecture.md` in sync with the change; `context/roadmap.md` not in scope (team task, `Roadmap: none`).

### 6. Not verified

- The live soft 404 for a Set 18 URL after deploy: needs the deployed build. The page code is unchanged and `getComp`'s active-set filter is unit-tested, so it should behave like `/comps/this-slug-does-not-exist` does today (200, "Comp not found", `noindex`). Check one Set 18 URL after the merge.
- The daily seed unpublishing the 29 Set 18 comps (spec touch point 5): happens only on the first scheduled `sync-meta.yml` run after the merge; not run here by rule.
- The baseline N = 37 is the Builder's number; I did not rebuild `8b421b6`. The per-line check above makes it unnecessary: all 16 tagged lines keep their own icons.

### 7. Blocking

(none)

### 8. Non-blocking

- [nit] Spec gate 5 `ls .next/server/app/comps | grep -c '\.html$'` counts the `[slug].html` fallback shell (26). Use `ls .next/server/app/comps | grep '\.html$' | grep -vc '^\[slug\]\.html$'` (25) or the prerender manifest in later specs.
- [nit] `src/lib/static/lookup.ts:14,23` and `src/lib/static/names.ts` `pickNames` comment still cite "771 in Set 18" as the item count. Context only, true when written; tidy when the live Set 18 rows go.
- [follow-up] `data/curated/19/meta-notes.yaml:4` comment ("names resolve across every set") is now stale. It is listed in `AGY_LOG.md` "Not done" only; a Backlog row would keep it from being lost (next owner-approved brief edit).
- [follow-up] After the merge, read the first scheduled `sync-meta.yml` log for `Unpublished comps whose file was removed:` with the 29 Set 18 slugs, and check one Set 18 URL on the live site shows "Comp not found".
- [follow-up] Live Set 18 row deletion (spec section 9) remains a separate owner-confirmed task, with `patches.ts:23-24` and `cdragon.ts:132` after it.

### 9. Rule candidates

- [generic] Stage 03 step 6 uses `git stash`, but Lead assignments forbid stash. Allow the equivalent: a copy outside the repo with the non-test files restored from the base commit via `git show <base>:<file>`, deleted afterwards.
- [local] Build gates that count `.next/server/app/<route>/*.html` must exclude the `[param].html` fallback shell, or count from `.next/prerender-manifest.json`.

STATUS: T043 | APPROVED | workflow/stages/03_review/output/task-T043-review.md

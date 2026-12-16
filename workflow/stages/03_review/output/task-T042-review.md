# T042 review: Set 19 brief for patch 19.2, `PATCH_RELEASES` 19.2, CI green

## Round 1

### 1. Metadata

- Task: T042, phase 006 (`phase-006-set-19-patch-19-2`, uncommitted on top of `95bfdfa`).
- Date: 2026-12-16. Round 1.
- Reviewer: TFT Strict Reviewer (strict tier).
- Verdict: **APPROVED**.
- Spec: `workflow/stages/01_spec/output/task-T042-spec.md`. Build report: `workflow/stages/02_build/output/task-T042-build.md`.
- Owner choices: D1 A, D2 A, D3 A, D4 A (stop 2a `Go`).
- Target files, none ignored by git (`git check-ignore -v` gives no match, exit 1):
  - `data/curated/19/meta-notes.yaml`
  - `src/lib/sync/patches.ts`
  - `src/lib/sync/derive.test.ts`
  - `src/lib/curated/meta-brief.test.ts`
  - `AGY_LOG.md`

### 2. Summary

The Set 19 brief is replaced with the owner-approved 19.2 text, and `PATCH_RELEASES` gains `{ set: 19, patch: "19.2", released: "2026-12-15" }`. One new `patchForMatch` case covers the 19.2 cut-over, and the committed-brief test now expects "19.2". The patch cross-check is green again, and the prerendered home page reads "Set 19 · Patch 19.2" and "Patch 19.2 brief".

### 3. Contracts and invariants

| Contract | Result |
|---|---|
| D2 A: brief text exactly as spec 7.1 | Pass. I extracted the spec 7.1 YAML block and compared it with `data/curated/19/meta-notes.yaml` after removing CRs: `cmp` reports them identical (44 lines each). No wording, tag or tip drift. |
| D1 A: `PATCH_RELEASES` row | Pass. `src/lib/sync/patches.ts:26` is `{ set: 19, patch: "19.2", released: "2026-12-15" }`, appended after 19.1, so rows stay in date order for `patchForMatch` (`:35-44`, unchanged). |
| Tests as spec 7.3 and 7.4 | Pass. `derive.test.ts:102-107` is the spec 7.3 block, inserted after the 19.1 test. `meta-brief.test.ts:150` is `expect(brief?.patch).toBe("19.2");`. No other test lines changed. |
| `patch-consistency.test.ts` untouched | Pass (not in `git status`). |
| Schema limits (`schemas.ts:176-212`) | Pass. The committed-brief test parses the real file with `issues` equal to `[]` (green run). |
| Every tag resolves, untagged lines pick no stray icon | Pass. In `.next/server/app/index.html`, each of the 16 tagged entries renders its own icon (`tft-trait/DA_Arcanist19.png`, `DA_TrueDamage19`, `DA_DrMundo19`, `DA_TwistedFate19`, `DA_KSante19`, `tft-item/DA_DragonsClaw.png`, `DA_Seraphine19_Indie`, `DA_Gragas19`, `DA_Jax19`, `DA_Graves19`, `DA_Aurora19`, `DA_AkaliKDA19`, `DA_Jazz19`, `DA_Virtuosos19`, `DA_IonicSpark19`, `DA_Lulu19`). "Star Power augment..." and "Double Up..." render with no icon, as intended. |
| No hardcoded fallback | Pass. Curated text and one release row only; no code path changed. |
| D3 A: no `pnpm rederive` | Pass. Nothing ran it; the AGY_LOG and ledger say so. |
| D4 A: `/bis` Backlog row only | Pass. `scripts/sync-bis.ts` is not in `git status`. The ledger row matches the spec 7.5 text exactly (`grep -F -x` on the CR-stripped ledger). |
| Line endings kept | Pass. `core.autocrlf=true`; `git ls-files --eol` shows `i/lf w/crlf` for all 6 changed files, the same as before. A byte count finds 0 bare LF in each working file, and `git diff --ignore-cr-at-eol --stat` equals the plain `--stat` (68 insertions, 38 deletions), so no line differs only by its ending. |
| Set-rollover safety | Pass. Nothing touches `tft_sets`, sync scripts or the rollover guard. |
| Repo-relative paths in `AGY_LOG.md`, no em dashes added | Pass. The new entry uses repo-relative paths only. U+2014 count: 0 on added lines of `AGY_LOG.md`, `docs/audit/task-ledger.md` and `meta-notes.yaml`; 0 in the build report, the spec and this file. |

### 4. Gates run (my own runs, foreground, `NO_COLOR=1`)

| Gate | Command | Exit | Result | Wall time | Log |
|---|---|---|---|---|---|
| 1. Red (independent, see section 5) | `node node_modules/vitest/vitest.mjs run src/lib/curated/patch-consistency.test.ts src/lib/curated/meta-brief.test.ts src/lib/sync/derive.test.ts` | 1 | `Test Files 2 failed \| 1 passed (3)`, **`Tests 3 failed \| 34 passed (37)`**, the 3 named failures | about 2 s | `workflow/stages/03_review/output/logs/T042-red.log` |
| 2. Green, run 1 | same command, in the repo | 0 | 3 files passed, **37/37** | 2 s | `workflow/stages/03_review/output/logs/T042-targeted-1.log` |
| 2. Green, run 2 (determinism) | same | 0 | 3 files passed, 37/37 | 1 s | `workflow/stages/03_review/output/logs/T042-targeted-2.log` |
| 3. check | `pnpm check` | 0 | typecheck pass, eslint pass with no output, 56/56 test files, **682/682 tests**, 0 failed, 0 skipped, knip clean (no output) | 23 s | `workflow/stages/03_review/output/logs/T042-check.log` |
| 4. build | `pnpm build` | 0 | **68/68 pages**; `.next/prerender-manifest.json` has 65 routes, **54 `/comps/<slug>` paths**; every route 1d / 1w | 15 s | `workflow/stages/03_review/output/logs/T042-build.log` |
| 5. em dashes | U+2014 count on added lines and the stage files | n/a | 0 everywhere (section 3) | n/a | n/a |

Gate 4 text checks in `.next/server/app/index.html` (written 19:37:41 by my build, React's `<!-- -->` separators removed):

| Text | Count |
|---|---|
| `Patch 19.2 brief` | 1 |
| `Set 19 · Patch 19.2` | 1 |
| `Arcanist: 6-piece team AP` | 1 |
| `Double Up: less loot` | 1 |
| `First big balance pass of Set 19` | 1 |
| `19.1c` | 0 |
| `Patch 19.1` | 0 |

The builder's numbers (3 of 37 red, 37/37, 682/682, knip clean, 68/68, 54 paths, page text) all match mine.

### 5. Checks

**Independent red run, done without `git stash`** (the order forbids stash):
- I copied `src`, `data/curated`, `package.json`, `tsconfig.json` and `vitest.config.mts` into a throwaway folder outside the repo, with `node_modules` as a junction.
- I replaced `src/lib/sync/patches.ts` there with `git show HEAD:src/lib/sync/patches.ts`, a read-only command (0 "19.2" rows in the copy).
- The same three test files failed with exit 1, `Tests 3 failed | 34 passed (37)`, exactly the spec's three:
  - `patch-consistency.test.ts > ... > PATCH_RELEASES knows that patch, so synced matches carry the same label`: `add { set: 19, patch: "19.2", released: "YYYY-MM-DD" } to src/lib/sync/patches.ts: expected [ '19.1' ] to include '19.2'`
  - `patch-consistency.test.ts > ... > the newest release in PATCH_RELEASES is the patch the site is showing`: `expected '19.1' to be '19.2'`
  - `derive.test.ts > patchForMatch > labels Set 19 games 19.2 from the 19.2 release`: `expected '19.1' to be '19.2'`
- I removed the junction first, then the folder. The repo's `node_modules` is intact, and `git status --porcelain` is byte-identical before and after.
- A first attempt failed to create the junction (path quoting), so that run went to the repo and passed 37/37; I discarded it and reran as above. The red log holds only the valid run.

**Scope.** `git status --porcelain` lists:
- the 5 target files
- `docs/audit/task-ledger.md` (bookkeeping)
- the spec and build report (untracked)
- `docs/audit/phase-report.md` (the Lead's file, not part of the task)

Nothing else.

**Citations checked:** `patches.ts:21-44`, `derive.test.ts:95-108`, `meta-brief.test.ts:145-152`, the full new `meta-notes.yaml`, `AGY_LOG.md:9-18` (template) and `:28-40` (new entry), `task-ledger.md:36-37` and `:71-75`.

**Pause list.** No path on `AGENTS.md`'s pause list was touched. No live write, workflow, SQL, `gh` write, stash, commit or push was run by me. `pnpm build` reads static data from Supabase, read-only, as in every earlier build gate.

**Docs sync:**
- `AGY_LOG.md`: the T042 entry is first, every template field is present, `Deployed: no`, "seen on 2026-12-16" for the live 19.1c header, and "Not done" covers D3 A and the `/bis` follow-up, as spec 7.5 asks.
- `docs/audit/task-ledger.md`: the patch 19.2 Backlog row is `done in Phase 006 (T042)`; the `/bis` row is added verbatim; a `## Phase 006: set-19-patch-19-2` table holds the T042 row with the Commit cell empty (same pattern as T041).
- `context/*.md`: no change needed (spec section 10).

### 6. Not verified

- **Production.** The live header and `/` change only after the owner merges and Vercel deploys; I did not GET the live site in this round.
- **Icon files.** The ddragon icon URLs were checked in the HTML, not fetched.
- **Stored match labels.** 19.2 games synced before the merge stay "19.1" (D3 A); I did not query the database.
- **`/bis`.** Unchanged by design (D4 A); the recheck after the 2026-12-17 sync is the Lead's.

### 7. Blocking

None.

### 8. Non-blocking

- **[nit] `AGY_LOG.md:39` says "The work commit carries the `AGY-Task: T042` trailer."** That is true only once the Lead commits with the trailer. Same wording as T034 to T041, so it is the repo convention; the Lead should add the trailer at commit time.

### 9. Rule candidates

- **[local]** On this Windows machine, create the throwaway copy's `node_modules` junction with PowerShell `New-Item -ItemType Junction`, not `cmd /c mklink /J` from Git Bash, because the space in the repo path breaks the `cmd` quoting. Confirm the junction exists (`LinkType` is `Junction`) before running the red gate, so the run cannot fall back to the repo.

STATUS: T042 | APPROVED | workflow/stages/03_review/output/task-T042-review.md

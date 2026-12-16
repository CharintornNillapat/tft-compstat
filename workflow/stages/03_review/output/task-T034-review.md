# T034 review

## Round 1

### 1. Metadata

- Task: T034, phase 004 (`phase-004-set-19-patch`, HEAD `aa657af`, uncommitted working tree).
- Date: 2026-12-16. Round 1. Reviewer: TFT Strict Reviewer (strict).
- Verdict: **APPROVED**.
- Owner choices at stop 2a: D1 A, D2 A, D3 B (`released: "2026-12-01"`), D4 A, D5 A; brief text in spec 8.5 approved as drafted.
- Target files (spec section 2), all present in the diff:

```
src/lib/curated/curated-files.ts
src/lib/curated/curated-files.test.ts
src/lib/curated/meta-brief.ts
src/lib/curated/meta-brief.test.ts
src/lib/curated/openers.ts
src/lib/curated/bis.ts
src/lib/curated/augments.ts
src/lib/curated/patch-consistency.test.ts
src/lib/sync/patches.ts
src/lib/sync/derive.test.ts
data/curated/19/meta-notes.yaml
context/architecture.md
context/roadmap.md
AGY_LOG.md
```

### 2. Summary

- **Readers:** the four curated readers (brief, openers, BIS, augments) now read only the active set's folder through `readActiveCuratedFile`. `readNewestCuratedFile` and its cross-set walk are gone.
- **Brief and patch label:** `data/curated/19/meta-notes.yaml` carries the approved 19.1c brief, and `PATCH_RELEASES` gains `{ set: 19, patch: "19.1", released: "2026-12-01" }`.
- **Patch test:** the patch cross-check now compares the base patch, so `19.1c` agrees with the feed's `19.1`.
- **Result:** the prerendered site reads "Set 19 · Patch 19.1c" and "Patch 19.1c brief", and `pnpm check` is fully green.

### 3. Contracts and invariants

| Contract | Result |
|---|---|
| No cross-set fallback | Pass. `curated-files.ts:28-46`: `readCuratedFile` reads one folder; `readActiveCuratedFile` returns null with no active set. `git grep readNewestCuratedFile` finds only historical text: `AGY_LOG.md` T034 entry, `context/roadmap.md:236,249` (past task logs), the T040 spec and the phase report. |
| Active set comes only from `tft_sets.is_active` | Pass. `curated-files.ts:43-46` uses `getStaticNames().activeSet`; no literal set id added in `src/`. |
| Cache tags (`static` on every reader that now depends on the active set) | Pass. `meta-brief.ts:161-162` `static`/days; `openers.ts:29-30` `static`,`comps`/days; `bis.ts:203-204` `static`/days; `augments.ts:21-22` now `static`/days (was `max`, no tag). Build shows `/augments` and `/bis` still `○` at 1d / 1w. |
| Header and `/` fallbacks | Pass, unchanged: `header-meta.ts:43` and `page.tsx:39` still read `getMetaBrief()`; their fallbacks are the active set's (spec section 4). |
| `metaNotesFileSchema` | Pass. The new `meta-brief.test.ts` case parses the committed file with 0 issues; 6 / 6 / 5 entries, tip 126 characters. |
| Brief equals approved text | Pass. Byte compare against the spec 8.5 block: identical (1790 characters, LF, no BOM). |
| `PATCH_RELEASES` (D3 B) | Pass. `patches.ts:25` exactly as spec 8.3. |
| Base-patch rule (D2 A) | Pass. `patch-consistency.test.ts:47` strips one trailing lowercase letter, which matches the schema regex `^\d+\.\d+[a-z]?$`. A mutation to `19.2c` still fails (see Checks). |
| Set 18 untouched (D4 A) | Pass. `git diff --stat -- data/curated/18 scripts .github src/lib/curated/schemas.ts` is empty. |
| No hardcoded fallback for missing icons | Pass. Smeech and Lifeguard on Duty render no icon; nothing was added. |
| Repo-relative paths in `AGY_LOG.md` | Pass. |

### 4. Gates run (in the foreground, by me)

| Gate | Command | Exit | Result | Wall time | Log |
|---|---|---|---|---|---|
| Targeted pass | `node node_modules/vitest/vitest.mjs run src/lib/curated/curated-files.test.ts src/lib/sync/derive.test.ts src/lib/curated/patch-consistency.test.ts src/lib/curated/meta-brief.test.ts` | 0 | Test Files 4 passed (4), Tests 41 passed (41) | 2 s | `workflow/stages/03_review/output/logs/T034-pass.log` |
| Check | `pnpm check` | 0 | typecheck pass, lint pass, Test Files 56 passed (56), Tests **677 passed (677)**, 0 failed, 0 skipped, knip no output | 22 s | `workflow/stages/03_review/output/logs/T034-check.log` |
| Determinism | `node node_modules/vitest/vitest.mjs run` (full suite again) | 0 | Test Files 56 passed (56), Tests 677 passed (677) | about 6 s | `workflow/stages/03_review/output/logs/T034-test-rerun.log` |
| Build | `pnpm build` | 0 | Compiled; **68/68 pages**; **54 `/comps/[slug]` paths** (from `.next/prerender-manifest.json`, same as T040); `/augments` and `/bis` `○` at 1d / 1w | 18 s | `workflow/stages/03_review/output/logs/T034-build.log` |
| Em dashes | count in the new files and on every added diff line | n/a | 0 in `meta-notes.yaml`, `curated-files.test.ts`, the build report and this review; 0 added by T034 | n/a | n/a |

Manual check on my build (`.next/server/app/index.html`):
- "Set 19" and "19.1c" present, "18.2" 0 times, title "Patch 19.1c brief".
- Every tagged entry resolves to a Set 19 Data Dragon file: the `DA_*19` traits and champions, `DA_Artifact_GoldCollector`, and `TFT_Emblem_CHANGEME` for Prodigy Emblem.
- Smeech and Lifeguard on Duty have no icon of their own.

### 5. Checks

- **Scope:**
  - `git status --porcelain` lists only the 14 target paths, plus the T034 spec, the build report, and the Lead's `docs/audit/phase-report.md`.
  - The bookkeeping file `docs/audit/task-ledger.md` was changed, which is allowed.
  - Nothing is staged.
  - `git check-ignore -v` on every target file: none ignored.
  - The status was identical before and after my checks.
- **Independent red run.**
  - The thread rule forbids `git stash`, so I used a throwaway copy instead of stage step 6.2. The copy had the HEAD versions of the 6 implementation files, the new tests, no Set 19 brief, and a `node_modules` junction. It was deleted afterwards; the repo's `node_modules` is intact.
  - Log: `workflow/stages/03_review/output/logs/T034-red.log`.
  - Run 1, all four files, exit 1, `Tests 9 failed | 32 passed (41)`:
    - `curated-files.test.ts` 5 failed: `TypeError: files.readCuratedFile is not a function` (2) and `TypeError: files.readActiveCuratedFile is not a function` (3).
    - `derive.test.ts` 1 failed: `expected '19.?' to be '19.1'`.
    - `patch-consistency.test.ts` 2 failed: `add { set: 19, patch: "19.1", released: "YYYY-MM-DD" } to src/lib/sync/patches.ts: expected [] to include '19.1'` and `expected undefined to be '19.1'`.
    - `meta-brief.test.ts` 1 failed: `ENOENT: no such file or directory ... data\curated\19\meta-notes.yaml`.
    - Every failure is the reason spec section 9 gave.
  - Run 2 (brief added, new `patches.ts`, HEAD `patch-consistency.test.ts`): exit 1, `Tests 1 failed | 2 passed (3)`, `curated files disagree: {"meta-notes.yaml":"19.1c","champion-tiers.yaml":"19.1",...}: expected [ '19.1c', '19.1' ] to have a length of 1 but got 2`. This matches spec 9 item 3.
  - Mutation (new test, brief set to `19.2c`): exit 1, `expected [ '19.2', '19.1' ] to have a length of 1`. The relaxed test still catches a real patch mismatch.
- **Builder's extra `context/architecture.md` edits** (point 3 of the order):
  - **Openers bullet** (`architecture.md:1139`): `readNewestCuratedFile()` became `readActiveCuratedFile()`. It is correct and needed, since the old name would point at a deleted function. The em dash on that line was in HEAD already; the diff of that line changes only the function name, and T034 added no em dash anywhere.
  - **§6.4 paragraph** (`architecture.md:646`): it now says "same base patch" and "that base label". This matches the new test and is the same wording as spec 8.6's roadmap edit. Correct, and in scope (the file is a target).
- **Prodigy Emblem** (point 4 of the order):
  - Data Dragon 16.24.1 `tft-item.json` (public, read-only) holds exactly one "Prodigy Emblem", and Riot's own id for it is `TFT_Emblem_CHANGEME` with image `TFT_Emblem_CHANGEME.png`. The tag therefore points at the right and only item; the builder saw the image return HTTP 200.
  - Acceptable for merge, with no fallback. See the follow-up below.
- **Docs sync:**
  - `context/architecture.md:132`, `:1134` and `:1162-1167`, plus `context/roadmap.md:781`, match spec 8.6.
  - `AGY_LOG.md` has the T034 entry.
  - Ledger Backlog row `:15` is marked `done in Phase 004 (T034)`; the Phase 004 table has the T034 row with Commit empty; rows `:13`, `:26` and `:27` are untouched.
  - One stale sentence remains: see Non-blocking.
- **Pause-list compliance:** no target file is on the AGENTS.md pause list. No sync, seed or rederive script was run, no workflow was started, and `.env.local` was not read (Next.js loads it itself during `pnpm build`).
- **Citations verified:** every `file:line` above was opened in this round.

### 6. Not verified

- **The live site.** It changes only after merge and deploy; the Lead or owner should check the header and the `/` card on production.
- **The icon pixels.** I checked the resolved Data Dragon URLs, not the rendered images in a browser.
- **The live `tft_sets.is_active` value at deploy time.** My build read it through Next.js and got Set 19.

### 7. Blocking

None.

### 8. Non-blocking

- [nit] `context/architecture.md:1170-1171`: "Removing the pill returns `/augments` to 30d / 1y" is no longer true, because `getAugmentTiers` itself is now `cacheLife("days")`. Replace that sentence with the text below; it can go into the same commit.

  ```
  Removing the pill returned `/augments` to 30d / 1y before T034, which is how this was
  confirmed.
  ```

- [follow-up] Prodigy Emblem's Riot id is the placeholder `TFT_Emblem_CHANGEME`; the icon loads today. When a later Data Dragon release gives it a real id, check that the brief tag (by display name) still resolves, and that the item tables still carry the item. Add no fallback.
- [follow-up] Brief tags by display name (`resolveBriefEntity`, `meta-brief.ts:44,53,62`) match the first name across every set's static rows. "Prodigy Emblem" is unique today, but a reused name in a later set could pick the old set's icon. Consider limiting name matches to the active set when Set 18 data is dropped (T035/T036).
- [nit] `AGY_LOG.md` T034 entry says "The work commit carries the `AGY-Task: T034` trailer". The Lead must add that trailer when committing.

### 9. Rule candidates

- [local] Stage 03 step 6 asks for `git stash`, but agent threads that forbid stash cannot follow it. Allow the throwaway copy (HEAD versions of the non-test files, plus a `node_modules` junction, deleted afterwards) as an equal red-run method in `workflow/stages/03_review/CONTEXT.md`.

STATUS: T034 | APPROVED | workflow/stages/03_review/output/task-T034-review.md

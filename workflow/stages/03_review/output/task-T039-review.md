# Review: T039

## Round 1

### 1. Metadata

- Task: T039, fix `sync:meta` for Set 19 (resolver, augment "+" names, current list follows the active set)
- Date: 2026-12-15
- Round: 1
- Reviewer role: strict (pause-list hits `scripts/sync-meta.ts`, `scripts/seed-curated.ts`, `scripts/lib/references.ts`; production touch point: owner L2 rerun)
- Verdict: APPROVED
- Target files (spec section 2): `src/lib/curated/meta-sync.ts`, `src/lib/curated/meta-sync.test.ts`, `scripts/sync-meta.ts`, `src/lib/curated/schemas.ts`, `src/lib/curated/augment-tiers.test.ts`, `src/lib/curated/augment-sync.test.ts`, `src/lib/static/metatft-static.ts`, `src/lib/static/metatft-static.test.ts`, `src/lib/curated/validate.ts`, `src/lib/curated/validate.test.ts`, `scripts/seed-curated.ts`, `scripts/lib/references.ts`, `docs/runbooks/set-19-rollover.md`, `context/architecture.md`, `AGY_LOG.md`. `git check-ignore -v` on all 15: none ignored (exit 1).

### 2. Summary

The feed resolver moved into `src/lib/curated/meta-sync.ts` as `resolveFeedRows`. It corrects a name only for a case or punctuation change, never onto a name the feed lists or one already corrected to, so `DA_Sona19` is now skipped instead of becoming `DA_Leona19`. Augment api names (and only those) accept up to three trailing `+`, and Data Dragon icon file names are percent-encoded. `seed:curated` reads `tft_sets.is_active` and seeds another set's `current: true` list as not current, with a note. Docs, runbook L2, `AGY_LOG.md` and the ledger follow.

### 3. Contracts and invariants

| Contract | Result |
|---|---|
| Builder changes match spec 5.1 to 5.4 text exactly (resolver block, sync-meta header, imports, deleted `resolveRows`, call at the old line 275, new unknown-name wording; `augmentApiName` and its 2 uses; `ddragonIconUrl`; `activeSetId`; `currentListsForActiveSet`; seed lines; 5 architecture edits; runbook line) | pass, checked line by line against `git diff` |
| Zero hardcoded champion, item or set fallbacks (`AGENTS.md:65`) | pass: no api name, cost or set number in `resolveFeedRows`, the regex or `currentListsForActiveSet`; the names only appear in comments and tests |
| Champion and item names keep `^[A-Za-z0-9_]+$` | pass: `apiName`/`apiNameList` untouched; only `augmentSchema.api_name` and comp augment picks use `augmentApiName`; test 12 guards it |
| One current list per kind (`init.sql:80`), `makeCurrent` still clears the old one first | pass: `scripts/seed-curated.ts:278` unchanged; `checkTierListSet` still runs on the adjusted lists (`:241`) |
| `tft_sets.is_active` read only | pass: `scripts/lib/references.ts` only adds the column to the select |
| Generated files validated before any write; nothing written on any issue | pass: `scripts/sync-meta.ts` validation path untouched; seed issue exit at `scripts/seed-curated.ts:252-257` before writes |
| `suggestApiNames` stays exported for `bis.ts`, `opener-validation.ts` and the seed | pass: only the sync-meta import was removed; knip clean |
| No `data/curated/`, `src/app/`, workflow, migration or `next.config.ts` change | pass |
| `AGY_LOG.md` repo-relative paths, `AGY-Task: T039` line | pass |
| Zero em dashes | pass: 0 in the 300 added lines of the 16 task files, 0 in the build report, 0 in this file |

### 4. Gates run

All run by me in the foreground on 2026-12-15 with `NO_COLOR=1`. Logs under `workflow/stages/03_review/output/logs/`.

| # | Command | Result | Exit | Wall | Log |
|---|---|---|---|---|---|
| 1 | Red run (see section 5) | 5 files failed; Tests 14 failed, 111 passed (125) | 1 | 2 s | `T039-red.log` |
| 2 | `pnpm vitest run` on the 5 target test files | Test Files 5 passed (5); Tests 125 passed (125) | 0 | 6 s | `T039-targeted.log` |
| 2b | Same, second run (determinism) | 5 passed; 125 passed | 0 | 2 s | `T039-targeted-2.log` |
| 3 | `pnpm check` | typecheck pass, lint pass, Test Files 1 failed, 53 passed (54); Tests 3 failed, 663 passed (666). The 3 failures are the known `src/lib/curated/patch-consistency.test.ts` ones (T034: 18.2 vs 18.7). Knip skipped by `&&` | 1 | 40 s | `T039-check.log` |
| 3b | `pnpm knip` | no findings | 0 | 7 s | `T039-knip.log` |
| 4 | `pnpm build` | compiled; 43/43 static pages | 0 | 15 s | `T039-build.log` |
| 5 | `pnpm sync:meta --dry-run` | no `resolved "DA_Sona19"` line; `skipped 5 unknown names: DA_BaronNashor19, DA_Rakan19, DA_Smeech19, DA_Sona19, TFT19_Seraphine` with the new 2-line wording; `skipped 1 thin sample: Hyperpop Emblem (118)`; `skipped 1 augment: DA_19_HundredPercentChanceOfSlay`; no `problems in the generated files`; ends `Dry run: everything valid, nothing written. Would write 2 tier lists and 25 comps, and the augment tier list.` | 0 | 7 s | `T039-sync-meta-dry.log` |
| 6 | `pnpm sync:static --dry-run` | Set 19 from MetaTFT, 90 champions, 50 traits, 159 items; TFT Academy cross-check 0 mismatches; only the known notes; ends `Dry run: nothing written.` | 0 | 3 s | `T039-sync-static-dry.log` |
| 7 | D4 A rehearsal, rerun by me (see below) | 4 steps, all exit 0 | 0 | 21 s total | `T039-rehearsal-{1-sync-meta,2-seed-dry,3-bis-dry,4-openers-dry}.log` |
| 8 | Em dashes in the AGY_LOG entry, runbook and ledger rows | 0 | n/a | n/a | n/a |

Gate 7 detail. Copy at `<my OpenBot folder>\t039\rehearsal` (outside the repo), `robocopy /E /XD node_modules .git .next /XF .env.local`; `.env.local` not in the copy, never opened or printed. `node_modules` linked with `mklink /J`. Each script ran as `node <repo>\node_modules\tsx\dist\cli.mjs --conditions=react-server "--env-file-if-exists=<repo>\.env.local" scripts/<script>.ts` (same method as the builder; see Non-blocking).
1. `sync-meta.ts` (no `--seed`): same skips as gate 5; `Augments for set 19 from MetaTFT's lookup (Data Dragon icons for 345 of 367).`; `Wrote 2 tier lists and 25 comps.`; `Wrote data/curated/19/augment-tiers.yaml.` (copy only). In the generated files: `DA_Leona19` appears once in `champion-tiers.yaml`; both Set 19 lists say `current: true`; `DA_AllThatShimmers+` is written with `icon_url: .../tft-augment/DA_AllThatShimmers%2B.png`.
2. `seed-curated.ts --dry-run`: `data/curated/18/champion-tiers.yaml: says current: true, but set 19 is active, so it is seeded as not current.` and the same for `item-tiers.yaml`; `champions-19.1 (current), 90 entries`, `items-19.1 (current), 92 entries`; 25 Set 19 comps listed; ends `Dry run: all files valid, nothing written.`
3. `sync-bis.ts --dry-run`: ends `--dry-run: data/curated/19/champion-bis.yaml not written.`
4. `sync-openers.ts --dry-run`: openers printed; ends `--dry-run: data/curated/19/openers.yaml not written.`

Cleanup: junction removed with `cmd /c rmdir` first, the repo's `node_modules` checked present (`tsx`, `vitest`, `next`), then the copy deleted and checked gone.

### 5. Checks

- **Scope:** `git status --porcelain` shows the 15 target files, `docs/audit/task-ledger.md` (bookkeeping), the Lead's `docs/audit/phase-report.md`, and the untracked spec and build report. Nothing else. `git status --ignored` shows only the usual `.env.local`, `.next/`, `next-env.d.ts`, `node_modules/`, `supabase/.temp/`, `tsconfig.tsbuildinfo` and the two logs folders. No stash.
- **Rehearsal left nothing in the repo:** no `data/curated/19/` folder, no new tracked or untracked file, `node_modules` is a real folder (not a junction). The builder's copy is gone: its `scratch` folder holds only its edit script, no `t039-rehearsal`.
- **Builder's duplicate insert:** the final diff of `src/lib/curated/meta-sync.ts` holds one `Resolution`, one `nameKey`, one `resolveFeedRows` (59 added lines), and typecheck passes.
- **Red run (independent):** to keep the shared working tree untouched, I did not use `git stash`. In the throwaway copy above (after the rehearsal, with its generated `data/curated/19/` deleted), I wrote the HEAD version of the 7 non-test implementation files (`git show HEAD:<file>`; the `diff --no-index --stat` of each against the working tree was the exact inverse of the task diff), then ran `node node_modules\vitest\vitest.mjs run` on the 5 test files. Result: Tests 14 failed | 111 passed (125). Reasons as the spec says:
  - tests 1 to 7: `TypeError: resolveFeedRows is not a function`
  - tests 13 to 15: `TypeError: currentListsForActiveSet is not a function`
  - tests 8 and 10: `augments[1].api_name: must be an api_name like DA_18_Ashe`, and for test 8 also `comps.draven-fast-9.augments[0]: must be an api_name like DA_18_Ashe`
  - test 9: received `must be an api_name like DA_18_Ashe`, expected the new augment message
  - test 11: received `.../DA_AllThatShimmers+.png`, expected `%2B`
  - test 12 passed on old code, as planned (guard).
- **Citations verified:** every builder change was compared with the spec's section 5 text and line anchors. I read the full new `resolveFeedRows`, `currentListsForActiveSet`, `ddragonIconUrl`, the seed `main` (`scripts/seed-curated.ts:211-288`), `writeTierList` and `makeCurrent` (`:106-161`).
- **Pause list:** the 3 pause-list files change only as the spec says. I ran no live write script. The rehearsal read live Supabase, read only, under the owner's D4 Go, and wrote only into the deleted copy.
- **`AGY_LOG.md` / `context/*.md` sync:** the T039 entry is the newest one, in the T038 shape. The architecture edits are at the old lines 447, 692, 750, 823-825 and at the end of §7.5, as the spec says. The runbook L2 line is after step 2. The ledger Backlog row 16 is marked `done in Phase 002 (T039)`, and the Phase 002 section has the T039 row.

### 6. Not verified

- The owner's live L2 rerun (`sync:meta --seed` writing Supabase, `sync:bis`, `sync:openers`, build, and the commit to `main`). This is the owner's production step after merge.
- The `%2B` augment icon in a real browser through `next/image` and the `next.config.ts` remote pattern. `pnpm build` passed, but the build still reads Set 18 augments, because `data/curated/19/` does not exist in the repo yet.
- Live revalidation of `tiers` and `comps` after the seed.

### 7. Blocking

None.

### 8. Non-blocking

- [follow-up] After the owner's L2 rerun, open the augments page and check that the `All That Shimmers+` icon loads (`%2B` through `next/image`). This fits ledger row 18 (icon coverage check after L2).
- [follow-up] In the live seed, `writeTierList` sets Set 18 `is_current = false` (`scripts/seed-curated.ts:120`) before `makeCurrent` sets Set 19 (`:278`). So for a few seconds, no tier list is current. The site's `tiers` cache is only revalidated at the end (`:287`), so readers should not see this. It would only show if the cache missed during the seed. Worth a look if the seed is reworked.
- [nit] Spec gate 7 named `node_modules\.bin\tsx.CMD`. That wrapper breaks the `--env-file-if-exists` argument when the repo path has spaces. The builder's switch to `node ...\tsx\dist\cli.mjs` keeps the same scripts and flags, and I reproduced it the same way.
- [nit] The build report says every changed file has CRLF line endings. In fact 7 files (`scripts/seed-curated.ts`, `src/lib/curated/meta-sync.ts`, `meta-sync.test.ts`, `validate.ts`, `validate.test.ts`, `augment-sync.test.ts`, `docs/audit/task-ledger.md`) are LF in the working tree. Each file uses one style only, the index is LF, and the diff has no line-ending noise. No action needed.
- [nit] The ledger T039 row already says `done` before review and commit. The Lead fills in the Commit cell, so check that the status still fits at commit time.

### 9. Rule candidates

- [local] Stage 01 and 02 rehearsal steps on this repo should call `node <repo>\node_modules\tsx\dist\cli.mjs` (or quote the whole flag), because the repo path has spaces and `tsx.CMD` splits `--env-file-if-exists`.
- [generic] Stage 03 step 6 could allow the red run in a throwaway copy (HEAD versions of the non-test files written into the copy), instead of `git stash` in a working tree that other agents share. It gives the same result and keeps the index untouched.

STATUS: T039 | APPROVED | workflow/stages/03_review/output/task-T039-review.md

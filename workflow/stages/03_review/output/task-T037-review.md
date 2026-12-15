# T037 review

## Round 2

### 1. Metadata

- **Task:** T037, MetaTFT as the Set 19 static source while CommunityDragon lacks Set 19, cross-checked against TFT Academy.
- **Date:** 2026-12-15
- **Round:** 2 (after builder fix round 1)
- **Reviewer:** TFT Strict Reviewer (strict)
- **Verdict:** APPROVED
- **Spec:** `workflow/stages/01_spec/output/task-T037-spec.md`
- **Build report:** `workflow/stages/02_build/output/task-T037-build.md` (fix round 1)
- **Files changed this round:** `docs/runbooks/set-19-rollover.md`, `scripts/sync-meta.ts`, `AGY_LOG.md`. All 18 spec target files are the same as in round 1.

### 2. Summary

All three round 1 blocking items are fixed exactly as written in the round 1 Fix block, and nothing else changed this round. Every gate gives the same counts as round 1. Both read-only dry runs match round 1, and today's Set 19 warnings and notes are now all on the runbook's known list. No earlier check regressed.

### 3. Contracts and invariants

| Contract | Result |
|---|---|
| B1 runbook known list (`docs/runbooks/set-19-rollover.md:54`) | Fixed. The line matches the Fix block text. Every warning kind in today's dry run is listed: 13 untyped traits, `DA_MysticInstrument19` and `DA_OceanSong19` with no breakpoints, `DA_Viego19` with no ability text, 5 items with no Data Dragon icon. So is every note kind (13 + 2 + 7 + 10 = 32 notes). |
| B2 augment file name (`docs/runbooks/set-19-rollover.md:28`) | Fixed. It now names `data/curated/19/augment-tiers.yaml`, the file `scripts/sync-meta.ts:9` writes. |
| B3 augment provenance (`scripts/sync-meta.ts:1017-1020`) | Fixed. It branches on `augmentSource(setId)`. The CommunityDragon branch keeps the old sentence character for character, so the daily Set 18 file is unchanged. `augmentSource` is imported once (`scripts/sync-meta.ts:100`). |
| B3 AGY_LOG note (`AGY_LOG.md:39`) | Fixed. It matches the Fix block, and the provenance sentence is gone. |
| Round scope | Pass. Only the 3 files above, the build report and TFT Lead's `docs/audit/phase-report.md` (ignored) were modified after round 1 was written. The `scripts/sync-meta.ts` diff against HEAD is the round 1 code plus the B3 lines only. |
| P4 | Pass. `.github/workflows/sync-meta.yml:80` is still `run: pnpm sync:static`. There is no diff under `.github/`, `supabase/`, `package.json`, `pnpm-lock.yaml`, `vercel.json` or `data/`. |
| No hand-made fallbacks | Pass. Unchanged code. The dry run still stores Beach Pop and Mystical Instrument with no breakpoints. |
| Rollover safety | Pass. The fix-round logs contain no `--allow-set-rollover` invocation (only the refusal text), and no `Wrote set`, `Rolling the active` or `Revalidated` line. My dry run still reports the active set as 18. |

### 4. Gates run

All run by me in the foreground on 2026-12-15 with `NO_COLOR=1`. Logs are under `workflow/stages/03_review/output/logs/`.

| Command | Exit | Counts | Wall | Log |
|---|---|---|---|---|
| `pnpm vitest run src/lib/static/sources.test.ts src/lib/static/metatft-static.test.ts src/lib/static/academy-check.test.ts src/lib/curated/augment-tiers.test.ts src/lib/static/cdragon.test.ts` | 0 | 5 files passed, 65 tests passed, 0 failed, 0 skipped | 2 s | `T037-r2-targeted.log` |
| same, rerun (determinism) | 0 | 5 files, 65 passed | 2 s | `T037-r2-targeted-rerun.log` |
| `pnpm check` | 1 | typecheck and lint pass. Tests: 52 of 53 files passed (1 failed); 628 of 631 tests passed (3 failed), all 3 in `src/lib/curated/patch-consistency.test.ts` (known, T034). Knip not reached. | 22 s | `T037-r2-check.log` |
| `pnpm knip` | 0 | clean | 2 s | `T037-r2-knip.log` |
| `pnpm build` | 0 | compiled, 43 of 43 static pages | 14 s | `T037-r2-build.log` |
| `pnpm sync:static --dry-run` | 0 | Set 18, 36 traits, 74 champions, 776 items, Lux warnings, `Dry run: nothing written.` | 2 s | `T037-r2-dry-cdragon.log` |
| `pnpm sync:static --set 19 --source metatft --dry-run` | 1 (expected) | 50 traits, 90 champions, 159 items, 0 mismatches (90 / 50 / 152), 32 notes, then `Set rollover refused: the active set is 18, the live game data is set 19.` The output is identical to round 1's `T037-dry-metatft.log` (0 differing lines). | 3 s | `T037-r2-dry-metatft.log` |

### 5. Checks

- **Red run:** I did not repeat it. The tests and the behaviour code are unchanged since round 1, and the B3 change is label text that no test asserts. The round 1 red run (`T037-red.log`) still applies.
- **Placeholders:** `<<T037` in the runbook: 0.
- **Em dashes:** 0 in the added lines of tracked files, and 0 in the untracked new files.
- **Pause list:** No new pause-list path this round. `scripts/sync-meta.ts` was already approved at stop 2a.
- **Citations verified:** every file and line cited in this round was opened in this round.

### 6. Not verified

- The B3 provenance text has not been written to a real file yet. The augment step runs for Set 19 only after the owner's L1. The owner should check the header of the first `data/curated/19/augment-tiers.yaml` at L2.
- Everything listed under round 1's "Not verified" still applies: the augment fetch path, the TFT Academy unavailable and mismatch paths end to end, the daily MetaTFT refresh after L1, and production image rendering.

### 7. Blocking

None.

### 8. Non-blocking

- [follow-up] Round 1's two follow-ups still stand: a CommunityDragon outage also stops the daily Set 19 refresh, and the first Set 19 `augment-tiers.yaml` needs checking at L2.

### 9. Rule candidates

None new. Round 1's candidates still stand.

## Round 1

### 1. Metadata

- **Task:** T037, MetaTFT as the Set 19 static source while CommunityDragon lacks Set 19, cross-checked against TFT Academy.
- **Date:** 2026-12-15
- **Round:** 1
- **Reviewer:** TFT Strict Reviewer (strict: pause list and Production touch points)
- **Verdict:** CHANGES REQUESTED (3 blocking, all small, all inside spec target files)
- **Spec:** `workflow/stages/01_spec/output/task-T037-spec.md` (owner Go at stop 2a, option A for D1 to D6)
- **Build report:** `workflow/stages/02_build/output/task-T037-build.md`
- **Target files:** `scripts/sync-static.ts`, `scripts/sync-meta.ts`, `scripts/lib/static-sources.ts`, `src/lib/static/sources.ts`, `src/lib/static/sources.test.ts`, `src/lib/static/metatft-static.ts`, `src/lib/static/metatft-static.test.ts`, `src/lib/static/academy-check.ts`, `src/lib/static/academy-check.test.ts`, `src/lib/static/__fixtures__/set19-sources.ts`, `src/lib/static/cdragon.ts`, `src/lib/curated/schemas.ts`, `src/lib/curated/augment-tiers.test.ts`, `next.config.ts`, `docs/runbooks/set-19-rollover.md`, `AGENTS.md`, `context/architecture.md`, `AGY_LOG.md`

### 2. Summary

The build adds a source rule (`METATFT_STATIC_SETS` = {19} plus `--source`), a pure MetaTFT snapshot builder with Data Dragon icons, a pure TFT Academy cross-check, thin fetchers, and wiring in `sync:static` and the augment step of `sync:meta`. Every `<<T037` placeholder in the runbook is filled, and AGENTS.md line 19 and architecture.md are updated. The code matches the spec, all gates behave as the spec expects, and Set 18 output is byte-identical to the original code. Three defects remain, two of them carried over from the spec text: the runbook would stop the owner at P1, it names the wrong augment file, and the Set 19 augment file would credit the wrong source.

### 3. Contracts and invariants

| Contract (spec section) | Result |
|---|---|
| 5.1 source rules 1 to 8 (`src/lib/static/sources.ts:8-65`) | Pass. Messages match the spec. `--set` without `--source` never changes source (line 39). The daily run reaches MetaTFT only for an active listed set above CommunityDragon's newest (lines 41-57). An empty CommunityDragon list falls through to the loud CommunityDragon failure (line 50). |
| P4: no `--allow-set-rollover` in the daily job | Pass. `.github/workflows/sync-meta.yml` has no diff; line 80 is still `run: pnpm sync:static`. The rollover guard in `scripts/sync-static.ts` is unchanged and runs after either source. |
| 5.2 fetchers (`scripts/lib/static-sources.ts`) | Pass. Only MetaTFT, Data Dragon and TFT Academy hosts; `URLSearchParams` for the filter; no retries or caching; reuses `getJson` from `meta-feed.ts`. |
| 5.3 snapshot (`src/lib/static/metatft-static.ts`) | Pass. Style map 1/3/4/5/6. Shop units with cost 1 to 5 only; a shop unit with a non-numeric cost fails loudly instead of being dropped (stricter than the spec, correct). Unknown champion trait and bad emblem throw. Trait `description` null and `effects` []. Set row patch is the Data Dragon version. Champion icons use `image.icon`, the others `image.full`, matched by `id`. |
| 5.3 `traitBreakpoints` style map (`src/lib/static/cdragon.ts:157-166`) | Pass. Optional parameter, default `CDRAGON_TRAIT_STYLES`; existing callers unchanged. |
| 5.4 cross-check (`src/lib/static/academy-check.ts`) | Pass. Mismatch and note classes match the spec. Cost 7 and cost 0 are ignored. An incomplete or empty page throws inside the fetch branch, so it counts as unavailable (`scripts/sync-static.ts` `loadMetatft`). The fail or warn outcome follows target versus active. |
| 5.5 flow and output lines | Pass. The source line, summary, cross-check header, notes and the `Cross-check failed` and `TFT Academy unavailable` messages match the spec. The cross-check runs before the rollover guard. |
| 5.6 augments (`scripts/sync-meta.ts:930-938`, `963-966`) | Pass for the data path: it uses the stored version and throws on zero augments. See blocking B3 for the provenance line in the same file. |
| 5.7 icon hosts | Pass. `next.config.ts` adds exactly the Data Dragon pattern with `search: ""`. The `schemas.ts` regex and message match the spec, and a query string is still rejected. |
| 5.8 no hand-made fallbacks | Pass. Beach Pop (`DA_OceanSong19`) and Mystical Instrument are stored with `[]` breakpoints and flagged. No TFT Academy or OP.GG value is stored. Untyped traits keep `kind: null`. No literal set, champion or item data in code. |
| 5.8 no migration, workflow or dependency change | Pass. `git diff --stat -- .github/ supabase/ package.json pnpm-lock.yaml vercel.json` is empty. |
| 5.9 doc texts | Pass, except blocking B1 and B2. AGENTS.md line 19 and the architecture.md lines 59, 385, the new §4.8 block, the §7.5 bullet and lines 1239-1240 match the spec. |
| D6 reuse-terms acceptance in `AGY_LOG.md` | Pass. The T037 entry records "D6 the owner accepts the unknown reuse terms of MetaTFT, TFT Academy and Riot Data Dragon". Paths in the entry are repo-relative. |
| Set-rollover safety | Pass. My own Set 19 dry run still reads `the active set is 18`, so nothing flipped. The builder logs contain no `Rolling the active`, `Wrote set` or `Revalidated` line, and the only `--allow-set-rollover` text is inside the refusal message. `data/` has no diff. |

### 4. Gates run

All run by me in the foreground on 2026-12-15 with `NO_COLOR=1`. Logs are under `workflow/stages/03_review/output/logs/`.

| Command | Exit | Counts | Wall | Log |
|---|---|---|---|---|
| `pnpm vitest run src/lib/static/sources.test.ts src/lib/static/metatft-static.test.ts src/lib/static/academy-check.test.ts src/lib/curated/augment-tiers.test.ts src/lib/static/cdragon.test.ts` | 0 | 5 files passed, 65 tests passed, 0 failed, 0 skipped | 2 s | `T037-targeted.log` |
| same, rerun after restoring the stash (determinism) | 0 | 5 files, 65 passed | 2 s | `T037-targeted-rerun.log` |
| `pnpm check` | 1 | typecheck pass, lint pass, test 52 files passed and 1 failed, 628 tests passed and 3 failed of 631; knip not reached | 22 s | `T037-check.log` |
| `pnpm knip` (separately, because `check` stops at test) | 0 | clean | 2 s | `T037-knip.log` |
| `pnpm build` | 0 | compiled, 43 of 43 static pages | 14 s | `T037-build.log` |
| `pnpm sync:static --dry-run` | 0 | Set 18, 36 traits, 74 champions, 776 items, `Dry run: nothing written.` | 2 s | `T037-dry-cdragon.log` |
| `pnpm sync:static --set 19 --source metatft --dry-run` | 1 (expected) | 50 traits, 90 champions, 159 items, planner 90 of 90, abilities 89 of 90; `TFT Academy cross-check: 0 mismatches (90 champions, 50 traits, 152 shared items compared).`; 32 notes; then `Set rollover refused: the active set is 18, the live game data is set 19.` | 3 s | `T037-dry-metatft.log` |

The 3 `pnpm check` failures are all in `src/lib/curated/patch-consistency.test.ts` (curated files say 18.2 and 18.7). They were already failing at f1dc380, belong to T034, and this task touches no curated data.

### 5. Checks

- **Scope:** `git status --porcelain` shows the 18 target files, `docs/audit/task-ledger.md`, the spec and the build report, and TFT Lead's `docs/audit/phase-report.md` (ignored as instructed). Nothing else. `git check-ignore -v` on all 18 target files: none ignored (exit 1).
- **Independent red run:**
  1. I recorded `git status --porcelain`.
  2. `git stash push -u -m "T037-review-red-run" -- scripts/sync-static.ts scripts/sync-meta.ts scripts/lib/static-sources.ts src/lib/static/sources.ts src/lib/static/metatft-static.ts src/lib/static/academy-check.ts src/lib/static/cdragon.ts src/lib/curated/schemas.ts next.config.ts`
  3. With the stash in place, the targeted run exited 1: `Test Files 4 failed | 1 passed (5)`, `Tests 2 failed | 30 passed (32)`. Three files failed with `Cannot find module './academy-check'`, `'./metatft-static'` and `'./sources'`. In `augment-tiers.test.ts`, 2 tests failed: "rejects an unknown rarity and a non-CommunityDragon icon, with line numbers" (old message) and "accepts a Data Dragon augment icon" (old regex rejects it). The query-string case passes on the old code too, as expected, because the old regex also rejects it. Log: `T037-red.log`.
  4. I restored with `git stash pop --index` (exit 0). `git status --porcelain` matched step 1 exactly, and the stash list is empty.
  5. Also during the stash, `pnpm sync:static --dry-run` on the original code (`T037-dry-cdragon-base.log`) matched the new code's output line for line (14 lines identical after the command echo). Path CD output is unchanged.
- **Test cases against spec section 6:** sources 11 of 11, metatft-static 10 of 10 (plus one extra shape case), academy-check 11 of 11, augment-tiers 3 of 3.
- **Placeholders:** `<<T037` in `docs/runbooks/set-19-rollover.md`: 0.
- **Em dashes:** 0 in the runbook, 0 in any added line of a tracked file, 0 in the 8 new files. AGENTS.md lines 5 and 7 still hold the two em dashes that were already there at f1dc380 (the `next dev` block); out of scope.
- **Pause list:** `scripts/sync-static.ts`, `scripts/sync-meta.ts`, `scripts/lib/`, `next.config.ts` and `AGENTS.md` were touched, all named in the spec and approved at stop 2a. No other pause-list path was touched (`.github/workflows/`, `vercel.json`, `supabase/migrations/`, `src/lib/supabase/`, `workflow/` outside stage outputs, `CLAUDE.md`).
- **Builder ran no live write:** see the set-rollover safety row in section 3.
- **Builder item 1 (DA_Viego19 warning):** confirmed. My own dry run prints `No ability text for DA_Viego19: no single matching pbe unit, or a value it does not resolve.` The cause is a real data gap: MetaTFT's "Singled Out" text references values the lookup does not resolve. No value is invented, so the code is right, but runbook line 54 does not list it. Blocking as B1.
- **Builder item 2 (augment provenance):** confirmed at `scripts/sync-meta.ts:1017`. Blocking as B3.
- **Extra finding:** runbook line 28 names `data/curated/19/augments.json`. The file `sync:meta` writes is `data/curated/<setId>/augment-tiers.yaml` (`scripts/sync-meta.ts:9`, `context/architecture.md:78`). The spec text was wrong (my error) and the builder copied it verbatim. Blocking as B2.
- **Citations verified:** every file and line in this review was opened in this round.

### 6. Not verified

- The augment step of `sync:meta` on Set 19 (`fetchMetatftAugments`, `planAugments`): it cannot run read-only today, because `sync:meta --dry-run` stops at `Set 19 has no static data yet` until L1. Only `metatftAugmentInfo` is unit tested. The first real run is the owner's L2. The owner should see `Augments for set 19 from MetaTFT's lookup (Data Dragon icons for X of Y).`
- The TFT Academy unavailable branch and the mismatch branch of `scripts/sync-static.ts` end to end: covered only by the pure-function tests (`academyUnavailableOutcome`, `crossCheckAcademy`, `parseAcademyPage`).
- The daily MetaTFT refresh (rule 6) end to end: only reachable once Set 19 is active. The owner's P4 dry run right after L1 checks it.
- No live write, no `--allow-set-rollover` run (owner's P3, L1), and no browser check that Data Dragon images render through `next/image` in production.

### 7. Blocking

- `docs/runbooks/set-19-rollover.md:54` - the known list omits the `No ability text for DA_Viego19` warning that the P1-T037 dry run prints today, and the line tells the owner to stop on any unlisted warning, so the owner's run stops at P1 - replace line 54 with the exact text in the Fix block.
- `docs/runbooks/set-19-rollover.md:28` - names `data/curated/19/augments.json`, but `sync:meta` writes `data/curated/19/augment-tiers.yaml` - replace line 28 with the exact text in the Fix block.
- `scripts/sync-meta.ts:1017` - the provenance written into `data/curated/19/augment-tiers.yaml` says `Names, icons, rarity and text: CommunityDragon <version>.` although on a listed set they come from MetaTFT's lookup and Data Dragon, with no text. That miscredits the source in a file the daily job commits to `main` - choose the line by `augmentSource(setId)` as in the Fix block, and drop the matching sentence from the `AGY_LOG.md` T037 "Not done" bullet.

### 8. Non-blocking

- [follow-up] On path T037 the daily run still needs CommunityDragon's `content-metadata.json` and `en_us.json` to decide the source, so a CommunityDragon outage fails the daily refresh of Set 19 too. This is as specified and fails loudly, but worth a backlog row if it happens.
- [follow-up] After L2, check the first Set 19 `augment-tiers.yaml` against the `Augments for set 19 from MetaTFT's lookup (Data Dragon icons for X of Y).` line (augment count and icon coverage), since this path has not run.
- [nit] Spec section 7 asked for "zero em dashes in `AGENTS.md`", but the file already held 2 at f1dc380 in a generated block. It should have said "in added lines". This is a spec wording slip (mine), not a build defect.

### 9. Rule candidates

- [generic] When a spec gives an owner run a "stop on anything not listed" list, the builder pastes the real dry-run warnings into the build report and the reviewer checks the list against them, line by line. The spec author's pre-build simulation is not enough: it missed `DA_Viego19` here.
- [local] Runbook text that names a generated file must cite the script line that writes it (here `scripts/sync-meta.ts:9`).

### 10. Fix block

Fix only these 3 items, then rerun the gates listed below.

**B1.** In `docs/runbooks/set-19-rollover.md`, replace line 54 entirely with:

```text
- Stop on any mismatch, and on any warning or note not listed here. Known on 2026-12-15: 13 traits with no type in MetaTFT (TFT Academy calls them origins; their kind stays empty), Beach Pop and Mystical Instrument with no breakpoints in either source (stored with none; OP.GG's 3/5/7 is not used), no ability text for Viego (`DA_Viego19`: MetaTFT's data does not resolve every value in "Singled Out", so it is stored without ability text), 7 items only MetaTFT lists, 10 items only TFT Academy lists (not stored), and 5 items with no Data Dragon icon. Lee Sin and Mordekaiser HP differ on TFT Academy only; HP is not stored or compared.
```

**B2.** In `docs/runbooks/set-19-rollover.md`, replace line 28 entirely with:

```text
Path T037 L1 writes nothing else: the same four tables and the same `static` revalidation. From L2 on, `sync:meta` reads Set 19 augment names, rarities and icons from MetaTFT's lookup and Data Dragon (no descriptions) into `data/curated/19/augment-tiers.yaml`, which the job commits to `main`, and the daily `sync:static` step refreshes Set 19 from MetaTFT every day (P4).
```

**B3.** In `scripts/sync-meta.ts`, replace line 1017:

```ts
      `(per comp), updated ${feed.updated.toISOString()}. Names, icons, rarity and text: CommunityDragon ${version}.`,
```

with:

```ts
      `(per comp), updated ${feed.updated.toISOString()}. ` +
        (augmentSource(setId) === "metatft"
          ? `Names and rarity: MetaTFT's set ${setId} lookup. Icons: Data Dragon ${version}. No text.`
          : `Names, icons, rarity and text: CommunityDragon ${version}.`),
```

(`augmentSource` is already imported at line 100, and `setId` is already used in the same call.) For CommunityDragon sets the text stays exactly as before, so the daily Set 18 file does not change.

In `AGY_LOG.md`, in the T037 entry, replace the "Not done" bullet with:

```text
* **Not done:** no live run of any kind (L1, L2 and the rollover rehearsal are the owner's). The augment step of `sync:meta` was not run live.
```

**Gates to rerun:** `pnpm vitest run src/lib/static/sources.test.ts src/lib/static/metatft-static.test.ts src/lib/static/academy-check.test.ts src/lib/curated/augment-tiers.test.ts src/lib/static/cdragon.test.ts`, `pnpm check` (expect only the 3 known `patch-consistency` failures), `pnpm knip`, `pnpm build`, `rg -n "<<T037" docs/runbooks/set-19-rollover.md` (no output), and a check for zero em dashes in added lines. No new test is required for B3: it is label text, and `augmentSource` is already tested. No dry run is needed again. Nothing with `--allow-set-rollover`, and no sync without `--dry-run`.

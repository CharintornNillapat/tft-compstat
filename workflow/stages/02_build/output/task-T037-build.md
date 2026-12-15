# T037 build report: MetaTFT static source for Set 19

Builder: TFT Builder. Branch `phase-001-set-19-rollover`, base `f1dc380`. Nothing committed, nothing written to any live system.

## Files changed (19)

Code (new):
- `src/lib/static/sources.ts`
- `src/lib/static/metatft-static.ts`
- `src/lib/static/academy-check.ts`
- `scripts/lib/static-sources.ts`

Code (edited):
- `scripts/sync-static.ts`
- `scripts/sync-meta.ts`
- `src/lib/static/cdragon.ts`
- `src/lib/curated/schemas.ts`
- `next.config.ts`

Tests:
- `src/lib/static/sources.test.ts` (new)
- `src/lib/static/metatft-static.test.ts` (new)
- `src/lib/static/academy-check.test.ts` (new)
- `src/lib/static/__fixtures__/set19-sources.ts` (new)
- `src/lib/curated/augment-tiers.test.ts`

Docs:
- `docs/runbooks/set-19-rollover.md`
- `AGENTS.md`
- `context/architecture.md`
- `AGY_LOG.md`
- `docs/audit/task-ledger.md`

`docs/audit/phase-report.md` shows as modified in git status; it is TFT Lead's file and was not touched.

## Tests, red then green

Command (both runs): `pnpm vitest run src/lib/static/sources.test.ts src/lib/static/metatft-static.test.ts src/lib/static/academy-check.test.ts src/lib/curated/augment-tiers.test.ts src/lib/static/cdragon.test.ts`

Red, before any code change, exit 1 (`logs/T037-red.log`):

```text
 FAIL  src/lib/static/academy-check.test.ts [ src/lib/static/academy-check.test.ts ]
Error: Cannot find module './academy-check' imported from C:/Users/MRmar/DeskBox/Folder/Mid years projects/TFT-CompStat/src/lib/static/academy-check.test.ts
 FAIL  src/lib/static/metatft-static.test.ts [ src/lib/static/metatft-static.test.ts ]
Error: Cannot find module './metatft-static' imported from C:/Users/MRmar/DeskBox/Folder/Mid years projects/TFT-CompStat/src/lib/static/metatft-static.test.ts
 FAIL  src/lib/static/sources.test.ts [ src/lib/static/sources.test.ts ]
Error: Cannot find module './sources' imported from C:/Users/MRmar/DeskBox/Folder/Mid years projects/TFT-CompStat/src/lib/static/sources.test.ts
 FAIL  src/lib/curated/augment-tiers.test.ts > parseAugmentTiers > rejects an unknown rarity and a non-CommunityDragon icon, with line numbers
AssertionError: expected [ …(2) ] to deeply equal [ …(2) ]
 FAIL  src/lib/curated/augment-tiers.test.ts > parseAugmentTiers > accepts a Data Dragon augment icon
AssertionError: expected [ Array(1) ] to deeply equal []
 Test Files  4 failed | 1 passed (5)
      Tests  2 failed | 30 passed (32)
```

Green, after the code change, exit 0 (`logs/T037-green.log`):

```text
RUN  v5.0.0 C:/Users/MRmar/DeskBox/Folder/Mid years projects/TFT-CompStat


 Test Files  5 passed (5)
      Tests  65 passed (65)
   Start at  12:43:01
   Duration  1.03s (import 55%, transform 38%, tests 5%, worker 2%)
```

One case beyond the spec list: `metatft-static.test.ts` also checks that a changed lookup shape (a cost as text) throws (spec section 5.3).

## Gates

| Command | Exit | Result | Log |
|---|---|---|---|
| targeted Vitest | 0 | 65/65 | `logs/T037-green.log` |
| `pnpm check` | 1 | typecheck pass, lint pass, test 628 passed and 3 failed of 631; knip not reached | `logs/T037-check.log` |
| `pnpm knip` (run separately, because `check` stopped early) | 0 | clean | `logs/T037-knip.log` |
| `pnpm build` | 0 | 43/43 static pages | `logs/T037-build.log` |
| `pnpm sync:static --dry-run` | 0 | Set 18, nothing written | `logs/T037-dry-cdragon.log` |
| `pnpm sync:static --set 19 --source metatft --dry-run` | 1 | expected rollover refusal after 0 mismatches and 32 notes | `logs/T037-dry-metatft.log` |
| `rg -n "<<T037" docs/runbooks/set-19-rollover.md` | 1 | prints nothing | none |
| em dashes | n/a | 0 in the runbook, 0 in added doc lines | none |

The 3 failing tests are all in `src/lib/curated/patch-consistency.test.ts` (curated files disagree on patch 18.2 and 18.7). They are the known T034 failures; this task touches no curated data.

`AGENTS.md` still holds 2 em dashes on lines 5 and 7. Both are in the block `next dev` generates and were there at `f1dc380`, so the literal "zero em dashes in `AGENTS.md`" check cannot pass without editing that block; left as is.

## Dry run 1 (full output)

```text
$ tsx --conditions=react-server --env-file-if-exists=.env.local scripts/sync-static.ts "--dry-run"
Fetching CommunityDragon TFT data for game version 16.24…

Set 18 · Enchanted Wilds (TFTSet18), game data 16.24
  traits     36  (origin 14 · class 12 · unique 10)
  champions  74  (cost 1 14 · 2 13 · 3 14 · 4 14 · 5 19)
  planner    65 of 74
  abilities  65 of 74 (pbe)
  items      776  (completed 78 · artifact 82 · emblem 21 · radiant 82 · support 16 · component 20 · other 477)
  item text  145 of 776
  warnings:
    - No Team Planner code for DA_Lux18_Blackthorn, DA_Lux18_Blossom, DA_18_Lux_Coven, DA_18_Lux_Elderwood, DA_18_Lux_Fae, DA_18_Lux_Inferno, DA_18_Lux_Moonbeam, DA_18_Lux_Primal, DA_18_Lux_Sunbeam; team codes skip them.
    - No ability text for DA_Lux18_Blackthorn, DA_Lux18_Blossom, DA_18_Lux_Coven, DA_18_Lux_Elderwood, DA_18_Lux_Fae, DA_18_Lux_Inferno, DA_18_Lux_Moonbeam, DA_18_Lux_Primal, DA_18_Lux_Sunbeam: no single matching pbe unit, or a value it does not resolve.

Dry run: nothing written.
```

## Dry run 2 (full output)

```text
$ tsx --conditions=react-server --env-file-if-exists=.env.local scripts/sync-static.ts "--set" "19" "--source" "metatft" "--dry-run"
Fetching CommunityDragon TFT data for game version 16.24…
Static source: MetaTFT TFTSet19 lookup (patch pbe, release rls-19.1.0.6056524.Set19.Shipping.pbe, generated 2026-12-01T09:41:07.660Z); icons from Data Dragon 16.24.1.

Set 19 · Set 19 (TFTSet19), game data 16.24.1
  traits     50  (origin 1 · class 15 · unique 21)
  champions  90  (cost 1 15 · 2 18 · 3 16 · 4 22 · 5 19)
  planner    90 of 90
  abilities  89 of 90 (pbe)
  items      159  (completed 39 · artifact 33 · emblem 22 · radiant 36 · support 4 · component 10 · other 15)
  item text  159 of 159
  warnings:
    - No trait type for DA_DemonVision19, DA_EDM19, DA_GlitterBomb19, DA_Heartsteel19, DA_Heavenscale19, DA_Illbeats19, DA_Jazz19, DA_KDA19, DA_OceanSong19, DA_Pentakill19, DA_RnB19, DA_TrueDamage19, DA_Virtuosos19; their kind stays null.
    - No breakpoints for DA_MysticInstrument19, DA_OceanSong19 in MetaTFT's data; stored with none.
    - No ability text for DA_Viego19: no single matching pbe unit, or a value it does not resolve.
    - No Data Dragon 16.24.1 icon for DA_Artifact_SnipersFocus, TFT19_MundoUnique_Contract, DA_GlitterBomb19_Emblem, TFT19_Heartsteel19_Selector1, TFT19_Heartsteel19_Selector2; icon_url stays null.
TFT Academy cross-check: 0 mismatches (90 champions, 50 traits, 152 shared items compared).
  notes:
    - DA_DemonVision19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_EDM19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_GlitterBomb19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_Heartsteel19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_Heavenscale19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_Illbeats19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_Jazz19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_KDA19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_MysticInstrument19: no breakpoints in either source.
    - DA_OceanSong19: no breakpoints in either source.
    - DA_OceanSong19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_Pentakill19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_RnB19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_TrueDamage19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_Virtuosos19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_Artifact_SnipersFocus: only MetaTFT lists this item.
    - DA_LuckyItemChest: only MetaTFT lists this item.
    - DA_MasterworkUpgrade: only MetaTFT lists this item.
    - DA_ScissorSalvager: only MetaTFT lists this item.
    - TFT19_MundoUnique_Contract: only MetaTFT lists this item.
    - TFT19_Heartsteel19_Selector1: only MetaTFT lists this item.
    - TFT19_Heartsteel19_Selector2: only MetaTFT lists this item.
    - DA_IonicSpark19_SmallCritConsumable: only TFT Academy lists this item.
    - DA_IonicSpark19_LargeCritConsumable: only TFT Academy lists this item.
    - DA_IonicSpark19_SmallAPConsumable: only TFT Academy lists this item.
    - DA_IonicSpark19_LargeAPConsumable: only TFT Academy lists this item.
    - DA_IonicSpark19_SmallASConsumable: only TFT Academy lists this item.
    - DA_IonicSpark19_LargeASConsumable: only TFT Academy lists this item.
    - DA_IonicSpark19_SmallHPConsumable: only TFT Academy lists this item.
    - DA_IonicSpark19_LargeHPConsumable: only TFT Academy lists this item.
    - DA_IonicSpark19_SmallADConsumable: only TFT Academy lists this item.
    - DA_Consumable_GoldenItemRemover: only TFT Academy lists this item.
Set rollover refused: the active set is 18, the live game data is set 19.
A new set needs a curated folder (data/curated/19/) and a look at the site before it goes live,
so this is never done unattended. Re-run with --allow-set-rollover once that is ready,
or pin this run with --set 18.
[ELIFECYCLE] Command failed with exit code 1.
```

## For Lead and Reviewer (not changed: the spec fixes this text or scope)

1. **Runbook line 54 will stop the owner at L1.** Dry run 2 prints one warning that neither the spec nor the runbook's known list mentions: `No ability text for DA_Viego19: no single matching pbe unit, or a value it does not resolve.` The runbook says to stop on any warning not listed there. Suggest a spec amendment that adds it to the known list.
2. **Wrong provenance line on path T037.** `buildAugmentTiersYaml` in `scripts/sync-meta.ts` still writes `Names, icons, rarity and text: CommunityDragon <version>.` into `data/curated/19/augment-tiers.yaml`, although for Set 19 they come from MetaTFT and Data Dragon, with no text. Spec 5.6 says nothing else in that file changes.

## Not done or not verified

- No live run: L1, L2 and the `--allow-set-rollover` rehearsal are the owner's.
- The augment step of `sync:meta` was not run (not an allowed command). `metatftAugmentInfo` is covered by unit tests; the wiring in `planAugments` and `fetchDdragon` for `tft-augments.json` is only type checked.
- The TFT Academy unavailable and mismatch branches of `scripts/sync-static.ts` were not exercised end to end; the pure functions behind them are unit tested.

## Fix round 1

Review: `workflow/stages/03_review/output/task-T037-review.md`, round 1, CHANGES REQUESTED, 3 blocking items. All three applied with the exact text of the Fix block; nothing else changed.

| Item | File | Change |
|---|---|---|
| B1 | `docs/runbooks/set-19-rollover.md` line 54 | Added the `DA_Viego19` no-ability-text warning to the known list. |
| B2 | `docs/runbooks/set-19-rollover.md` line 28 | `augments.json` is now `augment-tiers.yaml`. |
| B3 | `scripts/sync-meta.ts` provenance line | Chosen by `augmentSource(setId)`: MetaTFT and Data Dragon on a listed set, CommunityDragon text unchanged otherwise. |
| B3 | `AGY_LOG.md` T037 "Not done" bullet | Dropped the sentence about the wrong provenance line. |

Files changed in this round: 3 (plus this report). Both points under "For Lead and Reviewer" above are resolved by B1 and B3. No new test (label text only; `augmentSource` is already tested, as the review says), so there is no new red run.

### Gates

All run in the foreground with `NO_COLOR=1`. Logs are in `workflow/stages/02_build/output/logs/`. The review says no dry run is needed again; TFT Lead's order asked for both, so both ran.

| Command | Exit | Result | Log |
|---|---|---|---|
| targeted `pnpm vitest run` (5 files, spec section 7) | 0 | 65 of 65 passed | `T037-fix1-targeted.log` |
| `pnpm check` | 1 | typecheck and lint pass; 628 passed, 3 failed of 631 (the older `patch-consistency` failures, T034); knip not reached | `T037-fix1-check.log` |
| `pnpm knip` | 0 | clean | `T037-fix1-knip.log` |
| `pnpm build` | 0 | 43 of 43 static pages | `T037-fix1-build.log` |
| `pnpm sync:static --dry-run` | 0 | Set 18, nothing written | `T037-fix1-dry-cdragon.log` |
| `pnpm sync:static --set 19 --source metatft --dry-run` | 1 (expected) | 0 mismatches, 32 notes, rollover refused | `T037-fix1-dry-metatft.log` |

Other checks: `<<T037` in the runbook: 0. Em dashes in added lines and new files: 0. `git status --porcelain` is identical before and after the gates.

Line 54 checked against the dry run below: all four warnings (13 traits with no type, 2 with no breakpoints, `DA_Viego19`, 5 items with no icon) and the notes (13 trait type, 2 breakpoint, 7 MetaTFT only, 10 TFT Academy only) are listed.

### Dry run 1 output

```
$ tsx --conditions=react-server --env-file-if-exists=.env.local scripts/sync-static.ts "--dry-run"
Fetching CommunityDragon TFT data for game version 16.24…

Set 18 · Enchanted Wilds (TFTSet18), game data 16.24
  traits     36  (origin 14 · class 12 · unique 10)
  champions  74  (cost 1 14 · 2 13 · 3 14 · 4 14 · 5 19)
  planner    65 of 74
  abilities  65 of 74 (pbe)
  items      776  (completed 78 · artifact 82 · emblem 21 · radiant 82 · support 16 · component 20 · other 477)
  item text  145 of 776
  warnings:
    - No Team Planner code for DA_Lux18_Blackthorn, DA_Lux18_Blossom, DA_18_Lux_Coven, DA_18_Lux_Elderwood, DA_18_Lux_Fae, DA_18_Lux_Inferno, DA_18_Lux_Moonbeam, DA_18_Lux_Primal, DA_18_Lux_Sunbeam; team codes skip them.
    - No ability text for DA_Lux18_Blackthorn, DA_Lux18_Blossom, DA_18_Lux_Coven, DA_18_Lux_Elderwood, DA_18_Lux_Fae, DA_18_Lux_Inferno, DA_18_Lux_Moonbeam, DA_18_Lux_Primal, DA_18_Lux_Sunbeam: no single matching pbe unit, or a value it does not resolve.

Dry run: nothing written.
```

### Dry run 2 output

```
$ tsx --conditions=react-server --env-file-if-exists=.env.local scripts/sync-static.ts "--set" "19" "--source" "metatft" "--dry-run"
Fetching CommunityDragon TFT data for game version 16.24…
Static source: MetaTFT TFTSet19 lookup (patch pbe, release rls-19.1.0.6056524.Set19.Shipping.pbe, generated 2026-12-01T09:41:07.660Z); icons from Data Dragon 16.24.1.

Set 19 · Set 19 (TFTSet19), game data 16.24.1
  traits     50  (origin 1 · class 15 · unique 21)
  champions  90  (cost 1 15 · 2 18 · 3 16 · 4 22 · 5 19)
  planner    90 of 90
  abilities  89 of 90 (pbe)
  items      159  (completed 39 · artifact 33 · emblem 22 · radiant 36 · support 4 · component 10 · other 15)
  item text  159 of 159
  warnings:
    - No trait type for DA_DemonVision19, DA_EDM19, DA_GlitterBomb19, DA_Heartsteel19, DA_Heavenscale19, DA_Illbeats19, DA_Jazz19, DA_KDA19, DA_OceanSong19, DA_Pentakill19, DA_RnB19, DA_TrueDamage19, DA_Virtuosos19; their kind stays null.
    - No breakpoints for DA_MysticInstrument19, DA_OceanSong19 in MetaTFT's data; stored with none.
    - No ability text for DA_Viego19: no single matching pbe unit, or a value it does not resolve.
    - No Data Dragon 16.24.1 icon for DA_Artifact_SnipersFocus, TFT19_MundoUnique_Contract, DA_GlitterBomb19_Emblem, TFT19_Heartsteel19_Selector1, TFT19_Heartsteel19_Selector2; icon_url stays null.
TFT Academy cross-check: 0 mismatches (90 champions, 50 traits, 152 shared items compared).
  notes:
    - DA_DemonVision19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_EDM19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_GlitterBomb19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_Heartsteel19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_Heavenscale19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_Illbeats19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_Jazz19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_KDA19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_MysticInstrument19: no breakpoints in either source.
    - DA_OceanSong19: no breakpoints in either source.
    - DA_OceanSong19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_Pentakill19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_RnB19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_TrueDamage19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_Virtuosos19: MetaTFT gives no trait type; TFT Academy says origin.
    - DA_Artifact_SnipersFocus: only MetaTFT lists this item.
    - DA_LuckyItemChest: only MetaTFT lists this item.
    - DA_MasterworkUpgrade: only MetaTFT lists this item.
    - DA_ScissorSalvager: only MetaTFT lists this item.
    - TFT19_MundoUnique_Contract: only MetaTFT lists this item.
    - TFT19_Heartsteel19_Selector1: only MetaTFT lists this item.
    - TFT19_Heartsteel19_Selector2: only MetaTFT lists this item.
    - DA_IonicSpark19_SmallCritConsumable: only TFT Academy lists this item.
    - DA_IonicSpark19_LargeCritConsumable: only TFT Academy lists this item.
    - DA_IonicSpark19_SmallAPConsumable: only TFT Academy lists this item.
    - DA_IonicSpark19_LargeAPConsumable: only TFT Academy lists this item.
    - DA_IonicSpark19_SmallASConsumable: only TFT Academy lists this item.
    - DA_IonicSpark19_LargeASConsumable: only TFT Academy lists this item.
    - DA_IonicSpark19_SmallHPConsumable: only TFT Academy lists this item.
    - DA_IonicSpark19_LargeHPConsumable: only TFT Academy lists this item.
    - DA_IonicSpark19_SmallADConsumable: only TFT Academy lists this item.
    - DA_Consumable_GoldenItemRemover: only TFT Academy lists this item.
Set rollover refused: the active set is 18, the live game data is set 19.
A new set needs a curated folder (data/curated/19/) and a look at the site before it goes live,
so this is never done unattended. Re-run with --allow-set-rollover once that is ready,
or pin this run with --set 18.
[ELIFECYCLE] Command failed with exit code 1.
```

### Still not verified

- No live run of any kind, and nothing with `--allow-set-rollover`.
- The new provenance line has not been written to a real file: the augment step of `sync:meta` cannot run before L1.

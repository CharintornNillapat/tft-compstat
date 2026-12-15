# Runbook: Set 19 static data and set rollover (owner only)

Written for T033 (Phase 001), 2026-12-15, source-aware since plan C. Every command below writes to, or reads from, the live Supabase project through `.env.local`. Only the owner runs them. The team never does.

## Pick the Set 19 static source first

The live run needs one working Set 19 static source. Check them in this order and use the first one that is ready:

| Path | Source | Ready when |
|---|---|---|
| CD | CommunityDragon (the source `scripts/sync-static.ts` uses today) | P1-CD passes |
| T037 | MetaTFT's Set 19 lookup, cross-checked against TFT Academy (task T037) | T037 is merged to `main` and P1-T037 passes |

Path T037 commands come from task T037 (spec `workflow/stages/01_spec/output/task-T037-spec.md`). Run a path T037 step only after T037 is merged to `main`, and never guess a command.

On 2026-12-15 neither path was ready: CommunityDragon had no Set 19, and T037 was not merged yet.

## What the live run does

The live flip (L1) does all of this in one run, on either path:

1. Fetches Set 19 static data from the chosen source. Path CD reads CommunityDragon's `latest` game data plus MetaTFT's Set 19 lookup (trait types and tooltips), as today. Path T037 reads CommunityDragon's `latest/content-metadata.json` and `cdragon/tft/en_us.json` only to see which sets it lists, then `https://data.metatft.com/lookups/TFTSet19_latest_en_us.json` (champions, traits, items, ability and item text), `https://ddragon.leagueoflegends.com/api/versions.json` and that version's `data/en_US/tft-champion.json`, `tft-trait.json` and `tft-item.json` (icons), and TFT Academy's `https://api.tftacademy.com/api/collections/better_champions/records?filter=set=19&perPage=500` plus the same query on `better_traits` and `better_items` (a check only; nothing from TFT Academy is stored). A cross-check mismatch stops the run with `Cross-check failed: N mismatches with TFT Academy; nothing written.` If MetaTFT or Data Dragon cannot be read, the run stops and writes nothing. If TFT Academy cannot be read, a first load or flip stops, and a daily refresh of the already active set warns and goes on. A value missing from MetaTFT is never filled in by hand: a missing trait type or icon stays empty, a trait with no breakpoints in the data is stored with none, and each one is listed as a warning or note.
2. Sets `tft_sets.is_active = false` on Set 18 and upserts Set 19 with `is_active = true`. There is no way to load Set 19 rows without this flip. Path T037 uses the same write code and the same rollover guard, so the flip still needs `--allow-set-rollover`. The one difference: the TFT Academy cross-check runs first, so a mismatch stops the run before the guard.
3. Upserts Set 19 `traits`, `champions` and `items`.
4. Marks every item outside the Set 19 pool `is_active = false`.
5. POSTs the `static` tag to production `/api/revalidate`.

Path T037 L1 writes nothing else: the same four tables and the same `static` revalidation. From L2 on, `sync:meta` reads Set 19 augment names, rarities and icons from MetaTFT's lookup and Data Dragon (no descriptions) into `data/curated/19/augment-tiers.yaml`, which the job commits to `main`, and the daily `sync:static` step refreshes Set 19 from MetaTFT every day (P4).

Until Set 19 tier lists and comps are seeded, `/comps`, `/tiers` and `/bis` can show empty or mixed pages. That is why step L2 below follows straight away.

## Preconditions (check all before the window)

### P1-CD. CommunityDragon ships Set 19

```powershell
Set-Location -LiteralPath 'C:\Users\MRmar\DeskBox\Folder\Mid years projects\TFT-CompStat'
pnpm sync:static --set 19 --dry-run
```

- Not ready: `Set 19 not found. Standard sets in the data: ...`. Go to P1-T037. This was the result on 2026-12-15 (game data 16.24 and PBE 17.1 both stop at Set 18).
- Ready: a `Set 19 · ...` summary prints, then the run stops with `Set rollover refused: the active set is 18, the live game data is set 19.` and exit code 1. That refusal is expected here; the guard runs before the dry-run exit. Use path CD and skip P1-T037.

### P1-T037. The T037 source is ready (only when P1-CD is not ready)

- `docs/audit/task-ledger.md` shows T037 done, and its commit is on `main`. If not, stop and try again another day.
- Dry run (writes nothing):

```powershell
pnpm sync:static --set 19 --source metatft --dry-run
```

- Ready: a line starting `Static source: MetaTFT TFTSet19 lookup`, then the `Set 19 · Set 19 (TFTSet19)` summary (50 traits and 90 champions on 2026-12-15), then `TFT Academy cross-check: 0 mismatches` with its notes, and last `Set rollover refused: the active set is 18, the live game data is set 19.` with exit code 1. As on path CD, that refusal is expected here: the guard runs before the dry-run exit.
- Stop on any mismatch, and on any warning or note not listed here. Known on 2026-12-15: 13 traits with no type in MetaTFT (TFT Academy calls them origins; their kind stays empty), Beach Pop and Mystical Instrument with no breakpoints in either source (stored with none; OP.GG's 3/5/7 is not used), no ability text for Viego (`DA_Viego19`: MetaTFT's data does not resolve every value in "Singled Out", so it is stored without ability text), 7 items only MetaTFT lists, 10 items only TFT Academy lists (not stored), and 5 items with no Data Dragon icon. Lee Sin and Mordekaiser HP differ on TFT Academy only; HP is not stored or compared.

### P2. Read the Set 19 summary

- `traits` shows types (origin, class, unique), not `(types unchanged)`.
- `champions` lists costs 1 to 5.
- No `MetaTFT lookup unavailable` warning.
- Every other warning is read and understood. Do not go on with a warning you cannot explain.

### P3. Rehearse the flip (writes nothing)

Path CD:

```powershell
pnpm sync:static --set 19 --dry-run --allow-set-rollover
```

Expect `Dry run: would roll the active set 18 over to 19.` and exit code 0.

Path T037:

```powershell
pnpm sync:static --set 19 --source metatft --dry-run --allow-set-rollover
```

Expect the same source line, summary and cross-check result as P1-T037, then `Dry run: would roll the active set 18 over to 19.` and exit code 0.

### P4. The daily job survives the flip

- Path CD: once CommunityDragon's newest set is 19 and Set 19 is active, the daily `pnpm sync:static` step passes. If T037 is merged, that is true only after the team removes 19 from `METATFT_STATIC_SETS` in `src/lib/static/sources.ts`; while 19 is listed there, the daily step stops with a line starting `Set 19 is active and cleared for MetaTFT static data`. Ask the team for that change before L1 on path CD.
- Path T037: the daily run (no `--set`) refreshes the active set from MetaTFT when that set is in `METATFT_STATIC_SETS` (Set 19 is) and CommunityDragon does not list it yet. It prints a line starting `Refreshing active set 19 from MetaTFT`, runs the same TFT Academy cross-check and writes Set 19 again. No rollover happens, because the target is the active set, and the daily job never gets `--allow-set-rollover`. Check it right after L1 and before L2 with the daily command, read-only: `pnpm sync:static --dry-run`. Expect that line, `TFT Academy cross-check: 0 mismatches`, `Dry run: nothing written.` and exit code 0. If it fails, do not start L2: roll back or ask the team.

### P5. Pick the window

- Not between 02:30 and 03:45 UTC (09:30 to 10:45 Bangkok): the daily `sync-meta.yml` job starts at 03:00 UTC.
- No other pull request is about to merge to `main`.
- Allow about 30 minutes.

## Live window

### L1. Flip to Set 19 (owner)

Path CD:

```powershell
pnpm sync:static --set 19 --allow-set-rollover
```

Expect, in order: the Set 19 summary, `Rolling the active set over from 18 to 19 (--allow-set-rollover).`, `Wrote set 19; N items from earlier pools marked inactive.`, `Revalidated "static" on <site origin>.` A failure before `Wrote set 19` is fixed by re-running the same command (every write is an idempotent upsert).

Path T037:

```powershell
pnpm sync:static --set 19 --source metatft --allow-set-rollover
```

Expect, in order: the `Static source: MetaTFT TFTSet19 lookup` line, the Set 19 summary, `TFT Academy cross-check: 0 mismatches` with its notes, `Rolling the active set over from 18 to 19 (--allow-set-rollover).`, `Wrote set 19;` with the number of items from earlier pools marked inactive, and `Revalidated "static" on` with the site address. A failure before `Wrote set 19` is fixed by re-running the same command: every write is an idempotent upsert, and a cross-check failure writes nothing. If a run stopped after the flip, Set 19 is already active; the same command still works, and TFT Academy being down then only warns.

### L2. Generate and seed Set 19 meta (owner)

Start the daily job by hand on `main`: GitHub, Actions, "Sync static, meta, BIS, and openers", Run workflow. The job then:

1. Runs `sync:static`. Path CD: it passes (newest set 19 equals active set 19). Path T037: it refreshes Set 19 from MetaTFT as P4 describes.
2. Runs `sync:meta --seed`: writes Set 19 tier lists and comps to Supabase and revalidates the site. This live write happens before the build gate.
   Since T039, expect in this step: no `resolved "DA_Sona19"` line; a `skipped N unknown names` line that lists the units sync:static does not store (on 2026-12-15: `DA_BaronNashor19, DA_Rakan19, DA_Smeech19, DA_Sona19, TFT19_Seraphine`); no `problems in the generated files`; then, from the seed, one line each for `data/curated/18/champion-tiers.yaml` and `data/curated/18/item-tiers.yaml` ending `so it is seeded as not current.`, and `Seeded` with the counts.
3. Runs `sync:bis` and `sync:openers`.
4. Runs "Check for changes". Since T040 it prints `data/curated changed:` and one line per file; the new Set 19 files show as `?? data/curated/19/...` (augment tiers, BIS, champion and item tiers, openers, and each comp). Before T040 it printed `data/curated is unchanged; nothing to build or commit.` here and skipped steps 5 and 6 (run 49535387233).
5. Runs `pnpm build` against the new `data/curated/19/` files.
6. Commits them to `main` as `chore(auto): daily meta, bis, and openers sync`, which redeploys Vercel.

### L3. Track the new key's account and keep only Set 19 matches (owner, T038)

Run this only after L1 has finished (Set 19 is active), after T038 is merged to `main` and its production deployment is ready, and after the new Riot key is in `.env.local` and on Vercel with a redeploy (README "Rotating the Riot API key", steps 1 and 2). Run before L1, the sync would store Set 18 games and skip Set 19 ones; nothing records a skip, so those games would still be fetched after L1, but keep this order.

```powershell
pnpm riot:setup --dry-run
pnpm riot:setup --replace
pnpm riot:sync --force
pnpm riot:purge --dry-run
pnpm riot:purge
```

- `riot:setup --dry-run`: the probes as before, then a line starting `⚠ Stored account` with the old Riot ID and its row counts, a line with the number of matches rows that would go, `Replacing it needs`, and `Dry run: nothing written.` The Lead's read-only check on 2026-12-15 counted 20 player_matches, 1 rank_snapshots and 1 sync_state rows for the old puuid. Stop if the stored Riot ID is not the owner's account.
- `riot:setup --replace`: ends with `✓ Deleted the stored account, its rows and` the matches count, then `✓ Seeded riot_accounts and sync_state.`
- `riot:sync --force`: the printed result has `"status": "ok"`. `newMatches` counts Set 19 games among the last 20 and `skippedOtherSet` counts the rest; either can be 0 to 20.
- `riot:purge --dry-run`: `Active set: 19.` then the counts outside it. Right after the replace both are usually 0 and it prints `Nothing to purge.` Run `pnpm riot:purge` only when the dry run shows rows.
- Check `/me`: no 400 banner, the sync badge reads "synced", and only Set 19 games are listed. The rank history restarts with one snapshot.

## Check

- The workflow run is green and its commit adds files under `data/curated/19/`.
- The Vercel production deployment of that commit succeeded.
- `/comps`, `/tiers`, `/bis` and the planner show Set 19 units.
- `main` CI can stay red on `src/lib/curated/patch-consistency.test.ts` until T034 adds patch 19.1. That is expected. Once `data/curated/19/` is on `main`, the test reads Set 19, so its message changes to a missing `{ set: 19, patch: "19.1", ... }` line in `src/lib/sync/patches.ts`. The bot's push starts no CI run by itself (a push made with the workflow's own token starts no workflow), so this shows on the next PR or push.
- Leave GitHub Issue #1 open until a scheduled run is green (T035). Closing it is the owner's call.
- Path T037 only: nothing goes back to CommunityDragon on its own. When CommunityDragon later ships Set 19, the daily job stops at `sync:static` with a line starting `Set 19 is active and cleared for MetaTFT static data`. That is the switch-back alarm, not a fault. The owner then runs two read-only dry runs, `pnpm sync:static --set 19 --dry-run` and `pnpm sync:static --set 19 --source metatft --dry-run`, and gives both outputs to the team. A new strict task has TFT Strict Reviewer check that the two agree and removes 19 from `METATFT_STATIC_SETS`. After that merge, the owner runs `pnpm sync:static --set 19` once and starts the daily job by hand.

## If L2 fails

Supabase may already hold seeded Set 19 tier lists and comps while `main` has no `data/curated/19/`. Database pages show Set 19; build-time pages (BIS, openers, augments) keep the last deployed Set 18 files. Fix forward through the team (T034), or roll back.

## Rollback (owner)

```powershell
pnpm sync:static --set 18 --allow-set-rollover
```

- Same command on both paths. Works only while CommunityDragon still lists Set 18 (it did on 2026-12-15). T037 keeps it unchanged: a run with `--set` and no `--source` always reads CommunityDragon, so after T037 it still loads Set 18 from CommunityDragon.
- Sets Set 18 active again, re-upserts Set 18 rows, marks items outside the Set 18 pool inactive, and revalidates `static`.
- Set 19 rows stay with `is_active = false`. That is harmless: comps are read through the active set.
- After a rollback to Set 18, the sync stores only Set 18 games again. Do not run `pnpm riot:purge` while Set 18 is active: it would delete the stored Set 19 matches.
- Afterwards, if CommunityDragon has Set 19, the daily job fails at `sync:static` with `Set rollover refused`, which is the intended alarm. If CommunityDragon still tops out at Set 18 (path T037 rollback), the daily job keeps running and writes Set 19 data: `sync:static` refreshes Set 18 and passes, `sync:meta --seed` writes Set 19 tier lists and comps to Supabase with Set 19 augments from MetaTFT, and `sync:bis` and `sync:openers` write `data/curated/19/` (they pick the highest stored set), which the job commits to `main`. This comes from reading the code; it was not run. So right after a path T037 rollback the owner disables the workflow (GitHub, Actions, "Sync static, meta, BIS, and openers", Disable workflow) and enables it again only when going forward to Set 19 again.
- Unverified: whether the `static` revalidation alone clears Set 19 comps from cached `/comps` and `/tiers`. Check the pages after a rollback.

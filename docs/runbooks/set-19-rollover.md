# Runbook: Set 19 static data and set rollover (owner only)

Written for T033 (Phase 001), 2026-12-15, source-aware since plan C. Every command below writes to, or reads from, the live Supabase project through `.env.local`. Only the owner runs them. The team never does.

## Pick the Set 19 static source first

The live run needs one working Set 19 static source. Check them in this order and use the first one that is ready:

| Path | Source | Ready when |
|---|---|---|
| CD | CommunityDragon (the source `scripts/sync-static.ts` uses today) | P1-CD passes |
| T037 | MetaTFT's Set 19 lookup, cross-checked against TFT Academy (task T037) | T037 is merged to `main` and P1-T037 passes |

Lines marked `<<T037: ...>>` are placeholders that task T037 fills in. Never run a path T037 step while its placeholder is still there, and never guess the command.

On 2026-12-15 neither path was ready: CommunityDragon had no Set 19, and T037 was not written yet.

## What the live run does

The live flip (L1) does all of this in one run, on either path:

1. Fetches Set 19 static data from the chosen source. Path CD reads CommunityDragon's `latest` game data plus MetaTFT's Set 19 lookup (trait types and tooltips), as today. <<T037: list every URL the path T037 run fetches, and what the run does when the TFT Academy cross-check disagrees or a value is missing.>>
2. Sets `tft_sets.is_active = false` on Set 18 and upserts Set 19 with `is_active = true`. There is no way to load Set 19 rows without this flip. <<T037: confirm the flip and the rollover guard work the same on path T037, or describe the difference.>>
3. Upserts Set 19 `traits`, `champions` and `items`.
4. Marks every item outside the Set 19 pool `is_active = false`.
5. POSTs the `static` tag to production `/api/revalidate`.

<<T037: add every other table, file or endpoint that path T037 writes to, or write "none".>>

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
<<T037: exact read-only dry-run command for Set 19 on path T037>>
```

- Ready: <<T037: the expected "ready" output, including the cross-check result and whether the `Set rollover refused` line appears here as on path CD.>>
- Stop on any missing value or cross-check mismatch that T037 does not list as known and handled (known on 2026-12-15: Beach Pop breakpoints are a placeholder in Riot's data; Lee Sin and Mordekaiser HP differ on TFT Academy only).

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
<<T037: exact rehearsal command that shows the flip and writes nothing>>
```

Expect <<T037: expected output and exit code>>.

### P4. The daily job survives the flip

- Path CD: nothing to check. Once CommunityDragon's newest set is 19 and Set 19 is active, the daily `pnpm sync:static` step passes.
- Path T037: <<T037: how the daily `sync-meta.yml` step `pnpm sync:static` (no `--set`) passes while Set 19 is active and CommunityDragon still tops out at Set 18. Today that step would throw `Set rollover refused: the active set is 19, the live game data is set 18.` and L2 would fail at its first step. Never answer this by adding `--allow-set-rollover` to the daily job.>> Do not open the live window on path T037 until this is filled in.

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
<<T037: exact live command>>
```

Expect <<T037: expected output lines, and whether re-running after a failure is safe>>.

### L2. Generate and seed Set 19 meta (owner)

Start the daily job by hand on `main`: GitHub, Actions, "Sync static, meta, BIS, and openers", Run workflow. The job then:

1. Runs `sync:static`. Path CD: it passes (newest set 19 equals active set 19). Path T037: it passes only as P4 describes.
2. Runs `sync:meta --seed`: writes Set 19 tier lists and comps to Supabase and revalidates the site. This live write happens before the build gate.
3. Runs `sync:bis` and `sync:openers`.
4. Runs `pnpm build` against the new `data/curated/19/` files.
5. Commits them to `main` as `chore(auto): daily meta, bis, and openers sync`, which redeploys Vercel.

## Check

- The workflow run is green and its commit adds files under `data/curated/19/`.
- The Vercel production deployment of that commit succeeded.
- `/comps`, `/tiers`, `/bis` and the planner show Set 19 units.
- `main` CI can stay red on `src/lib/curated/patch-consistency.test.ts` until T034 adds patch 19.1. That is expected.
- Leave GitHub Issue #1 open until a scheduled run is green (T035). Closing it is the owner's call.
- Path T037 only: when CommunityDragon later ships Set 19, <<T037: whether and how the source goes back to CommunityDragon, and who checks that the two agree first>>.

## If L2 fails

Supabase may already hold seeded Set 19 tier lists and comps while `main` has no `data/curated/19/`. Database pages show Set 19; build-time pages (BIS, openers, augments) keep the last deployed Set 18 files. Fix forward through the team (T034), or roll back.

## Rollback (owner)

```powershell
pnpm sync:static --set 18 --allow-set-rollover
```

- Same command on both paths. Works only while CommunityDragon still lists Set 18 (it did on 2026-12-15). <<T037: confirm this command still loads Set 18 from CommunityDragon after T037 is merged, or give the rollback command for path T037.>>
- Sets Set 18 active again, re-upserts Set 18 rows, marks items outside the Set 18 pool inactive, and revalidates `static`.
- Set 19 rows stay with `is_active = false`. That is harmless: comps are read through the active set.
- Afterwards, if CommunityDragon has Set 19, the daily job fails at `sync:static` with `Set rollover refused`, which is the intended alarm. If CommunityDragon still tops out at Set 18 (path T037 rollback), the static step passes and `sync:meta` then finds the inactive Set 19 rows, so it no longer stops with `Set 19 has no static data yet`; what it writes after that is not checked in T033. <<T037: state what the daily job does after a path T037 rollback, and what the owner must do about it.>>
- Unverified: whether the `static` revalidation alone clears Set 19 comps from cached `/comps` and `/tiers`. Check the pages after a rollback.

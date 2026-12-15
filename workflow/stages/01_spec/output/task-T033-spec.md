# T033 spec: Prepare Set 19 static data (dry-run check + owner runbook)

Phase 001 (`phase-001-set-19-rollover`). Strict. Pause after spec (stop 2a).

**Amendment 1 (2026-12-15):** the owner answered stop 2a with `go, plan C`. T033 stays docs-only. A new strict task T037 runs after T033 and before T034; it makes MetaTFT's public Set 19 lookup the static source while CommunityDragon lacks Set 19, cross-checked against TFT Academy, with no hand-made fallbacks. T037 gets its own spec. This amendment makes the runbook source-aware and leaves marked placeholders wherever T037's command or behaviour is not known yet. Changed sections: 1, 4 (new last bullet), 5, 7.1 (runbook), 9, 10, 11.

## 1. Goal

Record what `pnpm sync:static --set 19 --dry-run` shows today and give the owner one exact, safe runbook for the live Set 19 static sync and set rollover, so the team never runs it and the owner knows when it can run, what it writes, how to check it, and how to undo it. The runbook works with whichever Set 19 static source is ready at run time: CommunityDragon if it has Set 19 by then, else the T037 source. The builder only writes docs; nothing live runs in this task.

**Headline finding (verified 2026-12-15):** the live run cannot work yet. CommunityDragon, today's only static source, has no Set 19 in either its live data (`latest` = game data 16.24, last modified 2026-12-10) or its PBE data (17.1, last modified 2026-12-14); both list only Sets 3, 7, 13 to 18. MetaTFT already publishes a Set 19 lookup (50 traits, 126 unit entries), which is why the daily job now fails in `sync:meta`, one step after `sync:static`. Under plan C the live run waits for whichever comes first: CommunityDragon shipping Set 19, or T037 merged to `main`.

## 2. Target files

```text
docs/runbooks/set-19-rollover.md
context/architecture.md
```

(`docs/audit/task-ledger.md` and `workflow/stages/02_build/output/*` are bookkeeping and always allowed.)

## 3. Context to read

- `context/architecture.md` section 4.8 "Static data sync (Phase 2)", lines 384 to 441 (especially **Writes**, lines 436 to 441).
- `context/architecture.md` line 1332 (GitHub Actions paragraph) and line 1334 (failure alarm).
- `scripts/sync-static.ts` in full (206 lines). Read only; do not edit.
- `.github/workflows/sync-meta.yml` lines 1 to 20 (header) and 72 to 85 (static and meta steps). Read only.

## 4. Current behaviour

Dry runs executed in Stage 01 on 2026-12-15 (read-only; logs kept in the Strict Reviewer's own folder, not the repo):

| Command | Exit | Result |
|---|---|---|
| `pnpm sync:static --set 19 --dry-run` | 1 | `Fetching CommunityDragon TFT data for game version 16.24...` then `Set 19 not found. Standard sets in the data: 3, 7, 13, 14, 15, 16, 17, 18`. Stopped before any Supabase read. |
| `pnpm sync:static --dry-run` (what the daily job runs) | 0 | `Set 18 · Enchanted Wilds (TFTSet18), game data 16.24`: traits 36, champions 74, planner 65 of 74, abilities 65 of 74 (pbe), items 776, the nine known Lux warnings, `Dry run: nothing written.` |

Code facts behind those results:

- **Set choice.** `pickSet` keeps only mutators equal to `TFTSet<N>` (`src/lib/static/cdragon.ts:106-108`) and throws `Set N not found` when `--set N` is absent (`src/lib/static/cdragon.ts:111-126`). Without `--set` it takes the newest standard set, which is 18 today, so the daily step passes.
- **Source pinning.** The version comes from `latest/content-metadata.json` and the data from that pinned directory (`scripts/sync-static.ts:167-172`). There is no other source for traits, champions or items.
- **Rollover guard runs before the dry-run exit.** The active set is read from Supabase (`scripts/sync-static.ts:122-128`, service-role client), then `rollover && !allow-set-rollover` throws (`scripts/sync-static.ts:181-190`), and only after that does `--dry-run` return (`scripts/sync-static.ts:192-195`). So once CommunityDragon ships Set 19, `--set 19 --dry-run` prints the Set 19 summary (`scripts/sync-static.ts:179`) and then exits 1 with `Set rollover refused`. Only `--dry-run --allow-set-rollover` prints `Dry run: would roll the active set 18 over to 19.` This contradicts `context/architecture.md:439` ("a dry run reports what it would do instead of throwing").
- **Loading static rows always flips the active set.** The snapshot's set row is built with `is_active: true` (`src/lib/static/cdragon.ts:413-419`), and `writeSnapshot` clears the old flag then upserts the new set (`scripts/sync-static.ts:133-135`). There is no flag that loads Set 19 rows while Set 18 stays active.
- **Other live effects of a real run.** Items outside the new pool are marked `is_active = false` (`scripts/sync-static.ts:141-150`); the run then POSTs to production `/api/revalidate` for the `static` tag (`scripts/sync-static.ts:200`, `scripts/lib/revalidate.ts:14-15`).
- **Why the daily job fails where it does.** `sync:meta` takes the set from MetaTFT's feed (`scripts/sync-meta.ts:1090`) and throws `Set ${setId} has no static data yet; run pnpm sync:static --set ${setId} first.` when `tft_sets` has no row for it (`scripts/sync-meta.ts:1095-1098`). `loadReferences` counts every `tft_sets` row, active or not (`scripts/lib/references.ts:35`, `scripts/lib/references.ts:59`). The last three runs (2026-12-12, 12-13, 12-14) show `Sync static game data | success` and `Sync tier lists and comps, then seed | failure` (read-only `gh run view`). The rollover alarm the workflow comments describe (`.github/workflows/sync-meta.yml:76-80`) never fired, because CommunityDragon still serves Set 18 as newest.
- **Circular dependency in the phase plan.** `sync:meta` (with or without `--seed`) needs Set 19 static rows (`scripts/sync-meta.ts:1095-1098`), `seed:curated` needs them too (`scripts/seed-curated.ts:223-228`), and the only way to get those rows is the rollover flip above. So `data/curated/19/` cannot be generated by the sync scripts before the active set becomes 19.
- **Display name.** `SET_NAMES` has only 17 and 18 (`src/lib/static/cdragon.ts:129-132`); Set 19 would be stored as `Set 19` unless CommunityDragon's internal name is not of the form `SetNN` (`src/lib/static/cdragon.ts:134-137`). Not a hidden fallback, but the site would show "Set 19" rather than the set's marketed name.
- **Site readers.** Comps filter on `set.is_active` (`src/lib/curated/queries.ts:344`); the planner reads the active set and every `is_active` `DA_` item (`src/lib/planner/planner-data.ts:25`, `src/lib/planner/planner-data.ts:31-36`).
- **Schema.** One active set is enforced by a partial unique index (`supabase/migrations/20260911120000_init.sql:38`); `traits`, `champions` and `items` are keyed by `api_name` only (`supabase/migrations/20260911120000_init.sql:41`, `:49`, `:58`).
- **Plan C side effect on the daily job (new in amendment 1).** The default run (no `--set`) always picks the newest set in CommunityDragon's data (`scripts/sync-static.ts:167-173`) and compares it with the active set (`scripts/sync-static.ts:181-182`). If Set 19 goes live from the T037 source while CommunityDragon still tops out at Set 18, the daily `sync:static` step (`.github/workflows/sync-meta.yml:76-80`) sees active 19 against picked 18 and throws `Set rollover refused: the active set is 19, the live game data is set 18.` So the runbook's L2 (manual daily job) fails at its first step on the T037 path unless T037 changes how the default run picks its source, or T035 changes that workflow step. This spec does not choose; it marks the question as a T037 placeholder in the runbook.
- **T037 source facts (TFT Lead's read-only check, 2026-12-15; not re-downloaded here).** MetaTFT lookup `https://data.metatft.com/lookups/TFTSet19_latest_en_us.json`, `_metadata.release` `rls-19.1.0.6056524.Set19.Shipping.pbe`, generated 2026-12-01 (test-server build): units with traits, stats and abilities; 50 traits with `minUnits`/`maxUnits`; 159 items (55 two-part recipes); 372 augments; text numbers are curve-table placeholders. TFT Academy's public backend (patch 19.1c, updated 2026-12-15) agrees on costs, champion traits and all 55 recipes; 49 of 50 trait breakpoints agree (Beach Pop, `DA_OceanSong19`, has only a placeholder in Riot's data); Lee Sin and Mordekaiser HP differ on TFT Academy only. Reuse terms for both sites are unknown.

## 5. Contracts and invariants

- The rollover guard stays exactly as it is: no code change in this task, and nobody on the team passes `--allow-set-rollover`.
- `tft_sets` keeps exactly one active row (`supabase/migrations/20260911120000_init.sql:38`).
- No hardcoded set, champion or item fallback (AGENTS.md Non-negotiables). Set 19 static data must come from CommunityDragon or, once T037 is merged, from the T037 source (MetaTFT lookup cross-checked against TFT Academy). It is never hand-written, and a missing value (for example the Beach Pop breakpoints) stops the run instead of being filled in.
- The runbook must describe the live run as owner-only and must state each write and its target.
- The runbook never guesses a T037 command, flag or output. Every spot that depends on T037 carries a placeholder of the form `<<T037: ...>>`, and T037's spec must replace each one (or delete it with a reason) before the owner uses that path.
- Zero em dashes in the new runbook and in the replaced architecture line.

## 6. Tests to add

none (docs-only task: one new markdown file and one replaced markdown line).

## 7. Builder steps

### 7.1 Create `docs/runbooks/set-19-rollover.md`

Create the file with exactly this content (the outer four-backtick fence is not part of the file):

````markdown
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
````

### 7.2 Replace `context/architecture.md` line 439

Replace the whole of line 439 (the bullet that starts `- **A set rollover is refused unless`) with exactly this one line:

```markdown
- **A set rollover is refused unless `--allow-set-rollover` is passed** (Phase 6 Task 29). `sync:static` reads `tft_sets.is_active` before writing and throws when the live game data names a different set, naming both. The daily workflow (§10) runs this unattended and does **not** pass the flag: a new set has no `data/curated/<setId>/` folder, so flipping the flag would leave `/comps`, `/tiers` and `/bis` prerendering an empty site. The refusal is the alarm for a set rollover. The check runs before the `--dry-run` exit, so a dry run that meets a rollover throws too; only `--dry-run --allow-set-rollover` prints "would roll the active set" and writes nothing. A new set's static rows cannot be loaded without the flip: `writeSnapshot` clears the old flag and upserts the new set as active in the same run. The alarm stays silent while CommunityDragon lacks the new set: in December 2026 the default run kept picking Set 18 and passed, and the daily job failed one step later in `sync:meta` ("Set 19 has no static data yet"). The owner's runbook is `docs/runbooks/set-19-rollover.md` (T033).
```

### 7.3 Ledger

Add the T033 row per `workflow/stages/02_build/CONTEXT.md` step 6. Leave the first Backlog row (daily `sync-meta.yml` failures and set rollover) at `todo`: T033 only documents; T035 closes it.

## 8. Gates

Docs-only tier (AGENTS.md "Commands and tiered verification gates"). Run once after all edits, in `<repo>`:

```powershell
git -C 'C:\Users\MRmar\DeskBox\Folder\Mid years projects\TFT-CompStat' status --porcelain
```

Pass: the only paths are `docs/runbooks/` (new), `context/architecture.md`, `docs/audit/task-ledger.md`, `workflow/stages/02_build/output/...`, plus the pre-existing `docs/audit/phase-report.md` (TFT Lead's) and `workflow/stages/01_spec/output/task-T033-spec.md` (this spec).

```powershell
git -C 'C:\Users\MRmar\DeskBox\Folder\Mid years projects\TFT-CompStat' diff --stat -- context/architecture.md
```

Pass: `1 file changed, 1 insertion(+), 1 deletion(-)`.

```powershell
Set-Location -LiteralPath 'C:\Users\MRmar\DeskBox\Folder\Mid years projects\TFT-CompStat'; $d = [string][char]0x2014; $a = @(Select-String -LiteralPath 'docs\runbooks\set-19-rollover.md','docs\audit\task-ledger.md' -SimpleMatch -Pattern $d); $b = @(Select-String -LiteralPath 'context\architecture.md' -SimpleMatch -Pattern 'rollover is refused unless' | Where-Object { $_.Line.Contains($d) }); 'em dashes: ' + ($a.Count + $b.Count)
```

Pass: `em dashes: 0`. (Other lines of `context/architecture.md` already contain em dashes; they are out of scope.)

No `pnpm` gate is needed and none may be run as a live command. The builder does not run `sync:static` in any form.

## 9. Production touch points

| # | Touch point | Who | When | Writes |
|---|---|---|---|---|
| 1 | T033 build itself | Builder | Stage 02 | None. Docs only. |
| 2 | `pnpm sync:static --set 19 --dry-run` and `pnpm sync:static --dry-run` | Strict Reviewer (done) | Stage 01, 2026-12-15 | None. Public GETs to CommunityDragon and MetaTFT; the no-set run also read `tft_sets.is_active` from live Supabase with the service-role key from `.env.local` (file not opened or printed). |
| 3 | Runbook P1-CD, P1-T037 and P3 (dry runs on either path) | Owner | Before the window | None, but P3 path CD uses `--allow-set-rollover`, which is on the Stop and ask first list. Path T037 also makes public GETs to MetaTFT and TFT Academy (exact list: T037 placeholder). |
| 4 | Runbook L1, path CD `pnpm sync:static --set 19 --allow-set-rollover` or path T037 `<<T037: live command>>` | Owner | Live window, only after P1 to P5 pass | Live Supabase `tft_sets` (flips the active set 18 to 19), `traits`, `champions`, `items` (incl. deactivating out-of-pool items); production `/api/revalidate`. Any extra path T037 write must be listed by T037 (runbook placeholder). |
| 5 | Runbook L2: manual run of `.github/workflows/sync-meta.yml` | Owner | Right after L1 | GitHub Actions dispatch; live Supabase tier lists and comps (`sync:meta --seed`) and production `/api/revalidate`; bot push to `main`; Vercel production redeploy. On path T037 it fails at its first step until P4 is answered. |
| 6 | Runbook rollback: `pnpm sync:static --set 18 --allow-set-rollover` (both paths) | Owner | Only if needed | Same tables as row 4, back to Set 18. |
| 7 | Closing GitHub Issue #1 | Owner | T035, not here | GitHub issue state. |

Compared with the first version of this spec, rows 3 to 6 now name both source paths, but the set of writes, targets and owners is unchanged; no row was added. T037's own spec must re-list its production touch points, including any write its source path adds.

**Blocking external precondition:** rows 3 to 6 cannot succeed until either CommunityDragon publishes Set 19 or T037 is merged and every `<<T037: ...>>` placeholder on the chosen path is filled. Nobody can fix the first in this repo.

**Decided at stop 2a (owner, 2026-12-15): plan C.** The phase order issue still holds: the sync scripts can only generate `data/curated/19/` after the flip (section 4, "Circular dependency"), on either source path. So the new order is:

1. T033 (this task): docs-only runbook and the `context/architecture.md:439` fix.
2. T037 (new strict task, own spec): make the MetaTFT Set 19 lookup, cross-checked against TFT Academy, the static source while CommunityDragon lacks Set 19, with no hand-made fallbacks; fill every `<<T037: ...>>` placeholder in `docs/runbooks/set-19-rollover.md`, including P4 (daily job after the flip). T037 touches `scripts/sync-static.ts` or `scripts/lib/**`, both on the pause list.
3. Owner's live rollover (runbook L1 and L2), on path CD or path T037, which produces `data/curated/19/` on `main` through the existing build-gated job.
4. T034 and T035 re-planned around that run (the option A logic of the first version): T034 adds patch 19.1 (`src/lib/sync/patches.ts`, `meta-notes.yaml`) on top of the generated files; T035 confirms a scheduled run is green, owner closes Issue #1, plus any workflow change that T037's P4 answer hands to it. Optionally add `SET_NAMES[19]` before L1 so the set is stored with its real name.

The stage-only flag (option B of the first version) was not chosen and stays out of scope.

## 10. Out of scope

- `scripts/sync-static.ts`, `scripts/sync-meta.ts`, `scripts/seed-curated.ts`, `scripts/lib/**`: no stage-only flag, no reordering of the dry-run check, no source change. T033 adds no scripts and no source code.
- `src/lib/static/cdragon.ts` (`SET_NAMES[19]`): needs the verified marketed set name; T034 or its own task.
- `data/curated/**`, `src/lib/sync/patches.ts`, `meta-notes.yaml`, `src/lib/curated/patch-consistency.test.ts`: T034.
- `.github/workflows/sync-meta.yml` and the active-set switch itself: T035.
- `.gitattributes` / `scripts/git-hooks/*`: T036.
- `AGY_LOG.md`, `context/roadmap.md`, `docs/audit/phase-report.md` (TFT Lead's), every other line of `context/architecture.md`.
- Sourcing Set 19 traits, champions or items from MetaTFT's lookup (cross-checked against TFT Academy) instead of CommunityDragon: this is T037's job under plan C, not forbidden; T033 only leaves `<<T037: ...>>` placeholders for it. Filling those placeholders, choosing T037's command or flags, and checking the reuse terms of MetaTFT and TFT Academy all belong to T037.
- Hand-made Set 19 data or fallbacks of any kind: forbidden in every task (AGENTS.md Non-negotiables).
- Running any live command, including any `sync:static` run, or closing GitHub Issue #1.

## 11. Checks

- **Rows re-checked:** Backlog row 1 in `docs/audit/task-ledger.md` (daily `sync-meta.yml` failures, set rollover): cause confirmed against `scripts/sync-meta.ts:1095-1098` and the last three run logs (static step success, meta step failure). Backlog row 3 (patch 18.7 vs 18.2): not re-checked; T034's scope.
- **Citations opened:** every `file:line` above was opened in this session: `scripts/sync-static.ts` (full), `src/lib/static/cdragon.ts:100-137, 285-300, 385-425`, `scripts/sync-meta.ts:1060-1110`, `scripts/lib/references.ts:1-62`, `scripts/seed-curated.ts:210-235`, `scripts/lib/revalidate.ts:1-24`, `src/lib/planner/planner-data.ts:22-40`, `src/lib/curated/queries.ts:344` (grep line), `supabase/migrations/20260911120000_init.sql:31-58` (grep lines), `.github/workflows/sync-meta.yml` (full), `context/architecture.md:384-441`.
- **Pause-list hit:** none in Target files (`docs/runbooks/set-19-rollover.md`, `context/architecture.md`). The task describes `scripts/sync-static.ts`, a set rollover and live Supabase writes (owner-only, section 9), so it stays strict with a stop 2a pause.
- **Amendment 1 re-check:** Target files unchanged (still two docs files), so no new pause-list path. Section 9 has the same seven rows with the same writes and owner-only rule; path T037 only adds public GETs and placeholders that T037 must resolve. New finding cited from code opened this session: `scripts/sync-static.ts:167-182` (default run picks CommunityDragon's newest set, then compares with the active set), which makes the daily job fail after a path T037 flip until T037 answers P4. TFT Lead's MetaTFT and TFT Academy facts in section 4 were not re-downloaded.

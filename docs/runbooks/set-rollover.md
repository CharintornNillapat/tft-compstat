# Runbook: a new TFT set (owner only)

Written for T046 (Phase 010), 2026-12-19. It replaces `docs/runbooks/set-19-rollover.md`. Below, N is the new set and M is the set the site serves today. The daily job does the preparing; the owner does one thing: approve.

## How a new set arrives

1. MetaTFT's ranked feed starts reporting set N. The next daily run (03:00 UTC, 10:00 Bangkok) prints `Plan: prepare set N inactive; the active set stays M until the owner approves (docs/runbooks/set-rollover.md).`
2. The same run refreshes set M's static data as usual, then `pnpm sync:static --set N --prepare` writes set N's row, traits and champions inactive and adds only the items not stored yet, inactive. Nothing set M uses is changed and the site is not revalidated.
3. `sync:meta --set N --seed`, `sync:bis --set N` and `sync:openers --set N` write `data/curated/N/`. The seed stores set N's tier lists as not current and set N's comps, except a comp whose slug set M also uses (it prints a note and waits for the switch). `sync:meta` also adds patch N.1 to `data/curated/patch-releases.json` (T045). The build runs and the files are committed to `main`.
4. An issue labelled `set-rollover`, titled `Set N is prepared: approve to make it active`, lists each step's outcome. Later daily runs comment on the same issue.
5. The site keeps serving set M. While MetaTFT reports set N, set M's tier lists, comps, BIS and openers no longer change: MetaTFT's ranked data is for set N only. Set M's static data still refreshes.

If a step failed, the issue says `Set N is not fully prepared yet; the next daily run tries again.` and the `sync-failure` issue names the failed step with its last log lines. Nothing to do unless it fails for several days: then send the issue to the team.

## Before you approve (read-only)

- The newest comment on the `set-rollover` issue says `Set N looks prepared.`
- `main` has `data/curated/N/` with `champion-tiers.yaml`, `item-tiers.yaml`, `champion-bis.yaml`, `openers.yaml`, `augment-tiers.yaml` and a `comps/` folder.
- Recommended: the brief `data/curated/N/meta-notes.yaml` exists (the team writes it). Without it `/` shows no brief after the switch; nothing breaks.
- Pick a time outside 02:30 to 03:45 UTC (09:30 to 10:45 Bangkok), when the daily run starts.

Optional local checks (they read the live database and write nothing):

```powershell
Set-Location -LiteralPath 'C:\Users\MRmar\DeskBox\Folder\Mid years projects\TFT-CompStat'
pnpm sync:plan
pnpm sync:static --set N --dry-run --allow-set-rollover
```

Expect `Plan: prepare set N inactive; ...`, then from the second command the set N summary, the TFT Academy cross-check result and `Dry run: would roll the active set M over to N.` with exit code 0.

## Approve (owner, one run)

GitHub, Actions, "Sync static, meta, BIS, and openers", Run workflow, branch `main`, `activate_set` = N, Run workflow.

Expect in the log, in order:

1. Plan the run: `Plan: activate set N (owner approval), replacing the active set M.`
2. Sync static game data and Prepare: skipped.
3. Activate the approved set: the set N summary, the cross-check, `Rolling the active set over from M to N (--allow-set-rollover).`, `Wrote set N; K items from earlier pools marked inactive.`, `Revalidated "static" on` the site address.
4. Sync tier lists and comps, then seed (`--set N`): the seed prints one line for each set M tier list ending `so it is seeded as not current.`, then `Seeded` with the counts. Comps of set M that share a slug with set N are now the ones held back.
5. BIS, openers, Check for changes, Build, Commit.
6. Summarize the sync steps: `All sync steps passed.` The `set-rollover` issue closes with `Set N is now the active set:` and the run address.

The approval is refused, with nothing synced, when `activate_set` is not a number, is not newer than the active set, differs from MetaTFT's feed set, MetaTFT cannot be read, or set N is not prepared (no static rows or no `data/curated/N/`). It is also refused on any branch other than `main`. A refused run is red and files a `sync-failure` issue with the reason.

## If the approval run fails

- Failed at Activate before `Wrote set N`: nothing changed. Run the same approval again (every write is an idempotent upsert). If TFT Academy was down, wait until it is back: the flip needs the cross-check.
- Failed at Activate after `Wrote set N` (for example the revalidation): set N is already active. Do not run the approval again (it is refused as not newer). The next daily run refreshes set N; or start Run workflow with `activate_set` empty.
- Activate passed but meta, BIS or openers failed: set N is active, the run is red and the `set-rollover` issue stays open. The next daily run syncs set N again. Close the `set-rollover` issue by hand once a daily run is green.

## After the switch

- Check `/comps`, `/tiers`, `/bis` and the planner show set N.
- Riot matches: run `pnpm riot:purge --dry-run`, then `pnpm riot:purge`, once (README, Riot section).
- If MetaTFT wrote set N's static data and CommunityDragon lists set N later, the daily run prints a line starting `CommunityDragon` and containing `now lists set N, which MetaTFT wrote`. It loads both and switches to CommunityDragon only when CommunityDragon has every champion and trait MetaTFT lists (`Switching set N back to CommunityDragon`); otherwise it prints `Staying on MetaTFT for set N` with the missing names. Send that line to the team. Preview it read-only with `pnpm sync:static --dry-run`.
- `data/curated/M/` stays in the repo. Removing an old set's files and rows is a separate task (T043 did it for Set 18).

## Going back to set M

Not automatic and not tested. Ask the team for a strict task; do not run `pnpm sync:static --set M --allow-set-rollover` on your own.

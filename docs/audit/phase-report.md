# Phase report

## Phase
Phase 9: patch-as-data (branch `phase-009-patch-as-data`, cut from `main` at `fe23a5d` on 2026-12-18).
Goal: a new patch or set label needs no code edit. Today every patch needs a hand-added `PATCH_RELEASES` row (`src/lib/sync/patches.ts`) or `patch-consistency.test.ts` turns CI red (as at 19.2), and set display names come from the hand-kept `SET_NAMES` (`src/lib/static/cdragon.ts:131`). This is T045 of the T044 spec split (D6 A). Next patch (19.3) is expected in about two weeks.
Models: `TFT Lead` claude-opus-5-5, `TFT Builder` claude-sonnet-5-5, `TFT Reviewer` claude-sonnet-5-5, `TFT Strict Reviewer` claude-opus-5-5 (from `workflow/orchestrator/runtimes.md`).

## Tasks
- T045 (owner "phase 9: patch-as-data พร้อม task next: T045", 2026-12-18): patch labels and set name as data; Lead order: strict, pause after spec.

| Task | Sha | Reviewer | Rounds | Result |
|---|---|---|---|---|
| T045 | `9fccf0c` | TFT Strict Reviewer | 1 | APPROVED, 0 blocking |

## Owner questions
- 2026-12-18, T045 stop 2a (spec `workflow/stages/01_spec/output/task-T045-spec.md`, section 8): D1 release-date source (A daily game counts, stop with the exact hand row when undatable / B first-seen day / C A falling back to first-seen); D2 patch-consistency checks (A keep all three / B drop checks 2 and 3); D3 Set 17 and 18 rows (A keep until the live Set 18 delete / B drop now); D4 Backlog row 42 BIS and augment files (A leave out / B fold in); D5 set name on a MetaTFT lookup outage (A CommunityDragon name / B stored name); D6 split (A one task / B T045a and T045b). Spec recommends A for all. Answered 2026-12-19: owner `go` (all A).

## Decisions
- 2026-12-18, Lead default: T045 ordered as (strict) (pause after spec), as the Lead proposed on 2026-12-18 and the owner accepted with the phase order, because it touches the daily sync path (`scripts/lib/meta-feed.ts` is on the pause list) and needs an owner decision on the release-date source.
- 2026-12-19, owner `go` on the T045 spec: D1 A (release date from MetaTFT daily game counts; stop and print the hand row when undatable, never guess), D2 A (keep all three patch-consistency checks), D3 A (keep the Set 17 and 18 release rows until the live Set 18 delete; Backlog line 41 reworded), D4 A (Backlog line 42 left out), D5 A (CommunityDragon name on a MetaTFT lookup outage), D6 A (one task).

## Unsure or unverified
- T045 release-date source: the spec probe read 19.2 as 2026-12-15 from MetaTFT `unit_detail` daily counts (matches the hand date); the day 1 = UTC date of `updated` rule is checked on 19.2 only, so the first job-added row (19.3) is unproven (follow-up row in the spec).
- T045 job-written row: the real write path (a non-dry-run `sync:meta` adding a row and the workflow committing it) is not run; first live proof at patch 19.3 (ledger follow-up row).

## Follow-ups
- First daily run after CommunityDragon lists Set 19: read the log for `Switching set 19 back to CommunityDragon` or `Staying on MetaTFT for set 19`, and holder-rule lines other than `DA_RnB19` (phase 8, D2 A).
- T045 review (Backlog row added): extract and test `planPatchRelease` with an injected `fetchDailyGames` (known label makes no request, empty feed throws, new label gives the row, out-of-order date throws before a write); until then the patch 19.3 ledger row is the only live proof.
- T045 review nit (Backlog row added): `context/architecture.md:392` still lists the 17.1, 18.1 and 18.2 dates by hand; reword when that section is next touched.
- First daily sync with T045 code (2026-12-19, not run as of 06:40 UTC): read the log read-only; expect `Set 19, patch 19.2` with no `New patch` line and no change to `data/curated/patch-releases.json`.
- Patch 19.3 (about two weeks): check the row the daily `sync:meta` adds against Riot's release date (Backlog row), and expect `patch-consistency.test.ts` red until the 19.3 brief is written.
- T045 review rule candidate: when a spec is assembled from files, check every closing code fence starts its own line before the STATUS line.

## Gates
- 2026-12-18, phase 9 cut: `main` and `origin/main` both `fe23a5d`, clean tree; branch pushed.
- 2026-12-18, T045 spec (Strict Reviewer, scratch copy of `fe23a5d`): red 16 failed / 64 passed, green 80/80, full check 711/711 in 61 files, typecheck, lint and knip clean; release-date probe `19.2 2026-12-15`. Pause-list hits: `scripts/sync-meta.ts`, `scripts/sync-static.ts`, `scripts/lib/meta-feed.ts`. New production touch: the daily job writes `data/curated/patch-releases.json` unattended on patch day; no workflow change, no `is_active` flip.
- 2026-12-18 daily sync on `main` (run 50261933850, 09:00 UTC, success, bot commit `0563926`), log read read-only on 2026-12-19: `Reading set 19 from MetaTFT: CommunityDragon 16.24 lists sets up to 18.`, TFT Academy cross-check 0 mismatches, `Set 19, patch 19.2`, and `Unpublished comps whose file was removed:` with all 29 Set 18 slugs. Phase 7 and phase 8 follow-ups closed. Holder warning still `DA_RnB19` only.
- 2026-12-19, T045 build (Builder, report `workflow/stages/02_build/output/task-T045-build.md`): red 16 failed / 64 passed, green 80/80, full check 711/711 in 61 files, tsc, eslint and knip clean, build 39/39, dry runs `sync:meta` Set 19 patch 19.2 with no `New patch` line and `sync:static` `Set 19 · Set 19 (TFTSet19)` 0 mismatches, date probe `19.2 2026-12-15`, grep and em dash checks clean; 15 changed files plus 2 new. Sent to the Strict Reviewer.
- 2026-12-19, T045 strict review APPROVED, 0 blocking (`workflow/stages/03_review/output/task-T045-review.md`): reran red 16/64, green 80/80, full check 711/711 twice, build 39/39, both dry runs write nothing, probe 19.2 still 2026-12-15; a non-patch day makes no extra request and writes nothing; `meta-feed.ts` and `rederive.ts` stay LF.
- 2026-12-19, T045 committed on `phase-009-patch-as-data` as `9fccf0c` (19 files, not pushed).
- 2026-12-19, release: branch pushed, PR #11 opened (https://github.com/CharintornNillapat/tft-compstat/pull/11); checks `check` pass (51s), Vercel pass, Vercel Preview Comments pass; MERGEABLE CLEAN. `origin/main` moved to the bot data commit `0563926` (only `data/curated/19/` files), no overlap with T045.
- 2026-12-19, merged: PR #11 merged 06:35 UTC as merge commit `2260907` (parents `0563926` and `9fccf0c`); main CI run 50455140614 success; Vercel production success. Live read-only checks: `/` 200 "Set 19 · Patch 19.2" and "Patch 19.2 brief", 0 "Set 18"; `/comps` 25 comp links; `/bis` "62 champions · patch 19.2" (53 to 62 came from the 2026-12-18 bot sync `0563926`, not T045); `/comps/vanguard-ahri` "Comp not found".
- 2026-12-19, deploy record: ledger T045 Commit cell `9fccf0c`; two T045 review follow-up rows added to Backlog; no `<sha>` placeholders. Deploy record commit `790e059`.
- 2026-12-19, phase 9 closed: `main` and `origin/main` both `790e059`, clean tree; local branch `phase-009-patch-as-data` deleted (GitHub branch kept).

## Suggested next work
1. After the 2026-12-19 daily sync: read its log (first run with T045 code).
2. T046: prepare-then-approve set rollover (`--prepare`, `set-rollover` issue, `workflow_dispatch activate_set`), folding in Backlog row 24, a new `docs/runbooks/set-rollover.md` and the default set in `sync-bis.ts:156` and `sync-openers.ts:56`; strict, pause after spec. Uses T045's release file for the first patch of a new set.
3. Small: the `planPatchRelease` test (T045 follow-up), T036 `.gitattributes` line-ending check, stale Set 18 comments.
4. Not now: the live Set 18 row delete (irreversible; owner go, backup first).

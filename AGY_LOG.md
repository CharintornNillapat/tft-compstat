# Antigravity Task Log (AGY_LOG)

The handoff record for this project: what was done, what it touched, and what is still open. `context/roadmap.md` is the plan; this file is what actually happened. A cold `agy` session or agent should be able to resume from the newest entry alone.

## Conventions

Newest entry first. One entry per finished task, in this template — **every field is required**, and `Not done` says "nothing outstanding" rather than being dropped:

```markdown
## Task N — Title
* **AGY-Task:** N
* **Date:** YYYY-MM-DD
* **Roadmap:** context/roadmap.md Task N
* **Scope:** one line
* **Changes Delivered:** …
* **Gates:** check NNN/NNN · build NN/NN routes · knip 0 · route shapes unchanged
* **Not done:** … or "nothing outstanding"
* **Deployed:** yes / no
```

- **Repo-relative paths only** — `src/components/tier-row.tsx`, never `file:///C:/…`. Absolute paths are dead links for every other machine and on GitHub.
- **No `Commit:` field.** The work commit carries the trailer `AGY-Task: N` instead, so `git log --grep "^AGY-Task: N"` resolves it forever and a rebase can't stale it. This replaces the old habit of a second `docs(agy):` commit just to paste a SHA.
- **Tick the matching `context/roadmap.md` task in the same change**, so the log and the plan cannot drift.
- Entries before Task 29 predate this template and keep their original shape.

---

## Task T046: Comps never stall
* **AGY-Task:** T046
* **Date:** 2026-12-19
* **Roadmap:** none (owner request 2026-12-19, phase 010)
* **Scope:** a failed sync step no longer stops the others; a new set is prepared inactive by the daily job and approved once with `activate_set`
* **Changes Delivered:**
  1. **Daily plan (`src/lib/sync/daily-plan.ts`, `scripts/sync-plan.ts`, `scripts/lib/meta-feed.ts`):** `pnpm sync:plan` reads the active set, the stored champions, the `data/curated/<set>/` folders and MetaTFT's ranked feed set (`fetchFeedSet`) and picks `refresh`, `prepare` or `activate`; it refuses a ref other than `main`, a feed older than the active set, and an `activate_set` that is not newer, not the feed's set or not prepared. `syncSetFrom` makes `sync:bis` and `sync:openers` default to the active set, not the newest stored one.
  2. **Prepare (`src/lib/static/prepare.ts`, `scripts/sync-static.ts`, `src/lib/static/academy-check.ts`, `src/lib/static/sources.ts`):** `pnpm sync:static --set N --prepare` writes set N's row, traits and champions inactive and inserts only items not stored yet (inactive); it never updates a stored item, never clears another set's flag, never revalidates, and refuses `--allow-set-rollover` or a set not newer than the active one. An unreachable TFT Academy only warns while preparing. `loadChosen` moved to `src/lib/static/load-chosen.ts` with injected loaders and tests (Backlog line 44).
  3. **Seed (`src/lib/curated/validate.ts`, `scripts/seed-curated.ts`):** `compsToSeed` keeps the active set's comp when a prepared set reuses its slug, else the newer set's, and prints a note for the one held back.
  4. **Workflow (`.github/workflows/sync-meta.yml`, `src/lib/sync/run-report.ts`, `scripts/sync-report.ts`, `package.json`):** a plan step first; static, prepare, meta, BIS and openers run with `continue-on-error`; the build and the push stay hard stops; a summary step writes the issue texts with each failed step, its command and its last 20 log lines, secret values removed; a gate step fails the run after the commit; a green run closes the `sync-failure` issue; a prepare run opens or comments on one `set-rollover` issue; only the `activate` step passes `--allow-set-rollover`.
  5. **Tests:** new `daily-plan.test.ts` (13), `run-report.test.ts` (7), `prepare.test.ts` (6), `load-chosen.test.ts` (6), `scripts/lib/meta-feed.test.ts` (2); one added in `academy-check.test.ts`, one renamed and updated in `sources.test.ts`, three added in `validate.test.ts`, 13 added in `scripts/sync-meta-workflow.test.ts`.
  6. **Docs:** new `docs/runbooks/set-rollover.md` replaces `docs/runbooks/set-19-rollover.md` (Backlog line 45); `context/architecture.md` (rollover line, seed rule, daily workflow and failure alarm paragraphs); `README.md` (Daily automation).
  7. **Owner decisions (stop 2a):** D1 to D8 all A (Backlog line 24 stays todo).
* **Gates:** targeted Vitest red first (7 failed, 63 passed of 70; 5 files failed at import), then 119/119 in 9 files · check typegen, tsc, eslint and knip clean, test 762/762 in 66 files · build 39/39 pages · read-only runs: `sync:plan` `Plan: refresh set 19.`, `sync:static --dry-run` exit 0 (nothing written), `--set 19 --prepare` and `--prepare --allow-set-rollover` refused with the spec's messages, `--set 20 --prepare --dry-run` stopped at MetaTFT's 403 with nothing written, `sync:meta --dry-run` exit 0 · report check: the failed-step text names the step and command and shows the secret as `***`, no `set-rollover.md`.
* **Not done:** review, commit and merge (Lead and owner). The prepare and approval paths are unproven against a real new set (follow-up row in the ledger). Backlog line 24 (no tier list current for a few seconds during the live seed) stays todo. The work commit carries the `AGY-Task: T046` trailer.
* **Deployed:** no

## Task T045: Patch labels and set name as data
* **AGY-Task:** T045
* **Date:** 2026-12-19
* **Roadmap:** none (owner request 2026-12-18, phase 009)
* **Scope:** patch release dates in `data/curated/patch-releases.json`, added by `sync:meta` from MetaTFT's daily game counts; set name from MetaTFT's lookup; `SET_NAMES` removed
* **Changes Delivered:**
  1. **Release dates as data (`data/curated/patch-releases.json`, `src/lib/sync/patches.ts`):** `PATCH_RELEASES` is read from the new JSON file (one row per line, with a `source` of `hand` or `metatft`) and checked at import by `parsePatchReleases` (shape, label under its own set, real date, no duplicate, later than the row before). `formatPatchReleases` writes the file text; `releaseDateFromDailyGames` dates a patch from its first day with games and refuses to guess. `patchForMatch` and `unknownPatch` are unchanged.
  2. **MetaTFT daily counts (`scripts/lib/meta-feed.ts`, `scripts/sync-meta.ts`):** `fetchDailyGames` reads `unit_detail`; `planPatchRelease` adds the row for a patch the file lacks, with the dry-run and write lines. A known patch costs no request, and a run that stops writes no release row.
  3. **Set name (`src/lib/static/cdragon.ts`, `src/lib/static/metatft-static.ts`, `scripts/lib/meta-feed.ts`, `scripts/sync-static.ts`):** `SET_NAMES` removed; `setDisplayName(number, ...names)` takes the first real name, else `Set <number>`; both static paths use MetaTFT's `_metadata.setName`, and a lookup outage on the CommunityDragon path uses CommunityDragon's own name.
  4. **Tests:** new `src/lib/sync/patches.test.ts` (12 tests), one test rewritten, one changed and one added in `src/lib/static/cdragon.test.ts`, one added in `src/lib/static/metatft-static.test.ts`, wording in `src/lib/curated/patch-consistency.test.ts` (its three checks stay and read the data file).
  5. **Docs:** `scripts/rederive.ts` comment, `README.md` rederive line, `context/architecture.md` (set name line and section 6.4).
  6. **Owner decisions (stop 2a):** D1 to D6 all A.
* **Gates:** targeted Vitest red first (16 failed, 64 passed of 80), then 80/80 · check 711/711 in 61 files · knip 0 · build 39/39 pages · dry runs: `sync:meta` exit 0 (Set 19, patch 19.2, no new patch), `sync:static` exit 0 (`Set 19 · Set 19 (TFTSet19)`), nothing written · live date probe: `19.2 2026-12-15`, 19.1 refused (oldest day), 19.3 "no games yet".
* **Not done:** review, commit and merge (Lead and owner). T046 (prepare-then-approve rollover). The first row the job adds itself is unproven until patch 19.3 (follow-up row in the ledger). `src/lib/curated/header-meta.ts:40` still shows `Set <id>`, not the stored name. The work commit carries the `AGY-Task: T045` trailer.
* **Deployed:** no

## Task T044: Set-agnostic static source and daily refresh
* **AGY-Task:** T044
* **Date:** 2026-12-17
* **Roadmap:** none (owner request 2026-12-17, phase 008)
* **Scope:** no set number in the static source choice; daily run refreshes the active set; automatic checked switch-back; CommunityDragon outage fallback for a MetaTFT set; shared holder rule
* **Changes Delivered:**
  1. **Source choice (`src/lib/static/sources.ts`):** `METATFT_STATIC_SETS` and `augmentSource` removed. `chooseStaticSource` targets `--set N` or the active set and picks CommunityDragon when it lists the set, else MetaTFT; `storedStaticSource` reads which source wrote a set from the shape of `tft_sets.patch`; `switchBackGaps` names what CommunityDragon lacks.
  2. **Holder rule (`src/lib/static/trait-kinds.ts`, `src/lib/static/cdragon.ts`, `src/lib/static/metatft-static.ts`):** the T041 rule is one shared function and now runs on the CommunityDragon path too, with the same warning text.
  3. **Scripts (`scripts/sync-static.ts`, `scripts/sync-meta.ts`):** stored sets are read with their versions, a CommunityDragon outage falls back to MetaTFT only for a set MetaTFT wrote, a switch-back loads both sources and keeps CommunityDragon only with no gaps, and `sync:meta` picks the augment source from the stored version. The rollover guard is unchanged.
  4. **Tests:** `src/lib/static/sources.test.ts` rewritten, `src/lib/static/trait-kinds.test.ts` new, one new case in `src/lib/static/cdragon.test.ts`.
  5. **Docs:** `AGENTS.md` data-sources line, `context/architecture.md` (sources, set choice, holder rule, rollover alarm, augments, daily job) and `docs/runbooks/set-19-rollover.md` (P4 and Check).
  6. **Owner decisions (stop 2a):** D1 to D6 all A.
* **Gates:** targeted Vitest red first (12 failed, 28 passed of 40), then 43/43 (57/57 with `metatft-static.test.ts`) · check 697/697 in 60 files · knip 0 · build 39/39 pages · dry runs: `sync:static` exit 0 with 0 cross-check mismatches, `sync:static --set 18` refused (exit 1), `sync:meta` exit 0, nothing written.
* **Not done:** review, commit and merge (Lead and owner). T045 (patch labels and set name as data) and T046 (prepare-then-approve rollover). The `scripts/sync-static.ts` cross-check message of Backlog row 34 is untouched. The switch-back and the outage fallback have not run against live sources: CommunityDragon 16.24 still lists sets up to 18 and was reachable. The work commit carries the `AGY-Task: T044` trailer.
* **Deployed:** no

## Task T043: Cut Set 18 from the code and the site
* **AGY-Task:** T043
* **Date:** 2026-12-17
* **Roadmap:** none (team task T043, phase-007-set-18-removal; ledger Backlog rows getCompSlugs and brief tags)
* **Scope:** The site and the repo serve only the active set (Set 19): Set 18 comp pages are no longer built or shown, the `/` brief cannot take a name or icon from a retired set, and `data/curated/18/` is gone. No live database write.
* **Changes Delivered:**
  1. **Comps (`src/lib/curated/queries.ts`):** `loadComps` and `getCompSlugs` filter `set.is_active`, so a Set 18 slug renders "Comp not found" like any unknown slug. `getCompSlugs` also carries the `static` tag.
  2. **Names (`src/lib/static/names.ts`, `src/lib/static/lookup.ts`, `src/lib/curated/meta-brief.ts`):** new `getStaticNames().activeNames` (active set only, empty when no set is active), used by the brief. `names` stays the full book for older matches.
  3. **Tests:** 8 new cases in `src/lib/static/names.test.ts`, `src/lib/curated/meta-brief-scope.test.ts`, `src/lib/curated/queries.test.ts`.
  4. **Files and docs:** deleted the 35 tracked files under `data/curated/18/`; retired the Set 18 rollback in `docs/runbooks/set-19-rollover.md`; updated `context/architecture.md`.
  5. **Owner decisions (stop 2a):** D1 A soft 404 for Set 18 comp URLs (no redirect, no proxy); D2 A delete the whole folder and accept that the daily seed unpublishes the 29 Set 18 comps; D3 A docs-only rollback retirement; D4 A the CommunityDragon holder-rule row stays in the Backlog, re-pointed to the set-agnostic rollover task.
* **Gates:** targeted Vitest red first (7 failed, 1 passed of 8), then 8/8 · check 690/690 in 59 files · knip 0 · build 39/39 pages (was 68), 25 `/comps/[slug]` paths (was 54), no Set 18 slug, route shapes 1d / 1w · brief icons 37 before and 37 after.
* **Not done:** review, commit and merge (Lead and owner). Deleting the Set 18 rows from live Supabase is a separate owner-confirmed step (spec section 9). After the merge, the next daily `sync-meta.yml` run unpublishes the 29 Set 18 comps (rows kept). The comment at `data/curated/19/meta-notes.yaml:4` says names resolve across every set, which is stale for the brief now; the file is owner-approved text and was not edited. The work commit carries the `AGY-Task: T043` trailer.
* **Deployed:** no

## Task T042: Set 19 brief for patch 19.2 and the 19.2 release row
* **AGY-Task:** T042
* **Date:** 2026-12-16
* **Roadmap:** none (team task T042, phase-006-set-19-patch-19-2; ledger Backlog row "Patch 19.2 on `main`")
* **Scope:** The daily sync (bot commit `f4282a0`) moved the Set 19 tier lists, item tiers and openers to 19.2, while the brief said 19.1c and `PATCH_RELEASES` stopped at 19.1, so `patch-consistency.test.ts` failed. Write the 19.2 brief and add the 19.2 row so CI is green. The live header read "Patch 19.1c" as seen on 2026-12-16.
* **Changes Delivered:**
  1. **Brief (`data/curated/19/meta-notes.yaml`):** the owner-approved text for 19.2, from Riot's 19.2 patch notes.
  2. **Patch row (`src/lib/sync/patches.ts`):** `{ set: 19, patch: "19.2", released: "2026-12-15" }`, Riot's scheduled date (Pacific Time) and the UTC date of Riot's notes.
  3. **Tests (`src/lib/sync/derive.test.ts`, `src/lib/curated/meta-brief.test.ts`):** 1 new case for the 19.2 cut-over; the committed-brief case expects `19.2`.
  4. **Owner decisions (stop 2a):** D1 A release date 2026-12-15; D2 A brief text as drafted in the spec; D3 A no `pnpm rederive`; D4 A the `/bis` shrink is a ledger Backlog row, not part of this task.
* **Gates:** targeted Vitest red first (3 failed, 34 passed of 37), then 37/37 · check 682/682 · knip 0 · build 68/68 pages, 54 `/comps/[slug]` paths, route shapes 1d / 1w · prerendered HTML reads "Set 19 · Patch 19.2" and "Patch 19.2 brief", no "19.1c".
* **Not done:** review, commit and merge (Lead and owner); the live site changes only after the deploy. No `pnpm rederive` (D3 A): 19.2 games synced before the merge keep the label 19.1. `/bis` showing 11 champions on patch 19.1 is a Backlog row for a recheck after the next daily sync. The work commit carries the `AGY-Task: T042` trailer.
* **Deployed:** no

## Task T041: the daily sync stops on R&B's trait kind; store no kind for a contradicted unique type
* **AGY-Task:** T041
* **Date:** 2026-12-16
* **Roadmap:** none (team task T041, phase-005-sync-fix; ledger Backlog row for the 2026-12-16 daily sync failure)
* **Scope:** Scheduled `sync-meta.yml` run 49663120132 stopped on `DA_RnB19: kind unique on MetaTFT, origin on TFT Academy` (the Crownguard name line in the same log is only a note). MetaTFT's 19.2 lookup types R&B unique while Mel and Rell both carry it. Let the sync pass without storing that label.
* **Changes Delivered:**
  1. **Rule (`src/lib/static/metatft-static.ts`):** a trait MetaTFT types `unique` that two or more of the lookup's shop champions (cost 1 to 5) carry is stored with kind null, with one warning per trait. No TFT Academy value is stored and there is no per-trait or per-set list. Every other kind difference still stops the run.
  2. **Tests (`src/lib/static/metatft-static.test.ts`, `src/lib/static/academy-check.test.ts`):** 4 new cases: two carriers give null plus the warning and only a cross-check note; one carrier keeps `unique` and still mismatches a different TFT Academy kind.
  3. **Docs (`context/architecture.md`):** the rule in the MetaTFT static source section, and the stale `/augments` 30d / 1y sentence from the T034 review.
  4. **Owner decisions (stop 2a):** D1 A rule-based fix; D2 A fold in the T034 docs nit; D3 A error text stays a follow-up; D4 A after-merge steps are the owner's.
* **Gates:** targeted Vitest red first (2 failed, 25 passed of 27), then 27/27 · check 681/681 · knip 0 · build 68/68 pages, 54 `/comps/[slug]` paths, route shapes 1d / 1w · `sync-static.ts --dry-run` exit 0, 0 mismatches, nothing written.
* **Not done:** review, commit and merge (Lead and owner); after the merge, the owner's one run of `sync-meta.yml` on `main` and closing Issue #1. Until that run, live data is unchanged (Crownguard stays "Prismatic Crownguard"). The work commit carries the `AGY-Task: T041` trailer.
* **Deployed:** no

## Task T034: active-set patch label and the Set 19 brief for 19.1c
* **AGY-Task:** T034
* **Date:** 2026-12-16
* **Roadmap:** none (team task T034, phase-004-set-19-patch; row in docs/audit/task-ledger.md). context/roadmap.md Task 29's patch cross-check line is updated for the base patch.
* **Scope:** The header read "Set 19 · Patch 18.2" and `/` showed Set 18's brief, because the curated reader fell back to the newest set folder that had the file. Read only the active set's folder, add the Set 19 brief for 19.1c, and add 19.1 to `PATCH_RELEASES` so CI is green.
* **Changes Delivered:**
  1. **Reader (`src/lib/curated/curated-files.ts`):** `readNewestCuratedFile` is replaced by `readCuratedFile(setId, name)` and `readActiveCuratedFile(name)` (`tft_sets.is_active`). The brief, openers, BIS and augments all use it; a file the active set lacks hides its panel. `getAugmentTiers` is now `cacheTag("static")` + `cacheLife("days")`.
  2. **Brief (`data/curated/19/meta-notes.yaml`, new):** the owner-approved text for 19.1c, from Riot's December 8 balance update. `data/curated/18/meta-notes.yaml` is untouched.
  3. **Patch labels (`src/lib/sync/patches.ts`, `src/lib/curated/patch-consistency.test.ts`):** `{ set: 19, patch: "19.1", released: "2026-12-01" }`; the cross-check compares the base patch (one trailing letter stripped), so the brief's `19.1c` agrees with the feed's `19.1`.
  4. **Tests:** new `src/lib/curated/curated-files.test.ts` (5), one Set 19 case in `src/lib/sync/derive.test.ts`, one committed-brief case in `src/lib/curated/meta-brief.test.ts`.
  5. **Docs:** `context/architecture.md`, `context/roadmap.md`.
  6. **Owner decisions (stop 2a):** D1 A all four readers on the active set; D2 A brief says 19.1c; D3 B release date 2026-12-01; D4 A keep the Set 18 brief until T036; D5 A no `pnpm rederive`.
* **Gates:** targeted Vitest red first (9 failed, 32 passed of 41; then 3 failed of 3 in patch-consistency with the brief added), then 41/41 · check 677/677 · knip 0 · build 68/68 pages, 54 `/comps/[slug]` paths, route shapes 1d / 1w · prerendered HTML reads "Set 19 · Patch 19.1c" and "Patch 19.1c brief".
* **Not done:** review, commit and merge (Lead and owner); the live site changes only after the deploy. Stored match patch labels are not recomputed (D5 A). Set 18 comp pages and Set 18 files stay for T035/T036. The work commit carries the `AGY-Task: T034` trailer.
* **Deployed:** no

## Task T040: sync-meta.yml change check sees new files
* **AGY-Task:** T040
* **Date:** 2026-12-15
* **Roadmap:** none (team task T040, phase-003-set-19-publish; row in docs/audit/task-ledger.md)
* **Scope:** The daily job and runbook L2 decided whether to build and commit with `git diff --quiet -- data/curated`, which never lists new (untracked) files. On run 49535387233 every Set 19 file was new, so the step said "unchanged" and `data/curated/19/` never reached `main`. Make the check count new, modified and deleted files and print them.
* **Changes Delivered:**
  1. **Check (`.github/workflows/sync-meta.yml`):** "Check for changes" now runs `git status --porcelain --untracked-files=all -- data/curated`, prints `data/curated changed:` and the file list, and sets `changed=true` when it lists anything. The step id, the output name, the two `if:` lines, the build, the commit step (`git add data/curated` stays, it already stages new and deleted files) and the failure issue step are unchanged. The header comment names added files.
  2. **Test (`scripts/sync-meta-workflow.test.ts`, new):** 3 tests parse the workflow with `yaml` and pin the check command, the `diff` output gate on build and commit, and `git add data/curated`; 1 test runs plain `git` in a temp repo to pin that `git status` lists a new, a modified and a deleted file under the path while `git diff --quiet` misses the new one.
  3. **Docs:** `docs/runbooks/set-19-rollover.md` (L2 steps 4 to 6 and the Check bullet on CI), `context/architecture.md` (§10 daily workflow paragraph).
  4. **Owner decisions (stop 2a, 2026-12-15, option A for all):** D1 YAML and git tests plus a Git Bash run of the exact step; D2 keep `git add data/curated`; D3 the owner reruns L2 by hand on `main` after the merge.
* **Gates:** targeted Vitest red first (1 failed, 3 passed of 4: test 1 fails on `git diff --quiet`), then 4/4 · typecheck and lint pass · test 667/670, so `pnpm check` exits 1 on the 3 older `patch-consistency` failures (T034) · knip passes · build 68/68 pages · Git Bash run of the old and the new step text in a throwaway repo: a new file only gives `changed=false` (old) and `changed=true` with `?? data/curated/19/x.yaml` (new); clean tree, modified, deleted and outside-only trees agree with the spec.
* **Not done:** the owner's L2 rerun on `main` after the merge (or the next scheduled run) and the production checks in the spec (the log lists `?? data/curated/19/...`, the build runs, the bot commit adds the Set 19 files, `/augments` and `/bis` show Set 19). The workflow was not started and no sync script ran. Patch labels stay with T034. The work commit carries the `AGY-Task: T040` trailer.
* **Deployed:** no

## Task T039: sync:meta resolver, augment "+" names, current list follows the active set
* **AGY-Task:** T039
* **Date:** 2026-12-15
* **Roadmap:** none (team task T039, phase-002-set-19-only; row in docs/audit/task-ledger.md)
* **Scope:** Make runbook step L2 (`sync:meta --seed`) pass on Set 19: stop the feed resolver from turning `DA_Sona19` into `DA_Leona19`, accept a trailing `+` in augment api names, and stop two lists both saying `current: true` from refusing the seed.
* **Changes Delivered:**
  1. **Resolver (`src/lib/curated/meta-sync.ts`, `scripts/sync-meta.ts`):** the feed row resolver moved into `meta-sync.ts` as `resolveFeedRows` so Vitest can test it. A feed name is corrected only for a case or punctuation change, never onto a name the feed lists or another correction already used. No edit-distance or display-name guess. Unknown names are skipped with a note.
  2. **Augment names (`src/lib/curated/schemas.ts`, `src/lib/static/metatft-static.ts`):** augment api names follow `^[A-Za-z0-9_]+\+{0,3}$` (champions and items keep the old rule). Data Dragon icon file names are percent-encoded (`%2B`), because a raw `+` gets a 403.
  3. **Current list (`src/lib/curated/validate.ts`, `scripts/seed-curated.ts`, `scripts/lib/references.ts`):** `seed:curated` reads the active set (`tft_sets.is_active`). A `current: true` list in another set's folder is seeded as not current, with a printed note. With no active set the flags stay as written.
  4. **Docs:** `docs/runbooks/set-19-rollover.md` (what to expect in L2), `context/architecture.md`.
  5. **Owner decisions (stop 2a, 2026-12-15, option A for all):** D1 name correction rule; D2 augment-only api name rule; D3 active-set current rule; D4 rehearsal in a throwaway copy outside the repo.
* **Gates:** targeted Vitest red first (14 failed, 111 passed of 125), then 125/125 · typecheck and lint pass · test 663/666, so `pnpm check` exits 1 on the 3 older `patch-consistency` failures (T034) · knip passes · build 43/43 routes · `sync:meta --dry-run` and `sync:static --dry-run` as the spec says (no `DA_Sona19` resolve line, `DA_Sona19` skipped as unknown) · D4 rehearsal, all 4 steps exit 0 (`sync:meta` without `--seed` wrote into the copy only, `seed:curated`, `sync:bis`, `sync:openers` with `--dry-run`; the two Set 18 lists seeded as not current).
* **Not done:** the owner's live L2 rerun (`sync:meta --seed`) and a real BIS and openers run; no live write of any kind. Patch label numbers stay with T034. The work commit carries the `AGY-Task: T039` trailer.
* **Deployed:** no

## Task T038: Re-key the Riot account and keep only active-set matches
* **AGY-Task:** T038
* **Date:** 2026-12-15
* **Roadmap:** none (team task T038, phase-001-set-19-rollover; row in docs/audit/task-ledger.md)
* **Scope:** The new permanent Riot key belongs to another Riot app, so the stored puuid fails with "Unexpected status 400". Replace the tracked account with the new puuid, delete the old account's data, and store only matches of the active set.
* **Changes Delivered:**
  1. **Housekeeping (`src/lib/sync/housekeeping.ts`, new):** `getActiveSetNumber`, `planAccountReplacement`, `replaceAccount`, `planSetPurge`, `purgeOtherSets`. The foreign keys do not cascade, so the delete order is sync_state, rank_snapshots, player_matches, orphaned matches, then riot_accounts.
  2. **Sync and backfill filter (`src/lib/sync/sync-service.ts`, `scripts/riot-backfill.ts`):** a match is stored only when its set number equals the active set; others are counted as `skippedOtherSet`; a missing set number is never stored as set 0; no active set is an error. `getTrackedPuuid` throws when `riot_accounts` holds two rows.
  3. **Scripts:** `pnpm riot:setup --replace` (without it a real run refuses and writes nothing); new `pnpm riot:purge [--dry-run]` (`scripts/riot-purge.ts`, `package.json`).
  4. **Docs:** README, `docs/runbooks/set-19-rollover.md` (L3), `context/architecture.md`, `AGENTS.md` (riot:purge in the stop-and-ask list).
  5. **Owner decisions (stop 2a, 2026-12-15, option A for all):** D1 `--replace` guard; D2 skipped other-set matches are not recorded; D3 purge is a separate owner command; D4 the orphan sweep covers all orphans.
* **Gates:** targeted Vitest 38/38 (red first: 6 failures plus the missing housekeeping module) · typecheck, lint, knip pass · test 648/651, so `pnpm check` exits 1 on the 3 older `patch-consistency` failures (T034) · build 43/43 routes · no script was run
* **Not done:** no live run of any kind (L3 is the owner's); Set 19 match parsing not verified. The work commit carries the `AGY-Task: T038` trailer.
* **Deployed:** no

## Task T037: MetaTFT Static Source for Set 19
* **AGY-Task:** T037
* **Date:** 2026-12-15
* **Roadmap:** none (team task T037, phase-001-set-19-rollover; row in docs/audit/task-ledger.md)
* **Scope:** Let `sync:static` and the augment sync load Set 19 from MetaTFT while CommunityDragon does not list it, checked against TFT Academy, with Riot Data Dragon icons.
* **Changes Delivered:**
  1. **Source rule (`src/lib/static/sources.ts`, new):** only sets in `METATFT_STATIC_SETS` (19) may use MetaTFT. `--set N --source metatft` picks it explicitly; `--set` without `--source` still reads CommunityDragon; the daily run refreshes an active listed set from MetaTFT while CommunityDragon's newest set is older, and stops with an alarm once CommunityDragon lists it. No rollover happens without `--allow-set-rollover`.
  2. **Transforms (`src/lib/static/metatft-static.ts`, `academy-check.ts`, new; `scripts/lib/static-sources.ts`, new):** champions, traits, items and augments from MetaTFT with Data Dragon icons; a TFT Academy mismatch stops the run and nothing from TFT Academy is stored.
  3. **Wiring:** `scripts/sync-static.ts`, the augment step of `scripts/sync-meta.ts`, the Data Dragon image host in `next.config.ts`, the augment icon check in `src/lib/curated/schemas.ts`, the runbook, `AGENTS.md` and `context/architecture.md`.
  4. **Owner decisions (stop 2a, 2026-12-15, option A for all):** D1 allow-list of set numbers plus `--source`; D2 trait and augment text stays empty on this path; D3 Riot Data Dragon icons; D4 a TFT Academy mismatch fails the daily job too; D5 rollback is a runbook step (disable the workflow), no code; D6 the owner accepts the unknown reuse terms of MetaTFT, TFT Academy and Riot Data Dragon.
* **Gates:** targeted Vitest 65/65 (red first) · typecheck, lint, knip pass · test 628/631, so `pnpm check` exits 1 on the 3 older `patch-consistency` failures (T034) · build 43/43 routes · both dry runs as the spec expects
* **Not done:** no live run of any kind (L1, L2 and the rollover rehearsal are the owner's). The augment step of `sync:meta` was not run live.
* **Deployed:** no

## Task 32 — Remove Silent Slammable-Item Fallback
* **AGY-Task:** 32
* **Date:** 2026-09-17
* **Roadmap:** context/roadmap.md Task 32
* **Scope:** Align `deriveSlammableItems` with architecture §6.4 ("honest rather than wrong") by removing the hardcoded 4-item universal-slam fallback it used to pad a thin cluster's item list up to 2, and giving the opener card an honest state for what that now allows: a short or empty slam list.
* **Changes Delivered:**
  1. **`deriveSlammableItems` ([`src/lib/curated/openers-sync.ts`](src/lib/curated/openers-sync.ts), architecture §7.6):** removed the `["DA_SunfireCape", "DA_GuinsoosRageblade", "DA_WarmogsArmor", "DA_SteadfastHeart"]` fallback block. The function now returns exactly what it derived from member comps' completed-item carry builds, capped at `OPENER_ITEMS.max` (3), with no floor — 1 item or 0 is a valid result.
  2. **Schema ([`src/lib/curated/schemas.ts`](src/lib/curated/schemas.ts)):** `OPENER_ITEMS.min` changed `2` → `0`, so `openersFileSchema` accepts a sparse or empty `slammable_items` list instead of failing the build the next time a real cluster derives fewer than 2. Comments on `OPENER_ITEMS` and `slammable_items` updated to explain why the floor is gone.
  3. **Honest UI state ([`src/app/overview-openers.tsx`](src/app/overview-openers.tsx)):** the "Slam" row renders "Not enough build data yet" instead of a bare empty list when `opener.items.length === 0`, so a genuinely sparse board reads as sparse, not broken.
  4. **Tests:** [`src/lib/curated/openers-sync.test.ts`](src/lib/curated/openers-sync.test.ts) — replaced the fallback-padding test with two: empty carries → `[]`, one genuine item → `["DA_SunfireCape"]` (no padding to 2). [`src/lib/curated/openers.test.ts`](src/lib/curated/openers.test.ts) — updated the combined glance-limits test (the old lower-bound assertion no longer applies; replaced with an upper-bound one) and added a test asserting a 1-item and a 0-item `slammable_items` list both parse clean.
  5. **Docs:** [`context/architecture.md`](context/architecture.md) §7.6 and the `openers.yaml` example no longer describe the fallback as current behavior.
* **Gates:** check 596/596 (up from 594) · lint 0 · typecheck 0 · knip 0 · build 42/42 routes, all shapes and lifetimes unchanged
* **Not done:** No live rehearsal of the empty/sparse-item UI state — the committed `data/curated/18/openers.yaml` was generated by the old (padding) code and still has 2-3 items per opener, so this only takes visible effect once a future `pnpm sync:openers` run derives a genuinely thin cluster. `deriveTransitionSlugs`'s analogous backfill-to-minimum pattern for pivots was left untouched — out of scope for this task.
* **Deployed:** yes, 2026-12-15 via PR #2 (merge commit `b95a971`, Vercel Production success)

---

## Task 31 — Carry-Aware Matching, Sync-Failure Alarm & Housekeeping
* **AGY-Task:** 31
* **Date:** 2026-09-17
* **Roadmap:** context/roadmap.md Task 31
* **Scope:** Polish & pipeline hardening — weigh carries into the curated-match overlap so shared frontlines can't win a match away from the comp whose carry was actually built, add the `if: failure()` alarm Task 29 flagged as missing, and clean up two stale doc/DB references the audit named.
* **Changes Delivered:**
  1. **Carry-aware matching ([`src/lib/stats/curated-match.ts`](src/lib/stats/curated-match.ts), architecture §6.2 step 4, 5 new tests in [`src/lib/stats/curated-match.test.ts`](src/lib/stats/curated-match.test.ts)):**
     - **Gate:** a comp with a stated priority-1 carry (`comp_units.carry_priority`) is only a candidate when the board contains **that exact unit**, anywhere on the board — not necessarily the board's own *derived* carry (§6.2 step 2, most items/star/cost). A comp whose carries state no priority falls back to requiring **any** of them; a comp with no stated carry at all (a data gap the seed schema should prevent) skips the gate rather than becoming permanently unmatchable.
     - **Weighting:** among comps clearing both the threshold and the gate, a tie in the raw `overlap` breaks toward the comp whose matched units weigh more heavily toward its own carries — priority-1 highest, any other stated carry next, everything else 1. The weighting only ever decides a tie; `overlap` itself, what `MeCuratedComps`/`CuratedCompTag` show, is unchanged — still the plain share architecture §6.2 documents.
     - `getCuratedCompShapes()` ([`src/lib/curated/queries.ts`](src/lib/curated/queries.ts)) now joins `comp_units.is_carry`/`carry_priority` and returns a `carries` list per comp.
  2. **Sync-failure alarm ([`.github/workflows/sync-meta.yml`](.github/workflows/sync-meta.yml)):** a final `if: failure()` step, which fires on a failure anywhere earlier in the job (a broken API shape, the rollover guard, the build gate, even the push), opens a GitHub issue labelled `sync-failure` — or comments on one already open under that label, so a multi-day outage gets one issue, not one a day. Needs `issues: write`, added to the workflow's `permissions:` alongside `contents: write`.
  3. **Housekeeping:**
     - New migration [`supabase/migrations/20260917120000_shop_unit_comment.sql`](supabase/migrations/20260917120000_shop_unit_comment.sql) corrects `champions.is_shop_unit`'s database comment, which still described the pre-Task-12 Data Dragon rule (architecture §4.8 already documented the staleness; this closes it).
     - [`CLAUDE.md`](CLAUDE.md)'s "Domain docs" bullet no longer asserts a `CONTEXT.md`/`docs/adr/` this repo doesn't have; it now says so and points at `docs/agents/domain.md`'s own "proceed silently" rule for if they're ever added. `AGENTS.md` never referenced these paths, so it needed no change.
* **Gates:** check 594/594 across 50 test files (up from 589/50) · lint 0 · types 0 · knip 0 · build 42/42 routes with the fetch cache cleared · route shapes unchanged (`/me` still Partial Prerender, 1d / 1w).
* **Verified against real synced matches, the same 18-game account Task 30 measured:**
  - **Total match rate held exactly at 13 of 18**, but two comps' attributions corrected. `Sprykin Teemo` (priority-1 carry Alistar) lost the 2 games it had matched to `Sprykin Veigar` (priority-1 carry Veigar) — same 2 games, same 2.50 average, only the label changed: those boards' priority-1 carry was Veigar, and neither had Alistar. `Riftbeast Malphite` (priority-1 carry Malphite) dropped from 4 games (6.25 avg) to 3 (6.00 avg) — the removed game placed 7th and had no Malphite on its board (25 − 18 = 7 checks out against the averages).
  - **The originally-cited Vanguard Kha'Zix 71% match still stands, and correctly so.** Inspecting that specific board directly — the case the gate was written for — showed Kha'Zix genuinely present on it, just less itemized that game than Hecarim, the board's *derived* carry. That is a real, if imperfect, execution of the comp, not the false-positive class the gate targets, and it is a better outcome than the alternative design (gating on the *derived* carry) would have given: this board would have wrongly lost its match.
  - **Migration written but not applied.** `pnpm exec supabase db push --dry-run --linked` confirmed it as the only pending migration against the linked project (no drift otherwise), but the actual `db push` was refused by auto mode's classifier as a shared-resource write needing explicit confirmation. Left for you to run.
* **Not done:**
  - **The migration above is unapplied** — run `pnpm db:push` (or `pnpm exec supabase db push --linked`) once reviewed; `--dry-run --linked` first if you want to see it listed without pushing.
  - **The carry gate's fallback paths** (no priority-1 carry stated; no carry stated at all) are unit-tested but have no live rehearsal against a real curated comp in that shape — every comp in `data/curated/18/comps/` currently states a priority-1 carry.
  - `docs/agents/domain.md` itself was left untouched — it already handles `CONTEXT.md`/`docs/adr/` not existing; only the `CLAUDE.md` bullet asserting they do needed the fix.
  - Still open from earlier tasks: no live rehearsal or unit test for the set rollover guard's throw path; the 60% match threshold is a constant, not a control; `is_shop_unit`'s readers (`shopUnits`) remain unused by anything that ever sets the column false — correcting the comment doesn't change that a future set needs a real source for it.
* **Deployed:** yes — 2026-09-17, commit `124c174` (trailer `AGY-Task: 31`), live on https://tft-compstat.vercel.app.
  - **CI** (`ci.yml`) green on `124c174` in 69s ([35158378725](https://github.com/CharintornNillapat/tft-compstat/actions/runs/35158378725)) — typecheck, lint, test and build on a clean runner with no fetch cache.
  - **Vercel** production serves the new matching logic, not just the new code: `/me` shows `Riftbeast Malphite` at 3 games / 6.00 avg and `Sprykin Veigar` (not `Sprykin Teemo`) at 2 games / 2.50 avg — the exact carry-gate reattribution measured locally. All eight routes 200 in 0.68–1.46s from Thailand.
  - **Migration** `20260917120000_shop_unit_comment.sql` applied by you via `pnpm exec supabase db push --linked` before this push.

---

## Task 30 — Curated Comp Matching & `/me` at Phone Width
* **AGY-Task:** 30
* **Date:** 2026-09-16
* **Roadmap:** context/roadmap.md Task 30
* **Scope:** Milestone B — build architecture §6.2 step 4 (match played boards against the curated comps and report the record on each), make `/me` comfortable at 400px, and confirm the revalidation secrets Task 29 found empty are now wired.
* **Changes Delivered:**
  1. **Curated comp matching ([`src/lib/stats/curated-match.ts`](src/lib/stats/curated-match.ts), pure, 12 tests in [`src/lib/stats/curated-match.test.ts`](src/lib/stats/curated-match.test.ts)):**
     - A board matches a curated comp when it fielded **≥60% of that comp's board units**. `early_units` and `flex_units` are excluded deliberately — early units are a stage-2 holder the comp expects you to sell and flex units are alternatives, so counting either would make "you played this comp" easier to claim the *less* of it you actually built.
     - The share is of the comp's core, **not** of the board, so padding a board can never dilute a match. Matching is set-scoped. An equal overlap goes to the comp with **more** core units, otherwise a 4-unit comp would win every board that happened to contain it.
     - Unlike `comp-signature.ts` this is **unversioned**: nothing it produces is stored, so the threshold can move without a `derived_version` bump or a re-derive.
  2. **The data path ([`src/lib/curated/queries.ts`](src/lib/curated/queries.ts), [`src/lib/stats/queries.ts`](src/lib/stats/queries.ts)):** `getCuratedCompShapes()` returns slug, name, tier, set and board names only — four fields and ~10 api names a comp — cached under the `comps` tag. Deliberately not `getComps()`, whose icons, items, traits, stats and guides must not cross to the browser. `getDashboardData()` awaits it alongside its live reads; the matching itself runs in the browser on every filter change, like the rest of `src/lib/stats`.
  3. **Two new pieces of UI ([`src/components/me-curated-comps.tsx`](src/components/me-curated-comps.tsx)):** `MeCuratedComps`, the per-comp record (games, average placement, top 4) with a tier badge, a link to each guide and a footer counting matched games; and `CuratedCompTag`, which marks a history row with the comp it came closest to. The tag **prints the share whenever it is under 100%**, so a 71% match reads as the guess it is rather than as a stated fact (architecture §6.4).
     - Kept as a second table beside `MeFavoriteComps` rather than a column on it: that one groups by `comp_key` — *what the board was* — while this groups by *what it was going for*. One game is usually both.
  4. **`/me` at 400px:**
     - [`src/components/me-match-history.tsx`](src/components/me-match-history.tsx): a row keeps placement, carry and comp name on one line and folds the trailing metadata (trait hexes, level, queue, time) onto a second line under the name below `sm`. It was one `flex-wrap` row of seven items, which at 400px broke in the middle and put the traits under the placement pill. Desktop is unchanged — still one dense line.
     - [`src/components/me-favorite-comps.tsx`](src/components/me-favorite-comps.tsx) and the new table are both `table-fixed` with the three numeric columns pinned narrow and the label truncating. **This removed the favorite-comps table's `min-w-[20rem]` horizontal scroller**, the one part of the site a phone had to scroll sideways; the figures are 2-4 characters, so there was nothing to scroll to.
     - [`src/app/me/me-header.tsx`](src/app/me/me-header.tsx): LP and its delta are one `whitespace-nowrap` group (a bare wrap put "+18" alone on a line, a number with nothing to attach it to), the delta carries an `aria-label`, the Riot ID truncates instead of pushing the status off screen, and panels drop to `p-2.5` under `sm`. [`src/components/refresh-button.tsx`](src/components/refresh-button.tsx) grows to `py-1.5` on a phone, where it is a thumb target rather than a pointer one.
  5. **Docs:** architecture §6.2 gained a "Step 4, as built" block, §6.3 the `CuratedCompStat` contract and the two-tables reasoning, §9 a `/me` at phone width block and the component map entry; [`context/roadmap.md`](context/roadmap.md) ticks the Phase 5 line that left this "deliberately out of scope" and records Task 30.
* **Gates:** check 589/589 across 50 test files (up from 577/49) · lint 0 · types 0 · knip 0 · build 42/42 routes with the fetch cache cleared · route shapes unchanged (`/me` still Partial Prerender, 1d / 1w).
* **Verified against real data (`next start`, 18 ranked Set 18 games):**
  - **13 of 18 games matched a curated comp.** Riftbeast Malphite 4 games / 6.25 avg / 25% top 4; Draven Fast 9 2 / 1.00 / 100%; Elderwood Kayle 2 / 2.00 / 100%; Sprykin Teemo 2 / 2.50 / 100%; then three single games. The first row is a real finding about the account's play, which is the whole point of the feature.
  - **Layout, headless Edge at 400px and 960px:** neither width scrolls horizontally (`scrollWidth === clientWidth`), and nothing crosses the viewport edge at 960px. The only remaining `scrollWidth > clientWidth` elements are `truncate` spans doing their job, the pre-existing 3px sparkline wrapper and the nav strip's own scroller.
  - **Revalidation secrets (item 3, and Task 29's open finding):** **wired and proven.** Production returns 401 for a wrong secret and `{"revalidated":["static"]}` for the real one. The `sync-meta.yml` runs since the secrets were set — [35106510756](https://github.com/CharintornNillapat/tft-compstat/actions/runs/35106510756) and [35108479646](https://github.com/CharintornNillapat/tft-compstat/actions/runs/35108479646), both green — log `Revalidated "static"` and `Revalidated "tiers, comps"` with no skip warning, where Task 29's run logged the warning twice.
* **Not done:**
  - **Matching is carry-blind.** A Hecarim board matched *Vanguard Kha'Zix* at 71% because it shared 5 of that comp's 7 units. That is the documented cost of the pure unit-overlap rule architecture §6.2 specifies, and the printed share is what keeps it honest; making the comp's carry count would be a change to that contract rather than a bug fix, so it was not made unasked.
  - **No test covers `getCuratedCompShapes()` itself** — it is a Supabase read of the same shape as its neighbours in that file, and the suite has no database.
  - **The 60% threshold is a constant, not a control.** A player cannot ask "what if I count 50%?" without an edit.
  - Still open from Task 29: no `if: failure()` notification on `sync-meta.yml`; the set rollover guard's throw path has no live rehearsal or unit test; `is_shop_unit` is dead (architecture §4.8); `CONTEXT.md` and `docs/adr/` named by `CLAUDE.md` do not exist.
  - Nothing else outstanding.
* **Rebased onto `origin/main` (2026-09-17)** over three `chore(auto)` sync commits — the manual run above plus the scheduled 03:00 UTC one — with no conflicts. Gates re-run on the rebased tree: check 589/589, knip 0, build 42/42 with the fetch cache cleared, route shapes unchanged. Those syncs also re-seeded the curated comps, so the figures above were **re-measured against the new boards and are unchanged**: still 13 of 18, same seven comps, same averages.
* **Deployed:** yes — 2026-09-17, commit `51008e7` (trailer `AGY-Task: 30`), live on https://tft-compstat.vercel.app.
  - **CI** (`ci.yml`) green on `51008e7` in 68s ([35152727303](https://github.com/CharintornNillapat/tft-compstat/actions/runs/35152727303)) — typecheck, lint, test and build on a clean runner with no fetch cache.
  - **Vercel** production serves the new code: `/me` returns the curated table (13 of 18 games matched, the same seven comps measured locally) and 13 `CuratedCompTag`s on the history rows. All eight routes 200 in 0.67–1.56s from Thailand.

---

## Task 29 — Pipeline Hardening & AGY Conventions
* **AGY-Task:** 29
* **Date:** 2026-09-16
* **Roadmap:** context/roadmap.md Task 29
* **Scope:** Close the pipeline-reliability and DX gaps from the 2026-09-16 audit — automate static sync, stop the site printing patch labels it cannot back up, make data staleness visible, and pin the AGY workflow down in the repo.
* **Changes Delivered:**
  1. **Static sync in the daily workflow ([`.github/workflows/sync-meta.yml`](.github/workflows/sync-meta.yml)):**
     - `pnpm sync:static` now runs **before** `sync:meta`. Every step after it validates `api_name`s against the champions/traits/items tables, so a patch that added a unit or an item previously had it skipped as an unknown name and silently dropped from the tier lists and `/bis` until someone ran the sync by hand — a failure mode [`README.md`](README.md) already described and nothing enforced.
     - Workflow renamed to "Sync static, meta, BIS, and openers".
  2. **Set rollover guard ([`scripts/sync-static.ts`](scripts/sync-static.ts)):**
     - New `--allow-set-rollover` flag. The script reads `tft_sets.is_active` before writing and throws when the live game data names a different set, printing both and what to run. A dry run reports the rollover instead of throwing.
     - The workflow deliberately does **not** pass the flag: a new set has no `data/curated/<setId>/` folder, so flipping `is_active` unattended would leave `/comps`, `/tiers` and `/bis` prerendering an empty site. The refusal is the alarm.
  3. **No literal patch fallbacks (architecture §6.4):**
     - [`src/lib/curated/header-meta.ts`](src/lib/curated/header-meta.ts) rewritten: dropped `?? "Set 18"`, `?? "Patch 18.2"` and the `try`/`catch` that swallowed real read failures. Every `HeaderMetaData` field is nullable and comes from real data — set from `tft_sets.is_active`, patch from the brief then the seeded tier list. [`src/components/header-meta-pill.tsx`](src/components/header-meta-pill.tsx) renders nothing when there is neither.
     - [`scripts/sync-openers.ts`](scripts/sync-openers.ts) dropped `?? "18.2"` and now throws naming the two syncs to run instead.
  4. **Visible data staleness:**
     - `getCuratedFreshness()` ([`src/lib/curated/queries.ts`](src/lib/curated/queries.ts)): a one-row read of `tier_lists.updated_at`, tagged `tiers`, rather than pulling `getChampionTierList()` and its joins onto every route.
     - [`src/components/meta-freshness.ts`](src/components/meta-freshness.ts) (pure, 6 tests in [`src/components/meta-freshness.test.ts`](src/components/meta-freshness.test.ts)) and the client island [`src/components/meta-freshness-dot.tsx`](src/components/meta-freshness-dot.tsx). The age is computed in the browser because the pill prerenders into the static shell — a server-rendered "2h ago" would freeze at build time. Grey/unknown before hydration and with nothing seeded, green and pulsing under 24h, amber and still beyond it with a visible `3d old` label so colour is not the only channel. Re-checks each minute.
     - New `--color-stale` token in [`src/app/globals.css`](src/app/globals.css).
  5. **Patch cross-check test ([`src/lib/curated/patch-consistency.test.ts`](src/lib/curated/patch-consistency.test.ts)):** asserts every curated file of the newest set folder names the same patch, and that `PATCH_RELEASES`' newest entry for that set matches it. Catches the three-way divergence between the MetaTFT feed, the hand-written `meta-notes.yaml` and [`src/lib/sync/patches.ts`](src/lib/sync/patches.ts) that used to go silent on patch day.
  6. **`knip` in the standard gate:** added as a devDependency with a `knip` script, and `check` is now `typecheck && lint && test && knip` ([`package.json`](package.json)) instead of an ad-hoc `pnpm dlx knip` that got logged inconsistently.
  7. **AGY conventions in the repo:** [`CLAUDE.md`](CLAUDE.md) gained a "Session log" section and [`AGENTS.md`](AGENTS.md) a conventions block — `AGY_LOG.md` is the session log, entries use the template now at the top of this file, paths are repo-relative, and the work commit carries an `AGY-Task: <N>` trailer so no second commit is needed to record a SHA. All 31 machine-local `file:///C:/…` links in this file were converted to repo-relative.
* **Gates:** check 577/577 across 49 test files (up from 568/47) · lint 0 · types 0 · knip 0 · build 42/42 routes with the fetch cache cleared · route shapes unchanged (`/` and `/comps/[slug]` Partial Prerender; `/bis`, `/augments`, `/comps`, `/planner`, both tier lists Static).
* **Cloud verification (2026-09-16, after deploy):**
  - **CI** (`ci.yml`) green on `8114787` in 53s — `pnpm check` including `knip` and the two new test files, then `pnpm build` on a clean runner with no fetch cache.
  - **Vercel** production deploy `dpl_7PkBXfaCbeGkdXYukxrZw1mJcPqA` READY. Live HTML confirms the fix: the prerendered header ships `bg-faint` and "Meta data freshness unknown", **not** a green pulse, with the real age filled in on hydration. Pill reads "Set 18 · Patch 18.2" from real data.
  - **`sync-meta.yml` manual run** ([35103651723](https://github.com/CharintornNillapat/tft-compstat/actions/runs/35103651723)) green in 1m10s, all 12 steps. The new **Sync static game data** step wrote set 18 — 36 traits (origin 14 · class 12 · unique 10), 74 champions, 771 items, abilities 65 of 74 — matching architecture §4.8 exactly, with only the nine known Lux-form warnings. The rollover guard took its no-op path (active set 18 == live data set 18). The run then built and pushed `73ec1fa`, 28 files under `data/curated/`.
  - **The patch cross-check was exercised against real sync output**, not just the committed snapshot: after pulling `73ec1fa`, `patch-consistency.test.ts` is 3/3 green and all four curated files still read `18.2`.
* **Not done:**
  - **`SITE_URL` and `REVALIDATE_SECRET` are empty in the workflow environment** — found in this run's logs, which printed `SITE_URL:` blank and the skip warning twice ("the site's `static` cache was not revalidated"). Architecture §10 lists both as required repository secrets. The daily sync therefore never revalidates the live cache; it only refreshes because the auto-commit redeploys Vercel and `cacheLife("days")` expires. Pre-existing, unrelated to this task, and worth fixing — set the two repo secrets.
  - **The rollover guard's throw path has no live rehearsal.** This run proved the no-op path only; the throw needs real game data naming a new set. It has no unit test either — it is a script-level branch the suite does not reach.
  - **No failure notification.** `sync-meta.yml` still has no `if: failure()` step, so a failed daily run is only visible in the Actions tab. Flagged in the audit, not in this scope.
  - **`/augments` builds at 1d / 1w, not the 30d / 1y architecture §8 claimed.** Measured to be a Task 27 regression, not this one: `HeaderMetaPill` is in the root layout and its `cacheLife("days")` floors every route. Confirmed by rebuilding with the pill removed, which returned `/augments` to 30d / 1y. Kept deliberately and §8 corrected.
  - Still open from the audit: `is_shop_unit` is dead (architecture §4.8), and the `CONTEXT.md` / `docs/adr/` that `CLAUDE.md` names do not exist.
* **Deployed:** yes — 2026-09-16, commit `8114787` (trailer `AGY-Task: 29`), live on https://tft-compstat.vercel.app.

---

## Task 28 — Visual Polish, Arena HexBoard & Interactive Ergonomics (Phases B & C)
* **Commit:** `9db293a` — *feat(ui): implement hextech visual polish, trait cross-highlighting, and planner breakpoint helper (Phases B & C)*
* **Scope:** Hextech Visual Polish, Tier Glows, Arena HexBoard Styling, Trait Cross-Highlighting & Planner Breakpoint Helper
* **Date:** 2026-09-16
* **Changes Delivered:**
  1. **Phase B — Visual Polish & Hextech Aesthetic:**
     - **Tier Glows & S-Tier Accent ([`src/components/tier-row.tsx`](src/components/tier-row.tsx), [`src/components/comp-list.tsx`](src/components/comp-list.tsx)):**
       - Enhanced `TIER_BG.S` with ambient glow `shadow-[0_0_10px_rgba(251,113,133,0.35)]` and `TIER_BG.A` with `shadow-[0_0_6px_rgba(251,146,60,0.2)]`.
       - Added accent left border and soft gradient to S-tier comp cards in `CompRow` (`border-l-2 border-l-tier-s bg-gradient-to-r from-tier-s/[0.04] to-transparent`).
     - **Augment Rarity Badges ([`src/components/augment-parts.tsx`](src/components/augment-parts.tsx)):**
       - Styled `RarityPill` with distinct glowing rarity borders (`Silver`, `Gold`, `Prismatic`) and color-coded interior indicator pips.
     - **HexBoard Arena Polish ([`src/components/hex-board.tsx`](src/components/hex-board.tsx), [`src/components/cost-styles.ts`](src/components/cost-styles.ts)):**
       - Redesigned `EmptyHex` into authentic dual-polygon recessed arena plates (`bg-surface/75` plate with central coordinate dots).
       - Added `COST_GLOW` with drop-shadows matching unit cost tiers (gray, green, blue, purple, amber) and hover elevation transition (`group-hover:scale-105`).
       - Supported `highlightedTrait` on `HexBoard`: matching units receive `scale-110 drop-shadow-[0_0_12px_rgba(200,170,110,0.9)] ring-2 ring-accent z-20`, while unrelated units dim with `opacity-30 grayscale-[65%]`.
     - **Copy Toast Feedback ([`src/components/copy-team-code-button.tsx`](src/components/copy-team-code-button.tsx)):**
       - Added visual feedback toast styling with buff glow (`border-buff/50 bg-buff/15 text-buff shadow-[0_0_12px_rgba(74,222,128,0.2)]`) and an inline `"Ready to paste in-game"` status pill badge.
  2. **Phase C — Interactive Ergonomics:**
     - **Trait Cross-Highlighting ([`src/components/comp-board-section.tsx`](src/components/comp-board-section.tsx), [`src/components/comp-traits.tsx`](src/components/comp-traits.tsx), [`src/components/comp-guide.tsx`](src/components/comp-guide.tsx)):**
       - Created client component `CompBoardSection` to manage synchronized hover state between `HexBoard` and `CompTraitList`.
       - Hovering or focusing any trait instantly highlights all fielded units that have that trait on the arena board. Includes an active indicator with a quick clear button.
     - **Champion Quick Filter on Comps ([`src/components/comp-list.tsx`](src/components/comp-list.tsx)):**
       - Extracted top 10 carry champions across all comps via `useMemo`.
       - Rendered interactive carry champion filter chips with champion portrait and cost border. Clicking a carry filters the comps down to those featuring that carry, clicking again clears.
     - **Planner Breakpoint Helper ([`src/lib/curated/traits.ts`](src/lib/curated/traits.ts), [`src/lib/curated/traits.test.ts`](src/lib/curated/traits.test.ts), [`src/components/planner/planner-app.tsx`](src/components/planner/planner-app.tsx)):**
       - Implemented `isOneAwayFromBreakpoint(trait)` helper determining if fielding 1 more unit activates or upgrades a trait.
       - Added 6 unit tests covering initial tiers, upgrades, maxed traits, unique traits, and empty breakpoints.
       - Enabled `showNearBreakpoints={true}` in `planner-app.tsx`, displaying an accent `+1 away` chip beside qualifying traits and tallying near-breakpoint traits in the panel title.
  3. **Verification & Checks:**
     - `pnpm check`: 47 test files passed (568/568 unit tests passing), 0 lint errors, 0 type errors.
     - `pnpm build`: Next.js 16.3.4 (Turbopack) successfully compiled and prerendered all 42 routes.

---

## Task 27 — Immediate Gaming Ergonomics & Speed (Search, Hotkey Badges, Header Meta)
* **Commit:** `a32874c` — *feat(ui): add instant search on bis/augments, hotkey badges, and header meta pill*
* **Scope:** UI / UX Enhancement, Instant Search, Hotkey Accessibility & Live Meta Header
* **Date:** 2026-09-16
* **Changes Delivered:**
  1. **Instant Live Search on `/bis` ([`src/components/bis-board.tsx`](src/components/bis-board.tsx), [`src/lib/curated/bis-filter.ts`](src/lib/curated/bis-filter.ts)):**
     - Pure search algorithm matching champion names, roles, notes, completed items, components, and trait emblems.
     - Redesigned two-row toolbar matching `/comps`: search input with autofocus `/` hotkey, champion counter (`X of Y champions`), and one-click `Reset filters` button.
     - 8 unit tests in [`src/lib/curated/bis-filter.test.ts`](src/lib/curated/bis-filter.test.ts).
  2. **Instant Live Search on `/augments` ([`src/components/augment-board.tsx`](src/components/augment-board.tsx), [`src/lib/curated/augment-filter.ts`](src/lib/curated/augment-filter.ts)):**
     - Pure search algorithm filtering augments in milliseconds across name, description/effects (e.g. "reroll", "xp", "gold", "health"), and rarity.
     - Responsive toolbar with search bar, `<kbd>/</kbd>` shortcut badge, augment counter, and reset button.
     - 7 unit tests in [`src/lib/curated/augment-filter.test.ts`](src/lib/curated/augment-filter.test.ts).
  3. **Hotkey Badges (`<kbd>`) on Navigation & Search ([`src/components/nav-tabs.tsx`](src/components/nav-tabs.tsx), [`src/components/comp-list.tsx`](src/components/comp-list.tsx)):**
     - Subtle `<kbd>` badges (`1` to `8`) on navigation tabs for `sm:`+ screens (hidden on mobile phones to prevent tab clipping).
     - Dedicated `<kbd>/</kbd>` badge cleanly integrated inside the search bars on `/comps`, `/bis`, and `/augments`.
  4. **Shortcuts Cheatsheet Popover ([`src/components/shortcuts-help.tsx`](src/components/shortcuts-help.tsx), [`src/components/shortcut-match.ts`](src/components/shortcut-match.ts)):**
     - Added global `?` shortcut trigger and a compact `[ ⌨ Shortcuts ? ]` button in the header.
     - High-density cheatsheet popover showing all tab keys (`1`–`8`), search (`/`), help (`?`), and dismiss (`Esc`).
     - Unit test for `?` mapping in [`src/components/shortcut-match.test.ts`](src/components/shortcut-match.test.ts).
  5. **Header Meta Context Pill ([`src/components/header-meta-pill.tsx`](src/components/header-meta-pill.tsx), [`src/lib/curated/header-meta.ts`](src/lib/curated/header-meta.ts)):**
     - Ambient `Set 18 · Patch 18.2` pill with an animated emerald pulsating live sync dot beside the logo in [`src/components/site-header.tsx`](src/components/site-header.tsx).
     - Cached with `cacheTag("static")` and prerendered into the static shell.
  6. **Verification & Checks:**
     - `pnpm check` (562 tests passing, 0 lint errors, 0 type errors).
     - `pnpm build` (42/42 routes successfully prerendered with Turbopack).
     - `pnpm dlx knip` (0 unused dependencies, exports, or files).

---

## Task 26 — Redesigned Comps Toolbar & Multi-Metric Sorting (`/comps`)
* **Scope:** UI / UX Redesign & Client-Side Sorting Engine
* **Date:** 2026-09-16
* **Changes Delivered:**
  1. **Pure Sorting Engine ([`src/lib/curated/comp-sort.ts`](src/lib/curated/comp-sort.ts)):**
     - Implemented `sortComps()` supporting sort keys: `"tier" | "avg" | "top4" | "pick"`.
     - Natural sort defaults:
       - `tier`: `"asc"` (S → A → B → C)
       - `avg`: `"asc"` (3.90 → 4.50, lowest/best avg placement first)
       - `top4`: `"desc"` (65% → 45%, highest top-4 finish rate first)
       - `pick`: `"desc"` (15% → 1%, highest play rate first)
     - Comps with unrecorded or null stats are always placed at the end of the list regardless of direction.
     - Deterministic multi-tier tiebreaking: tier order (`S > A > B > C`) → `sortOrder` → alphabetical `name`.
  2. **Active Column Visual Feedback ([`src/components/comp-stats.tsx`](src/components/comp-stats.tsx)):**
     - Added `highlightField?: CompStatField` prop to `CompStatsRow`.
     - When sorting by `avg`, `top4`, or `pick`, the corresponding stat in every comp card is highlighted with `text-accent font-bold` and an accent background pill (`bg-accent/10 px-1 -mx-1 text-accent`).
  3. **Toolbar Layout Redesign ([`src/components/comp-list.tsx`](src/components/comp-list.tsx)):**
     - Structured two-row toolbar:
       - **Row 1:** Search input (`type="search"`, preserving `/` global shortcut) + comp count (`X of Y comps`) + one-click `Reset filters` button when search, filters, or custom sorts are active.
       - **Row 2:** Labeled uppercase control bars (`Tier`, `Style`, `Sort`) with top border separation (`border-t border-line/60 pt-2`), wrapping naturally on mobile (390px) and desktop (960px+) without horizontal overflow.
     - Interactive sort buttons toggle direction on repeat clicks, show direction SVG arrows (`↑` / `↓`), and include full ARIA accessibility attributes and tooltips.
  4. **Verification & Tests:**
     - Created unit test suite in [`src/lib/curated/comp-sort.test.ts`](src/lib/curated/comp-sort.test.ts) (5/5 tests passing).
     - `pnpm check` (546 tests, 0 lint errors, 0 type errors), `pnpm build` (Next.js 16.3 static prerender), `pnpm dlx knip` (0 findings).

---

## Task 25 — Automated Opener Sync Pipeline
* **Commit:** `4ffd1e6` — *feat(openers): automate stage-2 opener derivation from live meta clusters*
* **Date:** 2026-09-16
* **Changes Delivered:**
  1. **Automated Derivation Engine ([`src/lib/curated/openers-sync.ts`](src/lib/curated/openers-sync.ts)):**
     - Pure algorithm clustering 24–28 live meta comps by common 1- and 2-cost `early_units`.
     - Ranks clusters by best comp tier and aggregated pick rate to select top stage-2 boards.
     - Derives trait-based board names (e.g. "Elderwood Rapidfires", "Blossom Juggernauts") and aggregates priority slammable completed items.
     - Maps active target comp slugs with fallback backfilling to guarantee minimum pivot counts, and generates concise role-aware gameplay notes (≤96 characters).
  2. **Validation Decoupling ([`src/lib/curated/opener-validation.ts`](src/lib/curated/opener-validation.ts)):**
     - Isolated `validateOpeners` schema checks so CLI tools and test suites can run without `server-only` or Next.js cache dependencies.
  3. **CLI Script ([`scripts/sync-openers.ts`](scripts/sync-openers.ts)):**
     - Added `pnpm sync:openers [--dry-run]` to derive, validate, and write `data/curated/<setId>/openers.yaml`.
  4. **CI/CD Integration ([`.github/workflows/sync-meta.yml`](.github/workflows/sync-meta.yml)):**
     - Integrated opener derivation into the daily scheduled workflow after `sync:bis`, ensuring opener boards update continuously alongside live meta comps, gated by `pnpm build`.
  5. **Verification & Tests:**
     - 15 unit tests in [`src/lib/curated/openers-sync.test.ts`](src/lib/curated/openers-sync.test.ts).

---

## Task 24 — Real Meta Opener Boards
* **Commit:** `1eada0e` — *feat(data): replace placeholder openers with real meta-derived stage-2 boards*
* **Date:** 2026-09-16
* **Changes Delivered:**
  1. **Data-Derived Stage-2 Boards ([`data/curated/18/openers.yaml`](data/curated/18/openers.yaml)):**
     - Replaced placeholder boards with 8 real Diamond+ meta openers from Set 18 Patch 18.2 comp clusters:
       - *Blossom Invokers* (S): Karma, Yorick, Yunara, Rakan
       - *Elderwood Vanguard* (S): Ornn, Alistar, Varus, Xayah
       - *Riftbeast Swarm* (S): Pebbles, Cinderling, Scuttlecrab, Yorick
       - *Sprykin Brawlers* (A): Kobuko, Rek'Sai, Teemo, Veigar
       - *Defender Snipers* (A): Camille, Caitlyn, Elise, Rakan
       - *Elderwood Defenders* (A): Ornn, Kayle, Leona, Xayah
       - *Inferno Hunters* (B): Varus, Akali, Shen, Ornn
       - *Lunar Rapidfire* (B): Alistar, Ornn, Varus, Shen
  2. **Schema & Static Conformance:**
     - Removed synthetic trait names and unviable pivots.
     - Verified all core units (1–2 cost), slammable items, and pivot comp slugs against static tables and published comps.

---

## Task 23 — Meta Brief Enhancements
* **Commits:** `d63abc6`, `2e87a6a` — *feat(ui): meta brief real notes, adjusted category, and visual entity icons*
* **Date:** 2026-09-16
* **Changes Delivered:**
  1. **Real Patch 18.2 Notes ([`data/curated/18/meta-notes.yaml`](data/curated/18/meta-notes.yaml)):**
     - Populated real Patch 18.2 balance takeaways (buffs: Ashe, Kennen, Rageblade, Elder Dragon; nerfs: Draven, Malphite, Kraken's Fury, Ahri; adjustments: Fast 9 XP, Elderwood, Thief's Gloves).
  2. **"Adjusted" Category:**
     - Extended `metaNotesFileSchema` to support an `adjustments` section (≤6 entries, ≤48 characters).
     - Styled with `--color-adjust: #38bdf8` token, diamond glyph (`◆`), and responsive 3-column desktop layout ([`src/app/meta-brief.tsx`](src/app/meta-brief.tsx)).
  3. **Visual Entity Icons:**
     - Mini 16px portraits (`ChampionIcon` with cost border), item icons (`ItemIcon`), and trait icons rendered directly inside brief badges, auto-detected or explicitly defined via YAML entity tags.
  4. **Performance & Caching:**
     - Cached with `cacheTag("static")` and `cacheLife("days")`, resolving champion/item icons from `getStaticNames()`.

---

## Task 22 — Overview & Comp Guide Polish
* **Commit:** `c1f39f4` — *feat(ui): overview and comp guide polish (traits, pivot carries, augment tooltips)*
* **Date:** 2026-09-16
* **Changes Delivered:**
  1. **Top Comps Key Traits ([`src/app/top-comps.tsx`](src/app/top-comps.tsx)):**
     - Rendered top 3 active traits (`comp.traits.slice(0, 3)`) with `TraitHex` and count badges beside `CompStatsRow`.
  2. **Opener Pivot Carry Cues ([`src/app/overview-openers.tsx`](src/app/overview-openers.tsx)):**
     - Added 16px cost-bordered `ChampionIcon` for target comps' primary carry inside transition pills.
  3. **Rich Augment Tooltips in Guides ([`src/components/comp-augments.tsx`](src/components/comp-augments.tsx)):**
     - Built interactive `CompAugmentsList` client island using shared `useHoverTip` and `AugmentDetails`, replacing static `title` attributes with rich tier, rarity, and effect descriptions.

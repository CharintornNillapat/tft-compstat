# Phase report

## Phase
Phase 6: set-19-patch-19-2 (branch `phase-006-set-19-patch-19-2`, cut from `main` at `95bfdfa` on 2026-12-16).
Goal: the site and CI agree on patch 19.2. The daily sync on `f4282a0` wrote 19.2 tier, item tier and opener files, while the brief says 19.1c and `PATCH_RELEASES` stops at 19.1, so `src/lib/curated/patch-consistency.test.ts` fails 3 of 3 and the next CI run on `main` will be red.
Models: `TFT Lead` claude-opus-5-5, `TFT Builder` claude-sonnet-5-5, `TFT Reviewer` claude-sonnet-5-5, `TFT Strict Reviewer` claude-opus-5-5 (from `workflow/orchestrator/runtimes.md`).

## Tasks
- T042 (owner `task next: T042`, 2026-12-16): write the 19.2 brief, add 19.2 to `PATCH_RELEASES`, make CI green (strict) (pause after spec)

| Task | Sha | Reviewer | Rounds | Result |
|---|---|---|---|---|
| T042 | `975f0bf` | TFT Strict Reviewer | 1 | APPROVED, 0 blocking |

## Owner questions
- 2026-12-16, T042 stop 2a (pause after spec by order; the owner approves the brief text; no pause-list path hit). Spec: `workflow/stages/01_spec/output/task-T042-spec.md`.
  - D1, `released` date for 19.2. A (recommended): `"2026-12-15"` (Riot schedule and notes' UTC date, same rule as 19.1). B: `"2026-12-16"`.
  - D2, brief text (spec 7.1). A (recommended): the draft as written. B: the draft with swaps from spec D2 B. C: the owner writes or edits the text.
  - D3, `pnpm rederive`. A (recommended): do not run it. B: the owner runs `pnpm rederive --all` after merge (live write).
  - D4, `/bis` shrank to 11 champions on "patch 19.1" after `f4282a0`. A (recommended): Backlog row, Lead rechecks after the 2026-12-17 sync. B: fold a fix into T042.
  - Answer: owner `Go` (2026-12-16), all recommended options and the brief text as drafted.

## Decisions
- T042 (owner `Go`, 2026-12-16): D1 A (`released: "2026-12-15"`), D2 A (brief text from spec 7.1 verbatim), D3 A (no `pnpm rederive`), D4 A (`/bis` Backlog row; Lead rechecks `/bis` after the 2026-12-17 sync).

## Unsure or unverified
- 19.2 release date: the T042 spec found Riot's notes stamped `2026-12-15T19:00:00.000Z` and Riot's schedule "TFT 19.2 | December 15, 2026" (PT). The exact live hour per region is not published by Riot. The label is plain "19.2".
- Live `/bis` showed "11 champions · patch 19.1" on 2026-12-16 (was 59) after bot commit `f4282a0`. Cause inferred from `scripts/sync-bis.ts:176-187`, not reproduced (T042 spec D4).
- MetaTFT reported "41,440 games on patch 19.2" in the 2026-12-16 sync; MetaTFT may track PBE builds (T041 follow-up).

## Follow-ups
- T042 spec D4 A: live `/bis` "11 champions · patch 19.1"; Backlog row added. Partial recheck after the delayed scheduled sync (see Gates): 33 champions, still labelled patch 19.1. Recheck again after the 2026-12-17 daily sync (03:00 UTC).
- T042 D3 A: 19.2 games synced before the merge keep the stored label 19.1 (no page shows it).

## Gates
- 2026-12-16, phase 6 cut: `main` and `origin/main` both `95bfdfa`, clean tree.
- 2026-12-16, T042 spec done (Strict Reviewer): baseline 3 failed of 36 in the three target test files; in a throwaway copy, red 3 of 37 before the `PATCH_RELEASES` row and 37/37 after. Brief draft parses against `metaNotesFileSchema`. No repo file changed except the spec.
- 2026-12-16, T042 build (Builder) and strict review (own reruns): red 3 of 37 (the 3 named), then 37/37; `pnpm check` 682/682, knip clean; build 68/68 pages, 54 `/comps/[slug]` paths; prerendered home shows "Set 19 · Patch 19.2" and "Patch 19.2 brief", no "19.1c"; line endings kept; 0 em dashes. Committed `975f0bf` on `phase-006-set-19-patch-19-2` (9 files, with `AGY-Task: T042`).
- 2026-12-16, release (owner `release`): branch pushed, PR #8 opened to `main`; checks `check` (CI run 49806945373), Vercel and Vercel Preview Comments all pass; mergeable, state clean. Preview: https://tft-compstat-git-phase-006-set-19-patch-19-2-charintorn.vercel.app (Vercel login wall, so not viewed by the Lead).
- 2026-12-16, merged (owner `merged`): PR #8 merged at 13:25 UTC as merge commit `2264507`. Main CI run 49807409348 pass; Vercel production status success. Live `https://tft-compstat.vercel.app/` (read-only GET) shows "Set 19 · Patch 19.2" and "Patch 19.2 brief" with the Arcanist line, and no "19.1c". Branch `phase-006-set-19-patch-19-2` deleted locally (kept on origin).
- 2026-12-16, after merge: the scheduled `sync-meta.yml` run 49812406829 (event `schedule`, started 13:51 UTC on `6456c73`, so GitHub delayed the 03:00 UTC slot) passed and the bot pushed `60a1ad7` (30 files under `data/curated/19/`); Vercel status success; no CI run (bot push). Lead local check on `60a1ad7`: `patch-consistency.test.ts` 3/3 pass. `champion-bis.yaml` now lists 33 champions (was 11), still `patch: "19.1"`; live `/bis` reads "33 champions · patch 19.1".
- 2026-12-16, phase 6 closed (owner `record`): this report committed to `main` with `[skip ci]`.

## Suggested next work
- First: recheck `/bis` (count and patch label) after the 2026-12-17 sync; if it still says 19.1, spec a `scripts/sync-bis.ts` patch-vote fix and add `champion-bis.yaml` and `augment-tiers.yaml` to the patch cross-check. Then T035, Set 18 removal (including the Set 18 comp pages from `getCompSlugs` and the T034 display-name tag follow-up), set-agnostic rollover, T036 `.gitattributes` last. Next free task id after T042: T043.

# Phase report

## Phase
Phase 4: set-19-patch (branch `phase-004-set-19-patch`, cut from `main` at `aa657af` on 2026-12-15).
Goal: show the live Set 19 patch on the site: the header patch label and the `/` meta brief read only the active set, a Set 19 brief for 19.1c, and 19.1 in `PATCH_RELEASES` so main CI is green again.
Models: `TFT Lead` claude-opus-5-5, `TFT Builder` claude-sonnet-5-5, `TFT Reviewer` claude-sonnet-5-5, `TFT Strict Reviewer` claude-opus-5-5 (from `workflow/orchestrator/runtimes.md`).

## Tasks
- T034 (owner `task next: T034`, 2026-12-15; id reserved for this work in the phase 1 plan, never specced): make the header patch label and the meta brief read only the active set, write the 19.1c brief, and add 19.1 to `PATCH_RELEASES` so CI is green (strict) (pause after spec)

| Task | Sha | Reviewer | Rounds | Result |
|---|---|---|---|---|
| T034 | `34457d4` | `TFT Strict Reviewer` | 1 | APPROVED, 0 blocking |

## Owner questions
- T034 stop 2a (2026-12-15, answered `go` 2026-12-16): go or hold, with D1 to D5 from the spec (recommended D1 A all four readers active-set only, D2 A brief says 19.1c and tests compare the base patch, D3 B 19.1 released 2026-12-01, D4 A keep the Set 18 brief for T036, D5 A no `rederive`). The drafted 19.1c brief text needs owner approval before merge.

## Decisions
- 2026-12-16, owner `go` on T034: all recommended options (D1 A, D2 A, D3 B `released: "2026-12-01"`, D4 A, D5 A) and the drafted 19.1c brief text as written in spec section 8.5.

## Unsure or unverified
- Lead read-only finding (2026-12-15, before the spec): `getHeaderMeta` (`src/lib/curated/header-meta.ts:43`) prefers the brief's patch; `readNewestCuratedFile` (`src/lib/curated/curated-files.ts:26-46`) falls back to the newest set folder that has `meta-notes.yaml`, and only `data/curated/18/` has one, so the site shows Set 18's "Patch 18.2 brief". MetaTFT feeds give `19.1` with no letter (`scripts/sync-meta.ts:198`). `PATCH_RELEASES` stops at 18.2.
- Patch letter: Riot letters none of its mid-patch blocks. MetaTFT, TFT Academy and OP.GG say 19.1c; tactics.tools says 19.1d (it counts the Dec 7 bug-fix block). The spec recommends 19.1c.
- Main CI baseline is now 2 failed tests of 670 (both in `patch-consistency.test.ts`, no 19.1 in `PATCH_RELEASES`), not 3 as ledger row 15 says.
- Daily sync failed on 2026-12-16 (scheduled run 49663120132 at 22:26 UTC on `aa657af`, before the merge): "Sync static game data" stopped on the TFT Academy cross-check, `DA_CrownguardRadiant` is "Radiant Crownguard" on MetaTFT and "Prismatic Crownguard" on TFT Academy; nothing written; Issue #1 got a "Failed again" comment. Not caused by T034 (no `scripts/` change). Which name is right is not checked. Logged in the ledger Backlog.
- Preflight note: `.git/hooks/pre-push` differs from `scripts/git-hooks/pre-push` only in line endings (the working copy is CRLF, the installed hook LF); content is the same. Belongs with T036 (`.gitattributes`).

## Follow-ups
- [nit] T034 review: `context/architecture.md:1170-1171` still says removing the header pill returns `/augments` to 30d / 1y; since T034 `getAugmentTiers` is `cacheLife("days")`. Exact replacement text is in `task-T034-review.md` section 8. Not in the T034 commit (the Lead writes no docs); fold into the next task.
- [follow-up] T034 review: Prodigy Emblem's Riot id is the placeholder `TFT_Emblem_CHANGEME`; the icon loads today. Re-check the brief tag when Data Dragon gives it a real id. No fallback.
- [follow-up] T034 review: brief tags by display name match across every set's static rows; limit name matches to the active set when Set 18 data is dropped (T035/T036).
- Smeech and Lifeguard on Duty entries in the 19.1c brief have no icon (untagged by design; Smeech is not in the static tables since T039).

## Gates
- 2026-12-15, phase 4 cut: `main` and `origin/main` both `aa657af`, clean tree.
- 2026-12-15, T034 spec done by `TFT Strict Reviewer`: no pause-list hits, no production touch points with the recommended options. Stopped at 2a.
- 2026-12-16, T034 built by `TFT Builder` (uncommitted): red 9 of 41, then 41 of 41; `pnpm check` exit 0, 677 of 677 tests, knip clean; `pnpm build` 68 of 68 pages, 54 `/comps/[slug]` paths (same as T040); local header "Set 19 · Patch 19.1c". Sent to `TFT Strict Reviewer`.
- 2026-12-16, T034 strict review APPROVED, 0 blocking: reviewer's own runs red 9 of 41 then 41 of 41, `pnpm check` 677 of 677 twice, knip clean, build 68 of 68 pages and 54 `/comps/[slug]` paths, brief byte-identical to the approved text. Committed `34457d4` on `phase-004-set-19-patch` (18 files, `AGY-Task: T034`), not pushed.
- 2026-12-16, owner `release`: pushed `phase-004-set-19-patch` (exit 0), opened PR #6. Checks green: `check` (run 49720545904), Vercel, Vercel Preview Comments. PR open and mergeable. Preview: https://tft-compstat-git-phase-004-set-19-patch-charintorn.vercel.app. Stopped at 2c; owner merges with a merge commit. No production touch points.
- 2026-12-16, owner `merged`: PR #6 merged at 05:06 UTC as `d0f3296` (merge commit). Main CI run 49723674991 success (first green main CI since the Set 19 rollover). Vercel production success. Live https://tft-compstat.vercel.app/ shows "Patch 19.1c" and "Patch 19.1c brief", no 18.2. Ledger T034 Commit cell `34457d4`; 3 T034 review follow-ups and the sync failure row added to the Backlog. No `<sha>` placeholders open.

## Suggested next work
- First: fix the daily sync cross-check failure (`DA_CrownguardRadiant` name mismatch), so the daily Set 19 refresh runs again; as T041. Fold in the T034 `architecture.md` nit.
- Then: T035, Set 18 removal (including the Set 18 comp pages from `getCompSlugs` and the display-name tag follow-up), set-agnostic rollover, T036 `.gitattributes` last. Next free task id: T041.

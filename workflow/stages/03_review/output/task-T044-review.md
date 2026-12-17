# T044 review: set-agnostic static source and daily refresh

## Round 1

### 1. Metadata

- Task: T044, phase 008 `phase-008-set-agnostic-rollover` (uncommitted on `5e5f2b8`)
- Date: 2026-12-17
- Round: 1
- Reviewer: TFT Strict Reviewer (strict)
- Verdict: APPROVED
- Owner decisions applied: D1 A, D2 A, D3 A, D4 A, D5 A, D6 A (owner `go`, seq 585)
- Target files: `src/lib/static/sources.ts`, `src/lib/static/sources.test.ts`, `src/lib/static/trait-kinds.ts` (new), `src/lib/static/trait-kinds.test.ts` (new), `src/lib/static/cdragon.ts`, `src/lib/static/cdragon.test.ts`, `src/lib/static/metatft-static.ts`, `scripts/sync-static.ts`, `scripts/sync-meta.ts`, `AGENTS.md`, `context/architecture.md`, `docs/runbooks/set-19-rollover.md`, `AGY_LOG.md`, `docs/audit/task-ledger.md`

### 2. Summary

`METATFT_STATIC_SETS` and `augmentSource` are gone. `chooseStaticSource` now picks the source from what CommunityDragon lists and from the shape of the stored `tft_sets.patch`, and a run with no `--set` targets the active set. `sync-static.ts` reads every stored set's version, falls back to MetaTFT on a CommunityDragon outage only for a set MetaTFT wrote, and switches a MetaTFT set back to CommunityDragon only when `switchBackGaps` is empty. The T041 holder rule is one shared function (`trait-kinds.ts`) used by both paths, and the docs, log and ledger carry the spec's text.

### 3. Contracts and invariants

| Contract | Result |
|---|---|
| Source edits equal spec section 5 | pass: `git diff` of `cdragon.ts`, `metatft-static.ts`, `sync-static.ts`, `sync-meta.ts` matches the spec blocks line for line; `sources.ts` and `trait-kinds.ts` are identical to the spec text after CR stripping |
| New tests equal spec section 6 | pass: `sources.test.ts` and `trait-kinds.test.ts` identical to the spec blocks; the `cdragon.test.ts` case is present verbatim, before "leaves kind out of the rows entirely" |
| No set number gates the source | pass: gate 6 grep gives no output; no set literal in `sources.ts`, `sync-static.ts` or the `sync-meta.ts` change |
| `tft_sets.is_active` never flipped without `--allow-set-rollover` | pass: guard at `scripts/sync-static.ts` (`const rollover = ...`) unchanged and still before the dry-run exit; `--set 18 --dry-run` refused with exit 1; the daily run targets the active set, so it never meets the guard |
| Which source wrote a set comes only from `tft_sets.patch` shape; unknown shape throws | pass: `storedStaticSource` regexes plus throw; `storedSets()` keeps null patches out of the map, so a null-patch set reads as not MetaTFT-written |
| CommunityDragon outage: MetaTFT only for a set MetaTFT wrote, otherwise "nothing written" | pass: unit tests (4 messages) plus my simulated outage dry run (section 5) |
| Switch-back writes CommunityDragon only with empty `switchBackGaps` | pass in code and unit tests; the gap branch was not reached live (section 6) |
| First load or flip from MetaTFT still needs TFT Academy and 0 mismatches | pass: `loadMetatft` unchanged; a switch-back also runs it (section 5, simulation 2) |
| Holder rule identical on both paths, same warning text | pass: one function; `metatft-static.test.ts` holder tests green unchanged; Set 19 dry run prints the same `DA_RnB19` line as before |
| `sync:meta` augments follow the source that wrote the set | pass: `storedStaticSource(version)` at both former `augmentSource` sites; dry run reads MetaTFT for Set 19 |
| No hard-coded fallback, no new dependency, no workflow, schema, env or Vercel change | pass: `package.json`, `.github/`, `supabase/`, `vercel.json` untouched |
| Line endings kept (spec section 2) | pass: every edited file keeps its working-copy endings (CRLF files stay CRLF, `cdragon.test.ts` stays LF, new files LF); `git diff --stat` shows only real changes, the two rewrites included (136 and 124 lines) |
| `AGENTS.md` line 19 only, spec text | pass: one hunk, `@@ -19 +19 @@` equivalent, text equals the spec block |
| Repo-relative paths in `AGY_LOG.md` | pass |

### 4. Gates run

All from the repo root with `NO_COLOR=1`, foreground. Logs under `workflow/stages/03_review/output/logs/`.

| # | Command | Result | Time | Log |
|---|---|---|---|---|
| 1 | red, in a scratch copy outside the repo (HEAD `sources.ts`, `cdragon.ts`, `metatft-static.ts`, no `trait-kinds.ts`, new tests): `node node_modules/vitest/vitest.mjs run src/lib/static/sources.test.ts src/lib/static/trait-kinds.test.ts src/lib/static/cdragon.test.ts` | exit 1, `Test Files 3 failed (3)`, `Tests 12 failed \| 28 passed (40)` | ~3s | `T044-red.log` |
| 2 | same 3 files, working tree | exit 0, `Test Files 3 passed (3)`, `Tests 43 passed (43)` | 2s | `T044-green.log` |
| 2b | plus `src/lib/static/metatft-static.test.ts` | exit 0, `Test Files 4 passed (4)`, `Tests 57 passed (57)` | 2s | `T044-green4.log` |
| 2c | `vitest run src/lib/static` | exit 0, 9 files, 103/103 | 2s | `T044-static-dir.log` |
| 3a | `node node_modules/next/dist/bin/next typegen` | exit 0 | 1s | `T044-typegen.log` |
| 3b | `node node_modules/typescript/bin/tsc --noEmit` | exit 0, no output | 3s | `T044-tsc.log` |
| 3c | `node node_modules/eslint/bin/eslint.js` | exit 0, no output | 12s | `T044-eslint.log` |
| 3d | `node node_modules/vitest/vitest.mjs run` | exit 0, `Test Files 60 passed (60)`, `Tests 697 passed (697)` | 8s | `T044-vitest.log` |
| 3e | same, second clean run (determinism) | exit 0, 60 files, 697/697 | 8s | `T044-vitest-2.log` |
| 3f | `node node_modules/knip/bin/knip.js` | exit 0, no output | 2s | `T044-knip.log` |
| 4 | `node node_modules/next/dist/bin/next build` | exit 0, `Generating static pages using 11 workers (39/39)` | 15s | `T044-build.log` |
| 5a | `node node_modules/tsx/dist/cli.mjs --conditions=react-server --env-file-if-exists=.env.local scripts/sync-static.ts --dry-run` | exit 0; `Reading set 19 from MetaTFT: CommunityDragon 16.24 lists sets up to 18.`, `TFT Academy cross-check: 0 mismatches (90 champions, 50 traits, 152 shared items compared).`, `Dry run: nothing written.` | 3s | `T044-dryrun-static.log` |
| 5b | same with `--set 18 --dry-run` | exit 1; `Set rollover refused: the active set is 19, the live game data is set 18.` | 2s | `T044-dryrun-static-18.log` |
| 5c | same tsx form, `scripts/sync-meta.ts --dry-run` | exit 0; `Augments for set 19 from MetaTFT's lookup (Data Dragon icons for 346 of 368).`, `Dry run: everything valid, nothing written.` | 7s | `T044-dryrun-meta.log` |
| 5d | `git status --short -- data/curated` | empty | n/a | n/a |
| 6 | `grep -rn "METATFT_STATIC_SETS\|augmentSource" src scripts AGENTS.md context docs/runbooks` | no output, exit 1 | n/a | n/a |
| 7 | `git status --short` | only the 14 targets, the untracked spec and build report, and ` M docs/audit/phase-report.md` (plus this review) | n/a | n/a |
| 8 | em dashes: added lines of `git diff -U0`, `trait-kinds.ts`, `trait-kinds.test.ts`, the spec, the build report, this review | 0 in each | n/a | n/a |

`.env.local` was loaded by tsx only; I did not open or print it. No script wrote anything; `docs/audit/phase-report.md` was not touched by me.

### 5. Checks

- Scope: `git check-ignore -v` on all 14 targets gives nothing. `git diff --stat` lists 13 tracked files (12 targets plus the Lead's `phase-report.md`); the two untracked source files are targets.
- Red run: done in a scratch copy instead of `git stash` (stash is not allowed in this order). The 12 failures and their reasons match spec section 6 one for one, including `Cannot find module './trait-kinds'`, `expected 'unique' to be null`, the 3 `reading 'includes'` errors, the `METATFT_STATIC_SETS` error for `--source metatft --set 18`, and the `is not a function` errors for `storedStaticSource` and `switchBackGaps`. The working tree was never changed.
- Simulation 1, CommunityDragon outage (scratch copy, metadata URL pointed at an unreachable host, `--dry-run`, read-only): exit 0, `CommunityDragon unavailable (fetch failed).`, `CommunityDragon is unreachable; reading set 19 from MetaTFT, the source that wrote it.`, cross-check 0 mismatches, `Dry run: nothing written.` Log `T044-sim-outage.log`. Backlog row 17 is fixed in practice.
- Simulation 2, switch-back load path (scratch copy, Set 18's stored version faked as `16.24.1`, `--set 18 --dry-run`, read-only): printed `CommunityDragon 16.24 now lists set 18, which MetaTFT wrote; switching back only if ...`, loaded both CommunityDragon (74 champions) and MetaTFT (65 champions), then the MetaTFT side failed the TFT Academy cross-check (136 mismatches, Academy now serves Set 19) with `Cross-check failed: ... nothing written.` Log `T044-sim-switchback.log`. So the `switchBack` branch of `loadChosen` runs end to end up to the gap check, and a bad MetaTFT side fails the job loudly instead of writing.
- Pause list: `scripts/sync-static.ts`, `scripts/sync-meta.ts`, `AGENTS.md` (line 19 only), all named in the spec and approved at stop 2a. No `.github/workflows/`, `scripts/lib/`, `src/lib/supabase/`, `src/app/api/`, `CLAUDE.md` or `workflow/` (other than stage outputs) change.
- Docs: all 11 spec replacement blocks are present in `AGENTS.md`, `context/architecture.md` and the runbook, and the 2 replaced sentences (architecture 439 and 1351) are gone. `AGY_LOG.md` T044 entry sits above T043 with every template field. Ledger: new `## Phase 008: set-agnostic-rollover` table with the T044 row (commit cell left for the Lead); Backlog rows 17 and 35 read `done in Phase 008 (T044)`; rows 13 and 24 unchanged.
- Builder note (a), `DA_18_LuxUniqueTrait` nulled on the CommunityDragon path: correct by the rule as written, and harmless today. The 10 holders are Lux's form rows (`DA_Lux18_Blackthorn`, `DA_18_Lux_Coven`, `DA_18_Lux_Inferno` and others), which CommunityDragon lists as cost 1 to 5 champions with traits, so the CommunityDragon path counts 74 champions where MetaTFT's shop list has 65. Set 18 is inactive and cannot be written without `--allow-set-rollover`, so nothing live changes. It is still a false positive of the rule on that path (see Non-blocking).
- Builder note (b), runbook line 149: the line says the notice is "ending `now lists set 19, which MetaTFT wrote`", but the printed notice continues with `; switching back only if it has every champion and trait MetaTFT lists.` The error comes from my spec, and the Builder copied it as told. It is not blocking: the lines that decide the outcome (`Switching set 19 back to CommunityDragon`, `Staying on MetaTFT for set 19`) are quoted exactly, and T046 replaces this runbook.
- Builder note (c), no unit test for the load glue in `scripts/sync-static.ts`: acceptable for D2 A. The decisions (`chooseStaticSource`, `switchBackGaps`) are pure and tested, `loadChosen` is 13 lines of wiring, both of its new branches ran end to end in my read-only simulations, and a failure in either source fails the daily job (alarm), never a silent write. The gap-found and gap-free outcomes have not run against real Set 19 data, because CommunityDragon does not list Set 19 yet.

### 6. Not verified

- The real switch-back of Set 19: CommunityDragon 16.24 still lists sets up to 18 (5a). The first daily run after CommunityDragon ships Set 19 is the first live run of that path. Its effects are in spec section 8, touch point 3.
- The gap branch (`Staying on MetaTFT ...`) against live data: simulation 2 stopped earlier at the cross-check.
- Any live write, `revalidateSite`, or the scheduled workflow on `main`: out of scope for review.
- `docs/audit/phase-report.md` content: it is the Lead's file. Its sha1 now is `f67e5574...`, not the `8c0f91e9...` in the build report, so it changed after the build (presumably the Lead's own edit). I did not touch it.

### 7. Blocking

None.

### 8. Non-blocking

- [follow-up] The holder rule on the CommunityDragon path counts form rows as holders (`DA_18_LuxUniqueTrait`, 10 rows of one Lux). If CommunityDragon lists form rows for a unique Set 19 champion, the automatic switch-back stores that trait's kind as null (warned, not wrong data). Suggested Backlog row: count holders by champion name, or skip form rows, on the CommunityDragon path. Until then, read the first switch-back run's log for `MetaTFT types ... unique, but N shop champions carry it` lines other than `DA_RnB19`.
- [follow-up] Extract `loadChosen` with injected loaders so its switch-back and outage branches get unit tests. T046 edits this file anyway.
- [nit] `docs/runbooks/set-19-rollover.md:149`: "and ending `now lists set 19, which MetaTFT wrote`" should read "and containing `now lists set 19, which MetaTFT wrote`". Fix it when the runbook is next touched (T046 replaces it).
- [follow-up] After merge, the Lead checks the next daily run log for `Reading set 19 from MetaTFT:`, which replaces `Refreshing active set 19 from MetaTFT`.

### 9. Rule candidates

- [generic] A spec or doc that quotes a printed message must quote it as a prefix or in full, checked against the code string. Never write "ending with" for a message the code continues.
- [local] On the CommunityDragon path, "shop champion" means every cost 1 to 5 row with traits, form rows included. Any rule that counts champions there must say whether forms count.

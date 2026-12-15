# T033 review

## Round 1

### 1. Metadata

- **Task:** T033, prepare Set 19 static data (docs-only owner runbook, amended for plan C)
- **Date:** 2026-12-15
- **Round:** 1
- **Reviewer role:** strict (TFT Strict Reviewer)
- **Verdict:** APPROVED
- **Target files:** `docs/runbooks/set-19-rollover.md` (new), `context/architecture.md` (line 439 only)
- **Inputs read:** spec `workflow/stages/01_spec/output/task-T033-spec.md` (amendment 1), build report `workflow/stages/02_build/output/task-T033-build.md` (no fix rounds), full diff of every changed file, full new runbook. No functions changed (docs only).

### 2. Summary

The builder added the owner runbook `docs/runbooks/set-19-rollover.md`, replaced `context/architecture.md:439` with the spec's corrected rollover bullet, and added a Phase 001 table to `docs/audit/task-ledger.md` with the T033 row. Both target files match the spec text exactly, all 14 `<<T037: ...>>` markers are kept, and nothing outside the spec and bookkeeping changed.

### 3. Contracts and invariants

| Contract (spec section 5) | Result |
|---|---|
| Rollover guard unchanged; no code change | Pass. No file under `scripts/`, `src/`, `supabase/` or `.github/` changed (`git status --porcelain`). |
| One active `tft_sets` row | Pass. Not touched; docs only. |
| No hardcoded fallback; Set 19 data only from CommunityDragon or the T037 source, never hand-made | Pass. Runbook text equals spec 7.1; P1-T037 tells the owner to stop on any unlisted missing value or mismatch. |
| Runbook states the live run as owner-only, with each write and its target | Pass. Line 1 "(owner only)", line 3 "Only the owner runs them. The team never does."; L1, L2 and Rollback headings say "(owner)"; "What the live run does" lists every table and the `/api/revalidate` call. |
| Never guess a T037 command; every T037 spot is a `<<T037: ...>>` placeholder | Pass. 14 markers in the spec's 7.1 text, 14 in the file (one is the sentence that explains the marker). The only real commands in the file are `pnpm sync:static --set 19 --dry-run` (line 38), `--set 19 --dry-run --allow-set-rollover` (68), `--set 19 --allow-set-rollover` (99) and `--set 18 --allow-set-rollover` (138), all path CD and all from the spec. Every path T037 command block holds only a placeholder. |
| Zero em dashes in the runbook and the replaced line | Pass. See gates. |
| Set-rollover safety | Pass. P4 path T037 says "Never answer this by adding `--allow-set-rollover` to the daily job." No step tells the team to run anything. |

Exactness, checked by script (CRLF normalised, final newline ignored): runbook equals the spec's four-backtick fence body `True`; `context/architecture.md` line 439 equals the spec 7.2 line `True`. Runbook is UTF-8 without BOM, LF endings.

### 4. Gates run

All run by me in the foreground on 2026-12-15, in `<repo>`. Logs are in `workflow/stages/03_review/output/logs/` (confirmed gitignored by `git check-ignore`).

| Command | Exit | Result | Wall time | Log |
|---|---|---|---|---|
| `git status --porcelain` | 0 | 6 entries: ` M context/architecture.md`, ` M docs/audit/phase-report.md`, ` M docs/audit/task-ledger.md`, `?? docs/runbooks/` (only `set-19-rollover.md` inside), `?? workflow/stages/01_spec/output/task-T033-spec.md`, `?? workflow/stages/02_build/output/task-T033-build.md`. Pass. | 0.12 s | `T033-status.log` |
| `git diff --stat -- context/architecture.md` | 0 | `1 file changed, 1 insertion(+), 1 deletion(-)`. Pass. | 0.12 s | `T033-diffstat.log` |
| Spec section 8 em dash check | n/a | `em dashes: 0`. Pass. | 0.05 s | `T033-emdash.log` |

No `pnpm` gate exists for this tier, and no `sync:static` run in any form was made in Stage 03.

### 5. Checks

- **Scope:** every changed path is a Target file, bookkeeping (`docs/audit/task-ledger.md`, `workflow/stages/02_build/output/task-T033-build.md`), the T033 spec, or TFT Lead's own `docs/audit/phase-report.md` (ignored as ordered). Pass.
- **`git check-ignore -v`** on both Target files: no output, exit 1 (not ignored). Pass.
- **Ledger:** new `## Phase 001: set-19-rollover` table, T033 row with status `done`, Gate filled, Commit cell empty (`workflow/stages/02_build/CONTEXT.md` step 6). Backlog row 1 stays `todo` as spec 7.3 asks. Em dash free. Pass.
- **Citations:** the new architecture line's claims were checked against `scripts/sync-static.ts:181-195` (guard before the dry-run exit, "would roll the active set" message) and `scripts/sync-static.ts:133-135`, `src/lib/static/cdragon.ts:413-419` (flip on write), opened in Stage 01 and, for 167-205, again in the amendment. Pass.
- **Production touch points (spec section 9):** all seven rows are owner-only or already done read-only in Stage 01. The build added no new one: no live command was run by the builder (build report and no new logs of any sync), and the runbook adds no write beyond the spec's list.
- **Pause list:** no pause-list file changed. Pass.
- **Red run:** skipped; spec section 6 Tests to add is `none`.
- **`AGY_LOG.md` / `context/*.md` sync:** only `context/architecture.md:439` is in scope and is done; `AGY_LOG.md` and `context/roadmap.md` are out of scope (spec section 10).

### 6. Not verified

- Every runbook command (P1-CD, P3, L1, L2, Rollback): live or owner-only, not run in review by rule. Their expected outputs rest on the Stage 01 code reading and dry runs.
- All path T037 steps: they are placeholders until T037's spec fills them.
- Whether CommunityDragon has Set 19 today: not re-probed (no sync command allowed in this review).

### 7. Blocking

(none)

### 8. Non-blocking

- [nit] The build report's gate table says "5 entries" for `git status --porcelain`; it is 6 now because the report itself was written after the gate. Expected, no change needed.
- [follow-up] T037's spec must fill or remove with a reason each of the 13 `<<T037: ...>>` placeholders in `docs/runbooks/set-19-rollover.md` (lines with the marker: see `Select-String -Pattern '<<T037:'`), P4 first, before the owner may use path T037.

### 9. Rule candidates

- [generic] When a runbook leaves a step for a later task, use one searchable marker (here `<<T037: ...>>`) and have the later task's review count that the markers reach zero.

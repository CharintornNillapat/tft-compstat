# Review: T040

## Round 1

### 1. Metadata

- Task: T040, `sync-meta.yml` "Check for changes" must see new files in `data/curated`
- Date: 2026-12-15
- Round: 1
- Reviewer: TFT Strict Reviewer (strict)
- Verdict: **APPROVED**
- Branch: `phase-003-set-19-publish` (from `main` at `cb63669`), uncommitted working tree
- Target files (spec section 2): `.github/workflows/sync-meta.yml`, `scripts/sync-meta-workflow.test.ts` (new), `docs/runbooks/set-19-rollover.md`, `context/architecture.md`, `AGY_LOG.md`, `docs/audit/task-ledger.md`
- Owner decisions: stop 2a `go`, option A for D1 to D3

### 2. Summary

The "Check for changes" step now runs `git status --porcelain --untracked-files=all -- data/curated`, prints `data/curated changed:` with the file list, and sets `changed=true` when anything is listed. That covers the new Set 19 files that `git diff --quiet` missed on run 49535387233. The step id, the output name, both `if:` gates and `git add data/curated` are unchanged. A new test file pins the command, the gates, `git add`, and the git behaviour the fix relies on. The runbook, architecture §10, AGY_LOG and the ledger are updated as the spec says.

### 3. Contracts and invariants

| Contract (spec section 5) | Result |
|---|---|
| The step text equals spec 5.1, byte for byte (3 comment lines, 9 `run` lines) | pass: `git diff` shows exactly the spec block; extracted `run` text (`cat -A`) has LF line ends, no stray characters |
| Header line 7 equals the spec text | pass |
| Step id `diff`, output key `changed`, `if:` at build and commit unchanged | pass (diff and test 2) |
| `git add data/curated` unchanged (D2 A) | pass |
| `GITHUB_OUTPUT` gets exactly one line, `changed=true` or `changed=false`; the multi-line file list goes only to stdout | pass: the Bash run below shows one line per run in the output file. A multi-line value would need a heredoc delimiter, so keeping the list out of `GITHUB_OUTPUT` is correct |
| Under `bash -e`, a failing `git status` fails the step (no silent "changed") | pass: outside a git repo the new step exits 128 and writes nothing to `GITHUB_OUTPUT`, so the job fails and the failure issue step runs |
| Changes outside `data/curated` never count | pass (Bash run and test 4) |
| Order, secrets, permissions, concurrency, build, commit, `git pull --rebase`, failure step unchanged | pass: the workflow diff has 2 hunks only (line 7 and the check step) |
| No new temp or helper file under `data/curated` would now be committed by mistake | pass: `sync-meta.ts:1168-1173`, `sync-bis.ts:287` and `sync-openers.ts:232` write their files directly (no temp files); stale comps are `unlink`ed (`sync-meta.ts:1170`), which shows as ` D` and was already counted before |
| Line endings: no noise | pass: `git ls-files --eol` gives `i/lf w/lf` for the workflow and `i/lf w/crlf` for the 4 docs; `git diff --numstat` equals `git diff --numstat --ignore-cr-at-eol` (8/2, 14/0, 1/1, 7/1, 4/3). The LF-to-CRLF warning only says the working copy is LF while `core.autocrlf=true`; the blob stays LF. The new test file is CRLF in the working copy (111 CR, 111 LF) and is normalised to LF on add |
| Zero em dashes in added text | pass: 34 added lines, 0 em dashes and 0 en dashes; the new test file 0; the build report 0. The em dash on workflow line 8 is old text, not touched |
| `AGY_LOG.md` repo-relative paths, `AGY-Task: T040`, all template fields | pass |
| Ledger: Phase 003 section with the T040 row, Backlog row 22 `done in Phase 003 (T040)`, rows 13 and 23 untouched | pass |

### 4. Gates run

All in the foreground on this branch, logs (UTF-8, `NO_COLOR=1`) under `workflow/stages/03_review/output/logs/`.

| Gate | Command | Result | Exit | Wall | Log |
|---|---|---|---|---|---|
| Red run (independent) | new test file against `HEAD`'s workflow, see section 5 | Test Files 1 failed (1); Tests 1 failed, 3 passed (4) | 1 | 2 s | `T040-red.log` |
| Red run control | same harness with the changed workflow | Test Files 1 passed (1); Tests 4 passed (4) | 0 | 2 s | `T040-red-control.log` |
| Targeted | `pnpm vitest run scripts/sync-meta-workflow.test.ts` | Test Files 1 passed (1); Tests 4 passed (4) | 0 | 2 s | `T040-pass.log` |
| Check | `pnpm check` | typecheck pass, lint pass; Test Files 1 failed, 54 passed (55); Tests 3 failed, 667 passed (670). The 3 failures are the older `patch-consistency` ones on set 18 (18.2 vs 18.7, T034). Knip not reached (`&&`) | 1 | 25 s | `T040-check.log` |
| Knip | `pnpm knip` | no output | 0 | 2 s | `T040-knip.log` |
| Build | `pnpm build` | compiled; 68/68 static pages; `/comps/[slug]` lists 2 + 52 more paths | 0 | 15 s | `T040-build.log` |

Determinism: the new test file passed 3 times (control, targeted, inside `pnpm check`) with the same counts. `git status --porcelain --untracked-files=all` after all gates shows only the 6 task files, the spec, the build report and the Lead's `docs/audit/phase-report.md`. No `t040-*` folder is left in `%TEMP%` (test 4 cleans up in `finally`).

**Why 68 pages, not 43 (T039):** live data, not T040. `src/app/comps/[slug]/page.tsx:12-15` prerenders every slug from `getCompSlugs` (`src/lib/curated/queries.ts:526-533`), which selects every published comp with no set filter. The T039 build listed 29 comp paths (`T039-build.log`: 2 + 27 more); this build lists 54 (2 + 52 more). 54 is the L2 seed line `Seeded 4 tier lists and 54 comps.` (29 Set 18 plus 25 Set 19). 43 + 25 = 68. T040 changes no `src/` file.

### 5. Checks

- **Independent red run:** the stage file says `git stash`, but this thread's rules forbid stash, so I used a throwaway folder in my own OpenBot folder (as in T039). It held `HEAD:.github/workflows/sync-meta.yml`, the new test file, and a junction to the repo's `node_modules`. Command: `node <repo>\node_modules\vitest\vitest.mjs run --root <folder> sync-meta-workflow.test.ts`. Failure: `sync-meta.yml: change check > counts untracked files under data/curated`: `AssertionError: expected 'if git diff --quiet -- data/curated; ...' to contain 'git status --porcelain --untracked-fi...'`. This is the reason the spec states. Tests 2 to 4 pass, as the spec says. Then I copied the changed workflow in: 4/4. I removed the junction with `cmd /c rmdir`, then deleted the folder; the repo's `node_modules\vitest` is intact. The repo was never changed for the red run.
- **Bash run of the exact step text (my own, Git Bash, `bash -e`):** I extracted `run` with `yaml` from the working-tree workflow (new) and from `git show HEAD:` (old), then ran both in a throwaway git repo with `GITHUB_OUTPUT` pointing to a file:

| Tree | old | new |
|---|---|---|
| clean | `changed=false` | `changed=false`, unchanged line |
| only `other.txt` outside the path | `changed=false` | `changed=false` |
| only new `data/curated/19/x.yaml` and `19/comps/a b.yaml` | `changed=false` (the bug) | `changed=true`; prints `?? "data/curated/19/comps/a b.yaml"` and `?? data/curated/19/x.yaml` |
| `18/a.yaml` modified | `changed=true` (prints nothing) | `changed=true`, ` M data/curated/18/a.yaml` |
| `18/b.yaml` deleted | `changed=true` (prints nothing) | `changed=true`, ` D data/curated/18/b.yaml` |
| not a git repo | | exit 128, `GITHUB_OUTPUT` empty |

  All runs exited 0 except the last. The folder is deleted.
- **Test file read in full** (`scripts/sync-meta-workflow.test.ts`, 111 lines): it matches spec section 6. Test 4 uses `execFileSync("git", ...)` with no shell, a `mkdtemp` folder, and `-c` identity on commit only (no global config change). It removes the folder in `finally`. JS sort order (space before `?`) makes the sorted expectation in test 4 stable.
- **Scope:** `git diff --stat` shows the 5 modified target files and `docs/audit/phase-report.md` (the Lead's). Untracked: the new test, the spec and the build report. Nothing outside spec section 2 plus bookkeeping. `git check-ignore -v` on all 6 target files: none ignored (exit 1).
- **Pause list:** `.github/workflows/` (`AGENTS.md:80`). Strict review, `pnpm check`, `pnpm build` and the owner's production checklist (spec section 8) are in place, as `AGENTS.md:48` requires. Stop 2a `go` is recorded.
- **Docs sync:** the runbook L2 steps 4 to 6 and the Check bullet, and the architecture §10 sentence equal the spec blocks. The builder's note that the runbook line numbers "did not match" is not borne out: the spec named lines 120 and 121 (L2 steps 4 and 5) and 146 (Check), which are the lines replaced. The result is the same either way.
- **Citations verified:** `sync-meta.yml` (full file and diff), `src/app/comps/[slug]/page.tsx:12-15`, `src/lib/curated/queries.ts:526-533`, `scripts/sync-meta.ts:1168-1173`, `scripts/sync-bis.ts:287`, `scripts/sync-openers.ts:232`, `workflow/stages/03_review/output/logs/T039-build.log`, `workflow/stages/02_build/output/logs/T040-build.log`, `AGENTS.md:48,80`.

### 6. Not verified

- The real run on GitHub's runner. The workflow is not started from a branch: its commit step pushes `HEAD:main`. The owner's post-merge L2 rerun on `main` (D3 A) is the first live check. The expected log is in spec section 8: `data/curated changed:` with `?? data/curated/19/...` lines, the build runs and passes, and a bot commit adds only `data/curated/19/` files. Then `/augments`, `/bis` and the openers show Set 19, and the `All That Shimmers+` icon loads.
- That GitHub's default `run` shell is `bash -e {0}`: taken from GitHub's documented default, not observed here; the local run used `bash -e`.
- That the bot push starts no `ci.yml` run: based on GitHub's documented token rule and on the spec's read-only `gh run list` evidence, not rechecked in this review.
- The patch-consistency messages after Set 19 lands (spec section 8): predicted, not run (T034).

### 7. Blocking

None.

### 8. Non-blocking

- [follow-up] `getCompSlugs` (`src/lib/curated/queries.ts:526-533`) has no set filter, so all 29 Set 18 comp pages are still prerendered next to the 25 Set 19 ones (build 68 pages). This belongs with dropping Set 18 (T035/T036).
- [follow-up] Build page counts depend on live Supabase rows (comp slugs), so they cannot be compared across tasks. Record the `/comps/[slug]` path count next to the page count in build gates.
- [nit] Test 4 passes the parent environment to `git`. If Vitest were ever run from a git hook that sets `GIT_DIR` or `GIT_INDEX_FILE`, those calls would hit the real repo. No hook runs tests today; passing an `env` without `GIT_*` would make this safe.
- [nit] Build report, "Deviations": the runbook line numbers in the spec were correct (120, 121, 146); the note can be dropped.
- [nit] Porcelain quotes file names with spaces (`?? "data/curated/19/comps/a b.yaml"`). This only affects the log line; comp slugs have no spaces.

### 9. Rule candidates

- [generic] A red run can reuse the T039 pattern when stash is not allowed: build a throwaway folder outside the repo with `HEAD`'s non-test files, the new test and a `node_modules` junction, then run Vitest with `--root`. Add one control run with the changed files to prove the harness itself is green.
- [local] For workflow changes, test the extracted `run` text with `bash -e` and a file-backed `GITHUB_OUTPUT`, including a failure case (not a git repo), not only the YAML text.

STATUS: T040 | APPROVED | workflow/stages/03_review/output/task-T040-review.md

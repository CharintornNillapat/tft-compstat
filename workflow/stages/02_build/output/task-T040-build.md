# Build report: T040

Task: T040, `sync-meta.yml` "Check for changes" must see new files in `data/curated`
Branch: `phase-003-set-19-publish` (from main cb63669). Spec: `workflow/stages/01_spec/output/task-T040-spec.md`.
Owner decisions: stop 2a, "go", option A for D1 to D3 (D1 YAML and git tests plus a Git Bash run of the exact step; D2 keep `git add data/curated`; D3 the owner's L2 rerun after the merge, documented only).

## Files changed (6: 5 modified, 1 new)

- `.github/workflows/sync-meta.yml` (the check step, its comment, and header comment line 7)
- `scripts/sync-meta-workflow.test.ts` (new, 4 tests)
- `docs/runbooks/set-19-rollover.md` (L2 steps 4 to 6, Check bullet on CI)
- `context/architecture.md` (§10 daily workflow paragraph, one sentence added)
- `AGY_LOG.md` (T040 entry)
- `docs/audit/task-ledger.md` (Phase 003 section with the T040 row, Backlog row 22 marked `done in Phase 003 (T040)`)

Not touched: `docs/audit/phase-report.md` (Lead's file, shows as modified in `git status`), `data/curated/`, `src/`, any other workflow or script. `git diff` of the workflow is 10 lines changed: the step, its 3 comment lines, and header line 7. `git add data/curated` is unchanged (D2 A).

## Red run (before any change to the workflow)

Command: `pnpm vitest run scripts/sync-meta-workflow.test.ts`. Exit 1. Test Files 1 failed (1). Tests 1 failed | 3 passed (4). Log: `logs/T040-red.log`.
- Failing: test 1 "counts untracked files under data/curated": `AssertionError: expected 'if git diff --quiet -- data/curated; …' to contain 'git status --porcelain --untracked-fi…'`. That is the reason the spec states.
- Tests 2 to 4 pass, as the spec says (they guard the output name and `if:` gates, `git add data/curated`, and the git behaviour).

## Gates (run once, in order, in the foreground)

| Gate | Command | Result | Exit | Log |
|---|---|---|---|---|
| Targeted tests | `pnpm vitest run scripts/sync-meta-workflow.test.ts` | 1 file, 4/4 passed | 0 | `logs/T040-pass.log` |
| Check | `pnpm check` | typecheck and lint pass; Test Files 1 failed, 54 passed (55); Tests 3 failed, 667 passed (670). The 3 failures are the older `patch-consistency` ones (T034). Knip is skipped by `&&` | 1 | `logs/T040-check.log` |
| Knip | `pnpm knip` | no output | 0 | `logs/T040-knip.log` |
| Build | `pnpm build` | 68/68 static pages | 0 | `logs/T040-build.log` |

No other `pnpm check` failure. No sync script, no `gh` command and no workflow run was made. `git status` after `pnpm build` shows no `data/curated` change.

## Git Bash reproduction of the exact step text (D1 A)

Folder: `scratch/t040-repro` in my own OpenBot folder, outside the repo. One commit with `data/curated/18/a.yaml` and `b.yaml`. `step.sh` is the changed step's `run` text and `old.sh` the one from `git show HEAD:.github/workflows/sync-meta.yml`, both extracted with `node` and `yaml`. Each run: `GITHUB_OUTPUT=<folder>/out.txt "C:\Program Files\Git\bin\bash.exe" -e <script>` (Git Bash, not the WSL launcher). All runs exit 0.

| Tree state | old.sh (`git diff --quiet`) | step.sh (`git status --porcelain --untracked-files=all`) |
|---|---|---|
| clean | `data/curated is unchanged; nothing to build or commit.` / `changed=false` | same line / `changed=false` |
| only new `data/curated/19/x.yaml` | `data/curated is unchanged; ...` / `changed=false` (the bug) | `data/curated changed:` then `?? data/curated/19/x.yaml` / `changed=true` |
| `a.yaml` modified | `changed=true` | `data/curated changed:` then ` M data/curated/18/a.yaml` / `changed=true` |
| `b.yaml` deleted | `changed=true` | `data/curated changed:` then ` D data/curated/18/b.yaml` / `changed=true` |
| only `other.txt` outside the path | `data/curated is unchanged; ...` / `changed=false` | same line / `changed=false` |

The folder is deleted (it held no junction). The repo's `git status` shows only this task's files, the untracked spec, this report and the Lead's `docs/audit/phase-report.md`.

## Deviations and notes

- Spec line numbers in the runbook and architecture did not match the file exactly (the runbook's Check bullet is line 146 as stated; the L2 steps 4 and 5 are at 120 and 121). I replaced the text by content, so the result is as the spec's blocks.
- Line endings follow each file: the workflow is LF; the test file, runbook, architecture, `AGY_LOG.md` and ledger are CRLF (the working copy on this machine; the index is LF). No mixed endings in any file I edited. Em dashes on added lines: 0 in every changed file and in this report.
- The first Git Bash folder delete failed because my shell was inside it; I changed directory and deleted it.
- My T039 line-ending check used `grep -c $'\r'`, which is unreliable in this shell. This time I counted bytes with Python for the five files I edited. The T039 files were not rechecked, but my edit helper kept each file's original line style.

## Not done or not verified

- The owner's L2 rerun on `main` after the merge (or the next scheduled run). Never start the workflow on `phase-003-set-19-publish`: its commit step pushes to `main`.
- What the real log should show (spec section 8): `data/curated changed:` with `?? data/curated/19/...` lines, a passing build, and a bot commit adding only `data/curated/19/` files. Then `/augments`, `/bis` and the openers show Set 19, and the `All That Shimmers+` icon loads. Not checked here.
- After the first commit of `data/curated/19/`, `patch-consistency` fails with new messages on the next PR (T034). Not run here.

STATUS: T040 | BUILT | 6 files changed

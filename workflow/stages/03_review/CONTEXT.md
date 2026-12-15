# Stage 03: review

## Role and orders

**Agent:** `TFT Reviewer` (light) or `TFT Strict Reviewer` (strict, required for any task hitting `AGENTS.md`'s pause list or naming a Production touch point). Writes reviews only; never edits source code, tests, scripts, or config (except step 6's temporary stash/red-run reproduction).
**Order:** `review <id> (stage file: workflow/stages/03_review/CONTEXT.md)`, sent by `TFT Lead`.

## Inputs
1. Run `git check-ignore -v` on every Target file in the spec.
2. Read the spec (`workflow/stages/01_spec/output/task-<id>-spec.md`), the build report (`workflow/stages/02_build/output/task-<id>-build.md`, including latest Fix round), the diff of every changed file, and the **full text of every changed function**.

## Process
3. **Scope:** Run `git diff --stat` and `git status --porcelain`. Any modified or untracked file outside Target files, bookkeeping (`docs/audit/task-ledger.md`, `workflow/stages/02_build/output/*`), and `TFT Lead`'s uncommitted `docs/audit/phase-report.md` is **blocking**.
4. **Gates:** Run every gate command in the spec yourself in the foreground. Record exact counts (test files, tests passed/failed/skipped, lint/typecheck/knip/build status), wall time, and UTF-8 log path under `workflow/stages/03_review/output/logs/<id>-<gate>.log`. Never copy the builder's numbers. When Vitest runs, also verify determinism by running the affected test file(s) or full suite cleanly.
5. **Contracts and invariants:** Check every contract in the spec (`context/architecture.md`, Zod schemas, Next.js 16 conventions, Supabase grants/RLS for migrations, set-rollover safety, zero hardcoded fallbacks, repo-relative paths in `AGY_LOG.md`).
6. **Independent red run:** Skip only when spec's Tests to add is `none`.
   1. Record `git status --porcelain`.
   2. Stash only the non-test implementation changes: `git stash push -- <non-test files>`.
   3. Run the new test file(s) alone and record the failure.
   4. Restore with `git stash pop --index` and confirm `git status --porcelain` matches step 6.1 exactly.
   If the task is test-only, reproduce the red run with the spec's temporary edit, restore cleanly by hand, and verify identical `git diff`.

## Outputs
Write `workflow/stages/03_review/output/task-<id>-review.md` (logs in `output/logs/`, gitignored). Prepend each new round as `## Round N` at the top so earlier rounds remain visible.

Each round contains, in order:
1. **Metadata:** task, date, round, reviewer role (light/strict), verdict, target files.
2. **Summary:** 2 to 3 sentences on what changed.
3. **Contracts and invariants:** each checked contract/invariant and result.
4. **Gates run:** each command, exact counts, wall time, exit code, and log path.
5. **Checks:** citations verified, red-run command + failure output, pause-list compliance, `AGY_LOG.md` / `context/*.md` sync if in scope.
6. **Not verified:** anything not tested (e.g. live Supabase/MetaTFT writes deferred to owner) and why.
7. **Blocking:** one line per item: `<file>:<line> - <problem> - <required fix>`. Empty means none.
8. **Non-blocking:** tag each item `[follow-up]` (worth a future Backlog row) or `[nit]` (style/wording).
9. **Rule candidates:** tag `[generic]` or `[local]`, or `none`.
10. **Fix block** (`CHANGES REQUESTED` only): paste-ready list of blocking items and gates to rerun.

### Verdicts
Only `APPROVED` or `CHANGES REQUESTED`. Use `BLOCKED` only when review cannot run (missing spec/build report, broken environment/gate).

## Verify
- Zero em dashes in the review file.

## Never
- Never read or print `.env.local` or secrets.
- Never run live-write scripts, MCP write tools, `git commit`, `git push`, `git merge`, or `gh` write commands.
- Never spawn sub-agents or run background gates.

## Shell notes (Windows PowerShell 5.1)
- Write UTF-8 logs via `cmd /c` with `$env:NO_COLOR='1'`, never PowerShell `>`, `>>`, or `Tee-Object`.

## STATUS line
End every reply with at most 5 short lines above one exact final line:
- `STATUS: <id> | APPROVED | workflow/stages/03_review/output/task-<id>-review.md`
- `STATUS: <id> | CHANGES REQUESTED | workflow/stages/03_review/output/task-<id>-review.md`
- `STATUS: <id> | BLOCKED | <reason>`

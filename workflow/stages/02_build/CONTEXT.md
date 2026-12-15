# Stage 02: build

## Role and orders

**Read `AGENTS.md` and `CLAUDE.md` first, in full.** Do not assume they were preloaded.

**Agent:** `TFT Builder`.
**Orders:** `build <id> (stage file: workflow/stages/02_build/CONTEXT.md)` or `fix <id> (stage file: workflow/stages/02_build/CONTEXT.md)`, sent by `TFT Lead`.

## Inputs
- `workflow/stages/01_spec/output/task-<id>-spec.md` (binding target-file allowlist).
- Every context doc and `node_modules/next/dist/docs/` guide the spec names.
- On `fix <id>`: `workflow/stages/03_review/output/task-<id>-review.md`.

## Process
1. Read the spec, named context sections, and every target file and its tests **in full** before the first edit.
2. Never spawn sub-agents. Make all edits yourself.
3. **Tests first (red run):** add the spec's new tests and run them against the unchanged implementation. Confirm they fail for the exact reason the spec states. Save UTF-8 output to `workflow/stages/02_build/output/logs/<id>-red.log` and quote the command and failure lines in the build report. Skip only when the spec's Tests to add is `none`.
4. Implement the change strictly within the Target files allowlist. Keep `context/architecture.md`, `context/roadmap.md`, and `AGY_LOG.md` updated if listed in Target files.
5. Run the spec's gate commands **once**, in the foreground, after all edits are complete. Save full gate outputs as UTF-8 logs in `workflow/stages/02_build/output/logs/<id>-<gate>.log`.
6. Update `docs/audit/task-ledger.md` with the task row under the active phase (status `done`, gate result filled, `Commit` cell left empty).
7. Write `workflow/stages/02_build/output/task-<id>-build.md`: task id, files changed (with count), tests added with fail-then-pass evidence, every gate command with exact counts/exit code/log path, and anything not done.

### On `fix <id>`
- Fix only the blocking items in the latest round of `workflow/stages/03_review/output/task-<id>-review.md`.
- Rerun all spec gates and verify earlier rounds' blocking items still hold.
- Append a `## Fix round N` section to `workflow/stages/02_build/output/task-<id>-build.md`.

## Allowed writes
- Files listed in the spec's **Target files**.
- Always-allowed bookkeeping: `docs/audit/task-ledger.md` and `workflow/stages/02_build/output/*` (logs go in `output/logs/`, gitignored).
- Nothing else. If an unlisted file needs editing, stop with `BLOCKED`.

## Never
- Never read or print `.env.local` or any secret.
- Never run live-write scripts (`pnpm db:push`, `pnpm sync:static` without `--dry-run`, `pnpm seed:curated`, `pnpm sync:meta --seed`, `pnpm riot:sync`, `pnpm riot:backfill`).
- Never run `git commit`, `git push`, `git merge`, `git rebase`, `git reset`, or any `gh` write command.
- Never edit `docs/audit/phase-report.md` (solely `TFT Lead`'s).
- Never use MCP write tools or computer use.
- Never write em dashes in workflow/audit files.
- Never run gates in the background or poll log files; run every gate in the foreground.

## Shell notes (Windows PowerShell 5.1)
- Never use PowerShell `>`, `>>`, or `Tee-Object` for logs (they emit UTF-16).
- Run commands through `cmd /c` with `$env:NO_COLOR='1'` after `Set-Location -LiteralPath '<repo>';`:
  `Set-Location -LiteralPath 'C:\Users\MRmar\DeskBox\Folder\Mid years projects\TFT-CompStat'; $env:NO_COLOR='1'; cmd /c 'pnpm check > workflow\stages\02_build\output\logs\<id>-check.log 2>&1'; $LASTEXITCODE`

## STATUS line
End every reply with exactly one final line:
- `STATUS: <id> | BUILT | <n> files changed`
- `STATUS: <id> | FIXED | <n> files changed`
- `STATUS: <id> | BLOCKED | <reason>`

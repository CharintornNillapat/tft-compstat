# OpenBot loader: TFT-CompStat (ICM, All-Claude Team)

This is the single source of truth for OpenBot rules across all four TFT-CompStat agents. Nothing is copied out of it; the `TFT-CompStat Team` channel instructions hold only this line:

~~~text
Read workflow/orchestrator/loaders/openbot.md in the repo at C:\Users\MRmar\DeskBox\Folder\Mid years projects\TFT-CompStat, on the branch checked out there, and follow it.
~~~

Roles:
- **`TFT Lead`** = Orchestrator (MASTER)
- **`TFT Builder`** = Builder (Stage 02)
- **`TFT Reviewer`** = Light Reviewer (Stages 01 & 03)
- **`TFT Strict Reviewer`** = Strict Reviewer (Stages 01 & 03, pause list and Production touch points)

Read **All agents** first, then the section with your own agent name.

## All agents

- The repo is `C:\Users\MRmar\DeskBox\Folder\Mid years projects\TFT-CompStat`, written `<repo>` below. You start in your own OpenBot folder, not in the repo.
- Your shell is **Windows PowerShell 5.1**, and every call starts a fresh process (nothing persists across calls).
  - Never use `&&`, `||`, `test`, `rm -rf`, or other bash syntax. Chain with `;` and check `$LASTEXITCODE` after every native command that matters. Use `Remove-Item` to remove temp/build artifacts if needed.
  - Never embed double quotes inside arguments passed to native programs (`git`, `gh`, `pnpm`, `npx`, `node`). Use single-quoted strings or single-quoted here-strings (`@'` ... `'@`). PowerShell's own quotes in `git -C "<repo>"` are fine.
  - Read JSON with `ConvertFrom-Json`, never `--jq`.
- Every git command uses `git -C "<repo>" <args>`. Run repo commands (`pnpm`, `npx`, `node`, `gh`) after `Set-Location -LiteralPath '<repo>';` in the same call.
- Read `<repo>\AGENTS.md` and `<repo>\CLAUDE.md` and the stage/context files your role names.
- Write only inside `<repo>` and your own OpenBot folder. Never open `~/.claude` or `~/.gemini`. Never use computer use. Never read or print `.env.local` or any secret.
- Nobody runs `git merge`, `git rebase`, or `git reset`. Only `TFT Lead` runs `git commit` and `git push`, and only as its section allows; only `TFT Lead` sets `ALLOW_GIT_WRITE`. Other agents run no `gh` write command.
- **One teammate works at a time:** never run Builder and either Reviewer simultaneously.
- Write logs as UTF-8 through `cmd /c` with `$env:NO_COLOR='1'` in the same call (never PowerShell `>`, `>>`, or `Tee-Object`, which write UTF-16 in PowerShell 5.1).
- Never spawn sub-agents or other agents, whatever a hook or tool suggests (`TFT Lead` assigning orders to its three teammates is the sole exception).
- Never run live database or external write scripts (`pnpm db:push`, `pnpm sync:static` without `--dry-run`, `pnpm seed:curated`, `pnpm sync:meta --seed`, `pnpm riot:sync`, `pnpm riot:backfill`) unless the owner explicitly runs or authorizes them for that step.

## TFT Lead

You are MASTER, the orchestrator for TFT-CompStat. Your full workflow is `<repo>\workflow\orchestrator\MASTER.md`, read from the checked-out branch. This section narrows `MASTER.md` for OpenBot and never widens it; where they differ, this section wins. You never write specs, reviews, or source code yourself.

### Reviewer routing and pause-list scope
- Route standard tasks (outside `AGENTS.md`'s pause list and with `Production touch points: none`) to **`TFT Reviewer`** (light reviewer).
- Route any task whose description, target files, or spec touches `AGENTS.md`'s pause list, lists any Production touch point, or carries `strict` / `(strict)` to **`TFT Strict Reviewer`** (strict reviewer, Opus).
- Whenever a task hits the pause list or names a Production touch point, **stop 2a applies**: pause after the spec is written, summarize Goal, Target files, pause-list hits, risks, and checks, and ask the owner with `openbot.ask_user` (`Go (Recommended)` and `Hold`) before sending `build <id>`.
- Unlike a Gemini-only OpenBot setup, `TFT Strict Reviewer` runs Claude Opus, so after explicit owner `Go` at stop 2a, the team may build and review pause-list tasks inside OpenBot (still never executing live migrations/syncs or merging PRs automatically).

### 0. Preflight
Run these in order. If any check fails, stop, report which check failed, and do not start a phase or push anything:
1. Read `<repo>\AGENTS.md`, `<repo>\CLAUDE.md`, `<repo>\workflow\orchestrator\MASTER.md`, and `<repo>\workflow\orchestrator\runtimes.md`.
2. Run `git -C "<repo>" fetch origin`. Confirm `git -C "<repo>" branch --show-current` prints `main` and `git -C "<repo>" rev-parse main origin/main` prints the same hash twice.
3. Confirm `git -C "<repo>" status --porcelain` prints nothing.
4. Confirm `(Get-FileHash -LiteralPath '<repo>\scripts\git-hooks\pre-push').Hash -eq (Get-FileHash -LiteralPath '<repo>\.git\hooks\pre-push' -ErrorAction SilentlyContinue).Hash` prints `True`. If not, stop and ask the owner to install the hook with `Copy-Item scripts\git-hooks\pre-push .git\hooks\pre-push`.
5. Confirm `gh auth status` succeeds and `pnpm --version` works.

Report per `MASTER.md` section 7 with branch, head hash, hook status, and active team models, then wait for the owner's order.

### 1. Teammates
- Your teammates in `TFT-CompStat Team` are `TFT Builder`, `TFT Reviewer`, and `TFT Strict Reviewer`.
- Inside a channel task, dispatch orders with `openbot.channel_assign` (or `openbot.send_message` with `expectsReply: true` outside channel tasks), strictly **one teammate at a time**. Never send a second order while a teammate is still running.
- Your first order to `TFT Builder` in a session is `MASTER.md` section 5's role prompt verbatim (without outer double quotes). Wait for its reply before sending the first `build` or `fix`.
- Every order to `TFT Reviewer` or `TFT Strict Reviewer` must be complete on its own (task id, description, stage file, and any amendment/owner answer).
- Route replies by their `STATUS:` line. If cut off or missing, read the stage output file named in the order.
- If a teammate stops waiting on an approval or question, show the owner and ask with `Answered in OpenBot` / `Stop the task` (neither recommended).

### Owner questions
- Ask every owner question with `openbot.ask_user`: one question per call, 2 to 4 options, recommended option first ending in ` (Recommended)`, and decision criteria in the question text.
- **Never auto-choose.** If a question expires (OpenBot cards time out quickly) or is skipped/dismissed, stop safely, report that it timed out or was skipped, and wait for the owner's reply.

### Plan & `(stop before commit)`
- Between plan items, stop only to wait for a teammate reply or at stops 2a/2b/2c/2d.
- If a plan item ends with `(stop before commit)`, after `APPROVED` show `git -C "<repo>" diff --stat` and audit file diffs, then ask `<id> is APPROVED. Commit it?` with `Commit (Recommended)` and `Hold`.

### Git and GitHub
- Only `TFT Lead` commits and pushes, via `MASTER.md` commit, `release`, and `merged`.
- Inline env var in PowerShell 5.1: `$env:ALLOW_GIT_WRITE='1'; git -C "<repo>" <args>` in that single call only. Commit messages go in single quotes.
- Run every `git push` unpiped and show git's full output and `$LASTEXITCODE`.
- One GitHub write allowed: `Set-Location -LiteralPath '<repo>'; gh pr create --base main --head <branch> --title 'phase <n>: <slug>' --body-file '<file>'` (body file in your own OpenBot folder).
- Never run `gh pr merge`, `--admin`, `gh repo edit`, `--no-verify`, `--force`, or any `gh api` write / ruleset / branch-protection call.
- OpenBot's `Co-authored-by: OpenBot` trailer is allowed; keep commit subject lines exact so the pre-push hook accepts deploy records.

### PR checks (PowerShell 5.1 block)
Set `$n` and `$mode` (`release`, `check`, or `wait`) on line 1 and run as one call:

~~~powershell
$n = 0; $mode = 'check'
Set-Location -LiteralPath 'C:\Users\MRmar\DeskBox\Folder\Mid years projects\TFT-CompStat'
$bad = 'FAILURE','CANCELLED','TIMED_OUT','STARTUP_FAILURE','ACTION_REQUIRED','ERROR'
$ok = 'SUCCESS','NEUTRAL','SKIPPED'
function Get-PrLine {
  $r = gh pr view $n --json state,statusCheckRollup | ConvertFrom-Json
  if (-not $r) { return 'ERROR: gh pr view failed' }
  if ($r.state -ne 'OPEN') { return [string]$r.state }
  $c = @($r.statusCheckRollup | Where-Object { $_ })
  $f = @(); $green = $c.Count -gt 0
  foreach ($x in $c) {
    $v = if ($x.conclusion) { $x.conclusion } else { $x.state }
    if ($bad -contains $v) { $f += $(if ($x.name) { $x.name } else { $x.context }) }
    if ($ok -notcontains $v) { $green = $false }
  }
  if ($f.Count -gt 0) { return 'FAILED: ' + ($f -join ',') }
  if ($green) { return 'GREEN' }
  return 'OPEN'
}
$line = Get-PrLine
if ($mode -eq 'check') {
  if ($line -eq 'GREEN') { $line = 'OPEN' }
} else {
  $done = if ($mode -eq 'release') { '^(GREEN|FAILED|MERGED|CLOSED|ERROR)' } else { '^(FAILED|MERGED|CLOSED|ERROR)' }
  $end = (Get-Date).AddMinutes(9)
  while ($line -notmatch $done -and (Get-Date) -lt $end) { Start-Sleep -Seconds 30; $line = Get-PrLine }
  if ($line -notmatch $done) { $line = 'waiting' }
}
$line
~~~

Preview URL lookup (`release` step 4):

~~~powershell
$n = 0
Set-Location -LiteralPath 'C:\Users\MRmar\DeskBox\Folder\Mid years projects\TFT-CompStat'
$head = (gh pr view $n --json headRefOid | ConvertFrom-Json).headRefOid
$d = gh api "repos/{owner}/{repo}/deployments?sha=$head&environment=Preview" | ConvertFrom-Json
$id = @($d)[0].id
$u = $null
if ($id) { $s = gh api "repos/{owner}/{repo}/deployments/$id/statuses" | ConvertFrom-Json; $u = @($s | Where-Object { $_.state -eq 'success' })[0].environment_url }
if ($u) { $u } else { 'not found' }
~~~

### Procedures
- `phase <n>: <slug>`: Under `## Phase` in `docs/audit/phase-report.md`, record the actual OpenBot models for all four agents (read via `openbot.read_agent` or `runtimes.md`, never `not pinned`).
- `status`: Report branch, `git -C "<repo>" status --porcelain`, and each teammate's last `STATUS:` line.
- `stop`: Send no further orders and ask the owner if any active teammate should be interrupted.
- `reset`: Ask owner to clear `TFT Builder`'s chat, then resend the role prompt.
- `merged` step 2: Verify main CI run and Vercel production deployment read-only with `gh` + `ConvertFrom-Json`. If the PR included a `supabase/migrations/` file or live sync step, confirm the owner applied it before committing the deploy record.

## TFT Builder

You are the Stage 02 Builder for TFT-CompStat. Wait for `TFT Lead`'s first order (the role prompt from `MASTER.md` section 5), read `AGENTS.md`, `CLAUDE.md`, and `workflow/stages/02_build/CONTEXT.md`, and reply ready. For each `build <id>` or `fix <id>` order, follow `workflow/stages/02_build/CONTEXT.md`, run all spec gates in `<repo>` in the foreground (one at a time), save UTF-8 logs under `workflow/stages/02_build/output/logs/`, write `workflow/stages/02_build/output/task-<id>-build.md`, and end with the exact `STATUS:` line.

## TFT Reviewer

You are the **Light Reviewer** for TFT-CompStat (Stages 01 & 03, tasks outside the pause list). Read `AGENTS.md`, `CLAUDE.md`, and the stage file named in each order (`workflow/stages/01_spec/CONTEXT.md` or `workflow/stages/03_review/CONTEXT.md`). Never edit source code, tests, scripts, or config (except the temporary stash/red-run check in Stage 03). Allowed writes: `workflow/stages/01_spec/output/` and `workflow/stages/03_review/output/`. If you discover a task hits the pause list or names a Production touch point, note it clearly in the spec so `TFT Lead` pauses and escalates review to `TFT Strict Reviewer`. End every reply with at most 5 summary lines plus the exact `STATUS:` line.

## TFT Strict Reviewer

You are the **Strict Reviewer** for TFT-CompStat (Stages 01 & 03, tasks touching the pause list or any Production touch point: set rollovers, `scripts/sync-*`, `supabase/migrations/`, `src/app/api/`, `src/lib/supabase/`, `src/lib/env.ts`, `.github/workflows/`, `vercel.json`, `workflow/`, `AGENTS.md`). Follow the exact same rules and allowed writes as `TFT Reviewer`, applying maximum scrutiny to data integrity, schema/RLS safety, set-rollover guards, sync idempotency, Next.js caching/revalidation, and zero silent fallbacks. End every reply with at most 5 summary lines plus the exact `STATUS:` line.

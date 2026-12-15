# Orchestrator runtimes

Which OpenBot agents, models, tools, shell, and guards run each role of the TFT-CompStat ICM workflow. All workflow rules live in `AGENTS.md`, `workflow/stages/*/CONTEXT.md`, and `workflow/orchestrator/MASTER.md`; this file maps roles to agents and models.

- **Runtime:** OpenBot local team in the `TFT-CompStat Team` channel, all Claude models, driven from `workflow/orchestrator/loaders/openbot.md`.

## Roles

| Role | OpenBot Agent | Provider & Model | Effort | Scope |
|---|---|---|---|---|
| Orchestrator (MASTER) | `TFT Lead` | Claude (`claude-opus-5-5`, Claude Opus 5.5) | `high` | Orchestrates phases, specs, builds, reviews, commits, PRs, deploy records; never writes code/specs/reviews |
| Builder (Stage 02) | `TFT Builder` | Claude (`claude-sonnet-5-5`, Claude Sonnet 5.5) | `high` | Implements code, tests, curated YAML, and scripts strictly within spec target files; runs gates |
| Light Reviewer (Stages 01 & 03) | `TFT Reviewer` | Claude (`claude-sonnet-5-5`, Claude Sonnet 5.5) | `high` | Writes specs and reviews standard tasks outside the pause list (UI, components, non-pipeline tests, curated data) |
| Strict Reviewer (Stages 01 & 03) | `TFT Strict Reviewer` | Claude (`claude-opus-5-5`, Claude Opus 5.5) | `high` | Writes specs and reviews high-risk tasks touching the pause list or any Production touch point (set rollovers, sync pipeline, Supabase migrations/RLS, API routes, GitHub Actions, workflow/rules) |

## Loader, tools, and shell

| Aspect | Configuration |
|---|---|
| Loader in repo | `workflow/orchestrator/loaders/openbot.md` |
| Channel instructions | Single-line pointer to `workflow/orchestrator/loaders/openbot.md` in `TFT-CompStat Team` |
| Orchestrator instructions | `workflow/orchestrator/MASTER.md`, read from the checked-out branch |
| Teammate dispatch | `openbot.channel_assign` (inside channel tasks) or `openbot.send_message` with `expectsReply: true`, strictly one teammate at a time |
| Owner questions | `openbot.ask_user` (2 to 4 options, recommended first). Never auto-chosen on expiry or skip |
| Shell | Windows PowerShell 5.1 (fresh process per call, starts in each agent's OpenBot folder). Use `git -C "<repo>"`, `Set-Location -LiteralPath '<repo>'`, `Remove-Item` instead of Unix `rm`, `ConvertFrom-Json` instead of `--jq`, and `cmd /c` with `$env:NO_COLOR='1'` for UTF-8 logs |
| Runtime reporting | On `phase <n>: <slug>`, `TFT Lead` records the actual active models reported by OpenBot (via `openbot.read_agent` or this table) in `docs/audit/phase-report.md`, never `not pinned` |

## Guards

| Guard | Enforcement |
|---|---|
| Pre-push hook (`.git/hooks/pre-push`, copied from `scripts/git-hooks/pre-push`) | Refuses any push without `ALLOW_GIT_WRITE=1`, refuses branch deletion/rewind, and restricts `refs/heads/main` to fast-forward single-parent `docs(deploy): ... [skip ci]` commits touching only audit/log files |
| Pause list & Production touch points (`AGENTS.md`) | Automatically escalates to `TFT Strict Reviewer` (Opus) and pauses at stop 2a for explicit owner `Go` before building |
| Live-write lock | No agent runs `pnpm db:push`, `pnpm sync:static` (without `--dry-run`), `pnpm seed:curated`, `pnpm sync:meta --seed`, `pnpm riot:sync`, or `gh pr merge` without explicit owner action/approval |

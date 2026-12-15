<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# TFT CompStat - agent conventions and ICM workflow

The single rule file for every agent in this repo (`CLAUDE.md` imports it). It wins over any skill's or tool's defaults. Domain plans and data contracts live in `context/architecture.md` and `context/roadmap.md`.

## Project layout

- **Stack:** Next.js 16 (App Router, Cache Components), React 19, TypeScript (strict + `noUncheckedIndexedAccess`), Tailwind CSS v4, Zod 4, YAML, Vitest 5, ESLint 9, Knip 6, pnpm 12, Node 24.
- **Backend / Infra:** Supabase (Postgres + RLS), Vercel (`icn1`, daily Riot cron `/api/cron/sync`), GitHub Actions (`.github/workflows/ci.yml` and daily `sync-meta.yml`).
- **Data sources:** CommunityDragon (static data), MetaTFT (meta tiers, comps, BIS, augments, tooltips; also static data for a set in `METATFT_STATIC_SETS` while CommunityDragon lacks it, cross-checked against TFT Academy, with Riot Data Dragon icons), Riot API (player match sync).

| Path | What it is |
|---|---|
| `src/app/` | App Router pages, overview/comps/tiers/bis/augments/planner/me, and `api/` routes |
| `src/components/` | UI components and `planner/` interactive board |
| `src/lib/` | `curated/`, `planner/`, `riot/`, `static/`, `stats/`, `supabase/`, `sync/`, `env.ts`, `cache-tags.ts` |
| `scripts/` | Static/meta/BIS/openers/Riot sync scripts, `seed-curated.ts`, `rederive.ts`, `git-hooks/pre-push` |
| `data/curated/<setId>/` | Curated YAML files (tiers, BIS, augments, openers, meta-notes, `comps/*.yaml`) |
| `supabase/migrations/` | Timestamped SQL migrations (explicit grants + RLS required) |
| `context/` | `architecture.md` and `roadmap.md` (plans and data contracts) |
| `docs/audit/` | ICM bookkeeping: `task-ledger.md`, `phase-report.md`, `refactor-log.md` |
| `workflow/` | ICM orchestrator (`MASTER.md`, `runtimes.md`, `loaders/openbot.md`) and stage files (`01_spec`, `02_build`, `03_review`) |

## Commands and tiered verification gates

- `pnpm typecheck` (`next typegen && tsc --noEmit`)
- `pnpm lint` (`eslint`)
- `pnpm test` (`vitest run`) / `pnpm vitest run <file>`
- `pnpm knip`
- `pnpm check` (`pnpm typecheck && pnpm lint && pnpm test && pnpm knip`)
- `pnpm build` (`next build`; prerenders static pages against live Supabase read credentials in `.env.local`)
- Read-only script checks: `pnpm sync:static --dry-run`, `pnpm sync:meta --dry-run`

| Changed path | Required gates |
|---|---|
| Docs / markdown / comments only | Diff/scope check + zero em dashes in workflow/audit files |
| `src/` or `scripts/` logic or tests | Targeted `pnpm vitest run <related>` (red run + pass) + `pnpm check` + `pnpm build` |
| `data/curated/` YAML files | `pnpm check` (includes schema & patch-consistency tests) + `pnpm build` |
| `supabase/migrations/`, `src/app/api/`, `.github/workflows/`, `vercel.json` | Strict reviewer + `pnpm check` + `pnpm build` + explicit owner Production touch point checklist |

## Stop and ask first

Do none of these without the owner's explicit go-ahead in this session:

- Running any live database or external write command: `pnpm db:push`, `pnpm sync:static` (without `--dry-run`), `pnpm sync:static --allow-set-rollover`, `pnpm seed:curated`, `pnpm sync:meta --seed`, `pnpm sync:bis`, `pnpm sync:openers`, `pnpm riot:setup`, `pnpm riot:sync`, `pnpm riot:backfill`, `pnpm riot:purge`, `pnpm rederive`.
- Executing SQL against the live Supabase project or changing Supabase/Vercel/GitHub settings or secrets.
- Calling production `/api/cron/sync` or `/api/revalidate`.
- Running `git commit`, `git push`, `git merge`, `git rebase`, `git reset`, or any `gh` write command. Under ICM, `TFT Lead` has standing approval ONLY to commit APPROVED tasks on a `phase-NNN-<slug>` branch, push that branch and open a PR in `release`, and push the post-merge `docs(deploy): ... [skip ci]` record on `main`. Merging PRs is always the owner's.
- Reading or printing `.env.local` or any API key/secret.
- Adding dependencies or deleting files you did not create.

## Non-negotiables

- Read the relevant Next.js 16 guide in `node_modules/next/dist/docs/` before changing App Router, caching, or build code.
- Keep `context/architecture.md`, `context/roadmap.md`, and `AGY_LOG.md` (repo-relative paths only, `AGY-Task: <N>` trailer when updating `AGY_LOG.md`) current when a task changes contracts or ships a milestone.
- Never add hardcoded set/champion/item fallbacks that hide missing static/meta data (see Task 32 / architecture section 6.4).
- Never flip the active TFT set (`tft_sets.is_active`) unattended; set rollover requires explicit owner approval and matching `data/curated/<setId>/` files.
- Every new Supabase table migration needs explicit grants + RLS.
- Never use em dashes in workflow or audit files.

## ICM workflow

TFT-CompStat uses the 3-stage ICM workflow orchestrated in OpenBot (`workflow/orchestrator/MASTER.md` + `workflow/orchestrator/loaders/openbot.md`):

- **Roles:** `TFT Lead` (orchestrator, Claude Opus 5.5), `TFT Builder` (stage 02, Claude Sonnet 5.5), `TFT Reviewer` (light reviewer, stages 01 & 03, Claude Sonnet 5.5), `TFT Strict Reviewer` (strict reviewer, stages 01 & 03, Claude Opus 5.5).
- **One teammate at a time:** `TFT Lead` dispatches sequentially; Builder and Reviewers never run concurrently.
- **Pause after the spec (Pause list):** Any task whose description or spec Target files touch any path below, or whose Production touch points section is not `none`, MUST use `TFT Strict Reviewer` and pause at stop 2a for explicit owner `Go` before building:
  - `supabase/migrations/` and `src/lib/supabase/`
  - `src/app/api/` and `src/lib/env.ts` and `src/lib/cache-tags.ts`
  - `scripts/sync-static.ts`, `scripts/sync-meta.ts`, `scripts/seed-curated.ts`, `scripts/sync-bis.ts`, `scripts/sync-openers.ts`, `scripts/riot-*.ts`, `scripts/lib/`
  - `.github/workflows/` and `vercel.json` and `next.config.ts`
  - `scripts/git-hooks/`, `workflow/`, `AGENTS.md`, `CLAUDE.md`
- **Branching & Release:** All work happens on `phase-NNN-<slug>` branches cut from `main`. `TFT Lead` commits each APPROVED task on the phase branch, pushes and opens a PR with `gh pr create`, waits for green CI, and asks the owner to merge on GitHub with **Create a merge commit**.
- **Pre-push guard:** `scripts/git-hooks/pre-push` (copied to `.git/hooks/pre-push`) requires `ALLOW_GIT_WRITE=1`, blocks branch deletion/rewinds, and restricts direct pushes to `main` to fast-forward single-parent `docs(deploy): ... [skip ci]` deploy records touching only audit/log files.
- **Phase report:** `docs/audit/phase-report.md` belongs solely to `TFT Lead`. Uncommitted on phase branches; committed once per phase in the post-merge deploy record.

Full legacy session-log and GitHub issue conventions remain in `CLAUDE.md`.

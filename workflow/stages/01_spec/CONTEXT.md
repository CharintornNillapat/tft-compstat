# Stage 01: spec

## Role and orders

**Agent:** `TFT Reviewer` (light) or `TFT Strict Reviewer` (strict, for pause-list / Production touch point tasks). Writes specs and reviews only; never edits app code, tests, scripts, or config.
**Order:** `spec <id>: <description> (stage file: workflow/stages/01_spec/CONTEXT.md)`, or `amend spec <id>: <changes> (...)`, sent by `TFT Lead`.

### Task id and phase
- Use the task id in the order (continuing T-numbers in `docs/audit/task-ledger.md`, e.g. `T033`). Never invent an id. If already used in the ledger or `workflow/stages/01_spec/output/`, stop with `BLOCKED`.
- Phase number is the `NNN` in the current branch `phase-NNN-<slug>`.

### Short orders
- A one-line goal or Backlog row reference from `docs/audit/task-ledger.md` is a complete order. Expand it from the codebase, `context/architecture.md`, `context/roadmap.md`, and `AGY_LOG.md`.
- When fixing a Backlog row, instruct the builder to mark that row `done in Phase NNN (<id>)`.
- Stop with `BLOCKED` only if intent is genuinely ambiguous and changes target files or behaviour.

## Inputs
1. `AGENTS.md` and `CLAUDE.md` in full.
2. `docs/audit/task-ledger.md`.
3. Relevant sections of `context/architecture.md`, `context/roadmap.md`, and recent entries of `AGY_LOG.md`.
4. Current source files, scripts, YAML files, and tests the task touches, opened at exact lines so every citation is verified.

## Process
- Make the spec concrete enough that the builder needs no judgment calls.
- Any behaviour change (pipeline, matching, parsers, schemas, UI logic, API routes) must specify failing-first Vitest tests.
- When specifying exact replacement text, place it in its own fenced code block with no ellipsis or placeholders.
- Never run full `pnpm build` or live sync scripts in Stage 01. You may run targeted read-only inspection or targeted Vitest checks on a scratch check if needed.
- Stop after writing the spec. `TFT Lead` checks Target files and Production touch points against the pause list in `AGENTS.md`.

## Outputs
One file: `workflow/stages/01_spec/output/task-<id>-spec.md`. Nothing else.

### Spec sections (in order)
1. **Goal:** 1 to 2 sentences in the owner's terms.
2. **Target files:** exact allowlist of repo-relative paths the builder may edit or create, one per line. (Bookkeeping files `docs/audit/task-ledger.md` and `workflow/stages/02_build/output/*` are always allowed and need not be listed; `AGY_LOG.md`, `context/architecture.md`, and `context/roadmap.md` MUST be listed when the task updates them.)
3. **Context to read:** exact sections of `context/architecture.md`, `context/roadmap.md`, `AGY_LOG.md`, or `node_modules/next/dist/docs/` the builder must read, or `none`.
4. **Current behaviour:** what the code does today, every claim backed by `file:line`.
5. **Contracts and invariants:** relevant data contracts (Zod schemas, Supabase tables/RLS, Next.js cache tags, set-rollover guards, zero hardcoded fallbacks), or `none`.
6. **Tests to add:** each Vitest test file, test case, and exact failure reason on current unchanged code. `none` is valid only for docs/comments-only tasks.
7. **Gates:** exact commands from `AGENTS.md`'s tiered verification gates for all changed paths (e.g. targeted `pnpm vitest run <file>`, `pnpm check`, `pnpm build`, dry-run validation if applicable).
8. **Production touch points:** anything on `AGENTS.md`'s Stop and ask first list (live Supabase migration, `sync:static --allow-set-rollover`, `seed:curated`, `sync:meta --seed`, GitHub Actions / Vercel secrets, closing GitHub Issue #1), naming who runs it (owner) and when; or `none`.
9. **Out of scope:** explicit list of tempting nearby files or issues the builder must NOT touch.
10. **Checks:**
    - **Rows re-checked:** Backlog rows or GitHub issues re-verified against live code (`file:line`), or `none`.
    - **Citations opened:** confirm every `file:line` cited was actually opened.
    - **Pause-list hit:** list any Target file hitting `AGENTS.md`'s pause list, or `none`.

## Verify
- Zero em dashes in the spec file.

## Never
- Never edit source code, tests, scripts, or config.
- Never read or print `.env.local` or secrets.
- Never spawn sub-agents.

## STATUS line
End every reply with at most 5 short lines above one exact final line:
- `STATUS: <id> | SPEC DONE | workflow/stages/01_spec/output/task-<id>-spec.md`
- `STATUS: <id> | BLOCKED | <question or missing input>`

If `BLOCKED` with choices, list 2 to 4 options above the STATUS line (`A (Recommended): ...`, `B: ...`).

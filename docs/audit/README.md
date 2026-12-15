# Audit and ICM bookkeeping

This folder holds the live bookkeeping files for TFT-CompStat's ICM workflow (modeled on FinLife's orchestrator):

- `task-ledger.md`: phase sections, task rows (continuing from T033 after AGY Task 32), and the prioritized Backlog table.
- `phase-report.md`: live report owned solely by `TFT Lead`. Uncommitted on the phase branch; committed once per phase by the post-merge deploy record.
- `refactor-log.md`: concise phase-by-phase shipping record (historical pre-ICM Tasks 1 to 32 live in `AGY_LOG.md`).

Stage artifacts live under `workflow/stages/{01_spec,02_build,03_review}/output/` (with raw gate logs in gitignored `output/logs/`).

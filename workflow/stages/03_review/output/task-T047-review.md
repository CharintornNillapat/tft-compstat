# T047 review: dependency security upgrade plus Dependabot

## Round 1

### 1. Metadata

- **Task:** T047, phase 011 `dependency-security`, branch `phase-011-dependency-security` (HEAD `dae6165`, nothing committed)
- **Date:** 2026-12-22
- **Round:** 1
- **Reviewer role:** strict (pause-list files `next.config.ts` and `AGENTS.md`; production touch point: framework deploy on merge)
- **Verdict:** APPROVED
- **Target files:** `package.json`, `pnpm-lock.yaml`, `next.config.ts`, `.github/dependabot.yml` (new), `scripts/dependency-security.test.ts` (new), `AGENTS.md` (line 3), `context/architecture.md` (line 55), `README.md` (line 7)

### 2. Summary

The build upgrades `next` and `eslint-config-next` to 16.5.3, `react` and `react-dom` to 19.3.1, `zod` to ^4.6.7 and `vitest` to ^5.1.2, and refreshes the vulnerable transitive packages inside their ranges with no overrides; `pnpm audit` and `pnpm audit --prod` now report no known vulnerabilities. It turns off the Next.js agent upgrade reminders, aligns the managed `AGENTS.md` heading with 16.5.3, updates two version notes, and adds a Dependabot config plus a 13-test file that pins all of it. No file under `src/` changed.

### 3. Contracts and invariants

| Contract (spec section 5) | Result |
|---|---|
| Only the 6 `package.json` version lines change; no new direct dependency | Pass. `git diff -- package.json` shows exactly `next`, `react`, `react-dom`, `zod`, `eslint-config-next`, `vitest`; `packageManager` still `pnpm@12.3.4` |
| No `pnpm.overrides` | Pass. `overrides` count 0 in `package.json` and `pnpm-workspace.yaml`; `pnpm-workspace.yaml` unchanged |
| Installed versions | Pass. `node_modules`: next 16.5.3, react 19.3.1, react-dom 19.3.1, zod 4.6.7, vitest 5.1.2, eslint-config-next 16.5.3. Lockfile: vite 8.4.4, cross-spawn 7.1.2, sharp 0.35.6, source-map-js 1.3.0, typescript-eslint 8.76.0, minimatch 11.0.20 and 3.1.5, brace-expansion 1.1.22 and 5.1.6 |
| New lockfile packages are only those the upgrades pull in | Pass. Added names: `@next/safe-image-optimization` (and its 11 platform packages), `@isaacs/nonrecursive-glob-match`, `napi-windows-process-start-time`, `@rolldown/binding-wasm32-wasi`; removed: `siginfo`, `stackback`. No added `requiresBuild` or install script, so `allowBuilds` needs no change |
| No source edit under `src/` | Pass. `git status --porcelain` has no `src/` path |
| `next.config.ts` keeps `cacheComponents: true`, both `remotePatterns`, `minimumCacheTTL: 2_678_400`; adds only `experimental.agentUpgrade: false` | Pass. Diff is the 6-line `experimental` block; file equals the spec's code block byte for byte (CRLF aside). Smoke: an allowed Data Dragon URL returns `200 image/png`, a non-listed host (`example.com`) returns 400 |
| `.github/dependabot.yml` equals the spec; only opens pull requests; no auto-merge, registries, tokens or secrets | Pass. Byte-identical to the spec block; `grep -iE 'merge\|approve\|registries\|token\|password\|secret'` finds nothing |
| New test equals the spec | Pass. Byte-identical to the spec block |
| `AGENTS.md`, `README.md`, `context/architecture.md`: one named line each | Pass. 1 insertion and 1 deletion each, on `AGENTS.md:3` (`#` to `##`), `README.md:7` and `context/architecture.md:55` (16.3 to 16.5, 19.2 to 19.3) |
| No live writes; `.env.local` not read; `next dev` not run | Pass for this review: only install, audit, vitest, check, build and a local `next start` ran |
| Ledger row | Pass. New `## Phase 011: dependency-security` table with the T047 row, Commit cell empty, CRLF kept, no em dash on added lines |

### 4. Gates run

All in the foreground from the repo root (Git Bash, `NO_COLOR=1`), logs under `workflow/stages/03_review/output/logs/` (gitignored by `.gitignore:45`).

| # | Command | Result | Wall time | Exit | Log |
|---|---|---|---|---|---|
| 4 | `pnpm install --frozen-lockfile` | "Lockfile is up to date", supply-chain policy passed | under 1 s | 0 | `T047-install.log` |
| 5 | `pnpm audit` | "No known vulnerabilities found" | 1 s | 0 | `T047-audit.log` |
| 5 | `pnpm audit --prod` | "No known vulnerabilities found" | 1 s | 0 | `T047-audit-prod.log` |
| 6 | version grep plus `pnpm why` | 6 lines exactly as the spec; `pnpm@12.3.4` | 2 s | 0 | `T047-versions.log` |
| 7 | `pnpm vitest run scripts/dependency-security.test.ts` (twice, determinism) | 1 file, 13 passed, 0 failed, 0 skipped, both runs | 1 s, 2 s | 0 | `T047-targeted-1.log`, `T047-targeted-2.log` |
| 8 | `pnpm check` | typegen "Types generated successfully", tsc, eslint, knip clean; 67 files, 775 passed, 0 failed, 0 skipped | 24 s | 0 | `T047-check.log` |
| 9 | `NODE_ENV` check then `pnpm build` | `NODE_ENV=unset`; "Next.js 16.5.3 (Turbopack)", compiled, 39/39 static pages; the only `agentUpgrade` text is the experiments list line `⨯ agentUpgrade` (disabled), no upgrade reminder | 11 s | 0 | `T047-build.log` |
| 10 | spec smoke block on port 3047 (`next start`, killed in the same command) | slug `bodyguard-jax-seraphine`; `/`, `/comps`, `/comps/bodyguard-jax-seraphine`, `/bis`, `/me`, `/tiers/champions`, `/planner` all 200; `/_next/image` (Data Dragon trait icon from `/`) `200 image/png`; extra: non-listed host 400; port 3047 free before and after | about 15 s | 0 | `T047-smoke.log`, `T047-server.log` |
| 11 | `git status --porcelain`, `git diff --stat` | see section 5 Scope | | 0 | |
| 12 | `git ls-files --eol` plus a carriage-return byte count (`tr -cd '\r' \| wc -c`) | index `i/lf` for all 7 tracked files; CRLF kept in `next.config.ts` (24/24), `AGENTS.md`, `README.md`, `context/architecture.md`, `docs/audit/task-ledger.md`; LF in `package.json` (accepted by the spec), `pnpm-lock.yaml`, both new files and the build report | | 0 | |
| 13 | `LC_ALL=C grep -c $'\xe2\x80\x94'` | 0 in `.github/dependabot.yml`, `scripts/dependency-security.test.ts`, `next.config.ts`, the build report, and the added ledger lines; the existing em dashes in `AGENTS.md`, `README.md` and `context/architecture.md` are outside the edited lines | | 0 | |

Gates 1 to 3 (audit before, red run in place, upgrade commands) are build steps, not repeatable on the built tree; the red run was reproduced on a scratch copy (section 5).

### 5. Checks

- **Scope:** modified `AGENTS.md`, `README.md`, `context/architecture.md`, `next.config.ts`, `package.json`, `pnpm-lock.yaml` (targets), `docs/audit/task-ledger.md` (bookkeeping), `docs/audit/phase-report.md` (the Lead's); untracked `.github/dependabot.yml`, `scripts/dependency-security.test.ts` (targets), the spec and the build report. Nothing else. `.github/workflows/` unchanged. `git check-ignore -v` ignores none of the 8 target files or the ledger. `git status --porcelain` was identical before and after all gates.
- **Independent red run (scratch copy, no stash, per the Lead's order):** `git archive dae6165` extracted outside the repo, `.env*` removed, only `scripts/dependency-security.test.ts` added, `pnpm install --frozen-lockfile --ignore-scripts --prefer-offline` (next 16.3.4), then `pnpm vitest run scripts/dependency-security.test.ts`: exit 1, `Tests 9 failed | 4 passed (13)`. Failing: the next 16.4.5, zod 4.6.6 and vitest 5.0.3 floors; `turns off the Next.js agent upgrade reminders`; the 5 `.github/dependabot.yml` tests. Matches the spec and the build report. Log `T047-red.log`, install log `T047-red-install.log`. Scratch copy deleted afterwards.
- **Citations:** spec code blocks compared byte for byte with the three written files; spec line references `package.json:31-53`, `AGENTS.md:3`, `README.md:7`, `context/architecture.md:55` match the diff.
- **Builder deviations:** (1) gate 12 `grep -c $'\r'` counts every line in Git Bash; this is a spec slip (mine), and the byte count above confirms the Builder's Python result. Accepted. (2) `minimatch` 11.0.20 instead of 11.0.19: a newer patch inside the range, audit clean, allowed by spec section 5. Accepted.
- **Pause list:** `next.config.ts` (D4) and `AGENTS.md` (D5) changed exactly as the spec states, both forced by the upgrade and covered by the owner order of 2026-12-22. No other pause-list path changed.
- **`context/*.md` sync:** `context/architecture.md:55` and `README.md:7` now name Next.js 16.5 and React 19.3. `AGY_LOG.md` is not in scope.

### 6. Not verified

- The Vercel production deploy of Next.js 16.5.3 on merge and the post-deploy URL check (spec section 8): happens only after the owner merges.
- GitHub's own parsing of `.github/dependabot.yml` and the first Dependabot pull requests: only visible once the file is on `main`.
- The expected red CI `pnpm build` on Dependabot pull requests (D6, no secrets): not exercised here.
- `next dev` and the `AGENTS.md` no-diff claim of D5: not run by rule; the spec author compared the 16.5.3 managed block in the tarball during Stage 01.

### 7. Blocking

None.

### 8. Non-blocking

- [follow-up] D6: make the `/me` header build its admin client lazily so CI no longer needs `SUPABASE_SERVICE_ROLE_KEY`, then add only the URL and anon key as Dependabot secrets. Needs a Backlog row.
- [follow-up] After the merge, confirm on GitHub that Dependabot accepted the config (no config error on the repo's Dependabot page) and read the CI result of its first pull request.
- [nit] Spec gate 12 and 13 commands: `grep -c $'\r'` is unreliable in Git Bash; future specs should use `tr -cd '\r' < file | wc -c` (gate 13 was already corrected in the spec).
- [nit] The test title "after the daily sync window" is vaguer than the Dependabot comment, which names the two daily syncs (10:00 and 11:17 Thai time). Cosmetic.
- [nit] Spec section 5 lists the new transitive packages but omits `@rolldown/binding-wasm32-wasi` (optional wasm binding via vite) and the removal of `siginfo` and `stackback`. No effect.

### 9. Rule candidates

- [generic] In Git Bash on this machine, count carriage returns with `tr -cd '\r' < file | wc -c` and em dashes with `LC_ALL=C grep -c $'\xe2\x80\x94' file`; `$'\r'` and `$'\u2014'` in `grep` patterns do not behave as expected.

APPROVED

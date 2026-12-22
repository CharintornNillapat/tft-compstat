# Phase report

## Phase
Phase 11: dependency-security (branch `phase-011-dependency-security`, cut from `main` at `dae6165` on 2026-12-22).
Goal: clear the known critical and high advisories in the production dependencies and stop them from piling up again. The 2026-12-21 Lead audit found `pnpm audit` at 43 advisories (5 critical, 12 high, 24 moderate, 2 low). The critical ones in `next` 16.3.4 hit code the site really uses: image optimization (`next/image`, 5 imports), `use cache`, and Server Actions (`refreshMyMatches` on `/me`). The repo has no Dependabot config, so nothing flagged the drift.
Models: `TFT Lead` claude-opus-5-5, `TFT Builder` claude-sonnet-5-5, `TFT Reviewer` claude-sonnet-5-5, `TFT Strict Reviewer` claude-opus-5-5 (from `workflow/orchestrator/runtimes.md`).

## Tasks
- T047 (owner 2026-12-22 "จัดงานที่ต้องแก้ด่วนแล้วดำเนินงานแก้ตามคำแนะนำของคุณได้เลยไม่ต้องถามฉัน", on the Lead audit proposal "phase 11: dependency-security" and "task next: อัปเดต next, react, zod ให้พ้นช่องโหว่ และเพิ่ม Dependabot (strict) (pause after spec)"): upgrade `next`, `react`, `react-dom`, `zod` and related packages past the published advisories, and add a Dependabot config; Lead order: strict.

| Task | Sha | Reviewer | Rounds | Result |
|---|---|---|---|---|
| T047 | `ff929b8` | TFT Strict Reviewer | 1 | APPROVED, 0 blocking |

## Owner questions
- 2026-12-22, T047 stop 2a (spec `workflow/stages/01_spec/output/task-T047-spec.md`, pause-list hits `next.config.ts` and `AGENTS.md:3`, both forced by the upgrade): not asked, covered by the owner order of 2026-12-22 (do not ask). Spec decisions D1 to D7 taken by the Strict Reviewer as the safest option with the alternative recorded: D1 next 16.5.3, D2 react and react-dom 19.3.1, D3 zod ^4.6.7, vitest ^5.1.2, eslint-config-next 16.5.3 and in-range transitive updates with no overrides, D4 `experimental.agentUpgrade: false`, D5 `AGENTS.md:3` heading level to match the 16.5.3 managed block, D6 Dependabot gets no secrets (CI build expected red on its PRs, the Lead runs the gates locally before the owner merges one), D7 weekly Monday 12:00 Asia/Bangkok, npm limit 2, actions limit 1, 7-day cooldown, no auto-merge.

## Decisions
- 2026-12-22, owner "ไม่ต้องถามฉัน" (do not ask me, go ahead on the Lead's recommendations): the Lead treats this as the owner's `go` at stop 2a for T047 and as the owner's `release` order once T047 is APPROVED and committed. Merging the PR stays with the owner on GitHub. Stops 2b and 2d still apply (a BLOCKED item, a red gate with no clear cause, or anything live or irreversible).
- 2026-12-22, preflight: the installed `.git/hooks/pre-push` differs from `scripts/git-hooks/pre-push` by line endings only (working copy CRLF, installed LF, same content after removing CR); treated as passing. Root cause is the missing `.gitattributes` (T036).

## Unsure or unverified
- The advisory list comes from `pnpm audit` on 2026-12-21; whether Vercel's platform already blocks any of them was not checked.

## Follow-ups
- T047 review: make the `/me` header build the admin client lazily so CI no longer needs the service-role key, then give Dependabot only the Supabase URL and anon key.
- Done 2026-12-22: check that GitHub accepted `.github/dependabot.yml` (Insights, Dependency graph, Dependabot) and read the first Dependabot pull request; its CI build is expected red without secrets (D6), so the Lead runs the gates locally before the owner merges one.

## Gates
- Close 2026-12-22 (owner `record`): `main` = `origin/main` = `9f1152a`, tree clean, phase branch deleted locally. Open pull requests: Dependabot #14 and #15 only. Phase 11 closed.
- Post-merge 2026-12-22: PR #13 merged at 02:45 UTC as `e8feca5` (merge commit, parents `dae6165` and `ff929b8`). CI on `main` success, Vercel production success. Live read-only GETs on https://tft-compstat.vercel.app: `/`, `/comps`, `/comps/bodyguard-jax-seraphine`, `/bis`, `/me`, `/tiers/champions`, `/planner` all 200 (0.5 to 1.1 s), `/_next/image` 200 image/png, `/comps` still "Updated Dec 21, 2026". Dependabot read the config: 4 "Dependabot Updates" runs succeeded and opened PR #14 (npm-minor-and-patch, 8 updates) and PR #15 (npm-major: eslint 10, supabase CLI 3, typescript 7).
- Dependabot PR checks: #14 passes typecheck, lint and test and fails only at Build (`Invalid Supabase (public) environment variables`), as D6 expects. #15 fails at lint: `typescript-eslint does not support TS 7.0`, a real incompatibility; do not merge it.
- Release 2026-12-22 (owner order of 2026-12-22 covers `release`): branch pushed, PR #13 opened; checks `check`, Vercel and Vercel Preview Comments all SUCCESS, mergeable CLEAN. Waiting for the owner to merge with Create a merge commit.
- T047 build (Builder) and review (Strict Reviewer, rerun independently): frozen install ok; `pnpm audit` 43 (5 critical, 12 high) to 0 and `--prod` 22 to 0; red 9 failed / 4 passed on a scratch copy, green 13/13; `pnpm check` 775/775 in 67 files, typegen, tsc, eslint and knip clean; `pnpm build` 39/39 with no agent upgrade reminder; local smoke on port 3047: 7 pages 200, `/_next/image` 200 image/png, a disallowed host 400, port freed. Accepted deviations: gate 12 line endings checked by byte count (spec slip), minimatch 11.0.20 (in-range patch).
- T047 spec (Strict Reviewer scratch trial, outside the repo): `pnpm audit` 43 to 0 and `--prod` 22 to 0, new test red 9 failed / 4 passed then 13/13, typecheck, lint and knip exit 0, tests 775/775 in 67 files. Build and smoke check left to the Builder.
- Preflight 2026-12-22: `main` = `origin/main` = `dae6165`, tree clean, pre-push hook matches (line endings aside), `gh` signed in, pnpm 12.3.4.

## Suggested next work
- Dependabot PR #14 (8 minor and patch updates): the Lead checks out its branch read-only, runs install, audit, `pnpm check`, `pnpm build` and the local smoke check, and reports; the owner then merges it on GitHub.
- Dependabot PR #15 (eslint 10, supabase CLI 3, typescript 7): close it on GitHub; it cannot pass until typescript-eslint supports TS 7 (ledger follow-up). Optionally ignore the typescript major in `.github/dependabot.yml`.
- Phase 12 stability (strict, pause after spec), from the 2026-12-21 audit: lazy `/me` admin client so CI and Dependabot builds need no service-role key; single-call set switch in `scripts/sync-static.ts` `writeSnapshot` (database function); `error.tsx` and `loading.tsx`; security headers (CSP, X-Frame-Options, nosniff, Referrer-Policy).
- Small tests and CI: `writePrepared` write-level test, `actionlint` in CI, `planPatchRelease` test, BIS and augment patch-consistency (ledger rows 42, 51, 52).
- Cleanup: T036 `.gitattributes`, stale Set 18 comments, `context/architecture.md:392`, `/me` match count via `count` instead of fetching ids.

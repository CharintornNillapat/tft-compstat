# T040 spec: `sync-meta.yml` "Check for changes" must see new files in `data/curated`, so runbook L2 builds and commits the Set 19 files

Phase 003 (`phase-003-set-19-publish`, cut from `main` at `cb63669`). Strict. Pause after spec (stop 2a). Fixes ledger Backlog row 22 (`docs/audit/task-ledger.md:22`). The only live step is the owner's, after merge (runbook L2 rerun, or the next scheduled run).

## 1. Goal

The daily job (`.github/workflows/sync-meta.yml`) decides whether to build and commit with `git diff --quiet -- data/curated` (`sync-meta.yml:96`). `git diff` never lists untracked files. On the L2 run every Set 19 file was new and no Set 18 file changed, so the step printed `data/curated is unchanged; nothing to build or commit.`, the build and the commit were skipped, and `data/curated/19/` never reached `main`. `/augments`, `/bis` and the openers still read Set 18 files. Make the check count new, modified and deleted files under `data/curated`, and print what it found. Nothing else in the job changes.

### Evidence gathered for this spec (2026-12-15, read-only)

- Run 49535387233 (workflow_dispatch on `main` at `1ea2f5d`, conclusion success): every sync step passed; "Check for changes" passed; "Build against the changed files" and "Commit and push data/curated changes" were skipped. Its log has `Wrote data/curated/19/augment-tiers.yaml.`, `Wrote 2 tier lists and 25 comps.`, `Seeded 4 tier lists and 54 comps.`, `Wrote data/curated/19/champion-bis.yaml.`, `... data/curated/19/openers.yaml successfully.`, then `data/curated is unchanged; nothing to build or commit.`
- `origin/main` and the branch track only `data/curated/18` (35 files, `git ls-files data/curated`). `data/curated/19` does not exist locally.
- Reproduced in a throwaway git repo outside this repo (Git Bash, git 2.55):

| Tree state | `git diff --quiet -- data/curated` | `git status --porcelain --untracked-files=all -- data/curated` |
|---|---|---|
| clean | unchanged | empty (unchanged) |
| only new files under `data/curated/19/` | **unchanged (the bug)** | `?? data/curated/19/comps/c.yaml`, `?? data/curated/19/item-tiers.yaml` |
| one tracked file modified | changed | ` M data/curated/18/a.yaml` |
| one tracked file deleted | changed | ` D data/curated/18/a.yaml` |
| a change outside `data/curated` only | unchanged | empty (unchanged) |

- `git add data/curated` (`sync-meta.yml:113`) already stages new and deleted files under the path: in the reproduction it staged `A data/curated/19/...` and `D data/curated/18/a.yaml`. Production agrees: bot commits added files whenever some tracked file also changed (`2d13671` on 2026-12-01 added `data/curated/18/comps/blossom-ahri.yaml` and deleted `juggernaut-zyra-nidalee.yaml`; `44afa2b` and `af948e7` likewise). So the bug only bites on a day when every change is a new file, which is exactly a new set folder (or, rarely, a day whose only change is a new comp).
- Same pattern elsewhere: the repo has only two workflows. `ci.yml` has no git change check. `sync-meta.yml:96` is the only `git diff --quiet`. `scripts/git-hooks/pre-push:55` uses `git diff-tree ... --name-status` on commits (a list of committed files, not the working tree), runs only on machines that copied it into `.git/hooks/`, and never runs on the Actions runner. No other script uses `git diff`, `git status` or `git ls-files`.
- The bot push does not start `ci.yml`. `sync-meta.yml:56-58` checks out with the default workflow token, and GitHub starts no workflow for a push made with that token. `gh run list --commit` for the bot commits `2d13671` and `73ec1fa` shows no "CI" run (only the later scheduled sync runs at `2d13671`).
- The local `bash` on this machine is the WSL launcher (`C:\Users\MRmar\AppData\Local\Microsoft\WindowsApps\bash.exe`), so a Vitest test that shells out to `bash` is not portable here (D1 C).

### Decisions for the owner at stop 2a

The builder builds every option marked (Recommended) unless the owner picks otherwise at stop 2a. Any other pick sends this spec back to Stage 01 for an amendment first.

| # | Decision | A (Recommended) | B | C |
|---|---|---|---|---|
| D1 | How to test a workflow that cannot run from the branch | New `scripts/sync-meta-workflow.test.ts`: parses `sync-meta.yml` with `yaml` and pins the check command, the `if:` gates and the `git add`; plus one test that runs plain `git` (no shell) in a temp repo to pin the git behaviour the fix relies on. The builder also runs the exact new step text with `bash -e` (Git Bash) in a throwaway repo outside this repo and records the output. | Only the one-off Git Bash reproduction, recorded in the build file. No test in the repo, so a later edit back to `git diff` goes unnoticed. | A Vitest test that runs the step text through `bash` in a temp repo. Closest to the runner, but `bash` on this machine is the WSL launcher, so `pnpm check` would fail or need a skip locally. |
| D2 | The commit step's `git add data/curated` | Keep it unchanged. It already stages new, modified and deleted files under the path (reproduction and bot commit `2d13671`). | Change it to `git add -A -- data/curated`. Same result, reads more explicit, one more changed line in a workflow. | |
| D3 | How the Set 19 files reach `main` after merge | The owner reruns runbook L2 by hand on `main` after the merge (and after the Vercel deploy of the merge is ready), outside 02:30 to 03:45 UTC. Checked the same day against section 8. | Wait for the next scheduled run (03:00 UTC, 10:00 Bangkok). Same live writes, no manual step, results a day later. | |

Decided in this spec, not an owner choice: the check prints `data/curated changed:` and the file list, so the next L2 log shows exactly what was built and committed; the header comment names new files.

## 2. Target files

```
.github/workflows/sync-meta.yml
scripts/sync-meta-workflow.test.ts
docs/runbooks/set-19-rollover.md
context/architecture.md
AGY_LOG.md
docs/audit/task-ledger.md
```

One new file (the test). No dependency (`yaml` and `vitest` are already used), no migration, no secret, no `data/curated/` file, no `src/` file, no other script. The reproduction folder (D1 A) lives in the builder's own OpenBot folder, outside the repo, and is deleted.

## 3. Context to read

- `.github/workflows/sync-meta.yml` (all 144 lines), `.github/workflows/ci.yml` (all).
- `docs/runbooks/set-19-rollover.md`: L2 (lines 112 to 121), Check (lines 141 to 148), If L2 fails (lines 150 to 152).
- `context/architecture.md:1348` (the daily workflow paragraph in §10).
- `src/lib/curated/patch-consistency.test.ts` (all 80 lines) and `src/lib/sync/patches.ts:23-24`, for the CI note in section 8.
- `src/lib/curated/curated-files.ts:26-47` (`readNewestCuratedFile`: per file, the highest set folder that has it).
- `AGY_LOG.md`: Conventions (lines 5 to 24) and the T039 entry (lines 28 to 41) for the entry shape.
- `node_modules/next/dist/docs/`: none (no App Router, caching or build change).

## 4. Current behaviour

- `sync-meta.yml:7-10`: header comment, "If that changed anything under data/curated/, `pnpm build` must pass ...".
- `sync-meta.yml:93-101`: the check.

```yaml
      - name: Check for changes
        id: diff
        run: |
          if git diff --quiet -- data/curated; then
            echo "data/curated is unchanged; nothing to build or commit."
            echo "changed=false" >> "$GITHUB_OUTPUT"
          else
            echo "changed=true" >> "$GITHUB_OUTPUT"
          fi
```

- `sync-meta.yml:106-108`: `pnpm build`, only `if: steps.diff.outputs.changed == 'true'`.
- `sync-meta.yml:110-119`: commit and push, same `if:`; `git add data/curated` (113), bot identity, `git commit -m "chore(auto): daily meta, bis, and openers sync"`, `git pull --rebase origin main`, `git push origin HEAD:main`.
- `sync-meta.yml:127-143`: `if: failure()` opens or comments on a `sync-failure` issue.
- `ci.yml:53-57`: `pnpm check` then `pnpm build`, on pushes to `main` and on PRs.
- `src/lib/curated/patch-consistency.test.ts:23-31,46`: picks the highest set folder (today 18). `:48`: reads `meta-notes.yaml`, `champion-tiers.yaml`, `item-tiers.yaml`, `openers.yaml` from it. `:63-79`: needs `PATCH_RELEASES` to hold that set's patch. `src/lib/sync/patches.ts:23-24`: the newest entries are `18.1` and `18.2`; there is no set 19 entry.

## 5. Contracts and invariants

- A run where something under `data/curated` is new, modified or deleted sets `changed=true`, builds, and commits. A run where nothing under `data/curated` changed sets `changed=false` and skips both, as today. Changes outside `data/curated` never count (as today).
- The output key stays `changed` and the step id stays `diff`, so the two `if:` lines at `sync-meta.yml:107` and `:111` stay as they are.
- Order, secrets, permissions, concurrency, the build gate, the commit message, `git pull --rebase` and the failure issue step are unchanged.
- The step runs under the Actions default `bash -e`, so a failing `git status` fails the step and the failure issue step reports it (today a `git diff` error was read as "changed").

### Builder steps (exact changes)

### 5.1 The check (`.github/workflows/sync-meta.yml`)

Replace lines 93 to 101 with:

```yaml
      # `git status`, not `git diff`: a file the sync creates (a new set folder, a new comp) is
      # untracked, and `git diff` never lists untracked files. That is how run 49535387233
      # wrote data/curated/19/ and committed none of it (T040).
      - name: Check for changes
        id: diff
        run: |
          changes=$(git status --porcelain --untracked-files=all -- data/curated)
          if [ -z "$changes" ]; then
            echo "data/curated is unchanged; nothing to build or commit."
            echo "changed=false" >> "$GITHUB_OUTPUT"
          else
            echo "data/curated changed:"
            echo "$changes"
            echo "changed=true" >> "$GITHUB_OUTPUT"
          fi
```

Replace line 7 with:

```yaml
# If that changed, added or deleted anything under data/curated/, `pnpm build` must pass against the new files
```

Lines 8 to 10, 103 to 119 and everything else stay byte for byte (D2 A). With D2 B, line 113 becomes `          git add -A -- data/curated` and nothing else changes.

### 5.2 Docs

`docs/runbooks/set-19-rollover.md`, L2: replace lines 120 and 121 with:

```markdown
4. Runs "Check for changes". Since T040 it prints `data/curated changed:` and one line per file; the new Set 19 files show as `?? data/curated/19/...` (augment tiers, BIS, champion and item tiers, openers, and each comp). Before T040 it printed `data/curated is unchanged; nothing to build or commit.` here and skipped steps 5 and 6 (run 49535387233).
5. Runs `pnpm build` against the new `data/curated/19/` files.
6. Commits them to `main` as `chore(auto): daily meta, bis, and openers sync`, which redeploys Vercel.
```

`docs/runbooks/set-19-rollover.md`, Check: replace line 146 with:

```markdown
- `main` CI can stay red on `src/lib/curated/patch-consistency.test.ts` until T034 adds patch 19.1. That is expected. Once `data/curated/19/` is on `main`, the test reads Set 19, so its message changes to a missing `{ set: 19, patch: "19.1", ... }` line in `src/lib/sync/patches.ts`. The bot's push starts no CI run by itself (a push made with the workflow's own token starts no workflow), so this shows on the next PR or push.
```

`context/architecture.md:1348`: after the sentence `The push redeploys Vercel.` insert, separated by one space:

```markdown
A change counts when `git status --porcelain --untracked-files=all -- data/curated` lists anything, so a file the sync creates (a new set folder or a new comp) is built and committed like a changed or deleted one; the earlier `git diff --quiet` never saw new files and kept `data/curated/19/` off `main` after run 49535387233 (T040). The push uses the workflow's own token, so it starts no `ci.yml` run.
```

`AGY_LOG.md`: a new newest entry `## Task T040: sync-meta.yml change check sees new files` in the T039 entry's shape, `AGY-Task: T040`, `Roadmap: none (team task T040, phase-003-set-19-publish; row in docs/audit/task-ledger.md)`, repo-relative paths only, with the gate results and the owner's picks. `Not done`: the owner's L2 rerun (or the next scheduled run) and the production checks in this spec's section 8.

`docs/audit/task-ledger.md`: add the T040 row under a new `## Phase 003: set-19-publish` section in the Phase 002 table shape, and set Backlog row 22's status to `done in Phase 003 (T040)`. Leave row 13 and the follow-up at row 23 as they are (they close after the production check).

## 6. Tests to add (red first)

New file `scripts/sync-meta-workflow.test.ts` (inside the Vitest `include`, `vitest.config.ts`). Read the workflow with `readFileSync(path.join(process.cwd(), ".github", "workflows", "sync-meta.yml"), "utf8")`, parse with `parse` from `yaml`, and find steps by `name` in `jobs.sync.steps`. A missing step fails with a message naming it.

`describe("sync-meta.yml: change check")`:
1. "counts untracked files under data/curated": the "Check for changes" step's `run` contains `git status --porcelain --untracked-files=all -- data/curated` and does not match `/git diff/`. Red: the `run` holds `git diff --quiet -- data/curated` (the `toContain` fails).
2. "builds and commits only when the check says changed": the check step's `id` is `diff`, and "Build against the changed files" and "Commit and push data/curated changes" both have `if` equal to `steps.diff.outputs.changed == 'true'`. Passes today; guards the output name.
3. "stages new and deleted files with the commit": the commit step's `run` contains `git add data/curated` (D2 B: `git add -A -- data/curated`). Passes today; guards D2.

`describe("git: the behaviour the change check relies on")`, one test with a 20 s timeout:
4. "git status lists a new, a modified and a deleted file under the path, and nothing else": in a folder from `mkdtempSync(path.join(os.tmpdir(), "t040-"))`, run `git` with `execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] })` (no shell): `init`, write `data/curated/18/a.yaml` and `data/curated/18/b.yaml`, `add -A`, `-c user.name=t -c user.email=t@example.com -c commit.gpgsign=false commit -m base`. Then:
   - `status --porcelain --untracked-files=all -- data/curated` is `""`; after writing `other.txt` at the root it is still `""`.
   - Write `data/curated/19/comps/c.yaml`. `diff --quiet -- data/curated` exits 0 (does not throw): this is the bug. The status output (split into lines, `filter(Boolean)`) equals `["?? data/curated/19/comps/c.yaml"]`.
   - Change `a.yaml` and delete `b.yaml`. The status lines, sorted, equal `[" D data/curated/18/b.yaml", " M data/curated/18/a.yaml", "?? data/curated/19/comps/c.yaml"]`.
   - `add data/curated`, then `diff --cached --name-status`: its lines include `A\tdata/curated/19/comps/c.yaml`, `D\tdata/curated/18/b.yaml` and `M\tdata/curated/18/a.yaml`, and none for `other.txt`.
   - Remove the folder in `finally` with `rmSync(dir, { recursive: true, force: true })`.
   Passes today; pins the git behaviour of steps 5.1 and D2.

Only test 1 is red before the change. That is enough: it is the only line that changes behaviour; tests 2 to 4 guard what the fix depends on.

## 7. Gates

`AGENTS.md:48`: `.github/workflows/` needs the strict reviewer, `pnpm check`, `pnpm build` and the owner's production checklist.

1. Red run: `pnpm vitest run scripts/sync-meta-workflow.test.ts` on the unchanged workflow: test 1 fails for the reason above; tests 2 to 4 pass.
2. Same command after the change: 4/4 pass.
3. Step reproduction (D1 A), in Git Bash (`C:\Program Files\Git\bin\bash.exe`, never the WSL `bash`), in a new folder inside the builder's own OpenBot folder:
   - Make a git repo with one committed `data/curated/18/a.yaml`. Extract the check step's `run` text from the changed `sync-meta.yml` with `node` and `yaml` into `step.sh`, and the old text from `git show HEAD:.github/workflows/sync-meta.yml` into `old.sh`.
   - Add only `data/curated/19/x.yaml`. Run each with `GITHUB_OUTPUT=<folder>/out.txt bash -e <script>`. Expect: `old.sh` prints `data/curated is unchanged; nothing to build or commit.` and writes `changed=false`; `step.sh` prints `data/curated changed:` and `?? data/curated/19/x.yaml` and writes `changed=true`.
   - Clean tree: `step.sh` prints the unchanged line and writes `changed=false`. Modified file and deleted file: `changed=true` with ` M` and ` D` lines.
   - Paste the outputs into the build file, then delete the folder. `git status` in the repo must show only this task's files and the Lead's `docs/audit/phase-report.md`.
4. `pnpm check`. Expected: typecheck, lint, knip pass; tests pass except the 3 older `src/lib/curated/patch-consistency.test.ts` failures (T034). Any other failure is a fail.
5. `pnpm build` passes (no source change; required by `AGENTS.md:48`).
6. YAML still parses: covered by tests 1 to 3 (they parse the whole file). No new tool (no `actionlint`: a new dependency is stop-and-ask).
7. No sync script, no `gh` command and no workflow run in this task.
8. Zero em dashes in the workflow comment, the `AGY_LOG.md` entry, the runbook lines, the architecture sentence and the ledger rows added by this task.

## 8. Production touch points

- **Owner, after merge (D3 A): runbook L2 rerun.** GitHub, Actions, "Sync static, meta, BIS, and openers", Run workflow, branch `main`. Never start it on `phase-003-set-19-publish` or any other branch: the commit step runs `git pull --rebase origin main` and `git push origin HEAD:main`, so a run from a branch would push that branch's unmerged commits straight onto `main`. Not between 02:30 and 03:45 UTC (runbook line 88). The run repeats the live writes the owner already ran in L2 (`sync:static` upsert, `sync:meta --seed` into Supabase with revalidation); both are idempotent upserts.
- **What the log should show:**
  - The sync steps as in run 49535387233 (runbook L2 step 2 lines).
  - "Check for changes": `data/curated changed:` and `?? data/curated/19/...` lines for `augment-tiers.yaml`, `champion-bis.yaml`, `champion-tiers.yaml`, `item-tiers.yaml`, `openers.yaml` and about 25 `comps/*.yaml` (counts can move with the feed). No ` M` or ` D` line for `data/curated/18/` is expected (the job writes only the active set). If the step prints `data/curated is unchanged`, stop: the fix did not land on `main`.
  - "Build against the changed files" runs and passes (T039 built 43/43 routes).
  - "Commit and push data/curated changes" runs; the new commit `chore(auto): daily meta, bis, and openers sync` on `main` adds files under `data/curated/19/` only.
  - If the build fails: nothing is committed, the run is red and the failure issue step comments on the open `sync-failure` issue (#1). Supabase already holds Set 19 lists and comps; runbook "If L2 fails" applies, and the build log goes to the team.
- **After the push:** the Vercel production deployment of the bot commit succeeds. Then `/augments` shows Set 19 augments (the T037 follow-up, `docs/audit/task-ledger.md:18`: count and icon coverage against `Augments for set 19 from MetaTFT's lookup (Data Dragon icons for 345 of 367).`), the `All That Shimmers+` icon loads (`docs/audit/task-ledger.md:23`), `/bis` shows Set 19 champions, and the openers on `/` name Set 19 comps. The patch brief and header pill on `/` still come from `data/curated/18/meta-notes.yaml` (no Set 19 `meta-notes.yaml` exists; `curated-files.ts:26-47` falls back per file), so they still say Set 18 and 18.2 until T034.
- **CI after the first commit of `data/curated/19/`:** the bot push itself starts no `ci.yml` run. The next PR or human push to `main` runs `pnpm check` against Set 19: `patch-consistency.test.ts` then reads folder 19, where `meta-notes.yaml` is absent and the tier lists and openers come from one feed. Expected: tests 2 and 3 fail (`PATCH_RELEASES` has no set 19 entry, `patches.ts:23-24`), with the message `add { set: 19, patch: "19.1", released: "YYYY-MM-DD" } to src/lib/sync/patches.ts`; test 1 fails too only if `item-tiers.yaml` or `openers.yaml` name another patch than `champion-tiers.yaml` (19.1 in the T039 rehearsal). So the known red goes from 3 failures (18.2 vs 18.7) to 2 or 3 with new messages. Still T034. Every other curated test reads a fixed `data/curated/18/` path and is unaffected. `pnpm build` in CI and on Vercel reads the Set 19 files the sync build already passed.
- **TFT Lead's post-merge record:** if the bot commit lands before the `docs(deploy): ... [skip ci]` record is pushed, the record must be made on top of the updated `origin/main` (fast-forward only, `scripts/git-hooks/pre-push:44-45`). The bot's own push is not checked by that hook (it runs only on machines that installed it).
- No migration, no secret, no Vercel or GitHub setting changes. GitHub Issue #1 stays open until a scheduled run is green (T035, owner's call).

## 9. Out of scope

- Any `data/curated/` file, adding Set 19 `meta-notes.yaml`, and removing Set 18 files.
- Patch labels: `src/lib/sync/patches.ts`, `meta-notes.yaml`, `src/lib/curated/patch-consistency.test.ts` (T034).
- The other workflow steps, `ci.yml`, the pre-push hook, and running the workflow or any sync script.
- The stale comps row (`docs/audit/task-ledger.md:14`). Note for it, not checked: before T040, a day whose only change was a new comp file would also have skipped the commit; most days a tracked file also changed, so new comps were committed (`2d13671`).
- The CommunityDragon fallback follow-up (`docs/audit/task-ledger.md:17`) and the T039 follow-ups at rows 24 and 25.

## 10. Checks

- **Rows re-checked:** `docs/audit/task-ledger.md:22` against `sync-meta.yml:93-101,113` and run 49535387233 (still true; reproduced, table in section 1). `docs/audit/task-ledger.md:13` (L2 sync passes, commit skipped: true). Rows 18 and 23 (open; checked by the owner after the push).
- **Citations opened:** `.github/workflows/sync-meta.yml` (1-144), `.github/workflows/ci.yml` (1-58), `scripts/git-hooks/pre-push` (1-62), `src/lib/curated/patch-consistency.test.ts` (1-80), `src/lib/sync/patches.ts` (23-24), `src/lib/curated/curated-files.ts` (1-47), `scripts/sync-openers.ts` (76-167, the `patch` lines), `scripts/seed-curated.ts` (26, 74-77), `vitest.config.ts`, `knip.json`, `.gitignore` (no `data/curated` rule), `docs/runbooks/set-19-rollover.md` (108-166), `context/architecture.md` (1336-1350), `AGENTS.md` (1-87), `AGY_LOG.md` (1-50), `docs/audit/task-ledger.md` (1-40), `workflow/stages/01_spec/output/task-T039-spec.md` (shape). Read-only commands: `gh run view 49535387233` with its log, `gh run list --commit` for `2d13671` and `73ec1fa`, `git log --author=github-actions --diff-filter=A` and `--diff-filter=D`, `git ls-tree origin/main data/curated/`, `git ls-files data/curated`, and the throwaway reproduction.
- **Pause-list hit:** `.github/workflows/` (`AGENTS.md:80`). Production touch points are not `none`.

STATUS: T040 | SPEC DONE | workflow/stages/01_spec/output/task-T040-spec.md

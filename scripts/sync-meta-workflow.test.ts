/**
 * Pins `.github/workflows/sync-meta.yml`'s "Check for changes" step (T040), and the T046
 * shape: a plan step first, failed sync steps that no longer skip the others, the prepared
 * set's approval issue, and the one step that may flip the active set.
 *
 * The daily job built and committed only when `git diff --quiet -- data/curated` said something
 * changed. `git diff` never lists untracked files, so on a day when every change was a new file
 * (the first Set 19 run, 49535387233) it printed "unchanged" and skipped the build and the commit.
 * A workflow cannot run from a branch, so these tests read the YAML and run plain `git` in a
 * temp repo to pin the behaviour the fix relies on.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { REPORTED_STEPS } from "@/lib/sync/run-report";

type Step = {
  name?: string;
  id?: string;
  if?: string;
  run?: string;
  shell?: string;
  env?: Record<string, string>;
  "continue-on-error"?: boolean;
};

const workflowText = (): string =>
  readFileSync(path.join(process.cwd(), ".github", "workflows", "sync-meta.yml"), "utf8");

type Workflow = {
  on?: { workflow_dispatch?: { inputs?: Record<string, { type?: string; required?: boolean; default?: string }> } };
  jobs?: { sync?: { steps?: Step[] } };
};

function workflowSteps(): Step[] {
  const doc = parse(workflowText()) as Workflow;
  const steps = doc.jobs?.sync?.steps;
  if (!steps) throw new Error("sync-meta.yml has no jobs.sync.steps");
  return steps;
}

const indexOf = (name: string): number => workflowSteps().findIndex((s) => s.name === name);

function step(name: string): Step {
  const found = workflowSteps().find((s) => s.name === name);
  if (!found) throw new Error(`sync-meta.yml has no step named "${name}"`);
  return found;
}

const CHANGED = "steps.diff.outputs.changed == 'true'";

describe("sync-meta.yml: change check", () => {
  it("counts untracked files under data/curated", () => {
    const run = step("Check for changes").run ?? "";
    expect(run).toContain("git status --porcelain --untracked-files=all -- data/curated");
    expect(run).not.toMatch(/git diff/);
  });

  it("builds and commits only when the check says changed", () => {
    expect(step("Check for changes").id).toBe("diff");
    expect(step("Build against the changed files").if).toBe(CHANGED);
    expect(step("Commit and push data/curated changes").if).toBe(CHANGED);
  });

  it("stages new and deleted files with the commit", () => {
    expect(step("Commit and push data/curated changes").run ?? "").toContain(
      "git add data/curated",
    );
  });
});

const PLAN = "Plan the run";
const STATIC = "Sync static game data";
const PREPARE = "Prepare the new set's static data";
const ACTIVATE = "Activate the approved set";
const META = "Sync tier lists and comps, then seed";
const BIS = "Sync best-in-slot builds";
const OPENERS = "Sync stage-2 openers";
const REPORT = "Summarize the sync steps";
const ROLLOVER_ISSUE = "Ask the owner to approve the new set";
const ROLLOVER_CLOSE = "Close the approved set's rollover issue";
const GATE = "Fail the run when a sync step failed";
const FAILURE_ISSUE = "Open or update an issue on failure";
const GREEN_CLOSE = "Close the sync-failure issue after a green run";
const TARGET = "${{ steps.plan.outputs.target_set }}";
const NOT_AFTER_FAILED_PREPARE = "steps.prepare.outcome != 'failure'";

describe("sync-meta.yml: plan first (T046)", () => {
  it("plans before any sync step, reading the owner's input through env", () => {
    const plan = step(PLAN);
    expect(plan.id).toBe("plan");
    expect(plan.run).toBe('pnpm sync:plan 2>&1 | tee "$RUNNER_TEMP/plan.log"');
    expect(plan.shell).toBe("bash");
    expect(plan.env?.ACTIVATE_SET).toBe("${{ inputs.activate_set }}");
    expect(plan["continue-on-error"]).toBeUndefined();
    expect(indexOf(PLAN)).toBeLessThan(indexOf(STATIC));
  });

  it("offers activate_set as an optional text input", () => {
    const doc = parse(workflowText()) as Workflow;
    expect(doc.on?.workflow_dispatch?.inputs?.activate_set).toMatchObject({ type: "string", required: false, default: "" });
  });

  it("never pastes an expression into a script", () => {
    for (const s of workflowSteps()) expect(s.run ?? "").not.toContain("${{");
  });
});

describe("sync-meta.yml: a failed sync step does not stop the others (T046)", () => {
  it("runs each sync step with continue-on-error, pipefail and a log for the report", () => {
    const logs: Record<string, string> = { [STATIC]: "static", [PREPARE]: "prepare", [META]: "meta", [BIS]: "bis", [OPENERS]: "openers" };
    for (const [name, id] of Object.entries(logs)) {
      const s = step(name);
      expect(s.id).toBe(id);
      expect(s["continue-on-error"]).toBe(true);
      expect(s.shell).toBe("bash");
      expect(s.run).toContain(`2>&1 | tee "$RUNNER_TEMP/${id}.log"`);
    }
  });

  it("targets the planned set, and skips meta, BIS and openers only after a failed prepare", () => {
    expect(step(STATIC).if).toBe("steps.plan.outputs.mode != 'activate'");
    expect(step(STATIC).run).toBe('pnpm sync:static 2>&1 | tee "$RUNNER_TEMP/static.log"');
    expect(step(PREPARE).if).toBe("steps.plan.outputs.mode == 'prepare'");
    expect(step(PREPARE).run).toContain('pnpm sync:static --set "$TARGET_SET" --prepare');
    expect(step(META).run).toContain('pnpm sync:meta --set "$TARGET_SET" --seed');
    expect(step(BIS).run).toContain('pnpm sync:bis --set "$TARGET_SET"');
    expect(step(OPENERS).run).toContain('pnpm sync:openers --set "$TARGET_SET"');
    for (const name of [PREPARE, ACTIVATE, META, BIS, OPENERS]) expect(step(name).env?.TARGET_SET).toBe(TARGET);
    for (const name of [META, BIS, OPENERS]) expect(step(name).if).toBe(NOT_AFTER_FAILED_PREPARE);
  });

  it("flips the active set in one step only, which runs on the owner's approval and stops the run if it fails", () => {
    const flips = workflowSteps().filter((s) => (s.run ?? "").includes("--allow-set-rollover"));
    expect(flips.map((s) => s.name)).toStrictEqual([ACTIVATE]);
    const activate = step(ACTIVATE);
    expect(activate.if).toBe("steps.plan.outputs.mode == 'activate'");
    expect(activate.run).toBe('pnpm sync:static --set "$TARGET_SET" --allow-set-rollover 2>&1 | tee "$RUNNER_TEMP/activate.log"');
    expect(activate["continue-on-error"]).toBeUndefined();
    expect(activate.shell).toBe("bash");
  });

  it("logs the build too, and keeps the build and the push as hard stops", () => {
    const build = step("Build against the changed files");
    expect(build.id).toBe("build");
    expect(build.shell).toBe("bash");
    expect(build.run).toBe('pnpm build 2>&1 | tee "$RUNNER_TEMP/build.log"');
    expect(build["continue-on-error"]).toBeUndefined();
    expect(step("Commit and push data/curated changes").id).toBe("commit");
    expect(step("Commit and push data/curated changes")["continue-on-error"]).toBeUndefined();
  });
});

describe("sync-meta.yml: report, gate and issues (T046)", () => {
  it("summarizes every reported step's outcome after the commit, unless cancelled", () => {
    const report = step(REPORT);
    expect(report.id).toBe("report");
    expect(report.if).toBe("${{ !cancelled() }}");
    expect(report.run).toBe("pnpm sync:report");
    for (const { id } of REPORTED_STEPS) {
      expect(report.env?.[`OUTCOME_${id.toUpperCase()}`]).toBe(`\${{ steps.${id}.outcome }}`);
      expect(workflowSteps().some((s) => s.id === id)).toBe(true);
    }
    expect(report.env?.PLAN_MODE).toBe("${{ steps.plan.outputs.mode }}");
    expect(indexOf("Commit and push data/curated changes")).toBeLessThan(indexOf(REPORT));
  });

  it("names every reported step as the workflow does", () => {
    for (const { id, name } of REPORTED_STEPS) expect(workflowSteps().find((s) => s.id === id)?.name).toBe(name);
  });

  it("fails the run after the commit, then files the failure with the report", () => {
    expect(step(GATE).if).toBe("${{ !cancelled() && steps.report.outputs.failed == 'true' }}");
    expect(step(GATE).run).toContain("exit 1");
    expect(step(FAILURE_ISSUE).if).toBe("failure()");
    expect(step(FAILURE_ISSUE).run).toContain('--body-file "$body"');
    expect(step(FAILURE_ISSUE).run).toContain('body="$RUNNER_TEMP/sync-failure.md"');
    expect(indexOf(REPORT)).toBeLessThan(indexOf(GATE));
    expect(indexOf(GATE)).toBeLessThan(indexOf(FAILURE_ISSUE));
  });

  it("asks the owner to approve a prepared set in one issue, and closes it after a clean activation", () => {
    const ask = step(ROLLOVER_ISSUE);
    expect(ask.if).toBe("${{ !cancelled() && steps.plan.outputs.mode == 'prepare' }}");
    expect(ask.run).toContain('export TITLE="Set $TARGET_SET is prepared: approve to make it active"');
    expect(ask.run).toContain("gh label create set-rollover");
    expect(ask.run).toContain('gh issue comment "$existing" --body-file "$body"');
    const close = step(ROLLOVER_CLOSE);
    expect(close.if).toBe(
      "${{ success() && steps.plan.outputs.mode == 'activate' && steps.report.outputs.failed == 'false' }}",
    );
    expect(close.run).toContain("gh issue close");
    expect(indexOf(REPORT)).toBeLessThan(indexOf(ROLLOVER_ISSUE));
    expect(indexOf(ROLLOVER_CLOSE)).toBeLessThan(indexOf(GATE));
  });

  it("closes an open sync-failure issue after a green run", () => {
    expect(step(GREEN_CLOSE).if).toBe("success()");
    expect(step(GREEN_CLOSE).run).toContain("gh issue list --label sync-failure --state open");
    expect(step(GREEN_CLOSE).run).toContain("gh issue close");
    expect(indexOf(GREEN_CLOSE)).toBe(workflowSteps().length - 1);
  });

  it("has no em dash", () => {
    expect(workflowText()).not.toContain("\u2014");
  });
});

describe("git: the behaviour the change check relies on", () => {
  it("git status lists a new, a modified and a deleted file under the path, and nothing else", () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), "t040-"));
    const git = (...args: string[]): string =>
      execFileSync("git", args, { cwd: dir, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    const write = (rel: string, body: string): void => {
      const file = path.join(dir, rel);
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, body);
    };
    const status = (): string[] =>
      git("status", "--porcelain", "--untracked-files=all", "--", "data/curated")
        .split("\n")
        .filter(Boolean);
    try {
      git("init");
      write("data/curated/18/a.yaml", "a: 1\n");
      write("data/curated/18/b.yaml", "b: 1\n");
      git("add", "-A");
      git(
        "-c", "user.name=t",
        "-c", "user.email=t@example.com",
        "-c", "commit.gpgsign=false",
        "commit", "-m", "base",
      );

      expect(status()).toEqual([]);
      write("other.txt", "outside\n");
      expect(status()).toEqual([]);

      // The bug: a file that only exists as new is invisible to `git diff`.
      write("data/curated/19/comps/c.yaml", "c: 1\n");
      expect(() => git("diff", "--quiet", "--", "data/curated")).not.toThrow();
      expect(status()).toEqual(["?? data/curated/19/comps/c.yaml"]);

      write("data/curated/18/a.yaml", "a: 2\n");
      rmSync(path.join(dir, "data/curated/18/b.yaml"));
      expect(status().sort()).toEqual([
        " D data/curated/18/b.yaml",
        " M data/curated/18/a.yaml",
        "?? data/curated/19/comps/c.yaml",
      ]);

      git("add", "data/curated");
      const staged = git("diff", "--cached", "--name-status").split("\n").filter(Boolean);
      expect(staged).toContain("A\tdata/curated/19/comps/c.yaml");
      expect(staged).toContain("D\tdata/curated/18/b.yaml");
      expect(staged).toContain("M\tdata/curated/18/a.yaml");
      expect(staged.some((line) => line.includes("other.txt"))).toBe(false);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }, 20_000);
});

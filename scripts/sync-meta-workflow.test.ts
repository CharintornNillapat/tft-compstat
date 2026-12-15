/**
 * Pins `.github/workflows/sync-meta.yml`'s "Check for changes" step (T040).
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

type Step = { name?: string; id?: string; if?: string; run?: string };

function workflowSteps(): Step[] {
  const text = readFileSync(
    path.join(process.cwd(), ".github", "workflows", "sync-meta.yml"),
    "utf8",
  );
  const doc = parse(text) as { jobs?: { sync?: { steps?: Step[] } } };
  const steps = doc.jobs?.sync?.steps;
  if (!steps) throw new Error("sync-meta.yml has no jobs.sync.steps");
  return steps;
}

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

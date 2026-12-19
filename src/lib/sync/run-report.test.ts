import { describe, expect, it } from "vitest";
import { failedSteps, failureReport, redact, REPORTED_STEPS, rolloverReport, tailLines } from "./run-report";

const RUN = "https://github.com/owner/repo/actions/runs/1";
const step = (id: string) => {
  const found = REPORTED_STEPS.find((entry) => entry.id === id);
  if (!found) throw new Error(`no reported step ${id}`);
  return found;
};

describe("failedSteps", () => {
  it("lists the failed steps in run order and nothing else", () => {
    const outcomes = { meta: "failure", static: "failure", bis: "success", openers: "skipped", build: "" };
    expect(failedSteps(outcomes).map((entry) => entry.id)).toStrictEqual(["static", "meta"]);
    expect(failedSteps({ static: "success" })).toStrictEqual([]);
  });
});

describe("redact and tailLines", () => {
  it("removes every secret value, longest first, and colour codes", () => {
    const esc = String.fromCharCode(27);
    const text = `${esc}[31mPOST https://site.example/api/revalidate failed${esc}[0m key=abcd1234 and abcd`;
    expect(redact(text, ["abcd1234", "https://site.example", "", "ab"])).toBe(
      "POST ***/api/revalidate failed key=*** and abcd",
    );
  });

  it("keeps the last non-empty lines", () => {
    expect(tailLines("a\r\n\r\nb\nc  \n\n", 2)).toStrictEqual(["b", "c"]);
  });
});

describe("failureReport", () => {
  it("names each failed step with its command and its last log lines", () => {
    const text = failureReport({
      runUrl: RUN,
      mode: "refresh",
      targetSet: "19",
      failed: [step("static"), step("bis")],
      logs: new Map([["static", ["Cross-check failed: 1 mismatches with TFT Academy; nothing written."]]]),
    });
    expect(text).toBe(
      [
        `The daily sync failed: ${RUN}`,
        "",
        "Plan: refresh, set 19.",
        "",
        "Failed steps:",
        "- Sync static game data (`pnpm sync:static`)",
        "- Sync best-in-slot builds (`pnpm sync:bis --set N`)",
        "",
        "Sync static game data, last lines (secret values removed):",
        "",
        "    Cross-check failed: 1 mismatches with TFT Academy; nothing written.",
        "",
        "Sync best-in-slot builds, last lines (secret values removed):",
        "",
        "    (no log captured; open the run)",
        "",
        "A failed static, prepare, meta, BIS or openers step does not stop the others, and what they wrote was built and committed; a failed plan, activation, build or push stops the run there.",
        "A green run closes this issue; the next failure then opens a new one.",
        "",
      ].join("\n"),
    );
  });

  it("says when the run stopped before a plan, and clips long lines", () => {
    const text = failureReport({
      runUrl: RUN,
      mode: "",
      targetSet: "",
      failed: [step("plan")],
      logs: new Map([["plan", ["x".repeat(400)]]]),
    });
    expect(text).toContain("Plan: none (the run stopped at or before the plan step).");
    expect(text).toContain(`    ${"x".repeat(300)}...`);
    expect(text).not.toContain("x".repeat(301));
  });
});

describe("rolloverReport", () => {
  const ok = { prepare: "success", meta: "success", bis: "success", openers: "success", build: "success", commit: "success" };

  it("asks the owner to approve a prepared set, with every step's outcome", () => {
    const text = rolloverReport({ runUrl: RUN, activeSet: "19", targetSet: "20", outcomes: ok });
    expect(text).toBe(
      [
        `MetaTFT's ranked feed reports set 20; the active set is 19. This run prepared set 20 without switching to it: ${RUN}`,
        "",
        "| Step | Outcome |",
        "|---|---|",
        "| Prepare the new set's static data | success |",
        "| Sync tier lists and comps, then seed | success |",
        "| Sync best-in-slot builds | success |",
        "| Sync stage-2 openers | success |",
        "| Build against the changed files | success |",
        "| Commit and push data/curated changes | success |",
        "",
        "Set 20 looks prepared. The site keeps serving set 19 until the owner approves.",
        "",
        'To approve, once data/curated/20/ on main looks right: Actions, "Sync static, meta, BIS, and openers", Run workflow, branch main, activate_set 20.',
        "That run is the only one that passes --allow-set-rollover, and it closes this issue when it passes. Steps: docs/runbooks/set-rollover.md.",
        "",
      ].join("\n"),
    );
  });

  it("says when the set is not fully prepared, and counts a skipped build as fine", () => {
    expect(
      rolloverReport({ runUrl: RUN, activeSet: "19", targetSet: "20", outcomes: { ...ok, build: "skipped", commit: "skipped" } }),
    ).toContain("Set 20 looks prepared.");
    const text = rolloverReport({ runUrl: RUN, activeSet: "19", targetSet: "20", outcomes: { ...ok, meta: "failure", bis: "" } });
    expect(text).toContain("| Sync best-in-slot builds | not run |");
    expect(text).toContain("Set 20 is not fully prepared yet; the next daily run tries again. The site keeps serving set 19.");
  });
});

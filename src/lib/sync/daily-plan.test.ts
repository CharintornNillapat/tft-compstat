import { describe, expect, it } from "vitest";
import { MAIN_REF, planDailySync, syncSetFrom, type DailyPlanInput } from "./daily-plan";

// Set numbers are fixtures only: the plan reads every one of them from its input.
const plan = (input: Partial<DailyPlanInput> = {}) =>
  planDailySync({
    activateSet: "",
    activeSet: 19,
    championSets: new Set([19]),
    curatedSets: new Set([19]),
    feedSet: 19,
    ...input,
  });

const PREPARED = { championSets: new Set([19, 20]), curatedSets: new Set([19, 20]), feedSet: 20 };

describe("planDailySync: the scheduled run", () => {
  it("refreshes the active set when MetaTFT's feed reports it", () => {
    expect(plan()).toStrictEqual({
      mode: "refresh",
      activeSet: 19,
      feedSet: 19,
      targetSet: 19,
      lines: ["Plan: refresh set 19."],
    });
  });

  it("still refreshes the active set when the feed cannot be read, and says so", () => {
    expect(plan({ feedSet: null })).toStrictEqual({
      mode: "refresh",
      activeSet: 19,
      feedSet: null,
      targetSet: 19,
      lines: ["Plan: refresh set 19. MetaTFT's feed set could not be read; the sync steps below say why."],
    });
  });

  it("prepares a newer set the feed reports and keeps the active set", () => {
    expect(plan({ feedSet: 20 })).toStrictEqual({
      mode: "prepare",
      activeSet: 19,
      feedSet: 20,
      targetSet: 20,
      lines: [
        "Plan: prepare set 20 inactive; the active set stays 19 until the owner approves (docs/runbooks/set-rollover.md).",
      ],
    });
  });

  it("stops on a feed older than the active set", () => {
    expect(() => plan({ feedSet: 18 })).toThrowError(
      "MetaTFT's ranked feed reports set 18, older than the active set 19. Nothing was synced.",
    );
  });

  it("runs from main only, and anywhere outside GitHub Actions", () => {
    expect(plan({ ref: MAIN_REF }).mode).toBe("refresh");
    expect(plan({ ref: undefined }).mode).toBe("refresh");
    expect(() => plan({ ref: "refs/heads/phase-010-comp-always-fresh" })).toThrowError(
      "This workflow commits to main, so it runs from main only; this run is on refs/heads/phase-010-comp-always-fresh. Nothing was synced.",
    );
  });

  it("stops when there is no active set, or the active set has no champions", () => {
    expect(() => plan({ activeSet: undefined })).toThrowError(
      "No active set in tft_sets. The first load is an owner step (pnpm sync:static). Nothing was synced.",
    );
    expect(() => plan({ championSets: new Set([18]) })).toThrowError(
      "The active set 19 has no stored champions; run pnpm sync:static first. Nothing was synced.",
    );
  });
});

describe("planDailySync: the owner's approval (activate_set)", () => {
  it("activates a prepared set that the feed reports", () => {
    expect(plan({ ...PREPARED, activateSet: " 20 " })).toStrictEqual({
      mode: "activate",
      activeSet: 19,
      feedSet: 20,
      targetSet: 20,
      lines: ["Plan: activate set 20 (owner approval), replacing the active set 19."],
    });
  });

  it("refuses an input that is not a set number", () => {
    expect(() => plan({ ...PREPARED, activateSet: "20; echo hi" })).toThrowError(
      'activate_set expects a set number, got "20; echo hi".',
    );
  });

  it("refuses the active set or an older one", () => {
    for (const activateSet of ["19", "18"]) {
      expect(() => plan({ ...PREPARED, activateSet })).toThrowError(
        `activate_set ${activateSet} is not newer than the active set 19; there is nothing to approve.`,
      );
    }
  });

  it("refuses a set the feed does not report, or any set while the feed cannot be read", () => {
    expect(() => plan({ ...PREPARED, activateSet: "21" })).toThrowError(
      "activate_set 21 does not match MetaTFT's ranked feed, which reports set 20. Nothing was synced.",
    );
    expect(() => plan({ ...PREPARED, feedSet: null, activateSet: "20" })).toThrowError(
      "MetaTFT's ranked feed could not be read, so set 20 cannot be checked against it. Nothing was synced; start the approval again later.",
    );
  });

  it("refuses a set that is not prepared, naming what is missing", () => {
    expect(() => plan({ feedSet: 20, activateSet: "20" })).toThrowError(
      "Set 20 is not prepared yet (missing its static rows and data/curated/20/); wait for a daily run to prepare it. Nothing was synced.",
    );
    expect(() => plan({ ...PREPARED, curatedSets: new Set([19]), activateSet: "20" })).toThrowError(
      "Set 20 is not prepared yet (missing data/curated/20/); wait for a daily run to prepare it. Nothing was synced.",
    );
  });
});

describe("syncSetFrom", () => {
  it("takes --set when given, else the active set, never the newest stored set", () => {
    expect(syncSetFrom("20", 19)).toBe(20);
    expect(syncSetFrom(undefined, 19)).toBe(19);
    expect(syncSetFrom("", 19)).toBe(19);
  });

  it("refuses a --set that is not a number, and a run with no set at all", () => {
    expect(() => syncSetFrom("x", 19)).toThrowError('--set expects a set number, got "x"');
    expect(() => syncSetFrom(undefined, undefined)).toThrowError("No active set in tft_sets; pass --set <number>.");
  });
});

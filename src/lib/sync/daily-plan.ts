// What one run of the daily sync workflow (.github/workflows/sync-meta.yml) does,
// decided before any write. Pure: scripts/sync-plan.ts gathers the inputs.
//
// - refresh:  the usual day, the active set is refreshed.
// - prepare:  MetaTFT's ranked feed reports a newer set; its static rows and
//             data/curated/<set>/ are written inactive, the active set keeps serving.
// - activate: the owner's approval (workflow_dispatch input activate_set) of a
//             prepared set; the only run that passes --allow-set-rollover.

export type DailyMode = "refresh" | "prepare" | "activate";

export type DailyPlanInput = {
  /** GITHUB_REF of the run; undefined outside GitHub Actions. */
  ref?: string;
  /** The workflow_dispatch input activate_set, "" when not given. */
  activateSet: string;
  activeSet: number | undefined;
  /** Sets that have stored champions. */
  championSets: ReadonlySet<number>;
  /** Sets that have data/curated/<set>/champion-tiers.yaml. */
  curatedSets: ReadonlySet<number>;
  /** The set MetaTFT's ranked feed reports, null when it could not be read. */
  feedSet: number | null;
};

export type DailyPlan = {
  mode: DailyMode;
  activeSet: number;
  feedSet: number | null;
  targetSet: number;
  lines: string[];
};

export const MAIN_REF = "refs/heads/main";

const SET_NUMBER = /^\d+$/;

function activatePlan(input: DailyPlanInput, activeSet: number, raw: string): DailyPlan {
  if (!SET_NUMBER.test(raw)) throw new Error(`activate_set expects a set number, got "${raw}".`);
  const target = Number(raw);
  if (target <= activeSet) {
    throw new Error(`activate_set ${target} is not newer than the active set ${activeSet}; there is nothing to approve.`);
  }
  if (input.feedSet === null) {
    throw new Error(
      `MetaTFT's ranked feed could not be read, so set ${target} cannot be checked against it. Nothing was synced; start the approval again later.`,
    );
  }
  if (input.feedSet !== target) {
    throw new Error(
      `activate_set ${target} does not match MetaTFT's ranked feed, which reports set ${input.feedSet}. Nothing was synced.`,
    );
  }
  const missing = [
    ...(input.championSets.has(target) ? [] : ["its static rows"]),
    ...(input.curatedSets.has(target) ? [] : [`data/curated/${target}/`]),
  ];
  if (missing.length > 0) {
    throw new Error(
      `Set ${target} is not prepared yet (missing ${missing.join(" and ")}); wait for a daily run to prepare it. Nothing was synced.`,
    );
  }
  return {
    mode: "activate",
    activeSet,
    feedSet: input.feedSet,
    targetSet: target,
    lines: [`Plan: activate set ${target} (owner approval), replacing the active set ${activeSet}.`],
  };
}

export function planDailySync(input: DailyPlanInput): DailyPlan {
  if (input.ref !== undefined && input.ref !== MAIN_REF) {
    throw new Error(
      `This workflow commits to main, so it runs from main only; this run is on ${input.ref}. Nothing was synced.`,
    );
  }
  const activeSet = input.activeSet;
  if (activeSet === undefined) {
    throw new Error("No active set in tft_sets. The first load is an owner step (pnpm sync:static). Nothing was synced.");
  }
  if (!input.championSets.has(activeSet)) {
    throw new Error(
      `The active set ${activeSet} has no stored champions; run pnpm sync:static first. Nothing was synced.`,
    );
  }

  const raw = input.activateSet.trim();
  if (raw !== "") return activatePlan(input, activeSet, raw);

  const { feedSet } = input;
  if (feedSet === null) {
    return {
      mode: "refresh",
      activeSet,
      feedSet,
      targetSet: activeSet,
      lines: [`Plan: refresh set ${activeSet}. MetaTFT's feed set could not be read; the sync steps below say why.`],
    };
  }
  if (feedSet < activeSet) {
    throw new Error(
      `MetaTFT's ranked feed reports set ${feedSet}, older than the active set ${activeSet}. Nothing was synced.`,
    );
  }
  if (feedSet > activeSet) {
    return {
      mode: "prepare",
      activeSet,
      feedSet,
      targetSet: feedSet,
      lines: [
        `Plan: prepare set ${feedSet} inactive; the active set stays ${activeSet} until the owner approves (docs/runbooks/set-rollover.md).`,
      ],
    };
  }
  return { mode: "refresh", activeSet, feedSet, targetSet: activeSet, lines: [`Plan: refresh set ${activeSet}.`] };
}

/** The set a BIS or openers sync targets: --set when given, else the active set (never the newest stored set). */
export function syncSetFrom(raw: string | undefined, activeSetId: number | undefined): number {
  if (raw === undefined || raw === "") {
    if (activeSetId === undefined) throw new Error("No active set in tft_sets; pass --set <number>.");
    return activeSetId;
  }
  if (!SET_NUMBER.test(raw)) throw new Error(`--set expects a set number, got "${raw}"`);
  return Number(raw);
}

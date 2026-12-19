# T046 spec: comps never stall

- Phase: 010 `comp-always-fresh`, branch `phase-010-comp-always-fresh` at `53fcec5`.
- Reviewer: TFT Strict Reviewer. Pause after this spec (stop 2a): the target files hit the pause list (`.github/workflows/`, `scripts/sync-static.ts`, `scripts/sync-meta.ts`, `scripts/seed-curated.ts`, `scripts/sync-bis.ts`, `scripts/sync-openers.ts`, `scripts/lib/`), and section 8 is not `none`.
- Owner order (2026-12-19, translated from Thai): "make sure the comps always update and never stall like when I did Set 18", then "do both of those": (a) a static-step failure keeps comps, BIS and openers updating; (b) a new set is prepared by the daily job and approved once by the owner.
- Buildable as written: every code block below was built and run in a scratch copy of `53fcec5` outside the repo (section 10). The Builder copies the new files as given and applies the diffs as given. Line endings: the index stores LF and `core.autocrlf` is `true`; keep each changed file's working-tree ending as `git ls-files --eol` reports it (CRLF for all except `scripts/sync-bis.ts` and `scripts/sync-openers.ts`, which are LF). New files are LF.

## 1. Goal

**(a) A failed sync step does not freeze the rest.** Today the first failing step of `.github/workflows/sync-meta.yml` skips every step after it, so one static cross-check failure stops comps, BIS and openers for the day, and a set change stopped them for 10 days (section 4). After T046:

- `sync:static`, the new prepare step, `sync:meta --seed`, `sync:bis` and `sync:openers` run with `continue-on-error`. A failure in one of them never skips another (one exception: a failed prepare skips meta, BIS and openers of the new set, which need its static rows).
- What the other steps changed is still built (`pnpm build`) and committed.
- The run still ends red: a summary step names every failed step, and a gate step after the commit fails the job.
- The plan, the activation, the build and the push stay hard stops (section 5.12 lists every case).
- The alarm gets clearer: one `sync-failure` issue per incident, whose text names each failed step with its command and its last 20 log lines, with every secret value removed. A green run closes the open issue, so the next failure opens a new one.

**(b) A new set is prepared, then approved once.** A new read-only plan step compares MetaTFT's ranked feed set with the active set:

- Feed set equal: refresh, as today.
- Feed set newer: prepare. `pnpm sync:static --set N --prepare` writes the new set's rows with `is_active = false`; `sync:meta`, `sync:bis` and `sync:openers` write `data/curated/N/`; the seed stores its tier lists as not current and only the comps whose slugs the active set does not use. The site keeps serving the active set. An issue labelled `set-rollover` asks the owner to approve.
- The owner approves once: Run workflow on `main` with the new input `activate_set: N`. That run alone passes `--allow-set-rollover`, then syncs set N and closes the issue. Nothing ever flips the active set unattended.

Also: `sync:bis` and `sync:openers` default to the active set instead of the newest stored set (a prepared set is now stored before it is active); `loadChosen` moves out of `scripts/sync-static.ts` with injected loaders and gets tests (Backlog line 44); `docs/runbooks/set-19-rollover.md` is replaced by a set-agnostic `docs/runbooks/set-rollover.md` (Backlog line 45). T045's `patch-releases.json` and `planPatchRelease` stay the only release path: the prepare run's `sync:meta --set N` adds the `N.1` row as it would for any new label.

Success: a red static step on a normal day still ends with fresh comps, BIS and openers on `main` and in Supabase; when MetaTFT moves to set 20, the next daily run prepares set 20 without touching what the site serves, and the owner's single approval run makes it live.

## 2. Target files

The Builder changes these and nothing else.

| Path | Change |
|---|---|
| `src/lib/sync/daily-plan.ts` | new (5.1) |
| `src/lib/sync/daily-plan.test.ts` | new (6.1) |
| `src/lib/sync/run-report.ts` | new (5.2) |
| `src/lib/sync/run-report.test.ts` | new (6.2) |
| `src/lib/static/prepare.ts` | new (5.3) |
| `src/lib/static/prepare.test.ts` | new (6.3) |
| `src/lib/static/load-chosen.ts` | new (5.4) |
| `src/lib/static/load-chosen.test.ts` | new (6.4) |
| `scripts/sync-plan.ts` | new (5.5) |
| `scripts/sync-report.ts` | new (5.5) |
| `scripts/lib/meta-feed.test.ts` | new (6.5) |
| `package.json` | two scripts (5.5) |
| `scripts/lib/meta-feed.ts` | `RANKED_QUEUE`, `fetchFeedSet` (5.6) |
| `scripts/sync-meta.ts` | imports `RANKED_QUEUE` (5.6) |
| `scripts/sync-static.ts` | `--prepare`, `loadChosen` moved out (5.7) |
| `src/lib/static/academy-check.ts` | prepare mode (5.8) |
| `src/lib/static/academy-check.test.ts` | one test (6.6) |
| `src/lib/static/sources.ts` | notice text (5.8) |
| `src/lib/static/sources.test.ts` | one test renamed and updated (6.6) |
| `src/lib/curated/validate.ts` | `compsToSeed` (5.9) |
| `src/lib/curated/validate.test.ts` | three tests (6.6) |
| `scripts/seed-curated.ts` | uses `compsToSeed` (5.9) |
| `scripts/sync-bis.ts`, `scripts/sync-openers.ts` | default set (5.10) |
| `.github/workflows/sync-meta.yml` | rewritten (5.11) |
| `scripts/sync-meta-workflow.test.ts` | 13 tests (6.7) |
| `docs/runbooks/set-rollover.md` | new (section 7, Docs) |
| `docs/runbooks/set-19-rollover.md` | deleted (the owner's order replaces it; the Lead stages the deletion) |
| `context/architecture.md`, `README.md` | replacement text (section 7, Docs) |
| `AGY_LOG.md`, `docs/audit/task-ledger.md` | section 7, Ledger and log |
| `workflow/stages/02_build/output/` | the build report |

Not touched: `docs/audit/phase-report.md` (the Lead's), `data/curated/`, `supabase/`, `src/app/`, `vercel.json`, `ci.yml`, `AGENTS.md`, `CLAUDE.md`, `context/roadmap.md` (no phase 8 to 10 entries).

## 3. Context to read

- `AGENTS.md` (pause list, Stop and ask first, non-negotiables).
- `.github/workflows/sync-meta.yml` (whole file) and `scripts/sync-meta-workflow.test.ts`.
- `scripts/sync-static.ts:1-30,150-200,200-260,280-370`; `src/lib/static/sources.ts:60-120`; `src/lib/static/academy-check.ts:150-165`.
- `scripts/lib/meta-feed.ts` (whole file); `scripts/sync-meta.ts:128-136,1085-1105`; `scripts/sync-bis.ts:30-45,150-160`; `scripts/sync-openers.ts:1-12,50-60`.
- `scripts/seed-curated.ts:215-260`; `src/lib/curated/validate.ts:430-490`; `supabase/migrations/*_init.sql:98` (`comps.slug` is unique).
- `scripts/lib/references.ts:10-70` (`activeSetId`, `setIds`, `index.champions`).
- `src/lib/curated/queries.ts:104-112,344,530-570` and `src/lib/curated/curated-files.ts:44` (what the site reads: only the active set).
- `src/lib/curated/patch-consistency.test.ts` (reads the newest set folder).
- T045 spec `workflow/stages/01_spec/output/task-T045-spec.md` sections 5 and 9 (`planPatchRelease`).
- `docs/runbooks/set-19-rollover.md` (the text being replaced).

## 4. Current behaviour (at `53fcec5`)

- `.github/workflows/sync-meta.yml:79-91`: four steps, `pnpm sync:static`, `pnpm sync:meta --seed`, `pnpm sync:bis`, `pnpm sync:openers`, with no `continue-on-error`. GitHub's default `bash -e` stops the job at the first failure and skips every later step except `if: failure()`.
- `sync-meta.yml:133-150`: the failure issue says only "Failed again: <run url>" or a generic first text; it never names the step or the error. Its comments and issue text carry em dashes at lines 8, 17, 18, 109, 127 and 147; the rewrite has none.
- Run history (read-only `gh run list`): green through 2026-12-01; 12-03 (47011072695) and 12-04 (47261669544) red on an empty MetaTFT feed; 12-05 to 12-14, 10 runs (47514154668 to 49357973106), red on `Set 19 has no static data yet; run pnpm sync:static --set 19 first.`, so comps, BIS and openers did not change for those 10 days (the "Set 18" stall the owner means); 12-15 10:07 (49515149631) red on two problems in the generated files; 12-15 22:26 (49663120132) red at the static cross-check, with meta, BIS and openers skipped; green from 49749490663 to 50261933850 (12-18). Issue #1 closed 12-16.
- `scripts/sync-meta.ts:1095-1101`: `sync:meta` follows MetaTFT's feed set; `--set N` must match it, and a set with no static rows stops it. So once MetaTFT moves to a new set, the active set's meta cannot be synced at all; the only way forward is the new set's static rows.
- `scripts/sync-static.ts:306-321`: a set other than the active one is refused without `--allow-set-rollover`, and `writeSnapshot` (`:256`) clears the old flag and writes the new set active in the same run. There is no way to load a new set's rows without the flip.
- `scripts/sync-static.ts:232-250`: `loadChosen` is private and untested (Backlog line 44).
- `src/lib/static/academy-check.ts:161-164`: an unreachable TFT Academy fails any load of a set other than the active one.
- `src/lib/static/sources.ts:101`: the notice tells the owner to run `--allow-set-rollover` by hand.
- `scripts/sync-bis.ts:156` and `scripts/sync-openers.ts:56`: with no `--set`, both pick `Math.max(...refs.setIds)`, the newest stored set, which would be a prepared set once (b) exists.
- `scripts/seed-curated.ts:243-250` and `src/lib/curated/validate.ts` `checkCompSet`: a comp slug used in two set folders is an error that stops the seed; `comps.slug` is unique in the database (`init.sql:98`).
- `context/architecture.md:440` names `sync:meta`'s "Set N has no static data yet" failure as the new-set alarm and links `docs/runbooks/set-19-rollover.md`. `README.md:160-169` describes only meta and BIS and an old commit message.

## 5. Contracts and invariants

### 5.1 `src/lib/sync/daily-plan.ts` (new, LF, full text)

The plan is pure and decided before any write. Its order of checks is the contract: ref, active set, active set's champions, then the approval input, then the feed.

```ts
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
```

### 5.2 `src/lib/sync/run-report.ts` (new, LF, full text)

The issue texts. `REPORTED_STEPS` ids and names must equal the workflow's step ids and names (a test pins it). Secrets: every value of the five job env names of 4 characters or more is replaced by `***` before any line is written; GitHub masks secrets in logs only, not in issue text.

```ts
// The text of the daily sync workflow's issues (.github/workflows/sync-meta.yml),
// built by scripts/sync-report.ts from each step's outcome and log. Pure.

export type ReportedStep = { id: string; name: string; command: string };

/** Every step the report reads, in run order. `id` is the workflow step id; `name` its name. */
export const REPORTED_STEPS: readonly ReportedStep[] = [
  { id: "plan", name: "Plan the run", command: "pnpm sync:plan" },
  { id: "static", name: "Sync static game data", command: "pnpm sync:static" },
  { id: "prepare", name: "Prepare the new set's static data", command: "pnpm sync:static --set N --prepare" },
  { id: "activate", name: "Activate the approved set", command: "pnpm sync:static --set N --allow-set-rollover" },
  { id: "meta", name: "Sync tier lists and comps, then seed", command: "pnpm sync:meta --set N --seed" },
  { id: "bis", name: "Sync best-in-slot builds", command: "pnpm sync:bis --set N" },
  { id: "openers", name: "Sync stage-2 openers", command: "pnpm sync:openers --set N" },
  { id: "build", name: "Build against the changed files", command: "pnpm build" },
  { id: "commit", name: "Commit and push data/curated changes", command: "git push origin HEAD:main" },
];

/** Job env values that must never reach an issue (GitHub masks secrets in logs only). */
export const REDACTED_ENV = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "REVALIDATE_SECRET",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_SUPABASE_URL",
  "SITE_URL",
] as const;

export const LOG_TAIL_LINES = 20;
const MAX_LINE = 300;

/** Steps whose outcome is "failure", in run order. */
export function failedSteps(outcomes: Readonly<Record<string, string | undefined>>): ReportedStep[] {
  return REPORTED_STEPS.filter((step) => outcomes[step.id] === "failure");
}

const ANSI = new RegExp(`${String.fromCharCode(27)}\\[[0-9;]*[A-Za-z]`, "g");

/** Removes colour codes and every secret value of 4 characters or more, longest first. */
export function redact(text: string, secrets: readonly string[]): string {
  const values = [...new Set(secrets.filter((value) => value.length >= 4))].sort((a, b) => b.length - a.length);
  let clean = text.replace(ANSI, "");
  for (const value of values) clean = clean.split(value).join("***");
  return clean;
}

/** The last `count` non-empty lines, trailing spaces trimmed. */
export function tailLines(text: string, count: number): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line !== "")
    .slice(-count);
}

const clip = (line: string) => (line.length > MAX_LINE ? `${line.slice(0, MAX_LINE)}...` : line);

export function failureReport(input: {
  runUrl: string;
  mode: string;
  targetSet: string;
  failed: readonly ReportedStep[];
  /** Redacted last lines by step id. */
  logs: ReadonlyMap<string, readonly string[]>;
}): string {
  const plan =
    input.mode === "" ? "Plan: none (the run stopped at or before the plan step)." : `Plan: ${input.mode}, set ${input.targetSet}.`;
  const lines = [`The daily sync failed: ${input.runUrl}`, "", plan, "", "Failed steps:"];
  for (const step of input.failed) lines.push(`- ${step.name} (\`${step.command}\`)`);
  for (const step of input.failed) {
    const log = input.logs.get(step.id) ?? [];
    lines.push("", `${step.name}, last lines (secret values removed):`, "");
    lines.push(...(log.length ? log.map((line) => `    ${clip(line)}`) : ["    (no log captured; open the run)"]));
  }
  lines.push(
    "",
    "A failed static, prepare, meta, BIS or openers step does not stop the others, and what they wrote was built and committed; a failed plan, activation, build or push stops the run there.",
    "A green run closes this issue; the next failure then opens a new one.",
    "",
  );
  return lines.join("\n");
}

const ROLLOVER_STEPS = ["prepare", "meta", "bis", "openers", "build", "commit"] as const;
const MUST_PASS = new Set(["prepare", "meta", "bis", "openers"]);

export function rolloverReport(input: {
  runUrl: string;
  activeSet: string;
  targetSet: string;
  outcomes: Readonly<Record<string, string | undefined>>;
}): string {
  const { runUrl, activeSet, targetSet, outcomes } = input;
  const lines = [
    `MetaTFT's ranked feed reports set ${targetSet}; the active set is ${activeSet}. This run prepared set ${targetSet} without switching to it: ${runUrl}`,
    "",
    "| Step | Outcome |",
    "|---|---|",
  ];
  let ready = true;
  for (const id of ROLLOVER_STEPS) {
    const step = REPORTED_STEPS.find((entry) => entry.id === id);
    const outcome = outcomes[id] || "not run";
    lines.push(`| ${step?.name ?? id} | ${outcome} |`);
    if (MUST_PASS.has(id) ? outcome !== "success" : outcome !== "success" && outcome !== "skipped") ready = false;
  }
  lines.push("");
  if (ready) {
    lines.push(
      `Set ${targetSet} looks prepared. The site keeps serving set ${activeSet} until the owner approves.`,
      "",
      `To approve, once data/curated/${targetSet}/ on main looks right: Actions, "Sync static, meta, BIS, and openers", Run workflow, branch main, activate_set ${targetSet}.`,
      "That run is the only one that passes --allow-set-rollover, and it closes this issue when it passes. Steps: docs/runbooks/set-rollover.md.",
    );
  } else {
    lines.push(
      `Set ${targetSet} is not fully prepared yet; the next daily run tries again. The site keeps serving set ${activeSet}.`,
      "",
      "Steps: docs/runbooks/set-rollover.md.",
    );
  }
  lines.push("");
  return lines.join("\n");
}
```

### 5.3 `src/lib/static/prepare.ts` (new, LF, full text)

`--prepare` writes the set row and its traits and champions with the set's `is_active = false`, inserts only items not stored yet (inactive), never updates a stored item, never clears another set's flag, and never revalidates. It refuses `--allow-set-rollover`, a missing `--set`, no active set, a set not newer than the active one, game data for another set, and api names stored for another set.

```ts
// `pnpm sync:static --set N --prepare`: write a newer set's static rows without
// touching the active set. The set row and every new item are written inactive,
// items already stored are left as they are (items carry no set_id, so updating
// one would change the live set), and nothing is deactivated or revalidated.
import type { TablesInsert } from "@/lib/supabase/types";
import type { StaticSnapshot } from "./cdragon";

export type StoredStaticRows = {
  /** Trait api_name to its set_id. */
  traits: ReadonlyMap<string, number>;
  /** Champion api_name to its set_id. */
  champions: ReadonlyMap<string, number>;
  /** Every stored item api_name, active or not. */
  items: ReadonlySet<string>;
};

export type PreparedSnapshot = Pick<StaticSnapshot, "set" | "traits" | "champions"> & {
  /** Items not stored yet, written inactive. */
  newItems: TablesInsert<"items">[];
  /** Items already stored; left untouched. */
  keptItems: number;
};

export function prepareTarget(input: {
  set: number | undefined;
  activeSet: number | null;
  allowSetRollover: boolean;
}): number {
  if (input.set === undefined) throw new Error("--prepare needs --set <number>.");
  if (input.allowSetRollover) throw new Error("--prepare never flips the active set; drop --allow-set-rollover.");
  if (input.activeSet === null) {
    throw new Error("--prepare needs an active set that keeps serving, and no set is active yet.");
  }
  if (input.set <= input.activeSet) {
    throw new Error(
      `--prepare is for a set newer than the active set ${input.activeSet}; set ${input.set} is not. pnpm sync:static refreshes the active set.`,
    );
  }
  return input.set;
}

export function prepareSnapshot(snapshot: StaticSnapshot, target: number, stored: StoredStaticRows): PreparedSnapshot {
  if (snapshot.set.id !== target) {
    throw new Error(`The loaded game data is set ${snapshot.set.id}, not set ${target}; nothing written.`);
  }
  // traits and champions upsert on api_name: a name stored for another set would move that row.
  const clashes = [
    ...snapshot.traits.flatMap(({ api_name }) => {
      const owner = stored.traits.get(api_name);
      return owner !== undefined && owner !== target ? [`trait ${api_name} is stored for set ${owner}`] : [];
    }),
    ...snapshot.champions.flatMap(({ api_name }) => {
      const owner = stored.champions.get(api_name);
      return owner !== undefined && owner !== target ? [`champion ${api_name} is stored for set ${owner}`] : [];
    }),
  ];
  if (clashes.length > 0) {
    throw new Error(`Set ${target} reuses api names stored for another set (${clashes.join("; ")}); nothing written.`);
  }
  const newItems = snapshot.items
    .filter(({ api_name }) => !stored.items.has(api_name))
    .map((item) => ({ ...item, is_active: false }));
  return {
    set: { ...snapshot.set, is_active: false },
    traits: snapshot.traits,
    champions: snapshot.champions,
    newItems,
    keptItems: snapshot.items.length - newItems.length,
  };
}
```

### 5.4 `src/lib/static/load-chosen.ts` (new, LF, full text)

Moved from `scripts/sync-static.ts:232-250` with the loaders injected; behaviour and log texts unchanged (`switchBackGaps(fromMetatft, fromCdragon)` keeps its argument order).

```ts
// Load the static source chooseStaticSource picked (moved out of
// scripts/sync-static.ts so it can be tested; the messages are unchanged).
import { switchBackGaps, type StaticChoice } from "./sources";

type ApiRows = { champions: readonly { api_name: string }[]; traits: readonly { api_name: string }[] };

export type SnapshotLoaders<S extends ApiRows> = {
  /** CommunityDragon's latest patch and a loader for one of its sets (undefined: its newest), null when unreachable. */
  cdragon: { patch: string; load: (setId: number | undefined) => Promise<S> } | null;
  loadMetatft: (setId: number) => Promise<S>;
  log?: (line: string) => void;
  warn?: (line: string) => void;
};

/**
 * The snapshot for the chosen source. A switch back from MetaTFT loads both and keeps
 * CommunityDragon only when it has every champion and trait MetaTFT lists.
 */
export async function loadChosen<S extends ApiRows>(choice: StaticChoice, loaders: SnapshotLoaders<S>): Promise<S> {
  const { cdragon, loadMetatft, log = console.log, warn = console.warn } = loaders;
  const { setId, source, switchBack } = choice;
  if (source === "metatft") {
    if (setId === undefined) throw new Error("A MetaTFT load needs a set number.");
    return loadMetatft(setId);
  }
  if (!cdragon) throw new Error("CommunityDragon unavailable; nothing written.");
  const fromCdragon = await cdragon.load(setId);
  if (!switchBack) return fromCdragon;
  if (setId === undefined) throw new Error("A MetaTFT load needs a set number.");
  const fromMetatft = await loadMetatft(setId);
  const gaps = switchBackGaps(fromMetatft, fromCdragon);
  if (gaps.length) {
    warn(`Staying on MetaTFT for set ${setId}: CommunityDragon ${cdragon.patch} lacks ${gaps.join(", ")}.`);
    return fromMetatft;
  }
  log(`Switching set ${setId} back to CommunityDragon ${cdragon.patch}: it has every champion and trait MetaTFT lists.`);
  return fromCdragon;
}
```

### 5.5 `scripts/sync-plan.ts`, `scripts/sync-report.ts` (new, LF, full text) and `package.json`

`sync:plan` reads Supabase and MetaTFT (no write) and writes `mode`, `active_set`, `feed_set` and `target_set` to `GITHUB_OUTPUT`. `sync:report` has no network or database access.

```ts
/**
 * The daily workflow's first step (.github/workflows/sync-meta.yml): decide whether this
 * run refreshes the active set, prepares a newer one MetaTFT's ranked feed reports, or
 * activates the set the owner approved (`planDailySync`, src/lib/sync/daily-plan.ts).
 *
 * Read-only: it reads tft_sets and champions, MetaTFT's feed set and the data/curated
 * folders, prints the plan and, under GitHub Actions, appends it to GITHUB_OUTPUT.
 *
 *   pnpm sync:plan                   what the next scheduled run would do
 *   ACTIVATE_SET=20 pnpm sync:plan   what an approval of set 20 would do (bash)
 */
import { existsSync } from "node:fs";
import { appendFile, readdir } from "node:fs/promises";
import { TIER_LIST_FILES } from "@/lib/curated/schemas";
import { planDailySync } from "@/lib/sync/daily-plan";
import { fetchFeedSet } from "./lib/meta-feed";
import { loadReferences } from "./lib/references";

const CURATED_DIR = "data/curated";

/** Sets with a curated folder that has a champion tier list, the file the site needs first. */
async function curatedSets(): Promise<Set<number>> {
  const entries = await readdir(CURATED_DIR, { withFileTypes: true });
  return new Set(
    entries
      .filter((entry) => entry.isDirectory() && /^\d+$/.test(entry.name))
      .filter((entry) => existsSync(`${CURATED_DIR}/${entry.name}/${TIER_LIST_FILES.champion}`))
      .map((entry) => Number(entry.name)),
  );
}

async function main() {
  const [refs, feedSet, curated] = await Promise.all([loadReferences(), fetchFeedSet(), curatedSets()]);
  const plan = planDailySync({
    ref: process.env.GITHUB_REF,
    activateSet: process.env.ACTIVATE_SET ?? "",
    activeSet: refs.activeSetId,
    championSets: new Set([...refs.index.champions.values()].map((champion) => champion.setId)),
    curatedSets: curated,
    feedSet,
  });
  for (const line of plan.lines) console.log(line);

  const output = process.env.GITHUB_OUTPUT;
  if (output) {
    const lines = [
      `mode=${plan.mode}`,
      `active_set=${plan.activeSet}`,
      `feed_set=${plan.feedSet ?? ""}`,
      `target_set=${plan.targetSet}`,
    ];
    await appendFile(output, `${lines.join("\n")}\n`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
```

```ts
/**
 * The daily workflow's summary step (.github/workflows/sync-meta.yml). Reads each sync
 * step's outcome (env OUTCOME_<ID>) and log ($RUNNER_TEMP/<id>.log), prints which steps
 * failed, and writes the issue texts the workflow posts:
 *
 *   $RUNNER_TEMP/sync-failure.md   when a step failed: each failed step and its last log lines
 *   $RUNNER_TEMP/set-rollover.md   on a prepare run: what was prepared and how to approve it
 *
 * Every secret value in the job env is removed before a line is written (GitHub masks
 * secrets in logs, not in issues). No network or database access.
 *
 *   pnpm sync:report               outside Actions it reads the same env and the OS temp folder
 */
import { existsSync } from "node:fs";
import { appendFile, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  failedSteps,
  failureReport,
  LOG_TAIL_LINES,
  REDACTED_ENV,
  redact,
  REPORTED_STEPS,
  rolloverReport,
  tailLines,
} from "@/lib/sync/run-report";

async function main() {
  const env = process.env;
  const dir = env.RUNNER_TEMP ?? tmpdir();
  const outcomes = Object.fromEntries(REPORTED_STEPS.map((step) => [step.id, env[`OUTCOME_${step.id.toUpperCase()}`] ?? ""]));
  const secrets = REDACTED_ENV.map((name) => env[name] ?? "");
  const runUrl =
    env.GITHUB_SERVER_URL && env.GITHUB_REPOSITORY && env.GITHUB_RUN_ID
      ? `${env.GITHUB_SERVER_URL}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}`
      : "(local run, no URL)";
  const mode = env.PLAN_MODE ?? "";
  const activeSet = env.ACTIVE_SET ?? "";
  const targetSet = env.TARGET_SET ?? "";

  const failed = failedSteps(outcomes);
  const logs = new Map<string, string[]>();
  for (const step of failed) {
    const file = join(dir, `${step.id}.log`);
    if (existsSync(file)) logs.set(step.id, tailLines(redact(await readFile(file, "utf8"), secrets), LOG_TAIL_LINES));
  }

  if (failed.length) {
    await writeFile(join(dir, "sync-failure.md"), redact(failureReport({ runUrl, mode, targetSet, failed, logs }), secrets));
    console.log(`Failed steps: ${failed.map((step) => step.name).join(", ")}.`);
  } else {
    console.log("All sync steps passed.");
  }
  if (mode === "prepare") {
    await writeFile(join(dir, "set-rollover.md"), redact(rolloverReport({ runUrl, activeSet, targetSet, outcomes }), secrets));
  }

  const output = env.GITHUB_OUTPUT;
  if (output) {
    const names = failed.map((step) => step.name).join(", ");
    await appendFile(output, `failed=${failed.length > 0}\nfailed_steps=${names}\n`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
```

`package.json`:

```diff
--- a/package.json
+++ b/package.json
@@ -18,6 +18,8 @@
     "sync:meta": "tsx --conditions=react-server --env-file-if-exists=.env.local scripts/sync-meta.ts",
     "sync:bis": "tsx --conditions=react-server --env-file-if-exists=.env.local scripts/sync-bis.ts",
     "sync:openers": "tsx --conditions=react-server --env-file-if-exists=.env.local scripts/sync-openers.ts",
+    "sync:plan": "tsx --conditions=react-server --env-file-if-exists=.env.local scripts/sync-plan.ts",
+    "sync:report": "tsx scripts/sync-report.ts",
     "riot:setup": "tsx --conditions=react-server --env-file-if-exists=.env.local scripts/riot-setup.ts",
     "riot:sync": "tsx --conditions=react-server --env-file-if-exists=.env.local scripts/riot-sync.ts",
     "riot:backfill": "tsx --conditions=react-server --env-file-if-exists=.env.local scripts/riot-backfill.ts",
```

### 5.6 `scripts/lib/meta-feed.ts` and `scripts/sync-meta.ts`

`fetchFeedSet` reads the set of MetaTFT's ranked feed (`tft-stat-api/units`, queue 1100, current patch) and returns `null` with one warning on any failure, so the plan can still refresh. `RANKED_QUEUE` moves here so `sync-meta.ts` and `sync-bis.ts` share it.

```diff
--- a/scripts/lib/meta-feed.ts
+++ b/scripts/lib/meta-feed.ts
@@ -42,6 +42,27 @@ export function parseFeedSet(label: string): number {
   return Number(match[1]);
 }
 
+/** Ranked TFT. The feed keys its stats by queue, and this is the only one we rate from. */
+export const RANKED_QUEUE = "1100";
+
+/**
+ * The set MetaTFT's ranked stat feed reports for the current patch, or null (with a
+ * warning) when it cannot be read. The daily plan (`pnpm sync:plan`) reads it to tell a
+ * refresh from a new set; it is the same label `sync:meta` checks before writing.
+ */
+export async function fetchFeedSet(queue: string = RANKED_QUEUE): Promise<number | null> {
+  const url = new URL(`${STAT_ORIGIN}/units`);
+  url.searchParams.set("queue", queue);
+  url.searchParams.set("patch", "current");
+  try {
+    const { tft_set } = parseFeed(z.object({ tft_set: z.string() }), await getJson(url), "unit stats");
+    return parseFeedSet(tft_set);
+  } catch (error) {
+    console.warn(`${SOURCE_NAME} feed set unavailable (${(error as Error).message}).`);
+    return null;
+  }
+}
+
 /** A comp's identity: which units it runs and what MetaTFT calls it. */
 const clusterSchema = z.object({
   Cluster: z.number(),
```

```diff
--- a/scripts/sync-meta.ts
+++ b/scripts/sync-meta.ts
@@ -119,6 +119,7 @@ import {
   getJson,
   modal,
   parseFeedSet,
+  RANKED_QUEUE,
   rankStats,
   SOURCE_NAME,
   STAT_ORIGIN,
@@ -129,9 +130,6 @@ import { fetchDdragon, fetchMetatftLookup } from "./lib/static-sources";
 
 const CURATED_DIR = "data/curated";
 
-/** Ranked TFT. The feed keys its stats by queue, and this is the only one we rate from. */
-const RANKED_QUEUE = "1100";
-
 /** The bracket a tier list is meant to describe: where the meta is actually solved. */
 const DEFAULT_RANKS = "DIAMOND,MASTER,GRANDMASTER,CHALLENGER";
 
```

### 5.7 `scripts/sync-static.ts`

`--prepare` branches off before the rollover guard, so the guard and `writeSnapshot` are unchanged for every other run.

```diff
--- a/scripts/sync-static.ts
+++ b/scripts/sync-static.ts
@@ -14,6 +14,7 @@
  *   pnpm sync:static --set 20 --source metatft   a specific set, from MetaTFT
  *   pnpm sync:static --dry-run    fetch and transform only; nothing is written
  *   pnpm sync:static --allow-set-rollover   permit flipping the active set
+ *   pnpm sync:static --set 20 --prepare     write a newer set inactive; the active set keeps serving
  *
  * Every step is an idempotent upsert, so re-running fixes a failed run.
  *
@@ -21,6 +22,11 @@
  * workflow runs this unattended, and flipping `tft_sets.is_active` to a set with no
  * curated folder would leave `/comps`, `/tiers` and `/bis` prerendering an empty
  * site. Failing loudly is the point: a new set is a person's decision.
+ *
+ * `--prepare` is how the daily workflow gets a new set ready without that decision: the
+ * set row and every new item are written inactive, items already stored are left as they
+ * are, nothing is deactivated, and the site is not revalidated (`src/lib/static/prepare.ts`,
+ * docs/runbooks/set-rollover.md). The owner's approval run then flips it.
  */
 import { parseArgs } from "node:util";
 import { z } from "zod";
@@ -38,9 +44,11 @@ import {
   type TooltipSource,
 } from "@/lib/static/cdragon";
 import { ITEM_KINDS, CHAMPION_COSTS, TRAIT_KINDS, type TraitKind } from "@/lib/static/game";
+import { loadChosen } from "@/lib/static/load-chosen";
 import { buildMetatftSnapshot } from "@/lib/static/metatft-static";
 import { lookupItemSchema, lookupUnitSchema, parseLookupEntries } from "@/lib/static/metatft-text";
-import { chooseStaticSource, parseStaticSource, type StaticChoice, switchBackGaps } from "@/lib/static/sources";
+import { prepareSnapshot, prepareTarget, type PreparedSnapshot, type StoredStaticRows } from "@/lib/static/prepare";
+import { chooseStaticSource, parseStaticSource } from "@/lib/static/sources";
 import { getSupabaseAdmin } from "@/lib/supabase/admin";
 import { chunks, must, selectAll } from "./lib/db";
 import { fetchSetLookup } from "./lib/meta-feed";
@@ -150,7 +158,7 @@ const metadataSchema = z.object({
   _metadata: z.object({ patch: z.string().nullish(), release: z.string().nullish(), generated: z.string().nullish() }),
 });
 
-async function loadMetatft(setId: number, activeSet: number | null): Promise<StaticSnapshot> {
+async function loadMetatft(setId: number, activeSet: number | null, mode: "write" | "prepare"): Promise<StaticSnapshot> {
   const [lookup, { version, files }, academy] = await Promise.all([
     required("MetaTFT", fetchMetatftLookup(setId)),
     required("Data Dragon", fetchDdragon(["tft-champion.json", "tft-trait.json", "tft-item.json"])),
@@ -180,10 +188,14 @@ async function loadMetatft(setId: number, activeSet: number | null): Promise<Sta
   printSummary(snapshot);
 
   if (academy instanceof Error) {
-    if (academyUnavailableOutcome(setId, activeSet) === "fail") {
+    if (academyUnavailableOutcome(setId, activeSet, mode) === "fail") {
       throw new Error(`TFT Academy unavailable (${academy.message}); a first load or set flip needs the cross-check, nothing written.`);
     }
-    console.warn(`TFT Academy unavailable (${academy.message}); cross-check skipped for this refresh of the active set.`);
+    console.warn(
+      mode === "prepare"
+        ? `TFT Academy unavailable (${academy.message}); cross-check skipped while set ${setId} is prepared inactive. The approval run needs it.`
+        : `TFT Academy unavailable (${academy.message}); cross-check skipped for this refresh of the active set.`,
+    );
     return snapshot;
   }
   const { compared, mismatches, notes } = crossCheckAcademy(snapshot, academy);
@@ -229,24 +241,30 @@ async function fetchCdragonLatest(): Promise<CdragonLatest | null> {
   }
 }
 
-/**
- * The snapshot for the chosen source. A switch back from MetaTFT loads both and keeps
- * CommunityDragon only when it has every champion and trait MetaTFT lists.
- */
-async function loadChosen(choice: StaticChoice, cdragon: CdragonLatest | null, current: number | null): Promise<StaticSnapshot> {
-  const { setId, source, switchBack } = choice;
-  if (source === "metatft") return loadMetatft(setId!, current);
-  if (!cdragon) throw new Error("CommunityDragon unavailable; nothing written.");
-  const fromCdragon = await loadCdragon(cdragon.data, cdragon.patch, setId);
-  if (!switchBack) return fromCdragon;
-  const fromMetatft = await loadMetatft(setId!, current);
-  const gaps = switchBackGaps(fromMetatft, fromCdragon);
-  if (gaps.length) {
-    console.warn(`Staying on MetaTFT for set ${setId}: CommunityDragon ${cdragon.patch} lacks ${gaps.join(", ")}.`);
-    return fromMetatft;
+/** Every stored trait and champion with its set, and every stored item, for `prepareSnapshot`. */
+async function storedRows(): Promise<StoredStaticRows> {
+  const db = getSupabaseAdmin();
+  const [traits, champions, items] = await Promise.all([
+    selectAll((from, to) => db.from("traits").select("api_name, set_id").order("api_name").range(from, to), "traits"),
+    selectAll((from, to) => db.from("champions").select("api_name, set_id").order("api_name").range(from, to), "champions"),
+    selectAll((from, to) => db.from("items").select("api_name").order("api_name").range(from, to), "items"),
+  ]);
+  return {
+    traits: new Map(traits.map((row) => [row.api_name, row.set_id])),
+    champions: new Map(champions.map((row) => [row.api_name, row.set_id])),
+    items: new Set(items.map((row) => row.api_name)),
+  };
+}
+
+/** A prepared set: no other set's flag is touched, stored items are never updated, nothing is deactivated. */
+async function writePrepared({ set, traits, champions, newItems }: PreparedSnapshot) {
+  const db = getSupabaseAdmin();
+  must(await db.from("tft_sets").upsert(set), "tft_sets");
+  must(await db.from("traits").upsert(traits), "traits");
+  must(await db.from("champions").upsert(champions), "champions");
+  for (const batch of chunks(newItems, 500)) {
+    must(await db.from("items").upsert(batch, { onConflict: "api_name", ignoreDuplicates: true }), "items");
   }
-  console.log(`Switching set ${setId} back to CommunityDragon ${cdragon.patch}: it has every champion and trait MetaTFT lists.`);
-  return fromCdragon;
 }
 
 async function writeSnapshot({ set, traits, champions, items }: StaticSnapshot) {
@@ -280,6 +298,7 @@ async function main() {
       source: { type: "string" },
       "dry-run": { type: "boolean", default: false },
       "allow-set-rollover": { type: "boolean", default: false },
+      prepare: { type: "boolean", default: false },
     },
   });
   const setNumber = values.set === undefined ? undefined : Number(values.set);
@@ -290,6 +309,9 @@ async function main() {
 
   const cdragon = await fetchCdragonLatest();
   const { active: current, patches } = await storedSets();
+  const prepareSet = values.prepare
+    ? prepareTarget({ set: setNumber, activeSet: current, allowSetRollover: values["allow-set-rollover"] })
+    : undefined;
   const choice = chooseStaticSource({
     set: setNumber,
     source: sourceArg,
@@ -301,7 +323,25 @@ async function main() {
     },
   });
   if (choice.notice) console.log(choice.notice);
-  const snapshot = await loadChosen(choice, cdragon, current);
+  const snapshot = await loadChosen(choice, {
+    cdragon: cdragon && { patch: cdragon.patch, load: (setId) => loadCdragon(cdragon.data, cdragon.patch, setId) },
+    loadMetatft: (setId) => loadMetatft(setId, current, prepareSet === undefined ? "write" : "prepare"),
+  });
+
+  if (prepareSet !== undefined) {
+    const prepared = prepareSnapshot(snapshot, prepareSet, await storedRows());
+    const counts =
+      `${prepared.traits.length} traits, ${prepared.champions.length} champions, ` +
+      `${prepared.newItems.length} new items (${prepared.keptItems} already stored, left as they are)`;
+    if (values["dry-run"]) {
+      console.log(`\nDry run: would prepare set ${prepareSet} inactive: ${counts}. The active set stays ${current}.`);
+      return;
+    }
+    await writePrepared(prepared);
+    // No revalidation: nothing the site serves changed.
+    console.log(`\nPrepared set ${prepareSet} inactive: ${counts}. The active set stays ${current}.`);
+    return;
+  }
 
   const rollover = current !== null && current !== snapshot.set.id;
   if (rollover && !values["allow-set-rollover"]) {
```

### 5.8 `src/lib/static/academy-check.ts` and `src/lib/static/sources.ts`

While preparing, an unreachable TFT Academy warns (D2); the approval run still needs it, because the flip goes through the normal write path with `mode` `"write"`.

```diff
--- a/src/lib/static/academy-check.ts
+++ b/src/lib/static/academy-check.ts
@@ -158,7 +158,14 @@ export function crossCheckAcademy(
   return { compared, mismatches, notes };
 }
 
-/** An unreachable TFT Academy stops a first load or set flip, not a refresh of the active set. */
-export function academyUnavailableOutcome(targetSet: number, activeSet: number | null): "fail" | "warn" {
-  return targetSet === activeSet ? "warn" : "fail";
+/**
+ * An unreachable TFT Academy stops a first load or set flip, not a refresh of the active set
+ * or a prepare (`--prepare` writes the set inactive; the flip that follows needs the check).
+ */
+export function academyUnavailableOutcome(
+  targetSet: number,
+  activeSet: number | null,
+  mode: "write" | "prepare" = "write",
+): "fail" | "warn" {
+  return mode === "prepare" || targetSet === activeSet ? "warn" : "fail";
 }
```

```diff
--- a/src/lib/static/sources.ts
+++ b/src/lib/static/sources.ts
@@ -98,7 +98,7 @@ export function chooseStaticSource(input: {
       source: "cdragon",
       notice:
         `CommunityDragon ${cdragon.version} lists set ${newest}, newer than the active set ${target}; the active set stays ${target}. ` +
-        `Switching sets is an owner step: pnpm sync:static --set ${newest} --allow-set-rollover, once data/curated/${newest}/ is ready.`,
+        "The daily workflow prepares a new set once MetaTFT's ranked feed reports it, and the owner approves the switch once (docs/runbooks/set-rollover.md).",
     };
   }
   return { setId: target, source: "cdragon" };
```

### 5.9 `src/lib/curated/validate.ts` and `scripts/seed-curated.ts`

A prepared set's comp can reuse a live comp's slug. `comps.slug` is unique, so seeding both would move the live comp to the new set. `compsToSeed` keeps the active set's comp, else the newer set's (D6), and prints a note for each one held back. Same-set duplicates still reach `checkCompSet`.

```diff
--- a/src/lib/curated/validate.ts
+++ b/src/lib/curated/validate.ts
@@ -439,6 +439,35 @@ export function validateComp(input: {
   };
 }
 
+/**
+ * The comps to seed when two set folders use one slug (comps.slug is unique, so seeding
+ * both would move the live comp to the other set): the active set's comp, else the newer
+ * set's. A prepared set's comp therefore never replaces a live one, and takes the slug
+ * once its set is active. Duplicates inside one set are kept for `checkCompSet`.
+ */
+export function compsToSeed(
+  comps: readonly SeedComp[],
+  activeSetId: number | undefined,
+): { comps: SeedComp[]; notes: string[] } {
+  const rank = (setId: number) => (setId === activeSetId ? Number.POSITIVE_INFINITY : setId);
+  const winner = new Map<string, SeedComp>();
+  for (const comp of comps) {
+    const held = winner.get(comp.slug);
+    if (!held || rank(comp.setId) > rank(held.setId)) winner.set(comp.slug, comp);
+  }
+  const notes: string[] = [];
+  const kept = comps.filter((comp) => {
+    const held = winner.get(comp.slug);
+    if (!held || held.setId === comp.setId) return true;
+    const active = activeSetId === undefined ? "no set" : `set ${activeSetId}`;
+    notes.push(
+      `${comp.file}: slug "${comp.slug}" is also set ${held.setId}'s (${held.file}), so it is not seeded while ${active} is active.`,
+    );
+    return false;
+  });
+  return { comps: kept, notes };
+}
+
 /** Checks across files: comp slugs are unique across every set folder. */
 export function checkCompSet(comps: readonly SeedComp[]): SeedIssue[] {
   const bySlug = new Map<string, string>();
```

```diff
--- a/scripts/seed-curated.ts
+++ b/scripts/seed-curated.ts
@@ -32,6 +32,7 @@ import {
 import {
   checkCompSet,
   checkTierListSet,
+  compsToSeed,
   currentListsForActiveSet,
   formatIssue,
   validateComp,
@@ -240,13 +241,16 @@ async function main() {
   for (const note of currentNotes) console.log(note);
   issues.push(...checkTierListSet(lists));
 
-  const comps: SeedComp[] = [];
+  const parsedComps: SeedComp[] = [];
   for (const { file, setId } of compFiles) {
     if (missingSet(file, setId)) continue;
     const result = validateComp({ file, text: await readFile(file, "utf8"), setId, index });
     issues.push(...result.issues);
-    if (result.comp) comps.push(result.comp);
+    if (result.comp) parsedComps.push(result.comp);
   }
+  // A prepared set's comp never takes a slug the active set's comp uses.
+  const { comps, notes: compNotes } = compsToSeed(parsedComps, activeSetId);
+  for (const note of compNotes) console.log(note);
   issues.push(...checkCompSet(comps));
 
   if (issues.length) {
```

### 5.10 `scripts/sync-bis.ts` and `scripts/sync-openers.ts`

With no `--set`, both use the active set (`syncSetFrom`), never the newest stored set.

```diff
--- a/scripts/sync-bis.ts
+++ b/scripts/sync-bis.ts
@@ -35,11 +35,11 @@ import {
 } from "@/lib/curated/bis-sync";
 import { CHAMPION_BIS_FILE, championBisFileSchema } from "@/lib/curated/schemas";
 import { formatIssue, parseYaml, type SeedIssue } from "@/lib/curated/validate";
-import { getJson, parseFeedSet, SOURCE_NAME, STAT_ORIGIN } from "./lib/meta-feed";
+import { syncSetFrom } from "@/lib/sync/daily-plan";
+import { getJson, parseFeedSet, RANKED_QUEUE, SOURCE_NAME, STAT_ORIGIN } from "./lib/meta-feed";
 import { loadReferences, type References } from "./lib/references";
 
 const CURATED_DIR = "data/curated";
-const RANKED_QUEUE = "1100";
 /** One request per champion; this is polite and still finishes in well under a minute. */
 const FETCH_CONCURRENCY = 4;
 /** Changes printed in full before the report summarises the rest. */
@@ -153,7 +153,8 @@ async function main() {
   const ranks = values.rank.split(",");
   const bracket = ranks.length > 1 ? `${ranks[0]}+` : values.rank;
 
-  const setId = values.set ? number("set", values.set) : Math.max(...refs.setIds);
+  // The active set unless --set names another: never the newest stored set, which may be a prepared one.
+  const setId = syncSetFrom(values.set, refs.activeSetId);
   // Shop units only, which is every playable unit of the set, Riftbeasts included (§4.8).
   const champions = [...refs.index.champions]
     .filter(([apiName, champion]) => champion.setId === setId && refs.shopUnits.has(apiName))
```

```diff
--- a/scripts/sync-openers.ts
+++ b/scripts/sync-openers.ts
@@ -3,7 +3,7 @@
  *
  *   pnpm sync:openers                  cluster early units, derive, validate, overwrite openers.yaml
  *   pnpm sync:openers --dry-run        everything but the write, and print what would change
- *   pnpm sync:openers --set 18
+ *   pnpm sync:openers --set 20        another stored set (default: the active set)
  *   pnpm sync:openers --max-openers 8
  *
  * Derives stage-2 opener boards from MetaTFT comp clusters (architecture §7, §8):
@@ -30,6 +30,7 @@ import { COMPS_DIR, OPENERS_FILE, compFileSchema } from "@/lib/curated/schemas";
 import { formatIssue, parseYaml } from "@/lib/curated/validate";
 import type { NameBook } from "@/lib/static/names";
 import type { TierRank } from "@/lib/static/game";
+import { syncSetFrom } from "@/lib/sync/daily-plan";
 import { loadReferences, type References } from "./lib/references";
 
 const CURATED_DIR = "data/curated";
@@ -53,7 +54,8 @@ async function main() {
 
   const refs: References = await loadReferences();
 
-  const setId = values.set ? Number(values.set) : Math.max(...refs.setIds);
+  // The active set unless --set names another: never the newest stored set, which may be a prepared one.
+  const setId = syncSetFrom(values.set, refs.activeSetId);
   if (!refs.setIds.has(setId)) {
     throw new Error(`Set ${setId} has no static data. Known sets: ${[...refs.setIds].sort().join(", ")}`);
   }
```

### 5.11 `.github/workflows/sync-meta.yml` (rewritten, CRLF, full text)

Every `${{ }}` value reaches a script through `env`, never pasted into `run`. `shell: bash` gives `-eo pipefail`, so a failure still fails through `tee`. With `continue-on-error`, a failed step's `outcome` is `failure` while the job stays successful, so the summary reads outcomes and the gate step fails the job after the commit.

```yaml
# Daily MetaTFT to data/curated sync (README "Daily automation").
#
# Order: `pnpm sync:plan` decides what this run does (src/lib/sync/daily-plan.ts):
#   refresh   the usual day: `pnpm sync:static`, then meta, BIS and openers for the active set.
#   prepare   MetaTFT's ranked feed reports a newer set: the active set is refreshed as usual,
#             the new set's static rows are written inactive (`sync:static --set N --prepare`),
#             meta, BIS and openers write data/curated/N/ (seeded, never current), and an
#             issue labelled set-rollover asks the owner to approve. The site keeps serving
#             the active set.
#   activate  the owner's approval: Run workflow with activate_set N. The only run that
#             passes --allow-set-rollover (docs/runbooks/set-rollover.md).
#
# A failed sync step does not stop the others (T046): static, prepare, meta, BIS and openers
# run with continue-on-error, so one failing source never freezes comps again. What did change
# still goes through `pnpm build` before it is committed, and the run still ends red: the
# summary step names every failed step, and the gate step fails the job after the commit.
# The plan, the activation, the build and the push still stop the run where they fail.
#
# `sync:meta --seed` writes tier lists and comps straight to Supabase and revalidates the live
# site before the build gate runs, so a failed build stops a bad commit, not that live write.
#
# Failures open or update one issue labelled sync-failure, with each failed step's last log
# lines (secret values removed); a green run closes it, so the next failure opens a new one.

name: Sync static, meta, BIS, and openers

on:
  schedule:
    # 03:00 UTC = 10:00 Asia/Bangkok. Ahead of the Vercel Riot cron (04:17 UTC).
    - cron: "0 3 * * *"
  workflow_dispatch:
    inputs:
      activate_set:
        description: "Owner approval only: the prepared set number to make active (leave empty for a normal sync)"
        type: string
        required: false
        default: ""

permissions:
  contents: write
  # The sync-failure and set-rollover issue steps below.
  issues: write

# Never let a manual run and the scheduled run race each other to push.
concurrency:
  group: sync-meta
  cancel-in-progress: false

jobs:
  sync:
    runs-on: ubuntu-latest
    timeout-minutes: 30
    env:
      # Read by src/lib/env.ts (supabaseAdminEnv): scripts/lib/references.ts and seed-curated.
      NEXT_PUBLIC_SUPABASE_URL: ${{ secrets.NEXT_PUBLIC_SUPABASE_URL }}
      SUPABASE_SERVICE_ROLE_KEY: ${{ secrets.SUPABASE_SERVICE_ROLE_KEY }}
      # Read by supabasePublicEnv(): the anon client the build-time prerender uses to read
      # the tables the changed files feed into (architecture section 8). Only needed by the
      # build gate below, but declaring it once here is simplest.
      NEXT_PUBLIC_SUPABASE_ANON_KEY: ${{ secrets.NEXT_PUBLIC_SUPABASE_ANON_KEY }}
      # Read by scripts/lib/revalidate.ts after the seed. Unset SITE_URL = skip with a warning.
      SITE_URL: ${{ secrets.SITE_URL }}
      REVALIDATE_SECRET: ${{ secrets.REVALIDATE_SECRET }}
    steps:
      - uses: actions/checkout@v7
        with:
          fetch-depth: 0

      # Version comes from package.json "packageManager".
      - uses: pnpm/action-setup@v6

      # @supabase/supabase-js requires Node >= 22; 24 matches local development.
      - uses: actions/setup-node@v7
        with:
          node-version: 24
          cache: pnpm

      - run: pnpm install --frozen-lockfile

      # Read-only. Stops the run on a branch other than main, a missing active set, a feed
      # older than the active set, or an activate_set that is not a prepared, newer set.
      # The input reaches the script through env, never pasted into the script text.
      # `shell: bash` adds pipefail, so a failing command still fails through `tee`.
      - name: Plan the run
        id: plan
        shell: bash
        env:
          ACTIVATE_SET: ${{ inputs.activate_set }}
        run: pnpm sync:plan 2>&1 | tee "$RUNNER_TEMP/plan.log"

      # Static game data first: everything below resolves `api_name`s against the
      # champions/traits/items tables. No --allow-set-rollover here: this refreshes the
      # active set only, and a newer set is the prepare step's job.
      - name: Sync static game data
        id: static
        if: steps.plan.outputs.mode != 'activate'
        continue-on-error: true
        shell: bash
        run: pnpm sync:static 2>&1 | tee "$RUNNER_TEMP/static.log"

      # Inactive rows only: no is_active flip, stored items never updated, no revalidation.
      - name: Prepare the new set's static data
        id: prepare
        if: steps.plan.outputs.mode == 'prepare'
        continue-on-error: true
        shell: bash
        env:
          TARGET_SET: ${{ steps.plan.outputs.target_set }}
        run: pnpm sync:static --set "$TARGET_SET" --prepare 2>&1 | tee "$RUNNER_TEMP/prepare.log"

      # The owner's approval. No continue-on-error: a failed flip skips meta, BIS and openers.
      - name: Activate the approved set
        id: activate
        if: steps.plan.outputs.mode == 'activate'
        shell: bash
        env:
          TARGET_SET: ${{ steps.plan.outputs.target_set }}
        run: pnpm sync:static --set "$TARGET_SET" --allow-set-rollover 2>&1 | tee "$RUNNER_TEMP/activate.log"

      # package.json already wraps these in `tsx --conditions=react-server
      # --env-file-if-exists=.env.local`; there is no .env.local here, so env comes from above.
      # Skipped only when the new set's static rows failed to load.
      - name: Sync tier lists and comps, then seed
        id: meta
        if: steps.prepare.outcome != 'failure'
        continue-on-error: true
        shell: bash
        env:
          TARGET_SET: ${{ steps.plan.outputs.target_set }}
        run: pnpm sync:meta --set "$TARGET_SET" --seed 2>&1 | tee "$RUNNER_TEMP/meta.log"

      - name: Sync best-in-slot builds
        id: bis
        if: steps.prepare.outcome != 'failure'
        continue-on-error: true
        shell: bash
        env:
          TARGET_SET: ${{ steps.plan.outputs.target_set }}
        run: pnpm sync:bis --set "$TARGET_SET" 2>&1 | tee "$RUNNER_TEMP/bis.log"

      - name: Sync stage-2 openers
        id: openers
        if: steps.prepare.outcome != 'failure'
        continue-on-error: true
        shell: bash
        env:
          TARGET_SET: ${{ steps.plan.outputs.target_set }}
        run: pnpm sync:openers --set "$TARGET_SET" 2>&1 | tee "$RUNNER_TEMP/openers.log"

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

      # Gate the commit on a real build, not just the generators' own schema checks: those
      # validate each file in isolation and don't know about openers.yaml's pivots or anything
      # else the site resolves at prerender time.
      - name: Build against the changed files
        id: build
        if: steps.diff.outputs.changed == 'true'
        shell: bash
        run: pnpm build 2>&1 | tee "$RUNNER_TEMP/build.log"

      - name: Commit and push data/curated changes
        id: commit
        if: steps.diff.outputs.changed == 'true'
        run: |
          git add data/curated
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git commit -m "chore(auto): daily meta, bis, and openers sync"
          # Pick up anything pushed to main while the sync ran.
          git pull --rebase origin main
          git push origin HEAD:main

      # Reads every step's outcome and log; writes the issue texts with secret values removed.
      - name: Summarize the sync steps
        id: report
        if: ${{ !cancelled() }}
        env:
          PLAN_MODE: ${{ steps.plan.outputs.mode }}
          ACTIVE_SET: ${{ steps.plan.outputs.active_set }}
          TARGET_SET: ${{ steps.plan.outputs.target_set }}
          OUTCOME_PLAN: ${{ steps.plan.outcome }}
          OUTCOME_STATIC: ${{ steps.static.outcome }}
          OUTCOME_PREPARE: ${{ steps.prepare.outcome }}
          OUTCOME_ACTIVATE: ${{ steps.activate.outcome }}
          OUTCOME_META: ${{ steps.meta.outcome }}
          OUTCOME_BIS: ${{ steps.bis.outcome }}
          OUTCOME_OPENERS: ${{ steps.openers.outcome }}
          OUTCOME_BUILD: ${{ steps.build.outcome }}
          OUTCOME_COMMIT: ${{ steps.commit.outcome }}
        run: pnpm sync:report

      # One open issue per prepared set: later prepare runs comment on it.
      - name: Ask the owner to approve the new set
        if: ${{ !cancelled() && steps.plan.outputs.mode == 'prepare' }}
        env:
          GH_TOKEN: ${{ github.token }}
          TARGET_SET: ${{ steps.plan.outputs.target_set }}
        run: |
          export TITLE="Set $TARGET_SET is prepared: approve to make it active"
          body="$RUNNER_TEMP/set-rollover.md"
          if [ ! -s "$body" ]; then
            printf 'This run prepared set %s: %s/%s/actions/runs/%s\n\nSteps: docs/runbooks/set-rollover.md.\n' \
              "$TARGET_SET" "$GITHUB_SERVER_URL" "$GITHUB_REPOSITORY" "$GITHUB_RUN_ID" > "$body"
          fi
          gh label create set-rollover --color 0e8a16 \
            --description "Automated: a new set is prepared and waits for the owner" --force
          existing=$(gh issue list --label set-rollover --state open --json number,title \
            --jq '[.[] | select(.title == env.TITLE)][0].number // empty')
          if [ -n "$existing" ]; then
            gh issue comment "$existing" --body-file "$body"
          else
            gh issue create --title "$TITLE" --label set-rollover --body-file "$body"
          fi

      - name: Close the approved set's rollover issue
        if: ${{ success() && steps.plan.outputs.mode == 'activate' && steps.report.outputs.failed == 'false' }}
        env:
          GH_TOKEN: ${{ github.token }}
          TARGET_SET: ${{ steps.plan.outputs.target_set }}
        run: |
          export TITLE="Set $TARGET_SET is prepared: approve to make it active"
          run_url="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID"
          for number in $(gh issue list --label set-rollover --state open --json number,title \
            --jq '.[] | select(.title == env.TITLE) | .number'); do
            gh issue close "$number" --comment "Set $TARGET_SET is now the active set: $run_url"
          done

      # After the commit, so a failed step never holds back what the other steps wrote.
      - name: Fail the run when a sync step failed
        if: ${{ !cancelled() && steps.report.outputs.failed == 'true' }}
        env:
          FAILED_STEPS: ${{ steps.report.outputs.failed_steps }}
        run: |
          echo "Failed steps: $FAILED_STEPS"
          exit 1

      # `if: failure()` runs when any step above failed, whichever one it was (Task 31).
      # One issue per incident rather than one per day: an open sync-failure issue gets a
      # comment with this run's report instead of a pile of duplicates.
      - name: Open or update an issue on failure
        if: failure()
        env:
          GH_TOKEN: ${{ github.token }}
        run: |
          run_url="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID"
          body="$RUNNER_TEMP/sync-failure.md"
          if [ ! -s "$body" ]; then
            printf 'The daily sync failed: %s\n\nThe summary step wrote no report; open the run for the log.\n' "$run_url" > "$body"
          fi
          # --force makes this idempotent: safe on every failure, not just the first.
          gh label create sync-failure --color d73a4a \
            --description "Automated: a sync-meta.yml run failed" --force
          existing=$(gh issue list --label sync-failure --state open --json number --jq '.[0].number // empty')
          if [ -n "$existing" ]; then
            gh issue comment "$existing" --body-file "$body"
          else
            gh issue create --title "sync-meta.yml failed" --label sync-failure --body-file "$body"
          fi

      # A green run ends the incident, so the next failure opens a fresh issue.
      - name: Close the sync-failure issue after a green run
        if: success()
        env:
          GH_TOKEN: ${{ github.token }}
        run: |
          run_url="$GITHUB_SERVER_URL/$GITHUB_REPOSITORY/actions/runs/$GITHUB_RUN_ID"
          for number in $(gh issue list --label sync-failure --state open --json number --jq '.[].number'); do
            gh issue close "$number" --comment "This run passed, so the incident is over: $run_url"
          done
```

### 5.12 Which failures continue and which stop

| Step | On failure | What still runs |
|---|---|---|
| Plan the run | stops | summary, gate, failure issue |
| Sync static game data (cross-check mismatch, MetaTFT, Data Dragon or CommunityDragon outage, Supabase or revalidate error) | continues | prepare, meta, BIS, openers, build, commit, then the run fails |
| Prepare the new set's static data | continues | build and commit of anything else changed; meta, BIS and openers of the new set are skipped (they need its static rows); the rollover issue says "not fully prepared yet" |
| Activate the approved set | stops | summary, gate, failure issue; the rollover issue stays open |
| Sync tier lists and comps, then seed | continues | BIS, openers, build, commit, then the run fails |
| Sync best-in-slot builds | continues | openers, build, commit, then the run fails |
| Sync stage-2 openers | continues | build, commit, then the run fails |
| Build against the changed files | stops | nothing is committed; summary, gate, failure issue |
| Commit and push | stops | summary, gate, failure issue |

### 5.13 Invariants

1. Only the step with id `activate` passes `--allow-set-rollover`, and it runs only when the plan is `activate`, which needs the owner's `activate_set` input on a manual run from `main`. A scheduled run has no input, so it can never activate.
2. The approval is refused unless the set is newer than the active one, equals MetaTFT's feed set, has stored champions and has `data/curated/N/champion-tiers.yaml`.
3. A prepared set is invisible on the site: comps are read with `set.is_active = true` (`queries.ts:344,537-541,562-567`), tier lists by `is_current` (only the active set's lists are current, `currentListsForActiveSet`), and build-time files through `readActiveCuratedFile` (`curated-files.ts:44`).
4. `--prepare` never writes `is_active = true`, never updates a stored item, and never revalidates.
5. A run on a ref other than `refs/heads/main` stops in the plan (the commit step pushes to `main`).
6. No hardcoded set, champion or item: every set number comes from `tft_sets`, MetaTFT's feed, or the owner's input.
7. No secret value reaches an issue: `sync:report` redacts the five job env values before writing either issue text.
8. One open `sync-failure` issue per incident; one open `set-rollover` issue per prepared set (exact title match).
9. Zero em dashes in the workflow (a test pins it) and in every new file.

## 6. Tests to add

Red first: write the test files of 6.1 to 6.7 before any source change. Expected red, measured in the scratch copy with the test files added and every source file at `53fcec5`:

`Test Files 9 failed (9)`, `Tests 7 failed | 63 passed (70)`.

- 5 files fail at import, with no test run: 6.1 to 6.4 (their modules do not exist) and 6.7 (`scripts/sync-meta-workflow.test.ts` imports `REPORTED_STEPS` from `@/lib/sync/run-report`).
- 7 tests fail: 2 in 6.5 (`fetchFeedSet` is not exported), 3 `compsToSeed` tests (not exported), `academyUnavailableOutcome` prepare (returns `"fail"`), and the sources notice (old text).

Green after section 5: same 9 files, `Test Files 9 passed (9)`, `Tests 119 passed (119)`. With `run-report.ts` in place but the old workflow, 6.7 has 12 failing tests (informational, measured in scratch).

### 6.1 `src/lib/sync/daily-plan.test.ts` (new, LF, 13 tests)

```ts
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
```

### 6.2 `src/lib/sync/run-report.test.ts` (new, LF, 7 tests)

```ts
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
```

### 6.3 `src/lib/static/prepare.test.ts` (new, LF, 6 tests)

```ts
import { describe, expect, it } from "vitest";
import type { StaticSnapshot } from "./cdragon";
import { prepareSnapshot, prepareTarget, type StoredStaticRows } from "./prepare";

// Fixture rows only: set 20 stands for any set newer than the active one.
const snapshot = (setId = 20): StaticSnapshot => ({
  set: { id: setId, mutator: `TFTSet${setId}`, name: `Set ${setId}`, patch: "17.1", is_active: true },
  traits: [{ api_name: `TFT${setId}_Bruiser`, name: "Bruiser", set_id: setId, breakpoints: [] }],
  champions: [{ api_name: `TFT${setId}_Ahri`, name: "Ahri", set_id: setId, cost: 3 }],
  items: [
    { api_name: "TFT_Item_BFSword", name: "B.F. Sword", kind: "component", is_active: true },
    { api_name: `TFT${setId}_Item_New`, name: "New Item", kind: "completed", is_active: true },
  ],
  warnings: [],
});

const stored = (input: Partial<StoredStaticRows> = {}): StoredStaticRows => ({
  champions: new Map([["TFT19_Ahri", 19]]),
  traits: new Map([["TFT19_Bruiser", 19]]),
  items: new Set(["TFT_Item_BFSword"]),
  ...input,
});

describe("prepareTarget", () => {
  it("returns a set newer than the active one", () => {
    expect(prepareTarget({ set: 20, activeSet: 19, allowSetRollover: false })).toBe(20);
  });

  it("refuses a run that could flip or overwrite the active set", () => {
    expect(() => prepareTarget({ set: undefined, activeSet: 19, allowSetRollover: false })).toThrowError(
      "--prepare needs --set <number>.",
    );
    expect(() => prepareTarget({ set: 20, activeSet: 19, allowSetRollover: true })).toThrowError(
      "--prepare never flips the active set; drop --allow-set-rollover.",
    );
    expect(() => prepareTarget({ set: 20, activeSet: null, allowSetRollover: false })).toThrowError(
      "--prepare needs an active set that keeps serving, and no set is active yet.",
    );
    for (const set of [19, 18]) {
      expect(() => prepareTarget({ set, activeSet: 19, allowSetRollover: false })).toThrowError(
        `--prepare is for a set newer than the active set 19; set ${set} is not. pnpm sync:static refreshes the active set.`,
      );
    }
  });
});

describe("prepareSnapshot", () => {
  it("writes the set inactive and inserts only the items not stored yet, inactive", () => {
    const prepared = prepareSnapshot(snapshot(), 20, stored());
    expect(prepared.set).toStrictEqual({ id: 20, mutator: "TFTSet20", name: "Set 20", patch: "17.1", is_active: false });
    expect(prepared.traits).toStrictEqual(snapshot().traits);
    expect(prepared.champions).toStrictEqual(snapshot().champions);
    expect(prepared.newItems).toStrictEqual([
      { api_name: "TFT20_Item_New", name: "New Item", kind: "completed", is_active: false },
    ]);
    expect(prepared.keptItems).toBe(1);
  });

  it("runs again over its own rows", () => {
    const again = stored({
      champions: new Map([["TFT20_Ahri", 20]]),
      traits: new Map([["TFT20_Bruiser", 20]]),
      items: new Set(["TFT_Item_BFSword", "TFT20_Item_New"]),
    });
    const prepared = prepareSnapshot(snapshot(), 20, again);
    expect(prepared.newItems).toStrictEqual([]);
    expect(prepared.keptItems).toBe(2);
  });

  it("refuses game data for another set", () => {
    expect(() => prepareSnapshot(snapshot(19), 20, stored())).toThrowError(
      "The loaded game data is set 19, not set 20; nothing written.",
    );
  });

  it("refuses to move a trait or champion row from another set", () => {
    const clash = stored({ champions: new Map([["TFT20_Ahri", 19]]), traits: new Map([["TFT20_Bruiser", 19]]) });
    expect(() => prepareSnapshot(snapshot(), 20, clash)).toThrowError(
      "Set 20 reuses api names stored for another set (trait TFT20_Bruiser is stored for set 19; champion TFT20_Ahri is stored for set 19); nothing written.",
    );
  });
});
```

### 6.4 `src/lib/static/load-chosen.test.ts` (new, LF, 6 tests)

```ts
import { describe, expect, it, vi } from "vitest";
import { loadChosen, type SnapshotLoaders } from "./load-chosen";

type Rows = { from: string; champions: { api_name: string }[]; traits: { api_name: string }[] };

const rows = (from: string, champions: string[], traits: string[]): Rows => ({
  from,
  champions: champions.map((api_name) => ({ api_name })),
  traits: traits.map((api_name) => ({ api_name })),
});

const FULL = ["TFT19_Ahri", "TFT19_Viego"];

function loaders(cdragonChampions: string[] | null) {
  const loadCdragon = vi.fn(async () => rows("cdragon", cdragonChampions ?? [], ["TFT19_Bruiser"]));
  const loadMetatft = vi.fn(async () => rows("metatft", FULL, ["TFT19_Bruiser"]));
  const log = vi.fn();
  const warn = vi.fn();
  const value: SnapshotLoaders<Rows> = {
    cdragon: cdragonChampions === null ? null : { patch: "17.2", load: loadCdragon },
    loadMetatft,
    log,
    warn,
  };
  return { value, loadCdragon, loadMetatft, log, warn };
}

describe("loadChosen", () => {
  it("reads MetaTFT alone for a MetaTFT choice, even with CommunityDragon down", async () => {
    const { value, loadCdragon, loadMetatft } = loaders(null);
    await expect(loadChosen({ setId: 19, source: "metatft" }, value)).resolves.toMatchObject({ from: "metatft" });
    expect(loadMetatft).toHaveBeenCalledWith(19);
    expect(loadCdragon).not.toHaveBeenCalled();
  });

  it("needs a set number for MetaTFT", async () => {
    const { value } = loaders(FULL);
    await expect(loadChosen({ source: "metatft" }, value)).rejects.toThrowError("A MetaTFT load needs a set number.");
  });

  it("stops with nothing loaded when CommunityDragon is chosen but unreachable", async () => {
    const { value, loadMetatft } = loaders(null);
    await expect(loadChosen({ setId: 19, source: "cdragon" }, value)).rejects.toThrowError(
      "CommunityDragon unavailable; nothing written.",
    );
    expect(loadMetatft).not.toHaveBeenCalled();
  });

  it("reads CommunityDragon alone when no switch back is due", async () => {
    const { value, loadCdragon, loadMetatft } = loaders(FULL);
    await expect(loadChosen({ setId: 19, source: "cdragon" }, value)).resolves.toMatchObject({ from: "cdragon" });
    expect(loadCdragon).toHaveBeenCalledWith(19);
    expect(loadMetatft).not.toHaveBeenCalled();
  });

  it("switches back to CommunityDragon when it lacks nothing MetaTFT lists", async () => {
    const { value, log } = loaders(FULL);
    await expect(loadChosen({ setId: 19, source: "cdragon", switchBack: true }, value)).resolves.toMatchObject({
      from: "cdragon",
    });
    expect(log).toHaveBeenCalledWith(
      "Switching set 19 back to CommunityDragon 17.2: it has every champion and trait MetaTFT lists.",
    );
  });

  it("stays on MetaTFT and names the gaps when CommunityDragon lacks a champion", async () => {
    const { value, warn } = loaders(["TFT19_Ahri"]);
    await expect(loadChosen({ setId: 19, source: "cdragon", switchBack: true }, value)).resolves.toMatchObject({
      from: "metatft",
    });
    expect(warn).toHaveBeenCalledWith("Staying on MetaTFT for set 19: CommunityDragon 17.2 lacks TFT19_Viego.");
  });
});
```

### 6.5 `scripts/lib/meta-feed.test.ts` (new, LF, 2 tests)

```ts
import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchFeedSet, RANKED_QUEUE } from "./meta-feed";

function stubFetch(status: number, body: unknown) {
  const fetchMock = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("fetchFeedSet", () => {
  it("reads the set from the ranked feed's current patch", async () => {
    const fetchMock = stubFetch(200, { tft_set: "TFTSet19", results: [], games: [], updated: 0 });
    await expect(fetchFeedSet()).resolves.toBe(19);
    const url = new URL(String((fetchMock.mock.calls[0] as unknown[])[0]));
    expect(url.pathname).toBe("/tft-stat-api/units");
    expect(url.searchParams.get("queue")).toBe(RANKED_QUEUE);
    expect(url.searchParams.get("patch")).toBe("current");
  });

  it("returns null with a warning when the feed fails or its label cannot be read", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    stubFetch(500, {});
    await expect(fetchFeedSet()).resolves.toBeNull();
    stubFetch(200, { tft_set: "Set19" });
    await expect(fetchFeedSet()).resolves.toBeNull();
    stubFetch(200, { results: [] });
    await expect(fetchFeedSet()).resolves.toBeNull();
    expect(warn).toHaveBeenCalledTimes(3);
    expect(warn.mock.calls[1]?.[0]).toBe(
      'MetaTFT feed set unavailable (MetaTFT reported the set as "Set19", which this script can\'t read.).',
    );
  });
});
```

### 6.6 Edited tests: `academy-check.test.ts` (+1), `sources.test.ts` (1 renamed), `validate.test.ts` (+3)

```diff
--- a/src/lib/static/academy-check.test.ts
+++ b/src/lib/static/academy-check.test.ts
@@ -132,4 +132,9 @@ describe("parseAcademyPage / academyUnavailableOutcome", () => {
     expect(academyUnavailableOutcome(19, 19)).toBe("warn");
     expect(academyUnavailableOutcome(19, null)).toBe("fail");
   });
+
+  it("only warns while preparing a newer set inactive", () => {
+    expect(academyUnavailableOutcome(20, 19, "prepare")).toBe("warn");
+    expect(academyUnavailableOutcome(20, 19, "write")).toBe("fail");
+  });
 });
```

```diff
--- a/src/lib/static/sources.test.ts
+++ b/src/lib/static/sources.test.ts
@@ -29,13 +29,13 @@ describe("chooseStaticSource", () => {
     expect(choose({ activeSet: 18 })).toStrictEqual({ setId: 18, source: "cdragon" });
   });
 
-  it("keeps the active set when CommunityDragon lists a newer one, and names the owner step", () => {
+  it("keeps the active set when CommunityDragon lists a newer one, and names the approval path", () => {
     expect(choose({ activeSet: 18, cdragon: { version: "17.1", sets: [...UP_TO_18, 20] } })).toStrictEqual({
       setId: 18,
       source: "cdragon",
       notice:
         "CommunityDragon 17.1 lists set 20, newer than the active set 18; the active set stays 18. " +
-        "Switching sets is an owner step: pnpm sync:static --set 20 --allow-set-rollover, once data/curated/20/ is ready.",
+        "The daily workflow prepares a new set once MetaTFT's ranked feed reports it, and the owner approves the switch once (docs/runbooks/set-rollover.md).",
     });
   });
 
```

```diff
--- a/src/lib/curated/validate.test.ts
+++ b/src/lib/curated/validate.test.ts
@@ -2,6 +2,7 @@ import { describe, expect, it } from "vitest";
 import {
   checkCompSet,
   checkTierListSet,
+  compsToSeed,
   currentListsForActiveSet,
   formatIssue,
   formatPath,
@@ -352,6 +353,35 @@ describe("validateComp: board rules", () => {
   });
 });
 
+describe("compsToSeed", () => {
+  const comp = (file: string, slug: string, setId: number) => ({ file, slug, setId }) as SeedComp;
+  const live = comp("data/curated/19/comps/a.yaml", "a", 19);
+  const prepared = comp("data/curated/20/comps/a.yaml", "a", 20);
+  const other = comp("data/curated/20/comps/b.yaml", "b", 20);
+
+  it("keeps the active set's comp when a prepared set reuses its slug", () => {
+    expect(compsToSeed([live, prepared, other], 19)).toStrictEqual({
+      comps: [live, other],
+      notes: [
+        'data/curated/20/comps/a.yaml: slug "a" is also set 19\'s (data/curated/19/comps/a.yaml), so it is not seeded while set 19 is active.',
+      ],
+    });
+  });
+
+  it("hands the slug to the new set once it is active, and to the newer set when neither is", () => {
+    expect(compsToSeed([live, prepared], 20).comps).toStrictEqual([prepared]);
+    expect(compsToSeed([prepared, live], 18).comps).toStrictEqual([prepared]);
+  });
+
+  it("leaves a duplicate inside one set to checkCompSet", () => {
+    const twin = comp("data/curated/19/comps/a-2.yaml", "a", 19);
+    const { comps, notes } = compsToSeed([live, twin], 19);
+    expect(comps).toStrictEqual([live, twin]);
+    expect(notes).toStrictEqual([]);
+    expect(checkCompSet(comps)).toHaveLength(1);
+  });
+});
+
 describe("checkCompSet", () => {
   const comp = (file: string, slug: string) => ({ file, slug }) as SeedComp;
 
```

### 6.7 `scripts/sync-meta-workflow.test.ts` (+13 tests)

```diff
--- a/scripts/sync-meta-workflow.test.ts
+++ b/scripts/sync-meta-workflow.test.ts
@@ -1,5 +1,7 @@
 /**
- * Pins `.github/workflows/sync-meta.yml`'s "Check for changes" step (T040).
+ * Pins `.github/workflows/sync-meta.yml`'s "Check for changes" step (T040), and the T046
+ * shape: a plan step first, failed sync steps that no longer skip the others, the prepared
+ * set's approval issue, and the one step that may flip the active set.
  *
  * The daily job built and committed only when `git diff --quiet -- data/curated` said something
  * changed. `git diff` never lists untracked files, so on a day when every change was a new file
@@ -13,20 +15,35 @@ import os from "node:os";
 import path from "node:path";
 import { parse } from "yaml";
 import { describe, expect, it } from "vitest";
+import { REPORTED_STEPS } from "@/lib/sync/run-report";
 
-type Step = { name?: string; id?: string; if?: string; run?: string };
+type Step = {
+  name?: string;
+  id?: string;
+  if?: string;
+  run?: string;
+  shell?: string;
+  env?: Record<string, string>;
+  "continue-on-error"?: boolean;
+};
+
+const workflowText = (): string =>
+  readFileSync(path.join(process.cwd(), ".github", "workflows", "sync-meta.yml"), "utf8");
+
+type Workflow = {
+  on?: { workflow_dispatch?: { inputs?: Record<string, { type?: string; required?: boolean; default?: string }> } };
+  jobs?: { sync?: { steps?: Step[] } };
+};
 
 function workflowSteps(): Step[] {
-  const text = readFileSync(
-    path.join(process.cwd(), ".github", "workflows", "sync-meta.yml"),
-    "utf8",
-  );
-  const doc = parse(text) as { jobs?: { sync?: { steps?: Step[] } } };
+  const doc = parse(workflowText()) as Workflow;
   const steps = doc.jobs?.sync?.steps;
   if (!steps) throw new Error("sync-meta.yml has no jobs.sync.steps");
   return steps;
 }
 
+const indexOf = (name: string): number => workflowSteps().findIndex((s) => s.name === name);
+
 function step(name: string): Step {
   const found = workflowSteps().find((s) => s.name === name);
   if (!found) throw new Error(`sync-meta.yml has no step named "${name}"`);
@@ -55,6 +72,143 @@ describe("sync-meta.yml: change check", () => {
   });
 });
 
+const PLAN = "Plan the run";
+const STATIC = "Sync static game data";
+const PREPARE = "Prepare the new set's static data";
+const ACTIVATE = "Activate the approved set";
+const META = "Sync tier lists and comps, then seed";
+const BIS = "Sync best-in-slot builds";
+const OPENERS = "Sync stage-2 openers";
+const REPORT = "Summarize the sync steps";
+const ROLLOVER_ISSUE = "Ask the owner to approve the new set";
+const ROLLOVER_CLOSE = "Close the approved set's rollover issue";
+const GATE = "Fail the run when a sync step failed";
+const FAILURE_ISSUE = "Open or update an issue on failure";
+const GREEN_CLOSE = "Close the sync-failure issue after a green run";
+const TARGET = "${{ steps.plan.outputs.target_set }}";
+const NOT_AFTER_FAILED_PREPARE = "steps.prepare.outcome != 'failure'";
+
+describe("sync-meta.yml: plan first (T046)", () => {
+  it("plans before any sync step, reading the owner's input through env", () => {
+    const plan = step(PLAN);
+    expect(plan.id).toBe("plan");
+    expect(plan.run).toBe('pnpm sync:plan 2>&1 | tee "$RUNNER_TEMP/plan.log"');
+    expect(plan.shell).toBe("bash");
+    expect(plan.env?.ACTIVATE_SET).toBe("${{ inputs.activate_set }}");
+    expect(plan["continue-on-error"]).toBeUndefined();
+    expect(indexOf(PLAN)).toBeLessThan(indexOf(STATIC));
+  });
+
+  it("offers activate_set as an optional text input", () => {
+    const doc = parse(workflowText()) as Workflow;
+    expect(doc.on?.workflow_dispatch?.inputs?.activate_set).toMatchObject({ type: "string", required: false, default: "" });
+  });
+
+  it("never pastes an expression into a script", () => {
+    for (const s of workflowSteps()) expect(s.run ?? "").not.toContain("${{");
+  });
+});
+
+describe("sync-meta.yml: a failed sync step does not stop the others (T046)", () => {
+  it("runs each sync step with continue-on-error, pipefail and a log for the report", () => {
+    const logs: Record<string, string> = { [STATIC]: "static", [PREPARE]: "prepare", [META]: "meta", [BIS]: "bis", [OPENERS]: "openers" };
+    for (const [name, id] of Object.entries(logs)) {
+      const s = step(name);
+      expect(s.id).toBe(id);
+      expect(s["continue-on-error"]).toBe(true);
+      expect(s.shell).toBe("bash");
+      expect(s.run).toContain(`2>&1 | tee "$RUNNER_TEMP/${id}.log"`);
+    }
+  });
+
+  it("targets the planned set, and skips meta, BIS and openers only after a failed prepare", () => {
+    expect(step(STATIC).if).toBe("steps.plan.outputs.mode != 'activate'");
+    expect(step(STATIC).run).toBe('pnpm sync:static 2>&1 | tee "$RUNNER_TEMP/static.log"');
+    expect(step(PREPARE).if).toBe("steps.plan.outputs.mode == 'prepare'");
+    expect(step(PREPARE).run).toContain('pnpm sync:static --set "$TARGET_SET" --prepare');
+    expect(step(META).run).toContain('pnpm sync:meta --set "$TARGET_SET" --seed');
+    expect(step(BIS).run).toContain('pnpm sync:bis --set "$TARGET_SET"');
+    expect(step(OPENERS).run).toContain('pnpm sync:openers --set "$TARGET_SET"');
+    for (const name of [PREPARE, ACTIVATE, META, BIS, OPENERS]) expect(step(name).env?.TARGET_SET).toBe(TARGET);
+    for (const name of [META, BIS, OPENERS]) expect(step(name).if).toBe(NOT_AFTER_FAILED_PREPARE);
+  });
+
+  it("flips the active set in one step only, which runs on the owner's approval and stops the run if it fails", () => {
+    const flips = workflowSteps().filter((s) => (s.run ?? "").includes("--allow-set-rollover"));
+    expect(flips.map((s) => s.name)).toStrictEqual([ACTIVATE]);
+    const activate = step(ACTIVATE);
+    expect(activate.if).toBe("steps.plan.outputs.mode == 'activate'");
+    expect(activate.run).toBe('pnpm sync:static --set "$TARGET_SET" --allow-set-rollover 2>&1 | tee "$RUNNER_TEMP/activate.log"');
+    expect(activate["continue-on-error"]).toBeUndefined();
+    expect(activate.shell).toBe("bash");
+  });
+
+  it("logs the build too, and keeps the build and the push as hard stops", () => {
+    const build = step("Build against the changed files");
+    expect(build.id).toBe("build");
+    expect(build.shell).toBe("bash");
+    expect(build.run).toBe('pnpm build 2>&1 | tee "$RUNNER_TEMP/build.log"');
+    expect(build["continue-on-error"]).toBeUndefined();
+    expect(step("Commit and push data/curated changes").id).toBe("commit");
+    expect(step("Commit and push data/curated changes")["continue-on-error"]).toBeUndefined();
+  });
+});
+
+describe("sync-meta.yml: report, gate and issues (T046)", () => {
+  it("summarizes every reported step's outcome after the commit, unless cancelled", () => {
+    const report = step(REPORT);
+    expect(report.id).toBe("report");
+    expect(report.if).toBe("${{ !cancelled() }}");
+    expect(report.run).toBe("pnpm sync:report");
+    for (const { id } of REPORTED_STEPS) {
+      expect(report.env?.[`OUTCOME_${id.toUpperCase()}`]).toBe(`\${{ steps.${id}.outcome }}`);
+      expect(workflowSteps().some((s) => s.id === id)).toBe(true);
+    }
+    expect(report.env?.PLAN_MODE).toBe("${{ steps.plan.outputs.mode }}");
+    expect(indexOf("Commit and push data/curated changes")).toBeLessThan(indexOf(REPORT));
+  });
+
+  it("names every reported step as the workflow does", () => {
+    for (const { id, name } of REPORTED_STEPS) expect(workflowSteps().find((s) => s.id === id)?.name).toBe(name);
+  });
+
+  it("fails the run after the commit, then files the failure with the report", () => {
+    expect(step(GATE).if).toBe("${{ !cancelled() && steps.report.outputs.failed == 'true' }}");
+    expect(step(GATE).run).toContain("exit 1");
+    expect(step(FAILURE_ISSUE).if).toBe("failure()");
+    expect(step(FAILURE_ISSUE).run).toContain('--body-file "$body"');
+    expect(step(FAILURE_ISSUE).run).toContain('body="$RUNNER_TEMP/sync-failure.md"');
+    expect(indexOf(REPORT)).toBeLessThan(indexOf(GATE));
+    expect(indexOf(GATE)).toBeLessThan(indexOf(FAILURE_ISSUE));
+  });
+
+  it("asks the owner to approve a prepared set in one issue, and closes it after a clean activation", () => {
+    const ask = step(ROLLOVER_ISSUE);
+    expect(ask.if).toBe("${{ !cancelled() && steps.plan.outputs.mode == 'prepare' }}");
+    expect(ask.run).toContain('export TITLE="Set $TARGET_SET is prepared: approve to make it active"');
+    expect(ask.run).toContain("gh label create set-rollover");
+    expect(ask.run).toContain('gh issue comment "$existing" --body-file "$body"');
+    const close = step(ROLLOVER_CLOSE);
+    expect(close.if).toBe(
+      "${{ success() && steps.plan.outputs.mode == 'activate' && steps.report.outputs.failed == 'false' }}",
+    );
+    expect(close.run).toContain("gh issue close");
+    expect(indexOf(REPORT)).toBeLessThan(indexOf(ROLLOVER_ISSUE));
+    expect(indexOf(ROLLOVER_CLOSE)).toBeLessThan(indexOf(GATE));
+  });
+
+  it("closes an open sync-failure issue after a green run", () => {
+    expect(step(GREEN_CLOSE).if).toBe("success()");
+    expect(step(GREEN_CLOSE).run).toContain("gh issue list --label sync-failure --state open");
+    expect(step(GREEN_CLOSE).run).toContain("gh issue close");
+    expect(indexOf(GREEN_CLOSE)).toBe(workflowSteps().length - 1);
+  });
+
+  it("has no em dash", () => {
+    expect(workflowText()).not.toContain("\u2014");
+  });
+});
+
 describe("git: the behaviour the change check relies on", () => {
   it("git status lists a new, a modified and a deleted file under the path, and nothing else", () => {
     const dir = mkdtempSync(path.join(os.tmpdir(), "t040-"));
```

## 7. Gates

Run from the repo root. The path has a space, so call tools through node.

1. Red first (section 6): `NO_COLOR=1 node node_modules/vitest/vitest.mjs run src/lib/sync/daily-plan.test.ts src/lib/static/prepare.test.ts src/lib/static/load-chosen.test.ts src/lib/sync/run-report.test.ts scripts/lib/meta-feed.test.ts scripts/sync-meta-workflow.test.ts src/lib/curated/validate.test.ts src/lib/static/academy-check.test.ts src/lib/static/sources.test.ts`
   Expect `Test Files 9 failed (9)` and `Tests 7 failed | 63 passed (70)` with the reasons in section 6.
2. Green after section 5: same command, `Test Files 9 passed (9)`, `Tests 119 passed (119)`.
3. `pnpm check` (node forms: `node node_modules/next/dist/bin/next typegen`, `node node_modules/typescript/bin/tsc --noEmit`, `node node_modules/eslint/bin/eslint.js`, `NO_COLOR=1 node node_modules/vitest/vitest.mjs run`, `node node_modules/knip/bin/knip.js`): typecheck, lint and knip clean; test `762/762` in 66 files (711 in 61 at `53fcec5`, plus 51 tests and 5 files).
4. `pnpm build` (`node node_modules/next/dist/bin/next build`): `Generating static pages (39/39)`, unchanged (no UI change).
5. Read-only runs on the branch (they read Supabase and public sources, write nothing, call no `/api/*`). Prefix: `node node_modules/tsx/dist/cli.mjs --conditions=react-server --env-file-if-exists=.env.local`. Never open or print `.env.local`; tsx loads it.
   - `<prefix> scripts/sync-plan.ts`: expect `Plan: refresh set 19.` and exit 0 (no `GITHUB_REF` or `GITHUB_OUTPUT` locally, so no ref check and no output file). If MetaTFT already reports set 20, expect the prepare line instead and record it.
   - `<prefix> scripts/sync-static.ts --dry-run`: expect the usual set 19 summary and `Dry run: nothing written.`, exit 0.
   - `<prefix> scripts/sync-static.ts --set 19 --prepare --dry-run`: expect exit 1 with `--prepare is for a set newer than the active set 19; set 19 is not. pnpm sync:static refreshes the active set.`
   - `<prefix> scripts/sync-static.ts --set 20 --prepare --allow-set-rollover --dry-run`: expect exit 1 with `--prepare never flips the active set; drop --allow-set-rollover.`
   - `<prefix> scripts/sync-static.ts --set 20 --prepare --dry-run`: expect exit 1 with nothing written while MetaTFT has no set 20 (its set 20 lookup answered 403 on 2026-12-19); record the message. If set 20 exists by then, expect `Dry run: would prepare set 20 inactive: ...` and record the counts.
   - `<prefix> scripts/sync-meta.ts --dry-run`: unchanged, expect `Dry run: everything valid, nothing written.` and exit 0.
6. Report check without secrets, from a new empty folder in the Builder's own OpenBot folder (not the repo), bash:

   ```bash
   T="<own folder>/t046-report"; mkdir -p "$T"
   printf 'loading\nCross-check failed: 2 mismatches with TFT Academy; nothing written.\nhttps://example.invalid/x\n' > "$T/static.log"
   RUNNER_TEMP="$T" SITE_URL="https://example.invalid" PLAN_MODE=refresh ACTIVE_SET=19 TARGET_SET=19 \
     OUTCOME_PLAN=success OUTCOME_STATIC=failure OUTCOME_META=success OUTCOME_BIS=success OUTCOME_OPENERS=success \
     node node_modules/tsx/dist/cli.mjs scripts/sync-report.ts
   ```

   Expect `Failed steps: Sync static game data.`, a `sync-failure.md` in that folder naming the step and its command, with the log lines indented and `https://example.invalid` shown as `***`, and no `set-rollover.md`. Delete the folder afterwards.
7. `grep -rn "set-19-rollover" --include=*.md --include=*.ts --include=*.yml src scripts context docs/runbooks README.md .github` gives no output.
8. `git status --short` shows only the target files (with ` D docs/runbooks/set-19-rollover.md`) and the Lead's ` M docs/audit/phase-report.md`.
9. Zero em dashes: on the added lines of every changed file, `git diff -U0 | grep '^+' | grep -c $'\xe2\x80\x94'` (bash) gives 0, and `grep -c $'\xe2\x80\x94'` on each new file gives 0.

Not allowed in any gate: `seed:*`, `sync:*` without `--dry-run` (the read-only `sync:plan` and the local `sync:report` of gate 6 are the exceptions), `--allow-set-rollover` without `--dry-run`, `--prepare` without `--dry-run`, `riot:*`, `rederive`, `db:push`, any SQL, any call to production `/api/*`, starting any workflow, any `gh` write.

### Docs replacement text

New file `docs/runbooks/set-rollover.md` (LF, full text; the outer fence is `~~~` because the runbook has its own code fence):

~~~markdown
# Runbook: a new TFT set (owner only)

Written for T046 (Phase 010), 2026-12-19. It replaces `docs/runbooks/set-19-rollover.md`. Below, N is the new set and M is the set the site serves today. The daily job does the preparing; the owner does one thing: approve.

## How a new set arrives

1. MetaTFT's ranked feed starts reporting set N. The next daily run (03:00 UTC, 10:00 Bangkok) prints `Plan: prepare set N inactive; the active set stays M until the owner approves (docs/runbooks/set-rollover.md).`
2. The same run refreshes set M's static data as usual, then `pnpm sync:static --set N --prepare` writes set N's row, traits and champions inactive and adds only the items not stored yet, inactive. Nothing set M uses is changed and the site is not revalidated.
3. `sync:meta --set N --seed`, `sync:bis --set N` and `sync:openers --set N` write `data/curated/N/`. The seed stores set N's tier lists as not current and set N's comps, except a comp whose slug set M also uses (it prints a note and waits for the switch). `sync:meta` also adds patch N.1 to `data/curated/patch-releases.json` (T045). The build runs and the files are committed to `main`.
4. An issue labelled `set-rollover`, titled `Set N is prepared: approve to make it active`, lists each step's outcome. Later daily runs comment on the same issue.
5. The site keeps serving set M. While MetaTFT reports set N, set M's tier lists, comps, BIS and openers no longer change: MetaTFT's ranked data is for set N only. Set M's static data still refreshes.

If a step failed, the issue says `Set N is not fully prepared yet; the next daily run tries again.` and the `sync-failure` issue names the failed step with its last log lines. Nothing to do unless it fails for several days: then send the issue to the team.

## Before you approve (read-only)

- The newest comment on the `set-rollover` issue says `Set N looks prepared.`
- `main` has `data/curated/N/` with `champion-tiers.yaml`, `item-tiers.yaml`, `champion-bis.yaml`, `openers.yaml`, `augment-tiers.yaml` and a `comps/` folder.
- Recommended: the brief `data/curated/N/meta-notes.yaml` exists (the team writes it). Without it `/` shows no brief after the switch; nothing breaks.
- Pick a time outside 02:30 to 03:45 UTC (09:30 to 10:45 Bangkok), when the daily run starts.

Optional local checks (they read the live database and write nothing):

```powershell
Set-Location -LiteralPath 'C:\Users\MRmar\DeskBox\Folder\Mid years projects\TFT-CompStat'
pnpm sync:plan
pnpm sync:static --set N --dry-run --allow-set-rollover
```

Expect `Plan: prepare set N inactive; ...`, then from the second command the set N summary, the TFT Academy cross-check result and `Dry run: would roll the active set M over to N.` with exit code 0.

## Approve (owner, one run)

GitHub, Actions, "Sync static, meta, BIS, and openers", Run workflow, branch `main`, `activate_set` = N, Run workflow.

Expect in the log, in order:

1. Plan the run: `Plan: activate set N (owner approval), replacing the active set M.`
2. Sync static game data and Prepare: skipped.
3. Activate the approved set: the set N summary, the cross-check, `Rolling the active set over from M to N (--allow-set-rollover).`, `Wrote set N; K items from earlier pools marked inactive.`, `Revalidated "static" on` the site address.
4. Sync tier lists and comps, then seed (`--set N`): the seed prints one line for each set M tier list ending `so it is seeded as not current.`, then `Seeded` with the counts. Comps of set M that share a slug with set N are now the ones held back.
5. BIS, openers, Check for changes, Build, Commit.
6. Summarize the sync steps: `All sync steps passed.` The `set-rollover` issue closes with `Set N is now the active set:` and the run address.

The approval is refused, with nothing synced, when `activate_set` is not a number, is not newer than the active set, differs from MetaTFT's feed set, MetaTFT cannot be read, or set N is not prepared (no static rows or no `data/curated/N/`). It is also refused on any branch other than `main`. A refused run is red and files a `sync-failure` issue with the reason.

## If the approval run fails

- Failed at Activate before `Wrote set N`: nothing changed. Run the same approval again (every write is an idempotent upsert). If TFT Academy was down, wait until it is back: the flip needs the cross-check.
- Failed at Activate after `Wrote set N` (for example the revalidation): set N is already active. Do not run the approval again (it is refused as not newer). The next daily run refreshes set N; or start Run workflow with `activate_set` empty.
- Activate passed but meta, BIS or openers failed: set N is active, the run is red and the `set-rollover` issue stays open. The next daily run syncs set N again. Close the `set-rollover` issue by hand once a daily run is green.

## After the switch

- Check `/comps`, `/tiers`, `/bis` and the planner show set N.
- Riot matches: run `pnpm riot:purge --dry-run`, then `pnpm riot:purge`, once (README, Riot section).
- If MetaTFT wrote set N's static data and CommunityDragon lists set N later, the daily run prints a line starting `CommunityDragon` and containing `now lists set N, which MetaTFT wrote`. It loads both and switches to CommunityDragon only when CommunityDragon has every champion and trait MetaTFT lists (`Switching set N back to CommunityDragon`); otherwise it prints `Staying on MetaTFT for set N` with the missing names. Send that line to the team. Preview it read-only with `pnpm sync:static --dry-run`.
- `data/curated/M/` stays in the repo. Removing an old set's files and rows is a separate task (T043 did it for Set 18).

## Going back to set M

Not automatic and not tested. Ask the team for a strict task; do not run `pnpm sync:static --set M --allow-set-rollover` on your own.
~~~

Delete `docs/runbooks/set-19-rollover.md`.

`context/architecture.md` line 440, replace the whole line with:

```markdown
- **A set rollover is refused unless `--allow-set-rollover` is passed** (Phase 6 Task 29). `sync:static` reads `tft_sets.is_active` before writing and throws when the live game data names a different set, naming both. The check runs before the `--dry-run` exit, so a dry run that meets a rollover throws too; only `--dry-run --allow-set-rollover` prints "would roll the active set" and writes nothing. `writeSnapshot` clears the old flag and upserts the target set as active in the same run. Since T044 a run with no `--set` targets the active set. **Since T046 a new set is prepared, then approved once** (`docs/runbooks/set-rollover.md`). `pnpm sync:static --set N --prepare` writes set N's row, traits and champions with `is_active = false` and inserts only items not stored yet (inactive); it never updates a stored item, never clears another set's flag, never revalidates, and refuses `--allow-set-rollover` or a set not newer than the active one (`src/lib/static/prepare.ts`). The daily workflow's plan step (`pnpm sync:plan`, `src/lib/sync/daily-plan.ts`) runs it when MetaTFT's ranked feed reports a set newer than the active one, then syncs that set's `data/curated/N/` and opens a `set-rollover` issue; the site keeps serving the active set, because every read filters on the active set (§10). The owner approves with the workflow input `activate_set: N`, the only run that passes `--allow-set-rollover`, and only for a set that is newer, matches the feed and is prepared. `patch-consistency.test.ts` reads the newest set folder, so from the first prepare run it checks set N's files and release row.
```

`context/architecture.md` line 749, replace the whole line with:

```markdown
   - Cross-file rules: slugs are unique, and each kind has at most one `current: true`. Only the active set's (`tft_sets.is_active`) flags count: a `current: true` in another set's folder is seeded as not current and printed as a note, so a set switch needs no hand edit of the old files (T039). When two set folders use one comp slug (`comps.slug` is unique), `compsToSeed` seeds the active set's comp, else the newer set's, and prints a note for the one held back, so a prepared set never moves a live comp (T046).
```

`context/architecture.md` lines 1348 and 1350 (the GitHub Actions paragraph and the failure alarm paragraph), replace both with:

```markdown
**GitHub Actions** (`.github/workflows/sync-meta.yml`, daily 03:00 UTC + manual): a read-only plan step (`pnpm sync:plan`) first picks the mode: `refresh` (the usual day), `prepare` (MetaTFT's ranked feed reports a newer set, §4.8) or `activate` (the owner's `activate_set` input; manual runs from `main` only). Then `sync:static` for the active set, `sync:static --set N --prepare` (prepare only) or `--allow-set-rollover` (activate only), then `sync:meta --set N --seed`, `sync:bis --set N` and `sync:openers --set N` for the planned set, then commits changes under `data/curated/` to `main` as `github-actions[bot]` with the message `chore(auto): daily meta, bis, and openers sync`. **`sync:static` runs first and was added in Task 29**: every step after it resolves `api_name`s against the champions/traits/items tables. **Since T046 a failed sync step does not stop the others**: static, prepare, meta, BIS and openers run with `continue-on-error`, so one failing source no longer freezes comps (the 12-05 to 12-14 runs and run 49663120132 stopped everything at one step). A failed prepare skips only the new set's meta, BIS and openers. The plan, the activation, the build and the push still stop the run. What changed is built (`pnpm build`) and committed, then the gate step fails the run. The push redeploys Vercel. A change counts when `git status --porcelain --untracked-files=all -- data/curated` lists anything (T040). The push uses the workflow's own token, so it starts no `ci.yml` run. Repository secrets: `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SITE_URL`, `REVALIDATE_SECRET`. It runs Node 24 because `@supabase/supabase-js` requires Node >= 22.

**A failed run alarms (Task 31, clearer since T046).** The summary step (`pnpm sync:report`, `src/lib/sync/run-report.ts`) reads every step's outcome and its log, and writes the issue text: each failed step with its command and its last 20 log lines, with the value of every secret in the job env replaced by `***` (GitHub masks secrets in logs, not in issues). `if: failure()` then files a GitHub issue labelled `sync-failure`, or comments on the one already open. A green run closes the open issue, so the next failure opens a new one: one issue per incident. A prepare run also opens or comments on one `set-rollover` issue per prepared set, and a clean activation closes it. Needs `issues: write` in the workflow's `permissions:`.
```

`README.md` lines 160 to 169 (from `### Daily automation` to the `SITE_URL` line), replace with:

```markdown
### Daily automation: GitHub Actions

`.github/workflows/sync-meta.yml` runs every day at 03:00 UTC (10:00 Bangkok); you can also run it by hand from the Actions tab (**Run workflow**). It first plans the run (`pnpm sync:plan`), then runs `pnpm sync:static`, `pnpm sync:meta --seed`, `pnpm sync:bis` and `pnpm sync:openers` for the active set. A failed step does not stop the others: what they changed is still built and committed, and the run then ends red with one `sync-failure` issue that names the failed step and its last log lines. If anything under `data/curated/` changed, `github-actions[bot]` commits `chore(auto): daily meta, bis, and openers sync` to `main`, and that push redeploys Vercel. A no-op run commits nothing and still passes.

When MetaTFT moves to a new set, the job prepares it without switching (a `set-rollover` issue appears), and the owner approves it once with **Run workflow** and `activate_set`: see `docs/runbooks/set-rollover.md`.

It needs these repository secrets (Settings → Secrets and variables → Actions):
`NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SITE_URL`, `REVALIDATE_SECRET`.
`SITE_URL` and `REVALIDATE_SECRET` are for revalidation only. Without them the seed still lands, and the redeploy refreshes the pages.
```

### Ledger and log

- `AGY_LOG.md`: a new entry at the top in the file's template, heading `## Task T046: Comps never stall`, `AGY-Task: T046`, Date = build day, `Roadmap:` "none (owner request 2026-12-19, phase 010)", Scope "a failed sync step no longer stops the others; a new set is prepared inactive by the daily job and approved once with `activate_set`". `Changes Delivered` lists sections 5 and 7 by file and the owner decisions. `Gates` with the real numbers, including gates 5 and 6. `Not done`: the prepare and approval paths are unproven against a real new set (follow-up row below); Backlog line 24 (D5). `Deployed: no`.
- `docs/audit/task-ledger.md`:
  - Line 44 (`loadChosen` extract) and line 45 (runbook "containing"): set Status to `done in Phase 010 (T046)`.
  - Line 24 (T039 seed gap): stays `todo` under D5 A; under D5 B, `done in Phase 010 (T046)`.
  - Lines 14, 34 and 48 are not changed by the Builder (line 14 is the Lead's call at record; 34 and 48 are out of scope, section 9).
  - Append after the last Backlog row:

    ```markdown
    | [follow-up] T046: at the first real new set, check the prepare run and the owner's approval run against `docs/runbooks/set-rollover.md` (both paths are proven by tests and dry runs only) | T046 spec section 8 | todo |
    ```

  - Add at the end:

    ```markdown
    ## Phase 010: comp-always-fresh

    | Task | Description | Status | Gate | Commit |
    |---|---|---|---|---|
    ```

    with one T046 row (description from section 1, status `done`, the real gate numbers, commit left for the Lead).

## 8. Production touch points

1. No live write in this task: every gate is a test, a build, a `--dry-run`, a read-only script or a public GET.
2. **The daily job changes (`sync-meta.yml`).** After merge, the 03:00 UTC run on `main` plans first. On a normal day the plan is `refresh` and the steps match today's, plus the summary and the green-close step. On a day one sync step fails, the other steps now still write to Supabase (seed, revalidation) and commit to `main` before the run ends red.
3. **New unattended writes (prepare).** When MetaTFT reports a newer set, the scheduled run writes that set to live Supabase without the owner: `tft_sets` (inactive row), `traits`, `champions`, new `items` (inactive), and the seed of its tier lists (not current) and comps (not on a live slug); it also commits `data/curated/N/` and a `patch-releases.json` row. None of it is served while the set is inactive (5.13 invariant 3). Reversible: the rows of an inactive set can be deleted by a separate owner task; the commit can be reverted.
4. **The flip stays an owner action**, now one click: Run workflow with `activate_set`. It writes the same as `pnpm sync:static --set N --allow-set-rollover` plus the normal sync.
5. **GitHub:** a new label `set-rollover` (created by the first prepare run); the `sync-failure` issue now gets the step's last log lines (redacted), and a green run now closes it (D4). Secrets, permissions (`contents: write`, `issues: write`), concurrency and schedule unchanged.
6. **CI:** from the first prepare run `patch-consistency.test.ts` checks `data/curated/N/` (the newest folder); it is green when the generated files and the N.1 release row agree, which `sync:meta` writes together.
7. No change to `vercel.json`, `next.config.ts`, `src/app/`, Supabase schema or env.

Pause-list hits: `.github/workflows/sync-meta.yml`, `scripts/sync-static.ts`, `scripts/sync-meta.ts`, `scripts/seed-curated.ts`, `scripts/sync-bis.ts`, `scripts/sync-openers.ts`, `scripts/lib/meta-feed.ts`. Strict review and the owner's Go at stop 2a are required.

### Production checklist

Prove it without the live job (before merge, by the Builder and the reviewer):

- Workflow shape: the 13 tests of 6.7 pin the step order, the `continue-on-error` set, the targets, the single `--allow-set-rollover`, the env-only inputs, the report env, the issue steps and zero em dashes.
- Plan logic: 13 tests (6.1); prepare refusals: 6 tests (6.3) plus the three refusals of gate 5; report text and redaction: 7 tests (6.2) plus gate 6.
- Read-only `sync:plan` against live data (gate 5): `Plan: refresh set 19.`

Expected log of the first scheduled run after merge (refresh day):

1. Plan the run: `Plan: refresh set 19.`
2. Sync static game data: as today (`Reading set 19 from MetaTFT` or the CommunityDragon line, the cross-check, `Wrote set 19; ...`).
3. Prepare the new set's static data and Activate the approved set: skipped.
4. Sync tier lists and comps, then seed: `pnpm sync:meta --set 19 --seed`, as today. BIS (`--set 19`) and openers (`--set 19`): as today.
5. Check for changes, Build, Commit: as today.
6. Summarize the sync steps: `All sync steps passed.`
7. Ask the owner, Close the approved set's issue, Fail the run, Open or update an issue: skipped.
8. Close the sync-failure issue after a green run: runs, closes nothing (no issue is open since 12-16).

After merge the owner can check, read-only: Actions, "Sync static, meta, BIS, and openers", Run workflow shows the `activate_set` field (do not start it).

### Owner decisions (stop 2a)

| # | Question | Options | Recommended |
|---|---|---|---|
| D1 | Which sync steps continue after a failure | A: static, prepare, meta, BIS and openers all continue (a failed prepare skips only the new set's meta, BIS and openers); plan, activation, build and push stop. B: only the static step continues; a meta, BIS or openers failure skips the steps after it as today | **A** |
| D2 | TFT Academy unreachable while preparing | A: warn and prepare from MetaTFT alone; the approval run still needs the cross-check (it fails there instead). B: fail the prepare, as for a first load (the new set waits for Academy every day) | **A** |
| D3 | What the failure alert shows | A: each failed step, its command and its last 20 log lines, secret values removed. B: the step names and the run link only (no log text in the issue) | **A** |
| D4 | Closing the `sync-failure` issue | A: a green run closes it, so each incident gets one issue. B: closing stays manual, as today (one issue can span several incidents) | **A** |
| D5 | Backlog line 24 (no tier list current for a few seconds during the seed) | A: out of T046; the gap stays seconds long and the prepare path does not widen it (a prepared set's lists are never current). B: in: a database function that swaps the current list in one transaction (a migration, grants and RLS review, more scope) | **A** |
| D6 | A prepared set's comp with a live comp's slug | A: the active set's comp keeps the slug; the new set's comp is held back with a note until the switch, then takes the slug. B: the generator adds the set number to every new slug (no clash, but every comp URL changes at each set) | **A** |
| D7 | The `set-rollover` issue on later prepare runs | A: one issue per prepared set, each prepare run comments its step table; the approval run closes it. B: one issue, no comments (a later fix or failure of the prepare is only in the run log) | **A** |
| D8 | Split | A: one task (about 520 added and 90 removed lines in 15 files, plus 12 new files; the workflow, its plan and its report share one contract). B: T046a continue-on-error and the alert; T046b prepare and approve | **A** |

## 9. Out of scope

- Backlog line 24 (D5), line 34 (the thrown cross-check error still names only a count; the alert's 20 log lines now carry the mismatch lines the script prints before it), line 48 (`planPatchRelease` extraction), line 14 (the Lead records it).
- Deleting an old set's rows or folder after a switch (owner task, as T043 and Backlog line 41).
- Activating without MetaTFT (the plan requires the feed to report the set). A set that MetaTFT never reports needs a strict task.
- `ci.yml`, `vercel.json`, `src/app/`, the Riot cron and `riot:*`, `header-meta.ts:40`.
- An automatic `rederive` or `riot:purge` after a switch (owner-run).
- `context/roadmap.md`, `AGENTS.md`, `CLAUDE.md`, `docs/audit/phase-report.md`, `data/curated/`.

### What happens when set 20 appears

1. MetaTFT's ranked feed reports set 20. The next 03:00 UTC run plans `prepare`. Set 19 static refreshes; `sync:static --set 20 --prepare` writes set 20 inactive (if MetaTFT's set 20 lookup and Data Dragon answer; TFT Academy may be missing, D2 A).
2. `sync:meta --set 20 --seed` writes `data/curated/20/`, adds `{"set":20,"patch":"20.1",...,"source":"metatft"}` through `planPatchRelease` (T045), seeds set 20's lists as not current and its comps except any on a set 19 slug. BIS and openers write their set 20 files. Build, commit. The `set-rollover` issue opens with the step table.
3. The site still serves set 19. Set 19's tier lists, comps, BIS and openers stop changing, because MetaTFT's ranked data is now set 20's (the same was true in December, when nothing changed for 10 days and the job was red the whole time; now the job is green and set 20 is ready).
4. The owner checks `data/curated/20/` (and the team writes `meta-notes.yaml`), then runs the approval with `activate_set: 20`. Set 20 goes live in that run; the issue closes. The next daily run is a normal refresh of set 20.
5. If a prepare step fails (MetaTFT lookup not ready on day 1), the run is red with the step named, set 19 keeps serving, and the next daily run tries again. No hand edit is needed at any point unless T045's patch-date rule stops (its own message).

## 10. Checks

- Rows re-checked: Backlog line 24 (T039 seed gap; still todo; D5), line 44 (`loadChosen` extract; in, 5.4 and 6.4), line 45 (runbook "ending"; in, replaced by the new runbook which says "containing", checked against `sources.ts:91`), line 14 (stale comps, the owner request this task answers; the Lead decides at record), line 34 (cross-check error count; out), line 48 (`planPatchRelease` tests; out, T046 calls `sync:meta` unchanged so T045's path is reused).
- Citations opened: `sync-meta.yml` (whole file); `sync-meta-workflow.test.ts`; `sync-static.ts:1-30,150-260,280-370`; `sources.ts:85-120`; `academy-check.ts:150-165`; `meta-feed.ts` (whole file); `sync-meta.ts:128-136,1085-1105`; `sync-bis.ts:30-45,150-160`; `sync-openers.ts:1-12,50-60`; `seed-curated.ts:215-260`; `validate.ts:430-490`; `references.ts:10-70`; `init.sql:71,98`; `queries.ts:104-112,144-155,344,530-570`; `curated-files.ts:44`; `meta-brief.tsx:17`; `revalidate.ts:23`; `patch-consistency.test.ts` (whole file); `set-19-rollover.md` (whole file); `architecture.md:440,645,749,1348,1350`; `README.md:158-170,209-215`; `AGY_LOG.md:1-30`; `task-ledger.md:5-52` and its tail; T045 spec sections 7 to 10; `gh run list` and `gh run view` for the runs in section 4 (read-only); public GETs on 2026-12-19: MetaTFT `tft-stat-api/units?queue=1100&patch=current` (reports `TFTSet19`), the `TFTSet20` lookup (403), TFT Academy `set=20` (empty).
- Scratch verification (copy of `53fcec5` outside the repo, `node_modules` linked, no `.env*` copied): red `Test Files 9 failed (9)`, `Tests 7 failed | 63 passed (70)`; green 119/119 in 9 files; full suite 762/762 in 66 files; `next typegen`, tsc, eslint and knip exit 0; `sync-report.ts` run with a fake env (prepare mode, failed static step) wrote both issue texts with `SITE_URL` shown as `***`; 0 em dashes in every new file and the workflow. Not run: `pnpm build` and the read-only runs of gate 5 (Stage 01 rule; they need `.env.local`).
- Pause-list hit: `.github/workflows/sync-meta.yml`, `scripts/sync-static.ts`, `scripts/sync-meta.ts`, `scripts/seed-curated.ts`, `scripts/sync-bis.ts`, `scripts/sync-openers.ts`, `scripts/lib/meta-feed.ts`.

STATUS: T046 | SPEC DONE | failed sync steps no longer stop the others (clear redacted alert, one issue per incident), and a new set is prepared inactive by the daily job and approved once with activate_set | owner decisions: D1..D8

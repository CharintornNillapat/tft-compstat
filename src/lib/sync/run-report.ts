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

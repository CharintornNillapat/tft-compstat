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

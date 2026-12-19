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

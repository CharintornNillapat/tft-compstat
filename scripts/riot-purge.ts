/**
 * Deletes stored matches of every set except the active one (architecture §5.3, T038).
 * The sync already stores only the active set, so this runs once after a set switch.
 *
 *   pnpm riot:purge --dry-run      count what would go; nothing is written
 *   pnpm riot:purge                delete it
 *
 * `rank_snapshots` has no set column, so the LP history stays.
 */
import { parseArgs } from "node:util";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { planSetPurge, purgeOtherSets } from "@/lib/sync/housekeeping";

async function main() {
  const { values } = parseArgs({
    options: {
      "dry-run": { type: "boolean", default: false },
    },
  });

  const db = getSupabaseAdmin();
  const plan = await planSetPurge(db);
  console.log(`Active set: ${plan.activeSet}.`);
  console.log(`Outside it: ${plan.playerMatches} player_matches rows and ${plan.matches} matches rows.`);

  if (plan.playerMatches === 0 && plan.matches === 0) {
    console.log("Nothing to purge.");
    return;
  }
  if (values["dry-run"]) {
    console.log("Dry run: nothing written.");
    return;
  }

  await purgeOtherSets(db, plan);
  console.log(`✓ Deleted ${plan.playerMatches} player_matches rows and ${plan.matches} matches rows outside set ${plan.activeSet}.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

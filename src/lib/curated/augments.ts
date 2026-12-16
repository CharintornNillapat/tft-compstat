import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { parseAugmentTiers, type AugmentTiers } from "./augment-tiers";
import { readActiveCuratedFile } from "./curated-files";
import { AUGMENT_TIERS_FILE } from "./schemas";
import { formatIssue } from "./validate";

/**
 * The augment tier list for `/augments` and the comp pages (architecture §7.5, §8).
 *
 * Tagged `static` with `cacheLife("days")`, like the BIS file. The generated file
 * carries its own names, icons and rarity, but which set folder it is read from is
 * `tft_sets.is_active`, via `getStaticNames()`, so a `sync:static` that moves the
 * active set has to be able to refresh it.
 *
 * A missing file returns null (the page shows its empty state and comps show no
 * panel). A malformed one **throws** and fails the build, the way `seed:curated` aborts.
 */
export async function getAugmentTiers(): Promise<AugmentTiers | null> {
  "use cache";
  cacheTag("static");
  cacheLife("days");

  const found = await readActiveCuratedFile(AUGMENT_TIERS_FILE);
  if (!found) return null;

  const { file, text } = found;
  const { tiers, issues } = parseAugmentTiers(file, text);
  if (!tiers) {
    throw new Error(`Invalid ${file}:\n${issues.map((issue) => `  ${formatIssue(issue)}`).join("\n")}`);
  }
  return tiers;
}

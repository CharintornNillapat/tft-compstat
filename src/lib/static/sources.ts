// Which static source a sync run reads. Pure: the caller passes in what it fetched.

export type StaticSource = "cdragon" | "metatft";

/** Sets that may load static data from MetaTFT while CommunityDragon lacks them. Holds no data. */
export const METATFT_STATIC_SETS: ReadonlySet<number> = new Set([19]);

export function parseStaticSource(value: string | undefined): StaticSource | undefined {
  if (value === undefined || value === "cdragon" || value === "metatft") return value;
  throw new Error(`--source expects cdragon or metatft, got "${value}".`);
}

/**
 * The source and set for one `sync:static` run. No `setId` means "today's behaviour": the
 * newest CommunityDragon set, then the rollover guard. Only the daily run (no `--set`, no
 * `--source`) moves to MetaTFT on its own, and only to refresh an active listed set that
 * CommunityDragon does not have yet.
 */
export function chooseStaticSource(input: {
  set?: number;
  source?: StaticSource;
  activeSet: number | null;
  /** Standard set numbers in CommunityDragon's en_us.json. */
  cdragonSets: readonly number[];
  /** e.g. "16.24". */
  cdragonVersion: string;
}): { setId?: number; source: StaticSource; notice?: string } {
  const { set, source, activeSet, cdragonSets, cdragonVersion } = input;

  if (source === "metatft") {
    if (set === undefined) throw new Error("--source metatft needs --set <number>.");
    if (!METATFT_STATIC_SETS.has(set)) {
      throw new Error(
        `Set ${set} is not cleared for MetaTFT static data (METATFT_STATIC_SETS in src/lib/static/sources.ts lists ${[...METATFT_STATIC_SETS].join(", ")}).`,
      );
    }
    return { setId: set, source: "metatft" };
  }
  if (set !== undefined) return { setId: set, source: "cdragon" };

  if (source === undefined && activeSet !== null && METATFT_STATIC_SETS.has(activeSet)) {
    if (cdragonSets.includes(activeSet)) {
      throw new Error(
        `Set ${activeSet} is active and cleared for MetaTFT static data, but CommunityDragon ${cdragonVersion} now lists it.\n` +
          `Switching back is an attended step (docs/runbooks/set-19-rollover.md, Check): compare pnpm sync:static --set ${activeSet} --dry-run ` +
          `with pnpm sync:static --set ${activeSet} --source metatft --dry-run, then remove ${activeSet} from METATFT_STATIC_SETS.`,
      );
    }
    // With no standard set at all, fall through: the CommunityDragon path fails loudly.
    const newest = cdragonSets.length ? Math.max(...cdragonSets) : Infinity;
    if (activeSet > newest) {
      return {
        setId: activeSet,
        source: "metatft",
        notice: `Refreshing active set ${activeSet} from MetaTFT: CommunityDragon ${cdragonVersion} lists sets up to ${newest}.`,
      };
    }
  }
  return { source: "cdragon" };
}

/** Where `sync:meta` reads a set's augment names, rarity and icons from. */
export function augmentSource(setId: number): StaticSource {
  return METATFT_STATIC_SETS.has(setId) ? "metatft" : "cdragon";
}

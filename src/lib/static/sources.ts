// Which static source a sync run reads. Pure: the caller passes in what it fetched.

export type StaticSource = "cdragon" | "metatft";

export function parseStaticSource(value: string | undefined): StaticSource | undefined {
  if (value === undefined || value === "cdragon" || value === "metatft") return value;
  throw new Error(`--source expects cdragon or metatft, got "${value}".`);
}

/**
 * The source that wrote a stored set, read from `tft_sets.patch`: the CommunityDragon path
 * stores its directory ("16.24"), the MetaTFT path the Data Dragon version ("16.24.1").
 * `sync:meta` reads the set's augments from the same source.
 */
export function storedStaticSource(patch: string): StaticSource {
  if (/^\d+\.\d+$/.test(patch)) return "cdragon";
  if (/^\d+\.\d+\.\d+$/.test(patch)) return "metatft";
  throw new Error(`Unrecognized game-data version "${patch}" in tft_sets.patch.`);
}

export type StaticChoice = {
  /** Undefined only when CommunityDragon's newest set is meant: a first sync, or `--source cdragon` alone. */
  setId?: number;
  source: StaticSource;
  notice?: string;
  /**
   * The set was written from MetaTFT and CommunityDragon now lists it. The caller loads both
   * and keeps CommunityDragon only when `switchBackGaps` is empty.
   */
  switchBack?: true;
};

/**
 * The source and set for one `sync:static` run. No set number lives here: a run with no
 * `--set` targets the active set, and the source follows what CommunityDragon lists. An
 * explicit `--source` is always honoured. Choosing never flips the active set; the rollover
 * guard in `scripts/sync-static.ts` still refuses that without `--allow-set-rollover`.
 */
export function chooseStaticSource(input: {
  set?: number;
  source?: StaticSource;
  activeSet: number | null;
  /** `tft_sets.patch` by set id, for every stored set that has one. */
  storedPatches: ReadonlyMap<number, string>;
  /** CommunityDragon's latest version (e.g. "16.24") and standard set numbers, or null when unreachable. */
  cdragon: { version: string; sets: readonly number[] } | null;
}): StaticChoice {
  const { set, source, activeSet, storedPatches, cdragon } = input;

  if (source === "metatft") {
    if (set === undefined) throw new Error("--source metatft needs --set <number>.");
    return { setId: set, source: "metatft" };
  }
  if (source === "cdragon") {
    if (!cdragon) throw new Error("CommunityDragon is unreachable, and --source cdragon was asked for; nothing written.");
    return set === undefined ? { source: "cdragon" } : { setId: set, source: "cdragon" };
  }

  const target = set ?? activeSet;
  const stored = target === null ? undefined : storedPatches.get(target);
  const wroteFromMetatft = stored !== undefined && storedStaticSource(stored) === "metatft";

  if (!cdragon) {
    if (target === null) throw new Error("CommunityDragon is unreachable, and no set is stored yet; nothing written.");
    if (!wroteFromMetatft) {
      throw new Error(`CommunityDragon is unreachable, and set ${target} was not written from MetaTFT; nothing written.`);
    }
    return {
      setId: target,
      source: "metatft",
      notice: `CommunityDragon is unreachable; reading set ${target} from MetaTFT, the source that wrote it.`,
    };
  }
  if (!cdragon.sets.length) throw new Error(`CommunityDragon ${cdragon.version} lists no standard sets; nothing written.`);
  if (target === null) return { source: "cdragon" };

  const newest = Math.max(...cdragon.sets);
  if (!cdragon.sets.includes(target)) {
    return {
      setId: target,
      source: "metatft",
      notice: `Reading set ${target} from MetaTFT: CommunityDragon ${cdragon.version} lists sets up to ${newest}.`,
    };
  }
  if (wroteFromMetatft) {
    return {
      setId: target,
      source: "cdragon",
      switchBack: true,
      notice:
        `CommunityDragon ${cdragon.version} now lists set ${target}, which MetaTFT wrote; ` +
        "switching back only if it has every champion and trait MetaTFT lists.",
    };
  }
  if (set === undefined && newest > target) {
    return {
      setId: target,
      source: "cdragon",
      notice:
        `CommunityDragon ${cdragon.version} lists set ${newest}, newer than the active set ${target}; the active set stays ${target}. ` +
        "The daily workflow prepares a new set once MetaTFT's ranked feed reports it, and the owner approves the switch once (docs/runbooks/set-rollover.md).",
    };
  }
  return { setId: target, source: "cdragon" };
}

/**
 * The champions and traits of the MetaTFT snapshot that the CommunityDragon snapshot of the
 * same set lacks, sorted. Moving a set back to CommunityDragon is safe only when this is
 * empty: a missing api name would leave a row that comps, BIS lists and matches still use
 * but that no source refreshes.
 */
export function switchBackGaps(
  fromMetatft: { champions: readonly { api_name: string }[]; traits: readonly { api_name: string }[] },
  fromCdragon: { champions: readonly { api_name: string }[]; traits: readonly { api_name: string }[] },
): string[] {
  const champions = new Set(fromCdragon.champions.map((row) => row.api_name));
  const traits = new Set(fromCdragon.traits.map((row) => row.api_name));
  return [
    ...fromMetatft.champions.map((row) => row.api_name).filter((apiName) => !champions.has(apiName)),
    ...fromMetatft.traits.map((row) => row.api_name).filter((apiName) => !traits.has(apiName)),
  ].sort();
}

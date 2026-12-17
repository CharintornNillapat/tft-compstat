// The T041 holder rule, shared by both static paths. Pure.

import type { TraitKind } from "./game";

/**
 * A unique trait belongs to one champion. Returns each trait typed `unique` that two or more
 * shop champions carry, with that count; the caller stores its kind as null and warns with
 * `contradictedUniqueWarning`. Both paths take trait types from MetaTFT's lookup.
 */
export function contradictedUniques(
  kinds: ReadonlyMap<string, TraitKind | null | undefined>,
  shopTraits: Iterable<readonly string[]>,
): Map<string, number> {
  const carriers = new Map<string, number>();
  for (const traits of shopTraits) {
    for (const trait of new Set(traits)) carriers.set(trait, (carriers.get(trait) ?? 0) + 1);
  }
  const contradicted = new Map<string, number>();
  for (const [apiName, kind] of kinds) {
    const carried = carriers.get(apiName) ?? 0;
    if (kind === "unique" && carried >= 2) contradicted.set(apiName, carried);
  }
  return contradicted;
}

export function contradictedUniqueWarning(apiName: string, carried: number): string {
  return `MetaTFT types ${apiName} unique, but ${carried} shop champions carry it; its kind stays null.`;
}

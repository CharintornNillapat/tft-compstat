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

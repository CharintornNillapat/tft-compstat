// Checks a MetaTFT snapshot against TFT Academy's public records before it is written.
// Pure, and nothing from TFT Academy is stored or shown. HP and other stats, text and icons
// are not compared.

import { z } from "zod";

import { cleanItemName, traitBreakpoints, type StaticSnapshot } from "./cdragon";
import { isChampionCost, type ItemKind, type TraitBreakpoint } from "./game";

const ROW_SCHEMAS = {
  better_champions: z.object({
    apiName: z.string(),
    name: z.string(),
    cost: z.number(),
    hexIndex: z.string().nullish(),
    traitContributions: z.record(z.string(), z.unknown()).nullish(),
  }),
  better_traits: z.object({
    apiName: z.string(),
    name: z.string(),
    type: z.string().nullish(),
    breakpoints: z.array(z.number()),
    colors: z.array(z.number()),
  }),
  better_items: z.object({
    apiName: z.string(),
    name: z.string(),
    type: z.string(),
    trait: z.string().nullish(),
    composition: z.array(z.string()).nullish(),
  }),
};

type AcademyCollection = keyof typeof ROW_SCHEMAS;
type AcademyRow<C extends AcademyCollection> = z.infer<(typeof ROW_SCHEMAS)[C]>;

const pageSchema = z.object({ items: z.array(z.unknown()), totalItems: z.number(), totalPages: z.number() });

/** One collection's rows. A partial or empty answer must not read as "nothing differs". */
export function parseAcademyPage<C extends AcademyCollection>(json: unknown, collection: C): AcademyRow<C>[] {
  const page = pageSchema.safeParse(json);
  if (!page.success || page.data.totalPages > 1 || page.data.items.length !== page.data.totalItems) {
    throw new Error(`TFT Academy ${collection} answer is incomplete.`);
  }
  if (!page.data.items.length) throw new Error(`TFT Academy ${collection} answer is empty.`);
  return z.array(ROW_SCHEMAS[collection]).parse(page.data.items) as AcademyRow<C>[];
}

const ITEM_TYPES: ReadonlyMap<string, ItemKind> = new Map([
  ["components", "component"],
  ["emblems", "emblem"],
  ["supports", "support"],
  ["craftables", "completed"],
  ["radiants", "radiant"],
  ["ornns", "artifact"],
  ["others", "other"],
]);

const sorted = (values: readonly string[]) => [...values].sort().join(", ") || "none";

const described = (breakpoints: readonly TraitBreakpoint[]) =>
  breakpoints.map((bp) => `${bp.min} ${bp.style}`).join(", ") || "none";

export function crossCheckAcademy(
  snapshot: StaticSnapshot,
  academy: {
    champions: readonly AcademyRow<"better_champions">[];
    traits: readonly AcademyRow<"better_traits">[];
    items: readonly AcademyRow<"better_items">[];
  },
): { compared: { champions: number; traits: number; items: number }; mismatches: string[]; notes: string[] } {
  const compared = { champions: 0, traits: 0, items: 0 };
  const mismatches: string[] = [];
  const notes: string[] = [];
  const differs = (apiName: string, what: string, ours: unknown, theirs: unknown) =>
    mismatches.push(`${apiName}: ${what} ${ours} on MetaTFT, ${theirs} on TFT Academy.`);
  const noteName = (apiName: string, ours: string, theirs: string) => {
    if (ours !== theirs) notes.push(`${apiName}: name "${ours}" on MetaTFT, "${theirs}" on TFT Academy.`);
  };

  // Champions. Cost 0 instruments and cost 7 units are not champions the database holds.
  const theirChampions = new Map(academy.champions.filter((c) => isChampionCost(c.cost)).map((c) => [c.apiName, c]));
  for (const ours of snapshot.champions) {
    const theirs = theirChampions.get(ours.api_name);
    if (!theirs) {
      mismatches.push(`${ours.api_name}: only MetaTFT lists this champion.`);
      continue;
    }
    theirChampions.delete(ours.api_name);
    compared.champions += 1;
    if (ours.cost !== theirs.cost) differs(ours.api_name, "cost", ours.cost, theirs.cost);
    const ourTraits = sorted(ours.traits ?? []);
    const theirTraits = sorted(Object.keys(theirs.traitContributions ?? {}));
    if (ourTraits !== theirTraits) differs(ours.api_name, "traits", ourTraits, theirTraits);
    const ourCode = ours.team_planner_code ?? null;
    const theirCode = theirs.hexIndex ? Number.parseInt(theirs.hexIndex, 16) : null;
    if (ourCode === null || theirCode === null || ourCode !== theirCode) {
      differs(ours.api_name, "Team Planner code", ourCode ?? "none", theirCode ?? "none");
    }
    noteName(ours.api_name, ours.name, theirs.name);
  }
  for (const apiName of theirChampions.keys()) mismatches.push(`${apiName}: only TFT Academy lists this champion.`);

  // Traits. TFT Academy's `colors` use CommunityDragon's style codes, the default map.
  const theirTraitRows = new Map(academy.traits.map((t) => [t.apiName, t]));
  for (const ours of snapshot.traits) {
    const theirs = theirTraitRows.get(ours.api_name);
    if (!theirs) {
      mismatches.push(`${ours.api_name}: only MetaTFT lists this trait.`);
      continue;
    }
    theirTraitRows.delete(ours.api_name);
    compared.traits += 1;
    const ourBreakpoints = ours.breakpoints as TraitBreakpoint[];
    const theirBreakpoints = traitBreakpoints(
      theirs.breakpoints.map((minUnits, i) => ({ minUnits, style: theirs.colors[i] ?? null })),
    );
    if (described(ourBreakpoints) !== described(theirBreakpoints)) {
      differs(ours.api_name, "breakpoints", described(ourBreakpoints), described(theirBreakpoints));
    } else if (!ourBreakpoints.length) {
      notes.push(`${ours.api_name}: no breakpoints in either source.`);
    }
    const theirKind = theirs.type?.toLowerCase();
    if (theirKind && !ours.kind) {
      notes.push(`${ours.api_name}: MetaTFT gives no trait type; TFT Academy says ${theirKind}.`);
    } else if (theirKind && ours.kind !== theirKind) {
      differs(ours.api_name, "kind", ours.kind, theirKind);
    }
    noteName(ours.api_name, ours.name, theirs.name);
  }
  for (const apiName of theirTraitRows.keys()) mismatches.push(`${apiName}: only TFT Academy lists this trait.`);

  // Items. The two pools differ by design, so only shared items are compared.
  for (const { apiName, type } of academy.items) {
    if (!ITEM_TYPES.has(type)) mismatches.push(`${apiName}: unknown TFT Academy item type "${type}".`);
  }
  const theirItems = new Map(academy.items.map((i) => [i.apiName, i]));
  for (const ours of snapshot.items) {
    const theirs = theirItems.get(ours.api_name);
    if (!theirs) {
      notes.push(`${ours.api_name}: only MetaTFT lists this item.`);
      continue;
    }
    theirItems.delete(ours.api_name);
    compared.items += 1;
    const theirKind = ITEM_TYPES.get(theirs.type);
    if (theirKind && ours.kind !== theirKind) differs(ours.api_name, "kind", ours.kind, theirKind);
    const ourParts = sorted(ours.components ?? []);
    const theirParts = sorted(theirs.composition ?? []);
    if (ourParts !== theirParts) differs(ours.api_name, "components", ourParts, theirParts);
    const ourGrant = ours.grants_trait || "none";
    const theirGrant = theirs.trait || "none";
    if (ourGrant !== theirGrant) differs(ours.api_name, "granted trait", ourGrant, theirGrant);
    noteName(ours.api_name, ours.name, cleanItemName(theirs.name, theirs.apiName));
  }
  for (const apiName of theirItems.keys()) notes.push(`${apiName}: only TFT Academy lists this item.`);

  return { compared, mismatches, notes };
}

/**
 * An unreachable TFT Academy stops a first load or set flip, not a refresh of the active set
 * or a prepare (`--prepare` writes the set inactive; the flip that follows needs the check).
 */
export function academyUnavailableOutcome(
  targetSet: number,
  activeSet: number | null,
  mode: "write" | "prepare" = "write",
): "fail" | "warn" {
  return mode === "prepare" || targetSet === activeSet ? "warn" : "fail";
}

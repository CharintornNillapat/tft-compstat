// Builds a set's static snapshot from MetaTFT's lookup file, with Riot Data Dragon icons, for a
// set in METATFT_STATIC_SETS (sources.ts) that CommunityDragon does not list yet. Pure: no
// network. A changed shape throws rather than dropping rows.

import { z } from "zod";

import type { AugmentInfo } from "@/lib/curated/augment-sync";

import { cleanItemName, MAX_TEAM_PLANNER_CODE, setDisplayName, traitBreakpoints, type StaticSnapshot } from "./cdragon";
import { AUGMENT_RARITIES, isChampionCost, isTraitKind, type ItemKind, type TraitKind, type TraitStyle } from "./game";
import { abilityText, itemText, lookupItemSchema, lookupUnitSchema } from "./metatft-text";

/** MetaTFT trait `style` codes; they differ from CommunityDragon's from 4 up. */
export const METATFT_TRAIT_STYLES: Readonly<Record<number, TraitStyle>> = {
  1: "bronze",
  3: "silver",
  4: "gold",
  5: "prismatic",
  6: "unique",
};

/** Item kind by MetaTFT tag, first match wins. */
const ITEM_TAG_KINDS: readonly (readonly [tag: string, kind: ItemKind])[] = [
  ["Emblem", "emblem"],
  ["Component", "component"],
  ["Item.Equippable.Item.Radiant", "radiant"],
  ["Item.Equippable.Item.Artifact", "artifact"],
  ["Item.Equippable.Item.Support", "support"],
  ["Item.Equippable.Item.Craftable", "completed"],
];

// ─── Data Dragon icons ──────────────────────────────────────────────────────

type DdragonGroup = "tft-champion" | "tft-trait" | "tft-item" | "tft-augment";

/**
 * The file name is percent-encoded: the CDN reads a raw "+" as a space and answers 403
 * (`DA_AllThatShimmers+.png`, checked 2026-12-15), while `%2B` loads.
 */
export function ddragonIconUrl(version: string, group: DdragonGroup, file: string): string {
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/${group}/${encodeURIComponent(file)}`;
}

const ddragonFileSchema = z.object({ data: z.record(z.string(), z.unknown()) });
const ddragonEntrySchema = z.object({ id: z.string(), image: z.record(z.string(), z.unknown()) });

/** Icon URL by api name. Entries are matched by their `id`; the object key is a path. */
function ddragonIcons(json: unknown, group: DdragonGroup, version: string): Map<string, string> {
  // A champion's `full` image is splash art; `icon` is the square one.
  const key = group === "tft-champion" ? "icon" : "full";
  const icons = new Map<string, string>();
  for (const raw of Object.values(ddragonFileSchema.parse(json).data)) {
    const entry = ddragonEntrySchema.safeParse(raw);
    if (!entry.success) continue;
    const file = entry.data.image[key];
    if (typeof file === "string" && file) icons.set(entry.data.id, ddragonIconUrl(version, group, file));
  }
  return icons;
}

// ─── Lookup file ────────────────────────────────────────────────────────────

const metadataSchema = z.object({
  _metadata: z.object({ set: z.string(), setName: z.string().nullish(), patch: z.string().nullish() }),
});

const traitSchema = z.object({
  apiName: z.string(),
  name: z.string(),
  type: z.string().nullish(),
  effects: z.array(z.object({ minUnits: z.number().nullable(), style: z.number().nullable() })),
});

const itemSchema = lookupItemSchema.extend({
  name: z.string().nullish(),
  composition: z.array(z.string()).nullish(),
  associatedTraits: z.array(z.string()).nullish(),
  tags: z.array(z.string()).nullish(),
});

const championSchema = lookupUnitSchema.extend({
  name: z.string(),
  cost: z.number(),
  codeValue: z.number().nullish(),
  traitApiNames: z.array(z.string()),
});

const lookupSchema = z.object({
  // Only enough to tell shop champions from forms, instruments and dummies.
  units: z.array(z.looseObject({ shopUnit: z.boolean().nullish(), cost: z.unknown() })),
  traits: z.array(traitSchema),
  items: z.array(itemSchema),
});

function parseShape<T>(schema: z.ZodType<T>, value: unknown, setId: number): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const issue = result.error.issues[0]!;
  throw new Error(`MetaTFT's set ${setId} lookup has an unexpected shape: ${issue.path.join(".")}: ${issue.message}.`);
}

// ─── Snapshot ───────────────────────────────────────────────────────────────

export function buildMetatftSnapshot(
  lookup: unknown,
  options: { setId: number; ddragon: { version: string; champions: unknown; traits: unknown; items: unknown } },
): StaticSnapshot {
  const { setId, ddragon } = options;
  const { _metadata: metadata } = parseShape(metadataSchema, lookup, setId);
  if (metadata.set !== `TFTSet${setId}`) {
    throw new Error(`MetaTFT's lookup for set ${setId} describes ${metadata.set}.`);
  }
  const data = parseShape(lookupSchema, lookup, setId);
  // A shop unit with a numeric cost outside 1 to 5 is left out; anything else about a shop
  // unit that does not parse is a changed shape.
  const shop = data.units.filter((unit) => unit.shopUnit === true && !(typeof unit.cost === "number" && !isChampionCost(unit.cost)));
  const playable = parseShape(z.array(championSchema), shop, setId);
  if (!playable.length) throw new Error(`MetaTFT's set ${setId} lookup lists no shop champions.`);
  if (!data.traits.length) throw new Error(`MetaTFT's set ${setId} lookup lists no traits.`);

  const warnings: string[] = [];
  const iconless: string[] = [];
  const championIcons = ddragonIcons(ddragon.champions, "tft-champion", ddragon.version);
  const traitIcons = ddragonIcons(ddragon.traits, "tft-trait", ddragon.version);
  const itemIcons = ddragonIcons(ddragon.items, "tft-item", ddragon.version);
  const iconFor = (icons: Map<string, string>, apiName: string): string | null => {
    const url = icons.get(apiName) ?? null;
    if (url === null) iconless.push(apiName);
    return url;
  };

  // A unique trait belongs to one champion. A unique type that two or more of the lookup's own
  // shop champions contradict (MetaTFT's 19.2 lookup types R&B, carried by Mel and Rell, unique)
  // is not stored: the kind stays null, and the TFT Academy check prints a note for it (T041).
  const carriers = new Map<string, number>();
  for (const unit of playable) {
    for (const trait of new Set(unit.traitApiNames)) carriers.set(trait, (carriers.get(trait) ?? 0) + 1);
  }
  const contradicted = new Set<string>();
  const traits = data.traits.map((trait) => {
    const type = trait.type?.toLowerCase();
    let kind: TraitKind | null = type && isTraitKind(type) ? type : null;
    const carried = carriers.get(trait.apiName) ?? 0;
    if (kind === "unique" && carried >= 2) {
      warnings.push(`MetaTFT types ${trait.apiName} unique, but ${carried} shop champions carry it; its kind stays null.`);
      contradicted.add(trait.apiName);
      kind = null;
    }
    return {
      api_name: trait.apiName,
      set_id: setId,
      name: trait.name,
      breakpoints: traitBreakpoints(trait.effects, METATFT_TRAIT_STYLES),
      icon_url: iconFor(traitIcons, trait.apiName),
      description: null,
      effects: [],
      kind,
    };
  });
  const untyped = traits
    .filter((trait) => trait.kind === null && !contradicted.has(trait.api_name))
    .map((trait) => trait.api_name);
  if (untyped.length) warnings.push(`No trait type for ${untyped.join(", ")}; their kind stays null.`);
  const unbroken = traits.filter((trait) => !trait.breakpoints.length).map((trait) => trait.api_name);
  if (unbroken.length) warnings.push(`No breakpoints for ${unbroken.join(", ")} in MetaTFT's data; stored with none.`);

  const traitNames = new Set(traits.map((trait) => trait.api_name));
  const source = metadata.patch || null;
  const champions = playable.map((unit) => {
    const missing = unit.traitApiNames.find((trait) => !traitNames.has(trait));
    if (missing) throw new Error(`${unit.apiName}: trait ${missing} is not in MetaTFT's set ${setId} traits.`);
    const ability = source ? abilityText(unit) : null;
    const code = unit.codeValue;
    return {
      api_name: unit.apiName,
      set_id: setId,
      name: unit.name,
      cost: unit.cost,
      traits: unit.traitApiNames,
      icon_url: iconFor(championIcons, unit.apiName),
      is_shop_unit: true,
      team_planner_code:
        typeof code === "number" && Number.isInteger(code) && code >= 1 && code <= MAX_TEAM_PLANNER_CODE ? code : null,
      ability_name: ability?.name ?? null,
      ability_text: ability?.text ?? null,
      text_source: ability ? source : null,
    };
  });
  const unplanned = champions.filter((c) => c.team_planner_code === null).map((c) => c.api_name);
  if (unplanned.length) warnings.push(`No Team Planner code for ${unplanned.join(", ")}; team codes skip them.`);
  if (!source) {
    warnings.push("MetaTFT's lookup names no patch; ability text is left out.");
  } else {
    const silent = champions.filter((c) => c.ability_text === null).map((c) => c.api_name);
    if (silent.length) {
      warnings.push(
        `No ability text for ${silent.join(", ")}: no single matching ${source} unit, or a value it does not resolve.`,
      );
    }
  }

  const items = data.items.map((item) => {
    const tags = new Set(item.tags ?? []);
    const kind: ItemKind = ITEM_TAG_KINDS.find(([tag]) => tags.has(tag))?.[1] ?? "other";
    let grantsTrait: string | null = null;
    if (kind === "emblem") {
      const [trait, ...others] = item.associatedTraits ?? [];
      if (!trait || others.length || !traitNames.has(trait)) {
        throw new Error(`Emblem ${item.apiName} names no single Set ${setId} trait.`);
      }
      grantsTrait = trait;
    }
    const text = itemText(item);
    return {
      api_name: item.apiName,
      name: cleanItemName(item.name, item.apiName),
      kind,
      components: item.composition ?? [],
      grants_trait: grantsTrait,
      icon_url: iconFor(itemIcons, item.apiName),
      is_active: true,
      description: text.description,
      stats: text.stats,
      text_source: text.description || text.stats ? source : null,
    };
  });

  if (iconless.length) {
    warnings.push(`No Data Dragon ${ddragon.version} icon for ${iconless.join(", ")}; icon_url stays null.`);
  }

  return {
    set: {
      id: setId,
      mutator: metadata.set,
      name: setDisplayName(setId, metadata.setName ?? `Set ${setId}`),
      // "The version directory the icon URLs use", as on the CommunityDragon path.
      patch: ddragon.version,
      is_active: true,
    },
    traits,
    champions,
    items,
    warnings,
  };
}

// ─── Augments ───────────────────────────────────────────────────────────────

const augmentsSchema = z.object({ augments: z.array(z.unknown()).nullish() });
const augmentEntrySchema = z.object({ apiName: z.string(), name: z.string().nullish(), rarity: z.string().nullish() });

/**
 * Augment name, rarity and icon by api name, for `sync:meta` on a listed set. No rules text:
 * MetaTFT's curve tables cannot be rendered reliably yet.
 */
export function metatftAugmentInfo(lookup: unknown, ddragonAugments: unknown, version: string): Map<string, AugmentInfo> {
  const icons = ddragonIcons(ddragonAugments, "tft-augment", version);
  const info = new Map<string, AugmentInfo>();
  for (const raw of augmentsSchema.parse(lookup).augments ?? []) {
    const entry = augmentEntrySchema.safeParse(raw);
    if (!entry.success) continue;
    const { apiName, name, rarity } = entry.data;
    info.set(apiName, {
      name: cleanItemName(name, apiName),
      rarity: AUGMENT_RARITIES.find((known) => known === rarity),
      iconUrl: icons.get(apiName) ?? null,
      description: null,
    });
  }
  return info;
}

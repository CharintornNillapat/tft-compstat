/**
 * CommunityDragon → tft_sets, traits, champions, items (architecture §4.2), then
 * revalidates the site's "static" cache tag. Trait types and the ability and item
 * tooltip text come from MetaTFT's lookup file, the one source that has them; without
 * it the stored types and text are kept.
 *
 * No set number is written here. A set CommunityDragon does not list yet is built from
 * MetaTFT's lookup with Data Dragon icons, and checked against TFT Academy before writing
 * (`chooseStaticSource`, `src/lib/static/sources.ts`). Once CommunityDragon lists it, the
 * set moves back on its own if CommunityDragon has every champion and trait MetaTFT lists.
 *
 *   pnpm sync:static              the active set (CommunityDragon's newest before the first sync)
 *   pnpm sync:static --set 20     a specific set, from whichever source lists it
 *   pnpm sync:static --set 20 --source metatft   a specific set, from MetaTFT
 *   pnpm sync:static --dry-run    fetch and transform only; nothing is written
 *   pnpm sync:static --allow-set-rollover   permit flipping the active set
 *   pnpm sync:static --set 20 --prepare     write a newer set inactive; the active set keeps serving
 *
 * Every step is an idempotent upsert, so re-running fixes a failed run.
 *
 * A **set rollover** is refused unless `--allow-set-rollover` is passed. The daily
 * workflow runs this unattended, and flipping `tft_sets.is_active` to a set with no
 * curated folder would leave `/comps`, `/tiers` and `/bis` prerendering an empty
 * site. Failing loudly is the point: a new set is a person's decision.
 *
 * `--prepare` is how the daily workflow gets a new set ready without that decision: the
 * set row and every new item are written inactive, items already stored are left as they
 * are, nothing is deactivated, and the site is not revalidated (`src/lib/static/prepare.ts`,
 * docs/runbooks/set-rollover.md). The owner's approval run then flips it.
 */
import { parseArgs } from "node:util";
import { z } from "zod";
import { academyUnavailableOutcome, crossCheckAcademy, parseAcademyPage } from "@/lib/static/academy-check";
import {
  buildStaticSnapshot,
  CDRAGON_ORIGIN,
  cdragonPatch,
  type CdragonTft,
  parseCdragonTft,
  pickSet,
  type StaticSnapshot,
  teamPlannerCodes,
  teamPlannerUrl,
  type TooltipSource,
} from "@/lib/static/cdragon";
import { ITEM_KINDS, CHAMPION_COSTS, TRAIT_KINDS, type TraitKind } from "@/lib/static/game";
import { loadChosen } from "@/lib/static/load-chosen";
import { buildMetatftSnapshot } from "@/lib/static/metatft-static";
import { lookupItemSchema, lookupUnitSchema, parseLookupEntries } from "@/lib/static/metatft-text";
import { prepareSnapshot, prepareTarget, type PreparedSnapshot, type StoredStaticRows } from "@/lib/static/prepare";
import { chooseStaticSource, parseStaticSource } from "@/lib/static/sources";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { chunks, must, selectAll } from "./lib/db";
import { fetchSetLookup } from "./lib/meta-feed";
import { revalidateSite } from "./lib/revalidate";
import { fetchAcademy, fetchDdragon, fetchMetatftLookup } from "./lib/static-sources";

async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`GET ${url} failed: ${response.status} ${response.statusText}`);
  return response.json();
}

/**
 * Trait types and tooltip text from MetaTFT's lookup, the only source that has either,
 * and the set's name. Each is undefined when unavailable, which leaves `traits.kind` and
 * the text columns untouched rather than clearing them: a tooltip loses a subtitle or a
 * paragraph, and nothing else depends on either. The name then comes from CommunityDragon
 * (`setDisplayName`).
 */
async function fetchLookup(
  setId: number,
): Promise<{ traitKinds?: Map<string, TraitKind>; tooltips?: TooltipSource; setName?: string }> {
  try {
    const lookup = await fetchSetLookup(setId);
    const units = parseLookupEntries(lookupUnitSchema, lookup.units);
    const items = parseLookupEntries(lookupItemSchema, lookup.items);
    if (units.skipped + items.skipped) {
      console.warn(`Skipped ${units.skipped + items.skipped} MetaTFT lookup entries with an unexpected shape.`);
    }
    if (!lookup.kinds.size) console.warn(`MetaTFT lists no trait types for set ${setId}; traits.kind left as it was.`);
    if (!lookup.patch) console.warn("MetaTFT's lookup names no patch; tooltip text left as it was.");
    return {
      traitKinds: lookup.kinds.size ? lookup.kinds : undefined,
      // Without a patch label there is nothing honest to print under the numbers, so no text is written.
      tooltips:
        lookup.patch && units.parsed.length
          ? { source: lookup.patch, units: units.parsed, items: new Map(items.parsed.map((item) => [item.apiName, item])) }
          : undefined,
      setName: lookup.setName ?? undefined,
    };
  } catch (error) {
    console.warn(`MetaTFT lookup unavailable (${(error as Error).message}); trait types and tooltip text left as they were, set name from CommunityDragon.`);
    return {};
  }
}

/**
 * Team Planner ids from the client's planner roster, pinned to the same game-data
 * directory as everything else. Undefined when unavailable, which leaves
 * `champions.team_planner_code` untouched: the comp page's "Copy team code" keeps
 * the codes it had, and nothing else depends on them.
 */
async function fetchPlannerCodes(patch: string, mutator: string): Promise<Map<string, number> | undefined> {
  try {
    const codes = teamPlannerCodes(await getJson(teamPlannerUrl(patch)), mutator);
    if (codes.size) return codes;
    console.warn(`The Team Planner file lists no ${mutator} champions; team_planner_code left as it was.`);
  } catch (error) {
    console.warn(`Team Planner codes unavailable (${(error as Error).message}); team_planner_code left as it was.`);
  }
  return undefined;
}

function countBy<T, K extends string | number>(rows: readonly T[], key: (row: T) => K, order: readonly K[]) {
  const counts = new Map<K, number>();
  for (const row of rows) counts.set(key(row), (counts.get(key(row)) ?? 0) + 1);
  return order.filter((k) => counts.has(k)).map((k) => `${k} ${counts.get(k)}`).join(" · ");
}

function printSummary({ set, traits, champions, items, warnings }: StaticSnapshot) {
  console.log(`\nSet ${set.id} · ${set.name} (${set.mutator}), game data ${set.patch}`);
  const typed = traits.filter((t) => t.kind);
  const kinds = typed.length ? `  (${countBy(typed, (t) => t.kind as TraitKind, TRAIT_KINDS)})` : "  (types unchanged)";
  console.log(`  traits     ${traits.length}${kinds}`);
  console.log(`  champions  ${champions.length}  (cost ${countBy(champions, (c) => c.cost, CHAMPION_COSTS)})`);
  const planned = champions.filter((c) => c.team_planner_code != null).length;
  const plannerNote = champions.some((c) => "team_planner_code" in c) ? `${planned} of ${champions.length}` : "unchanged";
  console.log(`  planner    ${plannerNote}`);
  const voiced = champions.filter((c) => c.ability_text != null).length;
  const source = champions.find((c) => c.text_source)?.text_source ?? items.find((i) => i.text_source)?.text_source;
  const abilityNote = champions.some((c) => "ability_text" in c) ? `${voiced} of ${champions.length} (${source ?? "no source"})` : "unchanged";
  console.log(`  abilities  ${abilityNote}`);
  console.log(`  items      ${items.length}  (${countBy(items, (i) => i.kind, ITEM_KINDS)})`);
  const described = items.filter((i) => i.description != null || i.stats != null).length;
  console.log(`  item text  ${items.some((i) => "description" in i) ? `${described} of ${items.length}` : "unchanged"}`);
  if (warnings.length) console.log(`  warnings:\n${warnings.map((w) => `    - ${w}`).join("\n")}`);
}

async function loadCdragon(data: CdragonTft, patch: string, setNumber: number | undefined): Promise<StaticSnapshot> {
  const picked = pickSet(data, setNumber);
  const [{ traitKinds, tooltips, setName }, plannerCodes] = await Promise.all([
    fetchLookup(picked.number),
    fetchPlannerCodes(patch, picked.mutator),
  ]);
  const snapshot = buildStaticSnapshot(data, { patch, setNumber, traitKinds, plannerCodes, tooltips, setName });
  printSummary(snapshot);
  return snapshot;
}

/** Without both MetaTFT and Data Dragon there is no snapshot to write. */
const required = <T>(source: string, request: Promise<T>) =>
  request.catch((error: unknown) => {
    throw new Error(`${source} unavailable (${(error as Error).message}); nothing written.`);
  });

const metadataSchema = z.object({
  _metadata: z.object({ patch: z.string().nullish(), release: z.string().nullish(), generated: z.string().nullish() }),
});

async function loadMetatft(setId: number, activeSet: number | null, mode: "write" | "prepare"): Promise<StaticSnapshot> {
  const [lookup, { version, files }, academy] = await Promise.all([
    required("MetaTFT", fetchMetatftLookup(setId)),
    required("Data Dragon", fetchDdragon(["tft-champion.json", "tft-trait.json", "tft-item.json"])),
    // Judged after the summary: an unreachable TFT Academy is not always fatal.
    fetchAcademy(setId)
      .then((pages) => ({
        champions: parseAcademyPage(pages.champions, "better_champions"),
        traits: parseAcademyPage(pages.traits, "better_traits"),
        items: parseAcademyPage(pages.items, "better_items"),
      }))
      .catch((error: unknown) => (error instanceof Error ? error : new Error(String(error)))),
  ]);
  const snapshot = buildMetatftSnapshot(lookup, {
    setId,
    ddragon: {
      version,
      champions: files["tft-champion.json"],
      traits: files["tft-trait.json"],
      items: files["tft-item.json"],
    },
  });
  const { _metadata: meta } = metadataSchema.parse(lookup);
  console.log(
    `Static source: MetaTFT TFTSet${setId} lookup (patch ${meta.patch ?? "unknown"}, release ${meta.release ?? "unknown"}, ` +
      `generated ${meta.generated ?? "unknown"}); icons from Data Dragon ${version}.`,
  );
  printSummary(snapshot);

  if (academy instanceof Error) {
    if (academyUnavailableOutcome(setId, activeSet, mode) === "fail") {
      throw new Error(`TFT Academy unavailable (${academy.message}); a first load or set flip needs the cross-check, nothing written.`);
    }
    console.warn(
      mode === "prepare"
        ? `TFT Academy unavailable (${academy.message}); cross-check skipped while set ${setId} is prepared inactive. The approval run needs it.`
        : `TFT Academy unavailable (${academy.message}); cross-check skipped for this refresh of the active set.`,
    );
    return snapshot;
  }
  const { compared, mismatches, notes } = crossCheckAcademy(snapshot, academy);
  console.log(
    `TFT Academy cross-check: ${mismatches.length} mismatches (${compared.champions} champions, ${compared.traits} traits, ` +
      `${compared.items} shared items compared).`,
  );
  if (mismatches.length) console.log(`  mismatches:\n${mismatches.map((line) => `    - ${line}`).join("\n")}`);
  if (notes.length) console.log(`  notes:\n${notes.map((line) => `    - ${line}`).join("\n")}`);
  if (mismatches.length) {
    throw new Error(`Cross-check failed: ${mismatches.length} mismatches with TFT Academy; nothing written.`);
  }
  return snapshot;
}

/**
 * The set `tft_sets.is_active` points at (null before the first sync) and every stored
 * set's game-data version. Read on its own rather than inside `writeSnapshot` so the
 * source choice and the rollover check can run during a dry run too.
 */
async function storedSets(): Promise<{ active: number | null; patches: Map<number, string> }> {
  const rows = must(await getSupabaseAdmin().from("tft_sets").select("id, patch, is_active"), "tft_sets");
  return {
    active: rows.find((row) => row.is_active)?.id ?? null,
    patches: new Map(rows.flatMap((row) => (row.patch ? [[row.id, row.patch] as const] : []))),
  };
}

type CdragonLatest = { patch: string; data: CdragonTft };

/** CommunityDragon's latest TFT data, or null when it cannot be read (`chooseStaticSource` decides what that means). */
async function fetchCdragonLatest(): Promise<CdragonLatest | null> {
  try {
    const { version } = z
      .object({ version: z.string() })
      .parse(await getJson(`${CDRAGON_ORIGIN}/latest/content-metadata.json`));
    const patch = cdragonPatch(version);
    console.log(`Fetching CommunityDragon TFT data for game version ${patch}…`);
    return { patch, data: parseCdragonTft(await getJson(`${CDRAGON_ORIGIN}/${patch}/cdragon/tft/en_us.json`)) };
  } catch (error) {
    console.warn(`CommunityDragon unavailable (${(error as Error).message}).`);
    return null;
  }
}

/** Every stored trait and champion with its set, and every stored item, for `prepareSnapshot`. */
async function storedRows(): Promise<StoredStaticRows> {
  const db = getSupabaseAdmin();
  const [traits, champions, items] = await Promise.all([
    selectAll((from, to) => db.from("traits").select("api_name, set_id").order("api_name").range(from, to), "traits"),
    selectAll((from, to) => db.from("champions").select("api_name, set_id").order("api_name").range(from, to), "champions"),
    selectAll((from, to) => db.from("items").select("api_name").order("api_name").range(from, to), "items"),
  ]);
  return {
    traits: new Map(traits.map((row) => [row.api_name, row.set_id])),
    champions: new Map(champions.map((row) => [row.api_name, row.set_id])),
    items: new Set(items.map((row) => row.api_name)),
  };
}

/** A prepared set: no other set's flag is touched, stored items are never updated, nothing is deactivated. */
async function writePrepared({ set, traits, champions, newItems }: PreparedSnapshot) {
  const db = getSupabaseAdmin();
  must(await db.from("tft_sets").upsert(set), "tft_sets");
  must(await db.from("traits").upsert(traits), "traits");
  must(await db.from("champions").upsert(champions), "champions");
  for (const batch of chunks(newItems, 500)) {
    must(await db.from("items").upsert(batch, { onConflict: "api_name", ignoreDuplicates: true }), "items");
  }
}

async function writeSnapshot({ set, traits, champions, items }: StaticSnapshot) {
  const db = getSupabaseAdmin();

  // One active set (unique index): clear the old flag before setting the new one.
  must(await db.from("tft_sets").update({ is_active: false }).eq("is_active", true).neq("id", set.id), "tft_sets");
  must(await db.from("tft_sets").upsert(set), "tft_sets");
  // Traits before champions and items: emblems reference traits.
  must(await db.from("traits").upsert(traits), "traits");
  must(await db.from("champions").upsert(champions), "champions");
  for (const batch of chunks(items, 500)) must(await db.from("items").upsert(batch), "items");

  // Items that left the pool stay (old lists and matches reference them) but go inactive.
  const current = new Set(items.map((item) => item.api_name));
  const active = await selectAll(
    (from, to) => db.from("items").select("api_name").eq("is_active", true).order("api_name").range(from, to),
    "items",
  );
  const stale = active.map((row) => row.api_name).filter((apiName) => !current.has(apiName));
  for (const batch of chunks(stale, 100)) {
    must(await db.from("items").update({ is_active: false }).in("api_name", batch), "items");
  }
  return { deactivated: stale.length };
}

async function main() {
  const { values } = parseArgs({
    options: {
      set: { type: "string" },
      source: { type: "string" },
      "dry-run": { type: "boolean", default: false },
      "allow-set-rollover": { type: "boolean", default: false },
      prepare: { type: "boolean", default: false },
    },
  });
  const setNumber = values.set === undefined ? undefined : Number(values.set);
  if (setNumber !== undefined && !Number.isInteger(setNumber)) {
    throw new Error(`--set expects a set number, got "${values.set}"`);
  }
  const sourceArg = parseStaticSource(values.source);

  const cdragon = await fetchCdragonLatest();
  const { active: current, patches } = await storedSets();
  const prepareSet = values.prepare
    ? prepareTarget({ set: setNumber, activeSet: current, allowSetRollover: values["allow-set-rollover"] })
    : undefined;
  const choice = chooseStaticSource({
    set: setNumber,
    source: sourceArg,
    activeSet: current,
    storedPatches: patches,
    cdragon: cdragon && {
      version: cdragon.patch,
      sets: cdragon.data.setData.filter((set) => set.mutator === `TFTSet${set.number}`).map((set) => set.number),
    },
  });
  if (choice.notice) console.log(choice.notice);
  const snapshot = await loadChosen(choice, {
    cdragon: cdragon && { patch: cdragon.patch, load: (setId) => loadCdragon(cdragon.data, cdragon.patch, setId) },
    loadMetatft: (setId) => loadMetatft(setId, current, prepareSet === undefined ? "write" : "prepare"),
  });

  if (prepareSet !== undefined) {
    const prepared = prepareSnapshot(snapshot, prepareSet, await storedRows());
    const counts =
      `${prepared.traits.length} traits, ${prepared.champions.length} champions, ` +
      `${prepared.newItems.length} new items (${prepared.keptItems} already stored, left as they are)`;
    if (values["dry-run"]) {
      console.log(`\nDry run: would prepare set ${prepareSet} inactive: ${counts}. The active set stays ${current}.`);
      return;
    }
    await writePrepared(prepared);
    // No revalidation: nothing the site serves changed.
    console.log(`\nPrepared set ${prepareSet} inactive: ${counts}. The active set stays ${current}.`);
    return;
  }

  const rollover = current !== null && current !== snapshot.set.id;
  if (rollover && !values["allow-set-rollover"]) {
    throw new Error(
      `Set rollover refused: the active set is ${current}, the live game data is set ${snapshot.set.id}.\n` +
        `A new set needs a curated folder (data/curated/${snapshot.set.id}/) and a look at the site before it goes live,\n` +
        `so this is never done unattended. Re-run with --allow-set-rollover once that is ready,\n` +
        `or pin this run with --set ${current}.`,
    );
  }

  if (values["dry-run"]) {
    console.log(rollover ? `\nDry run: would roll the active set ${current} over to ${snapshot.set.id}.` : "\nDry run: nothing written.");
    return;
  }

  if (rollover) console.log(`\nRolling the active set over from ${current} to ${snapshot.set.id} (--allow-set-rollover).`);
  const { deactivated } = await writeSnapshot(snapshot);
  console.log(`\nWrote set ${snapshot.set.id}; ${deactivated} items from earlier pools marked inactive.`);
  await revalidateSite(["static"]);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});

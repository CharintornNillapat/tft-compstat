/**
 * The network half of the MetaTFT static source: MetaTFT's lookup, Riot Data Dragon and TFT
 * Academy. Everything returns raw JSON; parsing is in `src/lib/static/`. No retries or caching.
 */
import { z } from "zod";
import { getJson, LOOKUP_ORIGIN } from "./meta-feed";

const DDRAGON_ORIGIN = "https://ddragon.leagueoflegends.com";
const ACADEMY_ORIGIN = "https://api.tftacademy.com";

type DdragonFile = "tft-champion.json" | "tft-trait.json" | "tft-item.json" | "tft-augments.json";

export function fetchMetatftLookup(setId: number): Promise<unknown> {
  return getJson(new URL(`${LOOKUP_ORIGIN}/TFTSet${setId}_latest_en_us.json`));
}

async function latestDdragonVersion(): Promise<string> {
  const versions = await getJson(new URL(`${DDRAGON_ORIGIN}/api/versions.json`));
  return z.tuple([z.string()], z.string()).parse(versions)[0];
}

/** The requested Data Dragon files, at `version` or at the newest one. */
export async function fetchDdragon<F extends DdragonFile>(
  kinds: readonly F[],
  version?: string,
): Promise<{ version: string; files: Record<F, unknown> }> {
  const pinned = version ?? (await latestDdragonVersion());
  const files = await Promise.all(
    kinds.map(async (file) => [file, await getJson(new URL(`${DDRAGON_ORIGIN}/cdn/${pinned}/data/en_US/${file}`))] as const),
  );
  return { version: pinned, files: Object.fromEntries(files) as Record<F, unknown> };
}

/** TFT Academy's champion, trait and item records for one set, as raw pages. */
export async function fetchAcademy(setId: number): Promise<{ champions: unknown; traits: unknown; items: unknown }> {
  const records = (collection: string) => {
    const url = new URL(`${ACADEMY_ORIGIN}/api/collections/${collection}/records`);
    url.search = new URLSearchParams({ filter: `set=${setId}`, perPage: "500" }).toString();
    return getJson(url);
  };
  const [champions, traits, items] = await Promise.all([
    records("better_champions"),
    records("better_traits"),
    records("better_items"),
  ]);
  return { champions, traits, items };
}

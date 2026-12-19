// Load the static source chooseStaticSource picked (moved out of
// scripts/sync-static.ts so it can be tested; the messages are unchanged).
import { switchBackGaps, type StaticChoice } from "./sources";

type ApiRows = { champions: readonly { api_name: string }[]; traits: readonly { api_name: string }[] };

export type SnapshotLoaders<S extends ApiRows> = {
  /** CommunityDragon's latest patch and a loader for one of its sets (undefined: its newest), null when unreachable. */
  cdragon: { patch: string; load: (setId: number | undefined) => Promise<S> } | null;
  loadMetatft: (setId: number) => Promise<S>;
  log?: (line: string) => void;
  warn?: (line: string) => void;
};

/**
 * The snapshot for the chosen source. A switch back from MetaTFT loads both and keeps
 * CommunityDragon only when it has every champion and trait MetaTFT lists.
 */
export async function loadChosen<S extends ApiRows>(choice: StaticChoice, loaders: SnapshotLoaders<S>): Promise<S> {
  const { cdragon, loadMetatft, log = console.log, warn = console.warn } = loaders;
  const { setId, source, switchBack } = choice;
  if (source === "metatft") {
    if (setId === undefined) throw new Error("A MetaTFT load needs a set number.");
    return loadMetatft(setId);
  }
  if (!cdragon) throw new Error("CommunityDragon unavailable; nothing written.");
  const fromCdragon = await cdragon.load(setId);
  if (!switchBack) return fromCdragon;
  if (setId === undefined) throw new Error("A MetaTFT load needs a set number.");
  const fromMetatft = await loadMetatft(setId);
  const gaps = switchBackGaps(fromMetatft, fromCdragon);
  if (gaps.length) {
    warn(`Staying on MetaTFT for set ${setId}: CommunityDragon ${cdragon.patch} lacks ${gaps.join(", ")}.`);
    return fromMetatft;
  }
  log(`Switching set ${setId} back to CommunityDragon ${cdragon.patch}: it has every champion and trait MetaTFT lists.`);
  return fromCdragon;
}

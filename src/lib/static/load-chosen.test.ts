import { describe, expect, it, vi } from "vitest";
import { loadChosen, type SnapshotLoaders } from "./load-chosen";

type Rows = { from: string; champions: { api_name: string }[]; traits: { api_name: string }[] };

const rows = (from: string, champions: string[], traits: string[]): Rows => ({
  from,
  champions: champions.map((api_name) => ({ api_name })),
  traits: traits.map((api_name) => ({ api_name })),
});

const FULL = ["TFT19_Ahri", "TFT19_Viego"];

function loaders(cdragonChampions: string[] | null) {
  const loadCdragon = vi.fn(async () => rows("cdragon", cdragonChampions ?? [], ["TFT19_Bruiser"]));
  const loadMetatft = vi.fn(async () => rows("metatft", FULL, ["TFT19_Bruiser"]));
  const log = vi.fn();
  const warn = vi.fn();
  const value: SnapshotLoaders<Rows> = {
    cdragon: cdragonChampions === null ? null : { patch: "17.2", load: loadCdragon },
    loadMetatft,
    log,
    warn,
  };
  return { value, loadCdragon, loadMetatft, log, warn };
}

describe("loadChosen", () => {
  it("reads MetaTFT alone for a MetaTFT choice, even with CommunityDragon down", async () => {
    const { value, loadCdragon, loadMetatft } = loaders(null);
    await expect(loadChosen({ setId: 19, source: "metatft" }, value)).resolves.toMatchObject({ from: "metatft" });
    expect(loadMetatft).toHaveBeenCalledWith(19);
    expect(loadCdragon).not.toHaveBeenCalled();
  });

  it("needs a set number for MetaTFT", async () => {
    const { value } = loaders(FULL);
    await expect(loadChosen({ source: "metatft" }, value)).rejects.toThrowError("A MetaTFT load needs a set number.");
  });

  it("stops with nothing loaded when CommunityDragon is chosen but unreachable", async () => {
    const { value, loadMetatft } = loaders(null);
    await expect(loadChosen({ setId: 19, source: "cdragon" }, value)).rejects.toThrowError(
      "CommunityDragon unavailable; nothing written.",
    );
    expect(loadMetatft).not.toHaveBeenCalled();
  });

  it("reads CommunityDragon alone when no switch back is due", async () => {
    const { value, loadCdragon, loadMetatft } = loaders(FULL);
    await expect(loadChosen({ setId: 19, source: "cdragon" }, value)).resolves.toMatchObject({ from: "cdragon" });
    expect(loadCdragon).toHaveBeenCalledWith(19);
    expect(loadMetatft).not.toHaveBeenCalled();
  });

  it("switches back to CommunityDragon when it lacks nothing MetaTFT lists", async () => {
    const { value, log } = loaders(FULL);
    await expect(loadChosen({ setId: 19, source: "cdragon", switchBack: true }, value)).resolves.toMatchObject({
      from: "cdragon",
    });
    expect(log).toHaveBeenCalledWith(
      "Switching set 19 back to CommunityDragon 17.2: it has every champion and trait MetaTFT lists.",
    );
  });

  it("stays on MetaTFT and names the gaps when CommunityDragon lacks a champion", async () => {
    const { value, warn } = loaders(["TFT19_Ahri"]);
    await expect(loadChosen({ setId: 19, source: "cdragon", switchBack: true }, value)).resolves.toMatchObject({
      from: "metatft",
    });
    expect(warn).toHaveBeenCalledWith("Staying on MetaTFT for set 19: CommunityDragon 17.2 lacks TFT19_Viego.");
  });
});

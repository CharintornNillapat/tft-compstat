import { describe, expect, it } from "vitest";
import { DDRAGON_16_24_1, LOOKUP_19 } from "./__fixtures__/set19-sources";
import { traitBreakpoints } from "./cdragon";
import { buildMetatftSnapshot, METATFT_TRAIT_STYLES, metatftAugmentInfo } from "./metatft-static";
import { abilityText } from "./metatft-text";

const build = (lookup: unknown = LOOKUP_19) => buildMetatftSnapshot(lookup, { setId: 19, ddragon: DDRAGON_16_24_1 });

/** A private copy of the fixture, for the cases that break one value. */
const copy = () => structuredClone(LOOKUP_19);

const snapshot = build();

describe("buildMetatftSnapshot", () => {
  it("keeps shop units only, with trait api names, planner code, ability text and icon", () => {
    expect(snapshot.champions.map((c) => c.api_name)).toEqual(["DA_19_Ahri", "DA_Elise19"]);
    const text = abilityText(LOOKUP_19.units[0]!)!.text;
    expect(snapshot.champions[0]).toEqual({
      api_name: "DA_19_Ahri",
      set_id: 19,
      name: "Ahri",
      cost: 4,
      traits: ["DA_KDA19", "DA_Choreographer19"],
      icon_url: "https://ddragon.leagueoflegends.com/cdn/16.24.1/img/tft-champion/DA_19_Ahri.png",
      is_shop_unit: true,
      team_planner_code: 1001,
      ability_name: "Burn it Down",
      ability_text: text,
      text_source: "pbe",
    });
    expect(snapshot.champions[0]!.ability_text).not.toBeNull();
  });

  it("reads MetaTFT's trait style codes", () => {
    const breakpoints = (apiName: string) =>
      traitBreakpoints(LOOKUP_19.traits.find((t) => t.apiName === apiName)!.effects, METATFT_TRAIT_STYLES);
    expect(breakpoints("DA_Heartsteel19")).toEqual([
      { min: 1, style: "bronze" },
      { min: 3, style: "silver" },
      { min: 5, style: "silver" },
      { min: 7, style: "gold" },
    ]);
    expect(breakpoints("DA_TrueDamage19")).toEqual([
      { min: 3, style: "bronze" },
      { min: 5, style: "gold" },
    ]);
    expect(breakpoints("DA_KDA19").map((bp) => `${bp.min} ${bp.style}`)).toEqual([
      "3 bronze",
      "5 silver",
      "7 silver",
      "10 silver",
      "13 silver",
      "15 gold",
      "21 prismatic",
    ]);
    expect(breakpoints("DA_OceanSong19")).toEqual([]);
  });

  it("stores traits without text, typed only where MetaTFT types them, and flags the gaps", () => {
    expect(snapshot.traits.every((t) => t.description === null && Array.isArray(t.effects) && !t.effects.length)).toBe(true);
    const kinds = Object.fromEntries(snapshot.traits.map((t) => [t.api_name, t.kind]));
    expect(kinds).toMatchObject({
      DA_Choreographer19: "class",
      DA_KDA19: null,
      DA_Heartsteel19: null,
      DA_TrueDamage19: null,
      DA_OceanSong19: null,
    });
    expect(snapshot.warnings).toContain(
      "No trait type for DA_KDA19, DA_Heartsteel19, DA_TrueDamage19, DA_OceanSong19; their kind stays null.",
    );
    expect(snapshot.warnings).toContain("No breakpoints for DA_OceanSong19 in MetaTFT's data; stored with none.");
  });

  it("stores no kind for a unique type that two or more shop champions carry, with one warning", () => {
    const lookup = copy();
    lookup.units[0]!.traitApiNames = ["DA_KDA19", "DA_Choreographer19", "DA_IonicSpark19"];
    lookup.traits.find((t) => t.apiName === "DA_IonicSpark19")!.type = "unique";
    const built = build(lookup);
    expect(built.traits.find((t) => t.api_name === "DA_IonicSpark19")!.kind).toBeNull();
    expect(built.warnings).toContain(
      "MetaTFT types DA_IonicSpark19 unique, but 2 shop champions carry it; its kind stays null.",
    );
    expect(built.warnings).toContain(
      "No trait type for DA_KDA19, DA_Heartsteel19, DA_TrueDamage19, DA_OceanSong19; their kind stays null.",
    );
  });

  it("keeps a unique type that one shop champion carries", () => {
    const lookup = copy();
    lookup.traits.find((t) => t.apiName === "DA_Choreographer19")!.type = "unique";
    expect(build(lookup).traits.find((t) => t.api_name === "DA_Choreographer19")!.kind).toBe("unique");
  });

  it("classifies items by their readable tags and links the emblem to its trait", () => {
    const items = Object.fromEntries(snapshot.items.map((i) => [i.api_name, i]));
    expect(Object.fromEntries(snapshot.items.map((i) => [i.api_name, i.kind]))).toEqual({
      DA_Component_BFSword: "component",
      DA_Deathblade: "completed",
      DA_KDA19_Emblem: "emblem",
      DA_DeathbladeRadiant: "radiant",
      DA_RadiantLuckyItemChest: "other",
      DA_Artifact_SnipersFocus: "artifact",
      DA_ChaliceOfPower: "support",
    });
    expect(items.DA_Deathblade!.components).toEqual(["DA_Component_BFSword", "DA_Component_BFSword"]);
    expect(items.DA_KDA19_Emblem!.grants_trait).toBe("DA_KDA19");
    expect(snapshot.items.filter((i) => i.grants_trait !== null)).toHaveLength(1);
    expect(snapshot.items.every((i) => i.is_active === true)).toBe(true);
  });

  it("leaves a missing icon null with one warning", () => {
    expect(snapshot.items.find((i) => i.api_name === "DA_Artifact_SnipersFocus")!.icon_url).toBeNull();
    expect(snapshot.warnings).toContain("No Data Dragon 16.24.1 icon for DA_Artifact_SnipersFocus; icon_url stays null.");
  });

  it("describes the set, with the Data Dragon version as its patch", () => {
    expect(snapshot.set).toEqual({ id: 19, mutator: "TFTSet19", name: "Set 19", patch: "16.24.1", is_active: true });
  });

  it("takes the set name from the lookup, and reads a blank one as Set <number>", () => {
    const named = copy();
    named._metadata.setName = "Neon Nights";
    expect(build(named).set.name).toBe("Neon Nights");
    const blank = copy();
    blank._metadata.setName = "  ";
    expect(build(blank).set.name).toBe("Set 19");
  });

  it("refuses a lookup for another set", () => {
    const lookup = copy();
    lookup._metadata.set = "TFTSet18";
    expect(() => build(lookup)).toThrowError("MetaTFT's lookup for set 19 describes TFTSet18.");
  });

  it("refuses a champion with a trait the lookup lacks", () => {
    const lookup = copy();
    lookup.units[0]!.traitApiNames = ["DA_Missing19"];
    expect(() => build(lookup)).toThrowError("DA_19_Ahri: trait DA_Missing19 is not in MetaTFT's set 19 traits.");
  });

  it("refuses an emblem that names no trait", () => {
    const lookup = copy();
    lookup.items[2]!.associatedTraits = [];
    expect(() => build(lookup)).toThrowError("Emblem DA_KDA19_Emblem names no single Set 19 trait.");
  });

  it("fails loudly on a changed shape instead of dropping rows", () => {
    const lookup = copy() as { units: { cost: unknown }[] };
    lookup.units[0]!.cost = "4";
    expect(() => build(lookup)).toThrowError(/^MetaTFT's set 19 lookup has an unexpected shape: /);
  });
});

describe("metatftAugmentInfo", () => {
  it("reads name, rarity and Data Dragon icon, with no description", () => {
    const lookup = copy();
    // Made-up entry: no augment has this rarity.
    lookup.augments.push({ apiName: "DA_MadeUp", name: "Made Up", rarity: "Bronze" });
    const info = metatftAugmentInfo(lookup, DDRAGON_16_24_1.augments, "16.24.1");
    expect(info.get("DA_AdvancedLoan")).toEqual({
      name: "Advanced Loan",
      rarity: "Gold",
      iconUrl: "https://ddragon.leagueoflegends.com/cdn/16.24.1/img/tft-augment/DA_AdvancedLoan.png",
      description: null,
    });
    expect(info.get("DA_LoadedDice")).toMatchObject({ rarity: "Silver", iconUrl: null });
    expect(info.get("DA_MadeUp")).toMatchObject({ rarity: undefined });
  });

  it("percent-encodes a + in a Data Dragon file name", () => {
    const lookup = copy();
    lookup.augments.push({ apiName: "DA_AllThatShimmers+", name: "All That Shimmers+", rarity: "Gold" });
    const augments = {
      ...DDRAGON_16_24_1.augments,
      data: {
        ...DDRAGON_16_24_1.augments.data,
        "DA_AllThatShimmers+": { id: "DA_AllThatShimmers+", image: { full: "DA_AllThatShimmers+.png" } },
      },
    };
    const info = metatftAugmentInfo(lookup, augments, "16.24.1");
    expect(info.get("DA_AllThatShimmers+")?.iconUrl).toBe(
      "https://ddragon.leagueoflegends.com/cdn/16.24.1/img/tft-augment/DA_AllThatShimmers%2B.png",
    );
  });
});

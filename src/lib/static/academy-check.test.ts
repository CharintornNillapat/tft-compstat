import { describe, expect, it } from "vitest";
import { ACADEMY_19, DDRAGON_16_24_1, LOOKUP_19 } from "./__fixtures__/set19-sources";
import { academyUnavailableOutcome, crossCheckAcademy, parseAcademyPage } from "./academy-check";
import { buildMetatftSnapshot } from "./metatft-static";

const snapshot = buildMetatftSnapshot(LOOKUP_19, { setId: 19, ddragon: DDRAGON_16_24_1 });

type Raw = Record<"champions" | "traits" | "items", { items: unknown[]; totalItems: number; totalPages: number }>;

/** A private, loosely typed copy of the fixture for the cases that change one value. */
const copy = () => structuredClone(ACADEMY_19) as unknown as Raw;

const row = (raw: Raw, collection: keyof Raw, apiName: string) =>
  (raw[collection].items as ({ apiName: string } & Record<string, unknown>)[]).find((r) => r.apiName === apiName)!;

const check = (raw: Raw = copy()) =>
  crossCheckAcademy(snapshot, {
    champions: parseAcademyPage(raw.champions, "better_champions"),
    traits: parseAcademyPage(raw.traits, "better_traits"),
    items: parseAcademyPage(raw.items, "better_items"),
  });

/** The cross-check of a changed MetaTFT lookup. */
const checkLookup = (lookup: typeof LOOKUP_19, raw: Raw = copy()) =>
  crossCheckAcademy(buildMetatftSnapshot(lookup, { setId: 19, ddragon: DDRAGON_16_24_1 }), {
    champions: parseAcademyPage(raw.champions, "better_champions"),
    traits: parseAcademyPage(raw.traits, "better_traits"),
    items: parseAcademyPage(raw.items, "better_items"),
  });

/** The mismatches after one change to the fixture. */
const mismatchesWith = (change: (raw: Raw) => void) => {
  const raw = copy();
  change(raw);
  return check(raw).mismatches;
};

describe("crossCheckAcademy", () => {
  it("agrees on the fixture, noting the gaps and ignoring cost 7 units", () => {
    const result = check();
    expect(result.mismatches).toEqual([]);
    expect(result.compared).toEqual({ champions: 2, traits: 7, items: 6 });
    const notes = result.notes.join("\n");
    expect(notes).toContain("DA_Artifact_SnipersFocus: only MetaTFT lists this item.");
    expect(notes).toContain("DA_Consumable_GoldenItemRemover: only TFT Academy lists this item.");
    for (const apiName of ["DA_KDA19", "DA_Heartsteel19", "DA_TrueDamage19", "DA_OceanSong19"]) {
      expect(notes).toContain(`${apiName}: MetaTFT gives no trait type`);
    }
    expect(notes).toContain("DA_OceanSong19: no breakpoints in either source.");
    expect(notes).not.toContain("DA_Sona19");
  });

  it("reports a different cost", () => {
    const mismatches = mismatchesWith((raw) => (row(raw, "champions", "DA_19_Ahri").cost = 5));
    expect(mismatches).toEqual(["DA_19_Ahri: cost 4 on MetaTFT, 5 on TFT Academy."]);
  });

  it("reports a different Team Planner code", () => {
    const mismatches = mismatchesWith((raw) => (row(raw, "champions", "DA_19_Ahri").hexIndex = "3EA"));
    expect(mismatches).toEqual(["DA_19_Ahri: Team Planner code 1001 on MetaTFT, 1002 on TFT Academy."]);
  });

  it("reports a different trait set", () => {
    const mismatches = mismatchesWith((raw) => (row(raw, "champions", "DA_Elise19").traitContributions = { DA_IonicSpark19: 1 }));
    expect(mismatches).toHaveLength(1);
    expect(mismatches[0]).toMatch(/^DA_Elise19: traits /);
  });

  it("reports a champion only one side has", () => {
    const mismatches = mismatchesWith((raw) => {
      raw.champions.items.push({ apiName: "DA_Extra19", name: "Extra", cost: 2, hexIndex: "400", traitContributions: {} });
      raw.champions.totalItems += 1;
    });
    expect(mismatches).toEqual(["DA_Extra19: only TFT Academy lists this champion."]);
  });

  it("reports different breakpoints", () => {
    const mismatches = mismatchesWith((raw) => (row(raw, "traits", "DA_Frontman19").colors = [1, 3, 6]));
    expect(mismatches).toHaveLength(1);
    expect(mismatches[0]).toMatch(/^DA_Frontman19: breakpoints /);
  });

  it("reports a different trait kind", () => {
    const mismatches = mismatchesWith((raw) => (row(raw, "traits", "DA_Choreographer19").type = "origin"));
    expect(mismatches).toEqual(["DA_Choreographer19: kind class on MetaTFT, origin on TFT Academy."]);
  });

  it("notes, not stops on, a unique type that two shop champions carry", () => {
    const lookup = structuredClone(LOOKUP_19);
    lookup.units[0]!.traitApiNames = ["DA_KDA19", "DA_Choreographer19", "DA_IonicSpark19"];
    lookup.traits.find((t) => t.apiName === "DA_IonicSpark19")!.type = "unique";
    const raw = copy();
    row(raw, "champions", "DA_19_Ahri").traitContributions = { DA_KDA19: 1, DA_Choreographer19: 1, DA_IonicSpark19: 1 };
    const result = checkLookup(lookup, raw);
    expect(result.mismatches).toEqual([]);
    expect(result.notes).toContain("DA_IonicSpark19: MetaTFT gives no trait type; TFT Academy says origin.");
  });

  it("still reports a unique type that one shop champion carries", () => {
    const lookup = structuredClone(LOOKUP_19);
    lookup.traits.find((t) => t.apiName === "DA_Choreographer19")!.type = "unique";
    expect(checkLookup(lookup).mismatches).toEqual(["DA_Choreographer19: kind unique on MetaTFT, class on TFT Academy."]);
  });

  it("reports a different item kind, recipe and emblem trait", () => {
    const mismatches = mismatchesWith((raw) => {
      row(raw, "items", "DA_Deathblade").type = "radiants";
      row(raw, "items", "DA_Deathblade").composition = ["DA_Component_BFSword"];
      row(raw, "items", "DA_KDA19_Emblem").trait = "DA_Heartsteel19";
    });
    expect(mismatches).toHaveLength(3);
  });

  it("reports an item type it does not know", () => {
    const mismatches = mismatchesWith((raw) => (row(raw, "items", "DA_Deathblade").type = "mystery"));
    expect(mismatches).toEqual(['DA_Deathblade: unknown TFT Academy item type "mystery".']);
  });
});

describe("parseAcademyPage / academyUnavailableOutcome", () => {
  it("refuses a partial or empty answer", () => {
    expect(() => parseAcademyPage({ ...ACADEMY_19.items, totalPages: 2 }, "better_items")).toThrowError(
      "TFT Academy better_items answer is incomplete.",
    );
    expect(() => parseAcademyPage({ ...ACADEMY_19.items, items: [], totalItems: 0 }, "better_items")).toThrowError(
      "TFT Academy better_items answer is empty.",
    );
  });

  it("fails a first load or flip and only warns on a refresh of the active set", () => {
    expect(academyUnavailableOutcome(19, 18)).toBe("fail");
    expect(academyUnavailableOutcome(19, 19)).toBe("warn");
    expect(academyUnavailableOutcome(19, null)).toBe("fail");
  });

  it("only warns while preparing a newer set inactive", () => {
    expect(academyUnavailableOutcome(20, 19, "prepare")).toBe("warn");
    expect(academyUnavailableOutcome(20, 19, "write")).toBe("fail");
  });
});

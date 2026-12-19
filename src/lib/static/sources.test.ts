import { describe, expect, it } from "vitest";
import { chooseStaticSource, parseStaticSource, storedStaticSource, switchBackGaps } from "./sources";

const UP_TO_18 = [3, 7, 13, 14, 15, 16, 17, 18];
// Set 18 was written from CommunityDragon ("X.Y"), Set 19 from MetaTFT (Data Dragon "X.Y.Z").
const STORED = new Map([
  [18, "16.24"],
  [19, "16.24.1"],
]);

const choose = (input: Partial<Parameters<typeof chooseStaticSource>[0]> = {}) =>
  chooseStaticSource({ activeSet: 19, storedPatches: STORED, cdragon: { version: "16.24", sets: UP_TO_18 }, ...input });

describe("chooseStaticSource", () => {
  it("refreshes the active set from MetaTFT while CommunityDragon lacks it, for any set number", () => {
    expect(choose()).toStrictEqual({
      setId: 19,
      source: "metatft",
      notice: "Reading set 19 from MetaTFT: CommunityDragon 16.24 lists sets up to 18.",
    });
    expect(choose({ activeSet: 20, storedPatches: new Map([[20, "17.3.1"]]) })).toStrictEqual({
      setId: 20,
      source: "metatft",
      notice: "Reading set 20 from MetaTFT: CommunityDragon 16.24 lists sets up to 18.",
    });
  });

  it("refreshes an active set CommunityDragon wrote from CommunityDragon", () => {
    expect(choose({ activeSet: 18 })).toStrictEqual({ setId: 18, source: "cdragon" });
  });

  it("keeps the active set when CommunityDragon lists a newer one, and names the approval path", () => {
    expect(choose({ activeSet: 18, cdragon: { version: "17.1", sets: [...UP_TO_18, 20] } })).toStrictEqual({
      setId: 18,
      source: "cdragon",
      notice:
        "CommunityDragon 17.1 lists set 20, newer than the active set 18; the active set stays 18. " +
        "The daily workflow prepares a new set once MetaTFT's ranked feed reports it, and the owner approves the switch once (docs/runbooks/set-rollover.md).",
    });
  });

  it("moves a set MetaTFT wrote back to CommunityDragon once it lists the set, behind the gap check", () => {
    expect(choose({ cdragon: { version: "17.2", sets: [...UP_TO_18, 19] } })).toStrictEqual({
      setId: 19,
      source: "cdragon",
      switchBack: true,
      notice:
        "CommunityDragon 17.2 now lists set 19, which MetaTFT wrote; " +
        "switching back only if it has every champion and trait MetaTFT lists.",
    });
  });

  it("reads CommunityDragon's newest set before the first sync", () => {
    expect(choose({ activeSet: null, storedPatches: new Map() })).toStrictEqual({ source: "cdragon" });
  });

  it("reads an explicit --set from CommunityDragon when it lists the set, else from MetaTFT", () => {
    expect(choose({ set: 18 })).toStrictEqual({ setId: 18, source: "cdragon" });
    expect(choose({ set: 20, storedPatches: new Map() })).toStrictEqual({
      setId: 20,
      source: "metatft",
      notice: "Reading set 20 from MetaTFT: CommunityDragon 16.24 lists sets up to 18.",
    });
  });

  it("honours an explicit --source for any set", () => {
    expect(choose({ source: "metatft", set: 18 })).toStrictEqual({ setId: 18, source: "metatft" });
    expect(choose({ source: "metatft", set: 21 })).toStrictEqual({ setId: 21, source: "metatft" });
    expect(choose({ source: "cdragon", set: 19 })).toStrictEqual({ setId: 19, source: "cdragon" });
    expect(choose({ source: "cdragon" })).toStrictEqual({ source: "cdragon" });
  });

  it("needs --set with --source metatft", () => {
    expect(() => choose({ source: "metatft" })).toThrowError("--source metatft needs --set <number>.");
  });

  it("falls back to MetaTFT when CommunityDragon is unreachable, only for a set MetaTFT wrote", () => {
    expect(choose({ cdragon: null })).toStrictEqual({
      setId: 19,
      source: "metatft",
      notice: "CommunityDragon is unreachable; reading set 19 from MetaTFT, the source that wrote it.",
    });
    expect(() => choose({ activeSet: 18, cdragon: null })).toThrowError(
      "CommunityDragon is unreachable, and set 18 was not written from MetaTFT; nothing written.",
    );
    expect(() => choose({ activeSet: null, storedPatches: new Map(), cdragon: null })).toThrowError(
      "CommunityDragon is unreachable, and no set is stored yet; nothing written.",
    );
    expect(() => choose({ source: "cdragon", cdragon: null })).toThrowError(
      "CommunityDragon is unreachable, and --source cdragon was asked for; nothing written.",
    );
  });

  it("stops when CommunityDragon lists no standard set", () => {
    expect(() => choose({ cdragon: { version: "17.1", sets: [] } })).toThrowError(
      "CommunityDragon 17.1 lists no standard sets; nothing written.",
    );
  });
});

describe("storedStaticSource", () => {
  it("reads the source that wrote a set from the shape of tft_sets.patch", () => {
    expect(storedStaticSource("16.24")).toBe("cdragon");
    expect(storedStaticSource("16.24.1")).toBe("metatft");
    expect(() => storedStaticSource("pbe")).toThrowError('Unrecognized game-data version "pbe" in tft_sets.patch.');
  });
});

describe("switchBackGaps", () => {
  const fromMetatft = {
    champions: [{ api_name: "DA_Ahri19" }, { api_name: "DA_Mel19" }],
    traits: [{ api_name: "DA_KDA19" }, { api_name: "DA_RB19" }],
  };

  it("names every MetaTFT champion and trait CommunityDragon lacks, sorted", () => {
    const fromCdragon = { champions: [{ api_name: "DA_Ahri19" }], traits: [{ api_name: "DA_RB19" }, { api_name: "DA_New19" }] };
    expect(switchBackGaps(fromMetatft, fromCdragon)).toStrictEqual(["DA_KDA19", "DA_Mel19"]);
  });

  it("is empty when CommunityDragon has them all", () => {
    expect(switchBackGaps(fromMetatft, fromMetatft)).toStrictEqual([]);
  });
});

describe("parseStaticSource", () => {
  it("accepts the two sources and nothing else", () => {
    expect(() => parseStaticSource("x")).toThrowError('--source expects cdragon or metatft, got "x".');
    expect(parseStaticSource(undefined)).toBeUndefined();
    expect(parseStaticSource("cdragon")).toBe("cdragon");
    expect(parseStaticSource("metatft")).toBe("metatft");
  });
});

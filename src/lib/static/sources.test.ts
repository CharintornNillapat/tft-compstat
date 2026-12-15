import { describe, expect, it } from "vitest";
import { augmentSource, chooseStaticSource, METATFT_STATIC_SETS, parseStaticSource } from "./sources";

const UP_TO_18 = [3, 7, 13, 14, 15, 16, 17, 18];

const choose = (input: Partial<Parameters<typeof chooseStaticSource>[0]> = {}) =>
  chooseStaticSource({ activeSet: 18, cdragonSets: UP_TO_18, cdragonVersion: "16.24", ...input });

describe("chooseStaticSource", () => {
  it("leaves the daily run on CommunityDragon while the active set is not on the list", () => {
    expect(choose()).toStrictEqual({ source: "cdragon" });
  });

  it("refreshes an active listed set from MetaTFT while CommunityDragon lacks it", () => {
    expect(choose({ activeSet: 19 })).toEqual({
      setId: 19,
      source: "metatft",
      notice: "Refreshing active set 19 from MetaTFT: CommunityDragon 16.24 lists sets up to 18.",
    });
  });

  it("stops the daily run once CommunityDragon lists the active listed set", () => {
    expect(() => choose({ activeSet: 19, cdragonSets: [...UP_TO_18, 19], cdragonVersion: "16.25" })).toThrowError(
      /^Set 19 is active and cleared for MetaTFT static data, but CommunityDragon 16\.25 now lists it\./,
    );
  });

  it("stays on CommunityDragon before the first sync", () => {
    expect(choose({ activeSet: null })).toStrictEqual({ source: "cdragon" });
  });

  it("never changes source on an explicit --set", () => {
    expect(choose({ set: 19, cdragonSets: [...UP_TO_18, 19] })).toEqual({ setId: 19, source: "cdragon" });
  });

  it("needs --set with --source metatft", () => {
    expect(() => choose({ source: "metatft" })).toThrowError("--source metatft needs --set <number>.");
  });

  it("refuses MetaTFT for a set that is not on the list", () => {
    expect(() => choose({ source: "metatft", set: 18 })).toThrowError(/^Set 18 is not cleared for MetaTFT static data/);
  });

  it("loads a listed set from MetaTFT whether or not CommunityDragon lists it", () => {
    expect(choose({ source: "metatft", set: 19 })).toEqual({ setId: 19, source: "metatft" });
    expect(choose({ source: "metatft", set: 19, cdragonSets: [...UP_TO_18, 19] })).toEqual({ setId: 19, source: "metatft" });
  });

  it("lists only Set 19", () => {
    expect([...METATFT_STATIC_SETS]).toEqual([19]);
  });
});

describe("parseStaticSource / augmentSource", () => {
  it("accepts the two sources and nothing else", () => {
    expect(() => parseStaticSource("x")).toThrowError('--source expects cdragon or metatft, got "x".');
    expect(parseStaticSource(undefined)).toBeUndefined();
    expect(parseStaticSource("cdragon")).toBe("cdragon");
    expect(parseStaticSource("metatft")).toBe("metatft");
  });

  it("reads augments from MetaTFT only for a listed set", () => {
    expect(augmentSource(19)).toBe("metatft");
    expect(augmentSource(18)).toBe("cdragon");
  });
});

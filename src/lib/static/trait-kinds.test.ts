import { describe, expect, it } from "vitest";
import type { TraitKind } from "./game";
import { contradictedUniques, contradictedUniqueWarning } from "./trait-kinds";

const kinds = new Map<string, TraitKind | null>([
  ["DA_RB19", "unique"],
  ["DA_Solo19", "unique"],
  ["DA_KDA19", "origin"],
  ["DA_Untyped19", null],
]);

describe("contradictedUniques", () => {
  it("returns each unique type that two or more shop champions carry, with the count", () => {
    expect(contradictedUniques(kinds, [["DA_RB19", "DA_KDA19"], ["DA_RB19"], ["DA_Solo19", "DA_KDA19"]])).toStrictEqual(
      new Map([["DA_RB19", 2]]),
    );
  });

  it("counts a champion once per trait and ignores every other kind", () => {
    expect(contradictedUniques(kinds, [["DA_Solo19", "DA_Solo19"], ["DA_KDA19"], ["DA_KDA19"], ["DA_Untyped19"], ["DA_Untyped19"]])).toStrictEqual(
      new Map(),
    );
  });

  it("words the warning as the MetaTFT path always has", () => {
    expect(contradictedUniqueWarning("DA_RB19", 2)).toBe(
      "MetaTFT types DA_RB19 unique, but 2 shop champions carry it; its kind stays null.",
    );
  });
});

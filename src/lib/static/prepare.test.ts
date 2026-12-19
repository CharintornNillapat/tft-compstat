import { describe, expect, it } from "vitest";
import type { StaticSnapshot } from "./cdragon";
import { prepareSnapshot, prepareTarget, type StoredStaticRows } from "./prepare";

// Fixture rows only: set 20 stands for any set newer than the active one.
const snapshot = (setId = 20): StaticSnapshot => ({
  set: { id: setId, mutator: `TFTSet${setId}`, name: `Set ${setId}`, patch: "17.1", is_active: true },
  traits: [{ api_name: `TFT${setId}_Bruiser`, name: "Bruiser", set_id: setId, breakpoints: [] }],
  champions: [{ api_name: `TFT${setId}_Ahri`, name: "Ahri", set_id: setId, cost: 3 }],
  items: [
    { api_name: "TFT_Item_BFSword", name: "B.F. Sword", kind: "component", is_active: true },
    { api_name: `TFT${setId}_Item_New`, name: "New Item", kind: "completed", is_active: true },
  ],
  warnings: [],
});

const stored = (input: Partial<StoredStaticRows> = {}): StoredStaticRows => ({
  champions: new Map([["TFT19_Ahri", 19]]),
  traits: new Map([["TFT19_Bruiser", 19]]),
  items: new Set(["TFT_Item_BFSword"]),
  ...input,
});

describe("prepareTarget", () => {
  it("returns a set newer than the active one", () => {
    expect(prepareTarget({ set: 20, activeSet: 19, allowSetRollover: false })).toBe(20);
  });

  it("refuses a run that could flip or overwrite the active set", () => {
    expect(() => prepareTarget({ set: undefined, activeSet: 19, allowSetRollover: false })).toThrowError(
      "--prepare needs --set <number>.",
    );
    expect(() => prepareTarget({ set: 20, activeSet: 19, allowSetRollover: true })).toThrowError(
      "--prepare never flips the active set; drop --allow-set-rollover.",
    );
    expect(() => prepareTarget({ set: 20, activeSet: null, allowSetRollover: false })).toThrowError(
      "--prepare needs an active set that keeps serving, and no set is active yet.",
    );
    for (const set of [19, 18]) {
      expect(() => prepareTarget({ set, activeSet: 19, allowSetRollover: false })).toThrowError(
        `--prepare is for a set newer than the active set 19; set ${set} is not. pnpm sync:static refreshes the active set.`,
      );
    }
  });
});

describe("prepareSnapshot", () => {
  it("writes the set inactive and inserts only the items not stored yet, inactive", () => {
    const prepared = prepareSnapshot(snapshot(), 20, stored());
    expect(prepared.set).toStrictEqual({ id: 20, mutator: "TFTSet20", name: "Set 20", patch: "17.1", is_active: false });
    expect(prepared.traits).toStrictEqual(snapshot().traits);
    expect(prepared.champions).toStrictEqual(snapshot().champions);
    expect(prepared.newItems).toStrictEqual([
      { api_name: "TFT20_Item_New", name: "New Item", kind: "completed", is_active: false },
    ]);
    expect(prepared.keptItems).toBe(1);
  });

  it("runs again over its own rows", () => {
    const again = stored({
      champions: new Map([["TFT20_Ahri", 20]]),
      traits: new Map([["TFT20_Bruiser", 20]]),
      items: new Set(["TFT_Item_BFSword", "TFT20_Item_New"]),
    });
    const prepared = prepareSnapshot(snapshot(), 20, again);
    expect(prepared.newItems).toStrictEqual([]);
    expect(prepared.keptItems).toBe(2);
  });

  it("refuses game data for another set", () => {
    expect(() => prepareSnapshot(snapshot(19), 20, stored())).toThrowError(
      "The loaded game data is set 19, not set 20; nothing written.",
    );
  });

  it("refuses to move a trait or champion row from another set", () => {
    const clash = stored({ champions: new Map([["TFT20_Ahri", 19]]), traits: new Map([["TFT20_Bruiser", 19]]) });
    expect(() => prepareSnapshot(snapshot(), 20, clash)).toThrowError(
      "Set 20 reuses api names stored for another set (trait TFT20_Bruiser is stored for set 19; champion TFT20_Ahri is stored for set 19); nothing written.",
    );
  });
});

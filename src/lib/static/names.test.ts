import { describe, expect, it } from "vitest";
import { activeSetNames, nameBook, type StaticNameRows } from "./names";

const rows: StaticNameRows = {
  champions: [
    { api_name: "DA_18_Ahri", name: "Ahri", cost: 3, icon_url: "ahri-18.png", set_id: 18 },
    { api_name: "DA_Ahri19", name: "Ahri", cost: 2, icon_url: "ahri-19.png", set_id: 19 },
  ],
  traits: [
    { api_name: "DA_18_Elderwood", name: "Elderwood", icon_url: "elderwood.png", set_id: 18 },
    { api_name: "DA_Arcanist19", name: "Arcanist", icon_url: "arcanist.png", set_id: 19 },
  ],
  items: [
    { api_name: "DA_18_Radiant", name: "Old Radiant", icon_url: "old.png", is_active: false },
    { api_name: "DA_DragonsClaw", name: "Dragon's Claw", icon_url: "claw.png", is_active: true },
  ],
};

describe("nameBook", () => {
  it("keeps every set, so an older match still resolves", () => {
    const book = nameBook(rows);
    expect(Object.keys(book.champions)).toEqual(["DA_18_Ahri", "DA_Ahri19"]);
    expect(Object.keys(book.traits)).toEqual(["DA_18_Elderwood", "DA_Arcanist19"]);
    expect(Object.keys(book.items)).toEqual(["DA_18_Radiant", "DA_DragonsClaw"]);
    expect(book.champions.DA_Ahri19).toEqual({ name: "Ahri", cost: 2, iconUrl: "ahri-19.png" });
  });
});

describe("activeSetNames", () => {
  it("keeps only the active set's champions and traits and the active items", () => {
    const book = activeSetNames(rows, 19);
    expect(Object.keys(book.champions)).toEqual(["DA_Ahri19"]);
    expect(Object.keys(book.traits)).toEqual(["DA_Arcanist19"]);
    expect(Object.keys(book.items)).toEqual(["DA_DragonsClaw"]);
  });

  it("is empty when no set is active, instead of falling back to every set", () => {
    expect(activeSetNames(rows, null)).toEqual({ champions: {}, traits: {}, items: {} });
  });
});

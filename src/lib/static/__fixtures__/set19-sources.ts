// Trimmed from MetaTFT TFTSet19_latest_en_us.json, Riot Data Dragon 16.24.1 and
// TFT Academy better_* (set 19), all read on 2026-12-15. Ability texts are shortened.
const effects = (pairs: [number, number][]) => pairs.map(([minUnits, style]) => ({ minUnits, style }));

export const LOOKUP_19 = {
  _metadata: {
    set: "TFTSet19",
    setName: "Set 19",
    patch: "pbe",
    release: "rls-19.1.0.6056524.Set19.Shipping.pbe",
    generated: "2026-12-01T09:41:07.660Z",
  },
  units: [
    { apiName: "DA_19_Ahri", name: "Ahri", cost: 4, shopUnit: true, codeValue: 1001, traitApiNames: ["DA_KDA19", "DA_Choreographer19"], ability: { name: "Burn it Down", desc: "Launch all fox-fires at the target." } },
    { apiName: "DA_Elise19", name: "Elise", cost: 1, shopUnit: true, codeValue: 1021, traitApiNames: ["DA_IonicSpark19", "DA_Frontman19"], ability: { name: "Cocoon", desc: "Transform into Spider Form." } },
    { apiName: "TFT19_Elise", name: "Elise", cost: 1, shopUnit: false, codeValue: 1021, traitApiNames: ["DA_IonicSpark19", "DA_Frontman19"] },
    { apiName: "TFT19_Bongos", name: "Bongos", cost: 0, shopUnit: false, traitApiNames: [] },
  ],
  traits: [
    { apiName: "DA_KDA19", name: "K/DA", type: null, effects: effects([[3, 1], [5, 3], [7, 3], [10, 3], [13, 3], [15, 4], [21, 5]]) },
    { apiName: "DA_Choreographer19", name: "Choreographer", type: "class", effects: effects([[2, 1], [3, 3], [4, 3], [5, 4]]) },
    { apiName: "DA_IonicSpark19", name: "Ionic Spark", type: "origin", effects: effects([[3, 1], [5, 3], [7, 4], [10, 5]]) },
    { apiName: "DA_Frontman19", name: "Frontman", type: "class", effects: effects([[2, 1], [4, 3], [6, 4]]) },
    { apiName: "DA_Heartsteel19", name: "Heartsteel", type: null, effects: effects([[1, 1], [3, 3], [5, 3], [7, 4], [7, 5]]) },
    { apiName: "DA_TrueDamage19", name: "True Damage", type: null, effects: effects([[3, 1], [3, 1], [5, 4], [5, 5], [5, 4], [5, 5]]) },
    { apiName: "DA_OceanSong19", name: "Beach Pop", type: null, effects: effects([[0, 1]]) },
  ],
  items: [
    { apiName: "DA_Component_BFSword", name: "B.F. Sword", composition: [], associatedTraits: [], tags: ["Component", "Item.Equippable.Item.Component"] },
    { apiName: "DA_Deathblade", name: "Deathblade", composition: ["DA_Component_BFSword", "DA_Component_BFSword"], associatedTraits: [], tags: ["Item.Equippable.Item.Craftable", "Item.Equippable.Category.Attack"] },
    { apiName: "DA_KDA19_Emblem", name: "K/DA Emblem", composition: ["DA_Component_Spatula", "DA_Component_NeedlesslyLargeRod"], associatedTraits: ["DA_KDA19"], tags: ["Emblem", "Item.Equippable.Item.Craftable", "Item.Equippable.Item.Emblem", "Item.Equippable.Item.Set19.KDAEmblem"] },
    { apiName: "DA_DeathbladeRadiant", name: "Radiant Deathblade", composition: [], associatedTraits: [], tags: ["Radiant", "Item.Equippable.Item.Radiant", "Item.Equippable.Category.Attack"] },
    { apiName: "DA_RadiantLuckyItemChest", name: "Radiant Lucky Item Chest", composition: [], associatedTraits: [], tags: ["Radiant", "Item.Equippable.Consumable.Radiant"] },
    { apiName: "DA_Artifact_SnipersFocus", name: "Sniper's Focus", composition: [], associatedTraits: [], tags: ["Artifact", "Item.Equippable.Item.Artifact"] },
    { apiName: "DA_ChaliceOfPower", name: "Chalice of Power", composition: [], associatedTraits: [], tags: ["Item.Equippable.Item.Support", "Item.Equippable.CantReforge"] },
  ],
  augments: [
    { apiName: "DA_AdvancedLoan", name: "Advanced Loan", rarity: "Gold" },
    { apiName: "DA_LoadedDice", name: "Loaded Dice", rarity: "Silver" },
  ],
};

const dd = (group: string, entries: [string, string][], key: "full" | "icon" = "full") => ({
  type: group,
  version: "16.24.1",
  data: Object.fromEntries(entries.map(([id, file]) => [id, { id, image: { [key]: file, group } }])),
});

export const DDRAGON_16_24_1 = {
  version: "16.24.1",
  champions: dd("tft-champion", [["DA_19_Ahri", "DA_19_Ahri.png"], ["DA_Elise19", "DA_Elise19.png"]], "icon"),
  traits: dd("tft-trait", ["DA_KDA19", "DA_Choreographer19", "DA_IonicSpark19", "DA_Frontman19", "DA_Heartsteel19", "DA_TrueDamage19", "DA_OceanSong19"].map((id) => [id, `${id}.png`] as [string, string])),
  // DA_Artifact_SnipersFocus has no Data Dragon entry, as on 2026-12-15.
  items: dd("tft-item", ["DA_Component_BFSword", "DA_Deathblade", "DA_KDA19_Emblem", "DA_DeathbladeRadiant", "DA_RadiantLuckyItemChest", "DA_ChaliceOfPower"].map((id) => [id, `${id}.png`] as [string, string])),
  // DA_LoadedDice has no Data Dragon entry, as on 2026-12-15.
  augments: dd("tft-augment", [["DA_AdvancedLoan", "DA_AdvancedLoan.png"]]),
};

const page = (items: unknown[]) => ({ page: 1, perPage: 500, totalItems: items.length, totalPages: 1, items });

export const ACADEMY_19 = {
  champions: page([
    { apiName: "DA_19_Ahri", name: "Ahri", cost: 4, hexIndex: "3E9", traitContributions: { DA_Choreographer19: 1, DA_KDA19: 1 } },
    { apiName: "DA_Elise19", name: "Elise", cost: 1, hexIndex: "3FD", traitContributions: { DA_Frontman19: 1, DA_IonicSpark19: 1 } },
    { apiName: "DA_Sona19", name: "Sona", cost: 7, hexIndex: "42C", traitContributions: { DA_Collab19: 1, DA_Sona19_UniqueTrait: 1 } },
  ]),
  traits: page([
    { apiName: "DA_KDA19", name: "K/DA", type: "origin", breakpoints: [3, 5, 7, 10, 13, 15, 21], colors: [1, 3, 3, 3, 3, 5, 6] },
    { apiName: "DA_Choreographer19", name: "Choreographer", type: "class", breakpoints: [2, 3, 4, 5], colors: [1, 3, 3, 5] },
    { apiName: "DA_IonicSpark19", name: "Ionic Spark", type: "origin", breakpoints: [3, 5, 7, 10], colors: [1, 3, 5, 6] },
    { apiName: "DA_Frontman19", name: "Frontman", type: "class", breakpoints: [2, 4, 6], colors: [1, 3, 5] },
    { apiName: "DA_Heartsteel19", name: "Heartsteel", type: "origin", breakpoints: [1, 3, 5, 7, 7], colors: [1, 3, 3, 5, 6] },
    { apiName: "DA_TrueDamage19", name: "True Damage", type: "origin", breakpoints: [3, 5, 5, 3, 5, 5], colors: [1, 5, 6, 1, 5, 6] },
    { apiName: "DA_OceanSong19", name: "Beach Pop", type: "origin", breakpoints: [0], colors: [1] },
  ]),
  items: page([
    { apiName: "DA_Component_BFSword", name: "B.F. Sword", type: "components", trait: "", composition: [] },
    { apiName: "DA_Deathblade", name: "Deathblade", type: "craftables", trait: "", composition: ["DA_Component_BFSword", "DA_Component_BFSword"] },
    { apiName: "DA_KDA19_Emblem", name: "K/DA Emblem", type: "emblems", trait: "DA_KDA19", composition: ["DA_Component_Spatula", "DA_Component_NeedlesslyLargeRod"] },
    { apiName: "DA_DeathbladeRadiant", name: "Radiant Deathblade", type: "radiants", trait: "", composition: [] },
    { apiName: "DA_RadiantLuckyItemChest", name: "Radiant Lucky Item Chest", type: "others", trait: "", composition: [] },
    { apiName: "DA_ChaliceOfPower", name: "Chalice of Power", type: "supports", trait: "", composition: [] },
    { apiName: "DA_Consumable_GoldenItemRemover", name: "Golden Item Remover", type: "others", trait: "", composition: [] },
  ]),
};

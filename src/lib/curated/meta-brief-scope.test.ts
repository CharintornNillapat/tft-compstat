import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NameBook } from "@/lib/static/names";

const { getStaticNames, readActiveCuratedFile } = vi.hoisted(() => ({
  getStaticNames: vi.fn(),
  readActiveCuratedFile: vi.fn(),
}));
vi.mock("next/cache", () => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("@/lib/static/lookup", () => ({ getStaticNames }));
vi.mock("./curated-files", () => ({ readActiveCuratedFile }));

const { getMetaBrief } = await import("./meta-brief");

// The full book lists the retired set first, the way the tables return it.
const everySet: NameBook = {
  champions: {
    DA_18_Ahri: { name: "Ahri", cost: 3, iconUrl: "ahri-18.png" },
    DA_Ahri19: { name: "Ahri", cost: 2, iconUrl: "ahri-19.png" },
  },
  traits: {
    DA_18_Elderwood: { name: "Elderwood", iconUrl: "elderwood.png" },
    DA_Arcanist19: { name: "Arcanist", iconUrl: "arcanist.png" },
  },
  items: {},
};
const activeSet: NameBook = {
  champions: { DA_Ahri19: { name: "Ahri", cost: 2, iconUrl: "ahri-19.png" } },
  traits: { DA_Arcanist19: { name: "Arcanist", iconUrl: "arcanist.png" } },
  items: {},
};

const BRIEF = `patch: "19.2"
buffs:
  - text: Ahri mana cost down
    champion: Ahri
  - Elderwood bonus up
nerfs: []
adjustments: []
`;

beforeEach(() => {
  getStaticNames.mockResolvedValue({
    activeSet: { id: 19, name: "Set 19" },
    names: everySet,
    activeNames: activeSet,
  });
  readActiveCuratedFile.mockResolvedValue({ file: "data/curated/19/meta-notes.yaml", text: BRIEF });
});

describe("getMetaBrief name scope", () => {
  it("resolves a display-name tag to the active set's champion", async () => {
    const brief = await getMetaBrief();
    expect(brief?.buffs[0]?.entity).toEqual({ kind: "champion", name: "Ahri", cost: 2, iconUrl: "ahri-19.png" });
  });

  it("gives no icon to a line that names only a retired set's trait", async () => {
    const brief = await getMetaBrief();
    expect(brief?.buffs[1]).toEqual({ text: "Elderwood bonus up" });
  });
});

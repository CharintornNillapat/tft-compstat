import { beforeEach, describe, expect, it, vi } from "vitest";

type Call = [method: string, ...args: unknown[]];

const { calls, rows, from } = vi.hoisted(() => {
  const calls: Call[] = [];
  const rows: { value: unknown[] } = { value: [] };
  // A thenable stand-in for the supabase-js query builder: records every call and
  // resolves to the canned rows, so a test can assert which filters were applied.
  const builder: Record<string, unknown> = {};
  for (const method of ["select", "eq", "in", "order", "range"]) {
    builder[method] = (...args: unknown[]) => {
      calls.push([method, ...args]);
      return builder;
    };
  }
  builder.then = (resolve: (result: { data: unknown[]; error: null }) => unknown) =>
    resolve({ data: rows.value, error: null });
  const from = vi.fn((table: string) => {
    calls.push(["from", table]);
    return builder;
  });
  return { calls, rows, from };
});
vi.mock("next/cache", () => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ getCachedSupabase: () => ({ from }) }));

const { getComp, getComps, getCompSlugs } = await import("./queries");

const ACTIVE_SET_FILTER: Call = ["eq", "set.is_active", true];

beforeEach(() => {
  calls.length = 0;
  rows.value = [];
});

describe("getCompSlugs", () => {
  it("prerenders only the active set's comps", async () => {
    rows.value = [{ slug: "dr-mundo-arcanist" }];
    await expect(getCompSlugs()).resolves.toEqual(["dr-mundo-arcanist"]);
    expect(calls).toContainEqual(["eq", "is_published", true]);
    expect(calls).toContainEqual(ACTIVE_SET_FILTER);
  });
});

describe("getComp", () => {
  it("looks a slug up in the active set only, so a retired set's comp is not found", async () => {
    await expect(getComp("vanguard-ahri")).resolves.toBeNull();
    expect(calls).toContainEqual(["eq", "slug", "vanguard-ahri"]);
    expect(calls).toContainEqual(ACTIVE_SET_FILTER);
  });
});

describe("getComps", () => {
  it("still lists only the active set's comps", async () => {
    await expect(getComps()).resolves.toEqual({ setName: null, comps: [], traitDetails: {} });
    expect(calls).toContainEqual(ACTIVE_SET_FILTER);
  });
});

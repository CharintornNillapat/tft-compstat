import { describe, expect, it } from "vitest";
import {
  getActiveSetNumber,
  planAccountReplacement,
  planSetPurge,
  purgeOtherSets,
  replaceAccount,
} from "./housekeeping";

type Row = Record<string, unknown>;
type Value = string | number | boolean;

/**
 * An in-memory stand-in for the supabase-js builder. It applies eq, neq and in
 * filters, range, maybeSingle and delete to real rows and logs every delete, so the
 * tests check both what is left and the order it went in.
 */
function makeStore(initial: Record<string, Row[]>) {
  const tables: Record<string, Row[]> = Object.fromEntries(
    Object.entries(initial).map(([name, rows]) => [name, rows.map((row) => ({ ...row }))]),
  );
  const deletes: string[] = [];

  const from = (table: string) => {
    const tests: ((row: Row) => boolean)[] = [];
    const labels: string[] = [];
    let action: "select" | "delete" = "select";
    let single = false;
    let span: [number, number] | undefined;

    const filter = (label: string, test: (row: Row) => boolean) => {
      labels.push(label);
      tests.push(test);
      return builder;
    };
    const run = (): unknown => {
      const rows = tables[table] ?? [];
      const hits = rows.filter((row) => tests.every((test) => test(row)));
      if (action === "delete") {
        tables[table] = rows.filter((row) => !hits.includes(row));
        deletes.push(`${table} ${labels.join(" ")}`);
        return null;
      }
      if (single) return hits[0] ?? null;
      return span ? hits.slice(span[0], span[1] + 1) : hits;
    };
    const builder: Record<string, unknown> = {
      select: () => builder,
      order: () => builder,
      eq: (column: string, value: Value) => filter(`${column}=${String(value)}`, (row) => row[column] === value),
      neq: (column: string, value: Value) => filter(`${column}!=${String(value)}`, (row) => row[column] !== value),
      in: (column: string, values: string[]) =>
        filter(`${column} in [${values.join(",")}]`, (row) => values.includes(row[column] as string)),
      range: (start: number, end: number) => {
        span = [start, end];
        return builder;
      },
      maybeSingle: () => {
        single = true;
        return builder;
      },
      delete: () => {
        action = "delete";
        return builder;
      },
      then: (resolve: (value: { data: unknown; error: null }) => unknown) =>
        Promise.resolve(resolve({ data: run(), error: null })),
    };
    return builder;
  };

  return { db: { from } as never, tables, deletes };
}

const OLD = "PUUID_OLD";
const NEW = "PUUID_NEW";

const seeded = () =>
  makeStore({
    tft_sets: [
      { id: 18, is_active: false },
      { id: 19, is_active: true },
    ],
    riot_accounts: [{ puuid: OLD, game_name: "Player", tag_line: "TAG" }],
    sync_state: [{ puuid: OLD }],
    rank_snapshots: [{ id: 1, puuid: OLD }],
    matches: [
      { match_id: "M1", set_number: 18 },
      { match_id: "M2", set_number: 19 },
      { match_id: "M3", set_number: 19 },
    ],
    player_matches: [
      { match_id: "M1", puuid: OLD, set_number: 18 },
      { match_id: "M2", puuid: OLD, set_number: 19 },
    ],
  });

describe("getActiveSetNumber", () => {
  it("returns the id of the active tft_sets row", async () => {
    await expect(getActiveSetNumber(seeded().db)).resolves.toBe(19);
  });

  it("throws when no set is active instead of guessing one", async () => {
    const { db } = makeStore({ tft_sets: [{ id: 18, is_active: false }] });
    await expect(getActiveSetNumber(db)).rejects.toThrow(
      "No active set in tft_sets (is_active = true). Run `pnpm sync:static` first.",
    );
  });
});

describe("replacing the tracked account", () => {
  it("plans the stored account's rows and every match no account keeps, without writing", async () => {
    const { db, deletes } = seeded();
    const plan = await planAccountReplacement(db, NEW);
    expect(plan).toEqual({
      newPuuid: NEW,
      stale: [{ puuid: OLD, riotId: "Player#TAG", playerMatches: 2, rankSnapshots: 1, syncState: 1 }],
      orphanMatchIds: ["M1", "M2", "M3"],
    });
    expect(deletes).toEqual([]);
  });

  it("finds nothing stale when the stored puuid is the resolved one", async () => {
    const plan = await planAccountReplacement(seeded().db, OLD);
    expect(plan.stale).toEqual([]);
  });

  it("keeps a match another stored account still references", async () => {
    const store = seeded();
    store.tables.riot_accounts!.push({ puuid: NEW, game_name: "Player", tag_line: "TAG" });
    store.tables.player_matches!.push({ match_id: "M2", puuid: NEW, set_number: 19 });
    const plan = await planAccountReplacement(store.db, NEW);
    expect(plan.orphanMatchIds).toEqual(["M1", "M3"]);
  });

  it("deletes children first, then the orphaned matches, then the account", async () => {
    const { db, tables, deletes } = seeded();
    await replaceAccount(db, await planAccountReplacement(db, NEW));
    expect(deletes).toEqual([
      "sync_state puuid in [PUUID_OLD]",
      "rank_snapshots puuid in [PUUID_OLD]",
      "player_matches puuid in [PUUID_OLD]",
      "matches match_id in [M1,M2,M3]",
      "riot_accounts puuid in [PUUID_OLD]",
    ]);
    for (const table of ["riot_accounts", "sync_state", "rank_snapshots", "player_matches", "matches"]) {
      expect(tables[table]).toEqual([]);
    }
    expect(tables.tft_sets).toHaveLength(2);
  });

  it("leaves nothing to do on a second run", async () => {
    const { db } = seeded();
    await replaceAccount(db, await planAccountReplacement(db, NEW));
    await expect(planAccountReplacement(db, NEW)).resolves.toEqual({ newPuuid: NEW, stale: [], orphanMatchIds: [] });
  });

  it("writes nothing when no account is stale", async () => {
    const { db, deletes } = seeded();
    await replaceAccount(db, await planAccountReplacement(db, OLD));
    expect(deletes).toEqual([]);
  });

  it("deletes orphaned matches in batches of 100", async () => {
    const matches = Array.from({ length: 250 }, (_, i) => ({ match_id: `M${String(i).padStart(3, "0")}`, set_number: 19 }));
    const { db, tables, deletes } = makeStore({
      riot_accounts: [{ puuid: OLD, game_name: "Player", tag_line: "TAG" }],
      matches,
    });
    await replaceAccount(db, await planAccountReplacement(db, NEW));
    expect(deletes.filter((line) => line.startsWith("matches "))).toHaveLength(3);
    expect(tables.matches).toEqual([]);
  });
});

describe("purging other sets", () => {
  it("counts rows outside the active set without writing", async () => {
    const { db, deletes } = seeded();
    await expect(planSetPurge(db)).resolves.toEqual({ activeSet: 19, playerMatches: 1, matches: 1 });
    expect(deletes).toEqual([]);
  });

  it("deletes player_matches, then matches, of every other set", async () => {
    const { db, tables, deletes } = seeded();
    await purgeOtherSets(db, await planSetPurge(db));
    expect(deletes).toEqual(["player_matches set_number!=19", "matches set_number!=19"]);
    expect(tables.matches!.map((row) => row.match_id)).toEqual(["M2", "M3"]);
    expect(tables.player_matches!.map((row) => row.match_id)).toEqual(["M2"]);
  });

  it("refuses when the active set changed after the plan", async () => {
    const { db, tables, deletes } = seeded();
    const plan = await planSetPurge(db);
    tables.tft_sets = [
      { id: 18, is_active: true },
      { id: 19, is_active: false },
    ];
    await expect(purgeOtherSets(db, plan)).rejects.toThrow(
      "The active set changed from 19 to 18 since the plan. Nothing was deleted.",
    );
    expect(deletes).toEqual([]);
  });

  it("stops before counting when no set is active", async () => {
    const { db } = makeStore({ tft_sets: [], matches: [{ match_id: "M1", set_number: 18 }] });
    await expect(planSetPurge(db)).rejects.toThrow("No active set in tft_sets");
  });
});

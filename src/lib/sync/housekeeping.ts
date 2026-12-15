import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { must, type QueryResult } from "@/lib/supabase/result";
import type { Database } from "@/lib/supabase/types";

/**
 * Player-data housekeeping (architecture §5.3, T038). The sync stores only matches of
 * the active set, read here and never guessed from the data. The two delete paths
 * (a new puuid for the tracked Riot ID, and matches of other sets after a set switch)
 * plan first, so their scripts print what goes before anything is written.
 */

type Db = SupabaseClient<Database>;

/** Rows per PostgREST response; Supabase caps each one at 1000. */
const PAGE_SIZE = 1000;
/** Match ids per `in()` delete, so the request URL stays short. */
const DELETE_BATCH = 100;

async function readAll<T>(
  page: (from: number, to: number) => PromiseLike<QueryResult<T[]>>,
  context: string,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const batch = must(await page(from, from + PAGE_SIZE - 1), context);
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) return rows;
  }
}

/** The id of the one `tft_sets` row with `is_active = true`. No such row is an error. */
export async function getActiveSetNumber(db: Db): Promise<number> {
  const row = must(await db.from("tft_sets").select("id").eq("is_active", true).maybeSingle(), "active set");
  if (!row) throw new Error("No active set in tft_sets (is_active = true). Run `pnpm sync:static` first.");
  return row.id;
}

type StaleAccount = {
  puuid: string;
  riotId: string;
  playerMatches: number;
  rankSnapshots: number;
  syncState: number;
};

type AccountReplacementPlan = {
  newPuuid: string;
  /** Stored accounts whose puuid is not the one Riot resolved now. */
  stale: StaleAccount[];
  /** `matches` rows no account references once the stale accounts' rows are gone. */
  orphanMatchIds: string[];
};

/** Reads only. Compares the stored accounts with the puuid Riot resolved now. */
export async function planAccountReplacement(db: Db, newPuuid: string): Promise<AccountReplacementPlan> {
  const accounts = must(await db.from("riot_accounts").select("puuid,game_name,tag_line"), "riot_accounts");
  const states = must(await db.from("sync_state").select("puuid"), "sync_state");
  const ranks = await readAll(
    (from, to) => db.from("rank_snapshots").select("puuid").order("id").range(from, to),
    "rank_snapshots",
  );
  const players = await readAll(
    (from, to) => db.from("player_matches").select("match_id,puuid").order("match_id").order("puuid").range(from, to),
    "player_matches",
  );
  const matches = await readAll(
    (from, to) => db.from("matches").select("match_id").order("match_id").range(from, to),
    "matches",
  );

  const stale = accounts.filter((row) => row.puuid !== newPuuid);
  const stalePuuids = new Set(stale.map((row) => row.puuid));
  const referenced = new Set(players.filter((row) => !stalePuuids.has(row.puuid)).map((row) => row.match_id));
  const countFor = (rows: { puuid: string }[], puuid: string) => rows.filter((row) => row.puuid === puuid).length;

  return {
    newPuuid,
    stale: stale.map((row) => ({
      puuid: row.puuid,
      riotId: `${row.game_name}#${row.tag_line}`,
      playerMatches: countFor(players, row.puuid),
      rankSnapshots: countFor(ranks, row.puuid),
      syncState: countFor(states, row.puuid),
    })),
    orphanMatchIds: matches.map((row) => row.match_id).filter((id) => !referenced.has(id)),
  };
}

/**
 * Deletes every row of the stale accounts: children first, because none of their
 * foreign keys cascade, then the orphaned matches, then the accounts. Safe to run
 * again after a failure: a new plan picks up whatever is left.
 */
export async function replaceAccount(db: Db, plan: AccountReplacementPlan): Promise<void> {
  const puuids = plan.stale.map((account) => account.puuid);
  if (puuids.length === 0) return;
  must(await db.from("sync_state").delete().in("puuid", puuids), "sync_state");
  must(await db.from("rank_snapshots").delete().in("puuid", puuids), "rank_snapshots");
  must(await db.from("player_matches").delete().in("puuid", puuids), "player_matches");
  for (let i = 0; i < plan.orphanMatchIds.length; i += DELETE_BATCH) {
    must(await db.from("matches").delete().in("match_id", plan.orphanMatchIds.slice(i, i + DELETE_BATCH)), "matches");
  }
  must(await db.from("riot_accounts").delete().in("puuid", puuids), "riot_accounts");
}

type SetPurgePlan = { activeSet: number; playerMatches: number; matches: number };

/** Reads only. Counts stored rows of every set except the active one. */
export async function planSetPurge(db: Db): Promise<SetPurgePlan> {
  const activeSet = await getActiveSetNumber(db);
  const players = await readAll(
    (from, to) =>
      db.from("player_matches").select("match_id").neq("set_number", activeSet).order("match_id").order("puuid").range(from, to),
    "player_matches",
  );
  const matches = await readAll(
    (from, to) => db.from("matches").select("match_id").neq("set_number", activeSet).order("match_id").range(from, to),
    "matches",
  );
  return { activeSet, playerMatches: players.length, matches: matches.length };
}

/** Deletes what the plan counted; refuses if the active set moved since the plan. */
export async function purgeOtherSets(db: Db, plan: SetPurgePlan): Promise<void> {
  const activeSet = await getActiveSetNumber(db);
  if (activeSet !== plan.activeSet) {
    throw new Error(`The active set changed from ${plan.activeSet} to ${activeSet} since the plan. Nothing was deleted.`);
  }
  must(await db.from("player_matches").delete().neq("set_number", activeSet), "player_matches");
  must(await db.from("matches").delete().neq("set_number", activeSet), "matches");
}

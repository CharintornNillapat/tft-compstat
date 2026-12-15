# T038 spec: track the new key's puuid, delete the old account's data, store only active-set matches

Phase 001 (`phase-001-set-19-rollover`). Strict. Pause after spec (stop 2a). Follows T037. Every live step is the owner's and comes after the Set 19 flip (runbook L1).

## 1. Goal

The new permanent Riot key belongs to a different Riot app, and Riot encrypts a puuid per app, so the stored puuid now fails with `Unexpected status 400`. Let the owner swap the tracked account to the new puuid with one guarded command that deletes everything of the old account, make every sync and backfill store only matches of the active set (`tft_sets.is_active`), and give the owner a dry-run purge of other-set matches for this and every later set switch.

### Decisions for the owner at stop 2a

The builder builds every option marked (Recommended) unless the owner picks otherwise at stop 2a; any other pick sends this spec back to Stage 01 for an amendment first.

| # | Decision | A (Recommended) | B |
|---|---|---|---|
| D1 | How `riot:setup` replaces a stored account with another puuid | A real run refuses and writes nothing unless `--replace` is given; the dry run prints the stored Riot ID, its row counts and the matches that would go. Reason: a typo in `RIOT_GAME_NAME` or `RIOT_TAG_LINE` resolves another player's puuid, and without the flag that would silently delete the real history. | Replace automatically whenever the resolved puuid differs from the stored one. One command less, but one env typo deletes the history. |
| D2 | What happens to a fetched match of another set | Not stored and not recorded. It is fetched again on every sync until it leaves the 20-id window (at most 20 extra detail calls per sync, inside the budget of 25; layer 3 still caps a run to one per 2 min). No migration. A sync that runs before L1 skips Set 19 games without a trace, so they are fetched and stored after L1: a wrong order heals itself. | A new table of skipped match ids (migration, pause list, owner `db:push`). Steady state stays at 2 calls, but it adds a production migration, RLS and grants, and a skip recorded before L1 must be keyed by set or Set 19 games would be skipped for good. |
| D3 | How old-set matches are removed after a set switch | A separate owner command `pnpm riot:purge [--dry-run]`, run once after each switch. `rank_snapshots` has no set column and is kept by the purge (the old account's snapshots already go with D1). | `sync:static` runs the purge itself on a rollover. Touches `scripts/sync-static.ts` (pause list), couples static data and player data, and a rollback to the old set would have already deleted its matches. |
| D4 | Which `matches` rows `--replace` deletes | Every `matches` row that no remaining account references once the old account's `player_matches` are gone. That covers the old account's 20 matches and any older orphan (a `matches` row whose `player_matches` upsert failed), which the cache-first check would otherwise never fetch again. | Only `matches` rows the old account's `player_matches` referenced. An older orphan stays and blocks that match for the new puuid forever. |

Decided in this spec, not an owner choice: `getTrackedPuuid` throws when `riot_accounts` holds more than one row instead of picking one at random (zero silent fallbacks), and no migration is added (no `on delete cascade`, no new table).

## 2. Target files

```
src/lib/sync/housekeeping.ts
src/lib/sync/housekeeping.test.ts
src/lib/sync/sync-service.ts
src/lib/sync/sync-service.test.ts
scripts/riot-setup.ts
scripts/riot-backfill.ts
scripts/riot-purge.ts
package.json
README.md
docs/runbooks/set-19-rollover.md
context/architecture.md
AGENTS.md
AGY_LOG.md
```

New files: `src/lib/sync/housekeeping.ts`, `src/lib/sync/housekeeping.test.ts`, `scripts/riot-purge.ts`. No new dependency. No migration. No change to any `src/app/` file.

## 3. Context to read

- `context/architecture.md` §4.4 Personal player data (lines 280 to 346), §5.1 (lines 475 to 489), §5.2 (lines 491 to 503), §5.3 (lines 505 to 531).
- `README.md` "Riot sync operations" (lines 187 to 221), "Rotating the Riot API key (Personal key)" (lines 264 to 310), "Troubleshooting" (lines 379 to 392), "Scripts" (lines 398 to 414).
- `docs/runbooks/set-19-rollover.md` "Live window" and "Rollback" (lines 92 to 145).
- `AGY_LOG.md` Conventions (lines 5 to 24) and the T037 entry (lines 28 to 40).
- `node_modules/next/dist/docs/`: none (no App Router, caching or build change).

## 4. Current behaviour

- `scripts/riot-setup.ts:93` resolves the Riot ID to a puuid with the current key. The dry run exits at `scripts/riot-setup.ts:204-207` before it reads Supabase at all, so it never sees the stored account.
- `scripts/riot-setup.ts:210-222` upserts `riot_accounts` and `sync_state` by the new puuid and never compares it with the stored rows. With a key from a new app the puuid differs, so a real run adds a second `riot_accounts` row next to the old one.
- `src/lib/sync/sync-service.ts:221-224`: `getTrackedPuuid` reads `riot_accounts` with `.limit(1)` and no order, so with two rows any one may be tracked. Callers: `src/app/api/cron/sync/route.ts:26`, `src/lib/sync/actions.ts:12`, `src/app/me/me-header.tsx:53`, `src/lib/stats/queries.ts:99` and `:136`, `scripts/riot-backfill.ts:41`.
- `supabase/migrations/20260911120000_init.sql:140` (`rank_snapshots.puuid`), `:165` (`player_matches.puuid`) and `:186` (`sync_state.puuid`) reference `riot_accounts (puuid)` with no `on delete cascade`, so deleting the account row first fails. Only `player_matches.match_id` cascades from `matches` (`:164`).
- `src/lib/sync/sync-service.ts:82-87`: `missingMatchIds` treats an id as cached when it is in `matches`, not in `player_matches`. `scripts/riot-backfill.ts:57-59` does the same. So a `matches` row left over from the old account makes the new puuid skip that match for good and never get its `player_matches` row.
- `src/lib/sync/derive.ts:113-120`: `derivePlayerMatch` throws `Match ... has no participant ...` when the puuid is absent. The old `matches.raw` (`init.sql:151-161`) holds the old app's puuids, so neither a sync nor `pnpm rederive` can rebuild the new account's rows from it.
- `src/lib/sync/sync-service.ts:169-175` stores every fetched match. `scripts/riot-backfill.ts:69-77` does the same. Neither looks at the set. `src/lib/sync/derive.ts:98` and `:145` write `tft_set_number ?? 0`, so a match with no set number is stored as set 0.
- The active set is read today from `tft_sets` with `.eq("is_active", true).maybeSingle()` in `src/lib/static/lookup.ts:44`. `init.sql:38` has a unique partial index, so at most one row is active. `src/lib/stats/filter.ts:21-26` filters `/me` by that set, never by the highest stored set number.
- `SyncResult` (`src/lib/sync/sync-service.ts:59-63`) carries `newMatches` and `calls`. `scripts/riot-sync.ts:52-53` prints it as JSON, and the cron route returns it as the body (`src/app/api/cron/sync/route.ts:31-34`).
- `README.md:310` tells the owner that `riot:setup` without `--dry-run` is needed only when the Riot ID or platform changes, and that the puuid is unchanged on a key swap. That is false for a key from a new app.
- Player data has no cache tags: no `cacheTag` or `use cache` in `src/lib/sync/`, `src/lib/stats/` or `src/app/me/` (searched in this spec). Deleting player rows needs no revalidation.
- Not verified here: whether `matchSchema` parses a Set 19 match, and Set 19 matches get the patch label `19.?` (`src/lib/sync/patches.ts:27-28`, `:42`) until T034.

## 5. Contracts and invariants

1. **Active set, never guessed.** The set a match may be stored under is the `id` of the one `tft_sets` row with `is_active = true`, read by the new `getActiveSetNumber`. No active row throws `No active set in tft_sets (is_active = true). Run \`pnpm sync:static\` first.` and the sync ends with `status: "error"` (120 s cooldown) and nothing stored. No fallback to the highest set in the data, to the match's set, or to a constant.
2. **Store only the active set.** A fetched match is stored (`matches` and `player_matches`) only when `(dto.info.tft_set_number ?? 0) === activeSet`. Otherwise nothing is written for it and `skippedOtherSet` goes up by one. A match with no set number is never stored as set 0. The active set is read only when at least one id is missing, so the steady state stays at 2 Riot calls and 0 extra reads.
3. **`SyncResult` ok variant** gains `skippedOtherSet: number`. The `rate_limited` and `error` variants do not change, so `src/lib/sync/actions.ts:14-20` keeps compiling unchanged.
4. **One tracked account.** `getTrackedPuuid` reads with `.limit(2)` and throws `riot_accounts holds more than one account. Run \`pnpm riot:setup --replace\`.` on 2 rows. 0 rows still returns `undefined` (cron 503 and the existing empty states).
5. **Account replacement order (`replaceAccount`).** `sync_state`, `rank_snapshots`, `player_matches` of the stale puuids, then orphaned `matches` in batches of 100 ids, then the stale `riot_accounts` rows; the caller then upserts the new `riot_accounts` and `sync_state` rows exactly as today. Delete first, then insert: there is never a moment with two account rows, a failure partway leaves at most zero accounts (cron 503), and the same command finishes the job because the next plan reads what is left.
6. **Plans read, never write.** `planAccountReplacement` and `planSetPurge` only read. Every dry run prints a plan and writes nothing.
7. **Purge.** `purgeOtherSets` deletes `player_matches` then `matches` where `set_number` is not the active set, after reading the active set again; if it changed since the plan it throws `The active set changed from X to Y since the plan. Nothing was deleted.` It never touches `rank_snapshots`, `riot_accounts` or `sync_state`.
8. **No schema change.** No migration, no RLS or grant change; all writes run with the service role (`init.sql:231-241`). `matches` and `sync_state` stay server-only.
9. **Lock.** The scripts bypass `acquire_sync_lock`, as `riot-backfill.ts` already does. Safe here: the old puuid's sync stops at its first call with 400 and writes no match, and the purge deletes only other-set rows while the sync inserts only active-set rows.

### 5.1 New file `src/lib/sync/housekeeping.ts`

```ts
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
```

The types stay unexported (knip reports unused exported types); callers use the inferred return types. If `pnpm typecheck` or `pnpm lint` rejects a line above, the builder may change only typing or formatting, never a query, a filter, an order or a message, and notes the change in the build report.

### 5.2 `src/lib/sync/sync-service.ts`

Add after line 19 (`import { deriveMatch, ... } from "./derive";`):

```ts
import { getActiveSetNumber } from "./housekeeping";
```

Replace line 61:

```ts
  | { status: "ok"; newMatches: number; skippedOtherSet: number; calls: number; nextAllowedAt: string }
```

Replace line 149 (`  let newMatches = 0;`):

```ts
  let newMatches = 0;
  let skippedOtherSet = 0;
```

Replace lines 162 to 175 (from `  try {` through the closing `    }` of the `for` loop):

```ts
  try {
    const ids = await getMatchIds(client, puuid, { count: options.count ?? MATCH_PAGE_SIZE });
    const missing = await missingMatchIds(db, ids);
    // Only the active set is stored (T038). Read only when something is missing, so a
    // steady-state sync stays at 2 calls. No active set is an error, never a guess.
    const activeSet = missing.length > 0 ? await getActiveSetNumber(db) : undefined;
    const lookup = missing.length > 0 ? await loadStaticLookup(db) : undefined;

    // One match at a time, each committed on its own: a 429 partway through keeps
    // everything fetched so far (§5.2 layer 5).
    for (const matchId of missing) {
      const raw = await getMatchRaw(client, matchId);
      const dto = client.parse(raw, matchSchema, `match ${matchId}`);
      // Another set's match, or one with no set number, is neither stored nor
      // relabelled. Nothing records the skip, so it is fetched again on the next
      // sync until it leaves the id window, and a skip before a set switch heals.
      if ((dto.info.tft_set_number ?? 0) !== activeSet) {
        skippedOtherSet++;
        continue;
      }
      must(await db.from("matches").upsert(deriveMatch(dto, raw)), "matches");
      must(await db.from("player_matches").upsert(derivePlayerMatch(dto, puuid, lookup!)), "player_matches");
      newMatches++;
    }
```

Replace line 201:

```ts
    return { status: "ok", newMatches, skippedOtherSet, calls: client.calls, nextAllowedAt };
```

Replace lines 220 to 224 (`getTrackedPuuid` with its comment):

```ts
/**
 * The account the site tracks. Single-user by design (§0): a second row is an error,
 * never a pick, because `riot:setup --replace` is the only way to change accounts.
 */
export async function getTrackedPuuid(db: Db = getSupabaseAdmin()): Promise<string | undefined> {
  const rows = must(await db.from("riot_accounts").select("puuid").limit(2), "riot_accounts");
  if (rows.length > 1) throw new Error("riot_accounts holds more than one account. Run `pnpm riot:setup --replace`.");
  return rows[0]?.puuid;
}
```

### 5.3 `scripts/riot-setup.ts`

Replace lines 4 to 6 of the header comment:

```ts
 *   pnpm riot:setup                  resolve the Riot ID, run the probes, seed the rows
 *   pnpm riot:setup --dry-run        probe and report only; nothing is written
 *   pnpm riot:setup --replace        also replace a stored account that has another puuid
 *   pnpm riot:setup --fixture        also save a real match as a test fixture
```

Add after line 32 (`import { getSupabaseAdmin } from "@/lib/supabase/admin";`):

```ts
import { planAccountReplacement, replaceAccount } from "@/lib/sync/housekeeping";
```

Replace line 79 (`      "dry-run": { type: "boolean", default: false },`):

```ts
      "dry-run": { type: "boolean", default: false },
      /** Delete a stored account with another puuid and track this one (T038). */
      replace: { type: "boolean", default: false },
```

Replace lines 203 to 223 (from `  console.log(\`\nCalls used: ${client.calls}\`);` through `  console.log("✓ Seeded riot_accounts and sync_state.");`):

```ts
  console.log(`\nCalls used: ${client.calls}`);

  // 6. Compare with what is stored. Riot encrypts a puuid per API app, so a key from
  // another app resolves the same Riot ID to a new puuid, and the stored one then
  // fails with 400 (T038). Read in the dry run too, so it shows what would go.
  const db = getSupabaseAdmin();
  const plan = await planAccountReplacement(db, account.puuid);
  for (const stale of plan.stale) {
    console.log(
      `⚠ Stored account ${stale.riotId} (puuid ${stale.puuid.slice(0, 8)}) is not this puuid: ` +
        `${stale.playerMatches} player_matches, ${stale.rankSnapshots} rank_snapshots, ${stale.syncState} sync_state rows.`,
    );
  }
  if (plan.stale.length > 0) {
    console.log(`  ${plan.orphanMatchIds.length} matches rows would have no account left and go too.`);
  }

  if (values["dry-run"]) {
    if (plan.stale.length > 0) console.log("Replacing it needs `pnpm riot:setup --replace`.");
    console.log("Dry run: nothing written.");
    return;
  }
  if (plan.stale.length > 0 && !values.replace) {
    throw new Error(
      "A different account is stored. Re-run with --replace to delete its data and track this puuid. Nothing was written.",
    );
  }

  // 7. Replace the old account, then seed this one and its sync state.
  if (plan.stale.length > 0) {
    await replaceAccount(db, plan);
    console.log(`✓ Deleted the stored account, its rows and ${plan.orphanMatchIds.length} matches rows.`);
  }
  must(
    await db.from("riot_accounts").upsert({
      puuid: account.puuid,
      game_name: account.gameName ?? env.RIOT_GAME_NAME,
      tag_line: account.tagLine ?? env.RIOT_TAG_LINE,
      platform,
      profile_icon_id: summoner.ok ? (summoner.value.profileIconId ?? null) : null,
      summoner_level: summoner.ok ? (summoner.value.summonerLevel ?? null) : null,
    }),
    "riot_accounts",
  );
  must(await db.from("sync_state").upsert({ puuid: account.puuid, status: "idle" }), "sync_state");
  console.log("✓ Seeded riot_accounts and sync_state.");
```

### 5.4 `scripts/riot-backfill.ts`

Add after line 21 (`import { getTrackedPuuid, loadStaticLookup } from "@/lib/sync/sync-service";`):

```ts
import { getActiveSetNumber } from "@/lib/sync/housekeeping";
```

Replace lines 67 to 79 (from `  const lookup = await loadStaticLookup(db);` through the `Stored ...` log line):

```ts
  const lookup = await loadStaticLookup(db);
  const activeSet = await getActiveSetNumber(db);
  let written = 0;
  let skipped = 0;
  for (const matchId of missing) {
    const raw = await getMatchRaw(client, matchId);
    const dto = client.parse(raw, matchSchema, `match ${matchId}`);
    // Only the active set is stored (T038); another set's match is left out, not relabelled.
    if ((dto.info.tft_set_number ?? 0) !== activeSet) {
      skipped++;
      continue;
    }
    // One match per commit, as in the sync, so an interruption keeps what it fetched.
    must(await db.from("matches").upsert(deriveMatch(dto, raw)), "matches");
    must(await db.from("player_matches").upsert(derivePlayerMatch(dto, puuid, lookup)), "player_matches");
    written++;
    if (written % 10 === 0) console.log(`  ${written}/${missing.length}`);
  }

  console.log(`Stored ${written} matches of set ${activeSet} and skipped ${skipped} of other sets in ${client.calls} calls.`);
```

### 5.5 New file `scripts/riot-purge.ts`

```ts
/**
 * Deletes stored matches of every set except the active one (architecture §5.3, T038).
 * The sync already stores only the active set, so this runs once after a set switch.
 *
 *   pnpm riot:purge --dry-run      count what would go; nothing is written
 *   pnpm riot:purge                delete it
 *
 * `rank_snapshots` has no set column, so the LP history stays.
 */
import { parseArgs } from "node:util";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { planSetPurge, purgeOtherSets } from "@/lib/sync/housekeeping";

async function main() {
  const { values } = parseArgs({
    options: {
      "dry-run": { type: "boolean", default: false },
    },
  });

  const db = getSupabaseAdmin();
  const plan = await planSetPurge(db);
  console.log(`Active set: ${plan.activeSet}.`);
  console.log(`Outside it: ${plan.playerMatches} player_matches rows and ${plan.matches} matches rows.`);

  if (plan.playerMatches === 0 && plan.matches === 0) {
    console.log("Nothing to purge.");
    return;
  }
  if (values["dry-run"]) {
    console.log("Dry run: nothing written.");
    return;
  }

  await purgeOtherSets(db, plan);
  console.log(`✓ Deleted ${plan.playerMatches} player_matches rows and ${plan.matches} matches rows outside set ${plan.activeSet}.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
```

### 5.6 `package.json`

Add after line 23 (the `riot:backfill` script):

```json
    "riot:purge": "tsx --conditions=react-server --env-file-if-exists=.env.local scripts/riot-purge.ts",
```

### 5.7 `AGENTS.md`

Replace line 54:

```markdown
- Running any live database or external write command: `pnpm db:push`, `pnpm sync:static` (without `--dry-run`), `pnpm sync:static --allow-set-rollover`, `pnpm seed:curated`, `pnpm sync:meta --seed`, `pnpm sync:bis`, `pnpm sync:openers`, `pnpm riot:setup`, `pnpm riot:sync`, `pnpm riot:backfill`, `pnpm riot:purge`, `pnpm rederive`.
```

### 5.8 `README.md`

Replace lines 206 to 210 (from `pnpm rederive --dry-run` through the `Use \`pnpm rederive\` after ...` paragraph):

````markdown
pnpm rederive --dry-run           # recompute player_matches from matches.raw, 0 Riot calls
pnpm rederive --all               # every row

pnpm riot:purge --dry-run         # count stored matches outside the active set
pnpm riot:purge                   # delete them; run once after the active set changes
```

Use `pnpm rederive` after changing `derive.ts`, `comp-signature.ts` or `patches.ts`: the raw match JSON is cached, so derivation changes never cost API calls.

Every sync and `riot:backfill` store a match only when its set is the active set (`tft_sets.is_active`). A match of another set is fetched, left out, and counted as `skippedOtherSet` in the sync result; it is fetched again on each sync until it leaves the last 20 ids. No active set stops the sync with an error. After the active set changes, run `pnpm riot:purge --dry-run`, then `pnpm riot:purge`, once.
````

Replace line 310:

````markdown
> `pnpm riot:setup` without `--dry-run` is needed when the **Riot ID or platform** changes, and when the new key comes from a **different Riot app** (next step). A new key for the same app keeps the puuid and needs no setup run.

### 4. A key from a new Riot app: replace the stored account

Riot encrypts every puuid per API app. A key from a different app resolves the same Riot ID to a **new puuid**, and the stored one then fails: `pnpm riot:sync` and `/me` report `Unexpected status 400` after 1 call, while `pnpm riot:setup --dry-run` still passes because it resolves the puuid again.

The old account's data cannot be moved over: `matches.raw` holds the old app's puuids, so `pnpm rederive` cannot find the player in it. Delete it and sync again from Riot:

```bash
# 1. Read-only: probes Riot and prints the stored account it would replace, with row counts.
pnpm riot:setup --dry-run

# 2. Deletes the old account's sync_state, rank_snapshots and player_matches, every
#    matches row no account still references, then the old riot_accounts row, and
#    seeds the new puuid. Without --replace it stops and writes nothing.
pnpm riot:setup --replace

# 3. Fills the new account's matches (the last 20, active set only) through the gate.
pnpm riot:sync --force
```

Rank history starts again with the next snapshot: the old snapshots belong to the old puuid and go with it. Step 2 is safe to run again: a failure partway leaves at most no tracked account (the cron answers 503 until then), and the same command finishes the job. Do the key swap on Vercel (steps 1 and 2 above) before step 2 here, or the cron keeps calling Riot with a key of the old app.
````

Replace line 387 (the `Cron returns 503` row):

```markdown
| Cron returns 503 | `riot_accounts` is empty | `pnpm riot:setup` |
| `riot:sync` or `/me` shows `Unexpected status 400` after a key swap | The key is from a different Riot app, so the stored puuid is not valid for it | [Replace the stored account](#4-a-key-from-a-new-riot-app-replace-the-stored-account) |
```

Replace lines 409 to 411 (the `riot:setup`, `riot:sync` and `riot:backfill` rows):

```markdown
| `pnpm riot:setup` | Riot ID → puuid; probe routing; seed `riot_accounts` + `sync_state`. `--replace` swaps in a new puuid and deletes the old account's data |
| `pnpm riot:sync` | One sync locally. `--force` clears any cooldown/lock first (§ [Verify](#3-verify-and-why-there-is-no-downtime)) |
| `pnpm riot:backfill` | Deeper history, active set only |
| `pnpm riot:purge` | Delete stored matches outside the active set |
```

### 5.9 `docs/runbooks/set-19-rollover.md`

Insert after line 120 (step 5 of L2) and before `## Check`:

````markdown

### L3. Track the new key's account and keep only Set 19 matches (owner, T038)

Run this only after L1 has finished (Set 19 is active), after T038 is merged to `main` and its production deployment is ready, and after the new Riot key is in `.env.local` and on Vercel with a redeploy (README "Rotating the Riot API key", steps 1 and 2). Run before L1, the sync would store Set 18 games and skip Set 19 ones; nothing records a skip, so those games would still be fetched after L1, but keep this order.

```powershell
pnpm riot:setup --dry-run
pnpm riot:setup --replace
pnpm riot:sync --force
pnpm riot:purge --dry-run
pnpm riot:purge
```

- `riot:setup --dry-run`: the probes as before, then a line starting `⚠ Stored account` with the old Riot ID and its row counts, a line with the number of matches rows that would go, `Replacing it needs`, and `Dry run: nothing written.` The Lead's read-only check on 2026-12-15 counted 20 player_matches, 1 rank_snapshots and 1 sync_state rows for the old puuid. Stop if the stored Riot ID is not the owner's account.
- `riot:setup --replace`: ends with `✓ Deleted the stored account, its rows and` the matches count, then `✓ Seeded riot_accounts and sync_state.`
- `riot:sync --force`: the printed result has `"status": "ok"`. `newMatches` counts Set 19 games among the last 20 and `skippedOtherSet` counts the rest; either can be 0 to 20.
- `riot:purge --dry-run`: `Active set: 19.` then the counts outside it. Right after the replace both are usually 0 and it prints `Nothing to purge.` Run `pnpm riot:purge` only when the dry run shows rows.
- Check `/me`: no 400 banner, the sync badge reads "synced", and only Set 19 games are listed. The rank history restarts with one snapshot.
````

Insert after line 143 (the rollback bullet that starts `- Set 19 rows stay with`):

```markdown
- After a rollback to Set 18, the sync stores only Set 18 games again. Do not run `pnpm riot:purge` while Set 18 is active: it would delete the stored Set 19 matches.
```

### 5.10 `context/architecture.md`

Replace line 478:

```markdown
| Riot ID → puuid (setup only) | `/riot/account/v1/accounts/by-riot-id/{name}/{tag}` | account region (americas/asia/europe) | 1 per setup run |
```

Replace line 494:

```markdown
| 1. Cache-first | Match details are immutable, so an ID already in `matches` is never refetched. A match of another set than the active one is not stored, so it is fetched again on each sync until it leaves the 20-id window (T038) | Steady state is **2 calls per sync** (ids + league), plus 1 per other-set match still in the window |
```

Replace lines 511 to 514 (from `    missing = ...` through `      tx: upsert matches(raw) + player_matches(derive(dto, puuid))`):

```
    missing = ids − (select match_id from matches where match_id = any(ids))
    active  = id of the one tft_sets row with is_active    # only if missing is non-empty; none → error
    for id in missing (limiter, concurrency 3):
      dto = GET match(id) → Zod-parse subset (passthrough keeps raw)
      if (dto.info.tft_set_number ?? 0) ≠ active: skippedOtherSet++, store nothing   # T038
      tx: upsert matches(raw) + player_matches(derive(dto, puuid))
```

Replace line 529:

```markdown
- `scripts/riot-backfill.ts` runs locally with the same client and limiter and uses `start` offsets for deeper history. It stores only active-set matches too.
```

Insert after line 531 (`A typical sync is ...`):

```markdown

**Account and set housekeeping (T038).** `src/lib/sync/housekeeping.ts` holds the rules. `getActiveSetNumber` reads the one `tft_sets` row with `is_active = true`; the sync and the backfill store a match only when its `tft_set_number` equals it, a missing set number is never stored as set 0, and no active set ends the sync with an error. Riot encrypts a puuid per API app, so a key from a new app gives the same Riot ID a new puuid: `pnpm riot:setup --replace` deletes the old account's `sync_state`, `rank_snapshots` and `player_matches` (none of these foreign keys cascade), every `matches` row no remaining account references, then the old `riot_accounts` row, and seeds the new one; without `--replace` a real run refuses. `getTrackedPuuid` throws on a second `riot_accounts` row instead of picking one. `pnpm riot:purge` deletes stored matches of other sets once after a set switch; `rank_snapshots` has no set column and stays.
```

### 5.11 `AGY_LOG.md`

One new entry at the top of the log (above the T037 entry), in the Conventions template with every field, titled `## Task T038: Re-key the Riot account and keep only active-set matches`, `AGY-Task: T038`, the build date, `Roadmap: none (team task T038, phase-001-set-19-rollover; row in docs/audit/task-ledger.md)`. Changes Delivered names `housekeeping.ts`, the sync and backfill filter, `riot:setup --replace`, `riot:purge`, the `getTrackedPuuid` guard, and the owner's D1 to D4 picks from stop 2a. Gates carries the real numbers. Not done: "no live run of any kind (L3 is the owner's); Set 19 match parsing not verified". Deployed: no. The work commit carries the `AGY-Task: T038` trailer.

## 6. Tests to add

### 6.1 `src/lib/sync/sync-service.test.ts` (extend)

Fake changes, so every existing test keeps passing:

- Replace line 5 with:

```ts
import { AUTH_ERROR_COOLDOWN_S, COOLDOWN_S, getTrackedPuuid, isStale, syncPlayer, type SyncState } from "./sync-service";
```

- In `DbConfig` (lines 18 to 24) add, after `rankLatest`:

```ts
  /** The active tft_sets row; null means no set is active. Defaults to set 18, the fixture's set. */
  activeSet?: { id: number } | null;
  /** riot_accounts rows; defaults to the one tracked account. */
  accounts?: { puuid: string }[];
```

- Replace lines 46 to 47 (the `riot_accounts` case) with:

```ts
      case "riot_accounts":
        return config.accounts ?? [{ puuid: ME }];
      case "tft_sets":
        return config.activeSet === undefined ? { id: 18 } : config.activeSet;
```

- Add to the builder object after `range: () => builder,` (line 65):

```ts
      maybeSingle: () => builder,
```

New tests, appended at the end of the file:

```ts
describe("only the active set is stored (T038)", () => {
  it("stores a match of the active set and reports no skip", async () => {
    const { db, writes } = makeDb({ storedMatchIds: [] });
    const { client } = makeClient([json([MATCH_ID]), json(rawMatch), json(LEAGUE)]);

    const result = await syncPlayer(ME, "manual", { db, client });

    expect(result).toMatchObject({ status: "ok", newMatches: 1, skippedOtherSet: 0, calls: 3 });
    expect(writes.filter((w) => w.table === "matches" && w.op === "upsert")).toHaveLength(1);
  });

  it("fetches but never stores a match of another set", async () => {
    const { db, writes } = makeDb({ storedMatchIds: [], activeSet: { id: 19 } });
    const { client } = makeClient([json([MATCH_ID]), json(rawMatch), json(LEAGUE)]);

    const result = await syncPlayer(ME, "manual", { db, client });

    expect(result).toMatchObject({ status: "ok", newMatches: 0, skippedOtherSet: 1, calls: 3 });
    expect(writes.some((w) => w.table === "matches" || w.table === "player_matches")).toBe(false);
    expect(statusOf(writes)).toBe("ok");
  });

  it("never stores a match with no set number as set 0", async () => {
    const noSet = structuredClone(rawMatch) as { info: Record<string, unknown> };
    delete noSet.info.tft_set_number;
    const { db, writes } = makeDb({ storedMatchIds: [] });
    const { client } = makeClient([json([MATCH_ID]), json(noSet), json(LEAGUE)]);

    const result = await syncPlayer(ME, "manual", { db, client });

    expect(result).toMatchObject({ status: "ok", newMatches: 0, skippedOtherSet: 1 });
    expect(writes.some((w) => w.table === "matches" || w.table === "player_matches")).toBe(false);
  });

  it("stops with an error and stores nothing when no set is active", async () => {
    const { db, writes } = makeDb({ storedMatchIds: [], activeSet: null });
    const { client, seen } = makeClient([json([MATCH_ID])]);

    const result = await syncPlayer(ME, "manual", { db, client });

    expect(result).toMatchObject({
      status: "error",
      message: "No active set in tft_sets (is_active = true). Run `pnpm sync:static` first.",
      newMatches: 0,
      calls: 1,
    });
    expect(seen).toHaveLength(1); // the ids only; no match detail is fetched
    expect(writes.some((w) => w.table === "matches" || w.table === "player_matches")).toBe(false);
    expect(statusOf(writes)).toBe("error");
  });

  it("does not need the active set when nothing is missing", async () => {
    const { db } = makeDb({ storedMatchIds: [MATCH_ID], activeSet: null });
    const { client } = makeClient([json([MATCH_ID]), json(LEAGUE)]);

    const result = await syncPlayer(ME, "manual", { db, client });

    expect(result).toMatchObject({ status: "ok", newMatches: 0, skippedOtherSet: 0, calls: 2 });
  });
});

describe("getTrackedPuuid", () => {
  it("returns the one tracked account", async () => {
    const { db } = makeDb();
    await expect(getTrackedPuuid(db)).resolves.toBe(ME);
  });

  it("refuses to pick one of two stored accounts", async () => {
    const { db } = makeDb({ accounts: [{ puuid: "PUUID_A" }, { puuid: "PUUID_B" }] });
    await expect(getTrackedPuuid(db)).rejects.toThrow(
      "riot_accounts holds more than one account. Run `pnpm riot:setup --replace`.",
    );
  });
});
```

Failure on unchanged code (with the fake changes applied):

| Test | Fails today because |
|---|---|
| stores a match of the active set and reports no skip | `skippedOtherSet` is missing from the result (`undefined`, expected `0`). |
| fetches but never stores a match of another set | the match is stored: `newMatches` is 1 and a `matches` upsert is written (`sync-service.ts:172-174`). |
| never stores a match with no set number as set 0 | it is stored as set 0 (`derive.ts:98`): `newMatches` is 1. |
| stops with an error and stores nothing when no set is active | the code never reads `tft_sets` and fetches the match detail; the queued client has no second response, so the error message is the fake client's `unexpected request to ...`, `seen` has 2 entries. |
| does not need the active set when nothing is missing | `skippedOtherSet` is missing from the result. |
| returns the one tracked account | passes today; guards the 1-row path of the new `limit(2)` read. |
| refuses to pick one of two stored accounts | resolves to `"PUUID_A"` instead of rejecting (`sync-service.ts:221-224`). |

### 6.2 New `src/lib/sync/housekeeping.test.ts`

```ts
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
```

Fails today: every test, because `./housekeeping` does not exist and Vitest reports `Failed to resolve import "./housekeeping"` for the file. If lint rejects a line of the fake (for example the non-null assertions, which `scripts/riot-setup.ts:180` and `src/lib/sync/sync-service.ts:173` already use), the builder may change only its typing, never an assertion.

The scripts (`riot-setup.ts`, `riot-backfill.ts`, `riot-purge.ts`) get no test of their own: their logic is the tested `housekeeping.ts`, they run against live Supabase and Riot, and the owner's dry runs in L3 check the wiring.

## 7. Gates

1. Red run before any code change (tests and fake changes only): `pnpm vitest run src/lib/sync/housekeeping.test.ts src/lib/sync/sync-service.test.ts`. Expect the housekeeping import failure and the 6 failing sync-service tests in §6.1; all 18 older sync-service tests still pass with the fake changes, and the new "returns the one tracked account" passes.
2. Pass run, same command: all pass.
3. `pnpm check`. Expect typecheck, lint and knip to pass, and only the 3 known `src/lib/curated/patch-consistency.test.ts` failures (T034), so it exits 1 for that reason only. Any other failure blocks.
4. `pnpm build`.
5. Zero em dashes in the lines this task adds to `README.md`, `docs/runbooks/set-19-rollover.md`, `context/architecture.md`, `AGENTS.md` and `AGY_LOG.md`.
6. No script run of any kind: not `pnpm riot:setup` (also not `--dry-run`, it now reads live Supabase), `pnpm riot:sync`, `pnpm riot:backfill`, `pnpm riot:purge` (also not `--dry-run`) or `pnpm rederive`. All are the owner's in L3.

## 8. Production touch points

All by the owner, in this order:

1. **Key on Vercel.** Put the new key in Vercel `RIOT_API_KEY` (Production, Preview, Development) and redeploy, per README "Rotating the Riot API key" steps 1 and 2. Not a code step; any time before step 4.
2. **Merge.** The phase merge to `main` deploys the new sync to production (cron, refresh button, stale-on-read). Until step 4 the cron still syncs the old puuid and gets 400, as today. No migration and no `pnpm db:push`.
3. **L1 first.** The Set 19 flip (runbook L1). The DB active set is 18 until then.
4. **Runbook L3, after L1 and after the merged deploy is ready:** `pnpm riot:setup --dry-run` (reads Riot and live Supabase), `pnpm riot:setup --replace` (deletes the old account's live rows and its matches, seeds the new puuid), `pnpm riot:sync --force` (writes new matches), `pnpm riot:purge --dry-run`, then `pnpm riot:purge` only if the dry run shows rows.
5. **Every later set switch:** `pnpm riot:purge --dry-run` then `pnpm riot:purge`, once, after the flip. Never while an older set is active again after a rollback.

No GitHub Actions or secrets change, no Issue #1 action.

## 9. Out of scope

- `supabase/migrations/`: no cascade change, no skip table, no SQL function (D2 B and an atomic SQL replace are not built).
- `src/app/api/cron/sync/route.ts`, `src/lib/sync/actions.ts`, `src/app/me/`, `src/lib/stats/`, `src/components/refresh-button.tsx`: no change; the new `skippedOtherSet` field just flows through the cron JSON and `riot:sync`.
- `scripts/riot-sync.ts`, `scripts/rederive.ts`, `scripts/sync-static.ts` (no automatic purge, D3 B).
- `src/lib/sync/derive.ts` (`?? 0` stays; the sync now skips such matches before deriving) and `src/lib/sync/patches.ts` (Set 19 patch label is T034).
- `src/lib/riot/` (schemas, client, endpoints) and the test fixture `src/lib/sync/__fixtures__/match.json` (no `--fixture` run).
- Purging `rank_snapshots` by set.
- `context/roadmap.md`, `workflow/` files (the Lead may add `pnpm riot:purge` to the live-write lists in `workflow/orchestrator/` separately), `.github/workflows/`, `vercel.json`.
- The Backlog rows in `docs/audit/task-ledger.md` (set rollover, stale comps, patch label mismatch) stay as they are; only the T038 row is added.

## 10. Checks

- **Rows re-checked:** none. No Backlog row is fixed by T038. The Lead's diagnosis was re-checked against code: the 400 source (`riot-sync.ts` and `/me` use `getTrackedPuuid`, `sync-service.ts:221-224`), the second-row risk (`riot-setup.ts:210-222`), the missing cascades (`init.sql:140`, `:165`, `:186`) and the `limit(1)` without order. The live row counts (20, 1, 1) were not re-checked (no live read in Stage 01).
- **Citations opened:** `scripts/riot-setup.ts` (whole file), `scripts/riot-backfill.ts` (whole file), `scripts/riot-sync.ts:45-57`, `scripts/lib/db.ts`, `src/lib/sync/sync-service.ts` (whole file), `src/lib/sync/sync-service.test.ts` (whole file), `src/lib/sync/actions.ts`, `src/lib/sync/derive.ts:56-145`, `src/lib/sync/patches.ts:5-42`, `src/lib/sync/__fixtures__/match.json:1441`, `src/lib/supabase/result.ts`, `src/lib/static/lookup.ts:30-59`, `src/lib/stats/filter.ts`, `src/lib/stats/queries.ts:98-137`, `src/app/me/me-header.tsx:52-55`, `src/app/api/cron/sync/route.ts`, `supabase/migrations/20260911120000_init.sql:31-38,128-195,231-265`, `package.json:14-24`, `knip.json`, `vitest.config.mts`, `README.md:185-434`, `docs/runbooks/set-19-rollover.md` (whole file), `context/architecture.md:280-369,473-538`, `AGENTS.md:20-69`, `AGY_LOG.md:1-40`, `workflow/stages/01_spec/CONTEXT.md`.
- **Pause-list hit:** `scripts/riot-setup.ts`, `scripts/riot-backfill.ts`, `scripts/riot-purge.ts` (new; `scripts/riot-*.ts`), `AGENTS.md`. Nothing under `supabase/migrations/`, `src/lib/supabase/`, `src/app/api/`, `src/lib/env.ts` or `src/lib/cache-tags.ts`.

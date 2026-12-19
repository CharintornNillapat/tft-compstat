# T045 spec: patch labels and set name as data, so a new patch or set needs no code edit

- Phase: 009 `phase-009-patch-as-data` (cut from `main` at `fe23a5d`)
- Reviewer: TFT Strict Reviewer. Pause at stop 2a for the owner's Go: pause-list hits (`scripts/sync-meta.ts`, `scripts/sync-static.ts`, `scripts/lib/meta-feed.ts`) and Production touch points are not `none`.
- Owner order (seq 623, 2026-12-18): "phase 9: patch-as-data", task T045. This is T045 of the T044 split (T044 spec section 9, D6 A).
- Buildable as one task (D6). No workflow change: `.github/workflows/sync-meta.yml` already commits everything under `data/curated/`.

## 1. Goal

After T045 a new patch or a new set name needs no code edit:

1. The patch release table moves from code (`PATCH_RELEASES` in `src/lib/sync/patches.ts`) to the data file `data/curated/patch-releases.json`, imported at build time and checked at import (a bad row fails the build and every import, never a silent mislabel).
2. When the MetaTFT feed reports a patch the file lacks, `pnpm sync:meta` adds the row itself, dated from MetaTFT's daily game counts (`unit_detail`), with `"source":"metatft"`. The daily workflow commits it with the rest of `data/curated/`. When the counts cannot pin the date, the run stops and prints the exact row to add by hand. It never guesses (D1).
3. The set display name comes from MetaTFT's lookup (`_metadata.setName`) on both static paths. The hand-kept `SET_NAMES` map in `src/lib/static/cdragon.ts` is removed. A blank or "SetN" style name reads as `Set <number>`.
4. `src/lib/curated/patch-consistency.test.ts` keeps its three checks and reads the data file (D2).

No live write in this task. No `tft_sets.is_active` change anywhere. No change to `.github/workflows/`.

## 2. Target files

| Path | Change |
|---|---|
| `data/curated/patch-releases.json` | new, LF (section 5.1, full text) |
| `src/lib/sync/patches.ts` | rewrite (section 5.2, full text); keep CRLF |
| `src/lib/static/cdragon.ts` | `setDisplayName`, `SnapshotOptions.setName`, the set name line (section 5.3) |
| `src/lib/static/metatft-static.ts` | the set name line (section 5.4) |
| `scripts/lib/meta-feed.ts` | `setName` on the lookup, new `fetchDailyGames` (section 5.5); keep LF |
| `scripts/sync-static.ts` | pass the lookup's set name to the CommunityDragon snapshot (section 5.6) |
| `scripts/sync-meta.ts` | `planPatchRelease`, its log, dry-run and write lines (section 5.7) |
| `scripts/rederive.ts` | comment line 4 only (section 7, docs); keep LF |
| `src/lib/sync/patches.test.ts` | new, LF (section 6.1, full text) |
| `src/lib/static/cdragon.test.ts` | one test rewritten, one expectation changed, one test added (section 6.2) |
| `src/lib/static/metatft-static.test.ts` | one test added (section 6.3) |
| `src/lib/curated/patch-consistency.test.ts` | import, header comment, one message (section 6.4) |
| `README.md` | line 213 only (section 7, docs) |
| `context/architecture.md` | line 390 and §6.4 lines 638-649 (section 7, docs) |
| `AGY_LOG.md` | new T045 entry (newest first, template at the top) |
| `docs/audit/task-ledger.md` | new Phase 009 table with the T045 row; Backlog line 41 reworded; one follow-up row (section 7, ledger) |

Not touched: `docs/audit/phase-report.md` (the Lead's uncommitted file), `.github/workflows/`, `AGENTS.md`, `CLAUDE.md`, `context/roadmap.md` (its patch lines 111-112 and 781 are history), `docs/runbooks/set-19-rollover.md` (line 147 is Set 19 history; T046 replaces the runbook), `src/lib/sync/derive.ts`, `src/lib/sync/derive.test.ts` (stays green unchanged: it is the regression check for the move), `src/lib/curated/header-meta.ts`, `data/curated/19/`, `src/lib/static/__fixtures__/`.

Line endings: keep each existing file's endings (CRLF: `patches.ts`, `cdragon.ts`, `cdragon.test.ts`, `metatft-static.ts`, `metatft-static.test.ts`, `patch-consistency.test.ts`, `sync-static.ts`, `sync-meta.ts`, `README.md`, `architecture.md`, `AGY_LOG.md`, `task-ledger.md`; LF: `meta-feed.ts`, `rederive.ts`). New files use LF. `git diff --stat` must show only changed lines, never a whole-file rewrite from an ending change (`patches.ts` is a real rewrite).

## 3. Context to read

- `AGENTS.md` (gates, stop list, pause list, non-negotiables), `CLAUDE.md` (log rules).
- `context/architecture.md` §6.4 (lines 638-649) and the static sync names line (390).
- `AGY_LOG.md` entries T042 (the 19.2 hand row) and T044.
- `.github/workflows/sync-meta.yml:99-119` (change check and `git add data/curated`). Read only.
- `scripts/seed-curated.ts:79-80` and `src/lib/curated/patch-consistency.test.ts:23-31`: both list only directories under `data/curated/`, so a root-level JSON file is ignored by the seed and by the newest-set lookup. Read only.

## 4. Current behaviour (file:line, at fe23a5d)

- `src/lib/sync/patches.ts:8`: "Add a row per patch." `:21-27`: `PATCH_RELEASES` is a code array (17.1 2026-04-15, 18.1 2026-08-26, 18.2 2026-09-10, 19.1 2026-12-01, 19.2 2026-12-15). `:36-45`: `patchForMatch` picks the latest row released at or before the game; none gives `"<set>.?"` (`:30`). Used by `src/lib/sync/derive.ts:104` on the Vercel Riot cron and by `scripts/rederive.ts`.
- Every patch so far needed a hand code edit: 19.1 in T034 (`34457d4`), 19.2 in T042 (`975f0bf`, 2026-12-16 19:39 +07, after the bot commit `f4282a0` wrote 19.2 at 2026-12-16 08:05 UTC and `patch-consistency.test.ts` went red).
- `src/lib/curated/patch-consistency.test.ts:51`: sources `meta-notes.yaml`, `champion-tiers.yaml`, `item-tiers.yaml`, `openers.yaml`. `:54-64` all name one base patch; `:66-75` `PATCH_RELEASES` has the curated patch (message names `src/lib/sync/patches.ts`); `:77-84` the newest row is that patch. The bot's push starts no CI run (`docs/runbooks/set-19-rollover.md:147`), so a red shows on the next PR or push.
- `src/lib/static/cdragon.ts:130-139`: `SET_NAMES = {17: "Space Gods", 18: "Enchanted Wilds"}`; `setDisplayName(number, cdragonName)` returns the map entry, else `Set N` for a `SetNN` name, else the name as given (a blank name is stored blank). `:434`: the CommunityDragon snapshot names the set `setDisplayName(setId, cdSet.name)`. `:263-290`: `SnapshotOptions` has no set name.
- `src/lib/static/metatft-static.ts:65` already parses `_metadata.setName`; `:233` names the set `setDisplayName(setId, metadata.setName ?? "Set N")`.
- `scripts/lib/meta-feed.ts:160-166`: `lookupSchema._metadata` has `set` and `patch` only; `:168-175` `SetLookup` has no name. `scripts/sync-static.ts:62-84` (`fetchLookup`) returns kinds and tooltips, `{}` when MetaTFT is unavailable; `:128-137` `loadCdragon` passes no name.
- `scripts/sync-meta.ts:1057-1066`: the feed query uses `patch: "current"`, and `fetchFeed` (`:171-201`) returns `games[0].patch`, the base label ("19.2"; the mid-patch letter is a separate field). `:1072-1075`: "Set N has no static data yet" stops the run when the feed reports a set with no `tft_sets` row (the new-set alarm). `:1154-1163` dry-run summary; `:1165-1184` writes.
- `src/lib/curated/header-meta.ts:40` builds the header's set name from the id (`Set ${activeSet.id}`), not the stored name; `src/app/page.tsx:38-42` (`PatchLine`) and the `/comps`, `/tiers`, `/me` labels use the stored `tft_sets.name`.
- Public read-only checks, 2026-12-18 07:56 to 08:10 UTC:
  - MetaTFT lookups: `TFTSet18` `_metadata.setName` "Enchanted Wilds"; `TFTSet19` "Set 19" (a placeholder); `TFTSet20` 403.
  - `tft-stat-api/unit_detail?queue=1100&unit=<any Set 19 unit>`: `games` is one row per patch per day, `{"patch":["19.2",""],"day":1,"count":209016}`, days 1 to 8, plus `updated` (epoch ms) and `tft_set` "TFTSet19". The `games` array is identical for every unit, rank, days and patch parameter tried (DA_Kobuko19, DA_Amumu19). Patch 19.2 has games on days 1 to 4 (day 4: 5,584 games) and 19.1c on days 3 to 8. Day 1 is the UTC date of `updated` (2026-12-18), so 19.2's first day, day 4, is 2026-12-15: the hand-entered release date. 19.1 reaches day 8, the oldest day shown, so its start cannot be read (it was 2026-12-01).
  - `tft-stat-api/units?queue=1100&patch=current&...`: `games` `[{"patch":"19.2","b_patch_version":"","count":459976}]`.

## 5. Contracts and invariants

- **One source of release dates.** `data/curated/patch-releases.json` is a JSON array, one row per line, keys in the order `set`, `patch`, `released`, `source`, rows sorted by set, then date, LF, trailing newline. `formatPatchReleases` writes exactly this text and a test holds the committed file to it, so a hand edit and a job edit produce the same diff shape.
- **Checked at import.** `parsePatchReleases` refuses (throws, naming every problem): a shape error or an unknown key; a `patch` not shaped `N.N`; a label filed under another set (`20.1` under 19); a `released` that is not a real UTC date (`2026-02-30`); a label listed twice; a row not later, by label and by date, than the set's row before it. `PATCH_RELEASES` is parsed at module load, so a bad file fails `pnpm build`, `pnpm check` and every script that imports it. No default rows anywhere in code.
- **`patchForMatch` and `unknownPatch` keep their signatures and results.** `derive.test.ts:82-108` stays unchanged and green against the migrated rows.
- **The job adds a row only for a label it does not have.** `planPatchRelease` (sync-meta) runs after the "Set N has no static data yet" check, so it never runs for a set with no static rows. A known label costs nothing (no extra request). A new label costs one GET of `unit_detail` for the first unit of the champion feed, checked to be the same set (else "Retry in a moment").
- **Date rule (D1 A).** The release date is the UTC date of the patch's first day with games, day 1 being the UTC date of `updated`. It stops, writing nothing, when the label has no games yet ("Retry in a moment") or has games on the oldest day the counts cover (the start may be earlier); the stop message carries the exact row to add with `"source":"hand"`. A stop fails the daily job like any other `sync:meta` error (`sync-failure` issue).
- **Writes ride the existing step.** The dry run prints `New patch X: released D by MetaTFT's daily game counts.` and ends its summary with `, and add patch X to data/curated/patch-releases.json.`; a real run writes the file after the other files and prints `Added patch X (released D) to data/curated/patch-releases.json. It is read at build time; matches already stored keep their old label until pnpm rederive --all.` A run that stops on validation issues writes nothing, the release row included; the next run tries again.
- **Set name.** `setDisplayName(number, ...names)` returns the first name that is non-blank and not "SetN" style (trimmed), else `Set <number>`. MetaTFT path: `setDisplayName(setId, metadata.setName)`. CommunityDragon path: `setDisplayName(setId, options.setName, cdSet.name)`, where `options.setName` is the lookup's `_metadata.setName` and is undefined when the lookup is unavailable (D5 A). `Set <number>` is built from the set's own id, so it hides nothing.
- **Nothing changes live today.** Set 19 is MetaTFT-sourced and MetaTFT names it "Set 19", which is what `tft_sets.name` holds now. 19.2 is already in the file, so the next daily run adds no row.

### 5.1 `data/curated/patch-releases.json` (new, LF, full text)

```json
[
  {"set":17,"patch":"17.1","released":"2026-04-15","source":"hand"},
  {"set":18,"patch":"18.1","released":"2026-08-26","source":"hand"},
  {"set":18,"patch":"18.2","released":"2026-09-10","source":"hand"},
  {"set":19,"patch":"19.1","released":"2026-12-01","source":"hand"},
  {"set":19,"patch":"19.2","released":"2026-12-15","source":"hand"}
]```

### 5.2 `src/lib/sync/patches.ts` (rewrite, keep CRLF, full text)

```ts
/**
 * TFT patch labels by release date (architecture §6.4). Pure.
 *
 * Set 18 moved TFT to Unreal and `game_version` became the literal
 * "TFT Unreal Version ?.?.?.?", so a match's patch can no longer be read off the
 * response. It's derived from when the game was played instead.
 *
 * The dates live in `data/curated/patch-releases.json`, read at build time. The daily
 * `pnpm sync:meta` adds the row for a patch MetaTFT reports and the file lacks, dated
 * from MetaTFT's daily game counts (`releaseDateFromDailyGames`). A missing row mislabels
 * matches but breaks nothing, and `scripts/rederive.ts` recomputes labels from
 * `matches.raw` with 0 API calls.
 */
import { z } from "zod";
import releasesJson from "../../../data/curated/patch-releases.json";

export const PATCH_RELEASES_FILE = "data/curated/patch-releases.json";

const releaseSchema = z
  .object({
    set: z.number().int().positive(),
    /** The label the site and the curated YAML use, e.g. "18.2". */
    patch: z.string().regex(/^\d+\.\d+$/, "must look like 19.2"),
    /** UTC release date, `YYYY-MM-DD`. */
    released: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "must be YYYY-MM-DD"),
    /** "hand" when a person entered the date, "metatft" when `pnpm sync:meta` did. */
    source: z.enum(["hand", "metatft"]),
  })
  .strict();

export type PatchRelease = z.infer<typeof releaseSchema>;

const isUtcDate = (date: string) => {
  const ms = Date.parse(`${date}T00:00:00Z`);
  return !Number.isNaN(ms) && new Date(ms).toISOString().slice(0, 10) === date;
};

const minor = (patch: string) => Number(patch.split(".")[1]);

/**
 * The release rows, checked and sorted by set, then by date. Throws, naming every
 * problem, when a row is malformed, filed under another set, dated on a day that does
 * not exist, listed twice, or not later (by label and by date) than the row before it.
 */
export function parsePatchReleases(json: unknown): PatchRelease[] {
  const parsed = z.array(releaseSchema).safeParse(json);
  if (!parsed.success) {
    throw new Error(
      `${PATCH_RELEASES_FILE} has an unexpected shape:\n` +
        parsed.error.issues.map((issue) => `  ${issue.path.join(".") || "(root)"}: ${issue.message}`).join("\n"),
    );
  }
  const rows = parsed.data.toSorted((a, b) => a.set - b.set || a.released.localeCompare(b.released));
  const problems: string[] = [];
  const seen = new Set<string>();
  rows.forEach((row, index) => {
    if (!row.patch.startsWith(`${row.set}.`)) problems.push(`patch ${row.patch} is filed under set ${row.set}`);
    if (!isUtcDate(row.released)) problems.push(`patch ${row.patch} has no real date: ${row.released}`);
    if (seen.has(row.patch)) problems.push(`patch ${row.patch} is listed twice`);
    seen.add(row.patch);
    const before = rows[index - 1];
    if (before?.set === row.set && !(minor(row.patch) > minor(before.patch) && row.released > before.released)) {
      problems.push(`patch ${row.patch} (${row.released}) does not come after ${before.patch} (${before.released})`);
    }
  });
  if (problems.length) throw new Error(`${PATCH_RELEASES_FILE}: ${problems.join("; ")}.`);
  return rows;
}

/** The file's text: one row per line, so a new patch is a one-line diff. */
export function formatPatchReleases(releases: readonly PatchRelease[]): string {
  const lines = parsePatchReleases(releases).map(
    ({ set, patch, released, source }) => `  ${JSON.stringify({ set, patch, released, source })}`,
  );
  return `[\n${lines.join(",\n")}\n]\n`;
}

/** Every known release, sorted by set, then by date. A bad file fails the build and every import. */
export const PATCH_RELEASES: readonly PatchRelease[] = parsePatchReleases(releasesJson);

/** `"<set>.?"` when no release matches: visibly unknown rather than silently wrong. */
export const unknownPatch = (set: number) => `${set}.?`;

/**
 * The patch in force for a set at a moment in time.
 * `playedAt` is epoch milliseconds, as `info.game_datetime` reports it.
 */
export function patchForMatch(
  set: number,
  playedAt: number,
  releases: readonly PatchRelease[] = PATCH_RELEASES,
): string {
  const candidates = releases
    .filter((release) => release.set === set && Date.parse(`${release.released}T00:00:00Z`) <= playedAt)
    .sort((a, b) => a.released.localeCompare(b.released));
  return candidates.at(-1)?.patch ?? unknownPatch(set);
}

/** MetaTFT's ranked games per patch per day (`fetchDailyGames`, `scripts/lib/meta-feed.ts`). */
export type DailyGames = {
  /** Epoch milliseconds. Day 1 is this moment's UTC date, day 2 the date before, and so on. */
  updated: number;
  days: readonly { patch: string; day: number; count: number }[];
};

/**
 * The UTC date a patch first had ranked games, read from MetaTFT's daily counts.
 * Checked against patch 19.2: on 2026-12-18 its first day was day 4, 2026-12-15, its
 * release date. Throws rather than guess when the patch has no games yet, or when it
 * has games on the oldest day the counts cover (it may have started earlier).
 */
export function releaseDateFromDailyGames(patch: string, games: DailyGames): string {
  const played = games.days.filter((row) => row.patch === patch && row.count > 0).map((row) => row.day);
  if (!played.length) {
    throw new Error(`MetaTFT's daily game counts list no games on patch ${patch} yet. Retry in a moment.`);
  }
  const first = Math.max(...played);
  const oldest = Math.max(...games.days.map((row) => row.day));
  if (first === oldest) {
    throw new Error(
      `Patch ${patch} has games on every day MetaTFT's daily counts cover (${oldest} days), so its release date ` +
        `cannot be read from them. Add {"set":${patch.split(".")[0]},"patch":"${patch}","released":"YYYY-MM-DD",` +
        `"source":"hand"} to ${PATCH_RELEASES_FILE} by hand.`,
    );
  }
  const day1 = Date.parse(`${new Date(games.updated).toISOString().slice(0, 10)}T00:00:00Z`);
  return new Date(day1 - (first - 1) * 86_400_000).toISOString().slice(0, 10);
}```

### 5.3 `src/lib/static/cdragon.ts`

```diff
--- a/src/lib/static/cdragon.ts
+++ b/src/lib/static/cdragon.ts
@@ -127,15 +127,18 @@
   return parseOrThrow(setSchema, chosen, chosen.mutator);
 }
 
-/** Display names by set number: CommunityDragon's are internal (Set 18 ships as "Set10"). */
-const SET_NAMES: Record<number, string> = {
-  17: "Space Gods",
-  18: "Enchanted Wilds",
-};
-
-export function setDisplayName(number: number, cdragonName: string): string {
-  if (SET_NAMES[number]) return SET_NAMES[number];
-  return /^set\s*\d+$/i.test(cdragonName.trim()) ? `Set ${number}` : cdragonName;
+/**
+ * A set's display name: the first of `names` that is a real name, else `Set <number>`.
+ * Callers pass MetaTFT's `_metadata.setName` first. A blank name and a "SetN" style one
+ * are not real names: CommunityDragon's are internal (Set 18 ships as "Set10"), and
+ * MetaTFT names a new set "Set 19" until it has a title.
+ */
+export function setDisplayName(number: number, ...names: (string | null | undefined)[]): string {
+  for (const name of names) {
+    const trimmed = name?.trim();
+    if (trimmed && !/^set\s*\d+$/i.test(trimmed)) return trimmed;
+  }
+  return `Set ${number}`;
 }
 
 // ─── Traits ─────────────────────────────────────────────────────────────────
@@ -284,6 +287,12 @@
    * gets null and one warning for all of them.
    */
   tooltips?: TooltipSource;
+  /**
+   * The set's name from MetaTFT's lookup (`_metadata.setName`). Undefined when the lookup
+   * is unavailable: CommunityDragon's own name is used then, and an internal one
+   * ("Set10") reads as `Set <number>` (`setDisplayName`).
+   */
+  setName?: string;
 };
 
 export type TooltipSource = {
@@ -431,7 +440,7 @@
     set: {
       id: setId,
       mutator: cdSet.mutator,
-      name: setDisplayName(setId, cdSet.name),
+      name: setDisplayName(setId, options.setName, cdSet.name),
       patch,
       is_active: true,
     },```

### 5.4 `src/lib/static/metatft-static.ts`

```diff
--- a/src/lib/static/metatft-static.ts
+++ b/src/lib/static/metatft-static.ts
@@ -230,7 +230,7 @@
     set: {
       id: setId,
       mutator: metadata.set,
-      name: setDisplayName(setId, metadata.setName ?? `Set ${setId}`),
+      name: setDisplayName(setId, metadata.setName),
       // "The version directory the icon URLs use", as on the CommunityDragon path.
       patch: ddragon.version,
       is_active: true,```

### 5.5 `scripts/lib/meta-feed.ts` (keep LF)

```diff
--- a/scripts/lib/meta-feed.ts
+++ b/scripts/lib/meta-feed.ts
@@ -1,5 +1,6 @@
 import { z } from "zod";
 import { isTraitKind, type TraitKind } from "@/lib/static/game";
+import type { DailyGames } from "@/lib/sync/patches";
 
 /**
  * The MetaTFT HTTP layer shared by `sync-meta`: the stat feed behind the tier lists
@@ -162,7 +163,7 @@
   // Parsed entry by entry in `metatft-text.ts`, so one odd unit can't fail the whole file.
   units: z.array(z.unknown()).default([]),
   items: z.array(z.unknown()).default([]),
-  _metadata: z.object({ set: z.string(), patch: z.string().nullish() }),
+  _metadata: z.object({ set: z.string(), setName: z.string().nullish(), patch: z.string().nullish() }),
 });
 
 export type SetLookup = {
@@ -170,6 +171,8 @@
   kinds: Map<string, TraitKind>;
   /** `_metadata.patch`, which reads "pbe" even at the `latest` path (§4.8). */
   patch: string | null;
+  /** `_metadata.setName`, e.g. "Enchanted Wilds"; a new set reads "Set 19" until it has a title. */
+  setName: string | null;
   units: unknown[];
   items: unknown[];
 };
@@ -191,7 +194,43 @@
     const kind = trait.type?.toLowerCase();
     if (isTraitKind(kind)) kinds.set(trait.apiName, kind);
   }
-  return { kinds, patch: feed._metadata.patch ?? null, units: feed.units, items: feed.items };
+  return {
+    kinds,
+    patch: feed._metadata.patch ?? null,
+    setName: feed._metadata.setName ?? null,
+    units: feed.units,
+    items: feed.items,
+  };
+}
+
+/* ------------------------------------------------------------ patch release dates (§6.4) */
+
+const dailyGamesSchema = z.object({
+  tft_set: z.string(),
+  /** Epoch milliseconds. */
+  updated: z.number(),
+  /** One row per patch per day, `patch` as [label, mid-patch letter], day 1 being today (UTC). */
+  games: z.array(
+    z.object({ patch: z.tuple([z.string(), z.string()]), day: z.number().int().positive(), count: z.number() }),
+  ),
+});
+
+/**
+ * Ranked games per patch per day over MetaTFT's last days (8 on 2026-12-18), for dating a
+ * new patch (`releaseDateFromDailyGames`). The counts are the same whichever unit is asked
+ * about (verified on two units, 2026-12-18), so any unit of the set will do.
+ */
+export async function fetchDailyGames(query: { setId: number; queue: string; unit: string }): Promise<DailyGames> {
+  const url = new URL(`${STAT_ORIGIN}/unit_detail`);
+  url.searchParams.set("queue", query.queue);
+  url.searchParams.set("unit", query.unit);
+  const feed = parseFeed(dailyGamesSchema, await getJson(url), "daily game counts");
+  if (parseFeedSet(feed.tft_set) !== query.setId) {
+    throw new Error(
+      `${SOURCE_NAME} daily game counts are for ${feed.tft_set}, but the stats are set ${query.setId}. Retry in a moment.`,
+    );
+  }
+  return { updated: feed.updated, days: feed.games.map((row) => ({ patch: row.patch[0], day: row.day, count: row.count })) };
 }
 
 /* ------------------------------------------------------------ augments (§7.5) */```

### 5.6 `scripts/sync-static.ts`

```diff
--- a/scripts/sync-static.ts
+++ b/scripts/sync-static.ts
@@ -54,12 +54,15 @@
 }
 
 /**
- * Trait types and tooltip text from MetaTFT's lookup, the only source that has either.
- * Each is undefined when unavailable, which leaves `traits.kind` and the text columns
- * untouched rather than clearing them: a tooltip loses a subtitle or a paragraph, and
- * nothing else depends on either.
+ * Trait types and tooltip text from MetaTFT's lookup, the only source that has either,
+ * and the set's name. Each is undefined when unavailable, which leaves `traits.kind` and
+ * the text columns untouched rather than clearing them: a tooltip loses a subtitle or a
+ * paragraph, and nothing else depends on either. The name then comes from CommunityDragon
+ * (`setDisplayName`).
  */
-async function fetchLookup(setId: number): Promise<{ traitKinds?: Map<string, TraitKind>; tooltips?: TooltipSource }> {
+async function fetchLookup(
+  setId: number,
+): Promise<{ traitKinds?: Map<string, TraitKind>; tooltips?: TooltipSource; setName?: string }> {
   try {
     const lookup = await fetchSetLookup(setId);
     const units = parseLookupEntries(lookupUnitSchema, lookup.units);
@@ -76,9 +79,10 @@
         lookup.patch && units.parsed.length
           ? { source: lookup.patch, units: units.parsed, items: new Map(items.parsed.map((item) => [item.apiName, item])) }
           : undefined,
+      setName: lookup.setName ?? undefined,
     };
   } catch (error) {
-    console.warn(`MetaTFT lookup unavailable (${(error as Error).message}); trait types and tooltip text left as they were.`);
+    console.warn(`MetaTFT lookup unavailable (${(error as Error).message}); trait types and tooltip text left as they were, set name from CommunityDragon.`);
     return {};
   }
 }
@@ -127,11 +131,11 @@
 
 async function loadCdragon(data: CdragonTft, patch: string, setNumber: number | undefined): Promise<StaticSnapshot> {
   const picked = pickSet(data, setNumber);
-  const [{ traitKinds, tooltips }, plannerCodes] = await Promise.all([
+  const [{ traitKinds, tooltips, setName }, plannerCodes] = await Promise.all([
     fetchLookup(picked.number),
     fetchPlannerCodes(patch, picked.mutator),
   ]);
-  const snapshot = buildStaticSnapshot(data, { patch, setNumber, traitKinds, plannerCodes, tooltips });
+  const snapshot = buildStaticSnapshot(data, { patch, setNumber, traitKinds, plannerCodes, tooltips, setName });
   printSummary(snapshot);
   return snapshot;
 }```

### 5.7 `scripts/sync-meta.ts`

```diff
--- a/scripts/sync-meta.ts
+++ b/scripts/sync-meta.ts
@@ -102,12 +102,20 @@
 import { storedStaticSource } from "@/lib/static/sources";
 import { augmentText } from "@/lib/static/trait-text";
 import {
+  formatPatchReleases,
+  PATCH_RELEASES,
+  PATCH_RELEASES_FILE,
+  releaseDateFromDailyGames,
+  type PatchRelease,
+} from "@/lib/sync/patches";
+import {
   COMPS_ORIGIN,
   fetchAugmentTierList,
   fetchClusterInfo,
   fetchCompAugmentTiers,
   fetchCompDetails,
   fetchCompTotals,
+  fetchDailyGames,
   getJson,
   modal,
   parseFeedSet,
@@ -1021,6 +1029,25 @@
   console.log(plan.unchanged ? "  no change: the file already says exactly this" : "  grades or picks changed");
 }
 
+/**
+ * The release row for a patch `data/curated/patch-releases.json` does not list yet, dated
+ * from MetaTFT's daily game counts (architecture §6.4), and the file's new text. Undefined
+ * when the file already has the patch. Throws rather than guess a date.
+ */
+async function planPatchRelease(setId: number, feed: Feed): Promise<{ row: PatchRelease; text: string } | undefined> {
+  if (PATCH_RELEASES.some((release) => release.patch === feed.patch)) return undefined;
+  const unit = feed.rows[0];
+  if (!unit) throw new Error(`${SOURCE_NAME} reported patch ${feed.patch} with no unit rows to date it from.`);
+  const games = await fetchDailyGames({ setId, queue: RANKED_QUEUE, unit: unit.apiName });
+  const row: PatchRelease = {
+    set: setId,
+    patch: feed.patch,
+    released: releaseDateFromDailyGames(feed.patch, games),
+    source: "metatft",
+  };
+  return { row, text: formatPatchReleases([...PATCH_RELEASES, row]) };
+}
+
 async function main() {
   const { values } = parseArgs({
     options: {
@@ -1077,6 +1104,10 @@
     `Set ${setId}, patch ${championFeed.patch}: ${num(championFeed.games)} games, ` +
       `${championFeed.rows.length} unit and ${itemFeed.rows.length} item rows.`,
   );
+  const release = await planPatchRelease(setId, championFeed);
+  if (release) {
+    console.log(`New patch ${release.row.patch}: released ${release.row.released} by ${SOURCE_NAME}'s daily game counts.`);
+  }
 
   const plans = await Promise.all([
     planTierList({
@@ -1157,6 +1188,7 @@
         `${plural(writtenTiers.length, "tier list")} and ${plural(writtenComps.length, "comp")}` +
         (stale.length ? `, and remove ${plural(stale.length, "generated comp")}` : "") +
         (writeAugments ? ", and the augment tier list" : "") +
+        (release ? `, and add patch ${release.row.patch} to ${PATCH_RELEASES_FILE}` : "") +
         ".",
     );
     if (values.seed) console.log("--seed does nothing in a dry run; the files on disk did not change.");
@@ -1182,6 +1214,13 @@
   if (writeAugments) {
     console.log(`Wrote ${augments.file}. It is read at build time, so redeploy to publish it.`);
   }
+  if (release) {
+    await writeFile(PATCH_RELEASES_FILE, release.text, "utf8");
+    console.log(
+      `Added patch ${release.row.patch} (released ${release.row.released}) to ${PATCH_RELEASES_FILE}. ` +
+        "It is read at build time; matches already stored keep their old label until pnpm rederive --all.",
+    );
+  }
 
   if (values.seed) runSeed();
   else if (writtenTiers.length || writtenComps.length || stale.length) {```

## 6. Tests to add (write first, run red, then implement)

Red run (section 7 gate 1), before any source edit and before the data file exists: `Test Files 3 failed | 2 passed (5)`, `Tests 16 failed | 64 passed (80)`. `patch-consistency.test.ts` and `derive.test.ts` pass on both sides (they guard the move).

### 6.1 `src/lib/sync/patches.test.ts` (new, LF, full text): 12 tests, all red

Fails on current code: `formatPatchReleases`, `parsePatchReleases`, `releaseDateFromDailyGames` and `PATCH_RELEASES_FILE` do not exist ("is not a function", "The \"path\" argument must be of type string. Received undefined"), and "keeps every release the code table had" fails on the missing `source` field. The daily counts are the real 2026-12-18 08:02 UTC read, trimmed.

```ts
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  formatPatchReleases,
  parsePatchReleases,
  PATCH_RELEASES,
  PATCH_RELEASES_FILE,
  releaseDateFromDailyGames,
  type DailyGames,
  type PatchRelease,
} from "./patches";

/**
 * MetaTFT's daily game counts as read on 2026-12-18 at 08:02 UTC (`unit_detail`, queue
 * 1100), trimmed to label, day and count. Patch 19.2 was released on 2026-12-15.
 */
const GAMES: DailyGames = {
  updated: 1797580947016,
  days: [
    { patch: "19.2", day: 1, count: 209016 },
    { patch: "19.2", day: 2, count: 783008 },
    { patch: "19.1", day: 3, count: 43696 },
    { patch: "19.2", day: 3, count: 681488 },
    { patch: "19.1", day: 4, count: 683016 },
    { patch: "19.2", day: 4, count: 5584 },
    { patch: "19.1", day: 5, count: 639704 },
    { patch: "19.1", day: 6, count: 594400 },
    { patch: "19.1", day: 7, count: 526224 },
    { patch: "19.1", day: 8, count: 338536 },
  ],
};

const row = (set: number, patch: string, released: string): PatchRelease => ({ set, patch, released, source: "hand" });

describe("PATCH_RELEASES", () => {
  it("is read from the data file, which is in the job's own format", () => {
    const text = readFileSync(path.join(process.cwd(), PATCH_RELEASES_FILE), "utf8").replace(/\r\n/g, "\n");
    expect(formatPatchReleases(PATCH_RELEASES)).toBe(text);
  });

  it("keeps every release the code table had", () => {
    expect(PATCH_RELEASES).toEqual([
      row(17, "17.1", "2026-04-15"),
      row(18, "18.1", "2026-08-26"),
      row(18, "18.2", "2026-09-10"),
      row(19, "19.1", "2026-12-01"),
      row(19, "19.2", "2026-12-15"),
    ]);
  });
});

describe("parsePatchReleases", () => {
  it("sorts by set, then by date", () => {
    expect(parsePatchReleases([row(19, "19.2", "2026-12-15"), row(18, "18.1", "2026-08-26"), row(19, "19.1", "2026-12-01")]))
      .toEqual([row(18, "18.1", "2026-08-26"), row(19, "19.1", "2026-12-01"), row(19, "19.2", "2026-12-15")]);
  });

  it("refuses a patch filed under another set", () => {
    expect(() => parsePatchReleases([row(19, "20.1", "2027-01-01")])).toThrowError("patch 20.1 is filed under set 19");
  });

  it("refuses a date that does not exist", () => {
    expect(() => parsePatchReleases([row(19, "19.1", "2026-02-30")])).toThrowError("patch 19.1 has no real date: 2026-02-30");
  });

  it("refuses a patch listed twice", () => {
    expect(() => parsePatchReleases([row(19, "19.1", "2026-12-01"), row(19, "19.1", "2026-12-02")])).toThrowError(
      "patch 19.1 is listed twice",
    );
  });

  it("refuses a patch dated before the one it follows", () => {
    expect(() => parsePatchReleases([row(19, "19.2", "2026-12-15"), row(19, "19.3", "2026-12-10")])).toThrowError(
      "patch 19.2 (2026-12-15) does not come after 19.3 (2026-12-10)",
    );
  });

  it("refuses an unknown source, a missing field or an extra one", () => {
    expect(() => parsePatchReleases([{ ...row(19, "19.1", "2026-12-01"), source: "guess" }])).toThrowError(/0\.source/);
    expect(() => parsePatchReleases([{ set: 19, patch: "19.1", released: "2026-12-01" }])).toThrowError(/0\.source/);
    expect(() => parsePatchReleases([{ ...row(19, "19.1", "2026-12-01"), note: "x" }])).toThrowError(/note/);
    expect(() => parsePatchReleases({ set: 19 })).toThrowError(/\(root\)/);
  });
});

describe("formatPatchReleases", () => {
  it("writes one row per line, sorted, keys in a fixed order", () => {
    const added = { source: "metatft", released: "2026-12-29", patch: "19.3", set: 19 } as const;
    expect(formatPatchReleases([...PATCH_RELEASES, added]).split("\n").slice(-4)).toEqual([
      '  {"set":19,"patch":"19.2","released":"2026-12-15","source":"hand"},',
      '  {"set":19,"patch":"19.3","released":"2026-12-29","source":"metatft"}',
      "]",
      "",
    ]);
  });
});

describe("releaseDateFromDailyGames", () => {
  it("dates a patch from its first day with games, day 1 being the UTC date of the update", () => {
    expect(releaseDateFromDailyGames("19.2", GAMES)).toBe("2026-12-15");
    expect(releaseDateFromDailyGames("19.2", { ...GAMES, updated: Date.parse("2026-12-18T00:00:01Z") })).toBe("2026-12-15");
    expect(releaseDateFromDailyGames("19.2", { ...GAMES, updated: Date.parse("2026-12-18T23:59:59Z") })).toBe("2026-12-15");
  });

  it("refuses to date a patch that has games on the oldest day the counts cover", () => {
    expect(() => releaseDateFromDailyGames("19.1", GAMES)).toThrowError(
      'Patch 19.1 has games on every day MetaTFT\'s daily counts cover (8 days), so its release date cannot be read ' +
        'from them. Add {"set":19,"patch":"19.1","released":"YYYY-MM-DD","source":"hand"} to ' +
        "data/curated/patch-releases.json by hand.",
    );
  });

  it("refuses a patch with no games yet", () => {
    const zero = { ...GAMES, days: [...GAMES.days, { patch: "19.3", day: 1, count: 0 }] };
    expect(() => releaseDateFromDailyGames("19.3", zero)).toThrowError(
      "MetaTFT's daily game counts list no games on patch 19.3 yet. Retry in a moment.",
    );
  });
});```

### 6.2 `src/lib/static/cdragon.test.ts`: 3 red

- "takes the first real set name ..." fails: `expected 'Enchanted Wilds' to be 'Set 18'` (`SET_NAMES[18]` wins over the internal name).
- "describes the set" fails: the snapshot name is "Enchanted Wilds", now "Set 18" (the fixture's CommunityDragon name is "Set10" and no lookup name is passed).
- "names the set from MetaTFT's lookup ..." fails: `expected 'Space Gods' to be 'Galaxies Reborn'` (no `setName` option).

```diff
--- a/src/lib/static/cdragon.test.ts
+++ b/src/lib/static/cdragon.test.ts
@@ -169,10 +169,12 @@
     expect(() => pickSet(data, 19)).toThrowError(/Set 19 not found.*17, 18/);
   });
 
-  it("replaces internal set names", () => {
-    expect(setDisplayName(18, "Set10")).toBe("Enchanted Wilds");
-    expect(setDisplayName(21, "Set21")).toBe("Set 21");
-    expect(setDisplayName(3, "Galaxies")).toBe("Galaxies");
+  it("takes the first real set name and reads an internal one as Set <number>", () => {
+    expect(setDisplayName(18, "Enchanted Wilds", "Set10")).toBe("Enchanted Wilds");
+    expect(setDisplayName(18, undefined, "Set10")).toBe("Set 18");
+    expect(setDisplayName(19, "Set 19", "Neon Nights")).toBe("Neon Nights");
+    expect(setDisplayName(21, null, "  ")).toBe("Set 21");
+    expect(setDisplayName(3, " Galaxies ")).toBe("Galaxies");
   });
 });
 
@@ -183,12 +185,20 @@
     expect(snapshot.set).toEqual({
       id: 18,
       mutator: "TFTSet18",
-      name: "Enchanted Wilds",
+      name: "Set 18",
       patch: PATCH,
       is_active: true,
     });
   });
 
+  it("names the set from MetaTFT's lookup when it has a real name", () => {
+    expect(buildStaticSnapshot(data, { patch: PATCH, setName: "Enchanted Wilds" }).set.name).toBe("Enchanted Wilds");
+    expect(buildStaticSnapshot(data, { patch: PATCH, setNumber: 17, setName: "Galaxies Reborn" }).set.name).toBe(
+      "Galaxies Reborn",
+    );
+    expect(buildStaticSnapshot(data, { patch: PATCH, setNumber: 17, setName: "Set 17" }).set.name).toBe("Set 17");
+  });
+
   it("keeps every playable unit and maps trait names to api names", () => {
     expect(snapshot.champions.map((c) => c.api_name)).toEqual([
       "DA_18_Ashe",```

### 6.3 `src/lib/static/metatft-static.test.ts`: 1 red

Fails: `expected '  ' to be 'Set 19'` (today a blank MetaTFT name is stored as blank).

```diff
--- a/src/lib/static/metatft-static.test.ts
+++ b/src/lib/static/metatft-static.test.ts
@@ -118,6 +118,15 @@
     expect(snapshot.set).toEqual({ id: 19, mutator: "TFTSet19", name: "Set 19", patch: "16.24.1", is_active: true });
   });
 
+  it("takes the set name from the lookup, and reads a blank one as Set <number>", () => {
+    const named = copy();
+    named._metadata.setName = "Neon Nights";
+    expect(build(named).set.name).toBe("Neon Nights");
+    const blank = copy();
+    blank._metadata.setName = "  ";
+    expect(build(blank).set.name).toBe("Set 19");
+  });
+
   it("refuses a lookup for another set", () => {
     const lookup = copy();
     lookup._metadata.set = "TFTSet18";```

### 6.4 `src/lib/curated/patch-consistency.test.ts`: wording only, stays green

```diff
--- a/src/lib/curated/patch-consistency.test.ts
+++ b/src/lib/curated/patch-consistency.test.ts
@@ -2,7 +2,7 @@
 import path from "node:path";
 import { parse } from "yaml";
 import { describe, expect, it } from "vitest";
-import { PATCH_RELEASES } from "@/lib/sync/patches";
+import { PATCH_RELEASES, PATCH_RELEASES_FILE } from "@/lib/sync/patches";
 
 /**
  * The patch label has three independent sources that nothing used to compare
@@ -10,11 +10,13 @@
  *
  *   1. the MetaTFT feed, which writes `patch:` into every generated curated file
  *   2. `meta-notes.yaml`, hand-written, which drives the header pill and `/`
- *   3. `PATCH_RELEASES`, hand-written, which labels every synced match
+ *   3. `PATCH_RELEASES` (`data/curated/patch-releases.json`), which labels every
+ *      synced match; since T045 `pnpm sync:meta` adds the row for a new patch
  *
- * On patch day the feed moves on its own and the two hand-written ones do not, so
- * the site prints one patch, labels matches with another, and nothing goes red.
- * This test is what goes red.
+ * On patch day the feed moves on its own and the brief does not, so the site would
+ * print one patch in the header and another on the tier lists. This test is what goes
+ * red: until the brief is written, and whenever a generated file lands without its
+ * release row.
  */
 
 const CURATED = path.join(process.cwd(), "data", "curated");
@@ -69,9 +71,12 @@
     expect(curated, "no patch to check against").not.toBeNull();
 
     const known = PATCH_RELEASES.filter((release) => release.set === setId).map((release) => release.patch);
-    // A missing line here mislabels every match played on this patch (architecture §6.4).
-    expect(known, `add { set: ${setId}, patch: "${curated}", released: "YYYY-MM-DD" } to src/lib/sync/patches.ts`)
-      .toContain(curated);
+    // A missing row mislabels every match played on this patch (architecture §6.4).
+    expect(
+      known,
+      `${PATCH_RELEASES_FILE} has no row for patch ${curated}: pnpm sync:meta adds it, or add ` +
+        `{"set":${setId},"patch":"${curated}","released":"YYYY-MM-DD","source":"hand"} by hand`,
+    ).toContain(curated);
   });
 
   it("the newest release in PATCH_RELEASES is the patch the site is showing", () => {```

## 7. Gates

Run from the repo root. The path has a space, so call tools through node.

1. Red first (tests only, before any source edit and before the data file exists):
   `NO_COLOR=1 node node_modules/vitest/vitest.mjs run src/lib/sync/patches.test.ts src/lib/static/cdragon.test.ts src/lib/static/metatft-static.test.ts src/lib/curated/patch-consistency.test.ts src/lib/sync/derive.test.ts`
   Expect `Test Files 3 failed | 2 passed (5)` and `Tests 16 failed | 64 passed (80)` with the reasons in section 6.
2. Green after section 5: same command, `Test Files 5 passed (5)`, `Tests 80 passed (80)`.
3. `pnpm check` (node forms: `node node_modules/next/dist/bin/next typegen`, `node node_modules/typescript/bin/tsc --noEmit`, `node node_modules/eslint/bin/eslint.js`, `NO_COLOR=1 node node_modules/vitest/vitest.mjs run`, `node node_modules/knip/bin/knip.js`): typecheck, lint and knip clean; test `711/711` in 61 files (697 in 60 at fe23a5d, plus 14 tests and 1 file).
4. `pnpm build` (`node node_modules/next/dist/bin/next build`): `Generating static pages (39/39)`, unchanged (no UI change). This also proves the JSON import resolves in the Next bundle that serves `/api/cron/sync`.
5. Read-only dry runs on the branch (they read Supabase and public sources, write nothing, call no `/api/*`):
   - `node node_modules/tsx/dist/cli.mjs --conditions=react-server --env-file-if-exists=.env.local scripts/sync-meta.ts --dry-run`
     Expect `Set 19, patch 19.2: ...`, no `New patch` line, `Dry run: everything valid, nothing written.` and exit code 0. If the feed has moved to 19.3 by then, expect instead `New patch 19.3: released <date> by MetaTFT's daily game counts.` and a summary ending `, and add patch 19.3 to data/curated/patch-releases.json.`; record the date in the build report. Either way `git status --short -- data/curated` stays empty.
   - `node node_modules/tsx/dist/cli.mjs --conditions=react-server --env-file-if-exists=.env.local scripts/sync-static.ts --dry-run`
     Expect the summary line `Set 19 · Set 19 (TFTSet19), game data <version>`, `Dry run: nothing written.`, exit code 0.
   Never print or open `.env.local`; tsx loads it.
6. Live date check, read-only, from a scratch file in the Builder's own OpenBot folder (not in the repo), run with the repo as working directory:

   ```ts
   import { fetchDailyGames } from "<repo>/scripts/lib/meta-feed";
   import { releaseDateFromDailyGames } from "<repo>/src/lib/sync/patches";

   async function main() {
     const games = await fetchDailyGames({ setId: 19, queue: "1100", unit: "DA_Kobuko19" });
     console.log(new Date(games.updated).toISOString(), Math.max(...games.days.map((d) => d.day)), "days");
     for (const patch of ["19.2", "19.1", "19.3"]) {
       try {
         console.log(patch, releaseDateFromDailyGames(patch, games));
       } catch (error) {
         console.log(patch, "throws:", (error as Error).message);
       }
     }
   }
   main();
   ```

   `node node_modules/tsx/dist/cli.mjs --conditions=react-server <own folder>/probe-release.ts` (replace `<repo>` with the repo's absolute path in forward slashes). Expect `19.2 2026-12-15` while MetaTFT's `updated` date is before 2026-12-22 UTC, and from then on the "has games on every day" message for 19.2; `19.1` gives that message; `19.3` gives "list no games on patch 19.3 yet" until 19.3 ships. Record the output. Delete the scratch file afterwards. (Checked in the spec scratch copy at 2026-12-18 08:10 UTC: exactly these three lines.)
7. `grep -rn "SET_NAMES\|Add a row per patch\|adding a patch to\|to src/lib/sync/patches.ts" src scripts context/architecture.md README.md` gives no output.
8. `git status --short` shows only the target files and the Lead's ` M docs/audit/phase-report.md`. `file data/curated/patch-releases.json src/lib/sync/patches.test.ts` reports no CRLF.
9. Zero em dashes in this task's new or changed text: on the added lines of every changed file, `git diff -U0 | grep '^+' | grep -c $'\xe2\x80\x94'` (bash) gives 0, and `grep -c $'\xe2\x80\x94'` on the two new files gives 0.

Not allowed in any gate: `seed:*`, `sync:*` without `--dry-run`, `--allow-set-rollover`, `riot:*`, `rederive`, `db:push`, any SQL, any call to production `/api/*`, starting any workflow, editing `data/curated/patch-releases.json` by hand beyond section 5.1.

### Docs replacement text

`scripts/rederive.ts` line 4, old:

```text
 * bumping `DERIVED_VERSION`, or after adding a patch to `patches.ts`.
```

new:

```text
 * bumping `DERIVED_VERSION`, or with `--all` after a row lands in `data/curated/patch-releases.json`.
```

`README.md` line 213, old:

```markdown
Use `pnpm rederive` after changing `derive.ts`, `comp-signature.ts` or `patches.ts`: the raw match JSON is cached, so derivation changes never cost API calls.
```

new:

```markdown
Use `pnpm rederive` after changing `derive.ts` or `comp-signature.ts`, and `pnpm rederive --all` after a row lands in `data/curated/patch-releases.json` (the daily `sync:meta` adds one for each new patch): the raw match JSON is cached, so derivation changes never cost API calls.
```

`context/architecture.md` line 390, old:

```markdown
- Display names come from a small map in `cdragon.ts`. CommunityDragon's names are internal: Set 18 ships as "Set10".
```

new:

```markdown
- The set's display name comes from MetaTFT's lookup (`_metadata.setName`) on both static paths, else CommunityDragon's own name; a blank or "SetN" style name reads as `Set <number>` (`setDisplayName`, T045). CommunityDragon's names are internal (Set 18 ships as "Set10"), and MetaTFT names a new set "Set 19" until it has a title.
```

`context/architecture.md` lines 638-649 (the whole §6.4 from its heading to the end of the "A missed line is now caught" paragraph), replace with:

```markdown
### 6.4 Patch labels (`matches.patch`)
Set 18 broke the old approach: `game_version` no longer carries a number (§6.1). `patch` is therefore derived from `game_datetime` against the TFT patch release dates in `data/curated/patch-releases.json`, read by `src/lib/sync/patches.ts` at build time, the same labels the curated YAML uses. The file is a JSON array with one row per line, such as `{"set":19,"patch":"19.2","released":"2026-12-15","source":"hand"}`; `source` is `hand` for a date a person entered and `metatft` for one the daily job read. `parsePatchReleases` refuses a malformed file at import (a label outside its set, a date that does not exist, a label listed twice, or a row not later than the set's row before it), so a bad row fails the build rather than mislabelling matches.

The match's own `tft_set_number` picks the set, then the latest release at or before `game_datetime` gives the label. A match older or newer than anything known falls back to `"<set>.?"`, which is honest rather than wrong and is easy to grep for. A missed row mislabels matches but breaks nothing, and `scripts/rederive.ts` (`pnpm rederive --all`, owner-run) fixes them from `matches.raw` with 0 API calls.

**New patches are added by the daily job** (T045). When the MetaTFT feed reports a patch the file lacks, `pnpm sync:meta` dates it from MetaTFT's daily game counts (`tft-stat-api/unit_detail`: one row per patch per day over the last 8 days, the same for every unit, day 1 being the UTC date of its `updated` stamp) and adds the row with `source: "metatft"`; the workflow commits it with the rest of `data/curated/`. The date is the first day the patch had games: patch 19.2 reads 2026-12-15, its release date. When the patch has games on the oldest day the counts cover (the job missed its first week), the run stops and prints the row to add by hand; it never guesses. A new set's first patch is added the same way, by the first `sync:meta` after the set's static data is loaded. Matches synced before the row lands keep the previous label until a rederive.

**A missed or lagging label is caught** (Phase 6 Task 29). The patch label has three sources: the MetaTFT feed, which writes `patch:` into every generated curated file; the hand-written `meta-notes.yaml`, which drives the header pill and `/`; and the release file, which labels every synced match. `src/lib/curated/patch-consistency.test.ts` runs in `pnpm check` and asserts that every curated file of the newest set folder names the same base patch (one trailing mid-patch letter is ignored since T034, so a brief's `19.1c` agrees with the feed's `19.1`), and that the release file's newest row for that set is that base label. Since T045 the job adds the row itself, so on patch day the test stays red only until the brief for the new patch is written: it is the "write the brief" alarm, and it still catches a generated file that lands without its release row.
```

### Ledger and log

- `AGY_LOG.md`: a new entry at the top in the file's template, heading `## Task T045: Patch labels and set name as data`, `AGY-Task: T045`, Date = build day, `Roadmap:` "none (owner request 2026-12-18, phase 009)", Scope "patch release dates in `data/curated/patch-releases.json`, added by `sync:meta` from MetaTFT's daily counts; set name from MetaTFT's lookup; `SET_NAMES` removed". `Changes Delivered` lists sections 5 and 7 by file and the owner decisions. `Gates` with the real numbers, including the gate 6 output. `Not done`: T046; the first job-added row is unproven until 19.3 (follow-up row below); `header-meta.ts:40` still shows `Set <id>`. `Deployed: no`.
- `docs/audit/task-ledger.md`:
  - Backlog line 41, replace the whole row with:

    ```markdown
    | Delete the Set 18 rows from live Supabase (owner go, strict-reviewed script, backup first, run outside 09:30 to 10:45 Thai), then drop the Set 17 and Set 18 rows in `data/curated/patch-releases.json` (`SET_NAMES` was removed in T045) | T043 spec section 9 | todo |
    ```

  - Append after Backlog line 46:

    ```markdown
    | [follow-up] T045: at patch 19.3, check the row the daily `sync:meta` adds to `data/curated/patch-releases.json` against Riot's release date (the day 1 = UTC date of `updated` rule is checked on patch 19.2 only) | T045 spec section 8 | todo |
    ```

  - Add at the end:

    ```markdown
    ## Phase 009: patch-as-data

    | Task | Description | Status | Gate | Commit |
    |---|---|---|---|---|
    ```

    with one T045 row (description from section 1, status `done`, the real gate numbers, commit left for the Lead).
  - Line 42 (BIS and augment files in the patch test) stays `todo` (D4 A). Line 13 (Issue #1 umbrella) is not changed by the builder.

## 8. Production touch points

1. No live write in this task: every gate is a test, a build, a `--dry-run` or a public GET.
2. **Unattended file write (new).** After merge, the scheduled `sync-meta.yml` run on `main` (03:00 UTC, 10:00 Asia/Bangkok) adds a row to `data/curated/patch-releases.json` on the first run that sees a new patch label. The existing "Commit and push data/curated changes" step commits it with the generated files; the Vercel redeploy then gives the Riot cron (04:17 UTC) the new label. Reversible by reverting the bot commit. The workflow file is not changed.
3. **New stop reason for the daily job.** On a day the feed reports a patch the file lacks, `sync:meta` also stops (nothing written, `sync-failure` issue) when `unit_detail` is unreachable, changes shape, reports another set, has no games for the label yet, or shows the label on its oldest day. On every other day nothing changes. A stop on patch day also holds back that day's tier lists until the next run or the hand row.
4. **Set name.** `sync:static` now writes `tft_sets.name` from MetaTFT's set name on both paths. Today: unchanged ("Set 19"). When MetaTFT gives Set 19 a title, the next daily run writes it, and `/`, `/comps`, `/tiers` and `/me` show it (the header pill still shows `Set 19`, `header-meta.ts:40`). On a MetaTFT lookup outage for a set CommunityDragon writes, the name for that run is CommunityDragon's, read as `Set <number>` when it is internal (D5 A).
5. Matches the Riot cron stores on a new patch before the row lands (release day until the next day's redeploy) carry the previous patch label until the owner runs `pnpm rederive --all`. Same as today with a hand row, minus the wait for a code task. `matches.patch` is not read by any stats query today (`src/lib/stats` has no patch filter).
6. No change to `.github/workflows/`, `vercel.json`, `next.config.ts`, Supabase schema, secrets or env. No `tft_sets.is_active` flip anywhere.

Pause-list hits: `scripts/sync-meta.ts`, `scripts/sync-static.ts`, `scripts/lib/meta-feed.ts`. Production touch points are not `none`. Strict review and the owner's Go at stop 2a are required.

### Owner decisions (stop 2a)

| # | Question | Options | Recommended |
|---|---|---|---|
| D1 | Where the release date comes from | A: MetaTFT's daily game counts: the first day with games; stop with the exact hand row when the patch shows on the oldest day covered (8 days today), which only happens after a week-long outage or a late rollover. B: the date the job first saw the label (no extra request, but 19.2 would read 2026-12-16, one day late, and release-day matches would stay on the old label for good). C: A, falling back to B's date with `"source":"first-seen"` instead of stopping (never stops, but after an outage the date can be a week late) | **A** |
| D2 | What `patch-consistency.test.ts` still guards | A: keep all three checks. Check 1 (brief vs feed) is the "write the brief" alarm and stays red on patch day until the brief is written; checks 2 and 3 now guard that the job added the row with the files, and that nobody edited the file wrongly. Messages name the data file. B: drop checks 2 and 3 as the job owns the rows (less red, but a job bug or a stop leaves matches mislabelled unseen) | **A** |
| D3 | The Set 17 and 18 rows | A: keep them in the data file. Live Set 18 matches still exist (Backlog line 41), and `pnpm rederive --all` would relabel them `18.?` without the rows; line 41 is reworded to drop them after the live delete. `SET_NAMES[18]` goes now: a Set 18 static sync is refused and MetaTFT names it "Enchanted Wilds" anyway. B: drop them now | **A** |
| D4 | Backlog line 42 (add `champion-bis.yaml` and `augment-tiers.yaml` to the patch test) | A: leave it out. `augment-tiers.yaml` already takes the feed's patch; `champion-bis.yaml` lagged on patch 19.2 because of its own per-champion vote (`scripts/sync-bis.ts:176-187`, Backlog line 37: recovered the next day, cause inferred, not fixed), so adding it would risk red CI on patch day for a reason T045 does not touch. Fix the vote first, then add both. B: fold it in now | **A** |
| D5 | The set name on the CommunityDragon path when MetaTFT's lookup is unavailable | A: CommunityDragon's own name for that run, `Set <number>` when internal (no extra database read; a titled set can show `Set N` for a day). B: keep the stored name (adds `name` to `storedSets()` and one more input) | **A** |
| D6 | Split | A: one task (about 370 changed lines plus two new files; one data contract). B: T045a release file and job, T045b set name | **A** |

## 9. Out of scope

- `.github/workflows/sync-meta.yml`: no change needed; its change check and `git add` already cover `data/curated/`.
- T046 (prepare-then-approve rollover). T045 is ready for it: T046's prepare step only has to run `sync:meta` for the new set once its static rows exist; `planPatchRelease` then adds `20.1`. T046 must not add a second release path.
- `src/lib/curated/header-meta.ts:40` (header shows `Set <id>`, not the stored name): a UI task if the owner wants the title in the header.
- The BIS patch vote and Backlog lines 37 and 42 (D4).
- Backlog line 41's live delete (owner, separate script); line 13 umbrella.
- Automatic `rederive` after a new row (a live write; stays owner-run).
- `docs/runbooks/set-19-rollover.md`, `context/roadmap.md`, `AGENTS.md`, `CLAUDE.md`, `src/lib/sync/derive.ts`, `scripts/sync-bis.ts`, `scripts/sync-openers.ts`, `data/curated/19/`, fixtures, `docs/audit/phase-report.md`.

### What happens when 20.1 appears

1. MetaTFT's feed switches to Set 20. The daily `sync:meta` stops at "Set 20 has no static data yet; run pnpm sync:static --set 20 first." (unchanged alarm, `sync-failure` issue). No release row is written, because `planPatchRelease` runs after that check.
2. The owner loads Set 20 (today: the runbook's `--allow-set-rollover` step; after T046: approve the prepared set).
3. The next `sync:meta` (the hand-started run or the next 03:00 UTC run) adds `{"set":20,"patch":"20.1","released":<first day with games>,"source":"metatft"}`, if 20.1's first day is still inside the counts' window (8 days). Otherwise it stops and prints that row with `"source":"hand"` for the owner to add.
4. Set 20 matches synced before the row lands are labelled `20.?`; `pnpm rederive --all` (owner) relabels them. `patch-consistency.test.ts` reads `data/curated/20/` and is green once the brief and the row exist.

### What still needs a hand edit after T045

- **Patch 19.3:** the owner-approved brief `data/curated/19/meta-notes.yaml` (check 1 is red until it exists; that is the alarm). Optional: `pnpm rederive --all` for matches synced before the row landed (about a day). A hand row only if the job could not date 19.3 (it missed the patch's first week). No code edit.
- **Set 20:** the rollover approval (owner); the brief `data/curated/20/meta-notes.yaml`; a hand `20.1` row only when the rollover comes more than about a week after 20.1's release. The set name needs nothing. No code edit.

## 10. Checks

- Rows re-checked: line 41 (Set 18 live rows; still todo, live rows exist per the row, so D3 A keeps the release rows and rewords the row), line 42 (BIS and augment files; confirmed `champion-bis.yaml:11` and `augment-tiers.yaml:10` carry `patch:`; left under D4 A), line 37 (`/bis` patch-day lag, done by recovery without a code change; the source of line 42), line 36 (19.2 mismatch, the hand-edit cost T045 removes), line 13 (umbrella; progress only).
- Citations opened: `patches.ts:1-45`; `patch-consistency.test.ts:1-85`; `derive.ts:96-108`; `derive.test.ts:1-12,80-108`; `cdragon.ts:118-140,252-300,425-440`; `cdragon.test.ts:1-30,155-200`; `metatft-static.ts:1-12,60-70,100-112,226-240`; `metatft-static.test.ts:1-20,105-125`; `__fixtures__/set19-sources.ts:8`; `scripts/lib/meta-feed.ts` (whole file); `scripts/lib/static-sources.ts:1-60`; `sync-static.ts:1-140`; `sync-meta.ts:28-128,140-205,1020-1195`; `seed-curated.ts:70-90`; `sync-bis.ts:19,51-52,152,170-187`; `rederive.ts:1-12`; `README.md:208-216`; `header-meta.ts:13,21,40-43`; `page.tsx:38-42`; `queries.ts` setName lines; `sync-meta.yml:1-7,76,95-120`; `ci.yml:1,54`; `set-19-rollover.md:147`; `architecture.md:388-391,628-650`; `roadmap.md:111-112,781`; `AGENTS.md`; `CLAUDE.md`; `task-ledger.md:5-52` and its tail; `AGY_LOG.md:1-45`; `tsconfig.json`; `git log` for `975f0bf`, `f4282a0`, `34457d4`; public MetaTFT lookups (18, 19, 20), `units` and `unit_detail` (read-only GETs, 2026-12-18).
- Scratch verification (copy of `fe23a5d` outside the repo, `node_modules` linked, no `.env*` copied): red `Test Files 3 failed | 2 passed (5)`, `Tests 16 failed | 64 passed (80)`; green 80/80; full suite 711/711 in 61 files; `next typegen`, tsc, eslint and knip exit 0; gate 6 probe printed `19.2 2026-12-15`, the 19.1 window message and the 19.3 "no games" message. tsx imports the JSON file (gate 6 ran through it). `pnpm build` and the dry runs were not run (Stage 01 rule; dry runs need `.env.local`).
- Pause-list hit: `scripts/sync-meta.ts`, `scripts/sync-static.ts`, `scripts/lib/meta-feed.ts`.

STATUS: T045 | SPEC DONE | workflow/stages/01_spec/output/task-T045-spec.md

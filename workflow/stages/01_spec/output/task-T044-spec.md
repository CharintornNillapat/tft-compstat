# T044 spec: set-agnostic static source, so the next set needs no set-number code edit

- Phase: 008 `phase-008-set-agnostic-rollover` (cut from `main` at `5e5f2b8`)
- Reviewer: TFT Strict Reviewer. Pause at stop 2a for the owner's Go: pause-list hits (`scripts/sync-static.ts`, `scripts/sync-meta.ts`, `AGENTS.md`) and Production touch points are not `none`.
- Owner order (seq 572, 2026-12-17): "ระบบเปลี่ยนเซ็ตอัตโนมัติ" (automatic set switching), after the earlier order to drop Set 18 and make the system support set changes going forward.
- This spec is T044 of a proposed three-task split (section 9, "Task split and order"). T044 is buildable on its own and needs no workflow change.

## 1. Goal

After T044 no static-data code names a set number. `pnpm sync:static` works the same way for Set 19, Set 20 and later:

1. The source follows availability, not a list. A run with no `--set` refreshes the **active** set; `--set N` targets N. The target is read from CommunityDragon when it lists the set, and from MetaTFT (with the TFT Academy cross-check) when it does not. `METATFT_STATIC_SETS` and its "switching back is an attended step" error are removed.
2. A set MetaTFT wrote moves back to CommunityDragon on its own once CommunityDragon lists it, but only when CommunityDragon has every champion and trait MetaTFT lists; otherwise the run stays on MetaTFT and names what is missing (D2).
3. When CommunityDragon lists a set newer than the active one, the daily run keeps refreshing the active set and prints the owner step. It never flips `tft_sets.is_active`; the rollover guard is unchanged (D3).
4. A CommunityDragon outage no longer fails the daily refresh of a set MetaTFT wrote (Backlog row 17, D4).
5. The T041 holder rule (a `unique` trait type that two or more shop champions carry is stored with no kind) runs on the CommunityDragon path too, from one shared function (Backlog row 35, D5).
6. `sync:meta` picks the augment source from the stored set itself, not from the list.

No live write in this task. The flip to a new set stays one owner step (`--allow-set-rollover`).

## 2. Target files

| Path | Change |
|---|---|
| `src/lib/static/sources.ts` | rewrite (section 5, full text); keep CRLF |
| `src/lib/static/sources.test.ts` | rewrite (section 6.1, full text); keep CRLF |
| `src/lib/static/trait-kinds.ts` | new (section 5, full text) |
| `src/lib/static/trait-kinds.test.ts` | new (section 6.2, full text) |
| `src/lib/static/cdragon.ts` | holder rule on the CommunityDragon path (section 5) |
| `src/lib/static/cdragon.test.ts` | one new test (section 6.3) |
| `src/lib/static/metatft-static.ts` | use the shared holder rule; header comment (section 5) |
| `scripts/sync-static.ts` | stored sets, CommunityDragon outage, switch-back load (section 5) |
| `scripts/sync-meta.ts` | augment source from the stored version (section 5) |
| `AGENTS.md` | line 19 only (section 7, docs) |
| `context/architecture.md` | lines 59, 389, 414 (insert after), 439 (one sentence), 444-445, 1030, 1351 (one sentence) |
| `docs/runbooks/set-19-rollover.md` | lines 83, 84, 149 |
| `AGY_LOG.md` | new T044 entry (newest first, template at the top) |
| `docs/audit/task-ledger.md` | new Phase 008 table with the T044 row; Backlog rows 17 and 35 marked done |

Not touched: `docs/audit/phase-report.md` (the Lead's uncommitted file), `.github/workflows/sync-meta.yml`, `src/lib/sync/patches.ts`, `data/curated/`, `scripts/lib/`, `context/roadmap.md`.

Line endings: keep each existing file's endings (CRLF: `sources.ts`, `sources.test.ts`, `cdragon.ts`, `metatft-static.ts`, `sync-static.ts`, `sync-meta.ts`, the runbook, `architecture.md`, `AGY_LOG.md`; LF: `cdragon.test.ts`). New files use LF. `git diff --stat` must show only changed lines, never a whole-file rewrite from an ending change (except the two full rewrites above).

## 3. Context to read

- `AGENTS.md` (gates, stop list, pause list), `CLAUDE.md` (log rules).
- `context/architecture.md` §4.8 "Static data sync" (lines 384-452), the augment paragraph at 1026-1031, §10 GitHub Actions paragraph (1351).
- `docs/runbooks/set-19-rollover.md` P4 (81-85) and Check (142-150).
- `AGY_LOG.md` entries T037 and T041 (the MetaTFT path and the holder rule).
- `src/lib/static/academy-check.ts:162-164` (`academyUnavailableOutcome`: a first load or flip fails without TFT Academy, a refresh of the active set warns). Read only.
- `scripts/lib/references.ts:29,67` (`setPatches` is `tft_sets.patch` by set, nulls left out). Read only.

## 4. Current behaviour (file:line, at 5e5f2b8)

- `src/lib/static/sources.ts:6`: `METATFT_STATIC_SETS = new Set([19])` is the one place a set number gates the source. `:30-37`: `--source metatft` refuses any set not on the list. `:39`: an explicit `--set` without `--source` always reads CommunityDragon. `:41-58`: the daily run (no `--set`) reads MetaTFT only for an active **listed** set that CommunityDragon does not list; `:42-48` throws "Set N is active and cleared for MetaTFT static data, but CommunityDragon V now lists it" once CommunityDragon lists it (switch back = a team task that edits the list). `:59`: every other daily run returns no set, which means CommunityDragon's **newest** set. `:63-65`: `augmentSource(setId)` is the same list.
- So at Set 20 today: the list must be edited before `--set 20 --source metatft` works, and once Set 19 is CommunityDragon-sourced again, CommunityDragon shipping Set 20 makes the daily run target Set 20 and fail on the rollover guard.
- `scripts/sync-static.ts:248-253`: CommunityDragon `content-metadata.json` and `en_us.json` are fetched unconditionally before the source is chosen, so a CommunityDragon outage fails the daily Set 19 refresh even though Set 19 is read from MetaTFT (Backlog row 17, confirmed).
- `scripts/sync-static.ts:201-207`: `activeSetId()` reads only the active id. `:254-263`: `chooseStaticSource`, then one loader. `:265-273`: the rollover guard (throws "Set rollover refused" when the snapshot's set is not the active one and `--allow-set-rollover` is absent) runs before the dry-run exit at `:275-278`. `:209-231`: `writeSnapshot` clears the old flag and upserts the snapshot's set as active.
- `src/lib/static/cdragon.ts:316`: on the CommunityDragon path the trait kind is `traitKinds.get(apiName) ?? null` from MetaTFT's lookup with no holder rule; `:319-322` warns for untyped traits. `src/lib/static/metatft-static.ts:131-148` has the T041 rule inline (warning "MetaTFT types X unique, but N shop champions carry it; its kind stays null.") and `:161` keeps those traits out of the "No trait type" warning (Backlog row 35, confirmed; the row cites `scripts/lib/meta-feed.ts:189-192`, where the kinds are parsed with no rule).
- The stored version tells the source: `cdragon.ts:21-25` (`cdragonPatch`) stores the CommunityDragon directory `X.Y` (`16.24`), and `metatft-static.ts:236-238` stores the Data Dragon version `X.Y.Z` (`16.24.1`, the version in every `data/curated/19/augment-tiers.yaml` icon URL). Data Dragon `api/versions.json` on 2026-12-17 starts `16.24.1`.
- `scripts/sync-meta.ts:921-924,976-978`: `planAugments` already has `version` (`setPatches.get(setId)`, `:918-919`) and picks MetaTFT or CommunityDragon augments by `augmentSource(setId)`. `:1072-1075`: "Set N has no static data yet" is thrown when the MetaTFT feed reports a set with no `tft_sets` row; that was the December 2026 alarm and stays the new-set alarm.
- `.github/workflows/sync-meta.yml:80,85`: the daily job runs `pnpm sync:static` (no flags), then `pnpm sync:meta --seed`. No change here.
- Other set-tied spots, kept for T045 or T046 (section 9): `src/lib/sync/patches.ts:21-27` (`PATCH_RELEASES`), `src/lib/static/cdragon.ts:130-133` (`SET_NAMES`; `setDisplayName` falls back to "Set N" for an internal `SetNN` name, `:135-138`), `data/curated/<setId>/meta-notes.yaml` (hand-written), `src/lib/curated/patch-consistency.test.ts` (newest folder), `scripts/sync-bis.ts:156` and `scripts/sync-openers.ts:56` (default set = newest stored, not active), the set-named runbook.
- Public read-only checks, 2026-12-17: CommunityDragon `latest` is `16.24.8469498` and `pbe` is `17.1.8488180`; both list standard sets 3, 7, 13 to 18, no Set 19. MetaTFT `TFTSet19_latest_en_us.json` 200, `TFTSet20_latest_en_us.json` 403.

## 5. Contracts and invariants

- No set number in `src/lib/static/sources.ts`, `scripts/sync-static.ts` or `scripts/sync-meta.ts` logic. `grep -rn "METATFT_STATIC_SETS\|augmentSource" src scripts AGENTS.md context docs/runbooks` gives 0 lines.
- A run with no `--set` targets the active set (CommunityDragon's newest only before the first sync, or with `--source cdragon` alone). So the daily job can never meet a rollover; the rollover guard (`sync-static.ts:265-273`, unchanged, still before the dry-run exit) is for explicit runs. `tft_sets.is_active` is never flipped without `--allow-set-rollover`.
- Source rule (pure, `chooseStaticSource`): explicit `--source` is honoured for any set (`metatft` needs `--set`). Otherwise: CommunityDragon reachable and lists the target: CommunityDragon (switch-back check when MetaTFT wrote the stored set). CommunityDragon reachable and does not list it: MetaTFT. CommunityDragon unreachable: MetaTFT only when MetaTFT wrote the stored target; anything else throws with "nothing written". CommunityDragon lists no standard set at all: throw.
- Which source wrote a stored set comes from `tft_sets.patch` shape only: `^\d+\.\d+$` CommunityDragon, `^\d+\.\d+\.\d+$` MetaTFT; any other shape throws (no fallback). No schema change.
- Switch-back: both snapshots are loaded; CommunityDragon is written only when `switchBackGaps(fromMetatft, fromCdragon)` is empty (champions and traits by `api_name`). Items are not compared: an item missing from the new pool goes `is_active = false` as on any patch.
- A first load or flip from MetaTFT still needs a reachable TFT Academy and 0 cross-check mismatches (`loadMetatft`, unchanged).
- Holder rule identical on both paths, one function, same warning text. On the CommunityDragon path it applies only when `traitKinds` is given (without a source, `kind` stays out of the rows as today).
- `sync:meta` reads augments from the source that wrote the set (`storedStaticSource(version)`), so icons and names stay on the same version directory as the champions.
- No hard-coded fallback, no new dependency, no workflow, schema, env or Vercel change.

### Exact source changes

**`src/lib/static/sources.ts`**: replace the whole file with (CRLF):

```ts
// Which static source a sync run reads. Pure: the caller passes in what it fetched.

export type StaticSource = "cdragon" | "metatft";

export function parseStaticSource(value: string | undefined): StaticSource | undefined {
  if (value === undefined || value === "cdragon" || value === "metatft") return value;
  throw new Error(`--source expects cdragon or metatft, got "${value}".`);
}

/**
 * The source that wrote a stored set, read from `tft_sets.patch`: the CommunityDragon path
 * stores its directory ("16.24"), the MetaTFT path the Data Dragon version ("16.24.1").
 * `sync:meta` reads the set's augments from the same source.
 */
export function storedStaticSource(patch: string): StaticSource {
  if (/^\d+\.\d+$/.test(patch)) return "cdragon";
  if (/^\d+\.\d+\.\d+$/.test(patch)) return "metatft";
  throw new Error(`Unrecognized game-data version "${patch}" in tft_sets.patch.`);
}

export type StaticChoice = {
  /** Undefined only when CommunityDragon's newest set is meant: a first sync, or `--source cdragon` alone. */
  setId?: number;
  source: StaticSource;
  notice?: string;
  /**
   * The set was written from MetaTFT and CommunityDragon now lists it. The caller loads both
   * and keeps CommunityDragon only when `switchBackGaps` is empty.
   */
  switchBack?: true;
};

/**
 * The source and set for one `sync:static` run. No set number lives here: a run with no
 * `--set` targets the active set, and the source follows what CommunityDragon lists. An
 * explicit `--source` is always honoured. Choosing never flips the active set; the rollover
 * guard in `scripts/sync-static.ts` still refuses that without `--allow-set-rollover`.
 */
export function chooseStaticSource(input: {
  set?: number;
  source?: StaticSource;
  activeSet: number | null;
  /** `tft_sets.patch` by set id, for every stored set that has one. */
  storedPatches: ReadonlyMap<number, string>;
  /** CommunityDragon's latest version (e.g. "16.24") and standard set numbers, or null when unreachable. */
  cdragon: { version: string; sets: readonly number[] } | null;
}): StaticChoice {
  const { set, source, activeSet, storedPatches, cdragon } = input;

  if (source === "metatft") {
    if (set === undefined) throw new Error("--source metatft needs --set <number>.");
    return { setId: set, source: "metatft" };
  }
  if (source === "cdragon") {
    if (!cdragon) throw new Error("CommunityDragon is unreachable, and --source cdragon was asked for; nothing written.");
    return set === undefined ? { source: "cdragon" } : { setId: set, source: "cdragon" };
  }

  const target = set ?? activeSet;
  const stored = target === null ? undefined : storedPatches.get(target);
  const wroteFromMetatft = stored !== undefined && storedStaticSource(stored) === "metatft";

  if (!cdragon) {
    if (target === null) throw new Error("CommunityDragon is unreachable, and no set is stored yet; nothing written.");
    if (!wroteFromMetatft) {
      throw new Error(`CommunityDragon is unreachable, and set ${target} was not written from MetaTFT; nothing written.`);
    }
    return {
      setId: target,
      source: "metatft",
      notice: `CommunityDragon is unreachable; reading set ${target} from MetaTFT, the source that wrote it.`,
    };
  }
  if (!cdragon.sets.length) throw new Error(`CommunityDragon ${cdragon.version} lists no standard sets; nothing written.`);
  if (target === null) return { source: "cdragon" };

  const newest = Math.max(...cdragon.sets);
  if (!cdragon.sets.includes(target)) {
    return {
      setId: target,
      source: "metatft",
      notice: `Reading set ${target} from MetaTFT: CommunityDragon ${cdragon.version} lists sets up to ${newest}.`,
    };
  }
  if (wroteFromMetatft) {
    return {
      setId: target,
      source: "cdragon",
      switchBack: true,
      notice:
        `CommunityDragon ${cdragon.version} now lists set ${target}, which MetaTFT wrote; ` +
        "switching back only if it has every champion and trait MetaTFT lists.",
    };
  }
  if (set === undefined && newest > target) {
    return {
      setId: target,
      source: "cdragon",
      notice:
        `CommunityDragon ${cdragon.version} lists set ${newest}, newer than the active set ${target}; the active set stays ${target}. ` +
        `Switching sets is an owner step: pnpm sync:static --set ${newest} --allow-set-rollover, once data/curated/${newest}/ is ready.`,
    };
  }
  return { setId: target, source: "cdragon" };
}

/**
 * The champions and traits of the MetaTFT snapshot that the CommunityDragon snapshot of the
 * same set lacks, sorted. Moving a set back to CommunityDragon is safe only when this is
 * empty: a missing api name would leave a row that comps, BIS lists and matches still use
 * but that no source refreshes.
 */
export function switchBackGaps(
  fromMetatft: { champions: readonly { api_name: string }[]; traits: readonly { api_name: string }[] },
  fromCdragon: { champions: readonly { api_name: string }[]; traits: readonly { api_name: string }[] },
): string[] {
  const champions = new Set(fromCdragon.champions.map((row) => row.api_name));
  const traits = new Set(fromCdragon.traits.map((row) => row.api_name));
  return [
    ...fromMetatft.champions.map((row) => row.api_name).filter((apiName) => !champions.has(apiName)),
    ...fromMetatft.traits.map((row) => row.api_name).filter((apiName) => !traits.has(apiName)),
  ].sort();
}
```

**`src/lib/static/trait-kinds.ts`** (new, LF):

```ts
// The T041 holder rule, shared by both static paths. Pure.

import type { TraitKind } from "./game";

/**
 * A unique trait belongs to one champion. Returns each trait typed `unique` that two or more
 * shop champions carry, with that count; the caller stores its kind as null and warns with
 * `contradictedUniqueWarning`. Both paths take trait types from MetaTFT's lookup.
 */
export function contradictedUniques(
  kinds: ReadonlyMap<string, TraitKind | null | undefined>,
  shopTraits: Iterable<readonly string[]>,
): Map<string, number> {
  const carriers = new Map<string, number>();
  for (const traits of shopTraits) {
    for (const trait of new Set(traits)) carriers.set(trait, (carriers.get(trait) ?? 0) + 1);
  }
  const contradicted = new Map<string, number>();
  for (const [apiName, kind] of kinds) {
    const carried = carriers.get(apiName) ?? 0;
    if (kind === "unique" && carried >= 2) contradicted.set(apiName, carried);
  }
  return contradicted;
}

export function contradictedUniqueWarning(apiName: string, carried: number): string {
  return `MetaTFT types ${apiName} unique, but ${carried} shop champions carry it; its kind stays null.`;
}
```

**`src/lib/static/cdragon.ts`**

1. After line 4 (`import { abilityText, itemText, matchLookupUnit, type LookupItem, type LookupUnit } from "./metatft-text";`), before `import { traitText } from "./trait-text";`, add:

```ts
import { contradictedUniques, contradictedUniqueWarning } from "./trait-kinds";
```

2. Delete lines 319-322:

```ts
  if (traitKinds) {
    const untyped = traits.filter((trait) => trait.kind === null).map((trait) => trait.api_name);
    if (untyped.length) warnings.push(`No trait type for ${untyped.join(", ")}; their kind stays null.`);
  }
```

3. Insert directly before `  if (plannerCodes) {` (line 362, after the `champions` map closes):

```ts
  if (traitKinds) {
    // The T041 holder rule, as on the MetaTFT path: a unique type that two or more shop
    // champions carry is contradicted by the data, so its kind is not stored.
    const contradicted = contradictedUniques(
      new Map(traits.map((trait) => [trait.api_name, trait.kind])),
      champions.map((champion) => champion.traits),
    );
    for (const trait of traits) {
      const carried = contradicted.get(trait.api_name);
      if (carried === undefined) continue;
      trait.kind = null;
      warnings.push(contradictedUniqueWarning(trait.api_name, carried));
    }
    const untyped = traits
      .filter((trait) => trait.kind === null && !contradicted.has(trait.api_name))
      .map((trait) => trait.api_name);
    if (untyped.length) warnings.push(`No trait type for ${untyped.join(", ")}; their kind stays null.`);
  }
```

**`src/lib/static/metatft-static.ts`**

1. Lines 1-2, replace:

```ts
// Builds a set's static snapshot from MetaTFT's lookup file, with Riot Data Dragon icons, for a
// set in METATFT_STATIC_SETS (sources.ts) that CommunityDragon does not list yet. Pure: no
```

with:

```ts
// Builds a set's static snapshot from MetaTFT's lookup file, with Riot Data Dragon icons, for a
// set CommunityDragon does not list yet (chooseStaticSource, sources.ts). Pure: no
```

2. Line 10, replace `import { AUGMENT_RARITIES, isChampionCost, isTraitKind, type ItemKind, type TraitKind, type TraitStyle } from "./game";` with:

```ts
import { AUGMENT_RARITIES, isChampionCost, isTraitKind, type ItemKind, type TraitStyle } from "./game";
```

3. After line 11 (`import { abilityText, itemText, lookupItemSchema, lookupUnitSchema } from "./metatft-text";`) add:

```ts
import { contradictedUniques, contradictedUniqueWarning } from "./trait-kinds";
```

4. Replace lines 135-149 (from `  const carriers = new Map<string, number>();` through `    return {` inside `data.traits.map`):

```ts
  const carriers = new Map<string, number>();
  for (const unit of playable) {
    for (const trait of new Set(unit.traitApiNames)) carriers.set(trait, (carriers.get(trait) ?? 0) + 1);
  }
  const contradicted = new Set<string>();
  const traits = data.traits.map((trait) => {
    const type = trait.type?.toLowerCase();
    let kind: TraitKind | null = type && isTraitKind(type) ? type : null;
    const carried = carriers.get(trait.apiName) ?? 0;
    if (kind === "unique" && carried >= 2) {
      warnings.push(`MetaTFT types ${trait.apiName} unique, but ${carried} shop champions carry it; its kind stays null.`);
      contradicted.add(trait.apiName);
      kind = null;
    }
    return {
```

with:

```ts
  const typed = new Map(
    data.traits.map((trait) => {
      const type = trait.type?.toLowerCase();
      return [trait.apiName, type && isTraitKind(type) ? type : null] as const;
    }),
  );
  const contradicted = contradictedUniques(typed, playable.map((unit) => unit.traitApiNames));
  for (const [apiName, carried] of contradicted) warnings.push(contradictedUniqueWarning(apiName, carried));
  const traits = data.traits.map((trait) => {
    const kind = contradicted.has(trait.apiName) ? null : (typed.get(trait.apiName) ?? null);
    return {
```

The rest of the map and line 161 (`!contradicted.has(trait.api_name)`) stay; `contradicted` is now a `Map`, and `has` works the same. The comment at 131-133 stays. Warning order is unchanged (traits in lookup order).

**`scripts/sync-static.ts`**

1. Lines 7-12, replace:

```ts
 * A set in `METATFT_STATIC_SETS` that CommunityDragon does not list yet is built from
 * MetaTFT's lookup with Data Dragon icons, and checked against TFT Academy before writing.
 *
 *   pnpm sync:static              newest standard set in the live game data
 *   pnpm sync:static --set 18     a specific set
 *   pnpm sync:static --set 19 --source metatft   a listed set, from MetaTFT
```

with:

```ts
 * No set number is written here. A set CommunityDragon does not list yet is built from
 * MetaTFT's lookup with Data Dragon icons, and checked against TFT Academy before writing
 * (`chooseStaticSource`, `src/lib/static/sources.ts`). Once CommunityDragon lists it, the
 * set moves back on its own if CommunityDragon has every champion and trait MetaTFT lists.
 *
 *   pnpm sync:static              the active set (CommunityDragon's newest before the first sync)
 *   pnpm sync:static --set 20     a specific set, from whichever source lists it
 *   pnpm sync:static --set 20 --source metatft   a specific set, from MetaTFT
```

2. Line 41, replace `import { chooseStaticSource, parseStaticSource } from "@/lib/static/sources";` with:

```ts
import { chooseStaticSource, parseStaticSource, type StaticChoice, switchBackGaps } from "@/lib/static/sources";
```

3. Replace lines 196-207 (the `activeSetId` doc comment and function):

```ts
/**
 * The set `tft_sets.is_active` currently points at, or null before the first sync.
 * Read on its own rather than inside `writeSnapshot` so the rollover check can run
 * during a dry run too.
 */
async function activeSetId(): Promise<number | null> {
  const row = must(
    await getSupabaseAdmin().from("tft_sets").select("id").eq("is_active", true).maybeSingle(),
    "active set",
  );
  return row?.id ?? null;
}
```

with:

```ts
/**
 * The set `tft_sets.is_active` points at (null before the first sync) and every stored
 * set's game-data version. Read on its own rather than inside `writeSnapshot` so the
 * source choice and the rollover check can run during a dry run too.
 */
async function storedSets(): Promise<{ active: number | null; patches: Map<number, string> }> {
  const rows = must(await getSupabaseAdmin().from("tft_sets").select("id, patch, is_active"), "tft_sets");
  return {
    active: rows.find((row) => row.is_active)?.id ?? null,
    patches: new Map(rows.flatMap((row) => (row.patch ? [[row.id, row.patch] as const] : []))),
  };
}

type CdragonLatest = { patch: string; data: CdragonTft };

/** CommunityDragon's latest TFT data, or null when it cannot be read (`chooseStaticSource` decides what that means). */
async function fetchCdragonLatest(): Promise<CdragonLatest | null> {
  try {
    const { version } = z
      .object({ version: z.string() })
      .parse(await getJson(`${CDRAGON_ORIGIN}/latest/content-metadata.json`));
    const patch = cdragonPatch(version);
    console.log(`Fetching CommunityDragon TFT data for game version ${patch}…`);
    return { patch, data: parseCdragonTft(await getJson(`${CDRAGON_ORIGIN}/${patch}/cdragon/tft/en_us.json`)) };
  } catch (error) {
    console.warn(`CommunityDragon unavailable (${(error as Error).message}).`);
    return null;
  }
}

/**
 * The snapshot for the chosen source. A switch back from MetaTFT loads both and keeps
 * CommunityDragon only when it has every champion and trait MetaTFT lists.
 */
async function loadChosen(choice: StaticChoice, cdragon: CdragonLatest | null, current: number | null): Promise<StaticSnapshot> {
  const { setId, source, switchBack } = choice;
  if (source === "metatft") return loadMetatft(setId!, current);
  if (!cdragon) throw new Error("CommunityDragon unavailable; nothing written.");
  const fromCdragon = await loadCdragon(cdragon.data, cdragon.patch, setId);
  if (!switchBack) return fromCdragon;
  const fromMetatft = await loadMetatft(setId!, current);
  const gaps = switchBackGaps(fromMetatft, fromCdragon);
  if (gaps.length) {
    console.warn(`Staying on MetaTFT for set ${setId}: CommunityDragon ${cdragon.patch} lacks ${gaps.join(", ")}.`);
    return fromMetatft;
  }
  console.log(`Switching set ${setId} back to CommunityDragon ${cdragon.patch}: it has every champion and trait MetaTFT lists.`);
  return fromCdragon;
}
```

(The `…` in the log line is the character the current line 252 already uses.)

4. Replace lines 248-263 (from `  const { version } = z` through line 263, `  const snapshot = source === "metatft" ? await loadMetatft(setId!, current) : await loadCdragon(data, patch, setNumber);`):

```ts
  const { version } = z
    .object({ version: z.string() })
    .parse(await getJson(`${CDRAGON_ORIGIN}/latest/content-metadata.json`));
  const patch = cdragonPatch(version);
  console.log(`Fetching CommunityDragon TFT data for game version ${patch}…`);
  const data = parseCdragonTft(await getJson(`${CDRAGON_ORIGIN}/${patch}/cdragon/tft/en_us.json`));
  const current = await activeSetId();
  const { setId, source, notice } = chooseStaticSource({
    set: setNumber,
    source: sourceArg,
    activeSet: current,
    cdragonSets: data.setData.filter((set) => set.mutator === `TFTSet${set.number}`).map((set) => set.number),
    cdragonVersion: patch,
  });
  if (notice) console.log(notice);
  const snapshot = source === "metatft" ? await loadMetatft(setId!, current) : await loadCdragon(data, patch, setNumber);
```

with:

```ts
  const cdragon = await fetchCdragonLatest();
  const { active: current, patches } = await storedSets();
  const choice = chooseStaticSource({
    set: setNumber,
    source: sourceArg,
    activeSet: current,
    storedPatches: patches,
    cdragon: cdragon && {
      version: cdragon.patch,
      sets: cdragon.data.setData.filter((set) => set.mutator === `TFTSet${set.number}`).map((set) => set.number),
    },
  });
  if (choice.notice) console.log(choice.notice);
  const snapshot = await loadChosen(choice, cdragon, current);
```

Everything from line 265 (`  const rollover = current !== null && current !== snapshot.set.id;`) to the end is unchanged.

**`scripts/sync-meta.ts`**

1. Line 102, replace `import { augmentSource } from "@/lib/static/sources";` with:

```ts
import { storedStaticSource } from "@/lib/static/sources";
```

2. Line 923, replace `    augmentSource(setId) === "metatft" ? fetchMetatftAugments(setId, version) : fetchCdragonAugments(setId, version),` with:

```ts
    storedStaticSource(version) === "metatft" ? fetchMetatftAugments(setId, version) : fetchCdragonAugments(setId, version),
```

3. Line 976, replace `        (augmentSource(setId) === "metatft"` with:

```ts
        (storedStaticSource(version) === "metatft"
```

Scratch check by the spec writer (copy outside the repo with these exact changes): `tsc --noEmit` clean, `eslint src/lib/static scripts` clean (0 warnings), full Vitest 697/697 in 60 files, knip exit 0 with no output.

## 6. Tests to add (write first, run red, then implement)

### 6.1 `src/lib/static/sources.test.ts` (rewrite, CRLF)

Replaces the file. The old "lists only Set 19" and "reads augments from MetaTFT only for a listed set" tests go with the list.

```ts
import { describe, expect, it } from "vitest";
import { chooseStaticSource, parseStaticSource, storedStaticSource, switchBackGaps } from "./sources";

const UP_TO_18 = [3, 7, 13, 14, 15, 16, 17, 18];
// Set 18 was written from CommunityDragon ("X.Y"), Set 19 from MetaTFT (Data Dragon "X.Y.Z").
const STORED = new Map([
  [18, "16.24"],
  [19, "16.24.1"],
]);

const choose = (input: Partial<Parameters<typeof chooseStaticSource>[0]> = {}) =>
  chooseStaticSource({ activeSet: 19, storedPatches: STORED, cdragon: { version: "16.24", sets: UP_TO_18 }, ...input });

describe("chooseStaticSource", () => {
  it("refreshes the active set from MetaTFT while CommunityDragon lacks it, for any set number", () => {
    expect(choose()).toStrictEqual({
      setId: 19,
      source: "metatft",
      notice: "Reading set 19 from MetaTFT: CommunityDragon 16.24 lists sets up to 18.",
    });
    expect(choose({ activeSet: 20, storedPatches: new Map([[20, "17.3.1"]]) })).toStrictEqual({
      setId: 20,
      source: "metatft",
      notice: "Reading set 20 from MetaTFT: CommunityDragon 16.24 lists sets up to 18.",
    });
  });

  it("refreshes an active set CommunityDragon wrote from CommunityDragon", () => {
    expect(choose({ activeSet: 18 })).toStrictEqual({ setId: 18, source: "cdragon" });
  });

  it("keeps the active set when CommunityDragon lists a newer one, and names the owner step", () => {
    expect(choose({ activeSet: 18, cdragon: { version: "17.1", sets: [...UP_TO_18, 20] } })).toStrictEqual({
      setId: 18,
      source: "cdragon",
      notice:
        "CommunityDragon 17.1 lists set 20, newer than the active set 18; the active set stays 18. " +
        "Switching sets is an owner step: pnpm sync:static --set 20 --allow-set-rollover, once data/curated/20/ is ready.",
    });
  });

  it("moves a set MetaTFT wrote back to CommunityDragon once it lists the set, behind the gap check", () => {
    expect(choose({ cdragon: { version: "17.2", sets: [...UP_TO_18, 19] } })).toStrictEqual({
      setId: 19,
      source: "cdragon",
      switchBack: true,
      notice:
        "CommunityDragon 17.2 now lists set 19, which MetaTFT wrote; " +
        "switching back only if it has every champion and trait MetaTFT lists.",
    });
  });

  it("reads CommunityDragon's newest set before the first sync", () => {
    expect(choose({ activeSet: null, storedPatches: new Map() })).toStrictEqual({ source: "cdragon" });
  });

  it("reads an explicit --set from CommunityDragon when it lists the set, else from MetaTFT", () => {
    expect(choose({ set: 18 })).toStrictEqual({ setId: 18, source: "cdragon" });
    expect(choose({ set: 20, storedPatches: new Map() })).toStrictEqual({
      setId: 20,
      source: "metatft",
      notice: "Reading set 20 from MetaTFT: CommunityDragon 16.24 lists sets up to 18.",
    });
  });

  it("honours an explicit --source for any set", () => {
    expect(choose({ source: "metatft", set: 18 })).toStrictEqual({ setId: 18, source: "metatft" });
    expect(choose({ source: "metatft", set: 21 })).toStrictEqual({ setId: 21, source: "metatft" });
    expect(choose({ source: "cdragon", set: 19 })).toStrictEqual({ setId: 19, source: "cdragon" });
    expect(choose({ source: "cdragon" })).toStrictEqual({ source: "cdragon" });
  });

  it("needs --set with --source metatft", () => {
    expect(() => choose({ source: "metatft" })).toThrowError("--source metatft needs --set <number>.");
  });

  it("falls back to MetaTFT when CommunityDragon is unreachable, only for a set MetaTFT wrote", () => {
    expect(choose({ cdragon: null })).toStrictEqual({
      setId: 19,
      source: "metatft",
      notice: "CommunityDragon is unreachable; reading set 19 from MetaTFT, the source that wrote it.",
    });
    expect(() => choose({ activeSet: 18, cdragon: null })).toThrowError(
      "CommunityDragon is unreachable, and set 18 was not written from MetaTFT; nothing written.",
    );
    expect(() => choose({ activeSet: null, storedPatches: new Map(), cdragon: null })).toThrowError(
      "CommunityDragon is unreachable, and no set is stored yet; nothing written.",
    );
    expect(() => choose({ source: "cdragon", cdragon: null })).toThrowError(
      "CommunityDragon is unreachable, and --source cdragon was asked for; nothing written.",
    );
  });

  it("stops when CommunityDragon lists no standard set", () => {
    expect(() => choose({ cdragon: { version: "17.1", sets: [] } })).toThrowError(
      "CommunityDragon 17.1 lists no standard sets; nothing written.",
    );
  });
});

describe("storedStaticSource", () => {
  it("reads the source that wrote a set from the shape of tft_sets.patch", () => {
    expect(storedStaticSource("16.24")).toBe("cdragon");
    expect(storedStaticSource("16.24.1")).toBe("metatft");
    expect(() => storedStaticSource("pbe")).toThrowError('Unrecognized game-data version "pbe" in tft_sets.patch.');
  });
});

describe("switchBackGaps", () => {
  const fromMetatft = {
    champions: [{ api_name: "DA_Ahri19" }, { api_name: "DA_Mel19" }],
    traits: [{ api_name: "DA_KDA19" }, { api_name: "DA_RB19" }],
  };

  it("names every MetaTFT champion and trait CommunityDragon lacks, sorted", () => {
    const fromCdragon = { champions: [{ api_name: "DA_Ahri19" }], traits: [{ api_name: "DA_RB19" }, { api_name: "DA_New19" }] };
    expect(switchBackGaps(fromMetatft, fromCdragon)).toStrictEqual(["DA_KDA19", "DA_Mel19"]);
  });

  it("is empty when CommunityDragon has them all", () => {
    expect(switchBackGaps(fromMetatft, fromMetatft)).toStrictEqual([]);
  });
});

describe("parseStaticSource", () => {
  it("accepts the two sources and nothing else", () => {
    expect(() => parseStaticSource("x")).toThrowError('--source expects cdragon or metatft, got "x".');
    expect(parseStaticSource(undefined)).toBeUndefined();
    expect(parseStaticSource("cdragon")).toBe("cdragon");
    expect(parseStaticSource("metatft")).toBe("metatft");
  });
});
```

Red on current code (exact reasons, scratch run):

| Test | Result on 5e5f2b8 |
|---|---|
| refreshes the active set from MetaTFT while CommunityDragon lacks it, for any set number | `TypeError: Cannot read properties of undefined (reading 'includes')` (old code reads `cdragonSets`) |
| refreshes an active set CommunityDragon wrote from CommunityDragon | `expected { source: 'cdragon' } to strictly equal { setId: 18, source: 'cdragon' }` |
| keeps the active set when CommunityDragon lists a newer one, and names the owner step | `expected { source: 'cdragon' } to strictly equal { setId: 18, source: 'cdragon', …(1) }` |
| moves a set MetaTFT wrote back to CommunityDragon once it lists the set, behind the gap check | `TypeError: Cannot read properties of undefined (reading 'includes')` |
| reads CommunityDragon's newest set before the first sync | passes (guard) |
| reads an explicit --set from CommunityDragon when it lists the set, else from MetaTFT | `expected { setId: 20, source: 'cdragon' } to strictly equal { setId: 20, source: 'metatft', …(1) }` |
| honours an explicit --source for any set | `Error: Set 18 is not cleared for MetaTFT static data (METATFT_STATIC_SETS in src/lib/static/sources.ts lists 19).` |
| needs --set with --source metatft | passes (guard) |
| falls back to MetaTFT when CommunityDragon is unreachable, only for a set MetaTFT wrote | `TypeError: Cannot read properties of undefined (reading 'includes')` |
| stops when CommunityDragon lists no standard set | throws `Cannot read properties of undefined` instead of the expected message |
| storedStaticSource: reads the source that wrote a set from the shape of tft_sets.patch | `TypeError: storedStaticSource is not a function` |
| switchBackGaps: names every MetaTFT champion and trait CommunityDragon lacks, sorted | `TypeError: switchBackGaps is not a function` |
| switchBackGaps: is empty when CommunityDragon has them all | `TypeError: switchBackGaps is not a function` |
| parseStaticSource: accepts the two sources and nothing else | passes (guard) |

### 6.2 `src/lib/static/trait-kinds.test.ts` (new, LF)

```ts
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
```

Red: the file fails to load, `Error: Cannot find module './trait-kinds'`.

### 6.3 `src/lib/static/cdragon.test.ts` (one test, LF)

Insert inside the `buildStaticSnapshot` describe block, directly before `  it("leaves kind out of the rows entirely without a source, so an upsert keeps stored types", () => {`:

```ts
  it("stores no kind for a unique type that two or more shop champions carry, with one warning (T041 rule)", () => {
    const shared = parseCdragonTft({
      ...fixture,
      setData: [{ ...set18, champions: [...set18.champions, champion("DA_18_Varus", "Varus", 4, ["Hunter"])] }],
    });
    const typed = buildStaticSnapshot(shared, {
      patch: PATCH,
      traitKinds: new Map([
        ["DA_18_Hunter", "unique"],
        ["DA_18_LuxUniqueTrait", "unique"],
      ]),
    });
    const kinds = Object.fromEntries(typed.traits.map((t) => [t.api_name, t.kind]));
    expect(kinds.DA_18_Hunter).toBeNull();
    expect(kinds.DA_18_LuxUniqueTrait).toBe("unique");
    expect(typed.warnings).toContain(
      "MetaTFT types DA_18_Hunter unique, but 2 shop champions carry it; its kind stays null.",
    );
    expect(typed.warnings).toContain(
      "No trait type for DA_18_Rival, DA_18_Blossom, DA_Riftbeast18, DA_18_Stargazer, DA_18_Stargazer_Wolf; their kind stays null.",
    );
  });
```

Red: `AssertionError: expected 'unique' to be null` (the CommunityDragon path stores the lookup's `unique` for a trait two shop champions carry).

Existing `src/lib/static/metatft-static.test.ts:75-93` (holder rule on the MetaTFT path, same warning text) must stay green unchanged; it guards the refactor.

## 7. Gates

Run from the repo root. The path has a space, so call tools through node.

1. Red first (tests only, before any source edit):
   `NO_COLOR=1 node node_modules/vitest/vitest.mjs run src/lib/static/sources.test.ts src/lib/static/trait-kinds.test.ts src/lib/static/cdragon.test.ts`
   Expect `Test Files 3 failed (3)` and `Tests 12 failed | 28 passed (40)` with the reasons in section 6.
2. Green after section 5: same command, `Test Files 3 passed (3)`, `Tests 43 passed (43)`. Then add `src/lib/static/metatft-static.test.ts` to the command: `Test Files 4 passed (4)`, `Tests 57 passed (57)`.
3. `pnpm check` (node forms: `node node_modules/next/dist/bin/next typegen`, `node node_modules/typescript/bin/tsc --noEmit`, `node node_modules/eslint/bin/eslint.js`, `NO_COLOR=1 node node_modules/vitest/vitest.mjs run`, `node node_modules/knip/bin/knip.js`): typecheck, lint and knip clean; test `697/697` in 60 files (690 in 59 at 5e5f2b8, plus 7 tests and 1 file).
4. `pnpm build` (`node node_modules/next/dist/bin/next build`): `Generating static pages (39/39)`, unchanged from T043 (no UI change).
5. Read-only dry runs on the branch (they read Supabase and public sources, write nothing, call no `/api/*`):
   - `node node_modules/tsx/dist/cli.mjs --conditions=react-server --env-file-if-exists=.env.local scripts/sync-static.ts --dry-run`
     Expect `Reading set 19 from MetaTFT: CommunityDragon <its current version> lists sets up to 18.`, `TFT Academy cross-check: 0 mismatches`, `Dry run: nothing written.`, exit code 0. If CommunityDragon lists Set 19 by then, expect instead the `now lists set 19, which MetaTFT wrote` line followed by either `Switching set 19 back to CommunityDragon` or `Staying on MetaTFT for set 19`, then `Dry run: nothing written.`; record which one in the build report.
   - `node node_modules/tsx/dist/cli.mjs --conditions=react-server --env-file-if-exists=.env.local scripts/sync-static.ts --set 18 --dry-run`
     Expect exit code 1 with `Set rollover refused: the active set is 19, the live game data is set 18.` (the guard still holds for explicit runs).
   - `node node_modules/tsx/dist/cli.mjs --conditions=react-server --env-file-if-exists=.env.local scripts/sync-meta.ts --dry-run`
     Expect `Augments for set 19 from MetaTFT's lookup (Data Dragon icons for N of M).` and exit code 0. `git status --short -- data/curated` stays empty.
   Never print or open `.env.local`; tsx loads it.
6. `grep -rn "METATFT_STATIC_SETS\|augmentSource" src scripts AGENTS.md context docs/runbooks` gives no output.
7. `git status --short` shows only the target files and the Lead's ` M docs/audit/phase-report.md`.
8. Zero em dashes in this task's new or changed text: on the added lines of every changed file, `git diff -U0 | grep '^+' | grep -c $'\u2014'` (bash) gives 0.

Not allowed in any gate: `seed:*`, `sync:*` without `--dry-run`, `--allow-set-rollover` without `--dry-run`, `riot:*`, `rederive`, `db:push`, any SQL, any call to production `/api/*`, starting any workflow.

### Docs replacement text

**`AGENTS.md` line 19** (pause-list file), replace with:

```markdown
- **Data sources:** CommunityDragon (static data), MetaTFT (meta tiers, comps, BIS, augments, tooltips; also static data for any set CommunityDragon does not list yet, cross-checked against TFT Academy, with Riot Data Dragon icons), Riot API (player match sync).
```

**`context/architecture.md`**

Line 59, replace with:

```markdown
| Static game data | CommunityDragon `cdragon/tft/en_us.json`; MetaTFT's set lookup for a set CommunityDragon does not list yet (§4.8) | Champion, trait and item names, costs, breakpoints, icons (§4.8) |
```

Line 389, replace with:

```markdown
- The set is the active one (`tft_sets.is_active`). Before the first sync, and for `--source cdragon` with no `--set`, it is the newest *standard* one, whose mutator is exactly `TFTSet<N>` (not `_PAIRS`, `_TURBO`, `_PVEMODE` or events). `--set N` overrides it (T044).
```

After line 414, insert:

```markdown
  - A trait the lookup types `unique` that two or more of the set's shop champions carry gets null and one warning per trait, the same holder rule as the MetaTFT path (T041; one function, `src/lib/static/trait-kinds.ts`, since T044).
```

Line 439, replace only this sentence:

```markdown
The alarm stays silent while CommunityDragon lacks the new set: in December 2026 the default run kept picking Set 18 and passed, and the daily job failed one step later in `sync:meta` ("Set 19 has no static data yet").
```

with:

```markdown
Since T044 a run with no `--set` targets the active set, so the daily job never meets a rollover: when CommunityDragon lists a newer set, it keeps refreshing the active one and prints `CommunityDragon <version> lists set N, newer than the active set M; the active set stays M.` with the owner step. The alarm for a new set is the next step, `sync:meta` ("Set N has no static data yet"), which fails the job as it did in December 2026.
```

Lines 444-445 (the two bullets starting "Used only for a set listed in" and "When CommunityDragon starts listing a set that is still on the list"), replace both with:

```markdown
- Chosen by `chooseStaticSource` (`src/lib/static/sources.ts`), with no set list since T044. A run with no `--set` targets the active set; `--set N` targets N. The target is read from CommunityDragon when it lists the set and from MetaTFT when it does not; an explicit `--source` is always honoured (`--source metatft` needs `--set`). A first load from MetaTFT still needs `--allow-set-rollover` and a reachable TFT Academy (below).
- Which source wrote a stored set is read from `tft_sets.patch`: `X.Y` is a CommunityDragon directory, `X.Y.Z` a Data Dragon version (`storedStaticSource`; any other shape stops the run). When CommunityDragon starts listing a set MetaTFT wrote, the run loads both and switches back only if CommunityDragon has every champion and trait MetaTFT lists (`switchBackGaps`); otherwise it prints `Staying on MetaTFT for set N`, names the missing api names and writes the MetaTFT data. When CommunityDragon is unreachable, a set MetaTFT wrote is read from MetaTFT with a notice; any other target stops with nothing written.
```

Line 1030, replace with:

```markdown
- For a set MetaTFT wrote (`tft_sets.patch` is a Data Dragon `X.Y.Z` version, `storedStaticSource`, §4.8), the augment names, rarities and icons come instead from MetaTFT's set lookup (`augments[]`, readable `rarity`) and Riot Data Dragon's `tft-augments.json` at that version. Those augments get no description: MetaTFT's curve-table text does not give reliable numbers. An augment with no Data Dragon icon gets `icon_url: null`.
```

Line 1351, replace only this sentence:

```markdown
The step does not pass `--allow-set-rollover`, so a set rollover fails the job rather than going live unattended (§4.8).
```

with:

```markdown
The step does not pass `--allow-set-rollover` and refreshes only the active set (T044), so a new set never goes live unattended; the job fails one step later in `sync:meta` until the owner rolls the set over (§4.8).
```

**`docs/runbooks/set-19-rollover.md`**

Line 83, replace with:

```markdown
- Path CD: once CommunityDragon lists Set 19 and Set 19 is active, the daily `pnpm sync:static` step refreshes Set 19 from CommunityDragon. Since T044 no code list gates this: a set MetaTFT wrote moves back to CommunityDragon on its own, but only if CommunityDragon has every Set 19 champion and trait MetaTFT lists (see Check).
```

Line 84, replace with:

```markdown
- Path T037: the daily run (no `--set`) refreshes the active set, and since T044 it reads MetaTFT for any set CommunityDragon does not list yet. It prints a line starting `Reading set 19 from MetaTFT`, runs the same TFT Academy cross-check and writes Set 19 again. No rollover happens, because the target is the active set, and the daily job never gets `--allow-set-rollover`. Check it right after L1 and before L2 with the daily command, read-only: `pnpm sync:static --dry-run`. Expect that line, `TFT Academy cross-check: 0 mismatches`, `Dry run: nothing written.` and exit code 0. If it fails, do not start L2: ask the team.
```

Line 149, replace with:

```markdown
- Path T037 only: since T044 the move back to CommunityDragon is automatic and checked. When CommunityDragon later ships Set 19, the daily run prints a line starting `CommunityDragon` and ending `now lists set 19, which MetaTFT wrote`, loads both sources and writes CommunityDragon's data only if it has every champion and trait MetaTFT lists (`Switching set 19 back to CommunityDragon`). Otherwise it prints `Staying on MetaTFT for set 19` with the missing names and writes MetaTFT's data again; send that line to the team. To preview it read-only, run `pnpm sync:static --dry-run`.
```

### Ledger and log

- `AGY_LOG.md`: a new entry at the top in the file's template, heading `## Task T044: Set-agnostic static source and daily refresh`, `AGY-Task: T044`, Date = build day, `Roadmap:` "none (owner request 2026-12-17, phase 008)", Scope "no set number in the static source choice; daily run refreshes the active set; automatic checked switch-back; CommunityDragon outage fallback for a MetaTFT set; shared holder rule". `Changes Delivered` lists sections 5 and 7 by file. `Gates` with the real numbers. `Not done`: T045 and T046 (section 9), and the `scripts/sync-static.ts:190-192` cross-check message (Backlog row 34, untouched). `Deployed: no`.
- `docs/audit/task-ledger.md`: add at the end

```markdown
## Phase 008: set-agnostic-rollover

| Task | Description | Status | Gate | Commit |
|---|---|---|---|---|
```

  with one T044 row (description from section 1, status `done`, the real gate numbers, commit left for the Lead). Backlog line 17 (T037 CommunityDragon outage) and line 35 (T041 holder rule on the CommunityDragon path) get status `done in Phase 008 (T044)`. Line 13 (Issue #1 umbrella) and line 24 (T039 seed gap) are not changed by the builder.

## 8. Production touch points

1. No live write in this task: every gate is a test, a build or a `--dry-run`.
2. After merge, the scheduled `sync-meta.yml` run on `main` (03:00 UTC, 10:00 Asia/Bangkok) runs the new `sync:static` unattended. Today's result is the same as before (Set 19 refreshed from MetaTFT, same rows); only the notice wording changes (a line starting `Reading set 19 from MetaTFT:` instead of `Refreshing active set 19 from MetaTFT:`).
3. **Automatic switch-back (D2).** On the first daily run after CommunityDragon lists Set 19 (not yet on 2026-12-17: `latest` and `pbe` both stop at 18), the job writes Set 19 from CommunityDragon without a person, if the gap check passes. Live effects in that run: `tft_sets.patch` changes from `X.Y.Z` to `X.Y`; champion, trait and item icon URLs move from Data Dragon to CommunityDragon; trait descriptions and effects are filled; items missing from CommunityDragon's pool go `is_active = false`; `revalidateSite(["static"])`; the next step, `sync:meta`, reads augments from CommunityDragon. No `is_active` flip. Under D2 B or C this becomes an owner step instead.
4. **CommunityDragon outage (D4).** For a set MetaTFT wrote, the daily job now refreshes from MetaTFT with a warning instead of failing and opening a `sync-failure` issue. For a set CommunityDragon wrote, it still fails.
5. **New set on CommunityDragon (D3).** The daily `sync:static` step no longer fails when CommunityDragon lists a newer set; it refreshes the active set and prints the owner step. The job still fails at `sync:meta` ("Set N has no static data yet") once MetaTFT reports the new set, which opens the `sync-failure` issue as before.
6. No change to `sync-meta.yml`, `vercel.json`, `next.config.ts`, Supabase schema, secrets or env. No `tft_sets.is_active` flip anywhere.

Pause-list hits: `scripts/sync-static.ts`, `scripts/sync-meta.ts`, `AGENTS.md` (line 19 only). Production touch points are not `none`. Strict review and the owner's Go at stop 2a are required.

### Owner decisions (stop 2a)

| # | Question | Options | Recommended |
|---|---|---|---|
| D1 | What replaces the `METATFT_STATIC_SETS` allow-list | A: nothing; MetaTFT is used for any set CommunityDragon does not list, and a first load or flip still needs `--allow-set-rollover`, a reachable TFT Academy and 0 cross-check mismatches. B: keep an allow-list, but derive it from `data/curated/<setId>/` existing (a new set without a folder could not load from MetaTFT even with the flag) | **A** |
| D2 | When CommunityDragon starts listing a set MetaTFT wrote | A: switch back automatically in the daily job, only when CommunityDragon has every champion and trait MetaTFT lists; otherwise stay on MetaTFT and name the gaps (touch point 3). B: never switch; MetaTFT stays the source for that set's life (simplest, but keeps empty trait descriptions and no augment text). C: stop the daily job as today, but with a set-agnostic message; the owner runs one `pnpm sync:static --set N --source cdragon` after comparing dry runs | **A** |
| D3 | How the daily `sync:static` reacts to a newer set on CommunityDragon | A: keep refreshing the active set and print the owner step; the alarm stays at `sync:meta` (no workflow change). B: throw in `sync:static` as soon as CommunityDragon lists a newer set (alarm one step earlier, but the old set stops refreshing) | **A** |
| D4 | Backlog row 17 (CommunityDragon outage fails the daily refresh) | A: fold in: fall back to MetaTFT only for a set MetaTFT wrote. B: leave the row open | **A** |
| D5 | Backlog row 35 (no holder rule on the CommunityDragon path) | A: fold in, one shared function for both paths. B: leave the row open | **A** |
| D6 | The split | A: T044 now (this spec), then T045 (patch labels and set name as data), then T046 (prepare-then-approve rollover in the daily job); section 9. B: one large task touching the workflow, seed and sync scripts at once | **A** |

## 9. Out of scope

- `.github/workflows/sync-meta.yml` and any new-set detection, prepare or approve step (T046).
- `src/lib/sync/patches.ts` (`PATCH_RELEASES`), `src/lib/curated/patch-consistency.test.ts`, `SET_NAMES` and `setDisplayName` in `cdragon.ts:130-138` (T045).
- `scripts/sync-static.ts:190-192` cross-check error message (Backlog row 34): same file, but a separate row.
- Backlog row 24 (T039 seed gap, `scripts/seed-curated.ts`): leave; it belongs with T046, which reseeds at the flip.
- Backlog row 13 (Issue #1 umbrella): not done (live Set 18 row deletion and T045/T046 remain); the Lead notes progress at record.
- Backlog row 33 (MetaTFT lookup tracks PBE), rows 38-42 (T043 follow-ups, Set 18 row deletion, BIS and augment files in patch-consistency).
- `scripts/sync-bis.ts:156`, `scripts/sync-openers.ts:56` default set (newest stored, not active): no change while no inactive newer set is stored; T046 must handle it.
- `writeSnapshot` (`sync-static.ts:209-231`), the rollover guard text, `scripts/lib/`, `scripts/seed-curated.ts`, `data/curated/`, Set 18 comments and fixtures, `context/roadmap.md`, `docs/audit/phase-report.md`.
- Renaming `docs/runbooks/set-19-rollover.md` (T046 writes the set-agnostic runbook).

### Task split and order (proposal, D6)

1. **T044 (this spec):** set-agnostic static source and daily refresh. Code only, no workflow change.
2. **T045: patch labels and set name without code edits.** Today every patch needs a `PATCH_RELEASES` row (`patches.ts:8`: "Add a row per patch") or CI goes red (`patch-consistency.test.ts` test 2) and matches get an `unknown` patch (`patchForMatch`, used by `derive.ts` on the Vercel cron). Move the release table to a data file the daily job appends to when the feed reports a new patch label (committed with `data/curated/`, imported at build). Owner decision then: the release date source. MetaTFT's `unit_detail` reports games per patch by relative day with an `updated` stamp (19.2 first appears 3 days back on 2026-12-17, consistent with the 2026-12-15 release), so an exact date looks derivable, unverified; the fallback is "first day the job saw the label" (up to one day late). Also take the set display name from MetaTFT `_metadata.setName` on both paths and drop `SET_NAMES` (needs `scripts/lib/meta-feed.ts`, pause list). Should land before Set 20, since it removes the per-patch code edit.
3. **T046: prepare-then-approve rollover (workflow, strict, Production checklist).** The daily job detects a new set (MetaTFT feed set greater than the active set), skips the steps that can only fail, loads the new set's static rows **inactive** (a `--prepare` mode: no flag change; items table has no `set_id`, so new items inserted inactive and existing items never updated), generates `data/curated/<new>/` and seeds it as not current (the T039 rule), keeps the old set serving, and opens a `set-rollover` issue. The owner approves with one `workflow_dispatch` input (for example `activate_set: 20`), which runs `sync:static --set N --allow-set-rollover` and reseeds. Folds in Backlog row 24. Replaces the set-19 runbook with `docs/runbooks/set-rollover.md`. Must also make `sync-bis.ts:156` and `sync-openers.ts:56` target the right set once an inactive newer set is stored.

Order: T044, then T045, then T046. T046 depends on T044's source choice; T045 is independent but removes the most frequent edit.

### What still needs the owner at Set 20

With T044 only:
1. The `sync-failure` issue from `sync:meta` ("Set 20 has no static data yet") is the signal.
2. Read-only rehearsal: `pnpm sync:static --set 20 --dry-run --allow-set-rollover` (source picked automatically; TFT Academy cross-check must show 0 mismatches).
3. The flip, owner only, outside 09:30 to 10:45 Asia/Bangkok: `pnpm sync:static --set 20 --allow-set-rollover`, then start `sync-meta.yml` by hand on `main` to generate `data/curated/20/`.
4. A team task with a **hand-written brief**: `data/curated/20/meta-notes.yaml` (owner-approved text) and, until T045, a `PATCH_RELEASES` row `{ set: 20, patch: "20.1", released: <date> }`; without both, `patch-consistency.test.ts` turns CI red and the header shows no brief.
5. Optional: `pnpm riot:purge` for old-set matches (T038 runbook L3).

With T044 to T046: the owner reviews the prepared Set 20 preview, approves one `workflow_dispatch` input, and approves the Set 20 brief text, which stays a hand-written brief task each patch. Nothing else needs a code edit.

## 10. Checks

- Rows re-checked: line 17 (T037 outage; confirmed, `sync-static.ts:248-253` fetch CommunityDragon before choosing; fixed under D4 A), line 35 (holder rule; confirmed, `cdragon.ts:316` and `scripts/lib/meta-feed.ts:189-192` carry no rule; fixed under D5 A), line 24 (T039 seed gap; confirmed in `scripts/seed-curated.ts`, left for T046), line 13 (umbrella; progress only), line 34 (`sync-static.ts:190-192`, confirmed, left).
- Citations opened: `sources.ts:1-65`; `sources.test.ts:1-66`; `sync-static.ts:1-53,55-207,209-289`; `sync-meta.ts:102,860-990,1060-1080`; `cdragon.ts:1-14,15-30,130-138,268-330,330-372,410-428`; `cdragon.test.ts:1-118,179-267`; `metatft-static.ts:1-30,100-165,228-245`; `metatft-static.test.ts:70-95`; `academy-check.ts:162-164`; `scripts/lib/meta-feed.ts:180-196`; `scripts/lib/references.ts:29,67`; `scripts/lib/db.ts` (`must`); `src/lib/supabase/types.ts:468-480` (`tft_sets.patch` is `string | null`); `patches.ts:8,21-45`; `patch-consistency.test.ts`; `sync-meta.yml:3-28,73-90`; `set-19-rollover.md:76-90,142-160`; `architecture.md:57-60,384-452,1026-1032,1351`; `AGENTS.md:15-21,37-48`; `task-ledger.md:11-45`; `AGY_LOG.md:1-30`; `package.json` scripts; public CommunityDragon `latest` and `pbe` metadata and `en_us.json`, MetaTFT `TFTSet19`/`TFTSet20` lookups and `unit_detail`, Data Dragon `versions.json` (read-only GETs, 2026-12-17).
- Scratch verification (copy outside the repo, node_modules linked, deleted afterwards): red `Test Files 3 failed (3)`, `Tests 12 failed | 28 passed (40)`; green 43/43 (57/57 with `metatft-static.test.ts`); full suite 697/697 in 60 files; tsc clean; eslint on `src/lib/static` and `scripts` clean; knip exit 0. `pnpm build` and the dry runs were not run (Stage 01 rule; dry runs need `.env.local`).
- Pause-list hit: `scripts/sync-static.ts`, `scripts/sync-meta.ts`, `AGENTS.md`.

STATUS: T044 | SPEC DONE | workflow/stages/01_spec/output/task-T044-spec.md

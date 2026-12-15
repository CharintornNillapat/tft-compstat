# T039 spec: stop `sync:meta` mapping `DA_Sona19` to Leona, accept `+` in augment api names, so runbook L2 passes on Set 19

Phase 002 (`phase-002-set-19-only`). Strict. Pause after spec (stop 2a). Fixes ledger Backlog row 16 (`docs/audit/task-ledger.md:16`). Every live step is the owner's and comes after merge (runbook L2).

## 1. Goal

Runbook L2 (the daily job started by hand) must get through `sync:meta --seed` on Set 19. Today `sync:meta` stops with 2 problems and writes nothing: it rates Leona twice because it "corrects" MetaTFT's `DA_Sona19` to `DA_Leona19`, and the Set 19 augment `DA_AllThatShimmers+` breaks the api_name rule. Fix both. Also fix the failure that comes right after them: the seed refuses to run because the new Set 19 tier lists and the old Set 18 tier lists both say `current: true`.

### Evidence gathered for this spec (2026-12-15, read-only)

- `pnpm sync:meta --dry-run` on this branch exits 1 with exactly these 2 problems:
  - `champion-tiers.yaml:37:7 tiers.A[5]: DA_Leona19 is already listed at tiers.S[0]`
  - `augment-tiers.yaml:258:15 augments[49].api_name: must be an api_name like DA_18_Ashe`
  - The same run printed `resolved "DA_Sona19" to DA_Leona19`, 4 other unknown names skipped, 25 comps validated with no issue, and 360 augments.
- MetaTFT's Set 19 unit feed has 95 rows. 90 are the shop units of cost 1 to 5 that `sync:static` stores. The other 5 are `DA_BaronNashor19`, `DA_Rakan19`, `DA_Smeech19`, `DA_Sona19` (all cost 7 in MetaTFT's lookup) and `TFT19_Seraphine` (cost 2, not a shop unit). None of them is in `champions`.
- `DA_Sona19` and `DA_Leona19` have keys `dasona19` and `daleona19`: Levenshtein distance 2, inside the near-miss limit `max(2, floor(8 / 5)) = 2`. So it is a near-miss guess onto a unit the feed already lists exactly.
- MetaTFT's Set 19 lookup lists 372 augments. Only `DA_AllThatShimmers+` ("All That Shimmers+", Gold) fails `^[A-Za-z0-9_]+$`, and `+` is the only extra character. The base `DA_AllThatShimmers` ("All That Shimmers", Gold) also exists, so stripping the `+` would make a duplicate. No item name in the item feed (146 rows) or the lookup fails the rule.
- Data Dragon 16.24.1 names the icon `DA_AllThatShimmers+.png`. Fetching `.../img/tft-augment/DA_AllThatShimmers+.png` answers **403**, and `.../DA_AllThatShimmers%2B.png` answers 200 (13,218 bytes). The CDN reads a raw `+` as a space. In the same Data Dragon version, `encodeURIComponent` changes 0 of 94 champion, 0 of 171 item and 0 of 50 trait file names, and 1 of 345 augment file names (this one).
- `pnpm sync:bis --dry-run` on this branch exits 0 for Set 19 (90 champions, 62 with a build) and ends `--dry-run: data/curated/19/champion-bis.yaml not written.` `sync:openers --dry-run` cannot run locally yet: it needs `data/curated/19/comps`, which only `sync:meta` writes (`scripts/sync-openers.ts:61-64`).
- Comp slugs: the 25 Set 19 comp slugs from the dry run share none of the 29 slugs in `data/curated/18/comps/`, so `checkCompSet` passes.

### Decisions for the owner at stop 2a

The builder builds every option marked (Recommended) unless the owner picks otherwise at stop 2a. Any other pick sends this spec back to Stage 01 for an amendment first.

| # | Decision | A (Recommended) | B | C |
|---|---|---|---|---|
| D1 | How `sync:meta` resolves a feed name that is not an exact api name | Keep the exact match. Otherwise correct a name only when exactly one stored api name differs from it in case or punctuation alone (`da_18_ashe` to `DA_18_Ashe`), and never onto a name the feed itself lists or another row was already corrected to. No display-name match and no edit-distance guess. Everything else is skipped and reported, never a failure. Reason: the feed already sends api names, so a real rename is a case or punctuation change; a 2-letter guess is how Sona became Leona. | Keep today's near-miss guess and only add the guard "never onto a name the feed lists exactly". Fixes Sona, but a cost 7 unit whose name is 2 letters from a unit the feed does not list (a unit with too few games) would still be rated as that unit. | Fail the run on any unknown name. The 5 Set 19 units sync:static does not store would fail L2 every day. |
| D2 | `+` in augment api names | An augment-only rule allowing 1 to 3 `+` at the end (`^[A-Za-z0-9_]+\+{0,3}$`), used for `augments[].api_name` and for comp augment picks. Champion and item names keep the strict shared rule. Data Dragon icon file names are percent-encoded, so the icon URL is `.../DA_AllThatShimmers%2B.png` (200), not the raw `+` (403). No DB, route or URL path holds an augment api name (they live in the build-time YAML and are used only as React keys). | Widen the shared rule for every api name (champions, items, tier lists, comps, openers, BIS). No real champion or item needs it, and those names go into the DB and URL search params. | Skip augments with a `+` and print a note. The page loses a real Gold augment, and comp picks that name it are dropped. |
| D3 | The next failure: two `current: true` tier lists per kind (Set 18 and the new Set 19) | `seed:curated` reads the active set (`tft_sets.is_active`). A list flagged current in another set's folder is seeded as not current, with one printed line per list. With no active set, flags stay as written. Two current lists inside one set still fail. No YAML is edited. | The highest set folder wins, no DB read. After a rollback to Set 18 (runbook "Rollback") the site would show the Set 19 list while Set 18 is active. | Hand-edit `current: false` into the two Set 18 tier files in this task. Simple, but touches curated YAML, which this task keeps untouched, and every later rollover needs the same edit. |
| D4 | Rehearse the steps after `sync:meta` (seed, BIS, openers) before the owner's L2 rerun | The builder rehearses in a throwaway copy of the working tree outside the repo: `sync:meta` with no `--seed` (writes only into the copy), then `seed:curated --dry-run`, `sync:bis --dry-run`, `sync:openers --dry-run`, then deletes the copy. These read live Supabase with the existing `.env.local` (the builder never opens or prints it) and public MetaTFT data; nothing is written outside the copy. Needs the owner's Go at stop 2a. | Repo dry runs only (`sync:meta --dry-run`, `seed:curated --dry-run`, `sync:bis --dry-run`). The openers step stays unrehearsed until L2. | No rehearsal; the owner's L2 rerun is the first test. |

Decided in this spec, not an owner choice: the resolver moves from `scripts/sync-meta.ts` into `src/lib/curated/meta-sync.ts` so Vitest can test it (the script runs `main()` on import, `scripts/sync-meta.ts:1234`), and the skip message no longer tells the owner to run `sync:static` for units it will never store.

## 2. Target files

```
src/lib/curated/meta-sync.ts
src/lib/curated/meta-sync.test.ts
scripts/sync-meta.ts
src/lib/curated/schemas.ts
src/lib/curated/augment-tiers.test.ts
src/lib/curated/augment-sync.test.ts
src/lib/static/metatft-static.ts
src/lib/static/metatft-static.test.ts
src/lib/curated/validate.ts
src/lib/curated/validate.test.ts
scripts/seed-curated.ts
scripts/lib/references.ts
docs/runbooks/set-19-rollover.md
context/architecture.md
AGY_LOG.md
```

No new file, dependency or migration. No `data/curated/` file, no `src/app/` file, no workflow file. The rehearsal copy (D4 A) lives outside the repo and is deleted.

## 3. Context to read

- `context/architecture.md`: tier list YAML contract (lines 687 to 700), "Seed script steps" (lines 744 to 759), §7.1 "What is rated" and "Guardrails" (lines 812 to 835), §4.8 MetaTFT source and Data Dragon icons (lines 444 to 448), §7.5 "The file" (lines 1063 to 1069).
- `docs/runbooks/set-19-rollover.md`: L2 (lines 112 to 120), Check (lines 140 to 147), If L2 fails (lines 149 to 151), Rollback (lines 153 to 164).
- `AGY_LOG.md`: Conventions (lines 5 to 24) and the T038 entry (from line 28) for the entry shape.
- `node_modules/next/dist/docs/`: none (no App Router, caching or build change).

## 4. Current behaviour

D1, resolver:
- `scripts/sync-meta.ts:218-246` `resolveRows`: an exact `candidates.has` wins; otherwise `suggestApiNames` (`:231`) is trusted when it returns one name (`:232-237`), and the result is recorded in `corrected`.
- `src/lib/curated/validate.ts:149-168` `suggestApiNames`: exact key match on api name or display name (`:158`), else the nearest name within `Math.max(2, Math.floor(target.length / 5))` (`:163`). Nothing checks whether that name is already a feed row.
- `scripts/sync-meta.ts:1131` passes every stored champion of every set as candidates; `:1134-1135` keeps set-19 shop units only. So `DA_Sona19` becomes `DA_Leona19`, passes `keep`, and Leona is rated twice; `validateTierList` rejects the duplicate (`src/lib/curated/validate.ts:226-229`), and `scripts/sync-meta.ts:1183-1187` aborts with nothing written.
- `scripts/sync-meta.ts:347-354` prints each correction and the unknown names with "Not in the static tables. Run pnpm sync:static if the patch added them."
- `src/lib/static/metatft-static.ts:112` stores only shop units of cost 1 to 5, so the 4 cost 7 units and `TFT19_Seraphine` are never in `champions`.
- `scripts/sync-meta.ts:11-16` (header) and `context/architecture.md:823-825` describe the near-miss guess.
- `suggestApiNames` is also used by `src/lib/curated/bis.ts:95` and `src/lib/curated/opener-validation.ts:67`, only for "Did you mean" text. They stay as they are.

D2, `+` in augment names:
- `src/lib/curated/schemas.ts:57-59`: the one shared `apiName` rule `^[A-Za-z0-9_]+$`. `augmentSchema.api_name` uses it (`:344`), and so do comp augment picks (`:371`).
- `scripts/sync-meta.ts:1181` runs `parseAugmentTiers` on the generated text before writing, so the rule aborts the whole run.
- `src/lib/static/metatft-static.ts:36-38` `ddragonIconUrl` puts the file name into the URL as is; `:52` uses it for every Data Dragon icon; `:246` gives augments that URL.
- `src/lib/curated/schemas.ts:336-341` `iconUrl` allows any character but `?` in the path, so both `+` and `%2B` pass. `next.config.ts:11` allows `ddragon.leagueoflegends.com` with `pathname: "/cdn/*/img/**"`.
- The augment api name is used in the UI only as a React key (`src/components/augment-board.tsx:106`, `src/components/comp-augments.tsx:20`). Augments are not in the DB.
- `src/lib/curated/augment-sync.ts:111-117` `augmentFamily` already strips a trailing `+` from display names when picking comp augments, so `+` variants are a known Riot naming pattern.

D3, two current lists:
- `scripts/sync-meta.ts:278-279`: a new file becomes the current list (`existing?.current ?? true`). `data/curated/19/` does not exist yet, so both Set 19 files are written with `current: true`.
- `data/curated/18/champion-tiers.yaml:13` and `data/curated/18/item-tiers.yaml:13` say `current: true`.
- `scripts/seed-curated.ts:78-101` reads every set folder; `:230-237` validates the lists and runs `checkTierListSet`; `src/lib/curated/validate.ts:260-282` allows one current list per kind across all files; `scripts/seed-curated.ts:248-253` stops with "N problems; nothing was written". So after D1 and D2, L2 fails in the seed step with 2 problems.
- The DB allows one current list per kind (`supabase/migrations/20260911120000_init.sql:80`), the site shows that one (`src/lib/curated/queries.ts:104-123`), and `scripts/seed-curated.ts:153-160` `makeCurrent` clears the old one first. `scripts/seed-curated.ts:119` writes `is_current: false` for a list that is not current.
- `scripts/lib/references.ts:35` reads `tft_sets` `id, patch` only, not `is_active`. `supabase/migrations/20260911120000_init.sql:36-38`: `is_active` with a unique partial index (at most one active set).

D4, next steps of L2:
- `.github/workflows/sync-meta.yml:79-108`: `sync:static`, `sync:meta --seed`, `sync:bis`, `sync:openers`, a change check, `pnpm build`, then the commit (`:110`). The seed writes Supabase before BIS, openers and the build.
- `scripts/sync-openers.ts:56` and `:61-64` pick the highest set and throw when `data/curated/<set>/comps` is missing; `:226-229` is its dry run.

## 5. Contracts and invariants

- Zero hardcoded champion, item or set fallbacks (`AGENTS.md:65`). No api name, cost or set number appears in the resolver, the schema rule or the seed rule.
- `tier_lists_one_current_per_kind_idx` (`init.sql:80`) stays: one current list per kind. The seed still clears the old current list before setting the new one.
- `tft_sets.is_active` is read, never written. Nothing flips the active set.
- Champion and item api names keep `^[A-Za-z0-9_]+$` (tier lists, comps, openers, BIS). Only augment api names take the new rule.
- Generated files are still checked by the same validators before any write (`validateTierList`, `validateCompPlans`, `parseAugmentTiers`). Nothing is written on any issue.
- `curated/` YAML and the DB are not touched by this task.
- Cache tags unchanged (`tiers`, `comps`).

### Builder steps (exact changes)

### 5.1 Resolver (D1 A)

In `src/lib/curated/meta-sync.ts`, insert this block right after the `ThinRow` type (after line 29):

```ts
/** What `resolveFeedRows` did with the feed's names. */
export type Resolution = {
  rows: MetaRow[];
  /** Feed name to api name, where the two differed in case or punctuation only. Printed so a rename is visible. */
  corrected: { from: string; to: string }[];
  /** Feed rows with no safe match in the static tables, in feed order. */
  unknown: string[];
  /** Rows that resolved but are deliberately not rated (wrong set, summon, wrong kind). */
  excluded: number;
};

/** Lowercase letters and digits only: `DA_18_Ashe` and `da-18-ashe` share a key. */
const nameKey = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

/**
 * Feed names to `api_name`s, dropping anything a tier list has no business listing.
 * An exact match wins. Otherwise a name is corrected only when exactly one stored api
 * name has the same letters and digits, and that name is neither a feed row itself nor
 * already taken by another correction. No display-name or edit-distance guess: MetaTFT's
 * `DA_Sona19` (a unit the static tables do not store) is two letters from `DA_Leona19`,
 * and guessing there rated Leona twice. Anything else is reported and skipped.
 */
export function resolveFeedRows(
  rows: readonly MetaRow[],
  candidates: ReadonlyMap<string, unknown>,
  keep: (apiName: string) => boolean,
): Resolution {
  const listed = new Set(rows.map((row) => row.apiName));
  const byKey = new Map<string, string[]>();
  for (const apiName of candidates.keys()) {
    const key = nameKey(apiName);
    byKey.set(key, [...(byKey.get(key) ?? []), apiName]);
  }

  const resolved: MetaRow[] = [];
  const corrected: Resolution["corrected"] = [];
  const unknown: string[] = [];
  let excluded = 0;
  for (const row of rows) {
    let apiName = row.apiName;
    if (!candidates.has(apiName)) {
      const matches = byKey.get(nameKey(apiName)) ?? [];
      const match = matches.length === 1 ? matches[0]! : undefined;
      if (match === undefined || listed.has(match) || corrected.some((entry) => entry.to === match)) {
        unknown.push(row.apiName);
        continue;
      }
      apiName = match;
      corrected.push({ from: row.apiName, to: apiName });
    }
    if (!keep(apiName)) {
      excluded++;
      continue;
    }
    resolved.push({ apiName, places: row.places });
  }
  return { rows: resolved, corrected, unknown, excluded };
}
```

In `scripts/sync-meta.ts`:

1. Replace the header lines 11 to 16 with:

```ts
 * The feed reports `api_name`s and an eight-bucket placement histogram, so average
 * placement is computed rather than scraped and no display-name lookup is needed in
 * the happy path. Names are still resolved against `champions` / `items` before
 * anything is written, by `resolveFeedRows`: an exact match wins, a name that differs
 * from exactly one stored api name in case or punctuation only is corrected, and
 * anything else (a summon, a unit `sync:static` does not store such as a cost 7 one,
 * or a unit the patch added) is reported and skipped. No edit-distance guess is made.
```

2. In the `@/lib/curated/meta-sync` import (lines 33 to 47) add `resolveFeedRows,` after `readExistingTierList,` and `type Resolution,` after `type RankedEntry,`.
3. Delete `  suggestApiNames,` (line 91) from the `@/lib/curated/validate` import.
4. Delete the local `Resolution` type and `resolveRows` (lines 203 to 246, from `type Resolution = {` through the closing `}` of `resolveRows`).
5. Line 275 becomes:

```ts
  const resolution = resolveFeedRows(feed.rows, input.candidates, input.keep);
```

6. Replace lines 350 to 355 (the `if (plan.resolution.unknown.length) {` block) with:

```ts
  if (plan.resolution.unknown.length) {
    console.log(
      `  skipped ${plural(plan.resolution.unknown.length, "unknown name")}: ${plan.resolution.unknown.join(", ")}` +
        "\n    Not in the static tables: a summon, a unit sync:static does not store (such as a cost 7 one)," +
        "\n    or a unit the patch added (then run pnpm sync:static). A similar name is never used instead.",
    );
  }
```

Drop any import that becomes unused (lint gate). `suggestApiNames` stays exported from `validate.ts` (used by `bis.ts`, `opener-validation.ts` and the seed's "Did you mean").

### 5.2 Augment api names and icons (D2 A)

In `src/lib/curated/schemas.ts`, insert after line 61 (after `apiNameList`):

```ts
/**
 * Augments only: Riot names an upgraded augment with a trailing "+" (`DA_AllThatShimmers+`
 * next to `DA_AllThatShimmers`), so up to three are allowed at the end. Champion and item
 * names keep the stricter rule above: they reach the DB and URL search params.
 */
const augmentApiName = z
  .string({ error: "must be an augment api_name string" })
  .regex(/^[A-Za-z0-9_]+\+{0,3}$/, "must be an augment api_name like DA_PandorasBench or DA_AllThatShimmers+");
```

Then line 344 becomes `  api_name: augmentApiName,` and line 371 becomes `          .array(augmentApiName, { error: "must be a list of augment api_names" })`.

In `src/lib/static/metatft-static.ts`, replace lines 36 to 38 with:

```ts
/**
 * The file name is percent-encoded: the CDN reads a raw "+" as a space and answers 403
 * (`DA_AllThatShimmers+.png`, checked 2026-12-15), while `%2B` loads.
 */
export function ddragonIconUrl(version: string, group: DdragonGroup, file: string): string {
  return `https://ddragon.leagueoflegends.com/cdn/${version}/img/${group}/${encodeURIComponent(file)}`;
}
```

### 5.3 Current list follows the active set (D3 A)

In `scripts/lib/references.ts`:
- Line 35: select `"id, patch, is_active"` instead of `"id, patch"`.
- Add to the `References` type, after `setPatches` (line 29):

```ts
  /** The set `tft_sets.is_active` marks; a unique index allows one at most. */
  activeSetId: number | undefined;
```

- Add to the returned object, after `setPatches` (line 65):

```ts
    activeSetId: sets.find((s) => s.is_active)?.id,
```

In `src/lib/curated/validate.ts`, insert right before `checkTierListSet` (before line 259):

```ts
/**
 * The site shows one current list per kind, and it must be the active set's. A
 * `current: true` in another set's folder (Set 18's files after the switch to Set 19)
 * is seeded as not current and reported, so a set switch needs no hand edit of the old
 * files. With no active set the flags stay as written.
 */
export function currentListsForActiveSet(
  lists: readonly SeedTierList[],
  activeSetId: number | undefined,
): { lists: SeedTierList[]; notes: string[] } {
  const notes: string[] = [];
  const result = lists.map((list) => {
    if (!list.isCurrent || activeSetId === undefined || list.setId === activeSetId) return list;
    notes.push(`${list.file}: says current: true, but set ${activeSetId} is active, so it is seeded as not current.`);
    return { ...list, isCurrent: false };
  });
  return { lists: result, notes };
}
```

In `scripts/seed-curated.ts`:
- Line 222 becomes `  const { setIds, index, activeSetId } = await loadReferences();`
- Replace lines 230 to 237 with:

```ts
  const parsedLists: SeedTierList[] = [];
  for (const { file, setId, kind } of tierFiles) {
    if (missingSet(file, setId)) continue;
    const result = validateTierList({ file, text: await readFile(file, "utf8"), setId, kind, index });
    issues.push(...result.issues);
    if (result.list) parsedLists.push(result.list);
  }
  // Only the active set's lists can be the site's current list.
  const { lists, notes: currentNotes } = currentListsForActiveSet(parsedLists, activeSetId);
  for (const note of currentNotes) console.log(note);
  issues.push(...checkTierListSet(lists));
```

- Add `currentListsForActiveSet` to the existing `@/lib/curated/validate` import. Every later use of `lists` (lines 255, 270, 274, 279, 281) is unchanged and now reads the adjusted lists.

### 5.4 Docs

`context/architecture.md`:
- Line 692: the comment becomes `# the list the site shows; one per kind, and only the active set's counts`.
- Replace line 750 with:

```markdown
   - Cross-file rules: slugs are unique, and each kind has at most one `current: true`. Only the active set's (`tft_sets.is_active`) flags count: a `current: true` in another set's folder is seeded as not current and printed as a note, so a set switch needs no hand edit of the old files (T039).
```

- Replace lines 823 to 825 with:

```markdown
- Names are resolved against `champions` / `items` first (`resolveFeedRows`). An exact match
  wins; a name that differs from exactly one stored api name in case or punctuation only is
  corrected, but never onto a name the feed lists itself. There is no display-name or
  edit-distance guess: on Set 19 that guess turned MetaTFT's `DA_Sona19` (a cost 7 unit the
  static tables do not store) into `DA_Leona19` and rated Leona twice (T039). Anything else is
  reported and skipped.
```

- §4.8, line 447: append this sentence to the end of the bullet, after `A missing icon stays null with one warning.`, separated by one space:

```markdown
File names are percent-encoded: the CDN answers 403 for a raw "+" (`DA_AllThatShimmers+.png`) and 200 for `%2B` (T039).
```

- §7.5 "The file" paragraph (lines 1063 to 1069): append this sentence to its end, after `while every pick is still listed.`, separated by one space:

```markdown
Augment api names may end in up to three "+" (`DA_AllThatShimmers+`, Riot's upgraded variant next to `DA_AllThatShimmers`); champion and item names may not (T039).
```

`docs/runbooks/set-19-rollover.md`, L2: after step 2 (line 117) add:

```markdown
   Since T039, expect in this step: no `resolved "DA_Sona19"` line; a `skipped N unknown names` line that lists the units sync:static does not store (on 2026-12-15: `DA_BaronNashor19, DA_Rakan19, DA_Smeech19, DA_Sona19, TFT19_Seraphine`); no `problems in the generated files`; then, from the seed, one line each for `data/curated/18/champion-tiers.yaml` and `data/curated/18/item-tiers.yaml` ending `so it is seeded as not current.`, and `Seeded` with the counts.
```

`AGY_LOG.md`: a new newest entry `## Task T039: sync:meta resolver, augment "+" names, current list follows the active set` in the T038 entry's shape, `AGY-Task: T039`, repo-relative paths only, with the gate results.

`docs/audit/task-ledger.md`: add the T039 row under a `## Phase 002: set-19-only` section in the same table shape as Phase 001, and mark Backlog row 16 `done in Phase 002 (T039)`.

## 6. Tests to add (red first)

Run each new test once on unchanged code and record the failure, then implement.

`src/lib/curated/meta-sync.test.ts`, new `describe("resolveFeedRows")` (import `resolveFeedRows` and `type MetaRow`; rows use any 8-number `places`):
1. "never corrects onto a unit the feed already lists": rows `DA_Sona19`, `DA_Leona19`; candidates map with `DA_Leona19` only; keep all. Expect rows `[DA_Leona19]` once, `unknown` `["DA_Sona19"]`, `corrected` `[]`. Red: `TypeError: resolveFeedRows is not a function` (no such export).
2. "makes no edit-distance guess": rows `DA_Sona19` only, same candidates. Expect rows `[]`, `unknown` `["DA_Sona19"]`. Red: same TypeError. (Old `resolveRows` would have given `DA_Leona19`.)
3. "corrects a case or punctuation change when exactly one stored name matches": row `da_18_ashe`, candidates `DA_18_Ashe`, `DA_18_Sivir`. Expect rows `[DA_18_Ashe]`, `corrected` `[{ from: "da_18_ashe", to: "DA_18_Ashe" }]`. Red: same TypeError.
4. "reports a name two stored names share a key with": row `da18ashe`, candidates `DA_18_Ashe` and `DA18_Ashe`. Expect `unknown` `["da18ashe"]`. Red: same TypeError.
5. "never corrects two feed names onto one api name": rows `da_18_ashe`, `DA-18-Ashe`, candidates `DA_18_Ashe`. Expect one resolved row, `corrected` with the first only, `unknown` `["DA-18-Ashe"]`. Red: same TypeError.
6. "skips units the static tables do not store, in feed order, without throwing": rows `DA_BaronNashor19`, `DA_Ahri19`, `TFT19_Seraphine`, candidates `DA_Ahri19`. Expect rows `[DA_Ahri19]`, `unknown` `["DA_BaronNashor19", "TFT19_Seraphine"]`. Red: same TypeError.
7. "counts a resolved row the keep rule drops as excluded": rows `DA_18_Ashe`, `TFT17_Jinx`, both candidates, keep only `DA_18_Ashe`. Expect `excluded` 1. Red: same TypeError.

`src/lib/curated/augment-tiers.test.ts`, in `describe("parseAugmentTiers")`:
8. "accepts an upgraded augment's trailing + in api_name and in comp picks": `fileWith(augment("DA_One") + augment("DA_One+") + augment("DA_Two") + augment("DA_Three"), "  draven-fast-9:\n    augments: [DA_One+, DA_One, DA_Two, DA_Three]\n")`. Expect `issues` `[]` and the augments' api names include `DA_One+`. Red: 2 issues, one containing `augments[1].api_name: must be an api_name like DA_18_Ashe` and one for the comp pick containing `augments[0]: must be an api_name like DA_18_Ashe`.
9. "rejects a + that is not at the end, or more than three": `augment("DA_On+e")` and `augment("DA_One++++")`. Expect 2 issues containing `must be an augment api_name like DA_PandorasBench or DA_AllThatShimmers+`. Red: the message today is `must be an api_name like DA_18_Ashe`.

`src/lib/curated/augment-sync.test.ts`, in `describe("buildAugmentTiersYaml")`:
10. "writes an upgraded augment with a trailing + that the site's parser reads back": entries with `DA_AllThatShimmers` and `DA_AllThatShimmers+` (icon `https://ddragon.leagueoflegends.com/cdn/16.24.1/img/tft-augment/DA_AllThatShimmers%2B.png` on the `+` one). Expect `issues` `[]` and both api names back in order. Red: `augments[1].api_name: must be an api_name like DA_18_Ashe`.

`src/lib/static/metatft-static.test.ts`, in `describe("metatftAugmentInfo")`:
11. "percent-encodes a + in a Data Dragon file name": copy the lookup, push `{ apiName: "DA_AllThatShimmers+", name: "All That Shimmers+", rarity: "Gold" }`; Data Dragon augments built like the fixture with `["DA_AllThatShimmers+", "DA_AllThatShimmers+.png"]` added. Expect `iconUrl` `https://ddragon.leagueoflegends.com/cdn/16.24.1/img/tft-augment/DA_AllThatShimmers%2B.png`. Red: the URL ends in a raw `+.png`. The existing champion icon test (`metatft-static.test.ts:24`) and augment icon test (`:135`) must still pass unchanged.

`src/lib/curated/validate.test.ts`:
12. In `describe("validateTierList: schema and consistency")`: "keeps champion api names strict: a trailing + is rejected": `validate(variant("DA_18_KhaZix", "DA_18_KhaZix+"))` gives an issue containing `tiers.A[0]: must be an api_name like DA_18_Ashe`. Passes today; it guards D2 against option B.
13. New `describe("currentListsForActiveSet")` (reuse a `list` helper like `validate.test.ts:174-184`, with `setId` as a parameter): "seeds another set's current list as not current, with a note": Set 18 current and Set 19 current, active 19. Expect the Set 18 list `isCurrent` false, the Set 19 list true, one note naming the Set 18 file, and `checkTierListSet` on the result `[]`. Red: `TypeError: currentListsForActiveSet is not a function`.
14. "keeps the flags as written when no set is active": active `undefined`, both current. Expect lists unchanged, no notes, and `checkTierListSet` still reports `only one can be current`. Red: same TypeError.
15. "still rejects two current lists inside the active set": two Set 19 lists of one kind, both current, active 19. Expect `checkTierListSet` on the result to report `only one can be current`. Red: same TypeError.

## 7. Gates

1. Red run: `pnpm vitest run src/lib/curated/meta-sync.test.ts src/lib/curated/augment-tiers.test.ts src/lib/curated/augment-sync.test.ts src/lib/static/metatft-static.test.ts src/lib/curated/validate.test.ts` on unchanged code: tests 1 to 11 and 13 to 15 fail for the reasons above; test 12 passes.
2. Same command after the change: all pass.
3. `pnpm check`. Expected: typecheck, lint, knip pass; tests pass except the 3 older `src/lib/curated/patch-consistency.test.ts` failures (T034). Any other failure is a fail.
4. `pnpm build` passes.
5. `pnpm sync:meta --dry-run` (read-only, `AGENTS.md:41`). Expect: no `resolved "DA_Sona19"` line; a `skipped N unknown names` line with the new wording; no `problems in the generated files`; it ends `Dry run: everything valid, nothing written.` Counts can differ from 2026-12-15.
6. `pnpm sync:static --dry-run` (read-only, `AGENTS.md:41`), because `ddragonIconUrl` feeds `sync:static`. Expect no new error compared with today.
7. D4 A, only with the owner's Go at stop 2a:
   - Make a new empty folder in the builder's own OpenBot working directory, outside the repo. Copy the working tree into it with `robocopy`, excluding `node_modules`, `.git`, `.next` and the file `.env.local`. Link the repo's `node_modules` with `cmd /c mklink /J`.
   - In the copy, run each script with the repo's `node_modules\.bin\tsx.CMD --conditions=react-server --env-file-if-exists=<absolute repo path>\.env.local scripts/<script>.ts`, in this order: `sync-meta.ts` (no `--seed`), `seed-curated.ts --dry-run`, `sync-bis.ts --dry-run`, `sync-openers.ts --dry-run`. Never open, copy or print `.env.local`.
   - Expect: `sync-meta.ts` writes 2 tier lists, the comps and `data/curated/19/augment-tiers.yaml` into the copy; `seed-curated.ts --dry-run` prints the two Set 18 notes and `Dry run: all files valid, nothing written.`; the BIS and openers runs end `--dry-run: data/curated/19/champion-bis.yaml not written.` and `--dry-run: data/curated/19/openers.yaml not written.`
   - Clean up: remove the junction first with `cmd /c rmdir "<copy>\node_modules"` (never `Remove-Item -Recurse` on the junction: it can delete the repo's `node_modules`), then delete the copy. `git status` in the repo must show only this task's files and the Lead's `docs/audit/phase-report.md`.
   - If any of the 4 steps fails, report its output; do not fix data by hand.
   - Without the Go, run instead `pnpm seed:curated --dry-run` in the repo (reads only, stops before writes at `scripts/seed-curated.ts:265-268`). Expect the two Set 18 notes and `Dry run: all files valid, nothing written.`
8. Zero em dashes in `AGY_LOG.md` entry text added by this task, the runbook and the ledger rows.

## 8. Production touch points

- **Owner, after merge: runbook L2 rerun.** GitHub, Actions, "Sync static, meta, BIS, and openers", Run workflow on `main`. This runs `sync:static` (live upsert of Set 19 static data), `sync:meta --seed` (writes `data/curated/19/` on the runner, then `seed:curated`: upserts Set 19 tier lists and comps into Supabase, sets the Set 18 lists `is_current = false` and the Set 19 lists current, revalidates `tiers` and `comps`), `sync:bis`, `sync:openers`, `pnpm build`, and a commit to `main` that redeploys Vercel. The seed writes before the build gate. Check the log against the new L2 lines in the runbook, then the runbook Check section, and the follow-up at `docs/audit/task-ledger.md:18` (augment count and icon coverage).
- **Owner Go at stop 2a for D4 A**: the builder's rehearsal reads live Supabase through the existing `.env.local` (read only) and writes only inside a throwaway copy.
- No migration, no secret, no Vercel or GitHub setting, no workflow change. GitHub Issue #1 stays open (T035).

## 9. Out of scope

- `data/curated/18/` and every other curated YAML file; removing Set 18 data, comps or lists (later phase 2 tasks). Set 18 comps stay published; the site reads comps through the active set.
- Patch labels, `src/lib/sync/patches.ts`, `meta-notes.yaml` and `src/lib/curated/patch-consistency.test.ts` (T034). After L2 commits `data/curated/19/`, that test reads the newest folder per file and may fail differently; that stays T034.
- `suggestApiNames` and its "Did you mean" use in `src/lib/curated/bis.ts`, `src/lib/curated/opener-validation.ts` and `validate.ts`.
- `scripts/sync-bis.ts`, `scripts/sync-openers.ts`, `scripts/sync-static.ts`, `src/lib/static/sources.ts`, `.github/workflows/`, `next.config.ts`, `src/app/`.
- Storing cost 7 units or `TFT19_Seraphine` in `champions`, or rating them.
- Stripping or renaming `+` augments, and any change to `augmentFamily`.
- The CommunityDragon fallback follow-up (`docs/audit/task-ledger.md:17`) and the stale comps row (`:14`).

## 10. Checks

- **Rows re-checked:** `docs/audit/task-ledger.md:16` against `scripts/sync-meta.ts:218-246`, `src/lib/curated/validate.ts:149-168` and `src/lib/curated/schemas.ts:57-59` (still true; reproduced by the dry run above). `docs/audit/task-ledger.md:13` (L2 still fails: true). `docs/audit/task-ledger.md:18` (open, checked by the owner after L2).
- **Citations opened:** every `file:line` above was opened for this spec: `scripts/sync-meta.ts` (1-104, 190-364, 1095-1238), `src/lib/curated/meta-sync.ts` (1-50), `src/lib/curated/validate.ts` (125-284, 424-431), `src/lib/curated/schemas.ts` (50-64, 330-378), `src/lib/curated/augment-sync.ts` (60-124), `src/lib/curated/augment-tiers.ts` (40-98), `src/lib/static/metatft-static.ts` (28-57, 112, 225-252), `scripts/seed-curated.ts` (60-289), `scripts/lib/references.ts` (1-68), `scripts/sync-openers.ts` (55-69, 200-234), `src/lib/curated/queries.ts` (104-123), `supabase/migrations/20260911120000_init.sql` (36-38, 77-80), `data/curated/18/champion-tiers.yaml` (10-13), `data/curated/18/item-tiers.yaml` (10-13), `.github/workflows/sync-meta.yml` (79-131), `next.config.ts` (6-11), `src/components/augment-board.tsx:106`, `src/components/comp-augments.tsx:20`, the five test files named in section 6, `context/architecture.md` (444-448, 686-695, 740-839, 1060-1071), `docs/runbooks/set-19-rollover.md` (100-165), `AGENTS.md` (25-87), `docs/audit/task-ledger.md` (1-30).
- **Pause-list hit:** `scripts/sync-meta.ts`, `scripts/seed-curated.ts`, `scripts/lib/references.ts` (`AGENTS.md:79`). Production touch points are not `none`.

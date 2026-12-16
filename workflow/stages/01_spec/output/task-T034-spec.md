# T034 spec: active-set patch label, Set 19 brief for 19.1c, PATCH_RELEASES 19.1

Phase 004 (`phase-004-set-19-patch`, cut from `main` `aa657af`). Tier: strict. Pause after spec: the owner picks D1 to D5 at stop 2a.

## 1. Goal

The header pill reads "Set 19 · Patch 18.2" and `/` shows "Patch 18.2 brief" with Set 18 content, because the curated reader falls back to the newest set folder that has the file. After T034 the header and `/` read only the active set's folder, `/` shows a Set 19 brief for patch 19.1c, and `PATCH_RELEASES` knows 19.1, so `pnpm check` is fully green.

## 2. Target files

Assuming the recommended options (D1 A, D2 A, D3 B, D4 A, D5 A):

```
src/lib/curated/curated-files.ts
src/lib/curated/curated-files.test.ts
src/lib/curated/meta-brief.ts
src/lib/curated/meta-brief.test.ts
src/lib/curated/openers.ts
src/lib/curated/bis.ts
src/lib/curated/augments.ts
src/lib/curated/patch-consistency.test.ts
src/lib/sync/patches.ts
src/lib/sync/derive.test.ts
data/curated/19/meta-notes.yaml
context/architecture.md
context/roadmap.md
AGY_LOG.md
```

`src/lib/curated/curated-files.test.ts` and `data/curated/19/meta-notes.yaml` are new. With D1 B, drop `openers.ts`, `bis.ts` and `augments.ts` from the list.

## 3. Context to read

- `context/architecture.md:132` (module map line for `curated-files.ts`).
- `context/architecture.md:1134` (`MetaBrief` cache contract).
- `context/architecture.md:1162-1167` (`/augments` cache contract, and why the route already reports 1d / 1w).
- `context/architecture.md:1212` (`getHeaderMeta`, tagged `static` and `tiers`).
- `context/roadmap.md:236` (where `readNewestCuratedFile()` was extracted) and `context/roadmap.md:781` (the patch cross-check test).
- `docs/audit/task-ledger.md:13` and `:15` (rollover row and the patch label Backlog row).

## 4. Current behaviour

### The cross-set fallback

- `src/lib/curated/curated-files.ts:20-25`: "`name` from the newest set folder that has it". `:26-47` lists the numeric folders under `data/curated`, sorts them highest first, and returns the first one that holds the file.
- `data/curated/19/` has `augment-tiers.yaml`, `champion-bis.yaml`, `champion-tiers.yaml`, `item-tiers.yaml`, `openers.yaml` and `comps/`, but no `meta-notes.yaml`. `data/curated/18/meta-notes.yaml:5-6` says `patch: "18.2"`, `title: Patch 18.2 brief`. So `getMetaBrief()` returns the Set 18 brief.
- `src/lib/curated/meta-brief.ts:159-174`: `getMetaBrief()` is `"use cache"`, `cacheTag("static")`, `cacheLife("days")`. `:164` calls `readNewestCuratedFile(META_NOTES_FILE)`. A missing file returns null (`:165`). A malformed one throws (`:170-172`).
- `src/lib/curated/header-meta.ts:33-37` reads `getStaticNames()`, `getMetaBrief()` and `getCuratedFreshness()`. `:40` builds `Set ${activeSet.id}` from `tft_sets.is_active`, which is why the set says 19. `:43` is `patch: brief?.patch ?? freshness.patch`, which is why the patch says 18.2.
- `src/app/meta-brief.tsx:16` renders nothing when `getMetaBrief()` returns null. `src/app/page.tsx:39` (`PatchLine`) is `brief?.patch ?? comps[0]?.patch`, where `getComps()` (`src/lib/curated/queries.ts:486-505`) reads the active set.

### Every caller of `readNewestCuratedFile`

| Caller | Line | Cache | Set 19 file exists | Shown on |
|---|---|---|---|---|
| `getMetaBrief` | `meta-brief.ts:164` | `static`, days (`:160-162`) | no | `/`, header |
| `getOpeners` | `openers.ts:32` | `static` + `comps`, days (`:28-30`) | yes | `/` |
| `getChampionBis` | `bis.ts:206` | `static`, days (`:202-204`) | yes | `/bis` |
| `getAugmentTiers` | `augments.ts:23` | `max`, no tag (`augments.ts:20-21`) | yes | `/augments`, comp pages |

Only the brief shows wrong data today. The other three have the same bug class: a Set 19 file deleted or not yet generated would show the Set 18 one with no error. `src/lib/curated/patch-consistency.test.ts:22` names the function in a comment.

### The header fallback is already the active set

- `src/lib/curated/queries.ts:141-156`: `getCuratedFreshness()` reads the `tier_lists` row with `kind = champion` and `is_current = true` (`maybeSingle`, no set filter).
- `scripts/seed-curated.ts:155-160` clears `is_current` on every other list of that kind before it sets the new one, so exactly one champion list is current, and the daily seed makes it the active set's. So with no brief, the header falls back to the active set's tier-list patch (today "19.1", the value in `data/curated/19/champion-tiers.yaml`). No header code change is needed.

### Patch labels and CI

- `src/lib/sync/patches.ts:21-25`: `PATCH_RELEASES` holds 17.1, 18.1 (`2026-08-26`), 18.2 (`2026-09-10`). No Set 19 row.
- `src/lib/sync/patches.ts:34-43`: `patchForMatch` filters by `release.set === set` and `released <= playedAt`, else returns `"19.?"` (`:28`).
- `src/lib/curated/schemas.ts:72-79`: the patch regex `^\d+\.\d+[a-z]?$` already accepts `"19.1c"`.
- `src/lib/curated/patch-consistency.test.ts`:
  - `:23-31` picks the newest folder (19).
  - `:48` checks meta-notes, champion-tiers, item-tiers and openers.
  - Test 1 (`:51-61`) wants one distinct label. It passes today only because Set 19 has no brief.
  - Tests 2 and 3 (`:63-79`) want champion-tiers' "19.1" in `PATCH_RELEASES`.
- **Baseline on this branch, run read-only by me: `Tests 2 failed | 668 passed (670)`**, both in `patch-consistency.test.ts`:
  - `add { set: 19, patch: "19.1", released: "YYYY-MM-DD" } to src/lib/sync/patches.ts: expected [] to include '19.1'`
  - `expected undefined to be '19.1'`

  The Backlog row (`task-ledger.md:15`) still says 3 failures with 18.7. That was the Set 18 state; the Set 19 commit `2e664fc` changed it to these 2.
- `src/lib/curated/meta-brief.ts:35-116` (`resolveBriefEntity`):
  - An explicit tag matches an api_name key first (`:43`, `:52`, `:61`), then the first display name across every set (`:44`, `:53`, `:62`).
  - Plain text is auto-detected by prefix (`:69-113`).
  - `src/lib/static/lookup.ts:45-49` loads names for all sets. So a display-name match can pick another set's unit or trait. Api_name tags avoid that.

## 5. Contracts and invariants

- **Active set** comes only from `getStaticNames().activeSet` (`tft_sets.is_active`, `lookup.ts:44,52-55`). No literal set id anywhere in `src/` (AGENTS.md: no hardcoded set fallbacks).
- **No cross-set fallback.** A file missing from the active set's folder means null, and the panel hides, exactly as a missing file does today.
- **Cache tags.** `getStaticNames()` is tagged `static` (`lookup.ts:39`), and `pnpm sync:static` revalidates `static` (`lookup.ts:9-11`), so every reader that now depends on the active set must carry `static`. Brief, openers and BIS already do. Augments gains it (D1 A).
- **Schema.** `metaNotesFileSchema` (`schemas.ts:200-216`):
  - entries at most 48 characters
  - at most 6 per list
  - tip at most 160 characters
  - at least one entry or a tip
  - strict keys
- **Patch label rule** (D2 A): a curated label may carry one trailing letter. The base (`19.1c` to `19.1`) must agree across files and with `PATCH_RELEASES`.
- **Set rollover guard** is untouched. Nothing here flips `tft_sets.is_active`.

## 6. Decisions for the owner (stop 2a)

### D1. Scope of "active set only"

- **A (Recommended): one active-set reader for all four callers.**
  - Replace `readNewestCuratedFile` with `readCuratedFile(setId, name)`, which reads one folder, and `readActiveCuratedFile(name)`, which reads the `tft_sets.is_active` folder.
  - Swap all four callers.
  - Give `getAugmentTiers` `cacheTag("static")` + `cacheLife("days")`, because it now depends on the active set. This does not change the route's real window: the header already pins `/augments` at 1d / 1w (`architecture.md:1166-1167`).
  - Behaviour change: during a rollover gap, a panel hides instead of showing the old set. That is the honest state AGENTS.md asks for.
  - `readNewestCuratedFile` is deleted (knip would flag it otherwise).
- **B: brief only.** Swap `meta-brief.ts:164` and keep `readNewestCuratedFile` for openers, BIS and augments. This is the smallest diff. The same bug stays latent in 3 callers, so log a Backlog follow-up row.

### D2. The patch letter

- **A (Recommended): the brief says "19.1c"; tests compare the base patch.**
  - `PATCH_RELEASES` holds `19.1` only.
  - Test 1 compares labels with a trailing letter stripped.
  - Tests 2 and 3 strip the letter before looking in `PATCH_RELEASES`.
  - The header and `/` show "Patch 19.1c". Comp pages keep the feed's "19.1" (`comp-guide.tsx:53`), which is the same patch, unlettered.
- **B: the brief says "19.1".** No test change is needed for the letter. But it ignores the owner's 19.1c, and the brief would not tell the reader which mid-patch update it covers.
- **C (Rejected): lettered `PATCH_RELEASES` rows (`19.1b`, `19.1c`).** Test 3 would then demand that the feed's champion-tiers say 19.1c, and MetaTFT writes "19.1". It also turns every Riot mid-patch into a code change.
- **19.1c or 19.1d.**
  - Riot letters none of its mid-patch blocks. The page says "19.1B" once, in known-issues.
  - MetaTFT, TFT Academy and OP.GG say 19.1c. tactics.tools says 19.1d.
  - TopMETA explains the split: Riot's Dec 7 bug-fix-only block counts as a letter on some sites.
  - Recommend **19.1c**: it is the owner's label and MetaTFT's, the site's data source.

### D3. The 19.1 release date

- **B (Recommended): `released: "2026-12-01"`.**
  - Riot's notes are stamped `2026-12-01T19:00:00.000Z`.
  - TFT Ninja calls 19.1b (Dec 2) "a day after launch".
  - `patchForMatch` filters by set (`patches.ts:40`) and no Set 19 game exists before launch, so the earlier date can never mislabel a game. Servers in time zones ahead of UTC go live while UTC still says Dec 1, so `"2026-12-02"` would label those first games "19.?".
- **A: `released: "2026-12-02"`.** This matches the 18.1 and 18.2 rows: notes were stamped `2026-08-25T18:00Z` and `2026-09-09T18:00Z`, and the rows say the next day. TopMETA says 19.1 went live Dec 2. The cost is that the first hours of Set 19 games, in UTC, get "19.?".

### D4. `data/curated/18/meta-notes.yaml`

- **A (Recommended): leave it untouched.** With D1 A it is never read while Set 19 is active. Deleting Set 18 data is T036 (ledger row `:13`, "Set 18 removal").
- **B: delete it in T034.** This is not argued for here: it would make a Set 18 rollback show no brief, and it mixes T036's scope in.

### D5. `pnpm rederive`

- **A (Recommended): do not run it.** `scripts/rederive.ts:4` asks for it after adding a patch, to relabel stored matches. It is on the pause list, and match patch labels are not shown in the UI (patch is shown only in `comp-guide.tsx:53`, `tier-list-meta.tsx:9` and `header-meta-pill.tsx:18`, all from curated data). New syncs label Set 19 games 19.1 from the merge on.
- **B: the owner runs `pnpm rederive` after merge.** That makes it a production touch point (live Supabase write).

## 7. Cited sources (read-only, opened 2026-12-15)

- Riot, official patch notes: https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-19-1/
  - `<time datetime="2026-12-01T19:00:00.000Z">`.
  - Mid-patch blocks: DECEMBER 2ND (balance and bug fixes), DECEMBER 7TH (bug fixes only), DECEMBER 8TH (balance "ahead of Convergence Fest Dec 11th through 13th").
  - Only "19.1B" appears as a letter.
  - Every number in the brief below was re-read from the DECEMBER 8TH block.
- MetaTFT: https://www.metatft.com/comps shows "19.1c".
- TFT Academy: https://tftacademy.com/ shows "Patch 19.1c".
- OP.GG: https://op.gg/tft/meta-trends/comps shows "TFT Set 19 comps, meta & builds (patch 19.1c)".
- tactics.tools: https://tactics.tools/ shows "Top Comps (19.1d)" (the conflict in D2).
- TopMETA:
  - https://topmeta.gg/en/update/tft-patch-19-1c/ says "Live: December 8, 2026", and that some sites letter it d because of the Dec 7 block.
  - https://topmeta.gg/en/update/tft-patch-19-1/ says 19.1 went "Live: December 2, 2026".
- TFT Ninja: https://tft.ninja/patch-notes/19-1c calls Dec 8 19.1c and Dec 2 19.1b, "a day after launch".

So the live patch is 19.1c (D2), and 19.1 went live on Dec 1 (UTC notes) or Dec 2 (live date) depending on convention (D3).

## 8. Exact changes (recommended options)

### 8.1 `src/lib/curated/curated-files.ts` (D1 A): replace the whole file

```ts
import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { getStaticNames } from "@/lib/static/lookup";

/**
 * Reading the curated files that are **not** seeded: the patch brief, the stage-2
 * openers, the BIS table and the augment tiers (architecture §7). All ship inside
 * the deployment and are parsed during prerender, and all come from the active
 * set's folder only (T034).
 */

/**
 * Every read below joins this **literal** prefix, which is what keeps the build's
 * file tracing scoped: given a path built from `process.cwd()` alone, Turbopack
 * cannot tell what it will resolve to and traces the entire project into the
 * server bundle. A static prefix narrows that to this one small folder.
 */
export const CURATED_DIR = "data/curated";
const curatedPath = (...parts: string[]) => path.join(process.cwd(), "data", "curated", ...parts);

export type CuratedFile = { file: string; text: string };

/**
 * `name` from one set's folder, with the repo-relative path for error messages.
 * Null when that folder has no such file. It never looks in another set's folder:
 * a Set 18 brief under a Set 19 header is the bug this replaced.
 */
export async function readCuratedFile(setId: number, name: string): Promise<CuratedFile | null> {
  try {
    const text = await readFile(curatedPath(String(setId), name), "utf8");
    return { file: `${CURATED_DIR}/${setId}/${name}`, text };
  } catch {
    return null;
  }
}

/**
 * `name` from the active set's folder (`tft_sets.is_active`). Null when no set is
 * active or the active set has no such file, so the panel hides rather than
 * showing another set's data. Callers must carry the `static` cache tag, since
 * `getStaticNames()` decides the folder.
 */
export async function readActiveCuratedFile(name: string): Promise<CuratedFile | null> {
  const { activeSet } = await getStaticNames();
  return activeSet ? readCuratedFile(activeSet.id, name) : null;
}
```

### 8.2 Callers (D1 A)

In each of `meta-brief.ts:5`, `openers.ts:5` and `bis.ts:8`, replace the import line with:

```ts
import { readActiveCuratedFile } from "./curated-files";
```

and replace `readNewestCuratedFile(` with `readActiveCuratedFile(` at `meta-brief.ts:164`, `openers.ts:32` and `bis.ts:206`.

In `src/lib/curated/meta-brief.ts`, replace lines 152-158 (the doc comment above `getMetaBrief`) with:

```ts
/**
 * Prerendered and cached with `cacheTag("static")` + `cacheLife("days")`,
 * resolving champion and item icons from static data.
 *
 * Read from the active set's folder only. A missing file returns null and the
 * card simply doesn't render; no older set's brief stands in. A malformed one
 * **throws**, failing the build the way `seed:curated` aborts.
 */
```

In `src/lib/curated/augments.ts`, replace lines 1-23 with:

```ts
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { parseAugmentTiers, type AugmentTiers } from "./augment-tiers";
import { readActiveCuratedFile } from "./curated-files";
import { AUGMENT_TIERS_FILE } from "./schemas";
import { formatIssue } from "./validate";

/**
 * The augment tier list for `/augments` and the comp pages (architecture §7.5, §8).
 *
 * Tagged `static` with `cacheLife("days")`, like the BIS file. The generated file
 * carries its own names, icons and rarity, but which set folder it is read from is
 * `tft_sets.is_active`, via `getStaticNames()`, so a `sync:static` that moves the
 * active set has to be able to refresh it.
 *
 * A missing file returns null (the page shows its empty state and comps show no
 * panel). A malformed one **throws** and fails the build, the way `seed:curated` aborts.
 */
export async function getAugmentTiers(): Promise<AugmentTiers | null> {
  "use cache";
  cacheTag("static");
  cacheLife("days");

  const found = await readActiveCuratedFile(AUGMENT_TIERS_FILE);
```

`header-meta.ts` and `src/app/page.tsx` need no change: both read `getMetaBrief()`, and their fallbacks are already the active set (section 4).

### 8.3 `src/lib/sync/patches.ts` (D3 B): replace lines 21-25

```ts
export const PATCH_RELEASES: readonly PatchRelease[] = [
  { set: 17, patch: "17.1", released: "2026-04-15" },
  { set: 18, patch: "18.1", released: "2026-08-26" },
  { set: 18, patch: "18.2", released: "2026-09-10" },
  { set: 19, patch: "19.1", released: "2026-12-01" },
];
```

With D3 A, the last row's date is `"2026-12-02"`.

### 8.4 `src/lib/curated/patch-consistency.test.ts` (D2 A)

Replace line 22 with:

```ts
/** The newest set folder. CI has no database, so it stands in for `tft_sets.is_active`. */
```

Insert after line 44 (the end of `filePatch`):

```ts

/** "19.1c" to "19.1": Riot letters mid-patch updates; the feed and `PATCH_RELEASES` do not. */
const basePatch = (patch: string) => patch.replace(/[a-z]$/, "");
```

Replace lines 51 and 59 with, respectively:

```ts
  it("every curated file names the same base patch", () => {
```

```ts
    const distinct = [...new Set(found.map(([, patch]) => basePatch(patch)))];
```

Replace line 64 and line 74 (the same text) each with:

```ts
    const raw = filePatch(setId, "champion-tiers.yaml") ?? filePatch(setId, "meta-notes.yaml");
    const curated = raw === null ? null : basePatch(raw);
```

### 8.5 `data/curated/19/meta-notes.yaml` (new): the drafted brief

**The owner must read and approve this text before merge** (stop at review). Every number comes from Riot's DECEMBER 8TH block. Tags are Set 19 api_names:

- Champions and items are taken from `data/curated/19/` files.
- Traits are taken from the T037 build log (`workflow/stages/02_build/output/task-T037-build.md:123`) and the T037 spec (`DA_IonicSpark19`).
- Smeech has no tag, because `DA_Smeech19` is not in the static tables (T039).
- `Prodigy Emblem` is tagged by display name, because its api_name is not in any repo file.

I checked the draft with the repo's `yaml` parser: buffs 6, nerfs 6, adjustments 5, longest entry 46 characters, tip 126 characters, no em dash.

```yaml
# Set 19 Patch 19.1c meta takeaways: Riot's December 8 balance update.
# Entries are short free text (at most 48 characters, at most 6 per list) or
# objects with entity tags (`champion:`, `item:`, `trait:`) that render mini icons.
# Tags use Set 19 api_names, because names resolve across every set in the tables.
patch: "19.1c"
title: Patch 19.1c brief
buffs:
  - trait: DA_Pentakill19
    text: "Pentakill: AD/AP 15/30/35% → 15/35/40%"
  - trait: DA_IonicSpark19
    text: "Ionic Spark: 5-piece AD/AP 22% → 25%"
  - champion: DA_Yone19
    text: "Yone: final strike 200/300 → 235/350"
  - champion: DA_LeeSin19
    text: "Lee Sin: HP 1200 → 1300, base 200/320 AD"
  - champion: DA_Akali_TrueDamage19
    text: "True Damage Akali: 520/780 → 550/835 AP"
  - champion: DA_Gwen19
    text: "Gwen: split damage 830/1300 → 870/1375 AP"
nerfs:
  - champion: DA_Garen19
    text: "Garen: Synthwave shield 50% → 40%, 6s → 4s"
  - champion: DA_Vayne19
    text: "Vayne: damage reduction 50% → 40%"
  - "Smeech: AoE 315/475 → 225/350 AD"
  - trait: DA_KDA19
    text: "K/DA: 3-star mana reduction 10% → 8%"
  - item: DA_Artifact_GoldCollector
    text: "The Collector: gold chance 33% → 25%"
  - item: Prodigy Emblem
    text: "Prodigy Emblem: mana per 1% HP 10 → 15"
adjustments:
  - trait: DA_Illbeats19
    text: "Illbeats: 4-piece bonus 65% → 50%, Decibels up"
  - champion: DA_Aphelios19
    text: "Aphelios: mana 40/180 → 50/180, chakram up"
  - champion: DA_TwistedFate19
    text: "Twisted Fate: 4-of-a-kind cashout 8 → 6 gold"
  - "Lifeguard on Duty: AD per second 12% → 9%"
  - trait: DA_Heartsteel19
    text: "Heartsteel Prismatic Tour: goals lowered"
tip: "December 8 balance pass: Pentakill and Ionic Spark verticals get a push; Garen's Synthwave shield, Vayne and Smeech come down."
```

**Editorial choices the owner should check:**

- With 6 per list, these Dec 8 changes are left out: Illaoi, Kai'Sa, Wukong and Mordekaiser buffs; Zeri armor penetration 40% to 35%; Yone Heartsteel Bias armor penetration 25% to 30%; Smeech single target 215/325 to 200/300 AD; the Double Up tour requirements; and the 10 bug fixes.
- Prodigy Emblem is under nerfs because Riot calls it "one of the most powerful tank items".
- Twisted Fate (cashout 2x 4-cost to 1x 4-cost + 1x 3-cost) and Lifeguard on Duty are under adjustments to keep 6 nerfs.
- The Dec 2 (19.1b) changes are not in the brief.

### 8.6 Docs and bookkeeping

- `context/architecture.md:132`: replace the line with:

  ```
    curated/curated-files.ts   reads the never-seeded YAML files from the active set's folder only
  ```

- `context/architecture.md:1134`: append this sentence to the end of the bullet:

  ```
  Since T034 it reads only the active set's folder (`readActiveCuratedFile`), so a set with no brief shows no card rather than the previous set's.
  ```
- `context/architecture.md:1162-1165`: replace the `/augments` bullet's cache sentence so it says that `getAugmentTiers()` is `cacheTag("static")` + `cacheLife("days")` since T034, because the active set decides the folder.
- `context/roadmap.md:781`: change "must name the same patch" to "must name the same base patch (a trailing mid-patch letter such as 19.1c is ignored)".
- `AGY_LOG.md`: one T034 entry.
- `docs/audit/task-ledger.md`:
  - Add a `## Phase 004: set-19-patch` table with a T034 row.
  - Mark Backlog row `:15` `done in Phase 004 (T034)`.
  - Do not edit row `:13`; the Lead's deploy record updates it.
- With D1 B, add a Backlog row: `[follow-up] T034: getOpeners, getChampionBis and getAugmentTiers still fall back to the newest set folder (readNewestCuratedFile)`.

## 9. Tests to add (red first)

Run each red with the change under test not yet made. Use `node node_modules/vitest/vitest.mjs run <file>` from the repo root, because `tsx.CMD` breaks on the space in the path (ledger row `:25`).

1. **New `src/lib/curated/curated-files.test.ts`** (D1). It uses a temp folder through `vi.spyOn(process, "cwd")`, so it never depends on the real `data/curated`:

   ```ts
   import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
   import { tmpdir } from "node:os";
   import path from "node:path";
   import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
   import type * as CuratedFiles from "./curated-files";

   const { getStaticNames } = vi.hoisted(() => ({ getStaticNames: vi.fn() }));
   vi.mock("@/lib/static/lookup", () => ({ getStaticNames }));

   let root: string;
   let files: typeof CuratedFiles;

   beforeAll(async () => {
     root = mkdtempSync(path.join(tmpdir(), "curated-files-"));
     mkdirSync(path.join(root, "data", "curated", "18"), { recursive: true });
     mkdirSync(path.join(root, "data", "curated", "19"), { recursive: true });
     writeFileSync(path.join(root, "data", "curated", "18", "meta-notes.yaml"), 'patch: "18.2"\n');
     vi.spyOn(process, "cwd").mockReturnValue(root);
     files = await import("./curated-files");
   });

   afterAll(() => {
     vi.restoreAllMocks();
     rmSync(root, { recursive: true, force: true });
   });

   beforeEach(() => getStaticNames.mockReset());

   describe("readCuratedFile", () => {
     it("reads one set's folder with a repo-relative path", async () => {
       await expect(files.readCuratedFile(18, "meta-notes.yaml")).resolves.toEqual({
         file: "data/curated/18/meta-notes.yaml",
         text: 'patch: "18.2"\n',
       });
     });

     it("never falls back to another set's folder", async () => {
       await expect(files.readCuratedFile(19, "meta-notes.yaml")).resolves.toBeNull();
     });
   });

   describe("readActiveCuratedFile", () => {
     it("hides a file the active set lacks even when an older set has it", async () => {
       getStaticNames.mockResolvedValue({ activeSet: { id: 19, name: "Set 19" }, names: {} });
       await expect(files.readActiveCuratedFile("meta-notes.yaml")).resolves.toBeNull();
     });

     it("reads the active set's folder", async () => {
       getStaticNames.mockResolvedValue({ activeSet: { id: 18, name: "Set 18" }, names: {} });
       await expect(files.readActiveCuratedFile("meta-notes.yaml")).resolves.toMatchObject({
         file: "data/curated/18/meta-notes.yaml",
       });
     });

     it("returns null when no set is active", async () => {
       getStaticNames.mockResolvedValue({ activeSet: null, names: {} });
       await expect(files.readActiveCuratedFile("meta-notes.yaml")).resolves.toBeNull();
     });
   });
   ```

   Red on unchanged code: every case fails with `TypeError: files.readCuratedFile is not a function` / `files.readActiveCuratedFile is not a function`, because only `readNewestCuratedFile` is exported (`curated-files.ts:26`).

2. **`src/lib/sync/derive.test.ts`** (D3): append inside `describe("patchForMatch")`, after line 95:

   ```ts

     it("labels Set 19 games 19.1 from the 19.1 release", () => {
       expect(patchForMatch(19, at("2026-12-01T19:00:00Z"))).toBe("19.1");
       expect(patchForMatch(19, at("2026-12-14T12:00:00Z"))).toBe("19.1");
       expect(patchForMatch(19, at("2026-11-30T23:59:59Z"))).toBe("19.?");
     });
   ```

   Red on unchanged code: `expected '19.?' to be '19.1'` (no Set 19 row, `patches.ts:21-25`). With D3 A, the first line uses `"2026-12-02T00:00:00Z"` instead.

3. **`src/lib/curated/patch-consistency.test.ts`** (D2): no new case. The existing tests are the red runs:
   - Before 8.3, tests 2 and 3 fail as in section 4 (baseline).
   - After adding `data/curated/19/meta-notes.yaml` but before 8.4, test 1 fails with `curated files disagree: {"meta-notes.yaml":"19.1c","champion-tiers.yaml":"19.1",...}: expected [ '19.1c', '19.1' ] to have a length of 1 but got 2`.

   Record that output, then apply 8.4.

4. **`src/lib/curated/meta-brief.test.ts`** (brief file guard): append at the end of the file a new top-level block that parses the real brief with no name book:

   ```ts

   describe("committed brief", () => {
     it("the Set 19 brief parses with no issues", () => {
       const file = "data/curated/19/meta-notes.yaml";
       const { brief, issues } = parseMetaBrief(file, readFileSync(path.join(process.cwd(), file), "utf8"));
       expect(issues).toEqual([]);
       expect(brief?.patch).toBe("19.1c");
     });
   });
   ```

   Insert `import { readFileSync } from "node:fs";` and `import path from "node:path";` above line 1 (`meta-brief.test.ts:1-3` imports only vitest, `NameBook` and `parseMetaBrief`). Red on unchanged data: `ENOENT: no such file or directory ... data/curated/19/meta-notes.yaml`.

## 10. Gates

Each command and its required result:

1. **Targeted red runs** (section 9; save the output in the build report): `node node_modules/vitest/vitest.mjs run src/lib/curated/curated-files.test.ts src/lib/sync/derive.test.ts src/lib/curated/patch-consistency.test.ts src/lib/curated/meta-brief.test.ts`
2. **The same targeted run after the change:** all pass.
3. **`pnpm check`** (typecheck, lint, test, knip; `package.json:13`): **0 failed tests, no known-failure exception.** knip must report nothing new; `readNewestCuratedFile` is removed, not left unused.
4. **`pnpm build`:**
   - Record the page count **and** the `/comps/[slug]` path count side by side (ledger row `:27`). T040 recorded 68 pages and 54 comp paths (29 Set 18 + 25 Set 19). T034 does not touch `getCompSlugs`, so any change in the count comes from live comp rows; report it, do not fix it.
   - Confirm `/`, `/bis` and `/augments` still prerender.
5. **Manual check on the build or preview, with screenshots or text in the build report:**
   - The header pill reads "Set 19 · Patch 19.1c".
   - The `/` card title is "Patch 19.1c brief", and the tagged entries show icons.
   - If `Prodigy Emblem` or any trait shows no icon, report it; do not add a fallback.
6. **Em dash check:** zero em dashes in `data/curated/19/meta-notes.yaml` and the build report.

Never in this task:
- any sync, seed or `rederive` script
- `sync-meta.yml` on this branch (its last step pushes to `main`)
- reading `.env.local`

## 11. Production touch points

**None** with the recommended options. The brief ships in the deployment and the readers run at build time. No migration, no `seed:curated`, no `sync:*`, no `/api/revalidate` call, and no secret or setting change. The normal merge and deploy is the Lead's flow.

With D5 B only: the owner runs `pnpm rederive` after merge (a live Supabase write, pause-listed).

## 12. Out of scope

- `src/lib/curated/header-meta.ts` and `src/app/page.tsx`. No change needed (section 4). The stale "18.?" and "Set 18" examples in `header-meta.ts:13,20,22` comments stay.
- `getCuratedFreshness` (`queries.ts:141-156`) and `getCompSlugs` (`queries.ts:526-533`) set filters. The second is ledger row `:26`, which belongs to T035 or T036.
- Deleting `data/curated/18/` or any Set 18 file (T036).
- `scripts/*`, including `sync-meta.ts`, `seed-curated.ts` and `rederive.ts`; `.github/workflows/*`; `src/lib/cache-tags.ts`; `src/app/api/*`.
- Any edit to `data/curated/19/` other than the new `meta-notes.yaml`.
- `src/lib/curated/schemas.ts` (the patch regex already allows a letter).
- Ledger rows `:13`, `:26` and `:27` (row 27 is applied as a gate here, not closed).

## 13. Checks

- **Rows re-checked:**
  - `task-ledger.md:15`: it still fails on `main`, now as 2 tests on Set 19 (baseline `2 failed | 668 passed`), not 3 on 18.7.
  - `task-ledger.md:13`: "left: patch label (T034)", still open.
  - `task-ledger.md:26` and `:27`: still open; out of scope / applied as a gate.
- **Citations opened:**
  - Every `file:line` above was opened in this session: `curated-files.ts`, `meta-brief.ts`, `header-meta.ts`, `augments.ts`, `openers.ts`, `bis.ts`, `queries.ts`, `lookup.ts`, `patches.ts`, `patch-consistency.test.ts`, `derive.test.ts`, `schemas.ts`, `seed-curated.ts`, `route.test.ts`, `vitest.config.mts`, `package.json`, `architecture.md`, `roadmap.md`, `task-ledger.md`, `data/curated/18/meta-notes.yaml`, `data/curated/19/*`, and T037/T039 outputs.
  - Every URL in section 7 was opened in the browser on 2026-12-15.
  - `src/app/meta-brief.tsx:16`, `src/app/page.tsx:39`, `comp-guide.tsx:53`, `tier-list-meta.tsx:9`, `header-meta-pill.tsx:18` and `scripts/rederive.ts:4` were opened earlier in this task.
- **Pause-list hit:** none. `src/lib/curated/*`, `src/lib/sync/patches.ts`, `src/lib/sync/derive.test.ts`, `data/curated/*` and `context/*` are not on the AGENTS.md pause list.

STATUS: T034 | SPEC DONE | workflow/stages/01_spec/output/task-T034-spec.md

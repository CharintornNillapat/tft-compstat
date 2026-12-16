# T042 spec: Set 19 brief for patch 19.2, `PATCH_RELEASES` 19.2, CI green

Phase 006 (`phase-006-set-19-patch-19-2`, cut from `main` `95bfdfa`). Tier: strict. Pause after spec: the owner approves the brief text and picks D1 to D4 at stop 2a.

## 1. Goal

The daily sync moved the tier lists, item tiers and openers to patch 19.2. The brief, the header and `PATCH_RELEASES` still stop at 19.1, so the next human commit on `main` turns CI red. After T042:
- the header and `/` read "Patch 19.2" with a 19.2 brief grounded in Riot's 19.2 notes,
- matches played from the 19.2 release on are labelled 19.2,
- `pnpm check` is green again.

## 2. Target files

Assuming the recommended options (D1 A, D2 A, D3 A, D4 A):

```
data/curated/19/meta-notes.yaml
src/lib/sync/patches.ts
src/lib/sync/derive.test.ts
src/lib/curated/meta-brief.test.ts
AGY_LOG.md
```

`docs/audit/task-ledger.md` and `workflow/stages/02_build/output/*` are bookkeeping (always allowed).

Line endings: all four repo files are CRLF in the working tree today. Keep each file's existing line endings, so the diff shows only the changed lines.

## 3. Context to read

- `context/architecture.md:647` (the patch cross-check rule: same base patch everywhere, newest `PATCH_RELEASES` row equals it).
- `AGY_LOG.md:42-56` (T034, the last brief and patch row change, same shape as this task).
- `workflow/stages/01_spec/output/task-T034-spec.md` sections 6 (D2, D3, D5) and 8.5 (how the 19.1c brief was drafted and checked).
- `docs/audit/task-ledger.md:36` (the Backlog row this task closes).

## 4. Current behaviour

### Patch labels on `95bfdfa`

- Bot commit `f4282a0` (sync run 49749490663) wrote 19.2 into the feed files:
  - `data/curated/19/champion-tiers.yaml:6` says "Sample: 41,440 games on patch 19.2, set 19. Feed updated 2026-12-16T08:04:15.922Z.", and `:12` says `patch: "19.2"`.
  - `item-tiers.yaml` also says `patch: "19.2"`, and so does `openers.yaml:5`.
  - `augment-tiers.yaml:10` says `patch: "19.2"` too.
- `data/curated/19/meta-notes.yaml:5-6` still say `patch: "19.1c"` and `title: Patch 19.1c brief`.
- `src/lib/sync/patches.ts:21-26`: `PATCH_RELEASES` holds 17.1, 18.1, 18.2 and `{ set: 19, patch: "19.1", released: "2026-12-01" }` (`:25`). There is no 19.2 row.
- `src/lib/sync/patches.ts:35-44`: `patchForMatch` takes the newest row of the set with `released` (as `T00:00:00Z`) at or before the game. So every Set 19 game today is labelled "19.1".
- `src/lib/sync/derive.ts:104` writes that label into `matches.patch` at sync time.

### The failing gate

`src/lib/curated/patch-consistency.test.ts`:
- `:47` defines `basePatch`, which strips one trailing letter.
- `:51` lists the 4 sources.
- Tests are at `:54-64`, `:66-75` and `:77-84`.

Baseline, run read-only by me on this branch with `NO_COLOR=1 node node_modules/vitest/vitest.mjs run src/lib/curated/patch-consistency.test.ts src/lib/curated/meta-brief.test.ts src/lib/sync/derive.test.ts`: **`Tests 3 failed | 33 passed (36)`**, all 3 failures in `patch-consistency.test.ts`:

1. `curated files disagree: {"meta-notes.yaml":"19.1c","champion-tiers.yaml":"19.2","item-tiers.yaml":"19.2","openers.yaml":"19.2"}: expected [ '19.1', '19.2' ] to have a length of 1 but got 2`
2. `add { set: 19, patch: "19.2", released: "YYYY-MM-DD" } to src/lib/sync/patches.ts: expected [ '19.1' ] to include '19.2'`
3. `expected '19.1' to be '19.2'`

`.github/workflows/sync-meta.yml:110-114` runs only `pnpm build` before the bot push, not `pnpm check`, and the bot push starts no CI. So `main` shows no red yet, but the next PR or human push to `main` will.

### What the site shows (read-only GETs of `https://tft-compstat.vercel.app`, 2026-12-16 about 19:00 Thai time)

| Page | Shows |
|---|---|
| Header (every page) | "Set 19 · Patch 19.1c" |
| `/` | "Patch 19.1c brief" |
| `/tiers/champions` | "Patch 19.2 · Set 19 · Updated Dec 16" |
| `/bis` | "11 champions · patch 19.1" (see D4) |

- `src/lib/curated/header-meta.ts:43`: `patch: brief?.patch ?? freshness.patch`, so the brief's label wins.
- `src/app/page.tsx:40`: the same order for `/`.
- `src/components/header-meta-pill.tsx:18` prints `Patch {patch}`.

### The brief reader

- `src/lib/curated/meta-brief.ts:160-175`: `getMetaBrief()` is `"use cache"`, `cacheTag("static")`, `cacheLife("days")`. It reads the active set's `meta-notes.yaml` (`:165`). A malformed file throws and fails the build (`:171-173`).
- `src/lib/curated/meta-brief.ts:39-66`: a tag (`champion:`, `item:`, `trait:`) matches an api_name key first, then a display name across every set. `:69-113`: untagged text is matched by name prefix across every set. A tag that matches nothing only loses its icon; it never throws.
- `src/lib/curated/schemas.ts` limits:
  - `:176-180`: an entry is at most 48 characters.
  - `:195-197`: at most 6 per list.
  - `:212`: the tip is at most 160 characters.
  - `:200`: strict keys.
  - `:79`: patch regex `^\d+\.\d+[a-z]?$`.
- `src/lib/curated/meta-brief.test.ts:145-152` ("committed brief") parses the real `data/curated/19/meta-notes.yaml` and expects `brief?.patch` to be `"19.1c"` (`:150`).
- `src/lib/sync/derive.test.ts:97-101` checks the 19.1 row, including `2026-12-14T12:00:00Z` gives "19.1" (`:99`). It still holds after the 19.2 row is added.

### Stored match labels

- `vercel.json:4-6` runs `/api/cron/sync` daily; `sync-meta.yml:26` says 04:17 UTC.
- Games played on 19.2 that this cron synced before the merge are stored with `matches.patch = "19.1"`.
- `scripts/rederive.ts:4` asks for a rederive "after adding a patch to `patches.ts`".
- But without `--all` it only selects rows whose `derived_version` is behind (`:28`), and adding a row does not bump `DERIVED_VERSION`. So only `pnpm rederive --all` would relabel them.
- No page shows a match's patch label. The site's patch text comes only from curated data:
  - `src/components/header-meta-pill.tsx:18`
  - `src/app/page.tsx:40`
  - `src/components/comp-guide.tsx:53`
  - `src/components/tier-list-meta.tsx:9`
  - `src/app/augments/page.tsx:32`
  - `src/app/bis/page.tsx:32`

  A grep of `src/app`, `src/lib` and `src/components` found no other reader of the label.

## 5. Facts checked for this spec

### 5.1 Is 19.2 live, and when was it released?

- **Riot's 19.2 notes are published.** [Teamfight Tactics patch 19.2](https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-19-2/) carries `<time datetime="2026-12-15T19:00:00.000Z">`. That is 11:00 PT on Tuesday Dec 15, and 02:00 Thai time on Dec 16, which is why the page shows "12/16/2026" here.
- **Riot's schedule says Dec 15.** [Patch Schedule, Teamfight Tactics](https://support.riotgames.com/en-us/tft/events/patch-schedule-teamfight-tactics) lists "TFT 19.2 | December 15, 2026" under "Scheduled Date (Pacific Time)".
  - Its header says "Patches release on a Wednesday (PT) unless otherwise indicated". Dec 15, 2026 is a Tuesday, and so was 19.1's Dec 1, and neither row carries a weekday note. The page's own weekday rule does not fit its dates, so I do not rely on it.
- **Players are on 19.2.** The synced MetaTFT sample has 41,440 DIAMOND+ ranked games on patch 19.2 by 2026-12-16T08:04Z (`champion-tiers.yaml:6`). MetaTFT reads Riot's match data, so 19.2 is live, at least on the servers MetaTFT samples.
- **Other sites:**
  - MetaTFT (`/comps`) shows "19.2".
  - OP.GG shows "TFT Set 19 comps, meta & builds (patch 19.2)".
  - [TopMETA](https://topmeta.gg/en/update/tft-patch-19-2/) says "Live: December 16, 2026" and that each server takes the build after its own maintenance.
  - tactics.tools still shows "Top Comps (19.1d)", so it has not switched yet.
  - TFT Academy did not load in my browser, so it is not checked.
- **Exact live hour per region: not published by Riot, so it is unverified.** The first servers update during Dec 15 UTC or Dec 16 UTC, depending on region.

**Date to use: `"2026-12-15"` (D1 A).** It is Riot's scheduled date and the UTC date of Riot's notes. That is the same rule T034 used for 19.1 (D3 B: notes stamped `2026-12-01T19:00:00.000Z`, row `"2026-12-01"`, schedule "December 1, 2026"). It also fits 18.2 (schedule "September 10, 2026", row `"2026-09-10"`).

Either date mislabels a few hours of games, because `patchForMatch` cuts at 00:00 UTC and Riot rolls out region by region:
- **With `"2026-12-15"`:** 19.1 games played on Dec 15 UTC before a region's maintenance are labelled 19.2.
- **With `"2026-12-16"`:** 19.2 games played on Dec 15 UTC after an early region's maintenance are labelled 19.1.

No page shows the label (section 4), so the choice only affects stored data.

### 5.2 Plain "19.2" or a letter?

**Plain `"19.2"`.**
- Riot's notes contain only "19.2": a regex over the page for `19.2` plus a letter found none, and there is no dated mid-patch block yet.
- The four synced feed files all say `"19.2"`.
- MetaTFT and OP.GG say "19.2".
- If a mid-patch update later becomes "19.2b", the test's `basePatch` (`patch-consistency.test.ts:47`) already accepts a lettered brief against the feed's "19.2". No code change would be needed, only a new brief.

### 5.3 Where the brief's numbers come from

- **Every number** is copied from Riot's 19.2 notes (page text read on 2026-12-16).
- **Every tag** is a Set 19 api_name from MetaTFT's 19.2 lookup (`rls-19.2.0.6144448`, the one the sync used). Each champion is a shop champion (cost 1 to 5), so `sync:static` stores it. Smeech is cost 7 there, so it gets no tag, as in 19.1c.
- **Weight:** the synced 19.2 champion tier list is the after-patch sample. Most changed champions in the draft sit in its S or A band:
  - S: Graves, K/DA Akali, Twisted Fate.
  - A: Seraphine, Jax, Aurora, Dr. Mundo, K'Sante.
  - B: Gragas.
  - Items: Dragon's Claw is B and Nashor's Tooth is A in the synced item tiers.

## 6. Decisions for the owner (stop 2a)

### D1. `released` date for 19.2

- **A (Recommended): `"2026-12-15"`.** Riot's scheduled date and the notes' UTC date. Same rule as the 19.1 row. See 5.1.
- **B: `"2026-12-16"`.** TopMETA's live date and the date Riot's page shows in Thai time. It matches the older 18.1 row (notes `2026-08-25T18:00Z`, row `2026-08-26`), but not 19.1 or 18.2.

### D2. Brief text (the owner must approve the wording in 7.1)

- **A (Recommended): the draft in 7.1 as written.** 6 buffs, 6 nerfs, 6 adjustments and a tip, all within the schema limits.
- **B: the draft with swaps.** Each line below is a ready replacement entry from the same notes (Set 19 api_name tag in brackets; each is 48 characters or less):
  - `Hitmaker: 4-piece Big Shot AD 40% → 45%` [trait `DA_Hitmaker19`]
  - `Heartsteel: 7-piece effect +120% → +140%` [trait `DA_Heartsteel19`]
  - `Nashor's Tooth: attack speed 10% → 15%` [item `DA_NashorsTooth`]
  - `Ziggs: on-hit 37/56/84 → 33/50/75 AP` [champion `DA_Ziggs19`] (nerf)
  - `Smeech: base swipe 200/300 → 215/330 AD` (no tag; Smeech is not a shop champion)
  - `Superstar Rounds now grant 3 champions, not 2`: **do not use as written**. Untagged text that starts with "Superstar" picks up the Seraphine "Superstar" trait icon (`meta-brief.ts:101-112`). Tag it with a trait, or reword it to not start with a trait name.
- **C: the owner writes or edits the text.** The builder then copies it verbatim and the gates in section 8 still apply.

Editorial choices in the draft the owner should check:
- **Graves** is under nerfs. Riot says the 60% → 40% on-hit change is "primarily to nerf his relationship with Titanic Hydra", but also that it should be a buff to Graves/Lulu combos once Lulu's bug is fixed.
- **Lulu's** line is an adjustment because it is a bug fix plus Ashe's 60% → 45% compensation.
- **Values are 1 to 3 star**, as in the 19.1c brief. Riot also lists a fourth value for some units (Gragas 85 → 75 AP).
- **Left out** with 6 per list:
  - Lillia, Neeko, Varus, Camille, Renata Glasc, Tristana, Briar, Ekko, Jinx, Kayle, Thresh, Yuumi, Nunu and Aphelios changes;
  - Evelynn, Ziggs and Smeech changes;
  - Illbeats gold, Hitmaker 4 and Heartsteel 7;
  - Adaptive Helm, Steadfast Heart and Nashor's Tooth;
  - every artifact, augment and Crest/Crown change;
  - the "Radiant Crownguard now has the correct name" bug fix, and the other bug fixes.

### D3. `pnpm rederive`

- **A (Recommended): do not run it.** It is a live write on the pause list. Plain `pnpm rederive` would not relabel these rows anyway (section 4), and no page shows a match's patch label. New syncs label 19.2 games correctly from the merge on. Same as T034 D5 A.
- **B: after merge, the owner runs `pnpm rederive --all`.** This relabels stored 19.2 games from "19.1" to "19.2". It rewrites every `matches` and `player_matches` row, so it is a live Supabase write and a production touch point.

### D4. `/bis` shrank to 11 champions on "patch 19.1" (found while checking; not part of T042)

`f4282a0` cut `data/curated/19/champion-bis.yaml` from 59 champions (as of `2e664fc`) to 11. The file still says `patch: "19.1"` (`:11`), and live `/bis` shows "11 champions · patch 19.1".
- `scripts/sync-bis.ts:176-187` labels the file by a per-champion vote on the newest day's patch, and `:225` picks the winner.
- So on the morning of patch day most champions' newest MetaTFT day was still 19.1, and few champions passed the game-count floors.
- `champion-bis.yaml` and `augment-tiers.yaml` are not in the patch cross-check sources (`patch-consistency.test.ts:51`), so CI does not catch this.

Options:
- **A (Recommended): keep it out of T042.** The builder adds a Backlog row to `docs/audit/task-ledger.md` (text in 7.5). The Lead rechecks `/bis` after the next daily sync (2026-12-17 03:00 UTC, 10:00 Thai), which may refill it on more 19.2 games. `scripts/sync-bis.ts` is on the pause list, and changing it needs its own spec.
- **B: fold a fix into T042.** Not recommended: it adds a pause-list script, and the cause is only inferred from code, not reproduced.

## 7. Exact changes (recommended options)

### 7.1 `data/curated/19/meta-notes.yaml`: replace the whole file (D2 A)

I checked this text with the repo's `yaml` parser and the `metaNotesFileSchema` in a throwaway copy: it parses with no issues.
- buffs 6, nerfs 6, adjustments 6
- longest entry 48 characters (the Jazz line, exactly at the limit)
- tip 128 characters
- no em dash
- `→` is one character, as in the 19.1c file

```yaml
# Set 19 Patch 19.2 meta takeaways: Riot's patch 19.2 notes (December 15, 2026, Pacific Time).
# Entries are short free text (at most 48 characters, at most 6 per list) or
# objects with entity tags (`champion:`, `item:`, `trait:`) that render mini icons.
# Tags use Set 19 api_names, because names resolve across every set in the tables.
patch: "19.2"
title: Patch 19.2 brief
buffs:
  - trait: DA_Arcanist19
    text: "Arcanist: 6-piece team AP 30% → 35%"
  - trait: DA_TrueDamage19
    text: "True Damage: B-Side loss penalty 20% → 10%"
  - champion: DA_DrMundo19
    text: "Dr. Mundo: resists 60 → 65, heal 30% → 40%"
  - champion: DA_TwistedFate19
    text: "Twisted Fate: main target 110/165 → 125/190 AP"
  - champion: DA_KSante19
    text: "K'Sante: shield +50 AP at every star level"
  - item: DA_DragonsClaw
    text: "Dragon's Claw: max HP ratio 6% → 9%"
nerfs:
  - champion: DA_Seraphine19_Indie
    text: "Seraphine: damage 550/825 → 520/780 AP"
  - champion: DA_Gragas19
    text: "Gragas: heal 60/66/74 → 55/60/65 AP"
  - champion: DA_Jax19
    text: "Jax: EDM laser 50/75/115 → 42/63/100 AP"
  - champion: DA_Graves19
    text: "Graves: on-hit effectiveness 60% → 40%"
  - champion: DA_Aurora19
    text: "Aurora: max leap range 10 → 4 hexes"
  - champion: DA_AkaliKDA19
    text: "K/DA Akali: Vulnerable 10% → 8%"
adjustments:
  - trait: DA_Jazz19
    text: "Jazz: 4-piece reworked, Jazz champions gain more"
  - trait: DA_Virtuosos19
    text: "Classical: 4 heal 10% → 8%, 6 amp 35% → 38%"
  - trait: DA_IonicSpark19
    text: "Ionic Spark Tour: harder, waves 595 → 700"
  - champion: DA_Lulu19
    text: "Lulu: on-hit bug fixed, Ashe 60% → 45%"
  - "Star Power augment disabled until 19.3"
  - "Double Up: less loot to curb 3-star 4-costs"
tip: "First big balance pass of Set 19: Arcanist, True Damage and Dr. Mundo rise; Seraphine, Gragas, Jax, Graves and Aurora come down."
```

Source line for each entry, from Riot's 19.2 notes:

| Entry | Riot's line |
|---|---|
| Arcanist | Arcanist, 6-Piece Teamwide AP: 30% → 35% |
| True Damage | True Damage, B-Side: Penalty on Loss: 20% → 10% |
| Dr. Mundo | Dr. Mundo, Resists: 60 → 65; Upfront heal 30% → 40% |
| Twisted Fate | Twisted Fate, Primary Target Damage (AP): 110/165 → 125/190 |
| K'Sante | K'Sante, Shield: 550/650/800/950 AP → 600/700/850/1000 AP |
| Dragon's Claw | Dragon's Claw, Max HP Ratio: 6% → 9% |
| Seraphine | Seraphine, Ability Damage: 550/825/1160 AP → 520/780/1150 AP |
| Gragas | Gragas, Heal: 60/66/74/85 AP → 55/60/65/75 AP |
| Jax | Jax, EDM Laser Damage: 50/75/115 AP → 42/63/100 AP |
| Graves | Graves, On-Hit Effectiveness: 60% → 40% |
| Aurora | Aurora, Maximum Ability Leap Range: 10 hexes → 4 hexes |
| K/DA Akali | Akali (K/DA), Ability Vulnerable Debuff Ratio: 10% → 8% |
| Jazz | Jazz, 4 piece reworked, now grants more to Jazz champions |
| Classical | Classical, 4-Piece Classical Heal: 10% → 8%; 6-Piece Damage Amp: 35% → 38% |
| Ionic Spark Tour | Ionic Spark Prismatic Tour, Fansign hex now requires a 2-star champion; Wave Damage: 595 → 700 |
| Lulu | Lulu, on-hit damage from Whimsy now properly respects on-hit effectiveness; Ashe, On-Hit effectiveness: 60% → 45% |
| Star Power | Star Power, Temporarily Disabled, will be reworked for 19.3 |
| Double Up | "Reduced the overall amount of loot offered in Double Up", aimed at "reducing the frequency of three-star 4-costs" |
| Tip | "19.2 is our first big patch" plus the entries above |

Tags, checked against MetaTFT's 19.2 lookup:
- `DA_DrMundo19`, `DA_TwistedFate19`, `DA_AkaliKDA19` (cost 5); `DA_Graves19`, `DA_Aurora19` (cost 4); `DA_KSante19` (cost 3); `DA_Seraphine19_Indie`, `DA_Gragas19`, `DA_Jax19`, `DA_Lulu19` (cost 2). All are in `champion-tiers.yaml`.
- Traits `DA_Arcanist19` (Arcanist), `DA_TrueDamage19` (True Damage), `DA_Jazz19` (Jazz), `DA_Virtuosos19` (Classical), `DA_IonicSpark19` (Ionic Spark). `buildMetatftSnapshot` stores every lookup trait (`src/lib/static/metatft-static.ts:140`).
- Item `DA_DragonsClaw` is in `item-tiers.yaml`.

The two untagged lines start with "Star Power" and "Double Up". Neither is a Set 19 champion, item or trait name in the lookup.

### 7.2 `src/lib/sync/patches.ts` (D1 A): replace lines 21-26 with

```ts
export const PATCH_RELEASES: readonly PatchRelease[] = [
  { set: 17, patch: "17.1", released: "2026-04-15" },
  { set: 18, patch: "18.1", released: "2026-08-26" },
  { set: 18, patch: "18.2", released: "2026-09-10" },
  { set: 19, patch: "19.1", released: "2026-12-01" },
  { set: 19, patch: "19.2", released: "2026-12-15" },
];
```

With D1 B, the last row's date is `"2026-12-16"`, and the first expectation of the test in 7.3 uses `at("2026-12-16T00:00:00Z")` with the third using `at("2026-12-15T23:59:59Z")`.

### 7.3 `src/lib/sync/derive.test.ts`: insert after line 101 (the end of the 19.1 test)

```ts

  it("labels Set 19 games 19.2 from the 19.2 release", () => {
    expect(patchForMatch(19, at("2026-12-15T00:00:00Z"))).toBe("19.2");
    expect(patchForMatch(19, at("2026-12-16T08:00:00Z"))).toBe("19.2");
    expect(patchForMatch(19, at("2026-12-14T23:59:59Z"))).toBe("19.1");
  });
```

### 7.4 `src/lib/curated/meta-brief.test.ts`: replace line 150 with

```ts
    expect(brief?.patch).toBe("19.2");
```

`patch-consistency.test.ts` needs no change. Its `basePatch` comment at `:46` uses 19.1c only as an example.

### 7.5 Bookkeeping

- **`AGY_LOG.md`:** one T042 entry above T041, in the template at `AGY_LOG.md:9-18`, with every field.
  - Scope: the 19.2 brief, the `PATCH_RELEASES` row and green CI.
  - Changes: the 4 files above.
  - Owner decisions: D1 to D4 as chosen.
  - Gates: real numbers.
  - Not done: "no `pnpm rederive` (D3 A); 19.2 games synced before the merge keep the label 19.1" and the `/bis` follow-up.
  - `Deployed: no`.
  - Write that the live header read "Patch 19.1c" only as "seen on 2026-12-16".
- **`docs/audit/task-ledger.md`:**
  - Mark Backlog row `:36` `done in Phase 006 (T042)`.
  - Add a `## Phase 006: set-19-patch-19-2` table after the Phase 005 table, with a T042 row (Commit cell empty).
  - With D4 A, add this Backlog row:

    ```
    | `/bis` shrank on patch day: sync run 49749490663 (bot commit `f4282a0`) cut `data/curated/19/champion-bis.yaml` from 59 champions to 11 and labelled it `patch: "19.1"` while the other feed files say 19.2; live `/bis` showed "11 champions · patch 19.1" on 2026-12-16. Likely the newest-day patch vote (`scripts/sync-bis.ts:176-187`) and the game floors on a fresh patch; inferred from code, not reproduced. `champion-bis.yaml` and `augment-tiers.yaml` are not in `patch-consistency.test.ts`'s sources. Recheck after the next daily sync | T042 spec 2026-12-16 | todo |
    ```

## 8. Gates

Use the `node` forms (the space in the repo path breaks the `.CMD` shims).

1. **Red first.** Apply 7.1, 7.3 and 7.4 but not 7.2, then run:

   ```
   NO_COLOR=1 node node_modules/vitest/vitest.mjs run src/lib/curated/patch-consistency.test.ts src/lib/curated/meta-brief.test.ts src/lib/sync/derive.test.ts
   ```

   Expected: `Tests 3 failed | 34 passed (37)`, exactly:
   - `patch-consistency.test.ts`, "PATCH_RELEASES knows that patch...": `add { set: 19, patch: "19.2", released: "YYYY-MM-DD" } to src/lib/sync/patches.ts: expected [ '19.1' ] to include '19.2'`
   - `patch-consistency.test.ts`, "the newest release in PATCH_RELEASES...": `expected '19.1' to be '19.2'`
   - `derive.test.ts`, "labels Set 19 games 19.2 from the 19.2 release": `expected '19.1' to be '19.2'`

   The first patch-consistency test passes at this point because the brief now says 19.2.
2. **Green.** Apply 7.2 and rerun the same command. Expected: `Tests 37 passed (37)`.

   I ran gates 1 and 2 in a throwaway copy outside the repo (copied `src`, `test`, `data/curated` and the configs, `node_modules` linked) with exactly the changes in 7.1 to 7.4. Both results are as stated.
3. **`pnpm check`** with 0 failures. Use `node node_modules/typescript/bin/tsc`, eslint, vitest and knip forms if `pnpm` fails on the path. Expected tests: 682/682 (681 after T041, plus 1 new case). Knip clean.
4. **`pnpm build`:**
   - Report the page count and the `/comps/[slug]` path count from the prerender manifest.
   - T042 changes no route. T041 had 68/68 pages and 54 paths. If the counts differ, explain them by the comp files `f4282a0` renamed, not by T042.
   - Then confirm in `.next/server/app/index.html` that "Patch 19.2 brief", "Set 19 · Patch 19.2", "Arcanist: 6-piece team AP" and "Double Up: less loot" appear, and that "19.1c" does not.
5. **No em dashes:** a count of the em dash character (U+2014) gives 0 on `AGY_LOG.md`'s new entry, the ledger rows and the build report.

## 9. Production touch points

| Touch point | What happens | Who and when |
|---|---|---|
| Header pill and `/` brief | Read "Patch 19.2" and "Patch 19.2 brief" | Vercel production deploy after the owner merges; no `/api/revalidate` call needed, since the build prerenders them |
| Stored `matches.patch` | 19.2 games synced before the merge stay "19.1" (D3 A) | No one; with D3 B the owner runs `pnpm rederive --all` after the merge, a live write |
| `/bis` "11 champions · patch 19.1" | Unchanged by T042 (D4 A) | The Lead rechecks after the 2026-12-17 daily sync |

Nothing in T042 needs a live write, `sync:*`, `seed:*`, `riot:*`, SQL, a workflow run or a secret. The pause is because the owner must approve the brief wording (stop 2a) and the task is strict by order.

## 10. Out of scope

- `src/lib/curated/patch-consistency.test.ts` (no change needed; widening its sources to BIS and augments belongs to the D4 follow-up).
- `data/curated/19/champion-bis.yaml`, `augment-tiers.yaml`, `champion-tiers.yaml`, `item-tiers.yaml`, `openers.yaml` and `comps/` (generated; hand edits are overwritten).
- `scripts/sync-bis.ts` and every other sync script (pause list; D4).
- `data/curated/18/` (T036).
- `src/lib/curated/header-meta.ts`, `src/app/page.tsx`, `src/lib/curated/meta-brief.ts` (no logic change needed).
- `context/architecture.md`. Its `:647` 19.1c example stays true, and the stale "see data/curated/18/" pointer at `:703` belongs to T036.
- `docs/audit/phase-report.md` (the Lead's file).
- Running `pnpm rederive`, any `sync:*` without `--dry-run`, `seed:*`, `riot:*`, any workflow, SQL, `gh` writes, git commit or push, reading `.env.local`.

## 11. Checks

- **Rows re-checked:**
  - `docs/audit/task-ledger.md:36` (patch 19.2 Backlog row), checked against `patches.ts:25`, `meta-notes.yaml:5`, `champion-tiers.yaml:12` and a fresh test run (3 of 3 failing, as the row says).
  - The live header and `/bis` were read by GET on 2026-12-16.
- **Citations opened:**
  - Every `file:line` above was opened in this session:
    - `patches.ts:21-44`
    - `patch-consistency.test.ts:46-84`
    - `meta-brief.ts:1-175`
    - `meta-brief.test.ts:120-152`
    - `derive.test.ts:80-101`
    - `schemas.ts:72-79, 176-216`
    - `header-meta.ts:1-46`
    - `header-meta-pill.tsx:7-18`
    - `page.tsx:40`
    - `bis/page.tsx:32`
    - `augments/page.tsx:32`
    - `derive.ts:104`
    - `rederive.ts:1-30` and the upsert block
    - `sync-bis.ts:152-239`
    - `sync-meta.yml:26-27, 92-124`
    - `vercel.json:4-6`
    - `metatft-static.ts:117-171`
    - `AGY_LOG.md:1-56`
    - `task-ledger.md:9-12, 36, 58-69`
    - the four synced YAML heads
  - Riot's notes and schedule pages were read in the browser on 2026-12-16.
- **Pause-list hit:** none of the Target files is on `AGENTS.md`'s pause list (`AGENTS.md:76-81`). Production touch points are not `none` only for D3 B. The task pauses at stop 2a by order, and for the owner's approval of the brief text.

## Sources

- [Riot: Teamfight Tactics patch 19.2](https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-19-2/) (`2026-12-15T19:00:00.000Z`)
- [Riot Support: TFT patch schedule](https://support.riotgames.com/en-us/tft/events/patch-schedule-teamfight-tactics) ("TFT 19.2 | December 15, 2026", Pacific Time)
- [TopMETA: TFT Patch 19.2](https://topmeta.gg/en/update/tft-patch-19-2/) ("Live: December 16, 2026")
- [MetaTFT comps](https://www.metatft.com/comps) ("19.2"), [OP.GG TFT comps](https://op.gg/tft/meta-trends/comps) ("patch 19.2"), [tactics.tools](https://tactics.tools/) (still "19.1d")
- [Live site](https://tft-compstat.vercel.app/), read-only GETs of `/`, `/bis`, `/tiers/champions`

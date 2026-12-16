# T041 spec: the daily sync stops on a trait kind (R&B), not on the Crownguard name; store no kind for a "unique" trait that several champions carry

Phase 005 (`phase-005-sync-fix`, cut from `main` at `94ac238`). Strict. Pause after spec (stop 2a). Fixes ledger Backlog row 28 (`docs/audit/task-ledger.md:28`) and folds in row 29 (T034 nit). The only live steps are the owner's, after merge (one manual run of `sync-meta.yml` on `main`, then closing Issue #1).

## 1. Goal

The daily job has failed since MetaTFT updated its Set 19 lookup to the 19.2 build. The task title blames `DA_CrownguardRadiant`, but that line is a note, and notes never stop a run. The one fatal line is `DA_RnB19: kind unique on MetaTFT, origin on TFT Academy.` Make the sync store no kind for a trait that MetaTFT calls "unique" while two or more of its own shop champions carry it, so the run goes on with a note. Every other kind conflict still stops the run.

### Evidence gathered for this spec (2026-12-16, read-only)

**The failed run.** Scheduled run 49663120132 (2026-12-15 22:26 UTC, `main` at `aa657af`, read with `gh run view --log-failed`):
- `Static source: MetaTFT TFTSet19 lookup (patch pbe, release rls-19.2.0.6144448.Set19.Shipping.pbe, generated 2026-12-15T01:39:20.527Z)`
- `TFT Academy cross-check: 1 mismatches (90 champions, 50 traits, 152 shared items compared).`
- `mismatches:` has exactly one line: `DA_RnB19: kind unique on MetaTFT, origin on TFT Academy.`
- `notes:` has, among others, `DA_CrownguardRadiant: name "Radiant Crownguard" on MetaTFT, "Prismatic Crownguard" on TFT Academy.`
- Then `Cross-check failed: 1 mismatches with TFT Academy; nothing written.`

**The run before it passed.** Dispatch run 49552234109 (2026-12-15 13:33 UTC) read release `rls-19.1.0.6056524`, generated 2026-12-01. In that lookup `DA_RnB19` had no type, so it was a note. There was no Crownguard note. The run had 0 mismatches and wrote set 19. So the 19.2 lookup changed two things at once: Crownguard's name and R&B's type.

**Sources, fetched 2026-12-16:**

| Fact | MetaTFT 19.2 lookup | TFT Academy | Riot | tactics.tools | OP.GG |
|---|---|---|---|---|---|
| `DA_CrownguardRadiant` name | Radiant Crownguard | Prismatic Crownguard (updated 2026-12-14) | Radiant Crownguard (Data Dragon 16.24.1; patch 19.2 notes) | Prismatic Crownguard | Prismatic Crownguard |
| `DA_RnB19` kind | unique | origin | not published | Origin | no kind grouping shown |
| `DA_RnB19` holders | Mel (4), Rell (5) | Mel, Rell | not published | | Mel, Rell |

- MetaTFT: https://data.metatft.com/lookups/TFTSet19_latest_en_us.json. All 36 radiant items are named "Radiant ...". R&B has effects `[[1,1],[2,4]]` and the description "(2) Your strongest Mel and Rell are soul-linked ...".
- TFT Academy: https://api.tftacademy.com/api/collections/better_items/records?filter=set=19&perPage=500 (Crownguard is the only radiant not named "Radiant ...") and https://api.tftacademy.com/api/collections/better_traits/records?filter=set=19&perPage=500 (R&B `type: "origin"`, breakpoints [1, 2]; types are class 15, origin 14, unique 21).
- Riot patch notes 19.2 (12/16/2026): https://teamfighttactics.leagueoflegends.com/en-us/news/game-updates/teamfight-tactics-patch-19-2/ lists the bug fix "Radiant Crownguard now has the correct name." R&B is not mentioned.
- Riot Data Dragon 16.24.1: https://ddragon.leagueoflegends.com/cdn/16.24.1/data/en_US/tft-item.json ("Radiant Crownguard") and `.../tft-trait.json` ("R&B"; Data Dragon has no trait type).
- tactics.tools: https://tactics.tools/info/items (Radiant section, "Prismatic Crownguard") and https://tactics.tools/info/traits (R&B under "Origins").
- OP.GG: https://op.gg/tft/game-guide/items ("Prismatic Crownguard", 19.1 data) and https://op.gg/tft/set/19 (R&B, Mel and Rell, 1/2).

**Conclusions:**
- **Name:** "Radiant Crownguard" is right from patch 19.2: Riot fixed it, and Data Dragon and MetaTFT agree. TFT Academy, tactics.tools and OP.GG still show the 19.1 name. Nothing in the code needs to change for this; the next green sync stores "Radiant Crownguard".
- **Kind:** a unique trait belongs to one champion. R&B is carried by two, and TFT Academy and tactics.tools call it an origin. MetaTFT's "unique" contradicts MetaTFT's own unit list.
- **Whole class, not one item.** In the 19.2 lookup (90 shop units, cost 1 to 5), `DA_RnB19` is the only trait typed `unique` that 2 or more shop champions carry. 5 unique traits have no shop holder (`BaronNashor`, `Rakan`, `RisingStar`, `Superstar`, `Sona`), so the rule must be "2 or more holders", not "not exactly 1". No other kind conflict exists today.
- **What production holds now (inferred from the 13:33 run log, not queried):** R&B's kind is null (it was untyped in the 19.1 lookup) and Crownguard is named "Prismatic Crownguard". Option A keeps R&B at null, so tooltips do not change for it.
- **When it happens:** patch 19.2 was scheduled for 2026-12-15 PT (esports.gg, tftanalytics; live status not checked). MetaTFT's lookup tracks PBE builds (`patch pbe`), so it can run ahead of live and ahead of TFT Academy.

**Proof (throwaway copy outside the repo, no repo file changed):**
- With the change in section 5.1, the code on today's live MetaTFT, TFT Academy and Data Dragon data gives:
  - `{"champions":90,"traits":50,"items":152} mismatches []`
  - warning `MetaTFT types DA_RnB19 unique, but 2 shop champions carry it; its kind stays null.`
  - note `DA_RnB19: MetaTFT gives no trait type; TFT Academy says origin.`
  - the Crownguard name note
- Unchanged code on the same data gives the production mismatch exactly.
- The tests in section 6 give 2 failed, 25 passed on unchanged code, and 93/93 for all of `src/lib/static/` with the change.
- Type check of the changed file: clean.

### Decisions for the owner at stop 2a

- **D1, the fix.** A (recommended): rule-based, as in section 5. B: every kind conflict becomes a note. C: an exception for `DA_RnB19` only. D: store TFT Academy's kind. E: no code change. See the options table in section 5.
- **D2, fold in the T034 nit** (`context/architecture.md:1170-1171`, ledger row 29). A (recommended): yes, docs-only text in this task. B: leave it to a later task.
- **D3, the error text.** The thrown error says only `Cross-check failed: 1 mismatches with TFT Academy; nothing written.` That is what got misread: the lines in the log printed after it look like the reason, but the reason was one list higher. A (recommended): a follow-up row, no change now. B: put the mismatch lines into the error in this task, which adds `scripts/sync-static.ts:190-192` to the targets and needs a test seam the script does not have.
- **D4, after merge.** A (recommended): the owner, or TFT Lead with owner approval, dispatches `sync-meta.yml` once on `main`, then closes Issue #1 after the run is green. B: wait for the next scheduled run.

## 2. Target files

```
src/lib/static/metatft-static.ts
src/lib/static/metatft-static.test.ts
src/lib/static/academy-check.test.ts
context/architecture.md
AGY_LOG.md
```

`docs/audit/task-ledger.md` and `workflow/stages/02_build/output/*` are always allowed. `src/lib/static/academy-check.ts` is NOT a target: its existing "no type on MetaTFT" note (`academy-check.ts:124-125`) already handles a null kind.

## 3. Context to read

- `context/architecture.md:443-449` ("MetaTFT static source (T037)").
- `context/architecture.md:1164-1174` (the `/augments` lifetime paragraph, for D2).
- `AGY_LOG.md:1-40` (template and the T034 entry).
- `workflow/stages/03_review/output/task-T034-review.md` section 8 (the replacement text for D2).

## 4. Current behaviour

- `scripts/sync-static.ts:183-192`: the script prints the counts, then `mismatches:`, then `notes:`. It throws `Cross-check failed: N mismatches with TFT Academy; nothing written.` when any mismatch exists. Because the run stops, nothing is written (`writeSnapshot` is at :281).
- `src/lib/static/academy-check.ts:77-79`: `noteName` turns any name difference into a note, never a mismatch. It is used for champions (:100), traits (:129) and items (:154, after `cleanItemName`). So the Crownguard name cannot stop a run.
- `src/lib/static/academy-check.ts:123-128`, trait kind:
  - TFT Academy has a type and our kind is null: a note (`MetaTFT gives no trait type; TFT Academy says <type>.`).
  - Both present and different: a mismatch (`kind <ours> on MetaTFT, <theirs> on TFT Academy.`).
- `src/lib/static/metatft-static.ts:116-117`: `playable` is the parsed shop units of cost 1 to 5.
- `src/lib/static/metatft-static.ts:132-144`: each trait's kind is MetaTFT's `type`, lower-cased, if it is a `TraitKind` (`game.ts:45-46,54-56`), else null. The code never checks a type against the unit list.
- `src/lib/static/metatft-static.ts:145-146`: one warning lists every null kind (`No trait type for ...; their kind stays null.`).
- `src/lib/static/game.ts:44`: `traits.kind` is only the tooltip header label. `src/components/comp-details.tsx:88` prints `TRAIT_KIND_LABELS[detail.kind]`. A null kind shows no label, as for the 12 genre traits MetaTFT leaves untyped today.
- `.github/workflows/sync-meta.yml:25-27` and `:130-147`: cron `0 3 * * *` (observed start times 16:53 to 22:26 UTC). On failure the job comments `Failed again: <run url>` on the open `sync-failure` issue (#1: open, 17 comments, last 2026-12-15T22:27:19Z). The 2026-12-16 scheduled run had not started when this spec was written; on unchanged `main` it will fail the same way.

## 5. Contracts and invariants

- **No hand-made fallback:** the fix uses no TFT Academy value and no per-trait or per-set list. A contradicted kind is stored as null (no label), not as "origin".
- **The cross-check still stops on real conflicts:** origin vs class, a unique type on a trait with 0 or 1 shop holder, and every champion, breakpoint and item check stay mismatches.
- **A later Riot rename still shows:** name differences stay notes in the log, as they are today. If Riot ever made R&B a one-champion trait while TFT Academy kept "origin", the kind conflict would stop the run again.
- **Nothing from TFT Academy is stored** (`architecture.md:448`).
- **The snapshot shape does not change:** `traits.kind` is already nullable; there is no migration and no schema change.
- No change to `academy-check.ts`, the scripts, the workflows, the fixture file, or Set 18 and the CommunityDragon path.

### Options for D1

| Option | What it lets through | Set-specific | Stops a later real conflict |
|---|---|---|---|
| A. Rule in `buildMetatftSnapshot`: a "unique" type with 2+ shop holders is stored as null, with one warning (recommended) | Only a MetaTFT "unique" label that MetaTFT's own unit list contradicts, shown as no label | no | yes |
| B. Every kind disagreement becomes a note, kind null | Every kind conflict, including origin vs class | no | no |
| C. Hand-written exception for `DA_RnB19` | Whatever that entry says, even after the sources agree | yes | no |
| D. Store TFT Academy's kind | Nothing is stopped; TFT Academy becomes a stored source, against `architecture.md:448` and the no-fallback rule | no | no |
| E. No code change, wait for the sources to agree | Nothing; the daily sync (static, meta, BIS, openers) stays down and Issue #1 gets a comment each day | no | yes |

### Builder steps (exact changes)

### 5.1 `src/lib/static/metatft-static.ts`

Line 10: add `type TraitKind` to the `./game` import:

```ts
import { AUGMENT_RARITIES, isChampionCost, isTraitKind, type ItemKind, type TraitKind, type TraitStyle } from "./game";
```

Replace lines 132-146 (from `const traits = data.traits.map(` through the `No trait type` warning) with the block below. Lines 147-148 (the `unbroken` warning) stay as they are.

```ts
  // A unique trait belongs to one champion. A unique type that two or more of the lookup's own
  // shop champions contradict (MetaTFT's 19.2 lookup types R&B, carried by Mel and Rell, unique)
  // is not stored: the kind stays null, and the TFT Academy check prints a note for it (T041).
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
      api_name: trait.apiName,
      set_id: setId,
      name: trait.name,
      breakpoints: traitBreakpoints(trait.effects, METATFT_TRAIT_STYLES),
      icon_url: iconFor(traitIcons, trait.apiName),
      description: null,
      effects: [],
      kind,
    };
  });
  const untyped = traits
    .filter((trait) => trait.kind === null && !contradicted.has(trait.api_name))
    .map((trait) => trait.api_name);
  if (untyped.length) warnings.push(`No trait type for ${untyped.join(", ")}; their kind stays null.`);
```

Holders are counted from `playable` (shop units of cost 1 to 5) only, so other forms such as `TFT19_Elise` do not count. A unit that lists a trait twice counts once.

### 5.2 Docs

**`context/architecture.md`**:
- Insert a new bullet directly after line 448, the cross-check bullet:

  ```
  - A trait MetaTFT types `unique` that two or more of the lookup's shop champions carry is stored with no kind (one warning per trait), so the cross-check prints the "no trait type" note for it instead of a mismatch (T041; MetaTFT's 19.2 lookup types R&B, carried by Mel and Rell, unique, and TFT Academy says origin). Any other kind difference still stops the run. Name differences are always notes, never mismatches: from patch 19.2 Riot and MetaTFT say "Radiant Crownguard" while TFT Academy still says "Prismatic Crownguard".
  ```

- D2: at lines 1170-1171, replace `Removing the pill returns `/augments` to 30d / 1y, which is how this was\n    confirmed.` with this text, keeping the 4-space indent and wrapping so the paragraph still reads well:

  ```
  Removing the pill returned `/augments` to 30d / 1y before T034, which is how this was
  confirmed.
  ```

  The rest of the paragraph stays the same.

**`AGY_LOG.md`**: add a new entry above the T034 entry, using the file's template:
- `## Task T041: the daily sync stops on R&B's trait kind; store no kind for a contradicted unique type`
- `AGY-Task: T041`
- Roadmap: none (team task T041, phase-005-sync-fix; ledger row 28).
- Scope, Changes Delivered, Gates, Not done, and `Deployed: no`.

**`docs/audit/task-ledger.md`**:
- Row 28: set the status to `done in Phase 005 (T041)`. Correct its cause to `DA_RnB19: kind unique on MetaTFT, origin on TFT Academy` (the Crownguard line was a note).
- Row 29: if D2 is A, set it to `done in Phase 005 (T041)`.
- Add a `## Phase 005: sync-fix` table, with the same columns as Phase 004 and a T041 row.
- Add 3 follow-up rows:
  1. TFT Academy, tactics.tools and OP.GG still say "Prismatic Crownguard" after Riot's 19.2 fix. Re-check that the Crownguard name note goes away once TFT Academy updates. No action in code.
  2. MetaTFT's lookup tracks PBE builds (`patch pbe`), so a PBE change can stop the live daily sync before live and TFT Academy catch up.
  3. The thrown error names only a count. Put the mismatch lines into it, in `scripts/sync-static.ts:190-192` (if D3 is A).
- Backlog row 13: add `phase 5: T041` to its progress text.

## 6. Tests to add (red first)

**`src/lib/static/metatft-static.test.ts`**, add 2 cases in `describe("buildMetatftSnapshot")`, after the case at :59-73:

```ts
  it("stores no kind for a unique type that two or more shop champions carry, with one warning", () => {
    const lookup = copy();
    lookup.units[0]!.traitApiNames = ["DA_KDA19", "DA_Choreographer19", "DA_IonicSpark19"];
    lookup.traits.find((t) => t.apiName === "DA_IonicSpark19")!.type = "unique";
    const built = build(lookup);
    expect(built.traits.find((t) => t.api_name === "DA_IonicSpark19")!.kind).toBeNull();
    expect(built.warnings).toContain(
      "MetaTFT types DA_IonicSpark19 unique, but 2 shop champions carry it; its kind stays null.",
    );
    expect(built.warnings).toContain(
      "No trait type for DA_KDA19, DA_Heartsteel19, DA_TrueDamage19, DA_OceanSong19; their kind stays null.",
    );
  });

  it("keeps a unique type that one shop champion carries", () => {
    const lookup = copy();
    lookup.traits.find((t) => t.apiName === "DA_Choreographer19")!.type = "unique";
    expect(build(lookup).traits.find((t) => t.api_name === "DA_Choreographer19")!.kind).toBe("unique");
  });
```

- Case 1 fails on current code with `AssertionError: expected 'unique' to be null`. The count of 2, not 3, proves that the non-shop `TFT19_Elise` (`__fixtures__/set19-sources.ts:16`) is not counted.
- Case 2 is a guard and passes on current code.

**`src/lib/static/academy-check.test.ts`**:
- Add a helper after `check` (:16-21):

```ts
/** The cross-check of a changed MetaTFT lookup. */
const checkLookup = (lookup: typeof LOOKUP_19, raw: Raw = copy()) =>
  crossCheckAcademy(buildMetatftSnapshot(lookup, { setId: 19, ddragon: DDRAGON_16_24_1 }), {
    champions: parseAcademyPage(raw.champions, "better_champions"),
    traits: parseAcademyPage(raw.traits, "better_traits"),
    items: parseAcademyPage(raw.items, "better_items"),
  });
```

- Add 2 cases after "reports a different trait kind" (:75-78), which stays unchanged:

```ts
  it("notes, not stops on, a unique type that two shop champions carry", () => {
    const lookup = structuredClone(LOOKUP_19);
    lookup.units[0]!.traitApiNames = ["DA_KDA19", "DA_Choreographer19", "DA_IonicSpark19"];
    lookup.traits.find((t) => t.apiName === "DA_IonicSpark19")!.type = "unique";
    const raw = copy();
    row(raw, "champions", "DA_19_Ahri").traitContributions = { DA_KDA19: 1, DA_Choreographer19: 1, DA_IonicSpark19: 1 };
    const result = checkLookup(lookup, raw);
    expect(result.mismatches).toEqual([]);
    expect(result.notes).toContain("DA_IonicSpark19: MetaTFT gives no trait type; TFT Academy says origin.");
  });

  it("still reports a unique type that one shop champion carries", () => {
    const lookup = structuredClone(LOOKUP_19);
    lookup.traits.find((t) => t.apiName === "DA_Choreographer19")!.type = "unique";
    expect(checkLookup(lookup).mismatches).toEqual(["DA_Choreographer19: kind unique on MetaTFT, class on TFT Academy."]);
  });
```

- Case 1 fails on current code: `AssertionError: expected [ Array(1) ] to deeply equal []`. The one item is `DA_IonicSpark19: kind unique on MetaTFT, origin on TFT Academy.`, the same shape as production.
- Case 2 is a guard and passes on current code.

All four cases were run in a throwaway copy:
- Unchanged code: 2 failed (both red cases above, with exactly those reasons) and 25 passed (the two files plus the scratch cases).
- With section 5.1: 93/93 across `src/lib/static/`.

The existing cases stay unchanged and pass, including the exact `No trait type` warning at `metatft-static.test.ts:69-71` and the fixture agreement at `academy-check.test.ts:31-43`.

## 7. Gates

Windows note: `tsx.CMD` breaks on the space in the repo path (T039 follow-up). Use the `node` forms below, from the repo root.

1. **Red first:** add the tests, then run `pnpm vitest run src/lib/static/metatft-static.test.ts src/lib/static/academy-check.test.ts`, or `node node_modules/vitest/vitest.mjs run src/lib/static/metatft-static.test.ts src/lib/static/academy-check.test.ts`. Expect exactly the 2 failures in section 6. Then apply section 5.1 and run it again: all pass.
2. **`pnpm check`** (typecheck, lint, test, knip) with 0 failures. knip has nothing new to flag: `TraitKind` is already exported (`game.ts:46`), and the change adds no export.
3. **`pnpm build`**: record the page count and the `/comps/[slug]` path count (T034: 68/68 pages, 54 paths; the counts follow live comp rows). Route shapes stay 1d / 1w.
4. **Dry run (safe, read-only):**

   ```
   node node_modules/tsx/dist/cli.mjs --conditions=react-server --env-file-if-exists=.env.local scripts/sync-static.ts --dry-run
   ```

   This is the daily command (no `--set`).
   - **What it does:** GET requests to CommunityDragon, MetaTFT, Data Dragon and TFT Academy, plus one SELECT on `tft_sets` (`sync-static.ts:201-207`). It returns at `:275-278`, before `writeSnapshot` (:281) and `revalidateSite` (:283).
   - **Secrets:** tsx loads `.env.local` itself. Never open, print or echo it.
   - **Expect:**
     - the `Refreshing active set 19 from MetaTFT` line
     - `TFT Academy cross-check: 0 mismatches`
     - the warning `MetaTFT types DA_RnB19 unique, but 2 shop champions carry it; its kind stays null.`
     - the note `DA_RnB19: MetaTFT gives no trait type; TFT Academy says origin.`
     - the Crownguard name note
     - `Dry run: nothing written.`
     - exit code 0
   - **If the result differs, stop and report it.** A new mismatch or a different lookup release means the sources moved again.

**Not allowed in this task:** `pnpm sync:static` without `--dry-run`, any other `sync:*`, `seed:*`, `riot:*` or `rederive`, starting `sync-meta.yml` (its last step pushes to `main`, so never on this branch), SQL, and any `gh` write.

## 8. Production touch points

Not `none`. All of these come after merge, on `main` only, and are run by the owner, or by TFT Lead with explicit owner approval:

1. **Run the sync once (D4 A).**
   - **How:** dispatch `sync-meta.yml` on `main`, after the Vercel production deployment of the merge is ready. Do not run it between 02:30 and 03:45 UTC, when it could race the 03:00 UTC schedule (`sync-meta.yml:35`).
   - **What it writes:** Set 19 static rows (Crownguard becomes "Radiant Crownguard"; R&B's kind stays null), revalidates `static`, then runs the meta, BIS and openers steps. If `data/curated` changed, the bot commits to `main`.
   - **Expect in "Sync static game data":** the dry-run lines from gate 4, with `Wrote set 19;` in place of `Dry run: nothing written.`.
   - If it fails, nothing from the static step is written. Send the log to the team.
2. **Close GitHub Issue #1** (`sync-failure`) after that run is green, with a comment linking the run. This is a `gh` write: owner only.
3. **Timing:** if the merge lands after the 2026-12-16 scheduled run, that run fails once more and adds another comment to Issue #1. That is harmless. TFT Academy or MetaTFT can also change before the rerun; gate 4 run on `main` just before dispatch shows this.

No migration, no secret, no Vercel or GitHub setting change.

## 9. Out of scope

- `src/lib/static/academy-check.ts`, `scripts/sync-static.ts` (unless D3 is B), `scripts/lib/`, `.github/workflows/`, `src/lib/static/__fixtures__/set19-sources.ts`.
- Any change to name comparison (names stay notes), item kinds, and storing or preferring TFT Academy data.
- Filling R&B or the 12 untyped genre traits with a kind by hand.
- `docs/runbooks/set-19-rollover.md` (its expected notes are dated 2026-12-15; L1 and L2 are done).
- Set 18 removal and the CommunityDragon path (T035/T036), and ledger rows 26, 27, 30 and 31.
- The stale comps backlog row (`docs/audit/task-ledger.md:14`).

## 10. Checks

- **Rows re-checked:**
  - `docs/audit/task-ledger.md:28`: the failure is real, but the stated cause is wrong. The fatal line is R&B's kind; the Crownguard line is a note (run 49663120132 log).
  - `docs/audit/task-ledger.md:29`: still true. `architecture.md:1170-1171` still reads "Removing the pill returns `/augments` to 30d / 1y".
  - `docs/audit/task-ledger.md:13`: progress text current to phase 4.
- **Citations opened:**
  - Repo files: `scripts/sync-static.ts` (170-289), `scripts/lib/static-sources.ts` (1-47), `src/lib/static/academy-check.ts` (1-164), `src/lib/static/academy-check.test.ts` (1-110), `src/lib/static/metatft-static.ts` (1-255), `src/lib/static/metatft-static.test.ts` (1-157), `src/lib/static/__fixtures__/set19-sources.ts` (1-85), `src/lib/static/game.ts` (40-56), `src/components/comp-details.tsx` (88), `.github/workflows/sync-meta.yml` (25-35, 130-147), `context/architecture.md` (440-452, 1164-1174), `docs/runbooks/set-19-rollover.md` (22, 53-54, 84), `AGENTS.md` (37-48, 76-80), `AGY_LOG.md` (1-40), `docs/audit/task-ledger.md` (1-50), `package.json` (scripts), `workflow/stages/01_spec/output/task-T040-spec.md` (shape).
  - Read-only commands: `gh run list --workflow sync-meta.yml`, `gh run view 49663120132 --log-failed`, `gh run view 49552234109 --log`, `gh issue view 1`.
  - The source URLs in section 1, and the throwaway reproduction (since removed).
- **Pause-list hit:** none by path (`src/lib/static/` is not on `AGENTS.md:76-80`). Production touch points are not `none`, so the task pauses at stop 2a.

STATUS: T041 | SPEC DONE | workflow/stages/01_spec/output/task-T041-spec.md

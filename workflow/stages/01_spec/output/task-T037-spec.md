# T037 spec: MetaTFT as the Set 19 static source while CommunityDragon lacks Set 19

Phase 001 (`phase-001-set-19-rollover`). Strict. Pause after spec (stop 2a). Follows T033 (runbook) and comes before T034.

## 1. Goal

Let the owner load Set 19 champions, traits and items from MetaTFT's public Set 19 lookup while CommunityDragon still has no Set 19, with every run checked against TFT Academy and nothing filled in by hand, and keep the daily job working after the flip without ever giving it `--allow-set-rollover`. The runbook gets exact commands for path T037 in place of every `<<T037: ...>>` placeholder.

### Decisions for the owner at stop 2a

The builder builds every option marked (Recommended) unless the owner picks otherwise at stop 2a; any other pick sends this spec back to Stage 01 for an amendment first.

| # | Decision | A (Recommended) | B |
|---|---|---|---|
| D1 | How the source is chosen, and how it goes back to CommunityDragon | A code allow-list `METATFT_STATIC_SETS = {19}` plus a `--source cdragon\|metatft` flag. Explicit runs default to CommunityDragon. The daily run (no `--set`) refreshes the active set from MetaTFT only when that set is on the list and CommunityDragon does not list it. When CommunityDragon starts listing it, the daily run stops with an alarm, and switching back is an attended team task that removes 19 from the list. | No list and no flag: any set CommunityDragon lacks loads from MetaTFT on its own, and goes back to CommunityDragon on its own the day CommunityDragon lists it. Less code, but the source changes unattended and nobody compares the two first; `--set 19` would also quietly change source. |
| D2 | Text that MetaTFT's curve tables cannot give reliably | Trait `description` null and `effects` empty on path T037; augment descriptions null on path T037. Champion ability text and item text stay as today (MetaTFT, labelled `pbe`). | Render trait and augment text with linear interpolation of MetaTFT's sparse curve tables. It matched TFT Academy on only 65 of 84 Set 19 trait effects, so numbers would be unverified. |
| D3 | Icons on path T037 | Riot Data Dragon icon URLs (`ddragon.leagueoflegends.com`), which needs one `next.config.ts` image host and a wider augment icon check in `schemas.ts`. | No icons for Set 19 (`icon_url` null) until the switch-back. No config change, but the site shows Set 19 without pictures. |
| D4 | A TFT Academy mismatch during the daily refresh | The daily job fails like an attended run (alarm issue opens; meta sync waits until the team fixes it). | The daily refresh skips the static write, warns, and exits 0 so the meta sync goes on with yesterday's static rows. Quieter, but a drift can go unseen. |
| D5 | The daily job after a path T037 rollback | The owner disables the workflow right after a rollback (runbook step, no code). | T037 also makes `sync:meta` refuse when MetaTFT's set is not the active set. More code in a pause-list file, and it changes today's `Set 19 has no static data yet` alarm. |
| D6 | Unknown reuse terms of MetaTFT, TFT Academy and Riot Data Dragon | The owner records at stop 2a that they accept the unknown terms for: reading MetaTFT's lookup (already a source for meta and tooltips), reading TFT Academy's public API as a check only (nothing from it is stored or shown), and linking Riot Data Dragon icons. The builder notes that acceptance in `AGY_LOG.md`. | The owner does not accept. T037 stops here and the live run waits for path CD. |

## 2. Target files

```text
scripts/sync-static.ts
scripts/sync-meta.ts
scripts/lib/static-sources.ts
src/lib/static/sources.ts
src/lib/static/sources.test.ts
src/lib/static/metatft-static.ts
src/lib/static/metatft-static.test.ts
src/lib/static/academy-check.ts
src/lib/static/academy-check.test.ts
src/lib/static/__fixtures__/set19-sources.ts
src/lib/static/cdragon.ts
src/lib/curated/schemas.ts
src/lib/curated/augment-tiers.test.ts
next.config.ts
docs/runbooks/set-19-rollover.md
AGENTS.md
context/architecture.md
AGY_LOG.md
```

New files: `scripts/lib/static-sources.ts`, `src/lib/static/sources.ts`, `src/lib/static/sources.test.ts`, `src/lib/static/metatft-static.ts`, `src/lib/static/metatft-static.test.ts`, `src/lib/static/academy-check.ts`, `src/lib/static/academy-check.test.ts`, `src/lib/static/__fixtures__/set19-sources.ts`. No new dependency. No migration. `.github/workflows/sync-meta.yml` does not change.

## 3. Context to read

- `context/architecture.md` section 4.8 "Static data sync (Phase 2)", lines 384 to 441, and section 7.5 "Sources" and "Rules", lines 997 to 1017.
- `context/architecture.md` lines 1228 to 1231 (icons and `remotePatterns`).
- `docs/runbooks/set-19-rollover.md` in full (146 lines).
- `workflow/stages/01_spec/output/task-T033-spec.md` sections 1 and 4 (why CommunityDragon has no Set 19).
- `node_modules/next/dist/docs/` guide for `images.remotePatterns` before editing `next.config.ts` (AGENTS.md line 63).
- `src/lib/static/cdragon.ts` lines 106 to 184 and 251 to 425, `src/lib/static/metatft-text.ts` lines 32 to 113, `scripts/sync-static.ts` in full, `scripts/sync-meta.ts` lines 881 to 954.

## 4. Current behaviour

All read on 2026-12-15 at HEAD f1dc380.

- **Source and set choice.** `scripts/sync-static.ts:167-173` reads CommunityDragon `latest/content-metadata.json`, fetches `<version>/cdragon/tft/en_us.json` and calls `pickSet`. Without `--set` it takes the newest standard set (`src/lib/static/cdragon.ts:111-119`); with `--set 19` it throws `Set 19 not found. Standard sets in the data: ...` (`cdragon.ts:120-125`). CommunityDragon's live data (16.24) lists sets up to 18 (T033 spec section 4). There is no other static source and no `--source` flag (`sync-static.ts:155-161`).
- **MetaTFT is already read**, but only for trait types and ability/item text: `fetchLookup` (`sync-static.ts:51-73`) calls `fetchSetLookup` (`scripts/lib/meta-feed.ts:183-195`) at `https://data.metatft.com/lookups/TFTSet<N>_latest_en_us.json` (`meta-feed.ts:158`, `184`), and checks `_metadata.set` (`meta-feed.ts:186-188`). Its lookup schema reads only `traits[].type`, `units`, `items`, `_metadata` (`meta-feed.ts:160-166`).
- **Rollover guard (T033 problem P4).** After the summary, `sync-static.ts:181-190` reads the active set and throws `Set rollover refused: the active set is X, the live game data is set Y.` when they differ and `--allow-set-rollover` is absent; the check runs before the dry-run exit (`sync-static.ts:192-195`). The daily job runs `pnpm sync:static` with no flag (`.github/workflows/sync-meta.yml:76-80`). So once Set 19 is active while CommunityDragon tops out at 18, the daily step throws `the active set is 19, the live game data is set 18`.
- **Writes.** `writeSnapshot` (`sync-static.ts:130-152`) clears the old active flag, upserts the set, traits, champions, items (batches of 500), then marks items outside the pool inactive; `main` then revalidates `static` (`sync-static.ts:197-200`).
- **Snapshot shape.** `buildStaticSnapshot` (`cdragon.ts:293-425`): traits carry `breakpoints` from `traitBreakpoints`, `icon_url`, `description`, `effects`, `kind` (`cdragon.ts:301-315`); champions are cost 1 to 5 with traits (`cdragon.ts:335`), with `is_shop_unit: true`, `team_planner_code`, `ability_name`, `ability_text`, `text_source` (`cdragon.ts:336-358`); items carry `kind`, `components`, `grants_trait`, `icon_url`, `is_active: true` and text (`cdragon.ts:375-410`); the set row is `{ id, mutator, name: setDisplayName(..), patch, is_active: true }` (`cdragon.ts:412-419`).
- **Trait styles.** `traitBreakpoints` maps CommunityDragon style codes 1 bronze, 3 silver, 4 unique, 5 gold, 6 prismatic (`cdragon.ts:143-149`), drops `minUnits` null or below 1 and unknown styles, and keeps the lowest style when a count repeats (`cdragon.ts:157-165`). The map is fixed; there is no parameter.
- **MetaTFT style codes differ.** Verified in Stage 01: on Set 18, MetaTFT's lookup and CommunityDragon 16.24 agree on 90 of 91 trait effects with `minUnits` of 1 or more when MetaTFT's codes are read as 1 bronze, 3 silver, 4 gold, 5 prismatic, 6 unique (the one exception is dropped by `traitBreakpoints` in both). On Set 19, MetaTFT read that way gives the same breakpoints as TFT Academy (whose `colors` use CommunityDragon's codes) for all 50 traits.
- **Text helpers.** `lookupUnitSchema`, `lookupItemSchema` (`src/lib/static/metatft-text.ts:32-55`), `abilityText` (1 to 3 stars, `metatft-text.ts:93-104`) and `itemText` (key 1, `metatft-text.ts:107-113`). A curve tag ignores its `column` attribute and uses the star scope (`metatft-text.ts:191-212`), which is why Set 19 trait text with sparse curves and `column="N"` cannot be rendered reliably (decision D2).
- **Augments.** `sync-meta.ts:939-950` takes the version stored in `tft_sets.patch` (via `scripts/lib/references.ts:65`) and calls `fetchCdragonAugments` (`sync-meta.ts:905-925`), which throws `CommunityDragon <version> lists no augments for set N.` when the set is absent (`sync-meta.ts:907-908`). So on path T037 the first `sync:meta --seed` would fail at augments. Icons come from `cdragonAssetUrl` (`sync-meta.ts:920`); `AugmentInfo` is `{ name, rarity, iconUrl, description }` (`src/lib/curated/augment-sync.ts:45-50`) and rarity is `"Silver" | "Gold" | "Prismatic"` (`augment-sync.ts:21-25`).
- **Icon checks.** `next.config.ts:8-10` allows only `https://raw.communitydragon.org/*/game/assets/**`. The augment file schema accepts only CommunityDragon asset URLs (`src/lib/curated/schemas.ts:336-341`, used at `351`), and `src/lib/curated/augment-tiers.test.ts:36` pins that error text.
- **Tables.** `tft_sets(id, mutator, name, patch, is_active)` with one active row (`supabase/migrations/20260911120000_init.sql:31-38`); `traits`, `champions`, `items` use `api_name` as primary key, `icon_url` is nullable, `champions.cost` must be 1 to 5, `items.grants_trait` references `traits(api_name)` (`init.sql:40-65`). `traits.description` is nullable and `traits.effects` defaults to `[]` (`supabase/migrations/20260913120000_trait_descriptions.sql:12-13`).
- **After a rollback.** `sync-meta.ts:1082-1098` takes the set from MetaTFT's feeds and only checks that static rows exist for it, not that it is active; `scripts/sync-bis.ts:156` and `scripts/sync-openers.ts:56` default to the highest stored set.
- **Set 19 data facts (public GETs in Stage 01, files from 2026-12-15).** MetaTFT lookup `_metadata`: `set` TFTSet19, `setName` "Set 19", `patch` "pbe", `release` "rls-19.1.0.6056524.Set19.Shipping.pbe", `generated` 2026-12-01T09:41:07.660Z. 126 unit entries, of which exactly 90 have `shopUnit: true` and cost 1 to 5; the other forms (`TFT19_Elise`, `TFT19_Nidalee_Cougar`, `TFT19_Seraphine`, `TFT_Shyvana19`, `TFT19_Chogath`, instruments, dummies) have `shopUnit: false`. 50 traits, 159 items, 372 augments (rarity Gold, Silver or Prismatic). `codeValue` equals TFT Academy's `hexIndex` for all 90 champions (on Set 18 it also equalled CommunityDragon's Team Planner code for 65 of 65). Data Dragon 16.24.1 has icons for 90 of 90 champions, 50 of 50 traits, 154 of 159 items (missing `DA_Artifact_SnipersFocus`, `TFT19_MundoUnique_Contract`, `DA_GlitterBomb19_Emblem`, `TFT19_Heartsteel19_Selector1`, `TFT19_Heartsteel19_Selector2`) and 350 of 372 augments. A dry simulation of the section 5.4 cross-check on these files gave 0 mismatches and 32 notes (13 traits MetaTFT leaves untyped that TFT Academy calls origins; Beach Pop and Mystical Instrument with no breakpoints in either source; 7 items only MetaTFT lists; 10 items only TFT Academy lists). Lee Sin and Mordekaiser HP differ on TFT Academy, but HP is not stored.

## 5. Contracts and invariants

### 5.1 Source choice (`src/lib/static/sources.ts`, pure)

```ts
export type StaticSource = "cdragon" | "metatft";
/** Sets that may load static data from MetaTFT while CommunityDragon lacks them. Holds no data. */
export const METATFT_STATIC_SETS: ReadonlySet<number> = new Set([19]);
export function parseStaticSource(value: string | undefined): StaticSource | undefined;
export function chooseStaticSource(input: {
  set?: number;
  source?: StaticSource;
  activeSet: number | null;
  cdragonSets: readonly number[]; // standard set numbers in CommunityDragon's en_us.json
  cdragonVersion: string;         // e.g. "16.24"
}): { setId?: number; source: StaticSource; notice?: string };
export function augmentSource(setId: number): StaticSource;
```

Rules, in order:

1. `parseStaticSource`: undefined stays undefined; `"cdragon"` and `"metatft"` pass; anything else throws `--source expects cdragon or metatft, got "<value>".`
2. `source` metatft and no `set`: throw `--source metatft needs --set <number>.`
3. `source` metatft and `set` N not in the list: throw `Set N is not cleared for MetaTFT static data (METATFT_STATIC_SETS in src/lib/static/sources.ts lists 19).` (the list printed from the constant).
4. `source` metatft and N in the list: `{ setId: N, source: "metatft" }`, whether or not CommunityDragon lists N (this is what the switch-back comparison runs).
5. `set` N with `source` cdragon or no `source`: `{ setId: N, source: "cdragon" }`. An explicit `--set` never changes source on its own.
6. No `set` and no `source` (the daily run), active set A on the list:
   - CommunityDragon lists A: throw `Set A is active and cleared for MetaTFT static data, but CommunityDragon <cdragonVersion> now lists it.\nSwitching back is an attended step (docs/runbooks/set-19-rollover.md, Check): compare pnpm sync:static --set A --dry-run with pnpm sync:static --set A --source metatft --dry-run, then remove A from METATFT_STATIC_SETS.`
   - CommunityDragon does not list A and A is above CommunityDragon's newest standard set M: `{ setId: A, source: "metatft", notice: "Refreshing active set A from MetaTFT: CommunityDragon <cdragonVersion> lists sets up to M." }`
   - otherwise: rule 7.
7. Everything else: `{ source: "cdragon" }` with no `setId`, which is exactly today's behaviour (newest CommunityDragon set, then the rollover guard).
8. `augmentSource(setId)`: `"metatft"` when `setId` is on the list, else `"cdragon"`.

The list is not a data fallback (AGENTS.md line 65): it names which source may be read, holds no champion, trait or item, and every gap still fails or is flagged. Before L1 nothing changes for the daily job, because the active set (18) is not on the list.

### 5.2 Fetches (`scripts/lib/static-sources.ts`, network only)

- `fetchMetatftLookup(setId)`: GET `${LOOKUP_ORIGIN}/TFTSet${setId}_latest_en_us.json` (import `LOOKUP_ORIGIN` from `./meta-feed`). Returns the raw JSON; parsing is in `metatft-static.ts`.
- `fetchDdragon(kinds, version?)`: when `version` is not given, GET `https://ddragon.leagueoflegends.com/api/versions.json` and take the first entry. Then GET `https://ddragon.leagueoflegends.com/cdn/<version>/data/en_US/<file>` for each requested file among `tft-champion.json`, `tft-trait.json`, `tft-item.json`, `tft-augments.json`. Returns `{ version, files }`.
- `fetchAcademy(setId)`: GET `https://api.tftacademy.com/api/collections/<collection>/records?filter=set=<setId>&perPage=500` for `better_champions`, `better_traits`, `better_items` (build the query with `URLSearchParams`). Returns the three raw pages.
- Any non-2xx answer throws `GET <url> failed: <status> <statusText>` (same wording as `sync-static.ts:41`). No retries, no caching, no other hosts.

### 5.3 MetaTFT snapshot (`src/lib/static/metatft-static.ts`, pure)

- `METATFT_TRAIT_STYLES: Readonly<Record<number, TraitStyle>> = { 1: "bronze", 3: "silver", 4: "gold", 5: "prismatic", 6: "unique" }`.
- `src/lib/static/cdragon.ts`: `traitBreakpoints(effects, styles = CDRAGON_TRAIT_STYLES)` gains the optional style map and accepts `readonly { minUnits: number | null; style: number | null }[]`. Default behaviour and every existing caller stay the same. Nothing else in `cdragon.ts` changes.
- `ddragonIconUrl(version, group, file)` returns `https://ddragon.leagueoflegends.com/cdn/<version>/img/<group>/<file>` where `group` is `tft-champion`, `tft-trait`, `tft-item` or `tft-augment`. Icon file names come from Data Dragon entries matched by their `id` field (not the object key): champions use `image.icon`, traits, items and augments use `image.full`.
- `buildMetatftSnapshot(lookup: unknown, options: { setId: number; ddragon: { version: string; champions: unknown; traits: unknown; items: unknown } }): StaticSnapshot`. Zod-parse the fields used; fail loudly:
  - Throw `MetaTFT's lookup for set N describes <_metadata.set>.` unless `_metadata.set` is `TFTSet<N>`.
  - Throw `MetaTFT's set N lookup has an unexpected shape: <first zod issue>.` when a trait, a shop champion or an item entry fails its schema (a static source must not lose rows silently).
  - Throw when there are no shop champions or no traits.
  - **Set row:** `{ id: N, mutator: _metadata.set, name: setDisplayName(N, _metadata.setName ?? "Set N"), patch: <Data Dragon version>, is_active: true }`. `tft_sets.patch` keeps meaning "the version directory the icon URLs use". No new `SET_NAMES` entry: the display name is "Set 19" until a verified name exists.
  - **Traits:** every lookup trait: `api_name`, `set_id`, `name`, `breakpoints: traitBreakpoints(effects, METATFT_TRAIT_STYLES)`, `icon_url` (Data Dragon or null), `kind` from `type` lower-cased when it is origin, class or unique, else null; `description: null`, `effects: []` (D2 A). Warnings: `No trait type for <api names>; their kind stays null.` (same wording as `cdragon.ts:318`) and `No breakpoints for <api names> in MetaTFT's data; stored with none.`
  - **Champions:** units with `shopUnit === true` and cost 1 to 5 only. `api_name`, `set_id`, `name`, `cost`, `traits: traitApiNames` (throw `<api name>: trait <trait> is not in MetaTFT's set N traits.` when one is missing), `icon_url`, `is_shop_unit: true`, `team_planner_code: codeValue` when it is an integer from 1 to `MAX_TEAM_PLANNER_CODE`, else null with the existing `No Team Planner code for ...` warning wording (`cdragon.ts:362`). Ability text: `abilityText(unit)` from `metatft-text.ts`, `text_source` = `_metadata.patch`; when `_metadata.patch` is missing, ability columns and `text_source` are null and one warning says so. The existing `No ability text for ...` warning (`cdragon.ts:369`) applies.
  - **Items:** every lookup item. `api_name`, `name: cleanItemName(name, apiName)`, `components: composition ?? []`, `icon_url`, `is_active: true`, description and stats from `itemText` with `text_source` as on path CD (`cdragon.ts:401-407`). `kind`, first match wins: tag `Emblem` gives `emblem`; `Component` gives `component`; `Item.Equippable.Item.Radiant` gives `radiant`; `Item.Equippable.Item.Artifact` gives `artifact`; `Item.Equippable.Item.Support` gives `support`; `Item.Equippable.Item.Craftable` gives `completed`; else `other`. `grants_trait`: for emblems, `associatedTraits[0]`, which must be a trait of this snapshot and the only entry, else throw `Emblem <api name> names no single Set N trait.`; null for other kinds. On 2026-12-15 this rule gives component 10, emblem 22, support 4, completed 39, radiant 36, artifact 33, other 15, and agrees with TFT Academy's `type` on all 152 shared items.
  - Icon gaps: one warning `No Data Dragon <version> icon for <api names>; icon_url stays null.` covering champions, traits and items.
- `metatftAugmentInfo(lookup: unknown, ddragonAugments: unknown, version: string): Map<string, AugmentInfo>`: every `augments[]` entry that parses `{ apiName, name, rarity }`; `name: cleanItemName(name, apiName)`; `rarity` kept when it is Silver, Gold or Prismatic, else undefined (then `resolveAugmentTiers` reports it as today); `iconUrl` from Data Dragon `tft-augment` or null; `description: null` (D2 A). Entries that do not parse are skipped, as on the CommunityDragon path (`sync-meta.ts:913-914`).

### 5.4 TFT Academy cross-check (`src/lib/static/academy-check.ts`, pure)

- `parseAcademyPage(json, collection)`: requires `items`, `totalItems`, `totalPages`; throws `TFT Academy <collection> answer is incomplete.` unless `totalPages <= 1` and `items.length === totalItems`, and throws when `items` is empty.
- `crossCheckAcademy(snapshot, academy: { champions; traits; items })` returns `{ compared: { champions, traits, items }, mismatches: string[], notes: string[] }`. Academy's champion pool is its records with cost 1 to 5 (cost 0 instruments and cost 7 units are ignored: the database allows cost 1 to 5 only). Academy breakpoints are derived with `traitBreakpoints(zip(breakpoints, colors), CDRAGON_TRAIT_STYLES)`. Academy item types map `components` to component, `emblems` to emblem, `supports` to support, `craftables` to completed, `radiants` to radiant, `ornns` to artifact, `others` to other. Academy `trait: ""` means null.
- **Mismatch (fails the run):** a champion in only one pool; a different cost; a different trait set (`traits` against the keys of `traitContributions`); `team_planner_code` different from `parseInt(hexIndex, 16)` (missing on either side counts); a trait in only one source; different derived breakpoints; both sides typed with different kinds; for an item both list: a different kind, different components (as multisets) or a different `grants_trait`; an Academy item type outside the map.
- **Note (printed, never fails):** an item only one side lists; a trait MetaTFT leaves untyped that TFT Academy types; a name that differs; a trait with no breakpoints in both sources.
- Not compared: HP and other stats, ability and item text, icons (none of them come from TFT Academy, and HP is not stored).
- `academyUnavailableOutcome(targetSet, activeSet)`: `"fail"` when `targetSet !== activeSet` (first load or flip), `"warn"` when refreshing the active set.

### 5.5 `scripts/sync-static.ts` flow

1. Parse args: add `source: { type: "string" }`, validated by `parseStaticSource`. `--set` parsing stays as is.
2. Fetch CommunityDragon `latest/content-metadata.json` and `en_us.json` as today (`sync-static.ts:167-172`); collect the standard set numbers.
3. Read the active set (`activeSetId`, moved before the choice; still a read only).
4. `chooseStaticSource(...)`; print `notice` when present.
5. Source cdragon: today's code from `pickSet` on, unchanged (`sync-static.ts:173-179`).
6. Source metatft: fetch the MetaTFT lookup, Data Dragon (`tft-champion.json`, `tft-trait.json`, `tft-item.json`) and TFT Academy in parallel. A MetaTFT or Data Dragon failure throws `<source> unavailable (<reason>); nothing written.` Print `Static source: MetaTFT TFTSet<N> lookup (patch <patch>, release <release>, generated <generated>); icons from Data Dragon <version>.`, then `printSummary`, then the cross-check:
   - success: `TFT Academy cross-check: 0 mismatches (<c> champions, <t> traits, <i> shared items compared).`, followed by `  notes:` and one `    - <note>` line each;
   - mismatches: the same header with the count, `  mismatches:` lines, the notes, then throw `Cross-check failed: <n> mismatches with TFT Academy; nothing written.`;
   - TFT Academy unavailable: outcome `fail` throws `TFT Academy unavailable (<reason>); a first load or set flip needs the cross-check, nothing written.`; outcome `warn` prints `TFT Academy unavailable (<reason>); cross-check skipped for this refresh of the active set.` and goes on.
7. The rollover guard, the dry-run exit, `writeSnapshot` and `revalidateSite(["static"])` stay exactly as today for both sources (`sync-static.ts:181-200`). On path T037 the guard therefore runs after the cross-check.
8. D4 A: a mismatch fails every run, the daily one included.

### 5.6 `scripts/sync-meta.ts` augments

In `planAugments` (`sync-meta.ts:939-950`), keep the stored-version check, then: `augmentSource(setId) === "metatft"` reads `fetchMetatftLookup(setId)` and Data Dragon `tft-augments.json` at the stored version (the same version as the champion icons) and builds the map with `metatftAugmentInfo`; it throws `MetaTFT's set N lookup lists no augments.` when the map is empty and prints `Augments for set N from MetaTFT's lookup (Data Dragon icons for <x> of <y>).`. Otherwise `fetchCdragonAugments` as today. Nothing else in `sync-meta.ts` changes.

### 5.7 Icon hosts (D3 A)

`next.config.ts` `remotePatterns` becomes exactly:

```ts
    // CommunityDragon icons, pinned to a game-data version directory (src/lib/static/cdragon.ts),
    // and Riot Data Dragon icons for a set loaded from MetaTFT (src/lib/static/metatft-static.ts).
    remotePatterns: [
      { protocol: "https", hostname: "raw.communitydragon.org", pathname: "/*/game/assets/**", search: "" },
      { protocol: "https", hostname: "ddragon.leagueoflegends.com", pathname: "/cdn/*/img/**", search: "" },
    ],
```

`src/lib/curated/schemas.ts:336-341` becomes a check that accepts either host, still with no query string:

```ts
const iconUrl = z
  .string()
  .regex(
    /^https:\/\/(raw\.communitydragon\.org\/[^/?]+\/game\/assets\/|ddragon\.leagueoflegends\.com\/cdn\/[^/?]+\/img\/)[^?]+$/,
    "must be a CommunityDragon or Data Dragon icon URL like https://raw.communitydragon.org/16.18/game/assets/…",
  );
```

and line 351 uses `iconUrl.nullable()`. (The `…` in the message is the existing message's character and is kept.)

### 5.8 Invariants

- Nothing from TFT Academy is stored or shown. OP.GG is not read. No value is typed in by hand: Beach Pop is stored with no breakpoints and flagged, never with OP.GG's unverified 3/5/7.
- Riot api names (`DA_...`) are kept exactly as MetaTFT gives them.
- Path CD output and behaviour are unchanged for any run where rule 7 applies.
- No migration, no new cache tag, no workflow change, no new dependency.
- Zero em dashes in every touched doc.

### 5.9 Exact doc text

**AGENTS.md line 19** becomes:

```text
- **Data sources:** CommunityDragon (static data), MetaTFT (meta tiers, comps, BIS, augments, tooltips; also static data for a set in `METATFT_STATIC_SETS` while CommunityDragon lacks it, cross-checked against TFT Academy, with Riot Data Dragon icons), Riot API (player match sync).
```

**context/architecture.md**

- Line 59 becomes:

```text
| Static game data | CommunityDragon `cdragon/tft/en_us.json`; MetaTFT's set lookup for a set in `METATFT_STATIC_SETS` that CommunityDragon lacks (§4.8) | Champion, trait and item names, costs, breakpoints, icons (§4.8) |
```

- Line 385 becomes:

```text
`scripts/sync-static.ts` (`pnpm sync:static [--set N] [--source cdragon|metatft] [--dry-run] [--allow-set-rollover]`) wraps the pure transforms in `src/lib/static/cdragon.ts` and, for path T037, `src/lib/static/metatft-static.ts`. Phase 2 needed no schema change; T037 needed none either.
```

- After line 441 (`- A failed run is fixed by re-running it.`) insert:

```text

**MetaTFT static source (T037)**
- Used only for a set listed in `METATFT_STATIC_SETS` (`src/lib/static/sources.ts`, 19 since T037) while CommunityDragon does not list it. Explicit runs choose it with `--set N --source metatft`; an explicit `--set` without `--source` always reads CommunityDragon. The daily run (no `--set`) refreshes the active set from MetaTFT when the active set is on the list and CommunityDragon's newest set is older; it never passes `--allow-set-rollover`, and no rollover happens because the target is the active set.
- When CommunityDragon starts listing a set that is still on the list, the daily run stops with `Set N is active and cleared for MetaTFT static data, but CommunityDragon <version> now lists it.` Switching back is an attended team task: compare the two dry runs, then remove the set from the list.
- Reads `https://data.metatft.com/lookups/TFTSet<N>_latest_en_us.json`: shop units of cost 1 to 5 (other forms and instruments are left out), traits with MetaTFT's style codes (1 bronze, 3 silver, 4 gold, 5 prismatic, 6 unique), every item with its kind from readable tags, Team Planner ids from `codeValue`, ability and item text labelled with `_metadata.patch` ("pbe"). Trait descriptions and effects stay empty: MetaTFT's sparse curve tables do not give reliable numbers.
- Icons come from Riot Data Dragon (`https://ddragon.leagueoflegends.com/cdn/<version>/img/<group>/<file>`); `tft_sets.patch` stores that Data Dragon version. A missing icon stays null with one warning.
- Every MetaTFT run is cross-checked against TFT Academy's public API (`better_champions`, `better_traits`, `better_items`, filtered to the set): champion pool, costs, traits, Team Planner ids, trait pool, breakpoints, typed kinds, and shared items' kind, components and emblem trait. A mismatch stops the run before the rollover guard and writes nothing. Items only one side lists, untyped traits and traits with no breakpoints are printed as notes. Nothing from TFT Academy is stored. If TFT Academy cannot be read, a first load or flip stops and a refresh of the active set warns.
- Writes, the rollover guard and the revalidation are the same code as the CommunityDragon path.
```

- In section 7.5 **Sources**, after the line `    listed augment resolves (248 of 248).` insert:

```text
- For a set in `METATFT_STATIC_SETS` (§4.8), the augment names, rarities and icons come instead from MetaTFT's set lookup (`augments[]`, readable `rarity`) and Riot Data Dragon's `tft-augments.json` at the version `sync:static` stored. Those augments get no description: MetaTFT's curve-table text does not give reliable numbers. An augment with no Data Dragon icon gets `icon_url: null`.
```

- Lines 1230 and 1231 become:

```text
- Icons come from CommunityDragon URLs via `next/image`, and from Riot Data Dragon for a set loaded from MetaTFT (§4.8).
  - `remotePatterns` allows only `https://raw.communitydragon.org/*/game/assets/**` and `https://ddragon.leagueoflegends.com/cdn/*/img/**`, both with no query string.
```

**docs/runbooks/set-19-rollover.md** (line numbers as of f1dc380; each whole line is replaced)

- Line 14:

```text
Path T037 commands come from task T037 (spec `workflow/stages/01_spec/output/task-T037-spec.md`). Run a path T037 step only after T037 is merged to `main`, and never guess a command.
```

- Line 16:

```text
On 2026-12-15 neither path was ready: CommunityDragon had no Set 19, and T037 was not merged yet.
```

- Line 22:

```text
1. Fetches Set 19 static data from the chosen source. Path CD reads CommunityDragon's `latest` game data plus MetaTFT's Set 19 lookup (trait types and tooltips), as today. Path T037 reads CommunityDragon's `latest/content-metadata.json` and `cdragon/tft/en_us.json` only to see which sets it lists, then `https://data.metatft.com/lookups/TFTSet19_latest_en_us.json` (champions, traits, items, ability and item text), `https://ddragon.leagueoflegends.com/api/versions.json` and that version's `data/en_US/tft-champion.json`, `tft-trait.json` and `tft-item.json` (icons), and TFT Academy's `https://api.tftacademy.com/api/collections/better_champions/records?filter=set=19&perPage=500` plus the same query on `better_traits` and `better_items` (a check only; nothing from TFT Academy is stored). A cross-check mismatch stops the run with `Cross-check failed: N mismatches with TFT Academy; nothing written.` If MetaTFT or Data Dragon cannot be read, the run stops and writes nothing. If TFT Academy cannot be read, a first load or flip stops, and a daily refresh of the already active set warns and goes on. A value missing from MetaTFT is never filled in by hand: a missing trait type or icon stays empty, a trait with no breakpoints in the data is stored with none, and each one is listed as a warning or note.
```

- Line 23:

```text
2. Sets `tft_sets.is_active = false` on Set 18 and upserts Set 19 with `is_active = true`. There is no way to load Set 19 rows without this flip. Path T037 uses the same write code and the same rollover guard, so the flip still needs `--allow-set-rollover`. The one difference: the TFT Academy cross-check runs first, so a mismatch stops the run before the guard.
```

- Line 28:

```text
Path T037 L1 writes nothing else: the same four tables and the same `static` revalidation. From L2 on, `sync:meta` reads Set 19 augment names, rarities and icons from MetaTFT's lookup and Data Dragon (no descriptions) into `data/curated/19/augments.json`, which the job commits to `main`, and the daily `sync:static` step refreshes Set 19 from MetaTFT every day (P4).
```

- Line 50:

```text
pnpm sync:static --set 19 --source metatft --dry-run
```

- Line 53:

```text
- Ready: a line starting `Static source: MetaTFT TFTSet19 lookup`, then the `Set 19 · Set 19 (TFTSet19)` summary (50 traits and 90 champions on 2026-12-15), then `TFT Academy cross-check: 0 mismatches` with its notes, and last `Set rollover refused: the active set is 18, the live game data is set 19.` with exit code 1. As on path CD, that refusal is expected here: the guard runs before the dry-run exit.
```

- Line 54:

```text
- Stop on any mismatch, and on any warning or note not listed here. Known on 2026-12-15: 13 traits with no type in MetaTFT (TFT Academy calls them origins; their kind stays empty), Beach Pop and Mystical Instrument with no breakpoints in either source (stored with none; OP.GG's 3/5/7 is not used), 7 items only MetaTFT lists, 10 items only TFT Academy lists (not stored), and 5 items with no Data Dragon icon. Lee Sin and Mordekaiser HP differ on TFT Academy only; HP is not stored or compared.
```

- Line 76:

```text
pnpm sync:static --set 19 --source metatft --dry-run --allow-set-rollover
```

- Line 79:

```text
Expect the same source line, summary and cross-check result as P1-T037, then `Dry run: would roll the active set 18 over to 19.` and exit code 0.
```

- Line 83:

```text
- Path CD: once CommunityDragon's newest set is 19 and Set 19 is active, the daily `pnpm sync:static` step passes. If T037 is merged, that is true only after the team removes 19 from `METATFT_STATIC_SETS` in `src/lib/static/sources.ts`; while 19 is listed there, the daily step stops with a line starting `Set 19 is active and cleared for MetaTFT static data`. Ask the team for that change before L1 on path CD.
```

- Line 84:

```text
- Path T037: the daily run (no `--set`) refreshes the active set from MetaTFT when that set is in `METATFT_STATIC_SETS` (Set 19 is) and CommunityDragon does not list it yet. It prints a line starting `Refreshing active set 19 from MetaTFT`, runs the same TFT Academy cross-check and writes Set 19 again. No rollover happens, because the target is the active set, and the daily job never gets `--allow-set-rollover`. Check it right after L1 and before L2 with the daily command, read-only: `pnpm sync:static --dry-run`. Expect that line, `TFT Academy cross-check: 0 mismatches`, `Dry run: nothing written.` and exit code 0. If it fails, do not start L2: roll back or ask the team.
```

- Line 107:

```text
pnpm sync:static --set 19 --source metatft --allow-set-rollover
```

- Line 110:

```text
Expect, in order: the `Static source: MetaTFT TFTSet19 lookup` line, the Set 19 summary, `TFT Academy cross-check: 0 mismatches` with its notes, `Rolling the active set over from 18 to 19 (--allow-set-rollover).`, `Wrote set 19;` with the number of items from earlier pools marked inactive, and `Revalidated "static" on` with the site address. A failure before `Wrote set 19` is fixed by re-running the same command: every write is an idempotent upsert, and a cross-check failure writes nothing. If a run stopped after the flip, Set 19 is already active; the same command still works, and TFT Academy being down then only warns.
```

- Line 116:

```text
1. Runs `sync:static`. Path CD: it passes (newest set 19 equals active set 19). Path T037: it refreshes Set 19 from MetaTFT as P4 describes.
```

- Line 129:

```text
- Path T037 only: nothing goes back to CommunityDragon on its own. When CommunityDragon later ships Set 19, the daily job stops at `sync:static` with a line starting `Set 19 is active and cleared for MetaTFT static data`. That is the switch-back alarm, not a fault. The owner then runs two read-only dry runs, `pnpm sync:static --set 19 --dry-run` and `pnpm sync:static --set 19 --source metatft --dry-run`, and gives both outputs to the team. A new strict task has TFT Strict Reviewer check that the two agree and removes 19 from `METATFT_STATIC_SETS`. After that merge, the owner runs `pnpm sync:static --set 19` once and starts the daily job by hand.
```

- Line 141:

```text
- Same command on both paths. Works only while CommunityDragon still lists Set 18 (it did on 2026-12-15). T037 keeps it unchanged: a run with `--set` and no `--source` always reads CommunityDragon, so after T037 it still loads Set 18 from CommunityDragon.
```

- Line 144:

```text
- Afterwards, if CommunityDragon has Set 19, the daily job fails at `sync:static` with `Set rollover refused`, which is the intended alarm. If CommunityDragon still tops out at Set 18 (path T037 rollback), the daily job keeps running and writes Set 19 data: `sync:static` refreshes Set 18 and passes, `sync:meta --seed` writes Set 19 tier lists and comps to Supabase with Set 19 augments from MetaTFT, and `sync:bis` and `sync:openers` write `data/curated/19/` (they pick the highest stored set), which the job commits to `main`. This comes from reading the code; it was not run. So right after a path T037 rollback the owner disables the workflow (GitHub, Actions, "Sync static, meta, BIS, and openers", Disable workflow) and enables it again only when going forward to Set 19 again.
```

After the edit, `docs/runbooks/set-19-rollover.md` must contain no `<<T037` text.

**AGY_LOG.md:** one entry in the file's existing format with an `AGY-Task: T037` trailer, naming the new source rule, the D1 to D6 picks, and the owner's reuse-terms acceptance from stop 2a.

## 6. Tests to add

Fixture `src/lib/static/__fixtures__/set19-sources.ts` (no network in any test). Values are copied from the public files read on 2026-12-15; ability descriptions are shortened and non-shop units are trimmed to the fields below.

```ts
// Trimmed from MetaTFT TFTSet19_latest_en_us.json, Riot Data Dragon 16.24.1 and
// TFT Academy better_* (set 19), all read on 2026-12-15. Ability texts are shortened.
const effects = (pairs: [number, number][]) => pairs.map(([minUnits, style]) => ({ minUnits, style }));

export const LOOKUP_19 = {
  _metadata: {
    set: "TFTSet19",
    setName: "Set 19",
    patch: "pbe",
    release: "rls-19.1.0.6056524.Set19.Shipping.pbe",
    generated: "2026-12-01T09:41:07.660Z",
  },
  units: [
    { apiName: "DA_19_Ahri", name: "Ahri", cost: 4, shopUnit: true, codeValue: 1001, traitApiNames: ["DA_KDA19", "DA_Choreographer19"], ability: { name: "Burn it Down", desc: "Launch all fox-fires at the target." } },
    { apiName: "DA_Elise19", name: "Elise", cost: 1, shopUnit: true, codeValue: 1021, traitApiNames: ["DA_IonicSpark19", "DA_Frontman19"], ability: { name: "Cocoon", desc: "Transform into Spider Form." } },
    { apiName: "TFT19_Elise", name: "Elise", cost: 1, shopUnit: false, codeValue: 1021, traitApiNames: ["DA_IonicSpark19", "DA_Frontman19"] },
    { apiName: "TFT19_Bongos", name: "Bongos", cost: 0, shopUnit: false, traitApiNames: [] },
  ],
  traits: [
    { apiName: "DA_KDA19", name: "K/DA", type: null, effects: effects([[3, 1], [5, 3], [7, 3], [10, 3], [13, 3], [15, 4], [21, 5]]) },
    { apiName: "DA_Choreographer19", name: "Choreographer", type: "class", effects: effects([[2, 1], [3, 3], [4, 3], [5, 4]]) },
    { apiName: "DA_IonicSpark19", name: "Ionic Spark", type: "origin", effects: effects([[3, 1], [5, 3], [7, 4], [10, 5]]) },
    { apiName: "DA_Frontman19", name: "Frontman", type: "class", effects: effects([[2, 1], [4, 3], [6, 4]]) },
    { apiName: "DA_Heartsteel19", name: "Heartsteel", type: null, effects: effects([[1, 1], [3, 3], [5, 3], [7, 4], [7, 5]]) },
    { apiName: "DA_TrueDamage19", name: "True Damage", type: null, effects: effects([[3, 1], [3, 1], [5, 4], [5, 5], [5, 4], [5, 5]]) },
    { apiName: "DA_OceanSong19", name: "Beach Pop", type: null, effects: effects([[0, 1]]) },
  ],
  items: [
    { apiName: "DA_Component_BFSword", name: "B.F. Sword", composition: [], associatedTraits: [], tags: ["Component", "Item.Equippable.Item.Component"] },
    { apiName: "DA_Deathblade", name: "Deathblade", composition: ["DA_Component_BFSword", "DA_Component_BFSword"], associatedTraits: [], tags: ["Item.Equippable.Item.Craftable", "Item.Equippable.Category.Attack"] },
    { apiName: "DA_KDA19_Emblem", name: "K/DA Emblem", composition: ["DA_Component_Spatula", "DA_Component_NeedlesslyLargeRod"], associatedTraits: ["DA_KDA19"], tags: ["Emblem", "Item.Equippable.Item.Craftable", "Item.Equippable.Item.Emblem", "Item.Equippable.Item.Set19.KDAEmblem"] },
    { apiName: "DA_DeathbladeRadiant", name: "Radiant Deathblade", composition: [], associatedTraits: [], tags: ["Radiant", "Item.Equippable.Item.Radiant", "Item.Equippable.Category.Attack"] },
    { apiName: "DA_RadiantLuckyItemChest", name: "Radiant Lucky Item Chest", composition: [], associatedTraits: [], tags: ["Radiant", "Item.Equippable.Consumable.Radiant"] },
    { apiName: "DA_Artifact_SnipersFocus", name: "Sniper's Focus", composition: [], associatedTraits: [], tags: ["Artifact", "Item.Equippable.Item.Artifact"] },
    { apiName: "DA_ChaliceOfPower", name: "Chalice of Power", composition: [], associatedTraits: [], tags: ["Item.Equippable.Item.Support", "Item.Equippable.CantReforge"] },
  ],
  augments: [
    { apiName: "DA_AdvancedLoan", name: "Advanced Loan", rarity: "Gold" },
    { apiName: "DA_LoadedDice", name: "Loaded Dice", rarity: "Silver" },
  ],
};

const dd = (group: string, entries: [string, string][], key: "full" | "icon" = "full") => ({
  type: group,
  version: "16.24.1",
  data: Object.fromEntries(entries.map(([id, file]) => [id, { id, image: { [key]: file, group } }])),
});

export const DDRAGON_16_24_1 = {
  version: "16.24.1",
  champions: dd("tft-champion", [["DA_19_Ahri", "DA_19_Ahri.png"], ["DA_Elise19", "DA_Elise19.png"]], "icon"),
  traits: dd("tft-trait", ["DA_KDA19", "DA_Choreographer19", "DA_IonicSpark19", "DA_Frontman19", "DA_Heartsteel19", "DA_TrueDamage19", "DA_OceanSong19"].map((id) => [id, `${id}.png`] as [string, string])),
  // DA_Artifact_SnipersFocus has no Data Dragon entry, as on 2026-12-15.
  items: dd("tft-item", ["DA_Component_BFSword", "DA_Deathblade", "DA_KDA19_Emblem", "DA_DeathbladeRadiant", "DA_RadiantLuckyItemChest", "DA_ChaliceOfPower"].map((id) => [id, `${id}.png`] as [string, string])),
  // DA_LoadedDice has no Data Dragon entry, as on 2026-12-15.
  augments: dd("tft-augment", [["DA_AdvancedLoan", "DA_AdvancedLoan.png"]]),
};

const page = (items: unknown[]) => ({ page: 1, perPage: 500, totalItems: items.length, totalPages: 1, items });

export const ACADEMY_19 = {
  champions: page([
    { apiName: "DA_19_Ahri", name: "Ahri", cost: 4, hexIndex: "3E9", traitContributions: { DA_Choreographer19: 1, DA_KDA19: 1 } },
    { apiName: "DA_Elise19", name: "Elise", cost: 1, hexIndex: "3FD", traitContributions: { DA_Frontman19: 1, DA_IonicSpark19: 1 } },
    { apiName: "DA_Sona19", name: "Sona", cost: 7, hexIndex: "42C", traitContributions: { DA_Collab19: 1, DA_Sona19_UniqueTrait: 1 } },
  ]),
  traits: page([
    { apiName: "DA_KDA19", name: "K/DA", type: "origin", breakpoints: [3, 5, 7, 10, 13, 15, 21], colors: [1, 3, 3, 3, 3, 5, 6] },
    { apiName: "DA_Choreographer19", name: "Choreographer", type: "class", breakpoints: [2, 3, 4, 5], colors: [1, 3, 3, 5] },
    { apiName: "DA_IonicSpark19", name: "Ionic Spark", type: "origin", breakpoints: [3, 5, 7, 10], colors: [1, 3, 5, 6] },
    { apiName: "DA_Frontman19", name: "Frontman", type: "class", breakpoints: [2, 4, 6], colors: [1, 3, 5] },
    { apiName: "DA_Heartsteel19", name: "Heartsteel", type: "origin", breakpoints: [1, 3, 5, 7, 7], colors: [1, 3, 3, 5, 6] },
    { apiName: "DA_TrueDamage19", name: "True Damage", type: "origin", breakpoints: [3, 5, 5, 3, 5, 5], colors: [1, 5, 6, 1, 5, 6] },
    { apiName: "DA_OceanSong19", name: "Beach Pop", type: "origin", breakpoints: [0], colors: [1] },
  ]),
  items: page([
    { apiName: "DA_Component_BFSword", name: "B.F. Sword", type: "components", trait: "", composition: [] },
    { apiName: "DA_Deathblade", name: "Deathblade", type: "craftables", trait: "", composition: ["DA_Component_BFSword", "DA_Component_BFSword"] },
    { apiName: "DA_KDA19_Emblem", name: "K/DA Emblem", type: "emblems", trait: "DA_KDA19", composition: ["DA_Component_Spatula", "DA_Component_NeedlesslyLargeRod"] },
    { apiName: "DA_DeathbladeRadiant", name: "Radiant Deathblade", type: "radiants", trait: "", composition: [] },
    { apiName: "DA_RadiantLuckyItemChest", name: "Radiant Lucky Item Chest", type: "others", trait: "", composition: [] },
    { apiName: "DA_ChaliceOfPower", name: "Chalice of Power", type: "supports", trait: "", composition: [] },
    { apiName: "DA_Consumable_GoldenItemRemover", name: "Golden Item Remover", type: "others", trait: "", composition: [] },
  ]),
};
```

Every new test file is red on unchanged code because its module does not exist (Vitest fails the import). The case lists below are what must pass after the build.

**`src/lib/static/sources.test.ts`** (new)

1. Daily run, active 18, CommunityDragon sets 3, 7, 13 to 18: `{ source: "cdragon" }`, no `setId`, no notice.
2. Daily run, active 19, CommunityDragon up to 18, version "16.24": `{ setId: 19, source: "metatft", notice: "Refreshing active set 19 from MetaTFT: CommunityDragon 16.24 lists sets up to 18." }`.
3. Daily run, active 19, CommunityDragon up to 19, version "16.25": throws a message starting `Set 19 is active and cleared for MetaTFT static data, but CommunityDragon 16.25 now lists it.`
4. Daily run, active null: `{ source: "cdragon" }`.
5. `set: 19` with no source while CommunityDragon lists 19: `{ setId: 19, source: "cdragon" }`.
6. `source: "metatft"` without `set`: throws `--source metatft needs --set <number>.`
7. `source: "metatft", set: 18`: throws a message starting `Set 18 is not cleared for MetaTFT static data`.
8. `source: "metatft", set: 19`: `{ setId: 19, source: "metatft" }`, both when CommunityDragon lists 19 and when it does not.
9. `[...METATFT_STATIC_SETS]` equals `[19]`.
10. `parseStaticSource("x")` throws `--source expects cdragon or metatft, got "x".`; `parseStaticSource(undefined)` is undefined.
11. `augmentSource(19)` is `"metatft"`; `augmentSource(18)` is `"cdragon"`.

**`src/lib/static/metatft-static.test.ts`** (new; builds from `LOOKUP_19` and `DDRAGON_16_24_1`)

1. Champions are exactly `DA_19_Ahri` and `DA_Elise19` (forms and instruments left out). Ahri's row equals `{ api_name: "DA_19_Ahri", set_id: 19, name: "Ahri", cost: 4, traits: ["DA_KDA19", "DA_Choreographer19"], icon_url: "https://ddragon.leagueoflegends.com/cdn/16.24.1/img/tft-champion/DA_19_Ahri.png", is_shop_unit: true, team_planner_code: 1001, ability_name: "Burn it Down", ability_text: abilityText(<Ahri lookup unit>)!.text, text_source: "pbe" }`, and `ability_text` is not null.
2. `traitBreakpoints(effects, METATFT_TRAIT_STYLES)`: Heartsteel gives 1 bronze, 3 silver, 5 silver, 7 gold; True Damage gives 3 bronze, 5 gold; K/DA gives 3 bronze, 5 silver, 7 silver, 10 silver, 13 silver, 15 gold, 21 prismatic; Beach Pop gives `[]`. (Red on unchanged `cdragon.ts` too: the second argument is ignored and style 4 reads as unique.)
3. Trait rows: `description` null and `effects` `[]` for all; `kind` "class" for Choreographer, null for K/DA, Heartsteel, True Damage and Beach Pop; warnings include `No trait type for DA_KDA19, DA_Heartsteel19, DA_TrueDamage19, DA_OceanSong19; their kind stays null.` and `No breakpoints for DA_OceanSong19 in MetaTFT's data; stored with none.`
4. Item kinds: BFSword component, Deathblade completed with components `["DA_Component_BFSword", "DA_Component_BFSword"]`, K/DA Emblem emblem with `grants_trait: "DA_KDA19"`, Radiant Deathblade radiant, Radiant Lucky Item Chest other, Sniper's Focus artifact, Chalice of Power support; `grants_trait` null on all but the emblem; `is_active` true on all.
5. Sniper's Focus has `icon_url: null` and the warnings include `No Data Dragon 16.24.1 icon for DA_Artifact_SnipersFocus; icon_url stays null.`
6. Set row equals `{ id: 19, mutator: "TFTSet19", name: "Set 19", patch: "16.24.1", is_active: true }`.
7. Throws `MetaTFT's lookup for set 19 describes TFTSet18.` when `_metadata.set` is changed to TFTSet18.
8. Throws `DA_19_Ahri: trait DA_Missing19 is not in MetaTFT's set 19 traits.` when Ahri lists `DA_Missing19`.
9. Throws `Emblem DA_KDA19_Emblem names no single Set 19 trait.` when its `associatedTraits` is `[]`.
10. `metatftAugmentInfo(LOOKUP_19, DDRAGON_16_24_1.augments, "16.24.1")`: Advanced Loan is `{ name: "Advanced Loan", rarity: "Gold", iconUrl: "https://ddragon.leagueoflegends.com/cdn/16.24.1/img/tft-augment/DA_AdvancedLoan.png", description: null }`; Loaded Dice has `rarity: "Silver"` and `iconUrl: null`; an entry with `rarity: "Bronze"` (added in the test, labelled as made-up) gets `rarity: undefined`.

**`src/lib/static/academy-check.test.ts`** (new; snapshot from `buildMetatftSnapshot(LOOKUP_19, ...)`)

1. Against `ACADEMY_19`: 0 mismatches; `compared` is `{ champions: 2, traits: 7, items: 6 }`; notes include Sniper's Focus as MetaTFT-only, Golden Item Remover as TFT Academy-only, K/DA, Heartsteel, True Damage and Beach Pop as untyped in MetaTFT, and Beach Pop with no breakpoints in both; Sona (cost 7) appears nowhere.
2. Ahri cost 5 on TFT Academy: one mismatch naming `DA_19_Ahri` and both costs.
3. Ahri `hexIndex` "3EA": one mismatch naming `DA_19_Ahri` and both codes.
4. Elise without `DA_Frontman19` in `traitContributions`: one trait-set mismatch.
5. An extra TFT Academy champion of cost 2: one mismatch (only one side has it).
6. Frontman `colors` `[1, 3, 6]`: one breakpoint mismatch.
7. Choreographer `type` "origin": one kind mismatch.
8. Deathblade type "radiants", Deathblade composition `["DA_Component_BFSword"]`, and K/DA Emblem `trait` "DA_Heartsteel19": three mismatches.
9. An item with `type` "mystery": one mismatch.
10. `parseAcademyPage` throws `TFT Academy better_items answer is incomplete.` for `totalPages: 2`, and throws for empty `items`.
11. `academyUnavailableOutcome(19, 18)` is `"fail"`; `academyUnavailableOutcome(19, 19)` is `"warn"`; `academyUnavailableOutcome(19, null)` is `"fail"`.

**`src/lib/curated/augment-tiers.test.ts`** (edit)

1. The expected error at line 36 changes to the new message from section 5.7 (`must be a CommunityDragon or Data Dragon icon URL like https://raw.communitydragon.org/16.18/game/assets/…`). Red on unchanged code: the old message is still produced.
2. New case: an augment with `icon_url: "https://ddragon.leagueoflegends.com/cdn/16.24.1/img/tft-augment/DA_AdvancedLoan.png"` validates. Red on unchanged code: the CommunityDragon-only regex rejects it.
3. New case: the same URL with `?x=1` is rejected.

No test touches the network, Supabase or `.env.local`. `scripts/sync-static.ts`, `scripts/sync-meta.ts` and `scripts/lib/static-sources.ts` stay thin wiring around the tested pure functions.

## 7. Gates

```powershell
Set-Location -LiteralPath 'C:\Users\MRmar\DeskBox\Folder\Mid years projects\TFT-CompStat'
pnpm vitest run src/lib/static/sources.test.ts src/lib/static/metatft-static.test.ts src/lib/static/academy-check.test.ts src/lib/curated/augment-tiers.test.ts src/lib/static/cdragon.test.ts
pnpm check
pnpm build
pnpm sync:static --dry-run
pnpm sync:static --set 19 --source metatft --dry-run
```

- The targeted Vitest run is done twice: once red before the code change (log the failures) and once green after.
- `pnpm sync:static --dry-run` is the read-only check from AGENTS.md line 41. Expected: exactly today's Set 18 result (`Set 18 · Enchanted Wilds (TFTSet18)`, `Dry run: nothing written.`, exit 0), proving rule 7 leaves path CD alone.
- `pnpm sync:static --set 19 --source metatft --dry-run` is read-only (public GETs plus one read of the active set). Expected on today's data: the source line, the Set 19 summary with 50 traits and 90 champions, `TFT Academy cross-check: 0 mismatches (90 champions, 50 traits, 152 shared items compared).`, 32 notes, then `Set rollover refused: the active set is 18, the live game data is set 19.` and exit 1. Paste the full output in the build log.
- The builder does not run anything with `--allow-set-rollover`, not even with `--dry-run`: that is the owner's P3.
- `rg -n "<<T037" docs/runbooks/set-19-rollover.md` must print nothing; zero em dashes in `docs/runbooks/set-19-rollover.md`, `AGENTS.md` and the new `context/architecture.md` text.
- Stage 03: TFT Strict Reviewer, plus the owner's Production touch point checklist below.

## 8. Production touch points

1. **Owner merges the T037 PR to `main`.** Vercel deploys production with the new `next.config.ts` image host (Data Dragon) and the wider augment icon check. Nothing else changes in production until L1: the daily job keeps refreshing Set 18 from CommunityDragon (rule 7) and still fails in `sync:meta` with `Set 19 has no static data yet`.
2. **Owner, read-only dry runs** against live Supabase through `.env.local`: P1-T037 and P3 (`--dry-run --allow-set-rollover`), the after-L1 daily dry run (P4), and later the two switch-back dry runs. They read `tft_sets` only and write nothing.
3. **Owner, L1 live flip on path T037:** `pnpm sync:static --set 19 --source metatft --allow-set-rollover` writes `tft_sets` (Set 18 inactive, Set 19 active), Set 19 `traits`, `champions` and `items`, marks items outside the Set 19 pool inactive, and POSTs `static` to production `/api/revalidate`.
4. **Unattended after L1 (approved by merging T037 and running L1):** the daily `sync-meta.yml` run refreshes Set 19 static rows from MetaTFT every day (same tables as L1, no flip) and writes `data/curated/19/augments.json` with Data Dragon augment icons, which the job commits to `main` (Vercel redeploys). The job also calls MetaTFT, Data Dragon and TFT Academy daily; a TFT Academy mismatch fails the job and opens the `sync-failure` issue (D4 A).
5. **Owner, L2:** manual dispatch of the daily workflow on `main` (unchanged from T033): live `sync:meta --seed` writes, then a commit to `main` and a Vercel deploy.
6. **Switch-back (later):** the daily job fails on the first day CommunityDragon lists Set 19 (designed alarm). Owner runs the two dry runs; a strict team task removes 19 from the list; owner merges; owner runs `pnpm sync:static --set 19` live once and dispatches the daily job.
7. **Path CD with T037 merged:** before L1 on path CD, a team task must remove 19 from `METATFT_STATIC_SETS`, or the daily job refuses after the flip.
8. **Rollback (owner):** `pnpm sync:static --set 18 --allow-set-rollover` (unchanged) plus disabling the daily workflow in GitHub Actions settings, and enabling it again later (D5 A).
9. **Owner decision at stop 2a:** D1 to D6, including the reuse-terms acceptance (D6). Nobody else accepts terms on the owner's behalf.

No migration, no SQL, no secret, no Supabase or Vercel setting changes.

## 9. Out of scope

- `.github/workflows/sync-meta.yml` (no flag is added; P4 is solved in code).
- `supabase/migrations/` and `src/lib/supabase/types.ts` (no source column; `db:types` needs the linked live project).
- A `SET_NAMES` entry for Set 19, trait or augment text rendering from MetaTFT curve tables (D2 A), and any use of TFT Academy or OP.GG data as stored values (trait kinds, Beach Pop breakpoints, consumable items).
- Cost 7 and cost 0 units (the database allows cost 1 to 5), HP and other stats.
- `scripts/sync-bis.ts`, `scripts/sync-openers.ts`, `scripts/seed-curated.ts`, `scripts/lib/meta-feed.ts`, `scripts/lib/references.ts`, `src/lib/static/metatft-text.ts`, `src/lib/curated/augment-sync.ts` (read only).
- Deleting or deactivating stale champion or trait rows; `data/curated/19/`; the `patch-consistency` test and patch 19.1 (T034); GitHub Issue #1 (T035); `docs/audit/phase-report.md` (Lead's).
- Any live run, any `--allow-set-rollover` run, any commit.

## 10. Checks

- **Rows re-checked:** none. No backlog row is in scope; GitHub Issue #1 belongs to T035 and was not re-checked here.
- **Citations opened:** every `file:line` above was opened in this stage: `scripts/sync-static.ts:40-206`, `src/lib/static/cdragon.ts:100-425`, `src/lib/static/metatft-text.ts:28-117` (and 161-254 earlier in this stage), `scripts/lib/meta-feed.ts:150-199`, `scripts/sync-meta.ts:880-959` and `1082-1098`, `scripts/lib/references.ts:29` and `65`, `src/lib/curated/augment-sync.ts:15-54`, `src/lib/curated/schemas.ts:328-355`, `next.config.ts:1-17`, `supabase/migrations/20260911120000_init.sql:30-67`, `supabase/migrations/20260913120000_trait_descriptions.sql:12-13`, `scripts/sync-bis.ts:156`, `scripts/sync-openers.ts:56` and `127`, `.github/workflows/sync-meta.yml:76-80`, `AGENTS.md:19` and `38-85`, `context/architecture.md:57-60`, `168-171`, `384-393`, `434-441`, `995-1018`, `1228-1231`, `docs/runbooks/set-19-rollover.md:1-146`. The Set 19 facts in section 4 come from public GETs and the files the Lead saved on 2026-12-15; the cross-check simulation ran in the Strict Reviewer's own folder.
- **Pause-list hit:** `scripts/sync-static.ts`, `scripts/sync-meta.ts`, `scripts/lib/` (new `static-sources.ts`), `next.config.ts`, `AGENTS.md`. Production touch points are not `none`. Pause at stop 2a for the owner's `Go` and D1 to D6.

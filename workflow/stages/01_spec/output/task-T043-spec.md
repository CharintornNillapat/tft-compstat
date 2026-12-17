# T043 spec: cut Set 18 from the code and the site

- Phase: 007 `phase-007-set-18-removal` (cut from `main` at `8b421b6`)
- Reviewer: TFT Strict Reviewer. Pause at stop 2a for the owner's Go (pause-list hit and Production touch points are not `none`).
- Owner order (seq 515): cut Set 18 from the code and the site: the Set 18 comp pages, the brief name-tag scope, the Set 18 rollback path, and `data/curated/18/`. Do not touch the live database.

## 1. Goal

After T043 the site and the repo serve only the active set (Set 19):

1. `/comps/[slug]` prerenders and shows only the active set's published comps. The 29 Set 18 slugs are no longer built, and a request for one renders "Comp not found" (the same soft 404 as any unknown slug). Closes ledger Backlog row "`getCompSlugs` ... has no set filter".
2. The `/` patch brief resolves champion, item and trait names against the active set only, so a retired set's same-named entity can never supply an icon. Closes ledger Backlog row "brief tags by display name ... match across every set's static rows".
3. `data/curated/18/` (35 tracked files) is deleted.
4. The documented rollback to Set 18 (`docs/runbooks/set-19-rollover.md` "Rollback (owner)") is retired in the docs.

No live database write of any kind. Set 18 rows stay in Supabase until a separate owner-confirmed step (section 9).

## 2. Target files

| Path | Change |
|---|---|
| `src/lib/curated/queries.ts` | `loadComps` always filters the active set; `getCompSlugs` filters the active set and adds the `static` tag |
| `src/lib/static/names.ts` | add `StaticNameRows`, `nameBook`, `activeSetNames` |
| `src/lib/static/lookup.ts` | select `set_id` / `is_active`, build `names` with `nameBook`, add `activeNames` |
| `src/lib/curated/meta-brief.ts` | `getMetaBrief` resolves against `activeNames` |
| `src/lib/static/names.test.ts` | new |
| `src/lib/curated/meta-brief-scope.test.ts` | new |
| `src/lib/curated/queries.test.ts` | new |
| `data/curated/18/` | delete all 35 tracked files (6 top-level YAML + 29 `comps/*.yaml`) |
| `docs/runbooks/set-19-rollover.md` | retire the Set 18 rollback (lines 84, 153, 155-166) |
| `context/architecture.md` | lines 470, 624-626 (add one line), 654, 703, 712, 1119-1120, 1135 |
| `AGY_LOG.md` | new T043 entry (newest first, template at the top) |
| `docs/audit/task-ledger.md` | Phase 007 table row for T043; Backlog rows 26 and 31 marked done |

Not touched: `docs/audit/phase-report.md` (the Lead's uncommitted file), `context/roadmap.md` (Set 18 mentions there are history), any pause-list path.

## 3. Context to read

- `AGENTS.md` (gates, stop list), `CLAUDE.md` (session log rules).
- `node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-static-params.md` and the `dynamicParams` note: under `cacheComponents`, `dynamicParams` is not allowed; a param missing from `generateStaticParams` renders on request, and the page must call `notFound()` itself (it already does).
- `src/app/comps/[slug]/page.tsx` (no change needed: `generateMetadata` gives "Comp not found", `CompBody` calls `notFound()` inside Suspense).
- `src/lib/planner/planner-data.ts:25-36`: the existing one-set pattern (champions and traits by `set_id`, items by `is_active`) that `activeSetNames` mirrors.
- `scripts/seed-curated.ts:202-209,280-288` (`unpublishRemovedComps`) for the D2 side effect. Read only.

## 4. Current behaviour (file:line, at 8b421b6)

- `src/lib/curated/queries.ts:342-344`: `loadComps(db, { slug })` filters only `is_published` and `slug`; the active-set filter applies only to `{ activeSet: true }` (`getComps`, :495). So `getComp(slug)` (:507-523) returns a Set 18 comp.
- `src/lib/curated/queries.ts:525-533`: `getCompSlugs` selects every published slug with no set filter. T042's build: 68 pages, 54 `/comps/[slug]` (29 Set 18 + 25 Set 19).
- Live check, 2026-12-17, read-only GET: `/comps/vanguard-ahri` and `/comps/blossom-zyra` (Set 18) return 200 with the full comp page and no `noindex`; `/comps/this-slug-does-not-exist` returns 200 "Comp not found · TFT CompStat" with `noindex`.
- `src/lib/static/lookup.ts:43-63`: `getStaticNames` builds one book from every set's champions and traits and every item (active or not). Comment at :45-46 says this is deliberate for older matches (`src/lib/stats/queries.ts:76` needs it).
- `src/lib/curated/meta-brief.ts:44,53,62` match a tag by api-name key first, then by display name over `Object.values` of every set; :73-113 auto-detect a line's leading name over every set. `getMetaBrief` passes the full book (:168-170).
- `data/curated/19/meta-notes.yaml`: all 16 tags are api names today (direct key hits), so the live brief is correct by luck of authoring; the two untagged lines still auto-detect across every set.
- `scripts/seed-curated.ts` reads every numeric folder; each daily `sync-meta.yml` run re-upserts the 29 Set 18 comps and the Set 18 tier lists.
- `docs/runbooks/set-19-rollover.md:155-166` documents `pnpm sync:static --set 18 --allow-set-rollover` as the owner rollback.
- `getCuratedFreshness` (`queries.ts:141-156`) reads the current champion tier list; seed makes only the active set's lists current, so it needs no change. `getCuratedCompShapes` (:545-556) and `getComps` already filter the active set.
- Other Set 18 leftovers (kept, see section 9): `src/lib/sync/patches.ts:23-24` (18.1, 18.2 release rows, still needed while Set 18 matches are stored), `src/lib/static/cdragon.ts:132` (`SET_NAMES[18]`, a name lookup, not a fallback), comments and `DA_18_` test fixtures, `src/components/tier-list-meta.tsx:5` doc comment. `sync-meta.yml`, `scripts/*`, `next.config.ts`, `vercel.json` have nothing Set 18 specific.
- No test reads a real `data/curated/18/` file (labels and temp fixtures only). `patch-consistency.test.ts` reads the newest folder (19). Verified: full suite passes with the folder deleted (section 7).

## 5. Contracts and invariants

- `/comps`, `/comps/[slug]`, `TopComps`, openers and `/me` curated matching all read only the active set's published comps.
- A slug outside the active set behaves exactly like an unknown slug: "Comp not found", `noindex`, HTTP 200 (soft 404; Cache Components streams `notFound()` inside Suspense). No per-set redirect list.
- `getStaticNames().names` stays the full book of every set (older matches keep their names). `getStaticNames().activeNames` is the active set only: champions and traits with `set_id` = active set id, items with `is_active = true`. No active set means an empty `activeNames`, never a fallback to every set.
- The brief uses `activeNames` only. Every other `getStaticNames` caller is unchanged.
- No hard-coded set, champion or item fallback. No `tft_sets.is_active` flip. No live write.

### Exact source changes

`src/lib/curated/queries.ts:342-344`, replace

```ts
async function loadComps(db: Db, filter: { slug: string } | { activeSet: true }) {
  let query = db.from("comps").select(COMP_COLUMNS).eq("is_published", true);
  query = "slug" in filter ? query.eq("slug", filter.slug) : query.eq("set.is_active", true);
```

with

```ts
async function loadComps(db: Db, filter: { slug?: string } = {}) {
  // Always the active set: a retired set's comp is neither listed nor shown by slug (T043).
  let query = db.from("comps").select(COMP_COLUMNS).eq("is_published", true).eq("set.is_active", true);
  if (filter.slug !== undefined) query = query.eq("slug", filter.slug);
```

`src/lib/curated/queries.ts:495`, replace

```ts
  const { comps, traitDetails } = await loadComps(getCachedSupabase(), { activeSet: true });
```

with

```ts
  const { comps, traitDetails } = await loadComps(getCachedSupabase());
```

`src/lib/curated/queries.ts:507`, replace

```ts
/** One published comp with its guide, or null. */
```

with

```ts
/** One published comp of the active set with its guide, or null. */
```

`src/lib/curated/queries.ts:525-533`, replace

```ts
/** Slugs of every published comp, for prerendering `/comps/[slug]`. */
export async function getCompSlugs(): Promise<string[]> {
  "use cache";
  cacheTag("comps");
  cacheLife("days");

  const rows = must(await getCachedSupabase().from("comps").select("slug").eq("is_published", true), "comp slugs");
  return rows.map((row) => row.slug);
}
```

with

```ts
/**
 * Slugs of the active set's published comps, for prerendering `/comps/[slug]`. Tagged
 * `static` too: a set rollover changes which set is active, and so which slugs apply.
 */
export async function getCompSlugs(): Promise<string[]> {
  "use cache";
  cacheTag("comps", "static");
  cacheLife("days");

  const rows = must(
    await getCachedSupabase()
      .from("comps")
      .select("slug, set:tft_sets!inner(is_active)")
      .eq("is_published", true)
      .eq("set.is_active", true),
    "comp slugs",
  );
  return rows.map((row) => row.slug);
}
```

`src/lib/static/names.ts`: insert this block directly above the doc comment that starts ` * Lookups never throw` (line 21, the `/**` before it):

```ts
/** The static table rows a book is built from (`src/lib/static/lookup.ts`). */
export type StaticNameRows = {
  champions: { api_name: string; name: string; cost: number; icon_url: string | null; set_id: number }[];
  traits: { api_name: string; name: string; icon_url: string | null; set_id: number }[];
  items: { api_name: string; name: string; icon_url: string | null; is_active: boolean }[];
};

/** Every row of every set: an older match still resolves its own set's names. */
export function nameBook(rows: StaticNameRows): NameBook {
  return {
    champions: Object.fromEntries(
      rows.champions.map((row) => [row.api_name, { name: row.name, cost: row.cost, iconUrl: row.icon_url }]),
    ),
    traits: Object.fromEntries(rows.traits.map((row) => [row.api_name, { name: row.name, iconUrl: row.icon_url }])),
    items: Object.fromEntries(rows.items.map((row) => [row.api_name, { name: row.name, iconUrl: row.icon_url }])),
  };
}

/**
 * Only the active set: its champions and traits by `set_id`, and the items in the
 * active pool (`items.is_active`). For text that matches by display name, where a
 * retired set's "Ahri" must not win. No active set means an empty book, never every set.
 */
export function activeSetNames(rows: StaticNameRows, setId: number | null): NameBook {
  if (setId === null) return { champions: {}, traits: {}, items: {} };
  return nameBook({
    champions: rows.champions.filter((row) => row.set_id === setId),
    traits: rows.traits.filter((row) => row.set_id === setId),
    items: rows.items.filter((row) => row.is_active),
  });
}

```

`src/lib/static/lookup.ts:5`, replace

```ts
import type { NameBook } from "./names";
```

with

```ts
import { activeSetNames, nameBook, type NameBook } from "./names";
```

`src/lib/static/lookup.ts:20-21`, replace

```ts
  names: NameBook;
};
```

with

```ts
  names: NameBook;
  /** The active set's names only (`activeSetNames`); empty when no set is active. */
  activeNames: NameBook;
};
```

`src/lib/static/lookup.ts:47-63`, replace

```ts
    selectAll((from, to) => db.from("champions").select("api_name, name, cost, icon_url").range(from, to), "champions"),
    selectAll((from, to) => db.from("traits").select("api_name, name, icon_url").range(from, to), "traits"),
    selectAll((from, to) => db.from("items").select("api_name, name, icon_url").range(from, to), "items"),
  ]);

  const activeSet = must(set, "active set");

  return {
    activeSet: activeSet ? { id: activeSet.id, name: activeSet.name } : null,
    names: {
      champions: Object.fromEntries(
        champions.map((row) => [row.api_name, { name: row.name, cost: row.cost, iconUrl: row.icon_url }]),
      ),
      traits: Object.fromEntries(traits.map((row) => [row.api_name, { name: row.name, iconUrl: row.icon_url }])),
      items: Object.fromEntries(items.map((row) => [row.api_name, { name: row.name, iconUrl: row.icon_url }])),
    },
  };
```

with

```ts
    selectAll(
      (from, to) => db.from("champions").select("api_name, name, cost, icon_url, set_id").range(from, to),
      "champions",
    ),
    selectAll((from, to) => db.from("traits").select("api_name, name, icon_url, set_id").range(from, to), "traits"),
    selectAll((from, to) => db.from("items").select("api_name, name, icon_url, is_active").range(from, to), "items"),
  ]);

  const activeSet = must(set, "active set");
  const rows = { champions, traits, items };

  return {
    activeSet: activeSet ? { id: activeSet.id, name: activeSet.name } : null,
    names: nameBook(rows),
    activeNames: activeSetNames(rows, activeSet?.id ?? null),
  };
```

`src/lib/curated/meta-brief.ts:168-170`, replace

```ts
  const { names } = await getStaticNames();
  const { file, text } = found;
  const { brief, issues } = parseMetaBrief(file, text, names);
```

with

```ts
  // Active set only: tags and text match by display name, and a retired set's
  // same-named champion, item or trait must not supply the icon (T043).
  const { activeNames } = await getStaticNames();
  const { file, text } = found;
  const { brief, issues } = parseMetaBrief(file, text, activeNames);
```

Leave `src/lib/static/lookup.ts:45-46` (the "Deliberately not filtered by set" comment) as is: it still describes `names`.

## 6. Tests to add (write first, run red, then implement)

All three were run by the spec writer in a scratch copy outside the repo: on 8b421b6 code, 7 failed and 1 passed (8 tests, 3 files); after the section 5 changes, 8/8 passed.

### 6.1 `src/lib/static/names.test.ts` (new)

Red on current code: `TypeError: nameBook is not a function` and `TypeError: activeSetNames is not a function` (3 failed).

```ts
import { describe, expect, it } from "vitest";
import { activeSetNames, nameBook, type StaticNameRows } from "./names";

const rows: StaticNameRows = {
  champions: [
    { api_name: "DA_18_Ahri", name: "Ahri", cost: 3, icon_url: "ahri-18.png", set_id: 18 },
    { api_name: "DA_Ahri19", name: "Ahri", cost: 2, icon_url: "ahri-19.png", set_id: 19 },
  ],
  traits: [
    { api_name: "DA_18_Elderwood", name: "Elderwood", icon_url: "elderwood.png", set_id: 18 },
    { api_name: "DA_Arcanist19", name: "Arcanist", icon_url: "arcanist.png", set_id: 19 },
  ],
  items: [
    { api_name: "DA_18_Radiant", name: "Old Radiant", icon_url: "old.png", is_active: false },
    { api_name: "DA_DragonsClaw", name: "Dragon's Claw", icon_url: "claw.png", is_active: true },
  ],
};

describe("nameBook", () => {
  it("keeps every set, so an older match still resolves", () => {
    const book = nameBook(rows);
    expect(Object.keys(book.champions)).toEqual(["DA_18_Ahri", "DA_Ahri19"]);
    expect(Object.keys(book.traits)).toEqual(["DA_18_Elderwood", "DA_Arcanist19"]);
    expect(Object.keys(book.items)).toEqual(["DA_18_Radiant", "DA_DragonsClaw"]);
    expect(book.champions.DA_Ahri19).toEqual({ name: "Ahri", cost: 2, iconUrl: "ahri-19.png" });
  });
});

describe("activeSetNames", () => {
  it("keeps only the active set's champions and traits and the active items", () => {
    const book = activeSetNames(rows, 19);
    expect(Object.keys(book.champions)).toEqual(["DA_Ahri19"]);
    expect(Object.keys(book.traits)).toEqual(["DA_Arcanist19"]);
    expect(Object.keys(book.items)).toEqual(["DA_DragonsClaw"]);
  });

  it("is empty when no set is active, instead of falling back to every set", () => {
    expect(activeSetNames(rows, null)).toEqual({ champions: {}, traits: {}, items: {} });
  });
});
```

### 6.2 `src/lib/curated/meta-brief-scope.test.ts` (new)

Red on current code (2 failed): the first case gets the Set 18 icon `ahri-18.png` (`AssertionError: expected { Object (kind, name, ...) } to deeply equal { Object (kind, name, ...) }`); the second gets an `entity` for "Elderwood" (`expected { text: 'Elderwood bonus up', ...(1) } to deeply equal { text: 'Elderwood bonus up' }`).

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { NameBook } from "@/lib/static/names";

const { getStaticNames, readActiveCuratedFile } = vi.hoisted(() => ({
  getStaticNames: vi.fn(),
  readActiveCuratedFile: vi.fn(),
}));
vi.mock("next/cache", () => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("@/lib/static/lookup", () => ({ getStaticNames }));
vi.mock("./curated-files", () => ({ readActiveCuratedFile }));

const { getMetaBrief } = await import("./meta-brief");

// The full book lists the retired set first, the way the tables return it.
const everySet: NameBook = {
  champions: {
    DA_18_Ahri: { name: "Ahri", cost: 3, iconUrl: "ahri-18.png" },
    DA_Ahri19: { name: "Ahri", cost: 2, iconUrl: "ahri-19.png" },
  },
  traits: {
    DA_18_Elderwood: { name: "Elderwood", iconUrl: "elderwood.png" },
    DA_Arcanist19: { name: "Arcanist", iconUrl: "arcanist.png" },
  },
  items: {},
};
const activeSet: NameBook = {
  champions: { DA_Ahri19: { name: "Ahri", cost: 2, iconUrl: "ahri-19.png" } },
  traits: { DA_Arcanist19: { name: "Arcanist", iconUrl: "arcanist.png" } },
  items: {},
};

const BRIEF = `patch: "19.2"
buffs:
  - text: Ahri mana cost down
    champion: Ahri
  - Elderwood bonus up
nerfs: []
adjustments: []
`;

beforeEach(() => {
  getStaticNames.mockResolvedValue({
    activeSet: { id: 19, name: "Set 19" },
    names: everySet,
    activeNames: activeSet,
  });
  readActiveCuratedFile.mockResolvedValue({ file: "data/curated/19/meta-notes.yaml", text: BRIEF });
});

describe("getMetaBrief name scope", () => {
  it("resolves a display-name tag to the active set's champion", async () => {
    const brief = await getMetaBrief();
    expect(brief?.buffs[0]?.entity).toEqual({ kind: "champion", name: "Ahri", cost: 2, iconUrl: "ahri-19.png" });
  });

  it("gives no icon to a line that names only a retired set's trait", async () => {
    const brief = await getMetaBrief();
    expect(brief?.buffs[1]).toEqual({ text: "Elderwood bonus up" });
  });
});
```

### 6.3 `src/lib/curated/queries.test.ts` (new)

Red on current code (2 failed, 1 passed): `getCompSlugs` and `getComp` calls lack `["eq", "set.is_active", true]` (`AssertionError: expected [ [ 'from', 'comps' ], ...(2) ] to deep equally contain [ 'eq', 'set.is_active', true ]`). The `getComps` case is a regression guard and passes before and after. The file mocks `@/lib/supabase/server`; it does not edit `src/lib/supabase/`.

```ts
import { beforeEach, describe, expect, it, vi } from "vitest";

type Call = [method: string, ...args: unknown[]];

const { calls, rows, from } = vi.hoisted(() => {
  const calls: Call[] = [];
  const rows: { value: unknown[] } = { value: [] };
  // A thenable stand-in for the supabase-js query builder: records every call and
  // resolves to the canned rows, so a test can assert which filters were applied.
  const builder: Record<string, unknown> = {};
  for (const method of ["select", "eq", "in", "order", "range"]) {
    builder[method] = (...args: unknown[]) => {
      calls.push([method, ...args]);
      return builder;
    };
  }
  builder.then = (resolve: (result: { data: unknown[]; error: null }) => unknown) =>
    resolve({ data: rows.value, error: null });
  const from = vi.fn((table: string) => {
    calls.push(["from", table]);
    return builder;
  });
  return { calls, rows, from };
});
vi.mock("next/cache", () => ({ cacheTag: vi.fn(), cacheLife: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ getCachedSupabase: () => ({ from }) }));

const { getComp, getComps, getCompSlugs } = await import("./queries");

const ACTIVE_SET_FILTER: Call = ["eq", "set.is_active", true];

beforeEach(() => {
  calls.length = 0;
  rows.value = [];
});

describe("getCompSlugs", () => {
  it("prerenders only the active set's comps", async () => {
    rows.value = [{ slug: "dr-mundo-arcanist" }];
    await expect(getCompSlugs()).resolves.toEqual(["dr-mundo-arcanist"]);
    expect(calls).toContainEqual(["eq", "is_published", true]);
    expect(calls).toContainEqual(ACTIVE_SET_FILTER);
  });
});

describe("getComp", () => {
  it("looks a slug up in the active set only, so a retired set's comp is not found", async () => {
    await expect(getComp("vanguard-ahri")).resolves.toBeNull();
    expect(calls).toContainEqual(["eq", "slug", "vanguard-ahri"]);
    expect(calls).toContainEqual(ACTIVE_SET_FILTER);
  });
});

describe("getComps", () => {
  it("still lists only the active set's comps", async () => {
    await expect(getComps()).resolves.toEqual({ setName: null, comps: [], traitDetails: {} });
    expect(calls).toContainEqual(ACTIVE_SET_FILTER);
  });
});
```

## 7. Gates

Run from the repo root. The path has a space, so call Vitest through node.

1. Red first (before any source edit, tests only):
   `NO_COLOR=1 node node_modules/vitest/vitest.mjs run src/lib/static/names.test.ts src/lib/curated/meta-brief-scope.test.ts src/lib/curated/queries.test.ts`
   Expect `Test Files 3 failed (3)`, `Tests 7 failed | 1 passed (8)`, with the reasons in section 6.
2. Brief icon baseline (before any source edit): run `pnpm build` once and record
   `grep -o 'class="-my-0.5 shrink-0"' .next/server/app/index.html | wc -l` as N. Also expect 68 pages and 54 `/comps/[slug]` (T042 baseline).
3. Green after the section 5 changes: same targeted command, `Tests 8 passed (8)`.
4. `pnpm check`: typecheck, lint and knip clean; test `690/690` in 59 files (682 in 56 at 8b421b6, plus 8 in 3). Scratch run by the spec writer with `data/curated/18/` deleted: tsc clean, eslint clean on `src/lib/static` and `src/lib/curated`, 690/690 in 59 files, knip exit 0 with no output.
5. `pnpm build` after the change and the folder deletion:
   - `Generating static pages (39/39)` (68 minus 29).
   - `ls .next/server/app/comps | grep -c '\.html$'` gives 25.
   - `ls .next/server/app/comps | grep -cE '^(adaptor-master-yi|ashe-fast-9|blossom-ahri|blossom-rengar|blossom-yunara|blossom-zyra|coven-elise|defender-cassiopeia|draven-fast-9|elderwood-aphelios|elderwood-ezreal-alistar|elderwood-ezreal-draven|elderwood-kayle|executioner-malphite|fae-tristana|flora-malphite|inferno-akali|invoker-ahri|juggernaut-amumu|juggernaut-sivir|lunar-aphelios-nidalee|riftbeast-pebbles|spellweaver-veigar|sprykin-azir|sprykin-teemo|vanguard-ahri|vanguard-aphelios|vanguard-hecarim|vanguard-morgana)\.html$'` gives 0.
   - `.next/server/app/index.html` contains `Set 19 · Patch 19.2` and `Patch 19.2 brief`.
   - The icon count from step 2 equals N. All 16 tags in `data/curated/19/meta-notes.yaml` are Set 19 api names, so they must all keep an icon. If the count is lower, find the entry: a lost icon on a tagged line (for example `DA_DragonsClaw` if that item is not `is_active`) is a stop and report to the Lead; a lost icon on one of the two untagged lines ("Star Power augment ...", "Double Up: ...") is the intended fix (it matched a retired set) and must be named in the AGY_LOG entry.
6. `git status --short` shows only the target files, the 35 deletions under `data/curated/18/`, and the Lead's ` M docs/audit/phase-report.md`.
7. Zero em dashes in `AGY_LOG.md` new entry, `docs/audit/task-ledger.md` and this task's text: `grep -c $'\u2014'` (bash) on the new lines gives 0.

Not allowed in any gate: `pnpm seed:curated`, `sync:*` without `--dry-run`, `riot:*`, `rederive`, `db:push`, any SQL, any call to production `/api/*`.

### Docs replacement text

`docs/runbooks/set-19-rollover.md:84`, in the T037 bullet, replace

```
If it fails, do not start L2: roll back or ask the team.
```

with

```
If it fails, do not start L2: ask the team.
```

`docs/runbooks/set-19-rollover.md:153`, replace

```
Fix forward through the team (T034), or roll back.
```

with

```
Fix forward through the team (T034). The rollback to Set 18 is retired (T043); see below.
```

`docs/runbooks/set-19-rollover.md:155-166`, replace the whole "## Rollback (owner)" section (heading, the powershell block and all six bullets, through the line starting `- Unverified: whether the`) with

```markdown
## Rollback to Set 18: retired (T043)

T043 deleted `data/curated/18/` and limited `/comps/[slug]` and the `/` brief to the active set, so Set 18 is no longer a supported fallback. Do not run `pnpm sync:static --set 18 --allow-set-rollover`: Set 18 would be active with no curated files, and the result is untested.

- Bringing Set 18 back needs a new strict task: restore `data/curated/18/` from git (it is complete at `8b421b6`), confirm the Set 18 rows still exist in Supabase, and get the owner's go for the rollover command.
- Once the Set 18 rows are deleted from Supabase (a separate owner-confirmed step), a rollback to Set 18 is no longer possible.
```

`context/architecture.md:470`, replace

```
- **Which comps are shown:** `/comps` lists the published comps of the **active set**. `/comps/[slug]` shows any published comp.
```

with

```
- **Which comps are shown:** `/comps` lists the published comps of the **active set**, and `/comps/[slug]` shows only those (T043). A retired set's slug renders "Comp not found" like any unknown slug.
```

`context/architecture.md`: directly after line 626 (the line ending `measured at 135 names rather than the 881 rows in the full tables.`), insert

```
- **Active-set names** (T043): `getStaticNames().activeNames` holds only the active set's champions and traits (by `set_id`) and the active items (`items.is_active`), empty when no set is active. Code that matches by display name (the `/` brief) uses it, so a retired set's same-named entity never resolves; `names` stays the full book for older matches.
```

`context/architecture.md:654`, `:703`, `:712`: in each line replace `see data/curated/18/` with `see data/curated/19/` (line 654 becomes `see data/curated/19/comps/`).

`context/architecture.md:1119-1120`, replace

```
    - `generateStaticParams` returns every published slug. Cache Components rejects an empty list, so with no comps it returns the placeholder `__none__`, which renders the 404 page.
    - Other slugs get the App Shell and stream in on first visit. `notFound()` runs inside Suspense, so an unknown slug is a soft 404: status 200 with `noindex`.
```

with

```
    - `generateStaticParams` returns every published slug of the active set (T043). Cache Components rejects an empty list, so with no comps it returns the placeholder `__none__`, which renders the 404 page.
    - Other slugs get the App Shell and stream in on first visit. `getComp` reads only the active set, and `notFound()` runs inside Suspense, so an unknown slug or a retired set's slug is a soft 404: status 200 with `noindex`.
```

`context/architecture.md:1135`: append this sentence at the end of the paragraph (same line):

```
 Since T043 it resolves names against `getStaticNames().activeNames`, so a tag or a line naming a retired set's champion, item or trait gets no icon.
```

### Ledger and log

- `docs/audit/task-ledger.md`: add, above `## Phase 006: set-19-patch-19-2`:

```markdown
## Phase 007: set-18-removal

| Task | Description | Status | Gate | Commit |
|---|---|---|---|---|
| T043 | Cut Set 18 from the code and the site: `/comps/[slug]` and `getComp` read only the active set, the `/` brief resolves names against the active set only, `data/curated/18/` deleted, Set 18 rollback retired in the runbook; no live database write | done | <fill: targeted 8/8 (red first: 7 failed, 1 passed); check pass, test 690/690, knip clean; build 39/39 pages, 25 `/comps/[slug]`, no Set 18 slug; brief icons N/N> | |
```

  (Builder fills the Gate cell with the real numbers; leave Commit empty.)
- Backlog row starting `| [follow-up] T040: \`getCompSlugs\``: set the status cell to `done in Phase 007 (T043)`.
- Backlog row starting `| [follow-up] T034: brief tags by display name`: set the status cell to `done in Phase 007 (T043)`.
- Backlog row starting `| [follow-up] T041: the CommunityDragon path also takes trait types`: per D4 A, change only its text `decide with T035/T036` to `decide with the set-agnostic rollover task`; status stays `todo`.
- Do not edit the row starting `| Diagnose daily \`sync-meta.yml\` failures` or the `/bis` row (the Lead's).
- `AGY_LOG.md`: new entry at the top of the entries, template fields all present, `* **AGY-Task:** T043`, `* **Roadmap:** none (team task T043, phase-007-set-18-removal; ledger Backlog rows getCompSlugs and brief tags)`, the owner decisions D1 to D4 as chosen, the gates with real numbers, `* **Not done:**` naming the live Set 18 row deletion (section 9) and the stale comment on `data/curated/19/meta-notes.yaml:4`, `* **Deployed:** no`. The work commit carries the trailer `AGY-Task: T043`.

## 8. Production touch points

1. Deploy: the 29 Set 18 URLs `/comps/<slug>` (the list in gate 5) change from a full, indexable comp page (HTTP 200) to "Comp not found · TFT CompStat" with `noindex` (still HTTP 200, soft 404). Checked live on 2026-12-17: `vanguard-ahri` and `blossom-zyra` serve full pages today. Under D1 A nothing else changes for those URLs; no redirect, no `next.config.ts` edit.
2. Build output: 68 to 39 prerendered pages; `/comps/[slug]` 54 to 25.
3. `/` brief: names resolve against the active set only. No visible change expected today (all 16 tags are api-name hits); gate 5 verifies.
4. `getCompSlugs` now also carries the `static` tag, so a `static` revalidation (from `sync:static`) refreshes the prerendered slug list too.
5. Next scheduled `sync-meta.yml` run on `main` after the merge (03:00 UTC, 10:00 Asia/Bangkok): `seed:curated` no longer sees any Set 18 YAML, so `unpublishRemovedComps` sets `is_published = false` on the 29 Set 18 comps (rows kept; reversible by restoring the YAML and seeding) and revalidates `comps`. Expect the log line `Unpublished comps whose file was removed:` followed by the 29 slugs. This is a live write by the existing job, not by T043's gates. No visible change, since the pages already hide Set 18. Set 18 tier lists stay in the database, not current. See D2.
6. No change to `sync-meta.yml`, `vercel.json`, `next.config.ts`, Supabase schema, secrets or env.

Pause-list hits: deleting 35 files this task did not create (`data/curated/18/`, AGENTS.md stop list). No pause-list path is edited. Production touch points are not `none`. Strict review and the owner's Go at stop 2a are required.

### Owner decisions (stop 2a)

| # | Question | Options | Recommended |
|---|---|---|---|
| D1 | What a Set 18 comp URL does after deploy | A: "Comp not found" soft 404 (200 + `noindex`), same as any unknown slug, no code beyond section 5. B: 308 redirect of the 29 slugs to `/comps` in `next.config.ts` (pause-list file, a hard-coded per-set list, and breaks if a later set reuses a slug). C: a real 404 status through a new `proxy.ts` that checks the database per request (new runtime path, extra query on every comp hit) | **A** |
| D2 | The daily job unpublishes the 29 Set 18 comps after merge (touch point 5) | A: accept; rows are kept, reversible. B: keep `data/curated/18/comps/` (29 files) until the live deletion step, delete only the 6 top-level files now (the job then keeps re-upserting Set 18 comps daily) | **A** |
| D3 | How the Set 18 rollback path is cut | A: docs only, the runbook text in section 7. B: also add a `sync:static` guard that refuses a rollover to a set with no `data/curated/<id>/` (pause-list `scripts/sync-static.ts`, overlaps the set-agnostic rollover task) | **A** |
| D4 | Ledger Backlog row "CommunityDragon path ... no holder rule" (`scripts/lib/meta-feed.ts:189-192`) | A: stays in the Backlog, re-pointed to the set-agnostic rollover task (it concerns a future set on the CommunityDragon path, not Set 18, and `scripts/lib/` is a pause-list path). B: fold into T043 | **A** |

## 9. Out of scope

- **Deleting Set 18 rows from live Supabase.** A separate later step the owner must confirm. It would need: the owner's explicit go; a strict-reviewed script or SQL; an export or backup first; a run outside the 09:30 to 10:45 Asia/Bangkok window (the daily job runs at 10:00); this order: `comp_units` and `comps` of set 18, `tier_entries` and `tier_lists` of set 18, stored Set 18 matches (`pnpm riot:purge` while Set 19 is active), `champions` and `traits` with `set_id = 18`, items only in the Set 18 pool if any, then the `tft_sets` row 18. It must run after T043 is merged (with `data/curated/18/` present, `seed:curated` would stop with "set 18 has no static data yet"). Afterwards remove the Set 18 rows in `src/lib/sync/patches.ts:23-24` and `SET_NAMES[18]` in `src/lib/static/cdragon.ts:132`.
- `src/lib/sync/patches.ts` Set 18 rows and `cdragon.ts` `SET_NAMES[18]`: needed while Set 18 matches are stored.
- `getStaticNames().names` stays the full book (older matches on `/me`).
- Set 18 mentions in code comments, CLI examples (`scripts/sync-static.ts:11`), `DA_18_` test fixtures, `src/components/tier-list-meta.tsx:5`, and `context/roadmap.md` history.
- `data/curated/19/meta-notes.yaml:4` comment ("Tags use Set 19 api_names, because names resolve across every set in the tables") becomes stale; the file is owner-approved text, so leave it and list it in AGY_LOG "Not done".
- `getCuratedFreshness` (`queries.ts:141-156`): no change needed.
- `.github/workflows/sync-meta.yml`, all `scripts/*`, `next.config.ts`, `vercel.json`, `src/lib/supabase/`.
- Set-agnostic rollover and the `.gitattributes` line-ending fix: separate later tasks; no tiny change here is needed.
- `docs/audit/phase-report.md` (the Lead's).

## 10. Checks

- Rows re-checked: Backlog rows 26 (`getCompSlugs`, confirmed at `queries.ts:525-533`), 31 (brief tags, confirmed at `meta-brief.ts:44,53,62` and `:168-170`), 35 (`meta-feed.ts:182-195` keeps kinds with no holder rule; confirmed, stays per D4 A). T035/T036 were never opened as tasks; references re-pointed as above.
- Citations opened: `queries.ts:141-156,340-345,485-556`; `lookup.ts:1-64`; `names.ts:1-75`; `meta-brief.ts:35-175`; `src/app/comps/[slug]/page.tsx:1-40`; `src/app/meta-brief.tsx:60-102`; `planner-data.ts:25-36`; `seed-curated.ts:202-209,268-288`; `sync-meta.yml`; `sync-static.ts:11,210-232,266-275`; `sources.ts`; `cdragon.ts:129-138`; `patches.ts:23-24`; `set-19-rollover.md:80-86,148-166`; `architecture.md:125,470,624-626,654,703,712,1117-1120,1135`; `task-ledger.md`; `AGY_LOG.md:1-40`; `supabase/types.ts` (`champions.set_id`, `items.is_active`); Next 16 docs on `generateStaticParams`, `dynamicParams`, `notFound` streaming.
- Scratch verification (copy outside the repo, deleted afterwards): red 7 failed / 1 passed; green 8/8; full suite 690/690 in 59 files with `data/curated/18/` removed; tsc, eslint, knip clean. `pnpm build` not run (Stage 01 rule); gate 5 numbers are 68 - 29 = 39 and 54 - 29 = 25 from the T042 gate split.
- Pause-list hit: yes (deleting 35 files not created by this task). No pause-list path edited.

STATUS: T043 | SPEC DONE | workflow/stages/01_spec/output/task-T043-spec.md

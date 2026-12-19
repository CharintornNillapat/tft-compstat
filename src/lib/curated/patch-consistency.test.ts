import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import { PATCH_RELEASES, PATCH_RELEASES_FILE } from "@/lib/sync/patches";

/**
 * The patch label has three independent sources that nothing used to compare
 * (audit 2026-09-16):
 *
 *   1. the MetaTFT feed, which writes `patch:` into every generated curated file
 *   2. `meta-notes.yaml`, hand-written, which drives the header pill and `/`
 *   3. `PATCH_RELEASES` (`data/curated/patch-releases.json`), which labels every
 *      synced match; since T045 `pnpm sync:meta` adds the row for a new patch
 *
 * On patch day the feed moves on its own and the brief does not, so the site would
 * print one patch in the header and another on the tier lists. This test is what goes
 * red: until the brief is written, and whenever a generated file lands without its
 * release row.
 */

const CURATED = path.join(process.cwd(), "data", "curated");

/** The newest set folder. CI has no database, so it stands in for `tft_sets.is_active`. */
function newestSetId(): number {
  const ids = readdirSync(CURATED, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^\d+$/.test(entry.name))
    .map((entry) => Number(entry.name))
    .sort((a, b) => b - a);
  const newest = ids[0];
  if (newest === undefined) throw new Error(`No set folder in ${CURATED}`);
  return newest;
}

/** `patch:` from a curated file, or null when the file isn't there. */
function filePatch(setId: number, name: string): string | null {
  let text;
  try {
    text = readFileSync(path.join(CURATED, String(setId), name), "utf8");
  } catch {
    return null;
  }
  const patch: unknown = (parse(text) as { patch?: unknown })?.patch;
  if (typeof patch !== "string") throw new Error(`data/curated/${setId}/${name} names no patch`);
  return patch;
}

/** "19.1c" to "19.1": Riot letters mid-patch updates; the feed and `PATCH_RELEASES` do not. */
const basePatch = (patch: string) => patch.replace(/[a-z]$/, "");

const setId = newestSetId();

const SOURCES = ["meta-notes.yaml", "champion-tiers.yaml", "item-tiers.yaml", "openers.yaml"] as const;

describe(`patch labels agree across set ${setId}`, () => {
  it("every curated file names the same base patch", () => {
    const found = SOURCES.map((name) => [name, filePatch(setId, name)] as const).filter(
      (entry): entry is readonly [(typeof SOURCES)[number], string] => entry[1] !== null,
    );
    expect(found.length, "no curated file names a patch").toBeGreaterThan(0);

    // The message carries every file and its label, so a failure names the one that
    // disagrees rather than just reporting "18.2 !== 18.3".
    const distinct = [...new Set(found.map(([, patch]) => basePatch(patch)))];
    expect(distinct, `curated files disagree: ${JSON.stringify(Object.fromEntries(found))}`).toHaveLength(1);
  });

  it("PATCH_RELEASES knows that patch, so synced matches carry the same label", () => {
    const raw = filePatch(setId, "champion-tiers.yaml") ?? filePatch(setId, "meta-notes.yaml");
    const curated = raw === null ? null : basePatch(raw);
    expect(curated, "no patch to check against").not.toBeNull();

    const known = PATCH_RELEASES.filter((release) => release.set === setId).map((release) => release.patch);
    // A missing row mislabels every match played on this patch (architecture §6.4).
    expect(
      known,
      `${PATCH_RELEASES_FILE} has no row for patch ${curated}: pnpm sync:meta adds it, or add ` +
        `{"set":${setId},"patch":"${curated}","released":"YYYY-MM-DD","source":"hand"} by hand`,
    ).toContain(curated);
  });

  it("the newest release in PATCH_RELEASES is the patch the site is showing", () => {
    const raw = filePatch(setId, "champion-tiers.yaml") ?? filePatch(setId, "meta-notes.yaml");
    const curated = raw === null ? null : basePatch(raw);
    const newest = PATCH_RELEASES.filter((release) => release.set === setId)
      .toSorted((a, b) => a.released.localeCompare(b.released))
      .at(-1);
    expect(newest?.patch).toBe(curated);
  });
});

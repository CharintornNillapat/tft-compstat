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
});

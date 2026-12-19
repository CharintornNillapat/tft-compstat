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
}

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

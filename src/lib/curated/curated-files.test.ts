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

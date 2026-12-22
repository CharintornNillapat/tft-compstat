/**
 * T047: pins the dependency floor that clears the critical and high advisories `pnpm audit`
 * reported on 2026-12-21 (next 16.3.4, zod 4.6.1, vitest 5.0.0), the Next.js agent upgrade
 * opt-out in `next.config.ts`, and the Dependabot config that keeps the floor moving.
 * The floors are the "patched versions" from those advisories; the installed version is read
 * from `node_modules`, so a lockfile that drifts below them fails here before it ships.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { parse } from "yaml";
import { describe, expect, it } from "vitest";
import nextConfig from "../next.config";

const root = process.cwd();

function installedVersion(name: string): string {
  const file = path.join(root, "node_modules", name, "package.json");
  return (JSON.parse(readFileSync(file, "utf8")) as { version: string }).version;
}

/** True when a plain `major.minor.patch` version is at or above the floor; a prerelease tag is ignored. */
function atLeast(version: string, floor: string): boolean {
  const parts = (v: string): number[] => (v.split("-")[0] ?? v).split(".").map(Number);
  const a = parts(version);
  const b = parts(floor);
  for (let i = 0; i < 3; i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x !== y) return x > y;
  }
  return true;
}

describe("dependency security floor (T047)", () => {
  it.each([
    ["next", "16.4.5"],
    ["zod", "4.6.6"],
    ["vitest", "5.0.3"],
  ])("installed %s is at least %s", (name, floor) => {
    const version = installedVersion(name);
    expect(atLeast(version, floor), `${name} ${version}`).toBe(true);
  });

  it("keeps eslint-config-next on the same version as next", () => {
    expect(installedVersion("eslint-config-next")).toBe(installedVersion("next"));
  });

  it("keeps react-dom on the same version as react", () => {
    expect(installedVersion("react-dom")).toBe(installedVersion("react"));
  });

  it("compares versions by number, not text", () => {
    expect(atLeast("16.10.0", "16.4.5")).toBe(true);
    expect(atLeast("16.4.4", "16.4.5")).toBe(false);
    expect(atLeast("16.5.0-canary.1", "16.4.5")).toBe(true);
  });
});

describe("next.config.ts (T047)", () => {
  it("turns off the Next.js agent upgrade reminders", () => {
    expect(nextConfig.experimental?.agentUpgrade).toBe(false);
  });

  it("keeps Cache Components and the two pinned image hosts", () => {
    expect(nextConfig.cacheComponents).toBe(true);
    expect(nextConfig.images?.remotePatterns?.map((p) => p.hostname)).toEqual([
      "raw.communitydragon.org",
      "ddragon.leagueoflegends.com",
    ]);
    expect(nextConfig.images?.minimumCacheTTL).toBe(2_678_400);
  });
});

type Group = { "applies-to"?: string; patterns?: string[]; "update-types"?: string[] };
type Update = {
  "package-ecosystem"?: string;
  directory?: string;
  schedule?: Record<string, string>;
  "open-pull-requests-limit"?: number;
  cooldown?: { "default-days"?: number };
  "commit-message"?: { prefix?: string };
  ignore?: { "dependency-name"?: string; "update-types"?: string[] }[];
  groups?: Record<string, Group>;
};

const dependabotText = (): string => readFileSync(path.join(root, ".github", "dependabot.yml"), "utf8");
const dependabotUpdates = (): Update[] =>
  (parse(dependabotText()) as { version?: number; updates?: Update[] }).updates ?? [];

describe(".github/dependabot.yml (T047)", () => {
  it("is version 2 with npm and GitHub Actions updates from the repo root", () => {
    expect((parse(dependabotText()) as { version?: number }).version).toBe(2);
    const updates = dependabotUpdates();
    expect(updates.map((u) => u["package-ecosystem"])).toEqual(["npm", "github-actions"]);
    for (const u of updates) expect(u.directory).toBe("/");
  });

  it("runs weekly on Monday at 12:00 Thai time, after the daily sync window, with a 7-day cooldown", () => {
    for (const u of dependabotUpdates()) {
      expect(u.schedule).toEqual({ interval: "weekly", day: "monday", time: "12:00", timezone: "Asia/Bangkok" });
      expect(u.cooldown?.["default-days"]).toBe(7);
      expect(u["commit-message"]?.prefix).toBe("chore(deps)");
    }
  });

  it("groups every npm update into security, minor-and-patch, and major pull requests, at most 2 open", () => {
    const npm = dependabotUpdates()[0];
    expect(npm?.["open-pull-requests-limit"]).toBe(2);
    expect(npm?.groups).toEqual({
      "npm-security": { "applies-to": "security-updates", patterns: ["*"] },
      "npm-minor-and-patch": { "applies-to": "version-updates", patterns: ["*"], "update-types": ["minor", "patch"] },
      "npm-major": { "applies-to": "version-updates", patterns: ["*"], "update-types": ["major"] },
    });
    expect(npm?.ignore).toEqual([
      { "dependency-name": "@types/node", "update-types": ["version-update:semver-major"] },
    ]);
  });

  it("groups every GitHub Actions update into one pull request, at most 1 open", () => {
    const actions = dependabotUpdates()[1];
    expect(actions?.["open-pull-requests-limit"]).toBe(1);
    expect(actions?.groups).toEqual({ "github-actions": { patterns: ["*"] } });
  });

  it("only opens pull requests: no merge, approve, or registry credential settings", () => {
    expect(dependabotText()).not.toMatch(/merge|approve|registries|token|password/i);
  });
});

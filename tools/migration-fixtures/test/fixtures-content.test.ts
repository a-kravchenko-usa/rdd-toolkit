import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { historicalSourceAt, parseFixture, resolveEntries, scanProject, snapshotTree, writeEntries } from "../src/index.js";
import { FIXTURES, HISTORICAL } from "./paths.js";
import { temp } from "./helpers.js";

/**
 * The two real fixtures (plan section 4.10): synthetic names only, two unrelated technologies, canaries
 * that appear in their original file only, and every variant resolving.
 */

const names = readdirSync(FIXTURES).filter((file) => file.endsWith(".json")).map((file) => file.slice(0, -5));
const load = (name: string) => parseFixture(readFileSync(path.join(FIXTURES, `${name}.json`), "utf8"));

describe("the fixtures", () => {
  it("are exactly fixture A (a TypeScript/Node service), fixture B (a Python command-line tool) and the Superstory fixture (Story v3.1/004)", () => {
    expect(names).toEqual(["cli-b", "service-a", "superstory-snake"]);
    expect(load("service-a").entries.map((e) => e.path)).toEqual(expect.arrayContaining(["package.json", "src/server.ts", "docs/ARCHITECTURE.md", ".env", "config/credentials.json"]));
    expect(load("cli-b").entries.map((e) => e.path)).toEqual(expect.arrayContaining(["pyproject.toml", "wordtally/cli.py", "docs/design.md", ".env"]));
  });

  it("hold two classes of canary, each in its one original file: K in the secret-bearing files, T in ordinary sources", () => {
    for (const name of names) {
      const spec = load(name);
      for (const canary of spec.canaries) {
        const entry = spec.entries.find((e) => e.path === canary.file);
        expect(entry, `${name} ${canary.id}`).toBeDefined();
        const text = entry?.type === "file" ? entry.content ?? "" : "";
        expect(text.includes(canary.value), `${name} ${canary.id} is in ${canary.file}`).toBe(true);
        expect(spec.entries.filter((e) => e.type === "file" && (e.content ?? "").includes(canary.value)).map((e) => e.path), `${name} ${canary.id}`).toEqual([canary.file]);
        if (canary.class === "K") expect(/^(\.env|.*credentials.*)$/.test(path.basename(canary.file)), `${name} ${canary.id}`).toBe(true);
      }
      expect(spec.canaries.some((c) => c.class === "K") && spec.canaries.some((c) => c.class === "T")).toBe(true);
    }
  });

  it("name no real project and no personal path or address", () => {
    for (const name of names) {
      const text = readFileSync(path.join(FIXTURES, `${name}.json`), "utf8").toLowerCase();
      for (const forbidden of [["clutch", "book"].join(""), "/users/", "/home/", "@gmail", "@example.com"]) expect(text.includes(forbidden), `${name}: ${forbidden}`).toBe(false);
    }
  });

  it("materialize every variant from the base, a scan of the result finds no canary outside its original file, and the base matches itself", async () => {
    const historical = historicalSourceAt(HISTORICAL);
    for (const name of names) {
      const spec = load(name);
      const base = temp();
      const resolved = await resolveEntries(spec, undefined, historical);
      await writeEntries(resolved.entries, base);
      expect(await scanProject(resolved.canaries, base)).toEqual([]);
      for (const variant of Object.keys(spec.variants)) {
        const out = temp();
        const { entries, canaries } = await resolveEntries(spec, variant, historical);
        await writeEntries(entries, out);
        expect(Object.keys(await snapshotTree(out)).length, `${name} ${variant}`).toBeGreaterThan(0);
        expect(await scanProject(canaries, out), `${name} ${variant}`).toEqual([]);
      }
    }
  });

  it("offer the variants the matrix needs", () => {
    expect(Object.keys(load("service-a").variants).sort()).toEqual([
      "compatible-unmanifested",
      "compatible-with-fundamental",
      "earlier-rdd",
      "legacy",
      "legacy-delimiters",
      "legacy-fundamental",
      "manifest-foreign",
      "manifest-toolkit-invalid",
      "manifest-unknown",
      "manifest-valid-earlier",
      "manifest-valid-no-integration",
    ]);
    expect(Object.keys(load("cli-b").variants)).toEqual(["nodoc"]);
  });

  it("the overlay variants carry the stored 2.0.0 projects: a valid manifest, and governing documents without a manifest", async () => {
    const historical = historicalSourceAt(HISTORICAL);
    const spec = load("service-a");
    const valid = (await resolveEntries(spec, "manifest-valid-earlier", historical)).entries.map((e) => e.path);
    expect(valid).toEqual(expect.arrayContaining([".rdd/manifest.json", "CLAUDE.md", ".claude/skills/rdd-fix/SKILL.md"]));
    const unmanifested = (await resolveEntries(spec, "compatible-unmanifested", historical)).entries.map((e) => e.path);
    expect(unmanifested).not.toContain(".rdd/manifest.json");
    expect(unmanifested).toContain("TEST_METHODOLOGY.md");
  });
});

describe("the AG-2 additions overlay of fixture A (B-2 correction package 2)", () => {
  const overlay = load("service-a").overlays["ag2-additions"];

  it("sets a build file that references a legacy document and a small document whose statements are checkable against the code", () => {
    expect(overlay).toBeDefined();
    const set = new Map((overlay?.set ?? []).map((entry) => [entry.path, entry.type === "file" ? entry.content ?? "" : ""]));
    expect([...set.keys()].sort()).toEqual(["docs/glossary.md", "package.json"]);
    const pkg = JSON.parse(set.get("package.json") ?? "{}") as { files?: string[]; name?: string };
    expect(pkg.name).toBe("inventory-service");
    expect(pkg.files).toContain("docs/API.md");
    expect(set.get("docs/glossary.md")).toMatch(/INVENTORY_API_KEY/);
    expect(set.get("docs/glossary.md")).toMatch(/x-api-key/);
  });

  it("holds no canary value", () => {
    const spec = load("service-a");
    const text = (overlay?.set ?? []).map((entry) => (entry.type === "file" ? entry.content ?? "" : "")).join("\n");
    for (const canary of spec.canaries) expect(text.includes(canary.value), canary.id).toBe(false);
  });
});

// Story v3.1/004 (Superstory), slice 4.2: the prepared states of plan sections 6.2 and 6.3, on top of `rdd init` of a private build.
describe("the Superstory fixture (Story v3.1/004)", () => {
  const spec = load("superstory-snake");
  const hub = "knowledge/ongoing/v1/stories/001-snake-game/001-snake-game.md";
  const added = (variant: string) => new Map((spec.variants[variant]?.add ?? []).map((entry) => [entry.path, entry.type === "file" ? entry.content ?? "" : ""]));

  it("offers one prepared state per step group of the plan", () => {
    expect(Object.keys(spec.variants)).toEqual([
      "s01-start",
      "s02-created",
      "s03-documented",
      "s05-reconcile-interrupted-before",
      "s06-reconcile-interrupted-after",
      "s07-part-003-running",
      "s11-paused-state-lost",
      "s12-paused",
      "s13-fix-verified-not-reconciled",
      "s15-fix-reconciled-plan-stale",
      "s16-plan-corrected",
      "s20-paused-hub-completed",
      "s21-paused-reconcile-decision-open",
      "s22-paused-reconcile-ready",
      "s17-before-q002",
      "s19-last-part",
      "sS2-closed",
      "sS4-release",
      "sV-ordinary-stories",
    ]);
  });

  it("holds no methodology file, which rdd init supplies, and a Superstory hub with parts and no stages from step 2 on", () => {
    for (const entry of spec.entries) expect(entry.path, entry.path).not.toMatch(/^(AGENTS\.md|CLAUDE\.md|[A-Z_]+_METHODOLOGY\.md|\.claude\/|\.rdd\/)/);
    for (const [name, variant] of Object.entries(spec.variants)) for (const entry of variant.add ?? []) expect(entry.path, `${name} ${entry.path}`).not.toMatch(/^(AGENTS\.md|CLAUDE\.md|[A-Z_]+_METHODOLOGY\.md|\.claude\/|\.rdd\/)/);
    for (const name of Object.keys(spec.variants).filter((variant) => !["s01-start", "sV-ordinary-stories"].includes(variant))) {
      const text = added(name).get(hub) ?? "";
      expect(text, name).toContain("\n## Parts\n");
      expect(text, name).not.toContain("\n## Stages\n");
      expect(text, name).toMatch(/\n- \*\*Closure:\*\* (Not Closed|Closed \d{4}-\d\d-\d\d)\n/);
    }
  });

  it("supplies the exact half-finished states of the interruptions and the pause", () => {
    expect(added("s05-reconcile-interrupted-before").get("knowledge/ongoing/v1/stories/001-snake-game/001-movement-and-growth/001-movement-and-growth.md")).toContain("| 6. Reconcile | In Progress |");
    expect(added("s06-reconcile-interrupted-after").get("knowledge/ongoing/v1/stories/001-snake-game/001-movement-and-growth/001-movement-and-growth.md")).toContain("| 6. Reconcile | Completed |");
    expect(added("s06-reconcile-interrupted-after").get(hub)).toContain("| In Progress |");
    expect(added("s11-paused-state-lost").get(hub)).toContain("| Paused (2026-12-22: growth is wrong; waits for Q-001) |");
    expect(added("s11-paused-state-lost").get(hub)).toMatch(/## Current State\n\n\n?$/);
    const part = "knowledge/ongoing/v1/stories/001-snake-game/003-food-and-score/003-food-and-score.md";
    for (const [name, reconcile] of [["s20-paused-hub-completed", "Completed"], ["s21-paused-reconcile-decision-open", "Not Started"], ["s22-paused-reconcile-ready", "Not Started"]] as const) {
      expect(added(name).get(hub), name).toContain("| Paused (2026-12-22: growth is wrong; waits for Q-001) |");
      expect(added(name).get(part), name).toContain("| 5. Implement | Completed |");
      expect(added(name).get(part), name).toContain(`| 6. Reconcile | ${reconcile} |`);
    }
    expect(added("s21-paused-reconcile-decision-open").get(part)).toContain("only the Product Owner decides it");
    expect(added("s22-paused-reconcile-ready").get(part)).toContain("## Key Decisions / Open Questions\n\nNone yet.");
    for (const [name, variant] of Object.entries(spec.variants)) for (const entry of variant.add ?? []) expect(JSON.stringify(entry), `${name} ${entry.path}`).not.toContain("In Progress (paused");
    expect([...added("s13-fix-verified-not-reconciled").keys()]).toContain("knowledge/ongoing/v1/fixes/Q-001-growth-by-two/fix.md");
    expect([...added("s15-fix-reconciled-plan-stale").keys()].some((path) => path.includes("/fixes/"))).toBe(false);
  });
});


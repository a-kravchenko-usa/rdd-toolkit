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
  it("are exactly fixture A (a TypeScript/Node service) and fixture B (a Python command-line tool)", () => {
    expect(names).toEqual(["cli-b", "service-a"]);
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

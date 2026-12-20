import { readdirSync, existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { defaultIdOf } from "../src/shell/experimentId.js";

// Issue Q-042: the default id of a version-scoped Sandbox case holds the version folder's whole name, dotted or not, and every other id is what it was.

const experiments = path.join(import.meta.dirname, "..", "src", "experiments");
const at = (...segments: string[]): string => `/src/experiments/${segments.join("/")}/index.tsx`;

describe("the default id of an experiment (Q-042)", () => {
  it("is the folder's name for a flat experiment", () => {
    expect(defaultIdOf(at("04-two-cities"))).toBe("04-two-cities");
    expect(defaultIdOf("../experiments/00-blank-canvas/index.tsx")).toBe("00-blank-canvas");
  });

  it("is `<version>/<case>` for a version folder with a bare number, as before", () => {
    expect(defaultIdOf(at("v2", "011-version-release-and-archive"))).toBe("v2/011-version-release-and-archive");
    expect(defaultIdOf(at("v10", "001-x"))).toBe("v10/001-x");
  });

  it("is `<version>/<case>` for a version folder with dotted numbers", () => {
    expect(defaultIdOf(at("v2.1", "010-rename-in-development-version"))).toBe("v2.1/010-rename-in-development-version");
    expect(defaultIdOf(at("v10.2.1", "001-x"))).toBe("v10.2.1/001-x");
  });

  it("keeps the file path for what is neither a flat experiment nor a version-scoped case", () => {
    for (const file of [at("vfoo", "bar"), at("v2.", "bar"), at("v2.x", "bar"), at("2.1", "bar"), at("v2.1", "a", "b")]) expect(defaultIdOf(file), file).toBe(file);
  });

  it("gives every experiment on disk its folder, with its version folder when it is version-scoped, and no two the same id", () => {
    const ids: string[] = [];
    for (const entry of readdirSync(experiments, { withFileTypes: true })) {
      if (!entry.isDirectory() || entry.name.startsWith("_")) continue;
      if (existsSync(path.join(experiments, entry.name, "index.tsx"))) ids.push(defaultIdOf(at(entry.name)));
      if (!/^v\d/.test(entry.name)) continue;
      for (const sub of readdirSync(path.join(experiments, entry.name), { withFileTypes: true })) {
        if (!sub.isDirectory() || sub.name.startsWith("_") || !existsSync(path.join(experiments, entry.name, sub.name, "index.tsx"))) continue;
        const id = defaultIdOf(at(entry.name, sub.name));
        expect(id, `${entry.name}/${sub.name}`).toBe(`${entry.name}/${sub.name}`);
        ids.push(id);
      }
    }
    expect(ids.length).toBeGreaterThan(5);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

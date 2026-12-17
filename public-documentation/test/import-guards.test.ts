import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { type Documentation, modelOf } from "../src/index.js";

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repository = path.resolve(workspace, "..");
const read = (relative: string): string => readFileSync(path.join(workspace, relative), "utf8");
const sha256 = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

describe("navigation equivalence with the import (GT-D5, workspace mode until presentation-1 exists)", () => {
  it("the model derived from documentation.json equals the model recorded at the import", () => {
    const documentation = JSON.parse(read("documentation.json")) as Documentation;
    const model = modelOf(documentation);
    expect(JSON.parse(JSON.stringify(model))).toEqual(JSON.parse(read("test/fixtures/import-model.json")));
    expect(model.pages).toHaveLength(44);
  });
});

/** Every file below `directory`, skipping dependencies, build output and version-control data. */
function walk(directory: string, found: string[] = []): string[] {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if ([".git", "node_modules", "dist", ".turbo", "coverage"].includes(entry.name)) continue;
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) walk(full, found);
    else if (entry.isFile()) found.push(full);
  }
  return found;
}

describe("one editable source (GT-D6, AC-003)", () => {
  const digests = new Set(read("test/fixtures/import-sha256.txt").trim().split("\n").map((line) => line.slice(0, 64)));
  const files = walk(repository).map((file) => path.relative(repository, file).split(path.sep).join("/"));
  const outside = (file: string) => !file.startsWith("public-documentation/");

  it("navigation data exists only in public-documentation/", () => {
    expect(files.filter((file) => file.endsWith("/documentation.json") || file === "documentation.json").filter(outside)).toEqual([]);
    expect(files).toContain("public-documentation/documentation.json");
  });

  it("no copy of an imported page or media file exists elsewhere in the Toolkit", () => {
    expect(digests.size).toBe(41);
    const copies = files.filter((file) => outside(file) && /\.(md|svg)$/.test(file) && digests.has(sha256(readFileSync(path.join(repository, file)))));
    expect(copies).toEqual([]);
  });

  it("the imported pages and media are exactly the files under content/ and media/", () => {
    const own = files.filter((file) => /^public-documentation\/(content|media)\//.test(file)).map((file) => sha256(readFileSync(path.join(repository, file))));
    expect(new Set(own)).toEqual(digests);
    expect(own).toHaveLength(41);
  });
});

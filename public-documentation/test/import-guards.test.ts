import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const workspace = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repository = path.resolve(workspace, "..");
const read = (relative: string): string => readFileSync(path.join(workspace, relative), "utf8");
const sha256 = (bytes: Buffer): string => createHash("sha256").update(bytes).digest("hex");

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

  it("the files under content/ and media/ are the imported ones, by path (their bytes are pinned in presentation-1 by GT-D2)", () => {
    // Pages written since the import are named here one by one, so that a stray file or a second copy still fails.
    const added = ["public-documentation/content/getting-started/migration.md"];
    const imported = read("test/fixtures/import-sha256.txt").trim().split("\n").map((line) => `public-documentation/${line.slice(66)}`);
    const own = files.filter((file) => /^public-documentation\/(content|media)\//.test(file)).sort();
    expect(own).toEqual([...imported, ...added].sort());
  });
});

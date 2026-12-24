import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { staticProblems } from "../src/builders/presentation-checks.js";

// Q-083: what each entry of the presentation package may import is checked when a release is built, and those tests are listed complex tests,
// which Full Tests leave out. This asks the release's own rule of the package as `npm test` has just built it, so an ordinary run shows a breach.

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../packages/presentation");

function builtPackage(): Map<string, Buffer> {
  const files = new Map<string, Buffer>();
  const add = (file: string): void => void files.set(path.relative(packageRoot, file).split(path.sep).join("/"), readFileSync(file));
  add(path.join(packageRoot, "package.json"));
  add(path.join(packageRoot, "CONTRACTS.md"));
  for (const entry of readdirSync(path.join(packageRoot, "dist"), { recursive: true, withFileTypes: true })) if (entry.isFile()) add(path.join(entry.parentPath, entry.name));
  return files;
}

const breaches = (files: ReadonlyMap<string, Buffer>): string[] => staticProblems(files).filter((problem) => problem.startsWith("closure:"));

describe("what the presentation entries import (Q-083)", () => {
  it("is what the release rules allow, for every entry", () => {
    expect(breaches(builtPackage())).toEqual([]);
  });

  it("is refused when an entry reaches a module the rules do not allow it", () => {
    const files = builtPackage();
    const entry = "dist/commands/index.js";
    files.set(entry, Buffer.from(`${files.get(entry)!.toString("utf8")}\nimport "../world/index.js";\n`));
    expect(breaches(files)).toContain("closure: ./commands reaches package/dist/world/index.js, which is outside what it may import");
  });
});

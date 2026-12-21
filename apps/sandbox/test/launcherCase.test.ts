import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Story v2.2/005 (FR-029, AC-029): the approved launcher design stays at the very top of the existing Architecture Gallery case, and there is no separate gallery or case for it.

const experiments = path.join(import.meta.dirname, "..", "src", "experiments");

describe("the launcher's Sandbox case", () => {
  it("is drawn first in the Architecture Gallery, before every other section and the grid of objects", () => {
    const gallery = readFileSync(path.join(experiments, "05-architecture-gallery", "index.tsx"), "utf8");
    const markup = gallery.slice(gallery.indexOf("  return (\n"));
    const sections = [...markup.matchAll(/<([A-Z]\w*Demo|svg)\b/g)].map((match) => match[1]);
    expect(sections[0]).toBe("LauncherDemo");
    expect(sections.indexOf("svg")).toBeGreaterThan(0);
  });

  it("has no case folder of its own", () => {
    const folders = readdirSync(experiments, { recursive: true, withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => path.relative(experiments, path.join(entry.parentPath, entry.name)));
    expect(folders.filter((folder) => /launcher/i.test(folder))).toEqual([path.join("05-architecture-gallery", "launcher")]);
  });
});

import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { beforeAll, describe, expect, it } from "vitest";

// Story v3/005, Slice 15 (FR-049, FR-054; AC-068, plan R-1): Studio's editable editor is Studio's and the Source presentation it is built on is the presentation package's. CodeMirror's
// state and facets are compared by identity, so the page must be built from exactly one copy of each of its core modules. The page is built as it ships, in memory, and every module the
// build reads is recorded.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CORE = ["@codemirror/state", "@codemirror/view", "@codemirror/language", "@lezer/highlight"] as const;

/** The directories a package was read from, among `modules`. */
function copiesOf(name: string, modules: readonly string[]): string[] {
  const marker = `/node_modules/${name}/`;
  const found = new Set<string>();
  for (const file of modules) {
    const at = file.lastIndexOf(marker);
    if (at >= 0) found.add(file.slice(0, at + marker.length));
  }
  return [...found].sort();
}

describe("Studio's page is built from one CodeMirror", () => {
  const modules: string[] = [];

  beforeAll(async () => {
    const before = process.env["NODE_ENV"];
    process.env["NODE_ENV"] = "production";
    try {
      await build({
        configFile: path.join(root, "vite.config.ts"),
        logLevel: "silent",
        mode: "production",
        build: { write: false },
        plugins: [{ name: "rdd-record-modules", moduleParsed: (info: { id: string }) => void modules.push(info.id.split("?")[0]!.replaceAll("\\", "/")) }],
      });
    } finally {
      if (before === undefined) delete process.env["NODE_ENV"];
      else process.env["NODE_ENV"] = before;
    }
  }, 60_000);

  it.each(CORE)("%s is resolved exactly once", (name) => {
    expect(copiesOf(name, modules)).toHaveLength(1);
  });

  it("the page reaches the Source presentation through the package's entry", () => {
    expect(modules.some((file) => file.endsWith("/packages/presentation/dist/source/index.js"))).toBe(true);
    expect(modules.some((file) => file.endsWith("/packages/presentation/dist/source/extensions.js"))).toBe(true);
  });

  it("would report a second copy (planted sample)", () => {
    expect(copiesOf("@codemirror/state", ["/a/node_modules/@codemirror/state/dist/index.js", "/a/packages/x/node_modules/@codemirror/state/dist/index.js"])).toHaveLength(2);
  });
});

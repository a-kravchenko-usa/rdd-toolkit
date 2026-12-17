import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import * as browser from "../src/browser.js";
import * as root from "../src/index.js";
import { exportedNames, runtimeClosure } from "./support/runtime-closure.js";

// v3/005, Slice 2 (FR-010, AC-008 entry purity, D-6; plan-contracts §7.1 and §7.2): the browser-safe entries reach no `node:` module,
// no package and no dynamic import, with the workspace resolution the browser compilation applies, and they are the one
// implementation that the `"."` barrels export.

const packages = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const source = (relative: string): string => path.join(packages, relative);

/**
 * The browser resolution of the workspace specifiers (plan-contracts §7.2), read from the one table that the presentation package's
 * build compiles with: there is no second map.
 */
const BROWSER_WORKSPACES: Readonly<Record<string, string>> = Object.fromEntries(
  Object.entries(JSON.parse(readFileSync(source("presentation/scripts/browser-specifiers.json"), "utf8")) as Record<string, string>).map(([specifier, file]) => [specifier, path.resolve(packages, "..", file)]),
);

const relative = (files: readonly string[]): string[] => files.map((file) => path.relative(packages, file).split(path.sep).join("/"));

describe("the runtime-closure guard itself (planted samples)", () => {
  const planted = (files: Record<string, string>): string => {
    const directory = mkdtempSync(path.join(tmpdir(), "rdd-closure-"));
    for (const [name, text] of Object.entries(files)) writeFileSync(path.join(directory, name), text);
    return path.join(directory, "entry.ts");
  };

  it("finds a node: import two modules away, a package import and a dynamic import", () => {
    const entry = planted({
      "entry.ts": 'export { reader } from "./a.js";\n',
      "a.ts": 'import { readFileSync } from "node:fs";\nimport { x } from "some-package";\nexport const reader = () => [readFileSync, x, import("./b.js")];\n',
      "b.ts": "export const b = 1;\n",
    });
    const closure = runtimeClosure(entry);
    expect(closure.external.map((use) => use.specifier)).toEqual(["node:fs", "some-package"]);
    expect(closure.dynamic.map((use) => use.specifier)).toEqual(["./b.js"]);
  });

  it("follows what a build keeps: `import type` is erased, `import { type X }` still loads its module", () => {
    const entry = planted({
      "entry.ts": 'import type { Stats } from "node:fs";\nimport { type Dirent } from "node:fs/promises";\nexport type S = Stats | Dirent;\n',
    });
    expect(runtimeClosure(entry).external.map((use) => use.specifier)).toEqual(["node:fs/promises"]);
  });
});

describe("@rdd-toolkit/methodology/records (plan-contracts §7.1)", () => {
  const closure = runtimeClosure(source("methodology/src/records/index.ts"));

  it("reaches no node: module, package or dynamic import", () => {
    expect(closure.external).toEqual([]);
    expect(closure.dynamic).toEqual([]);
    expect(closure.workspace).toEqual([]);
  });

  it("is the contract data, its selection, the path rules and the resource kinds, and nothing evaluated from a location", () => {
    expect(relative(closure.modules)).toEqual([
      "methodology/src/paths.ts",
      "methodology/src/records/contracts.ts",
      "methodology/src/records/format.ts",
      "methodology/src/records/index.ts",
      "methodology/src/resource-kinds.ts",
    ]);
  });
});

describe("@rdd-toolkit/schemas under the browser resolution", () => {
  it("reaches only the methodology's pure entry", () => {
    const closure = runtimeClosure(source("schemas/src/index.ts"), BROWSER_WORKSPACES);
    expect(closure.external).toEqual([]);
    expect(closure.dynamic).toEqual([]);
    expect(relative(closure.modules)).not.toContain("methodology/src/location.ts");
  });
});

describe("@rdd-toolkit/core/browser (plan-contracts §7.2)", () => {
  const closure = runtimeClosure(source("core/src/browser.ts"), BROWSER_WORKSPACES);
  const modules = relative(closure.modules);

  it("reaches no node: module, package or dynamic import", () => {
    expect(closure.external).toEqual([]);
    expect(closure.dynamic).toEqual([]);
  });

  it("leaves out the filesystem bindings and the location-dependent modules", () => {
    for (const nodeOnly of [
      "core/src/initialization/project-file-system.ts",
      "core/src/records/project.ts",
      "core/src/observation/index.ts",
      "core/src/methodology.ts",
      "methodology/src/location.ts",
      "methodology/src/checksum.ts",
    ]) {
      expect(modules, nodeOnly).not.toContain(nodeOnly);
    }
  });

  it("reads records, examines the area and derives the snapshot with Core's own modules", () => {
    for (const shared of [
      "core/src/records/read.ts",
      "core/src/records/documents.ts",
      "core/src/validation/manifest.ts",
      "core/src/initialization/manifest-examination.ts",
      "core/src/observation/walk.ts",
      "core/src/snapshot/message.ts",
      "core/src/snapshot/memory-port.ts",
      "core/src/snapshot/derive.ts",
      "schemas/src/project.ts",
    ]) {
      expect(modules, shared).toContain(shared);
    }
  });

  it("uses from the methodology only bindings that its records entry exports", () => {
    const exported = exportedNames(source("methodology/src/records/index.ts"));
    const used = closure.workspace.filter((use) => use.specifier === "@rdd-toolkit/methodology").flatMap((use) => use.names);
    expect(used.length).toBeGreaterThan(0);
    for (const name of used) expect(exported.has(name), `${name} is exported by @rdd-toolkit/methodology/records`).toBe(true);
  });
});

describe("one implementation behind both entries", () => {
  it("the `\".\"` barrel exports the browser entry's bindings themselves", () => {
    for (const name of ["deriveSnapshot", "deriveSnapshotFrom", "createMemoryProjectPort", "messageOf", "toWire", "areaToWire", "areaToView", "ProjectFilesError"] as const) {
      expect(root[name], name).toBe(browser[name]);
    }
  });

  it("declares `./browser` beside `\".\"`, both built into dist", () => {
    const manifest = JSON.parse(readFileSync(source("core/package.json"), "utf8")) as { exports: Record<string, { types: string; default: string }> };
    expect(manifest.exports["."]).toEqual({ types: "./dist/index.d.ts", default: "./dist/index.js" });
    expect(manifest.exports["./browser"]).toEqual({ types: "./dist/browser.d.ts", default: "./dist/browser.js" });
  });
});

import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

// Story v3/005, Slice 9, F8-1 (FR-031, plan-contracts §5.5): every entry imports in plain Node with no DOM, and a browser still receives the
// stylesheets the entries ship. The one pattern, for every entry now and later:
//
// - `src/<entry>/index.ts` is the entry's one implementation, and nothing it reaches imports a stylesheet;
// - an entry that ships a stylesheet adds `src/<entry>/browser.ts`, which holds only its stylesheet imports and `export * from "./index.js"`;
// - its export is `{ types: index.d.ts, node: index.js, default: browser.js }`, one declaration for both conditions; Node resolves `node`, and every
//   bundler that does not claim to be Node resolves `default`;
// - `sideEffects` names every stylesheet and every browser module, so that no bundler drops a stylesheet.
//
// Each rule is applied to a planted sample. The resolution itself is asked of `node`, in a process of its own, with no loader, hook or runner.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifest = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as { exports: Record<string, string | Record<string, string>>; sideEffects: string[] };
const specifiersIn = (code: string): string[] => ts.preProcessFile(code, true, true).importedFiles.map((use) => use.fileName);
const statementsOf = (code: string): string[] =>
  code
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .map((line) => line.replace(/\/\/.*$/, "").trim())
    .filter(Boolean);

/** Why a browser module is not of the one form: stylesheet imports, then the re-export of its entry's `node` module, and nothing else. */
function browserFormProblems(code: string, nodeModule: string): string[] {
  const statements = statementsOf(code);
  const problems: string[] = [];
  const last = statements.at(-1);
  if (last !== `export * from "${nodeModule}";`) problems.push(`does not end with export * from "${nodeModule}"`);
  for (const statement of statements.slice(0, -1)) if (!/^import "(?:\.\/[A-Za-z0-9._-]+|\.\.\/foundation\/world|\.\.\/highlighting\/tokens)\.css";$/.test(statement)) problems.push(`holds ${JSON.stringify(statement)}, which is neither a stylesheet import nor the re-export`);
  if (!statements.slice(0, -1).length) problems.push("imports no stylesheet: an entry with none needs no browser module");
  return problems;
}

/** The JavaScript modules the built file `start` reaches, by path below `dist/`, and the stylesheets they import. */
function closureOf(start: string, read: (file: string) => string): { modules: string[]; sheets: string[] } {
  const modules = new Set<string>();
  const sheets = new Set<string>();
  const queue = [start];
  while (queue.length > 0) {
    const file = queue.shift()!;
    if (modules.has(file)) continue;
    modules.add(file);
    for (const specifier of specifiersIn(read(file))) {
      if (!specifier.startsWith(".")) continue;
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier));
      if (target.endsWith(".css")) sheets.add(target);
      else queue.push(target);
    }
  }
  return { modules: [...modules].sort(), sheets: [...sheets].sort() };
}

const readDist = (file: string): string => readFileSync(path.join(root, "dist", file), "utf8");
const conditioned = Object.entries(manifest.exports).filter((entry): entry is [string, Record<string, string>] => typeof entry[1] !== "string");
const jsOf = (file: string): string => file.replace(/^\.\/dist\//, "");

describe("the entry pattern (F8-1)", () => {
  it("gives every entry with a node condition the targets types, node and default, in that order, with one declaration", () => {
    const split = conditioned.filter(([, target]) => target["node"] !== undefined);
    expect(split.map(([entry]) => entry)).toEqual(["./foundation", "./world", "./windows", "./commands", "./preview", "./source"]);
    for (const [entry, target] of split) {
      expect(Object.keys(target), entry).toEqual(["types", "node", "default"]);
      expect(target["types"], entry).toBe(target["node"]!.replace(/\.js$/, ".d.ts"));
      expect(path.posix.dirname(target["default"]!), entry).toBe(path.posix.dirname(target["node"]!));
      expect(path.posix.basename(target["default"]!), entry).toBe("browser.js");
    }
    for (const [entry, target] of conditioned.filter(([, candidate]) => candidate["node"] === undefined)) expect(Object.keys(target), entry).toEqual(["types", "default"]);
  });

  it("lets nothing that Node resolves import a stylesheet: each entry's node module, or its only module, reaches none", () => {
    for (const [entry, target] of conditioned) {
      const nodeTarget = jsOf(target["node"] ?? target["default"]!);
      expect(closureOf(nodeTarget, readDist).sheets, entry).toEqual([]);
    }
  });

  it("holds every browser module to its form, and gives it the stylesheets its sources ship", () => {
    for (const [entry, target] of conditioned.filter(([, candidate]) => candidate["node"] !== undefined)) {
      const browser = jsOf(target["default"]!);
      expect(browserFormProblems(readDist(browser), `./${path.posix.basename(target["node"]!)}`), entry).toEqual([]);
      expect(closureOf(browser, readDist).sheets.length, entry).toBeGreaterThan(0);
    }
    expect(browserFormProblems(readFileSync(path.join(root, "src", "foundation", "browser.ts"), "utf8"), "./index.js")).toEqual([]);
  });

  it("imports a stylesheet only in a browser module, in the sources and in the built output", () => {
    const sources = readdirSync(path.join(root, "src"), { recursive: true, withFileTypes: true })
      .filter((file) => file.isFile() && /\.tsx?$/.test(file.name))
      .map((file) => path.relative(path.join(root, "src"), path.join(file.parentPath, file.name)).split(path.sep).join("/"));
    const importing = sources.filter((file) => specifiersIn(readFileSync(path.join(root, "src", file), "utf8")).some((specifier) => specifier.endsWith(".css")));
    expect(importing.sort()).toEqual(["commands/browser.ts", "foundation/browser.ts", "preview/browser.ts", "source/browser.ts", "windows/browser.ts", "world/browser.ts"]);
    const built = readdirSync(path.join(root, "dist"), { recursive: true, withFileTypes: true })
      .filter((file) => file.isFile() && file.name.endsWith(".js"))
      .map((file) => path.relative(path.join(root, "dist"), path.join(file.parentPath, file.name)).split(path.sep).join("/"));
    expect(built.filter((file) => specifiersIn(readDist(file)).some((specifier) => specifier.endsWith(".css"))).sort()).toEqual(["commands/browser.js", "foundation/browser.js", "preview/browser.js", "source/browser.js", "windows/browser.js", "world/browser.js"]);
  });

  it("declares exactly the stylesheets and the browser modules as having side effects", () => {
    const browsers = conditioned.filter(([, target]) => target["node"] !== undefined).map(([, target]) => target["default"]!);
    expect(manifest.sideEffects).toEqual(["**/*.css", ...browsers]);
  });

  it.each([
    ['import "./world.css";\nexport * from "./index.js";\n', []],
    ['// a note\nimport "./a.css";\nimport "./b.css";\n\nexport * from "./index.js";\n', []],
    ['import "./world.css";\nexport const extra = 1;\nexport * from "./index.js";\n', ['holds "export const extra = 1;", which is neither a stylesheet import nor the re-export']],
    ['import "./world.css";\nexport * from "./other.js";\n', ['does not end with export * from "./index.js"']],
    ['export * from "./index.js";\n', ["imports no stylesheet: an entry with none needs no browser module"]],
  ])("reads the browser module %j (planted samples)", (code, expected) => {
    expect(browserFormProblems(code, "./index.js")).toEqual(expected);
  });

  it("would report a node module that reaches a stylesheet (planted sample)", () => {
    const files: Record<string, string> = { "x/index.js": 'export * from "./part.js";\n', "x/part.js": 'import "./x.css";\nexport const a = 1;\n' };
    expect(closureOf("x/index.js", (file) => files[file]!).sheets).toEqual(["x/x.css"]);
  });
});

describe("resolution in plain Node, in a process of its own (F8-1, FR-031)", () => {
  // The package is linked into a consumer's `node_modules` as a workspace link is; React resolves from the repository. The process runs with no
  // `NODE_OPTIONS`, no loader and no flag: the probe reports the flags it was given, and they must be none.
  let consumer: string;
  const subpaths = Object.keys(manifest.exports).filter((entry) => !entry.endsWith(".css"));
  let report: { dom: boolean; loaders: string[]; resolved: Record<string, string>; exports: Record<string, string[]>; touched: string[]; markup: string | null; errors: string[] };

  beforeAll(() => {
    consumer = mkdtempSync(path.join(tmpdir(), "rdd-presentation-node-"));
    mkdirSync(path.join(consumer, "node_modules", "@rdd-toolkit"), { recursive: true });
    symlinkSync(root, path.join(consumer, "node_modules", "@rdd-toolkit", "presentation"));
    const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => name !== "NODE_OPTIONS" && !name.startsWith("VITEST") && name !== "NODE_ENV"));
    const result = spawnSync(process.execPath, [path.join(root, "test", "support", "node-probe.mjs"), JSON.stringify(subpaths)], { cwd: consumer, env, encoding: "utf8" });
    expect(result.status, result.stderr).toBe(0);
    report = JSON.parse(result.stdout) as typeof report;
  });

  afterAll(() => {
    rmSync(consumer, { recursive: true, force: true });
  });

  it("runs with no DOM and no loader, and imports every entry", () => {
    expect(report.dom).toBe(false);
    expect(report.loaders).toEqual([]);
    expect(report.errors).toEqual([]);
    expect(Object.keys(report.exports).sort()).toEqual([...subpaths].sort());
  });

  it("resolves each entry to the target of the node condition, or to its only target, and never to a browser module", () => {
    for (const subpath of subpaths) {
      const target = manifest.exports[subpath]!;
      const expected = typeof target === "string" ? target : (target["node"] ?? target["default"]!);
      expect(report.resolved[subpath], subpath).toBe(expected.replace(/^\.\//, ""));
    }
    expect(report.resolved["./foundation"]).toBe("dist/foundation/index.js");
  });

  it("reads nothing of a document or a window while importing, and renders the foundation to static markup with neither defined", () => {
    expect(report.touched).toEqual([]);
    expect(report.markup).toMatch(/^<div class="rdd-region probe" data-layout="viewport">/);
    for (const part of ["w-scene", 'aria-label="Folder path"', 'aria-label="Season"', 'aria-label="Document"', 'aria-label="Open terminal"']) expect(report.markup, part).toContain(part);
  });

  it("exports from the node module exactly what the entry's declaration names: the browser module adds nothing", () => {
    const declared = ts.createSourceFile("index.d.ts", readDist("foundation/index.d.ts"), ts.ScriptTarget.ES2022, true);
    const values = new Set<string>();
    for (const statement of declared.statements) {
      if (ts.isExportDeclaration(statement) && statement.exportClause && ts.isNamedExports(statement.exportClause) && !statement.isTypeOnly) {
        for (const element of statement.exportClause.elements) if (!element.isTypeOnly) values.add(element.name.text);
      }
    }
    // A declaration file re-exports types and values alike; the names Node finds are its values, and each of them is declared.
    for (const name of report.exports["./foundation"]!) expect(values.has(name), name).toBe(true);
    // 227 since Story v3/010: the one new name is `renamePlateCentre`, where the Rename Version pencil's button stands (the world reaches the foundation through this entry alone)
    // 236 since Story v3.1/005: nine names for Superstories (`hubOf`, `pausedBanner`, `FLAG_ICONS`, `flagLength`, `superstoryBuilding`, `HUB_ROW_STATUSES`, `superstoryHub`, `superstoryHubWidth`, `unknownHubBuilding`)
    // 249 since Q-083: the thirteen questions of a Superstory's records that `./world` and `./commands` both ask moved into the foundation (assertion change)
    // 254 since Story v3.2/002: the round keys, the mark and the colors of a terminal's cloud, for a terminal in a plain window (`CloudKeys`, `UnwrapMark`, `cloudVars`, `maskOf`, `CloudArrangement`)
    // 255 with the pad of a tiled window, which offers only what the tile can do (`ArrangeCan`)
    expect(report.exports["./foundation"]!.length).toBe(255);
  });
});

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

// Story v3/005, Slice 23 (FR-047, BR-007, AC-043): the contract document defines the three contracts at major 1, and the package's actual exports and palette names equal the lists in it. The document is written by
// hand; this test is what makes it true. A name the package exports and the document does not list, or the reverse, fails here, as a value and as a type.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const document = readFileSync(path.join(root, "CONTRACTS.md"), "utf8");
const manifest = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as { exports: Record<string, unknown>; dependencies: Record<string, string>; license: string };

const ENTRIES = ["appearance", "snapshot", "world", "windows", "commands", "preview", "source"] as const;
const names = (line: string): string[] => [...line.matchAll(/`([^`]+)`/g)].map((match) => match[1] as string).sort();

/** The section of the document that lists names, cut at its own heading. */
const section = (heading: string): string => {
  const start = document.indexOf(`\n${heading}\n`);
  if (start < 0) return "";
  const rest = document.slice(start + heading.length + 2);
  const end = rest.search(/\n#{2,3} /);
  return end < 0 ? rest : rest.slice(0, end);
};
const listed = (entry: string): { values: string[]; types: string[] } => {
  const body = section(`### \`./${entry}\``);
  const line = (label: string): string => body.split("\n").find((text) => text.startsWith(`- ${label}: `)) ?? "";
  return { values: names(line("Values")), types: names(line("Types")) };
};

/** What the package exports, as the compiler reads its declarations: values and types apart. */
function actual(entry: string): { values: string[]; types: string[] } {
  const file = path.join(root, "dist", entry, "index.d.ts");
  const program = ts.createProgram([file], { moduleResolution: ts.ModuleResolutionKind.Bundler, module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022, skipLibCheck: true, jsx: ts.JsxEmit.ReactJSX });
  const checker = program.getTypeChecker();
  const symbol = checker.getSymbolAtLocation(program.getSourceFile(file)!)!;
  const values: string[] = [];
  const types: string[] = [];
  for (const exported of checker.getExportsOfModule(symbol)) {
    const target = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    (target.flags & ts.SymbolFlags.Value ? values : types).push(exported.name);
  }
  return { values: values.sort(), types: types.sort() };
}

describe("the contract document (AC-043)", () => {
  it("is final: no draft notice, three contracts at major 1, and a row for every entry of the manifest the package exports", () => {
    expect(document).not.toMatch(/\*\*Draft\.\*\*/);
    expect(document).toContain("The package carries three contracts, each at major 1.");
    const rows = [...document.matchAll(/^\| `(\w+)` (\d+) \| `(\.\/[\w./-]+)` \| (Provided|Not yet provided) \|$/gm)].map((match) => ({ contract: match[1], major: match[2], entry: match[3], state: match[4] }));
    expect(new Set(rows.map((row) => `${row.contract} ${row.major}`))).toEqual(new Set(["appearance 1", "snapshot 1", "components 1"]));
    expect(rows.every((row) => row.state === "Provided")).toBe(true);
    // every export of the manifest is a row, but the two internal ones, which the document says are outside every contract
    expect(rows.map((row) => row.entry).sort()).toEqual(Object.keys(manifest.exports).filter((key) => key !== "./foundation" && key !== "./workbench").sort());
  });

  it("says what is not provided in this version, and that the foundation is not for consumers", () => {
    expect(document).toContain("## Not provided in this version");
    for (const absent of ["carouselControls", "motion.ambient"]) expect(document, absent).toContain(absent);
    expect(document).toMatch(/`\.\/foundation` is the drawing foundation[^\n]*internal and outside every contract[^\n]*must not be imported by a consumer/);
    expect(document).toMatch(/`\.\/workbench` is what RDD Studio's second presentation[^\n]*internal and outside every contract[^\n]*must not be imported by a consumer/);
    expect(document).not.toContain("./internal/shared");
  });

  it.each(ENTRIES)("lists exactly the names `./%s` exports, values and types", (entry) => {
    const found = actual(entry);
    expect(found.values.length).toBeGreaterThan(0);
    expect(listed(entry)).toEqual(found);
  });

  it("lists exactly the runtime names a Node import of each entry gives", async () => {
    for (const entry of ENTRIES) {
      const module = (await import(path.join(root, "dist", entry, "index.js"))) as Record<string, unknown>;
      expect(Object.keys(module).sort(), entry).toEqual(listed(entry).values);
    }
  });

  it("lists exactly the keys of `basePalette`, and of `base-palette.css`", async () => {
    const { basePalette } = (await import(path.join(root, "dist", "appearance", "index.js"))) as { basePalette: Record<string, unknown> };
    const body = section("### `basePalette` keys");
    const lines = body.split("\n").filter((text) => text.startsWith("- `"));
    const keys = lines.flatMap((text) => names(text.slice(text.indexOf(":") + 1)));
    expect(keys.sort()).toEqual(Object.keys(basePalette).sort());
    expect(body).toContain(`${String(Object.keys(basePalette).length)} keys`);
    const css = readFileSync(path.join(root, "dist", "appearance", "base-palette.css"), "utf8");
    expect([...css.matchAll(/--rdd-([a-z0-9-]+)\s*:/g)].map((match) => match[1] as string).sort()).toEqual(Object.keys(basePalette).sort());
  });

  it("is accompanied by notices that list every runtime dependency at its exact version, under the MIT license (FR-049, NFR-009)", () => {
    const notices = readFileSync(path.join(root, "THIRD-PARTY-NOTICES.md"), "utf8");
    const dependencies = Object.entries(manifest.dependencies);
    expect(dependencies.length).toBeGreaterThan(10);
    for (const [name, version] of dependencies) expect(notices, name).toContain(`- \`${name}\` ${version} (MIT)`);
    const listedNames = [...notices.matchAll(/^- `([^`]+)` [\d.]+ \(MIT\)$/gm)].map((match) => match[1] as string).sort();
    expect(listedNames).toEqual(dependencies.map(([name]) => name).sort());
    expect(manifest.license).toBe("MIT");
    expect(readFileSync(path.join(root, "LICENSE"), "utf8")).toContain("MIT License");
  });

  it("would report a name the document lacks and a name the package lacks (planted samples)", () => {
    const real = actual("appearance");
    const lacking = { ...real, values: real.values.slice(1) };
    const extra = { ...real, values: [...real.values, "invented"] };
    expect(lacking).not.toEqual(listed("appearance"));
    expect(extra).not.toEqual(listed("appearance"));
  });
});

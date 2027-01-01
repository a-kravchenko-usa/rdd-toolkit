import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, expect, it } from "vitest";

// Story v3/005, Slice 4 (FR-001, FR-005, FR-006, FR-028, FR-032, FR-042; AC-001, AC-025): the package's source and built-output guards.
// Each rule is also applied to a planted sample.

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repository = path.resolve(root, "..", "..");

function filesUnder(directory: string, matching: RegExp): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && matching.test(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name))
    .sort();
}
const relative = (file: string): string => path.relative(repository, file).split(path.sep).join("/");
const specifiersOf = (file: string): string[] => ts.preProcessFile(readFileSync(file, "utf8"), true, true).importedFiles.map((use) => use.fileName);
const withoutComments = (code: string): string => code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/** What no module of the package may use: network, storage, a process, a file, an HTML string or runtime evaluation. */
const FORBIDDEN = /\bfetch\s*\(|\bWebSocket\b|\bXMLHttpRequest\b|\bEventSource\b|\bsendBeacon\b|\blocalStorage\b|\bsessionStorage\b|\bindexedDB\b|document\.cookie|\bchild_process\b|\binnerHTML\b|\bdangerouslySetInnerHTML\b|\beval\s*\(|new\s+Function\b/;
const namesSandbox = (text: string): boolean => /@rdd-toolkit\/sandbox|apps\/sandbox|["'`][^"'`\n]*\/sandbox(\/|["'`])/i.test(text);
/** The selectors a package stylesheet may not carry (AC-029). `base-palette.css` is the one exception, for `:root`. */
function forbiddenSelectors(css: string): string[] {
  const found: string[] = [];
  for (const match of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{/g)) {
    const prelude = (match[1] ?? "").split(";").at(-1)?.trim() ?? "";
    if (prelude.startsWith("@")) continue;
    for (const selector of prelude.split(",").map((part) => part.trim())) if (/^(html|body|:root|\*)(?![\w-])/.test(selector)) found.push(selector);
  }
  return found;
}

const sources = filesUnder(path.join(root, "src"), /\.tsx?$/);
const built = filesUnder(path.join(root, "dist"), /\.js$/);

describe("the manifest", () => {
  const manifest = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as Record<string, unknown> & { exports: Record<string, unknown> };

  it("is a private ESM package with React as its only peers and, as runtime dependencies, exactly Studio's versions of the PD-1 libraries", () => {
    expect(manifest).toMatchObject({ name: "@rdd-toolkit/presentation", private: true, type: "module", license: "MIT" });
    expect(manifest["peerDependencies"]).toEqual({ react: "^19.0.0", "react-dom": "^19.0.0" });
    // Story v3/005, Slices 14 and 15 (plan §11, PD-1): exact, and each the version Studio's page is built with, so that one copy resolves
    const studio = JSON.parse(readFileSync(path.join(repository, "apps", "studio", "package.json"), "utf8")) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
    const pinned = { ...studio.dependencies, ...studio.devDependencies };
    const declared = manifest["dependencies"] as Record<string, string>;
    for (const [name, version] of Object.entries(declared)) {
      expect(name, name).toMatch(/^(@codemirror\/|@lezer\/highlight$|micromark|mdast-util-from-markdown$|mdast-util-gfm-)/);
      expect(version, name).toMatch(/^\d+\.\d+\.\d+$/);
      expect(version, name).toBe(pinned[name]);
    }
  });

  it("exports the contract entries and the two internal ones, and nothing else", () => {
    // Story v3/005, Slice 6: `./foundation` added; Slice 7: `./snapshot`; Slice 8: the five component stubs (plan-contracts §2; assertion change register); Story v3.2/002: `./workbench`, internal
    expect(Object.keys(manifest.exports)).toEqual(["./appearance", "./appearance/base-palette.css", "./foundation", "./snapshot", "./world", "./windows", "./commands", "./preview", "./source", "./workbench"]);
  });
});

describe("isolation (FR-042)", () => {
  it("finds sources and built modules", () => {
    expect(sources.length).toBeGreaterThan(4);
    expect(built.length).toBeGreaterThan(10);
  });

  it("holds in every source and every built module, the compiled-in ones included", () => {
    for (const file of [...sources, ...built]) expect(withoutComments(readFileSync(file, "utf8")), relative(file)).not.toMatch(FORBIDDEN);
  });

  it.each(["fetch('/x')", "new WebSocket(u)", "localStorage.setItem(a, b)", "document.cookie", "eval (code)", "new Function(code)", "element.innerHTML = t", "navigator.sendBeacon(u)"])("would report %s", (sample) => {
    expect(sample).toMatch(FORBIDDEN);
  });
});

/** The one package the built output may name besides the PD-1 libraries: React, the package's peer, and only from the foundation and the component entries (Story v3/005; plan-contracts §2). */
const REACT = new Set(["react", "react/jsx-runtime", "react-dom"]);
const REACT_DIRECTORIES = ["foundation", "world", "windows", "commands", "preview", "source", "workbench"];
const LIBRARIES = Object.keys((JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as { dependencies?: Record<string, string> }).dependencies ?? {});
const isLibrary = (file: string, specifier: string): boolean => ["preview", "source", "highlighting"].some((directory) => file.startsWith(path.join(root, "dist", directory) + path.sep)) && LIBRARIES.some((name) => specifier === name || specifier.startsWith(`${name}/`));
const mayUseReact = (file: string): boolean => REACT_DIRECTORIES.some((directory) => file.startsWith(path.join(root, "dist", directory) + path.sep));

describe("the built output", () => {
  it("imports only its own files: no node: module, no package and no workspace specifier, in code or in declarations", () => {
    for (const file of filesUnder(path.join(root, "dist"), /\.(js|d\.ts)$/)) {
      for (const specifier of specifiersOf(file)) {
        // Story v3/005, Slice 6: React is the foundation's one bare import (assertion change register)
        if (REACT.has(specifier) && mayUseReact(file)) continue;
        // Story v3/005, Slices 14 and 15: the PD-1 libraries stay bare, in `./preview`, `./source` and the highlighting they share
        if (isLibrary(file, specifier)) continue;
        expect(specifier, `${relative(file)} imports ${specifier}`).toMatch(/^\.\.?\//);
        const target = path.resolve(path.dirname(file), specifier);
        expect(target.startsWith(path.join(root, "dist") + path.sep), `${relative(file)} imports ${specifier}`).toBe(true);
        expect(existsSync(file.endsWith(".d.ts") ? target.replace(/\.js$/, ".d.ts") : target), `${relative(file)} imports ${specifier}`).toBe(true);
      }
    }
  });

  it("would report a node: import in a planted module", () => {
    const directory = mkdtempSync(path.join(tmpdir(), "rdd-presentation-guard-"));
    try {
      writeFileSync(path.join(directory, "a.js"), 'import { readFileSync } from "node:fs";\nexport * from "@rdd-toolkit/core";\n');
      expect(specifiersOf(path.join(directory, "a.js"))).toEqual(["node:fs", "@rdd-toolkit/core"]);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("keeps ./appearance to its own folder: no other entry, no compiled-in module, no React (FR-028)", () => {
    const seen = new Set<string>();
    const queue = [path.join(root, "dist", "appearance", "index.js")];
    while (queue.length > 0) {
      const file = queue.shift() as string;
      if (seen.has(file)) continue;
      seen.add(file);
      for (const specifier of specifiersOf(file)) queue.push(path.resolve(path.dirname(file), specifier));
    }
    expect([...seen].map((file) => path.relative(path.join(root, "dist"), file).split(path.sep).join("/")).sort()).toEqual(["appearance/environment.js", "appearance/index.js", "appearance/palette.js", "appearance/reference-values.js"]);
  });

  it("keeps ./foundation to its own folder, the appearance rules it draws with and React: no other entry and no compiled-in module (Story v3/005, Slice 6)", () => {
    const seen = new Set<string>();
    const bare = new Set<string>();
    const queue = [path.join(root, "dist", "foundation", "index.js")];
    while (queue.length > 0) {
      const file = queue.shift() as string;
      if (seen.has(file)) continue;
      seen.add(file);
      for (const specifier of specifiersOf(file)) {
        if (specifier.endsWith(".css")) continue;
        if (!specifier.startsWith(".")) bare.add(specifier);
        else queue.push(path.resolve(path.dirname(file), specifier));
      }
    }
    const reached = [...seen].map((file) => path.relative(path.join(root, "dist"), file).split(path.sep).join("/"));
    expect(reached.filter((file) => !file.startsWith("foundation/")).sort()).toEqual(["appearance/environment.js", "appearance/palette.js"]);
    expect(reached.filter((file) => file.startsWith("foundation/")).length).toBe(92); // 86, the four drawings of Story v3.1/005, since Q-083 `superstoryRecords.js`, and since Story v3.2/002 the round keys, `chrome/cloud/keys.js` (assertion change)
    expect([...bare].sort()).toEqual(["react", "react-dom", "react/jsx-runtime"]);
    expect(existsSync(path.join(root, "dist", "foundation", "world.css"))).toBe(true);
  });

  it("holds no operational or Node-only module of the workspaces", () => {
    const names = built.map((file) => path.relative(path.join(root, "dist"), file).split(path.sep).join("/"));
    for (const absent of ["internal/agents/detection.js", "internal/agents/process.js", "internal/agents/session.js", "internal/agents/claude-code.js", "internal/agents/codex.js", "internal/core/records/project.js", "internal/methodology/location.js", "internal/methodology/checksum.js"]) expect(names).not.toContain(absent);
  });
});

describe("styles (FR-032)", () => {
  // Story v3/005, Slice 6: a bundler drops a stylesheet that a module imports when it may drop that module, as it does with a barrel declared free of side effects.
  // Every built module that imports a stylesheet is therefore declared to have side effects (found when Studio's built stylesheet lost the foundation's rules).
  const declaredEffects = (JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")) as { sideEffects: string[] }).sideEffects;
  const importsStylesheet = (file: string): boolean => specifiersOf(file).some((specifier) => specifier.endsWith(".css"));
  const undeclared = (files: readonly string[], effects: readonly string[]): string[] => files.filter((file) => importsStylesheet(file) && !effects.includes(`./${path.relative(root, file).split(path.sep).join("/")}`)).map(relative);

  it("declares every built module that imports a stylesheet as having side effects, so no bundler drops the stylesheet", () => {
    // Story v3/005, Slice 9 (F8-1): the stylesheet moved from the foundation's entry module to its browser module (assertion change register).
    expect(built.filter(importsStylesheet).map(relative).sort()).toEqual(["packages/presentation/dist/commands/browser.js", "packages/presentation/dist/foundation/browser.js", "packages/presentation/dist/preview/browser.js", "packages/presentation/dist/source/browser.js", "packages/presentation/dist/windows/browser.js", "packages/presentation/dist/world/browser.js"]);
    expect(undeclared(built, declaredEffects)).toEqual([]);
    expect(declaredEffects).toContain("**/*.css");
  });

  it("would report a module that imports a stylesheet and is not declared", () => {
    expect(undeclared(built, ["**/*.css"]).sort()).toEqual(["packages/presentation/dist/commands/browser.js", "packages/presentation/dist/foundation/browser.js", "packages/presentation/dist/preview/browser.js", "packages/presentation/dist/source/browser.js", "packages/presentation/dist/windows/browser.js", "packages/presentation/dist/world/browser.js"]);
  });

  it("no stylesheet but base-palette.css has an html, body, :root or universal selector", () => {
    const sheets = [...filesUnder(path.join(root, "src"), /\.css$/), ...filesUnder(path.join(root, "dist"), /\.css$/)];
    expect(sheets.map((file) => path.basename(file))).toContain("base-palette.css");
    for (const file of sheets.filter((candidate) => path.basename(candidate) !== "base-palette.css")) expect(forbiddenSelectors(readFileSync(file, "utf8")), relative(file)).toEqual([]);
  });

  it.each([
    ["body { margin: 0 }", ["body"]],
    ["html, .rdd-region { color: red }", ["html"]],
    [":root { --x: 1 }", [":root"]],
    ["@media (prefers-reduced-motion: reduce) { * { animation: none } }", ["*"]],
    [".rdd-region * { color: red } .preview.preview a { color: blue }", []],
  ])("reads %s", (css, expected) => {
    expect(forbiddenSelectors(css)).toEqual(expected);
  });
});

describe("boundaries with the rest of the repository", () => {
  it("names no Sandbox path (FR-006)", () => {
    for (const file of [...sources, ...filesUnder(path.join(root, "scripts"), /\.(mjs|json)$/), path.join(root, "package.json")]) expect(namesSandbox(readFileSync(file, "utf8")), relative(file)).toBe(false);
    expect(namesSandbox('import x from "../../apps/sandbox/src/world.js"')).toBe(true);
  });

  const workspaceImportsOf = (file: string): string[] => specifiersOf(file).filter((specifier) => specifier.startsWith("@rdd-toolkit/"));
  const isPresentation = (specifier: string): boolean => /^@rdd-toolkit\/presentation\//.test(specifier);

  it("is the only workspace that Studio's page imports (plan-contracts §7)", () => {
    const page = filesUnder(path.join(repository, "apps", "studio", "src", "page"), /\.tsx?$/);
    // Story v3/005, Slices 10 to 15: the page loses the files of each entry as it moves; the floor only shows that the scan finds the page. Slice 6: the foundation's 80 files left the page, which keeps 70; the foundation's own imports are held by its guard (assertion change register)
    expect(page.length).toBeGreaterThan(30);
    const used = new Set<string>();
    for (const file of page) {
      for (const specifier of workspaceImportsOf(file)) {
        expect(isPresentation(specifier), `${relative(file)} imports ${specifier}`).toBe(true);
        used.add(specifier);
      }
    }
    // Story v3/005, Slice 6: the page draws through `./foundation`; Slice 7: from a snapshot, through `./snapshot` (assertion change register)
    expect([...used].sort()).toEqual(["@rdd-toolkit/presentation/appearance", "@rdd-toolkit/presentation/commands", "@rdd-toolkit/presentation/foundation", "@rdd-toolkit/presentation/preview", "@rdd-toolkit/presentation/snapshot", "@rdd-toolkit/presentation/source", "@rdd-toolkit/presentation/windows", "@rdd-toolkit/presentation/workbench", "@rdd-toolkit/presentation/world"]);
    expect(isPresentation("@rdd-toolkit/core")).toBe(false);
  });

  it("is imported by nothing that runs in Node in the product: Studio's server and shared modules, the CLI and the shipped packages (FR-001)", () => {
    const shipped = [
      ...filesUnder(path.join(repository, "apps", "studio", "src", "server"), /\.ts$/),
      ...filesUnder(path.join(repository, "apps", "studio", "src", "shared"), /\.ts$/),
      ...filesUnder(path.join(repository, "apps", "cli", "src"), /\.ts$/),
      ...["core", "methodology", "agents", "schemas"].flatMap((name) => filesUnder(path.join(repository, "packages", name, "src"), /\.ts$/)),
    ];
    for (const file of shipped) expect(workspaceImportsOf(file).filter((specifier) => specifier.startsWith("@rdd-toolkit/presentation")), relative(file)).toEqual([]);
  });

  it("is a development dependency wherever it is a dependency at all", () => {
    for (const workspace of ["apps/studio", "apps/sandbox", "apps/cli"]) {
      const manifest = JSON.parse(readFileSync(path.join(repository, workspace, "package.json"), "utf8")) as { dependencies?: Record<string, string> };
      expect(manifest.dependencies?.["@rdd-toolkit/presentation"], workspace).toBeUndefined();
    }
  });
});

// Landing Q-010 and Q-012: every text the world draws names the surface it lies on, where a reader of the page looks for it (`onPlate`: the plate's colour as the text's CSS background, the text's own
// colour as its CSS `color`). SVG paints no CSS background, so a text that does not say it is, to a consumer's contrast scan, text on the sky. The browser suite reads the drawn world for the
// truth of each declaration; this guard is what keeps a new `<text>` from being added without one.
/** The SVG `<text>` elements of a module whose `style` does not call `onPlate`. */
function textsWithoutSurface(file: string, code: string): string[] {
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const missing: string[] = [];
  const visit = (node: ts.Node): void => {
    const opening = ts.isJsxElement(node) ? node.openingElement : ts.isJsxSelfClosingElement(node) ? node : undefined;
    if (opening !== undefined && opening.tagName.getText(source) === "text") {
      const style = opening.attributes.properties.find((attribute) => ts.isJsxAttribute(attribute) && attribute.name.getText(source) === "style");
      if (style === undefined || !style.getText(source).includes("onPlate(")) missing.push(`${file}:${String(source.getLineAndCharacterOfPosition(opening.getStart(source)).line + 1)}`);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return missing;
}

describe("every SVG text names its surface", () => {
  it("is so in each module of the package", () => {
    const missing = sources.filter((file) => file.endsWith(".tsx")).flatMap((file) => textsWithoutSurface(relative(file), readFileSync(file, "utf8")));
    expect(missing).toEqual([]);
  });

  it("finds a planted text without one, and passes one with it", () => {
    const bare = `export const a = <svg><text x="0" style={{ fill: ink }}>words</text></svg>;`;
    const named = `export const a = <svg><text x="0" style={{ fill: ink, ...onPlate(plate, ink) }}>words</text></svg>;`;
    expect(textsWithoutSurface("planted.tsx", bare)).toEqual(["planted.tsx:1"]);
    expect(textsWithoutSurface("planted.tsx", `export const a = <svg><text x="0" fill="red">words</text></svg>;`)).toEqual(["planted.tsx:1"]);
    expect(textsWithoutSurface("planted.tsx", named)).toEqual([]);
  });
});

/* global console, process */
// Builds `@rdd-toolkit/presentation` into `dist/`.
//
// The package's own sources compile to `dist/`. The browser-safe modules of Core, the methodology package, the schemas and the agents
// package compile from their one source into `dist/internal/<package>/`, with every workspace specifier rewritten to a relative path.
// `browser-specifiers.json`, beside this script, is the ONE table that says what a workspace specifier means in a browser build; the
// purity guard in Core's tests reads the same file.
//
// Only what an entry reaches is written: JavaScript by the imports the emitted code keeps, declarations by the imports the emitted
// declarations keep. A stylesheet a module imports is copied beside it. React, the package's peer, stays a bare specifier. Anything else a
// kept module asks for (a `node:` module, another package) fails the build.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import ts from "typescript";

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repository = path.resolve(packageRoot, "..", "..");
const packages = path.join(repository, "packages");
const dist = path.join(packageRoot, "dist");

/**
 * The modules the package's exports name, relative to `src/`, without extension, read from `package.json`, the one list of entries (Story v3/005,
 * Slice 9). `ENTRIES` are the JavaScript targets of every condition; `TYPED` are the `types` targets, whose declarations are written. An entry that
 * ships a stylesheet has two JavaScript targets: the `node` module, which imports none, and the `default` browser module, which imports the
 * stylesheet and re-exports the `node` module; both answer to the one `types` declaration (F8-1).
 */
const exportTargets = Object.values(JSON.parse(readFileSync(path.join(packageRoot, "package.json"), "utf8")).exports).flatMap((target) =>
  typeof target === "string" ? [["default", target]] : Object.entries(target),
);
const moduleOf = (file, extension) => {
  if (!file.startsWith("./dist/") || !file.endsWith(extension)) throw new Error(`package.json exports ${file}, which is not a ${extension} file in ./dist/`);
  return file.slice("./dist/".length, -extension.length);
};
const ENTRIES = [...new Set(exportTargets.filter(([condition, file]) => condition !== "types" && file.endsWith(".js")).map(([, file]) => moduleOf(file, ".js")))];
const TYPED = [...new Set(exportTargets.filter(([condition]) => condition === "types").map(([, file]) => moduleOf(file, ".d.ts")))];

/** The bare specifiers the built output may keep: React, the package's peer dependency (Story v3/005, plan-contracts §2). */
const PEERS = new Set(["react", "react/jsx-runtime", "react-dom"]);
/** The runtime dependencies of PD-1: kept bare, and only in the modules of `./preview` and `./source` and the highlighting they share. */
const LIBRARIES = new Set(Object.keys(JSON.parse(readFileSync(path.join(packageRoot, "package.json"), "utf8")).dependencies ?? {}));
const LIBRARY_DIRECTORIES = ["preview", "source", "highlighting"].map((directory) => path.join(packageRoot, "src", directory) + path.sep);
const isLibrary = (source, specifier) => LIBRARY_DIRECTORIES.some((directory) => source.startsWith(directory)) && [...LIBRARIES].some((name) => specifier === name || specifier.startsWith(`${name}/`));

const table = Object.fromEntries(
  Object.entries(JSON.parse(readFileSync(path.join(packageRoot, "scripts", "browser-specifiers.json"), "utf8"))).map(([specifier, file]) => [specifier, path.join(repository, file)]),
);

const staging = path.join(packageRoot, ".emit");
const program = ts.createProgram({
  rootNames: ENTRIES.map((entry) => path.join(packageRoot, "src", `${entry}.ts`)),
  options: {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    lib: ["lib.es2023.d.ts", "lib.dom.d.ts", "lib.dom.iterable.d.ts"],
    jsx: ts.JsxEmit.ReactJSX,
    noUncheckedSideEffectImports: false,
    types: ["node"],
    strict: true,
    noUncheckedIndexedAccess: true,
    verbatimModuleSyntax: true,
    isolatedModules: true,
    skipLibCheck: true,
    declaration: true,
    removeComments: true,
    noEmitOnError: true,
    rootDir: packages,
    outDir: staging,
    paths: Object.fromEntries(Object.entries(table).map(([specifier, file]) => [specifier, [file]])),
  },
});

const emitted = new Map();
const result = program.emit(undefined, (file, text) => void emitted.set(path.normalize(file), text));
const diagnostics = [...ts.getPreEmitDiagnostics(program), ...result.diagnostics];
if (diagnostics.length > 0 || result.emitSkipped) {
  console.error(ts.formatDiagnostics(diagnostics, { getCurrentDirectory: () => repository, getCanonicalFileName: (name) => name, getNewLine: () => "\n" }));
  process.exit(1);
}

/** Where a source module's output goes in `dist/`, without extension. */
function destinationOf(sourceFile) {
  const relative = path.relative(packages, sourceFile).replace(/\.tsx?$/, "");
  const [workspace, src, ...rest] = relative.split(path.sep);
  if (src !== "src") throw new Error(`${sourceFile} is not a source module of a package`);
  return workspace === "presentation" ? path.join(dist, ...rest) : path.join(dist, "internal", workspace, ...rest);
}

function sourceOfRelative(from, specifier) {
  const base = path.resolve(path.dirname(from), specifier).replace(/\.js$/, "");
  for (const extension of [".ts", ".tsx"]) if (program.getSourceFile(base + extension) !== undefined) return base + extension;
  throw new Error(`${path.relative(repository, from)}: ${specifier} does not resolve to a compiled source`);
}

/** Writes the outputs of one kind (`.js` or `.d.ts`) that the entries reach, with their specifiers rewritten. */
function writeClosure(extension, entries) {
  const seen = new Set();
  const queue = entries.map((entry) => path.join(packageRoot, "src", `${entry}.ts`));
  const sheets = [];
  while (queue.length > 0) {
    const source = queue.shift();
    if (seen.has(source)) continue;
    seen.add(source);
    const output = path.join(staging, path.relative(packages, source)).replace(/\.tsx?$/, extension);
    let text = emitted.get(output);
    if (text === undefined) throw new Error(`no ${extension} was emitted for ${path.relative(repository, source)}`);
    const destination = destinationOf(source);
    const imports = ts.preProcessFile(text, true, true).importedFiles;
    for (const use of [...imports].sort((a, b) => b.pos - a.pos)) {
      const specifier = use.fileName;
      if (PEERS.has(specifier) || isLibrary(source, specifier)) continue;
      if (specifier.endsWith(".css")) {
        // beside the module, or the foundation's one stylesheet, which every component entry that draws with the foundation delivers
        if (!specifier.startsWith("./") && specifier !== "../foundation/world.css" && specifier !== "../highlighting/tokens.css") throw new Error(`${path.relative(repository, source)} imports the stylesheet ${specifier}, which is neither beside it nor the foundation's`);
        sheets.push([path.resolve(path.dirname(source), specifier), path.resolve(path.dirname(destination), specifier)]);
        continue;
      }
      let target;
      if (specifier.startsWith(".")) target = sourceOfRelative(source, specifier);
      else if (table[specifier] !== undefined) target = table[specifier];
      else throw new Error(`${path.relative(repository, source)} (${extension}) imports ${JSON.stringify(specifier)}, which is neither relative nor in browser-specifiers.json`);
      queue.push(target);
      let relative = path.relative(path.dirname(destination), destinationOf(target)).split(path.sep).join("/");
      if (!relative.startsWith(".")) relative = `./${relative}`;
      const at = text.indexOf(specifier, use.pos);
      text = `${text.slice(0, at)}${relative}.js${text.slice(at + specifier.length)}`;
    }
    mkdirSync(path.dirname(destination), { recursive: true });
    writeFileSync(destination + extension, text);
  }
  for (const [from, to] of sheets) {
    if (!existsSync(from)) throw new Error(`${path.relative(repository, from)} is imported but does not exist`);
    copyFileSync(from, to);
  }
}

rmSync(dist, { recursive: true, force: true });
writeClosure(".js", ENTRIES);
writeClosure(".d.ts", TYPED);

// `base-palette.css` is written from the compiled `basePalette`, so the stylesheet and the object cannot differ.
const { basePalette } = await import(pathToFileURL(path.join(dist, "appearance", "palette.js")).href);
const declarations = Object.entries(basePalette).map(([name, value]) => `  --rdd-${name}: ${value};`);
writeFileSync(path.join(dist, "appearance", "base-palette.css"), `:root {\n${declarations.join("\n")}\n}\n`);

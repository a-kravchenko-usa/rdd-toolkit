// The fresh checks of a presentation package (Story v3/005, Slice 8, plan §3.2): what is required of the built files themselves and of
// what they do, before anything is packed. The static checks read files; the runtime checks import the package in a process of its own.
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, symlinkSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { BuildRefusal } from "../build.js";

export const MARKER = "rdd-toolkit-presentation-marker";

// ---- the contract document's table ---------------------------------------------------------------------------------------------------

export interface ContractRow {
  contract: string;
  major: number;
  entry: string;
  provided: boolean;
}

const ROW = /^\| `([a-z]+)` ([1-9][0-9]*) \| `(\.\/[A-Za-z0-9./-]+)` \| (Provided|Not yet provided) \|$/;

/** The rows of the contract table of `CONTRACTS.md`: each contract entry, its contract and major, and whether it is provided. */
export function contractTable(markdown: string): ContractRow[] {
  const rows: ContractRow[] = [];
  for (const line of markdown.split("\n")) {
    const match = ROW.exec(line);
    if (match) rows.push({ contract: match[1]!, major: Number(match[2]), entry: match[3]!, provided: match[4] === "Provided" });
  }
  if (rows.length === 0) throw new BuildRefusal(["CONTRACTS.md has no contract table: no row `| `<contract>` <major> | `./<entry>` | Provided |`"]);
  return rows;
}

/** The contract majors the table states, one per contract, in the table's order. */
export function contractsOf(rows: readonly ContractRow[]): Record<string, number> {
  const majors: Record<string, number> = {};
  for (const row of rows) {
    if (majors[row.contract] !== undefined && majors[row.contract] !== row.major) throw new BuildRefusal([`CONTRACTS.md gives the contract ${row.contract} two majors: ${majors[row.contract]} and ${row.major}`]);
    majors[row.contract] = row.major;
  }
  return majors;
}

// ---- static checks: closures, stubs, marker, identifiers, stylesheets ----------------------------------------------------------------

const REACT = ["react", "react/jsx-runtime", "react-dom"];
const MARKDOWN = /^(micromark|mdast-util-from-markdown|mdast-util-gfm-|micromark-extension-gfm-)/;
const EDITOR = /^@codemirror\/|^@lezer\/highlight$/;

interface Allowance {
  /** The files of `dist/` the entry may reach. */
  files: RegExp;
  /** The bare specifiers it may keep. */
  bare: (specifier: string) => boolean;
  /** A component entry renders the marker once it is provided. */
  component: boolean;
  /** Only `./preview` and `./source` may carry Markdown, CodeMirror or Lezer code. */
  documents: boolean;
}

const none = (): boolean => false;
const react = (specifier: string): boolean => REACT.includes(specifier);

/** What each entry may reach (plan-contracts §2; the foundation's two appearance modules are Slice 6's recorded D6-1). An entry that is not here may not be exported. */
const ENTRIES: Record<string, Allowance> = {
  "./appearance": { files: /^dist\/appearance\//, bare: none, component: false, documents: false },
  "./snapshot": { files: /^dist\/(snapshot|internal\/(core|methodology|schemas))\//, bare: none, component: false, documents: false },
  "./foundation": { files: /^dist\/(foundation\/|appearance\/(environment|palette)\.js$)/, bare: react, component: false, documents: false },
  "./world": { files: /^dist\/((world|foundation|appearance)\/|snapshot\/validate\.js$|internal\/core\/shared\/targets\.js$)/, bare: react, component: true, documents: false },
  "./windows": { files: /^dist\/(windows|foundation|appearance)\//, bare: react, component: true, documents: false },
  "./commands": { files: /^dist\/((commands|foundation|appearance|internal\/agents)\/|windows\/marker\.js$|internal\/core\/shared\/targets\.js$)/, bare: react, component: true, documents: false },
  "./preview": { files: /^dist\/((preview|highlighting)\/|windows\/marker\.js$)/, bare: (s) => react(s) || MARKDOWN.test(s) || EDITOR.test(s), component: true, documents: true },
  "./source": { files: /^dist\/((source|highlighting)\/|windows\/marker\.js$|internal\/core\/shared\/languages\.js$)/, bare: (s) => react(s) || EDITOR.test(s), component: true, documents: true },
  "./workbench": { files: /^dist\/((workbench|world|windows|commands|foundation|appearance|internal\/agents)\/|snapshot\/validate\.js$|internal\/core\/shared\/targets\.js$)/, bare: react, component: false, documents: false },
  "./internal/shared": { files: /^dist\/internal\//, bare: none, component: false, documents: false },
};

// Infrastructure that no entry's code may name (FR-044). Some are assembled from parts, because this tool's own guard reads its sources
// for the names of network interfaces.
const join = (...parts: string[]): string => parts.join("");
const INFRASTRUCTURE = ["node-pty", "xterm", join("Web", "Socket"), join("Event", "Source"), "sendBeacon", "localStorage", "sessionStorage", "indexedDB"];
const DOCUMENT_LIBRARIES = ["@codemirror", "@lezer", "micromark", "mdast-util"];

/** The selectors of `css` that reach outside the package's own elements (FR-032). */
export function forbiddenSelectors(css: string): string[] {
  const found: string[] = [];
  for (const match of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{/g)) {
    const prelude = (match[1] ?? "").split(";").at(-1)?.trim() ?? "";
    if (prelude.startsWith("@")) continue;
    for (const selector of prelude.split(",").map((part) => part.trim())) if (/^(html|body|:root|\*)(?![\w-])/.test(selector)) found.push(selector);
  }
  return found;
}

function closureOf(start: string, files: ReadonlyMap<string, Buffer>, problems: string[]): { modules: string[]; bare: string[] } {
  const modules = new Set<string>();
  const bare = new Set<string>();
  const queue = [start];
  while (queue.length > 0) {
    const file = queue.shift()!;
    if (modules.has(file)) continue;
    modules.add(file);
    for (const { fileName } of ts.preProcessFile(files.get(file)!.toString("utf8"), true, true).importedFiles) {
      if (!fileName.startsWith(".")) {
        bare.add(fileName);
        continue;
      }
      const target = path.posix.normalize(path.posix.join(path.posix.dirname(file), fileName));
      if (!files.has(target)) problems.push(`closure: package/${file} imports ${fileName}, which the package does not hold`);
      else if (target.endsWith(".js")) queue.push(target);
    }
  }
  return { modules: [...modules].sort(), bare: [...bare].sort() };
}

// ---- Node and browsers (Story v3/005, Slice 9, F8-1) --------------------------------------------------------------------------------------

/** The stylesheets a built module imports directly. */
function stylesheetsOf(file: string, files: ReadonlyMap<string, Buffer>): string[] {
  return ts
    .preProcessFile(files.get(file)!.toString("utf8"), true, true)
    .importedFiles.map((use) => use.fileName)
    .filter((specifier) => specifier.endsWith(".css"));
}

/** Why a browser module is not of the one form: its stylesheet imports, then `export * from` its entry's `node` module, and nothing else. */
export function browserFormProblems(code: string, nodeModule: string): string[] {
  const statements = code
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .map((line) => line.replace(/\/\/.*$/, "").trim())
    .filter(Boolean);
  const problems: string[] = [];
  if (statements.at(-1) !== `export * from "${nodeModule}";`) problems.push(`does not end with export * from "${nodeModule}"`);
  for (const statement of statements.slice(0, -1)) if (!/^import "(?:\.\/[A-Za-z0-9._-]+|\.\.\/foundation\/world|\.\.\/highlighting\/tokens)\.css";$/.test(statement)) problems.push(`holds ${JSON.stringify(statement)}, which is neither a stylesheet import nor the re-export`);
  if (statements.length < 2) problems.push("imports no stylesheet");
  return problems;
}

/**
 * The rule of an entry's conditions: what Node resolves (`node`, or the only target) reaches no stylesheet, so that the entry imports in plain Node;
 * an entry with a `node` condition has exactly `types`, `node` and `default`, and its `default` is a browser module of the one form beside it.
 */
function conditionProblems(entry: string, target: string | { types?: string; node?: string; default: string }, files: ReadonlyMap<string, Buffer>): string[] {
  const problems: string[] = [];
  const nodeTarget = (typeof target === "string" ? target : (target.node ?? target.default)).replace(/^\.\//, "");
  if (!files.has(nodeTarget)) return [`exports: ${entry} names ${nodeTarget}, which the package does not hold`];
  const reached = closureOf(nodeTarget, files, []).modules.filter((module) => stylesheetsOf(module, files).length > 0);
  if (reached.length > 0) problems.push(`node: ${entry} resolves in Node to package/${nodeTarget}, which reaches the stylesheet import of ${reached.map((module) => `package/${module}`).join(", ")}`);
  if (typeof target !== "string" && target.node !== undefined) {
    if (JSON.stringify(Object.keys(target)) !== JSON.stringify(["types", "node", "default"])) problems.push(`node: ${entry} has the conditions ${Object.keys(target).join(", ")}, not types, node and default`);
    const browser = target.default.replace(/^\.\//, "");
    if (path.posix.dirname(browser) !== path.posix.dirname(nodeTarget)) problems.push(`node: ${entry}'s browser module is not beside its node module`);
    else if (files.has(browser)) for (const problem of browserFormProblems(files.get(browser)!.toString("utf8"), `./${path.posix.basename(nodeTarget)}`)) problems.push(`node: package/${browser} ${problem}`);
  }
  return problems;
}

/** Every problem of the built files of a presentation package, by their path inside the package. */
export function staticProblems(files: ReadonlyMap<string, Buffer>): string[] {
  const problems: string[] = [];
  const manifest = JSON.parse(files.get("package.json")!.toString("utf8")) as { exports: Record<string, string | { types?: string; node?: string; default: string }>; sideEffects?: unknown };
  let rows: ContractRow[];
  try {
    rows = contractTable(files.get("CONTRACTS.md")!.toString("utf8"));
  } catch (error) {
    return error instanceof BuildRefusal ? error.problems : [String(error)];
  }
  const rowOf = new Map(rows.map((row) => [row.entry, row]));
  for (const row of rows) if (manifest.exports[row.entry] === undefined) problems.push(`contracts: CONTRACTS.md lists ${row.entry}, which the package does not export`);

  for (const [entry, target] of Object.entries(manifest.exports)) {
    const file = (typeof target === "string" ? target : target.default).replace(/^\.\//, "");
    if (!files.has(file)) {
      problems.push(`exports: ${entry} names ${file}, which the package does not hold`);
      continue;
    }
    if (typeof target !== "string" && target.types !== undefined && !files.has(target.types.replace(/^\.\//, ""))) problems.push(`exports: ${entry} names the declarations ${target.types}, which the package does not hold`);
    if (!file.endsWith(".js")) continue;
    problems.push(...conditionProblems(entry, target, files));
    const allowance = ENTRIES[entry];
    if (allowance === undefined) {
      problems.push(`closure: ${entry} is not an entry whose imports are defined`);
      continue;
    }
    const closure = closureOf(file, files, problems);
    for (const module of closure.modules) if (!allowance.files.test(module)) problems.push(`closure: ${entry} reaches package/${module}, which is outside what it may import`);
    for (const specifier of closure.bare) if (!allowance.bare(specifier)) problems.push(`closure: ${entry} imports ${JSON.stringify(specifier)}, which is outside what it may import`);
    const forbidden = allowance.documents ? INFRASTRUCTURE : [...INFRASTRUCTURE, ...DOCUMENT_LIBRARIES];
    for (const module of closure.modules) {
      const code = files.get(module)!.toString("utf8");
      for (const identifier of forbidden) if (code.includes(identifier)) problems.push(`identifiers: package/${module}, which ${entry} loads, names ${identifier}`);
    }
    if (allowance.component) {
      const row = rowOf.get(entry);
      // Whether the entry is a stub is asked of its implementation: the `node` module where there is one, because the browser module only re-exports it.
      const implementation = (typeof target === "string" ? target : (target.node ?? target.default)).replace(/^\.\//, "");
      const stub = files.get(implementation)?.toString("utf8").trim() === "export {};";
      if (row === undefined) problems.push(`contracts: ${entry} is exported and CONTRACTS.md has no row for it`);
      else if (stub && row.provided) problems.push(`contracts: ${entry} is a stub that exports nothing, and CONTRACTS.md marks it Provided`);
      else if (!stub && !row.provided) problems.push(`contracts: ${entry} has content, and CONTRACTS.md marks it Not yet provided`);
      else if (!stub && !closure.modules.some((module) => files.get(module)!.toString("utf8").includes(MARKER))) problems.push(`marker: ${entry} does not carry ${MARKER}`);
    }
  }

  const effects = Array.isArray(manifest.sideEffects) ? (manifest.sideEffects as unknown[]) : [];
  for (const file of files.keys()) {
    if (file.endsWith(".js") && stylesheetsOf(file, files).length > 0 && !effects.includes(`./${file}`)) problems.push(`styles: package/${file} imports a stylesheet and package.json does not declare it in sideEffects`);
  }
  for (const [file, bytes] of files) {
    if (!file.endsWith(".css") || path.posix.basename(file) === "base-palette.css") continue;
    for (const selector of forbiddenSelectors(bytes.toString("utf8"))) problems.push(`styles: package/${file} has the selector ${selector}`);
  }
  return problems;
}

// ---- runtime checks, in a process of their own ---------------------------------------------------------------------------------------

// The package is imported as a consumer's server imports it: by its name, from a directory whose node_modules holds it, with Node's own
// resolution and no loader, hook or stylesheet handling (Story v3/005, Slice 9, F8-1; Slice 8 answered stylesheets as empty modules here).
const RUNNER = `
import { readFileSync, realpathSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
const [directory, fixtures] = process.argv.slice(1);
const problems = [];
if (typeof document !== "undefined" || typeof window !== "undefined") problems.push("runtime: the checking process has a DOM");
const manifest = JSON.parse(readFileSync(path.join(directory, "package.json"), "utf8"));
const modules = {};
if (process.env.NODE_OPTIONS) problems.push("runtime: the checking process runs with NODE_OPTIONS " + process.env.NODE_OPTIONS);
for (const [entry, target] of Object.entries(manifest.exports)) {
  const file = typeof target === "string" ? target : (target.node ?? target.default);
  if (!file.endsWith(".js")) continue;
  const specifier = manifest.name + entry.slice(1);
  try {
    const resolved = realpathSync(fileURLToPath(import.meta.resolve(specifier)));
    if (resolved !== realpathSync(path.resolve(directory, file))) problems.push("runtime: Node resolves " + specifier + " to " + path.relative(realpathSync(directory), resolved) + ", not " + file);
    modules[entry] = await import(specifier);
  } catch (error) {
    problems.push("runtime: " + entry + " does not import in Node with no DOM: " + error.message);
  }
}
const appearance = modules["./appearance"];
if (appearance) {
  const source = appearance.environmentAt.toString();
  const bytes = Buffer.byteLength(source);
  if (bytes > 2048) problems.push("runtime: environmentAt.toString() is " + bytes + " bytes; the limit is 2048");
  let alone;
  try {
    alone = (0, eval)("(" + source + ")");
  } catch (error) {
    problems.push("runtime: environmentAt does not compile from its own source text: " + error.message);
  }
  if (appearance.referenceValues.length === 0) problems.push("runtime: referenceValues is empty");
  const said = (e) => JSON.stringify([e.seasonFrom, e.seasonTo, e.seasonProgress, e.daylight, e.twilight, e.ui]);
  let disagreement = false, dependence = false;
  for (const value of appearance.referenceValues) {
    process.env.TZ = value.timeZone;
    const now = new Date(value.instant);
    if (!disagreement && said(appearance.environmentAt(now)) !== said(value.environment)) {
      disagreement = true;
      problems.push("runtime: referenceValues and environmentAt disagree at " + value.instant + " in " + value.timeZone);
    }
    if (alone && !dependence) {
      try {
        if (said(alone(now)) !== said(appearance.environmentAt(now))) throw new Error("another answer at " + value.instant);
      } catch (error) {
        dependence = true;
        problems.push("runtime: environmentAt is not self-contained: " + error.message);
      }
    }
  }
}
const snapshot = modules["./snapshot"];
if (snapshot) {
  let refused = [];
  try {
    ({ refused } = await import(pathToFileURL(fixtures).href));
  } catch (error) {
    problems.push("runtime: the snapshot fixtures could not be loaded: " + error.message);
  }
  const rules = snapshot.SNAPSHOT_RULES.map((rule) => rule.id);
  if (rules.length === 0) problems.push("runtime: SNAPSHOT_RULES is empty");
  for (const rule of rules) {
    const own = refused.filter(([id]) => id === rule);
    if (own.length === 0) problems.push("runtime: no refusing fixture for the snapshot rule " + rule);
    for (const [, , fixture] of own) {
      const found = snapshot.validateSnapshot(fixture()).map((problem) => problem.rule);
      if (JSON.stringify(found) !== JSON.stringify([rule])) problems.push("runtime: validateSnapshot answers " + JSON.stringify(found) + " for the fixture of " + rule);
    }
  }
}
process.stdout.write(JSON.stringify(problems));
`;

/**
 * Imports the package in `packageDirectory` in a new process and asks it what the contracts promise. `fixtures` is the module of refused snapshots.
 * The process runs in a consumer directory beside the package, whose `node_modules` links the package under its name, with no `NODE_OPTIONS`.
 */
export function runtimeProblems(packageDirectory: string, fixtures: string): string[] {
  const consumer = path.join(path.dirname(packageDirectory), "node-consumer");
  rmSync(consumer, { recursive: true, force: true });
  mkdirSync(path.join(consumer, "node_modules", "@rdd-toolkit"), { recursive: true });
  symlinkSync(packageDirectory, path.join(consumer, "node_modules", "@rdd-toolkit", "presentation"));
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => name !== "NODE_OPTIONS"));
  const result = spawnSync(process.execPath, ["--input-type=module", "-e", RUNNER, packageDirectory, fixtures], { cwd: consumer, env, encoding: "utf8" });
  rmSync(consumer, { recursive: true, force: true });
  if (result.status !== 0) return [`runtime: the fresh package's checks could not run: ${result.stderr.trim()}`];
  return JSON.parse(result.stdout) as string[];
}

import path from "node:path";
import type { Descriptor, Inventory, InventoryEntry } from "./contract.js";
import { inventoryEntries } from "./contract.js";
import { sortFindings } from "./finding.js";
import type { Finding } from "./finding.js";
import { isNodeBuiltin, scanSpecifiers } from "./specifiers.js";

export type ModuleClass = "runtime" | "verification-admitted" | "type-only-omitted" | "unnecessary" | "undeclared";

export interface ClosureReport {
  readonly findings: Finding[];
  readonly runtime: string[];
  /** Modules reachable only from a verification root (including the roots themselves), each listed. */
  readonly verificationAdmitted: string[];
  readonly typeOnlyOmitted: string[];
  readonly classes: ReadonlyMap<string, ModuleClass>;
}

export interface ClosureInput {
  /** Every candidate module: package-relative path to its text. */
  readonly modules: ReadonlyMap<string, string>;
  readonly inventory: Inventory;
  readonly descriptor: Descriptor;
  /**
   * `assembly`: the type-only modules listed in the descriptor are present and are classified.
   * `archive`: they must be absent.
   */
  readonly phase: "assembly" | "archive";
}

const TYPE_ONLY_TEXT = "export {};\n";

/**
 * True for a path that is a module of the distribution: JavaScript under `bin/`, `dist/` or `lib/<component>/dist/`.
 * The built page's script (`lib/<component>/dist/page/`) runs in a browser, not in the module graph, and vendored
 * third-party code (`lib/<name>/`, outside any `dist/`) is an opaque component the graph only points at.
 */
export function isModulePath(relative: string): boolean {
  if (!relative.endsWith(".js")) return false;
  if (/^lib\/[^/]+\/dist\/page\//.test(relative)) return false;
  return relative.startsWith("bin/") || relative.startsWith("dist/") || /^lib\/[^/]+\/dist\//.test(relative);
}

interface Graph {
  readonly edges: Map<string, string[]>;
  readonly findings: Finding[];
}

function buildGraph(modules: ReadonlyMap<string, string>, opaque: ReadonlySet<string>): Graph {
  const edges = new Map<string, string[]>();
  const findings: Finding[] = [];
  for (const [file, text] of modules) {
    const scan = scanSpecifiers(file, text);
    for (const problem of scan.problems) findings.push({ code: problem.code, path: file, message: problem.message });
    const targets: string[] = [];
    for (const use of scan.uses) {
      if (isNodeBuiltin(use.specifier)) continue;
      if (!use.specifier.startsWith(".")) {
        findings.push({ code: "bare-specifier", path: file, message: `${JSON.stringify(use.specifier)} is not a relative path or a Node built-in` });
        continue;
      }
      const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), use.specifier));
      // Vendored third-party code is verified as a whole (digest-pinned files); the graph only checks that a declared entry is what is imported.
      if (opaque.has(resolved)) continue;
      if (resolved.startsWith("../") || !modules.has(resolved)) {
        findings.push({ code: "unresolved-import", path: file, message: `${JSON.stringify(use.specifier)} does not resolve to a module of the package` });
        continue;
      }
      targets.push(resolved);
    }
    edges.set(file, targets);
  }
  return { edges, findings };
}

function reach(roots: readonly string[], edges: ReadonlyMap<string, readonly string[]>): Set<string> {
  const seen = new Set<string>();
  const stack = [...roots];
  while (stack.length > 0) {
    const next = stack.pop() as string;
    if (seen.has(next)) continue;
    seen.add(next);
    for (const target of edges.get(next) ?? []) stack.push(target);
  }
  return seen;
}

/**
 * The module-graph closure (plan §4.3 step 3, §4.5 step 8). Roots are only the inventory's
 * `executable-root`, `internal-root` and `verification-root` entries. Every candidate module is classified:
 * runtime (reachable from the executable root), verification-admitted (reachable only from a
 * verification root), type-only omitted (listed in the descriptor, reachable from no root and
 * exactly `export {};`), unnecessary (reachable from no root and not listed: a failure) or
 * undeclared (not in the inventory, other than a listed omission: a failure). A verification root
 * is never imported by a runtime module, and a listed omission must not be reachable.
 */
export function analyzeClosure(input: ClosureInput): ClosureReport {
  const entries: readonly InventoryEntry[] = inventoryEntries(input.inventory);
  const declared = new Set(entries.map((entry) => entry.path));
  // Story v2.2/005: an internal root is started by the product by its path, so the runtime graph begins there too
  const executableRoots = entries.filter((entry) => entry.role === "executable-root" || entry.role === "internal-root").map((entry) => entry.path);
  const verificationRoots = entries.filter((entry) => entry.role === "verification-root").map((entry) => entry.path);
  const omitted = new Set(input.descriptor.omittedTypeOnlyModules);
  const { edges, findings } = buildGraph(input.modules, new Set(input.descriptor.vendored.map((vendored) => vendored.entry)));

  const runtime = reach(executableRoots, edges);
  const fromVerification = reach(verificationRoots, edges);
  const classes = new Map<string, ModuleClass>();

  for (const root of [...executableRoots, ...verificationRoots]) {
    if (!input.modules.has(root)) findings.push({ code: "root-missing", path: root, message: "a declared root is not among the modules" });
  }
  for (const [file, targets] of edges) {
    if (!runtime.has(file)) continue;
    for (const target of targets) {
      if (verificationRoots.includes(target)) findings.push({ code: "verification-root-imported-by-runtime", path: file, message: `a runtime module imports the verification root ${target}` });
    }
  }
  for (const root of verificationRoots) {
    if (executableRoots.includes(root)) findings.push({ code: "root-both-kinds", path: root, message: "a module is both the executable root and a verification root" });
  }

  const sortedFiles = [...input.modules.keys()].sort();
  for (const file of sortedFiles) {
    const text = input.modules.get(file) as string;
    if (omitted.has(file)) {
      if (input.phase === "archive") {
        findings.push({ code: "omitted-module-present", path: file, message: "a module the descriptor omits as type-only is in the archive" });
        classes.set(file, "undeclared");
      } else {
        classes.set(file, "type-only-omitted");
        if (text !== TYPE_ONLY_TEXT) findings.push({ code: "omitted-module-not-type-only", path: file, message: "the descriptor omits this module as type-only, but its text is not exactly `export {};`" });
        if (runtime.has(file) || fromVerification.has(file)) findings.push({ code: "omitted-module-reachable", path: file, message: "the descriptor omits this module, but a root reaches it" });
      }
      continue;
    }
    if (!declared.has(file)) {
      classes.set(file, "undeclared");
      findings.push({ code: "undeclared-module", path: file, message: "the module is not declared in the inventory" });
      continue;
    }
    if (runtime.has(file)) classes.set(file, "runtime");
    else if (fromVerification.has(file)) classes.set(file, "verification-admitted");
    else {
      classes.set(file, "unnecessary");
      findings.push({ code: "unnecessary-module", path: file, message: "no declared root reaches this module" });
    }
  }
  const list = (kind: ModuleClass): string[] => sortedFiles.filter((file) => classes.get(file) === kind);
  return { findings: sortFindings(findings), runtime: list("runtime"), verificationAdmitted: list("verification-admitted"), typeOnlyOmitted: list("type-only-omitted"), classes };
}

/**
 * The modules an installed-package verification probe imports must each be a declared
 * verification root or a runtime module (plan §4.3 step 3).
 */
export function checkProbeImports(imports: readonly string[], report: ClosureReport, inventory: Inventory): Finding[] {
  const roots = new Set(inventoryEntries(inventory).filter((entry) => entry.role === "verification-root").map((entry) => entry.path));
  return sortFindings(
    imports
      .filter((file) => !roots.has(file) && report.classes.get(file) !== "runtime")
      .map((file): Finding => ({ code: "probe-import-outside-roots", path: file, message: "a verification probe imports a module that is neither a declared verification root nor a runtime module" })),
  );
}

/**
 * The closure of a vendored file subset (Story v2/004, plan §4.3), for each vendored component that declares `nativeLoads`:
 * walking the literal relative `require` calls from its entry, every target must be a file the inventory declares (or be declared
 * platform-guarded and absent), no module may contain a non-literal `require` unless it is a declared native load, and every
 * declared JavaScript file must be reached. A declared native load needs a native file in the subset. `read` returns the text of
 * a package-relative vendored file, or undefined.
 */
export function checkVendoredClosure(descriptor: Descriptor, inventory: Inventory, read: (packed: string) => string | undefined): Finding[] {
  const findings: Finding[] = [];
  const declared = new Set(inventoryEntries(inventory).map((entry) => entry.path));
  const add = (code: string, file: string, message: string): void => void findings.push({ code, path: file, message });
  for (const vendored of descriptor.vendored) {
    if (vendored.nativeLoads === undefined) continue;
    const guarded = new Set(vendored.platformGuarded ?? []);
    const loads = new Set(vendored.nativeLoads);
    const inSubset = [...declared].filter((file) => file.startsWith(`${vendored.packedAt}/`));
    if (!inSubset.some((file) => file.endsWith(".node"))) add("vendored-native-missing", vendored.packedAt, "the component declares a native load, but its subset holds no native module");
    const seen = new Set<string>();
    const stack = [vendored.entry];
    while (stack.length > 0) {
      const file = stack.pop() as string;
      if (seen.has(file)) continue;
      seen.add(file);
      const text = read(file);
      if (text === undefined) {
        add("vendored-file-unreadable", file, "a reached vendored module cannot be read");
        continue;
      }
      const literal = [...text.matchAll(/\brequire\(\s*(["'])([^"']+)\1\s*\)/g)];
      const total = [...text.matchAll(/\brequire\(/g)].length;
      if (total > literal.length && !loads.has(file)) add("vendored-dynamic-require", file, "a vendored module loads a module through a non-literal require outside the declared native loads");
      if (loads.has(file) && total - literal.length !== 1) add("vendored-native-load-count", file, `a declared native-load module must hold exactly one non-literal require, found ${String(total - literal.length)}`);
      for (const match of literal) {
        const specifier = match[2] as string;
        if (!specifier.startsWith(".")) {
          if (!isNodeBuiltin(specifier.startsWith("node:") ? specifier : `node:${specifier}`)) add("vendored-bare-require", file, `${JSON.stringify(specifier)} is neither relative nor a Node built-in`);
          continue;
        }
        const base = path.posix.normalize(path.posix.join(path.posix.dirname(file), specifier));
        const target = [base, `${base}.js`, `${base}/index.js`].find((candidate) => declared.has(candidate) || guarded.has(candidate));
        if (target === undefined) add("vendored-require-outside-subset", file, `${JSON.stringify(specifier)} resolves to a file the inventory does not declare`);
        else if (!guarded.has(target)) stack.push(target);
      }
    }
    for (const file of inSubset.filter((candidate) => candidate.endsWith(".js"))) {
      if (!seen.has(file)) add("vendored-unreached-file", file, "a declared JavaScript file of the subset is reached from no entry");
    }
    for (const file of guarded) if (declared.has(file)) add("vendored-guarded-file-shipped", file, "a platform-guarded module is declared in the inventory");
  }
  return sortFindings(findings);
}

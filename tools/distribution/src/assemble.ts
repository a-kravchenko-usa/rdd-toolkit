import type { ChildProcess } from "node:child_process";
import { chmodSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { analyzeClosure, checkVendoredClosure } from "./closure.js";
import type { ClosureReport } from "./closure.js";
import type { Contract } from "./contract.js";
import { inventoryEntries } from "./contract.js";
import { ToolFailure } from "./errors.js";
import { emitWorkspace } from "./emit.js";
import type { Finding } from "./finding.js";
import { sha256OfBytes } from "./inventory.js";
import { npmPack } from "./npm.js";
import { buildPage } from "./page.js";
import { generatePackageJson } from "./package-json.js";
import type { BuildKind } from "./package-json.js";
import { RewriteRefusal, rewriteSpecifiers } from "./rewrite.js";

/** The candidate cannot be staged. `findings` name what is wrong. */
export class AssemblyFailure extends ToolFailure {
  constructor(
    message: string,
    readonly findings: readonly Finding[] = [],
  ) {
    super(message);
    this.name = "AssemblyFailure";
  }
}

/**
 * Hooks that only the test suite uses (a library parameter, never a command-line option).
 */
export interface AssemblerHooks {
  /** Replaces emission, rewriting, governed copies and metadata with prebuilt package files (package-relative path to bytes). */
  readonly prebuilt?: () => ReadonlyMap<string, Buffer>;
  /** Changes the package files after assembly and before the archive is made. */
  readonly modifyPackage?: (files: Map<string, Buffer>) => void;
}

export interface StageOptions {
  /** The repository to build from. */
  readonly repository: string;
  readonly contract: Contract;
  /** An existing, empty directory owned by the caller. The package, the npm environment and the tarball are created inside it. */
  readonly stagingDirectory: string;
  /** The directory of the contract files, whose draft or final statement is packed. */
  readonly contractDirectory: string;
  /** What the build is for. Default: a test build, so that a forgotten argument can never give a publishable package. */
  readonly kind?: BuildKind;
  readonly hooks?: AssemblerHooks;
  /** Receives the `npm pack` child process, so a caller can end it on a signal. */
  readonly onChild?: (child: ChildProcess) => void;
}

export interface StagedCandidate {
  /** Absolute path of the tarball inside the staging directory. */
  readonly tarballPath: string;
  readonly tarballName: string;
  readonly sha256: string;
  readonly size: number;
  /** The package files that were archived (package-relative path to bytes). */
  readonly files: ReadonlyMap<string, Buffer>;
  readonly closure: ClosureReport | undefined;
}

const SCOPE = "@rdd-toolkit/";

function readJson(file: string): Record<string, unknown> {
  try {
    return JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
  } catch {
    throw new AssemblyFailure(`${path.basename(file)} cannot be read as JSON`);
  }
}

function listFiles(directory: string): string[] {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== ".DS_Store")
    .map((entry) => path.relative(directory, path.join(entry.parentPath, entry.name)).split(path.sep).join("/"))
    .sort();
}

/** The package-relative path of a module emitted from `component`. */
function packedPath(component: string, relative: string): string {
  return component === "cli" ? `dist/${relative}` : `lib/${component}/dist/${relative}`;
}

function entryModules(components: Readonly<Record<string, string>>): Record<string, string> {
  return Object.fromEntries(Object.keys(components).map((component) => [component, packedPath(component, "index.js")]));
}

async function assembleFromSources(options: StageOptions): Promise<{ files: Map<string, Buffer>; closure: ClosureReport }> {
  const { repository, contract } = options;
  const { descriptor } = contract;
  const files = new Map<string, Buffer>();
  const modules = new Map<string, string>();

  const entries = entryModules(descriptor.components);
  const vendoredSpecifiers = Object.fromEntries(descriptor.vendored.map((vendored) => [vendored.specifier, vendored.entry]));
  for (const [component, directory] of Object.entries(descriptor.components)) {
    for (const emitted of emitWorkspace(path.join(repository, directory))) {
      const target = packedPath(component, emitted.path);
      try {
        modules.set(target, rewriteSpecifiers({ file: target, text: emitted.text, entries, scope: SCOPE, vendored: vendoredSpecifiers }));
      } catch (error) {
        if (error instanceof RewriteRefusal) throw new AssemblyFailure(`a module cannot be staged: ${error.message}`, [{ code: error.code, path: error.module, message: error.message }]);
        throw error;
      }
    }
  }

  const binTarget = Object.values(descriptor.package.bin)[0];
  if (binTarget === undefined) throw new AssemblyFailure("the descriptor declares no executable");
  const cliDirectory = descriptor.components["cli"];
  if (cliDirectory === undefined) throw new AssemblyFailure("the descriptor has no cli component");
  modules.set(binTarget, readFileSync(path.join(repository, cliDirectory, binTarget), "utf8"));

  const closure = analyzeClosure({ modules, inventory: contract.inventory, descriptor, phase: "assembly" });
  if (closure.findings.length > 0) throw new AssemblyFailure("the module graph does not satisfy the contract", closure.findings);
  for (const [file, text] of modules) {
    if (closure.classes.get(file) === "type-only-omitted") continue;
    files.set(file, Buffer.from(text));
  }

  // Studio's page is built into memory with Vite's own configuration; what went into the bundle must be what the contract allows.
  const studioDirectory = descriptor.components["studio"];
  if (studioDirectory !== undefined) {
    const page = await buildPage(path.join(repository, studioDirectory), `lib/studio/dist/page`);
    const allowedBundled = descriptor.bundled.map((bundled) => bundled.name).sort();
    if (JSON.stringify(page.bundledPackages) !== JSON.stringify(allowedBundled)) {
      throw new AssemblyFailure(`the page bundles ${page.bundledPackages.join(", ") || "no third-party package"}, but the contract declares ${allowedBundled.join(", ")}`, [{ code: "policy-vendored-third-party-code", message: "the bundled packages differ from the declared ones" }]);
    }
    for (const [relative, bytes] of page.files) files.set(relative, bytes);
  }
  // Vendored third-party files are copies of the locked installation, entry by entry (each names its source in the inventory).
  for (const component of contract.inventory.components) {
    for (const entry of component.entries) {
      const governed = entry.governedBy;
      if (governed === undefined || !("source" in governed) || !descriptor.vendored.some((vendored) => entry.path.startsWith(`${vendored.packedAt}/`))) continue;
      files.set(entry.path, readFileSync(path.join(repository, governed.source)));
    }
  }
  const vendoredFindings = checkVendoredClosure(descriptor, contract.inventory, (packed) => files.get(packed)?.toString("utf8"));
  if (vendoredFindings.length > 0) throw new AssemblyFailure("a vendored file subset does not satisfy the contract", vendoredFindings);
  files.set("LICENSE", readFileSync(path.join(repository, "LICENSE")));
  files.set("THIRD-PARTY-NOTICES.md", readFileSync(path.join(repository, "THIRD-PARTY-NOTICES.md")));
  files.set("README.md", readFileSync(path.join(repository, "README.md")));
  files.set("PLATFORMS.md", readFileSync(path.join(options.contractDirectory, "PLATFORMS.md")));
  // The packaged documentation: each entry of the `documentation` component is a copy of its canonical repository source (Story 009, FR-038).
  for (const component of contract.inventory.components.filter((candidate) => candidate.name === "documentation")) {
    for (const entry of component.entries) {
      const governed = entry.governedBy;
      if (governed === undefined || !("source" in governed)) throw new AssemblyFailure(`the documentation entry ${entry.path} names no canonical source`);
      files.set(entry.path, readFileSync(path.join(repository, governed.source)));
    }
  }
  // Studio's built-in launcher icons (Story v2.2/005): data files of the product, each a copy of its canonical repository source.
  for (const entry of contract.inventory.components.flatMap((component) => component.entries)) {
    if (!/^lib\/studio\/dist\/launcher-assets\/[a-z]+\.png$/.test(entry.path)) continue;
    const governed = entry.governedBy;
    if (governed === undefined || !("source" in governed)) throw new AssemblyFailure(`the launcher icon ${entry.path} names no canonical source`);
    files.set(entry.path, readFileSync(path.join(repository, governed.source)));
  }
  const methodology = descriptor.methodology;
  files.set(methodology.packedManifest, readFileSync(path.join(repository, methodology.manifest)));
  for (const relative of listFiles(path.join(repository, methodology.resources))) {
    files.set(`${methodology.packedResources}/${relative}`, readFileSync(path.join(repository, methodology.resources, relative)));
  }

  const version = readJson(path.join(repository, descriptor.versionSource))["version"];
  const engines = (readJson(path.join(repository, descriptor.enginesSource))["engines"] as { node?: unknown } | undefined)?.node;
  if (typeof version !== "string" || typeof engines !== "string") throw new AssemblyFailure("the version or the supported Node range cannot be read from its declaration");
  files.set("package.json", Buffer.from(generatePackageJson(descriptor, version, engines, options.kind)));
  return { files, closure };
}

/**
 * Stages a candidate (plan §4.3): emits and rewrites the modules, checks the module graph,
 * copies the governed files, generates `package.json`, writes the package into the staging
 * directory and archives it with an isolated, offline `npm pack`. Nothing outside the staging
 * directory is written; the shared `dist/` is never touched. The result is not yet verified or
 * published.
 */
export async function stageCandidate(options: StageOptions): Promise<StagedCandidate> {
  const hooks = options.hooks;
  let files: Map<string, Buffer>;
  let closure: ClosureReport | undefined;
  if (hooks?.prebuilt !== undefined) {
    files = new Map(hooks.prebuilt());
  } else {
    ({ files, closure } = await assembleFromSources(options));
  }
  hooks?.modifyPackage?.(files);

  const packageDirectory = path.join(options.stagingDirectory, "package");
  // The executable bit is the inventory's: the one `bin` target and the files it declares executable (Story v2/004: a vendored helper).
  const bin = new Set([...Object.values(options.contract.descriptor.package.bin), ...inventoryEntries(options.contract.inventory).filter((entry) => entry.executable).map((entry) => entry.path)]);
  for (const [relative, bytes] of [...files].sort(([a], [b]) => (a < b ? -1 : 1))) {
    const target = path.join(packageDirectory, ...relative.split("/"));
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, bytes);
    chmodSync(target, bin.has(relative) ? 0o755 : 0o644);
  }
  const name = await npmPack(packageDirectory, path.join(options.stagingDirectory, "out"), path.join(options.stagingDirectory, "npm-env"), options.onChild);
  const tarballPath = path.join(options.stagingDirectory, "out", name);
  const bytes = readFileSync(tarballPath);
  return { tarballPath, tarballName: name, sha256: sha256OfBytes(bytes), size: bytes.length, files, closure };
}

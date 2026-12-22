import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ToolFailure } from "./errors.js";

/**
 * The contract files (`tools/distribution/contract/*.json`) are hand-authored and reviewed. This
 * module only reads and validates them. Nothing in this package writes them, and no command
 * accepts or refreshes them from a build (FR-007).
 */

export interface GovernedBySource {
  /** The repository-relative file whose bytes the packed entry must equal. */
  readonly source: string;
}
export interface GovernedByManifest {
  /** The entry must match its record (size and SHA-256) in the bundled methodology manifest. */
  readonly manifest: true;
}

/** `internal-root` (Story v2.2/005): a module that the product itself starts as a process of its own, by its path: a second root of the runtime graph, not an executable of the package. */
export type InventoryRole = "executable-root" | "verification-root" | "internal-root";

export interface InventoryEntry {
  /** The path inside the package directory. */
  readonly path: string;
  readonly type: "file";
  readonly executable: boolean;
  readonly governedBy?: GovernedBySource | GovernedByManifest;
  readonly role?: InventoryRole;
  /** Required for a verification root: the check that imports it. */
  readonly reason?: string;
}

export interface InventoryComponent {
  readonly name: string;
  readonly summary: string;
  readonly entries: readonly InventoryEntry[];
}

export interface Inventory {
  readonly components: readonly InventoryComponent[];
}

export interface PackageFields {
  readonly name: string;
  readonly description: string;
  /** The product website, the source repository and the issue tracker, as npm shows them. */
  readonly homepage: string;
  readonly repository: { readonly type: string; readonly url: string };
  readonly bugs: { readonly url: string };
  readonly license: string;
  readonly type: string;
  readonly bin: Readonly<Record<string, string>>;
  readonly files: readonly string[];
}

/** Third-party files carried in the package as they are (Story v2/002, PD-3): copied byte for byte from the locked installation. */
export interface VendoredComponent {
  readonly name: string;
  readonly version: string;
  readonly license: string;
  /** The repository-relative directory of the locked installation, for example `node_modules/ws`. */
  readonly source: string;
  /** The package-relative directory the files are packed under, for example `lib/ws`. */
  readonly packedAt: string;
  /** The bare specifier that Studio's modules import it by. */
  readonly specifier: string;
  /** The package-relative module that the specifier is rewritten to. */
  readonly entry: string;
  /**
   * Opt-in closure check of a vendored file subset (Story v2/004, PD-2): the package-relative modules that perform the one dynamic
   * native load (a non-literal `require`); each is allowed exactly one, and the inventory must declare a native file under `packedAt`.
   */
  readonly nativeLoads?: readonly string[];
  /** Package-relative modules a literal `require` reaches only under a platform guard that does not hold on the shipped platform; they are not shipped. */
  readonly platformGuarded?: readonly string[];
  /**
   * Where the license text of a component that publishes none is read from (repository-relative), for a component of a larger project whose
   * single license file lives elsewhere in the same project (Story v2/004, gate PA-1, F-1). Default: `<source>/LICENSE`.
   */
  readonly licenseSource?: string;
}

/** Third-party code compiled into one of the package's own files. */
export interface BundledComponent {
  readonly name: string;
  readonly version: string;
  readonly license: string;
  /** The package-relative file the component is bundled into. */
  readonly into: string;
  /**
   * Where the installed package lives (repository-relative) when it is not the hoisted `node_modules/<name>`: a package that npm installed
   * nested beneath another package because the hoisted copy is another version (Story v2/005, slice 11). Default: `node_modules/<name>`.
   */
  readonly installedAt?: string;
}

export interface Descriptor {
  readonly package: PackageFields;
  /** Repository-relative file declaring the Toolkit version (its single declaration). */
  readonly versionSource: string;
  /** Repository-relative file declaring `engines.node`. */
  readonly enginesSource: string;
  /** Component name to its repository-relative workspace directory. */
  readonly components: Readonly<Record<string, string>>;
  readonly methodology: {
    /** Repository-relative directories and files of the distributed methodology (the development-only ledger included). */
    readonly resources: string;
    readonly manifest: string;
    readonly ledger: string;
    /** Where the resources and the manifest sit inside the package. */
    readonly packedResources: string;
    readonly packedManifest: string;
  };
  /** Third-party code vendored as files; the policy `vendored-third-party-code` lists exactly these and the bundled ones. */
  readonly vendored: readonly VendoredComponent[];
  readonly bundled: readonly BundledComponent[];
  /** Packed-path of type-only modules that are intentionally not staged (plan F-9). */
  readonly omittedTypeOnlyModules: readonly string[];
}

export type ExclusionRuleKind = "segment" | "basename" | "basename-prefix" | "suffix" | "path-prefix";

export interface ExclusionRule {
  readonly kind: ExclusionRuleKind;
  readonly value: string;
}
export interface ExclusionCategory {
  readonly id: string;
  readonly description: string;
  readonly rules: readonly ExclusionRule[];
}

export interface ScanSubstitution {
  readonly id: string;
  readonly source: "repository-root" | "repository-real-path" | "home-directory" | "user-name";
  /** Match only as a whole token (not inside a longer identifier). */
  readonly wholeToken: boolean;
  /** Values shorter than this are not searched for, and the report says so. */
  readonly minLength: number;
}
export interface ScanPattern {
  readonly id: string;
  readonly description: string;
  readonly regex: string;
}
export interface ScanPatterns {
  /** The version of the pattern list, reported by the scan. */
  readonly version: number;
  readonly substitutions: readonly ScanSubstitution[];
  readonly patterns: readonly ScanPattern[];
}

export interface PolicyEntry {
  readonly id: string;
  readonly description: string;
  /** Exact tokens that are permitted (a dependency name, a path, a script name). Empty today. */
  readonly allow: readonly string[];
}

export interface RequiredDisclosure {
  readonly id: string;
  readonly description: string;
}

export interface Contract {
  readonly inventory: Inventory;
  readonly descriptor: Descriptor;
  readonly exclusions: readonly ExclusionCategory[];
  readonly scan: ScanPatterns;
  readonly policy: readonly PolicyEntry[];
  readonly disclosures: readonly RequiredDisclosure[];
}

/** The exclusion categories FR-009 lists. A contract that lacks one is invalid. */
export const REQUIRED_EXCLUSION_CATEGORIES = [
  "sandbox",
  "studio",
  "repository-knowledge",
  "repository-methodology-files",
  "development-only-methodology-files",
  "roadmap",
  "tests-and-fixtures",
  "development-tools",
  "typescript-sources-and-configuration",
  "build-caches",
  "node-modules",
  "version-control-metadata",
  "environment-and-credential-files",
  "operating-system-metadata",
  "logs",
  "other-tarballs",
] as const;

/** The policies FR-023 and plan §4.4 name. A contract that lacks one is invalid. */
export const REQUIRED_POLICIES = [
  "no-runtime-dependencies",
  "no-native-modules",
  "no-platform-specific-artifacts",
  "vendored-third-party-code",
  "no-install-scripts",
] as const;

class ContractError extends ToolFailure {
  constructor(file: string, message: string) {
    super(`contract file ${file} is invalid: ${message}`);
    this.name = "ContractError";
  }
}

type Json = Record<string, unknown>;

function object(value: unknown, file: string, where: string): Json {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new ContractError(file, `${where} is not an object`);
  }
  return value as Json;
}

function keys(value: Json, required: readonly string[], optional: readonly string[], file: string, where: string): void {
  for (const key of required) if (!(key in value)) throw new ContractError(file, `${where} lacks "${key}"`);
  for (const key of Object.keys(value)) {
    if (!required.includes(key) && !optional.includes(key)) throw new ContractError(file, `${where} has the unknown field "${key}"`);
  }
}

function text(value: unknown, file: string, where: string): string {
  if (typeof value !== "string" || value === "") throw new ContractError(file, `${where} is not a non-empty string`);
  return value;
}

function list(value: unknown, file: string, where: string): unknown[] {
  if (!Array.isArray(value)) throw new ContractError(file, `${where} is not an array`);
  return value;
}

function textList(value: unknown, file: string, where: string): string[] {
  return list(value, file, where).map((item, i) => text(item, file, `${where}[${String(i)}]`));
}

function format(value: Json, file: string): void {
  if (value["format"] !== 1) throw new ContractError(file, 'the "format" is not 1');
}

/** A path inside the package: no leading slash, no empty, `.` or `..` segment, no backslash. */
export function isPackagePath(value: string): boolean {
  if (value === "" || value.startsWith("/") || value.includes("\\") || value.includes("\0")) return false;
  return value.split("/").every((segment) => segment !== "" && segment !== "." && segment !== "..");
}

function repositoryPath(value: unknown, file: string, where: string): string {
  const result = text(value, file, where);
  if (!isPackagePath(result)) throw new ContractError(file, `${where} is not a relative path inside the repository`);
  return result;
}

export function parseInventory(source: string, file = "inventory.json"): Inventory {
  const root = object(JSON.parse(source), file, "the file");
  keys(root, ["format", "components"], [], file, "the file");
  format(root, file);
  const seen = new Set<string>();
  const components = list(root["components"], file, "components").map((raw, i): InventoryComponent => {
    const where = `components[${String(i)}]`;
    const component = object(raw, file, where);
    keys(component, ["name", "summary", "entries"], [], file, where);
    const entries = list(component["entries"], file, `${where}.entries`).map((rawEntry, j): InventoryEntry => {
      const at = `${where}.entries[${String(j)}]`;
      const entry = object(rawEntry, file, at);
      keys(entry, ["path", "type", "executable"], ["governedBy", "role", "reason"], file, at);
      const entryPath = text(entry["path"], file, `${at}.path`);
      if (!isPackagePath(entryPath)) throw new ContractError(file, `${at}.path is not a safe relative path`);
      if (seen.has(entryPath)) throw new ContractError(file, `${at}.path "${entryPath}" is declared twice`);
      seen.add(entryPath);
      if (entry["type"] !== "file") throw new ContractError(file, `${at}.type is not "file"`);
      if (typeof entry["executable"] !== "boolean") throw new ContractError(file, `${at}.executable is not a boolean`);
      let governedBy: InventoryEntry["governedBy"];
      if ("governedBy" in entry) {
        const governed = object(entry["governedBy"], file, `${at}.governedBy`);
        if ("source" in governed) {
          keys(governed, ["source"], [], file, `${at}.governedBy`);
          governedBy = { source: repositoryPath(governed["source"], file, `${at}.governedBy.source`) };
        } else {
          keys(governed, ["manifest"], [], file, `${at}.governedBy`);
          if (governed["manifest"] !== true) throw new ContractError(file, `${at}.governedBy.manifest is not true`);
          governedBy = { manifest: true };
        }
      }
      let role: InventoryRole | undefined;
      if ("role" in entry) {
        if (entry["role"] !== "executable-root" && entry["role"] !== "verification-root" && entry["role"] !== "internal-root") {
          throw new ContractError(file, `${at}.role is not executable-root, verification-root or internal-root`);
        }
        role = entry["role"];
      }
      let reason: string | undefined;
      if ("reason" in entry) reason = text(entry["reason"], file, `${at}.reason`);
      const explained = role === "verification-root" || role === "internal-root";
      if (explained && reason === undefined) {
        throw new ContractError(file, `${at} is ${role === "internal-root" ? "an internal root" : "a verification root"} without a reason`);
      }
      if (!explained && reason !== undefined) {
        throw new ContractError(file, `${at} has a reason but is neither a verification root nor an internal root`);
      }
      return {
        path: entryPath,
        type: "file",
        executable: entry["executable"],
        ...(governedBy ? { governedBy } : {}),
        ...(role ? { role } : {}),
        ...(reason ? { reason } : {}),
      };
    });
    return { name: text(component["name"], file, `${where}.name`), summary: text(component["summary"], file, `${where}.summary`), entries };
  });
  const roots = components.flatMap((c) => c.entries).filter((e) => e.role === "executable-root");
  if (roots.length !== 1) throw new ContractError(file, `exactly one executable root is required, found ${String(roots.length)}`);
  return { components };
}

export function parseDescriptor(source: string, file = "descriptor.json"): Descriptor {
  const root = object(JSON.parse(source), file, "the file");
  keys(root, ["format", "package", "versionSource", "enginesSource", "components", "methodology", "vendored", "bundled", "omittedTypeOnlyModules"], [], file, "the file");
  format(root, file);
  const pkg = object(root["package"], file, "package");
  keys(pkg, ["name", "description", "homepage", "repository", "bugs", "license", "type", "bin", "files"], [], file, "package");
  const packageRepository = object(pkg["repository"], file, "package.repository");
  keys(packageRepository, ["type", "url"], [], file, "package.repository");
  const bugs = object(pkg["bugs"], file, "package.bugs");
  keys(bugs, ["url"], [], file, "package.bugs");
  const bin = object(pkg["bin"], file, "package.bin");
  const binEntries = Object.entries(bin).map(([name, target]) => [name, text(target, file, `package.bin.${name}`)] as const);
  const components = object(root["components"], file, "components");
  const methodology = object(root["methodology"], file, "methodology");
  keys(methodology, ["resources", "manifest", "ledger", "packedResources", "packedManifest"], [], file, "methodology");
  return {
    package: {
      name: text(pkg["name"], file, "package.name"),
      description: text(pkg["description"], file, "package.description"),
      homepage: text(pkg["homepage"], file, "package.homepage"),
      repository: { type: text(packageRepository["type"], file, "package.repository.type"), url: text(packageRepository["url"], file, "package.repository.url") },
      bugs: { url: text(bugs["url"], file, "package.bugs.url") },
      license: text(pkg["license"], file, "package.license"),
      type: text(pkg["type"], file, "package.type"),
      bin: Object.fromEntries(binEntries),
      files: textList(pkg["files"], file, "package.files"),
    },
    versionSource: repositoryPath(root["versionSource"], file, "versionSource"),
    enginesSource: repositoryPath(root["enginesSource"], file, "enginesSource"),
    components: Object.fromEntries(Object.entries(components).map(([name, dir]) => [name, repositoryPath(dir, file, `components.${name}`)])),
    methodology: {
      resources: repositoryPath(methodology["resources"], file, "methodology.resources"),
      manifest: repositoryPath(methodology["manifest"], file, "methodology.manifest"),
      ledger: repositoryPath(methodology["ledger"], file, "methodology.ledger"),
      packedResources: repositoryPath(methodology["packedResources"], file, "methodology.packedResources"),
      packedManifest: repositoryPath(methodology["packedManifest"], file, "methodology.packedManifest"),
    },
    vendored: list(root["vendored"], file, "vendored").map((raw, i): VendoredComponent => {
      const where = `vendored[${String(i)}]`;
      const item = object(raw, file, where);
      keys(item, ["name", "version", "license", "source", "packedAt", "specifier", "entry"], ["nativeLoads", "platformGuarded", "licenseSource"], file, where);
      return {
        name: text(item["name"], file, `${where}.name`),
        version: text(item["version"], file, `${where}.version`),
        license: text(item["license"], file, `${where}.license`),
        source: repositoryPath(item["source"], file, `${where}.source`),
        packedAt: repositoryPath(item["packedAt"], file, `${where}.packedAt`),
        specifier: text(item["specifier"], file, `${where}.specifier`),
        entry: repositoryPath(item["entry"], file, `${where}.entry`),
        ...("nativeLoads" in item ? { nativeLoads: textList(item["nativeLoads"], file, `${where}.nativeLoads`) } : {}),
        ...("platformGuarded" in item ? { platformGuarded: textList(item["platformGuarded"], file, `${where}.platformGuarded`) } : {}),
        ...("licenseSource" in item ? { licenseSource: repositoryPath(item["licenseSource"], file, `${where}.licenseSource`) } : {}),
      };
    }),
    bundled: list(root["bundled"], file, "bundled").map((raw, i): BundledComponent => {
      const where = `bundled[${String(i)}]`;
      const item = object(raw, file, where);
      keys(item, ["name", "version", "license", "into"], ["installedAt"], file, where);
      return {
        name: text(item["name"], file, `${where}.name`),
        version: text(item["version"], file, `${where}.version`),
        license: text(item["license"], file, `${where}.license`),
        into: repositoryPath(item["into"], file, `${where}.into`),
        ...("installedAt" in item ? { installedAt: repositoryPath(item["installedAt"], file, `${where}.installedAt`) } : {}),
      };
    }),
    omittedTypeOnlyModules: textList(root["omittedTypeOnlyModules"], file, "omittedTypeOnlyModules").map((p) => {
      if (!isPackagePath(p)) throw new ContractError(file, `omittedTypeOnlyModules lists the unsafe path "${p}"`);
      return p;
    }),
  };
}

export function parseExclusions(source: string, file = "exclusions.json"): ExclusionCategory[] {
  const root = object(JSON.parse(source), file, "the file");
  keys(root, ["format", "categories"], [], file, "the file");
  format(root, file);
  const kinds: readonly string[] = ["segment", "basename", "basename-prefix", "suffix", "path-prefix"];
  const categories = list(root["categories"], file, "categories").map((raw, i): ExclusionCategory => {
    const where = `categories[${String(i)}]`;
    const category = object(raw, file, where);
    keys(category, ["id", "description", "rules"], [], file, where);
    const rules = list(category["rules"], file, `${where}.rules`).map((rawRule, j): ExclusionRule => {
      const at = `${where}.rules[${String(j)}]`;
      const rule = object(rawRule, file, at);
      keys(rule, ["kind", "value"], [], file, at);
      const kind = text(rule["kind"], file, `${at}.kind`);
      if (!kinds.includes(kind)) throw new ContractError(file, `${at}.kind "${kind}" is unknown`);
      return { kind: kind as ExclusionRuleKind, value: text(rule["value"], file, `${at}.value`) };
    });
    if (rules.length === 0) throw new ContractError(file, `${where} has no rules`);
    return { id: text(category["id"], file, `${where}.id`), description: text(category["description"], file, `${where}.description`), rules };
  });
  const ids = categories.map((c) => c.id);
  if (new Set(ids).size !== ids.length) throw new ContractError(file, "a category is declared twice");
  for (const required of REQUIRED_EXCLUSION_CATEGORIES) {
    if (!ids.includes(required)) throw new ContractError(file, `the category "${required}" is missing`);
  }
  for (const id of ids) {
    if (!(REQUIRED_EXCLUSION_CATEGORIES as readonly string[]).includes(id)) throw new ContractError(file, `the category "${id}" is not one FR-009 lists`);
  }
  return categories;
}

export function parseScanPatterns(source: string, file = "scan-patterns.json"): ScanPatterns {
  const root = object(JSON.parse(source), file, "the file");
  keys(root, ["format", "version", "substitutions", "patterns"], [], file, "the file");
  format(root, file);
  if (!Number.isInteger(root["version"]) || (root["version"] as number) < 1) throw new ContractError(file, "version is not a positive integer");
  const sources: readonly string[] = ["repository-root", "repository-real-path", "home-directory", "user-name"];
  const substitutions = list(root["substitutions"], file, "substitutions").map((raw, i): ScanSubstitution => {
    const where = `substitutions[${String(i)}]`;
    const item = object(raw, file, where);
    keys(item, ["id", "source", "wholeToken", "minLength"], [], file, where);
    const sourceName = text(item["source"], file, `${where}.source`);
    if (!sources.includes(sourceName)) throw new ContractError(file, `${where}.source "${sourceName}" is unknown`);
    if (typeof item["wholeToken"] !== "boolean") throw new ContractError(file, `${where}.wholeToken is not a boolean`);
    if (!Number.isInteger(item["minLength"]) || (item["minLength"] as number) < 1) throw new ContractError(file, `${where}.minLength is not a positive integer`);
    return {
      id: text(item["id"], file, `${where}.id`),
      source: sourceName as ScanSubstitution["source"],
      wholeToken: item["wholeToken"],
      minLength: item["minLength"] as number,
    };
  });
  const patterns = list(root["patterns"], file, "patterns").map((raw, i): ScanPattern => {
    const where = `patterns[${String(i)}]`;
    const item = object(raw, file, where);
    keys(item, ["id", "description", "regex"], [], file, where);
    const regex = text(item["regex"], file, `${where}.regex`);
    try {
      new RegExp(regex);
    } catch {
      throw new ContractError(file, `${where}.regex is not a valid regular expression`);
    }
    return { id: text(item["id"], file, `${where}.id`), description: text(item["description"], file, `${where}.description`), regex };
  });
  const ids = [...substitutions.map((s) => s.id), ...patterns.map((p) => p.id)];
  if (new Set(ids).size !== ids.length) throw new ContractError(file, "an identifier is declared twice");
  return { version: root["version"] as number, substitutions, patterns };
}

export function parsePolicy(source: string, file = "policy.json"): PolicyEntry[] {
  const root = object(JSON.parse(source), file, "the file");
  keys(root, ["format", "policies"], [], file, "the file");
  format(root, file);
  const policies = list(root["policies"], file, "policies").map((raw, i): PolicyEntry => {
    const where = `policies[${String(i)}]`;
    const item = object(raw, file, where);
    keys(item, ["id", "description", "allow"], [], file, where);
    return { id: text(item["id"], file, `${where}.id`), description: text(item["description"], file, `${where}.description`), allow: textList(item["allow"], file, `${where}.allow`) };
  });
  const ids = policies.map((p) => p.id);
  for (const required of REQUIRED_POLICIES) if (!ids.includes(required)) throw new ContractError(file, `the policy "${required}" is missing`);
  if (new Set(ids).size !== ids.length) throw new ContractError(file, "a policy is declared twice");
  return policies;
}

export function parseDisclosures(source: string, file = "required-disclosures.json"): RequiredDisclosure[] {
  const root = object(JSON.parse(source), file, "the file");
  keys(root, ["format", "disclosures"], [], file, "the file");
  format(root, file);
  const items = list(root["disclosures"], file, "disclosures").map((raw, i): RequiredDisclosure => {
    const where = `disclosures[${String(i)}]`;
    const item = object(raw, file, where);
    keys(item, ["id", "description"], [], file, where);
    return { id: text(item["id"], file, `${where}.id`), description: text(item["description"], file, `${where}.description`) };
  });
  const ids = items.map((d) => d.id);
  if (new Set(ids).size !== ids.length) throw new ContractError(file, "a disclosure is declared twice");
  return items;
}

/** The directory holding the contract files: `tools/distribution/contract`, next to this package's `dist`. */
export function defaultContractDirectory(): string {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "contract");
}

/** Reads and validates all contract files in `directory`. A missing or invalid file is a {@link ToolFailure}. */
export function loadContract(directory: string = defaultContractDirectory()): Contract {
  const read = (name: string): string => {
    try {
      return readFileSync(path.join(directory, name), "utf8");
    } catch {
      throw new ToolFailure(`contract file ${name} cannot be read`);
    }
  };
  const parse = <T>(name: string, parser: (source: string, file: string) => T): T => {
    try {
      return parser(read(name), name);
    } catch (error) {
      if (error instanceof ToolFailure) throw error;
      throw new ContractError(name, "it is not valid JSON");
    }
  };
  const contract: Contract = {
    inventory: parse("inventory.json", parseInventory),
    descriptor: parse("descriptor.json", parseDescriptor),
    exclusions: parse("exclusions.json", parseExclusions),
    scan: parse("scan-patterns.json", parseScanPatterns),
    policy: parse("policy.json", parsePolicy),
    disclosures: parse("required-disclosures.json", parseDisclosures),
  };
  return contract;
}

/** All inventory entries in declaration order. */
export function inventoryEntries(inventory: Inventory): InventoryEntry[] {
  return inventory.components.flatMap((component) => [...component.entries]);
}

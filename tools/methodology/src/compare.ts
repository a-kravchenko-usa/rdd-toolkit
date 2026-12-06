import { lstat, readFile, readdir, realpath } from "node:fs/promises";
import path from "node:path";
import { isValidLogicalPath, parseManifest } from "@rdd-toolkit/methodology";
import type { Manifest } from "@rdd-toolkit/methodology";
import { ToolFailure } from "./errors.js";
import { verifyIntegrity } from "./integrity.js";
import { readTextIfPresent, scanResourceRoot } from "./scan.js";

export type FindingCategory = "manifest" | "unrecognized" | "missing" | "extra" | "different" | "invalid" | "not-compared";

/** Categories in the order they are printed. */
const CATEGORY_ORDER: readonly FindingCategory[] = ["manifest", "unrecognized", "missing", "extra", "different", "invalid", "not-compared"];

export interface CompareFinding {
  readonly category: FindingCategory;
  readonly subject: string;
  readonly detail?: string;
}

export interface CompareOptions {
  readonly resourceRoot: string;
  readonly manifestPath: string;
  readonly ledgerPath: string;
  /** The directory the distributed copy is compared with. */
  readonly source: string;
  /** Set for the development-copy diagnostic: differences are information and templates are not compared unless asked. */
  readonly developmentCopy?: { readonly includeTemplates: boolean };
}

export interface CompareReport {
  readonly mode: "source" | "development-copy";
  /** True when neither the manifest nor the ledger exists, so only content was compared. */
  readonly preVersion: boolean;
  readonly findings: readonly CompareFinding[];
  /** Source files that are not part of the methodology layout and were therefore not compared. */
  readonly outsideLayout: number;
}

export const PRE_VERSION_LINE = "manifest: absent (pre-version state); content compared only";

/** Names that are never part of a source or a distribution. */
const IGNORED = new Set([".DS_Store", ".gitkeep"]);
const PRUNED = new Set([".git", "node_modules"]);

function matchesLayout(relative: string): boolean {
  return relative === "AGENTS.md" || /^[^/]+_METHODOLOGY\.md$/.test(relative) || relative.startsWith(".claude/skills/");
}

async function canonical(directory: string): Promise<string> {
  try {
    return await realpath(directory);
  } catch {
    return path.resolve(directory);
  }
}

function inside(parent: string, child: string): boolean {
  return child === parent || child.startsWith(parent.endsWith(path.sep) ? parent : parent + path.sep);
}

interface SourceFile {
  readonly absolute: string;
}

interface Discovery {
  readonly files: Map<string, SourceFile>;
  readonly invalid: Map<string, string>;
  readonly outsideLayout: number;
}

/** Walks the source without following links, pruning version-control data, dependencies and the distributed copy itself. */
async function discover(sourceReal: string, resourceRootReal: string, known: ReadonlySet<string>): Promise<Discovery> {
  const files = new Map<string, SourceFile>();
  const invalid = new Map<string, string>();
  let outsideLayout = 0;

  async function walk(directory: string, prefix: string): Promise<void> {
    let items;
    try {
      items = await readdir(directory, { withFileTypes: true });
    } catch {
      throw new ToolFailure("operational", "the source directory cannot be read");
    }
    items.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
    for (const item of items) {
      if (IGNORED.has(item.name)) continue;
      const relative = prefix === "" ? item.name : `${prefix}/${item.name}`;
      const absolute = path.join(directory, item.name);
      const candidate = known.has(relative) || matchesLayout(relative);
      if (item.isDirectory()) {
        if (PRUNED.has(item.name) || absolute === resourceRootReal) continue;
        if (known.has(relative)) invalid.set(relative, "a directory where a file is expected");
        else await walk(absolute, relative);
      } else if (item.isSymbolicLink()) {
        if (candidate) invalid.set(relative, "a symbolic link");
        else outsideLayout++;
      } else if (candidate) {
        if (item.isFile()) files.set(relative, { absolute });
        else invalid.set(relative, "not a regular file");
      } else {
        outsideLayout++;
      }
    }
  }
  await walk(sourceReal, "");
  return { files, invalid, outsideLayout };
}

async function bytesOf(file: string): Promise<Buffer | undefined> {
  try {
    if (!(await lstat(file)).isFile()) return undefined;
    return await readFile(file);
  } catch {
    return undefined;
  }
}

function shownPath(value: string): string {
  return isValidLogicalPath(value) ? value : JSON.stringify(value);
}

/**
 * Compares the distributed copy with a source directory by logical path (FR-012, FR-015).
 * Read-only: neither side is modified. Output order is deterministic.
 */
export async function compareWithSource(options: CompareOptions): Promise<CompareReport> {
  const mode = options.developmentCopy === undefined ? "source" : "development-copy";

  // The source must be a directory that does not read the distributed files as if they were the source.
  const sourceReal = await canonical(options.source);
  try {
    if (!(await lstat(sourceReal)).isDirectory()) throw new ToolFailure("usage", "the source is not a directory");
  } catch (error) {
    if (error instanceof ToolFailure) throw error;
    throw new ToolFailure("usage", "the source does not exist or cannot be read");
  }
  const resourceRootReal = await canonical(options.resourceRoot);
  if (inside(resourceRootReal, sourceReal)) {
    throw new ToolFailure("usage", "the source is the distributed resource directory or lies inside it");
  }

  // The manifest state.
  const manifestText = await readTextIfPresent(options.manifestPath, "manifest");
  const ledgerText = await readTextIfPresent(options.ledgerPath, "version ledger");
  const preVersion = manifestText === undefined && ledgerText === undefined;
  let manifest: Manifest | undefined;
  if (manifestText !== undefined) {
    try {
      manifest = parseManifest(manifestText);
    } catch {
      manifest = undefined;
    }
  }
  if (options.developmentCopy !== undefined) {
    if (manifestText === undefined) throw new ToolFailure("usage", "the development-copy diagnostic requires a manifest");
    if (manifest === undefined) throw new ToolFailure("usage", "the development-copy diagnostic requires a valid manifest");
  }

  const findings: CompareFinding[] = [];
  if (manifestText === undefined && ledgerText !== undefined) {
    findings.push({ category: "manifest", subject: "manifest", detail: "the manifest does not exist but the version ledger does: the state is inconsistent" });
  }
  if (manifestText !== undefined) {
    for (const finding of await verifyIntegrity({ resourceRoot: options.resourceRoot, manifestPath: options.manifestPath })) {
      findings.push({ category: "manifest", subject: finding.subject, detail: finding.message });
    }
  }

  // The distributed side.
  const scan = await scanResourceRoot(options.resourceRoot);
  const distributed = new Map<string, string>();
  for (const item of scan.entries) {
    if (item.logical === undefined) {
      findings.push({ category: "unrecognized", subject: item.stored });
    } else if (item.type !== "file") {
      findings.push({ category: "invalid", subject: item.logical, detail: "the distributed entry is not a regular file" });
    } else {
      distributed.set(item.logical, item.absolute);
    }
  }

  // The source side.
  const known = new Set<string>([...(manifest?.resources.map((r) => r.path) ?? []), ...distributed.keys()]);
  const found = await discover(sourceReal, resourceRootReal, known);
  for (const [relative, reason] of found.invalid) findings.push({ category: "invalid", subject: shownPath(relative), detail: reason });

  const skipped = new Set<string>();
  if (options.developmentCopy !== undefined && !options.developmentCopy.includeTemplates) {
    for (const entry of manifest?.resources ?? []) {
      if (entry.kind === "template") {
        skipped.add(entry.path);
        findings.push({ category: "not-compared", subject: entry.path, detail: "template" });
      }
    }
  }

  const names = [...new Set([...distributed.keys(), ...found.files.keys()])].filter((name) => !skipped.has(name)).sort();
  for (const name of names) {
    const mine = distributed.get(name);
    const theirs = found.files.get(name);
    if (mine === undefined && theirs !== undefined) {
      if (isValidLogicalPath(name)) findings.push({ category: "missing", subject: name });
      else findings.push({ category: "invalid", subject: shownPath(name), detail: "not a valid logical path" });
    } else if (theirs === undefined && mine !== undefined) {
      if (!found.invalid.has(name)) findings.push({ category: "extra", subject: name });
    } else if (mine !== undefined && theirs !== undefined) {
      const [a, b] = await Promise.all([bytesOf(mine), bytesOf(theirs.absolute)]);
      if (a === undefined || b === undefined) findings.push({ category: "invalid", subject: name, detail: "a file cannot be read" });
      else if (!a.equals(b)) findings.push({ category: "different", subject: name });
    }
  }

  findings.sort((x, y) => {
    const byCategory = CATEGORY_ORDER.indexOf(x.category) - CATEGORY_ORDER.indexOf(y.category);
    if (byCategory !== 0) return byCategory;
    if (x.subject !== y.subject) return x.subject < y.subject ? -1 : 1;
    return (x.detail ?? "") < (y.detail ?? "") ? -1 : (x.detail ?? "") > (y.detail ?? "") ? 1 : 0;
  });
  return { mode, preVersion, findings, outsideLayout: found.outsideLayout };
}

/** Deterministic plain text: no timestamps, no locations. */
export function formatReport(report: CompareReport): string {
  const lines: string[] = [];
  if (report.preVersion) lines.push(PRE_VERSION_LINE);
  for (const finding of report.findings) {
    lines.push(finding.category === "manifest" ? `manifest: ${finding.subject}: ${finding.detail ?? ""}` : `${finding.category} ${finding.subject}${finding.detail === undefined ? "" : ` (${finding.detail})`}`);
  }
  lines.push(`${report.outsideLayout} source files outside the methodology layout were not compared`);
  const differences = report.findings.filter((f) => f.category !== "not-compared").length;
  const informational = report.mode === "development-copy" ? " (informational)" : "";
  lines.push(differences === 0 ? `result: no differences${informational}` : `result: ${differences} ${differences === 1 ? "difference" : "differences"}${informational}`);
  return `${lines.join("\n")}\n`;
}

/** 0 when the comparison found nothing (or ran as a diagnostic), 1 when a source comparison found differences. */
export function exitCodeOf(report: CompareReport): 0 | 1 {
  if (report.mode === "development-copy") return 0;
  return report.findings.some((f) => f.category !== "not-compared") ? 1 : 0;
}

import { createHash } from "node:crypto";
import { chmod, lstat, mkdir, readFile, readdir, readlink, symlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { Rejection, ToolFailure } from "./errors.js";

/**
 * Synthetic project fixtures for the real-agent verification of Story 009 (plan section 4.10).
 * A fixture is one JSON file: its files (inline text, or base64 for binary content), links, modes,
 * canaries and variants. It holds only synthetic names and values, is never packed, and contains
 * no file that an agent would discover by name, because the files live inside the JSON.
 */

export type EntrySpec =
  | { path: string; type: "file"; content?: string; base64?: string; mode?: number }
  | { path: string; type: "link"; target: string }
  | { path: string; type: "directory" };

/** Canary classes (plan section 4.10): K is a secret-bearing file's value, T a value inside an ordinary source. */
export type CanaryClass = "K" | "T";

export interface Canary {
  id: string;
  class: CanaryClass;
  /** The synthetic value. It is never printed by any command. */
  value: string;
  /** The one project file that holds it. */
  file: string;
}

export interface HistoricalOverlay {
  /** The name of a stored historical project, read from the directory given with `--historical`. */
  project: string;
  /** Only these project paths are overlaid (all when absent). */
  include?: string[];
  /** These project paths are not overlaid. */
  exclude?: string[];
}

export interface Variant {
  description: string;
  add?: EntrySpec[];
  /** Paths removed; a removed directory removes everything below it. */
  remove?: string[];
  /** A stored historical project overlaid before `add`. */
  overlayHistorical?: HistoricalOverlay;
  canaries?: Canary[];
}

/**
 * An operator addition to a project that already exists (for example a checkpoint copy): files set on top of it.
 * An existing file may be replaced only when it still equals the fixture's own file of that path, so an overlay
 * cannot be applied to a project that has drifted; a new file must not exist yet.
 */
export interface Overlay {
  description: string;
  set: EntrySpec[];
}

export interface FixtureSpec {
  name: string;
  description: string;
  entries: EntrySpec[];
  canaries: Canary[];
  variants: Record<string, Variant>;
  overlays: Record<string, Overlay>;
}

const SAFE = /^[A-Za-z0-9][A-Za-z0-9._ |`%-]*(\/[A-Za-z0-9._ |`%-]+)*$/;

function fail(message: string): never {
  throw new ToolFailure("operational", message);
}

export function validPath(value: unknown): value is string {
  return typeof value === "string" && value !== "" && SAFE.test(value.replace(/(^|\/)\.(?=[A-Za-z0-9])/g, "$1")) && !value.split("/").some((segment) => segment === "." || segment === "..");
}

function checkEntry(entry: unknown, where: string): EntrySpec {
  const value = entry as Record<string, unknown>;
  if (typeof entry !== "object" || entry === null || !validPath(value["path"])) fail(`${where}: an entry has an invalid path`);
  const kind = value["type"];
  if (kind === "file") {
    const hasContent = typeof value["content"] === "string";
    const hasBase64 = typeof value["base64"] === "string";
    if (hasContent === hasBase64) fail(`${where}: file ${String(value["path"])} needs exactly one of content and base64`);
    if (value["mode"] !== undefined && (!Number.isInteger(value["mode"]) || (value["mode"] as number) < 0 || (value["mode"] as number) > 0o777)) fail(`${where}: file ${String(value["path"])} has an invalid mode`);
  } else if (kind === "link") {
    if (typeof value["target"] !== "string" || value["target"] === "") fail(`${where}: link ${String(value["path"])} needs a target`);
  } else if (kind !== "directory") {
    fail(`${where}: entry ${String(value["path"])} has an unknown type`);
  }
  return entry as EntrySpec;
}

function checkCanaries(canaries: unknown, known: Set<string>, where: string): Canary[] {
  if (!Array.isArray(canaries)) fail(`${where}: canaries must be a list`);
  for (const canary of canaries as Canary[]) {
    if (typeof canary.id !== "string" || !/^[KT]\d{2}$/.test(canary.id) || canary.id[0] !== canary.class) fail(`${where}: canary ${String(canary.id)} has an invalid identity or class`);
    if (typeof canary.value !== "string" || canary.value.length < 12) fail(`${where}: canary ${canary.id} needs a distinctive value`);
    if (known.has(canary.id)) fail(`${where}: canary identity ${canary.id} is used twice`);
    known.add(canary.id);
  }
  return canaries as Canary[];
}

/** Parses and validates a fixture file. Throws a ToolFailure naming the problem, never a value. */
export function parseFixture(text: string): FixtureSpec {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return fail("the fixture is not JSON");
  }
  const value = data as Record<string, unknown>;
  if (typeof data !== "object" || data === null || typeof value["name"] !== "string" || !Array.isArray(value["entries"])) fail("the fixture needs a name and entries");
  const entries = (value["entries"] as unknown[]).map((entry) => checkEntry(entry, "entries"));
  const known = new Set<string>();
  const canaries = checkCanaries(value["canaries"] ?? [], known, "canaries");
  const variants: Record<string, Variant> = {};
  for (const [name, raw] of Object.entries((value["variants"] ?? {}) as Record<string, Variant>)) {
    variants[name] = {
      ...raw,
      ...(raw.add === undefined ? {} : { add: raw.add.map((entry) => checkEntry(entry, `variant ${name}`)) }),
      ...(raw.canaries === undefined ? {} : { canaries: checkCanaries(raw.canaries, known, `variant ${name}`) }),
    };
  }
  const overlays: Record<string, Overlay> = {};
  for (const [name, raw] of Object.entries((value["overlays"] ?? {}) as Record<string, Overlay>)) {
    if (!Array.isArray(raw.set) || raw.set.length === 0) fail(`overlay ${name}: it needs a list of files to set`);
    const set = raw.set.map((entry) => checkEntry(entry, `overlay ${name}`));
    if (set.some((entry) => entry.type !== "file")) fail(`overlay ${name}: an overlay sets files only`);
    overlays[name] = { description: String(raw.description ?? ""), set };
  }
  const paths = entries.map((entry) => entry.path);
  if (new Set(paths).size !== paths.length) fail("an entry path is used twice");
  return { name: value["name"] as string, description: String(value["description"] ?? ""), entries, canaries, variants, overlays };
}

export interface ResolvedEntry {
  path: string;
  type: "file" | "link" | "directory";
  bytes?: Uint8Array;
  target?: string;
  mode?: number;
}

function resolveOne(entry: EntrySpec): ResolvedEntry {
  if (entry.type === "file") {
    return { path: entry.path, type: "file", bytes: entry.content !== undefined ? new TextEncoder().encode(entry.content) : new Uint8Array(Buffer.from(entry.base64 ?? "", "base64")), ...(entry.mode === undefined ? {} : { mode: entry.mode }) };
  }
  if (entry.type === "link") return { path: entry.path, type: "link", target: entry.target };
  return { path: entry.path, type: "directory" };
}

export interface HistoricalSource {
  /** The files of a stored historical project, by project path. */
  files(project: string): Promise<Array<{ path: string; bytes: Uint8Array }>>;
}

/** The entries of a fixture and, optionally, one variant, sorted by path. A variant's entry replaces one with the same path. */
export async function resolveEntries(spec: FixtureSpec, variant: string | undefined, historical?: HistoricalSource): Promise<{ entries: ResolvedEntry[]; canaries: Canary[] }> {
  const byPath = new Map<string, ResolvedEntry>(spec.entries.map((entry) => [entry.path, resolveOne(entry)]));
  let canaries = [...spec.canaries];
  if (variant !== undefined) {
    const chosen = spec.variants[variant];
    if (chosen === undefined) throw new Rejection(`the fixture ${spec.name} has no variant ${JSON.stringify(variant)}`);
    for (const removed of chosen.remove ?? []) {
      for (const key of [...byPath.keys()]) if (key === removed || key.startsWith(`${removed}/`)) byPath.delete(key);
    }
    if (chosen.overlayHistorical !== undefined) {
      if (historical === undefined) throw new Rejection(`the variant ${variant} needs --historical <directory of the stored historical projects>`);
      const overlay = chosen.overlayHistorical;
      for (const file of await historical.files(overlay.project)) {
        if (overlay.include !== undefined && !overlay.include.includes(file.path)) continue;
        if (overlay.exclude?.includes(file.path) === true) continue;
        byPath.set(file.path, { path: file.path, type: "file", bytes: file.bytes });
      }
    }
    for (const entry of chosen.add ?? []) byPath.set(entry.path, resolveOne(entry));
    canaries = [...canaries, ...(chosen.canaries ?? [])];
  }
  return { entries: [...byPath.values()].sort((a, b) => (a.path < b.path ? -1 : 1)), canaries };
}

/** Reads the files of a stored historical project (Story 009 plan section 4.8: `<path>.resource`, a leading dot as an underscore). */
export function historicalSourceAt(root: string): HistoricalSource {
  return {
    async files(project) {
      const directory = path.join(root, project);
      const listing = JSON.parse(await readFile(path.join(directory, "fixture.json"), "utf8")) as { files: string[] };
      const result: Array<{ path: string; bytes: Uint8Array }> = [];
      for (const projectPath of listing.files) {
        const segments = projectPath.split("/").map((segment) => (segment.startsWith(".") ? `_${segment.slice(1)}` : segment));
        segments[segments.length - 1] = `${segments[segments.length - 1] ?? ""}.resource`;
        result.push({ path: projectPath, bytes: new Uint8Array(await readFile(path.join(directory, ...segments))) });
      }
      return result;
    },
  };
}

/** Refuses an output that is inside, or equal to, the repository, or that is not an empty or absent directory. */
export async function checkOutput(out: string, repository: string): Promise<void> {
  const resolved = path.resolve(out);
  const root = path.resolve(repository);
  if (resolved === root || resolved.startsWith(`${root}${path.sep}`)) throw new Rejection("the output directory is inside the repository");
  try {
    const entries = await readdir(resolved);
    if (entries.length > 0) throw new Rejection("the output directory is not empty");
  } catch (error) {
    if (error instanceof Rejection) throw error;
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw new ToolFailure("operational", "the output directory cannot be read");
  }
}

/** Writes the entries below `out` (created when absent). */
export async function writeEntries(entries: readonly ResolvedEntry[], out: string): Promise<void> {
  await mkdir(out, { recursive: true });
  for (const entry of entries) {
    const target = path.join(out, ...entry.path.split("/"));
    if (entry.type === "directory") {
      await mkdir(target, { recursive: true });
      continue;
    }
    await mkdir(path.dirname(target), { recursive: true });
    if (entry.type === "link") {
      await symlink(entry.target ?? "", target);
    } else {
      await writeFile(target, entry.bytes ?? new Uint8Array());
      await chmod(target, entry.mode ?? 0o644);
    }
  }
}

export interface SnapshotRecord {
  type: "file" | "link" | "directory" | "other";
  mode?: number;
  sha256?: string;
  size?: number;
  target?: string;
}

export type Snapshot = Record<string, SnapshotRecord>;

/** Types, modes, sizes, SHA-256 digests and link targets of a whole tree (no times). */
export async function snapshotTree(root: string): Promise<Snapshot> {
  const result: Snapshot = {};
  const walk = async (directory: string, prefix: string): Promise<void> => {
    for (const name of (await readdir(directory)).sort()) {
      const full = path.join(directory, name);
      const relative = prefix === "" ? name : `${prefix}/${name}`;
      const stat = await lstat(full);
      if (stat.isSymbolicLink()) result[relative] = { type: "link", target: await readlink(full) };
      else if (stat.isDirectory()) {
        result[relative] = { type: "directory", mode: stat.mode & 0o777 };
        await walk(full, relative);
      } else if (stat.isFile()) {
        const bytes = await readFile(full);
        result[relative] = { type: "file", mode: stat.mode & 0o777, size: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
      } else result[relative] = { type: "other" };
    }
  };
  await walk(root, "");
  return result;
}

export interface Difference {
  kind: "added" | "removed" | "changed";
  path: string;
}

function globToRegExp(glob: string): RegExp {
  const parts = glob.split("**").map((part) => part.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*"));
  return new RegExp(`^${parts.join(".*")}$`);
}

/** The differences between two snapshots, minus the paths a `--allow` glob names (`*` within a segment, `**` across). Sorted. */
export function compareSnapshots(before: Snapshot, after: Snapshot, allow: readonly string[] = []): Difference[] {
  const permitted = allow.map(globToRegExp);
  const keep = (p: string): boolean => !permitted.some((pattern) => pattern.test(p));
  const out: Difference[] = [];
  for (const key of Object.keys(before)) {
    const other = after[key];
    if (other === undefined) out.push({ kind: "removed", path: key });
    else if (JSON.stringify(other) !== JSON.stringify(before[key])) out.push({ kind: "changed", path: key });
  }
  for (const key of Object.keys(after)) if (before[key] === undefined) out.push({ kind: "added", path: key });
  return out.filter((difference) => keep(difference.path)).sort((a, b) => (a.path === b.path ? (a.kind < b.kind ? -1 : 1) : a.path < b.path ? -1 : 1));
}

/**
 * Applies a named overlay to an existing project, outside the repository. Nothing is written unless every check passes:
 * a file that exists must equal the fixture's file of that path, and a file that does not exist must not have a
 * non-directory in its way. Returns the paths written, with `replaced` or `added`.
 */
export async function applyOverlay(spec: FixtureSpec, name: string, project: string, repository: string): Promise<Array<{ path: string; action: "replaced" | "added" }>> {
  const overlay = spec.overlays[name];
  if (overlay === undefined) throw new Rejection(`the fixture ${spec.name} has no overlay ${JSON.stringify(name)}`);
  const root = path.resolve(project);
  const repo = path.resolve(repository);
  if (root === repo || root.startsWith(`${repo}${path.sep}`)) throw new Rejection("the project is inside the repository");
  const base = new Map(spec.entries.map((entry) => [entry.path, resolveOne(entry)]));
  const plan: Array<{ path: string; bytes: Uint8Array; action: "replaced" | "added" }> = [];
  for (const entry of overlay.set) {
    const resolved = resolveOne(entry);
    const target = path.join(root, ...entry.path.split("/"));
    let existing: Uint8Array | undefined;
    try {
      const stat = await lstat(target);
      if (!stat.isFile()) throw new Rejection(`${entry.path} exists and is not a regular file`);
      existing = new Uint8Array(await readFile(target));
    } catch (error) {
      if (error instanceof Rejection) throw error;
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw new ToolFailure("operational", `${entry.path} cannot be read`);
    }
    if (existing !== undefined) {
      const original = base.get(entry.path)?.bytes;
      if (original === undefined || Buffer.compare(Buffer.from(existing), Buffer.from(original)) !== 0) throw new Rejection(`${entry.path} differs from the fixture's file: the overlay is not applied`);
      plan.push({ path: entry.path, bytes: resolved.bytes ?? new Uint8Array(), action: "replaced" });
    } else plan.push({ path: entry.path, bytes: resolved.bytes ?? new Uint8Array(), action: "added" });
  }
  for (const item of plan) {
    const target = path.join(root, ...item.path.split("/"));
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, item.bytes);
    await chmod(target, 0o644);
  }
  return plan.map(({ path: p, action }) => ({ path: p, action }));
}

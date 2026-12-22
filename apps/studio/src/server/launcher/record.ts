import crypto from "node:crypto";
import { closeSync, constants, fstatSync, linkSync, lstatSync, mkdirSync, openSync, readSync, renameSync, rmSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import path from "node:path";
import { RECORD_BYTES, parseLauncherRecord } from "../../shared/launcher.js";
import type { LauncherRecord, ParsedRecord } from "../../shared/launcher.js";

// Story v2.2/005, plan PD-6: the per-user record of a project's launcher, read and written here and nowhere else. A folder or file that is a link, belongs to another user or is not what
// Studio writes is never followed or trusted. Everything written is inside the folder Studio made for the project's key, and only its own files are removed from it.

/** The key of a project: the first 32 hexadecimal characters of the SHA-256 of its canonical root. The record folder's name is the key, so there is one launcher per project and user. */
export const rootKey = (root: string): string => crypto.createHash("sha256").update(root, "utf8").digest("hex").slice(0, 32);
export const ROOT_KEY = /^[0-9a-f]{32}$/;
export const RECORD_FILE = "record.json";

export type ReadRecord = ParsedRecord | { readonly status: "none" };

const missing = (error: unknown): boolean => (error as NodeJS.ErrnoException).code === "ENOENT";

/** The record in `<records>/<key>/`. `none` when there is no folder or no record file. */
export function readLauncherRecord(records: string, key: string, uid: number | undefined = process.getuid?.()): ReadRecord {
  if (!ROOT_KEY.test(key)) return { status: "none" };
  const folder = path.join(records, key);
  const file = path.join(folder, RECORD_FILE);
  let descriptor: number | undefined;
  try {
    const directory = lstatSync(folder);
    if (!directory.isDirectory() || (uid !== undefined && directory.uid !== uid)) return { status: "unreadable" };
    descriptor = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const stats = fstatSync(descriptor);
    if (!stats.isFile() || (uid !== undefined && stats.uid !== uid) || stats.size > RECORD_BYTES) return { status: "unreadable" };
    const buffer = Buffer.alloc(stats.size);
    const length = readSync(descriptor, buffer, 0, buffer.length, 0);
    return parseLauncherRecord(buffer.toString("utf8", 0, length));
  } catch (error) {
    return missing(error) ? { status: "none" } : { status: "unreadable" };
  } finally {
    if (descriptor !== undefined) closeSync(descriptor);
  }
}

export const ICON_FILE = "icon.png";
/** Present only while a creation or a rebuild is in progress: the identifier and the item being made. Not part of the record. */
export const CREATING_FILE = "creating";
const RECORD_DRAFT = "record.json.tmp";
/** The folder in which an icon is converted, inside the project's record folder (never the temporary directory). */
export const WORK_FOLDER = "work";

export const recordFolder = (records: string, key: string): string => path.join(records, key);

/**
 * Claims the record folder of `key`, which is the claim of the one launcher of this project and user: `false` when it is taken. The folders above it are made where they are missing and
 * must be a real directory of this user; nothing else is changed.
 */
export function claimRecordFolder(records: string, key: string, uid: number | undefined = process.getuid?.()): boolean {
  if (!ROOT_KEY.test(key)) return false;
  mkdirSync(records, { recursive: true, mode: 0o700 });
  const parent = lstatSync(records);
  if (!parent.isDirectory() || (uid !== undefined && parent.uid !== uid)) throw new Error("the records folder is not this user's");
  try {
    mkdirSync(recordFolder(records, key), { mode: 0o700 });
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") return false;
    throw error;
  }
}

export interface Creating {
  readonly id: string;
  /** The item being made. */
  readonly item: string;
  /** For a rebuild under another name: the item it replaces. */
  readonly previous?: string;
  /** For a change of the record: the digest of the record that commits it. Without one, the record stays as it is. */
  readonly commits?: string;
}

export function writeCreating(folder: string, creating: Creating): void {
  writeFileSync(path.join(folder, CREATING_FILE), JSON.stringify({ id: creating.id, item: creating.item, ...(creating.previous === undefined ? {} : { previous: creating.previous }), ...(creating.commits === undefined ? {} : { commits: creating.commits }) }), { flag: "wx", mode: 0o600 });
}

/** The unfinished creation in `folder`, if its marker is one Studio wrote; `"unknown"` when a marker is there but cannot be read. */
export function readCreating(folder: string): Creating | "unknown" | undefined {
  const file = path.join(folder, CREATING_FILE);
  const bytes = readOwnFile(file, 1024);
  if (bytes === "missing") return undefined;
  if (bytes === "unreadable") return "unknown";
  try {
    const value = JSON.parse(bytes.toString("utf8")) as { id?: unknown; item?: unknown; previous?: unknown; commits?: unknown } | null;
    const name = (entry: unknown): entry is string => typeof entry === "string" && entry !== "" && !entry.includes("/") && entry !== "." && entry !== "..";
    if (typeof value?.id === "string" && /^[0-9a-f]{32}$/.test(value.id) && name(value.item) && (value.previous === undefined || name(value.previous))) return { id: value.id, item: value.item, ...(value.previous === undefined ? {} : { previous: value.previous }), ...(typeof value.commits === "string" ? { commits: value.commits } : {}) };
  } catch {
    // Not what Studio writes
  }
  return "unknown";
}

export function writeIcon(folder: string, bytes: Uint8Array): void {
  writeFileSync(path.join(folder, ICON_FILE), bytes, { flag: "wx", mode: 0o600 });
}

/** A file of this user's, not reached through a link, at most `limit` bytes. */
export function readOwnFile(file: string, limit: number, uid: number | undefined = process.getuid?.()): Buffer | "missing" | "unreadable" {
  let descriptor: number | undefined;
  try {
    descriptor = openSync(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
    const stats = fstatSync(descriptor);
    if (!stats.isFile() || (uid !== undefined && stats.uid !== uid) || stats.size > limit) return "unreadable";
    const buffer = Buffer.alloc(stats.size);
    return buffer.subarray(0, readSync(descriptor, buffer, 0, buffer.length, 0));
  } catch (error) {
    return missing(error) ? "missing" : "unreadable";
  } finally {
    if (descriptor !== undefined) closeSync(descriptor);
  }
}

/** Publishes the record, last, after the native launcher is in place: written beside and linked, so that it is whole or absent and never overwrites. */
export function publishRecord(folder: string, record: LauncherRecord): void {
  const draft = path.join(folder, RECORD_DRAFT);
  rmSync(draft, { force: true });
  writeFileSync(draft, JSON.stringify(record), { flag: "wx", mode: 0o600 });
  try {
    linkSync(draft, path.join(folder, RECORD_FILE));
  } finally {
    unlinkSync(draft);
  }
}

export function finishCreating(folder: string): void {
  rmSync(path.join(folder, CREATING_FILE), { force: true });
}

export function removeWorkFolder(folder: string): void {
  rmSync(path.join(folder, WORK_FOLDER), { recursive: true, force: true });
}

export const NEW_ICON_FILE = "icon.new";

/** The digest of a record as `replaceRecord` writes it. */
export const recordDigest = (record: LauncherRecord): string => crypto.createHash("sha256").update(JSON.stringify(record)).digest("hex");

/** The icon of a change that is not committed yet, beside the one in force. */
export function writeNewIcon(folder: string, bytes: Uint8Array): void {
  rmSync(path.join(folder, NEW_ICON_FILE), { force: true });
  writeFileSync(path.join(folder, NEW_ICON_FILE), bytes, { flag: "wx", mode: 0o600 });
}

export function commitNewIcon(folder: string): void {
  renameSync(path.join(folder, NEW_ICON_FILE), path.join(folder, ICON_FILE));
}

export function removeNewIcon(folder: string): void {
  rmSync(path.join(folder, NEW_ICON_FILE), { force: true });
}

/** Replaces the record Studio published, whole or not at all. */
export function replaceRecord(folder: string, record: LauncherRecord): void {
  const draft = path.join(folder, RECORD_DRAFT);
  rmSync(draft, { force: true });
  writeFileSync(draft, JSON.stringify(record), { flag: "wx", mode: 0o600 });
  renameSync(draft, path.join(folder, RECORD_FILE));
}

/** What the record folder held, as bytes: the record and the icon copy, whichever can be read. */
export interface RecordSnapshot {
  readonly record?: Buffer;
  readonly icon?: Buffer;
}

export function snapshotRecordFolder(folder: string, iconLimit: number): RecordSnapshot {
  const record = readOwnFile(path.join(folder, RECORD_FILE), RECORD_BYTES);
  const icon = readOwnFile(path.join(folder, ICON_FILE), iconLimit);
  return { ...(typeof record === "string" ? {} : { record }), ...(typeof icon === "string" ? {} : { icon }) };
}

/**
 * Puts a removed record folder back as it was, byte for byte, the record last so that it is whole or absent. Only where there is no folder: one that is there belongs
 * to whatever made it (an interrupted attempt keeps its own marker), and is left alone.
 */
export function restoreRecordFolder(records: string, key: string, snapshot: RecordSnapshot): void {
  if (snapshot.record === undefined || !claimRecordFolder(records, key)) return;
  const folder = recordFolder(records, key);
  if (snapshot.icon !== undefined) writeFileSync(path.join(folder, ICON_FILE), snapshot.icon, { flag: "wx", mode: 0o600 });
  const draft = path.join(folder, RECORD_DRAFT);
  writeFileSync(draft, snapshot.record, { flag: "wx", mode: 0o600 });
  try {
    linkSync(draft, path.join(folder, RECORD_FILE));
  } finally {
    unlinkSync(draft);
  }
}

/** Removes the record: only the files Studio writes there, then the folder if nothing else is in it. */
export function removeRecordFolder(folder: string): void {
  removeWorkFolder(folder);
  for (const name of [RECORD_FILE, RECORD_DRAFT, ICON_FILE, NEW_ICON_FILE, CREATING_FILE]) rmSync(path.join(folder, name), { force: true });
  try {
    rmdirSync(folder);
  } catch {
    // Something Studio did not make is there, or the folder is gone: it is left
  }
}

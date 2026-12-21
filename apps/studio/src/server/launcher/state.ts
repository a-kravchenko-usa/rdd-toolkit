import { accessSync, constants } from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import type { LauncherRecord } from "../../shared/launcher.js";
import { nodeState } from "./node-path.js";
import { ICON_FILE, readCreating, readLauncherRecord, readOwnFile, recordFolder } from "./record.js";
import type { NativeWriter } from "./writer.js";

// Story v2.2/005, plan PD-9 (FR-013): what is true of the project's launcher, read from the filesystem each time and never taken from the record alone. A launcher that cannot be
// verified is never reported as present. Nothing is searched for.

export type AttentionReason = "missing" | "altered" | "outdated" | "unfinished" | "unreadable";

export type Reading =
  | { readonly state: "none" }
  | { readonly state: "present"; readonly record: LauncherRecord }
  | { readonly state: "attention"; readonly reason: AttentionReason; readonly record?: LauncherRecord };

export const iconDigest = (bytes: Uint8Array): string => crypto.createHash("sha256").update(bytes).digest("hex");
/** An uploaded icon is at most 5 MiB. */
export const ICON_LIMIT = 5 * 1024 * 1024;

const usable = (file: string, mode: number): boolean => {
  try {
    accessSync(file, mode);
    return true;
  } catch {
    return false;
  }
};

export function readState(at: { readonly records: string; readonly key: string; readonly root: string; readonly folder: string; readonly writer: NativeWriter }): Reading {
  const store = recordFolder(at.records, at.key);
  const read = readLauncherRecord(at.records, at.key);
  if (read.status === "none") return readCreating(store) === undefined ? { state: "none" } : { state: "attention", reason: "unfinished" };
  if (read.status === "unsupported") return { state: "attention", reason: "outdated" };
  if (read.status !== "record" || read.record.root !== at.root) return { state: "attention", reason: "unreadable" };
  const record = read.record;
  const attention = (reason: AttentionReason): Reading => ({ state: "attention", reason, record });
  const iconFile = path.join(store, ICON_FILE);
  const icon = readOwnFile(iconFile, ICON_LIMIT);
  const found = at.writer.check(path.join(at.folder, record.item), { record, key: at.key, iconDigest: typeof icon === "string" ? "" : iconDigest(icon), iconFile });
  if (found === "missing") return attention("missing");
  if (found === "altered" || typeof icon === "string") return attention("altered");
  if (nodeState(record) !== "current" || !usable(record.node, constants.X_OK) || !usable(record.toolkit, constants.R_OK)) return attention("outdated");
  return { state: "present", record };
}

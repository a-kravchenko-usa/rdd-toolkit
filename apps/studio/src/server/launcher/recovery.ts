import crypto from "node:crypto";
import { lstatSync, renameSync, rmSync } from "node:fs";
import path from "node:path";
import type { LauncherRecord } from "../../shared/launcher.js";
import { ICON_FILE, NEW_ICON_FILE, RECORD_FILE, commitNewIcon, finishCreating, readCreating, readOwnFile, removeNewIcon, removeWorkFolder } from "./record.js";
import { ICON_LIMIT, iconDigest } from "./state.js";
import { stagedName } from "./writer.js";
import type { NativeWriter } from "./writer.js";

// Story v2.2/005, plan PD-9 (NFR-2): a change of the launcher that was interrupted (a killed process, a crash) is finished or undone from what is on the disk, when the state is next read.
// Only items carrying this launcher's marker are touched. The record is the commit: an item that is not what the record says is replaced by the one kept aside. A change that leaves the
// record as it was (one uploaded icon for another) is committed by the icon's own rename.

const exists = (file: string): boolean => {
  try {
    lstatSync(file);
    return true;
  } catch {
    return false;
  }
};

const RECORD_LIMIT = 64 * 1024;

export interface Recovery {
  readonly store: string;
  readonly folder: string;
  readonly key: string;
  readonly record: LauncherRecord;
  readonly writer: NativeWriter;
}

export function recoverChange({ store, folder, key, record, writer }: Recovery): void {
  const marker = readCreating(store);
  if (marker === undefined) return;
  const item = path.join(folder, record.item);
  const aside = path.join(folder, stagedName(record.id, ".old"));
  const iconFile = path.join(store, ICON_FILE);
  const stands = (at: string, icon: string): boolean => {
    const bytes = readOwnFile(icon, ICON_LIMIT);
    return typeof bytes !== "string" && writer.check(at, { record, key, iconDigest: iconDigest(bytes), iconFile }) === "present";
  };
  const newIcon = path.join(store, NEW_ICON_FILE);
  if (!stands(item, iconFile)) {
    const written = readOwnFile(path.join(store, RECORD_FILE), RECORD_LIMIT);
    const committed = marker !== "unknown" && typeof written !== "string" && marker.commits === crypto.createHash("sha256").update(written).digest("hex");
    if (committed && exists(newIcon) && stands(item, newIcon)) commitNewIcon(store);
    else if (stands(aside, iconFile)) {
      if (writer.remove(item, record.id)) renameSync(aside, item);
    }
  }
  if (stands(item, iconFile)) writer.remove(aside, record.id);
  removeNewIcon(store);
  if (marker !== "unknown" && marker.id === record.id) {
    for (const name of [marker.item, marker.previous]) {
      // under another name than the record's: what was made and not committed, or what was committed away from
      if (name !== undefined && name.toLowerCase() !== record.item.toLowerCase()) writer.remove(path.join(folder, name), record.id);
    }
  }
  for (const suffix of [".app.staging", ".tmp"]) rmSync(path.join(folder, stagedName(record.id, suffix)), { recursive: true, force: true });
  removeWorkFolder(store);
  finishCreating(store);
}

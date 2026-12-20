import { constants } from "node:fs";
import { open } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import process from "node:process";

// Story v3/006 (FR-018, decision D-2, exception E-2; plan §1.5): whether the user has a Claude Code status line of their own. Claude Code
// has one status line, and one passed for a session replaces the user's, so reporting is attached only when there is none. This module only
// reads, and only asks whether ONE key is present: no other setting is looked at, and nothing read is kept, logged or shown. The approval
// covers this purpose alone.

/** A larger settings file is not examined: what it holds cannot be determined. */
export const SETTINGS_LIMIT_BYTES = 1024 * 1024;

const FOLDER = ".claude";
const SHARED = "settings.json";
const LOCAL = "settings.local.json";
const KEY = "statusLine";

/** Where the user's settings are kept: the folder the user configured (a relative one is the agent's, which runs in `root`), otherwise the one in their home folder. */
function userFolder(root: string): string {
  const configured = process.env["CLAUDE_CONFIG_DIR"];
  return configured === undefined || configured === "" ? path.join(os.homedir(), FOLDER) : path.resolve(root, configured);
}

/** The project's two files, and the local file of every parent folder, because Claude Code also uses the one at a repository's root. */
function candidates(root: string): string[] {
  const files = [path.join(userFolder(root), SHARED), path.join(root, FOLDER, SHARED)];
  for (let folder = root; ; folder = path.dirname(folder)) {
    files.push(path.join(folder, FOLDER, LOCAL));
    if (path.dirname(folder) === folder) return files;
  }
}

/** Whether `file` is known to hold no status line: it does not exist, or it is a settings object without the key. */
async function holdsNone(file: string): Promise<boolean> {
  let handle;
  try {
    // Non-blocking, so that a file that is not a regular one can never hold up a start
    handle = await open(file, constants.O_RDONLY | constants.O_NONBLOCK);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    return code === "ENOENT" || code === "ENOTDIR";
  }
  try {
    const found = await handle.stat();
    if (!found.isFile() || found.size > SETTINGS_LIMIT_BYTES) return false;
    const buffer = Buffer.alloc(SETTINGS_LIMIT_BYTES + 1);
    let length = 0;
    for (;;) {
      const { bytesRead } = await handle.read(buffer, length, buffer.length - length, null);
      if (bytesRead === 0) break;
      length += bytesRead;
      if (length > SETTINGS_LIMIT_BYTES) return false;
    }
    const value: unknown = JSON.parse(buffer.toString("utf8", 0, length));
    return typeof value === "object" && value !== null && !Array.isArray(value) && !Object.hasOwn(value, KEY);
  } catch {
    return false;
  } finally {
    await handle.close().catch(() => undefined);
  }
}

/** Whether reporting can be attached in `root` without taking the place of a status line of the user's. Any doubt is `false`. */
export async function leavesRoomForReporting(root: string): Promise<boolean> {
  try {
    return (await Promise.all(candidates(root).map(holdsNone))).every((none) => none);
  } catch {
    return false;
  }
}

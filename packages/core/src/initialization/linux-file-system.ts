// Story v2.2/004 (plan §2.1 and §2.2): the Linux mechanisms that replace macOS's `O_NOFOLLOW_ANY` and its recursive root watch.
//
// Linux has no open flag that refuses a link in ANY component of a path, and Node does not expose `openat2`. What it has is
// `/proc/self/fd/<n>`: a held folder can be named through its descriptor, so a path is opened ONE COMPONENT AT A TIME, each folder
// held before the next name is looked up in it, each lookup refusing a link (`O_NOFOLLOW`). A link at any position is then never
// followed, whatever another process does to the names in between. `O_PATH` makes the held folders cost no permission beyond search.
//
// This module is used only by the two modules that already touch project files (`project-file-system.ts`, `documents/access.ts`).
// It exports functions, not an interface, and it is never reached on macOS.

import * as fs from "node:fs";
import { constants } from "node:fs";
import path from "node:path";

/** `O_PATH` (`<asm-generic/fcntl.h>`): the same value on x86-64 and arm64, the two supported processors. Not in `fs.constants`. */
const O_PATH = 0x200000;
const FOLDER_STEP = O_PATH | constants.O_DIRECTORY | constants.O_NOFOLLOW;

const SUPPORTED_ARCHITECTURES: ReadonlySet<string> = new Set(["x64", "arm64"]);

const codeOf = (error: unknown): string => {
  const code = (error as NodeJS.ErrnoException | undefined)?.code;
  return typeof code === "string" && code !== "" ? code : "UNKNOWN";
};

const failure = (code: string, message: string): Error => Object.assign(new Error(`${code}: ${message}`), { code });

const closeQuietly = (fd: number): void => {
  try {
    fs.closeSync(fd);
  } catch {
    // Closing a descriptor of a folder cannot change a result.
  }
};

/** The path of a held folder (or file) through its descriptor. */
export const heldPath = (fd: number): string => `/proc/self/fd/${String(fd)}`;

/**
 * True when the Linux mechanisms can be relied on: Linux on x86-64 or arm64, and `/proc/self/fd` really leads to a held folder (the
 * device and inode of a held `/` equal those of `/`). Without that check a missing `/proc` would look like "file absent".
 */
export function linuxSupported(): boolean {
  if (process.platform !== "linux" || !SUPPORTED_ARCHITECTURES.has(process.arch)) return false;
  let fd: number | undefined;
  try {
    fd = fs.openSync("/", O_PATH | constants.O_DIRECTORY);
    const held = fs.statSync(heldPath(fd), { bigint: true });
    const actual = fs.statSync("/", { bigint: true });
    return held.isDirectory() && held.dev === actual.dev && held.ino === actual.ino;
  } catch {
    return false;
  } finally {
    if (fd !== undefined) closeQuietly(fd);
  }
}

/** The start of a path (`/` for an absolute one, `.` for a relative one) and its names. A `.`, `..` or empty name is refused. */
function components(target: string): { readonly start: "/" | "."; readonly names: readonly string[] } {
  if (target === ".") return { start: ".", names: [] };
  const absolute = target.startsWith("/");
  const parts = target.split("/");
  const inner = absolute ? parts.slice(1) : parts;
  // Only a trailing separator is tolerated; an empty name inside the path is not.
  const trimmed = inner.length > 0 && inner[inner.length - 1] === "" ? inner.slice(0, -1) : inner;
  if (trimmed.some((name) => name === "" || name === "." || name === "..")) throw failure("EINVAL", "a path with an empty, `.` or `..` name is never opened");
  return { start: absolute ? "/" : ".", names: trimmed };
}

/**
 * Opens `target` with `flags`, refusing a link in **any** component with `ELOOP` (the Linux counterpart of macOS's `O_NOFOLLOW_ANY`).
 * Synchronous: document access needs it inside its anchored sections. A relative path starts at the working directory. Every other
 * error is the operating system's own (`ENOENT`, `ENOTDIR`, `EACCES`, …).
 */
export function linuxOpen(target: string, flags: number, mode = 0o666): number {
  const { start, names } = components(target);
  if (names.length === 0) return fs.openSync(start, flags, mode);
  let held = fs.openSync(start, O_PATH | constants.O_DIRECTORY);
  try {
    for (let index = 0; index < names.length; index++) {
      const name = names[index] as string;
      const through = `${heldPath(held)}/${name}`;
      const last = index === names.length - 1;
      let next: number;
      try {
        next = fs.openSync(through, last ? flags | constants.O_NOFOLLOW : FOLDER_STEP, mode);
      } catch (error) {
        // A link, opened with O_DIRECTORY and O_NOFOLLOW, is reported as "not a directory": the held parent tells the two apart.
        if (codeOf(error) === "ENOTDIR" && (!last || (flags & constants.O_DIRECTORY) !== 0)) {
          let isLink = false;
          try {
            isLink = fs.lstatSync(through).isSymbolicLink();
          } catch {
            // The name vanished between the two calls: the first error stands.
          }
          if (isLink) throw failure("ELOOP", "a link in the path is never followed");
        }
        throw error;
      }
      if (last) return next;
      closeQuietly(held);
      held = next;
    }
    /* c8 ignore next */
    throw failure("EINVAL", "unreachable");
  } finally {
    closeQuietly(held);
  }
}

// ------------------------------------------------------------------------------------------------------------------ the folder watch

/** The bounds of the folder watch, the observation's own (entries examined beneath an area, levels read). */
export interface FolderWatchLimits {
  readonly maxEntries: number;
  readonly maxDepth: number;
}

export interface FolderWatchHandlers {
  /** A project-relative path (separators `/`), or `undefined` for "something changed, examine everything". Never accessed. */
  onNotification(relativePath: string | undefined): void;
  /** The watch failed after it started; `code` is the operating-system error code. */
  onError(code: string): void;
}

export type FolderWatchStart =
  | { readonly status: "started"; readonly close: () => void }
  | { readonly status: "unavailable"; readonly code: string };

interface Watched {
  readonly watcher: fs.FSWatcher;
}

/** How many folders are watched before the loop yields to the event loop. */
const BATCH = 64;
const yieldToLoop = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

/**
 * One watch per observed folder (plan §2.2). Node's recursive watch is not used on Linux: it watches the whole project root, for
 * example a very large `node_modules`, before it returns. Here only the root folder itself (so that an area's creation and removal are
 * seen) and the folders of the observed areas are watched, each opened without following a link, breadth first, within the observation's
 * bounds. A watch is placed on the folder through `/proc/self/fd/<n>/.`: the descriptor is closed again at once (the watch stays on the
 * folder), and a notification about the folder itself carries the name `.`, which no entry can have.
 */
export async function startFolderWatch(root: string, areas: readonly string[], limits: FolderWatchLimits, handlers: FolderWatchHandlers): Promise<FolderWatchStart> {
  const watches = new Map<string, Watched>();
  let closed = false;
  let entries = 0;
  let sinceYield = 0;

  const closeAll = (): void => {
    closed = true;
    for (const { watcher } of watches.values()) {
      try {
        watcher.close();
      } catch {
        // Closing is silent.
      }
    }
    watches.clear();
  };
  const fail = (code: string): void => {
    if (closed) return;
    closeAll();
    handlers.onError(code);
  };
  const join = (parent: string, name: string): string => (parent === "" ? name : `${parent}/${name}`);
  const depthOf = (relative: string): number => (relative === "" ? 0 : relative.split("/").length);
  const underArea = (relative: string): string | undefined => areas.find((area) => relative === area || relative.startsWith(`${area}/`));

  /** Drops the watches of a folder and of everything beneath it. */
  const dropSubtree = (relative: string): void => {
    for (const [key, watched] of [...watches]) {
      if (key === relative || key.startsWith(`${relative}/`)) {
        try {
          watched.watcher.close();
        } catch {
          // Closing is silent.
        }
        watches.delete(key);
      }
    }
  };

  /**
   * Places the watch of one folder and lists its sub-folders. `undefined` when the folder is gone, is a link, is not a folder or cannot be
   * read (it is skipped); a resource failure throws and ends the watch.
   */
  const watchOne = (relative: string): { children: string[] } | undefined => {
    let fd: number;
    try {
      fd = linuxOpen(relative === "" ? root : path.join(root, ...relative.split("/")), constants.O_RDONLY | constants.O_DIRECTORY);
    } catch (error) {
      const code = codeOf(error);
      if (code === "ENOENT" || code === "ENOTDIR" || code === "ELOOP" || code === "EACCES" || code === "EPERM") return undefined;
      throw error;
    }
    try {
      const watcher = fs.watch(`${heldPath(fd)}/.`, { persistent: false }, (event, filename) => {
          if (closed) return;
          const name = typeof filename === "string" ? filename : filename === null ? "" : String(filename);
          // A notification about the folder itself (or one without a name): the folder is hinted as a whole.
          if (name === "" || name === ".") {
            handlers.onNotification(relative === "" ? undefined : relative);
            return;
          }
          const child = join(relative, name);
          handlers.onNotification(child);
          // A name appeared, disappeared or moved: what was watched under it is dropped and, if it is a folder in an observed area, watched again.
          if (event === "rename" && underArea(child) !== undefined) {
            dropSubtree(child);
            void rewatch(child);
          }
        });
      watcher.on("error", (error) => fail(codeOf(error)));
      watches.set(relative, { watcher });
      const children: string[] = [];
      let names: string[] = [];
      try {
        names = fs.readdirSync(heldPath(fd));
      } catch (error) {
        const code = codeOf(error);
        if (code !== "ENOENT" && code !== "ENOTDIR" && code !== "EACCES" && code !== "EPERM") throw error;
      }
      entries += names.length;
      for (const name of names) {
        let isFolder = false;
        try {
          isFolder = fs.lstatSync(`${heldPath(fd)}/${name}`).isDirectory();
        } catch {
          // The entry vanished: nothing to watch.
        }
        if (isFolder) children.push(name);
      }
      return { children };
    } finally {
      closeQuietly(fd);
    }
  };

  /** Watches a folder and everything beneath it (breadth first, within the bounds). Each newly watched folder is itself hinted. */
  const watchSubtree = async (top: string, announce: boolean): Promise<void> => {
    const queue: string[] = [top];
    while (queue.length > 0 && !closed) {
      const relative = queue.shift() as string;
      if (watches.has(relative)) continue;
      const level = depthOf(relative);
      const area = underArea(relative);
      if (area !== undefined && level - depthOf(area) >= limits.maxDepth) continue;
      if (entries > limits.maxEntries) continue;
      const placed = watchOne(relative);
      if (placed === undefined) continue;
      if (announce) handlers.onNotification(relative);
      for (const name of placed.children) queue.push(join(relative, name));
      if (++sinceYield >= BATCH) {
        sinceYield = 0;
        await yieldToLoop();
      }
    }
  };

  const rewatch = async (child: string): Promise<void> => {
    try {
      await watchSubtree(child, true);
    } catch (error) {
      fail(codeOf(error));
    }
  };

  try {
    // The root folder itself, not its content: an area appearing or disappearing is seen here.
    if (watchOne("") === undefined) return { status: "unavailable", code: "ENOENT" };
    for (const area of areas) await watchSubtree(area, false);
  } catch (error) {
    closeAll();
    return { status: "unavailable", code: codeOf(error) };
  }
  if (closed) return { status: "unavailable", code: "ENDED" };
  // The initial setup is over: one unnamed hint closes the gap between the first scan and the watch.
  queueMicrotask(() => {
    if (!closed) handlers.onNotification(undefined);
  });
  return { status: "started", close: closeAll };
}

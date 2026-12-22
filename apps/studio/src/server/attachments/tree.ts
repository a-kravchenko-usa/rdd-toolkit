import crypto from "node:crypto";
import { lstatSync, mkdirSync, readdirSync, realpathSync, rmSync, rmdirSync, unlinkSync } from "node:fs";
import { mkdir, open } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { PASTEABLE_PATH } from "./limits.js";
import { OWNER_FILE, claim, probe, release } from "./ownership.js";
import type { Ownership, OwnershipOptions } from "./ownership.js";

// Story v2.1/011 (plan 3.1, 3.2, 3.4; FR-015, FR-019, FR-020, BR-9; the exception of the Project Constitution section 6, decision D-4): the private tree of
// stored images in the operating system's temporary directory. THIS IS THE ONLY MODULE THAT NAMES THE TEMPORARY DIRECTORY and the one that
// makes, validates and removes the tree (a guard holds it):
//
//   <realpath of the temporary directory>/rdd-studio-attachments-<uid>/   0700, the user's (the root)
//     i-<16 hex>/                                                          0700, one for each Studio instance
//       owner                                                              0600, the lock file (ownership.ts)
//       <32 hex>/                                                          0700, one for each terminal session
//         <24 hex>.<png|jpg|gif|webp>                                      0600, one for each stored image
//
// Names come from `crypto.randomBytes` and from nothing the user dropped. Files are created with `wx` and are never overwritten. No link is
// followed. What a recovery removes is a whole `i-<16 hex>` folder that ownership.ts proves dead, and nothing else. Nothing is logged.

/** The steps a test may make fail (the hook `fail`); never set by the shipped command. */
export type Step = "root" | "mkdir" | "lock" | "write" | "remove";

export interface TreeOptions {
  /** The temporary directory; defaults to the operating system's. A test supplies its own. */
  readonly directory?: string | undefined;
  readonly platform?: OwnershipOptions["platform"];
  readonly fail?: ((step: Step) => boolean) | undefined;
}

const INSTANCE = /^i-[0-9a-f]{16}$/;
const SESSION = /^[0-9a-f]{32}$/;

class Refused extends Error {}

export class AttachmentTree {
  readonly #root: string;
  readonly #instanceName: string;
  readonly #instance: string;
  readonly #ownership: Ownership;
  readonly #fail: (step: Step) => boolean;
  readonly #uid: number;
  #closed = false;

  private constructor(root: string, instanceName: string, ownership: Ownership, fail: (step: Step) => boolean, uid: number) {
    this.#root = root;
    this.#instanceName = instanceName;
    this.#instance = path.join(root, instanceName);
    this.#ownership = ownership;
    this.#fail = fail;
    this.#uid = uid;
  }

  /**
   * Makes the instance's folder and takes its lock. Undefined when that cannot be done (an unusable root, no lock, a path an agent could
   * not take as plain text): attachments are then unavailable for this instance and nothing else of Studio is affected.
   */
  static open(options: TreeOptions = {}): AttachmentTree | undefined {
    const fail = (step: Step): boolean => options.fail?.(step) === true;
    const uid = process.getuid?.();
    if (uid === undefined) return undefined;
    try {
      if (fail("root")) throw new Refused();
      const root = path.join(realpathSync(options.directory ?? os.tmpdir()), `rdd-studio-attachments-${String(uid)}`);
      // The root is shared by the instances of this user, and the last one to end removes it when it is empty: an instance that starts at that
      // moment finds its folder's parent gone, and makes it again (a few times at most)
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          if (fail("mkdir")) throw new Refused();
          mkdirSync(root, { mode: 0o700 });
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== "EEXIST") return undefined;
        }
        const stats = lstatSync(root);
        // A real directory of this user that no one else can reach: nothing is changed or taken over otherwise
        if (!stats.isDirectory() || stats.isSymbolicLink() || stats.uid !== uid || (stats.mode & 0o077) !== 0) return undefined;
        const instanceName = `i-${crypto.randomBytes(8).toString("hex")}`;
        if (!PASTEABLE_PATH.test(path.join(root, instanceName, `${"0".repeat(32)}/${"0".repeat(24)}.webp`))) return undefined;
        try {
          if (fail("mkdir")) throw new Refused();
          mkdirSync(path.join(root, instanceName), { mode: 0o700 });
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === "ENOENT") continue;
          return undefined;
        }
        const ownership = fail("lock") ? undefined : claim(path.join(root, instanceName), { platform: options.platform });
        if (ownership === undefined) {
          try {
            rmdirSync(path.join(root, instanceName));
          } catch {
            // An empty folder that nothing can prove abandoned is left (plan 3.2)
          }
          return undefined;
        }
        return new AttachmentTree(root, instanceName, ownership, fail, uid);
      }
      return undefined;
    } catch {
      return undefined;
    }
  }

  /** Stores `bytes` for a session, as a new file that is never overwritten. The absolute path to paste, or undefined when it could not be stored (nothing remains). */
  async writeImage(sessionId: string, bytes: Uint8Array, extension: string): Promise<string | undefined> {
    if (this.#closed || !SESSION.test(sessionId) || !/^[a-z]{3,4}$/.test(extension)) return undefined;
    const directory = path.join(this.#instance, sessionId);
    const file = path.join(directory, `${crypto.randomBytes(12).toString("hex")}.${extension}`);
    if (!PASTEABLE_PATH.test(file)) return undefined;
    try {
      if (this.#fail("mkdir")) throw new Refused();
      try {
        await mkdir(directory, { mode: 0o700 });
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
        const stats = lstatSync(directory);
        if (!stats.isDirectory() || stats.uid !== this.#uid) throw new Refused();
      }
    } catch {
      return undefined;
    }
    let handle: Awaited<ReturnType<typeof open>> | undefined;
    try {
      if (this.#fail("write")) throw new Refused();
      handle = await open(file, "wx", 0o600);
      await handle.writeFile(bytes);
      await handle.close();
      handle = undefined;
      return file;
    } catch {
      try {
        await handle?.close();
      } catch {
        // Closed already
      }
      this.removeFile(file);
      return undefined;
    }
  }

  /** Removes one stored file of this instance. A file that is already gone is a success; a path outside this instance's folder is never touched. */
  removeFile(file: string): boolean {
    if (path.dirname(path.dirname(file)) !== this.#instance) return false;
    try {
      if (this.#fail("remove")) throw new Refused();
      unlinkSync(file);
      return true;
    } catch (error) {
      return (error as NodeJS.ErrnoException).code === "ENOENT";
    }
  }

  /** Removes a session's folder and everything in it. */
  removeSession(sessionId: string): boolean {
    if (!SESSION.test(sessionId)) return false;
    try {
      if (this.#fail("remove")) throw new Refused();
      rmSync(path.join(this.#instance, sessionId), { recursive: true, force: true });
      return true;
    } catch {
      return false;
    }
  }

  /** The session folders this instance holds now. */
  sessionNames(): string[] {
    try {
      return readdirSync(this.#instance).filter((name) => SESSION.test(name));
    } catch {
      return [];
    }
  }

  /**
   * Removes every abandoned instance's whole folder that ownership.ts proves dead, and nothing else: it lists only the root's direct
   * entries, follows no link, and leaves a folder whose liveness is unknown (a foreign name, a link, another user's, no lock file).
   * Returns how many it removed.
   */
  sweepAbandoned(): number {
    let removed = 0;
    let names: string[];
    try {
      names = readdirSync(this.#root);
    } catch {
      return 0;
    }
    for (const name of names) {
      if (!INSTANCE.test(name) || name === this.#instanceName) continue;
      const directory = path.join(this.#root, name);
      try {
        const stats = lstatSync(directory);
        if (!stats.isDirectory() || stats.isSymbolicLink() || stats.uid !== this.#uid) continue;
        if (probe(directory) !== "dead") continue;
        rmSync(directory, { recursive: true, force: true });
        removed += 1;
      } catch {
        // Left for a later start
      }
    }
    return removed;
  }

  /**
   * The instance is ending: its folder is removed when nothing but the lock file is in it, and the lock is released last. A folder that
   * still holds a session's images (an end that was not confirmed) is left whole for the next start's recovery. Returns whether the folder is gone.
   */
  close(): boolean {
    if (this.#closed) return false;
    this.#closed = true;
    let gone = false;
    try {
      if (this.#fail("remove")) throw new Refused();
      const rest = readdirSync(this.#instance).filter((name) => name !== OWNER_FILE);
      if (rest.length === 0) {
        unlinkSync(path.join(this.#instance, OWNER_FILE));
        rmdirSync(this.#instance);
        gone = true;
      }
    } catch {
      // Left to the next start's recovery
    }
    release(this.#ownership);
    if (gone) {
      try {
        // The shared root goes with the last instance; it is refused, harmlessly, while another instance's folder is in it
        rmdirSync(this.#root);
      } catch {
        // Not empty, or already gone
      }
    }
    return gone;
  }
}

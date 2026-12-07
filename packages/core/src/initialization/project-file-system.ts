import { createHash, randomBytes } from "node:crypto";
import { constants } from "node:fs";
import { link, lstat, mkdir, open, readdir, unlink } from "node:fs/promises";
import path from "node:path";
import { isValidLogicalPath } from "@rdd-toolkit/methodology";

/** The result of {@link ProjectFileSystem.digest}. */
export interface FileDigest {
  /** The number of bytes hashed: at most the limit. */
  readonly bytes: number;
  /** SHA-256 of those bytes, as 64 lowercase hexadecimal characters. */
  readonly sha256: string;
  /** True when the file holds at least one byte beyond the limit. */
  readonly more: boolean;
}

/** The fixed size of the buffer {@link ProjectFileSystem.digest} reads through. */
export const DIGEST_BUFFER_BYTES = 64 * 1024;

export type EntryType = "file" | "directory" | "symbolic" | "other";

export interface EntryInfo {
  readonly type: EntryType;
  readonly size: number;
}

/**
 * Proof that this port created a temporary file: its project-relative path and the device and
 * inode it had when created. Only records issued by the same port are accepted for publication
 * or removal, so a file is never published or removed merely because its name looks right.
 */
export interface TemporaryRecord {
  readonly path: string;
  readonly device: bigint;
  readonly inode: bigint;
}

/**
 * Everything initialization does to the project's files goes through this port. It is bound to
 * one project root and accepts project-relative paths only, so every path it touches is inside
 * that root by construction. The empty path `""` names the root itself (inspect and list only).
 */
export interface ProjectFileSystem {
  /** `lstat` without following links. `undefined` when nothing exists at the path. Other failures throw with a `code`. */
  inspect(relativePath: string): Promise<EntryInfo | undefined>;
  /** The entry names directly inside a real directory (one non-recursive listing, names only). */
  listNames(relativePath: string): Promise<string[]>;
  /** At most `maxBytes` bytes from the start of a regular file, opened without following links. */
  readPrefix(relativePath: string, maxBytes: number): Promise<Uint8Array>;
  /**
   * Read-only digest of the start of a regular file, opened without following links: at most
   * `limit` bytes are hashed (SHA-256) through one fixed buffer, so memory never depends on
   * `limit` or on the file's size. At least one read request is always issued (for one byte when
   * `limit` is 0), so a file that cannot be read fails here whatever its size. `more` says that a
   * byte beyond `limit` exists; that byte is never hashed or kept. Throws with a `code` on failure.
   */
  digest(relativePath: string, limit: number): Promise<FileDigest>;
  /** A non-recursive directory creation. Throws with code `EEXIST` when anything exists at the path. */
  makeDirectory(relativePath: string): Promise<void>;
  /**
   * Writes `bytes` to a new, exclusively created temporary file inside the `.rdd` directory and
   * returns its ownership record. The file is registered as pending as soon as it exists, so a
   * failed write still leaves it removable through {@link pendingTemporaries}.
   */
  writeTemporary(bytes: Uint8Array): Promise<TemporaryRecord>;
  /**
   * `intact` when the record's path still holds a regular file with the recorded device and
   * inode, `absent` when nothing is there, `changed` when something else is.
   */
  verifyTemporary(record: TemporaryRecord): Promise<"intact" | "absent" | "changed">;
  /**
   * Creates a hard link to the temporary file at `targetRelativePath`. Never replaces anything:
   * throws `EEXIST` if the target exists, and `ESTALE` if the temporary file is no longer the one created.
   */
  publish(record: TemporaryRecord, targetRelativePath: string): Promise<void>;
  /**
   * Removes a temporary file this port created and drops its record. Already absent counts as
   * removed. Throws `ESTALE`, removing nothing, when the path no longer holds the file created.
   */
  removeTemporary(record: TemporaryRecord): Promise<void>;
  /** Temporary files this port created and has not removed. */
  pendingTemporaries(): readonly TemporaryRecord[];
}

function fault(code: string, message: string): Error {
  return Object.assign(new Error(message), { code });
}

function typeOf(stat: { isFile(): boolean; isDirectory(): boolean; isSymbolicLink(): boolean }): EntryType {
  if (stat.isSymbolicLink()) return "symbolic";
  if (stat.isDirectory()) return "directory";
  if (stat.isFile()) return "file";
  return "other";
}

const TEMPORARY_DIRECTORY = ".rdd";
/** The file name (no directory) of every temporary file this port creates. Shared so that nothing can drift from it. */
export const TEMPORARY_FILE_NAME = /^init-[0-9a-f]{16}\.tmp$/;

const isTemporaryPath = (value: string): boolean =>
  value.startsWith(`${TEMPORARY_DIRECTORY}/`) && TEMPORARY_FILE_NAME.test(value.slice(TEMPORARY_DIRECTORY.length + 1));

/**
 * True for a name that is safe to use as one segment of a project-relative **read** path. A
 * folder may be called `release 3` or `001-café`; what is refused is whatever could change the
 * meaning of a path: the empty name, `.` and `..`, a separator (`/`, and the platform separator
 * when it differs), NUL, an absolute path, and on Windows a drive letter or UNC prefix. No Unicode
 * normalization and no case folding is applied: a name is used exactly as a listing returned it.
 */
export function isSafeReadSegment(segment: string): boolean {
  if (typeof segment !== "string" || segment === "" || segment === "." || segment === "..") return false;
  if (segment.includes("/") || segment.includes("\0")) return false;
  if (path.sep !== "/" && (segment.includes(path.sep) || segment.includes(":") || segment.startsWith("\\\\"))) return false;
  return !path.isAbsolute(segment);
}

/** Creates the port for `root`, an absolute path. Each port has its own registry of temporary files. */
export function createProjectFileSystem(root: string): ProjectFileSystem {
  if (!path.isAbsolute(root)) throw new Error("the project root must be an absolute path");
  const registry = new Set<TemporaryRecord>();

  /** Joins a project-relative path to the root. The path must be a valid logical path (or `""` when allowed). Used by every write operation. */
  const resolve = (relativePath: string, allowRoot = false): string => {
    if (relativePath === "" && allowRoot) return root;
    if (!isValidLogicalPath(relativePath)) throw new Error(`invalid project path: ${JSON.stringify(relativePath)}`);
    return path.join(root, ...relativePath.split("/"));
  };

  /**
   * Resolves a project-relative **read** path under the containment contract: every segment is a
   * safe read segment, the candidate is built without normalization and must be unchanged by it,
   * and it must lie strictly inside the root. A refusal throws `EINVAL` and touches nothing.
   */
  const resolveRead = (relativePath: string, allowRoot = false): string => {
    const refuse = (): never => {
      throw fault("EINVAL", `invalid project path: ${JSON.stringify(relativePath)}`);
    };
    if (typeof relativePath !== "string") return refuse();
    if (relativePath === "" && allowRoot) return root;
    const segments = relativePath.split("/");
    if (!segments.every(isSafeReadSegment)) return refuse();
    const candidate = (root.endsWith(path.sep) ? root : `${root}${path.sep}`) + segments.join(path.sep);
    if (path.normalize(candidate) !== candidate) return refuse();
    const relative = path.relative(root, candidate);
    if (relative === "" || path.isAbsolute(relative) || relative === ".." || relative.startsWith(`..${path.sep}`)) return refuse();
    return candidate;
  };

  const verify = async (known: TemporaryRecord): Promise<"intact" | "absent" | "changed"> => {
    try {
      const stat = await lstat(resolve(known.path), { bigint: true });
      return stat.isFile() && stat.dev === known.device && stat.ino === known.inode ? "intact" : "changed";
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return "absent";
      throw error;
    }
  };

  const owned = (record: TemporaryRecord): TemporaryRecord => {
    if (!registry.has(record) || !isTemporaryPath(record.path)) throw new Error("not a temporary file of this run");
    return record;
  };

  return {
    async inspect(relativePath) {
      try {
        const stat = await lstat(resolveRead(relativePath, true));
        return { type: typeOf(stat), size: stat.size };
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
        throw error;
      }
    },

    async listNames(relativePath) {
      const target = resolveRead(relativePath, true);
      if (!(await lstat(target)).isDirectory()) throw fault("ENOTDIR", "not a real directory");
      return readdir(target);
    },

    async readPrefix(relativePath, maxBytes) {
      const handle = await open(resolveRead(relativePath), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
      try {
        if (!(await handle.stat()).isFile()) throw fault("EINVAL", "not a regular file");
        const buffer = new Uint8Array(maxBytes);
        let filled = 0;
        while (filled < maxBytes) {
          const { bytesRead } = await handle.read(buffer, filled, maxBytes - filled, filled);
          if (bytesRead === 0) break;
          filled += bytesRead;
        }
        return buffer.subarray(0, filled);
      } finally {
        await handle.close();
      }
    },

    async digest(relativePath, limit) {
      if (!Number.isSafeInteger(limit) || limit < 0) throw new Error("the digest limit must be a non-negative safe integer");
      const handle = await open(resolveRead(relativePath), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
      try {
        if (!(await handle.stat()).isFile()) throw fault("EINVAL", "not a regular file");
        const hash = createHash("sha256");
        const buffer = new Uint8Array(DIGEST_BUFFER_BYTES);
        let position = 0;
        while (position < limit) {
          const { bytesRead } = await handle.read(buffer, 0, Math.min(DIGEST_BUFFER_BYTES, limit - position), position);
          if (bytesRead === 0) break;
          hash.update(buffer.subarray(0, bytesRead));
          position += bytesRead;
        }
        // One more byte is requested, never hashed or kept: it says whether the file goes on, and it
        // is the read request that establishes readability when the limit is 0.
        const { bytesRead: beyond } = await handle.read(buffer, 0, 1, position);
        return { bytes: position, sha256: hash.digest("hex"), more: beyond > 0 };
      } finally {
        await handle.close();
      }
    },

    async makeDirectory(relativePath) {
      await mkdir(resolve(relativePath));
    },

    async writeTemporary(bytes) {
      const relative = `${TEMPORARY_DIRECTORY}/init-${randomBytes(8).toString("hex")}.tmp`;
      const handle = await open(
        resolve(relative),
        constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL | constants.O_NOFOLLOW,
      );
      let record: TemporaryRecord;
      try {
        const stat = await handle.stat({ bigint: true });
        record = Object.freeze({ path: relative, device: stat.dev, inode: stat.ino });
        registry.add(record);
        let written = 0;
        while (written < bytes.length) {
          const { bytesWritten } = await handle.write(bytes, written, bytes.length - written, written);
          written += bytesWritten;
        }
      } finally {
        await handle.close();
      }
      return record;
    },

    async verifyTemporary(record) {
      return verify(owned(record));
    },

    async publish(record, targetRelativePath) {
      const known = owned(record);
      if ((await verify(known)) !== "intact") throw fault("ESTALE", "the temporary file is no longer the one this run created");
      await link(resolve(known.path), resolve(targetRelativePath));
    },

    async removeTemporary(record) {
      const known = owned(record);
      const state = await verify(known);
      if (state === "changed") throw fault("ESTALE", "the file at this path is no longer the one this run created");
      if (state === "intact") {
        try {
          await unlink(resolve(known.path));
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
        }
      }
      registry.delete(known);
    },

    pendingTemporaries() {
      return [...registry];
    },
  };
}

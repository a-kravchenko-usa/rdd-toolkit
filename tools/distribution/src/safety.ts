import type { ArchiveEntry } from "./tar.js";

/** The one top-level directory every entry must be inside. */
export const PACKAGE_ROOT = "package";

/** One reason an archive is unsafe. `entry` is the path as found, escaped for display. */
export interface SafetyViolation {
  readonly code: string;
  readonly entry: string;
  readonly reason: string;
}

export interface SafetyOptions {
  /** Directory entries (paths with the top-level directory) the contract declares. None today. */
  readonly declaredDirectories?: readonly string[];
}

/** A path made printable: control characters and backslashes escaped, quoted. */
export function display(value: string): string {
  return JSON.stringify(value);
}

const NON_REGULAR: Readonly<Record<string, { code: string; what: string }>> = {
  "1": { code: "hard-link", what: "a hard link" },
  "2": { code: "symbolic-link", what: "a symbolic link" },
  "3": { code: "character-device", what: "a character device" },
  "4": { code: "block-device", what: "a block device" },
  "6": { code: "fifo", what: "a FIFO" },
  x: { code: "extension-header", what: "a pax extension header" },
  g: { code: "extension-header", what: "a pax global header" },
  L: { code: "extension-header", what: "a GNU long-name header" },
  K: { code: "extension-header", what: "a GNU long-link header" },
};

function pathProblems(entry: ArchiveEntry): SafetyViolation[] {
  const found: SafetyViolation[] = [];
  const name = display(entry.path);
  const add = (code: string, reason: string): void => void found.push({ code, entry: name, reason });
  const path = entry.path;
  if (!entry.pathIsUtf8) add("path-invalid-utf8", "the name is not valid UTF-8");
  if (entry.pathHasEmbeddedNul || path.includes("\0")) add("path-nul", "the name contains a NUL byte");
  // eslint-disable-next-line no-control-regex
  if (/[\x00-\x1f\x7f]/.test(path.replace(/\0/g, ""))) add("path-control-character", "the name contains a control character");
  if (path.includes("\\")) add("path-backslash", "the name contains a backslash");
  if (path.startsWith("/") || /^[A-Za-z]:/.test(path)) add("path-absolute", "the name is an absolute path");
  const segments = path.split("/");
  if (segments.includes("..")) add("path-traversal", "the name contains a `..` segment");
  if (segments.some((segment, i) => (segment === "" && i < segments.length - 1) || segment === ".")) {
    add("path-unsafe-segment", "the name has an empty or `.` segment");
  }
  if (path !== PACKAGE_ROOT && !path.startsWith(`${PACKAGE_ROOT}/`)) {
    add("path-outside-package", `the name is outside the \`${PACKAGE_ROOT}/\` directory`);
  }
  return found;
}

function typeProblems(entry: ArchiveEntry, options: SafetyOptions): SafetyViolation[] {
  const name = display(entry.path);
  if (entry.type === "0") return [];
  if (entry.type === "5") {
    return options.declaredDirectories?.includes(entry.path.replace(/\/$/, "")) === true
      ? []
      : [{ code: "undeclared-directory", entry: name, reason: "a directory entry the contract does not declare" }];
  }
  const known = NON_REGULAR[entry.type];
  if (known) return [{ code: known.code, entry: name, reason: `the entry is ${known.what}` }];
  return [{ code: "unsupported-entry-type", entry: name, reason: `the entry type ${JSON.stringify(entry.type)} is not allowed` }];
}

function modeProblems(entry: ArchiveEntry): SafetyViolation[] {
  const name = display(entry.path);
  const found: SafetyViolation[] = [];
  const add = (code: string, reason: string): void => void found.push({ code, entry: name, reason });
  if (entry.mode & 0o4000) add("mode-setuid", "the entry has the setuid bit");
  if (entry.mode & 0o2000) add("mode-setgid", "the entry has the setgid bit");
  if (entry.mode & 0o1000) add("mode-sticky", "the entry has the sticky bit");
  if (entry.mode & 0o020) add("mode-group-writable", "the entry is writable by its group");
  if (entry.mode & 0o002) add("mode-world-writable", "the entry is writable by everyone");
  if (entry.uname !== "" || entry.gname !== "" || entry.uid !== 0 || entry.gid !== 0) {
    add("owner-not-neutral", "the entry names an owner (it must have no user or group name, and uid and gid 0)");
  }
  return found;
}

/**
 * The archive-safety rules of FR-008 (plan §4.5 step 2), applied to what the reader found:
 * duplicate, case-colliding and normalization-colliding paths; unsafe path forms; entries outside
 * the one top-level directory; links, devices, FIFOs, extension headers and undeclared directories;
 * special or writable modes; and entries that name an owner. Every violation is returned with the
 * entry and the reason, in entry order.
 */
export function checkArchiveSafety(entries: readonly ArchiveEntry[], options: SafetyOptions = {}): SafetyViolation[] {
  const violations: SafetyViolation[] = [];
  const seen = new Set<string>();
  const byNormalized = new Map<string, string>();
  const byFolded = new Map<string, string>();
  for (const entry of entries) {
    violations.push(...pathProblems(entry), ...typeProblems(entry, options), ...modeProblems(entry));
    const name = display(entry.path);
    if (seen.has(entry.path)) {
      violations.push({ code: "duplicate-path", entry: name, reason: "the path appears more than once" });
      continue;
    }
    seen.add(entry.path);

    const normalized = entry.path.normalize("NFC");
    const sameNormalized = byNormalized.get(normalized);
    if (sameNormalized !== undefined) {
      violations.push({ code: "path-normalization-collision", entry: name, reason: `the name equals ${display(sameNormalized)} after Unicode normalization` });
      continue;
    }
    byNormalized.set(normalized, entry.path);
    const folded = normalized.toLowerCase();
    const sameFolded = byFolded.get(folded);
    if (sameFolded !== undefined) {
      violations.push({ code: "path-case-collision", entry: name, reason: `the name differs from ${display(sameFolded)} only by letter case` });
      continue;
    }
    byFolded.set(folded, entry.path);
  }
  return violations;
}

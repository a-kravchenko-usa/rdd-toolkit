// Story v2.2/005, plan PD-6 (FR-004, FR-025): the launcher's record and the rule of its name. Pure: no file, no process, no platform. The record is local to the user and the machine and
// holds exactly these fields: no credential, token, session, capability, port or address.

export const RECORD_FORMAT = 1;
/** A record larger than this is not one Studio wrote. */
export const RECORD_BYTES = 16 * 1024;
export const NAME_LIMIT = 60;
/** The executable search path a launcher records: at most these entries and this size. */
export const PATH_ENTRIES = 64;
export const PATH_BYTES = 4 * 1024;

/** The built-in icons shipped with the Toolkit (Story v2.2/005, approved Sandbox); the first is the default. */
export const BUILTIN_ICONS = ["studio", "compass", "leaf", "mountains", "wave", "bolt", "cube", "plane", "gear"] as const;
export const DEFAULT_ICON = BUILTIN_ICONS[0];

/** The bounds of an uploaded icon (FR-005, PD-10), and how it crosses the channel: pieces of at most 256 KiB, in binary frames of these kinds. */
export const ICON_BYTES = 5 * 1024 * 1024;
export const ICON_MIN = 256;
export const ICON_MAX = 4096;
export const ICON_PIECE = 256 * 1024;
/** Page to server, after `launcher-icon-begin`. */
export const ICON_UPLOAD_FRAME = 19;
/** Server to page, after `launcher-icon-data`: the icon of the launcher that exists. */
export const ICON_PICTURE_FRAME = 4;
export type IconRefusal = "not-png" | "incomplete" | "animated" | "too-many-bytes" | "not-square" | "too-small" | "too-large";

export type IconChoice = { readonly kind: "default" } | { readonly kind: "builtin"; readonly id: string } | { readonly kind: "upload" };

export interface LauncherRecord {
  readonly format: typeof RECORD_FORMAT;
  readonly id: string;
  /** The project's canonical root. */
  readonly root: string;
  readonly name: string;
  readonly icon: IconChoice;
  /** The file or bundle name inside the one fixed folder. */
  readonly item: string;
  readonly node: string;
  /** Only for Homebrew's stable Node.js path (PD-17): the major version the record stands for. */
  readonly nodeMajor?: number;
  readonly toolkit: string;
  readonly path: string;
  readonly created: string;
}

const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
/** Control characters, line and paragraph separators, and the bidirectional controls that can make a name read as another. */
const FORBIDDEN = /[\p{Cc}\u2028\u2029\u202a-\u202e\u2066-\u2069]/u;

export type NameRefusal = "empty" | "too-long" | "control";

/** The name the user's text stands for (trimmed), or why it is none (FR-004). The name is data: it is never used as typed as a file name, a command or markup. */
export function launcherName(text: string): { readonly name: string } | { readonly refused: NameRefusal } {
  const name = text.trim();
  if (name.length === 0) return { refused: "empty" };
  if (FORBIDDEN.test(name) || LONE_SURROGATE.test(name)) return { refused: "control" };
  if ([...name].length > NAME_LIMIT) return { refused: "too-long" };
  return { name };
}

const HEX_32 = /^[0-9a-f]{32}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const BUILTIN = /^[a-z][a-z0-9-]{0,31}$/;
const absolute = (value: unknown): value is string => typeof value === "string" && value.startsWith("/") && value.length <= 4096 && !FORBIDDEN.test(value) && !LONE_SURROGATE.test(value);

const keysAre = (value: Record<string, unknown>, keys: readonly string[]): boolean => Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));

function iconOf(value: unknown): IconChoice | undefined {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return undefined;
  const icon = value as Record<string, unknown>;
  if (icon["kind"] === "default" || icon["kind"] === "upload") return keysAre(icon, ["kind"]) ? { kind: icon["kind"] } : undefined;
  const id = icon["id"];
  return icon["kind"] === "builtin" && keysAre(icon, ["kind", "id"]) && typeof id === "string" && BUILTIN.test(id) ? { kind: "builtin", id } : undefined;
}

/** A search path reduced to absolute entries without control characters, within the recorded bounds. */
export function recordedPath(path: string): string {
  const kept: string[] = [];
  let bytes = 0;
  for (const entry of path.split(":")) {
    if (!absolute(entry) || kept.includes(entry)) continue;
    const size = new TextEncoder().encode(entry).length + (kept.length > 0 ? 1 : 0);
    if (kept.length >= PATH_ENTRIES || bytes + size > PATH_BYTES) break;
    kept.push(entry);
    bytes += size;
  }
  return kept.join(":");
}

export type ParsedRecord = { readonly status: "record"; readonly record: LauncherRecord } | { readonly status: "unsupported" } | { readonly status: "unreadable" };

/** Reads a record Studio wrote, strictly: exactly these keys, bounded values. A record of another format is `unsupported`; anything else is `unreadable`. */
export function parseLauncherRecord(text: string): ParsedRecord {
  const unreadable: ParsedRecord = { status: "unreadable" };
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return unreadable;
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return unreadable;
  const record = value as Record<string, unknown>;
  const format = record["format"];
  if (typeof format === "number" && format !== RECORD_FORMAT) return { status: "unsupported" };
  const keys = ["format", "id", "root", "name", "icon", "item", "node", "toolkit", "path", "created", ...(Object.hasOwn(record, "nodeMajor") ? ["nodeMajor"] : [])];
  if (format !== RECORD_FORMAT || !keysAre(record, keys)) return unreadable;
  const { id, root, name, item, node, nodeMajor, toolkit, path, created } = record;
  if (nodeMajor !== undefined && !(typeof nodeMajor === "number" && Number.isInteger(nodeMajor) && nodeMajor > 0 && nodeMajor < 1000)) return unreadable;
  const icon = iconOf(record["icon"]);
  const named = typeof name === "string" ? launcherName(name) : undefined;
  if (typeof id !== "string" || !HEX_32.test(id) || icon === undefined || named === undefined || !("name" in named) || named.name !== name) return unreadable;
  if (!absolute(root) || !absolute(node) || !absolute(toolkit)) return unreadable;
  if (typeof item !== "string" || item.length === 0 || item.length > 255 || item.includes("/") || item.startsWith(".") || FORBIDDEN.test(item)) return unreadable;
  if (typeof path !== "string" || recordedPath(path) !== path) return unreadable;
  if (typeof created !== "string" || !DATE.test(created)) return unreadable;
  return { status: "record", record: { format: RECORD_FORMAT, id, root, name: named.name, icon, item, node, ...(nodeMajor === undefined ? {} : { nodeMajor }), toolkit, path, created } };
}

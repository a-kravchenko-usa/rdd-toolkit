import { createHash } from "node:crypto";
import { lstat, readFile, readdir, readlink } from "node:fs/promises";
import path from "node:path";

/**
 * Development-only check of a project's preparation record (`rdd-preparation/RECORD.md`) against the
 * record format of the methodology (section 7.10), including its state against the file system. It
 * never prints a cell's content; findings name a code and a row identity.
 */

export interface PreparationFinding {
  code: string;
  location: string;
}

const STATES = ["approved", "planned", "moved", "reversed", "invalidated"];
const CATEGORIES = ["a", "b", "c", "d", "e"];
const SCOPES = ["relocation", "reversal"];
const TYPES = ["file", "link", "directory"];

/** The plain-text encoding of a cell: `%`, `|`, a backtick, a backslash and every control character as `%XX` per UTF-8 byte. */
export function encodeCell(text: string): string {
  let out = "";
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (ch === "%" || ch === "|" || ch === "`" || ch === "\\" || code < 0x20 || code === 0x7f) {
      for (const byte of Buffer.from(ch, "utf8")) out += `%${byte.toString(16).toUpperCase().padStart(2, "0")}`;
    } else out += ch;
  }
  return out;
}

/** The exact inverse of {@link encodeCell}; `undefined` for a cell that is not validly encoded. */
export function decodeCell(cell: string): string | undefined {
  if (/%(?![0-9A-F]{2})/.test(cell)) return undefined;
  const bytes: number[] = [];
  for (let i = 0; i < cell.length; ) {
    if (cell[i] === "%") {
      bytes.push(parseInt(cell.slice(i + 1, i + 3), 16));
      i += 3;
    } else {
      const ch = String.fromCodePoint(cell.codePointAt(i) ?? 0);
      bytes.push(...Buffer.from(ch, "utf8"));
      i += ch.length;
    }
  }
  const decoded = Buffer.from(bytes).toString("utf8");
  return encodeCell(decoded) === cell ? decoded : undefined;
}

const sha256 = (bytes: Uint8Array | string): string => createHash("sha256").update(bytes).digest("hex");

/** The digest of the record format: a file's bytes, a link's target text, or a directory's listing (recursive). */
export async function entryDigest(full: string): Promise<{ type: string; digest: string } | undefined> {
  let stat;
  try {
    stat = await lstat(full);
  } catch {
    return undefined;
  }
  if (stat.isSymbolicLink()) return { type: "link", digest: sha256(await readlink(full)) };
  if (stat.isFile()) return { type: "file", digest: sha256(await readFile(full)) };
  if (!stat.isDirectory()) return undefined;
  const names = (await readdir(full)).sort((a, b) => Buffer.compare(Buffer.from(a), Buffer.from(b)));
  const lines: Buffer[] = [];
  for (const name of names) {
    const inner = await entryDigest(path.join(full, name));
    if (inner === undefined) return undefined;
    lines.push(Buffer.concat([Buffer.from(name), Buffer.from([0]), Buffer.from(inner.type), Buffer.from([0]), Buffer.from(inner.digest), Buffer.from("\n")]));
  }
  return { type: "directory", digest: sha256(Buffer.concat(lines)) };
}

function table(lines: string[], heading: string): string[][] {
  const start = lines.findIndex((line) => line.trim() === heading);
  if (start < 0) return [];
  const rows: string[][] = [];
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i] ?? "";
    if (line.startsWith("## ")) break;
    if (line.startsWith("|") && !line.startsWith("|---") && !/^\| ID /.test(line)) rows.push(line.slice(1, line.endsWith("|") ? -1 : undefined).split("|").map((cell) => cell.trim()));
  }
  return rows;
}

export async function checkPreparationRecord(project: string): Promise<PreparationFinding[]> {
  const findings: PreparationFinding[] = [];
  let text: string;
  try {
    text = await readFile(path.join(project, "rdd-preparation", "RECORD.md"), "utf8");
  } catch {
    return findings;
  }
  const at = (code: string, location: string): void => void findings.push({ code, location });
  const lines = text.split("\n");
  if (lines[0] !== "# Preparation record") at("prep-header", "line 1");
  if (!/^Procedure: \S/.test(lines[1] ?? "")) at("prep-header", "Procedure");
  if (!/^Procedure SHA-256: [0-9a-f]{64}$/.test(lines[2] ?? "")) at("prep-header", "Procedure SHA-256");
  if (!/^Resume: \S/.test(lines[3] ?? "")) at("prep-header", "Resume");

  const rows = table(lines, "## Relocations");
  const seen: string[] = [];
  const states: string[] = [];
  for (const row of rows) {
    const [id = "", category = "", original = "", type = "", digest = "", moved = "", state = "", approval = "", date = "", note = ""] = row;
    const where = id || "(row)";
    if (row.length !== 10) {
      at("prep-columns", where);
      continue;
    }
    if (!/^P-\d{3}$/.test(id)) at("prep-id", where);
    if (seen.includes(id) || (seen.length > 0 && id < (seen[seen.length - 1] ?? ""))) at("prep-id-order", where);
    seen.push(id);
    states.push(state);
    for (const [name, cell] of [["original", original], ["moved", moved], ["approval", approval], ["note", note]] as const) {
      if (/[`\\]/.test(cell) || decodeCell(cell) === undefined) at(`prep-cell-${name}`, where);
    }
    if (!CATEGORIES.includes(category)) at("prep-category", where);
    if (!TYPES.includes(type)) at("prep-type", where);
    if (!STATES.includes(state)) at("prep-state", where);
    if (!/^[0-9a-f]{64}$/.test(digest)) at("prep-digest", where);
    if (approval === "" || approval === "-") at("prep-approval", where);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) at("prep-date", where);
    const dest = decodeCell(moved) ?? "";
    const orig = decodeCell(original) ?? "";
    if (!new RegExp(`^rdd-preparation/relocated/${id}-[A-Za-z0-9_][^/]*$`).test(dest)) at("prep-destination", where);
    // A reason belongs in `Note`, which is `-` when empty; only an invalidated row must give one.
    if (state === "invalidated" && (note === "-" || note === "")) at("prep-note", where);
    if (note === "") at("prep-note", where);
    // The state against the file system.
    if (!STATES.includes(state) || orig === "" || dest === "") continue;
    const origNow = await entryDigest(path.join(project, ...orig.split("/")));
    const destNow = await entryDigest(path.join(project, ...dest.split("/")));
    if (state === "approved" && (origNow === undefined || destNow !== undefined || origNow.digest !== digest || origNow.type !== type)) at("prep-state-mismatch", `${where} approved`);
    if (state === "planned") {
      const notMoved = origNow !== undefined && destNow === undefined;
      const moveDone = origNow === undefined && destNow !== undefined;
      if (!(notMoved || moveDone)) at("prep-state-mismatch", `${where} planned`);
      else if ((notMoved ? origNow : destNow)?.digest !== digest) at("prep-state-mismatch", `${where} planned digest`);
    }
    if (state === "moved" && (origNow !== undefined || destNow === undefined || destNow.digest !== digest)) at("prep-state-mismatch", `${where} moved`);
    if (state === "reversed" && (origNow === undefined || destNow !== undefined)) at("prep-state-mismatch", `${where} reversed`);
    if (state === "invalidated" && destNow !== undefined) at("prep-state-mismatch", `${where} invalidated`);
  }
  // At most one planned row; items proceed in ID order (no approved row before a planned or moved one).
  if (states.filter((s) => s === "planned").length > 1) at("prep-order", "more than one planned row");
  states.forEach((s, i) => {
    if ((s === "planned" || s === "moved") && states.slice(0, i).includes("approved")) at("prep-order", `${seen[i] ?? ""} follows an approved row`);
  });

  // The Product Owner's coordination confirmations (section 7.10, F-2): one row per session and scope, in order.
  const confirmations = table(lines, "## Confirmations");
  const confirmationIds: string[] = [];
  const sessions: string[] = [];
  const scopesGiven: string[] = [];
  for (const row of confirmations) {
    const [id = "", scope = "", session = "", confirmation = "", date = ""] = row;
    const where = id || "(row)";
    if (row.length !== 5) {
      at("prep-confirmation-columns", where);
      continue;
    }
    if (!/^C-\d{3}$/.test(id)) at("prep-confirmation-id", where);
    if (confirmationIds.includes(id) || (confirmationIds.length > 0 && id < (confirmationIds[confirmationIds.length - 1] ?? ""))) at("prep-confirmation-id-order", where);
    confirmationIds.push(id);
    if (!SCOPES.includes(scope)) at("prep-confirmation-scope", where);
    const decodedSession = decodeCell(session);
    if (decodedSession === undefined || !/^\S+$/.test(decodedSession) || session === "-") at("prep-confirmation-session", where);
    else if (sessions.includes(`${scope}\0${session}`)) at("prep-confirmation-session-reused", where);
    else sessions.push(`${scope}\0${session}`);
    scopesGiven.push(scope);
    for (const cell of [session, confirmation]) {
      if (/[`\\]/.test(cell) || decodeCell(cell) === undefined) at("prep-confirmation-cell", where);
    }
    if (confirmation === "" || confirmation === "-") at("prep-confirmation-text", where);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) at("prep-confirmation-date", where);
  }
  // A relocation or a reversal needs a confirmation of its scope (whose session cannot be told from the file system).
  if (states.some((s) => s === "planned" || s === "moved" || s === "reversed") && !scopesGiven.includes("relocation")) at("prep-confirmation-missing", "relocation");
  if (states.includes("reversed") && !scopesGiven.includes("reversal")) at("prep-confirmation-missing", "reversal");

  const helpers = table(lines, "## Helpers");
  for (const row of helpers) {
    const [id = "", p = "", , digest = "", approval = "", date = ""] = row;
    if (!/^H-\d{3}$/.test(id)) at("prep-helper-id", id || "(row)");
    if (!/^rdd-preparation\/helpers\/[^/]+$/.test(decodeCell(p) ?? "")) at("prep-helper-path", id);
    if (!/^[0-9a-f]{64}$/.test(digest)) at("prep-helper-digest", id);
    else {
      const now = await entryDigest(path.join(project, ...(decodeCell(p) ?? "").split("/")));
      if (now !== undefined && now.digest !== digest) at("prep-helper-changed", id);
    }
    if (approval === "" || approval === "-") at("prep-helper-approval", id);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) at("prep-helper-date", id);
  }
  return findings;
}

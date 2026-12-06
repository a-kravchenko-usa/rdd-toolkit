import { isMethodologyVersion } from "@rdd-toolkit/methodology";

/** One methodology version ever assigned, with the identity digest of the resource set it denotes. */
export interface LedgerEntry {
  readonly version: string;
  readonly identity: string;
}

export interface Ledger {
  readonly versions: readonly LedgerEntry[];
}

export class LedgerFormatError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "LedgerFormatError";
  }
}

const IDENTITY = /^[0-9a-f]{64}$/;

/** Orders two `MAJOR.MINOR.PATCH` versions by semantic-version precedence. */
export function compareVersions(a: string, b: string): number {
  const left = a.split(".").map((part) => BigInt(part));
  const right = b.split(".").map((part) => BigInt(part));
  for (let i = 0; i < 3; i++) {
    const x = left[i] as bigint;
    const y = right[i] as bigint;
    if (x < y) return -1;
    if (x > y) return 1;
  }
  return 0;
}

function plainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function shown(value: unknown): string {
  const text = JSON.stringify(typeof value === "string" ? value : (JSON.stringify(value) ?? String(value)));
  return text.length > 80 ? `${text.slice(0, 77)}..."` : text;
}

function validate(value: unknown): Ledger {
  if (!plainObject(value)) throw new LedgerFormatError("ledger is not an object");
  const keys = Object.keys(value);
  if (!keys.includes("versions")) throw new LedgerFormatError('ledger is missing "versions"');
  for (const key of keys) if (key !== "versions") throw new LedgerFormatError(`ledger has an unknown field ${shown(key)}`);
  const list = value["versions"];
  if (!Array.isArray(list)) throw new LedgerFormatError("versions is not an array");

  const entries: LedgerEntry[] = [];
  list.forEach((item: unknown, index) => {
    const where = `versions[${index}]`;
    if (!plainObject(item)) throw new LedgerFormatError(`${where} is not an object`);
    for (const key of ["version", "identity"]) {
      if (!Object.keys(item).includes(key)) throw new LedgerFormatError(`${where} is missing "${key}"`);
    }
    for (const key of Object.keys(item)) {
      if (key !== "version" && key !== "identity") throw new LedgerFormatError(`${where} has an unknown field ${shown(key)}`);
    }
    const { version, identity } = item;
    if (!isMethodologyVersion(version)) throw new LedgerFormatError(`${where} has a malformed version: ${shown(version)}`);
    if (typeof identity !== "string" || !IDENTITY.test(identity)) {
      throw new LedgerFormatError(`version ${shown(version)} has a malformed identity digest`);
    }
    const previous = entries[entries.length - 1];
    if (previous !== undefined) {
      const order = compareVersions(previous.version, version);
      if (order === 0) throw new LedgerFormatError(`version ${shown(version)} is listed twice`);
      if (order > 0) throw new LedgerFormatError(`versions are not sorted: ${shown(version)} follows ${shown(previous.version)}`);
    }
    entries.push({ version, identity });
  });
  return { versions: entries };
}

/** Strictly validates ledger text. Throws {@link LedgerFormatError} naming the first problem. */
export function parseLedger(text: string): Ledger {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new LedgerFormatError("ledger is not valid JSON");
  }
  return validate(value);
}

/** Deterministic serialization: fixed key order, two-space indentation and a final LF. */
export function serializeLedger(ledger: Ledger): string {
  const valid = validate(ledger);
  return `${JSON.stringify({ versions: valid.versions.map((e) => ({ version: e.version, identity: e.identity })) }, null, 2)}\n`;
}

/** The ledger with one more entry, in precedence order. The version must not be recorded yet. */
export function withEntry(ledger: Ledger, entry: LedgerEntry): Ledger {
  if (ledger.versions.some((e) => e.version === entry.version)) {
    throw new RangeError(`version ${entry.version} is already recorded`);
  }
  return { versions: [...ledger.versions, entry].sort((a, b) => compareVersions(a.version, b.version)) };
}

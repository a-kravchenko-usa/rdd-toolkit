import { ACCEPTED_UPDATE_LOCATION_SETS, RESOURCE_KINDS, isValidLogicalPath, parseManifest, updateLocationSetIdentity } from "@rdd-toolkit/methodology";
import type { ResourceKind, UpdateLocation } from "@rdd-toolkit/methodology";

/** The file name of the development-only record of accepted location sets, beside the manifest. */
export const LOCATION_RECORD_NAME = "update-location-record.json";

/** One accepted location set: its identity and the inventory a human reviewed and approved. */
export interface LocationSet {
  readonly identity: string;
  readonly locations: readonly UpdateLocation[];
}

/** The append-only record of every location set the Product Owner has approved, oldest first. */
export interface LocationRecord {
  readonly locationSets: readonly LocationSet[];
}

export class LocationRecordFormatError extends Error {
  constructor(reason: string) {
    super(reason);
    this.name = "LocationRecordFormatError";
  }
}

const IDENTITY = /^[0-9a-f]{64}$/;

function plainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function exactKeys(value: Record<string, unknown>, expected: readonly string[], where: string): void {
  const keys = Object.keys(value);
  for (const key of keys) {
    if (!expected.includes(key)) throw new LocationRecordFormatError(`${where} has an unknown field ${JSON.stringify(key)}`);
  }
  for (const key of expected) {
    if (!keys.includes(key)) throw new LocationRecordFormatError(`${where} lacks the field ${JSON.stringify(key)}`);
  }
}

/** Parses the record strictly: exact fields, valid identities, valid paths and kinds, inventories sorted without duplicates. */
export function parseLocationRecord(text: string): LocationRecord {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new LocationRecordFormatError("it is not valid JSON");
  }
  if (!plainObject(value)) throw new LocationRecordFormatError("it is not an object");
  exactKeys(value, ["locationSets"], "the record");
  const sets = value["locationSets"];
  if (!Array.isArray(sets)) throw new LocationRecordFormatError("locationSets is not a list");
  const result: LocationSet[] = [];
  for (const [index, set] of sets.entries()) {
    const where = `location set ${index + 1}`;
    if (!plainObject(set)) throw new LocationRecordFormatError(`${where} is not an object`);
    exactKeys(set, ["identity", "locations"], where);
    const identity = set["identity"];
    if (typeof identity !== "string" || !IDENTITY.test(identity)) throw new LocationRecordFormatError(`${where} has an invalid identity`);
    const locations = set["locations"];
    if (!Array.isArray(locations)) throw new LocationRecordFormatError(`${where} has no list of locations`);
    const parsed: UpdateLocation[] = [];
    for (const location of locations) {
      if (!plainObject(location)) throw new LocationRecordFormatError(`${where} has a location that is not an object`);
      exactKeys(location, ["path", "kind"], `a location of ${where}`);
      const locationPath = location["path"];
      const kind = location["kind"];
      if (typeof locationPath !== "string" || !isValidLogicalPath(locationPath)) throw new LocationRecordFormatError(`${where} has an invalid path`);
      if (typeof kind !== "string" || !(RESOURCE_KINDS as readonly string[]).includes(kind)) throw new LocationRecordFormatError(`${where} has an invalid kind`);
      const previous = parsed[parsed.length - 1];
      if (previous !== undefined && !(previous.path < locationPath)) throw new LocationRecordFormatError(`${where} is not sorted by path without duplicates`);
      parsed.push({ path: locationPath, kind: kind as ResourceKind });
    }
    result.push({ identity, locations: parsed });
  }
  return { locationSets: result };
}

/** A way in which the accepted list and the record disagree. */
export interface LocationRecordFinding {
  readonly subject: string;
  readonly message: string;
}

/**
 * Checks the record against the runtime list of accepted identities: the same identities in the
 * same order, and every inventory recomputing to its own identity. Nothing is read or modified.
 */
export function checkLocationRecord(record: LocationRecord, accepted: readonly string[]): LocationRecordFinding[] {
  const findings: LocationRecordFinding[] = [];
  const recorded = record.locationSets.map((set) => set.identity);
  if (recorded.length !== accepted.length || recorded.some((identity, index) => identity !== accepted[index])) {
    findings.push({ subject: "list", message: "the accepted identities and the record's identities differ" });
  }
  for (const set of record.locationSets) {
    if (updateLocationSetIdentity(set.locations) !== set.identity) findings.push({ subject: set.identity, message: "the inventory does not recompute to its identity" });
  }
  return findings;
}

export interface DescribeInput {
  /** The text of the bundled `manifest.json`. */
  readonly manifestText: string;
  /** The text of the record, or `undefined` when there is none. */
  readonly recordText: string | undefined;
  /** The identities that the Toolkit accepts at run time. */
  readonly accepted: readonly string[];
}

export interface Description {
  readonly text: string;
  readonly accepted: boolean;
}

/**
 * Describes the location set of a distribution for the Product Owner's review: its inventory, its
 * identity, whether the Toolkit accepts it, and, when it does not, what was added, removed or
 * re-kinded relative to the latest approved inventory. Pure: nothing is read or written.
 */
export function describeLocations(input: DescribeInput): Description {
  const manifest = parseManifest(input.manifestText);
  const bundled: UpdateLocation[] = manifest.resources.map((entry) => ({ path: entry.path, kind: entry.kind }));
  const identity = updateLocationSetIdentity(bundled);
  const accepted = input.accepted.includes(identity);
  const lines: string[] = ["Locations of the bundled methodology:"];
  for (const location of bundled) lines.push(`  ${location.path}  ${location.kind}`);
  lines.push(`Identity: ${identity}`, `Accepted: ${accepted ? "yes" : "no"}`);
  if (!accepted) {
    const record = input.recordText === undefined ? undefined : parseLocationRecord(input.recordText);
    const latest = record?.locationSets[record.locationSets.length - 1];
    if (latest === undefined) {
      lines.push("No accepted inventory is recorded to compare with.");
    } else {
      lines.push(`Compared with the latest accepted inventory (${latest.identity}):`);
      const before = new Map(latest.locations.map((location) => [location.path, location.kind] as const));
      const after = new Map(bundled.map((location) => [location.path, location.kind] as const));
      const changes: Array<{ path: string; line: string }> = [];
      for (const [locationPath, kind] of after) {
        const old = before.get(locationPath);
        if (old === undefined) changes.push({ path: locationPath, line: `  added ${locationPath} ${kind}` });
        else if (old !== kind) changes.push({ path: locationPath, line: `  kind-changed ${locationPath} ${old} -> ${kind}` });
      }
      for (const [locationPath, kind] of before) {
        if (!after.has(locationPath)) changes.push({ path: locationPath, line: `  removed ${locationPath} ${kind}` });
      }
      changes.sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0));
      lines.push(...(changes.length === 0 ? ["  no differences"] : changes.map((change) => change.line)));
    }
  }
  return { text: `${lines.join("\n")}\n`, accepted };
}

/** The identities the Toolkit accepts at run time, for the command line. */
export const RUNTIME_ACCEPTED: readonly string[] = ACCEPTED_UPDATE_LOCATION_SETS;

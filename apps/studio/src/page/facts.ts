// The page's acceptance of the project's recorded facts (Story v2/009, plan section 2.5; the facts themselves are the presentation package's since Story v3/005, Slice 10): a pure reducer over the `records` message of the live
// channel, with no browser, no timer and no storage. The server sends only closed state terms, counts, booleans and reason classes by path
// (never a document text, a `Name` or an annotation); the page accepts a message only when every field is in its closed set and keeps what it held
// when a message does not fit: a malformed message is the server's defect and is never turned into an invented state. A later `records` message
// replaces the facts wholly, so a failed reading (`failed`, a reason class) leaves no earlier value behind (FR-021). Nothing is stored.
//
// The closed sets are the presentation package's (Story v3/005, Slice 7): they are the `S2` rules of the snapshot contract, and a message is
// accepted through `validateSnapshot`. What the page draws is drawn from a snapshot of the observed view and these records.

import { snapshotOf, validateSnapshot } from "@rdd-toolkit/presentation/snapshot";
import type { RecordsMessage, Snapshot } from "@rdd-toolkit/presentation/snapshot";
import { factsOf } from "@rdd-toolkit/presentation/world";
import type { Facts } from "@rdd-toolkit/presentation/world";
import type { ObservationView } from "./observation";

/** The records as the page holds them: the last message that fit, or `pending` before any. */
export type HeldRecords = Snapshot["records"];

export const initialRecords = (): HeldRecords => ({ type: "records", status: "pending" });

const NO_VERSIONS = { declared: null, bundled: null } as const;

/** The message, when it is a `records` message that fits the closed sets; `undefined` otherwise (nothing is partly adopted). `pending` is the page's own word and no message. */
function accepted(message: unknown): RecordsMessage | undefined {
  if (typeof message !== "object" || message === null || Array.isArray(message)) return undefined;
  const candidate = message as RecordsMessage | { type?: unknown; status?: unknown };
  if (candidate.type !== "records" || candidate.status === "pending") return undefined;
  const records = message as RecordsMessage;
  return validateSnapshot(snapshotOf(undefined, records, NO_VERSIONS)).length === 0 ? records : undefined;
}

/** Applies a `records` message to the held records; anything that is not one, or does not fit, leaves them as they were. */
export function reduceRecords(previous: HeldRecords, message: unknown): HeldRecords {
  return accepted(message) ?? previous;
}

/** Applies a `records` message; anything that is not one, or does not fit, leaves the facts as they were. */
export function reduceFacts(previous: Facts, message: unknown): Facts {
  const records = accepted(message);
  return records === undefined ? previous : factsOf(records);
}

/** The snapshot of what the page holds (FR-011), or `undefined` while the observation has given it no `knowledge` area. The page is told neither methodology version. */
export function pageSnapshot(view: ObservationView, records: HeldRecords): Snapshot | undefined {
  const area = view.areas.find((candidate) => candidate.name === "knowledge")?.view;
  return area === undefined ? undefined : snapshotOf(area, records.status === "pending" ? "pending" : records, NO_VERSIONS);
}


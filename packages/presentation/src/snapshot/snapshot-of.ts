import type { AreaView, RecordsMessage, Snapshot, SnapshotRecords } from "@rdd-toolkit/core/browser";

const PENDING: SnapshotRecords = Object.freeze({ type: "records", status: "pending" });

/**
 * The snapshot of what a producer has observed and been told (Story v3/005, Slice 7; FR-011, plan-contracts §4).
 *
 * - `observed` is the `knowledge` area. `undefined` means the observation reports no such area, which is `{ presence: "absent" }`.
 * - `records` is the records message, or `"pending"` while none has been received.
 * - `methodology` names the two versions where the producer knows them, each `null` where it does not. `development` is not an input:
 *   it is the records' own fact when they were read and `null`, unknown, otherwise. `declared` belongs to a reading, so it is `null`
 *   unless the records were read.
 *
 * The area and the records are placed in the snapshot as they are given: nothing is copied, repaired or completed.
 */
export function snapshotOf(observed: AreaView | undefined, records: RecordsMessage | "pending", methodology: { readonly declared: string | null; readonly bundled: string | null }): Snapshot {
  const held = records === "pending" ? PENDING : records;
  const read = held.status === "read";
  return {
    snapshot: 1,
    methodology: {
      declared: read ? methodology.declared : null,
      bundled: methodology.bundled,
      development: held.status === "read" ? held.development : null,
    },
    knowledge: observed ?? { presence: "absent" },
    records: held,
  };
}

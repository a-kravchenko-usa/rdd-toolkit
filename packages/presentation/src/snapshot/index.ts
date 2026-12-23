/**
 * The entry `@rdd-toolkit/presentation/snapshot`: the contract `snapshot` 1 (Story v3/005, Slice 7; plan-contracts §4).
 *
 * The types and `deriveSnapshot` are Core's own, compiled into the package from their one source; the rules, `validateSnapshot` and
 * `snapshotOf` are this package's. Browser-safe and Node-safe: no DOM, no React, no file access, no network and no clock.
 */
export { deriveSnapshot } from "@rdd-toolkit/core/browser";
export type {
  AreaView,
  AreaViewNode,
  DateFact,
  DeriveSnapshotOptions,
  IncompleteWire,
  PartFact,
  ProjectFile,
  ReasonClass,
  RecordsMessage,
  RegistryFact,
  Snapshot,
  SnapshotRecords,
  StoryFact,
  SuperstoryFact,
  Term,
  VersionFact,
  WirePresence,
  WireType,
} from "@rdd-toolkit/core/browser";
export { snapshotOf } from "./snapshot-of.js";
export { SNAPSHOT_RULES, validateSnapshot } from "./validate.js";
export type { Problem } from "./validate.js";

/**
 * The browser-safe entry `@rdd-toolkit/methodology/records` (v3/005, plan-contracts §7.1, D-6): the record contract
 * data and its selection, the logical-path and version rules, and the resource kinds. Every module it reaches is pure:
 * no `node:` import, no file access and nothing evaluated from the module's location. It adds no name to the package:
 * the `"."` barrel exports the same bindings, and Node code keeps importing `"."`.
 */

export { RECORD_CONTRACT_SETS } from "./contracts.js";
export { selectRecordContractSet } from "./format.js";
export type { HeadingAnchor, RecordContractSet, RegistryContract, StateTableContract, SuperstoryContract } from "./format.js";
export { fromStoragePath, isMethodologyVersion, isValidLogicalPath, toStoragePath } from "../paths.js";
export { RESOURCE_KINDS } from "../resource-kinds.js";
export type { ResourceKind } from "../resource-kinds.js";

// The shape only, for Core's declarations in a browser build. `methodologyLocation` itself stays outside this entry (Story v3/005).
export type { MethodologyLocation } from "../location.js";

export const packageName = "@rdd-toolkit/methodology";

export { sha256Hex } from "./checksum.js";
export { methodologyLocation } from "./location.js";
export type { MethodologyLocation } from "./location.js";
export { ManifestFormatError, RESOURCE_KINDS, parseManifest, resourceSetIdentity, serializeManifest } from "./manifest.js";
export type { Manifest, ManifestEntry, ResourceKind } from "./manifest.js";
export { fromStoragePath, isMethodologyVersion, isValidLogicalPath, toStoragePath } from "./paths.js";
export {
  STRUCTURE_RULES_FORMAT,
  StructureRuleFormatError,
  parseStructureRuleCatalog,
  selectStructureRuleSet,
  structureRuleSetIdentity,
} from "./structure/format.js";
export type { StructureDirectoryRule, StructureEntryRule, StructureFileRule, StructureRuleSet } from "./structure/format.js";
export { STRUCTURE_RULE_SETS } from "./structure/rule-sets.js";
export { RECORD_CONTRACT_SETS } from "./records/contracts.js";
export { selectRecordContractSet } from "./records/format.js";
export type { HeadingAnchor, RecordContractSet, RegistryContract, StateTableContract } from "./records/format.js";
export { ACCEPTED_UPDATE_LOCATION_SETS } from "./update/accepted-locations.js";
export { updateLocationSetIdentity } from "./update/locations.js";
export type { UpdateLocation } from "./update/locations.js";

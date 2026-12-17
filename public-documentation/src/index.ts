/**
 * The public Documentation package entry (Story v3/004): the format version 1 contract (FORMAT.md), its validator and
 * the asset inventory. Pure: it imports no `node:` module and touches no filesystem, network or process.
 */
export { formatVersion, hierarchyOf, modelOf } from "./format.js";
export type { Documentation, NavigationPage, NavigationSection, Reader } from "./format.js";
export { assetInventory } from "./inventory.js";
export type { Placeholder } from "./inventory.js";
export { buildModel, root } from "./model.js";
export type { Crumb, DocPage, DocsModel, Entry, Hierarchy, HomeEntry, NavNode, Neighbor, PageEntry, SectionEntry } from "./model.js";
export { validate } from "./validate.js";
export type { DocumentationInput, Problem } from "./validate.js";

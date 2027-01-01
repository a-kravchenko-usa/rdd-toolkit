import type { CountOfDocuments } from "./outline.js";

// THE WORKBENCH'S OWN SENTENCES ABOUT A PROJECT (Story v3.2/002, plan 3.8; FR-012): said under the very conditions of the world's, and naming nothing of it. A sentence that names nothing of the world
// is the world's own and stands there.

export const AREA_NAMES = { ongoing: "Ongoing", fundamental: "Fundamental" } as const;

/** Why an area's entries are not shown. */
export const areaMissing = (name: string, why: string): string => `${name} cannot be shown: ${why}.`;
/** The observation stopped at its limit (the world: "... folders marked not read cannot be entered, and heights count only what was read"). */
export const INCOMPLETE = "Not everything was read (the observation's limit was reached): folders marked not read cannot be opened, and numbers of documents count only what was read.";
export const hiddenWords = (count: number): string => (count === 1 ? "1 entry cannot be shown." : `${String(count)} entries cannot be shown.`);
export const noEntries = (path: string): string => `${path} has no entries.`;

/** The snapshot breaks its contract: the first rule it breaks. */
export const invalidWords = ({ rule, path }: { readonly rule: string; readonly path: string }): string => `This project cannot be shown: its snapshot is not valid (${rule} at ${path}).`;

/** A folder that a search found outside both areas. */
export const OUTSIDE = "It stands outside Ongoing and Fundamental.";
export const notShown = (name: string): string => `${name} cannot be shown: its area cannot be read now.`;

export const documentWords = ({ count, atLeast }: CountOfDocuments): string => `${atLeast ? "At least " : ""}${String(count)} ${count === 1 ? "document" : "documents"}`;

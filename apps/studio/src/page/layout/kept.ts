import type { DocumentPlaces, Rect } from "@rdd-toolkit/presentation/windows";
import { DocumentMemories } from "../documents/memory.js";
import { PlacementLedger } from "../terminal/placement.js";
import { BORDERS, type Borders } from "../workbench/arrangement.js";
import { NOWHERE, type KnowledgePlace, type SharedPlace } from "../workbench/KnowledgeWindow.js";
import { NO_VIEW, type LeftView, type Seen } from "../workbench/views.js";
import { NO_DOCUMENTS, type Sides } from "../workbench/sides.js";
import { NO_TERMINALS, type WholeTerminals } from "../workbench/whole.js";

// What each presentation keeps while the other one is shown (Story v3.2/002, plan 3.3; FR-006): its arrangement, in the page's memory and nowhere else. One part for each layout, written by it and
// read when it is shown again; a reload begins anew. No document, terminal or state of the project is held here: those are the controllers'.

export interface WorldKept {
  /** Where the terminals stand, and which are wrapped. */
  readonly ledger: PlacementLedger;
  /** The windows from back to front. */
  order: readonly string[] | undefined;
  readonly documents: DocumentPlaces;
  /** The places of its other windows, once the user has moved them. */
  /** Which of its other windows were open. */
  open: ReadonlySet<string>;
  readonly windows: { review?: Rect | undefined; sessions?: Rect | undefined; launcher?: Rect | undefined };
}

export interface WorkbenchKept {
  borders: Borders;
  terminals: WholeTerminals;
  documents: Sides;
  readonly knowledge: KnowledgePlace;
  view: LeftView;
  /** The part that is seen in a small window. */
  seen: Seen;
  launcher?: Rect | undefined;
}

export interface Kept {
  readonly world: WorldKept;
  readonly workbench: WorkbenchKept;
  /** Where the user is in the project. */
  readonly shared: SharedPlace;
  /** What the documents' views keep, whichever presentation draws them. */
  readonly memories: DocumentMemories;
}

export const createKept = (): Kept => ({ world: { ledger: new PlacementLedger(), order: undefined, open: new Set(), documents: { pinned: undefined, windows: {}, front: 0 }, windows: {} }, workbench: { borders: BORDERS, terminals: NO_TERMINALS, documents: NO_DOCUMENTS, knowledge: NOWHERE(), view: NO_VIEW, seen: "knowledge" }, shared: { place: undefined }, memories: new DocumentMemories() });

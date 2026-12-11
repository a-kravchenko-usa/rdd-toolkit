// The central working display as plain state: at most one Markdown document and one terminal, alone or side by side. No docking system,
// no window manager: opening a terminal beside a document (or the reverse) IS the split, closing either returns to a single pane.

export type DocMode = "preview" | "source";
export type Side = "left" | "right";

export interface WorkspaceState {
  doc: { fileId: string; mode: DocMode } | null;
  terminal: boolean;
  /** Which side the document takes when both are open. */
  docSide: Side;
  /** The left pane's share of the width when both are open (the splitter moves it). */
  ratio: number;
}

export const emptyWorkspace: WorkspaceState = { doc: null, terminal: false, docSide: "left", ratio: 0.55 };

export const MIN_RATIO = 0.25;
export const MAX_RATIO = 0.75;

/** Opens (or replaces) the document. The mode the user chose stays; a new document starts where the previous one was left. */
export const openDoc = (s: WorkspaceState, fileId: string): WorkspaceState => ({ ...s, doc: { fileId, mode: s.doc?.mode ?? "preview" } });
export const closeDoc = (s: WorkspaceState): WorkspaceState => ({ ...s, doc: null });
export const setMode = (s: WorkspaceState, mode: DocMode): WorkspaceState => (s.doc === null ? s : { ...s, doc: { ...s.doc, mode } });
export const openTerminal = (s: WorkspaceState): WorkspaceState => ({ ...s, terminal: true });
export const closeTerminal = (s: WorkspaceState): WorkspaceState => ({ ...s, terminal: false });
export const toggleTerminal = (s: WorkspaceState): WorkspaceState => ({ ...s, terminal: !s.terminal });
export const swapSides = (s: WorkspaceState): WorkspaceState => ({ ...s, docSide: s.docSide === "left" ? "right" : "left" });
export const setRatio = (s: WorkspaceState, ratio: number): WorkspaceState => ({ ...s, ratio: Math.min(MAX_RATIO, Math.max(MIN_RATIO, ratio)) });

export const isSplit = (s: WorkspaceState): boolean => s.doc !== null && s.terminal;
export const isEmptyWorkspace = (s: WorkspaceState): boolean => s.doc === null && !s.terminal;

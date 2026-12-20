import type { ImageFile } from "./transfer.js";

// Story v2.1/011 (plan 5.1; FR-001, FR-002, FR-006, AC-006): the DOM adapter of a drop. It accepts only a drag that carries files; a drag of text, a link or an editor's own selection is
// never touched. The page-wide guard keeps the browser from opening a dropped file when it is not dropped on a terminal that takes it, and shows the cursor that refuses.

/** The part of a drag event that matters here (a browser `DragEvent` is one). */
export interface DragLike {
  readonly dataTransfer: { readonly types: ArrayLike<string> | Iterable<string>; dropEffect: string; readonly files: ArrayLike<ImageFile> } | null;
  readonly defaultPrevented: boolean;
  preventDefault(): void;
}

/** Whether the drag carries files (a Finder file, the floating screenshot thumbnail), whatever else it carries. */
export function hasFiles(event: Pick<DragLike, "dataTransfer">): boolean {
  const types = event.dataTransfer?.types;
  return types !== undefined && Array.from(types).includes("Files");
}

export interface DropTarget {
  /** Whether this terminal takes a drop now (it takes images, is running, and is not wrapped). */
  eligible(): boolean;
  /** The cue is shown or hidden. */
  cue(shown: boolean): void;
  /** The files that were dropped, in the browser's order. */
  drop(files: readonly ImageFile[]): void;
}

export interface DropHandlers {
  onDragEnter(event: DragLike): void;
  onDragOver(event: DragLike): void;
  onDragLeave(event: DragLike): void;
  onDrop(event: DragLike): void;
}

/** The handlers of one terminal window. A drag that does not carry files, or a window that does not take it, is left as it is. */
export function dropHandlers(target: DropTarget): DropHandlers {
  // dragenter and dragleave also fire for the window's children: the cue ends when as many have left as entered
  let depth = 0;
  const taken = (event: DragLike): boolean => hasFiles(event) && target.eligible();
  return {
    onDragEnter(event) {
      if (!taken(event)) return;
      event.preventDefault();
      depth += 1;
      target.cue(true);
    },
    onDragOver(event) {
      if (!taken(event)) return;
      // Accepting the drag is what makes the browser offer the drop; `copy` is the cursor that says a copy will be made
      event.preventDefault();
      if (event.dataTransfer !== null) event.dataTransfer.dropEffect = "copy";
      target.cue(true);
    },
    onDragLeave(event) {
      if (!taken(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) target.cue(false);
    },
    onDrop(event) {
      if (!hasFiles(event)) return;
      // Whatever happens next, the browser must not open the file
      event.preventDefault();
      depth = 0;
      target.cue(false);
      if (!target.eligible()) return;
      target.drop(Array.from(event.dataTransfer?.files ?? []));
    },
  };
}

/** The one place that can add listeners to the page: what it needs of it. */
export interface GuardTarget {
  addEventListener(type: "dragover" | "drop", listener: (event: DragLike) => void): void;
  removeEventListener(type: "dragover" | "drop", listener: (event: DragLike) => void): void;
}

/**
 * Installed once for the page. A dragged file dropped anywhere that does not take it must not make the browser leave the page to open it: the drag is cancelled, and over a
 * place that does not take it the cursor says so. Only a drag that carries files is touched. Returns the remover.
 */
export function installPageGuard(target: GuardTarget): () => void {
  const over = (event: DragLike): void => {
    if (!hasFiles(event)) return;
    // A terminal that takes the drag has already accepted it; anywhere else the drop is refused
    if (event.defaultPrevented) return;
    event.preventDefault();
    if (event.dataTransfer !== null) event.dataTransfer.dropEffect = "none";
  };
  const drop = (event: DragLike): void => {
    if (hasFiles(event)) event.preventDefault();
  };
  target.addEventListener("dragover", over);
  target.addEventListener("drop", drop);
  return () => {
    target.removeEventListener("dragover", over);
    target.removeEventListener("drop", drop);
  };
}

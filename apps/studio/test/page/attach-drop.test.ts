import { describe, expect, it } from "vitest";
import { dropHandlers, hasFiles, installPageGuard } from "../../src/page/terminal/attach/drop";
import type { DragLike } from "../../src/page/terminal/attach/drop";

// Story v2.1/011, slice 4 (FR-001, FR-006; AC-006): only a drag that carries files is touched; everything else about a drag is left as it is.
function drag(types: string[], files: unknown[] = []): DragLike & { prevented: number } {
  const event = {
    dataTransfer: { types, dropEffect: "", files },
    defaultPrevented: false,
    prevented: 0,
    preventDefault() {
      this.prevented += 1;
      this.defaultPrevented = true;
    },
  };
  return event as unknown as DragLike & { prevented: number };
}

function target(eligible = true) {
  const cues: boolean[] = [];
  const dropped: unknown[][] = [];
  const handlers = dropHandlers({ eligible: () => eligible, cue: (shown) => cues.push(shown), drop: (files) => dropped.push([...files]) });
  return { handlers, cues, dropped };
}

describe("a terminal that takes images", () => {
  it("accepts a drag of files: the cue shows, the browser is told a copy will be made, and the files are handed over when dropped, in the browser's order", () => {
    const t = target();
    const files = [{ size: 1 }, { size: 2 }];
    const enter = drag(["Files"]);
    t.handlers.onDragEnter(enter);
    const over = drag(["Files"]);
    t.handlers.onDragOver(over);
    expect(over.prevented).toBe(1);
    expect(over.dataTransfer?.dropEffect).toBe("copy");
    const dropEvent = drag(["Files"], files);
    t.handlers.onDrop(dropEvent);
    expect(dropEvent.prevented).toBe(1);
    expect(t.cues).toEqual([true, true, false]);
    expect(t.dropped).toEqual([files]);
  });

  it("keeps the cue until the drag has left as often as it entered (the window's children also fire), and ends it on a drop", () => {
    const t = target();
    t.handlers.onDragEnter(drag(["Files"]));
    t.handlers.onDragEnter(drag(["Files"]));
    t.handlers.onDragLeave(drag(["Files"]));
    expect(t.cues.at(-1)).toBe(true);
    t.handlers.onDragLeave(drag(["Files"]));
    expect(t.cues.at(-1)).toBe(false);
  });

  it("ignores a drag that carries no files: a text selection, a link, an editor's own drag are neither cancelled nor given a cue", () => {
    const t = target();
    for (const types of [["text/plain"], ["text/uri-list", "text/plain"], ["application/x-moz-file"], []]) {
      const events = [drag(types), drag(types), drag(types), drag(types)];
      t.handlers.onDragEnter(events[0] as DragLike);
      t.handlers.onDragOver(events[1] as DragLike);
      t.handlers.onDragLeave(events[2] as DragLike);
      t.handlers.onDrop(events[3] as DragLike);
      for (const event of events) expect((event as unknown as { prevented: number }).prevented).toBe(0);
    }
    expect(t.cues).toEqual([]);
    expect(t.dropped).toEqual([]);
  });
});

describe("a terminal that takes nothing (an ended or a wrapped one, or an agent that declares nothing)", () => {
  it("shows no cue and hands nothing over, but still stops the browser from opening a dropped file", () => {
    const t = target(false);
    const enter = drag(["Files"]);
    t.handlers.onDragEnter(enter);
    t.handlers.onDragOver(drag(["Files"]));
    const dropEvent = drag(["Files"], [{ size: 1 }]);
    t.handlers.onDrop(dropEvent);
    expect(enter.prevented).toBe(0);
    expect(dropEvent.prevented).toBe(1);
    expect(t.cues).toEqual([false]);
    expect(t.dropped).toEqual([]);
  });
});

describe("the page-wide guard", () => {
  function page() {
    const listeners = new Map<string, (event: DragLike) => void>();
    const remove = installPageGuard({ addEventListener: (type, listener) => void listeners.set(type, listener), removeEventListener: (type) => void listeners.delete(type) });
    return { listeners, remove };
  }

  it("cancels a dragged file over a place that takes no drop, with the cursor that refuses, and cancels its drop so that the page is never left", () => {
    const { listeners } = page();
    const over = drag(["Files"]);
    listeners.get("dragover")?.(over);
    expect(over.prevented).toBe(1);
    expect(over.dataTransfer?.dropEffect).toBe("none");
    const dropEvent = drag(["Files"]);
    listeners.get("drop")?.(dropEvent);
    expect(dropEvent.prevented).toBe(1);
  });

  it("leaves a drag that a terminal already accepted as it is", () => {
    const { listeners } = page();
    const accepted = drag(["Files"]);
    accepted.dataTransfer!.dropEffect = "copy";
    accepted.preventDefault();
    listeners.get("dragover")?.(accepted);
    expect(accepted.dataTransfer?.dropEffect).toBe("copy");
    expect(accepted.prevented).toBe(1);
  });

  it("does not touch a drag that carries no files, and is removed whole", () => {
    const { listeners, remove } = page();
    for (const type of ["dragover", "drop"]) {
      const event = drag(["text/plain"]);
      listeners.get(type)?.(event);
      expect(event.prevented).toBe(0);
      expect(event.dataTransfer?.dropEffect).toBe("");
    }
    remove();
    expect(listeners.size).toBe(0);
  });

  it("knows a drag of files whatever else it carries", () => {
    expect(hasFiles(drag(["text/uri-list", "Files"]))).toBe(true);
    expect(hasFiles(drag(["text/plain"]))).toBe(false);
    expect(hasFiles({ dataTransfer: null })).toBe(false);
  });
});

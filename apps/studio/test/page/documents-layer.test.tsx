import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import type { WorkspaceModel } from "../../src/page/documents/controller.js";
import { DocumentWorkspace, type WorkspaceActions } from "../../src/page/documents/DocumentWorkspace.js";
import { DocumentSession } from "../../src/page/documents/session.js";
import { DocumentWindows as DocumentLayer, unpinnedPlace as ownPlace, pinnedPlace, type DocumentView } from "@rdd-toolkit/presentation/windows";
import { approved, documentVars, pastelIsometric } from "@rdd-toolkit/presentation/foundation";

// Story v2/011, slice 13 (plan VC-32; FR-033, AC-039, AC-040, EC-22): the document windows' markup and places. Static markup and pure geometry; the pin's press, the movement and the
// focus in a browser are the Product Owner's checkpoint.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const doc = pastelIsometric.chrome.light.document;
const view = { width: 1440, height: 900 };
const idle = (): void => undefined;

const layer = (documents: DocumentView[], narrow = false): string =>
  renderToStaticMarkup(<DocumentLayer documents={documents} front={{ key: 0, serial: 0 }} view={view} narrow={narrow} style={doc} vars={documentVars(doc)} scheme="light" z={() => 1060} raise={idle} onClose={idle} onUnpin={idle} />);
const windowsOf = (markup: string): string[] => markup.split(/(?=<div data-document-window=)/).slice(1);

describe("the windows on screen", () => {
  const pinned: DocumentView = { key: 2, pinned: true, path: "knowledge/b.md", canUnpin: true, body: "B" };
  const own: DocumentView = { key: 1, pinned: false, path: "knowledge/a.md", canUnpin: false, body: "A" };

  it("carries a pressed pin beside the close control on the pinned window only, and names each window", () => {
    const [first, second] = windowsOf(layer([own, pinned]));
    expect(first).not.toContain('aria-label="Pin"');
    expect(first).toContain('aria-label="Document: knowledge/a.md"');
    expect(first).toContain('aria-label="Close document"');
    expect(second).toContain('aria-label="Document"');
    expect(second).toContain('aria-pressed="true" aria-label="Pin"');
    expect(second!.indexOf('aria-label="Pin"')).toBeLessThan(second!.indexOf('aria-label="Close document"'));
    expect(second).not.toContain('disabled=""');
  });

  it("draws a Copy file content control after the pin and before the close control, on every window that has one", () => {
    const copy = (): boolean => true;
    const [first, second] = windowsOf(layer([{ ...own, onCopy: copy }, { ...pinned, onCopy: copy }]));
    for (const markup of [first!, second!]) {
      expect(markup).toContain('aria-label="Copy file content" title="Copy file content"');
      expect(markup).toContain('data-copy-state="idle"');
      expect(markup.indexOf('aria-label="Copy file content"')).toBeLessThan(markup.indexOf('aria-label="Close document"'));
    }
    expect(second!.indexOf('aria-label="Pin"')).toBeLessThan(second!.indexOf('aria-label="Copy file content"'));
    expect(first).not.toContain('aria-label="Pin"');
  });

  it("draws no Copy control for a window without a document to copy, and leaves the pin as it was", () => {
    const [first, second] = windowsOf(layer([own, pinned]));
    expect(first).not.toContain("Copy file content");
    expect(second).not.toContain("Copy file content");
    expect(second).toContain('aria-pressed="true" aria-label="Pin"');
  });

  it("keeps the pin disabled until a document is open, and draws nothing with no window", () => {
    expect(layer([{ ...pinned, canUnpin: false }])).toContain('aria-label="Pin" title="Pinned: documents open in this window. Press to keep this one in a window of its own" disabled=""');
    expect(windowsOf(layer([]))).toEqual([]);
  });

  it("takes an unpinned window to the middle, each a step lower and further right, and on a narrow screen keeps it where it was, a step lower", () => {
    const home = pinnedPlace(view, false);
    expect(home.x + home.w).toBe(view.width - 16);
    const first = ownPlace(home, view, false, 0);
    const second = ownPlace(home, view, false, 1);
    expect(first.x + first.w / 2).toBeCloseTo(view.width / 2, 6);
    expect([second.x - first.x, second.y - first.y]).toEqual([30, 30]);
    for (const rect of [first, second]) {
      expect(rect.y + rect.h).toBeLessThanOrEqual(view.height);
      expect(rect.w).toBeGreaterThanOrEqual(approved.windows.documentLimits.minW);
    }
    const small = { width: 700, height: 800 };
    const narrow = pinnedPlace(small, true);
    const moved = ownPlace(narrow, small, true, 1);
    expect(moved.y).toBeGreaterThan(narrow.y);
    expect(moved.x + moved.w).toBeLessThanOrEqual(small.width);
  });
});

describe("two workspaces side by side", () => {
  const session = (path: string) =>
    new DocumentSession(
      { now: () => 0, set: () => 1, clear: () => undefined, save: () => 1, recreate: () => 1, check: () => 1, load: () => 1 },
      { header: { id: 1, path, kind: "knowledge-document", version: "0".repeat(64), editable: true, lineEnding: "lf", bom: false, language: "markdown", size: 5 }, text: "# a\n" },
    ).view();
  const model = (path: string): WorkspaceModel => ({ phase: "open", path, refusal: undefined, session: session(path), mode: "preview", anchor: undefined, anchorMissing: false, position: undefined, stayed: undefined, linkNote: undefined, asking: undefined });
  const actions = { linkView: () => ({ kind: "unchecked" as const }) } as unknown as WorkspaceActions;

  it("gives each its own view-mode group, so that choosing in one changes nothing in the other", () => {
    const markup = renderToStaticMarkup(
      <>
        <DocumentWorkspace model={model("knowledge/a.md")} actions={actions} />
        <DocumentWorkspace model={model("knowledge/b.md")} actions={actions} />
      </>,
    );
    const names = [...markup.matchAll(/type="radio" name="([^"]*)"/g)].map((match) => match[1]!);
    expect(names).toHaveLength(4);
    expect(new Set(names).size).toBe(2);
    expect(markup.match(/checked=""/g)).toHaveLength(2);
  });
});

import { createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

// Story v3/005, Slice 6 (FR-031, AC-028, foundation part): the foundation imports in Node with no DOM, touching neither `document` nor `window`, and its components
// render to static markup without one. Each rule is applied to a planted access, so that a touch would be caught.


/** Plants `document` and `window` as objects that record every property read, for the length of `run`. */
async function recordingAccess(run: () => Promise<unknown>): Promise<string[]> {
  const seen: string[] = [];
  const trap = (name: string): object => new Proxy({}, { get: (_target, key) => void seen.push(`${name}.${String(key)}`), has: (_target, key) => (seen.push(`${name}.${String(key)} (in)`), false) });
  const globals = globalThis as { document?: unknown; window?: unknown };
  globals.document = trap("document");
  globals.window = trap("window");
  try {
    await run();
  } finally {
    delete globals.document;
    delete globals.window;
  }
  return seen;
}

afterEach(() => {
  vi.resetModules();
});

describe("the foundation in Node, with no DOM", () => {
  it("runs in an environment that has neither a document nor a window", () => {
    expect((globalThis as { document?: unknown }).document).toBeUndefined();
    expect((globalThis as { window?: unknown }).window).toBeUndefined();
  });

  it("reads nothing of a document or a window while it is imported", async () => {
    vi.resetModules();
    const seen = await recordingAccess(async () => {
      const foundation: Record<string, unknown> = await import("../../src/foundation/index.js");
      for (const name of ["Region", "Scene", "useNavigation", "measureText", "pastelIsometric"]) expect(foundation[name], name).toBeDefined();
    });
    expect(seen).toEqual([]);
  });

  it("would report a module that reads the document while it is imported (planted access)", async () => {
    const seen = await recordingAccess(async () => {
      void (globalThis as unknown as { document: { title: string } }).document.title;
    });
    expect(seen).toEqual(["document.title"]);
  });

  it("measures text without a canvas: the deterministic estimate, the same at every call", async () => {
    const { measureText } = await import("../../src/foundation/index.js");
    expect(measureText("Ongoing", 13, 600, "system-ui")).toBe(7 * 13 * 0.58);
    expect(measureText("Ongoing", 13, 600, "system-ui", 2)).toBe(7 * 13 * 0.58 + 14);
    expect(measureText("Ongoing", 13, 600, "system-ui")).toBe(7 * 13 * 0.58);
  });

  it("renders its windows, chrome, scene, objects and labels to static markup", async () => {
    const f = await import("../../src/foundation/index.js");
    const view = { width: 1280, height: 800 };
    const chrome = f.pastelIsometric.chrome.light;
    const planet = f.cornerLayout.planetOf(f.approved.layout, view);
    const sky = f.skyAt(14, view, planet);
    const entries: import("../../src/foundation/index.js").WorldEntry[] = [
      { kind: "folder", id: "a", name: "A folder with a long name", docs: 4, children: [{}], files: [] },
      { kind: "file", id: "b.md", name: "b.md" },
    ];
    const buildings = f.cornerLayout.place(entries, f.approved.layout, view, f.startOffset(entries.length, f.approved.layout));
    const ctx: import("../../src/foundation/index.js").SceneContext = { theme: "light", season: "summer", view, planet, params: f.approved.layout, offset: 0, spin: 0, longitudeStep: 0, buildings, gaps: [], selectedId: null, openFileId: null, surface: 1, sky };
    const markup = renderToStaticMarkup(
      <f.Region layout="viewport" className="page">
        <svg>
          <f.WorldBoundary>
            <f.Scene skin={f.pastelIsometric} ctx={ctx} interactive objectOf={() => ({ kind: "construction-site", stages: undefined })} roleOf={() => "folder"} onOpen={() => undefined} onHover={() => undefined} />
          </f.WorldBoundary>
        </svg>
        <f.Breadcrumbs chrome={chrome} names={["Ongoing", "v3"]} onNavigate={() => undefined} disabled={false} />
        <f.SeasonSwitch chrome={chrome} value="summer" onChange={() => undefined} />
        <f.FloatingWindow rect={{ x: 10, y: 10, w: 400, h: 300 }} onRect={() => undefined} view={view} limits={f.approved.windows.documentLimits} z={1} onRaise={() => undefined} frame={chrome.document} scheme="light" label="Document">
          <f.TitleBar style={chrome.document} title="A document" closeLabel="Close" onClose={() => undefined} />
        </f.FloatingWindow>
        <f.Cloud cloud={f.cloudStyleOf(chrome)} term={f.terminalStyleOf(chrome)} box={{ x: 100, y: 100, w: 200, h: 100 }} rect={{ x: 100, y: 100, w: 200, h: 100 }} onRect={() => undefined} phase="idle" p={0} view={view} limits={f.approved.windows.cloudLimits} scheme="light" z={1040} fadeTop={f.approved.cloud.fadeTop} fadeBottom={f.approved.cloud.fadeBottom} label="Terminals" closeRef={createRef()} buttonRef={createRef()} onOpen={() => undefined} onClose={() => undefined} onRaise={() => undefined}>
          {null}
        </f.Cloud>
      </f.Region>,
    );
    expect(markup).toMatch(/^<div class="rdd-region page" data-layout="viewport">/);
    for (const part of ["w-scene", 'data-object="construction-site"', 'aria-label="Folder path"', 'aria-label="Season"', 'aria-label="Document"', 'aria-label="Open terminal"']) expect(markup, part).toContain(part);
  });

  it("would report a component that touches the document while it renders (planted access)", () => {
    function Planted() {
      return <p>{(globalThis as unknown as { document: { title: string } }).document.title}</p>;
    }
    expect(() => renderToStaticMarkup(<Planted />)).toThrow(TypeError);
  });
});

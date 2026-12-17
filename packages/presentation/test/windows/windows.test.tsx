import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { documentVars, pastelIsometric } from "../../src/foundation/index.js";
import {
  DocumentWindows, FloatingWindow, MARKER, PlaceholderCloud, TerminalCloudFrame, TitleBar, WindowRegion, clampRect, cloudLimits, cloudPlace, cloudsTop, documentLimits, isNarrow,
  moveRect, narrowBelow, pinnedPlace, placeholderPlace, resizeRect, unpinnedPlace,
} from "../../src/windows/index.js";

// Story v3/005, Slice 12 (FR-029, FR-033, FR-036, FR-043; AC-026, AC-030, AC-033): Studio's frames as exported components, and the rules that arrange them. The rectangles below are
// the ones Studio drew before the rules were exported; dragging, wrapping, closing and the contained layout are checked in both engines by `tests/browser/test/windows-interface.test.ts`.

const idle = (): void => undefined;
const chrome = pastelIsometric.chrome.light;

describe("the arrangement rules (FR-036, AC-033)", () => {
  it.each([
    [{ width: 1280, height: 800 }, 537.6],
    [{ width: 1920, height: 1080 }, 806.4],
    [{ width: 2560, height: 1440 }, 900],
    [{ width: 900, height: 700 }, Math.max(documentLimits.minW, 378)],
  ])("put the pinned window at the right of %o: 42 %% of the width, up to 900 px", (view, width) => {
    const place = pinnedPlace(view, isNarrow(view));
    expect(place.w).toBeCloseTo(width, 6);
    expect(place.x).toBeCloseTo(view.width - 16 - width, 6);
    expect(place.y).toBe(52);
    expect(place.h).toBe(view.height - 68);
  });

  it.each([
    [{ width: 899, height: 700 }, { x: 8, y: 52, w: 883, h: 592 }],
    [{ width: 320, height: 568 }, { x: 8, y: 52, w: 304, h: 460 }],
    [{ width: 600, height: 260 }, { x: 8, y: 52, w: 584, h: 180 }],
  ])("give it the whole width below 900 CSS pixels: %o", (view, expected) => {
    expect(isNarrow(view)).toBe(true);
    expect(pinnedPlace(view, true)).toEqual(expected);
  });

  it("call a region narrow below 900 and not at 900", () => {
    expect(narrowBelow).toBe(900);
    expect([isNarrow({ width: 899, height: 1 }), isNarrow({ width: 900, height: 1 })]).toEqual([true, false]);
  });

  it("put an unpinned window in the middle, each further one 30 px lower and to the right", () => {
    const view = { width: 1440, height: 900 };
    const from = pinnedPlace(view, false);
    const first = unpinnedPlace(from, view, false, 0);
    expect(first.x).toBeCloseTo((view.width - from.w) / 2, 6);
    expect(first.h).toBe(750);
    expect(first.y).toBe(75);
    const second = unpinnedPlace(from, view, false, 1);
    expect([second.x - first.x, second.y - first.y]).toEqual([30, 30]);
  });

  it.each([
    [{ width: 1280, height: 800 }, { w: 132, h: 66, x: 510, y: 47 }],
    [{ width: 800, height: 600 }, { w: 132, h: 66, x: 294, y: 44 }],
    [{ width: 320, height: 568 }, { w: 132, h: 66, x: 78, y: 44 }],
  ])("put the placeholder cloud where Studio draws it in %o", (view, expected) => {
    expect(placeholderPlace(view)).toEqual(expected);
  });

  it("grow a terminal's cloud under the placeholder, each one 30 px further", () => {
    const view = { width: 1280, height: 800 };
    const box = placeholderPlace(view);
    expect(cloudsTop(box)).toBe(box.y + 242);
    expect(cloudPlace(box, 0, cloudsTop(box), view)).toEqual({ w: 660, h: 420, x: 246, y: 289 });
    expect(cloudPlace(box, 2, cloudsTop(box), view)).toEqual({ w: 660, h: 420, x: 306, y: 349 });
    expect(cloudPlace(box, 0, 100, { width: 400, height: 300 })).toMatchObject({ w: 384, h: 276 });
  });

  it("hold the minimum sizes and clamp a move and a resize to the region", () => {
    expect(cloudLimits).toMatchObject({ minW: 380, minH: 240 });
    const view = { width: 1000, height: 700 };
    const start = { x: 400, y: 200, w: 500, h: 400 };
    for (const rect of [moveRect(start, 5000, 5000, view, documentLimits), moveRect(start, -5000, -5000, view, documentLimits), resizeRect(start, "se", 5000, 5000, view, documentLimits)]) {
      expect(rect).toEqual(clampRect(rect, view, documentLimits));
      expect(rect.x + rect.w).toBeLessThanOrEqual(view.width);
      expect(rect.y + rect.h).toBeLessThanOrEqual(view.height);
    }
    expect(resizeRect(start, "se", -5000, -5000, view, documentLimits)).toMatchObject({ w: documentLimits.minW, h: documentLimits.minH });
  });
});

const view = { width: 1280, height: 800 };
const rect = { x: 100, y: 80, w: 480, h: 360 };
const box = placeholderPlace(view);
const cloud = (
  <TerminalCloudFrame label="Demo terminal" bodyTitle="How to leave" heading={{ title: "/rdd-plan", where: "Story 001", word: "Running", dot: "running" }} index={0} initial="open" box={box} top={cloudsTop(box)} view={view} scheme="light" cloud={{ fill: "#fff", hoverFill: "#fff", stroke: "#ccc", strokeWidth: 1, dash: "4 4", plus: "#999", shadow: "none" } as never} term={{ background: "#fff", foreground: "#000" } as never} z={1} onRaise={idle} onClose={idle}>
    {() => <pre className="consumer-body">$ rdd --version</pre>}
  </TerminalCloudFrame>
);

describe("the frames with a consumer body (FR-029, FR-043, AC-026)", () => {
  it("draws a window with the consumer's title and body, at the consumer's rectangle, with the marker on its root", () => {
    const markup = renderToStaticMarkup(
      <FloatingWindow rect={rect} onRectChange={idle} view={view} z={5} onRaise={idle} label="Notes">
        <TitleBar style={chrome.document} title="Notes" closeLabel="Close notes" onClose={idle} />
        <p className="consumer-body">The body is mine.</p>
      </FloatingWindow>,
    );
    expect(markup).toMatch(new RegExp(`^<aside [^>]*data-rdd-presentation="${MARKER}"[^>]*style="position:fixed;left:100px;top:80px;width:480px;height:360px`));
    expect(markup).toContain('aria-label="Close notes"');
    expect(markup).toContain('<p class="consumer-body">The body is mine.</p>');
  });

  it("draws the pinned window and an unpinned one with their bodies, and stands a window where its entry says", () => {
    const markup = renderToStaticMarkup(
      <DocumentWindows documents={[{ key: 1, pinned: true, path: "a.md", canUnpin: true, body: <b>first</b> }, { key: 2, pinned: false, path: "b.md", canUnpin: false, body: <b>second</b>, rect }]} front={{ key: 0, serial: 0 }} view={view} narrow={false} style={chrome.document} vars={documentVars(chrome.document)} scheme="light" z={() => 1} raise={idle} onClose={idle} onUnpin={idle} />,
    );
    expect(markup).toContain(`data-rdd-presentation="${MARKER}"`);
    expect(markup).toContain("<b>first</b>");
    expect(markup).toContain("<b>second</b>");
    expect(markup).toContain("position:fixed;left:100px;top:80px;width:480px;height:360px");
  });

  it("draws the placeholder cloud as a button with its name and the marker", () => {
    const markup = renderToStaticMarkup(<PlaceholderCloud view={view} scheme="light" label="Terminals" onOpen={idle} />);
    expect(markup).toContain(`data-rdd-presentation="${MARKER}"`);
    expect(markup).toContain('aria-label="Open terminal"');
  });

  it("draws the Porthole around the consumer's body, with its header, keys and marker", () => {
    const markup = renderToStaticMarkup(cloud);
    expect(markup).toContain(`data-rdd-presentation="${MARKER}"`);
    expect(markup).toContain('<pre class="consumer-body">$ rdd --version</pre>');
    for (const part of ["/rdd-plan", "Story 001", "Running", 'aria-label="Wrap Demo terminal"', 'aria-label="Close terminal"']) expect(markup, part).toContain(part);
  });
});

describe("a contained region (FR-033, AC-030)", () => {
  it.each([
    ["contained", "absolute"],
    ["viewport", "fixed"],
  ] as const)("positions every frame's boxes %s: %s", (layout, position) => {
    const markup = renderToStaticMarkup(
      <WindowRegion layout={layout} size={view} scheme="light">
        <FloatingWindow rect={rect} onRectChange={idle} view={view} z={5} onRaise={idle} label="Notes">body</FloatingWindow>
        <PlaceholderCloud view={view} scheme="light" label="Terminals" onOpen={idle} />
        {cloud}
      </WindowRegion>,
    );
    expect(markup).toContain(`data-layout="${layout}"`);
    expect(markup).toContain(`position:${position}`);
    expect(markup).not.toContain(`position:${position === "fixed" ? "static" : "fixed"}`);
  });

  it("says whether it is narrow, and gives what stands in it the chips' colours", () => {
    const markup = renderToStaticMarkup(<WindowRegion layout="contained" size={{ width: 320, height: 500 }} scheme="dark" />);
    expect(markup).toContain('data-narrow="true"');
    expect(markup).toContain(`--chip-bg:${pastelIsometric.chrome.dark.chipBackground}`);
  });
});

describe("what the entry does not hold (AC-026)", () => {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "windows");
  const sources = readdirSync(root).filter((name) => /\.tsx?$/.test(name));
  const code = (name: string): string => readFileSync(path.join(root, name), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

  it("imports only React, the foundation and its own modules: no emulator, no document body, no controller or protocol", () => {
    expect(sources.length).toBeGreaterThanOrEqual(7);
    for (const name of sources) {
      for (const match of code(name).matchAll(/from\s*["']([^"']+)["']/g)) expect(match[1], name).toMatch(/^(react|\.\/[A-Za-z-]+\.js|\.\.\/foundation\/index\.js)$/);
      expect(code(name), name).not.toMatch(/xterm|node-pty|DocumentWorkspace|WebSocket/);
    }
  });
});

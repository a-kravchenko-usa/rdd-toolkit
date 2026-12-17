import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { actionOfKey, arrangeWrapped, outcomeOf } from "../../src/foundation/chrome/arrange/arrange.js";
import { cloudStyleOf, pastelIsometric, terminalStyleOf } from "../../src/foundation/index.js";
import {
  ARRANGE_STEP, DocumentWindows, FloatingWindow, TerminalCloudFrame, TitleBar, WindowRegion, arrangeRect, clampRect, cloudLimits, cloudsTop, documentLimits, moveRect, moveWrapped, placeholderPlace,
  resizeRect, type ArrangeAction,
} from "../../src/windows/index.js";
import { WRAPPED } from "../../src/foundation/chrome/cloud/slimCloudShape.js";

// Story v3/005, Slice 17 (FR-030, AC-027; D-7, Sandbox S1): moving and resizing a frame without dragging. The rules are the maths of the pad and its key's markup, in Node with no DOM. How
// the pad is pressed and typed at, where it opens and where the focus goes, in both engines, is `tests/browser/test/arrange-interface.test.ts` (BC-02) and SC-002.

const idle = (): void => undefined;
const view = { width: 1000, height: 700 };
const limits = documentLimits;
const chrome = pastelIsometric.chrome.light;
const ACTIONS: readonly ArrangeAction[] = ["left", "right", "up", "down", "wider", "narrower", "taller", "shorter"];

describe("a step (FR-030)", () => {
  it("is 24 px, and every move equals the drag's own rule for that distance", () => {
    expect(ARRANGE_STEP).toBe(24);
    const start = { x: 300, y: 200, w: 400, h: 300 };
    expect(arrangeRect(start, "left", view, limits)).toEqual(moveRect(start, -24, 0, view, limits));
    expect(arrangeRect(start, "right", view, limits)).toEqual(moveRect(start, 24, 0, view, limits));
    expect(arrangeRect(start, "up", view, limits)).toEqual(moveRect(start, 0, -24, view, limits));
    expect(arrangeRect(start, "down", view, limits)).toEqual(moveRect(start, 0, 24, view, limits));
    expect(arrangeRect(start, "wider", view, limits)).toEqual(resizeRect(start, "e", 24, 0, view, limits));
    expect(arrangeRect(start, "narrower", view, limits)).toEqual(resizeRect(start, "e", -24, 0, view, limits));
    expect(arrangeRect(start, "taller", view, limits)).toEqual(resizeRect(start, "s", 0, 24, view, limits));
    expect(arrangeRect(start, "shorter", view, limits)).toEqual(resizeRect(start, "s", 0, -24, view, limits));
  });

  it("can never put a frame where a drag could not: every result is a valid rectangle, after any number of presses, from any start", () => {
    const starts = [{ x: 300, y: 200, w: 400, h: 300 }, { x: limits.margin, y: limits.top, w: limits.minW, h: limits.minH }, { x: 560, y: 380, w: 420, h: 300 }];
    for (const start of starts) {
      for (const action of ACTIONS) {
        let at = clampRect(start, view, limits);
        for (let press = 0; press < 80; press++) {
          at = arrangeRect(at, action, view, limits);
          expect(at, `${action} ${String(press)}`).toEqual(clampRect(at, view, limits));
        }
      }
    }
  });

  it("takes the far edge first and gives the near edge what the far one could not take: a window against the right edge still grows", () => {
    const against = { x: view.width - limits.margin - 400, y: 200, w: 400, h: 300 };
    expect(resizeRect(against, "e", 24, 0, view, limits).w).toBe(400);
    const wider = arrangeRect(against, "wider", view, limits);
    expect(wider.w).toBe(424);
    expect(wider.x + wider.w).toBe(against.x + against.w);
    const bottom = { x: 300, y: view.height - limits.margin - 300, w: 400, h: 300 };
    const taller = arrangeRect(bottom, "taller", view, limits);
    expect([taller.h, taller.y + taller.h]).toEqual([324, bottom.y + bottom.h]);
  });

  it("stops at the minimum size and at the largest the region allows, and says so", () => {
    const smallest = { x: 300, y: 200, w: limits.minW, h: limits.minH };
    expect(arrangeRect(smallest, "narrower", view, limits)).toEqual(smallest);
    expect(arrangeRect(smallest, "shorter", view, limits)).toEqual(smallest);
    expect(outcomeOf("narrower", smallest, smallest)).toBe("As narrow as it can be");
    expect(outcomeOf("shorter", smallest, smallest)).toBe("As short as it can be");
    const largest = clampRect({ x: 0, y: 0, w: 5000, h: 5000 }, view, limits);
    expect(arrangeRect(largest, "wider", view, limits)).toEqual(largest);
    expect(arrangeRect(largest, "taller", view, limits)).toEqual(largest);
    expect(outcomeOf("wider", largest, largest)).toBe("As wide as it can be");
    expect(outcomeOf("taller", largest, largest)).toBe("As tall as it can be");
    const corner = clampRect({ x: 0, y: 0, w: 400, h: 300 }, view, limits);
    expect([outcomeOf("left", corner, corner), outcomeOf("up", corner, corner)]).toEqual(["At the left edge", "At the top"]);
    expect(outcomeOf("right", corner, arrangeRect(corner, "right", view, limits))).toBe("Moved right");
  });
});

describe("the keys of the open pad (FR-030, WCAG 2.2 SC 2.1.1)", () => {
  it("move with an arrow, resize with Shift and an arrow, and mean nothing else", () => {
    expect([actionOfKey("ArrowLeft", false), actionOfKey("ArrowRight", false), actionOfKey("ArrowUp", false), actionOfKey("ArrowDown", false)]).toEqual(["left", "right", "up", "down"]);
    expect([actionOfKey("ArrowLeft", true), actionOfKey("ArrowRight", true), actionOfKey("ArrowUp", true), actionOfKey("ArrowDown", true)]).toEqual(["narrower", "wider", "shorter", "taller"]);
    for (const key of ["Enter", " ", "Tab", "Escape", "a", "PageDown", "Home"]) expect(actionOfKey(key, false), key).toBeUndefined();
  });
});

describe("a wrapped cloud moves by the rule of its own drag (FR-030)", () => {
  const wide = { width: 1280, height: 800 };
  const rect = { x: 400, y: 300, w: 660, h: 420 };

  it("is one rule, used by the drag and by the pad: the pad's step equals a drag of that distance", () => {
    for (const [action, dx, dy] of [["left", -24, 0], ["right", 24, 0], ["up", 0, -24], ["down", 0, 24]] as const) expect(arrangeWrapped(rect, action, wide), action).toEqual(moveWrapped(rect, dx, dy, wide));
    expect(arrangeWrapped(rect, "wider", wide)).toEqual(rect);
    expect(arrangeWrapped(rect, "taller", wide)).toEqual(rect);
  });

  it("stands wherever its own small shape fits: its right edge between the small cloud's width and the region's, its top inside", () => {
    const far = moveWrapped(rect, 5000, 5000, wide);
    expect([far.x + far.w, far.y]).toEqual([wide.width, wide.height - WRAPPED.h]);
    const home = moveWrapped(rect, -5000, -5000, wide);
    expect([home.x + home.w, home.y]).toEqual([WRAPPED.w, 0]);
    expect([home.w, home.h]).toEqual([rect.w, rect.h]);
  });

  it("is not restated: the cloud's drag calls it, and no inline copy of its bounds remains in the cloud", () => {
    const source = readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "foundation", "chrome", "cloud", "Cloud.tsx"), "utf8");
    expect(source).toMatch(/moveWrapped\(g\.start, dx, dy, view\)/);
    expect(source).not.toMatch(/WRAPPED\.w|WRAPPED\.h/);
  });
});

describe("the key, named and in its place (FR-030, FR-045; AC-027)", () => {
  const key = (name: string): string => `aria-label="Move and resize ${name}"`;
  const region = { x: 100, y: 80, w: 480, h: 360 };

  it("stands among a floating window's controls, before close, named for the window, closed, announcing its pad", () => {
    const markup = renderToStaticMarkup(
      <FloatingWindow rect={region} onRectChange={idle} view={{ width: 1280, height: 800 }} z={5} onRaise={idle} label="Notes">
        <TitleBar style={chrome.document} title="Notes" closeLabel="Close notes" onClose={idle} />
      </FloatingWindow>,
    );
    expect(markup).toContain(key("Notes"));
    expect(markup).toMatch(/aria-label="Move and resize Notes"[^>]*aria-haspopup="dialog"[^>]*aria-expanded="false"|aria-haspopup="dialog"[^>]*aria-expanded="false"[^>]*aria-label="Move and resize Notes"/);
    expect(markup.indexOf(key("Notes"))).toBeLessThan(markup.indexOf('aria-label="Close notes"'));
    expect(markup).not.toContain('role="dialog"');
  });

  it("is drawn by the frame's own title bar for each pinned, unpinned and review window, and for no title bar outside a frame that offers it", () => {
    const documents = renderToStaticMarkup(
      <DocumentWindows documents={[{ key: 1, pinned: true, path: "a.md", canUnpin: true, body: <b>first</b> }, { key: 2, pinned: false, path: "b.md", canUnpin: false, body: <b>second</b>, rect: region }]} front={{ key: 0, serial: 0 }} view={{ width: 1280, height: 800 }} narrow={false} style={chrome.document} vars={{}} scheme="light" z={() => 5} raise={idle} onClose={idle} onUnpin={idle} />,
    );
    expect(documents).toContain(key("Document"));
    expect(documents).toContain(key("Document: b.md"));
    // beside the pin, before close, on the pinned window
    expect(documents.indexOf('aria-label="Pin"')).toBeLessThan(documents.indexOf(key("Document")));
    expect((documents.match(/aria-label="Move and resize /g) ?? []).length).toBe(2);
    const bare = renderToStaticMarkup(<TitleBar style={chrome.document} title="Notes" closeLabel="Close notes" onClose={idle} />);
    expect(bare).not.toContain("Move and resize");
  });

  it("is not on the foundation's own frame unless it is asked for: the markup the foundation always drew is unchanged", async () => {
    const { FloatingWindow: Frame } = await import("../../src/foundation/index.js");
    const markup = renderToStaticMarkup(
      <Frame rect={region} onRect={idle} view={{ width: 1280, height: 800 }} limits={limits} z={5} onRaise={idle} frame={chrome.document} label="Notes">
        <TitleBar style={chrome.document} title="Notes" closeLabel="Close notes" onClose={idle} />
      </Frame>,
    );
    expect(markup).not.toContain("Move and resize");
  });

  it("stands among the Porthole's keys before wrap and close, named for the terminal, and not in the placeholder", () => {
    const box = placeholderPlace({ width: 1280, height: 800 });
    const cloud = renderToStaticMarkup(
      <TerminalCloudFrame label="Terminal 1" index={0} initial="open" box={box} top={cloudsTop(box)} view={{ width: 1280, height: 800 }} scheme="light" cloud={cloudStyleOf(chrome)} term={terminalStyleOf(chrome)} z={9} onRaise={idle} onClose={idle}>
        {() => <pre>$</pre>}
      </TerminalCloudFrame>,
    );
    expect(cloud).toContain(key("Terminal 1"));
    expect(cloud.indexOf(key("Terminal 1"))).toBeLessThan(cloud.indexOf('aria-label="Wrap Terminal 1"'));
    expect(cloud.indexOf('aria-label="Wrap Terminal 1"')).toBeLessThan(cloud.indexOf('aria-label="Close terminal"'));
    expect(cloud).toContain('aria-expanded="false"');
    const wrapper = renderToStaticMarkup(<WindowRegion layout="contained" size={{ width: 1280, height: 800 }} scheme="light" />);
    expect(wrapper).not.toContain("Move and resize");
    expect(cloudLimits.minW).toBe(380);
  });
});

describe("the pad's styles and words (FR-024, FR-032)", () => {
  const css = (name: string): string => readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "src", "foundation", name), "utf8");

  it("are the foundation's stylesheet's, confined to the pad and the cloud's key, with no transition of a themed colour", () => {
    const sheet = css("world.css");
    expect(sheet).toContain(".rdd-arrange {");
    expect(sheet).toContain(".ct-key-arrange");
    const pad = sheet.split("\n").filter((line) => line.includes("rdd-arrange") || line.includes("ct-key-arrange"));
    expect(pad.length).toBeGreaterThan(8);
    for (const line of pad) expect(line, line).not.toMatch(/transition/);
  });
});

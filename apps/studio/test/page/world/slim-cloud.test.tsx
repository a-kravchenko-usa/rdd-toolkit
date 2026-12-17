import { readFileSync } from "node:fs";
import { createElement, createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PuffDrawing } from "@rdd-toolkit/presentation/windows";
import { TerminalCloud } from "../../../src/page/terminal/TerminalCloud.js";
import {
  Cloud, DEFAULT_BAND, HEADER, OUTLINE_POINTS, SLIM_CORNER, approved, blendOutlines, cloudOutline, cloudStyleOf, inside, outlinePath, paletteOf, slimCore, slimOutline, slimTextBox, terminalStyleOf, textBox,
  type Box, type CloudPhase, type Pt, type Theme,
} from "@rdd-toolkit/presentation/foundation";

// Story v2/010, slice 1 (plan VC-17, the slim terminal cloud; UD-7, FR-031, AC-032): the approved frame's shape and values, its growth from the placeholder or from a given box, and the open
// cloud's text box and close control. Static markup and pure geometry; moving, resizing and the growth's timing in a browser are not covered here.

const BOXES: readonly Box[] = [{ x: 300, y: 260, w: 660, h: 420 }, { x: 8, y: 8, w: 380, h: 240 }, { x: 20, y: 40, w: 1000, h: 640 }];
const PLACEHOLDER: Box = { x: 582, y: 57, w: 132, h: 66 };
const VIEW = { width: 1440, height: 900 };

/** Twice the signed area: positive when the points run clockwise on a screen (y down). */
const turning = (points: readonly Pt[]): number => points.reduce((sum, p, i) => sum + p.x * points[(i + 1) % points.length]!.y - points[(i + 1) % points.length]!.x * p.y, 0);

describe("the slim outline", () => {
  it("keeps the approved values: the band, the corner, the header strip", () => {
    expect(DEFAULT_BAND).toEqual({ top: 13, side: 8, bottom: 6 });
    expect(SLIM_CORNER).toBe(24);
    expect(HEADER).toBe(56);
  });

  it("has the foundation's point count, starts at the top middle and runs clockwise, stays by its box, and is the same every time (seed 23)", () => {
    for (const box of BOXES) {
      const points = slimOutline(box);
      expect(points).toHaveLength(OUTLINE_POINTS);
      expect(Math.abs(points[0]!.x - (box.x + box.w / 2))).toBeLessThan(6);
      expect(points[0]!.y).toBeLessThan(box.y + DEFAULT_BAND.top + 1);
      expect(points[1]!.x).toBeGreaterThan(points[0]!.x);
      expect(turning(points)).toBeGreaterThan(0);
      // the approved shape lets a lobe's arc reach a few px past its box near a corner; never past the margin a cloud is kept from the screen's edge
      const reach = approved.windows.cloudLimits.margin;
      for (const p of points) {
        expect(p.x).toBeGreaterThanOrEqual(box.x - reach);
        expect(p.x).toBeLessThanOrEqual(box.x + box.w + reach);
        expect(p.y).toBeGreaterThanOrEqual(box.y - reach);
        expect(p.y).toBeLessThanOrEqual(box.y + box.h + reach);
      }
      expect(slimOutline(box)).toEqual(points);
      expect(slimOutline(box, DEFAULT_BAND, 23)).toEqual(points);
      expect(slimOutline(box, DEFAULT_BAND, 5)).not.toEqual(points);
    }
  });

  it("gives the text almost all of the inside: within the core, under the header, and larger than the round cloud's text box", () => {
    for (const box of BOXES) {
      const core = slimCore(box);
      const text = slimTextBox(box);
      expect(core).toEqual({ x: box.x + 8, y: box.y + 13, w: box.w - 16, h: box.h - 19 });
      expect(text).toEqual({ x: core.x + 16, y: core.y + HEADER, w: core.w - 32, h: core.h - HEADER - 16 });
      // the emulator keeps its own padding inside the text box (world.css): what it draws is inside the rim, though the box's transparent lower corners pass the rounded one
      expect(readFileSync(new URL("../../../../../packages/presentation/src/foundation/world.css", import.meta.url), "utf8")).toContain(".ct-body .xterm { height: 100%; padding: 8px 6px 14px;");
      for (const x of [text.x + 6, text.x + text.w - 6]) for (const y of [text.y + 8, text.y + text.h - 14]) expect(inside({ x, y }, slimOutline(box))).toBe(true);
      expect(text.w * text.h).toBeGreaterThan(textBox(box).w * textBox(box).h);
    }
  });

  it("is blended into from the placeholder point by point", () => {
    const small = cloudOutline(PLACEHOLDER);
    const large = slimOutline(BOXES[0]!);
    expect(blendOutlines(small, large, 0)).toEqual(small);
    blendOutlines(small, large, 1).forEach((p, i) => { expect(p.x).toBeCloseTo(large[i]!.x, 6); expect(p.y).toBeCloseTo(large[i]!.y, 6); });
    expect(blendOutlines(small, large, 0.5)).toHaveLength(OUTLINE_POINTS);
  });
});

const rect = BOXES[0]!;
const noop = (): void => undefined;
function cloud(theme: Theme, phase: CloudPhase, extra: { slim?: boolean; from?: Box; watermark?: string } = {}): string {
  const chrome = paletteOf(theme, undefined, "summer").chrome;
  return renderToStaticMarkup(
    <Cloud
      cloud={cloudStyleOf(chrome)} term={terminalStyleOf(chrome)} box={PLACEHOLDER} rect={rect} onRect={noop} phase={phase} p={phase === "open" ? 1 : 0} view={VIEW}
      limits={approved.windows.cloudLimits} scheme={theme} z={1060} fadeTop={24} fadeBottom={12} label="Terminal 1" closeRef={createRef<HTMLButtonElement>()} onOpen={noop} onClose={noop} onRaise={noop}
      buttonRef={createRef<HTMLButtonElement>()} {...extra}
    >
      <p>the terminal</p>
    </Cloud>,
  );
}
const paths = (markup: string): string[] => [...markup.matchAll(/<path d="([^"]+)"/g)].map((m) => m[1]!);
const closeStyle = (markup: string): string => /class="ct-close"[^>]*style="([^"]*)"/.exec(markup)?.[1] ?? "";
const bodyStyle = (markup: string): string => /class="ct-body"[^>]*style="([^"]*)"/.exec(markup)?.[1] ?? "";

describe("the open cloud in the slim frame", () => {
  for (const theme of ["light", "dark"] as const) {
    it(`${theme}: draws the slim outline, puts the screen in its box and the close key in the header, with the same named region and control`, () => {
      const markup = cloud(theme, "open", { slim: true });
      expect(new Set(paths(markup))).toEqual(new Set([outlinePath(slimOutline(rect))]));
      const text = slimTextBox(rect);
      expect(bodyStyle(markup)).toContain(`left:${text.x}px;top:${text.y}px;width:${text.w}px;height:${text.h}px`);
      const core = slimCore(rect);
      expect(markup).toContain(`class="ct-head" style="position:fixed;left:${core.x + 18}px;top:${core.y + 12}px;width:${core.w - 36}px"`);
      expect(markup).toMatch(/<span class="ct-keys">(?:(?!<\/span>)[\s\S])*<button type="button" class="ct-close"/);
      expect(markup).toContain('data-porthole="true"');
      expect(markup).toContain('<aside class="ct-aside" role="complementary" aria-label="Terminal 1"');
      expect(markup).toContain('aria-label="Close terminal"');
      // the rim: eight handles, the corners reaching 26 px along the edges
      expect(markup.match(/data-edge="/g)).toHaveLength(8);
      expect(markup).toContain("width:26px;height:26px;pointer-events:auto");
      expect(markup).toContain("the terminal");
    });
  }

  it("leaves the cloud's own frame as it was where the slim one is not asked for", () => {
    const markup = cloud("light", "open");
    expect(new Set(paths(markup))).toEqual(new Set([outlinePath(cloudOutline(rect))]));
    const text = textBox(rect);
    expect(bodyStyle(markup)).toContain(`left:${text.x}px;top:${text.y}px;width:${text.w}px;height:${text.h}px`);
    expect(closeStyle(markup)).toContain("width:26px;height:26px");
    expect(markup).toContain("width:30px;height:30px;pointer-events:auto");
  });

  it("puts a watermark in the header where no header is given", () => {
    expect(cloud("light", "open", { slim: true, watermark: "MOCK" })).toContain('<span class="ct-head-words"><span class="ct-mark">MOCK</span></span>');
  });
});

describe("the growth of the slim cloud", () => {
  it("starts at the placeholder, without the dashed outline or the plus of its own, and has no region or control yet", () => {
    const markup = cloud("light", "opening", { slim: true });
    expect(new Set(paths(markup))).toEqual(new Set([outlinePath(cloudOutline(PLACEHOLDER))]));
    expect(markup).not.toContain("stroke-dasharray");
    expect(markup).not.toMatch(/<line\b/); // (the drawing's gradient is a `linearGradient`, not a line)
    expect(markup).not.toContain("ct-aside");
  });

  it("starts at the `from` box when it is given one; the placeholder itself ignores it", () => {
    const from: Box = { x: 900, y: 120, w: 16, h: 8 };
    expect(new Set(paths(cloud("light", "opening", { slim: true, from })))).toEqual(new Set([outlinePath(cloudOutline(from))]));
    expect(new Set(paths(cloud("light", "idle", { from })))).toEqual(new Set([outlinePath(cloudOutline(PLACEHOLDER))]));
  });
});

describe("Studio's terminal cloud", () => {
  const terminal = (initial: "opening" | "open", extra: { index?: number; from?: Box; view?: { width: number; height: number } } = {}): string => {
    const chrome = paletteOf("light", undefined, "summer").chrome;
    return renderToStaticMarkup(
      <TerminalCloud
        label="Terminal 2" index={extra.index ?? 0} initial={initial} box={PLACEHOLDER} from={extra.from} top={300} view={extra.view ?? VIEW} scheme="light" cloud={cloudStyleOf(chrome)} term={terminalStyleOf(chrome)}
        z={1060} onRaise={noop} onClose={noop}
      >
        {() => <p>body</p>}
      </TerminalCloud>,
    );
  };
  const start = (index: number): Box => ({ x: PLACEHOLDER.x + PLACEHOLDER.w / 2 - 330 + index * 30, y: 300 + index * 30, w: 660, h: 420 });

  it("shows a terminal that was already running as the open slim cloud at once, without replaying its growth, cascaded by its place", () => {
    for (const index of [0, 2]) {
      const markup = terminal("open", { index });
      // the cloud's outline is the one path it draws, besides the mark of the move and resize key that stands in its header (Story v3/005, Slice 17)
      expect(new Set(paths(markup.replace(/<button[^>]*class="ct-key-arrange"[\s\S]*?<\/button>/, "")))).toEqual(new Set([outlinePath(slimOutline(start(index)))]));
      const text = slimTextBox(start(index));
      expect(bodyStyle(markup)).toContain(`left:${text.x}px;top:${text.y}px;width:${text.w}px;height:${text.h}px`);
      expect(markup).toContain("body");
    }
  });

  it("grows a new terminal from the placeholder, or from the box it is given", () => {
    expect(new Set(paths(terminal("opening")))).toEqual(new Set([outlinePath(cloudOutline(PLACEHOLDER))]));
    const from: Box = { x: 1000, y: 90, w: 12, h: 6 };
    expect(new Set(paths(terminal("opening", { from })))).toEqual(new Set([outlinePath(cloudOutline(from))]));
  });

  it("keeps a small window's cloud inside it, at the limits of the approved values", () => {
    const view = { width: 500, height: 360 };
    const markup = terminal("open", { view });
    const [left, , width, height] = [...bodyStyle(markup).matchAll(/(?:left|top|width|height):([\d.]+)px/g)].map((m) => Number(m[1]));
    expect(left!).toBeGreaterThanOrEqual(0);
    expect(left! + width!).toBeLessThanOrEqual(view.width);
    expect(height!).toBeLessThanOrEqual(view.height);
  });
});

describe("the puff a closed terminal leaves (Story v2/011)", () => {
  const box: Box = { x: 300, y: 260, w: 660, h: 420 };
  const drawn = (p: number) => {
    const markup = renderToStaticMarkup(createElement("svg", null, createElement(PuffDrawing, { box, p })));
    const circles = [...markup.matchAll(/<circle class="ct-burst" cx="([^"]*)" cy="([^"]*)" r="([^"]*)"/g)].map((m) => ({ x: Number(m[1]), y: Number(m[2]), r: Number(m[3]) }));
    return { markup, circles, spread: Math.max(...circles.map((c) => c.x)) - Math.min(...circles.map((c) => c.x)), opacity: Number(/opacity="([^"]*)"/.exec(markup)![1]) };
  };

  it("stands where the cloud stood, bursts outward and is gone at the end, with finite shapes all the way", () => {
    const [start, middle, end] = [drawn(0), drawn(0.5), drawn(1)];
    expect(start.circles.length).toBeGreaterThan(8);
    for (const circle of start.circles) {
      expect(circle.x).toBeGreaterThanOrEqual(box.x);
      expect(circle.x).toBeLessThanOrEqual(box.x + box.w);
      expect(circle.y).toBeGreaterThanOrEqual(box.y);
      expect(circle.y).toBeLessThanOrEqual(box.y + box.h);
    }
    expect(start.opacity).toBe(1);
    expect(middle.spread).toBeGreaterThan(start.spread);
    expect(end.opacity).toBe(0);
    for (const moment of [start, middle, end]) expect(moment.markup).not.toMatch(/NaN|Infinity|r="-/);
  });
});

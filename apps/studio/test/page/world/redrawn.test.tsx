import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import * as foundation from "../../../src/page/world/index.js";
import { defaultParams, foreshortening, labelSpot, pastelIsometric, planetOf, renderObject, withLabelSpot, type Placed, type SceneContext, type Season, type StageStatus, type StoryStages, type WorldObject } from "../../../src/page/world/index.js";

// Story v2/011, slice 2 (VC-07): the redrawn objects (FR-001, FR-002, FR-027), in every state they have, both themes, four seasons, selected or not and under reduced motion; the raised
// documents and the easel; the folder names; the lettering's contrast; and the earlier drawings gone.

const view = { width: 1440, height: 900 };
const planet = planetOf(defaultParams, view);
const ctx = (theme: "light" | "dark" = "light", season: Season = "summer", selectedId: string | null = null): SceneContext => ({
  theme, season, view, planet, params: defaultParams, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId, openFileId: null,
});
const placed = (over: Partial<Placed> = {}): Placed => ({
  id: "x", kind: "folder", index: 0, name: "x", docs: 3, empty: false, alpha: 0, behind: false, angle: -0.4, length: 250, thickness: 46, scale: 1, opacity: 1,
  base: { x: 320, y: 400 }, tip: { x: 460, y: 330 }, ...over,
});
const file = (name: string): Placed => placed({ id: name, name, kind: "file", length: 232, thickness: 34, parts: { pole: 36, panel: 196 } });
const html = (node: ReactNode): string => renderToStaticMarkup(createElement("svg", null, node));
const draw = (object: WorldObject, b: Placed, c: SceneContext = ctx()): string => html(renderObject(object, b, c, pastelIsometric));
/** The words lettered in a drawing, in order. */
const words = (markup: string): string => [...markup.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).join(" ");

beforeAll(() => {
  (globalThis as { document?: unknown }).document = { createElement: () => ({ getContext: () => null }) };
});
afterEach(() => {
  delete (globalThis as { matchMedia?: unknown }).matchMedia;
});
const reduced = (matches: boolean): void => {
  (globalThis as { matchMedia?: unknown }).matchMedia = () => ({ matches });
};

const all = (status: StageStatus): StoryStages => ({ floors: [status, status, status, status, status] });
const underWay: StoryStages = { floors: ["completed", "completed", "completed", "in-progress", "not-started"] };
const awaiting: StoryStages = { floors: ["completed", "awaiting-approval", "not-started", "not-started", "not-started"] };
const long = (n: number): string => "abcde ".repeat(20).slice(0, n).trimEnd().padEnd(n, "e");

const card = (story: string | undefined, stages: StoryStages | undefined): WorldObject => ({ kind: "control-console", story, stages });
const CASES: Array<[label: string, object: WorldObject, name: string]> = [
  ["permit, in development", { kind: "version-craft", state: "in-development" }, "v2.md"],
  ["permit, released", { kind: "version-craft", state: "released" }, "v1.md"],
  ["permit, not recorded", { kind: "version-craft", state: undefined }, "v3.md"],
  ["card, under way", card("export reports", underWay), "003-export-reports.md"],
  ["card, awaiting approval", card("export reports", awaiting), "003-export-reports.md"],
  ["card, finished", card("export reports", all("completed")), "003-export-reports.md"],
  ["card, not recorded", card("export reports", undefined), "003-export-reports.md"],
  ["card, a name of 50 characters", card(long(50), underWay), "004-long.md"],
  ["card, a name of 60 characters", card(long(60), underWay), "004-long.md"],
  ["plan", { kind: "drafting-station" }, "02-plan.md"],
  ["sandbox notes", { kind: "glass-laboratory" }, "02b-sandbox-notes.md"],
  ["tasks, some done", { kind: "tasks-station", slices: [true, false, false] }, "03-tasks.md"],
  ["tasks, all done", { kind: "tasks-station", slices: [true, true] }, "03-tasks.md"],
  ["tasks, fourteen", { kind: "tasks-station", slices: Array.from({ length: 14 }, (_, i) => i < 9) }, "03-tasks.md"],
  ["tasks, more than fifteen", { kind: "tasks-station", slices: Array.from({ length: 22 }, () => true) }, "03-tasks.md"],
  ["tasks, not recorded", { kind: "tasks-station", slices: undefined }, "03-tasks.md"],
  ["log", { kind: "implementation-journal" }, "03-implementation-log.md"],
  ["seal, accepted", { kind: "acceptance-certificate", stages: all("completed") }, "04-reconcile.md"],
  ["seal, awaiting", { kind: "acceptance-certificate", stages: all("awaiting-approval") }, "04-reconcile.md"],
  ["seal, nothing", { kind: "acceptance-certificate", stages: undefined }, "04-reconcile.md"],
  ["board, some", { kind: "notice-board", open: 4 }, "ISSUES.md"],
  ["board, none", { kind: "notice-board", open: 0 }, "ISSUES.md"],
  ["board, twenty-three", { kind: "notice-board", open: 23 }, "ISSUES.md"],
  ["board, unavailable", { kind: "notice-board", open: undefined }, "ISSUES.md"],
  ["beacon, two open", { kind: "warning-beacon", state: "open", open: 2 }, "RELEASE-BLOCKERS.md"],
  ["beacon, one open", { kind: "warning-beacon", state: "open", open: 1 }, "RELEASE-BLOCKERS.md"],
  ["beacon, open with no exact count", { kind: "warning-beacon", state: "open" }, "RELEASE-BLOCKERS.md"],
  ["beacon, none open", { kind: "warning-beacon", state: "clear" }, "RELEASE-BLOCKERS.md"],
  ["beacon, unknown", { kind: "warning-beacon", state: "unknown" }, "RELEASE-BLOCKERS.md"],
];
const FOLDERS: Array<[label: string, object: WorldObject, name: string]> = [
  ["headquarters", { kind: "headquarters" }, "v2"],
  ["fixes", { kind: "repair-workshop" }, "fixes"],
  ["fix workspace", { kind: "repair-bay" }, "P-007-breadcrumb-overflow"],
  ["show-runners", { kind: "observation-tower" }, "show-runners"],
];

describe("every redrawn object, in every state", () => {
  it("draws the same thing twice, in both themes, four seasons, selected or not, with or without motion", () => {
    for (const [label, object, name] of [...CASES, ...FOLDERS]) {
      const b = FOLDERS.some(([, , folder]) => folder === name) ? placed({ id: name, name }) : file(name);
      for (const motion of [false, true]) {
        reduced(motion);
        for (const theme of ["light", "dark"] as const) {
          for (const season of ["summer", "winter", "spring", "autumn"] as const) {
            for (const selected of [null, b.id]) {
              const c = ctx(theme, season, selected);
              const once = draw(object, b, c);
              expect(once.length, label).toBeGreaterThan(200);
              expect(draw(object, b, c), label).toBe(once);
              expect(once, label).not.toContain("NaN");
              if (motion) expect(once, label).not.toContain("<animate");
            }
          }
        }
      }
    }
  });

  it("stamps the permit with exactly what is recorded", () => {
    const stamp = (state: "in-development" | "released" | undefined): string => words(draw({ kind: "version-craft", state }, file("v2.md")));
    expect(stamp("in-development")).toBe("VERSION v2 IN DEVELOPMENT");
    expect(stamp("released")).toBe("VERSION v2 RELEASED");
    expect(stamp(undefined)).toBe("VERSION v2 NOT RECORDED");
  });

  it("shows the Story's number and name on the card, cut with an ellipsis past 50 characters, and one marked box for each of the six stages", () => {
    const short = draw(card("export reports", { ...underWay, sandbox: "completed" }), file("003-export-reports.md"));
    expect(words(short)).toContain("003");
    expect(short).toContain('data-story-name="export reports"');
    expect([...short.matchAll(/data-stage="[A-Za-z]+" data-mark="([a-z]+)"/g)].map((m) => m[1])).toEqual(["done", "done", "done", "done", "active", "none"]);
    const lettered = (markup: string): string => [...markup.matchAll(/font-size="7\.5"[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]).join(" ");
    expect(lettered(draw(card(long(50), underWay), file("004-long.md")))).toBe(long(50));
    const cut = lettered(draw(card(long(60), underWay), file("004-long.md")));
    expect(cut.endsWith("…")).toBe(true);
    expect(cut.length).toBeLessThanOrEqual(50);
    // the card takes a name from the file when it is given none
    expect(draw(card(undefined, underWay), file("003-export-reports.md"))).toContain('data-story-name="export reports"');
    expect(words(draw(card("export reports", undefined), file("003-export-reports.md")))).toContain("NOT RECORDED");
  });

  it("follows the registries' counts: notes and a figure, a dash when unreadable, the blockers' number only when it is given", () => {
    const board = (open: number | undefined): string => draw({ kind: "notice-board", open }, file("ISSUES.md"));
    expect((board(4).match(/data-notice="/g) ?? []).length).toBe(4);
    expect((board(23).match(/data-notice="/g) ?? []).length).toBe(6);
    expect(words(board(23))).toContain("23");
    expect(words(board(0))).toContain("0");
    expect(words(board(undefined))).toContain("–");
    expect(words(board(undefined))).not.toContain("0");
    const beacon = (object: WorldObject): string => draw(object, file("RELEASE-BLOCKERS.md"));
    expect(words(beacon({ kind: "warning-beacon", state: "open", open: 2 }))).toContain("2 OPEN BLOCKERS");
    expect(words(beacon({ kind: "warning-beacon", state: "open", open: 1 }))).toContain("1 OPEN BLOCKER");
    expect(words(beacon({ kind: "warning-beacon", state: "open", open: 1 }))).not.toContain("BLOCKERS OPEN");
    expect(words(beacon({ kind: "warning-beacon", state: "open" }))).toMatch(/OPEN BLOCKERS$/);
    expect(words(beacon({ kind: "warning-beacon", state: "open" }))).not.toMatch(/\d/);
    const clear = beacon({ kind: "warning-beacon", state: "clear" });
    expect(words(clear)).toContain("none open");
    expect(clear).not.toContain("<animate");
    expect(clear).not.toMatch(/#3f8a60|#377854|#7fc59a/); // none open is quiet, never green
    expect(words(beacon({ kind: "warning-beacon", state: "unknown" }))).toContain("not recorded");
  });

  it("raises every flat document to where a billboard's panel begins, on two stays with a hit area under it, and leaves the easel on its legs", () => {
    for (const [label, object, name] of CASES) {
      const markup = draw(object, file(name));
      if (object.kind === "glass-laboratory") expect(markup, label).not.toContain("data-stays");
      else {
        expect(markup, label).toContain("data-stays");
        expect(markup, label).toContain("M0 -18H40M0 18H40");
      }
      expect(markup, label).toContain('fill="transparent"');
    }
  });

  it("keeps a folder's name between what is drawn below and above it, without the problem's number on a fix workspace", () => {
    for (const [label, object, name] of FOLDERS) {
      const b = placed({ id: name, name, length: 260 });
      const c = ctx();
      const sx = foreshortening(b, c);
      const spot = labelSpot(object.kind, b, c);
      expect(spot.across, label).toBe(0);
      expect(spot.length, label).toBeGreaterThan(40 * sx);
      const moved = withLabelSpot(b, spot);
      expect(moved.length, label).toBe(spot.length);
      expect(Math.hypot(moved.base.x - b.base.x, moved.base.y - b.base.y), label).toBeCloseTo(spot.along, 9);
      expect(spot.text, label).toBe(object.kind === "repair-bay" ? "breadcrumb-overflow" : undefined);
    }
    // the generic building and billboard keep the usual spot
    expect(labelSpot(undefined, placed(), ctx())).toEqual({ across: 0, along: 0 });
  });

  it("letters its words at 4.5 to 1 or better on the light paper, lit or not, and on the night paper", () => {
    const luminance = (hex: string): number => {
      const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const contrast = (a: string, b: string): number => {
      const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
      return (hi + 0.05) / (lo + 0.05);
    };
    const paper = { light: ["#fffaf5", foundation.palettes.light.screen.lit, foundation.palettes.dark.screen.lit], night: [foundation.palettes.dark.screen.unlit] };
    const stamped = (object: WorldObject, name: string, c: SceneContext): string => [...draw(object, file(name), c).matchAll(/<g data-stamp="[^"]*"[^>]*><rect[^>]*stroke="(#[0-9a-f]{6})"/g)].at(-1)![1]!;
    const stamps: Array<[WorldObject, string]> = [
      [{ kind: "version-craft", state: "in-development" }, "v2.md"], [{ kind: "version-craft", state: "released" }, "v1.md"], [{ kind: "version-craft", state: undefined }, "v3.md"],
      [{ kind: "control-console", stages: undefined }, "001-a.md"], [{ kind: "tasks-station", slices: undefined }, "03-tasks.md"],
    ];
    for (const [object, name] of stamps) {
      for (const on of paper.light) expect(contrast(stamped(object, name, ctx()), on), `${name} on ${on}`).toBeGreaterThanOrEqual(4.5);
      for (const on of paper.night) expect(contrast(stamped(object, name, ctx("dark")), on), `${name} on ${on}`).toBeGreaterThanOrEqual(4.5);
    }
    for (const state of ["open", "clear", "unknown"] as const) {
      const ink = (c: SceneContext): string => /<text data-words="1"[^>]*style="fill:(#[0-9a-f]{6})"/.exec(draw({ kind: "warning-beacon", state }, file("RELEASE-BLOCKERS.md"), c))![1]!;
      for (const on of paper.light) expect(contrast(ink(ctx()), on), `${state} on ${on}`).toBeGreaterThanOrEqual(4.5);
      for (const on of paper.night) expect(contrast(ink(ctx("dark")), on), `${state} on ${on}`).toBeGreaterThanOrEqual(4.5);
    }
    for (const block of ["#4668b0", "#5273b9"]) expect(contrast("#ffffff", block)).toBeGreaterThanOrEqual(4.5);
  });

  it("holds none of the earlier drawings (FR-027)", () => {
    for (const name of ["versionSatellite", "controlConsole", "draftingStation", "glassLaboratory", "planBoard"]) expect(foundation).not.toHaveProperty(name);
    const hub = draw({ kind: "version-craft", state: "released" }, file("v1.md"));
    expect(hub).not.toContain("data-satellite");
    expect(draw({ kind: "version-craft", state: "in-development" }, file("v2.md"))).toContain("data-permit");
  });
});

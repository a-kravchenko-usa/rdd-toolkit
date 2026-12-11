import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { NEW_VERSION_ID, actionNotice, cities, isActionId, levelEntries, nodeIn, roleOf, type CityId } from "../src/experiments/04-two-cities/cities.js";
import { planOf, siteDims } from "../src/experiments/04-two-cities/architecture/site.js";
import { foreshortening, kitOf } from "../src/experiments/04-two-cities/architecture/kit.js";
import { lampsOf } from "../src/experiments/04-two-cities/architecture/documents.js";
import { STAGES, STAGE_STATUSES, acceptanceOf, blockerStateOf, completedFloors, isFinished, openIssuesOf, storyStagesOf, taskSlicesOf, versionOfHub, versionStateOf } from "../src/experiments/04-two-cities/stages.js";
import { renderSymbol } from "../src/experiments/04-two-cities/symbolShapes.js";
import { classifyWorldEntry } from "../src/experiments/04-two-cities/symbols.js";
import { defaultParams, planetOf, type Placed } from "../src/experiments/03-world-layout/geometry.js";
import type { SceneContext } from "../src/experiments/03-world-layout/skin.js";
import { pastelIsometric } from "../src/experiments/03-world-layout/skins/pastel-isometric/index.js";

// The architectural collection: the mock lifecycle data, the floors a Story's building is built from, and the geometry kit under it all.

const view = { width: 1440, height: 900 };
const planet = planetOf(defaultParams, view);
const ctx = (selectedId: string | null = null, theme: "light" | "dark" = "light"): SceneContext => ({
  theme, view, planet, params: defaultParams, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId, openFileId: null,
});
const placed = (over: Partial<Placed>): Placed => ({
  id: "x", kind: "folder", index: 0, name: "x", docs: 3, empty: false, alpha: 0, behind: false, angle: -0.4, length: 250, thickness: 46, scale: 1, opacity: 1,
  base: { x: 320, y: 400 }, tip: { x: 460, y: 330 }, ...over,
});
const html = (node: ReactNode): string => renderToStaticMarkup(createElement("svg", null, node));
const story = (id: string, over: Partial<Placed> = {}, selected: string | null = null): string => {
  const b = placed({ id: `@ongoing/${id}`, name: id.split("/").at(-1)!, ...over });
  return html(renderSymbol(classifyWorldEntry(b), b, ctx(selected), pastelIsometric, 0.85));
};
/** The state of every floor, bottom to top, as the drawing reports it. */
const floorsOf = (markup: string): string[] => [...markup.matchAll(/data-floor="(\d)" data-state="([a-z-]+)"/g)].map((m) => m[2]!);

beforeAll(() => {
  (globalThis as { document?: unknown }).document = { createElement: () => ({ getContext: () => null }) };
});

describe("the mock lifecycle data", () => {
  const storyIds = (): string[] => {
    const out: string[] = [];
    const walk = (path: string[]): void => {
      for (const entry of levelEntries("ongoing", path)) if (entry.kind === "folder" && classifyWorldEntry(entry).kind === "story") out.push(entry.id);
      for (const child of nodeIn("ongoing", path)!.children) walk([...path, child.name]);
    };
    walk([]);
    return out;
  };

  it("has every one of the four stage states somewhere, each stage carrying its own state", () => {
    const seen = new Set<string>();
    for (const id of storyIds()) for (const status of storyStagesOf(id)?.floors ?? []) seen.add(status);
    expect([...seen].sort()).toEqual([...STAGE_STATUSES].sort());
    expect(STAGES).toEqual(["specify", "plan", "tasks", "implement", "reconcile"]);
  });

  it("includes a finished Story, a Story with no stage information and a non-monotonic one, and never infers a stage from another", () => {
    expect(isFinished(storyStagesOf("@ongoing/v2/stories/003-project-state-and-file-system")!)).toBe(true);
    expect(storyStagesOf("@ongoing/v2/stories/009-agent-handbook")).toBeUndefined();
    // Tasks is completed while Plan is back in progress: the data says so, so it is so
    const odd = storyStagesOf("@ongoing/v2.1/stories/001-skin-system")!;
    expect(odd.floors).toEqual(["completed", "in-progress", "completed", "not-started", "not-started"]);
    expect(completedFloors(odd)).toBe(2);
  });

  it("keeps the optional Sandbox out of the five floors", () => {
    const withSandbox = storyStagesOf("@ongoing/v2/stories/007-world-navigation")!;
    expect(withSandbox.floors).toHaveLength(5);
    expect(withSandbox.sandbox).toBe("in-progress");
    expect(storyStagesOf("@ongoing/v2/stories/006-agent-sessions")!.sandbox).toBeUndefined();
    // a Story whose five stages are finished is finished whether or not its Sandbox was used
    expect(isFinished({ floors: ["completed", "completed", "completed", "completed", "completed"], sandbox: "in-progress" })).toBe(true);
  });

  it("knows each version's state, and which version a hub document belongs to", () => {
    expect(versionStateOf("v1")).toBe("released");
    expect(versionStateOf("v1.1")).toBe("released");
    expect(versionStateOf("v2")).toBe("in-development");
    expect(versionStateOf("nobody")).toBe("in-development");
    expect(versionStateOf("__proto__")).toBe("in-development");
    expect(versionOfHub("@ongoing/v2/v2.md")).toBe("v2");
    expect(versionOfHub("@ongoing/v2/stories/001/x.md")).toBeUndefined();
  });

  it("puts a reserved Show-Runners directory in Fundamental, a migration Story and sandbox notes in the mock tree, leaving the shared tree untouched", () => {
    expect(levelEntries("fundamental", []).some((e) => e.id === "show-runners")).toBe(true);
    expect(nodeIn("ongoing", ["v1", "stories"])!.children[0]!.name).toBe("000-migration");
    expect(nodeIn("ongoing", ["v2", "stories", "002-studio-foundation"])!.files.some((f) => f.name === "02b-sandbox-notes.md")).toBe(true);
    // the other Stories have no sandbox notes: the laboratory only exists where the document does
    expect(nodeIn("ongoing", ["v2", "stories", "006-agent-sessions"])!.files.some((f) => f.name === "02b-sandbox-notes.md")).toBe(false);
    expect((cities satisfies Record<CityId, unknown>).fundamental.root.children.some((c) => c.name === "show-runners")).toBe(true);
  });
});

describe("a Story's building", () => {
  it("is five floors, each built to the state of its own stage, bottom (Specify) to top (Reconcile)", () => {
    expect(floorsOf(story("v2/stories/006-agent-sessions"))).toEqual(["completed", "completed", "in-progress", "not-started", "not-started"]);
    expect(floorsOf(story("v2/stories/004-terminal-integration"))).toEqual(["completed", "completed", "completed", "completed", "awaiting-approval"]);
    expect(floorsOf(story("v2/stories/007-world-navigation"))).toEqual(["completed", "awaiting-approval", "not-started", "not-started", "not-started"]);
    expect(floorsOf(story("v2/stories/008-time-of-day-sky"))).toEqual(["in-progress", "not-started", "not-started", "not-started", "not-started"]);
  });

  it("builds each floor from what its own state says and nothing it merely follows", () => {
    // Tasks completed while Plan is in progress: the third floor is solid and the second is not
    expect(floorsOf(story("v2.1/stories/001-skin-system"))).toEqual(["completed", "in-progress", "completed", "not-started", "not-started"]);
    // a later stage that is active leaves the earlier unfinished floors as they are
    const { floors } = planOf({ floors: ["not-started", "not-started", "not-started", "in-progress", "not-started"] });
    expect(floors).toEqual(["not-started", "not-started", "not-started", "in-progress", "not-started"]);
  });

  it("keeps a crane while any floor is unfinished, and a finished Story has no crane, no framework and a crown", () => {
    for (const id of ["v2/stories/006-agent-sessions", "v2/stories/004-terminal-integration", "v2/stories/007-world-navigation", "v2.1/stories/001-skin-system"]) {
      expect(story(id), id).toContain('data-part="crane"');
      expect(story(id), id).not.toContain('data-part="crown"');
    }
    const done = story("v2/stories/003-project-state-and-file-system");
    expect(done).not.toContain('data-part="crane"');
    expect(floorsOf(done)).toEqual(Array(5).fill("completed"));
    expect(done).toContain('data-part="crown"');
    expect(done).toContain('data-site="finished"');
  });

  it("shows a neutral construction, with no completed floor and a crane, when there is no stage information", () => {
    const out = story("v2/stories/009-agent-handbook");
    expect(floorsOf(out)).toEqual(Array(5).fill("unknown"));
    expect(out).toContain('data-part="crane"');
    expect(out).not.toContain('data-state="completed"');
  });

  it("is the progress indicator itself: no text, no percentage, no bar, no badge", () => {
    for (const id of ["v2/stories/006-agent-sessions", "v2/stories/003-project-state-and-file-system", "v2/stories/009-agent-handbook"]) {
      const out = story(id);
      expect(out, id).not.toContain("<text");
      expect(out, id).not.toContain("%");
    }
  });

  it("keeps its final height whatever the state, and its crane never changes the height of the floors", () => {
    const a = siteDims(250, 46);
    const b = siteDims(250, 46);
    expect(a).toEqual(b);
    expect(a.floor * 5).toBeCloseTo(a.body);
    // a small Story is still tall enough for five legible floors
    expect(siteDims(44, 46).floor).toBeGreaterThanOrEqual(27);
    // the same placement is the same size in every state: finished, half built, barely begun, or with no information
    const reach = (id: string): string => /<polygon points="([^"]+)" fill="transparent"/.exec(story(id))![1]!;
    const ids = ["v2/stories/003-project-state-and-file-system", "v2/stories/006-agent-sessions", "v2/stories/008-time-of-day-sky", "v2/stories/009-agent-handbook"];
    expect(new Set(ids.map(reach)).size).toBe(1);
    expect(planOf(storyStagesOf("@ongoing/v2/stories/008-time-of-day-sky")).floors).toHaveLength(5);
  });

  it("lights its finished floors' windows when selected, and an empty Story stays dark", () => {
    const id = "v2/stories/006-agent-sessions";
    const lit = (out: string): number => (out.match(/opacity:1;transition:opacity 560ms/g) ?? []).length;
    expect(lit(story(id))).toBe(0);
    expect(lit(story(id, {}, `@ongoing/${id}`))).toBeGreaterThan(0);
    expect(lit(story(id, { empty: true }, `@ongoing/${id}`))).toBe(0);
  });

  it("has a different building for every different state of progress", () => {
    const ids = ["v2/stories/003-project-state-and-file-system", "v2/stories/004-terminal-integration", "v2/stories/005-document-viewer-and-editor", "v2/stories/006-agent-sessions", "v2/stories/007-world-navigation", "v2/stories/008-time-of-day-sky", "v2/stories/009-agent-handbook"];
    const drawn = ids.map((id) => story(id));
    expect(new Set(drawn).size).toBe(ids.length);
  });
});

describe("the control console", () => {
  it("has six lamps in lifecycle order, with Sandbox between Plan and Tasks", () => {
    expect(lampsOf(storyStagesOf("@ongoing/v2/stories/007-world-navigation"))).toEqual(["completed", "awaiting-approval", "in-progress", "not-started", "not-started", "not-started"]);
    expect(lampsOf(storyStagesOf("@ongoing/v2/stories/006-agent-sessions"))).toEqual(["completed", "completed", "unused", "in-progress", "not-started", "not-started"]);
    expect(lampsOf(undefined)).toEqual(Array(6).fill("unknown"));
  });

  it("draws every lamp, the unused Sandbox as an empty socket", () => {
    const b = placed({ id: "@ongoing/v2/stories/006-agent-sessions/006-agent-sessions.md", name: "006-agent-sessions.md", kind: "file", length: 232, thickness: 34, parts: { pole: 36, panel: 196 } });
    const out = html(renderSymbol({ kind: "story-hub", reserved: true }, b, ctx(), pastelIsometric, 0.85));
    expect((out.match(/data-lamp="/g) ?? []).length).toBe(6);
    expect(out).toContain('data-lamp="2" data-state="unused"');
  });
});

describe("the geometry kit", () => {
  it("reveals the faces the world's fixed extrusion points at, like the generic building", () => {
    const k = kitOf(placed({ angle: 0 }), 1);
    expect(k.dx).toBeGreaterThan(0); // the roof shows
    expect(k.dy).toBeLessThan(0); // the lit flank shows
    const tilted = kitOf(placed({ angle: -1.2 }), 1);
    expect(tilted.dy).toBeGreaterThan(0); // turned far enough, the far flank shows instead
  });

  it("foreshortens an object's height with the planet's turn, and never below a sliver", () => {
    const p = placed({ base: { x: planet.cx + planet.r, y: planet.cy } });
    expect(foreshortening(p, ctx())).toBeCloseTo(1);
    const turned = placed({ base: { x: planet.cx + planet.r * 0.3, y: planet.cy } });
    expect(foreshortening(turned, ctx())).toBeCloseTo(0.3);
    expect(foreshortening(placed({ base: { x: planet.cx, y: planet.cy } }), ctx())).toBeGreaterThan(0);
  });

  it("draws a box with only the faces it reveals, and a prism with one quad per revealed edge", () => {
    const k = kitOf(placed({ angle: 0 }), 1);
    const box = html(k.box({ x0: 0, x1: 10, y0: -5, y1: 5, z1: 8, tone: { front: "#111111", top: "#222222", side: "#333333" } }));
    expect((box.match(/<polygon/g) ?? []).length).toBe(2); // the roof and the lit flank
    expect(box).toContain("<rect");
    const tri = html(k.prism([[0, -5], [10, 0], [0, 5]], { z1: 8, tone: { front: "#111111", top: "#222222", side: "#333333" } }));
    expect((tri.match(/<polygon/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
});

// ---- the records, the registries and the mocked actions -----------------------------------------------------------------------------

const file = (id: string, over: Partial<Placed> = {}): Placed => placed({ id, name: id.split("/").at(-1)!, kind: "file", length: 232, thickness: 34, parts: { pole: 36, panel: 196 }, ...over });
const draw = (b: Placed, selected: string | null = null): string => html(renderSymbol(classifyWorldEntry(b), b, ctx(selected), pastelIsometric, 0.85));
const S = "@ongoing/v2/stories/";

describe("the registries", () => {
  it("shows the number of open Issues, a clean zero, and a dash (never a zero) when the registry is unavailable", () => {
    expect(openIssuesOf("v2")).toBe(5);
    expect(openIssuesOf("v1")).toBe(0);
    expect(openIssuesOf("v2.1")).toBeUndefined();
    expect(openIssuesOf("__proto__")).toBeUndefined();
    expect(draw(file("@ongoing/v2/ISSUES.md"))).toContain('data-notice-board="5"');
    expect(draw(file("@ongoing/v1/ISSUES.md"))).toContain('data-notice-board="0"');
    const unknown = draw(file("@ongoing/v2.1/ISSUES.md"));
    expect(unknown).toContain('data-notice-board="unknown"');
    expect(unknown).toContain(">–<");
    expect(unknown).not.toContain(">0<");
    // many notices are pinned to the board
    expect((draw(file("@ongoing/v2/ISSUES.md")).match(/data-notice="/g) ?? []).length).toBeGreaterThanOrEqual(5);
  });

  it("pulses a red lamp only when open Release Blockers are known, stays neutral when there are none, and says nothing when it cannot know", () => {
    expect(blockerStateOf("v2")).toBe("open");
    expect(blockerStateOf("v1")).toBe("clear");
    expect(blockerStateOf("v2.1")).toBe("unknown");
    const open = draw(file("@ongoing/v2/RELEASE-BLOCKERS.md"));
    const clear = draw(file("@ongoing/v1/RELEASE-BLOCKERS.md"));
    const unknown = draw(file("@ongoing/v2.1/RELEASE-BLOCKERS.md"));
    expect(open).toContain('data-beacon="open"');
    expect(open).toContain("<animate");
    for (const quiet of [clear, unknown]) {
      expect(quiet).not.toContain("<animate");
      expect(quiet).not.toContain("#ff7a59");
    }
    expect(unknown).toContain("stroke-dasharray"); // the indeterminate ring
    expect(new Set([open, clear, unknown]).size).toBe(3);
  });
});

describe("the checklist, the journal and the certificate", () => {
  it("ticks only the slices the mock data says are done, and nothing without data", () => {
    expect(taskSlicesOf(`${S}006-agent-sessions`)).toEqual([true, true, false, false, false]);
    expect(taskSlicesOf(`${S}007-world-navigation`)).toBeUndefined();
    const rows = (id: string): string[] => [...draw(file(id)).matchAll(/data-row="\d" data-done="([01])"/g)].map((m) => m[1]!);
    expect(rows(`${S}006-agent-sessions/03-tasks.md`)).toEqual(["1", "1", "0", "0", "0"]);
    expect(rows(`${S}007-world-navigation/03-tasks.md`)).toEqual(["0", "0", "0", "0", "0"]);
  });

  it("draws the journal as its own object", () => {
    const out = draw(file(`${S}002-studio-foundation/03-implementation-log.md`));
    expect(out).toContain('data-journal="1"');
    expect(out).not.toContain("billboard");
  });

  it("stamps the certificate's seal only when the mock state establishes acceptance", () => {
    expect(acceptanceOf(storyStagesOf(`${S}003-project-state-and-file-system`))).toBe("accepted");
    expect(acceptanceOf(storyStagesOf(`${S}004-terminal-integration`))).toBe("pending");
    expect(acceptanceOf(storyStagesOf(`${S}006-agent-sessions`))).toBe("none");
    expect(acceptanceOf(undefined)).toBe("none");
    expect(draw(file(`${S}003-project-state-and-file-system/04-reconcile.md`))).toContain('data-seal="accepted"');
    expect(draw(file(`${S}004-terminal-integration/04-reconcile.md`))).toContain('data-seal="pending"');
    const none = draw(file(`${S}006-agent-sessions/04-reconcile.md`));
    expect(none).toContain('data-seal="none"');
    expect(none).not.toContain('data-seal="accepted"');
    expect(draw(file(`${S}009-agent-handbook/04-reconcile.md`))).toContain('data-seal="none"');
  });
});

describe("the mocked actions", () => {
  it("stand at the end of Ongoing's root level and of an in-development version's Stories, and are neither files nor folders", () => {
    const root = levelEntries("ongoing", []);
    expect(roleOf(root.at(-1)!)).toBe("action");
    expect(root.at(-1)!.id).toBe(NEW_VERSION_ID);
    expect(levelEntries("fundamental", []).some((e) => roleOf(e) === "action")).toBe(false);
    const v2 = levelEntries("ongoing", ["v2", "stories"]);
    expect(roleOf(v2.at(-1)!)).toBe("action");
    expect(v2.at(-1)!.id).toBe("@action/new-story/v2");
    expect(levelEntries("ongoing", ["v1", "stories"]).some((e) => roleOf(e) === "action")).toBe(false); // v1 is released
    expect(nodeIn("ongoing", ["v2", "stories"])!.files.some((f) => isActionId(f.id))).toBe(false); // never part of the tree
    expect(actionNotice(NEW_VERSION_ID)).toContain("Nothing was executed");
  });

  it("draws a ghost building and an empty launchpad, each with a plus", () => {
    const ghost = draw(file("@action/new-story/v2", { name: "New Story" }));
    expect(ghost).toContain('data-ghost="new-story"');
    expect(ghost).toContain("stroke-dasharray");
    const pad = draw(file(NEW_VERSION_ID, { name: "New Version" }));
    expect(pad).toContain('data-launchpad="new-version"');
    expect(pad).toContain('data-plus="1"');
  });
});

describe("recognition and fallbacks", () => {
  it("leaves research notes and decision documents generic, and a reserved name outside its place generic", () => {
    expect(classifyWorldEntry({ id: `${S}006-agent-sessions/research-notes.md`, name: "research-notes.md", kind: "file" }).kind).toBe("markdown");
    expect(classifyWorldEntry({ id: "decisions/04-reconcile.md", name: "04-reconcile.md", kind: "file" }).kind).toBe("markdown");
    expect(classifyWorldEntry({ id: "@ongoing/v2/stories/ISSUES.md", name: "ISSUES.md", kind: "file" }).kind).toBe("markdown");
  });

  it("still draws the object when its state cannot be read", () => {
    // a Story id the stage table does not know, a registry for a version nobody knows: the object stays, neutral
    expect(draw(placed({ id: "@ongoing/v9/stories/001-x", name: "001-x" }))).toContain('data-site="building"');
    expect(draw(file("@ongoing/v9/RELEASE-BLOCKERS.md"))).toContain('data-beacon="unknown"');
    expect(draw(file("@ongoing/v9/ISSUES.md"))).toContain('data-notice-board="unknown"');
  });
});

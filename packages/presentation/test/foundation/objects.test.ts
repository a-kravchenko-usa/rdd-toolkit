import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { defaultParams, genericObject, pastelIsometric, planetOf, renderObject, type Placed, type SceneContext, type Season, type StageStatus, type StoryStages, type WorldObject, type WorldSkin } from "../../src/foundation/index.js";

// Story v2/007, VC-08 (FR-002 (c), FR-006, FR-011, AC-006, AC-010, plan C-1): every object of the catalogue in every state it can take, in both themes, all four seasons, selected and not;
// recognition failure versus state failure; the ambient animations and their calm state. The objects are drawn from the state their consumer hands them.

const view = { width: 1440, height: 900 };
const planet = planetOf(defaultParams, view);
const ctx = (theme: "light" | "dark" = "light", season: Season = "summer", selectedId: string | null = null): SceneContext => ({
  theme, season, view, planet, params: defaultParams, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId, openFileId: null,
});
const placed = (over: Partial<Placed> = {}): Placed => ({
  id: "x", kind: "folder", index: 0, name: "x", docs: 3, empty: false, alpha: 0, behind: false, angle: -0.4, length: 250, thickness: 46, scale: 1, opacity: 1,
  base: { x: 320, y: 400 }, tip: { x: 460, y: 330 }, ...over,
});
const file = (over: Partial<Placed> = {}): Placed => placed({ kind: "file", length: 232, thickness: 34, parts: { pole: 36, panel: 196 }, ...over });
const html = (node: ReactNode): string => renderToStaticMarkup(createElement("svg", null, node));
const draw = (object: WorldObject | undefined, b: Placed, c: SceneContext = ctx(), skin: WorldSkin = pastelIsometric): string => html(renderObject(object, b, c, skin));

beforeAll(() => {
  (globalThis as { document?: unknown }).document = { createElement: () => ({ getContext: () => null }) };
});
afterEach(() => {
  delete (globalThis as { matchMedia?: unknown }).matchMedia;
});

const stages = (status: StageStatus, sandbox?: StageStatus): StoryStages => ({ floors: [status, status, status, status, status], ...(sandbox === undefined ? {} : { sandbox }) });
const mixed: StoryStages = { floors: ["completed", "completed", "in-progress", "not-started", "not-started"], sandbox: "completed" };
const sign = { city: "ongoing", name: "Ongoing", directory: "knowledge/ongoing" } as const;

/** Every kind, with each state it can take. `neutral` marks the states that mean "no information". */
const kinds: { label: string; object: WorldObject; asFile: boolean; neutral?: boolean }[] = [
  { label: "city sign (Ongoing)", object: { kind: "city-sign", sign }, asFile: true },
  { label: "city sign (Fundamental)", object: { kind: "city-sign", sign: { city: "fundamental", name: "Fundamental", directory: "knowledge/fundamental" } }, asFile: true },
  { label: "headquarters", object: { kind: "headquarters" }, asFile: false },
  { label: "version craft, in development", object: { kind: "version-craft", state: "in-development" }, asFile: true },
  { label: "version craft, released", object: { kind: "version-craft", state: "released" }, asFile: true },
  { label: "factory", object: { kind: "factory" }, asFile: false },
  { label: "story site, no information", object: { kind: "construction-site", stages: undefined }, asFile: false, neutral: true },
  { label: "story site, nothing started", object: { kind: "construction-site", stages: stages("not-started") }, asFile: false },
  { label: "story site, in progress", object: { kind: "construction-site", stages: stages("in-progress") }, asFile: false },
  { label: "story site, awaiting approval", object: { kind: "construction-site", stages: stages("awaiting-approval") }, asFile: false },
  { label: "story site, completed", object: { kind: "construction-site", stages: stages("completed") }, asFile: false },
  { label: "story site, mixed with a sandbox", object: { kind: "construction-site", stages: mixed }, asFile: false },
  { label: "story site, paused", object: { kind: "construction-site", stages: mixed, paused: true }, asFile: false },
  { label: "Superstory, no information", object: { kind: "superstory", flag: undefined }, asFile: false, neutral: true },
  { label: "Superstory, waiting", object: { kind: "superstory", flag: { icon: "waiting", text: "2/4" } }, asFile: false },
  { label: "Superstory hub, no information", object: { kind: "superstory-hub", hub: undefined }, asFile: true, neutral: true },
  { label: "Superstory hub, two parts", object: { kind: "superstory-hub", hub: { rows: [{ number: "001", name: "a", status: "paused" }, { number: "002", name: "b", status: "no-folder" }], count: "0 of 2 parts finished", closure: "not closed" } }, asFile: true },
  { label: "folder without a usable hub", object: { kind: "unknown-hub" }, asFile: false, neutral: true },
  { label: "cargo terminal", object: { kind: "cargo-terminal" }, asFile: false },
  { label: "control console, no information", object: { kind: "control-console", stages: undefined }, asFile: true, neutral: true },
  { label: "control console, mixed", object: { kind: "control-console", stages: mixed }, asFile: true },
  { label: "target monument", object: { kind: "target-monument" }, asFile: true },
  { label: "drafting station", object: { kind: "drafting-station" }, asFile: true },
  { label: "glass laboratory", object: { kind: "glass-laboratory" }, asFile: true },
  { label: "tasks station, no slices", object: { kind: "tasks-station", slices: undefined }, asFile: true, neutral: true },
  { label: "tasks station, some done", object: { kind: "tasks-station", slices: [true, true, false, false] }, asFile: true },
  { label: "implementation journal", object: { kind: "implementation-journal" }, asFile: true },
  { label: "certificate, no information", object: { kind: "acceptance-certificate", stages: undefined }, asFile: true, neutral: true },
  { label: "certificate, awaiting approval", object: { kind: "acceptance-certificate", stages: stages("awaiting-approval") }, asFile: true },
  { label: "certificate, accepted", object: { kind: "acceptance-certificate", stages: stages("completed") }, asFile: true },
  { label: "notice board, unavailable", object: { kind: "notice-board", open: undefined }, asFile: true, neutral: true },
  { label: "notice board, none open", object: { kind: "notice-board", open: 0 }, asFile: true },
  { label: "notice board, some open", object: { kind: "notice-board", open: 4 }, asFile: true },
  { label: "beacon, unknown", object: { kind: "warning-beacon", state: "unknown" }, asFile: true, neutral: true },
  { label: "beacon, clear", object: { kind: "warning-beacon", state: "clear" }, asFile: true },
  { label: "beacon, open", object: { kind: "warning-beacon", state: "open" }, asFile: true },
  { label: "ghost building (New Story)", object: { kind: "ghost-building" }, asFile: true },
  { label: "launchpad (New Version)", object: { kind: "launchpad" }, asFile: true },
  { label: "repair workshop", object: { kind: "repair-workshop" }, asFile: false },
  { label: "repair bay", object: { kind: "repair-bay" }, asFile: false },
  { label: "observation tower", object: { kind: "observation-tower" }, asFile: false },
  { label: "file marker", object: { kind: "file-marker" }, asFile: true },
];
const subject = (asFile: boolean): Placed => (asFile ? file({ id: "doc.md", name: "doc.md" }) : placed({ id: "dir", name: "dir" }));
const seasons: Season[] = ["summer", "winter", "spring", "autumn"];

describe("every object of the catalogue", () => {
  for (const { label, object, asFile } of kinds) {
    it(`${label}: draws a deterministic, non-empty, specialized object in both themes, all four seasons, selected and not`, () => {
      const b = subject(asFile);
      const generic = html(genericObject(b, ctx(), pastelIsometric));
      for (const theme of ["light", "dark"] as const) {
        for (const season of seasons) {
          for (const selected of [null, b.id]) {
            const c = ctx(theme, season, selected);
            const once = draw(object, b, c);
            expect(once.length, `${label} ${theme} ${season}`).toBeGreaterThan(40);
            expect(draw(object, b, c)).toBe(once);
          }
        }
      }
      expect(draw(object, b)).not.toBe(generic);
    });
  }

  it("shows each state of a stateful object differently where the baseline says it does", () => {
    const site = (s: StoryStages | undefined) => draw({ kind: "construction-site", stages: s }, placed({ id: "s" }));
    const markups = [site(stages("not-started")), site(stages("in-progress")), site(stages("awaiting-approval")), site(stages("completed")), site(undefined)];
    expect(new Set(markups).size).toBe(5);
    const beacon = (state: "open" | "clear" | "unknown") => draw({ kind: "warning-beacon", state }, file({ id: "b.md" }));
    expect(new Set([beacon("open"), beacon("clear"), beacon("unknown")]).size).toBe(3);
    const cert = (s: StoryStages | undefined) => draw({ kind: "acceptance-certificate", stages: s }, file({ id: "c.md" }));
    expect(new Set([cert(undefined), cert(stages("awaiting-approval")), cert(stages("completed"))]).size).toBe(3);
    const board = (open: number | undefined) => draw({ kind: "notice-board", open }, file({ id: "n.md" }));
    expect(new Set([board(undefined), board(0), board(3)]).size).toBe(3);
    expect(board(undefined)).toContain("–");
    expect(board(0)).not.toContain("–");
  });

  it("lights an object's windows on selection and leaves an empty folder's dark", () => {
    const folder = placed({ id: "dir", name: "dir" });
    const lit = draw({ kind: "headquarters" }, folder, ctx("light", "summer", "dir"));
    const unlit = draw({ kind: "headquarters" }, folder, ctx());
    expect(lit).not.toBe(unlit);
    const empty = placed({ id: "dir", name: "dir", empty: true });
    expect(draw({ kind: "headquarters" }, empty, ctx("light", "summer", "dir"))).toBe(draw({ kind: "headquarters" }, empty, ctx()));
  });
});

describe("recognition and state failures are different (plan C-1)", () => {
  const stateful: { label: string; build: (state: unknown) => WorldObject; asFile: boolean; unavailable: unknown }[] = [
    { label: "version craft", build: (state) => ({ kind: "version-craft", state: state as "released" }), asFile: true, unavailable: undefined },
    { label: "story site", build: (state) => ({ kind: "construction-site", stages: state as StoryStages }), asFile: false, unavailable: undefined },
    { label: "Superstory", build: (state) => ({ kind: "superstory", flag: state as { text: string } }), asFile: false, unavailable: undefined },
    { label: "Superstory hub", build: (state) => ({ kind: "superstory-hub", hub: state as undefined }), asFile: true, unavailable: undefined },
    { label: "control console", build: (state) => ({ kind: "control-console", stages: state as StoryStages }), asFile: true, unavailable: undefined },
    { label: "tasks station", build: (state) => ({ kind: "tasks-station", slices: state as boolean[] }), asFile: true, unavailable: undefined },
    { label: "certificate", build: (state) => ({ kind: "acceptance-certificate", stages: state as StoryStages }), asFile: true, unavailable: undefined },
    { label: "notice board", build: (state) => ({ kind: "notice-board", open: state as number }), asFile: true, unavailable: undefined },
    { label: "beacon", build: (state) => ({ kind: "warning-beacon", state: state as "open" }), asFile: true, unavailable: undefined },
  ];
  const malformed: unknown[] = [null, "completed", 42, {}, { floors: ["completed"] }, { floors: ["completed", "completed", "completed", "completed", "bogus"] }, [1, 2], -3, 1.5, "open!"];

  for (const { label, build, asFile, unavailable } of stateful) {
    it(`${label}: an unavailable or malformed state keeps its specialized geometry in the neutral state, never the generic object`, () => {
      const b = subject(asFile);
      const generic = html(genericObject(b, ctx(), pastelIsometric));
      const neutral = draw(build(unavailable), b);
      expect(neutral).not.toBe(generic);
      for (const state of malformed) {
        const drawn = draw(build(state), b);
        expect(drawn, `${label} ${JSON.stringify(state)}`).not.toBe(generic);
      }
    });
  }

  it("treats a malformed state exactly as an unavailable one (a beacon, a board, a site, a certificate)", () => {
    const b = file({ id: "d.md" });
    expect(draw({ kind: "warning-beacon", state: "bogus" as "open" }, b)).toBe(draw({ kind: "warning-beacon", state: undefined }, b));
    expect(draw({ kind: "notice-board", open: -1 }, b)).toBe(draw({ kind: "notice-board", open: undefined }, b));
    expect(draw({ kind: "acceptance-certificate", stages: { floors: [] } as unknown as StoryStages }, b)).toBe(draw({ kind: "acceptance-certificate", stages: undefined }, b));
    const folder = placed({ id: "f" });
    expect(draw({ kind: "construction-site", stages: "x" as unknown as StoryStages }, folder)).toBe(draw({ kind: "construction-site", stages: undefined }, folder));
  });

  it("draws an entry the consumer does not recognize as the generic building, billboard or nothing more", () => {
    const folder = placed({ id: "f" });
    const doc = file({ id: "d.md" });
    expect(draw(undefined, folder)).toBe(html(pastelIsometric.building(folder, ctx())));
    expect(draw(undefined, doc)).toBe(html(pastelIsometric.billboard(doc, ctx())));
    expect(draw({ kind: "nonsense" } as unknown as WorldObject, folder)).toBe(draw(undefined, folder));
  });

  it("redraws an object whose state makes its drawing throw in the neutral state, and only a throw there too gives the generic one", () => {
    const folder = placed({ id: "f" });
    const exploding = { get floors(): never { throw new Error("boom"); } } as unknown as StoryStages;
    expect(draw({ kind: "construction-site", stages: exploding }, folder)).toBe(draw({ kind: "construction-site", stages: undefined }, folder));
    const stub: WorldSkin = {
      ...pastelIsometric,
      building: () => createElement("g", { "data-generic": "building" }),
      billboard: () => createElement("g", { "data-generic": "billboard" }),
    };
    const broken = placed({ id: "f", base: undefined as unknown as Placed["base"] });
    expect(draw({ kind: "headquarters" }, broken, ctx(), stub)).toContain('data-generic="building"');
    expect(draw({ kind: "notice-board", open: 2 }, { ...broken, kind: "file" }, ctx(), stub)).toContain('data-generic="billboard"');
  });
});

describe("the ambient animations", () => {
  const withMotion = (reduced: boolean) => {
    (globalThis as { matchMedia?: unknown }).matchMedia = () => ({ matches: reduced });
  };

  it("run (the chimney smoke, the beacon's lamp and cones) and are still under reduced motion", () => {
    const factory = placed({ id: "stories", name: "stories" });
    const beacon = file({ id: "b.md" });
    withMotion(false);
    const smoke = draw({ kind: "factory" }, factory);
    const lamp = draw({ kind: "warning-beacon", state: "open" }, beacon);
    expect(smoke).toContain("<animate");
    expect(lamp).toContain("<animate");
    withMotion(true);
    expect(draw({ kind: "factory" }, factory)).not.toContain("<animate");
    expect(draw({ kind: "warning-beacon", state: "open" }, beacon)).not.toContain("<animate");
  });
});

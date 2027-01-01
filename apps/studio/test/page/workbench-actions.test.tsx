import { factsOf } from "@rdd-toolkit/presentation/world";
import type { Row } from "@rdd-toolkit/presentation/workbench";
import { guidanceFor, superstoryGuidance } from "@rdd-toolkit/presentation/commands";
import type { Snapshot } from "@rdd-toolkit/presentation/snapshot";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import type { CommandsController, CommandsModel } from "../../src/page/commands/controller.js";
import type { CommandEntry } from "../../src/page/commands/entry.js";
import { initialObservation, viewOf } from "../../src/page/observation.js";
import { KnowledgeWindow, NOWHERE } from "../../src/page/workbench/KnowledgeWindow.js";
import { heightOf, linesOf, noteHeight } from "../../src/page/workbench/window.js";
import { COMMANDS } from "./commands/support.js";

// Story v3.2/002, slice 7 (VC-07 in part; FR-040, FR-047, FR-056; AC-037, AC-048): what can be started, on the rows as they are drawn. Where each command stands and why is checked in the package; pressing,
// the menu, focus and keys in both engines by `tests/browser/test/workbench-sc-002.test.ts`.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const nothing = (): void => undefined;
type Node = { name: string; type: string; size?: number; children?: Node[] };
const folder = (name: string, children: Node[] = []): Node => ({ name, type: "directory", children });
const file = (name: string): Node => ({ name, type: "file", size: 9 });
const [V, S] = ["knowledge/ongoing/v2", "knowledge/ongoing/v2/stories/002-lantern"];
const project = (status = "In Development"): Snapshot =>
  ({
    snapshot: 1, methodology: { declared: "4.0.0", bundled: "4.0.0", development: false },
    knowledge: { presence: "present", node: folder("knowledge", [folder("fundamental", [file("README.md")]), folder("ongoing", [folder("v2", [folder("stories", [folder("002-lantern", [file("01-spec.md")]), folder("003-suite", [file("003-suite.md")])]), file("v2.md")])])]) },
    records: {
      type: "records", status: "read", development: false, versions: [{ path: V, status, released: null, issues: { open: 0 }, blockers: { open: 0 } }],
      stories: [{ path: S, stages: ["Completed", "Not Started", "Not Started", "Not Started", "Not Started", "Not Started"], slices: { no: "missing" } }],
      superstories: [{ path: `${V}/stories/003-suite`, closed: null, parts: [{ part: { number: "001", name: "pool" }, status: "Proposed" }] }],
    },
  }) as unknown as Snapshot;

const observed = { ...viewOf({ ...initialObservation(), received: true }, "connected"), showTree: true, status: "Up to date" };
const draw = (snapshot: Snapshot, commanded = true): string => {
  const facts = factsOf(snapshot.records);
  const entry = { unavailable: nothing, guidance: (story: string) => guidanceFor(facts, story, () => undefined), superstoryGuidance: (path: string) => superstoryGuidance(facts, path, [], () => undefined) } as unknown as CommandEntry;
  const model: CommandsModel = { serial: 0, connected: true, arrived: new Set(), commands: COMMANDS };
  return renderToStaticMarkup(
    <KnowledgeWindow
      layout={{ city: { view: observed, snapshot, onOpen: nothing }, documents: [], ...(commanded ? { commands: { model, controller: {} as CommandsController } } : {}) }} observed={observed} entry={commanded ? entry : undefined}
      rect={{ x: 12, y: 50, w: 300, h: 800 }} onRect={nothing} view={{ width: 1440, height: 900 }} theme="light" shared={{ place: undefined }} onSay={nothing}
      place={{ ...NOWHERE(), unfolded: new Set(["knowledge/ongoing", "knowledge/fundamental", V, `${V}/stories`, S]) }}
    />,
  );
};
/** The markup of one row, by the beginning of its name. */
const row = (markup: string, start: string): string => markup.split('<div role="row"').find((part) => part.includes(` aria-label="${start}`)) ?? "";
const buttons = (markup: string): string[] => [...markup.matchAll(/<button [^>]*data-row-action[^>]*aria-label="([^"]*)"/g)].map((match) => match[1] ?? "");

describe("the rows", () => {
  const markup = draw(project());

  it("have at most one action of their own and one key for the others, in a cell of their own", () => {
    for (const part of markup.split('<div role="row"').slice(1)) {
      expect(buttons(part).length).toBeLessThanOrEqual(2);
      expect((part.match(/role="gridcell"/g) ?? []).length).toBe(buttons(part).length === 0 ? 1 : 2);
      expect((part.match(/aria-haspopup="menu"/g) ?? []).length).toBeLessThanOrEqual(1);
    }
    expect(buttons(row(markup, "Ongoing"))).toEqual(["New Version for the project: starts /rdd-register-version"]);
    expect(buttons(row(markup, "v2, version folder"))).toEqual(["New Story for v2: starts /rdd-specify", "More actions for v2"]);
    expect(buttons(row(markup, "003-suite, Superstory"))).toEqual(["New Story in it for 003-suite: starts /rdd-specify", "More actions for 003-suite"]);
    expect(buttons(row(markup, "002-lantern, Story"))).toEqual([]);
    expect(buttons(row(markup, "Fundamental"))).toEqual([]);
  });

  it("have Run on each stage: filled where it is suggested, pale and without effect where it is not offered, with the reason as the row's description", () => {
    expect(buttons(row(markup, "Plan,"))).toEqual(["Run Plan for 002-lantern: starts /rdd-plan; suggested: Specify is recorded Completed and Plan Not Started"]);
    expect(row(markup, "Plan,")).toContain('data-primary=""');
    expect(row(markup, "Tasks,")).toMatch(/aria-disabled="true"[^>]*aria-label="Run Tasks for 002-lantern: starts \/rdd-tasks; unavailable: needs an approved plan"/);
    expect(row(markup, "Tasks,")).toContain('aria-description="needs an approved plan"');
    expect(row(markup, "002-lantern, Story")).toContain("Suggested: Plan");
    expect(markup).toMatch(/<p class="wb-note"[^>]*aria-hidden="true"[^>]*>Suggested: Plan<\/p>/);
  });

  it("keep one tab stop: actions of a row that is not chosen are out of the way", () => {
    expect(markup.match(/tabindex="0"/gi)?.length).toBe(buttons(row(markup, "Ongoing")).length + 1 + (markup.match(/class="[^"]*fw[^"]*"[^>]*tabindex="0"/gi)?.length ?? 0));
  });

  it("of a released version offer nothing, and their one key leads to the reasons", () => {
    const released = draw(project("Released"));
    expect(buttons(row(released, "v2, version folder"))).toEqual(["Actions for v2"]);
    expect(row(released, "Plan,")).toContain("unavailable: v2 is recorded Released");
  });

  it("have no action, no note and no sessions without the page's commands", () => {
    const without = draw(project(), false);
    expect(without).not.toMatch(/data-row-action|wb-note|Agent sessions/);
    expect(without).toContain('role="treegrid"');
  });

  it("stand beside the control that shows the sessions in their place", () => {
    expect(markup).toMatch(/aria-label="Agent sessions"[^>]*aria-pressed="false"/);
  });
});

describe("the place of what is said", () => {
  const line = (key: string, level: number, unfolded?: boolean): Row => ({ key, path: key, level, kind: "story", name: key, words: key, at: 1, of: 1, ...(unfolded === undefined ? {} : { unfolded }) });
  it("is after everything in the Story or Superstory, also inside one another and at the end", () => {
    const rows = [line("a", 2, true), line("b", 3, true), line("c", 4), line("d", 3), line("e", 2, true)];
    expect(linesOf(rows, () => true).map(({ key }) => key)).toEqual(["a", "b", "c", "b#note", "d", "a#note", "e", "e#note"]);
    expect(linesOf(rows, () => false).map(({ key }) => key)).toEqual(["a", "b", "c", "d", "e"]);
  });
  it("has the height of its sentence, and never less than a line", () => {
    expect(noteHeight("", 4)).toBe(noteHeight("Suggested: Plan", 4));
    expect(noteHeight("x".repeat(50), 4)).toBeGreaterThan(noteHeight("Suggested: Plan", 4));
    expect(noteHeight("Suggested: Plan", 4)).toBeLessThan(2 * heightOf(line("a", 1)));
  });
});

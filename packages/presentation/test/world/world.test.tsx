import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { sceneAt } from "../../src/world/World.js";
import type { Snapshot } from "../../src/snapshot/index.js";
import { validateSnapshot } from "../../src/snapshot/validate.js";
import * as composition from "../../src/world/CityWorld.js";
import { factsOf, initialFacts } from "../../src/world/facts.js";
import { MARKER, World, type WorldHandlers, type WorldProps } from "../../src/world/index.js";
import { opaque } from "../../src/foundation/chrome/tokens.js";

// Story v3/005, Slice 10: the world as a consumer uses it (FR-009, FR-014, FR-015, FR-018, FR-043; AC-007, AC-013, AC-014, AC-017). The composition's own rules are tested by the
// suites that moved here with it; these cases hold what `World` adds: the snapshot it draws from, the handlers it offers, and what it does with a snapshot it cannot draw.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

type Node = { name: string; type: "directory" | "file"; children?: Node[] };
const file = (name: string): Node => ({ name, type: "file" });
const dir = (name: string, ...children: Node[]): Node => ({ name, type: "directory", children: children.sort((a, b) => (a.name < b.name ? -1 : 1)) });
const V1 = "knowledge/ongoing/v1";
const V2 = "knowledge/ongoing/v2";
const STORY = `${V2}/stories/001-lantern`;

const tree = (): Node =>
  dir("knowledge", dir("fundamental", file("overview.md"), dir("product", file("a.md"))), dir("ongoing", dir("v1", file("v1.md")), dir("v2", file("v2.md"), file("ISSUES.md"), file("RELEASE-BLOCKERS.md"), dir("fixes", dir("Q-001-leak", file("notes.md"))), dir("stories", dir("001-lantern", file("001-lantern.md"), file("01-spec.md"))))));

type Records = Snapshot["records"];
const read = (status: unknown = "In Development", stage: unknown = "In Progress", registry: unknown = { open: 2 }): Records =>
  ({
    type: "records",
    status: "read",
    development: false,
    versions: [
      { path: V1, status: "Released", released: "2026-03-04", issues: { open: 0 }, blockers: { open: 0 } },
      { path: V2, status, released: null, issues: registry, blockers: registry },
    ],
    stories: [{ path: STORY, stages: ["Completed", stage, "Skipped", "Not Started", "Not Started", "Not Started"], slices: [true, false] }],
  }) as Records;

const snapshotWith = (records: Records): Snapshot => ({
  snapshot: 1,
  methodology: { declared: null, bundled: null, development: records.status === "read" ? records.development : null },
  knowledge: { presence: "present", node: tree() },
  records,
});

const viewport = { width: 1280, height: 800 };
const time = { now: new Date(2026, 5, 21, 14) };
const scene = { ...sceneAt(time, viewport), viewport };
const nothing = (): void => undefined;
const all: WorldHandlers = { openDocument: nothing, action: nothing, board: { label: (story) => `Actions of ${story}`, render: () => null }, tree: { state: { kind: "clean" }, onOpen: nothing } };
const render = (props: Partial<WorldProps>): string => renderToStaticMarkup(<World time={time} size={viewport} {...props} />);
const caption = (markup: string): string => /<div class="world-caption"[^>]*>([\s\S]*?)<\/div>/.exec(markup)?.[1]?.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim() ?? "";

describe("what the world is drawn from (FR-011, FR-018, AC-017)", () => {
  const variants: Array<[string, Records]> = [
    ["read", read()],
    ["pending", { type: "records", status: "pending" }],
    ["unsupported", { type: "records", status: "unsupported" }],
    ["failed", { type: "records", status: "failed" }],
    ...(["In Development", "Released"] as const).map((status): [string, Records] => [`version ${status}`, read(status)]),
    ...(["Not Started", "In Progress", "Awaiting Approval", "Completed"] as const).map((stage): [string, Records] => [`stage ${stage}`, read("In Development", stage)]),
    ...(["missing", "unreadable", "invalid", "ambiguous"] as const).map((no): [string, Records] => [`no information: ${no}`, read({ no }, { no }, { no })]),
  ];

  it.each(variants)("%s: the snapshot alone gives the markup of the composition over its area and the facts its records state", (_name, records) => {
    const snapshot = snapshotWith(records);
    expect(validateSnapshot(snapshot)).toEqual([]);
    const direct = renderToStaticMarkup(
      <composition.CityWorld {...scene} chipSurface={opaque(scene.chrome.chipBackground)} view={{ status: "", possiblyOutOfDate: undefined, showTree: true, areas: [{ name: "knowledge", view: snapshot.knowledge as never }], activity: [] }} facts={factsOf(records)} openPath={undefined} onOpen={nothing} onAction={nothing} />,
    );
    expect(render({ snapshot, handlers: { openDocument: nothing, action: nothing } })).toBe(direct);
  });

  it("draws the pad rocket's shortcut and the sky satellite's from the records alone", () => {
    const markup = render({ snapshot: snapshotWith(read()), handlers: all });
    expect(markup).toMatch(/<button[^>]*class="world-shortcut[^"]*"[^>]*aria-label="[^"]*v2[^"]*"/);
    expect(markup).toMatch(/<button[^>]*class="world-shortcut[^"]*"[^>]*aria-label="[^"]*v1[^"]*"/);
  });
});

describe("no information is never a value (FR-009, AC-007)", () => {
  it.each(["missing", "unreadable", "invalid", "ambiguous"] as const)("a fact that is %s gives no zero, no Not Started and no \"none open\"", (no) => {
    const facts = factsOf(read({ no }, { no }, { no }));
    expect(facts).toMatchObject({ kind: "read", versions: { [V2]: { status: { no }, issues: { no }, blockers: { no } } } });
    expect(facts.kind === "read" && facts.stories[STORY]?.stages[1]).toEqual({ no });
    const markup = render({ snapshot: snapshotWith(read({ no }, { no }, { no })), handlers: all });
    expect(markup).not.toMatch(/none open|no open issues/i);
  });

  it.each(["pending", "unsupported", "failed"] as const)("records that are %s state nothing at all: no version shortcut and no recorded term", (status) => {
    const records = { type: "records", status } as Records;
    expect(factsOf(records)).toEqual(status === "pending" ? initialFacts() : { kind: status });
    const markup = render({ snapshot: snapshotWith(records), handlers: all });
    expect(markup).not.toMatch(/in development \(recorded\)|released \(recorded\)|Go to v/);
  });

  it("an invalid snapshot draws the open country with a sentence, and nothing of the project", () => {
    const broken = { ...snapshotWith(read()), knowledge: { presence: "present", node: dir("knowledge", file(""), dir("fundamental", file("a.md"))) } } as Snapshot;
    const problem = validateSnapshot(broken)[0]!;
    const markup = render({ snapshot: broken, handlers: all });
    expect(caption(markup)).toBe(`This project cannot be drawn: its snapshot is not valid (${problem.rule} at ${problem.path}).`);
    expect(markup).toContain("w-scene");
    expect(markup).not.toMatch(/data-role="(?:sign|folder|file)"|class="world-levels"[\s\S]*v2/);
  });

  it("with no snapshot the world is the open country, in the consumer's words when it gives some", () => {
    expect(caption(render({}))).toBe("There is no project to draw.");
    expect(caption(render({ observation: { status: "Waiting for the demo…", showTree: false } }))).toBe("Waiting for the demo…");
  });

  it("says that what is shown may be out of date only when the consumer says so", () => {
    const snapshot = snapshotWith(read());
    expect(caption(render({ snapshot }))).not.toContain("Possibly out of date");
    expect(caption(render({ snapshot, observation: { status: "", showTree: true, possiblyOutOfDate: "The demo is paused." } }))).toContain("Possibly out of date. The demo is paused.");
  });
});

describe("action points are offered only with their handler (FR-014, AC-013)", () => {
  const snapshot = snapshotWith(read());
  const propsFor = (handlers: WorldHandlers | undefined) => {
    const seen: Array<Parameters<typeof composition.CityWorld>[0] | Record<string, unknown>> = [];
    const spy = vi.spyOn(composition.CityWorld as unknown as { type: (props: Record<string, unknown>) => null }, "type").mockImplementation((props) => {
      seen.push(props);
      return null;
    });
    try {
      render({ snapshot, ...(handlers === undefined ? {} : { handlers }) });
    } finally {
      spy.mockRestore();
    }
    return seen[0] as Parameters<NonNullable<(typeof composition.CityWorld)["type"]>>[0];
  };

  it("with every handler absent, no action point is rendered or listed", () => {
    const markup = render({ snapshot });
    expect(markup).toContain('class="world-levels"');
    expect(markup).not.toMatch(/action, starts|records a release already performed|world-release|world-actions|world-tree|Review changes|New Version|Report a defect|New Story/);
  });

  it("with the action handler, Ongoing's root lists its action points", () => {
    const markup = render({ snapshot, handlers: { action: nothing } });
    expect(markup).toContain("New Version: action, starts /rdd-register-version");
  });

  it("says why a command cannot run here when the consumer says so", () => {
    const markup = render({ snapshot, handlers: { action: nothing, actionUnavailable: () => "this is a demonstration" } });
    expect(markup).toContain("New Version: action, starts /rdd-register-version; unavailable: this is a demonstration");
  });

  it.each(["New Version", "Report a defect", "New Story", "Release"])("%s reaches exactly the action handler, with what was asked", (label) => {
    const calls: unknown[] = [];
    const others: string[] = [];
    const action = (...args: unknown[]): void => void calls.push(args);
    const props = propsFor({ action, openDocument: () => others.push("openDocument"), tree: { state: undefined, onOpen: () => others.push("tree") } });
    const request = { label };
    const origin = { x: 1, y: 2 };
    (props.onAction as unknown as (...args: unknown[]) => void)(request, origin, nothing);
    expect(calls).toEqual([[request, origin, nothing]]);
    expect(others).toEqual([]);
  });

  it("opening a document reaches exactly the document handler, with its path", () => {
    const calls: string[] = [];
    propsFor({ openDocument: (path) => calls.push(path) }).onOpen("knowledge/fundamental/overview.md");
    expect(calls).toEqual(["knowledge/fundamental/overview.md"]);
  });

  it("the tree reaches exactly the tree handler, and no tree stands without one", () => {
    const calls: string[] = [];
    const props = propsFor({ tree: { state: { kind: "clean" }, onOpen: () => calls.push("open"), atRoot: (shown) => calls.push(`at ${String(shown)}`) } });
    props.tree!.onOpen(nothing);
    props.tree!.atRoot(true);
    expect(calls).toEqual(["open", "at true"]);
    expect(propsFor({}).tree).toBeUndefined();
  });

  it("the board stands only with its handler", () => {
    expect(propsFor({ board: all.board }).storyBoard).toBe(all.board);
    expect(propsFor({}).storyBoard).toBeUndefined();
  });
});

describe("the entries list and the marker (FR-015, FR-043, AC-014)", () => {
  const markup = render({ snapshot: snapshotWith(read()), handlers: all });

  it("lists the level as native buttons with one tab stop, each named by what it is, and the journey to the other city", () => {
    const list = /<ul class="world-levels"[\s\S]*?<\/ul>/.exec(markup)?.[0] ?? "";
    expect(list).toContain('aria-label="Entries in Ongoing"');
    const buttons = list.match(/<button type="button" class="world-level"[^>]*>/g) ?? [];
    expect(buttons.length).toBeGreaterThan(3);
    expect(buttons.filter((button) => button.includes('tabindex="0"'))).toHaveLength(1);
    expect(list).toMatch(/>v2[^<]*in development[^<]*</i);
    expect(list).toContain(">Fundamental, the other city: go there<");
  });

  it("hides the drawing from assistive technology", () => {
    expect(markup).toMatch(/<g aria-hidden="true"><g class="w-scene"/);
  });

  it("carries the marker on the world's root element", () => {
    expect(markup.startsWith(`<div class="world-layer world-layer-live" data-rdd-presentation="${MARKER}">`)).toBe(true);
    expect(MARKER).toBe("rdd-toolkit-presentation-marker");
  });
});

describe("a Superstory in the snapshot (Story v3.1/005, FR-001, NFR-1, NFR-4)", () => {
  const GAME = `${V2}/stories/002-harbour`;
  it("gives its closure and its parts as facts, and a snapshot without one gives exactly the facts it always gave", () => {
    const base = read();
    if (base.status !== "read") throw new Error("read records");
    const superstories = [{ path: GAME, closed: "2026-12-23", parts: [{ part: { number: "001", name: "quay" }, status: "Paused" as const }, { part: { no: "invalid" as const }, status: { no: "invalid" as const } }] }];
    expect(factsOf({ ...base, superstories })).toEqual({ ...factsOf(base), superstories: { [GAME]: { closed: "2026-12-23", parts: superstories[0]!.parts } } });
    expect(factsOf(base)).not.toHaveProperty("superstories");
    expect(factsOf({ ...base, superstories: [] })).toEqual(factsOf(base));
    const lost = factsOf({ ...base, stories: [{ ...base.stories[0]!, hub: "missing" }] });
    expect(lost.kind === "read" && lost.stories[STORY]).toMatchObject({ hub: "missing" });
  });
});

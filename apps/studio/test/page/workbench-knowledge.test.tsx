import { factsOf, type Facts, type Place } from "@rdd-toolkit/presentation/world";
import type { Row } from "@rdd-toolkit/presentation/workbench";
import type { Snapshot } from "@rdd-toolkit/presentation/snapshot";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { initialObservation, viewOf } from "../../src/page/observation.js";
import type { LayoutProps } from "../../src/page/layout/props.js";
import { Knowledge } from "../../src/page/workbench/Knowledge.js";
import { KnowledgeWindow, NOWHERE, type KnowledgePlace } from "../../src/page/workbench/KnowledgeWindow.js";

// Story v3.2/002, slice 5 (VC-07 in part; FR-014 to FR-018, FR-027, FR-047, FR-049, FR-054, FR-055; AC-009, AC-012, AC-025, AC-043): the Knowledge tree as it is drawn: roles, levels, names and
// states in words. Which rows there are is checked in the package; keys, focus and scrolling in both engines by `tests/browser/test/workbench-sc-001.test.ts`.

beforeAll(() => {
  (globalThis as { document?: unknown }).document ??= { createElement: () => ({ getContext: () => null }) };
});

const nothing = (): void => undefined;
type Node = { name: string; type: string; size?: number; children?: Node[] };
const folder = (name: string, children: Node[] = []): Node => ({ name, type: "directory", children });
const file = (name: string): Node => ({ name, type: "file", size: 9 });
const V = "knowledge/ongoing/v2";
const S = `${V}/stories/002-lantern`;
const project = (records: object = {}, readable = true): Snapshot =>
  ({
    snapshot: 1, methodology: { declared: "4.0.0", bundled: "4.0.0", development: false },
    knowledge: {
      presence: "present",
      node: folder("knowledge", [
        folder("fundamental", [file("README.md")]),
        folder("ongoing", [...(readable ? [] : [{ name: "closed", type: "directory", unreadable: true } as Node]), folder("v2", [file("ISSUES.md"), file("RELEASE-BLOCKERS.md"), folder("stories", [folder("002-lantern", [file("002-lantern.md"), file("01-spec.md"), file("data.json")])]), file("v2.md")])]),
      ]),
    },
    records: {
      type: "records", status: "read", development: false,
      versions: [{ path: V, status: "In Development", released: null, issues: { open: 2 }, blockers: { open: 0 } }],
      stories: [{ path: S, stages: ["Completed", "Awaiting Approval", "Not Started", "Not Started", "Not Started", { no: "invalid" }], slices: { no: "missing" } }],
      ...records,
    },
  }) as unknown as Snapshot;

const observed = { ...viewOf({ ...initialObservation(), received: true }, "connected"), showTree: true, status: "Up to date" };
const draw = (snapshot: Snapshot | undefined, over: { place?: Partial<KnowledgePlace>; readme?: boolean; documents?: LayoutProps["documents"]; showTree?: boolean; world?: Place } = {}): string => {
  const view = { ...observed, showTree: over.showTree ?? true, ...(over.showTree === false ? { status: "Reading the project's knowledge folder…" } : {}) };
  return renderToStaticMarkup(
    <KnowledgeWindow
      layout={{ city: { view, snapshot, onOpen: nothing }, readme: over.readme === true ? { onOpen: nothing } : undefined, documents: over.documents ?? [] }}
      observed={view} rect={{ x: 12, y: 50, w: 300, h: 800 }} onRect={nothing} view={{ width: 1440, height: 900 }} theme="light" place={{ ...NOWHERE(), ...over.place }} shared={{ place: over.world }} onSay={nothing}
    />,
  );
};
const everything = { unfolded: new Set(["knowledge/ongoing", "knowledge/fundamental", V, `${V}/stories`, S]) };
const attribute = (tag: string, name: string): string | undefined => new RegExp(` ${name}="([^"]*)"`).exec(tag)?.[1]?.replaceAll("&#x27;", "'").replaceAll("&quot;", '"');
const rows = (markup: string) => [...markup.matchAll(/<div role="row"[^>]*>/g)].map(([tag]) => ({ tag, name: attribute(tag, "aria-label") ?? "", level: Number(attribute(tag, "aria-level")) }));
const words = (markup: string): string => markup.replace(/<[^>]*>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");
const row = (markup: string, start: string): string => rows(markup).find(({ name }) => name.startsWith(start))?.tag ?? "";

describe("the tree", () => {
  const markup = draw(project(), { place: everything, readme: true });

  it("is a treegrid of rows with their level, place and what can be unfolded, and one tab stop", () => {
    expect(markup).toContain('role="treegrid" aria-label="Project knowledge"');
    expect(rows(markup).map(({ name, level }) => `${String(level)} ${name.split(",")[0]!}`)).toEqual([
      "1 Ongoing", "2 v2", "3 v2.md", "3 ISSUES.md", "3 RELEASE-BLOCKERS.md", "3 stories", "4 002-lantern", "5 002-lantern.md", "5 Specify", "5 Plan", "5 Sandbox", "5 Tasks", "5 Implement", "5 Reconcile", "5 data.json",
      "1 Fundamental", "2 README.md", "1 README.md",
    ]);
    expect(attribute(row(markup, "v2, version folder"), "aria-expanded")).toBe("true");
    expect(attribute(row(markup, "v2.md"), "aria-expanded")).toBeUndefined();
    expect([attribute(row(markup, "Plan"), "aria-posinset"), attribute(row(markup, "Plan"), "aria-setsize")]).toEqual(["3", "8"]);
    expect(markup.match(/role="row"[^>]*tabindex="0"/g)).toHaveLength(1);
    // every child of the grid that is no row is hidden from assistive technology
    expect(markup.match(/<span data-place="[^"]*" aria-hidden="true">/g)).toHaveLength(2);
  });

  it("says what is recorded in words, on the row of the thing: status, stages, slices, open Issues and blockers", () => {
    expect(words(markup)).toContain("In development");
    expect(words(markup)).toContain("2 open");
    expect(words(markup)).toContain("none open");
    expect(row(markup, "ISSUES.md")).toContain("2 open (recorded)");
    expect(row(markup, "Specify, completed, 01-spec.md, specification")).not.toBe("");
    expect(row(markup, "Reconcile, not known: not in the contracted form, no document")).not.toBe("");
    expect(attribute(row(markup, "002-lantern, Story"), "aria-description")).toContain("2 documents");
    expect(markup.match(/data-mark="unknown"/g)?.length).toBe(2);
  });

  it("marks what is open, in words too, and shows the README only while it can be opened", () => {
    const open = draw(project(), { place: everything, documents: [{ key: 1, pinned: true, path: `${S}/01-spec.md`, canUnpin: true, body: "" }] });
    expect(row(open, "Specify")).toContain("specification, open");
    expect(row(markup, "README.md, the project")).not.toBe("");
    expect(row(draw(project(), { place: everything }), "README.md, the project")).toBe("");
  });

  it("first shows both areas, and the way to the Stories of the one version in development", () => {
    expect(rows(draw(project())).map(({ name }) => name.split(",")[0])).toEqual(["Ongoing", "v2", "v2.md", "ISSUES.md", "RELEASE-BLOCKERS.md", "stories", "002-lantern", "Fundamental", "README.md"]);
  });

  it("opens at the place where the user is in the world, with the way to it, and at its own place when the world stands where it left it", () => {
    const at = (world: Place, place: Partial<KnowledgePlace> = {}): string | undefined => rows(draw(project(), { world, place })).find(({ tag }) => attribute(tag, "aria-selected") === "true")?.name.split(",")[0];
    const story: Place = { city: "ongoing", path: ["v2", "stories", "002-lantern"] };
    expect(at(story)).toBe("002-lantern");
    expect(rows(draw(project(), { world: story })).map(({ name }) => name.split(",")[0])).toContain("Specify");
    expect(at({ ...story, focused: `${S}/01-spec.md` })).toBe("Specify");
    expect(at({ city: "fundamental", path: [], focused: "knowledge/fundamental/README.md" }, everything)).toBe("README.md");
    expect(at(story, { ...everything, selected: `${V}/ISSUES.md`, stood: { city: "ongoing", path: ["v2"] } })).toBe("002-lantern");
    expect(at(story, { ...everything, selected: `${S}/data.json`, stood: story })).toBe("data.json");
    expect(at({ city: "ongoing", path: [] })).toBeUndefined();
  });

  it("goes to the nearest folder that is left when the chosen entry is gone", () => {
    const gone = draw(project(), { place: { ...everything, selected: `${V}/stories/009-gone/01-spec.md` } });
    expect(rows(gone).find(({ tag }) => attribute(tag, "aria-selected") === "true")?.name).toMatch(/^stories,/);
  });

  it("never shows an unknown as nothing: a folder that cannot be read, records that are not there", () => {
    const closed = draw(project({}, false));
    expect(row(closed, "closed, folder, contents not readable")).not.toBe("");
    expect(words(closed)).toContain("not known");
    for (const status of ["unsupported", "failed", "pending"]) {
      const without = draw({ ...project(), methodology: { declared: null, bundled: "4.0.0", development: null }, records: { type: "records", status } } as unknown as Snapshot, { place: everything });
      expect(words(without), status).toContain("Status not known");
      expect(words(without), status).not.toMatch(/none open|\b0 open|All stages completed|Not started/);
    }
  });

  it("says why an area is not there, and what the page waits for before there is anything to show", () => {
    const { knowledge, ...rest } = project();
    void knowledge;
    expect(words(draw({ ...rest, knowledge: { presence: "absent" } } as unknown as Snapshot))).toContain("Ongoing cannot be shown: knowledge is absent.");
    expect(words(draw(undefined, { showTree: false }))).toContain("Reading the project's knowledge folder…");
    expect(draw(undefined, { showTree: false })).not.toContain("treegrid");
  });

  it("says of a snapshot that breaks its contract that nothing can be shown, and never that the project holds nothing", () => {
    const broken = draw({ ...project(), snapshot: 2 } as unknown as Snapshot);
    expect(words(broken)).toContain("This project cannot be shown: its snapshot is not valid");
    expect(broken).not.toContain("treegrid");
  });

  it("names nothing of the world and draws nothing of it", () => {
    const said = [words(markup), ...[...markup.matchAll(/ (?:aria-label|aria-description|title)="([^"]*)"/g)].map((match) => match[1] ?? "")].join(" | ");
    expect(said).not.toMatch(/planet|city|building|cloud|kite|\btree\b|rocket|satellite|letter|\bworld\b/i);
    expect(markup).not.toContain("w-scene");
  });

  it("keeps the documents and terminals when it cannot be drawn: every row has one drawing, whatever it is", () => {
    const facts: Facts = factsOf(project().records);
    const every: Row["kind"][] = ["area", "stage", "missing", "readme", "folder", "document", "inert", "version", "hub", "issues", "blockers", "stories", "migration", "story", "superstory", "unknown-hub", "fixes", "bay"];
    const all = every.map((kind, at): Row => ({ key: String(at), path: `${V}/x`, level: 1, kind, name: "001-name", words: `row ${kind}`, at: at + 1, of: every.length, ...(kind === "stage" ? { stage: 0, story: S } : {}) }));
    const drawn = renderToStaticMarkup(<Knowledge rows={all} facts={facts} selected={undefined} open={new Set()} onSelect={nothing} onToggle={nothing} onOpen={nothing} onKeep={nothing} actionsOf={() => undefined} onRun={nothing} scroller={{ current: null }} />);
    expect(rows(drawn).map(({ name }) => name)).toEqual(every.map((kind) => `row ${kind}`));
  });
});

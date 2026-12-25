import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { FLAG_ICONS, cornerLayout, approved, constructionSite, defaultParams, flagLength, genericObject, labelSpot, pastelIsometric, planetOf, renderObject, siteDims, type Placed, type SceneContext, type Season, type StoryStages, type HubRow, type SuperstoryFlag, type SuperstoryHubState, type WorldObject, HUB_ROW_STATUSES, superstoryHubWidth } from "../../src/foundation/index.js";

// Story v3.1/005 (Superstory in Studio), slice 1.3 (UT-7; FR-003, FR-004, FR-017, NFR-3; AC-003, AC-015): the approved drawings of the Superstory's building with its flag and of the neutral building,
// in every state they can be told, in both themes, all four seasons, selected and not.

const view = { width: 1440, height: 900 };
const planet = planetOf(defaultParams, view);
const ctx = (theme: "light" | "dark" = "light", season: Season = "summer", selectedId: string | null = null): SceneContext => ({
  theme, season, view, planet, params: defaultParams, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId, openFileId: null,
});
const placed = (over: Partial<Placed> = {}): Placed => ({
  id: "x", kind: "folder", index: 0, name: "004-game", docs: 3, empty: false, alpha: 0, behind: false, angle: -0.4, length: 250, thickness: 46, scale: 1, opacity: 1, base: { x: 320, y: 400 }, tip: { x: 460, y: 330 }, ...over,
});
const html = (node: ReactNode): string => renderToStaticMarkup(createElement("svg", null, node));
const draw = (object: WorldObject, c: SceneContext = ctx(), b: Placed = placed()): string => html(renderObject(object, b, c, pastelIsometric));
const building = (flag: SuperstoryFlag | undefined, c: SceneContext = ctx(), b?: Placed): string => draw({ kind: "superstory", flag }, c, b);

beforeAll(() => {
  (globalThis as { document?: unknown }).document = { createElement: () => ({ getContext: () => null }) };
});

const FLAGS: SuperstoryFlag[] = [...FLAG_ICONS.map((icon) => ({ icon, text: "2/4" })), { icon: "waiting" }, { text: "2/4" }, { text: "no parts" }, { text: "no information" }, { icon: "in-progress", text: "128/999" }, { icon: "finished", text: "999/999" }];
const themes = ["light", "dark"] as const;
const number = (markup: string, pattern: RegExp): number => Number(pattern.exec(markup)?.[1]);

describe("the Superstory's building", () => {
  it.each(FLAGS)("draws %j the same each time, by day and by night, in every season, selected or not", (flag) => {
    for (const theme of themes) for (const season of ["summer", "winter", "spring", "autumn"] as const) for (const selected of [null, "x"]) {
      const c = ctx(theme, season, selected);
      const once = building(flag, c);
      expect(once).toContain("data-superstory");
      expect(building(flag, c)).toBe(once);
    }
  });

  it("is a fixed silhouette: three towers of 4, 6 and 2 storeys whatever the flag says, and only the flag differs", () => {
    const walls = FLAGS.map((flag) => building(flag).replace(/<g data-flag=[\s\S]*$/, ""));
    expect(new Set(walls).size).toBe(1);
    expect([...walls[0]!.matchAll(/data-tower="(\w+)"/g)].map((match) => match[1]).sort()).toEqual(["central", "left", "right"]);
    expect(new Set(FLAGS.map((flag) => building(flag))).size).toBe(FLAGS.length);
  });

  it("only its height follows the documents, as a Story's does; it is one and a half Stories wide and one storey higher than the same Story", () => {
    const foot = (length: number) => number(building({ text: "2/4" }, ctx(), placed({ length })), /<rect[^>]*height="([\d.]+)"/);
    expect(foot(200)).toBe(foot(290));
    expect(foot(250)).toBeCloseTo(siteDims(250, 46).width * 1.5 + 6, 0);
    expect(building({ text: "2/4" }, ctx(), placed({ length: 200 }))).not.toBe(building({ text: "2/4" }, ctx(), placed({ length: 290 })));
  });

  it("never moves, and shows neither a crane nor another sign", () => {
    for (const flag of FLAGS) for (const theme of themes) expect(building(flag, ctx(theme))).not.toMatch(/<animate|className|class=|data-part="crane"|data-part="crown"/);
  });

  it("lights its windows and its door while it is selected, and an empty one stays dark", () => {
    expect(building({ text: "2/4" }, ctx("light", "summer", "x"))).not.toBe(building({ text: "2/4" }));
    const empty = placed({ empty: true });
    expect(building({ text: "2/4" }, ctx("light", "summer", "x"), empty)).toBe(building({ text: "2/4" }, ctx(), empty));
  });
});

describe("the flag (FR-004)", () => {
  it("shows exactly one icon or none, and the text as it is told", () => {
    for (const { icon, text } of FLAGS) {
      const markup = building({ icon, text });
      expect([...markup.matchAll(/data-icon="([\w-]+)"/g)].map((match) => match[1])).toEqual(icon === undefined ? [] : [icon]);
      expect([...markup.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((match) => match[1])).toEqual(text === undefined ? [] : [text]);
    }
  });

  it("only grows longer with the number: its text has one size, and the print stays inside its stripes", () => {
    const counts = ["2/4", "7/12", "0/999", "128/999", "999/999"];
    const sizes = new Set<number>();
    let before = 0;
    for (const text of [...counts, "no information"]) {
      const flag: SuperstoryFlag = text === "no information" ? { text } : { icon: "waiting", text };
      const markup = building(flag);
      sizes.add(number(markup, /<text[^>]*font-size="([\d.]+)"/));
      const cloth = /data-part="cloth" d="M([\d.]+) ([\d.]+)H([\d.]+)V([\d.]+)/.exec(markup)!.slice(1).map(Number) as [number, number, number, number];
      const stripes = [...(/data-part="stripes" d="([^"]*)"/.exec(markup)?.[1] ?? "").matchAll(/M([\d.]+)/g)].map((match) => Number(match[1]));
      const size = [...sizes][0]!;
      const from = number(markup, /<text x="([\d.]+)"/);
      const to = from + text.length * size * (0.58 + 0.02);
      const iconAt = flag.icon === undefined ? from : number(markup, /translate\(([\d.]+) [\d.]+\)"><g data-icon/) - size * 0.56;
      expect(iconAt - stripes[0]!, text).toBeGreaterThan(2);
      expect(stripes[1]! - to, text).toBeGreaterThan(2);
      expect(cloth[3] - cloth[1], text).toBe(30);
      expect(cloth[2] - cloth[0], text).toBeCloseTo(flagLength(flag), 5);
      if (text !== "no information") {
        expect(flagLength(flag), text).toBeGreaterThanOrEqual(before);
        before = flagLength(flag);
      }
    }
    expect(sizes.size).toBe(1);
  });

  it("draws a state it is not told, or one it does not know, as no information, never as a guess and never as the generic building", () => {
    const nothing = building(undefined);
    expect(nothing).toContain(">no information</text>");
    expect(nothing).not.toBe(html(genericObject(placed(), ctx(), pastelIsometric)));
    for (const bad of [null, {}, 4, "2/4", { icon: "crane", text: "2/4" }, { icon: "waiting", text: 4 }, { text: "" }, { icon: "waiting", text: "a text much longer than any flag" }]) expect(building(bad as SuperstoryFlag), JSON.stringify(bad)).toBe(nothing);
  });
});

describe("the neutral building (FR-017)", () => {
  const neutral = (c?: SceneContext, b?: Placed): string => draw({ kind: "unknown-hub" }, c, b);
  it("is no Story, no Superstory and no ordinary folder, and says nothing: no floors, towers, crane, flag or text", () => {
    for (const theme of themes) for (const selected of [null, "x"]) {
      const c = ctx(theme, "summer", selected);
      expect(neutral(c)).toContain("stroke-dasharray");
      expect(neutral(c)).not.toMatch(/data-floor|data-tower|data-part|data-flag|<text/);
      for (const other of [html(genericObject(placed(), c, pastelIsometric)), html(constructionSite(placed(), c, undefined)), building(undefined, c)]) expect(neutral(c)).not.toBe(other);
    }
    expect(neutral(ctx("light", "summer", "x"))).not.toBe(neutral());
  });
});

it("a name lies beside each of the two buildings, clear of its walls", () => {
  const half = siteDims(250 , 46).width / 2;
  expect(labelSpot("construction-site", placed(), ctx()).across).toBeCloseTo(-(half + 13), 0);
  expect(-labelSpot("superstory", placed(), ctx()).across).toBeGreaterThan(half * 1.5 + 15);
  expect(labelSpot("unknown-hub", placed(), ctx())).toEqual({ across: -34, along: 0 });
});

describe("the \"paused\" banner on a Story's building (FR-033, UT-7)", () => {
  const of = (...floors: StoryStages["floors"]): StoryStages => ({ floors });
  const STAGES: [string, StoryStages | undefined][] = [
    ["nothing begun", of("not-started", "not-started", "not-started", "not-started", "not-started")],
    ["Specify awaits approval", of("awaiting-approval", "not-started", "not-started", "not-started", "not-started")],
    ["Plan in progress", of("completed", "in-progress", "not-started", "not-started", "not-started")],
    ["Implement awaits approval", of("completed", "completed", "completed", "awaiting-approval", "not-started")],
    ["finished", of("completed", "completed", "completed", "completed", "completed")],
    ["no information", undefined],
  ];
  const site = (stages: StoryStages | undefined, paused: boolean, c: SceneContext = ctx(), b: Placed = placed()): string => draw({ kind: "construction-site", stages, ...(paused ? { paused } : {}) }, c, b);

  it.each(STAGES)("%s: the building is drawn exactly as without a pause, crane included, and the banner hangs in front of it", (_name, stages) => {
    for (const theme of themes) for (const season of ["summer", "winter", "spring", "autumn"] as const) for (const selected of [null, "x"]) {
      const c = ctx(theme, season, selected);
      const plain = site(stages, false, c);
      const paused = site(stages, true, c);
      expect(paused.startsWith(plain.slice(0, -"</svg>".length))).toBe(true);
      expect(paused).toContain(">PAUSED</text>");
      expect(paused.slice(plain.length)).not.toMatch(/<animate|class=/);
      expect(plain).not.toContain("PAUSED");
    }
  });

  it("covers about 70 % of the height and 62 % of the width of its building at every size and tilt, so that floors stay visible on both sides and no name or neighbor is touched", () => {
    const entries = [3, 20, 60].map((docs, i) => ({ kind: "folder" as const, id: `00${i}-a`, name: `00${i}-a`, docs, children: [], files: [{ kind: "file" as const, id: `${i}`, name: "a.md" }] }));
    let looked = 0;
    for (const offset of [-400, -200, 0, 200, 400]) for (const b of cornerLayout.place(entries, approved.layout, view, offset)) {
      const c = { ...ctx(), planet: cornerLayout.planetOf(approved.layout, view), params: approved.layout };
      const [x0, y0, x1, y1] = /data-part="banner" d="M([-\d.e]+) ([-\d.e]+)H([-\d.e]+)V([-\d.e]+)/.exec(site(undefined, true, c, b))!.slice(1).map(Number) as [number, number, number, number];
      const sx = Number(/scale\(([\d.]+) 1\)/.exec(site(undefined, true, c, b))![1]);
      const dims = siteDims(b.length / sx, b.thickness);
      expect((x1 - x0) / dims.body).toBeCloseTo(0.7, 2);
      expect((y1 - y0) / dims.width).toBeCloseTo(0.62, 2);
      expect(x0).toBeGreaterThan(0);
      expect(x1).toBeLessThan(dims.body);
      // the narrowest floor, the top one, still shows on both sides
      expect((dims.width * 0.8 - (y1 - y0)) / 2).toBeGreaterThan(2);
      // the name lies further out than the banner's bar
      expect(-labelSpot("construction-site", b, c).across - 12).toBeGreaterThan(y1 + 2.5);
      looked++;
    }
    expect(looked).toBeGreaterThan(10);
  });
});

describe("the hub object (FR-009 to FR-012, FR-014; AC-006)", () => {
  const file = (over: Partial<Placed> = {}): Placed => placed({ kind: "file", id: "h.md", name: "004-snake-game.md", length: 232, thickness: 34, parts: { pole: 36, panel: 196 }, ...over });
  const rowsOf = (count: number, status: HubRow["status"] = "completed"): HubRow[] => Array.from({ length: count }, (_, i) => ({ number: String(i + 1).padStart(3, "0"), name: `part ${i + 1}`, status }));
  const of = (over: Partial<SuperstoryHubState> = {}): SuperstoryHubState => ({ rows: rowsOf(4), count: "4/4", closure: "not closed", ...over });
  const hub = (state: SuperstoryHubState | undefined, c: SceneContext = ctx(), b: Placed = file()): string => draw({ kind: "superstory-hub", hub: state }, c, b);
  const texts = (markup: string): string[] => [...markup.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((match) => match[1]!);

  const row = (name: string, status: HubRow["status"] = "completed"): HubRow => ({ number: "001", name, status });
  /** Where each text begins and ends along the sheet and its height on it, by the width that is measured without a browser. */
  const spans = (markup: string): { from: number; to: number; y: number; words: string }[] =>
    [...markup.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)"[^>]*text-anchor="(\w+)"[^>]*font-size="([\d.]+)"[^>]*>([^<]*)<\/text>/g)].map(([, x, y, anchor, size, words]) => {
      const long = words!.length * Number(size) * 0.58;
      const from = anchor === "end" ? Number(x) - long : Number(x);
      return { from, to: from + long, y: Number(y), words: words! };
    });

  it("says what it is, its number and name, the count and the closure, and its parts in order, without their statuses in words", () => {
    expect(texts(hub(of({ rows: [{ number: "001", name: "moves", status: "completed" }, { number: "002", name: "scores", status: "no-folder" }], count: "1/2" }), ctx(), file({ name: "004-snake.md" })))).toEqual(["SUPERSTORY", "004", "snake", "1/2", "not closed", "001", "moves", "002", "scores"]);
  });

  it("tells every status apart by its mark alone; only an approved part without a folder shares the empty ring of one not started, and only a removed part is struck through", () => {
    for (const status of HUB_ROW_STATUSES) {
      const markup = hub(of({ rows: [row("a", status)] }));
      expect(texts(markup).slice(-2), status).toEqual(["001", "a"]);
      expect(markup.includes("line-through"), status).toBe(status === "removed");
    }
    const marks = HUB_ROW_STATUSES.filter((status) => status !== "no-folder").map((status) => /<g transform="translate\([^"]*scale\(0\.72\)">([\s\S]*?)<text/.exec(hub(of({ rows: [{ number: "001", name: "a", status }] })))?.[1]);
    expect(new Set(marks).size).toBe(marks.length);
    const drawn = (status: HubRow["status"]): string => hub(of({ rows: [row("a", status)] })).replace(`data-status="${status}"`, "");
    expect(drawn("no-folder")).toBe(drawn("not-started"));
  });

  it("says \"no information\" in place of a name that cannot be read; a status that cannot be read has the dashed ring alone (FR-012)", () => {
    const nameless = hub(of({ rows: [{ number: "—", name: "", status: "unknown" }] }));
    expect(texts(nameless).slice(-2)).toEqual(["—", "no information"]);
    const named = hub(of({ rows: [row("help", "unknown")] }));
    expect(texts(named).slice(-2)).toEqual(["001", "help"]);
    for (const markup of [nameless, named]) expect(markup).toMatch(/data-mark="unknown"[^>]*stroke-dasharray/);
    expect(hub(of())).not.toContain('data-mark="unknown"');
  });

  it("is as wide as its parts need and never narrower than 150, and a long name of the Superstory is cut and makes it no wider", () => {
    const width = (rows: HubRow[] | undefined, name = "004-snake-game.md", over: Partial<SuperstoryHubState> = {}): number => superstoryHubWidth(name, of({ rows, ...over }));
    expect(width(rowsOf(3))).toBe(150);
    expect(width(rowsOf(12))).toBeGreaterThan(150);
    // no status asks for room, and each column has the room of its own names
    for (const status of HUB_ROW_STATUSES) expect(width(rowsOf(12, status)), status).toBe(width(rowsOf(12)));
    const long = "a part with a long name";
    const [none, one, both] = [[], [0], [0, 6]].map((at) => width(rowsOf(12).map((part, i) => ({ ...part, name: at.includes(i) ? long : "a short part" })))) as [number, number, number];
    expect(one).toBeGreaterThan(none);
    expect(Math.abs(both - one - (one - none))).toBeLessThanOrEqual(1); // the sheet's width is a whole number
    const LONG = "004-a-superstory-with-a-really-long-descriptive-name.md";
    for (const state of [of(), of({ rows: rowsOf(7) }), of({ rows: rowsOf(15) }), of({ rows: undefined, count: "parts: no information", closure: "closure: no information" })]) {
      expect(superstoryHubWidth(LONG, state)).toBe(superstoryHubWidth("004-a.md", state));
      expect(texts(hub(state, ctx(), file({ name: LONG })))[2]).toMatch(/^a .*\.\.\.$/);
    }
  });

  it("lays no words over others: in the head, between the columns, and beside the edge", () => {
    const closed = { count: "parts: no information", closure: "closure: no information" };
    for (const name of ["004-a.md", "004-a-superstory-with-a-really-long-descriptive-name.md"])
      for (const state of [of(), of({ rows: rowsOf(7) }), of({ rows: rowsOf(12).map((part) => ({ ...part, name: "a part with a long name" })) }), of({ rows: rowsOf(999) }), of({ rows: rowsOf(2), count: "no part is approved yet" }), of({ rows: rowsOf(2), ...closed }), of({ rows: undefined, ...closed }), of({ rows: rowsOf(15), differs: { number: "003", row: "Not Started", own: "In Progress" } })]) {
        const all = spans(hub(state, ctx(), file({ name })));
        expect(all.length).toBeGreaterThan(4);
        const end = 50 + superstoryHubWidth(name, state);
        for (const a of all) {
          expect(a.to, a.words).toBeLessThanOrEqual(end - 10);
          for (const b of all) if (a !== b && a.from <= b.from && Math.abs(a.y - b.y) < 5) expect(b.from - a.to, `"${a.words}" and "${b.words}"`).toBeGreaterThan(3);
        }
      }
  });

  it("holds twelve parts, and beyond that says how many more there are; the number shown and the number said are all of them (FR-011)", () => {
    for (const count of [1, 6, 7, 12, 13, 30, 999]) {
      const markup = hub(of({ rows: rowsOf(count) }));
      const drawn = [...markup.matchAll(/data-part="/g)].length;
      const more = Number(/data-more="(\d+)"/.exec(markup)?.[1] ?? 0);
      expect(drawn + more, String(count)).toBe(count);
      expect(more > 0, String(count)).toBe(count > 12);
      if (more > 0) expect(markup).toContain(`and ${more} more`);
    }
  });

  it("stays on its paper: rows, words and hint lie inside the sheet, whose width the consumer can ask for", () => {
    const long = { number: "003", row: "Not Started", own: "In Progress", more: 2 };
    for (const state of [of(), of({ rows: rowsOf(12, "no-folder") }), of({ rows: rowsOf(40), differs: long }), of({ rows: [], closure: "closure: no information" }), of({ rows: undefined })]) {
      const markup = hub(state);
      const width = superstoryHubWidth("004-snake-game.md", state);
      for (const [, y] of markup.matchAll(/<text x="[\d.]+" y="(-?[\d.]+)"/g)) expect(Math.abs(Number(y))).toBeLessThan(51 - 3);
      for (const [, x, anchor] of markup.matchAll(/<text x="([\d.]+)"[^>]*text-anchor="(\w+)"/g)) expect(Number(x)).toBeLessThanOrEqual(50 + width - (anchor === "end" ? 11 : 0));
      expect(width).toBeGreaterThanOrEqual(150);
    }
  });

  it("says calmly that the table is out of date, naming the part, both statuses and the command, unlike what waits for the user", () => {
    const markup = hub(of({ differs: { number: "003", row: "Not Started", own: "In Progress" } }));
    expect(texts(markup).slice(-2)).toEqual(["Out of date: 003 reads Not Started, its own hub In Progress.", "/rdd-sync-superstory corrects it."]);
    expect(texts(hub(of({ differs: { number: "003", row: "Not Started", own: "In Progress", more: 2 } })))).toContain("Out of date: 003 reads Not Started, its own hub In Progress, and 2 more.");
    expect(hub(of())).not.toContain("data-hint");
    expect(markup).not.toMatch(/data-mark="awaiting"|<animate/);
  });

  it("shows a table that cannot be read as not recorded, and a malformed state as no information", () => {
    expect(texts(hub(of({ rows: undefined, count: "parts: no information" })))).toEqual(["SUPERSTORY", "004", "snake game", "parts: no information", "not closed", "NOT RECORDED"]);
    const nothing = hub(undefined);
    expect(texts(hub(undefined, ctx(), file({ name: "004-snake.md" })))).toEqual(["SUPERSTORY", "004", "snake", "parts: no information", "closure: no information", "NOT RECORDED"]);
    for (const bad of [null, 4, {}, { ...of(), rows: "x" }, { ...of(), rows: [{ number: 1 }] }, { ...of(), rows: [{ number: "001", name: "a", status: "done" }] }, { ...of(), count: undefined }, { ...of(), differs: { number: "001" } }]) expect(hub(bad as SuperstoryHubState), JSON.stringify(bad)).toBe(nothing);
  });

  it("lights as every other paper does while it is selected or open", () => {
    const lit = hub(of(), ctx("light", "summer", "h.md"));
    expect(lit).not.toBe(hub(of()));
    expect(hub(of(), { ...ctx(), openFileId: "h.md" })).toBe(lit);
  });
});

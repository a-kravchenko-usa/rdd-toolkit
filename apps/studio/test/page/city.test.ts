import { describe, expect, it } from "vitest";
import { CITY_NAME, FUNDAMENTAL, SIGN_ID, TOWER, activate, captionOf, cityOf, cityOfArea, crumbsOf, displayName, follow, levelOf, lightable, listOf, nextIndex, objectOf, roleOf, shouldAdopt, statusLines, type CityState } from "../../src/page/city.js";
import type { Entry, ObservationView } from "../../src/page/observation";
import { approved, hashId, paletteOf, place, type WorldEntry } from "../../src/page/world/index.js";

// Story v2/008, slice 1 (plan VC-01, VC-02, VC-05; FR-001 to FR-009, FR-011, FR-015, FR-023 to FR-025, FR-028; AC-001 to AC-004, AC-007 to AC-009, AC-014, AC-024 to AC-026, AC-032):
// the pure mapping from the observed project to what the world draws, on model fixtures, with no browser.

const file = (name: string): Entry => ({ name, type: "file", size: 10 });
const link = (name: string): Entry => ({ name, type: "symbolic" });
const other = (name: string): Entry => ({ name, type: "other" });
const dir = (name: string, ...children: Entry[]): Entry => ({ name, type: "directory", children });
const unreadable = (name: string): Entry => ({ name, type: "directory", unreadable: true });
const notRead = (name: string): Entry => ({ name, type: "directory" });
const hidden = (name: string, count: number, ...children: Entry[]): Entry => ({ name, type: "directory", hidden: count, children });

const viewOfTree = (fundamental: Entry | undefined, extra: Partial<ObservationView> & { incomplete?: boolean } = {}): ObservationView => {
  const children: Entry[] = fundamental === undefined ? [dir("ongoing")] : [dir("ongoing"), fundamental];
  const { incomplete, ...rest } = extra;
  return {
    status: "Current", possiblyOutOfDate: undefined, showTree: true, activity: [],
    areas: [{ name: "knowledge", view: { presence: "present", node: dir("knowledge", ...children), ...(incomplete === true ? { incomplete: { notRead: ["knowledge/ongoing/x"], more: 0 } } : {}) } }],
    ...rest,
  };
};
const fundamental = (...children: Entry[]): Entry => dir("fundamental", ...children);
const cityOfTree = (...children: Entry[]): CityState => cityOf(viewOfTree(fundamental(...children)));
const level = (state: CityState, ...path: string[]): readonly WorldEntry[] => levelOf(state, path) ?? [];
const names = (entries: readonly WorldEntry[]): string[] => entries.map((entry) => entry.name);
const ids = (entries: readonly WorldEntry[]): string[] => entries.map((entry) => entry.id);
const BASE = FUNDAMENTAL.join("/");
const VIEW = { width: 1280, height: 800 };
/** A scroll position that puts the middle of a short level at the middle of the view, so that nothing is out of sight. */
const AT = 2 * approved.layout.spacing;

/** Today's Fundamental: a README and four folders. */
const today = (): Entry[] => [
  file("README.md"),
  dir("methodology", file("a.md"), file("b.md")),
  dir("product", ...Array.from({ length: 9 }, (_, i) => file(`p${i}.md`))),
  dir("technical", ...Array.from({ length: 9 }, (_, i) => file(`t${i}.md`))),
  dir("testing", file("x.md")),
];

describe("what stands in the city (FR-001 to FR-005; AC-001, AC-002, AC-003, AC-004)", () => {
  it("draws the sign, then the folders, then the Markdown documents, and nothing else, with exact names and the path as the id", () => {
    const state = cityOfTree(...today());
    expect(state.kind).toBe("city");
    const root = level(state);
    expect(ids(root)).toEqual([SIGN_ID, `${BASE}/methodology`, `${BASE}/product`, `${BASE}/technical`, `${BASE}/testing`, `${BASE}/README.md`]);
    expect(names(root)).toEqual([CITY_NAME, "methodology", "product", "technical", "testing", "README.md"]);
    expect(root.map((entry) => entry.kind)).toEqual(["file", "folder", "folder", "folder", "folder", "file"]);
    expect(objectOf(state, SIGN_ID)).toEqual({ kind: "city-sign", sign: { city: "fundamental", name: "FUNDAMENTAL", directory: "knowledge/fundamental" } });
    expect(roleOf(state, SIGN_ID)).toBe("sign");
    // folders are generic buildings and Markdown files generic billboards: no object is told to be drawn
    for (const entry of root.slice(1)) expect(objectOf(state, entry.id)).toBeUndefined();
    expect(roleOf(state, `${BASE}/product`)).toBe("folder");
    expect(roleOf(state, `${BASE}/README.md`)).toBe("file");
  });

  it("maps every kind of entry: a folder named like a file is a folder, X.MD, a link, another type and a .DS_Store are inert markers", () => {
    const state = cityOfTree(dir("notes.md", file("in.md")), file("X.MD"), file("a.txt"), file(".DS_Store"), link("ln"), other("fifo"), file("real.md"));
    const root = level(state);
    expect(root.find((e) => e.name === "notes.md")?.kind).toBe("folder");
    for (const name of ["X.MD", "a.txt", ".DS_Store", "ln", "fifo"]) {
      const id = `${BASE}/${name}`;
      expect(objectOf(state, id), name).toEqual({ kind: "file-marker" });
      expect(activate(state, id), name).toEqual({ kind: "none" });
    }
    expect(objectOf(state, `${BASE}/real.md`)).toBeUndefined();
    expect(activate(state, `${BASE}/real.md`)).toEqual({ kind: "open", path: `${BASE}/real.md` });
    expect(activate(state, `${BASE}/notes.md`)).toEqual({ kind: "enter", path: ["notes.md"] });
  });

  it("holds exactly the entries observed, after any sequence of additions, deletions, renames and type changes (no missing and no extra)", () => {
    const expectedOf = (entry: Entry, id: string, out: string[]): void => {
      for (const child of entry.children ?? []) {
        out.push(`${id}/${child.name}`);
        if (child.type === "directory") expectedOf(child, `${id}/${child.name}`, out);
      }
    };
    const trees: Entry[][] = [
      today(),
      [...today(), file("new.md")],
      today().filter((e) => e.name !== "product"),
      today().map((e) => (e.name === "product" ? file("product") : e)),
      today().map((e) => (e.name === "testing" ? dir("testing-renamed", file("x.md")) : e)),
      [dir("deep", dir("deeper", file("z.md")))],
    ];
    for (const tree of trees) {
      const state = cityOfTree(...tree);
      const drawn: string[] = [];
      if (state.kind === "city") for (const [, entries] of state.city.levels) drawn.push(...ids(entries).filter((id) => id !== SIGN_ID));
      const expected: string[] = [];
      expectedOf(fundamental(...tree), BASE, expected);
      // levels exist only for folders that can be entered, so entries of an empty folder are none; every other observed entry is in exactly one level
      expect(drawn.sort()).toEqual(expected.sort());
    }
  });

  it("orders a level by the baseline: folders first, then the rest, each in the observation's order; an added entry moves no other relative to its neighbours", () => {
    const before = ids(level(cityOfTree(dir("b"), dir("d"), file("a.md"), file("c.md")))).filter((id) => id !== SIGN_ID);
    const after = ids(level(cityOfTree(dir("b"), dir("c2"), dir("d"), file("a.md"), file("c.md"), file("e.md")))).filter((id) => id !== SIGN_ID);
    expect(before.map((id) => id.slice(BASE.length + 1))).toEqual(["b", "d", "a.md", "c.md"]);
    expect(after.filter((id) => before.includes(id))).toEqual(before);
  });

  it("draws an object only for an entry that is observed now, and for no city without one", () => {
    expect(objectOf({ kind: "none" }, SIGN_ID)).toBeUndefined();
    const state = cityOfTree(file("a.md"));
    expect(objectOf(state, `${BASE}/ghost.md`)).toBeUndefined();
    expect(activate(state, `${BASE}/ghost.md`)).toEqual({ kind: "none" });
    expect(levelOf({ kind: "none" }, [])).toBeUndefined();
  });
});

describe("heights follow document volume (FR-007, BR-4; AC-007, AC-008)", () => {
  const folders = (): Entry[] => [
    dir("v0"),
    dir("v1", file("a.md")),
    dir("v5", dir("n", dir("m", file("1.md"), file("2.md"), file("3.md"))), file("4.md"), file("5.md")),
    dir("v10", ...Array.from({ length: 10 }, (_, i) => file(`d${i}.md`))),
    dir("v20", dir("x", ...Array.from({ length: 12 }, (_, i) => file(`e${i}.md`))), ...Array.from({ length: 8 }, (_, i) => file(`f${i}.md`))),
  ];
  const lengths = (entries: Entry[]): Record<string, number> => {
    const state = cityOfTree(...entries);
    const placed = place(level(state), approved.layout, VIEW, AT);
    return Object.fromEntries(placed.filter((p) => p.kind === "folder").map((p) => [p.name, p.length]));
  };

  it("counts the Markdown documents beneath a folder at any depth, never other entries, links or unread parts", () => {
    const state = cityOfTree(...folders(), dir("mixed", file("a.md"), file("b.txt"), link("c.md"), dir("deep", file("d.md"), file("e.json")), notRead("unseen"), unreadable("locked")));
    const docs = Object.fromEntries(level(state).flatMap((e) => (e.kind === "folder" ? [[e.name, e.docs]] : [])));
    expect(docs).toMatchObject({ v0: 0, v1: 1, v5: 5, v10: 10, v20: 20, mixed: 2 });
  });

  it("gives heights in proportion to the volumes, the largest a quarter of the width, the least a visible stub, equal volumes equal heights", () => {
    const len = lengths(folders());
    expect(len["v20"]).toBeCloseTo(1280 * 0.25, 5);
    expect(len["v10"]).toBeCloseTo(len["v20"]! / 2, 5);
    expect(len["v5"]).toBeCloseTo(len["v20"]! / 4, 5);
    expect(len["v0"]).toBeCloseTo(len["v1"]!, 6);
    expect(len["v0"]).toBeGreaterThan(0);
    // never shorter than one with fewer documents
    expect(len["v1"]!).toBeLessThanOrEqual(len["v5"]!);
    expect(len["v5"]!).toBeLessThanOrEqual(len["v10"]!);
    expect(len["v10"]!).toBeLessThanOrEqual(len["v20"]!);
    const pair = lengths([dir("p", file("1.md"), file("2.md")), dir("q", file("3.md"), file("4.md"))]);
    expect(pair["p"]).toBeCloseTo(pair["q"]!, 6);
  });

  it("changes a height when a document is added below, and every height when the level's largest changes", () => {
    const base = lengths(folders());
    const grown = lengths(folders().map((f) => (f.name === "v5" ? { ...f, children: [...f.children!, ...Array.from({ length: 30 }, (_, i) => file(`g${i}.md`))] } : f)));
    expect(grown["v5"]!).toBeGreaterThan(base["v5"]!);
    expect(grown["v20"]!).toBeLessThan(base["v20"]!);
  });
});

describe("facades are chosen from the path alone (FR-008, NFR-5; AC-009)", () => {
  it("gives a folder the same identity, so the same facade, whatever its siblings, volume or order", () => {
    const a = level(cityOfTree(dir("alpha", file("1.md")), dir("beta")));
    const b = level(cityOfTree(dir("zeta", file("1.md"), file("2.md")), dir("alpha", file("9.md"), file("8.md"), file("7.md")), dir("beta", file("x.md"))));
    const id = `${BASE}/alpha`;
    expect(a.find((e) => e.id === id)?.id).toBe(id);
    expect(b.find((e) => e.id === id)?.id).toBe(id);
    // the tone of a building is the palette's tone number `hashId(id) % tones`: a pure function of the id
    expect(hashId(id)).toBe(hashId(`${BASE}/alpha`));
  });

  it("varies across eight differently named folders, and keeps the tone index through themes and seasons", () => {
    const names8 = ["architecture", "design", "glossary", "methodology", "product", "technical", "testing", "workflows"];
    const tones = paletteOf("light").tones.length;
    const indexes = new Set(names8.map((name) => hashId(`${BASE}/${name}`) % tones));
    expect(indexes.size).toBeGreaterThan(1);
    for (const theme of ["light", "dark"] as const) expect(paletteOf(theme).tones.length).toBe(tones);
  });
});

describe("empty, unknown and enterable folders (FR-011, FR-023 to FR-025, BR-5; AC-014, AC-024, AC-025, AC-026)", () => {
  const placedOf = (state: CityState, name: string) => place(level(state), approved.layout, VIEW, AT).find((p) => p.name === name)!;

  it("an empty folder is empty, cannot be entered and does not light; a folder of markers only is not empty and can be entered", () => {
    const state = cityOfTree(dir("empty"), dir("markers", file("a.txt")), dir("docs", file("a.md")));
    expect(placedOf(state, "empty")).toMatchObject({ empty: true });
    expect(placedOf(state, "empty").unknown).toBeUndefined();
    expect(levelOf(state, ["empty"])).toBeUndefined();
    expect(activate(state, `${BASE}/empty`)).toEqual({ kind: "none" });
    expect(lightable(state, `${BASE}/empty`)).toBe(false);
    expect(placedOf(state, "markers")).toMatchObject({ empty: false });
    expect(activate(state, `${BASE}/markers`)).toEqual({ kind: "enter", path: ["markers"] });
    expect(lightable(state, `${BASE}/markers`)).toBe(true);
    expect(names(level(state, "markers"))).toEqual(["a.txt"]);
  });

  it("a folder whose contents are unknown (unreadable, not read, hidden names) is never empty, never entered, never lit, and says why in the observed view's words", () => {
    const state = cityOfTree(unreadable("locked"), notRead("deep"), hidden("odd", 2, file("a.md")), hidden("only", 1));
    for (const name of ["locked", "deep", "odd", "only"]) {
      const id = `${BASE}/${name}`;
      expect(placedOf(state, name), name).toMatchObject({ empty: false, unknown: true });
      expect(activate(state, id), name).toEqual({ kind: "none" });
      expect(lightable(state, id), name).toBe(false);
      expect(levelOf(state, [name]), name).toBeUndefined();
    }
    expect(captionOf(state, [], `${BASE}/locked`)).toEqual(["locked: contents not readable."]);
    expect(captionOf(state, [], `${BASE}/deep`)).toEqual(["deep: not read: limit reached."]);
    expect(captionOf(state, [], `${BASE}/odd`)).toEqual(["odd: 2 entries cannot be shown."]);
    expect(captionOf(state, [], `${BASE}/only`)).toEqual(["only: 1 entry cannot be shown."]);
  });

  it("holds an empty Fundamental as the sign alone, with words, and states hidden names at the root and the observation's own limit", () => {
    const empty = cityOfTree();
    expect(ids(level(empty))).toEqual([SIGN_ID]);
    expect(captionOf(empty, [], null)).toEqual(["knowledge/fundamental has no entries."]);
    const odd = cityOf(viewOfTree({ ...fundamental(file("a.md")), hidden: 3 }));
    expect(captionOf(odd, [], null)).toEqual(["3 entries cannot be shown."]);
    expect(ids(level(odd))).toEqual([SIGN_ID, `${BASE}/a.md`]);
    const partial = cityOf(viewOfTree(fundamental(file("a.md")), { incomplete: true }));
    expect(captionOf(partial, [], null)).toHaveLength(1);
    expect(captionOf(partial, [], null)[0]).toMatch(/limit was reached/);
    expect(captionOf(cityOfTree(file("a.md")), [], null)).toEqual([]);
  });

  it("enters folders as deep as the observation reads: a fixture nested to the bound has its last folders drawn, unread and not enterable", () => {
    let node: Entry = notRead("l31");
    for (let depth = 30; depth >= 1; depth--) node = dir(`l${depth}`, node);
    const state = cityOfTree(node);
    const path = Array.from({ length: 30 }, (_, i) => `l${i + 1}`);
    expect(level(state, ...path.slice(0, 29)).length).toBe(1);
    expect(names(level(state, ...path))).toEqual(["l31"]);
    expect(activate(state, `${BASE}/${path.join("/")}/l31`)).toEqual({ kind: "none" });
    expect(levelOf(state, [...path, "l31"])).toBeUndefined();
    expect(place(level(state, ...path), approved.layout, VIEW, 0)[0]).toMatchObject({ name: "l31", empty: false, unknown: true });
  });
});

describe("the one recognized folder (FR-028, BR-3; AC-032)", () => {
  it("is the tower only when it is a folder directly in the root with that exact name; everywhere else it is generic or a marker", () => {
    const state = cityOfTree(dir(TOWER, file("r.md")), dir("technical", dir(TOWER, file("n.md"))), dir("Show-Runners", file("c.md")), dir("other"));
    expect(objectOf(state, `${BASE}/${TOWER}`)).toEqual({ kind: "observation-tower" });
    expect(objectOf(state, `${BASE}/technical/${TOWER}`)).toBeUndefined();
    expect(objectOf(state, `${BASE}/Show-Runners`)).toBeUndefined();
    expect(objectOf(state, `${BASE}/other`)).toBeUndefined();
    expect(roleOf(state, `${BASE}/${TOWER}`)).toBe("folder");
    // it is a folder in every other respect: enterable and lit when it holds something
    expect(activate(state, `${BASE}/${TOWER}`)).toEqual({ kind: "enter", path: [TOWER] });
    expect(lightable(state, `${BASE}/${TOWER}`)).toBe(true);
    expect(names(level(state, TOWER))).toEqual(["r.md"]);
    const asFile = cityOfTree(file(TOWER));
    expect(objectOf(asFile, `${BASE}/${TOWER}`)).toEqual({ kind: "file-marker" });
    const asLink = cityOfTree(link(TOWER));
    expect(objectOf(asLink, `${BASE}/${TOWER}`)).toEqual({ kind: "file-marker" });
    expect(objectOf(cityOfTree(dir("a")), `${BASE}/${TOWER}`)).toBeUndefined();
  });

  it("keeps its tower when its contents are unknown or it is empty, and does not light then; the caption says why while its level is shown", () => {
    for (const tower of [unreadable(TOWER), notRead(TOWER), dir(TOWER)]) {
      const state = cityOfTree(tower, dir("a", file("a.md")));
      expect(objectOf(state, `${BASE}/${TOWER}`), tower.name).toEqual({ kind: "observation-tower" });
      expect(lightable(state, `${BASE}/${TOWER}`)).toBe(false);
      expect(activate(state, `${BASE}/${TOWER}`)).toEqual({ kind: "none" });
    }
    expect(captionOf(cityOfTree(unreadable(TOWER)), [], null)).toEqual([`${TOWER}: contents not readable.`]);
    expect(captionOf(cityOfTree(notRead(TOWER)), [], null)).toEqual([`${TOWER}: not read: limit reached.`]);
    expect(captionOf(cityOfTree(dir(TOWER)), [], null)).toEqual([]);
    expect(captionOf(cityOfTree(unreadable(TOWER)), [], `${BASE}/${TOWER}`)).toEqual([`${TOWER}: contents not readable.`]);
    expect(captionOf(cityOfTree(dir(TOWER, file("a.md")), unreadable("x")), ["any"], null)).toEqual([]);
  });
});

describe("what can be drawn at all (FR-004, FR-022; AC-004, AC-023)", () => {
  it("draws no city before a state, while scanning, when unavailable, or when the area or Fundamental is absent, a link, a file, unreadable or not read", () => {
    expect(cityOf({ ...viewOfTree(fundamental(file("a.md"))), showTree: false }).kind).toBe("none");
    expect(cityOf(viewOfTree(undefined)).kind).toBe("none");
    expect(cityOf(viewOfTree(link("fundamental"))).kind).toBe("none");
    expect(cityOf(viewOfTree(file("fundamental"))).kind).toBe("none");
    expect(cityOf(viewOfTree(unreadable("fundamental"))).kind).toBe("none");
    expect(cityOf(viewOfTree(notRead("fundamental"))).kind).toBe("none");
    for (const presence of ["absent", "symbolic", "not-directory"] as const) expect(cityOf({ ...viewOfTree(undefined), areas: [{ name: "knowledge", view: { presence } }] }).kind).toBe("none");
    expect(cityOf({ ...viewOfTree(undefined), areas: [] }).kind).toBe("none");
    expect(cityOfTree(file("a.md")).kind).toBe("city");
    // with the state possibly out of date the last state is still the city
    expect(cityOf({ ...viewOfTree(fundamental(file("a.md"))), possiblyOutOfDate: "The connection to Studio was lost." }).kind).toBe("city");
  });

  it("never throws for a malformed view: no city", () => {
    expect(cityOf(undefined as unknown as ObservationView).kind).toBe("none");
    expect(cityOf({ showTree: true } as unknown as ObservationView).kind).toBe("none");
  });
});

describe("names (FR-006, BR-7; AC-006)", () => {
  it("replaces control and direction-formatting characters for display only; the id is the real path and the document opens by it", () => {
    const hostile = "a\u202Eb\nc\u0000d\u200Fe\u2066f.md";
    expect(displayName(hostile)).toBe("a\uFFFDb\uFFFDc\uFFFDd\uFFFDe\uFFFDf.md");
    expect(displayName("plain name %#?.md")).toBe("plain name %#?.md");
    expect(displayName("ünïcode 文書.md")).toBe("ünïcode 文書.md");
    const state = cityOfTree(file(hostile));
    const entry = level(state).find((e) => e.id === `${BASE}/${hostile}`);
    expect(entry?.name).toBe(displayName(hostile));
    expect(activate(state, `${BASE}/${hostile}`)).toEqual({ kind: "open", path: `${BASE}/${hostile}` });
    expect(crumbsOf(["x\u202Ey", "z"])).toEqual([CITY_NAME, "x\uFFFDy", "z"]);
  });

  it("keeps two names that differ only in letter case or normalization as two entries", () => {
    const state = cityOfTree(file("é.md"), file("é.md"), dir("Case"), dir("case"));
    expect(level(state)).toHaveLength(5);
  });
});

// ---- Story v2/008, slice 2 (plan VC-03 and VC-04; FR-018 to FR-022, FR-025; AC-004, AC-008, AC-019 to AC-023, AC-026) ---------------------------------------------------------------

const slot = (id: string): string => `${BASE}/${id}`;
const seen = (view: ObservationView): string[] => statusLines(view, cityOf(view));

describe("the words about the project and the connection (VC-03; FR-021, FR-022, AC-022, AC-023)", () => {
  it("before any state, while scanning and when unavailable: the page's own sentence and no project object, never an empty folder", () => {
    for (const status of ["Waiting for Studio…", "Reading the project's knowledge folder…", "Project unavailable: the project folder is no longer the one Studio was started for", "Project unavailable: Studio cannot observe projects on this platform"]) {
      const view = { ...viewOfTree(fundamental(file("a.md"))), status, showTree: false };
      expect(cityOf(view).kind).toBe("none");
      expect(seen(view)).toEqual([status]);
    }
  });

  it("with the state possibly out of date: says so in words and keeps the last state as the city; a current state says nothing", () => {
    for (const why of ["The connection to Studio was lost. This is the last state received and it may be out of date.", "Studio has stopped. This is the last state it reported, not a live view.", "An update could not be applied. This view may be out of date until Studio sends the state again.", "Not current: Studio is re-reading the project after a failure."]) {
      const view = { ...viewOfTree(fundamental(file("a.md"))), possiblyOutOfDate: why };
      expect(cityOf(view).kind).toBe("city");
      expect(seen(view)).toEqual([`Possibly out of date. ${why}`]);
    }
    expect(seen(viewOfTree(fundamental(file("a.md"))))).toEqual([]);
  });

  it("says why there is no city, in the observed view's vocabulary, and never calls an absent or unknown Fundamental empty", () => {
    const absentArea = { ...viewOfTree(undefined), areas: [{ name: "knowledge", view: { presence: "absent" as const } }] };
    const linkArea = { ...viewOfTree(undefined), areas: [{ name: "knowledge", view: { presence: "symbolic" as const } }] };
    const fileArea = { ...viewOfTree(undefined), areas: [{ name: "knowledge", view: { presence: "not-directory" as const } }] };
    expect(seen(absentArea)).toEqual(["No Fundamental city: knowledge is absent."]);
    expect(seen(linkArea)).toEqual(["No Fundamental city: knowledge is not observable: it is a link."]);
    expect(seen(fileArea)).toEqual(["No Fundamental city: knowledge is not observable: it is not a folder."]);
    expect(seen({ ...viewOfTree(undefined), areas: [] })).toEqual(["No Fundamental city: knowledge is absent."]);
    expect(seen(viewOfTree(undefined))).toEqual(["No Fundamental city: knowledge/fundamental is absent."]);
    expect(seen(viewOfTree(link("fundamental")))).toEqual(["No Fundamental city: knowledge/fundamental is not observable: it is a link."]);
    expect(seen(viewOfTree(file("fundamental")))).toEqual(["No Fundamental city: knowledge/fundamental is not observable: it is not a folder."]);
    expect(seen(viewOfTree(unreadable("fundamental")))).toEqual(["No Fundamental city: knowledge/fundamental: contents not readable."]);
    expect(seen(viewOfTree(notRead("fundamental")))).toEqual(["No Fundamental city: knowledge/fundamental: not read: limit reached."]);
    for (const view of [absentArea, linkArea, fileArea, viewOfTree(undefined), viewOfTree(link("fundamental")), viewOfTree(unreadable("fundamental"))]) expect(seen(view).join(" ")).not.toMatch(/empty|no entries/);
  });

  it("is total: a malformed view gives no words and no error", () => {
    expect(statusLines(undefined as unknown as ObservationView, { kind: "none" })).toEqual([]);
  });

  it("decides the city from the area and whether a tree is shown alone, so a change of status or activity is the same decision", () => {
    const view = viewOfTree(fundamental(file("a.md")));
    const area = view.areas[0]!.view;
    expect(cityOfArea(true, area).kind).toBe("city");
    expect(cityOfArea(false, area).kind).toBe("none");
    expect(cityOfArea(true, undefined).kind).toBe("none");
  });
});

describe("a state is adopted only at rest, and only the latest (VC-04; FR-019, AC-020)", () => {
  const a = cityOfTree(file("a.md"));
  const b = cityOfTree(file("a.md"), file("b.md"));
  it("adopts a different state at rest and holds it while anything moves; the same state is nothing to adopt", () => {
    expect(shouldAdopt(true, a, b)).toBe(true);
    expect(shouldAdopt(false, a, b)).toBe(false);
    expect(shouldAdopt(true, b, b)).toBe(false);
    expect(shouldAdopt(false, b, b)).toBe(false);
  });
});

describe("the continuity rule (VC-04; FR-018 to FR-020, AC-008, AC-019, AC-021)", () => {
  const level4 = (...extra: Entry[]): CityState => cityOfTree(dir("w", ...extra, file("a.md"), file("b.md"), file("c.md"), file("d.md")), dir("other", file("o.md")));
  const at = (selectedId: string | null, centerIndex = 0) => ({ path: ["w"], selectedId, centerIndex });

  it("a change in another folder moves nothing: the level, the selection and the scroll position stay", () => {
    const before = level4();
    const after = cityOfTree(dir("w", file("a.md"), file("b.md"), file("c.md"), file("d.md")), dir("other", file("o.md"), file("new.md")), dir("fresh", file("f.md")));
    expect(follow(before, after, at(slot("w/c.md")))).toEqual({ kind: "stay", shift: 0, selectedId: slot("w/c.md") });
    expect(follow(before, after, at(null, 2))).toEqual({ kind: "stay", shift: 0, selectedId: null });
  });

  it("an entry added or removed BEFORE the anchor shifts it by one slot; one AFTER it, nothing (the far side of the anchor keeps its positions)", () => {
    const before = level4();
    const anchor = slot("w/c.md");
    expect(follow(before, level4(dir("aaa", file("x.md"))), at(anchor))).toMatchObject({ kind: "stay", shift: 1 }); // a folder sorts first: before the anchor
    expect(follow(before, cityOfTree(dir("w", file("a.md"), file("b.md"), file("c.md"), file("d.md"), file("e.md")), dir("other", file("o.md"))), at(anchor))).toMatchObject({ shift: 0 });
    expect(follow(before, cityOfTree(dir("w", file("b.md"), file("c.md"), file("d.md")), dir("other", file("o.md"))), at(anchor))).toMatchObject({ shift: -1 });
    expect(follow(before, cityOfTree(dir("w", file("a.md"), file("b.md"), file("c.md")), dir("other", file("o.md"))), at(anchor))).toMatchObject({ shift: 0 });
  });

  it("with nothing selected the entry in the middle is the anchor", () => {
    const before = level4();
    expect(follow(before, level4(dir("aaa", file("x.md"))), at(null, 3))).toMatchObject({ kind: "stay", shift: 1, selectedId: null });
  });

  it("an anchor that is gone is replaced by the nearest entry that survives, and the selection is cleared", () => {
    const before = level4();
    const gone = cityOfTree(dir("w", file("a.md"), file("b.md"), file("d.md")), dir("other", file("o.md")));
    expect(follow(before, gone, at(slot("w/c.md")))).toEqual({ kind: "stay", shift: 0, selectedId: null });
    const goneAndBefore = cityOfTree(dir("w", file("a.md"), file("d.md")), dir("other", file("o.md")));
    // b is gone too, so the nearest survivor is d, which moved from slot 3 to slot 1
    expect(follow(before, goneAndBefore, at(slot("w/c.md")))).toEqual({ kind: "stay", shift: -2, selectedId: null });
  });

  it("a place that vanished (deleted, renamed, replaced, emptied, unreadable) takes the user to the nearest ancestor that still exists, saying why", () => {
    const before = cityOfTree(dir("x", dir("y", file("a.md")), file("k.md")), file("r.md"));
    const place = { path: ["x", "y"], selectedId: null, centerIndex: 0 };
    expect(follow(before, cityOfTree(dir("x", file("k.md")), file("r.md")), place)).toEqual({ kind: "move", to: ["x"], notice: "y is no longer there." });
    expect(follow(before, cityOfTree(file("r.md")), place)).toEqual({ kind: "move", to: [], notice: "x is no longer there." });
    expect(follow(before, cityOfTree(dir("x", file("y"), file("k.md")), file("r.md")), place)).toEqual({ kind: "move", to: ["x"], notice: "y is no longer a folder." });
    expect(follow(before, cityOfTree(dir("x", dir("y"), file("k.md")), file("r.md")), place)).toEqual({ kind: "move", to: ["x"], notice: "y has no entries." });
    expect(follow(before, cityOfTree(dir("x", unreadable("y"), file("k.md")), file("r.md")), place)).toEqual({ kind: "move", to: ["x"], notice: "y: contents not readable." });
    expect(follow(before, cityOfTree(dir("x", dir("y2", file("a.md")), file("k.md")), file("r.md")), place)).toMatchObject({ kind: "move", notice: "y is no longer there." });
    // the nearest ancestor that exists, not the root, even when several levels went
    const deep = cityOfTree(dir("x", dir("y", dir("z", file("a.md")))));
    expect(follow(deep, cityOfTree(dir("x", file("k.md"))), { path: ["x", "y", "z"], selectedId: null, centerIndex: 0 })).toEqual({ kind: "move", to: ["x"], notice: "y is no longer there." });
  });

  it("a vanished city sends the user to the root with every position forgotten; no city before and after is nothing to do", () => {
    const city = cityOfTree(dir("x", file("a.md")));
    expect(follow(city, { kind: "none" }, { path: ["x"], selectedId: slot("x/a.md"), centerIndex: 0 })).toEqual({ kind: "gone" });
    expect(follow({ kind: "none" }, { kind: "none" }, at(null))).toEqual({ kind: "stay", shift: 0, selectedId: null });
    expect(follow({ kind: "none" }, city, at(null))).toEqual({ kind: "stay", shift: 0, selectedId: null });
  });

  it("keeps the same decision for the same states (determinism), and is total on a malformed place", () => {
    const before = level4();
    const after = level4(dir("aaa", file("x.md")));
    expect(follow(before, after, at(slot("w/c.md")))).toEqual(follow(before, after, at(slot("w/c.md"))));
    expect(follow(before, after, undefined as never)).toEqual({ kind: "stay", shift: 0, selectedId: null });
  });
});

// ---- Story v2/008, slice 3 (plan PD-7; FR-006, FR-010, FR-014; AC-006, AC-016) -----------------------------------------------------------------------------------------------

describe("the entries as a list for the keyboard and assistive technology (PD-7; FR-014, AC-016)", () => {
  const state = cityOfTree(
    dir("full", file("a.md"), dir("deeper", notRead("unseen"))), dir("quiet"), unreadable("locked"), notRead("far"), hidden("odd", 2, file("x.md")), dir(TOWER, file("r.md")),
    file("README.md"), file("a.txt"), link("ln"), other("fifo"), file("rtl\u202Ename.md"),
  );

  it("names every entry with its full display name, then its kind and state in words, and leaves the sign out", () => {
    const labels = listOf(state, [], `${BASE}/README.md`).map((item) => item.label);
    expect(labels).toEqual([
      "full, folder, some contents unknown",
      "quiet, folder, empty",
      "locked, folder, contents not readable",
      "far, folder, not read: limit reached",
      "odd, folder, 2 entries cannot be shown",
      `${TOWER}, folder`,
      "README.md, document, open",
      "a.txt, file",
      "ln, link",
      "fifo, other",
      "rtl\uFFFDname.md, document",
    ]);
    expect(labels.some((label) => label.startsWith(CITY_NAME))).toBe(false);
  });

  it("gives each item the entry's index in the level (the root begins with the sign), and says a document is open only for the open one", () => {
    const items = listOf(cityOfTree(dir("a", file("x.md")), file("b.md")), [], undefined);
    expect(items.map((item) => [item.id.slice(BASE.length + 1), item.index])).toEqual([["a", 1], ["b.md", 2]]);
    expect(items.map((item) => item.label)).toEqual(["a, folder", "b.md, document"]);
    expect(listOf(cityOfTree(file("b.md")), [], `${BASE}/b.md`)[0]?.label).toBe("b.md, document, open");
    expect(listOf(cityOfTree(dir("a", file("x.md"))), ["a"], undefined).map((item) => [item.index, item.label])).toEqual([[0, "x.md, document"]]);
  });

  it("has nothing to list for no city or for a level that cannot be entered, and never throws", () => {
    expect(listOf({ kind: "none" }, [], undefined)).toEqual([]);
    expect(listOf(cityOfTree(dir("e")), ["e"], undefined)).toEqual([]);
    expect(listOf(undefined as unknown as CityState, [], undefined)).toEqual([]);
  });

  it("moves the focus one step by an arrow or a page, to the first or the last by Home and End, never wraps, and leaves every other key alone", () => {
    expect([nextIndex("ArrowDown", 1, 4), nextIndex("PageDown", 1, 4), nextIndex("ArrowUp", 1, 4), nextIndex("PageUp", 1, 4)]).toEqual([2, 2, 0, 0]);
    expect([nextIndex("ArrowDown", 3, 4), nextIndex("ArrowUp", 0, 4)]).toEqual([3, 0]);
    expect([nextIndex("Home", 2, 4), nextIndex("End", 1, 4)]).toEqual([0, 3]);
    for (const key of ["Enter", " ", "Tab", "a", "ArrowLeft", "Escape"]) expect(nextIndex(key, 1, 4), key).toBeUndefined();
    expect(nextIndex("ArrowDown", 0, 0)).toBeUndefined();
  });
});

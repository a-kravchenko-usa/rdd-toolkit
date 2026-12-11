import { createElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeAll, describe, expect, it } from "vitest";
import { cities, levelEntries, nodeIn, type CityId } from "../src/experiments/04-two-cities/cities.js";
import { storyStagesOf } from "../src/experiments/04-two-cities/stages.js";
import { renderSymbol } from "../src/experiments/04-two-cities/symbolShapes.js";
import { SYMBOL_MAP, symbolOf } from "../src/experiments/04-two-cities/symbolMap.js";
import { classifyWorldEntry, extensionOf, type SymbolKind } from "../src/experiments/04-two-cities/symbols.js";
import { defaultParams, planetOf, type Placed } from "../src/experiments/03-world-layout/geometry.js";
import type { SceneContext, WorldSkin } from "../src/experiments/03-world-layout/skin.js";
import { pastelIsometric } from "../src/experiments/03-world-layout/skins/pastel-isometric/index.js";

// The symbolic layer of the two-cities world: deterministic, total, and additive. Mock data only.

const walk = (city: CityId, path: string[], visit: (entry: ReturnType<typeof levelEntries>[number], path: string[]) => void): void => {
  for (const entry of levelEntries(city, path)) visit(entry, path);
  for (const child of nodeIn(city, path)!.children) walk(city, [...path, child.name], visit);
};
const everything = (): Array<{ id: string; name: string; kind: "folder" | "file"; city: CityId; path: string[] }> => {
  const out: Array<{ id: string; name: string; kind: "folder" | "file"; city: CityId; path: string[] }> = [];
  for (const city of ["ongoing", "fundamental"] as const) walk(city, [], (entry, path) => out.push({ id: entry.id, name: entry.name, kind: entry.kind, city, path }));
  return out;
};
const kindOf = (id: string): SymbolKind => classifyWorldEntry(everything().find((e) => e.id === id)!).kind;
const byKind = (kind: SymbolKind) => everything().filter((e) => classifyWorldEntry(e).kind === kind);

describe("the classifier", () => {
  it("gives every entry of both cities a symbol, and no entry is dropped", () => {
    const all = everything();
    expect(all.length).toBeGreaterThan(150);
    for (const entry of all) {
      const cls = classifyWorldEntry(entry);
      expect(cls.kind, entry.id).toBeTruthy();
      // a folder is never classified as a file symbol and the other way round, whatever it is called
      const folderKinds: SymbolKind[] = ["version", "stories", "story", "migration", "fixes", "fix-workspace", "show-runners", "folder"];
      if (entry.kind === "folder") expect(folderKinds, entry.id).toContain(cls.kind);
      else expect(folderKinds, entry.id).not.toContain(cls.kind);
    }
  });

  it("recognises each reserved concept of the mock Ongoing city by position and name", () => {
    expect(byKind("city-sign").map((e) => e.id).sort()).toEqual(["@sign/fundamental", "@sign/ongoing"]);
    expect(byKind("version").map((e) => e.name)).toEqual(["v1", "v1.1", "v2", "v2.1", "v3"]);
    expect(byKind("version-hub").map((e) => e.name)).toEqual(["v1.md", "v1.1.md", "v2.md", "v2.1.md", "v3.md"]);
    expect(byKind("issues")).toHaveLength(5);
    expect(byKind("blockers")).toHaveLength(5);
    expect(byKind("stories")).toHaveLength(5);
    expect(byKind("fixes").map((e) => e.id)).toEqual(["@ongoing/v1.1/fixes", "@ongoing/v2/fixes"]);
    expect(byKind("fix-workspace").map((e) => e.id)).toEqual(["@ongoing/v1.1/fixes/P-004-terminal-resize", "@ongoing/v2/fixes/P-007-breadcrumb-overflow", "@ongoing/v2/fixes/P-009-empty-folder-door"]);
    expect(byKind("migration").map((e) => e.id)).toEqual(["@ongoing/v1/stories/000-migration"]);
    expect(byKind("show-runners").map((e) => e.id)).toEqual(["show-runners"]);
    expect(byKind("story").length).toBeGreaterThanOrEqual(10);
    expect(byKind("story").every((e) => /^\d{3}-/.test(e.name) && !e.name.startsWith("000-") && e.id.split("/")[2] === "stories")).toBe(true);
    expect(byKind("story-hub").every((e) => e.id.split("/").at(-1) === `${e.id.split("/").at(-2)}.md`)).toBe(true);
    expect(byKind("story-hub")).toHaveLength(byKind("story").length);
  });

  it("recognises the reserved documents inside a Story by their exact names, and only there", () => {
    const names = (kind: SymbolKind) => [...new Set(byKind(kind).map((e) => e.name))];
    expect(names("spec-doc")).toEqual(["01-spec.md"]);
    expect(names("plan-doc")).toEqual(["02-plan.md"]);
    expect(names("sandbox-notes")).toEqual(["02b-sandbox-notes.md"]);
    expect(names("tasks-doc")).toEqual(["03-tasks.md"]);
    expect(names("reconcile-doc")).toEqual(["04-reconcile.md"]);
    expect(names("implementation-log")).toEqual(["03-implementation-log.md"]);
    for (const kind of ["spec-doc", "plan-doc", "sandbox-notes", "tasks-doc", "implementation-log", "reconcile-doc"] as SymbolKind[]) {
      expect(byKind(kind).every((e) => e.id.split("/")[2] === "stories" && e.id.split("/").length === 5), kind).toBe(true);
    }
    const at = (id: string) => classifyWorldEntry({ id, name: id.split("/").at(-1)!, kind: "file" }).kind;
    expect(at("@ongoing/v2/01-spec.md")).toBe("markdown"); // not inside a Story
    expect(at("@ongoing/v2/stories/001-x/evidence/01-spec.md")).toBe("markdown"); // deeper than a Story's own files
    expect(at("@ongoing/v2/stories/001-x/03-implementation-log.md")).toBe("implementation-log");
    expect(at("@ongoing/v2/stories/001-x/research-notes.md")).toBe("markdown"); // research notes and decision documents stay generic
    expect(at("@ongoing/v2/stories/001-x/architectural-direction.md")).toBe("markdown");
    expect(at("@ongoing/v1/stories/000-migration/03-implementation-log.md")).toBe("markdown"); // Story 000 has no Story documents
    expect(at("@ongoing/v2/stories/001-x/02b-sandbox-notes.md")).toBe("sandbox-notes");
    expect(at("@ongoing/v2/stories/001-x/evidence/02b-sandbox-notes.md")).toBe("markdown"); // only a Story's own file
    expect(at("@ongoing/v1/stories/000-migration/000-migration.md")).toBe("markdown"); // Story 000 has no control console
    expect(at("architecture/01-spec.md")).toBe("markdown"); // Fundamental is generic
  });

  it("falls back to the generic symbols: unknown folders are buildings, Markdown files billboards, other files markers", () => {
    expect(kindOf("@ongoing/v2/scratch")).toBe("folder");
    expect(kindOf("@ongoing/v2/scratch/idea.md")).toBe("markdown");
    expect(kindOf("@ongoing/v2/scratch/todo.txt")).toBe("file");
    expect(kindOf("@ongoing/v2/CHANGELOG.txt")).toBe("file");
    expect(kindOf("@ongoing/v2/stories/002-studio-foundation/evidence")).toBe("folder");
    expect(kindOf("@ongoing/v2/stories/002-studio-foundation/evidence/capture-01.png")).toBe("file");
    expect(kindOf("@ongoing/v2/stories/002-studio-foundation/01-spec.md")).toBe("spec-doc");
    expect(kindOf("@ongoing/v2/stories/002-studio-foundation/pa-1-proposal.md")).toBe("markdown");
    expect(kindOf("@ongoing/v2/stories/002-studio-foundation/03-implementation-log.md")).toBe("implementation-log");
    expect(kindOf("@ongoing/v2/stories/002-studio-foundation/research-notes.md")).toBe("markdown");
    // Fundamental is entirely generic, whatever its names are
    expect(everything().filter((e) => e.city === "fundamental" && !["folder", "markdown", "city-sign", "show-runners"].includes(classifyWorldEntry(e).kind))).toEqual([]);
    // the reserved Show-Runners directory is recognised only directly inside Fundamental
    expect(kindOf("show-runners/README.md")).toBe("markdown");
    expect(classifyWorldEntry({ id: "architecture/show-runners", name: "show-runners", kind: "folder" }).kind).toBe("folder");
    expect(classifyWorldEntry({ id: "@ongoing/v2/show-runners", name: "show-runners", kind: "folder" }).kind).toBe("folder");
    expect(classifyWorldEntry({ id: "architecture/ISSUES.md", name: "ISSUES.md", kind: "file" }).kind).toBe("markdown");
  });

  it("recognises a reserved name only where its position allows it", () => {
    const at = (id: string, kind: "folder" | "file") => classifyWorldEntry({ id, name: id.split("/").at(-1)!, kind }).kind;
    expect(at("@ongoing/v2/stories/003-x/ISSUES.md", "file")).toBe("markdown");
    expect(at("@ongoing/v2/notes/stories", "folder")).toBe("folder");
    expect(at("@ongoing/archive", "folder")).toBe("folder");
    expect(at("@ongoing/archive/archive.md", "file")).toBe("markdown");
    expect(at("@ongoing/v2/stories/draft", "folder")).toBe("folder");
    expect(at("@ongoing/v2/stories/003-x/other.md", "file")).toBe("markdown");
    expect(at("@ongoing/v2/v3.md", "file")).toBe("markdown");
  });

  it("is deterministic and total: it never throws and always answers, even for malformed input", () => {
    const odd: unknown[] = [null, undefined, {}, { id: 5, name: 7, kind: "file" }, { id: "", name: "", kind: "folder" }, { id: "@ongoing", name: "ongoing", kind: "folder" }, { id: "@ongoing/", name: "", kind: "file" }];
    for (const entry of odd) {
      expect(() => classifyWorldEntry(entry as never)).not.toThrow();
      const cls = classifyWorldEntry(entry as never);
      expect(["folder", "file", "markdown"]).toContain(cls.kind);
      expect(cls.reserved).toBe(false);
      expect(classifyWorldEntry(entry as never)).toEqual(cls);
    }
  });

  it("reads the extension a marker shows", () => {
    expect(extensionOf("run.log")).toBe("log");
    expect(extensionOf("archive.tar.gz")).toBe("gz");
    expect(extensionOf("a.markdown")).toBe("mark");
    expect(extensionOf("Makefile")).toBe("");
    expect(extensionOf(".gitignore")).toBe("");
    expect(extensionOf("trailing.")).toBe("");
  });

  it("reads a Story's stage states from explicit mock data, only for Stories", () => {
    expect(storyStagesOf("@ongoing/v2/stories/008-time-of-day-sky")?.floors).toEqual(["in-progress", "not-started", "not-started", "not-started", "not-started"]);
    expect(storyStagesOf("@ongoing/v2/stories/006-agent-sessions")?.floors).toEqual(["completed", "completed", "in-progress", "not-started", "not-started"]);
    expect(storyStagesOf("@ongoing/v2/stories")).toBeUndefined();
    expect(storyStagesOf("@ongoing/v2")).toBeUndefined();
    expect(storyStagesOf("@ongoing/v2/stories/009-agent-handbook")).toBeUndefined(); // no stage information
  });
});

// ---- drawing -----------------------------------------------------------------------------------------------------------------------

const view = { width: 1440, height: 900 };
const planet = planetOf(defaultParams, view);
const ctx = (selectedId: string | null = null, theme: "light" | "dark" = "light"): SceneContext => ({
  theme, view, planet, params: defaultParams, offset: 0, spin: 0, longitudeStep: 0, buildings: [], gaps: [], selectedId, openFileId: null,
});
const placed = (over: Partial<Placed>): Placed => ({
  id: "x", kind: "folder", index: 0, name: "x", docs: 3, empty: false, alpha: 0, behind: false, angle: -0.4, length: 150, thickness: 46, scale: 1, opacity: 1,
  base: { x: 320, y: 400 }, tip: { x: 460, y: 330 }, ...over,
});
const asFile = (over: Partial<Placed>): Placed => placed({ kind: "file", length: 232, thickness: 34, parts: { pole: 36, panel: 196 }, ...over });
const html = (node: ReactNode): string => renderToStaticMarkup(createElement("svg", null, node));

describe("the symbols draw", () => {
  // The skin measures text with a canvas when there is one; the test environment has no DOM, so it uses the skin's own fallback estimate.
  beforeAll(() => {
    (globalThis as { document?: unknown }).document = { createElement: () => ({ getContext: () => null }) };
  });
  const pastel = pastelIsometric;
  const generic = (b: Placed): string => html(b.kind === "file" ? pastel.billboard(b, ctx()) : pastel.building(b, ctx()));

  it("draws every reserved kind, in both themes and selected or not, without error and with something to see", () => {
    const S = "@ongoing/v2/stories/006-agent-sessions";
    const cases: Array<[SymbolKind, Placed, string | null]> = [
      ["version", placed({ id: "@ongoing/v2", name: "v2" }), null],
      ["stories", placed({ id: "@ongoing/v2/stories", name: "stories" }), null],
      ["story", placed({ id: S, name: "006-agent-sessions" }), null],
      ["migration", placed({ id: "@ongoing/v1/stories/000-migration", name: "000-migration" }), null],
      ["fixes", placed({ id: "@ongoing/v2/fixes", name: "fixes" }), null],
      ["fix-workspace", placed({ id: "@ongoing/v2/fixes/P-007-x", name: "P-007-x" }), null],
      ["show-runners", placed({ id: "show-runners", name: "show-runners" }), null],
      ["story-hub", asFile({ id: `${S}/006-agent-sessions.md`, name: "006-agent-sessions.md" }), "006-agent-sessions.md"],
      ["spec-doc", asFile({ id: `${S}/01-spec.md`, name: "01-spec.md" }), "01-spec.md"],
      ["plan-doc", asFile({ id: `${S}/02-plan.md`, name: "02-plan.md" }), "02-plan.md"],
      ["sandbox-notes", asFile({ id: `${S}/02b-sandbox-notes.md`, name: "02b-sandbox-notes.md" }), "02b-sandbox-notes.md"],
      ["tasks-doc", asFile({ id: `${S}/03-tasks.md`, name: "03-tasks.md" }), "03-tasks.md"],
      ["reconcile-doc", asFile({ id: `${S}/04-reconcile.md`, name: "04-reconcile.md" }), "04-reconcile.md"],
      ["implementation-log", asFile({ id: `${S}/03-implementation-log.md`, name: "03-implementation-log.md" }), "03-implementation-log.md"],
      ["new-story", asFile({ id: "@action/new-story/v2", name: "New Story" }), "New Story"],
      ["new-version", asFile({ id: "@action/new-version", name: "New Version" }), "New Version"],
      ["version-hub", asFile({ id: "@ongoing/v2/v2.md", name: "v2.md" }), null],
      ["version-hub", asFile({ id: "@ongoing/v1/v1.md", name: "v1.md" }), "v1"],
      ["issues", asFile({ id: "@ongoing/v2/ISSUES.md", name: "ISSUES.md" }), "ISSUES.md"],
      ["blockers", asFile({ id: "@ongoing/v2/RELEASE-BLOCKERS.md", name: "RELEASE-BLOCKERS.md" }), "RELEASE-BLOCKERS.md"],
      ["file", asFile({ id: "@ongoing/v2/CHANGELOG.txt", name: "CHANGELOG.txt" }), "txt"],
    ];
    for (const [kind, b, text] of cases) {
      for (const theme of ["light", "dark"] as const) {
        for (const selected of [null, b.id]) {
          const out = html(renderSymbol({ kind, reserved: true }, b, ctx(selected, theme), pastel, 0.85));
          expect(out.length, `${kind} ${theme}`).toBeGreaterThan(100);
          if (text !== null) expect(out).toContain(text);
        }
      }
    }
  });

  it("draws the architectural collection with its own geometry, never the generic building with something added", () => {
    const folders: Array<[SymbolKind, Placed, string]> = [
      ["version", placed({ id: "@ongoing/v2", name: "v2" }), 'data-hq="1"'],
      ["stories", placed({ id: "@ongoing/v2/stories", name: "stories" }), 'data-factory="1"'],
      ["story", placed({ id: "@ongoing/v2/stories/006-agent-sessions", name: "s" }), "data-site="],
      ["migration", placed({ id: "@ongoing/v1/stories/000-migration", name: "000-migration" }), 'data-terminal="1"'],
      ["fixes", placed({ id: "@ongoing/v2/fixes", name: "fixes" }), 'data-workshop="1"'],
      ["fix-workspace", placed({ id: "@ongoing/v2/fixes/P-007-x", name: "P-007-x" }), 'data-bay="1"'],
      ["show-runners", placed({ id: "show-runners", name: "show-runners" }), 'data-tower="1"'],
    ];
    const outs = new Set<string>();
    for (const [kind, b, marker] of folders) {
      const out = html(renderSymbol({ kind, reserved: true }, b, ctx(), pastel, 0.85));
      const inner = generic(b).slice("<svg>".length, -"</svg>".length);
      expect(out, kind).toContain(marker);
      expect(out.includes(inner), `${kind} does not contain the generic building`).toBe(false);
      outs.add(out.replace(/data-[a-z]+="[^"]*"/g, ""));
    }
    expect(outs.size).toBe(folders.length); // every one a different object
  });

  it("makes a version's hub a rocket in development and a satellite once released", () => {
    const rocket = html(renderSymbol({ kind: "version-hub", reserved: true }, asFile({ id: "@ongoing/v2/v2.md", name: "v2.md" }), ctx(), pastel, 0.85));
    const satellite = html(renderSymbol({ kind: "version-hub", reserved: true }, asFile({ id: "@ongoing/v1/v1.md", name: "v1.md" }), ctx(), pastel, 0.85));
    expect(satellite).toContain('data-satellite="1"');
    expect(rocket).not.toContain('data-satellite="1"');
    expect(rocket).not.toBe(satellite);
    // the rocket concept is unchanged: it is still the shared rocket on its command hall, whose band carries the version
    expect(rocket).toContain(">v2<");
    // a satellite has two solar wings: two panels either side of the body (four gridded panel boxes)
    expect((satellite.match(/<rect[^>]*fill="#5d86d0"/g) ?? []).length).toBeGreaterThanOrEqual(4);
  });

  it("draws the Story's documents as their own objects, with the filename on a plaque", () => {
    const S = "@ongoing/v2/stories/006-agent-sessions";
    const docs: Array<[SymbolKind, string, string]> = [
      ["story-hub", "006-agent-sessions.md", 'data-console="1"'],
      ["tasks-doc", "03-tasks.md", 'data-tasks="1"'],
      ["implementation-log", "03-implementation-log.md", 'data-journal="1"'],
      ["reconcile-doc", "04-reconcile.md", "data-certificate="],
      ["issues", "ISSUES.md", "data-notice-board="],
      ["blockers", "RELEASE-BLOCKERS.md", "data-beacon="],
      ["spec-doc", "01-spec.md", 'data-target="1"'],
      ["plan-doc", "02-plan.md", 'data-drafting="1"'],
      ["sandbox-notes", "02b-sandbox-notes.md", 'data-laboratory="1"'],
    ];
    for (const [kind, name, marker] of docs) {
      const b = asFile({ id: kind === "issues" || kind === "blockers" ? `@ongoing/v2/${name}` : `${S}/${name}`, name });
      const out = html(renderSymbol({ kind, reserved: true }, b, ctx(), pastel, 0.85));
      expect(out, kind).toContain(marker);
      expect(out, kind).toContain(name.length > 22 ? name.slice(0, 12) : name);
      expect(out.includes(generic(b).slice("<svg>".length, -"</svg>".length)), kind).toBe(false);
      expect(out, kind).toContain('fill="transparent"'); // a hit area, so the Markdown opens from anywhere on it
    }
  });

  it("draws an unknown kind and a generic kind exactly as the generic symbols", () => {
    const folder = placed({ id: "@ongoing/v2/scratch", name: "scratch" });
    const file = asFile({ id: "@ongoing/v2/scratch/idea.md", name: "idea.md" });
    for (const kind of ["folder", "markdown", "some-new-kind"] as const) {
      expect(html(renderSymbol({ kind: kind as SymbolKind, reserved: false }, folder, ctx(), pastel, 0.85))).toBe(generic(folder));
      expect(html(renderSymbol({ kind: kind as SymbolKind, reserved: false }, file, ctx(), pastel, 0.85))).toBe(generic(file));
    }
  });

  it("falls back to the generic symbol when a specialised one fails to draw", () => {
    const broken = placed({ id: "@ongoing/v2", name: "v2", base: undefined as never });
    const stub: WorldSkin = { ...pastel, building: () => createElement("g", { "data-generic": "building" }), billboard: () => createElement("g", { "data-generic": "billboard" }) };
    expect(html(renderSymbol({ kind: "version", reserved: true }, broken, ctx(), stub, 0.85))).toContain('data-generic="building"');
    const brokenFile = asFile({ id: "@ongoing/v2/ISSUES.md", name: "ISSUES.md", base: undefined as never });
    expect(html(renderSymbol({ kind: "issues", reserved: true }, brokenFile, ctx(), stub, 0.85))).toContain('data-generic="billboard"');
  });

  it("keeps Fundamental's entries and Ongoing's generic entries drawn by the skin alone", () => {
    for (const entry of everything().filter((e) => ["folder", "markdown"].includes(classifyWorldEntry(e).kind)).slice(0, 40)) {
      const b = entry.kind === "file" ? asFile({ id: entry.id, name: entry.name }) : placed({ id: entry.id, name: entry.name });
      expect(html(renderSymbol(classifyWorldEntry(entry), b, ctx(), pastel, 0.85)), entry.id).toBe(generic(b));
    }
  });
});

describe("the data", () => {
  it("shows every concept the exploration asks for", () => {
    for (const kind of Object.keys(SYMBOL_MAP) as SymbolKind[]) {
      expect(byKind(kind).length, kind).toBeGreaterThan(0);
    }
    expect(cities.ongoing.root.children.length).toBeGreaterThanOrEqual(3);
  });
});

describe("the symbol map", () => {
  it("has a row for every classification, with the reserved flag matching what the classifier reports", () => {
    for (const kind of Object.keys(SYMBOL_MAP) as SymbolKind[]) {
      const row = symbolOf(kind)!;
      expect(row.symbol, kind).toBeTruthy();
      expect(row.says.length, kind).toBeGreaterThan(10);
    }
    for (const entry of everything()) {
      const cls = classifyWorldEntry(entry);
      expect(symbolOf(cls.kind), entry.id).toBeDefined();
      expect(symbolOf(cls.kind)!.reserved, entry.id).toBe(cls.reserved);
    }
    expect(symbolOf("folder")!.symbol).toBe("skyscraper");
    expect(symbolOf("markdown")!.symbol).toBe("billboard");
  });

  it("gives every reserved concept its own symbol, and knows nothing of an unknown kind", () => {
    const reserved = Object.values(SYMBOL_MAP).filter((row) => row.reserved).map((row) => row.symbol);
    expect(new Set(reserved).size).toBe(reserved.length);
    expect(symbolOf("not-a-kind")).toBeUndefined();
    expect(symbolOf("__proto__")).toBeUndefined();
    expect(symbolOf("constructor")).toBeUndefined();
  });
});

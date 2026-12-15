import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DEBOUNCE_MS, SearchController, initialSearch, type SearchModel } from "../../src/page/search/controller.js";
import { Sail, kiteSpot, sailBox } from "../../src/page/search/KiteSearch.js";
import { SearchForm, type SearchActions } from "../../src/page/search/SearchForm.js";
import { targetOf, type Cities } from "../../src/page/search/target.js";
import { countWords } from "../../src/page/search/words.js";
import { ResultIcon, SearchKite, SquareSail, sailInk } from "../../src/page/world/index.js";
import type { SearchResult } from "../../src/shared/search.js";

// Story v2/011, slice 9 (VC-23; FR-024, FR-025, NFR-2, NFR-3, AC-023, AC-024, AC-026, AC-027, EC-10, EC-12, EC-17): the page's side of Knowledge Search, where choosing a result leads,
// and the kite and the sail as drawn, without a server or a browser.

function page() {
  const sent: Array<Record<string, unknown>> = [];
  const timers = new Map<number, { run: () => void; ms: number }>();
  let next = 0;
  const controller = new SearchController({
    send: (text) => (sent.push(JSON.parse(text) as Record<string, unknown>), true),
    scheduler: { set: (run, ms) => (timers.set(++next, { run, ms }), next), clear: (handle) => void timers.delete(handle as number) },
    changed: () => undefined,
  });
  const pause = (): void => {
    for (const [id, timer] of [...timers]) {
      timers.delete(id);
      timer.run();
    }
  };
  return { controller, sent, timers, pause };
}

const RESULTS: SearchResult[] = [
  { path: "knowledge/ongoing/v1/stories/export-reports", kind: "folder", match: [0, 6] },
  { path: "knowledge/fundamental/export.md", kind: "document", match: [0, 6] },
  { path: "knowledge/ongoing/v1/stories/export-reports/02-plan.md", kind: "text", match: [4, 10], line: "The export <b>runs</b> nightly.", lines: 3 },
];
const answer = (seq: number, results = RESULTS, extra: Record<string, unknown> = {}) => ({ type: "search-result", seq, results, total: results.length, ...extra });

describe("asking", () => {
  it("asks 250 ms after the last keystroke, never a blank query, and takes only the newest answer", () => {
    const p = page();
    p.controller.setLive(true);
    p.controller.open();
    p.controller.type("e");
    p.controller.type("ex");
    expect(p.timers.size).toBe(1);
    expect([...p.timers.values()][0]!.ms).toBe(DEBOUNCE_MS);
    expect(p.sent).toEqual([]);
    p.pause();
    expect(p.sent).toEqual([{ type: "search", seq: expect.any(Number) as number, query: "ex", contents: false }]);
    const first = p.sent[0]!["seq"] as number;
    p.controller.searchContents(true);
    // the answer to what was asked before is not taken
    p.controller.receive(answer(first));
    expect(p.controller.model).toMatchObject({ found: undefined, pending: true });
    p.pause();
    p.controller.receive(answer(p.sent[1]!["seq"] as number));
    expect(p.controller.model).toMatchObject({ pending: false, found: { query: "ex", total: 3 } });
    p.controller.type("   ");
    expect(p.timers.size).toBe(0);
    expect(p.controller.model).toMatchObject({ found: undefined, pending: false });
    expect(p.sent).toHaveLength(2);
  });

  it("keeps nothing once closed, claims nothing without a connection, and asks again when it returns", () => {
    const p = page();
    p.controller.setLive(true);
    p.controller.open();
    p.controller.type("x");
    p.pause();
    p.controller.receive(answer(p.sent[0]!["seq"] as number));
    p.controller.setLive(false);
    expect(p.controller.model.found).toBeUndefined();
    p.controller.setLive(true);
    p.pause();
    expect(p.sent).toHaveLength(2);
    p.controller.choose(RESULTS[0]!);
    p.controller.choose(RESULTS[0]!);
    expect(p.controller.model.chosen?.serial).toBe(2);
    p.controller.close();
    expect(p.controller.model).toEqual({ ...initialSearch, live: true });
  });
});

describe("where a result leads", () => {
  const levels: Record<string, string[]> = {
    "ongoing:": ["knowledge/ongoing/v1"],
    "ongoing:v1": ["knowledge/ongoing/v1/stories"],
    "ongoing:v1/stories": ["knowledge/ongoing/v1/stories/export-reports", "knowledge/ongoing/v1/stories/empty"],
    "ongoing:v1/stories/export-reports": ["knowledge/ongoing/v1/stories/export-reports/02-plan.md"],
    "fundamental:": ["knowledge/fundamental/export.md"],
  };
  const cities: Cities = {
    directories: { ongoing: "knowledge/ongoing", fundamental: "knowledge/fundamental" },
    drawn: () => true,
    entriesAt: (city, path) => levels[`${city}:${path.join("/")}`]?.map((id) => ({ id })),
  };
  const to = (path: string, kind: SearchResult["kind"]) => targetOf({ path, kind }, cities);

  it("enters a folder that holds something, and otherwise stands at the level where the entry is, with it selected", () => {
    expect(to("knowledge/ongoing/v1/stories/export-reports", "folder")).toEqual({ kind: "jump", target: { city: "ongoing", path: ["v1", "stories", "export-reports"], name: "export-reports" } });
    expect(to("knowledge/ongoing/v1/stories/empty", "folder")).toEqual({ kind: "jump", target: { city: "ongoing", path: ["v1", "stories"], name: "empty", select: "knowledge/ongoing/v1/stories/empty" } });
    for (const kind of ["document", "text"] as const) expect(to("knowledge/ongoing/v1/stories/export-reports/02-plan.md", kind)).toEqual({ kind: "jump", target: { city: "ongoing", path: ["v1", "stories", "export-reports"], name: "02-plan.md", select: "knowledge/ongoing/v1/stories/export-reports/02-plan.md" } });
    expect(to("knowledge/fundamental/export.md", "document")).toMatchObject({ target: { city: "fundamental", path: [], select: "knowledge/fundamental/export.md" } });
    expect(to("knowledge/fundamental", "folder")).toMatchObject({ kind: "jump", target: { city: "fundamental", path: [] } });
  });

  it("opens a document that stands in neither city, says so for a folder, and says what has gone", () => {
    expect(to("knowledge/GLOSSARY.md", "document")).toEqual({ kind: "open", path: "knowledge/GLOSSARY.md" });
    expect(to("knowledge/GLOSSARY.md", "text")).toEqual({ kind: "open", path: "knowledge/GLOSSARY.md" });
    expect(to("knowledge/notes", "folder")).toEqual({ kind: "say", words: "It stands in neither city." });
    expect(to("knowledge/ongoing/v1/stories/gone.md", "document")).toEqual({ kind: "say", words: "gone.md is no longer there." });
    expect(to("knowledge/ongoing/v9/stories", "folder")).toEqual({ kind: "say", words: "stories is no longer there." });
    expect(targetOf({ path: "knowledge/ongoing/v1", kind: "folder" }, { ...cities, drawn: () => false })).toMatchObject({ kind: "say" });
  });
});

const actions: SearchActions = { type: () => undefined, searchContents: () => undefined, choose: () => undefined };
const model = (patch: Partial<SearchModel>): SearchModel => ({ ...initialSearch, live: true, open: true, ...patch });
const form = (patch: Partial<SearchModel>): string => renderToStaticMarkup(createElement(SearchForm, { model: model(patch), actions }));

describe("the form", () => {
  it("says what each result is, marks the matched letters, gives the path and the line, and shows content as text", () => {
    const html = form({ query: "export", found: { query: "export", results: RESULTS, total: 3 } });
    for (const piece of ['aria-label="Search knowledge"', "Also search inside Markdown documents", "3 results", 'data-found="folder"', 'data-found="document"', 'data-found="text"', ">folder</small>", ">document</small>", ">text</small>", "<mark>export</mark>-reports", "knowledge/ongoing/v1/stories/</span>", "and 2 more lines"]) expect(html, piece).toContain(piece);
    // a line of a document is text, never markup
    expect(html).toContain("The <mark>export</mark> &lt;b&gt;runs&lt;/b&gt; nightly.");
    expect(html).not.toContain("<b>runs</b>");
  });

  it("says the count in words: none, one, many, partial, searching and not connected", () => {
    expect(countWords("q", 0, 0, undefined)).toBe("Nothing in knowledge/ matches “q”.");
    expect(countWords("q", 1, 1, undefined)).toBe("1 result");
    expect(countWords("q", 250, 200, undefined)).toBe("First 200 of 250 results: type more to narrow them.");
    expect(countWords("q", 2, 2, "bounds")).toBe("2 results The search is partial: it stopped at its limits.");
    expect(countWords("q", 0, 0, "not-current")).toContain("is partial");
    expect(form({ query: "a", pending: true })).toContain("Searching…");
    expect(form({ query: "a", live: false })).toContain("Studio is not connected");
    expect(form({ query: "a", said: "It stands in neither city." })).toContain("It stands in neither city.");
    expect(form({ query: "" })).not.toContain("<li");
  });
});

const sail = (p: number, theme: "light" | "dark" = "light"): string => renderToStaticMarkup(createElement(Sail, { p, view: { width: 1440, height: 900 }, theme, model: model({}), actions, onClose: () => undefined }));
const luminance = (hex: string): number => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};

describe("the kite and the sail", () => {
  it("is the small kite folded and one growing shape on the way, with the form there only at the end", () => {
    const paper = (p: number) => /data-sail-paper="1" d="([^"]*)"/.exec(renderToStaticMarkup(createElement("svg", null, createElement(SquareSail, { p, home: { x: 84, y: 200 }, box: sailBox({ width: 1440, height: 900 }), theme: "light" }))))![1]!;
    const extent = (d: string) => {
      const numbers = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
      const xs = numbers.filter((_, i) => i % 2 === 0);
      return Math.max(...xs) - Math.min(...xs);
    };
    expect(extent(paper(0))).toBeCloseTo(60, 0);
    expect(extent(paper(1))).toBeCloseTo(sailBox({ width: 1440, height: 900 }).w, 0);
    expect(extent(paper(0.6))).toBeGreaterThan(extent(paper(0.3)));
    expect(sail(0.5)).toContain('data-open="false"');
    expect(sail(0.5)).toMatch(/opacity:0;/);
    expect(sail(1)).toContain('data-open="true"');
    expect(sail(1)).toContain('aria-label="Close search"');
    expect(sail(1)).toContain('role="dialog"');
  });

  it("unrolls where the kite flies: the sail lies over the kite, and the way there never leaves for the middle of the sky", () => {
    for (const view of [{ width: 1440, height: 900 }, { width: 1280, height: 720 }, { width: 800, height: 600 }]) {
      const box = sailBox(view);
      const spot = kiteSpot(view);
      expect(spot.x).toBeGreaterThan(box.x);
      expect(spot.x).toBeLessThan(box.x + box.w);
      expect(spot.y).toBeGreaterThan(box.y);
      expect(spot.y).toBeLessThan(box.y + box.h);
      expect(box.x + box.w / 2).toBeLessThan(view.width / 2);
    }
  });

  it("stays inside the viewport, narrow or low, and the kite clear of the objects below it", () => {
    for (const view of [{ width: 1440, height: 900 }, { width: 800, height: 600 }, { width: 340, height: 700 }]) {
      const box = sailBox(view);
      expect(box.x, `${String(view.width)}`).toBeGreaterThanOrEqual(0);
      expect(box.x + box.w).toBeLessThanOrEqual(view.width);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.h).toBeLessThanOrEqual(view.height);
      expect(box.w).toBeGreaterThanOrEqual(Math.min(320, view.width - 16));
      expect(kiteSpot(view).y).toBeGreaterThanOrEqual(130);
    }
  });

  it.each(["light", "dark"] as const)("draws the kite and the result icons, and keeps every ink readable on the %s sail", (theme) => {
    const kite = renderToStaticMarkup(createElement("svg", null, createElement(SearchKite, { x: 84, y: 200, theme, lit: true })));
    expect(kite).toContain('data-search-kite="1"');
    expect(kite).toContain('data-lit="1"');
    for (const found of ["folder", "document", "text"] as const) expect(renderToStaticMarkup(createElement(ResultIcon, { found }))).toContain(`data-found="${found}"`);
    const look = sailInk(theme);
    for (const ink of [look.ink, look.muted]) {
      const [a, b] = [luminance(ink), luminance(look.paper)].sort((x, y) => y - x);
      expect((a! + 0.05) / (b! + 0.05), ink).toBeGreaterThanOrEqual(4.5);
    }
  });
});
